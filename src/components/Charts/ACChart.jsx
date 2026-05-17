import { useState, useRef, useEffect } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Tooltip, Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { EmptyState } from './WaveformChart.jsx';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

const COLORS = ['#60a5fa', '#34d399', '#f59e0b', '#f87171', '#a78bfa', '#fb923c'];

export default function ACChart({ result }) {
  const [tab, setTab] = useState('wave');
  const [zoom, setZoom] = useState(1.0);

  if (!result || result.type !== 'ac') {
    return <EmptyState text="Grafik için AC analizi çalıştırın" />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Tab bar + zoom controls */}
      <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #2d3148', flexShrink: 0 }}>
        {['wave', 'phasor'].map((id, i) => {
          const label = id === 'wave' ? 'Dalga Formu' : 'Faz Diyagramı';
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                padding: '6px 12px',
                fontSize: '11px',
                fontWeight: active ? 600 : 400,
                background: active ? '#22263a' : 'transparent',
                borderBottom: `2px solid ${active ? '#a78bfa' : 'transparent'}`,
                color: active ? '#a78bfa' : '#64748b',
                border: 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {label}
            </button>
          );
        })}

        {/* Zoom controls — only visible on phasor tab */}
        {tab === 'phasor' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: 'auto', paddingRight: '8px' }}>
            <span style={{ fontSize: '10px', color: '#475569' }}>Yakınlık:</span>
            <button onClick={() => setZoom(z => Math.max(0.2, parseFloat((z - 0.2).toFixed(1))))} style={zBtn}>−</button>
            <span style={{ fontSize: '10px', color: '#94a3b8', minWidth: '30px', textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button onClick={() => setZoom(z => Math.min(4.0, parseFloat((z + 0.2).toFixed(1))))} style={zBtn}>+</button>
            <button onClick={() => setZoom(1.0)} style={{ ...zBtn, fontSize: '10px' }} title="Sıfırla">↺</button>
          </div>
        )}
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        {tab === 'wave'
          ? <ACWaveform result={result} />
          : <ACPhasor result={result} zoom={zoom} />
        }
      </div>
    </div>
  );
}

/* ── Sine wave chart ──────────────────────────────────── */
function ACWaveform({ result }) {
  const { voltages, frequency } = result;
  if (!voltages || !frequency) return <EmptyState text="Dalga formu verisi yok" />;

  const nonGnd = Object.entries(voltages).filter(([n]) => n !== 'gnd');
  if (nonGnd.length === 0) return <EmptyState text="Gösterilecek düğüm yok" />;

  const N = 300;
  const period = 1 / frequency;
  const tMax = 2.5 * period;
  const times = Array.from({ length: N }, (_, i) => (i / (N - 1)) * tMax);
  const labels = times.map(t => formatTime(t));

  const maxMag = Math.max(...nonGnd.map(([, v]) => v.magnitude), 1e-9);

  const datasets = [
    // Zero reference
    {
      label: '__zero__',
      data: Array(N).fill(0),
      borderColor: '#334155',
      borderWidth: 1,
      borderDash: [4, 4],
      pointRadius: 0,
    },
    // Sine wave per node
    ...nonGnd.map(([name, v], i) => {
      const phaseRad = v.phase * (Math.PI / 180);
      return {
        label: name,
        data: times.map(t => v.magnitude * Math.cos(2 * Math.PI * frequency * t + phaseRad)),
        borderColor: COLORS[i % COLORS.length],
        backgroundColor: 'transparent',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.3,
      };
    }),
  ];

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        labels: {
          color: '#94a3b8',
          font: { size: 11 },
          boxWidth: 22,
          filter: item => item.text !== '__zero__',
        },
      },
      tooltip: {
        backgroundColor: '#1a1d27',
        borderColor: '#2d3148',
        borderWidth: 1,
        titleColor: '#e2e8f0',
        bodyColor: '#94a3b8',
        callbacks: {
          label: ctx => ctx.dataset.label === '__zero__'
            ? null
            : `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(4)} V`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#64748b', font: { size: 10 }, maxTicksLimit: 8 },
        grid: { color: '#1e2235' },
        title: { display: true, text: 'zaman →', color: '#475569', font: { size: 10 } },
      },
      y: {
        title: { display: true, text: 'V', color: '#64748b', font: { size: 10 } },
        ticks: { color: '#64748b', font: { size: 10 }, callback: v => v.toFixed(2) + ' V' },
        grid: { color: '#1e2235' },
        suggestedMin: -maxMag * 1.25,
        suggestedMax: maxMag * 1.25,
      },
    },
  };

  return (
    <div style={{ height: '100%', padding: '8px' }}>
      <Line data={{ labels, datasets }} options={options} />
    </div>
  );
}

/* ── Phasor (polar) canvas ────────────────────────────── */
function ACPhasor({ result, zoom }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !result?.phasors?.length) return;

    const W = container.clientWidth || 400;
    const H = container.clientHeight || 300;
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0f1117';
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H / 2;
    const baseR = Math.min(cx, cy) - 44;
    const maxR = baseR * zoom;

    const maxMag = Math.max(...result.phasors.map(p => p.magnitude), 1e-9);

    // Grid rings
    [0.25, 0.5, 0.75, 1.0].forEach(r => {
      const rPx = maxR * r;
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, 2 * Math.PI);
      ctx.strokeStyle = r === 1.0 ? '#2d3148' : '#1a1e2e';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText((maxMag * r).toFixed(3) + ' V', cx + rPx + 3, cy - 3);
    });

    // Axes (dashed)
    ctx.strokeStyle = '#2d3148';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx - maxR - 14, cy); ctx.lineTo(cx + maxR + 14, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - maxR - 14); ctx.lineTo(cx, cy + maxR + 14); ctx.stroke();
    ctx.setLineDash([]);

    // Axis labels
    ctx.fillStyle = '#475569';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'left';  ctx.fillText('0°',   cx + maxR + 6,  cy + 4);
    ctx.textAlign = 'center'; ctx.fillText('90°',  cx,              cy - maxR - 7);
    ctx.textAlign = 'right';  ctx.fillText('180°', cx - maxR - 6,  cy + 4);
    ctx.textAlign = 'center'; ctx.fillText('270°', cx,              cy + maxR + 14);

    // Phasors
    result.phasors.forEach((phasor, i) => {
      if (phasor.magnitude < 1e-12) return;
      const scale = (phasor.magnitude / maxMag) * maxR;
      const angle = phasor.phase * (Math.PI / 180);
      const ex = cx + scale * Math.cos(angle);
      const ey = cy - scale * Math.sin(angle);

      const color = COLORS[i % COLORS.length];

      ctx.shadowColor = color;
      ctx.shadowBlur = 5;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const headLen = 10;
      const ha = Math.atan2(ey - cy, ex - cx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - headLen * Math.cos(ha - 0.38), ey - headLen * Math.sin(ha - 0.38));
      ctx.lineTo(ex - headLen * Math.cos(ha + 0.38), ey - headLen * Math.sin(ha + 0.38));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';

      const lx = ex + 9 * Math.cos(ha);
      const ly = ey + 9 * Math.sin(ha) - 4;
      ctx.fillStyle = color;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${phasor.node}  ${phasor.magnitude.toFixed(3)}V ∠${phasor.phase.toFixed(1)}°`, lx, ly);
    });
  }, [result, zoom]);

  if (!result?.phasors?.length) {
    return <EmptyState text="Faz verisi yok" />;
  }

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}

/* ── Helpers ──────────────────────────────────────────── */
function formatTime(t) {
  if (t >= 1)    return t.toFixed(3) + ' s';
  if (t >= 1e-3) return (t * 1e3).toFixed(3) + ' ms';
  if (t >= 1e-6) return (t * 1e6).toFixed(3) + ' µs';
  return (t * 1e9).toFixed(3) + ' ns';
}

const zBtn = {
  background: '#22263a',
  border: '1px solid #2d3148',
  color: '#94a3b8',
  cursor: 'pointer',
  borderRadius: '4px',
  padding: '1px 7px',
  fontSize: '13px',
  lineHeight: 1,
};
