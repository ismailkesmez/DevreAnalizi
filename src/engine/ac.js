import { create, all } from 'mathjs';
import { buildMNA, solveMNA, extractResults } from './mna.js';
import { buildNetlistFromConnections } from './netlist.js';
import { formatComplex } from './dc.js';

const math = create(all);

export function analyzeAC(components, connections, frequency) {
  if (!frequency || frequency <= 0) {
    return { success: false, error: 'AC analizi için frekans > 0 Hz olmalıdır.' };
  }

  const omega = 2 * Math.PI * frequency;
  const { nodes, netComponents, hasGND } = buildNetlistFromConnections(components, connections);

  if (!hasGND) {
    return { success: false, error: 'GND düğümü bulunamadı.' };
  }

  const acComponents = netComponents.map(c => ({ ...c, omega }));

  const { A, z, nodeList, voltageSources } = buildMNA(acComponents, nodes);
  const result = solveMNA(A, z);
  if (!result.success) return result;

  const { voltages, currents } = extractResults(result.x, nodeList, voltageSources);
  const branchCurrents = computeACBranchCurrents(acComponents, voltages, currents, omega);
  const phasors = Object.entries(voltages)
    .filter(([n]) => n !== 'gnd')
    .map(([node, v]) => ({ node, ...formatComplex(v) }));

  return {
    success: true,
    type: 'ac',
    frequency,
    omega,
    voltages: mapFormatComplex(voltages),
    currents: mapFormatComplex(currents),
    branchCurrents,
    phasors,
  };
}

function computeACBranchCurrents(components, voltages, sourcCurrents, omega) {
  return components.map(comp => {
    const vPlus = voltages[comp.nPlus];
    const vMinus = voltages[comp.nMinus];
    if (!vPlus || !vMinus) return { id: comp.id, label: comp.label, type: comp.type, current: null, voltage: null };

    const vDiff = math.subtract(vPlus, vMinus);
    let current, impedance;

    if (comp.type === 'R' && comp.value > 0) {
      impedance = math.complex(comp.value, 0);
      current = math.divide(vDiff, impedance);
    } else if (comp.type === 'C' && comp.value > 0 && omega > 0) {
      impedance = math.complex(0, -1 / (omega * comp.value));
      current = math.divide(vDiff, impedance);
    } else if (comp.type === 'L' && comp.value > 0) {
      impedance = math.complex(0, omega * comp.value);
      current = math.divide(vDiff, impedance);
    } else if (comp.type === 'V' || comp.type === 'VAC') {
      current = sourcCurrents[comp.id] || math.complex(0, 0);
      impedance = math.complex(0, 0);
    } else if (comp.type === 'I') {
      current = math.complex(comp.value || 0, 0);
      impedance = null;
    } else {
      return { id: comp.id, label: comp.label, type: comp.type, current: null, voltage: null };
    }

    return {
      id: comp.id,
      label: comp.label,
      type: comp.type,
      nPlus: comp.nPlus,
      nMinus: comp.nMinus,
      current: formatComplex(current),
      voltage: formatComplex(vDiff),
      impedance: impedance ? formatComplex(impedance) : null,
    };
  });
}

function mapFormatComplex(obj) {
  const result = {};
  Object.entries(obj).forEach(([k, v]) => { result[k] = formatComplex(v); });
  return result;
}
