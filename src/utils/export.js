import { toSpiceNetlist } from './netlist.js';

export function exportNetlist(components, connections) {
  const content = toSpiceNetlist(components, connections);
  downloadText(content, 'devre.cir', 'text/plain');
}

export function exportCSV(analysisResult) {
  if (!analysisResult) return;
  const rows = [['Düğüm/Bileşen', 'Gerilim/Akım (Re)', 'Gerilim/Akım (Im)', 'Genlik', 'Faz (°)']];

  if (analysisResult.voltages) {
    Object.entries(analysisResult.voltages).forEach(([node, v]) => {
      rows.push([`V(${node})`, v.re, v.im, v.magnitude, v.phase]);
    });
  }

  if (analysisResult.gainDB) {
    rows.length = 0;
    rows.push(['Frekans (Hz)', 'Kazanç (dB)', 'Faz (°)']);
    analysisResult.frequencies.forEach((f, i) => {
      rows.push([f, analysisResult.gainDB[i], analysisResult.phase[i]]);
    });
  }

  if (analysisResult.time) {
    rows.length = 0;
    rows.push(['Zaman (s)', 'Gerilim (V)', 'Akım (A)']);
    analysisResult.time.forEach((t, i) => {
      rows.push([t, analysisResult.voltage[i], analysisResult.current[i]]);
    });
  }

  const content = rows.map(r => r.join(',')).join('\n');
  downloadText(content, 'analiz-sonuclari.csv', 'text/csv');
}

export function exportSVG(svgElement) {
  if (!svgElement) return;
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svgElement);
  const blob = new Blob([svgStr], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'devre.svg';
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPNG(svgElement) {
  if (!svgElement) return;
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svgElement);
  const canvas = document.createElement('canvas');
  const rect = svgElement.getBoundingClientRect();
  canvas.width = rect.width * 2;
  canvas.height = rect.height * 2;
  const ctx = canvas.getContext('2d');
  const img = new Image();
  const blob = new Blob([svgStr], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  img.onload = () => {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'devre.png';
      a.click();
    });
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

export function exportChartPNG(chartRef, filename = 'grafik.png') {
  if (!chartRef?.current) return;
  const url = chartRef.current.toBase64Image();
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}

export function exportHTML(components, connections, analysisResult) {
  const netlist = toSpiceNetlist(components, connections);
  const resultJson = JSON.stringify(analysisResult, null, 2);
  const html = `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"><title>Devre Analizi Raporu</title>
<style>body{font-family:sans-serif;max-width:900px;margin:auto;padding:20px;background:#0f1117;color:#e2e8f0}
pre{background:#1a1d27;padding:16px;border-radius:8px;overflow-x:auto}
h1,h2{color:#60a5fa}</style></head>
<body>
<h1>Devre Analizi Raporu</h1>
<p>Oluşturma tarihi: ${new Date().toLocaleString('tr-TR')}</p>
<h2>Netlist</h2><pre>${netlist}</pre>
<h2>Analiz Sonuçları</h2><pre>${resultJson}</pre>
</body></html>`;
  downloadText(html, 'rapor.html', 'text/html');
}

function downloadText(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
