import asyncio
import json
import time
import argparse
from contextlib import asynccontextmanager
from typing import List

import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from models import PacketInfo, Alert
from packet_capture import PacketCapture
from packet_parser import PacketParser
from database import Database
from analyzer import Analyzer
from alerts import AlertManager


class ConnectionManager:
    def __init__(self):
        self.connections: List[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.connections.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self.connections:
            self.connections.remove(ws)

    async def broadcast(self, message: dict):
        dead = []
        for ws in self.connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)

    async def broadcast_json(self, data: str):
        dead = []
        for ws in self.connections:
            try:
                await ws.send_text(data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)


db = Database()
analyzer = Analyzer()
alert_manager = AlertManager()
connection_manager = ConnectionManager()
packet_capture = PacketCapture(use_scapy=False)
packet_queue: asyncio.Queue = asyncio.Queue(maxsize=10000)
broadcast_interval = 0.5


def on_packet_captured(packet: PacketInfo):
    try:
        packet_queue.put_nowait(packet)
    except asyncio.QueueFull:
        pass


packet_capture.set_callback(on_packet_captured)


async def packet_processor():
    while True:
        packet = await packet_queue.get()
        db.insert_packet(packet)
        alerts = analyzer.analyze(packet)
        for alert_data in alerts:
            alert = alert_manager.add_alert(alert_data)
            if alert:
                db.insert_alert(alert)


async def stats_broadcaster():
    last_cleanup = time.time()
    while True:
        await asyncio.sleep(broadcast_interval)

        stats = analyzer.get_traffic_stats()
        protocol_dist = db.get_protocol_distribution()
        top_talkers = db.get_top_talkers(10)
        size_dist = db.get_size_distribution()
        recent_alerts = alert_manager.get_recent_alerts(10)
        bandwidth = analyzer.get_bandwidth_samples()

        now = time.time()
        timeline = db.get_traffic_timeline(now - 120)
        connections = db.get_active_connections(now - 60)

        message = json.dumps({
            "type": "update",
            "stats": stats,
            "protocol_distribution": protocol_dist,
            "top_talkers": top_talkers,
            "size_distribution": size_dist,
            "alerts": recent_alerts,
            "bandwidth": bandwidth,
            "timeline": timeline,
            "connections": connections,
        })

        await connection_manager.broadcast_json(message)

        if now - last_cleanup > 300:
            db.cleanup_old_data()
            last_cleanup = now


@asynccontextmanager
async def lifespan(app: FastAPI):
    processor_task = asyncio.create_task(packet_processor())
    broadcaster_task = asyncio.create_task(stats_broadcaster())
    await packet_capture.start()
    yield
    packet_capture.running = False
    processor_task.cancel()
    broadcaster_task.cancel()
    try:
        await processor_task
    except asyncio.CancelledError:
        pass
    try:
        await broadcaster_task
    except asyncio.CancelledError:
        pass
    db.close()


app = FastAPI(title="Network Traffic Monitor", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/stats")
async def get_stats():
    stats = analyzer.get_traffic_stats()
    db_stats = db.get_stats()
    return {**stats, **db_stats}


@app.get("/api/packets")
async def get_packets(limit: int = 100, offset: int = 0):
    return db.get_packets(limit, offset)


@app.get("/api/protocols")
async def get_protocols():
    return db.get_protocol_distribution()


@app.get("/api/top-talkers")
async def get_top_talkers(limit: int = 10):
    return db.get_top_talkers(limit)


@app.get("/api/timeline")
async def get_timeline(minutes: int = 5):
    since = time.time() - (minutes * 60)
    return db.get_traffic_timeline(since)


@app.get("/api/size-distribution")
async def get_size_distribution():
    return db.get_size_distribution()


@app.get("/api/alerts")
async def get_alerts(limit: int = 50):
    return db.get_alerts(limit)


@app.get("/api/connections")
async def get_connections(seconds: int = 60):
    since = time.time() - seconds
    return db.get_active_connections(since)


@app.get("/api/bandwidth")
async def get_bandwidth():
    return analyzer.get_bandwidth_samples()


@app.post("/api/export")
async def export_data(format: str = Query("json", pattern="^(json|csv)$")):
    packets = db.get_packets(limit=10000)
    if format == "csv":
        import io
        import csv
        output = io.StringIO()
        if packets:
            writer = csv.DictWriter(output, fieldnames=packets[0].keys())
            writer.writeheader()
            writer.writerows(packets)
        return JSONResponse(
            content=output.getvalue(),
            headers={"Content-Type": "text/csv", "Content-Disposition": "attachment; filename=packets.csv"},
        )
    return packets


@app.post("/api/capture/pause")
async def pause_capture():
    packet_capture.pause()
    return {"status": "paused"}


@app.post("/api/capture/resume")
async def resume_capture():
    packet_capture.resume()
    return {"status": "resumed"}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await connection_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("action") == "pause":
                    packet_capture.pause()
                elif msg.get("action") == "resume":
                    packet_capture.resume()
                elif msg.get("action") == "get_initial":
                    stats = analyzer.get_traffic_stats()
                    protocol_dist = db.get_protocol_distribution()
                    top_talkers = db.get_top_talkers(10)
                    size_dist = db.get_size_distribution()
                    recent_alerts = alert_manager.get_recent_alerts(10)
                    bandwidth = analyzer.get_bandwidth_samples()
                    now = time.time()
                    timeline = db.get_traffic_timeline(now - 120)
                    connections = db.get_active_connections(now - 60)

                    await websocket.send_json({
                        "type": "initial",
                        "stats": stats,
                        "protocol_distribution": protocol_dist,
                        "top_talkers": top_talkers,
                        "size_distribution": size_dist,
                        "alerts": recent_alerts,
                        "bandwidth": bandwidth,
                        "timeline": timeline,
                        "connections": connections,
                    })
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        connection_manager.disconnect(websocket)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Network Traffic Monitor Backend")
    parser.add_argument("--host", default="0.0.0.0", help="Host to bind to")
    parser.add_argument("--port", type=int, default=8000, help="Port to bind to")
    parser.add_argument("--scapy", action="store_true", help="Use Scapy for real packet capture")
    parser.add_argument("--interface", help="Network interface to capture from (requires --scapy)")
    args = parser.parse_args()

    if args.scapy:
        packet_capture.use_scapy = True
        packet_capture.interface = args.interface
        print(f"Using Scapy for packet capture on interface: {args.interface or 'default'}")

    uvicorn.run(app, host=args.host, port=args.port)
