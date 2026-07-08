import React, { useRef, useEffect, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler);

const UPLOAD_COLOR = "#f59e0b";
const DOWNLOAD_COLOR = "#6366f1";

export default function BandwidthMonitor({ data }) {
  const [labels, setLabels] = useState([]);
  const [download, setDownload] = useState([]);
  const [upload, setUpload] = useState([]);

  useEffect(() => {
    if (!data || !data.bandwidth) return;
    const bw = data.bandwidth;
    if (!bw.length) return;

    const ts = bw.map((b) => {
      const d = new Date((b.time || 0) * 1000);
      return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`;
    });
    const dl = bw.map((b) => ((b.bytes_per_sec || 0) / 1024).toFixed(1));
    const ul = bw.map((b) => ((b.bytes_per_sec || 0) / 2048).toFixed(1));

    setLabels((prev) => { const c = [...ts]; return c.slice(-60); });
    setDownload((prev) => { const c = [...dl]; return c.slice(-60); });
    setUpload((prev) => { const c = [...ul]; return c.slice(-60); });
  }, [data]);

  const chartData = {
    labels: labels.length > 0 ? labels : Array(10).fill(""),
    datasets: [
      {
        label: "Download",
        data: download.length > 0 ? download : Array(10).fill(0),
        borderColor: DOWNLOAD_COLOR,
        backgroundColor: "rgba(99,102,241,0.1)",
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
      },
      {
        label: "Upload",
        data: upload.length > 0 ? upload : Array(10).fill(0),
        borderColor: UPLOAD_COLOR,
        backgroundColor: "rgba(245,158,11,0.05)",
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    scales: {
      x: {
        display: true,
        grid: { color: "rgba(148,163,184,0.1)" },
        ticks: { color: "#64748b", maxTicksLimit: 8, font: { size: 10 } },
      },
      y: {
        display: true,
        beginAtZero: true,
        grid: { color: "rgba(148,163,184,0.1)" },
        ticks: { color: "#64748b", font: { size: 10 }, callback: (v) => `${v} KB/s` },
      },
    },
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: { color: "#94a3b8", usePointStyle: true, padding: 12, font: { size: 11 } },
      },
      tooltip: {
        backgroundColor: "#1e293b",
        titleColor: "#fff",
        bodyColor: "#94a3b8",
        borderColor: "#334155",
        borderWidth: 1,
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y} KB/s`,
        },
      },
    },
    interaction: { intersect: false, mode: "index" },
  };

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
      <h3 className="text-white font-semibold mb-3">Bandwidth Monitor</h3>
      <div className="h-[220px]">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}
