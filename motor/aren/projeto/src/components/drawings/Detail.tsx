import { useState, type ReactNode } from "react";
import { G, SECTION, rotorOutline, sectorPath, pt } from "../../lib/geometry";
import { CL, DatumTri, DrawingFrame, GDT, HDim, INK, Leader, Line, Sheet, Table, Txt, VDim, View, useS } from "./svgKit";
import { SecShape } from "./partGraphics";
import { cn } from "../../utils/cn";

type Row = string[];
const cols = [
  { w: 52, label: "CARACTERÍSTICA" },
  { w: 28, label: "NOMINAL" },
  { w: 40, label: "TOLERÂNCIA" },
  { w: 36, label: "AJUSTE / NORMA" },
  { w: 14, label: "Ra µm" },
  { w: 220, label: "FUNÇÃO / OBSERVAÇÃO" },
];

function Outline({ d, fill = "#f8fafc", w = 0.5 }: { d: string; fill?: string; w?: number }) {
  const s = useS();
  return <path d={d} fill={fill} stroke={INK} strokeWidth={w / s} strokeLinejoin="round" />;
}

/* ---------------- 1. EIXO ---------------- */
function Shaft() {
  const top = `M0,-3.5 L0.5,-4 L105.8,-4 L105.8,-3 L106.5,-3 L106.5,-4 L131,-4 L132,-3 L149.5,-3 L150,-2.5`;
  const bot = `L150,2.5 L149.5,3 L132,3 L131,4 L106.5,4 L106.5,3 L105.8,3 L105.8,4 L0.5,4 L0,3.5 Z`;
  return (
    <View x={30} y={97} s={1.8}>
      <Outline d={top + " " + bot} />
      <rect x={27} y={-4.15} width={50} height={8.3} fill="url(#hknurl)" stroke={INK} strokeWidth={0.3 / 1.8} />
      <Line x1={8} y1={-4} x2={8} y2={4} w={0.2} />
      <Line x1={24} y1={-4} x2={24} y2={4} w={0.2} />
      <Line x1={96.5} y1={-4} x2={96.5} y2={4} w={0.2} />
      <Line x1={103.5} y1={-4} x2={103.5} y2={4} w={0.2} />
      <CL x1={-8} y1={0} x2={158} y2={0} />
      <Leader x1={4} y1={-4} x2={8} y2={-38} text="Ø8 h6 (0/−0,009) · Ra 0,8 — apoio na bucha" />
      <Leader x1={16} y1={-4} x2={22} y2={-32} text="Ø8 k6 (+0,010/+0,001) — sede do comutador" />
      <Leader x1={52} y1={-4.15} x2={56} y2={-26} text="Ø8,3 ±0,05 recartilhado — sede do pacote" />
      <Leader x1={100} y1={-4} x2={84} y2={-20} text="Ø8 k5 (+0,006/+0,001) — rolamento 608" />
      <Leader x1={106.1} y1={-3} x2={112} y2={-12} text="ranhura Ø6 h13 × 0,8 (anel E)" />
      <Leader x1={141} y1={-3} x2={140} y2={-20} text="chato 7,0 (0/−0,1) × 18" />
      <VDim y1={-3} y2={4} xl={157} f1={150} f2={150} text="7,0" tol="0/−0,1" />
      <VDim y1={-4} y2={4} xl={167} f1={150} f2={150} text="Ø8 h6" tol="0/−0,009" />
      <HDim x1={0} x2={8} yl={22} f1={4} f2={4} text="8" />
      <HDim x1={8} x2={24} yl={22} f1={4} f2={4} text="16" />
      <HDim x1={27} x2={77} yl={22} f1={4} f2={4} text="50 ±0,2" />
      <HDim x1={96.5} x2={103.5} yl={22} f1={4} f2={4} text="7" />
      <HDim x1={132} x2={150} yl={22} f1={3} f2={3} text="18" />
      <HDim x1={0} x2={105.8} yl={32} f1={4} f2={4} text="105,8" tol="±0,1" />
      <HDim x1={0} x2={132} yl={42} f1={4} f2={4} text="132" tol="±0,1" />
      <HDim x1={0} x2={150} yl={52} f1={4} f2={4} text="150" tol="±0,2" />
      <DatumTri x={4} y={4} label="A" />
      <DatumTri x={100} y={4} label="B" />
      <GDT x={38} y={8} sym="↗" val="0,02" datum="A–B" />
      <Txt x={0} y={64} size={3} fill="#4b5157" italic>Coordenada L = x − 3 (L = 0 na ponta traseira do eixo; ponta livre em L = 150).</Txt>
    </View>
  );
}

/* ---------------- 2. CARCAÇA ---------------- */
function Can() {
  return (
    <>
      <Txt x={60} y={32} size={3.4} weight={700}>CORTE LONGITUDINAL</Txt>
      <Txt x={315} y={32} size={3.4} weight={700} anchor="middle">VISTA TRASEIRA (interior)</Txt>
      <View x={60} y={110} s={1.3}>
        {SECTION.filter((i) => i.id === 1).map((it, k) => (
          <SecShape key={k} item={it} />
        ))}
        <CL x1={-10} y1={0} x2={118} y2={0} />
        <HDim x1={0} x2={108} yl={52} f1={37.5} f2={37.5} text="108" tol="±0,3" />
        <HDim x1={98} x2={106.5} yl={-50} f1={-13} f2={-13} text="8,5" />
        <VDim y1={-37.5} y2={37.5} xl={-14} f1={0} f2={0} text="Ø75" tol="±0,2" />
        <VDim y1={-36} y2={36} xl={-28} f1={0} f2={0} text="Ø72 H11" tol="(+0,19/0)" />
        <VDim y1={-7} y2={7} xl={120} f1={108} f2={108} text="Ø14" tol="(+0,1/0)" />
        <Leader x1={102} y1={-12} x2={116} y2={-30} text="Ø22 H7 (+0,021/0)" />
        <Leader x1={105} y1={-13} x2={118} y2={-42} text="Ø26 (boss)" />
        <Leader x1={70} y1={-36.8} x2={78} y2={-62} text="parede 1,5 ±0,1" anchor="start" />
        <Leader x1={1} y1={36.7} x2={-10} y2={62} text="borda p/ rebitar a tampa" anchor="start" />
      </View>
      <View x={315} y={112} s={1.6}>
        <g fill="#f8fafc" stroke={INK} strokeWidth={0.5 / 1.6}>
          <circle r={G.canRo} />
          <circle r={G.canRi} />
          <circle r={G.cupRo} />
          <circle r={G.cupRi} />
          <circle r={G.holeR} fill="#fff" />
        </g>
        <CL x1={-44} y1={0} x2={44} y2={0} />
        <CL x1={0} y1={-44} x2={0} y2={44} />
        <Leader x1={26.5} y1={-26.5} x2={42} y2={-42} text="Ø75" />
        <Leader x1={-25.4} y1={25.4} x2={-40} y2={42} text="Ø72" anchor="end" />
        <Leader x1={9} y1={9} x2={26} y2={36} text="Ø26 / Ø22" />
        <Leader x1={-4.9} y1={-4.9} x2={-24} y2={-24} text="Ø14" anchor="end" />
      </View>
    </>
  );
}

/* ---------------- 3. LÂMINA DO ROTOR ---------------- */
function Lamination() {
  return (
    <>
      <Txt x={140} y={32} size={3.4} weight={700} anchor="middle">VISTA FRONTAL (1 lâmina)</Txt>
      <Txt x={307} y={32} size={3.4} weight={700} anchor="middle">VISTA LATERAL (pacote)</Txt>
      <View x={140} y={114} s={1.8}>
        <g fill="#f8fafc" stroke={INK} strokeWidth={0.5 / 1.8}>
          <path d={rotorOutline(0, 0, G.coreR, G.slotR, 12, G.slotHalf, 0)} />
          <circle r={G.shaftR} fill="#fff" />
        </g>
        <CL x1={-36} y1={0} x2={36} y2={0} />
        <CL x1={0} y1={-36} x2={0} y2={36} />
        <circle r={G.slotR} fill="none" stroke="#b91c1c" strokeWidth={0.15 / 2} strokeDasharray="1.5 1" />
        <Leader x1={-21.2} y1={-21.2} x2={-40} y2={-36} text="Ø60 h11 (0/−0,19)" tol="entreferro 1,0" anchor="end" />
        <Leader x1={-13.4} y1={13.4} x2={-40} y2={32} text="Ø38 ±0,1 (fundo)" anchor="end" />
        <Leader x1={2.8} y1={2.8} x2={30} y2={36} text="Ø8 H7 (+0,015/0)" />
        <Leader x1={30} y1={0.8} x2={44} y2={14} text="abertura 5,2 ±0,1" />
        <path d={`M${pt(0, 0, 36, 0)[0]},${pt(0, 0, 36, 0)[1]} A36,36 0 0 1 ${pt(0, 0, 36, 30)[0]},${pt(0, 0, 36, 30)[1]}`} fill="none" stroke={INK} strokeWidth={0.22 / 2} />
        <Txt x={pt(0, 0, 38, 15)[0]} y={pt(0, 0, 38, 15)[1] - 1} size={3}>30° ±0°10′ (12×)</Txt>
      </View>
      <View x={262} y={114} s={1.8}>
        <g fill="#f8fafc" stroke={INK} strokeWidth={0.5 / 1.8}>
          <rect x={0} y={-30} width={50} height={60} />
        </g>
        <Line x1={0} y1={-4} x2={50} y2={-4} dash="hid" w={0.25} />
        <Line x1={0} y1={4} x2={50} y2={4} dash="hid" w={0.25} />
        <Line x1={0} y1={-19} x2={50} y2={-19} dash="hid" w={0.25} />
        <Line x1={0} y1={19} x2={50} y2={19} dash="hid" w={0.25} />
        {Array.from({ length: 12 }, (_, i) => (
          <Line key={i} x1={(i + 1) * 4.16} y1={-30} x2={(i + 1) * 4.16} y2={30} w={0.1} color="#8e939a" />
        ))}
        <CL x1={-8} y1={0} x2={58} y2={0} />
        <HDim x1={0} x2={50} yl={40} f1={30} f2={30} text="50 ±0,2" tol="(100 lâminas × 0,5)" />
        <VDim y1={-30} y2={30} xl={60} f1={50} f2={50} text="Ø60" tol="h11" />
        <Leader x1={0.25} y1={-26} x2={10} y2={-44} text="lâmina 0,5 ±0,03 (M-19)" />
      </View>
    </>
  );
}

/* ---------------- 4. ÍMÃ ---------------- */
function Magnet() {
  return (
    <>
      <Txt x={125} y={32} size={3.4} weight={700} anchor="middle">VISTA FRONTAL</Txt>
      <Txt x={291} y={32} size={3.4} weight={700} anchor="middle">VISTA LATERAL</Txt>
      <View x={125} y={160} s={2}>
        <path d={sectorPath(0, 0, G.magRi, G.magRo, -60, 60)} fill="url(#hm)" stroke={INK} strokeWidth={0.5 / 2} />
        <CL x1={0} y1={6} x2={0} y2={-42} />
        <path d={`M${pt(0, 0, 40, -60)[0]},${pt(0, 0, 40, -60)[1]} A40,40 0 0 1 ${pt(0, 0, 40, 60)[0]},${pt(0, 0, 40, 60)[1]}`} fill="none" stroke={INK} strokeWidth={0.22 / 2.1} />
        <Line x1={0} y1={0} x2={pt(0, 0, 41, -60)[0]} y2={pt(0, 0, 41, -60)[1]} w={0.2} />
        <Line x1={0} y1={0} x2={pt(0, 0, 41, 60)[0]} y2={pt(0, 0, 41, 60)[1]} w={0.2} />
        <Txt x={0} y={-43} size={3.2} anchor="middle">120° ±1°</Txt>
        <Leader x1={pt(0, 0, 36, 30)[0]} y1={pt(0, 0, 36, 30)[1]} x2={34} y2={-30} text="Ø72 (R36) −0,05/−0,25" />
        <Leader x1={pt(0, 0, 31, -25)[0]} y1={pt(0, 0, 31, -25)[1]} x2={-30} y2={-8} text="Ø62 (R31) +0,10/0" anchor="end" />
        <Leader x1={0} y1={-33.5} x2={-14} y2={-52} text="espessura 5 ±0,1" anchor="end" />
      </View>
      <View x={262} y={108} s={1.8}>
        <rect x={0} y={-31.2} width={58} height={62.4} fill="#f8fafc" stroke={INK} strokeWidth={0.5 / 1.8} />
        <Line x1={0} y1={-26.9} x2={58} y2={-26.9} dash="hid" w={0.25} />
        <Line x1={0} y1={26.9} x2={58} y2={26.9} dash="hid" w={0.25} />
        <CL x1={-8} y1={0} x2={66} y2={0} />
        <HDim x1={0} x2={58} yl={40} f1={31.2} f2={31.2} text="58 ±0,2" />
        <VDim y1={-31.2} y2={31.2} xl={70} f1={58} f2={58} text="corda 62,4" />
        <g fontSize={3 / 1.8} fill={INK}>
          <text x={29} y={-18} textAnchor="middle" fontWeight={700} fill="#1d4ed8">N (face voltada ao rotor)</text>
          <text x={29} y={-14} textAnchor="middle" fill="#4b5157">magnetização radial</text>
        </g>
      </View>
    </>
  );
}

/* ---------------- 5. TAMPA TRASEIRA ---------------- */
function EndCap() {
  return (
    <>
      <Txt x={140} y={32} size={3.4} weight={700} anchor="middle">VISTA TRASEIRA</Txt>
      <Txt x={304} y={32} size={3.4} weight={700} anchor="middle">CORTE C–C</Txt>
      <View x={140} y={112} s={1.8}>
        <g fill="#f8fafc" stroke={INK} strokeWidth={0.5 / 1.8}>
          <circle r={G.tampaR} />
          <circle r={7} fill="#fff" />
          {[-1, 1].map((sg) => (
            <rect key={sg} x={sg > 0 ? 10 : -22} y={-2.6} width={12} height={5.2} fill="#fff" />
          ))}
          {[-17, 17].map((y) => (
            <circle key={y} cx={0} cy={y} r={3.25} fill="#fff" />
          ))}
        </g>
        <CL x1={-42} y1={0} x2={42} y2={0} />
        <CL x1={0} y1={-42} x2={0} y2={42} />
        <Leader x1={-25} y1={25} x2={-40} y2={40} text="Ø71 (−0,1/−0,3)" anchor="end" />
        <Leader x1={-4.9} y1={4.9} x2={-26} y2={22} text="Ø14 H7" anchor="end" />
        <Leader x1={16} y1={2.6} x2={30} y2={12} text="janela 5,2 H11 × 12 (2×)" />
        <Leader x1={2.3} y1={-18.5} x2={22} y2={-34} text="2 × Ø6,5 (terminais)" />
      </View>
      <View x={300} y={112} s={1.8}>
        {SECTION.filter((i) => i.id === 10).map((it, k) => (
          <SecShape key={k} item={it} />
        ))}
        <CL x1={-8} y1={0} x2={16} y2={0} />
        <HDim x1={0} x2={8} yl={44} f1={35.5} f2={35.5} text="8 ±0,1" />
        <VDim y1={-35.5} y2={35.5} xl={-8} f1={0} f2={0} text="Ø71" tol="−0,1/−0,3" />
        <VDim y1={-7} y2={7} xl={18} f1={8} f2={8} text="Ø14 H7" />
      </View>
    </>
  );
}

/* ---------------- 6. ABA ---------------- */
function Ear() {
  const caps = (<><Txt x={130} y={32} size={3.4} weight={700} anchor="middle">VISTA EM PLANTA</Txt><Txt x={300} y={32} size={3.4} weight={700} anchor="middle">CORTE LATERAL</Txt></>);
  const earPath = `M${-G.earHalf},${-G.earR0} L${G.earHalf},${-G.earR0} L${G.earHalf},${-(G.earR1 - G.earHalf)} A${G.earHalf},${G.earHalf} 0 0 0 ${-G.earHalf},${-(G.earR1 - G.earHalf)} Z`;
  return (
    <>
      {caps}
      <View x={130} y={250} s={3.6}>
        <path d={earPath} fill="#f1f5f9" stroke={INK} strokeWidth={0.5 / 3.6} />
        <circle cx={0} cy={-G.holeEarR} r={G.holeEarD / 2} fill="#fff" stroke={INK} strokeWidth={0.4 / 3.6} />
        <CL x1={0} y1={-30} x2={0} y2={-52} />
        <CL x1={-6} y1={-G.holeEarR} x2={6} y2={-G.holeEarR} />
        <HDim x1={-9} x2={9} yl={-29} f1={-33} f2={-33} text="18 ±0,2" />
        <VDim y1={-50} y2={-33} xl={15} f1={9} f2={9} text="17 ±0,2" />
        <VDim y1={-50} y2={-43} xl={-16} f1={0} f2={-9} text="7 ±0,15" />
        <Leader x1={1.9} y1={-44.9} x2={-8} y2={-54} text="Ø5,5 H12 (+0,12/0)" anchor="end" />
        <Leader x1={6.4} y1={-47.4} x2={12} y2={-54} text="R9" />
      </View>
      <View x={300} y={250} s={3.6}>
        <rect x={-1.5} y={-37.5} width={1.5} height={4.5} fill="url(#hs)" stroke={INK} strokeWidth={0.3 / 3.6} />
        <rect x={0} y={-50} width={2.5} height={4.25} fill="url(#hs)" stroke={INK} strokeWidth={0.4 / 3.6} />
        <rect x={0} y={-40.25} width={2.5} height={7.25} fill="url(#hs)" stroke={INK} strokeWidth={0.4 / 3.6} />
        <HDim x1={0} x2={2.5} yl={-54} f1={-50} f2={-50} text="2,5 ±0,1" />
        <Leader x1={-1} y1={-35} x2={-14} y2={-26} text="parede da carcaça" anchor="end" />
        <Leader x1={1.2} y1={-38} x2={12} y2={-30} text="solda de ponto (3×)" />
      </View>
    </>
  );
}

/* ---------------- 7. ESCOVA ---------------- */
function Brush() {
  return (
    <>
      <Txt x={130} y={32} size={3.4} weight={700} anchor="middle">VISTA LATERAL</Txt>
      <Txt x={290} y={32} size={3.4} weight={700} anchor="middle">VISTA FRONTAL</Txt>
      <View x={130} y={152} s={3.5}>
        <rect x={-6} y={-6} width={12} height={12} fill="url(#hk)" stroke={INK} strokeWidth={0.5 / 3.5} />
        <path d="M0,-6 C-2,-12 2,-16 0,-21 C-2,-26 2,-28 0,-31" fill="none" stroke="#b45309" strokeWidth={0.8} />
        <CL x1={0} y1={-34} x2={0} y2={9} />
        <HDim x1={-6} x2={6} yl={11} f1={6} f2={6} text="12" tol="−0,10/−0,20 (axial)" />
        <VDim y1={-6} y2={6} xl={-11} f1={-6} f2={-6} text="12 ±0,3" />
        <Leader x1={0.8} y1={-24} x2={9} y2={-28} text="cabo flexível Ø0,8 × 25" />
      </View>
      <View x={290} y={152} s={3.5}>
        <rect x={-2.5} y={-6} width={5} height={12} fill="url(#hk)" stroke={INK} strokeWidth={0.5 / 3.5} />
        <CL x1={0} y1={-10} x2={0} y2={10} />
        <HDim x1={-2.5} x2={2.5} yl={11} f1={6} f2={6} text="5" tol="−0,05/−0,10" />
      </View>
    </>
  );
}

const ITEMS: { id: string; label: string; code: string; title: string; material: string; scale: string; comp: ReactNode; rows: Row[] }[] = [
  {
    id: "eixo", label: "4 · Eixo", code: "MEC-002.4", title: "DETALHE · EIXO (item 4)", material: "aço SAE 1045 retificado", scale: "1,8:1", comp: <Shaft />,
    rows: [
      ["Apoio traseiro (bucha)", "Ø8", "h6 (0/−0,009)", "ISO 286", "0,8", "Mancal de deslizamento na bucha sinterizada Ø8 H7"],
      ["Sede do comutador", "Ø8", "k6 (+0,010/+0,001)", "interferência", "1,6", "Prensagem do comutador (cubo fenólico)"],
      ["Sede do pacote", "Ø8,3", "±0,05 recartilhado", "interferência", "3,2", "Prensagem do pacote Ø8 H7 sobre recartilha"],
      ["Sede do rolamento", "Ø8", "k5 (+0,006/+0,001)", "608-2Z", "0,8", "Ajuste de rolamento com anel interno girante"],
      ["Ranhura do anel E", "Ø6 × 0,8", "h13 / +0,1", "DIN 6799-6", "3,2", "Retenção axial do rotor (arruela + anel E)"],
      ["Chato da ponta", "7,0 × 18", "0/−0,1 · ±0,2", "—", "3,2", "Fixação da ventoinha (cubo com chato)"],
      ["Comprimento total", "150", "±0,2", "ISO 2768-m", "—", "153 mm medidos do plano traseiro da carcaça à ponta"],
      ["Batimento circular", "↗ 0,02", "A–B", "ISO 1101", "—", "Entre apoio traseiro (A) e sede do rolamento (B) · dureza 55 HRC nos apoios"],
    ],
  },
  {
    id: "carcaca", label: "1 · Carcaça", code: "MEC-002.1", title: "DETALHE · CARCAÇA (item 1)", material: "aço SAE 1010 estampado", scale: "1,3:1 e 1,9:1", comp: <Can />,
    rows: [
      ["Ø externo", "Ø75", "±0,2", "—", "6,3", "Copo estampado, zincado"],
      ["Ø interno (sede dos ímãs)", "Ø72", "H11 (+0,19/0)", "ISO 286", "3,2", "Ímãs colados com adesivo anaeróbico"],
      ["Comprimento", "108", "±0,3", "ISO 2768-m", "—", "Medido na geratriz externa"],
      ["Espessura da parede", "1,5", "±0,1", "—", "—", "Chapa laminada a frio; fecha o circuito magnético"],
      ["Alojamento do rolamento", "Ø22", "H7 (+0,021/0)", "ISO 286", "1,6", "Boss estampado Ø26, profundidade 8,5"],
      ["Furo frontal do eixo", "Ø14", "+0,1/0", "—", "—", "Folga radial de 3 mm ao redor do eixo Ø8"],
      ["Perpendicularidade", "⟂ 0,1", "A", "ISO 1101", "—", "Face frontal em relação ao eixo do alojamento"],
      ["Proteção superficial", "Zincagem", "8–12 µm", "ISO 2081", "—", "Pintura opcional (cor cinza)"],
    ],
  },
  {
    id: "lamina", label: "5 · Lâmina do rotor", code: "MEC-002.5", title: "DETALHE · PACOTE DO ROTOR (item 5)", material: "aço-silício M-19, 0,5 mm", scale: "2:1", comp: <Lamination />,
    rows: [
      ["Ø externo", "Ø60", "h11 (0/−0,19)", "ISO 286", "1,6", "Entreferro 1,0 mm com o ímã Ø62"],
      ["Fundo da ranhura", "Ø38", "±0,1", "—", "—", "12 ranhuras trapezoidais"],
      ["Abertura da ranhura", "5,2", "±0,1", "—", "—", "Passagem do fio de cobre Ø0,8"],
      ["Divisão angular", "30°", "±0°10′", "—", "—", "12 ranhuras uniformes"],
      ["Furo central", "Ø8", "H7 (+0,015/0)", "ISO 286", "1,6", "Montado sobre eixo recartilhado Ø8,3"],
      ["Espessura da lâmina", "0,5", "±0,03", "M-19", "—", "Isolação C5 entre lâminas (reduz correntes parasitas)"],
      ["Altura do pacote", "50", "±0,2", "—", "—", "100 lâminas empilhadas e prensadas"],
      ["Perdas no ferro", "≤ 3,3 W/kg", "1,5 T · 60 Hz", "—", "—", "Aço-silício não orientado"],
    ],
  },
  {
    id: "ima", label: "2 · Ímã", code: "MEC-002.2", title: "DETALHE · ÍMÃ PERMANENTE (item 2)", material: "ferrite sinterizado Y30", scale: "2,1:1", comp: <Magnet />,
    rows: [
      ["Raio externo", "Ø72 (R36)", "−0,05/−0,25", "—", "—", "Face colada na carcaça (Ø72 H11)"],
      ["Raio interno", "Ø62 (R31)", "+0,10/0", "—", "—", "Entreferro nominal 1,0 mm"],
      ["Espessura radial", "5", "±0,1", "—", "—", "—"],
      ["Arco", "120°", "±1°", "—", "—", "Zona neutra de 60° onde atuam as escovas"],
      ["Comprimento", "58", "±0,2", "—", "—", "8 mm maior que o pacote (50) — reduz efeito de borda"],
      ["Material", "Ferrite Y30", "Br ≥ 0,38 T", "Hcb ≥ 250 kA/m", "—", "SrFe₁₂O₁₉ sinterizado; frágil — manusear com cuidado"],
      ["Magnetização", "Radial", "±3°", "—", "—", "Ímã superior: polo N voltado ao rotor; inferior: S"],
      ["Temperatura", "−40…+250 °C", "—", "—", "—", "Desmagnetiza em temperaturas muito baixas"],
    ],
  },
  {
    id: "tampa", label: "10 · Tampa traseira", code: "MEC-002.10", title: "DETALHE · TAMPA TRASEIRA (item 10)", material: "fenólico (baquelite)", scale: "2:1", comp: <EndCap />,
    rows: [
      ["Ø externo", "Ø71", "−0,1/−0,3", "—", "3,2", "Folga no interior da carcaça (Ø72 H11)"],
      ["Espessura", "8", "±0,1", "—", "—", "Moldada em baquelite com carga mineral"],
      ["Furo da bucha", "Ø14", "H7 (+0,018/0)", "ISO 286", "1,6", "Bucha sinterizada Ø14 p6 prensada"],
      ["Janela da escova", "5,2 × 12", "H11 (+0,075/0)", "ISO 286", "1,6", "Guia da escova de carvão 5 × 12"],
      ["Furos dos terminais", "2 × Ø6,5", "±0,1", "—", "—", "Em y = ±17 mm (faston 6,3 mm)"],
      ["Posição das escovas", "180°", "±0,5°", "—", "—", "Na zona neutra do campo (±90° dos polos)"],
      ["Concentricidade", "⌀ 0,05", "A (bucha)", "ISO 1101", "—", "Entre o diâmetro externo e o furo da bucha"],
      ["Rigidez dielétrica", "≥ 1000 V", "1 min", "—", "—", "Isola a ponte das escovas da carcaça"],
    ],
  },
  {
    id: "aba", label: "13 · Aba de fixação", code: "MEC-002.13", title: "DETALHE · ABA DE FIXAÇÃO (item 13)", material: "chapa de aço SAE 1010, 2,5 mm", scale: "4:1", comp: <Ear />,
    rows: [
      ["Largura", "18", "±0,2", "—", "—", "Corte a laser / estampagem"],
      ["Comprimento radial", "17", "±0,2", "—", "—", "De R33 (base) a R50 (ponta)"],
      ["Raio da ponta", "R9", "±0,2", "—", "—", "Concêntrico ao furo com 2 mm de excentricidade"],
      ["Furo de fixação", "Ø5,5", "H12 (+0,12/0)", "ISO 286", "—", "Passagem do prisioneiro M5"],
      ["Posição do furo", "7 da ponta", "±0,15", "PCD Ø86", "—", "Furo em R43 (PCD Ø86 ±0,2)"],
      ["Espessura", "2,5", "±0,1", "—", "—", "Aço SAE 1010 laminado a frio"],
      ["Posição axial", "10 da face", "±0,3", "—", "—", "Solda de ponto à carcaça, 3 pontos por aba"],
      ["Planeza da face", "0,2", "—", "ISO 1101", "—", "Face de apoio contra o suporte da bancada"],
    ],
  },
  {
    id: "escova", label: "11 · Escova", code: "MEC-002.11", title: "DETALHE · ESCOVA DE CARVÃO (item 11)", material: "carbono-grafite", scale: "6:1", comp: <Brush />,
    rows: [
      ["Dimensão tangencial", "5", "−0,05/−0,10", "—", "—", "Folga na janela H11 da tampa"],
      ["Dimensão axial", "12", "−0,10/−0,20", "—", "—", "Menor que a largura da delga (16)"],
      ["Comprimento radial", "12", "±0,3", "—", "—", "Desgaste útil de 6 mm"],
      ["Cabo flexível", "Ø0,8 × 25", "cobre trançado", "—", "—", "Fixado por prensagem/ultrassom"],
      ["Material", "Carbono-grafite", "ρ ≈ 25 µΩ·m", "—", "—", "Boa comutação em 12 V (baixa tensão)"],
      ["Pressão da mola", "0,25 N", "±0,05 N", "—", "—", "Mola helicoidal em aço inox"],
      ["Queda de tensão", "≤ 1,0 V", "par de escovas", "—", "—", "Perda adicional em corrente nominal"],
      ["Vida útil", "≥ 1000 h", "—", "—", "—", "Substituir com 50 % de desgaste"],
    ],
  },
];

export default function Detail() {
  const [sel, setSel] = useState("eixo");
  const it = ITEMS.find((i) => i.id === sel)!;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {ITEMS.map((i) => (
          <button key={i.id} onClick={() => setSel(i.id)} className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium transition", sel === i.id ? "border-amber-400/70 bg-amber-400/15 text-amber-300" : "border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800")}>
            {i.label}
          </button>
        ))}
      </div>
      <DrawingFrame filename={it.code}>
        <Sheet title={it.title} code={it.code} scale={it.scale} material={it.material}>
          <Txt x={20} y={22} size={4} weight={700}>{it.title.split("·")[1]?.trim()}</Txt>
          {it.comp}
          <Table x={20} y={197} cols={cols} rows={it.rows} rowH={6.2} fs={2.6} />
        </Sheet>
      </DrawingFrame>
    </div>
  );
}
