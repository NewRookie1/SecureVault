from models import PacketInfo


class PacketParser:
    @staticmethod
    def parse(packet_info: PacketInfo) -> dict:
        return {
            "timestamp": packet_info.timestamp,
            "src_ip": packet_info.src_ip,
            "dst_ip": packet_info.dst_ip,
            "protocol": packet_info.protocol,
            "src_port": packet_info.src_port,
            "dst_port": packet_info.dst_port,
            "size": packet_info.size,
            "ttl": packet_info.ttl,
            "flags": packet_info.flags,
            "info": packet_info.info,
        }

    @staticmethod
    def is_local_ip(ip: str) -> bool:
        if ip.startswith("192.168.") or ip.startswith("10."):
            return True
        if ip.startswith("172.") and 16 <= int(ip.split(".")[1]) <= 31:
            return True
        return ip == "127.0.0.1"

    @staticmethod
    def get_connection_key(src_ip: str, dst_ip: str, protocol: str) -> str:
        parts = sorted([src_ip, dst_ip])
        return f"{parts[0]}-{parts[1]}-{protocol}"
