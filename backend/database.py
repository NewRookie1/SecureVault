import sqlite3
import time
import os
from typing import List, Optional

from models import PacketInfo, Alert


class Database:
    def __init__(self, db_path: str = "../data/network_monitor.db"):
        self.db_path = db_path
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        self.conn: Optional[sqlite3.Connection] = None
        self._init_db()

    def _init_db(self):
        self.conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        cursor = self.conn.cursor()
        cursor.executescript("""
            CREATE TABLE IF NOT EXISTS packets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp REAL NOT NULL,
                src_ip TEXT NOT NULL,
                dst_ip TEXT NOT NULL,
                protocol TEXT NOT NULL,
                src_port INTEGER,
                dst_port INTEGER,
                size INTEGER DEFAULT 0,
                ttl INTEGER,
                flags TEXT,
                info TEXT
            );
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp REAL NOT NULL,
                type TEXT NOT NULL,
                severity TEXT NOT NULL,
                message TEXT NOT NULL,
                source_ip TEXT,
                details TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_packets_timestamp ON packets(timestamp);
            CREATE INDEX IF NOT EXISTS idx_packets_protocol ON packets(protocol);
            CREATE INDEX IF NOT EXISTS idx_alerts_timestamp ON alerts(timestamp);
        """)
        self.conn.commit()

    def insert_packet(self, packet: PacketInfo):
        cursor = self.conn.cursor()
        cursor.execute(
            """INSERT INTO packets 
               (timestamp, src_ip, dst_ip, protocol, src_port, dst_port, size, ttl, flags, info)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                packet.timestamp,
                packet.src_ip,
                packet.dst_ip,
                packet.protocol,
                packet.src_port,
                packet.dst_port,
                packet.size,
                packet.ttl,
                packet.flags,
                packet.info,
            ),
        )
        self.conn.commit()

    def insert_alert(self, alert: Alert):
        cursor = self.conn.cursor()
        cursor.execute(
            """INSERT INTO alerts (timestamp, type, severity, message, source_ip, details)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                alert.timestamp,
                alert.type,
                alert.severity,
                alert.message,
                alert.source_ip,
                alert.details,
            ),
        )
        self.conn.commit()

    def get_packets(self, limit: int = 100, offset: int = 0) -> List[dict]:
        cursor = self.conn.cursor()
        cursor.execute(
            "SELECT * FROM packets ORDER BY timestamp DESC LIMIT ? OFFSET ?",
            (limit, offset),
        )
        return [dict(row) for row in cursor.fetchall()]

    def get_packets_since(self, since: float) -> List[dict]:
        cursor = self.conn.cursor()
        cursor.execute(
            "SELECT * FROM packets WHERE timestamp > ? ORDER BY timestamp ASC",
            (since,),
        )
        return [dict(row) for row in cursor.fetchall()]

    def get_stats(self) -> dict:
        cursor = self.conn.cursor()
        result = {"total_packets": 0, "total_tcp": 0, "total_udp": 0, "total_icmp": 0, "total_other": 0, "total_bytes": 0}

        cursor.execute("SELECT COUNT(*) as cnt FROM packets")
        row = cursor.fetchone()
        result["total_packets"] = row["cnt"] if row else 0

        for proto in ["TCP", "UDP", "ICMP"]:
            cursor.execute("SELECT COUNT(*) as cnt, SUM(size) as total FROM packets WHERE protocol=?", (proto,))
            row = cursor.fetchone()
            result[f"total_{proto.lower()}"] = row["cnt"] if row else 0
            if proto == "TCP":
                result["total_bytes"] = (result.get("total_bytes", 0) or 0) + (row["total"] if row and row["total"] else 0)
            elif proto == "UDP":
                result["total_bytes"] = (result.get("total_bytes", 0) or 0) + (row["total"] if row and row["total"] else 0)
            elif proto == "ICMP":
                result["total_bytes"] = (result.get("total_bytes", 0) or 0) + (row["total"] if row and row["total"] else 0)

        cursor.execute("SELECT COUNT(*) as cnt FROM packets WHERE protocol NOT IN ('TCP', 'UDP', 'ICMP')")
        row = cursor.fetchone()
        result["total_other"] = row["cnt"] if row else 0

        cursor.execute("SELECT COUNT(DISTINCT src_ip) as cnt FROM packets")
        row = cursor.fetchone()
        result["unique_ips"] = row["cnt"] if row else 0

        return result

    def get_protocol_distribution(self) -> list:
        cursor = self.conn.cursor()
        cursor.execute(
            "SELECT protocol, COUNT(*) as count, SUM(size) as bytes FROM packets GROUP BY protocol ORDER BY count DESC"
        )
        return [dict(row) for row in cursor.fetchall()]

    def get_top_talkers(self, limit: int = 10) -> list:
        cursor = self.conn.cursor()
        cursor.execute(
            """SELECT ip, COUNT(*) as count, SUM(bytes) as bytes FROM (
                SELECT src_ip as ip, size as bytes FROM packets
                UNION ALL
                SELECT dst_ip as ip, size as bytes FROM packets
            ) GROUP BY ip ORDER BY count DESC LIMIT ?""",
            (limit,),
        )
        return [dict(row) for row in cursor.fetchall()]

    def get_traffic_timeline(self, since: float) -> list:
        cursor = self.conn.cursor()
        cursor.execute(
            """SELECT CAST(timestamp AS INTEGER) as ts_sec, COUNT(*) as count, SUM(size) as bytes
               FROM packets WHERE timestamp > ?
               GROUP BY ts_sec ORDER BY ts_sec ASC""",
            (since,),
        )
        return [dict(row) for row in cursor.fetchall()]

    def get_size_distribution(self) -> list:
        cursor = self.conn.cursor()
        cursor.execute("""
            SELECT 
                CASE 
                    WHEN size <= 100 THEN '0-100'
                    WHEN size <= 500 THEN '100-500'
                    WHEN size <= 1000 THEN '500-1000'
                    ELSE '1000+'
                END as size_range,
                COUNT(*) as count
            FROM packets
            GROUP BY size_range
            ORDER BY 
                CASE size_range
                    WHEN '0-100' THEN 1
                    WHEN '100-500' THEN 2
                    WHEN '500-1000' THEN 3
                    WHEN '1000+' THEN 4
                END
        """)
        return [dict(row) for row in cursor.fetchall()]

    def get_alerts(self, limit: int = 50) -> list:
        cursor = self.conn.cursor()
        cursor.execute(
            "SELECT * FROM alerts ORDER BY timestamp DESC LIMIT ?",
            (limit,),
        )
        return [dict(row) for row in cursor.fetchall()]

    def get_active_connections(self, since: float) -> list:
        cursor = self.conn.cursor()
        cursor.execute(
            """SELECT src_ip, dst_ip, protocol, COUNT(*) as count, SUM(size) as bytes
               FROM packets WHERE timestamp > ?
               GROUP BY src_ip, dst_ip, protocol
               ORDER BY count DESC LIMIT 50""",
            (since,),
        )
        return [dict(row) for row in cursor.fetchall()]

    def cleanup_old_data(self, retain_hours: int = 24):
        cutoff = time.time() - (retain_hours * 3600)
        cursor = self.conn.cursor()
        cursor.execute("DELETE FROM packets WHERE timestamp < ?", (cutoff,))
        cursor.execute("DELETE FROM alerts WHERE timestamp < ?", (cutoff,))
        self.conn.commit()

    def close(self):
        if self.conn:
            self.conn.close()
