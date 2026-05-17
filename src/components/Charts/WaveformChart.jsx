import { useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { exportChartPNG } from '../../utils/export.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function WaveformChart({ result }) {
  const chartRef = useRef(null);

  if (!result?.time) return <EmptyState text="Dalga formu için geçici durum analizi çalıştırın" />;

  const { time, voltage, current } = result;
  const labels = time.map(t => formatTime(t));

  const data = {
    labels,
    datasets: [
      {
        label: 'Gerilim V(t)',
        data: voltage,
        borderColor: '#60a5fa',
        backgroundColor: 'rgba(96,165,250,0.08)',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.4,
        yAxisID: 'y',
        fill: true,
      },
      {
        label: 'Akım I(t)',
        data: current.map(v => v * 1000), // mA
        borderColor: '#34d399',
        backgroundColor: 'transparent',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.4,
        yAxisID: 'y1',
        borderDash: [5, 3],
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
      tooltip: {
        backgroundColor: '#1a1d27',
        borderColor: '#2d3148',
        borderWidth: 1,
        titleColor: '#e2e8f0',
        bodyColor: '#94a3b8',
      },
    },
    scales: {
      x: {
        ticks: { color: '#64748b', maxTicksLimit: 10, font: { size: 10 } },
        grid: { color: '#1e2235' },
      },
      y: {
        position: 'left',
        title: { display: true, text: 'Gerilim (V)', color: '#60a5fa', font: { size: 10 } },
        ticks: { color: '#60a5fa', font: { size: 10 } },
        grid: { color: '#1e2235' },
      },
      y1: {
        position: 'right',
        title: { display: true, text: 'Akım (mA)', color: '#34d399', font: { size: 10 } },
        ticks: { color: '#34d399', font: { size: 10 } },
        grid: { drawOnChartArea: false },
      },
    },
  };

  return (
    <ChartWrapper title="Dalga Formu" onExport={() => exportChartPNG(chartRef, 'waveform.png')}>
      <Line ref={chartRef} data={data} options={options} />
    </ChartWrapper>
  );
}

function formatTime(t) {
  if (t >= 1) return t.toFixed(3) + 's';
  if (t >= 1e-3) return (t * 1e3).toFixed(3) + 'ms';
  if (t >= 1e-6) return (t * 1e6).toFixed(3) + 'µs';
  return (t * 1e9).toFixed(3) + 'ns';
}

export function ChartWrapper({ title, children, onExport }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: '1px solid #2d3148' }}>
        <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>{title}</span>
        {onExport && (
          <button onClick={onExport} title="PNG olarak indir" style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '14px' }}>↓</button>
        )}
      </div>
      <div className="flex-1 p-2" style={{ minHeight: 0 }}>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ text }) {
  return (
    <div className="flex items-center justify-center h-full" style={{ color: '#475569', fontSize: '13px' }}>
      {text}
    </div>
  );
}
