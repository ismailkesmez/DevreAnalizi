/**
 * Bağlantı listesinden elektriksel düğümleri çıkarır.
 * Union-Find ile birbirine bağlı pin'leri gruplar.
 */
export function buildNetlistFromConnections(components, connections) {
  // Her pin'e benzersiz bir ID ver: "compId:pin"
  const parent = {};
  const find = (x) => {
    if (parent[x] === undefined) parent[x] = x;
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  const union = (a, b) => {
    a = find(a); b = find(b);
    if (a === b) return;
    // GND öncelikli
    if (a === 'gnd' || b === 'gnd') { parent[a] = 'gnd'; parent[b] = 'gnd'; }
    else parent[a] = b;
  };

  // GND bileşenlerini direkt 'gnd'ye bağla
  components.forEach(comp => {
    if (comp.type === 'GND') {
      Object.keys(getPinNames(comp.type)).forEach(pin => {
        union(`${comp.id}:${pin}`, 'gnd');
      });
    }
  });

  // Tel bağlantılarını işle
  connections.forEach(conn => {
    const fromKey = `${conn.fromId}:${conn.fromPin}`;
    const toKey = `${conn.toId}:${conn.toPin}`;
    union(fromKey, toKey);
  });

  // Her bileşen için düğüm adlarını belirle
  const netComponents = [];
  let nodeCounter = 1;
  const nodeNames = {}; // root -> node adı

  const getNodeName = (root) => {
    const r = find(root);
    if (r === 'gnd') return 'gnd';
    if (!nodeNames[r]) nodeNames[r] = `N${nodeCounter++}`;
    return nodeNames[r];
  };

  const nodes = new Set(['gnd']);
  let hasGND = false;

  components.forEach(comp => {
    if (comp.type === 'GND') { hasGND = true; return; }

    const pins = getPinNames(comp.type);
    const pinNodes = {};

    Object.keys(pins).forEach(pin => {
      const root = find(`${comp.id}:${pin}`);
      const nodeName = getNodeName(root);
      pinNodes[pin] = nodeName;
      nodes.add(nodeName);
    });

    // Standart nPlus/nMinus ataması
    const nPlus = pinNodes['p'] || pinNodes['a'] || pinNodes[Object.keys(pinNodes)[0]] || 'gnd';
    const nMinus = pinNodes['n'] || pinNodes['b'] || pinNodes[Object.keys(pinNodes)[1]] || 'gnd';

    netComponents.push({ ...comp, nPlus, nMinus });
  });

  return { nodes, netComponents, hasGND };
}

function getPinNames(type) {
  switch (type) {
    case 'R': case 'C': case 'L': return { a: true, b: true };
    case 'V': case 'VAC': case 'I': return { p: true, n: true };
    case 'GND': return { p: true };
    default: return {};
  }
}
