import React from "react";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: "📊" },
  { id: "packets", label: "Live Packets", icon: "📦" },
  { id: "protocols", label: "Protocols", icon: "📈" },
  { id: "topology", label: "Topology", icon: "🌐" },
  { id: "talkers", label: "Top Talkers", icon: "🗣️" },
  { id: "bandwidth", label: "Bandwidth", icon: "⚡" },
  { id: "alerts", label: "Alerts", icon: "🔔" },
];

export default function Sidebar({ activeView, setActiveView, connected, darkMode, toggleDarkMode, onExport }) {
  return (
    <div className="w-64 bg-surface-800 border-r border-surface-700/50 flex flex-col h-screen">
      <div className="p-5 border-b border-surface-700/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-lg font-bold">S</span>
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-tight">SecureVault</h1>
            <p className="text-surface-400 text-xs">Network Monitor</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeView === item.id
                ? "bg-primary-600/20 text-primary-300 border border-primary-500/20"
                : "text-surface-300 hover:bg-surface-700/50 hover:text-white"
            }`}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-surface-700/50 space-y-2">
        <div className="flex items-center gap-2 px-3 py-2">
          <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-400" : "bg-red-400"}`} />
          <span className="text-xs text-surface-400">{connected ? "Connected" : "Disconnected"}</span>
        </div>
        <button
          onClick={onExport}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-surface-300 hover:bg-surface-700/50 hover:text-white transition-colors"
        >
          <span>📥</span>
          <span>Export Data</span>
        </button>
      </div>
    </div>
  );
}
