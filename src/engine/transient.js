export function analyzeTransient(components, connections) {
  const resistors = components.filter(c => c.type === 'R');
  const capacitors = components.filter(c => c.type === 'C');
  const inductors = components.filter(c => c.type === 'L');
  const source = components.find(c => c.type === 'V');

  const Vs = source ? source.value : 0;
  const R = resistors.reduce((sum, r) => sum + r.value, 0) || 1;
  const C = capacitors.length > 0 ? capacitors[0].value : 0;
  const L = inductors.length > 0 ? inductors[0].value : 0;

  if (C > 0 && L === 0) return analyzeRC(R, C, Vs);
  if (L > 0 && C === 0) return analyzeRL(R, L, Vs);
  if (L > 0 && C > 0) return analyzeRLC(R, L, C, Vs);

  return {
    success: false,
    error: 'Geçici durum analizi için RC, RL veya RLC devresi gereklidir.',
  };
}

function analyzeRC(R, C, Vs) {
  const tau = R * C;
  const tEnd = 5 * tau;
  const points = 500;
  const dt = tEnd / points;

  const time = [];
  const voltage = [];
  const current = [];

  for (let i = 0; i <= points; i++) {
    const t = i * dt;
    const v = Vs * (1 - Math.exp(-t / tau));
    const i_t = (Vs / R) * Math.exp(-t / tau);
    time.push(t);
    voltage.push(v);
    current.push(i_t);
  }

  return {
    success: true,
    type: 'transient',
    subtype: 'RC',
    tau,
    tEnd,
    time,
    voltage,
    current,
    timeConstantLabel: `τ = RC = ${formatValue(tau)}s`,
    info: [
      { label: 'Zaman Sabiti (τ)', value: formatValue(tau) + 's' },
      { label: 'R', value: formatValue(R) + 'Ω' },
      { label: 'C', value: formatValue(C) + 'F' },
      { label: 'Vs', value: formatValue(Vs) + 'V' },
      { label: '%63.2 V zamanı', value: formatValue(tau) + 's' },
      { label: '%99.3 V zamanı', value: formatValue(5 * tau) + 's' },
    ],
  };
}

function analyzeRL(R, L, Vs) {
  const tau = L / R;
  const tEnd = 5 * tau;
  const points = 500;
  const dt = tEnd / points;

  const time = [];
  const voltage = [];
  const current = [];

  for (let i = 0; i <= points; i++) {
    const t = i * dt;
    const i_t = (Vs / R) * (1 - Math.exp(-t / tau));
    const vL = Vs * Math.exp(-t / tau);
    time.push(t);
    voltage.push(vL);
    current.push(i_t);
  }

  return {
    success: true,
    type: 'transient',
    subtype: 'RL',
    tau,
    tEnd,
    time,
    voltage,
    current,
    info: [
      { label: 'Zaman Sabiti (τ)', value: formatValue(tau) + 's' },
      { label: 'R', value: formatValue(R) + 'Ω' },
      { label: 'L', value: formatValue(L) + 'H' },
      { label: 'Vs', value: formatValue(Vs) + 'V' },
    ],
  };
}

function analyzeRLC(R, L, C, Vs) {
  const alpha = R / (2 * L);
  const omega0 = 1 / Math.sqrt(L * C);
  const omegaD = Math.sqrt(Math.max(omega0 * omega0 - alpha * alpha, 0));

  const tEnd = 10 / (alpha || omega0);
  const points = 1000;
  const dt = tEnd / points;

  const time = [];
  const voltage = [];
  const current = [];

  const discriminant = alpha * alpha - omega0 * omega0;
  let subtype;

  if (discriminant > 0) {
    subtype = 'overdamped';
    const s1 = -alpha + Math.sqrt(discriminant);
    const s2 = -alpha - Math.sqrt(discriminant);
    const A1 = Vs * s2 / (s2 - s1);
    const A2 = -Vs * s1 / (s2 - s1);
    for (let i = 0; i <= points; i++) {
      const t = i * dt;
      const v = Vs + A1 * Math.exp(s1 * t) + A2 * Math.exp(s2 * t);
      const curr = C * (A1 * s1 * Math.exp(s1 * t) + A2 * s2 * Math.exp(s2 * t));
      time.push(t); voltage.push(v); current.push(curr);
    }
  } else if (discriminant < 0) {
    subtype = 'underdamped';
    for (let i = 0; i <= points; i++) {
      const t = i * dt;
      const v = Vs - Math.exp(-alpha * t) * (Vs * Math.cos(omegaD * t) + (alpha * Vs / omegaD) * Math.sin(omegaD * t));
      const curr = C * Math.exp(-alpha * t) * ((alpha * Vs + alpha * alpha * Vs / omegaD) * Math.sin(omegaD * t));
      time.push(t); voltage.push(v); current.push(curr);
    }
  } else {
    subtype = 'critically_damped';
    for (let i = 0; i <= points; i++) {
      const t = i * dt;
      const v = Vs - Math.exp(-alpha * t) * (Vs + Vs * alpha * t);
      const curr = Vs * C * alpha * alpha * t * Math.exp(-alpha * t);
      time.push(t); voltage.push(v); current.push(curr);
    }
  }

  const subtypeLabels = { overdamped: 'Aşırı sönümlü', underdamped: 'Az sönümlü', critically_damped: 'Kritik sönümlü' };

  return {
    success: true,
    type: 'transient',
    subtype: 'RLC',
    rlcSubtype: subtype,
    tau: 1 / alpha,
    omega0,
    omegaD,
    tEnd,
    time,
    voltage,
    current,
    info: [
      { label: 'Tip', value: subtypeLabels[subtype] },
      { label: 'Sönüm katsayısı (α)', value: formatValue(alpha) + ' rad/s' },
      { label: 'Doğal frekans (ω₀)', value: formatValue(omega0) + ' rad/s' },
      { label: 'f₀', value: formatValue(omega0 / (2 * Math.PI)) + ' Hz' },
    ],
  };
}

function formatValue(v) {
  if (v === 0) return '0';
  const abs = Math.abs(v);
  if (abs >= 1e6) return (v / 1e6).toFixed(3) + 'M';
  if (abs >= 1e3) return (v / 1e3).toFixed(3) + 'k';
  if (abs >= 1) return v.toFixed(4);
  if (abs >= 1e-3) return (v * 1e3).toFixed(3) + 'm';
  if (abs >= 1e-6) return (v * 1e6).toFixed(3) + 'µ';
  if (abs >= 1e-9) return (v * 1e9).toFixed(3) + 'n';
  return v.toExponential(3);
}
