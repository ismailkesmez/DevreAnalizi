import { analyzeAC } from './ac.js';

export function analyzeFrequency(components, connections, fStart, fEnd, pointsPerDecade = 50) {
  if (fStart <= 0) fStart = 0.1;
  if (fEnd <= fStart) fEnd = fStart * 1000;

  const decades = Math.log10(fEnd / fStart);
  const numPoints = Math.round(decades * pointsPerDecade);
  const frequencies = [];

  for (let i = 0; i <= numPoints; i++) {
    const f = fStart * Math.pow(10, (i / numPoints) * decades);
    frequencies.push(f);
  }

  const outputNode = findOutputNode(components);
  const inputSource = components.find(c => c.type === 'V' || c.type === 'VAC');

  const results = frequencies.map(f => {
    const acResult = analyzeAC(components, connections, f);
    if (!acResult.success) return null;

    const vOut = outputNode ? acResult.voltages[outputNode] : null;
    const vIn = inputSource ? (acResult.voltages[inputSource.nPlus] || { magnitude: 1 }) : { magnitude: 1 };

    const gain = vOut && vIn.magnitude > 0 ? vOut.magnitude / vIn.magnitude : 0;
    const gainDB = gain > 0 ? 20 * Math.log10(gain) : -120;
    const phase = vOut ? vOut.phase : 0;

    return { f, gain, gainDB, phase };
  }).filter(Boolean);

  const cutoffFreq = findCutoffFrequency(results);

  return {
    success: true,
    type: 'frequency',
    frequencies: results.map(r => r.f),
    gainDB: results.map(r => r.gainDB),
    phase: results.map(r => r.phase),
    gain: results.map(r => r.gain),
    cutoffFrequency: cutoffFreq,
  };
}

function findOutputNode(components) {
  // Son pasif elemanın çıkış düğümünü bul
  const passives = components.filter(c => c.type === 'C' || c.type === 'L');
  if (passives.length > 0) return passives[passives.length - 1].nMinus;

  const resistors = components.filter(c => c.type === 'R');
  if (resistors.length > 1) return resistors[resistors.length - 1].nMinus;

  return null;
}

function findCutoffFrequency(results) {
  if (results.length === 0) return null;

  const maxGainDB = Math.max(...results.map(r => r.gainDB));
  const target = maxGainDB - 3.0103; // -3dB

  for (let i = 1; i < results.length; i++) {
    const prev = results[i - 1];
    const curr = results[i];
    if ((prev.gainDB >= target && curr.gainDB <= target) ||
        (prev.gainDB <= target && curr.gainDB >= target)) {
      // Lineer interpolasyon
      const t = (target - prev.gainDB) / (curr.gainDB - prev.gainDB);
      return prev.f + t * (curr.f - prev.f);
    }
  }

  return null;
}
