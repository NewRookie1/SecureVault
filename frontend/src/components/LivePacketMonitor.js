import React, { useState, useEffect, useMemo } from "react";
import { api } from "../services/api";

export default function LivePacketMonitor({ wsData }) {
  const [packets, setPackets] = useState([]);
  const [search, setSearch] = useState("");
  const [protocolFilter, setProtocolFilter] = useState("ALL");
  const [paused, setPaused] = useState(false);
  const [sortField, setSortField] = useState("timestamp");
  const [sortDir, setSortDir] = useState("desc");

  useEffect(() => {
    api.getPackets(200).then(setPackets).catch(() => {});
  }, []);

  useEffect(() => {
    if (paused || !wsData) return;
    const newPackets = wsData.packets || [];
    if (newPackets.length > 0) {
      setPackets((prev) => {
        const combined = [...newPackets, ...prev];
        return combined.slice(0, 500);
      });
    }
  }, [wsData, paused]);

  const filtered = useMemo(() => {
    let result = [...packets];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          (p.src_ip && p.src_ip.toLowerCase().includes(q)) ||
          (p.dst_ip && p.dst_ip.toLowerCase().includes(q)) ||
          (p.protocol && p.protocol.toLowerCase().includes(q)) ||
          (p.info && p.info.toLowerCase().includes(q))
      );
    }
    if (protocolFilter !== "ALL") {
      result = result.filter((p) => p.protocol === protocolFilter);
    }
    result.sort((a, b) => {
      const av = a[sortField] || 0;
      const bv = b[sortField] || 0;
      return sortDir === "asc" ? (av > bv ? 1 : -1) : av < bv ? 1 : -1;
    });
    return result.slice(0, 100);
  }, [packets, search, protocolFilter, sortField, sortDir]);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const handlePause = () => {
    setPaused(true);
    api.pauseCapture();
  };
  const handleResume = () => {
    setPaused(false);
    api.resumeCapture();
  };

  const getProtocolColor = (proto) => {
    switch (proto) {
      case "TCP": return "text-cyan-400";
      case "UDP": return "text-green-400";
      case "ICMP": return "text-yellow-400";
      default: return "text-gray-400";
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-surface-500 ml-1">↕</span>;
    return <span className="text-primary-400 ml-1">{sortDir === "asc" ? "↑" : "↓"}</span>;
  };

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 overflow-hidden">
      <div className="p-4 border-b border-surface-700/50 flex flex-wrap items-center gap-3">
        <h2 className="text-white font-semibold text-lg">Live Packet Monitor</h2>
        <div className="flex-1" />
        <input
          type="text"
          placeholder="Search IP, protocol..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-surface-900 text-white border border-surface-700 rounded-lg px-3 py-1.5 text-sm w-64 focus:border-primary-500 outline-none"
        />
        <select
          value={protocolFilter}
          onChange={(e) => setProtocolFilter(e.target.value)}
          className="bg-surface-900 text-white border border-surface-700 rounded-lg px-3 py-1.5 text-sm focus:border-primary-500 outline-none"
        >
          <option value="ALL">All Protocols</option>
          <option value="TCP">TCP</option>
          <option value="UDP">UDP</option>
          <option value="ICMP">ICMP</option>
        </select>
        {paused ? (
          <button onClick={handleResume} className="bg-green-600 hover:bg-green-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors">
            ▶ Resume
          </button>
        ) : (
          <button onClick={handlePause} className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors">
            ⏸ Pause
          </button>
        )}
        <span className={`w-2 h-2 rounded-full ${paused ? "bg-yellow-400" : "bg-green-400"}`} />
      </div>
      <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-surface-900">
            <tr className="text-surface-400 text-xs uppercase">
              <th className="text-left p-3 cursor-pointer hover:text-white" onClick={() => toggleSort("timestamp")}>
                Time <SortIcon field="timestamp" />
              </th>
              <th className="text-left p-3 cursor-pointer hover:text-white" onClick={() => toggleSort("src_ip")}>
                Source <SortIcon field="src_ip" />
              </th>
              <th className="text-left p-3 cursor-pointer hover:text-white" onClick={() => toggleSort("dst_ip")}>
                Destination <SortIcon field="dst_ip" />
              </th>
              <th className="text-left p-3 cursor-pointer hover:text-white" onClick={() => toggleSort("protocol")}>
                Protocol <SortIcon field="protocol" />
              </th>
              <th className="text-left p-3 cursor-pointer hover:text-white" onClick={() => toggleSort("size")}>
                Size <SortIcon field="size" />
              </th>
              <th className="text-left p-3">Info</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((pkt, i) => (
              <tr key={pkt.id || i} className="border-t border-surface-700/30 hover:bg-surface-700/30 transition-colors">
                <td className="p-3 text-surface-300 font-mono text-xs">
                  {new Date((pkt.timestamp || 0) * 1000).toLocaleTimeString()}
                </td>
                <td className="p-3 text-surface-200 font-mono text-xs">{pkt.src_ip}</td>
                <td className="p-3 text-surface-200 font-mono text-xs">{pkt.dst_ip}</td>
                <td className="p-3">
                  <span className={`font-semibold ${getProtocolColor(pkt.protocol)}`}>{pkt.protocol}</span>
                </td>
                <td className="p-3 text-surface-300 font-mono text-xs">{pkt.size}B</td>
                <td className="p-3 text-surface-400 text-xs truncate max-w-[200px]">{pkt.info || ""}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-surface-500 py-8">No packets captured yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
