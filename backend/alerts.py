import time
from typing import Callable, Optional

from models import Alert


class AlertManager:
    def __init__(self, alert_callback: Optional[Callable[[Alert], None]] = None):
        self.callback = alert_callback
        self.alerts: list = []
        self.cooldowns: dict = {}
        self.max_alerts = 200

    def add_alert(self, alert_data: dict) -> Alert:
        cooldown_key = f"{alert_data.get('type')}-{alert_data.get('source_ip', '')}"
        now = time.time()

        if cooldown_key in self.cooldowns:
            if now - self.cooldowns[cooldown_key] < 10:
                return None

        self.cooldowns[cooldown_key] = now

        alert = Alert(
            timestamp=now,
            type=alert_data.get("type", "unknown"),
            severity=alert_data.get("severity", "low"),
            message=alert_data.get("message", ""),
            source_ip=alert_data.get("source_ip"),
            details=alert_data.get("details"),
        )

        self.alerts.append({
            "timestamp": alert.timestamp,
            "type": alert.type,
            "severity": alert.severity,
            "message": alert.message,
            "source_ip": alert.source_ip,
            "details": alert.details,
        })

        if len(self.alerts) > self.max_alerts:
            self.alerts = self.alerts[-self.max_alerts:]

        if self.callback:
            self.callback(alert)

        return alert

    def get_recent_alerts(self, limit: int = 20) -> list:
        return list(reversed(self.alerts[-limit:]))

    def get_alert_count(self) -> int:
        return len(self.alerts)

    def get_high_severity_count(self) -> int:
        return sum(1 for a in self.alerts if a["severity"] == "high")
