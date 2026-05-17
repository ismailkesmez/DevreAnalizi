import { useRef, useState, useCallback, useEffect } from 'react';
import { useCircuitStore } from '../../store/circuitStore.js';
import { getSymbol, getRotatedPinPos, COMPONENT_COLORS } from './ComponentSymbols.jsx';
import ValueDialog from './ValueDialog.jsx';

const GRID = 20;
const PIN_SNAP = 22; // pin snap mesafesi (px, world koordinat)

export default function CircuitCanvas() {
  const svgRef = useRef(null);
  const [editingId, setEditingId] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(null);
  const [panning, setPanning] = useState(null);
  const [hoverPin, setHoverPin] = useState(null); // wire modunda hover

  const {
    components, connections, selectedId, tool,
    wireStart, zoom, pan,
    select, deselect, setTool,
    addComponent, deleteComponent, moveComponent, updateComponent,
    startWire, finishWire, cancelWire,
    deleteConnection, setZoom, setPan,
  } = useCircuitStore();

  // ── Koordinat dönüşümleri ─────────────────────────────────────────
  const toWorld = useCallback((cx, cy) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: (cx - r.left - pan.x) / zoom, y: (cy - r.top - pan.y) / zoom };
  }, [zoom, pan]);

  const snap = (v) => Math.round(v / GRID) * GRID;

  // En yakın pini bul (world koordinatlarında)
  const findNearestPin = useCallback((wx, wy, excludeId = null) => {
    let best = null, bestDist = PIN_SNAP;
    for (const c of components) {
      if (c.id === excludeId) continue;
      const pins = getRotatedPinPos(c.type, c.rotation || 0, c.x, c.y);
      for (const [pin, pos] of Object.entries(pins)) {
        const d = Math.hypot(pos.x - wx, pos.y - wy);
        if (d < bestDist) { bestDist = d; best = { id: c.id, pin, x: pos.x, y: pos.y }; }
      }
    }
    return best;
  }, [components]);

  // ── Canvas tıklama — tüm wire ve yerleştirme mantığı burada ───────
  const handleCanvasClick = useCallback((e) => {
    if (e.button !== 0) return;
    const { x, y } = toWorld(e.clientX, e.clientY);

    // Wire modu: tüm pin bağlama işlemi burada, event bubbling sorunsuz
    if (tool === 'wire') {
      // Store'dan güncel wireStart oku (stale closure sorunundan kaçın)
      const ws = useCircuitStore.getState().wireStart;
      const nearPin = findNearestPin(x, y, ws?.id ?? null);

      if (!nearPin) {
        if (ws) cancelWire();
        return;
      }
      if (!ws) {
        startWire(nearPin);
        return;
      }
      // Aynı pin: iptal
      if (nearPin.id === ws.id && nearPin.pin === ws.pin) {
        cancelWire();
        return;
      }
      finishWire(nearPin);
      return;
    }

    if (tool === 'select') {
      deselect();
      return;
    }

    // Bileşen yerleştir
    addComponent(tool, snap(x), snap(y));
  }, [tool, toWorld, findNearestPin, startWire, finishWire, cancelWire, deselect, addComponent]);

  // ── Mouse move: sürükleme + pan + wire önizleme ───────────────────
  const handleMouseMove = useCallback((e) => {
    if (panning) {
      setPan({ x: e.clientX - panning.ox, y: e.clientY - panning.oy });
    }
    const { x, y } = toWorld(e.clientX, e.clientY);
    const sx = snap(x), sy = snap(y);
    setMousePos({ x: sx, y: sy });

    if (dragging) {
      const dx = sx - dragging.lastX;
      const dy = sy - dragging.lastY;
      if (dx !== 0 || dy !== 0) {
        moveComponent(dragging.id, dx, dy);
        setDragging(d => ({ ...d, lastX: sx, lastY: sy }));
      }
    }

    // Wire hover pin
    const ws = useCircuitStore.getState().wireStart;
    if (tool === 'wire') {
      setHoverPin(findNearestPin(x, y, ws?.id ?? null));
    } else {
      setHoverPin(null);
    }
  }, [panning, setPan, toWorld, dragging, moveComponent, tool, findNearestPin]);

  const handleMouseUp = useCallback(() => {
    if (panning) setPanning(null);
    if (dragging) {
      setDragging(null);
      useCircuitStore.getState().pushHistory();
    }
  }, [panning, dragging]);

  // ── Pan başlat (orta tuş veya Alt+sol) ───────────────────────────
  const handleCanvasMouseDown = useCallback((e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setPanning({ ox: e.clientX - pan.x, oy: e.clientY - pan.y });
      e.preventDefault();
    }
  }, [pan]);

  // ── Bileşen sürükleme başlat ──────────────────────────────────────
  const handleCompMouseDown = useCallback((e, id) => {
    if (tool !== 'select') return;
    e.stopPropagation(); // canvas panı tetiklemesin
    const { x, y } = toWorld(e.clientX, e.clientY);
    setDragging({ id, lastX: snap(x), lastY: snap(y) });
    select(id);
  }, [tool, toWorld, select]);

  // Component rect onClick: select modunda canvas click'i durdur (deselect olmasın)
  // Wire modunda: propagation'ı durdurma — canvas seviyesinde pin hit-testing yapacağız
  const handleCompClick = useCallback((e, id) => {
    if (tool === 'select') {
      e.stopPropagation();
      select(id);
    }
    // wire modunda: olayı canvas'a bırak
  }, [tool, select]);

  const handleCompDblClick = useCallback((e, id) => {
    e.stopPropagation();
    setEditingId(id);
  }, []);

  // ── Klavye ───────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (document.activeElement.tagName === 'INPUT') return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) deleteComponent(selectedId);
      }
      if (e.key === 'Escape') { cancelWire(); deselect(); setTool('select'); }
      if ((e.key === 'r' || e.key === 'R') && selectedId) {
        const c = useCircuitStore.getState().components.find(c => c.id === selectedId);
        if (c) updateComponent(selectedId, { rotation: ((c.rotation || 0) + 90) % 360 });
      }
      if (e.ctrlKey && e.key === 'z') useCircuitStore.getState().undo();
      if (e.ctrlKey && e.key === 'y') useCircuitStore.getState().redo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, deleteComponent, cancelWire, deselect, setTool, updateComponent]);

  // ── Zoom ─────────────────────────────────────────────────────────
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    setZoom(Math.max(0.2, Math.min(3, zoom * (e.deltaY < 0 ? 1.1 : 0.9))));
  }, [zoom, setZoom]);

  const cursor = panning || dragging ? 'grabbing'
    : tool === 'wire' ? 'crosshair'
    : tool !== 'select' ? 'cell'
    : 'default';

  // Tel önizleme: wireStart → mousePos (veya hover pin)
  const ws = useCircuitStore.getState().wireStart; // en güncel değer
  const previewEnd = hoverPin || mousePos;
  const wirePreview = wireStart
    ? `M ${wireStart.x} ${wireStart.y} L ${previewEnd.x} ${previewEnd.y}`
    : null;

  return (
    <div style={{ flex: 1, position: 'relative', background: '#0f1117', overflow: 'hidden' }}>
      <svg
        ref={svgRef}
        width="100%" height="100%"
        style={{ display: 'block', cursor }}
        onClick={handleCanvasClick}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
          <GridPattern />

          {/* Mevcut bağlantılar — pin pozisyonları dinamik hesaplanır */}
          {connections.map(conn => (
            <WireLine key={conn.id} conn={conn} components={components} onDelete={() => deleteConnection(conn.id)} />
          ))}

          {/* Tel önizlemesi */}
          {wirePreview && (
            <>
              <path d={wirePreview} fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray="6,3" />
              <circle cx={wireStart.x} cy={wireStart.y} r={4} fill="#3b82f6" />
            </>
          )}

          {/* Bileşenler */}
          {components.map(comp => (
            <ComponentNode
              key={comp.id}
              comp={comp}
              selected={selectedId === comp.id}
              tool={tool}
              onMouseDown={e => handleCompMouseDown(e, comp.id)}
              onClick={e => handleCompClick(e, comp.id)}
              onDblClick={e => handleCompDblClick(e, comp.id)}
            />
          ))}

          {/* Pin göstergeler — wire modunda tüm pinleri göster */}
          {tool === 'wire' && (
            <PinLayer
              components={components}
              wireStart={wireStart}
              hoverPin={hoverPin}
            />
          )}
        </g>
      </svg>

      {editingId && <ValueDialog compId={editingId} onClose={() => setEditingId(null)} />}
      <StatusBar tool={tool} wireStart={wireStart} selectedId={selectedId} zoom={zoom} />
    </div>
  );
}

// ── Pin katmanı: sadece görsel, click yok (canvas hallediyor) ─────────
function PinLayer({ components, wireStart, hoverPin }) {
  return components.flatMap(comp => {
    const pins = getRotatedPinPos(comp.type, comp.rotation || 0, comp.x, comp.y);
    return Object.entries(pins).map(([pin, pos]) => {
      const isStart = wireStart?.id === comp.id && wireStart?.pin === pin;
      const isHover = hoverPin?.id === comp.id && hoverPin?.pin === pin;

      return (
        <g key={`${comp.id}:${pin}`} style={{ pointerEvents: 'none' }}>
          {/* Hover halkası */}
          {isHover && (
            <circle cx={pos.x} cy={pos.y} r={10}
              fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3,2" />
          )}
          {/* Pin noktası */}
          <circle
            cx={pos.x} cy={pos.y}
            r={isStart ? 5 : 3.5}
            fill={isStart ? '#3b82f6' : isHover ? '#60a5fa' : '#64748b'}
            stroke={isStart ? '#93c5fd' : 'none'}
            strokeWidth="1.5"
          />
        </g>
      );
    });
  });
}

// ── Bileşen ─────────────────────────────────────────────────────────
function ComponentNode({ comp, selected, tool, onMouseDown, onClick, onDblClick }) {
  const isH = comp.type === 'R' || comp.type === 'C' || comp.type === 'L';
  const isGND = comp.type === 'GND';

  const hit = isH
    ? { x: -44, y: -24, w: 88, h: 48 }
    : isGND
    ? { x: -22, y: -24, w: 44, h: 44 }
    : { x: -26, y: -42, w: 52, h: 84 };

  return (
    <g transform={`translate(${comp.x},${comp.y}) rotate(${comp.rotation || 0})`}>
      {/* Şeffaf hit alanı */}
      <rect
        x={hit.x} y={hit.y} width={hit.w} height={hit.h}
        fill="transparent" rx="4"
        style={{ cursor: tool === 'select' ? 'grab' : 'default' }}
        onMouseDown={onMouseDown}
        onClick={onClick}
        onDoubleClick={onDblClick}
      />

      {/* Seçim çerçevesi */}
      {selected && (
        <rect
          x={hit.x} y={hit.y} width={hit.w} height={hit.h}
          fill="rgba(59,130,246,0.06)" stroke="#3b82f6"
          strokeWidth="1.5" strokeDasharray="4,3" rx="4"
          style={{ pointerEvents: 'none' }}
        />
      )}

      {/* Sembol */}
      <g style={{ pointerEvents: 'none' }}>
        {getSymbol(comp.type, selected, false)}
      </g>

      {/* Etiket */}
      <text
        x={isH ? 0 : 24} y={isH ? -14 : -10}
        textAnchor="middle" fontSize="10" fill="#94a3b8"
        style={{ userSelect: 'none', pointerEvents: 'none' }}
      >
        {comp.label}
      </text>

      {/* Değer */}
      {comp.type !== 'GND' && (
        <text
          x={isH ? 0 : 24} y={isH ? 24 : 10}
          textAnchor="middle" fontSize="9" fill="#475569"
          style={{ userSelect: 'none', pointerEvents: 'none' }}
        >
          {formatValueLabel(comp.value, comp.type)}
        </text>
      )}
    </g>
  );
}

// ── Yardımcılar ──────────────────────────────────────────────────────
function GridPattern() {
  return (
    <g>
      <defs>
        <pattern id="grid" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <circle cx="0" cy="0" r="0.8" fill="#1e2235" />
        </pattern>
      </defs>
      <rect width="10000" height="10000" x="-2000" y="-2000" fill="url(#grid)" />
    </g>
  );
}

function WireLine({ conn, components, onDelete }) {
  // Pin pozisyonlarını bileşenin güncel konumundan hesapla
  const fromComp = components.find(c => c.id === conn.fromId);
  const toComp = components.find(c => c.id === conn.toId);
  if (!fromComp || !toComp) return null;

  const fromPins = getRotatedPinPos(fromComp.type, fromComp.rotation || 0, fromComp.x, fromComp.y);
  const toPins   = getRotatedPinPos(toComp.type,   toComp.rotation   || 0, toComp.x,   toComp.y);
  const start = fromPins[conn.fromPin];
  const end   = toPins[conn.toPin];
  if (!start || !end) return null;

  const d = `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
  return (
    <g>
      <path d={d} fill="none" stroke="transparent" strokeWidth="12"
        style={{ cursor: 'pointer' }}
        onClick={e => { e.stopPropagation(); onDelete(); }} />
      <path d={d} fill="none" stroke="#475569" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />
    </g>
  );
}

function StatusBar({ tool, wireStart, selectedId, zoom }) {
  let msg = '';
  if (tool === 'wire' && !wireStart) msg = '⚡ Bileşen pinine tıklayın — tel başlat';
  else if (tool === 'wire' && wireStart) msg = '⚡ Hedef pine tıklayın • ESC: iptal';
  else if (tool !== 'select') msg = `Canvas'a tıklayın — ${tool} ekle`;
  else if (selectedId) msg = 'DEL sil • R döndür • Çift tık değer';
  else msg = `Zoom ${Math.round(zoom * 100)}% • Alt+sürükle pan`;
  return (
    <div style={{
      position: 'absolute', bottom: 8, left: 8, fontSize: '11px',
      padding: '3px 8px', borderRadius: '4px',
      background: 'rgba(26,29,39,0.85)', color: '#64748b', pointerEvents: 'none',
    }}>
      {msg}
    </div>
  );
}

function formatValueLabel(value, type) {
  if (value == null) return '';
  const abs = Math.abs(value);
  if (type === 'C') {
    if (abs >= 1e-3) return `${(value * 1e3).toPrecision(3)}mF`;
    if (abs >= 1e-6) return `${(value * 1e6).toPrecision(3)}µF`;
    if (abs >= 1e-9) return `${(value * 1e9).toPrecision(3)}nF`;
    return `${(value * 1e12).toPrecision(3)}pF`;
  }
  if (type === 'L') {
    if (abs >= 1) return `${value.toPrecision(3)}H`;
    if (abs >= 1e-3) return `${(value * 1e3).toPrecision(3)}mH`;
    return `${(value * 1e6).toPrecision(3)}µH`;
  }
  if (type === 'R') {
    if (abs >= 1e6) return `${(value / 1e6).toPrecision(3)}MΩ`;
    if (abs >= 1e3) return `${(value / 1e3).toPrecision(3)}kΩ`;
    return `${value}Ω`;
  }
  return `${value}${type === 'V' || type === 'VAC' ? 'V' : type === 'I' ? 'A' : ''}`;
}
