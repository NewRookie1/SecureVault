const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

async function fetchJson(url) {
  const res = await fetch(`${API_BASE}${url}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const api = {
  getStats: () => fetchJson("/api/stats"),
  getPackets: (limit = 100, offset = 0) => fetchJson(`/api/packets?limit=${limit}&offset=${offset}`),
  getProtocols: () => fetchJson("/api/protocols"),
  getTopTalkers: (limit = 10) => fetchJson(`/api/top-talkers?limit=${limit}`),
  getTimeline: (minutes = 5) => fetchJson(`/api/timeline?minutes=${minutes}`),
  getSizeDistribution: () => fetchJson("/api/size-distribution"),
  getAlerts: (limit = 50) => fetchJson(`/api/alerts?limit=${limit}`),
  getConnections: (seconds = 60) => fetchJson(`/api/connections?seconds=${seconds}`),
  getBandwidth: () => fetchJson("/api/bandwidth"),
  pauseCapture: () => fetch(`${API_BASE}/api/capture/pause`, { method: "POST" }),
  resumeCapture: () => fetch(`${API_BASE}/api/capture/resume`, { method: "POST" }),
  exportData: async (format = "json") => {
    const res = await fetch(`${API_BASE}/api/export?format=${format}`, { method: "POST" });
    return res.blob();
  },
};
