// Testes do PROTÓTIPO REAL (js/proto): ficha das bobinas contra as 3 planilhas e coerência da física do freio.
// node --test tests/proto.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ficha, operacao, rAt, awgDiam, MU0 } from '../js/proto/coil.js';
import { BOBINAS, PREMISSAS } from '../js/proto/params.js';
import * as B from '../js/proto/brake.js';

const near = (x, ref, rel = 1e-6, msg = '') => assert.ok(Math.abs(x - ref) <= rel*Math.abs(ref) + 1e-12, `${msg} ${x} ≠ ${ref} (tol ${rel})`);
const run = (M, s, c, t, dt = 1/240) => { for (let k = 0, n = Math.round(t/dt); k < n; k++) B.step(M, s, c, dt); return s; };

test('AWG 20 (ASTM B258): d = 0,8118 mm, A = 0,5176 mm²', () => {
  near(awgDiam(20), 0.8118209703737739, 1e-12);
  near(ficha(BOBINAS.A).A, 0.5176192419280385, 1e-12);
});

test('planilha 11,34 mH / 2,7 Ω (Bobina A): todos os resultados de Resumo_e_Calculos', () => {
  const f = ficha(BOBINAS.A);
  const ref = { ell:79.49880510663134, N:418.4147637191123, N20:426.6366138261929, Vcu:41.150111233479386, mCu:365.8244888656318,
    mEsm:374.97010108727255, NcamId:78, Ncam:71, nCam:5.8931656861846795, nCamInt:6, c:5.19, ku:0.6173100660344378,
    Sext:139.46208932956057, tau:4.2e-3, fc:37.8940340694989, fcCarga:150.1726535346808, delta10k:0.667308903401675,
    XL:4.27507928300499, Z:5.056313170283112, Rq:3.220325601922229, Inom:1.5528577257841156, dT:42.7096299354264,
    Rm:15438352.248511514, Lar:5.990951307553179e-3, ganho:1.8928546432522209, Afe:13.965e-4, muEff:10.334900065285876,
    lgEq:27.09266642456449e-3, Vmax:0, VmaxCA:233.4927605264826 };
  for (const [k, v] of Object.entries(ref)) if (k in f) near(f[k], v, 1e-9, k);
  near(f.AL*1e9, 64.77375201077012, 1e-9, 'A_L');
  // campos que a planilha mostra como texto arredondado
  near(f.phi, 57.7, 2e-3, 'φ'); near(f.Q, 1.58, 3e-3, 'Q'); near(f.FP, 0.534, 1e-3, 'FP');
  near(f.Pfrio, 6.51, 2.5e-3); near(f.Pq, 7.77, 2.5e-3); near(f.Vcc, 5.00, 2.5e-3); near(f.Vca, 8.31, 2.5e-3);
  near(f.FMMnom, 650, 2.5e-3); near(f.FMM12, 1860, 2.5e-3); near(f.E*1e3, 13.67, 2.5e-3); near(f.lambda*1e3, 17.61, 2.5e-3);
  near(f.Bcc, 0.030, 0.01); near(f.Bca, 0.043, 0.01); near(f.Isat, 77.3, 2.5e-3);
  near(f.I12, 4.44, 2.5e-3); near(f.P12, 53.3, 2.5e-3); near(f.J12, 8.59, 2.5e-3);
  near(f.Lfech, 3.29, 2e-3); near(f.IsatFech, 0.27, 0.02);
});

test('planilha 11,76 mH / 2,4 Ω (Bobina B)', () => {
  const f = ficha(BOBINAS.B);
  near(f.N, 371.92423441698867, 1e-9); near(f.ell, 70.66560453922784, 1e-9); near(f.mCu, 325.1773234361171, 1e-9);
  near(f.ku, 0.548720058697278, 1e-9); near(f.tau, 4.9e-3, 1e-9); near(f.fc, 32.48060063099905, 1e-9);
  near(f.XL, 4.433415552745916, 1e-9); near(f.Z, 5.041346393904051, 1e-9); near(f.Rq, 2.862511646153092, 1e-9);
  near(f.dT, 37.9641154981568, 1e-9); near(f.Lar, 4.733591156585227e-3, 1e-9); near(f.muEff, 13.564556335687712, 1e-9);
  near(f.lgEq*1e3, 20.642031561572946, 1e-9); near(f.Rm, 11762554.094104009, 1e-9); near(f.VmaxCA, 207.54912046798458, 1e-9);
  near(f.phi, 61.6, 2e-3); near(f.Q, 1.85, 3e-3); near(f.FP, 0.476, 2.5e-3);
  near(f.FMMnom, 578, 2.5e-3); near(f.E*1e3, 14.18, 2.5e-3); near(f.Bcc, 0.035, 0.01); near(f.Isat, 66.2, 2.5e-3);
  near(f.I12, 5.00, 2.5e-3); near(f.P12, 60.0, 2.5e-3); near(f.J12, 9.66, 2.5e-3);
});

test('planilha unificada 12 mH / 2,8 Ω: valores do enunciado (τ, f_c, X_L, |Z|, φ, Q, FP, R_quente, I_nom, P, ΔT, V, FMM, B, E, 12 V)', () => {
  const f = ficha(BOBINAS.P12);
  near(f.N, 433.9116068198201, 1e-9);
  near(f.tau*1e3, 4.29, 2.5e-3); near(f.tau5*1e3, 21.43, 2.5e-3);
  near(f.fc, 37.14, 2.5e-3); near(f.XL, 4.52, 2.5e-3); near(f.Z, 5.32, 2.5e-3);
  near(f.phi, 58.2, 2.5e-3); near(f.Q, 1.62, 3e-3); near(f.FP, 0.526, 2.5e-3);
  near(f.Rq, 3.34, 2.5e-3); near(f.dRq, 0.193, 3e-3);
  near(f.Inom, 1.55, 3e-3); near(f.Pfrio, 6.75, 2.5e-3); near(f.Pq, 8.05, 2.5e-3); near(f.dT, 44.3, 2.5e-3);
  near(f.Vcc, 5.19, 2.5e-3); near(f.Vca, 8.73, 2.5e-3);
  near(f.FMMnom, 674, 2.5e-3); near(f.Bcc, 0.031, 0.01); near(f.E*1e3, 14.47, 2.5e-3); near(f.Isat, 75.7, 2.5e-3);
  near(f.I12, 4.29, 2.5e-3); near(f.P12, 51.4, 2.5e-3); near(f.J12, 8.28, 2.5e-3); near(f.FMM12, 1860, 2.5e-3);
});

test('R(T) do cobre: +19,3 % de 25 para 75 °C; volta a R_med em T_med', () => {
  near(rAt(2.8, 75)/2.8, 1.19271, 1e-4);
  near(rAt(2.7, PREMISSAS.Tmed), 2.7, 1e-12);
});

test('tabela A (Corrente_CC_e_Termico): I = 2 A e 6 A na bobina A', () => {
  const o = operacao(BOBINAS.A, 2);
  near(o.J, 3.8638439957339297, 1e-9); near(o.Pfrio, 10.8, 1e-9); near(o.Pq, 12.881302407688915, 1e-9);
  near(o.dT, 70.84716324228903, 1e-9); near(o.FMM, 836.8295274382245, 1e-9); near(o.B, 0.03881459956002399, 1e-9);
  assert.equal(o.regime.txt, 'Moderado (exige ventilação)');
  assert.equal(operacao(BOBINAS.A, 6).regime.txt, 'Apenas pulso (risco térmico)');
  assert.equal(operacao(BOBINAS.A, 1).regime.txt, 'Contínuo 24/7 (frio)');
});

test('circuito do par: ℜ_ret calibrada pela L medida; L_série medida substitui a estimativa', () => {
  const M = B.derive();
  near(M.R1, (ficha(BOBINAS.A).Rm + ficha(BOBINAS.B).Rm)/2, 1e-12);
  near(M.Rret, M.R1*M.geoRet, 1e-12);
  assert.ok(M.Rpar > M.Rret && M.Rgap > 0 && M.RFe < 0.01*M.Rpar, 'ℜ_Fe desprezível, gap e retorno dominam');
  assert.ok(M.F > 1 && M.F < 2, `franjamento F = ${M.F}`);
  const cfg = B.defaultCfg(); cfg.Lserie = 0.040;
  const Mc = B.derive(cfg);
  near(Mc.Lpar, 0.040, 1e-12); near(Mc.Rpar, (Mc.NA + Mc.NB)**2/0.040, 1e-12); assert.ok(Mc.calibradoSerie);
});

test('regime CC: série = V/(R_A + R_B); paralelo = V/R_k por ramo; FMM a 12 V independe da bobina (N/R = 1/(r·P_méd))', () => {
  const M = B.derive();
  const s = B.regimeCC(M, 'serie', 12);
  near(s.Itot, 12/(2.7 + 2.4), 1e-12); near(s.FMM, (M.NA + M.NB)*12/5.1, 1e-12);
  const p = B.regimeCC(M, 'paralelo', 12);
  near(p.i[0], 12/2.7, 1e-12); near(p.i[1], 12/2.4, 1e-12); near(p.FMM, 12*(M.NA/2.7 + M.NB/2.4), 1e-12);
  near(B.regimeCC(M, 'A', 12).FMM, 1860, 2.5e-3); near(B.regimeCC(M, 'B', 12).FMM, 1860, 2.5e-3);
  near(s.B, s.Phi/M.Aef, 1e-12);
});

test('transitório RL (fonte de tensão): i(τ) = 63,2 % e i(5τ) = 99,3 % do final; τ série = L_par/(R_A + R_B)', () => {
  const M = B.derive(), c = { ...B.ctlPadrao(), on:true, fonte:'V', V:12, ligacao:'serie', motorOn:false };
  const el = B.eletrico(M, 'serie', { A:25, B:25 });
  near(el.tau, M.Lpar/5.1, 1e-12);
  const s = B.novoEstado(M); s.Tc = { A:25, B:25 };
  const If = 12/5.1, dt = el.tau/50;
  run(M, s, c, el.tau, dt); near(s.iTot/If, 1 - Math.exp(-1), 2e-3, 'i(τ)');
  run(M, s, c, 4*el.tau, dt); near(s.iTot/If, 1 - Math.exp(-5), 2e-3, 'i(5τ)');
  // descarga em roda-livre: decai com o mesmo τ
  const c0 = { ...c, on:false }; run(M, s, c0, el.tau, dt); near(s.iTot/If, Math.exp(-1)*(1 - Math.exp(-5)), 5e-3, 'descarga');
});

test('fonte de corrente regulada: segue I_ref; limitada pela complacência V_máx', () => {
  const M = B.derive(), s = B.novoEstado(M);
  const c = { ...B.ctlPadrao(), on:true, fonte:'I', I:1.55, ligacao:'serie', motorOn:false };
  run(M, s, c, 0.08); near(s.iTot, 1.55, 2e-3);
  const s2 = B.novoEstado(M); run(M, s2, { ...c, I:10, Vmax:30 }, 0.2);
  near(s2.iTot, 30/5.1, 5e-3, 'limitada por V_máx/R');
});

test('CA 60 Hz (1 bobina): I_ef = V_ef/|Z| com L efetiva montada (N²/ℜ_par)', () => {
  const M = B.derive(), s = B.novoEstado(M);
  const c = { ...B.ctlPadrao(), on:true, fonte:'CA', Vca:6, f:60, ligacao:'A', motorOn:false };
  run(M, s, c, 0.3, 1/600);                                   // transitório (componente CC decai com τ ≈ 4 ms)
  let q = 0; const n = 600;
  for (let k = 0; k < n; k++){ B.step(M, s, c, 1/(60*n/10)); q += s.iA**2; }   // 10 períodos
  const L = M.NA**2/M.Rpar, R = rAt(2.7, s.Tc.A);
  near(Math.sqrt(q/n), 6/Math.hypot(R, 2*Math.PI*60*L), 0.02);
});

test('freio: T ∝ B², opõe-se a ω, nulo sem campo; pico em ω_c; histerese só em disco de aço', () => {
  const M = B.derive(), w = 100;
  assert.equal(B.torque(M, w, 0, 0, 25, 0), 0);
  near(B.torque(M, w, 4e-4, 0, 25, 0)/B.torque(M, w, 1e-4, 0, 25, 0), 4, 1e-9);
  const wp = B.wPico(M, 25, 0), Tp = B.torque(M, wp, 1e-3, 0, 25, 0);
  assert.ok(Tp > B.torque(M, wp/2, 1e-3, 0, 25, 0) && Tp > B.torque(M, wp*2, 1e-3, 0, 25, 0), 'máximo em s = 1');
  near(Tp, M.KT*1e-3, 1e-6, 'T(ω_c) = T_máx = K_T·B²');
  const cfg = B.defaultCfg(); cfg.geom.disco.mat = 'Al';
  assert.equal(B.torque(B.derive(cfg), w, 0, 1, 25, 0), 0, 'Al: sem histerese');
  assert.ok(B.torque(M, w, 0, 1, 25, 0) > 0, 'aço: histerese');
});

test('dinâmica: freio reduz o tempo de parada; potência de frenagem = T·ω; motor desligado para', () => {
  const M = B.derive();
  const coast = on => { const s = B.novoEstado(M); s.w = 2500*Math.PI/30;
    const c = { ...B.ctlPadrao(), on, fonte:'V', V:12, motorOn:false }; let t = 0;
    while (s.w > 5 && t < 400){ B.step(M, s, c, 1/60); t += 1/60; } return t; };
  const tF = coast(true), tL = coast(false);
  assert.ok(tF < 0.8*tL, `com freio ${tF.toFixed(1)} s, livre ${tL.toFixed(1)} s`);
  const s = B.novoEstado(M); s.w = 200;
  B.step(M, s, { ...B.ctlPadrao(), on:true, V:12, motorOn:false }, 1/60);
  near(s.Pb, s.Te*s.w + s.Th*Math.abs(s.w), 1e-12);
});

test('térmico: regime da bobina T = T_amb + I²·R(T)·R_th (R_th = 5,5 °C/W da planilha)', () => {
  const M = B.derive(), s = B.novoEstado(M, 25);
  const c = { ...B.ctlPadrao(), on:true, fonte:'I', I:1.55, ligacao:'A', motorOn:false, warp:2000, Tamb:25 };
  run(M, s, c, 30, 1/60);
  let T = 25; for (let k = 0; k < 200; k++) T = 25 + 1.55**2*rAt(2.7, T)*5.5;   // ponto fixo
  near(s.Tc.A, T, 3e-3); near(s.Tc.B, 25, 1e-9, 'B desligada não aquece');
  near(MU0, 4e-7*Math.PI, 1e-15);
});

test('motor CC real (motorModel.ts): regime em vazio ω = (kV/R − T_c)/(k²/R + b) e o freio reduz a rotação de equilíbrio', () => {
  const M = B.derive(), R = 0.4 + 0.02, k = 0.0372;
  near(M.w0n, (k*12/R - 0.02)/(k*k/R + 1.8e-4), 1e-12);
  const s = B.novoEstado(M), c = { ...B.ctlPadrao(), on:false, motorOn:true, Vm:12 };
  run(M, s, c, 40, 1/60); near(s.w, M.w0n, 2e-3, 'vazio');
  near(s.Im, (12 - k*s.w)/R, 1e-9); near(s.Tm, k*s.Im, 1e-12);
  const w0 = s.w; run(M, s, { ...c, on:true, fonte:'V', V:12 }, 40, 1/60);
  assert.ok(s.w < w0 && s.Te > 0, `com freio: ${s.w} < ${w0}`);
  near(s.Tm, s.Te + M.Tf*Math.tanh(s.w/3) + M.bv*s.w + s.Th, 0.02, 'equilíbrio de torques');
});
