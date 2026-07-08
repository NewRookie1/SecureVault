import time
from collections import defaultdict
from typing import Dict, Set, Tuple

from models import PacketInfo, TrafficStats


class Analyzer:
    def __init__(self):
        self.stats = TrafficStats()
        self.connections: Dict[str, float] = {}
        self.ip_packet_count: Dict[str, int] = defaultdict(int)
        self.ip_bytes: Dict[str, int] = defaultdict(int)
        self.port_scan_tracker: Dict[str, list] = defaultdict(list)
        self.packet_rate: list = []
        self.bandwidth_samples: list = []
        self._last_cleanup = time.time()
        self._last_second_packets = 0
        self._current_second_packets = 0
        self._current_second_bytes = 0
        self._last_bandwidth_sample = time.time()

    def analyze(self, packet: PacketInfo) -> dict:
        now = time.time()

        if self.stats.start_time is None:
            self.stats.start_time = now
        self.stats.current_time = now
        self.stats.total_packets += 1
        self.stats.total_bytes += packet.size

        if packet.protocol == "TCP":
            self.stats.tcp_count += 1
        elif packet.protocol == "UDP":
            self.stats.udp_count += 1
        elif packet.protocol == "ICMP":
            self.stats.icmp_count += 1
        else:
            self.stats.other_count += 1

        self.ip_packet_count[packet.src_ip] += 1
        self.ip_packet_count[packet.dst_ip] += 1
        self.ip_bytes[packet.src_ip] += packet.size
        self.ip_bytes[packet.dst_ip] += packet.size

        conn_key = f"{packet.src_ip}-{packet.dst_ip}-{packet.protocol}"
        self.connections[conn_key] = now

        self._current_second_packets += 1
        self._current_second_bytes += packet.size

        alerts = self._check_alerts(packet)

        if now - self._last_bandwidth_sample >= 1.0:
            self.bandwidth_samples.append({
                "time": now,
                "bytes_per_sec": int(self._current_second_bytes / (now - self._last_bandwidth_sample)) if (now - self._last_bandwidth_sample) > 0 else 0,
                "packets_per_sec": int(self._current_second_packets / (now - self._last_bandwidth_sample)) if (now - self._last_bandwidth_sample) > 0 else 0,
            })
            self._current_second_packets = 0
            self._current_second_bytes = 0
            self._last_bandwidth_sample = now

            if len(self.bandwidth_samples) > 300:
                self.bandwidth_samples = self.bandwidth_samples[-300:]

        if now - self._last_cleanup > 60:
            self._cleanup_old_connections(now)
            self._last_cleanup = now

        return alerts

    def _check_alerts(self, packet: PacketInfo) -> list:
        alerts = []

        if packet.protocol == "ICMP" and packet.size > 1000:
            alerts.append({
                "type": "large_icmp",
                "severity": "medium",
                "message": f"Large ICMP packet ({packet.size} bytes) from {packet.src_ip}",
                "source_ip": packet.src_ip,
                "details": f"Packet size exceeds 1000 bytes",
            })

        self.port_scan_tracker[packet.src_ip].append(packet.dst_port or 0)
        recent_ports = self.port_scan_tracker[packet.src_ip][-50:]
        self.port_scan_tracker[packet.src_ip] = recent_ports

        if len(recent_ports) >= 15 and len(set(recent_ports)) >= 10:
            alerts.append({
                "type": "port_scan",
                "severity": "high",
                "message": f"Possible port scan from {packet.src_ip} ({len(set(recent_ports))} unique ports)",
                "source_ip": packet.src_ip,
                "details": f"Detected {len(recent_ports)} connection attempts to {len(set(recent_ports))} different ports",
            })
            self.port_scan_tracker[packet.src_ip] = []

        if self.ip_packet_count[packet.src_ip] > 1000:
            alerts.append({
                "type": "high_traffic",
                "severity": "medium",
                "message": f"High traffic from {packet.src_ip}: {self.ip_packet_count[packet.src_ip]} packets",
                "source_ip": packet.src_ip,
                "details": f"Packet count exceeds 1000",
            })

        return alerts

    def _cleanup_old_connections(self, now: float):
        cutoff = now - 120
        self.connections = {k: v for k, v in self.connections.items() if v > cutoff}

    def get_traffic_stats(self) -> dict:
        now = time.time()
        uptime = now - (self.stats.start_time or now)
        bytes_per_sec = int(self.stats.total_bytes / uptime) if uptime > 0 else 0
        packets_per_sec = int(self.stats.total_packets / uptime) if uptime > 0 else 0

        return {
            "total_packets": self.stats.total_packets,
            "tcp_count": self.stats.tcp_count,
            "udp_count": self.stats.udp_count,
            "icmp_count": self.stats.icmp_count,
            "other_count": self.stats.other_count,
            "total_bytes": self.stats.total_bytes,
            "active_connections": len(self.connections),
            "uptime": int(uptime),
            "bytes_per_sec": bytes_per_sec,
            "packets_per_sec": packets_per_sec,
            "unique_ips": len(self.ip_packet_count),
        }

    def get_bandwidth_samples(self) -> list:
        return self.bandwidth_samples[-60:]
