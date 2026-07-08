import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

const COLORS = ["#22d3ee", "#34d399", "#fbbf24", "#94a3b8"];
const COLORS_BG = ["rgba(34,211,238,0.2)", "rgba(52,211,153,0.2)", "rgba(251,191,36,0.2)", "rgba(148,163,184,0.2)"];

export default function ProtocolDistribution({ data }) {
  if (!data || !data.protocol_distribution || data.protocol_distribution.length === 0) {
    const fallback = [
      { protocol: "TCP", count: 0 },
      { protocol: "UDP", count: 0 },
      { protocol: "ICMP", count: 0 },
      { protocol: "Other", count: 0 },
    ];
    data = { protocol_distribution: fallback };
  }

  const protoData = data.protocol_distribution;
  const labels = protoData.map((p) => p.protocol);
  const values = protoData.map((p) => p.count);
  const total = values.reduce((a, b) => a + b, 0);

  const chartData = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: COLORS,
        borderColor: COLORS_BG,
        borderWidth: 2,
        hoverOffset: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: { color: "#94a3b8", padding: 16, usePointStyle: true, font: { size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const val = ctx.parsed || 0;
            const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
            return ` ${ctx.label}: ${val.toLocaleString()} (${pct}%)`;
          },
        },
      },
    },
    cutout: "60%",
  };

  return (
    <div className="bg-surface-800 rounded-xl border border-surface-700/50 p-4">
      <h3 className="text-white font-semibold mb-3">Protocol Distribution</h3>
      <div className="h-[220px] flex items-center justify-center">
        <Doughnut data={chartData} options={options} />
      </div>
      {total > 0 && (
        <div className="grid grid-cols-2 gap-2 mt-3">
          {protoData.map((p, i) => (
            <div key={p.protocol} className="flex items-center gap-2 text-xs">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <span className="text-surface-300">{p.protocol}</span>
              <span className="text-white ml-auto font-medium">{total > 0 ? ((p.count / total) * 100).toFixed(1) : 0}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
