import React, { useEffect, useRef, useCallback, useState } from "react";
import CytoscapeComponent from "react-cytoscapejs";
import cytoscape from "cytoscape";

const NODE_TYPE_COLORS = {
  local: { bg: "#6366f1", border: "#818cf8" },
  remote: { bg: "#1e293b", border: "#475569" },
  dns: { bg: "#0ea5e9", border: "#38bdf8" },
  web: { bg: "#10b981", border: "#34d399" },
  cdn: { bg: "#8b5cf6", border: "#a78bfa" },
  cloud: { bg: "#f59e0b", border: "#fbbf24" },
};

const WELL_KNOWN = {
  "8.8.8.8": { label: "Google DNS", type: "dns" },
  "1.1.1.1": { label: "Cloudflare", type: "dns" },
  "142.250.80.46": { label: "Google", type: "web" },
  "151.101.1.140": { label: "Fastly", type: "cdn" },
  "52.84.122.53": { label: "AWS", type: "cloud" },
  "13.107.42.14": { label: "Microsoft", type: "cloud" },
  "204.79.197.200": { label: "Bing", type: "web" },
  "23.216.58.75": { label: "Akamai", type: "cdn" },
  "104.16.132.229": { label: "Cloudflare", type: "cdn" },
};

function getNodeType(ip) {
  if (WELL_KNOWN[ip]) return WELL_KNOWN[ip].type;
  if (ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.")) return "local";
  return "remote";
}

function getNodeLabel(ip) {
  return WELL_KNOWN[ip] ? WELL_KNOWN[ip].label : ip;
}

const SAMPLE_CONNS = [
  { src_ip: "192.168.1.10", dst_ip: "8.8.8.8", protocol: "DNS", count: 42 },
  { src_ip: "192.168.1.10", dst_ip: "142.250.80.46", protocol: "HTTPS", count: 156 },
  { src_ip: "192.168.1.20", dst_ip: "1.1.1.1", protocol: "DNS", count: 28 },
  { src_ip: "192.168.1.1", dst_ip: "192.168.1.10", protocol: "TCP", count: 89 },
  { src_ip: "192.168.1.10", dst_ip: "151.101.1.140", protocol: "HTTPS", count: 67 },
  { src_ip: "192.168.1.30", dst_ip: "52.84.122.53", protocol: "HTTPS", count: 45 },
  { src_ip: "192.168.1.10", dst_ip: "13.107.42.14", protocol: "HTTPS", count: 34 },
  { src_ip: "192.168.1.40", dst_ip: "204.79.197.200", protocol: "HTTPS", count: 23 },
  { src_ip: "192.168.1.20", dst_ip: "23.216.58.75", protocol: "HTTPS", count: 56 },
  { src_ip: "192.168.1.30", dst_ip: "104.16.132.229", protocol: "HTTPS", count: 78 },
  { src_ip: "192.168.1.50", dst_ip: "8.8.8.8", protocol: "DNS", count: 15 },
  { src_ip: "192.168.1.1", dst_ip: "142.250.80.46", protocol: "HTTPS", count: 12 },
];

const stylesheet = [
  {
    selector: "node",
    style: {
      label: "data(label)",
      "text-valign": "bottom",
      "text-halign": "center",
      color: "#e2e8f0",
      "font-size": "10px",
      "text-margin-y": 8,
      width: 40,
      height: 40,
      "background-color": (ele) => (NODE_TYPE_COLORS[getNodeType(ele.id())] || NODE_TYPE_COLORS.remote).bg,
      "border-color": (ele) => (NODE_TYPE_COLORS[getNodeType(ele.id())] || NODE_TYPE_COLORS.remote).border,
      "border-width": 2,
    },
  },
  {
    selector: "edge",
    style: {
      width: 2,
      "line-color": "#475569",
      "target-arrow-color": "#64748b",
      "target-arrow-shape": "triangle",
      "curve-style": "bezier",
      "arrow-scale": 0.8,
      label: "data(label)",
      color: "#64748b",
      "font-size": "8px",
      "text-background-color": "#0f172a",
      "text-background-opacity": 1,
      "text-background-padding": 2,
    },
  },
];

const layout = { name: "cose", animate: false, nodeRepulsion: () => 40000, idealEdgeLength: () => 100, gravity: 0.8, numIter: 500 };

function getNodeKey(conn) {
  return [conn.src_ip, conn.dst_ip].sort().join("-");
}

export default function NetworkTopology({ data }) {
  const cyRef = useRef(null);
  const addedIdsRef = useRef(new Set());

  function buildInitialElements() {
    const nodeSet = new Set();
    const edges = [];
    for (const conn of SAMPLE_CONNS) {
      for (const ip of [conn.src_ip, conn.dst_ip]) nodeSet.add(ip);
      const eid = `${conn.src_ip}-${conn.dst_ip}`;
      addedIdsRef.current.add(eid);
      edges.push({ data: { id: eid, source: conn.src_ip, target: conn.dst_ip, label: conn.protocol } });
    }
    return [
      ...Array.from(nodeSet).map((ip) => ({ data: { id: ip, label: getNodeLabel(ip) }, classes: getNodeType(ip) })),
      ...edges,
    ];
  }

  const [initialElements] = useState(() => buildInitialElements());

  const onCy = useCallback((cy) => {
    cyRef.current = cy;
  }, []);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    const connections = data?.connections || [];
    if (connections.length === 0) return;

    const existingNodes = new Set();
    cy.nodes().forEach((n) => existingNodes.add(n.id()));

    const requestedNodes = new Set();
    let newNodes = false;

    for (const conn of connections) {
      requestedNodes.add(conn.src_ip);
      requestedNodes.add(conn.dst_ip);
    }

    for (const ip of requestedNodes) {
      if (!existingNodes.has(ip)) {
        cy.add({ group: "nodes", data: { id: ip, label: getNodeLabel(ip) }, classes: getNodeType(ip) });
        newNodes = true;
      }
    }

    for (const conn of connections) {
      const eid = `${conn.src_ip}-${conn.dst_ip}`;
      if (!addedIdsRef.current.has(eid)) {
        addedIdsRef.current.add(eid);
        cy.add({ group: "edges", data: { id: eid, source: conn.src_ip, target: conn.dst_ip, label: conn.protocol } });
      }
    }

    if (newNodes) {
      cy.layout({ name: "cose", animate: false, nodeRepulsion: () => 40000, idealEdgeLength: () => 100, gravity: 0.8, numIter: 200 }).run();
    }
  }, [data]);

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
      <h3 className="text-white font-semibold mb-3">Network Topology</h3>
      <div className="flex gap-3 mb-3 flex-wrap">
        {[
          { label: "Local", color: "#6366f1" },
          { label: "DNS", color: "#0ea5e9" },
          { label: "Web", color: "#10b981" },
          { label: "CDN", color: "#8b5cf6" },
          { label: "Cloud", color: "#f59e0b" },
          { label: "Remote", color: "#1e293b" },
        ].map((t) => (
          <div key={t.label} className="flex items-center gap-1.5 text-xs">
            <span className="w-3 h-3 rounded-full border-2" style={{ backgroundColor: t.color, borderColor: t.color }} />
            <span className="text-surface-400">{t.label}</span>
          </div>
        ))}
      </div>
      <CytoscapeComponent
        cytoscape={cytoscape}
        elements={initialElements}
        stylesheet={stylesheet}
        layout={layout}
        cy={onCy}
        style={{ width: "100%", height: "350px" }}
        className="border border-surface-700/30 rounded-lg"
        userZoomingEnabled={true}
        userPanningEnabled={true}
        boxSelectionEnabled={false}
      />
    </div>
  );
}
