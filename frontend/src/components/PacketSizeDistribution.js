import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip);

const COLORS = ["#6366f1", "#8b5cf6", "#a855f7", "#d946ef"];

export default function PacketSizeDistribution({ data }) {
  if (!data || !data.size_distribution || data.size_distribution.length === 0) {
    const fallback = [
      { size_range: "0-100", count: 0 },
      { size_range: "100-500", count: 0 },
      { size_range: "500-1000", count: 0 },
      { size_range: "1000+", count: 0 },
    ];
    data = { size_distribution: fallback };
  }

  const sizeData = data.size_distribution;
  const labels = sizeData.map((s) => `${s.size_range} B`);
  const values = sizeData.map((s) => s.count || 0);
  const total = values.reduce((a, b) => a + b, 0);

  const chartData = {
    labels,
    datasets: [
      {
        label: "Packets",
        data: values,
        backgroundColor: COLORS.map((c) => c + "80"),
        borderColor: COLORS,
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    scales: {
      x: {
        grid: { color: "rgba(148,163,184,0.1)" },
        ticks: { color: "#64748b", font: { size: 10 } },
      },
      y: {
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
        callbacks: {
          label: (ctx) => {
            const val = ctx.parsed.y || 0;
            const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
            return ` ${val.toLocaleString()} packets (${pct}%)`;
          },
        },
      },
    },
  };

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
      <h3 className="text-white font-semibold mb-3">Packet Size Distribution</h3>
      <div className="h-[220px]">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
}
