import { useRef, useEffect, useState } from 'react';
import { EmptyState } from './WaveformChart.jsx';

const COLORS = ['#60a5fa', '#34d399', '#f59e0b', '#f87171', '#a78bfa', '#fb923c'];

export default function PhasorChart({ result }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [zoom, setZoom] = useState(1.0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !result?.phasors?.length) return;

    // Size canvas to actual container pixels to avoid distortion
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
    // Use the smaller dimension to keep circles perfectly round
    const baseR = Math.min(cx, cy) - 40;
    const maxR = baseR * zoom;

    const maxMag = Math.max(...result.phasors.map(p => p.magnitude), 1e-9);

    // Grid circles + labels
    const rings = [0.25, 0.5, 0.75, 1.0];
    rings.forEach(r => {
      const rPx = maxR * r;
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, 2 * Math.PI);
      ctx.strokeStyle = r === 1.0 ? '#2d3148' : '#1e2235';
      ctx.lineWidth = 1;
      ctx.stroke();

      const labelVal = (maxMag * r).toFixed(2);
      ctx.fillStyle = '#475569';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(labelVal + 'V', cx + rPx + 3, cy - 3);
    });

    // Axes
    ctx.strokeStyle = '#2d3148';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx - maxR - 14, cy); ctx.lineTo(cx + maxR + 14, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - maxR - 14); ctx.lineTo(cx, cy + maxR + 14); ctx.stroke();
    ctx.setLineDash([]);

    // Axis labels
    ctx.fillStyle = '#475569';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'left';  ctx.fillText('0°',   cx + maxR + 6, cy + 4);
    ctx.textAlign = 'center'; ctx.fillText('90°',  cx,            cy - maxR - 6);
    ctx.textAlign = 'right';  ctx.fillText('180°', cx - maxR - 6, cy + 4);
    ctx.textAlign = 'center'; ctx.fillText('270°', cx,            cy + maxR + 14);

    // Phasor vectors
    result.phasors.forEach((phasor, i) => {
      if (phasor.magnitude < 1e-12) return;

      const scale = (phasor.magnitude / maxMag) * maxR;
      const angle = phasor.phase * (Math.PI / 180);
      const ex = cx + scale * Math.cos(angle);
      const ey = cy - scale * Math.sin(angle); // canvas y is inverted

      const color = COLORS[i % COLORS.length];

      // Shadow glow
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;

      // Arrow shaft
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Arrow head
      const headLen = 11;
      const headAngle = Math.atan2(ey - cy, ex - cx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - headLen * Math.cos(headAngle - 0.38), ey - headLen * Math.sin(headAngle - 0.38));
      ctx.lineTo(ex - headLen * Math.cos(headAngle + 0.38), ey - headLen * Math.sin(headAngle + 0.38));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';

      // Label — offset slightly so it doesn't overlap the arrowhead
      const lx = ex + 8 * Math.cos(headAngle);
      const ly = ey + 8 * Math.sin(headAngle) - 4;
      ctx.fillStyle = color;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${phasor.node}  ${phasor.magnitude.toFixed(2)}V ∠${phasor.phase.toFixed(1)}°`,
        lx, ly
      );
    });
  }, [result, zoom]);

  if (!result?.phasors?.length) {
    return <EmptyState text="Faz diyagramı için AC analizi çalıştırın" />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header with zoom controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 12px', borderBottom: '1px solid #2d3148', flexShrink: 0 }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8' }}>Faz Diyagramı (Phasor)</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '11px', color: '#475569' }}>Yakınlık:</span>
          <button onClick={() => setZoom(z => Math.max(0.2, parseFloat((z - 0.2).toFixed(1))))} style={btnStyle}>−</button>
          <span style={{ fontSize: '11px', color: '#94a3b8', minWidth: '34px', textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button onClick={() => setZoom(z => Math.min(4.0, parseFloat((z + 0.2).toFixed(1))))} style={btnStyle}>+</button>
          <button onClick={() => setZoom(1.0)} style={{ ...btnStyle, fontSize: '10px', paddingLeft: '6px', paddingRight: '6px' }} title="Sıfırla">↺</button>
        </div>
      </div>

      {/* Canvas container */}
      <div ref={containerRef} style={{ flex: 1, position: 'relative', minHeight: 0 }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>
    </div>
  );
}

const btnStyle = {
  background: '#22263a',
  border: '1px solid #2d3148',
  color: '#94a3b8',
  cursor: 'pointer',
  borderRadius: '4px',
  padding: '2px 7px',
  fontSize: '14px',
  lineHeight: 1,
};
