import { useCircuitStore } from '../../store/circuitStore.js';
import WaveformChart from './WaveformChart.jsx';
import BodeChart from './BodeChart.jsx';
import PowerChart from './PowerChart.jsx';
import DCChart from './DCChart.jsx';
import ACChart from './ACChart.jsx';

export default function Charts() {
  const result = useCircuitStore(s => s.analysisResult);
  const type = result?.type;

  return (
    <div className="flex flex-col h-full" style={{ background: '#1a1d27', borderLeft: '1px solid #2d3148' }}>
      {!result ? (
        <div className="flex items-center justify-center h-full" style={{ color: '#475569', fontSize: '13px', textAlign: 'center', padding: '20px' }}>
          Analiz çalıştırarak<br />grafikleri görün
        </div>
      ) : type === 'transient' ? (
        <WaveformChart result={result} />
      ) : type === 'frequency' ? (
        <BodeChart result={result} />
      ) : type === 'ac' ? (
        <ACChart result={result} />
      ) : type === 'power' ? (
        <PowerChart result={result} />
      ) : type === 'dc' ? (
        <DCChart result={result} />
      ) : (
        <div className="flex items-center justify-center h-full" style={{ color: '#475569', fontSize: '13px' }}>
          Grafik yok
        </div>
      )}
    </div>
  );
}
