import { useCircuitStore } from '../../store/circuitStore.js';
import { analyzeDC } from '../../engine/dc.js';
import { analyzeAC } from '../../engine/ac.js';
import { analyzeFrequency } from '../../engine/frequency.js';
import { analyzeTransient } from '../../engine/transient.js';
import { analyzePower } from '../../engine/power.js';

const ANALYSIS_TYPES = [
  { id: 'dc',        label: 'DC',      color: '#60a5fa' },
  { id: 'ac',        label: 'AC',      color: '#a78bfa' },
  { id: 'frequency', label: 'Frekans', color: '#f59e0b' },
  { id: 'transient', label: 'Geçici',  color: '#34d399' },
  { id: 'power',     label: 'Güç',     color: '#f87171' },
];

const HINTS = {
  dc: {
    title: 'DC Analizi',
    lines: [
      '• V (DC) kaynağı ve en az 1 direnç ekleyin',
      '• Her düğüm için gerilim, her dal için akım hesaplanır',
      '• KVL ve KCL doğrulaması otomatik yapılır',
      '• GND düğümü zorunludur',
    ],
  },
  ac: {
    title: 'AC Analizi',
    lines: [
      '• VAC kaynağı ile R, C veya L ekleyin',
      '• Frekans değerini Hz cinsinden girin',
      '• Genlik (|V|) ve faz açısı (∠°) hesaplanır',
      '• Sonuç: phasor diyagramı (sağ panel)',
    ],
  },
  frequency: {
    title: 'Frekans Cevabı',
    lines: [
      '• VAC kaynağı + R/C veya R/L filtre devresi kurun',
      '• 1 Hz – 1 MHz aralığı otomatik taranır',
      '• Sonuç: Bode diyagramı (dB ve faz)',
      '• Kesim frekansı (−3 dB) otomatik bulunur',
    ],
  },
  transient: {
    title: 'Geçici Durum Analizi',
    lines: [
      '• RC, RL veya RLC devresi kurulmalıdır',
      '• V (DC) kaynağı kullanın (adım fonksiyonu)',
      '• Zaman sabiti τ = RC veya L/R hesaplanır',
      '• Sonuç: V(t) ve I(t) dalga formu',
    ],
  },
  power: {
    title: 'Güç Analizi',
    lines: [
      '• VAC kaynağı + R, L, C kombinasyonu kurun',
      '• Frekans girişi (genellikle 50 Hz şebeke)',
      '• Her eleman için P, Q, S ve cos φ hesaplanır',
      '• Sonuç: güç çubuğu grafiği (sağ panel)',
    ],
  },
};

export default function AnalysisPanel() {
  const components    = useCircuitStore(s => s.components);
  const connections   = useCircuitStore(s => s.connections);
  const analysisType  = useCircuitStore(s => s.analysisType);
  const frequency     = useCircuitStore(s => s.frequency);
  const setAnalysisType   = useCircuitStore(s => s.setAnalysisType);
  const setFrequency      = useCircuitStore(s => s.setFrequency);
  const setAnalysisResult = useCircuitStore(s => s.setAnalysisResult);
  const result = useCircuitStore(s => s.analysisResult);

  const hint = HINTS[analysisType];
  const activeColor = ANALYSIS_TYPES.find(t => t.id === analysisType)?.color ?? '#3b82f6';

  const runAnalysis = () => {
    if (components.length === 0) {
      setAnalysisResult({ success: false, error: 'Devreye bileşen ekleyin.' });
      return;
    }
    try {
      let res;
      switch (analysisType) {
        case 'dc':        res = analyzeDC(components, connections); break;
        case 'ac':        res = analyzeAC(components, connections, frequency); break;
        case 'frequency': res = analyzeFrequency(components, connections, 1, 1e6); break;
        case 'transient': res = analyzeTransient(components, connections); break;
        case 'power':     res = analyzePower(components, connections, frequency); break;
        default: return;
      }
      setAnalysisResult(res);
    } catch (e) {
      setAnalysisResult({ success: false, error: `Analiz hatası: ${e.message}` });
    }
  };

  return (
    <div style={{ background: '#1a1d27', borderTop: '1px solid #2d3148' }}>
      {/* Sekme seçici */}
      <div style={{ display: 'flex', borderBottom: '1px solid #2d3148' }}>
        {ANALYSIS_TYPES.map(t => (
          <button
            key={t.id}
            onClick={() => setAnalysisType(t.id)}
            style={{
              flex: 1,
              padding: '7px 4px',
              fontSize: '12px',
              fontWeight: analysisType === t.id ? 600 : 400,
              background: analysisType === t.id ? '#22263a' : 'transparent',
              borderBottom: `2px solid ${analysisType === t.id ? t.color : 'transparent'}`,
              color: analysisType === t.id ? t.color : '#64748b',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* İpucu kutusu */}
      <div style={{ padding: '8px 12px', borderBottom: '1px solid #2d3148' }}>
        <div style={{ fontSize: '11px', fontWeight: 600, color: activeColor, marginBottom: '4px' }}>
          {hint.title}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {hint.lines.map((line, i) => (
            <div key={i} style={{ fontSize: '11px', color: '#64748b', lineHeight: '1.4' }}>{line}</div>
          ))}
        </div>
      </div>

      {/* Frekans girişi */}
      {(analysisType === 'ac' || analysisType === 'power') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', borderBottom: '1px solid #2d3148' }}>
          <label style={{ fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>Frekans:</label>
          <input
            type="number"
            value={frequency}
            min="0.01"
            step="any"
            onChange={e => setFrequency(parseFloat(e.target.value) || 1000)}
            style={{ width: '90px', padding: '4px 8px', fontSize: '12px', background: '#22263a', border: '1px solid #2d3148', color: '#e2e8f0', borderRadius: '4px', outline: 'none' }}
          />
          <span style={{ fontSize: '12px', color: '#64748b' }}>Hz</span>
        </div>
      )}

      {/* Çalıştır butonu */}
      <div style={{ padding: '8px 12px' }}>
        <button
          onClick={runAnalysis}
          style={{
            width: '100%', padding: '7px',
            background: activeColor, color: 'white',
            border: 'none', borderRadius: '6px',
            fontSize: '13px', fontWeight: 600, cursor: 'pointer',
          }}
        >
          ▶ Analiz Et
        </button>

        {result && !result.success && (
          <div style={{ marginTop: '6px', fontSize: '11px', padding: '5px 8px', borderRadius: '4px', background: 'rgba(127,29,29,0.2)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}>
            {result.error}
          </div>
        )}
      </div>
    </div>
  );
}
