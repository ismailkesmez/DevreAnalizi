// SVG sembolleri her bileşen tipi için
// Her sembol (0,0) merkezli, kendi koordinat sisteminde

export function ResistorSymbol({ color = '#60a5fa' }) {
  return (
    <g>
      <line x1="-30" y1="0" x2="-12" y2="0" stroke={color} strokeWidth="2" />
      <rect x="-12" y="-6" width="24" height="12" fill="none" stroke={color} strokeWidth="2" />
      <line x1="12" y1="0" x2="30" y2="0" stroke={color} strokeWidth="2" />
    </g>
  );
}

export function CapacitorSymbol({ color = '#34d399' }) {
  return (
    <g>
      <line x1="-30" y1="0" x2="-6" y2="0" stroke={color} strokeWidth="2" />
      <line x1="-6" y1="-12" x2="-6" y2="12" stroke={color} strokeWidth="3" />
      <line x1="6" y1="-12" x2="6" y2="12" stroke={color} strokeWidth="3" />
      <line x1="6" y1="0" x2="30" y2="0" stroke={color} strokeWidth="2" />
    </g>
  );
}

export function InductorSymbol({ color = '#f59e0b' }) {
  const arcs = [];
  const cx = [-18, -6, 6, 18];
  cx.forEach((x, i) => {
    arcs.push(
      <path key={i} d={`M ${x - 6} 0 A 6 6 0 0 1 ${x + 6} 0`} fill="none" stroke={color} strokeWidth="2" />
    );
  });
  return (
    <g>
      <line x1="-30" y1="0" x2="-24" y2="0" stroke={color} strokeWidth="2" />
      {arcs}
      <line x1="24" y1="0" x2="30" y2="0" stroke={color} strokeWidth="2" />
    </g>
  );
}

export function DCSourceSymbol({ color = '#f87171' }) {
  return (
    <g>
      <line x1="0" y1="-35" x2="0" y2="-16" stroke={color} strokeWidth="2" />
      <circle cx="0" cy="0" r="16" fill="none" stroke={color} strokeWidth="2" />
      <text x="0" y="-4" textAnchor="middle" fontSize="10" fill={color} fontFamily="sans-serif">+</text>
      <text x="0" y="10" textAnchor="middle" fontSize="12" fill={color} fontFamily="sans-serif">─</text>
      <line x1="0" y1="16" x2="0" y2="35" stroke={color} strokeWidth="2" />
    </g>
  );
}

export function ACSourceSymbol({ color = '#a78bfa' }) {
  return (
    <g>
      <line x1="0" y1="-35" x2="0" y2="-16" stroke={color} strokeWidth="2" />
      <circle cx="0" cy="0" r="16" fill="none" stroke={color} strokeWidth="2" />
      <path d="M -8 2 Q -4 -8 0 2 Q 4 12 8 2" fill="none" stroke={color} strokeWidth="2" />
      <line x1="0" y1="16" x2="0" y2="35" stroke={color} strokeWidth="2" />
    </g>
  );
}

export function CurrentSourceSymbol({ color = '#fb923c' }) {
  return (
    <g>
      <line x1="0" y1="-35" x2="0" y2="-16" stroke={color} strokeWidth="2" />
      <circle cx="0" cy="0" r="16" fill="none" stroke={color} strokeWidth="2" />
      <line x1="0" y1="8" x2="0" y2="-8" stroke={color} strokeWidth="2" />
      <polygon points="0,-8 -5,-2 5,-2" fill={color} />
      <line x1="0" y1="16" x2="0" y2="35" stroke={color} strokeWidth="2" />
    </g>
  );
}

export function GNDSymbol({ color = '#94a3b8' }) {
  return (
    <g>
      <line x1="0" y1="-20" x2="0" y2="0" stroke={color} strokeWidth="2" />
      <line x1="-14" y1="0" x2="14" y2="0" stroke={color} strokeWidth="2.5" />
      <line x1="-9" y1="6" x2="9" y2="6" stroke={color} strokeWidth="2" />
      <line x1="-4" y1="12" x2="4" y2="12" stroke={color} strokeWidth="2" />
    </g>
  );
}

export function getSymbol(type, selected, highlighted) {
  const baseColor = selected ? '#fff' : highlighted ? '#fbbf24' : undefined;
  const colors = {
    R: baseColor || '#60a5fa',
    C: baseColor || '#34d399',
    L: baseColor || '#f59e0b',
    V: baseColor || '#f87171',
    VAC: baseColor || '#a78bfa',
    I: baseColor || '#fb923c',
    GND: baseColor || '#94a3b8',
  };
  const color = colors[type] || '#e2e8f0';
  switch (type) {
    case 'R': return <ResistorSymbol color={color} />;
    case 'C': return <CapacitorSymbol color={color} />;
    case 'L': return <InductorSymbol color={color} />;
    case 'V': return <DCSourceSymbol color={color} />;
    case 'VAC': return <ACSourceSymbol color={color} />;
    case 'I': return <CurrentSourceSymbol color={color} />;
    case 'GND': return <GNDSymbol color={color} />;
    default: return null;
  }
}

// Pin konumları (bileşen merkezine göre, rotation=0)
export function getPinPositions(type) {
  switch (type) {
    case 'R': case 'C': case 'L':
      return { a: { x: -30, y: 0 }, b: { x: 30, y: 0 } };
    case 'V': case 'VAC': case 'I':
      return { p: { x: 0, y: -35 }, n: { x: 0, y: 35 } };
    case 'GND':
      return { p: { x: 0, y: -20 } };
    default:
      return {};
  }
}

export function getRotatedPinPos(type, rotation, cx, cy) {
  const pins = getPinPositions(type);
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const result = {};
  Object.entries(pins).forEach(([pin, pos]) => {
    result[pin] = {
      x: cx + pos.x * cos - pos.y * sin,
      y: cy + pos.x * sin + pos.y * cos,
    };
  });
  return result;
}

export const COMPONENT_COLORS = {
  R: '#60a5fa',
  C: '#34d399',
  L: '#f59e0b',
  V: '#f87171',
  VAC: '#a78bfa',
  I: '#fb923c',
  GND: '#94a3b8',
};
