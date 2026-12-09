// Geometria única (mm) compartilhada entre o modelo 3D e todos os desenhos 2D.
// Eixo do motor = X. x=0 face traseira da carcaça, x=108 face frontal, x=153 ponta do eixo.

export type MatKind = "steel" | "copper" | "magnet" | "bronze" | "carbon" | "plastic" | "silver";

export type SecShape =
  | { k: "rect"; x0: number; x1: number; r0: number; r1: number }
  | { k: "ellipse"; cx: number; cy: number; rx: number; ry: number }
  | { k: "circle"; cx: number; cy: number; r: number };

export interface SecItem {
  id: number;
  mat: MatKind;
  shape: SecShape;
  mirror?: boolean; // default true (simétrico em relação ao eixo)
  rebat?: boolean; // rebatido (fora do plano de corte)
  axisym?: boolean; // gera sólido de revolução no 3D
}

const R = (id: number, mat: MatKind, x0: number, x1: number, r0: number, r1: number, extra: Partial<SecItem> = {}): SecItem => ({
  id,
  mat,
  shape: { k: "rect", x0, x1, r0, r1 },
  ...extra,
});

export const G = {
  canRo: 37.5,
  canRi: 36,
  canL: 108,
  wallX: 106.5,
  cupX: 98,
  cupRi: 11,
  cupRo: 13,
  holeR: 7,
  shaftR: 4,
  shaftX0: 3,
  shaftX1: 153,
  magX0: 26,
  magX1: 84,
  magRi: 31,
  magRo: 36,
  magHalf: 60,
  coreX0: 30,
  coreX1: 80,
  coreR: 30,
  slotR: 19,
  slots: 12,
  slotHalf: 5,
  commX0: 11,
  commX1: 27,
  commR: 10,
  brX0: 14,
  brX1: 26,
  brR0: 10,
  brR1: 22,
  brT: 5,
  earX0: 95.5,
  earX1: 98,
  earR0: 33,
  earR1: 50,
  earHalf: 9,
  holeEarR: 43,
  holeEarD: 5.5,
  pcd: 86,
  bearX0: 99.5,
  bearX1: 106.5,
  tampaX1: 8,
  tampaR: 35.5,
};

export const SECTION: SecItem[] = [
  // 1 carcaça
  R(1, "steel", 0, 108, 36, 37.5, { axisym: true }),
  R(1, "steel", 106.5, 108, 7, 36, { axisym: true }),
  R(1, "steel", 98, 106.5, 11, 13, { axisym: true }),
  // 2 ímãs (N em cima, S embaixo)
  R(2, "magnet", 26, 84, 31, 36),
  // 4 eixo
  R(4, "steel", 3, 153, 0, 4, { axisym: true }),
  // 5 pacote do rotor / 6 enrolamento
  R(5, "steel", 30, 80, 4, 19),
  R(6, "copper", 30, 80, 19, 30),
  { id: 6, mat: "copper", shape: { k: "ellipse", cx: 28.5, cy: 24.5, rx: 3, ry: 5.5 } },
  { id: 6, mat: "copper", shape: { k: "ellipse", cx: 81.5, cy: 24.5, rx: 3, ry: 5.5 } },
  // 7 comutador
  R(7, "plastic", 9, 27, 4, 8),
  R(7, "copper", 11, 27, 8, 10),
  // 8 rolamento 608-2Z
  R(8, "silver", 99.5, 106.5, 9.2, 11, { axisym: true }),
  R(8, "silver", 99.5, 106.5, 4, 6.2, { axisym: true }),
  R(8, "steel", 99.5, 100, 6.2, 9.2, { axisym: true }),
  R(8, "steel", 106, 106.5, 6.2, 9.2, { axisym: true }),
  { id: 8, mat: "silver", shape: { k: "circle", cx: 103, cy: 7.7, r: 1.4 } },
  // 9 bucha traseira
  R(9, "bronze", 1, 9, 4, 7, { axisym: true }),
  // 10 tampa traseira
  R(10, "plastic", 0, 8, 7, 35.5, { axisym: true }),
  // 11 escovas (rebatidas)
  R(11, "carbon", 14, 26, 10, 22, { rebat: true }),
  // 13 abas (apenas a aba superior é cortada)
  R(13, "steel", 95.5, 98, 37.5, 40.25, { mirror: false }),
  R(13, "steel", 95.5, 98, 45.75, 50, { mirror: false }),
  // 14 prisioneiro + porca
  R(14, "steel", 90, 106, 40.5, 45.5, { mirror: false }),
  R(14, "steel", 98, 102, 39, 47, { mirror: false }),
  // 15 arruela + anel E
  R(15, "steel", 108, 108.8, 4, 8, { axisym: true }),
  R(15, "steel", 108.8, 109.5, 3, 5.5, { axisym: true }),
];

export interface Part {
  id: number;
  name: string;
  qty: number;
  material: string;
  spec: string;
  step: number;
  offset: number; // deslocamento (mm) na vista explodida
  note?: string;
  color: string;
}

export const PARTS: Part[] = [
  { id: 1, name: "Carcaça (copo de aço)", qty: 1, material: "Aço SAE 1010 estampado", spec: "Ø75 × 108 mm, parede 1,5 mm", step: 1, offset: 0, color: "#aab0b8", note: "Fecha o circuito magnético (jugo do estator) e aloja o rolamento frontal." },
  { id: 2, name: "Ímã permanente (arco)", qty: 2, material: "Ferrite sinterizado Y30", spec: "Ø62/Ø72 × 58 mm, arco 120°", step: 2, offset: -95, color: "#475569", note: "Cria o campo do estator (2 polos, N/S). Magnetização radial." },
  { id: 3, name: "Grampo de retenção do ímã", qty: 2, material: "Aço mola 0,8 mm", spec: "56 × 12 × 0,8 mm", step: 2, offset: -95, color: "#94a3b8", note: "Fica na zona neutra (a 90° dos polos); mantém os ímãs colados e centrados." },
  { id: 4, name: "Eixo", qty: 1, material: "Aço SAE 1045 retificado", spec: "Ø8 h6 × 150 mm (45 mm livres)", step: 4, offset: -200, color: "#9ca3af", note: "Ponta com chato de 7,0 mm × 18 mm para fixar a ventoinha." },
  { id: 5, name: "Pacote do rotor", qty: 1, material: "Aço-silício M-19, 0,5 mm", spec: "Ø60 × 50 mm, 12 ranhuras", step: 4, offset: -200, color: "#6b7480", note: "Armadura laminada (reduz perdas por correntes parasitas)." },
  { id: 6, name: "Enrolamento da armadura", qty: 1, material: "Fio de cobre esmaltado cl. B", spec: "Ø0,8 mm, ~18 espiras/bobina", step: 4, offset: -200, color: "#c8742f", note: "Resistência a frio 0,35–0,75 Ω. Ligado às delgas do comutador." },
  { id: 7, name: "Comutador", qty: 1, material: "Cobre + fenólico", spec: "Ø20 × 16 mm, 12 delgas", step: 4, offset: -200, color: "#d98a3d", note: "Inverte a corrente nas bobinas a cada passagem pela zona neutra." },
  { id: 8, name: "Rolamento 608-2Z", qty: 1, material: "Aço cromo 52100", spec: "8 × 22 × 7 mm, blindado", step: 3, offset: 55, color: "#d5dae0", note: "Suporte lado do eixo. Ajuste: eixo k5, alojamento H7." },
  { id: 9, name: "Bucha traseira sinterizada", qty: 1, material: "Bronze SAE 841 autolubrificante", spec: "Ø14 × Ø8 H7 × 8 mm", step: 6, offset: -330, color: "#b88a4a", note: "Apoio lado do comutador." },
  { id: 10, name: "Tampa traseira / porta-escovas", qty: 1, material: "Fenólico (baquelite)", spec: "Ø71 × 8 mm", step: 6, offset: -290, color: "#3d3d44", note: "Fecha a carcaça (borda rebitada) e guia as escovas." },
  { id: 11, name: "Escova de carvão + mola", qty: 2, material: "Carbono-grafite", spec: "5 × 12 × 12 mm", step: 6, offset: -255, color: "#1f2937", note: "Conduzem corrente ao comutador; a 180° entre si, na zona neutra." },
  { id: 12, name: "Terminal faston 6,3 mm", qty: 2, material: "Latão estanhado", spec: "6,3 × 0,8 mm", step: 7, offset: -370, color: "#c9a24a", note: "T1 (+) vermelho e T2 (−) preto." },
  { id: 13, name: "Abas de fixação", qty: 3, material: "Chapa de aço 2,5 mm", spec: "3 × 120°, furo Ø5,5 em PCD Ø86", step: 1, offset: 0, color: "#aab0b8", note: "Soldadas à carcaça a 10 mm da face frontal." },
  { id: 14, name: "Prisioneiro M5 × 16 + porca", qty: 3, material: "Aço zincado 8.8", spec: "M5 × 16, porca sextavada M5", step: 8, offset: 60, color: "#d1d5db", note: "Fixação do motor ao suporte/bancada." },
  { id: 15, name: "Arruela + anel E (DIN 6799-6)", qty: 1, material: "Aço mola", spec: "Ø8,2/Ø16 × 0,8 + anel E-6", step: 5, offset: 90, color: "#cbd5e1", note: "Retém axialmente o rotor." },
  { id: 16, name: "Ventoinha (acessório)", qty: 1, material: "Polipropileno + fibra", spec: "5 pás, Ø180, cubo Ø32", step: 9, offset: 150, color: "#334155", note: "Carga aerodinâmica típica (torque ∝ ω²)." },
];

export const STEPS = [
  { n: 1, title: "Carcaça com abas", ids: [1, 13], text: "Posicionar a carcaça estampada com as 3 abas soldadas." },
  { n: 2, title: "Ímãs + grampos", ids: [2, 3], text: "Colar os 2 ímãs de ferrite e travar com os grampos na zona neutra." },
  { n: 3, title: "Rolamento frontal", ids: [8], text: "Prensar o rolamento 608-2Z no alojamento (ajuste H7)." },
  { n: 4, title: "Subconjunto do rotor", ids: [4, 5, 6, 7], text: "Prensar pacote e comutador no eixo, bobinar e inserir pela traseira." },
  { n: 5, title: "Arruela + anel E", ids: [15], text: "Montar arruela de encosto e anel E no eixo frontal." },
  { n: 6, title: "Tampa traseira", ids: [9, 10, 11], text: "Montar bucha e escovas na tampa e fechá-la sobre a carcaça." },
  { n: 7, title: "Terminais", ids: [12], text: "Fixar os terminais faston T1 (+) e T2 (−)." },
  { n: 8, title: "Prisioneiros", ids: [14], text: "Rosquear/fixar os 3 prisioneiros M5 nas abas." },
  { n: 9, title: "Ventoinha (opcional)", ids: [16], text: "Montar a ventoinha na ponta do eixo (chato de 7 mm)." },
];

// ---------- helpers polares (ângulo medido a partir do topo, sentido horário) ----------
export const rad = (d: number) => (d * Math.PI) / 180;
export const pt = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))];

export function sectorPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const [x1, y1] = pt(cx, cy, r1, a0);
  const [x2, y2] = pt(cx, cy, r1, a1);
  const [x3, y3] = pt(cx, cy, r0, a1);
  const [x4, y4] = pt(cx, cy, r0, a0);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${x1.toFixed(3)},${y1.toFixed(3)} A${r1},${r1} 0 ${large} 1 ${x2.toFixed(3)},${y2.toFixed(3)} L${x3.toFixed(3)},${y3.toFixed(3)} A${r0},${r0} 0 ${large} 0 ${x4.toFixed(3)},${y4.toFixed(3)} Z`;
}

// contorno da lâmina do rotor (dentes + ranhuras)
export function rotorOutline(cx: number, cy: number, R: number, Rs: number, n: number, halfDeg: number, rot = 0) {
  const pitch = 360 / n;
  const pts: string[] = [];
  const push = (p: [number, number]) => pts.push(`${p[0].toFixed(3)},${p[1].toFixed(3)}`);
  for (let i = 0; i < n; i++) {
    const c = rot + i * pitch;
    const a0 = c + halfDeg;
    const a1 = c + pitch - halfDeg;
    const steps = 5;
    for (let k = 0; k <= steps; k++) push(pt(cx, cy, R, a0 + ((a1 - a0) * k) / steps));
    push(pt(cx, cy, Rs, a1));
    push(pt(cx, cy, Rs, c + pitch + halfDeg));
  }
  return "M" + pts.join(" L") + " Z";
}

export function slotPath(cx: number, cy: number, R: number, Rs: number, a: number, halfDeg: number) {
  return sectorPath(cx, cy, Rs + 0.4, R - 1.0, a - halfDeg + 0.6, a + halfDeg - 0.6);
}

// ---------------------------------------------------------------------------
// Bancada de ensaio (conforme a foto da montagem real): o motor fica num berço
// impresso em 3D, o eixo é prolongado por luva + eixo de extensão apoiado num
// mancal auxiliar, e aciona um disco de trabalho Ø300 por meio de um cubo.
// Cotas estimadas pela foto usando a carcaça Ø75 como referência de escala.
// Mesmo sistema de coordenadas do motor (x ao longo do eixo, y = 0 no eixo).
// ---------------------------------------------------------------------------
export const BENCH = {
  axisH: 160, // altura do eixo em relação à bancada
  cradle: { x0: 60, x1: 95, footHalf: 58, topHalf: 46 },
  tower: { x0: 190, x1: 215, half: 30, footHalf: 42 },
  coupling: { x0: 133, x1: 173, r: 10 },
  ext: { x0: 153, x1: 272 },
  hub: { x0: 226, x1: 252, r: 22, flangeR: 35, flangeT: 5 },
  disc: { x0: 252, x1: 267, r: 150 },
  guard: { x0: 285, x1: 297, half: 70, top: 30 },
};

export interface BenchPart {
  id: number;
  name: string;
  qty: number;
  material: string;
  spec: string;
}

// itens numerados em sequência à lista do motor (1–16)
export const BENCH_PARTS: BenchPart[] = [
  { id: 17, name: "Berço do motor", qty: 1, material: "PETG impresso 3D", spec: "sela R38,2 · camada 0,2 · 4 paredes · 40 % gyroid" },
  { id: 18, name: "Mancal auxiliar (torre)", qty: 1, material: "PETG + rolamento 608-2Z", spec: "alojamento Ø22 H7 · eixo a 160 da base" },
  { id: 19, name: "Luva de acoplamento rígida", qty: 1, material: "Aço SAE 1020", spec: "Ø20 × 40 · furo Ø8 H7 · 2 × M4 s/ cabeça" },
  { id: 20, name: "Eixo de extensão", qty: 1, material: "Aço SAE 1045", spec: "Ø8 h6 × 119 · ponta roscada M8" },
  { id: 21, name: "Cubo do disco", qty: 1, material: "PLA impresso 3D", spec: "Ø44 × 26 · flange Ø70 · 4 × M4" },
  { id: 22, name: "Disco de trabalho", qty: 1, material: "MDF / madeira", spec: "Ø300 × 15 · m ≈ 0,74 kg · J ≈ 8,35×10⁻³ kg·m²" },
  { id: 23, name: "Anteparo do disco", qty: 1, material: "PETG impresso 3D", spec: "140 × 190 × 12" },
  { id: 24, name: "Parafuso + arruela de base", qty: 6, material: "Aço zincado", spec: "M6 × 20 · fixação dos suportes na bancada" },
];
