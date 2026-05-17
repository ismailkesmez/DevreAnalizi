import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Tooltip, Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { EmptyState } from './WaveformChart.jsx';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

const NODE_COLORS = ['#60a5fa', '#34d399', '#f59e0b', '#f87171', '#a78bfa', '#fb923c'];
const POINTS = 40;

export default function DCChart({ result }) {
  if (!result?.voltages || result.type !== 'dc') {
    return <EmptyState text="Grafik için DC analizi çalıştırın" />;
  }

  const nonGnd = Object.entries(result.voltages).filter(([n]) => n !== 'gnd');
  if (nonGnd.length === 0) return <EmptyState text="Gösterilecek düğüm bulunamadı" />;

  const labels = Array.from({ length: POINTS }, (_, i) =>
    i === 0 ? '0' : i === POINTS - 1 ? 'zaman →' : ''
  );

  const maxV = Math.max(...nonGnd.map(([, v]) => Math.abs(v.re)), 0.001);

  const datasets = [
    // GND zero reference
    {
      label: 'GND  (0 V)',
      data: Array(POINTS).fill(0),
      borderColor: '#334155',
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderDash: [5, 4],
      pointRadius: 0,
      order: 99,
    },
    // One flat line per node
    ...nonGnd.map(([name, v], i) => ({
      label: `${name}  (${v.re.toFixed(4)} V)`,
      data: Array(POINTS).fill(v.re),
      borderColor: NODE_COLORS[i % NODE_COLORS.length],
      backgroundColor: 'transparent',
      borderWidth: 2.5,
      pointRadius: 0,
      tension: 0,
    })),
  ];

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        labels: { color: '#94a3b8', font: { size: 11 }, boxWidth: 22, padding: 10 },
      },
      tooltip: {
        backgroundColor: '#1a1d27',
        borderColor: '#2d3148',
        borderWidth: 1,
        titleColor: '#e2e8f0',
        bodyColor: '#94a3b8',
        callbacks: {
          title: () => 'DC (Sabit)',
          label: ctx => `${ctx.dataset.label?.split('  ')[0]}: ${ctx.parsed.y.toFixed(4)} V`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#64748b', font: { size: 10 }, maxTicksLimit: 3 },
        grid: { color: '#1e2235' },
        title: { display: true, text: 'zaman →', color: '#475569', font: { size: 10 } },
      },
      y: {
        title: { display: true, text: 'V', color: '#64748b', font: { size: 10 } },
        ticks: {
          color: '#64748b',
          font: { size: 10 },
          callback: v => v.toFixed(1) + ' V',
        },
        grid: { color: '#1e2235' },
        suggestedMin: -maxV * 0.3,
        suggestedMax: maxV * 1.3,
      },
    },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '6px 12px', borderBottom: '1px solid #2d3148', flexShrink: 0 }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8' }}>DC — Sabit Gerilim</span>
      </div>
      <div style={{ flex: 1, padding: '8px', minHeight: 0 }}>
        <Line data={{ labels, datasets }} options={options} />
      </div>
    </div>
  );
}
