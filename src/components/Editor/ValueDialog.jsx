import { useState, useEffect, useRef } from 'react';
import { useCircuitStore } from '../../store/circuitStore.js';

const UNIT_PRESETS = {
  R: [
    { label: '100 Ω', value: 100 }, { label: '1 kΩ', value: 1000 },
    { label: '10 kΩ', value: 10000 }, { label: '100 kΩ', value: 100000 },
    { label: '1 MΩ', value: 1e6 },
  ],
  C: [
    { label: '1 pF', value: 1e-12 }, { label: '10 nF', value: 10e-9 },
    { label: '100 nF', value: 100e-9 }, { label: '1 µF', value: 1e-6 },
    { label: '10 µF', value: 10e-6 }, { label: '100 µF', value: 100e-6 },
  ],
  L: [
    { label: '1 µH', value: 1e-6 }, { label: '10 µH', value: 10e-6 },
    { label: '1 mH', value: 1e-3 }, { label: '10 mH', value: 10e-3 },
    { label: '100 mH', value: 100e-3 }, { label: '1 H', value: 1 },
  ],
  V: [
    { label: '1.5V', value: 1.5 }, { label: '3.3V', value: 3.3 },
    { label: '5V', value: 5 }, { label: '9V', value: 9 },
    { label: '12V', value: 12 }, { label: '24V', value: 24 },
  ],
  VAC: [
    { label: '1V', value: 1 }, { label: '5V', value: 5 },
    { label: '12V', value: 12 }, { label: '120V', value: 120 },
    { label: '220V', value: 220 }, { label: '230V', value: 230 },
  ],
  I: [
    { label: '1 mA', value: 0.001 }, { label: '10 mA', value: 0.01 },
    { label: '100 mA', value: 0.1 }, { label: '1 A', value: 1 },
  ],
};

export default function ValueDialog({ compId, onClose }) {
  const comp = useCircuitStore(s => s.components.find(c => c.id === compId));
  const updateComponent = useCircuitStore(s => s.updateComponent);
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (comp) {
      setLabel(comp.label);
      setValue(formatForInput(comp.value, comp.type));
    }
    inputRef.current?.focus();
  }, [comp]);

  if (!comp) return null;

  const presets = UNIT_PRESETS[comp.type] || [];

  const handleSave = () => {
    const parsed = parseValue(value, comp.type);
    updateComponent(compId, { label, value: parsed });
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="rounded-xl p-5 w-72 shadow-2xl"
        style={{ background: '#1a1d27', border: '1px solid #2d3148' }}
      >
        <h3 className="text-sm font-semibold mb-4" style={{ color: '#e2e8f0' }}>
          Bileşen Değeri — {comp.type}
        </h3>

        <label className="block text-xs mb-1" style={{ color: '#94a3b8' }}>Etiket</label>
        <input
          value={label}
          onChange={e => setLabel(e.target.value)}
          onKeyDown={handleKeyDown}
          className="mb-3"
          style={{ background: '#22263a', border: '1px solid #2d3148', color: '#e2e8f0', padding: '6px 10px', borderRadius: '6px', fontSize: '13px', outline: 'none', width: '100%' }}
        />

        {comp.type !== 'GND' && (
          <>
            <label className="block text-xs mb-1" style={{ color: '#94a3b8' }}>
              Değer ({comp.unit})
            </label>
            <input
              ref={inputRef}
              value={value}
              onChange={e => setValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`örn: ${presets[0]?.label || '1000'}`}
              className="mb-3"
              style={{ background: '#22263a', border: '1px solid #2d3148', color: '#e2e8f0', padding: '6px 10px', borderRadius: '6px', fontSize: '13px', outline: 'none', width: '100%' }}
            />

            {presets.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-4">
                {presets.map(p => (
                  <button
                    key={p.label}
                    onClick={() => setValue(formatForInput(p.value, comp.type))}
                    className="text-xs px-2 py-1 rounded"
                    style={{ background: '#22263a', border: '1px solid #2d3148', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="text-xs px-3 py-1.5 rounded"
            style={{ background: '#22263a', border: '1px solid #2d3148', color: '#94a3b8', cursor: 'pointer' }}
          >
            İptal
          </button>
          <button
            onClick={handleSave}
            className="text-xs px-3 py-1.5 rounded"
            style={{ background: '#3b82f6', color: 'white', border: 'none', cursor: 'pointer' }}
          >
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}

function formatForInput(value, type) {
  if (value === null || value === undefined) return '';
  if (['C', 'L'].includes(type)) {
    if (Math.abs(value) >= 1) return value.toString();
    if (Math.abs(value) >= 1e-3) return (value * 1e3).toString() + 'm';
    if (Math.abs(value) >= 1e-6) return (value * 1e6).toString() + 'u';
    if (Math.abs(value) >= 1e-9) return (value * 1e9).toString() + 'n';
    if (Math.abs(value) >= 1e-12) return (value * 1e12).toString() + 'p';
  }
  return value.toString();
}

function parseValue(str, type) {
  if (!str) return 0;
  str = str.trim().toLowerCase();
  let multiplier = 1;
  if (str.endsWith('meg') || str.endsWith('m') && type === 'R') { multiplier = 1e6; str = str.replace(/meg$|m$/,''); }
  else if (str.endsWith('k')) { multiplier = 1e3; str = str.slice(0,-1); }
  else if (str.endsWith('m')) { multiplier = 1e-3; str = str.slice(0,-1); }
  else if (str.endsWith('u') || str.endsWith('µ')) { multiplier = 1e-6; str = str.replace(/[uµ]$/,''); }
  else if (str.endsWith('n')) { multiplier = 1e-9; str = str.slice(0,-1); }
  else if (str.endsWith('p')) { multiplier = 1e-12; str = str.slice(0,-1); }
  return parseFloat(str) * multiplier || 0;
}
