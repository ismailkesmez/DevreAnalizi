import { analyzeAC } from './ac.js';
import { formatComplex } from './dc.js';
import { create, all } from 'mathjs';

const math = create(all);

export function analyzePower(components, connections, frequency = 50) {
  const acResult = analyzeAC(components, connections, frequency);
  if (!acResult.success) return acResult;

  const powerResults = acResult.branchCurrents.map(branch => {
    if (!branch.current || !branch.voltage) return null;

    const { re: Ire, im: Iim, magnitude: Imag } = branch.current;
    const { re: Vre, im: Vim, magnitude: Vmag } = branch.voltage;
    const phaseDiff = branch.voltage.phase - branch.current.phase;

    const S = (Vmag * Imag) / 2; // Görünür güç (RMS varsayımı)
    const P = S * Math.cos(phaseDiff * Math.PI / 180);
    const Q = S * Math.sin(phaseDiff * Math.PI / 180);
    const pf = Math.cos(phaseDiff * Math.PI / 180);

    return {
      id: branch.id,
      label: branch.label,
      type: branch.type,
      P: round(P, 6),
      Q: round(Q, 6),
      S: round(S, 6),
      powerFactor: round(Math.abs(pf), 4),
      phaseDiff: round(phaseDiff, 2),
      voltage: branch.voltage,
      current: branch.current,
    };
  }).filter(Boolean);

  const totalP = powerResults.reduce((s, r) => s + r.P, 0);
  const totalQ = powerResults.reduce((s, r) => s + r.Q, 0);
  const totalS = Math.sqrt(totalP ** 2 + totalQ ** 2);

  return {
    success: true,
    type: 'power',
    frequency,
    components: powerResults,
    totals: {
      P: round(totalP, 6),
      Q: round(totalQ, 6),
      S: round(totalS, 6),
      powerFactor: round(totalS > 0 ? Math.abs(totalP / totalS) : 0, 4),
    },
  };
}

function round(v, digits) {
  const factor = Math.pow(10, digits);
  return Math.round(v * factor) / factor;
}
