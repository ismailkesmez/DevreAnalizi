import { useCircuitStore } from '../../store/circuitStore.js';
import { exportCSV, exportNetlist, exportHTML } from '../../utils/export.js';

export default function ResultsPanel() {
  const result = useCircuitStore(s => s.analysisResult);
  const components = useCircuitStore(s => s.components);
  const connections = useCircuitStore(s => s.connections);

  if (!result || !result.success) return null;

  return (
    <div className="flex flex-col" style={{ maxHeight: '260px', overflowY: 'auto', background: '#1a1d27', borderTop: '1px solid #2d3148' }}>
      <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: '1px solid #2d3148', position: 'sticky', top: 0, background: '#1a1d27', zIndex: 1 }}>
        <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>
          Sonuçlar — {result.type?.toUpperCase()}
        </span>
        <div className="flex gap-2">
          <ExportBtn label="CSV" onClick={() => exportCSV(result)} />
          <ExportBtn label="Netlist" onClick={() => exportNetlist(components, connections)} />
          <ExportBtn label="HTML" onClick={() => exportHTML(components, connections, result)} />
        </div>
      </div>

      <div className="p-2">
        {result.type === 'dc' && <DCResults result={result} />}
        {result.type === 'ac' && <ACResults result={result} />}
        {result.type === 'frequency' && <FreqResults result={result} />}
        {result.type === 'transient' && <TransientResults result={result} />}
        {result.type === 'power' && <PowerResults result={result} />}
      </div>
    </div>
  );
}

function ExportBtn({ label, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{ padding: '2px 8px', fontSize: '11px', background: '#22263a', border: '1px solid #2d3148', color: '#94a3b8', borderRadius: '4px', cursor: 'pointer' }}
    >
      ↓ {label}
    </button>
  );
}

function DCResults({ result }) {
  const voltages = result.voltages || {};
  const branches = result.branchCurrents || [];

  return (
    <div className="flex gap-3">
      {/* Düğüm gerilimleri */}
      <div style={{ flex: 1 }}>
        <TableHeader>Düğüm Gerilimleri</TableHeader>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr>
              {['Düğüm', 'Gerilim (V)'].map(h => <Th key={h}>{h}</Th>)}
            </tr>
          </thead>
          <tbody>
            {Object.entries(voltages).map(([node, v]) => (
              <tr key={node}>
                <Td>{node}</Td>
                <Td highlight>{fmtV(v.re)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Dal akımları */}
      <div style={{ flex: 1 }}>
        <TableHeader>Dal Akımları</TableHeader>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr>
              {['Bileşen', 'Akım', 'Gerilim'].map(h => <Th key={h}>{h}</Th>)}
            </tr>
          </thead>
          <tbody>
            {branches.filter(b => b.current).map(b => (
              <tr key={b.id}>
                <Td>{b.label}</Td>
                <Td highlight>{fmtA(b.current?.re)}</Td>
                <Td>{fmtV(b.voltage?.re)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ACResults({ result }) {
  const voltages = result.voltages || {};
  const branches = result.branchCurrents || [];

  return (
    <div className="flex gap-3">
      <div style={{ flex: 1 }}>
        <TableHeader>Düğüm Gerilimleri (f = {result.frequency} Hz)</TableHeader>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr>{['Düğüm', '|V|', 'V∠', 'Re', 'Im'].map(h => <Th key={h}>{h}</Th>)}</tr>
          </thead>
          <tbody>
            {Object.entries(voltages).map(([node, v]) => (
              <tr key={node}>
                <Td>{node}</Td>
                <Td highlight>{fmtV(v.magnitude)}</Td>
                <Td>{v.phase.toFixed(1)}°</Td>
                <Td>{fmtV(v.re)}</Td>
                <Td>{fmtV(v.im)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ flex: 1 }}>
        <TableHeader>Empedans ve Akım</TableHeader>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr>{['Bileşen', '|I| (mA)', 'I∠°', '|Z| (Ω)'].map(h => <Th key={h}>{h}</Th>)}</tr>
          </thead>
          <tbody>
            {branches.filter(b => b.current).map(b => (
              <tr key={b.id}>
                <Td>{b.label}</Td>
                <Td highlight>{(b.current.magnitude * 1000).toFixed(4)}</Td>
                <Td>{b.current.phase.toFixed(1)}</Td>
                <Td>{b.impedance ? b.impedance.magnitude.toFixed(2) : '—'}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FreqResults({ result }) {
  return (
    <div className="flex gap-4 items-start">
      <div>
        <TableHeader>Özet</TableHeader>
        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
          <Row label="Nokta sayısı" value={result.frequencies?.length} />
          {result.cutoffFrequency && <Row label="Kesim frekansı" value={formatFreq(result.cutoffFrequency)} />}
          <Row label="Max kazanç" value={result.gainDB ? Math.max(...result.gainDB).toFixed(2) + ' dB' : '—'} />
        </div>
      </div>
    </div>
  );
}

function TransientResults({ result }) {
  return (
    <div>
      <TableHeader>Geçici Durum Parametreleri ({result.subtype})</TableHeader>
      <div className="flex flex-wrap gap-3">
        {result.info?.map(item => (
          <div key={item.label} className="rounded px-3 py-2" style={{ background: '#22263a', border: '1px solid #2d3148', minWidth: '120px' }}>
            <div style={{ fontSize: '10px', color: '#64748b' }}>{item.label}</div>
            <div style={{ fontSize: '13px', color: '#60a5fa', fontWeight: 600 }}>{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PowerResults({ result }) {
  const { totals, components } = result;
  return (
    <div className="flex gap-3">
      <div>
        <TableHeader>Toplam</TableHeader>
        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
          <Row label="P (aktif)" value={fmtPow(totals.P) + ' W'} />
          <Row label="Q (reaktif)" value={fmtPow(totals.Q) + ' VAR'} />
          <Row label="S (görünür)" value={fmtPow(totals.S) + ' VA'} />
          <Row label="cos φ" value={totals.powerFactor.toFixed(4)} />
        </div>
      </div>
      <div style={{ flex: 1 }}>
        <TableHeader>Bileşen Bazlı</TableHeader>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr>{['Bileşen', 'P (W)', 'Q (VAR)', 'S (VA)', 'cos φ'].map(h => <Th key={h}>{h}</Th>)}</tr>
          </thead>
          <tbody>
            {components.map(c => (
              <tr key={c.id}>
                <Td>{c.label}</Td>
                <Td highlight>{fmtPow(c.P)}</Td>
                <Td>{fmtPow(c.Q)}</Td>
                <Td>{fmtPow(c.S)}</Td>
                <Td>{c.powerFactor.toFixed(3)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TableHeader({ children }) {
  return <div className="text-xs font-semibold mb-1" style={{ color: '#64748b' }}>{children}</div>;
}

function Th({ children }) {
  return <th style={{ textAlign: 'left', padding: '3px 6px', color: '#475569', fontWeight: 500, borderBottom: '1px solid #2d3148' }}>{children}</th>;
}

function Td({ children, highlight }) {
  return <td style={{ padding: '3px 6px', color: highlight ? '#60a5fa' : '#94a3b8', borderBottom: '1px solid #1e2235' }}>{children}</td>;
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-0.5">
      <span style={{ color: '#64748b' }}>{label}</span>
      <span style={{ color: '#60a5fa' }}>{value}</span>
    </div>
  );
}

function fmtV(v) {
  if (v === null || v === undefined) return '—';
  return v.toFixed(4) + ' V';
}

function fmtA(v) {
  if (v === null || v === undefined) return '—';
  const abs = Math.abs(v);
  if (abs >= 1) return v.toFixed(4) + ' A';
  if (abs >= 0.001) return (v * 1000).toFixed(4) + ' mA';
  if (abs >= 1e-6) return (v * 1e6).toFixed(4) + ' µA';
  return v.toExponential(4) + ' A';
}

function fmtPow(v) {
  const abs = Math.abs(v);
  if (abs >= 1e3) return (v / 1e3).toFixed(3) + 'k';
  if (abs >= 1) return v.toFixed(3);
  if (abs >= 1e-3) return (v * 1e3).toFixed(3) + 'm';
  if (abs >= 1e-6) return (v * 1e6).toFixed(3) + 'µ';
  return v.toExponential(2);
}

function formatFreq(f) {
  if (f >= 1e6) return (f / 1e6).toFixed(3) + ' MHz';
  if (f >= 1e3) return (f / 1e3).toFixed(3) + ' kHz';
  return f.toFixed(2) + ' Hz';
}
