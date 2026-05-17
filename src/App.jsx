import { useState } from 'react';
import Editor from './components/Editor/index.jsx';
import AnalysisPanel from './components/Analysis/index.jsx';
import Charts from './components/Charts/index.jsx';
import ResultsPanel from './components/Results/index.jsx';
import ExamplesPanel from './components/Examples/index.jsx';
import { useCircuitStore } from './store/circuitStore.js';
import { exportSVG, exportPNG } from './utils/export.js';

export default function App() {
  const [showExamples, setShowExamples] = useState(false);
  const [leftWidth, setLeftWidth] = useState(65);
  const components = useCircuitStore(s => s.components);
  const connections = useCircuitStore(s => s.connections);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#0f1117' }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        height: '44px',
        background: '#1a1d27',
        borderBottom: '1px solid #2d3148',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '15px', fontWeight: 700, color: '#e2e8f0', letterSpacing: '-0.3px' }}>
            ⚡ Devre Analizi
          </span>
          <span style={{ fontSize: '11px', color: '#475569', padding: '2px 6px', background: '#22263a', borderRadius: '4px', border: '1px solid #2d3148' }}>
            v0.1
          </span>
          <span style={{ fontSize: '11px', color: '#475569' }}>
            İsmail KESMEZ
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <NavBtn onClick={() => setShowExamples(true)}>📋 Örnekler</NavBtn>
          <NavBtn onClick={() => {
            const svg = document.querySelector('#circuit-canvas svg');
            exportSVG(svg);
          }}>↓ SVG</NavBtn>
          <NavBtn onClick={() => {
            const svg = document.querySelector('#circuit-canvas svg');
            exportPNG(svg);
          }}>↓ PNG</NavBtn>
          <span style={{ fontSize: '11px', color: '#2d3148' }}>|</span>
          <span style={{ fontSize: '11px', color: '#475569' }}>
            {components.length} bileşen · {connections.length} bağlantı
          </span>
        </div>
      </header>

      {/* Main */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {/* Sol panel */}
        <div style={{ display: 'flex', flexDirection: 'column', width: `${leftWidth}%`, minWidth: 0 }}>
          <div id="circuit-canvas" style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
            <Editor />
          </div>
          <AnalysisPanel />
          <ResultsPanel />
        </div>

        {/* Resize handle */}
        <ResizeHandle leftWidth={leftWidth} setLeftWidth={setLeftWidth} />

        {/* Sağ panel: Grafikler */}
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <Charts />
        </div>
      </div>

      {showExamples && <ExamplesPanel onClose={() => setShowExamples(false)} />}
    </div>
  );
}

function NavBtn({ onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '4px 10px',
        fontSize: '12px',
        background: '#22263a',
        border: '1px solid #2d3148',
        color: '#94a3b8',
        borderRadius: '6px',
        cursor: 'pointer',
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = '#3b82f6'}
      onMouseLeave={e => e.currentTarget.style.borderColor = '#2d3148'}
    >
      {children}
    </button>
  );
}

function ResizeHandle({ leftWidth, setLeftWidth }) {
  const handleMouseDown = (e) => {
    const startX = e.clientX;
    const startWidth = leftWidth;
    const totalWidth = document.body.clientWidth;

    const onMove = (e) => {
      const dx = e.clientX - startX;
      const newWidth = Math.max(30, Math.min(80, startWidth + (dx / totalWidth) * 100));
      setLeftWidth(newWidth);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{ width: '4px', background: '#2d3148', cursor: 'col-resize', flexShrink: 0 }}
      onMouseEnter={e => e.currentTarget.style.background = '#3b82f6'}
      onMouseLeave={e => e.currentTarget.style.background = '#2d3148'}
    />
  );
}
