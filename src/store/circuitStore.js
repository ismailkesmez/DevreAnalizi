import { create } from 'zustand';

const GRID_SIZE = 20;

let nextId = 1;
const uid = () => `c${nextId++}`;

export const useCircuitStore = create((set, get) => ({
  components: [],
  connections: [],
  selectedId: null,
  tool: 'select', // 'select' | 'R' | 'C' | 'L' | 'V' | 'VAC' | 'I' | 'GND' | 'wire'
  wireStart: null, // { id, pin, x, y }
  wirePoints: [], // current drawing points
  analysisResult: null,
  analysisType: 'dc',
  frequency: 1000,
  history: [],
  historyIndex: -1,
  zoom: 1,
  pan: { x: 0, y: 0 },

  // ── Bileşen işlemleri ──
  addComponent(type, x, y) {
    const snapped = { x: snap(x), y: snap(y) };
    const comp = createComponent(type, snapped.x, snapped.y);
    set(s => ({
      components: [...s.components, comp],
      selectedId: comp.id,
    }));
    get().pushHistory();
    return comp;
  },

  updateComponent(id, updates) {
    set(s => ({
      components: s.components.map(c => c.id === id ? { ...c, ...updates } : c),
    }));
    get().pushHistory();
  },

  deleteComponent(id) {
    set(s => ({
      components: s.components.filter(c => c.id !== id),
      connections: s.connections.filter(c => c.fromId !== id && c.toId !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    }));
    get().pushHistory();
  },

  moveComponent(id, dx, dy) {
    set(s => ({
      components: s.components.map(c =>
        c.id === id ? { ...c, x: snap(c.x + dx), y: snap(c.y + dy) } : c
      ),
      // Bağlantı koordinatları WireLine tarafından dinamik hesaplanır, burada güncellemeye gerek yok
    }));
  },

  // ── Bağlantı işlemleri ──
  addConnection(conn) {
    set(s => ({ connections: [...s.connections, { id: uid(), ...conn }] }));
    get().pushHistory();
  },

  deleteConnection(id) {
    set(s => ({ connections: s.connections.filter(c => c.id !== id) }));
    get().pushHistory();
  },

  // ── Tel çizim ──
  startWire(start) {
    set({ wireStart: start, wirePoints: [{ x: start.x, y: start.y }] });
  },

  addWirePoint(x, y) {
    set(s => ({ wirePoints: [...s.wirePoints, { x: snap(x), y: snap(y) }] }));
  },

  finishWire(end) {
    const { wireStart, wirePoints } = get();
    if (!wireStart) return;

    const conn = {
      id: uid(),
      fromId: wireStart.id,
      fromPin: wireStart.pin,
      toId: end.id,
      toPin: end.pin,
      x1: wireStart.x,
      y1: wireStart.y,
      x2: end.x,
      y2: end.y,
      points: [...wirePoints, { x: end.x, y: end.y }],
    };

    set(s => ({
      connections: [...s.connections, conn],
      wireStart: null,
      wirePoints: [],
    }));
    get().pushHistory();
  },

  cancelWire() {
    set({ wireStart: null, wirePoints: [] });
  },

  // ── Seçim ──
  select(id) { set({ selectedId: id }); },
  deselect() { set({ selectedId: null }); },

  // ── Araç ──
  setTool(tool) { set({ tool, wireStart: null, wirePoints: [], selectedId: null }); },

  // ── Analiz ──
  setAnalysisType(type) { set({ analysisType: type }); },
  setFrequency(f) { set({ frequency: f }); },
  setAnalysisResult(result) { set({ analysisResult: result }); },

  // ── Devre yükle (örnek) ──
  loadCircuit({ components, connections }) {
    // Yeni ID'ler ata
    const idMap = {};
    const newComps = components.map(c => {
      const newId = uid();
      idMap[c.id] = newId;
      return { ...c, id: newId };
    });
    const newConns = connections.map(c => ({
      ...c,
      id: uid(),
      fromId: idMap[c.fromId] || c.fromId,
      toId: idMap[c.toId] || c.toId,
    }));
    set({ components: newComps, connections: newConns, selectedId: null, analysisResult: null });
    get().pushHistory();
  },

  clearCircuit() {
    set({ components: [], connections: [], selectedId: null, analysisResult: null });
    get().pushHistory();
  },

  // ── Undo/Redo ──
  pushHistory() {
    const { components, connections, history, historyIndex } = get();
    const snapshot = JSON.stringify({ components, connections });
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(snapshot);
    if (newHistory.length > 50) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo() {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const idx = historyIndex - 1;
    const { components, connections } = JSON.parse(history[idx]);
    set({ components, connections, historyIndex: idx, selectedId: null });
  },

  redo() {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const idx = historyIndex + 1;
    const { components, connections } = JSON.parse(history[idx]);
    set({ components, connections, historyIndex: idx, selectedId: null });
  },

  // ── Zoom/Pan ──
  setZoom(zoom) { set({ zoom: Math.max(0.2, Math.min(3, zoom)) }); },
  setPan(pan) { set({ pan }); },

  // ── localStorage ──
  saveToStorage() {
    const { components, connections } = get();
    localStorage.setItem('devre-analizi', JSON.stringify({ components, connections }));
  },

  loadFromStorage() {
    try {
      const data = localStorage.getItem('devre-analizi');
      if (data) {
        const { components, connections } = JSON.parse(data);
        set({ components, connections });
      }
    } catch {}
  },
}));

function snap(v) {
  return Math.round(v / GRID_SIZE) * GRID_SIZE;
}

const COMPONENT_DEFAULTS = {
  R: { label: 'R', value: 1000, unit: 'Ω', width: 60, height: 20 },
  C: { label: 'C', value: 10e-6, unit: 'F', width: 60, height: 20 },
  L: { label: 'L', value: 10e-3, unit: 'H', width: 60, height: 20 },
  V: { label: 'V', value: 10, unit: 'V', width: 40, height: 60 },
  VAC: { label: 'VAC', value: 10, unit: 'V', width: 40, height: 60 },
  I: { label: 'I', value: 0.001, unit: 'A', width: 40, height: 60 },
  GND: { label: 'GND', value: 0, unit: '', width: 30, height: 30 },
};

function createComponent(type, x, y) {
  const defaults = COMPONENT_DEFAULTS[type] || COMPONENT_DEFAULTS.R;
  return {
    id: uid(),
    type,
    x,
    y,
    rotation: 0,
    ...defaults,
    label: `${defaults.label}${nextId - 1}`,
  };
}
