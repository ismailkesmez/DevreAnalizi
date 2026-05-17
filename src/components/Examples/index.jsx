import { useState } from 'react';
import { useCircuitStore } from '../../store/circuitStore.js';
import { EXAMPLES } from '../../data/examples.js';

const TYPE_LABELS = { dc: 'DC', ac: 'AC', frequency: 'Freq', transient: 'Geçici', power: 'Güç' };
const TYPE_COLORS = { dc: '#3b82f6', ac: '#a78bfa', frequency: '#f59e0b', transient: '#34d399', power: '#f87171' };

export default function ExamplesPanel({ onClose }) {
  const loadCircuit = useCircuitStore(s => s.loadCircuit);
  const setAnalysisType = useCircuitStore(s => s.setAnalysisType);

  const handleLoad = (example) => {
    loadCircuit({ components: example.components, connections: example.connections });
    setAnalysisType(example.type);
    onClose?.();
  };

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onClick={e => e.target === e.currentTarget && onClose?.()}
    >
      <div
        className="rounded-xl shadow-2xl"
        style={{ background: '#1a1d27', border: '1px solid #2d3148', width: '580px', maxHeight: '80vh', overflowY: 'auto' }}
      >
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid #2d3148' }}>
          <h2 className="text-sm font-bold" style={{ color: '#e2e8f0' }}>Örnek Devreler</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '18px' }}>×</button>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4">
          {EXAMPLES.map(example => (
            <button
              key={example.id}
              onClick={() => handleLoad(example)}
              className="rounded-lg p-4 text-left transition-all"
              style={{
                background: '#22263a',
                border: '1px solid #2d3148',
                cursor: 'pointer',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#3b82f6'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#2d3148'}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>{example.name}</span>
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: (TYPE_COLORS[example.type] || '#3b82f6') + '22', color: TYPE_COLORS[example.type] || '#3b82f6', whiteSpace: 'nowrap' }}
                >
                  {TYPE_LABELS[example.type]}
                </span>
              </div>
              <p className="text-xs" style={{ color: '#64748b' }}>{example.description}</p>
              <div className="mt-2 flex gap-1 flex-wrap">
                {example.components.filter(c => c.type !== 'GND').map(c => (
                  <span key={c.id} className="text-xs px-1.5 py-0.5 rounded" style={{ background: '#2d3148', color: '#94a3b8' }}>
                    {c.label}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
