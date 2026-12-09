// Modelo dinâmico do motor CC de ímã permanente + fonte + fusível + térmica
// V = (Ra+Rs+Rext)·I + L·dI/dt + Ke·ω      |      J·dω/dt = Kt·I − Tatrito − Tcarga

export type LoadMode = "const" | "fan";
export type StartMode = "direct" | "resistor" | "soft";
// o que está acoplado ao eixo (muda a inércia total vista pelo motor)
export type Coupling = "none" | "fan" | "bench";

export interface Inputs {
  on: boolean;
  vbat: number; // V
  duty: number; // 0..1 (PWM médio)
  dir: 1 | -1;
  ra: number; // Ω a 20 °C
  rs: number; // Ω fonte + cabos
  loadMode: LoadMode;
  loadTorque: number; // N·m (nominal)
  locked: boolean;
  startMode: StartMode;
  fuse: number; // A
  coupling: Coupling;
  ovlIr: number; // A — ajuste do relé térmico F2
  estop: boolean; // botão de emergência S0 travado
}

export interface State {
  t: number;
  I: number;
  w: number; // rad/s (sinal = sentido)
  theta: number; // ângulo real
  tOn: number; // tempo desde ligação
  temp: number; // °C enrolamento
  fuseHeat: number;
  blown: boolean;
  ovlHeat: number; // imagem térmica do relé F2 (1 = ponto de disparo)
  ovlTrip: boolean; // F2 disparado (contato 95-96 aberto)
  // grandezas derivadas
  vsrc: number;
  vmot: number;
  emf: number;
  tem: number;
  tload: number;
  pel: number;
  pmec: number;
  eff: number;
  raHot: number;
  rext: number;
}

export const K = {
  ke: 0.0372, // V·s/rad = N·m/A
  L: 0.0005,
  J: 2.5e-4,
  tc: 0.02,
  b: 1.8e-4,
  kf: 1.0e-5, // carga tipo ventilador: T = kf·ω²
  // resistor de partida dimensionado para picos iguais nos dois estágios:
  // (Ra+Rs+Rp)² = V·(Ra+Rs)/I_carga ≈ 12·0,42/11,3 ⇒ Rp ≈ 0,25 Ω (pico ≈ 18 A contra ≈ 28 A na direta).
  // Com 0,6 Ω o motor mal girava no 1º estágio sob carga nominal e o pico reaparecia na comutação.
  rp: 0.25,
  tRp: 2.0, // s
  tSoft: 2.0, // s
  tamb: 25,
  rth: 0.8,
  cth: 120,
  thAccel: 20,
  alpha: 0.00393,
  // relé térmico F2 (classe 10): imagem térmica de 1ª ordem, disparo a 1,15·Ir.
  // τ igual à constante térmica do enrolamento (Rth·Cth = 96 s): o relé "acompanha" o motor
  // e, com rotor bloqueado, dispara quando o enrolamento chega perto de 130 °C (classe B).
  tauOvl: 96, // s (tempo real; na simulação também vale a aceleração térmica ×20)
  ovlTripK: 1.15,
};

// inércia adicional acoplada ao eixo (kg·m²)
//  ventoinha plástica Ø300 (~0,25 kg, massa concentrada em r ≈ 90 mm) ≈ 2,0×10⁻³
//  bancada: disco MDF Ø300 × 15 (ρ ≈ 700 kg/m³ → m ≈ 0,74 kg; J = m·r²/2 ≈ 8,35×10⁻³)
//           + cubo, luva e eixo de extensão ≈ 0,05×10⁻³
export const J_COUPLING: Record<Coupling, number> = { none: 0, fan: 2.0e-3, bench: 8.4e-3 };
export const COUPLING_LABEL: Record<Coupling, string> = {
  none: "Só rotor",
  fan: "Ventoinha Ø300",
  bench: "Bancada · disco Ø300",
};
export const jTotal = (c: Coupling) => K.J + J_COUPLING[c];

export function initState(): State {
  return {
    t: 0, I: 0, w: 0, theta: 0, tOn: 0, temp: K.tamb, fuseHeat: 0, blown: false, ovlHeat: 0, ovlTrip: false,
    vsrc: 0, vmot: 0, emf: 0, tem: 0, tload: 0, pel: 0, pmec: 0, eff: 0, raHot: 0.4, rext: 0,
  };
}

export const DEFAULTS: Inputs = {
  on: false,
  vbat: 12,
  duty: 1,
  dir: 1,
  ra: 0.4,
  rs: 0.02,
  loadMode: "const",
  loadTorque: 0.4,
  locked: false,
  startMode: "direct",
  fuse: 30,
  coupling: "fan",
  ovlIr: 14,
  estop: false,
};

const tanh = Math.tanh;

export function loadTorqueAt(inp: Inputs, w: number) {
  if (inp.loadMode === "fan") {
    // ajustado para que o torque nominal (loadTorque) ocorra a ~190 rad/s
    const kf = inp.loadTorque / (190 * 190);
    return kf * w * Math.abs(w);
  }
  return inp.loadTorque * tanh(w / 3);
}

export function step(s: State, inp: Inputs, dt: number) {
  if (!(dt > 0)) return; // passo nulo/negativo/NaN não avança o modelo
  const active = inp.on && !s.blown && !s.ovlTrip && !inp.estop;
  const J = jTotal(inp.coupling);
  s.tOn = active ? s.tOn + dt : 0;

  let v = active ? inp.dir * inp.vbat * inp.duty : 0;
  let rext = 0;
  if (active) {
    if (inp.startMode === "resistor" && s.tOn < K.tRp) rext = K.rp;
    if (inp.startMode === "soft") v *= Math.min(1, s.tOn / K.tSoft);
  }
  const raHot = inp.ra * (1 + K.alpha * (s.temp - 20));
  const rtot = raHot + inp.rs + rext;

  const emf = K.ke * s.w;
  if (active) {
    s.I = (K.L * s.I + dt * (v - emf)) / (K.L + dt * rtot);
  } else {
    // relé aberto: corrente cai rapidamente (diodo de roda livre absorve o pico)
    s.I *= Math.exp(-dt / 0.0003);
    if (Math.abs(s.I) < 1e-4) s.I = 0;
  }

  const tem = K.ke * s.I;
  if (inp.locked) {
    s.w = 0;
  } else {
    const tl = loadTorqueAt(inp, s.w);
    const fr = K.tc * tanh(s.w / 3);
    const acc = (tem - tl - fr) / J;
    s.w = (s.w + dt * acc) / (1 + (dt * K.b) / J);
  }
  s.theta += s.w * dt;
  s.t += dt;

  // proteção por fusível (I²t)
  const a = Math.abs(s.I);
  if (a > inp.fuse) s.fuseHeat += ((a / inp.fuse) ** 2 - 1) * dt;
  else s.fuseHeat = Math.max(0, s.fuseHeat - 0.4 * dt);
  if (s.fuseHeat > 2.0 && !s.blown) {
    s.blown = true;
  }

  // relé térmico F2 — dh/dt = ((I/(k·Ir))² − h)/τ ; dispara em h ≥ 1 (mesma aceleração térmica ×20)
  const ovlTarget = (a / (K.ovlTripK * inp.ovlIr)) ** 2;
  s.ovlHeat += ((ovlTarget - s.ovlHeat) / K.tauOvl) * dt * K.thAccel;
  if (s.ovlHeat >= 1 && !s.ovlTrip) s.ovlTrip = true;

  // térmica acelerada
  const pcu = s.I * s.I * raHot;
  s.temp += ((pcu - (s.temp - K.tamb) / K.rth) / K.cth) * dt * K.thAccel;

  // derivadas
  s.vsrc = v;
  s.vmot = v - s.I * (inp.rs + rext);
  s.emf = emf;
  s.tem = tem;
  s.tload = loadTorqueAt(inp, s.w);
  s.pel = Math.abs(v * s.I);
  s.pmec = Math.abs(s.tload * s.w);
  s.eff = s.pel > 5 ? Math.min(100, (s.pmec / s.pel) * 100) : 0;
  s.raHot = raHot;
  s.rext = rext;
}

// curva estática (regime permanente) em função do torque no eixo
export function steadyAtTorque(inp: Inputs, torqueShaft: number, raHot: number) {
  const v = inp.vbat * inp.duty;
  const rtot = raHot + inp.rs;
  const w = Math.max(0, (v - (rtot * (torqueShaft + K.tc)) / K.ke) / (K.ke * (1 + (rtot * K.b) / (K.ke * K.ke))));
  const I = (torqueShaft + K.tc + K.b * w) / K.ke;
  const pel = v * I;
  const pm = torqueShaft * w;
  return { I, w, rpm: (w * 60) / (2 * Math.PI), pel, pm, eff: pel > 0 ? Math.max(0, (pm / pel) * 100) : 0 };
}

export const rpmOf = (w: number) => (w * 60) / (2 * Math.PI);
