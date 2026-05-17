export function toSpiceNetlist(components, connections) {
  const lines = ['* Devre Analizi - SPICE Netlist', ''];
  const nodeMap = buildNodeMap(connections);

  components.forEach(comp => {
    const n1 = nodeMap[`${comp.id}-p`] || nodeMap[`${comp.id}-a`] || '0';
    const n2 = nodeMap[`${comp.id}-n`] || nodeMap[`${comp.id}-b`] || '0';

    switch (comp.type) {
      case 'R': lines.push(`${comp.label} ${n1} ${n2} ${comp.value}`); break;
      case 'C': lines.push(`${comp.label} ${n1} ${n2} ${comp.value}`); break;
      case 'L': lines.push(`${comp.label} ${n1} ${n2} ${comp.value}`); break;
      case 'V': lines.push(`${comp.label} ${n1} ${n2} DC ${comp.value}`); break;
      case 'VAC': lines.push(`${comp.label} ${n1} ${n2} AC ${comp.value} SIN(0 ${comp.value} 60)`); break;
      case 'I': lines.push(`${comp.label} ${n1} ${n2} DC ${comp.value}`); break;
      case 'GND': break;
    }
  });

  lines.push('');
  lines.push('.OP');
  lines.push('.END');

  return lines.join('\n');
}

function buildNodeMap(connections) {
  const nodeMap = {};
  let nodeCounter = 1;
  const nodeIds = {};

  connections.forEach(conn => {
    const keyFrom = `${conn.fromId}-${conn.fromPin}`;
    const keyTo = `${conn.toId}-${conn.toPin}`;

    let nodeId;
    if (conn.toId === 'gnd' || conn.fromId === 'gnd') {
      nodeId = '0';
    } else {
      const existing = nodeIds[keyFrom] || nodeIds[keyTo];
      if (existing) {
        nodeId = existing;
      } else {
        nodeId = `N${nodeCounter++}`;
      }
    }

    nodeMap[keyFrom] = nodeId;
    nodeMap[keyTo] = nodeId;
    if (!nodeIds[keyFrom]) nodeIds[keyFrom] = nodeId;
    if (!nodeIds[keyTo]) nodeIds[keyTo] = nodeId;
  });

  return nodeMap;
}
