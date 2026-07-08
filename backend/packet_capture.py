import asyncio
import random
import time
from datetime import datetime
from typing import Callable, Optional

from models import PacketInfo


class PacketCapture:
    def __init__(self, use_scapy: bool = False, interface: Optional[str] = None):
        self.callback: Optional[Callable[[PacketInfo], None]] = None
        self.running = False
        self.paused = False
        self.use_scapy = use_scapy
        self.interface = interface
        self._task: Optional[asyncio.Task] = None
        self._packet_count = 0

    def set_callback(self, callback: Callable[[PacketInfo], None]):
        self.callback = callback

    async def start(self):
        self.running = True
        self.paused = False
        if self.use_scapy:
            self._task = asyncio.create_task(self._capture_scapy())
        else:
            self._task = asyncio.create_task(self._capture_simulated())

    async def stop(self):
        self.running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass

    def pause(self):
        self.paused = True

    def resume(self):
        self.paused = False

    async def _capture_scapy(self):
        try:
            from scapy.all import sniff, IP, TCP, UDP, ICMP

            def process_packet(pkt):
                if not self.running or self.paused:
                    return
                if IP in pkt:
                    ip = pkt[IP]
                    proto = "OTHER"
                    src_port = None
                    dst_port = None
                    flags = None

                    if TCP in pkt:
                        proto = "TCP"
                        src_port = pkt[TCP].sport
                        dst_port = pkt[TCP].dport
                        flags = str(pkt[TCP].flags)
                    elif UDP in pkt:
                        proto = "UDP"
                        src_port = pkt[UDP].sport
                        dst_port = pkt[UDP].dport
                    elif ICMP in pkt:
                        proto = "ICMP"

                    info = PacketInfo(
                        timestamp=time.time(),
                        src_ip=ip.src,
                        dst_ip=ip.dst,
                        protocol=proto,
                        src_port=src_port,
                        dst_port=dst_port,
                        size=len(pkt),
                        ttl=ip.ttl,
                        flags=flags,
                        info=f"{ip.src}:{src_port or ''} > {ip.dst}:{dst_port or ''} {proto}",
                    )
                    if self.callback:
                        self.callback(info)

            sniff(iface=self.interface, prn=process_packet, store=False)
        except ImportError:
            print("Scapy not available, falling back to simulated capture")
            await self._capture_simulated()

    async def _capture_simulated(self):
        fake_ips = [
            "192.168.1.10", "192.168.1.1", "192.168.1.20",
            "8.8.8.8", "1.1.1.1", "142.250.80.46",
            "151.101.1.140", "52.84.122.53", "13.107.42.14",
            "204.79.197.200", "23.216.58.75", "104.16.132.229",
            "192.168.1.30", "192.168.1.40", "192.168.1.50",
            "10.0.0.1", "10.0.0.2", "172.16.0.1",
        ]
        protocols = ["TCP", "UDP", "ICMP"]
        ports = [80, 443, 53, 22, 8080, 3306, 5432, 6379, 8443, 3000, 5000, 9090]

        while self.running:
            while self.paused and self.running:
                await asyncio.sleep(0.1)

            self._packet_count += 1
            src = random.choice(fake_ips)
            dst = random.choice(fake_ips)
            while dst == src:
                dst = random.choice(fake_ips)

            proto = random.choices(protocols, weights=[65, 25, 10])[0]
            src_port = random.choice(ports) if proto != "ICMP" else None
            dst_port = random.choice(ports) if proto != "ICMP" else None
            size = int(random.expovariate(1 / 300))
            size = max(40, min(1500, size))

            info = PacketInfo(
                timestamp=time.time(),
                src_ip=src,
                dst_ip=dst,
                protocol=proto,
                src_port=src_port,
                dst_port=dst_port,
                size=size,
                ttl=random.randint(32, 128),
                flags="A" if proto == "TCP" else None,
                info=f"{src}:{src_port or ''} > {dst}:{dst_port or ''} {proto}",
            )

            if self.callback:
                self.callback(info)

            delay = random.uniform(0.01, 0.5)
            await asyncio.sleep(delay)
