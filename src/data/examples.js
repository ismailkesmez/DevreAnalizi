// Pin adları: R/C/L → 'a' (sol/üst) ve 'b' (sağ/alt)
//             V/VAC/I → 'p' (pozitif/üst) ve 'n' (negatif/alt)
//             GND → 'p'

export const EXAMPLES = [
  {
    id: 'voltage-divider',
    name: 'Gerilim Bölücü',
    description: 'DC — 2 direnç seri, orta düğüm voltajı',
    type: 'dc',
    components: [
      { id: 'v1',  type: 'V',   label: 'V1',  value: 10,    unit: 'V', x: 80,  y: 240, rotation: 0 },
      { id: 'r1',  type: 'R',   label: 'R1',  value: 1000,  unit: 'Ω', x: 260, y: 120, rotation: 0 },
      { id: 'r2',  type: 'R',   label: 'R2',  value: 2000,  unit: 'Ω', x: 260, y: 360, rotation: 0 },
      { id: 'g1',  type: 'GND', label: 'GND', value: 0,     unit: '',  x: 80,  y: 400, rotation: 0 },
    ],
    connections: [
      { id: 'w1', fromId: 'v1', fromPin: 'p', toId: 'r1', toPin: 'a' },
      { id: 'w2', fromId: 'r1', fromPin: 'b', toId: 'r2', toPin: 'a' },
      { id: 'w3', fromId: 'r2', fromPin: 'b', toId: 'g1', toPin: 'p' },
      { id: 'w4', fromId: 'g1', fromPin: 'p', toId: 'v1', toPin: 'n' },
    ],
  },

  {
    id: 'rc-lowpass',
    name: 'RC Alçak Geçiren Filtre',
    description: 'Frekans — Bode diyagramı, kesim ~159 Hz',
    type: 'frequency',
    components: [
      { id: 'v1', type: 'VAC', label: 'V1', value: 1,    unit: 'V', x: 80,  y: 240, rotation: 0 },
      { id: 'r1', type: 'R',   label: 'R1', value: 1000, unit: 'Ω', x: 260, y: 120, rotation: 0 },
      { id: 'c1', type: 'C',   label: 'C1', value: 1e-6, unit: 'F', x: 440, y: 240, rotation: 0 },
      { id: 'g1', type: 'GND', label: 'GND',value: 0,   unit: '',  x: 440, y: 400, rotation: 0 },
      { id: 'g2', type: 'GND', label: 'GND',value: 0,   unit: '',  x: 80,  y: 400, rotation: 0 },
    ],
    connections: [
      { id: 'w1', fromId: 'v1', fromPin: 'p', toId: 'r1', toPin: 'a' },
      { id: 'w2', fromId: 'r1', fromPin: 'b', toId: 'c1', toPin: 'a' },
      { id: 'w3', fromId: 'c1', fromPin: 'b', toId: 'g1', toPin: 'p' },
      { id: 'w4', fromId: 'g2', fromPin: 'p', toId: 'v1', toPin: 'n' },
      { id: 'w5', fromId: 'g1', fromPin: 'p', toId: 'g2', toPin: 'p' },
    ],
  },

  {
    id: 'rlc-series',
    name: 'RLC Seri Devre',
    description: 'Geçici — adım cevabı, rezonans frekansı',
    type: 'transient',
    components: [
      { id: 'v1', type: 'V',   label: 'V1', value: 10,    unit: 'V', x: 80,  y: 240, rotation: 0 },
      { id: 'r1', type: 'R',   label: 'R1', value: 10,    unit: 'Ω', x: 220, y: 120, rotation: 0 },
      { id: 'l1', type: 'L',   label: 'L1', value: 0.01,  unit: 'H', x: 380, y: 120, rotation: 0 },
      { id: 'c1', type: 'C',   label: 'C1', value: 100e-6,unit: 'F', x: 520, y: 240, rotation: 0 },
      { id: 'g1', type: 'GND', label: 'GND',value: 0,     unit: '',  x: 520, y: 400, rotation: 0 },
      { id: 'g2', type: 'GND', label: 'GND',value: 0,     unit: '',  x: 80,  y: 400, rotation: 0 },
    ],
    connections: [
      { id: 'w1', fromId: 'v1', fromPin: 'p', toId: 'r1', toPin: 'a' },
      { id: 'w2', fromId: 'r1', fromPin: 'b', toId: 'l1', toPin: 'a' },
      { id: 'w3', fromId: 'l1', fromPin: 'b', toId: 'c1', toPin: 'a' },
      { id: 'w4', fromId: 'c1', fromPin: 'b', toId: 'g1', toPin: 'p' },
      { id: 'w5', fromId: 'g2', fromPin: 'p', toId: 'v1', toPin: 'n' },
      { id: 'w6', fromId: 'g1', fromPin: 'p', toId: 'g2', toPin: 'p' },
    ],
  },

  {
    id: 'wheatstone',
    name: 'Wheatstone Köprüsü',
    description: 'DC — köprü dengesi, orta gerilim',
    type: 'dc',
    components: [
      { id: 'v1', type: 'V',   label: 'V1', value: 10,   unit: 'V', x: 80,  y: 260, rotation: 0 },
      { id: 'r1', type: 'R',   label: 'R1', value: 1000, unit: 'Ω', x: 260, y: 140, rotation: 0 },
      { id: 'r2', type: 'R',   label: 'R2', value: 2000, unit: 'Ω', x: 440, y: 140, rotation: 0 },
      { id: 'r3', type: 'R',   label: 'R3', value: 1500, unit: 'Ω', x: 260, y: 380, rotation: 0 },
      { id: 'r4', type: 'R',   label: 'R4', value: 3000, unit: 'Ω', x: 440, y: 380, rotation: 0 },
      { id: 'g1', type: 'GND', label: 'GND',value: 0,   unit: '',  x: 80,  y: 440, rotation: 0 },
    ],
    connections: [
      // V1+ → üst sol düğüm (A)
      { id: 'w1', fromId: 'v1', fromPin: 'p', toId: 'r1', toPin: 'a' },
      { id: 'w2', fromId: 'v1', fromPin: 'p', toId: 'r3', toPin: 'a' },
      // A-B kolu (üst)
      { id: 'w3', fromId: 'r1', fromPin: 'b', toId: 'r2', toPin: 'a' },
      // A-D kolu (alt)
      { id: 'w4', fromId: 'r3', fromPin: 'b', toId: 'r4', toPin: 'a' },
      // B ve D → GND
      { id: 'w5', fromId: 'r2', fromPin: 'b', toId: 'g1', toPin: 'p' },
      { id: 'w6', fromId: 'r4', fromPin: 'b', toId: 'g1', toPin: 'p' },
      // GND → V1-
      { id: 'w7', fromId: 'g1', fromPin: 'p', toId: 'v1', toPin: 'n' },
    ],
  },

  {
    id: 'rc-highpass',
    name: 'RC Yüksek Geçiren Filtre',
    description: 'Frekans — Bode diyagramı, kesim ~159 Hz',
    type: 'frequency',
    components: [
      { id: 'v1', type: 'VAC', label: 'V1', value: 1,    unit: 'V', x: 80,  y: 240, rotation: 0 },
      { id: 'c1', type: 'C',   label: 'C1', value: 1e-6, unit: 'F', x: 260, y: 120, rotation: 0 },
      { id: 'r1', type: 'R',   label: 'R1', value: 1000, unit: 'Ω', x: 440, y: 240, rotation: 0 },
      { id: 'g1', type: 'GND', label: 'GND',value: 0,   unit: '',  x: 440, y: 400, rotation: 0 },
      { id: 'g2', type: 'GND', label: 'GND',value: 0,   unit: '',  x: 80,  y: 400, rotation: 0 },
    ],
    connections: [
      { id: 'w1', fromId: 'v1', fromPin: 'p', toId: 'c1', toPin: 'a' },
      { id: 'w2', fromId: 'c1', fromPin: 'b', toId: 'r1', toPin: 'a' },
      { id: 'w3', fromId: 'r1', fromPin: 'b', toId: 'g1', toPin: 'p' },
      { id: 'w4', fromId: 'g2', fromPin: 'p', toId: 'v1', toPin: 'n' },
      { id: 'w5', fromId: 'g1', fromPin: 'p', toId: 'g2', toPin: 'p' },
    ],
  },

  {
    id: 'inverting-opamp',
    name: 'Ters Çevirici Op-Amp',
    description: 'DC — kazanç = –Rf/Rin = –10',
    type: 'dc',
    components: [
      { id: 'v1', type: 'V',   label: 'Vin', value: 1,     unit: 'V', x: 80,  y: 240, rotation: 0 },
      { id: 'r1', type: 'R',   label: 'Rin', value: 1000,  unit: 'Ω', x: 260, y: 120, rotation: 0 },
      { id: 'r2', type: 'R',   label: 'Rf',  value: 10000, unit: 'Ω', x: 440, y: 120, rotation: 0 },
      { id: 'g1', type: 'GND', label: 'GND', value: 0,     unit: '',  x: 80,  y: 400, rotation: 0 },
      { id: 'g2', type: 'GND', label: 'GND', value: 0,     unit: '',  x: 620, y: 400, rotation: 0 },
    ],
    connections: [
      { id: 'w1', fromId: 'v1', fromPin: 'p', toId: 'r1', toPin: 'a' },
      { id: 'w2', fromId: 'r1', fromPin: 'b', toId: 'r2', toPin: 'a' },
      { id: 'w3', fromId: 'r2', fromPin: 'b', toId: 'g2', toPin: 'p' },
      { id: 'w4', fromId: 'g1', fromPin: 'p', toId: 'v1', toPin: 'n' },
      { id: 'w5', fromId: 'g1', fromPin: 'p', toId: 'g2', toPin: 'p' },
    ],
  },

  {
    id: 'power-factor',
    name: 'Güç Faktörü Düzeltme',
    description: 'Güç — P, Q, S, cos φ analizi (50 Hz)',
    type: 'power',
    components: [
      { id: 'v1', type: 'VAC', label: 'V1', value: 220,  unit: 'V', x: 80,  y: 240, rotation: 0 },
      { id: 'r1', type: 'R',   label: 'R1', value: 100,  unit: 'Ω', x: 260, y: 120, rotation: 0 },
      { id: 'l1', type: 'L',   label: 'L1', value: 0.1,  unit: 'H', x: 440, y: 120, rotation: 0 },
      { id: 'c1', type: 'C',   label: 'C1', value: 50e-6,unit: 'F', x: 600, y: 240, rotation: 0 },
      { id: 'g1', type: 'GND', label: 'GND',value: 0,   unit: '',  x: 600, y: 400, rotation: 0 },
      { id: 'g2', type: 'GND', label: 'GND',value: 0,   unit: '',  x: 80,  y: 400, rotation: 0 },
    ],
    connections: [
      { id: 'w1', fromId: 'v1', fromPin: 'p', toId: 'r1', toPin: 'a' },
      { id: 'w2', fromId: 'r1', fromPin: 'b', toId: 'l1', toPin: 'a' },
      { id: 'w3', fromId: 'l1', fromPin: 'b', toId: 'c1', toPin: 'a' },
      { id: 'w4', fromId: 'c1', fromPin: 'b', toId: 'g1', toPin: 'p' },
      { id: 'w5', fromId: 'g2', fromPin: 'p', toId: 'v1', toPin: 'n' },
      { id: 'w6', fromId: 'g1', fromPin: 'p', toId: 'g2', toPin: 'p' },
    ],
  },
];
