import { useRef } from 'react';
import {
  Chart as ChartJS,
  LogarithmicScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { ChartWrapper, EmptyState } from './WaveformChart.jsx';
import { exportChartPNG } from '../../utils/export.js';

ChartJS.register(LogarithmicScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function BodeChart({ result }) {
  const gainRef = useRef(null);
  const phaseRef = useRef(null);

  if (!result?.frequencies || !result?.gainDB) {
    return <EmptyState text="Bode diyagramı için frekans analizi çalıştırın" />;
  }

  const { frequencies, gainDB, phase, cutoffFrequency } = result;

  const gainData = {
    labels: frequencies,
    datasets: [{
      label: 'Kazanç (dB)',
      data: gainDB,
      borderColor: '#60a5fa',
      backgroundColor: 'transparent',
      borderWidth: 2,
      pointRadius: 0,
      tension: 0,
    }],
  };

  const phaseData = {
    labels: frequencies,
    datasets: [{
      label: 'Faz (°)',
      data: phase,
      borderColor: '#f59e0b',
      backgroundColor: 'transparent',
      borderWidth: 2,
      pointRadius: 0,
      tension: 0,
    }],
  };

  const commonScales = {
    x: {
      type: 'logarithmic',
      title: { display: true, text: 'Frekans (Hz)', color: '#64748b', font: { size: 10 } },
      ticks: { color: '#64748b', font: { size: 10 } },
      grid: { color: '#1e2235' },
    },
  };

  const gainOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
      tooltip: tooltipStyle(),
    },
    scales: {
      ...commonScales,
      y: {
        title: { display: true, text: 'Kazanç (dB)', color: '#60a5fa', font: { size: 10 } },
        ticks: { color: '#60a5fa', font: { size: 10 } },
        grid: { color: '#1e2235' },
      },
    },
  };

  const phaseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
      tooltip: tooltipStyle(),
    },
    scales: {
      ...commonScales,
      y: {
        title: { display: true, text: 'Faz (°)', color: '#f59e0b', font: { size: 10 } },
        ticks: { color: '#f59e0b', font: { size: 10 } },
        grid: { color: '#1e2235' },
      },
    },
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: '1px solid #2d3148' }}>
        <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>Bode Diyagramı</span>
        <div className="flex items-center gap-3">
          {cutoffFrequency && (
            <span className="text-xs" style={{ color: '#f59e0b' }}>
              fc = {formatFreq(cutoffFrequency)}
            </span>
          )}
          <button onClick={() => exportChartPNG(gainRef, 'bode-gain.png')} title="Kazanç PNG" style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '14px' }}>↓G</button>
          <button onClick={() => exportChartPNG(phaseRef, 'bode-phase.png')} title="Faz PNG" style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '14px' }}>↓F</button>
        </div>
      </div>
      <div className="flex-1 flex flex-col gap-1 p-2" style={{ minHeight: 0 }}>
        <div style={{ flex: 1, minHeight: 0 }}>
          <Line ref={gainRef} data={gainData} options={gainOptions} />
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>
          <Line ref={phaseRef} data={phaseData} options={phaseOptions} />
        </div>
      </div>
    </div>
  );
}

function tooltipStyle() {
  return {
    backgroundColor: '#1a1d27',
    borderColor: '#2d3148',
    borderWidth: 1,
    titleColor: '#e2e8f0',
    bodyColor: '#94a3b8',
  };
}

function formatFreq(f) {
  if (f >= 1e6) return (f / 1e6).toFixed(3) + ' MHz';
  if (f >= 1e3) return (f / 1e3).toFixed(3) + ' kHz';
  return f.toFixed(2) + ' Hz';
}
