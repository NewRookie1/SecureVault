# SecureVault — Network Traffic Monitoring & Visualization Dashboard

## Project Overview

A real-time network packet monitoring and visualization tool built with Python (FastAPI) and React.js. The application captures network packets (simulated or real via Scapy), analyzes them, and displays interactive visualizations through a web dashboard. Designed for network monitoring, learning, and defensive security on networks you own or are authorized to monitor.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React 18)                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────┐  │
│  │ Overview │ │ Live     │ │ Protocol │ │ Traffic       │  │
│  │ Dashboard│ │ Packets  │ │ Doughnut │ │ Timeline      │  │
│  ├──────────┤ ├──────────┤ ├──────────┤ ├───────────────┤  │
│  │ Topology │ │ Top      │ │ Packet   │ │ Bandwidth     │  │
│  │ Graph    │ │ Talkers  │ │ Size Hist│ │ + Alerts      │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────────┘  │
│                        │ WebSocket                          │
└────────────────────────┼────────────────────────────────────┘
                         │ ws://localhost:8000/ws
┌────────────────────────┼────────────────────────────────────┐
│                    Backend (FastAPI + Python)                │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌───────────┐ │
│  │ Packet   │→ │ Analyzer  │→ │ Alert    │→ │ WebSocket │ │
│  │ Capture  │  │ + Stats   │  │ Engine   │  │ Broadcast │ │
│  ├──────────┤  ├───────────┤  ├──────────┤  ├───────────┤ │
│  │ Packet   │→ │ SQLite DB │← │ Alert    │  │ REST API  │ │
│  │ Parser   │  │ (storage) │  │ Manager  │  │ /api/*    │ │
│  └──────────┘  └───────────┘  └──────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────┘
```

**Data Flow:**
1. Packet capture (simulated or Scapy) generates `PacketInfo` objects
2. Packets are queued and processed asynchronously
3. Each packet is stored in SQLite + analyzed for stats and alerts
4. Every 500ms, aggregated stats are broadcast via WebSocket to all clients
5. React dashboard receives updates and re-renders visualizations

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Backend | Python 3.12 | Core logic |
| Web Framework | FastAPI 0.104 | REST API + WebSocket server |
| Packet Capture | Scapy 2.5 (optional) | Real network packet capture |
| Database | SQLite 3 | Persistent storage |
| Real-time | WebSocket (via FastAPI) | Push updates to dashboard |
| Frontend | React 18 | UI framework |
| Charts | Chart.js 4 + react-chartjs-2 | Donut, bar, line, histogram |
| Network Graph | Cytoscape.js 3 + react-cytoscapejs | Interactive topology |
| Styling | Tailwind CSS 3 | Dark theme UI |
| HTTP Server | Uvicorn | ASGI server |

## File Structure

```
SecureVault/
├── backend/
│   ├── main.py              # FastAPI server entry point (port 8000)
│   ├── packet_capture.py    # Packet capture (Scapy or simulated)
│   ├── packet_parser.py     # Packet info extraction utilities
│   ├── database.py          # SQLite CRUD + analytical queries
│   ├── analyzer.py          # Traffic analysis + alert detection
│   ├── alerts.py            # Alert manager with dedup cooldowns
│   ├── models.py            # PacketInfo, Alert, TrafficStats dataclasses
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── public/index.html    # HTML entry point
│   ├── src/
│   │   ├── index.js         # React entry
│   │   ├── index.css        # Tailwind directives
│   │   ├── App.js           # Main dashboard with view routing
│   │   ├── contexts/
│   │   │   └── WebSocketContext.js  # WebSocket provider + hook
│   │   ├── services/
│   │   │   └── api.js       # REST API client
│   │   └── components/
│   │       ├── Sidebar.js              # Navigation + export
│   │       ├── OverviewDashboard.js     # 8 metric stat cards
│   │       ├── LivePacketMonitor.js     # Packet table (search/filter/sort)
│   │       ├── ProtocolDistribution.js  # Doughnut chart
│   │       ├── TrafficTimeline.js       # Line chart (packets/sec)
│   │       ├── NetworkTopology.js       # Cytoscape interactive graph
│   │       ├── TopTalkers.js            # Horizontal bar chart
│   │       ├── PacketSizeDistribution.js # Histogram
│   │       ├── BandwidthMonitor.js      # Upload/download line chart
│   │       ├── AlertCenter.js           # Alert feed with filter/expand
│   │       └── serviceWorker.js
│   ├── package.json
│   ├── tailwind.config.js
│   └── postcss.config.js
├── data/                    # SQLite database location
├── docs/
├── .vscode/settings.json    # Pylance config
├── .gitignore
├── README.md
├── start-backend.bat
└── start-frontend.bat
```

## Backend API Endpoints

### REST Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/stats` | Aggregated traffic statistics |
| GET | `/api/packets?limit=100&offset=0` | Recent packets |
| GET | `/api/protocols` | Protocol distribution counts |
| GET | `/api/top-talkers?limit=10` | Most active IPs |
| GET | `/api/timeline?minutes=5` | Time-series packet counts |
| GET | `/api/size-distribution` | Packet size histogram bins |
| GET | `/api/alerts?limit=50` | Recent alerts |
| GET | `/api/connections?seconds=60` | Active connections (src/dst/proto) |
| GET | `/api/bandwidth` | Bandwidth samples (bytes/sec) |
| POST | `/api/export?format=json` | Export packets as JSON |
| POST | `/api/export?format=csv` | Export packets as CSV |
| POST | `/api/capture/pause` | Pause packet capture |
| POST | `/api/capture/resume` | Resume packet capture |

### WebSocket

| Path | Direction | Message Types |
|------|-----------|---------------|
| `/ws` | Server→Client | `{ type: "update", stats, protocol_distribution, top_talkers, size_distribution, alerts, bandwidth, timeline, connections }` |
| `/ws` | Client→Server | `{ action: "get_initial" }`, `{ action: "pause" }`, `{ action: "resume" }` |

Broadcasts every **500ms** to all connected clients.

## Dashboard Views

### 1. Overview Dashboard
8 stat cards in a 4x2 grid: Total Packets, Bandwidth (KBps/MBps), Devices, Alerts, TCP Count, UDP Count, ICMP Count, Uptime. All from WebSocket `stats`.

### 2. Live Packet Monitor
Table with columns: Time, Source IP, Destination IP, Protocol, Size, Info. Features: search by IP/protocol, protocol filter dropdown, column sort (asc/desc), pause/resume capture.

### 3. Protocol Distribution
Doughnut/Donut chart using Chart.js. Shows TCP/UDP/ICMP/Other breakdown with percentages.

### 4. Traffic Timeline
Line chart (Chart.js) plotting packets per second over the last 2 minutes.

### 5. Network Topology
Interactive graph using Cytoscape.js. Nodes = devices, edges = connections. Color-coded by type (Local, DNS, Web, CDN, Cloud, Remote). Node size weighted by traffic volume. Layout: CoSE (force-directed). Incremental node/edge addition from WebSocket data.

### 6. Top Talkers
Horizontal bar chart (Chart.js) showing top 10 most active IPs by packet count.

### 7. Packet Size Distribution
Vertical bar chart (Chart.js) with 4 bins: 0-100B, 100-500B, 500-1000B, 1000+.

### 8. Bandwidth Monitor
Dual-line chart (Chart.js) showing download and upload KB/s over time.

### 9. Alert Center
Card-based alert feed with severity color coding (high=red, medium=yellow, low=blue). Features: severity filter buttons (All/High/Medium/Low), expandable details, auto-deduplication via cooldown timer.

## Alert Detection Logic (analyzer.py)

| Alert Type | Trigger | Severity |
|-----------|---------|----------|
| `port_scan` | 10+ unique destination ports from one IP in last 50 packets | high |
| `high_traffic` | 1000+ packets from a single source IP | medium |
| `large_icmp` | ICMP packet > 1000 bytes | medium |

Alert manager applies a 10-second cooldown per type+source to prevent spam.

## Packet Capture

### Simulated Mode (default)
Generates realistic fake traffic using 18 IPs (local + well-known services), weighted protocol distribution (65% TCP, 25% UDP, 10% ICMP), random ports, exponential packet sizes (40-1500 bytes), and variable inter-packet delay (10-500ms). Works immediately — no admin required.

### Scapy Mode (`--scapy`)
Captures real network packets using Scapy. Requires admin/root. Specify interface with `--interface eth0`.

## Database Schema

```sql
CREATE TABLE packets (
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

CREATE TABLE alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp REAL NOT NULL,
    type TEXT NOT NULL,
    severity TEXT NOT NULL,
    message TEXT NOT NULL,
    source_ip TEXT,
    details TEXT
);
```

Auto-cleanup: data older than 24 hours is deleted every 5 minutes.

## Frontend State Management

- Single `WebSocketContext` wraps the entire app
- `useWebSocket()` hook provides `{ data, connected, sendAction }`
- `data` is updated every 500ms with full stats snapshot
- Each component receives `data` prop and extracts what it needs
- `api.js` provides REST fallback for initial loads (e.g., packet history)

## How to Run

### Prerequisites
- Python 3.8+
- Node.js 16+
- npm

### Terminal 1 — Backend
```bash
cd backend
pip install -r requirements.txt
python main.py
# Opens on http://localhost:8000
# Add --scapy --interface eth0 for real capture
```

### Terminal 2 — Frontend
```bash
cd frontend
npm install
npm start
# Opens on http://localhost:3000
```

The frontend dev server at port 3000 connects to the backend at port 8000.

## Key Decisions & Design Notes

1. **Simulated capture by default** — The app is immediately usable without admin rights. Users can demo the entire dashboard without installing npcap/WinPcap.

2. **WebSocket push vs polling** — Server pushes aggregated stats every 500ms. Each message is a complete snapshot, so the frontend is stateless and reconnect-safe. On connect, the client requests `get_initial` for immediate data.

3. **No ORM** — Raw SQLite queries keep things fast and simple. The database is append-only for packets (no updates, no deletes except cleanup).

4. **Cytoscape.js manual diffing** — Only new nodes/edges are added incrementally, preserving existing positions. The layout only re-runs when new nodes appear.

5. **Alert cooldowns** — 10-second dedup per alert type + source IP prevents alert storms while still catching repeat offenders.

6. **Dark theme only** — Surface color palette (`#020617` to `#0f172a` to `#1e293b`) with indigo accent (`#6366f1`). Clean, modern, easy on the eyes for长时间 monitoring.

## Optional Enhancements (not implemented)

- Geo-IP map (MaxMind GeoLite2 + Leaflet)
- User authentication
- Historical statistics (hourly/daily aggregates)
- PDF report generation
- Real PCAP file import/export
- Email/Slack alert notifications
- Multi-interface capture
- DNS query logging
- Bandwidth throttling alerts
