# SecureVault - Network Traffic Monitoring & Visualization Dashboard

A real-time network packet monitoring and visualization tool built with Python (FastAPI) and React.js.

## Architecture

```
Network Interface
        |
    Scapy / Simulated Capture
        |
    Packet Parser
        |
    Data Analyzer + Alert Engine
        |
    SQLite DB + WebSocket Broadcaster
        |
    FastAPI Backend (8000)
        |
    WebSocket API
        |
    React Dashboard (3000)
```

## Dashboard Modules

| Module | Description |
|--------|-------------|
| **Overview Dashboard** | Key metrics: packets, bandwidth, devices, alerts, protocol counts, uptime |
| **Live Packet Monitor** | Real-time packet table with search, filter, sort, pause/resume |
| **Protocol Distribution** | Donut chart showing TCP/UDP/ICMP breakdown |
| **Traffic Timeline** | Live line chart of packets per second |
| **Network Topology** | Interactive Cytoscape.js graph of device communications |
| **Top Talkers** | Horizontal bar chart of most active IPs |
| **Packet Size Distribution** | Histogram of packet size ranges |
| **Bandwidth Monitor** | Upload/download line chart |
| **Alert Center** | Log of security alerts (port scans, high traffic, large ICMP) |

## Tech Stack

- **Backend:** Python, FastAPI, WebSockets, Scapy, SQLite
- **Frontend:** React 18, Chart.js, Cytoscape.js, Tailwind CSS
- **Real-time:** WebSocket push updates every 500ms

## Quick Start

### Prerequisites

- Python 3.8+
- Node.js 16+
- npm

### 1. Start Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

Options:
- `--host 0.0.0.0 --port 8000` (default)
- `--scapy` to use real packet capture (requires admin/root)
- `--interface eth0` to specify network interface

### 2. Start Frontend

```bash
cd frontend
npm install
npm start
```

Opens at `http://localhost:3000`

### 3. Open Dashboard

Navigate to `http://localhost:3000`

## Features

- **Simulated capture mode** works immediately without admin rights
- **Real Scapy mode** for live network monitoring
- **WebSocket-based real-time updates** to all connected clients
- **SQLite storage** with 24-hour data retention
- **Alert engine** detects port scans, high traffic spikes, large ICMP packets
- **Export to JSON/CSV** for offline analysis
- **Responsive dark UI** with Tailwind CSS

## Security Alerts

The analyzer generates alerts for:
- **Port Scan Detection**: 10+ unique destination ports from one IP within 50 packets
- **High Traffic**: 1000+ packets from a single IP
- **Large ICMP Packets**: ICMP packets exceeding 1000 bytes (potential DoS indicator)

## Export

Click "Export Data" in the sidebar to download captured packets as JSON.
"# SecureVault" 
"# SecureVault" 
