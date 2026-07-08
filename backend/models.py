from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional


@dataclass
class PacketInfo:
    timestamp: float
    src_ip: str
    dst_ip: str
    protocol: str
    src_port: Optional[int] = None
    dst_port: Optional[int] = None
    size: int = 0
    ttl: Optional[int] = None
    flags: Optional[str] = None
    info: str = ""


@dataclass
class Alert:
    timestamp: float
    type: str
    severity: str  # low, medium, high
    message: str
    source_ip: Optional[str] = None
    details: Optional[str] = None


@dataclass
class TrafficStats:
    total_packets: int = 0
    tcp_count: int = 0
    udp_count: int = 0
    icmp_count: int = 0
    other_count: int = 0
    total_bytes: int = 0
    active_connections: int = 0
    start_time: Optional[float] = None
    current_time: Optional[float] = None
