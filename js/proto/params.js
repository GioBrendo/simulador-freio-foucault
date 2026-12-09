// =====================================================================================================================
// PROTÓTIPO REAL — fonte ÚNICA de parâmetros (mm, Ω, H, °C). Tudo o que a física (brake.js) e o 3D (model3d.js) usam sai daqui.
//
// Origem de cada número:
//   [planilha]  Bobina_11.34mH / 11.76mH / 12mH_AWG20_Unificado.xlsx (aba Resumo_e_Calculos, entradas C6–C30)
//   [motor]     motor/aren/projeto/src/lib (geometry.ts + motorModel.ts): motor CC 12 V Ø75 × 108 e bancada
//
// Como ajustar quando chegarem as medidas: edite os valores abaixo (ou use o painel GEOMETRIA na página) e mude
// `pendente` para false. Nenhuma outra parte do código guarda medidas próprias.
// =====================================================================================================================

// ---- Premissas comuns às 3 planilhas (iguais nos 3 arquivos) ----
export const PREMISSAS = {
  rho20: 1.7241e-8,   // Ω·m      resistividade do cobre a 20 °C (IEC 60028, 100 % IACS)
  alpha20: 0.00393,   // 1/°C     coeficiente de temperatura do cobre a 20 °C
  dCu: 8.89,          // g/cm³    densidade do cobre recozido
  Tmed: 25,           // °C       temperatura do cobre ao medir R
  Top: 75,            // °C       temperatura de operação (regime quente)
  Jproj: 3,           // A/mm²    densidade de corrente contínua de projeto (convecção natural)
  Rth: 5.5,           // °C/W     resistência térmica bobina → ambiente (com núcleo metálico)
  Vref: 12,           // V        tensão CC de referência
  fop: 60,            // Hz       frequência de referência (rede)
  Rcarga: 8,          // Ω        carga em série p/ f_c do filtro RL (só ficha)
  dEsm: 0.865,        // mm       diâmetro externo com esmalte (AWG 20, NEMA MW 1000)
  kCam: 0.92,         // -        acomodação axial por camada
  aNuc: 35,           // mm       largura do pacote de lâminas            [planilha: premissa — medir com paquímetro]
  eNuc: 42,           // mm       espessura do empilhamento de lâminas    [planilha: premissa — medir]
  kEmp: 0.95,         // -        fator de empilhamento das lâminas
  lc: 280,            // mm       caminho magnético médio SE o núcleo fosse fechado (só ficha: L_fechado)
  Bmax: 1.5,          // T        indução máx. linear do aço-Si GNO
  murFe: 3000,        // -        μr do aço-Si laminado
};

// ---- Bobinas medidas (entradas azuis das planilhas). O resto (N, ℓ, camadas, τ, …) é CALCULADO em coil.js ----
// acabamento: 'cobre' = enrolamento exposto com esmalte; 'fita' = coberto por fita de papel (aparência real)
export const BOBINAS = {
  A:   { id:'A',   nome:'Bobina A · 11,34 mH', L:11.34e-3, R:2.7, Pmed:190, b:67.6, awg:20, acabamento:'cobre', real:true,
         nota:'cobre esmaltado exposto · etiqueta "L = 11,34 mH · N = 418e · r = 2,7 Ω · Inom = 1,55 A"' },
  B:   { id:'B',   nome:'Bobina B · 11,76 mH', L:11.76e-3, R:2.4, Pmed:190, b:67.6, awg:20, acabamento:'fita', real:true,
         nota:'enrolamento coberto com fita de papel · etiqueta "L = 11,76 mH · N = 372e · r = 2,4 Ω · Inom = 1,55 A"' },
  P12: { id:'P12', nome:'Projeto · 12 mH',     L:12.00e-3, R:2.8, Pmed:190, b:67.6, awg:20, acabamento:'cobre', real:false,
         nota:'bobina de referência da planilha unificada (τ ≈ 4,29 ms · FMM ≈ 674 A·esp em I_nom)' },
};

// ---- Geometria do conjunto (mm). Posição: eixo do motor = eixo z; o disco gira no plano xy. ----
export const GEOM = {
  disco:   { D:280, t:3.0, mat:'Fe', pendente:false },    // disco de aço Ø280 × 3
  polo:    { r:100, ang:-31, gap:3.0, pendente:false },   // centro do núcleo a r do eixo, ângulo no plano do disco (0° = horizontal, − = abaixo do eixo); entreferro POR LADO
  nucleo:  { a:PREMISSAS.aNuc, e:PREMISSAS.eNuc, tLam:0.5, kEmp:PREMISSAS.kEmp, saliencia:0, pendente:false },   // pacote reto (barra I) de lâminas; tLam: espessura da lâmina
  carretel:{ aba:95, abaT:4, raio:6, parede:2, janela:67.6, cor:0x111214, pendente:false },  // carretel impresso preto; janela b = 67,6 mm [planilha]
  base:    { w:100, d:84, encaixe:10, pendente:false },    // bloco impresso preto sob cada carretel; altura DERIVADA da posição do polo
  // ---- [motor] motor/aren/projeto/src/lib/geometry.ts (G e BENCH): cotas do motor e da bancada; z = 0 no plano médio do disco ----
  // conversão: x_bancada (0 = traseira da carcaça) → z = x − 252 − t/2 (o cubo encosta no disco pelo lado do motor)
  eixo:    { d:8, altura:160, rosca:1.25, pendente:false },              // eixo de extensão Ø8 h6, ponta M8 · eixo a 160 mm da bancada
  cubo:    { D:44, t:26, flD:70, flT:5, parafusos:4, pendente:false },    // cubo PLA Ø44 × 26 com flange Ø70 × 5 e 4 × M4
  mancal:  { z:-51, w:60, pe:84, t:25, rol:22, pendente:false },          // torre PETG (x 190–215) com rolamento 608-2Z (Ø22)
  motor:   { D:75, L:108, z:-199.5, ponta:45, abas:3, pcd:86, pendente:false },   // carcaça Ø75 × 108, eixo livre 45 mm, 3 abas a 120° (PCD 86)
  acopl:   { D:20, L:40, folga:25, pendente:false },                     // luva rígida Ø20 × 40 começando 25 mm após a face frontal
  berco:   { L:35, pe:116, topo:92, pendente:false },                    // berço PETG (x 60–95), sela R38,2
};

// ---- Motor de acionamento: CC de ímã permanente 12 V — motor/aren/projeto/src/lib/motorModel.ts (K) ----
// V = (Ra + Rs)·I + L·dI/dt + k·ω  ·  J·ω' = k·I − T_c·tanh(ω/3) − b·ω − T_freio. (L/R ≈ 1,2 ms ≪ mecânica: corrente quase-estática aqui)
export const MOTOR = { Vn:12, k:0.0372, Ra:0.4, Rs:0.02, L:0.5e-3, J:2.5e-4, tc:0.02, b:1.8e-4, pendente:false };

// ---- Ligação e fonte padrão ----
export const PADRAO = {
  ligacao: 'serie',      // 'serie' | 'paralelo' | 'A' | 'B'
  pares: ['A', 'B'],     // bobinas montadas: lado traseiro (+z) e dianteiro (−z, lado do motor)
  fonte: 'V',            // 'V' = CC tensão · 'I' = CC corrente regulada · 'CA' = senoidal (Vrms, f)
  V: 6, I: 1.55, Vca: 6, f: 60, Vmax: 30,   // Vmax: complacência da fonte de corrente
  Tamb: 25,
  Lserie: null,          // H — L medida das 2 bobinas EM SÉRIE já montadas (opcional): calibra o circuito magnético do par
};

// Lista de campos ainda provisórios (para o painel e o README)
export function pendencias(){
  const out = Object.entries(GEOM).filter(([, v]) => v.pendente).map(([k]) => k);
  if (MOTOR.pendente) out.push('motor (elétrico)');
  return out;
}
