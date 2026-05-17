import { useRef } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { ChartWrapper, EmptyState } from './WaveformChart.jsx';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

export default function PowerChart({ result }) {
  if (!result?.components || result.type !== 'power') {
    return <EmptyState text="Güç üçgeni için güç analizi çalıştırın" />;
  }

  const { totals, components } = result;
  const { P, Q, S } = totals;

  const triangleData = {
    labels: ['Aktif Güç P (W)', 'Reaktif Güç Q (VAR)', 'Görünür Güç S (VA)'],
    datasets: [{
      data: [Math.abs(P), Math.abs(Q), Math.max(Math.abs(S) - Math.abs(P) - Math.abs(Q), 0)],
      backgroundColor: ['#3b82f6', '#f59e0b', '#1e2235'],
      borderColor: ['#60a5fa', '#fbbf24', '#2d3148'],
      borderWidth: 1,
    }],
  };

  const barData = {
    labels: components.map(c => c.label),
    datasets: [
      {
        label: 'P (W)',
        data: components.map(c => c.P),
        backgroundColor: '#3b82f6',
      },
      {
        label: 'Q (VAR)',
        data: components.map(c => c.Q),
        backgroundColor: '#f59e0b',
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
      tooltip: { backgroundColor: '#1a1d27', borderColor: '#2d3148', borderWidth: 1, titleColor: '#e2e8f0', bodyColor: '#94a3b8' },
    },
    scales: {
      x: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: '#1e2235' } },
      y: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: '#1e2235' } },
    },
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2" style={{ borderBottom: '1px solid #2d3148' }}>
        <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>Güç Analizi</span>
      </div>

      {/* Özet kartlar */}
      <div className="flex gap-2 p-2">
        {[
          { label: 'Aktif P', value: fmtPow(P), unit: 'W', color: '#3b82f6' },
          { label: 'Reaktif Q', value: fmtPow(Q), unit: 'VAR', color: '#f59e0b' },
          { label: 'Görünür S', value: fmtPow(S), unit: 'VA', color: '#34d399' },
          { label: 'cos φ', value: totals.powerFactor.toFixed(3), unit: '', color: '#a78bfa' },
        ].map(item => (
          <div key={item.label} className="flex-1 rounded p-2 text-center" style={{ background: '#22263a', border: '1px solid #2d3148' }}>
            <div className="text-xs" style={{ color: '#64748b' }}>{item.label}</div>
            <div className="text-sm font-bold" style={{ color: item.color }}>{item.value}</div>
            <div className="text-xs" style={{ color: '#475569' }}>{item.unit}</div>
          </div>
        ))}
      </div>

      {/* Grafik */}
      <div className="flex-1 p-2" style={{ minHeight: 0 }}>
        <Bar data={barData} options={barOptions} />
      </div>
    </div>
  );
}

function fmtPow(v) {
  const abs = Math.abs(v);
  if (abs >= 1e6) return (v / 1e6).toFixed(3) + 'M';
  if (abs >= 1e3) return (v / 1e3).toFixed(3) + 'k';
  if (abs >= 1) return v.toFixed(3);
  if (abs >= 1e-3) return (v * 1e3).toFixed(2) + 'm';
  if (abs >= 1e-6) return (v * 1e6).toFixed(2) + 'µ';
  return v.toExponential(2);
}
