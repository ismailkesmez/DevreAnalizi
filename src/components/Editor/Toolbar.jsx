import { useCircuitStore } from '../../store/circuitStore.js';

const TOOLS = [
  { id: 'select', label: 'Seç', icon: '↖', title: 'Seç / Taşı (S)' },
  { id: 'wire', label: 'Tel', icon: '⚡', title: 'Tel Çiz (W)' },
];

const COMPONENTS = [
  { id: 'R', label: 'R', title: 'Direnç', color: '#60a5fa' },
  { id: 'C', label: 'C', title: 'Kondansatör', color: '#34d399' },
  { id: 'L', label: 'L', title: 'Bobin', color: '#f59e0b' },
  { id: 'V', label: 'V─', title: 'DC Gerilim Kaynağı', color: '#f87171' },
  { id: 'VAC', label: 'V~', title: 'AC Gerilim Kaynağı', color: '#a78bfa' },
  { id: 'I', label: 'I', title: 'Akım Kaynağı', color: '#fb923c' },
  { id: 'GND', label: '⏚', title: 'Toprak (GND)', color: '#94a3b8' },
];

export default function Toolbar() {
  const tool = useCircuitStore(s => s.tool);
  const setTool = useCircuitStore(s => s.setTool);
  const undo = useCircuitStore(s => s.undo);
  const redo = useCircuitStore(s => s.redo);
  const clearCircuit = useCircuitStore(s => s.clearCircuit);
  const saveToStorage = useCircuitStore(s => s.saveToStorage);
  const loadFromStorage = useCircuitStore(s => s.loadFromStorage);

  return (
    <div
      className="flex flex-col gap-1 p-2 select-none"
      style={{ background: '#1a1d27', borderRight: '1px solid #2d3148', width: '56px', minWidth: '56px' }}
    >
      {/* Araçlar */}
      {TOOLS.map(t => (
        <ToolBtn key={t.id} active={tool === t.id} onClick={() => setTool(t.id)} title={t.title}>
          {t.icon}
        </ToolBtn>
      ))}

      <Divider />

      {/* Bileşenler */}
      {COMPONENTS.map(c => (
        <ToolBtn
          key={c.id}
          active={tool === c.id}
          onClick={() => setTool(c.id)}
          title={c.title}
          color={tool === c.id ? c.color : undefined}
        >
          <span style={{ fontSize: c.id === 'GND' ? '16px' : '13px', fontWeight: 700 }}>{c.label}</span>
        </ToolBtn>
      ))}

      <Divider />

      {/* Eylemler */}
      <ToolBtn onClick={undo} title="Geri Al (Ctrl+Z)">↩</ToolBtn>
      <ToolBtn onClick={redo} title="İleri Al (Ctrl+Y)">↪</ToolBtn>
      <ToolBtn onClick={saveToStorage} title="Kaydet">💾</ToolBtn>
      <ToolBtn onClick={loadFromStorage} title="Yükle">📂</ToolBtn>
      <ToolBtn onClick={clearCircuit} title="Temizle" danger>🗑</ToolBtn>
    </div>
  );
}

function ToolBtn({ active, onClick, title, children, color, danger }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: '40px',
        height: '40px',
        borderRadius: '8px',
        border: active ? '1px solid #3b82f6' : '1px solid transparent',
        background: active ? (color ? color + '22' : '#3b82f622') : 'transparent',
        color: danger ? '#ef4444' : (color && active ? color : '#94a3b8'),
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '16px',
        transition: 'all 0.15s',
      }}
      onMouseEnter={e => { if (!active) e.currentTarget.style.background = '#22263a'; }}
      onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div style={{ height: '1px', background: '#2d3148', margin: '4px 0' }} />;
}
