// =====================================================================================================================
// Ficha da bobina — porte fiel das fórmulas de Bobina_*_AWG20_Unificado.xlsx (aba Resumo_e_Calculos).
// Entrada: medidas da bobina (L, R, P_méd, b, AWG) + premissas. Saída: os mesmos números da planilha (SI + unidades da planilha).
// Puro (sem DOM): usado pela página e pelos testes (tests/proto.test.mjs compara com as 3 planilhas).
// =====================================================================================================================
import { PREMISSAS } from './params.js';

export const MU0 = 4e-7*Math.PI;
// ASTM B258: d = 0,127 · 92^((36 − AWG)/39)  (mm)
export const awgDiam = awg => 0.127*92**((36 - awg)/39);

// R(T) a partir da R medida a T_med:  R(T) = R_med · [1 + α(T − 20)] / [1 + α(T_med − 20)]
export const rAt = (Rmed, T, P = PREMISSAS) => Rmed*(1 + P.alpha20*(T - 20))/(1 + P.alpha20*(P.Tmed - 20));

// Regime térmico pela densidade de corrente (mesmos limiares da aba Corrente_CC_e_Termico, coluna L)
export function regime(J){
  if (J <= 2.5) return { txt:'Contínuo 24/7 (frio)', nivel:0 };
  if (J <= 3.5) return { txt:'Contínuo seguro (natural)', nivel:1 };
  if (J <= 6)   return { txt:'Moderado (exige ventilação)', nivel:2 };
  if (J <= 10)  return { txt:'Intermitente / ciclo curto', nivel:3 };
  return { txt:'Apenas pulso (risco térmico)', nivel:4 };
}

// Ficha completa. bob = { L (H), R (Ω), Pmed (mm), b (mm), awg }. P = premissas (PREMISSAS por padrão).
export function ficha(bob, P = PREMISSAS){
  const L = bob.L, R = bob.R, Pm = bob.Pmed, b = bob.b;
  // ---- 2. fio, espiras e geometria do enrolamento ----
  const dNu = awgDiam(bob.awg), A = Math.PI*(dNu/2)**2;                 // mm, mm²
  const rhoT = P.rho20*(1 + P.alpha20*(P.Tmed - 20));                   // Ω·m a T_med
  const r20 = P.rho20/(A*1e-6)*1000, rT = rhoT/(A*1e-6)*1000;           // Ω/km
  const ell = R/(rT/1000);                                              // m de fio
  const N = ell/(Pm/1000), N20 = R/(r20/1000)/(Pm/1000);
  const Vcu = A*ell, mCu = P.dCu*Vcu;                                   // cm³, g  (mm²·m = cm³)
  const NcamId = Math.floor(b/P.dEsm), Ncam = Math.floor(b/P.dEsm*P.kCam);
  const nCam = N/Ncam, nCamInt = Math.ceil(nCam), c = nCamInt*P.dEsm;   // camadas, espessura radial (mm)
  const Pint = Pm - Math.PI*c, Pext = Pm + Math.PI*c;
  // ---- 3. elétrico ----
  const tau = L/R, fc = R/(2*Math.PI*L), fcCarga = (R + P.Rcarga)/(2*Math.PI*L);
  const delta10k = Math.sqrt(rhoT/(Math.PI*1e4*MU0))*1000;              // mm
  const XL = 2*Math.PI*P.fop*L, Z = Math.hypot(R, XL);
  const Rq = rAt(R, P.Top, P);
  const Inom = P.Jproj*A;
  const Pfrio = Inom*Inom*R, Pq = Inom*Inom*Rq;
  const I12 = P.Vref/R;
  // ---- magnético (núcleo aberto: B médio na seção do pacote pela L medida) ----
  const Afe = P.aNuc*P.eNuc*P.kEmp*1e-6;                                // m²
  const rm = Pm/(2*Math.PI);                                            // raio médio equivalente (mm)
  const Lar = 0.0315*rm*rm*N*N/(6*rm + 9*b + 10*c)/1000*1e-3;           // H (Wheeler multicamada, fórmula da planilha)
  const lc = P.lc/1000;
  const Bcc = L*Inom/(N*Afe);
  return {
    dNu, A, rhoT, r20, rT, ell, N, Nint:Math.round(N), N20, Vcu, mCu, mEsm:mCu*1.025,
    NcamId, Ncam, nCam, nCamInt, c, Pint, Pext, ID:Pint/Math.PI, Dm:Pm/Math.PI, OD:Pext/Math.PI,
    ku:N*A/(b*c), Sext:Pext*b/100,                                      // -, cm²
    tau, tau5:5*tau, fc, fcCarga, delta10k,
    XL, Z, phi:Math.atan2(XL, R)*180/Math.PI, Q:XL/R, FP:R/Z,
    Rq, dRq:Rq/R - 1, Inom, Pfrio, Pq, Vcc:Inom*Rq, Vca:Inom*Math.hypot(Rq, XL), dT:Pq*P.Rth,
    I12, P12:P.Vref*I12, J12:I12/A,
    FMMnom:N*Inom, FMM12:N*I12, E:0.5*L*Inom*Inom, lambda:L*Inom,
    AL:L/(N*N), Rm:N*N/L, Lar, ganho:L/Lar,
    Afe, muEff:L*lc/(MU0*N*N*Afe), lgEq:MU0*N*N*Afe/L,
    Bcc, Bca:Bcc*Math.SQRT2, Isat:P.Bmax*N*Afe/L, VmaxCA:4.44*P.fop*N*P.Bmax*Afe,
    Lfech:MU0*P.murFe*N*N*Afe/lc, IsatFech:P.Bmax*lc/(MU0*P.murFe*N),
  };
}

// Ponto de operação CC de UMA bobina a uma corrente I e temperatura T (tabela A da aba Corrente_CC_e_Termico)
// (a planilha estima ΔT com a perda A QUENTE, em T_op: ΔT = I²·R(T_op)·R_th)
export function operacao(bob, I, P = PREMISSAS){
  const f = ficha(bob, P), J = I/f.A, Pq = I*I*f.Rq;
  return { I, J, Pfrio:I*I*bob.R, Pq, Vq:I*f.Rq, FMM:f.N*I, E:0.5*bob.L*I*I, B:bob.L*I/(f.N*f.Afe), dT:Pq*P.Rth, regime:regime(J) };
}
