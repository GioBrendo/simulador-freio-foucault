// =====================================================================================================================
// Física do PROTÓTIPO REAL (puro, sem DOM) — 2 bobinas de núcleo ABERTO (barra I de aço-Si), uma de cada lado do disco,
// eixos ∥ ao eixo do motor e deslocados de r. Sem culatra: o fluxo cruza entreferro → disco → entreferro e volta pelo ar.
//
// 1) Circuito magnético (concentrado, linear: B ≪ B_sat; I_sat ≈ 70 A pela planilha)
//    ℜ_par = ℜ_gap + ℜ_Fe + ℜ_ret
//      ℜ_gap = (2g₀ + d/μr)/(μ0·F·A_p)          F: franjamento de Roters na face retangular a × e
//      ℜ_Fe  = 2·l_núcleo/(μ0·μr_Fe·A_fe)        (desprezível)
//      ℜ_ret = ℜ_1 · [N_d(L₂)·L₂]/[N_d(L₁)·L₁]   ℜ_1 = N²/L MEDIDA de 1 bobina sozinha (média de A e B);
//              N_d: fator de desmagnetização da haste (esferoide de Osborn); L₁ = 1 núcleo, L₂ = núcleo–entreferro–disco–núcleo
//    → a relutância de retorno pelo ar é CALIBRADA pela indutância medida; só a razão geométrica vem do modelo.
//    Se a L das 2 bobinas montadas em série for medida (PADRAO.Lserie), ℜ_par = (N_A + N_B)²/L_série e nada é estimado.
// 2) Elétrico com o fluxo Φ como estado (vale para série, paralelo ou 1 bobina, sem matriz de indutâncias singular):
//      ramo k (n_k espiras, R_k(T)):  V = R_k·i_k + n_k·dΦ/dt,   ℜ_par·Φ = Σ n_k·i_k
//      ⇒ dΦ/dt = [V·Σ(n_k/R_k) − ℜ_par·Φ] / Σ(n_k²/R_k)   (1ª ordem: τ = Σ(n²/R)/ℜ_par; série: τ = L/R)
//    Integração exata por subpasso (V constante no subpasso de 0,2 ms; CA de 60 Hz ≈ 83 subpassos por período).
// 3) Freio: mesmo formalismo do simulador idealizado (physics.js): polo equivalente a_ef = a₀·√F, Schieber/Wouterse
//      T(ω) = 2·T_máx·s/(1 + s²), s = ω/ω_c,  T_máx = K_T·<B²>,  K_T = ½·π·a_ef²·r·tanh(π·g/4a_ef)/μ0 · K_G · (1 + a_ef²/2r²)
//      ω_c = 2·tanh(π·g/4a_ef)/(μ0·G·r),  G = σ(T)·d_ef,  d_ef = 2δ·tanh(d/2δ)  (pelicular no disco de aço)
//    + histerese de Steinmetz no disco ferromagnético + atrito do conjunto (≈ perda em vazio do motor).
//    Motor CC de ímã permanente (motorModel.ts): T_m = k·(V − k·ω)/(Ra + Rs), atrito T_c·tanh(ω/3) + b·ω.
// 4) Térmico: 1 nó por bobina (C = cobre + núcleo, R_th da planilha) e 1 nó no disco (convecção girante + radiação).
// =====================================================================================================================
import { CONFIG } from '../config.js';
import { demag } from '../physics.js';
import { PREMISSAS, BOBINAS, GEOM, MOTOR, PADRAO } from './params.js';
import { ficha, rAt, MU0 } from './coil.js';

export const MATS = CONFIG.materials;
const HYST = CONFIG.phys.hyst, AIR = { k:0.027, nu:1.7e-5 }, SB = 5.670374e-8;
const C_CU = 385, C_FE = 460, RHO_FE = 7650, RHO_PLA = 1240, RHO_ACO = 7850;
export const H_SUB = 2e-4;   // s, subpasso elétrico

export const defaultCfg = () => ({
  geom: structuredClone(GEOM), prem: { ...PREMISSAS }, motor: { ...MOTOR },
  slots: { A: { ...BOBINAS[PADRAO.pares[0]] }, B: { ...BOBINAS[PADRAO.pares[1]] } },   // A: lado traseiro (+z) · B: lado do motor (−z)
  Lserie: PADRAO.Lserie,
});

// ---------------------------------------------------------------- constantes derivadas (recalcule ao mudar a geometria)
export function derive(cfg = defaultCfg()){
  const g = cfg.geom, P = cfg.prem, mat = MATS[g.disco.mat] ?? MATS.Fe;
  const fA = ficha(cfg.slots.A, P), fB = ficha(cfg.slots.B, P);
  const a = g.nucleo.a/1e3, e = g.nucleo.e/1e3, Ap = a*e, Afe = Ap*g.nucleo.kEmp, a0 = Math.sqrt(Ap/Math.PI);
  const lCore = (g.carretel.janela + 2*g.carretel.abaT + g.nucleo.saliencia)/1e3;
  const g0 = g.polo.gap/1e3, d = g.disco.t/1e3, Rd = g.disco.D/2e3, r = g.polo.r/1e3;
  const gNF = 2*g0 + d/mat.mur;                       // caminho sem ferro (disco de aço: d/μr ≈ 0)
  const gF = mat.ferro ? g0 : gNF;                    // com disco de aço cada entreferro franja sozinho
  const tSide = g.carretel.abaT/1e3;                  // lateral do núcleo livre na face: espessura da aba (conservador)
  const F = 1 + 2*(a + e)*(0.26 + Math.log(1 + 2*tSide/gF)/Math.PI)*gF/Ap;
  const Aef = F*Ap, aE = a0*Math.sqrt(F);
  const Rgap = gNF/(MU0*Aef), RFe = 2*lCore/(MU0*P.murFe*Afe);
  const R1 = (fA.Rm + fB.Rm)/2;                       // ℜ medida de 1 bobina sozinha (A·esp/Wb)
  const L1 = lCore, L2 = 2*lCore + 2*g0 + d;
  const geoRet = demag(L2/(2*a0))*L2/(demag(L1/(2*a0))*L1);
  const Rret = R1*geoRet;
  const kCal = R1/(demag(L1/(2*a0))*L1/(MU0*Ap));     // medida ÷ esferoide puro (1 = o esferoide acerta)
  const NA = fA.N, NB = fB.N;
  const Rpar = cfg.Lserie ? (NA + NB)**2/cfg.Lserie : Rgap + RFe + Rret;
  // freio
  const TH = Math.tanh(Math.PI*gNF/(4*aE));
  const kG = Math.max(0.05, 1 - (aE/Rd)**2/(1 - Math.min(0.95, r/Rd)**2)**2);   // borda do disco (Wiederick) com o polo equivalente
  const KT = 0.5*Math.PI*aE*aE*r*TH/MU0*kG*(1 + aE*aE/(2*r*r));
  // massas e inércias
  const mDisc = mat.rho*Math.PI*Rd*Rd*d, Jdisc = 0.5*mDisc*Rd*Rd;
  const rh = g.cubo.D/2e3, mHub = RHO_PLA*Math.PI*rh*rh*g.cubo.t/1e3, Jhub = 0.5*mHub*rh*rh;
  const rs = g.eixo.d/2e3, mRod = RHO_ACO*Math.PI*rs*rs*0.25, Jrod = 0.5*mRod*rs*rs;
  const M = cfg.motor, kM = M.k, Rm = M.Ra + M.Rs;
  const w0n = (kM*M.Vn/Rm - M.tc)/(kM*kM/Rm + M.b);   // ω em vazio a V_n (atrito Coulomb + viscoso)
  const mCore = RHO_FE*Afe*lCore;
  return {
    cfg, mat, fA, fB, NA, NB, a, e, Ap, Afe, a0, lCore, g0, d, Rd, r, gNF, F, Aef, aE,
    Rgap, RFe, R1, Rret, geoRet, kCal, Rpar, calibradoSerie:!!cfg.Lserie,
    Lpar:(NA + NB)**2/Rpar,                           // L das 2 bobinas em série, montadas (estimada ou medida)
    TH, kG, KT, kw:Math.PI/(2*aE), mDisc, Jdisc, Jhub, Jrod, Jtot:Jdisc + Jhub + Jrod + M.J,
    kM, Tf:M.tc, bv:M.b, Ra:Rm, w0n,
    Ccoil:{ A:fA.mCu/1e3*C_CU + mCore*C_FE, B:fB.mCu/1e3*C_CU + mCore*C_FE }, mCore,
    Cdisc:mDisc*mat.c, Adisc:2*Math.PI*Rd*Rd,
  };
}

// ramos energizados pela ligação. Cada ramo: n (espiras em série), bobinas do ramo.
export function ramos(M, ligacao){
  switch (ligacao){
    case 'paralelo': return [{ n:M.NA, k:['A'] }, { n:M.NB, k:['B'] }];
    case 'A':        return [{ n:M.NA, k:['A'] }];
    case 'B':        return [{ n:M.NB, k:['B'] }];
    default:         return [{ n:M.NA + M.NB, k:['A', 'B'] }];
  }
}
const Rb = (M, br, Tc) => br.k.reduce((s, k) => s + rAt(M.cfg.slots[k].R, Tc[k], M.cfg.prem), 0);

// τ elétrico e grandezas equivalentes vistas pela fonte
export function eletrico(M, ligacao, Tc){
  const brs = ramos(M, ligacao), R = brs.map(b => Rb(M, b, Tc));
  const S1 = brs.reduce((s, b, j) => s + b.n/R[j], 0), S2 = brs.reduce((s, b, j) => s + b.n*b.n/R[j], 0);
  const Req = 1/R.reduce((s, x) => s + 1/x, 0), tau = S2/M.Rpar;
  return { brs, R, S1, S2, Req, tau, Leq:tau*Req };
}

// regime permanente CC a tensão V (para fichas e testes): correntes, FMM, Φ e B
export function regimeCC(M, ligacao, V, Tc = { A:M.cfg.prem.Tmed, B:M.cfg.prem.Tmed }){
  const el = eletrico(M, ligacao, Tc), i = el.R.map(R => V/R);
  const FMM = el.brs.reduce((s, b, j) => s + b.n*i[j], 0), Phi = FMM/M.Rpar;
  return { ...el, i, Itot:i.reduce((s, x) => s + x, 0), FMM, Phi, B:Phi/M.Aef, Bcore:Phi/M.Afe };
}

// condutância de folha e profundidade de penetração (disco de aço: pelicular pesa)
export function sheet(M, w, Td, fB){
  const m = M.mat, sg = m.sigma/(1 + m.alpha*(Td - 20));
  const we = Math.hypot(M.kw*Math.abs(w)*M.r, 2*Math.PI*fB);
  const delta = we > 0 ? Math.sqrt(2/(we*MU0*m.mur*sg)) : Infinity;
  const dEff = Number.isFinite(delta) ? 2*delta*Math.tanh(M.d/(2*delta)) : M.d, c = m.coat;
  return { G:sg*dEff + (c ? 2*c.sigma/(1 + c.alpha*(Td - 20))*c.t : 0), delta, dEff };
}
// amortecimento de Foucault cb (T = cb·ω) para <B²> = b2
export function eddy(M, w, b2, Td, fB){
  const sh = sheet(M, w, Td, fB), wc = 2*M.TH/(MU0*sh.G*M.r), s = w/wc;
  return { ...sh, wc, cb:M.KT*b2*2/(wc*(1 + s*s)) };
}
export const torque = (M, w, b2, bn, Td, fB) => eddy(M, w, b2, Td, fB).cb*Math.abs(w) + (M.mat.ferro && w !== 0 ? HYST.eta*bn*2*M.aE*M.r*M.d : 0);
// ω do pico de torque (s = 1) com ω_c(ω) variando pelo pelicular
export function wPico(M, Td, fB){
  let lo = 1e-3, hi = 1e6;
  for (let i = 0; i < 80; i++){ const m = Math.sqrt(lo*hi); if (m < eddy(M, m, 1, Td, fB).wc) lo = m; else hi = m; }
  return Math.sqrt(lo*hi);
}

function hConv(w, dT, Rd){   // disco girante laminar (Cobb & Saunders) ⊕ placa vertical natural (Churchill–Usagi)
  const hr = 0.36*AIR.k*Math.sqrt(Math.abs(w)/AIR.nu), hn = 1.42*Math.sqrt(Math.sqrt(Math.max(0, dT)/(2*Rd)));
  return Math.cbrt(hn**3 + hr**3);
}

// ---------------------------------------------------------------- estado e passo
export const ctlPadrao = () => ({ on:false, fonte:PADRAO.fonte, V:PADRAO.V, I:PADRAO.I, Vca:PADRAO.Vca, f:PADRAO.f, Vmax:PADRAO.Vmax,
  ligacao:PADRAO.ligacao, motorOn:true, Vm:MOTOR.Vn*0.5, Tamb:PADRAO.Tamb, warp:1, tauReg:1e-3 });

export function novoEstado(M, Tamb = PADRAO.Tamb){
  return { t:0, Phi:0, w:0, V:0, i:[0], iTot:0, iA:0, iB:0, iArms:0, iBrms:0, Tc:{ A:Tamb, B:Tamb }, Td:Tamb,
    PjA:0, PjB:0, B:0, Bcore:0, Brms:0, FMM:0, Te:0, Th:0, Tm:0, Pb:0, Pm:0, wc:0, delta:Infinity, G:0, tau:0, Leq:0, Req:0,
    JA:0, JB:0, Fax:0, Im:0, Pel:0, _ph:0 };
}

export function step(M, s, c, dt){
  const n = Math.max(1, Math.ceil(dt/H_SUB - 1e-9)), h = dt/n, ac = c.fonte === 'CA';
  const el = eletrico(M, c.ligacao, s.Tc), brs = el.brs, R = el.R, tau = el.tau;
  const ePh = Math.exp(-h/tau);
  let b2 = 0, bn = 0, eA = 0, eB = 0, qA = 0, qB = 0, V = 0, i = brs.map(() => 0);
  for (let j = 0; j < n; j++){
    s._ph = (s._ph + 2*Math.PI*c.f*h) % (2*Math.PI);
    const Itot0 = s.iTot;
    if (!c.on) V = 0;                                  // desligada: roda-livre (diodo) → descarga com τ
    else if (ac) V = Math.SQRT2*c.Vca*Math.sin(s._ph);
    else if (c.fonte === 'I') V = Math.max(-c.Vmax, Math.min(c.Vmax, el.Req*c.I + el.Leq*(c.I - Itot0)/c.tauReg));
    else V = c.V;
    const Pinf = V*el.S1/M.Rpar;
    s.Phi = Pinf + (s.Phi - Pinf)*ePh;
    const dPhi = (V*el.S1 - M.Rpar*s.Phi)/el.S2;  // dΦ/dt no FIM do subpasso (corrente instantânea, sem atraso de h/2)
    i = brs.map((b, k) => (V - b.n*dPhi)/R[k]);   // desligada (V = 0): Φ decai sem cruzar zero → a corrente de roda-livre não inverte
    s.iTot = i.reduce((a, x) => a + x, 0);
    const iAk = brs.findIndex(b => b.k.includes('A')), iBk = brs.findIndex(b => b.k.includes('B'));
    const ia = iAk >= 0 ? i[iAk] : 0, ib = iBk >= 0 ? i[iBk] : 0;
    qA += ia*ia; qB += ib*ib;
    eA += ia*ia*rAt(M.cfg.slots.A.R, s.Tc.A, M.cfg.prem); eB += ib*ib*rAt(M.cfg.slots.B.R, s.Tc.B, M.cfg.prem);
    const B = s.Phi/M.Aef; b2 += B*B; bn += Math.abs(B)**HYST.n;
    s.iA = ia; s.iB = ib;
    if (s.trace) s.trace.push(V, s.iTot, B);         // osciloscópio elétrico (opcional): 1 amostra por subpasso de h
  }
  b2 /= n; bn /= n;
  s.V = V; s.i = i; s.t += dt;
  s.PjA = eA/n; s.PjB = eB/n; s.iArms = Math.sqrt(qA/n); s.iBrms = Math.sqrt(qB/n);
  s.B = s.Phi/M.Aef; s.Bcore = s.Phi/M.Afe; s.Brms = Math.sqrt(b2);
  s.FMM = s.Phi*M.Rpar; s.tau = tau; s.Leq = el.Leq; s.Req = el.Req;
  s.JA = s.iArms/M.fA.A; s.JB = s.iBrms/M.fB.A;
  // ---- mecânica: J·ω' = T_motor − T_Foucault − (histerese + atrito) ----
  const fB = ac ? c.f : 0, ed = eddy(M, s.w, b2, s.Td, fB);
  const Fm = c.motorOn ? M.kM*c.Vm/M.Ra : 0, cm = (c.motorOn ? M.kM*M.kM/M.Ra : 0) + M.bv;   // b·ω viscoso vale com o motor desligado
  const lam = (ed.cb + cm)/M.Jtot, wInf = lam > 0 ? Fm/(ed.cb + cm) : 0, w = s.w;
  const w1 = lam*dt > 1e-12 ? wInf + (w - wInf)*Math.exp(-lam*dt) : w + dt*Fm/M.Jtot;
  const Th = M.mat.ferro ? HYST.eta*bn*2*M.aE*M.r*M.d : 0;
  const fr = (M.Tf*Math.tanh(Math.abs(w)/3) + Th)/M.Jtot*dt;   // Coulomb (suavizado como no motorModel): nunca inverte o sentido
  s.w = Math.sign(w1)*Math.max(0, Math.abs(w1) - fr);
  s.Te = ed.cb*s.w; s.Th = s.w !== 0 ? Th : 0;
  s.Im = c.motorOn ? (c.Vm - M.kM*s.w)/M.Ra : 0; s.Tm = M.kM*s.Im; s.Pel = c.motorOn ? c.Vm*s.Im : 0;   // motor: corrente, torque eletromagnético, potência da fonte
  s.wc = ed.wc; s.delta = ed.delta; s.G = ed.G;
  s.Pb = s.Te*s.w + s.Th*Math.abs(s.w); s.Pm = s.Tm*s.w;
  s.Fax = M.mat.ferro ? b2*M.Aef/(2*MU0) : 0;
  // ---- térmico (warp acelera só o térmico) ----
  const dtT = dt*c.warp, Rth = M.cfg.prem.Rth;
  s.Tc.A += (s.PjA - (s.Tc.A - c.Tamb)/Rth)/M.Ccoil.A*dtT;
  s.Tc.B += (s.PjB - (s.Tc.B - c.Tamb)/Rth)/M.Ccoil.B*dtT;
  const Tk = s.Td + 273.15, Ta = c.Tamb + 273.15;
  const hT = hConv(s.w, s.Td - c.Tamb, M.Rd) + M.mat.eps*SB*(Tk*Tk + Ta*Ta)*(Tk + Ta);
  s.Td += (s.Pb - hT*M.Adisc*(s.Td - c.Tamb))/M.Cdisc*dtT;
  return s;
}
