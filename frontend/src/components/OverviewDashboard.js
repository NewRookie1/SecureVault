import React from "react";

function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-surface-800 rounded-xl p-4 border border-surface-700/50 hover:border-primary-500/30 transition-all">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-surface-200 text-sm font-medium">{label}</p>
          <p className="text-white text-2xl font-bold mt-1">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color} bg-opacity-20`}>
          <span className="text-2xl">{icon}</span>
        </div>
      </div>
    </div>
  );
}

export default function OverviewDashboard({ data }) {
  if (!data) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1,2,3,4,5,6,7,8].map(i => (
          <div key={i} className="bg-surface-800 rounded-xl p-4 border border-surface-700/50 animate-pulse h-24" />
        ))}
      </div>
    );
  }

  const stats = data.stats || {};
  const totalPackets = (stats.total_packets || 0).toLocaleString();
  const bandwidth = stats.bytes_per_sec
    ? stats.bytes_per_sec > 1e6
      ? `${(stats.bytes_per_sec / 1e6).toFixed(1)} Mbps`
      : `${(stats.bytes_per_sec / 1e3).toFixed(1)} Kbps`
    : "0 Bps";
  const devices = stats.unique_ips || 0;
  const alerts = data.alerts ? data.alerts.length : 0;
  const tcpCount = (stats.tcp_count || 0).toLocaleString();
  const udpCount = (stats.udp_count || 0).toLocaleString();
  const icmpCount = (stats.icmp_count || 0).toLocaleString();
  const uptime = stats.uptime
    ? `${Math.floor(stats.uptime / 60)}m ${stats.uptime % 60}s`
    : "0s";

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatCard label="Total Packets" value={totalPackets} icon="📦" color="bg-blue-500" />
      <StatCard label="Bandwidth" value={bandwidth} icon="📊" color="bg-green-500" />
      <StatCard label="Devices" value={devices} icon="💻" color="bg-purple-500" />
      <StatCard label="Alerts" value={alerts} icon="🔔" color="bg-red-500" />
      <StatCard label="TCP" value={tcpCount} icon="🔵" color="bg-cyan-500" />
      <StatCard label="UDP" value={udpCount} icon="🟢" color="bg-teal-500" />
      <StatCard label="ICMP" value={icmpCount} icon="🟡" color="bg-yellow-500" />
      <StatCard label="Uptime" value={uptime} icon="⏱️" color="bg-orange-500" />
    </div>
  );
}
