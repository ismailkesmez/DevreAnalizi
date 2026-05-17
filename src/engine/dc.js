import { create, all } from 'mathjs';
import { buildMNA, solveMNA, extractResults } from './mna.js';
import { buildNetlistFromConnections } from './netlist.js';

const math = create(all);

export function analyzeDC(components, connections) {
  const { nodes, netComponents, hasGND } = buildNetlistFromConnections(components, connections);

  if (!hasGND) {
    return { success: false, error: 'GND düğümü bulunamadı. Devreye toprak (GND) ekleyin.' };
  }

  // DC için C açık devre (kaldır), L kısa devre (0 Ω), VAC 0V
  const dcComponents = netComponents
    .filter(c => c.type !== 'C' && c.type !== 'VAC')
    .map(c => ({ ...c, omega: 0 }));

  if (dcComponents.length === 0) {
    return { success: false, error: 'DC analizi için en az bir DC gerilim kaynağı ve direnç gereklidir.' };
  }

  const dcNodes = new Set(['gnd']);
  dcComponents.forEach(c => { dcNodes.add(c.nPlus); dcNodes.add(c.nMinus); });
  const { A, z, nodeList, voltageSources } = buildMNA(dcComponents, dcNodes);
  const result = solveMNA(A, z);
  if (!result.success) return result;

  const { voltages, currents } = extractResults(result.x, nodeList, voltageSources);
  const branchCurrents = computeBranchCurrents(dcComponents, voltages, currents);

  return {
    success: true,
    type: 'dc',
    voltages: formatVoltages(voltages),
    currents: formatCurrents(currents),
    branchCurrents,
    components: netComponents,
  };
}

function computeBranchCurrents(components, voltages, sourcCurrents) {
  return components.map(comp => {
    const vPlus = voltages[comp.nPlus];
    const vMinus = voltages[comp.nMinus];
    if (!vPlus || !vMinus) return { id: comp.id, label: comp.label, type: comp.type, current: null };

    const vDiff = math.subtract(vPlus, vMinus);
    let current;

    if (comp.type === 'R' && comp.value > 0) {
      current = math.divide(vDiff, math.complex(comp.value, 0));
    } else if (comp.type === 'V') {
      current = sourcCurrents[comp.id] || math.complex(0, 0);
    } else if (comp.type === 'I') {
      current = math.complex(comp.value || 0, 0);
    } else {
      current = math.complex(0, 0);
    }

    return {
      id: comp.id,
      label: comp.label,
      type: comp.type,
      nPlus: comp.nPlus,
      nMinus: comp.nMinus,
      current: formatComplex(current),
      voltage: formatComplex(vDiff),
    };
  });
}

function formatVoltages(voltages) {
  const result = {};
  Object.entries(voltages).forEach(([node, v]) => { result[node] = formatComplex(v); });
  return result;
}

function formatCurrents(currents) {
  const result = {};
  Object.entries(currents).forEach(([id, i]) => { result[id] = formatComplex(i); });
  return result;
}

export function formatComplex(c) {
  if (c === null || c === undefined) return { re: 0, im: 0, magnitude: 0, phase: 0 };
  const re = typeof c.re === 'number' ? c.re : (typeof c === 'number' ? c : 0);
  const im = typeof c.im === 'number' ? c.im : 0;
  const magnitude = Math.sqrt(re * re + im * im);
  const phase = Math.atan2(im, re) * (180 / Math.PI);
  return { re, im, magnitude, phase };
}
