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

export default function TopTalkers({ data }) {
  if (!data || !data.top_talkers || data.top_talkers.length === 0) {
    return (
      <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
        <h3 className="text-white font-semibold mb-3">Top Talkers</h3>
        <div className="h-[220px] flex items-center justify-center text-surface-500 text-sm">Waiting for data...</div>
      </div>
    );
  }

  const talkers = data.top_talkers.slice(0, 10);
  const labels = talkers.map((t) => t.ip);
  const counts = talkers.map((t) => t.count || 0);
  const maxCount = Math.max(...counts, 1);

  const chartData = {
    labels,
    datasets: [
      {
        label: "Packets",
        data: counts,
        backgroundColor: labels.map((_, i) => {
          const intensity = 0.3 + (counts[i] / maxCount) * 0.7;
          return `rgba(99,102,241,${intensity})`;
        }),
        borderColor: labels.map((_, i) => {
          const intensity = 0.5 + (counts[i] / maxCount) * 0.5;
          return `rgba(99,102,241,${intensity})`;
        }),
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: "y",
    animation: { duration: 300 },
    scales: {
      x: {
        grid: { color: "rgba(148,163,184,0.1)" },
        ticks: { color: "#64748b", font: { size: 10 } },
      },
      y: {
        grid: { display: false },
        ticks: { color: "#94a3b8", font: { size: 10 } },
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
          label: (ctx) => ` ${ctx.parsed.x.toLocaleString()} packets`,
        },
      },
    },
  };

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
      <h3 className="text-white font-semibold mb-3">Top Talkers</h3>
      <div className="h-[220px]">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
}
