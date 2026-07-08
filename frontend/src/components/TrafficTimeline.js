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

export default function TrafficTimeline({ data }) {
  const chartRef = useRef(null);
  const [timestamps, setTimestamps] = useState([]);
  const [values, setValues] = useState([]);

  useEffect(() => {
    if (!data || !data.timeline) return;
    const tl = data.timeline;
    if (tl.length === 0) return;

    const ts = tl.map((t) => {
      const d = new Date((t.ts_sec || 0) * 1000);
      return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`;
    });
    const counts = tl.map((t) => t.count || 0);
    setTimestamps((prev) => {
      const combined = [...ts];
      return combined.slice(-120);
    });
    setValues((prev) => {
      const combined = [...counts];
      return combined.slice(-120);
    });
  }, [data]);

  const chartData = {
    labels: timestamps.length > 0 ? timestamps : Array(10).fill(""),
    datasets: [
      {
        label: "Packets/sec",
        data: values.length > 0 ? values : Array(10).fill(0),
        borderColor: "#6366f1",
        backgroundColor: "rgba(99,102,241,0.1)",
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
        ticks: { color: "#64748b", maxTicksLimit: 10, font: { size: 10 } },
      },
      y: {
        display: true,
        beginAtZero: true,
        grid: { color: "rgba(148,163,184,0.1)" },
        ticks: { color: "#64748b", font: { size: 10 } },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#1e293b",
        titleColor: "#fff",
        bodyColor: "#94a3b8",
        borderColor: "#334155",
        borderWidth: 1,
      },
    },
    interaction: { intersect: false, mode: "index" },
  };

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
      <h3 className="text-white font-semibold mb-3">Traffic Timeline</h3>
      <div className="h-[220px]">
        <Line ref={chartRef} data={chartData} options={options} />
      </div>
    </div>
  );
}
