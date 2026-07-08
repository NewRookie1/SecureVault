import React, { useState, useCallback } from "react";
import { WebSocketProvider, useWebSocket } from "./contexts/WebSocketContext";
import { api } from "./services/api";
import Sidebar from "./components/Sidebar";
import OverviewDashboard from "./components/OverviewDashboard";
import LivePacketMonitor from "./components/LivePacketMonitor";
import ProtocolDistribution from "./components/ProtocolDistribution";
import TrafficTimeline from "./components/TrafficTimeline";
import NetworkTopology from "./components/NetworkTopology";
import TopTalkers from "./components/TopTalkers";
import PacketSizeDistribution from "./components/PacketSizeDistribution";
import BandwidthMonitor from "./components/BandwidthMonitor";
import AlertCenter from "./components/AlertCenter";

function Dashboard() {
  const { data, connected } = useWebSocket();
  const [activeView, setActiveView] = useState("overview");

  const handleExport = useCallback(async () => {
    try {
      const blob = await api.exportData("json");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `network-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
    }
  }, []);

  const renderView = () => {
    switch (activeView) {
      case "overview":
        return (
          <div className="space-y-6">
            <OverviewDashboard data={data} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ProtocolDistribution data={data} />
              <TrafficTimeline data={data} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TopTalkers data={data} />
              <PacketSizeDistribution data={data} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BandwidthMonitor data={data} />
              <AlertCenter data={data} compact />
            </div>
          </div>
        );
      case "packets":
        return <LivePacketMonitor wsData={data} />;
      case "protocols":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ProtocolDistribution data={data} />
            <TrafficTimeline data={data} />
          </div>
        );
      case "topology":
        return <NetworkTopology data={data} />;
      case "talkers":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TopTalkers data={data} />
            <PacketSizeDistribution data={data} />
          </div>
        );
      case "bandwidth":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BandwidthMonitor data={data} />
            <TrafficTimeline data={data} />
          </div>
        );
      case "alerts":
        return <AlertCenter data={data} />;
      default:
        return <OverviewDashboard data={data} />;
    }
  };

  return (
    <div className="flex h-screen bg-surface-900 text-white">
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        connected={connected}
        onExport={handleExport}
      />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white capitalize">
              {activeView === "overview" ? "Overview Dashboard" : activeView.charAt(0).toUpperCase() + activeView.slice(1)}
            </h2>
            <p className="text-surface-400 text-sm mt-1">
              {activeView === "overview" && "Real-time network traffic monitoring and analysis"}
              {activeView === "packets" && "Live packet capture with search and filter"}
              {activeView === "protocols" && "Protocol distribution and traffic timeline"}
              {activeView === "topology" && "Interactive network topology graph"}
              {activeView === "talkers" && "Most active devices on the network"}
              {activeView === "bandwidth" && "Upload and download bandwidth monitoring"}
              {activeView === "alerts" && "Security alerts and anomalous traffic detection"}
            </p>
          </div>
          <div key={activeView}>{renderView()}</div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <WebSocketProvider>
      <Dashboard />
    </WebSocketProvider>
  );
}
