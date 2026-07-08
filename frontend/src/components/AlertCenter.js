import React, { useState } from "react";

const SEVERITY_COLORS = {
  low: { bg: "bg-blue-500/10", text: "text-blue-400", dot: "bg-blue-400", border: "border-blue-500/20" },
  medium: { bg: "bg-yellow-500/10", text: "text-yellow-400", dot: "bg-yellow-400", border: "border-yellow-500/20" },
  high: { bg: "bg-red-500/10", text: "text-red-400", dot: "bg-red-400", border: "border-red-500/20" },
};

const ALERT_ICONS = {
  large_icmp: "📡",
  port_scan: "🔍",
  high_traffic: "📈",
  unknown: "⚠️",
};

export default function AlertCenter({ data, compact }) {
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [expandedIndex, setExpandedIndex] = useState(null);

  const allAlerts = data?.alerts || [];
  const filtered = severityFilter === "ALL" ? allAlerts : allAlerts.filter((a) => a.severity === severityFilter);
  const displayAlerts = compact ? filtered.slice(0, 20) : filtered;
  const highCount = allAlerts.filter((a) => a.severity === "high").length;

  if (!data || allAlerts.length === 0) {
    return (
      <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
        <h3 className="text-white font-semibold mb-3">Alert Center</h3>
        <div className="flex items-center justify-center h-[100px] text-surface-500 text-sm">No alerts generated</div>
      </div>
    );
  }

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <h3 className="text-white font-semibold">Alert Center</h3>
          {!compact && (
            <span className="text-xs text-surface-500 bg-surface-700 px-2 py-0.5 rounded-full">
              {allAlerts.length} total
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-surface-400">{highCount} high</span>
          {["ALL", "high", "medium", "low"].map((s) => (
            <button
              key={s}
              onClick={() => setSeverityFilter(s)}
              className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
                severityFilter === s
                  ? s === "ALL"
                    ? "bg-primary-600/30 text-primary-300"
                    : SEVERITY_COLORS[s]?.bg + " " + SEVERITY_COLORS[s]?.text
                  : "bg-surface-700 text-surface-400 hover:bg-surface-600"
              }`}
            >
              {s === "ALL" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {displayAlerts.map((alert, i) => {
          const sev = SEVERITY_COLORS[alert.severity] || SEVERITY_COLORS.low;
          const icon = ALERT_ICONS[alert.type] || ALERT_ICONS.unknown;
          const isExpanded = !compact && expandedIndex === i;

          return (
            <div
              key={i}
              onClick={() => !compact && setExpandedIndex(isExpanded ? null : i)}
              className={`${sev.bg} ${sev.border} rounded-lg p-3 border cursor-default transition-all ${
                !compact ? "hover:scale-[1.02] hover:shadow-lg" : ""
              }`}
            >
              <div className="flex items-start gap-2">
                <span className="text-lg mt-0.5">{icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`w-2 h-2 rounded-full ${sev.dot} flex-shrink-0`} />
                    <span className={`text-xs font-semibold uppercase ${sev.text}`}>{alert.severity}</span>
                    <span className="text-surface-500 text-xs">
                      {new Date((alert.timestamp || 0) * 1000).toLocaleTimeString()}
                    </span>
                    <span className="text-surface-500 text-xs ml-auto font-mono">{alert.type}</span>
                  </div>
                  <p className="text-surface-200 text-sm mt-1 leading-snug">{alert.message}</p>
                  {alert.source_ip && (
                    <p className="text-surface-400 text-xs mt-1 font-mono">IP: {alert.source_ip}</p>
                  )}
                  {isExpanded && alert.details && (
                    <p className="text-surface-500 text-xs mt-1.5 pt-1.5 border-t border-surface-700/50">
                      {alert.details}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center text-surface-500 py-8 text-sm">No {severityFilter !== "ALL" ? severityFilter : ""} alerts</div>
      )}
    </div>
  );
}
