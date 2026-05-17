import { create, all } from 'mathjs';

const math = create(all);

export function buildMNA(components, nodes) {
  const nodeList = Array.from(nodes).filter(n => n !== 'gnd');
  const n = nodeList.length;
  const nodeIndex = {};
  nodeList.forEach((node, i) => { nodeIndex[node] = i; });

  const voltageSources = components.filter(c => c.type === 'V' || c.type === 'VAC');
  const m = voltageSources.length;
  const size = n + m;

  // Plain JS arrays — no DenseMatrix, no .set/.get API
  const A = Array.from({ length: size }, () => Array(size).fill(0).map(() => math.complex(0, 0)));
  const z = Array.from({ length: size }, () => math.complex(0, 0));

  const getIdx = (node) => node === 'gnd' ? -1 : nodeIndex[node];

  const addAdmittance = (nPlus, nMinus, Y) => {
    const p = getIdx(nPlus);
    const q = getIdx(nMinus);
    if (p >= 0) A[p][p] = math.add(A[p][p], Y);
    if (q >= 0) A[q][q] = math.add(A[q][q], Y);
    if (p >= 0 && q >= 0) {
      A[p][q] = math.subtract(A[p][q], Y);
      A[q][p] = math.subtract(A[q][p], Y);
    }
  };

  components.forEach(c => {
    if (c.type === 'R' && c.value > 0) {
      addAdmittance(c.nPlus, c.nMinus, math.complex(1 / c.value, 0));
    } else if (c.type === 'C' && c.omega && c.value > 0) {
      addAdmittance(c.nPlus, c.nMinus, math.complex(0, c.omega * c.value));
    } else if (c.type === 'L' && c.omega && c.value > 0) {
      addAdmittance(c.nPlus, c.nMinus, math.complex(0, -1 / (c.omega * c.value)));
    } else if (c.type === 'I') {
      const p = getIdx(c.nPlus);
      const q = getIdx(c.nMinus);
      const I = math.complex(c.value || 0, 0);
      if (p >= 0) z[p] = math.add(z[p], I);
      if (q >= 0) z[q] = math.subtract(z[q], I);
    }
  });

  voltageSources.forEach((vs, k) => {
    const row = n + k;
    const p = getIdx(vs.nPlus);
    const q = getIdx(vs.nMinus);
    if (p >= 0) { A[p][row] = math.complex(1, 0); A[row][p] = math.complex(1, 0); }
    if (q >= 0) { A[q][row] = math.complex(-1, 0); A[row][q] = math.complex(-1, 0); }
    z[row] = math.complex(vs.value || 0, 0);
  });

  return { A, z, nodeIndex, nodeList, voltageSources, n, m };
}

export function solveMNA(A, z) {
  if (!A.length) return { success: false, error: 'Boş devre — bileşen ekleyin.' };
  try {
    const raw = math.lusolve(A, z);
    // lusolve with 1D z returns [[v0],[v1],...]; flatten to [v0,v1,...]
    const x = raw.map(row => (Array.isArray(row) ? row[0] : row));
    return { success: true, x };
  } catch (e) {
    return { success: false, error: 'Matris tekil — GND düğümü eksik veya devre bağlantısız olabilir.' };
  }
}

export function extractResults(x, nodeList, voltageSources) {
  const voltages = {};
  voltages['gnd'] = math.complex(0, 0);
  nodeList.forEach((node, i) => {
    voltages[node] = x[i];
  });

  const currents = {};
  voltageSources.forEach((vs, k) => {
    currents[vs.id] = x[nodeList.length + k];
  });

  return { voltages, currents };
}
