import { BENCH, BENCH_PARTS, G } from "../../lib/geometry";
import { J_COUPLING, K } from "../../lib/motorModel";
import { Balloon, CL, DrawingFrame, HDim, INK, Leader, Line, Sheet, Table, Txt, VDim, View, useS } from "./svgKit";
import { ExteriorSide } from "./partGraphics";

const B = BENCH;
const PLA = "#f4f1ea";
const MDF = "#ead2b4";

// retângulo em coordenadas de projeto (mm), com espessura de linha compensada pela escala
function Box({ x0, x1, y0, y1, fill = PLA, dash, rx }: { x0: number; x1: number; y0: number; y1: number; fill?: string; dash?: boolean; rx?: number }) {
  const s = useS();
  return (
    <rect
      x={Math.min(x0, x1)}
      y={Math.min(y0, y1)}
      width={Math.abs(x1 - x0)}
      height={Math.abs(y1 - y0)}
      rx={rx}
      fill={fill}
      stroke={INK}
      strokeWidth={0.45 / s}
      strokeDasharray={dash ? `${2.4 / s} ${1.1 / s}` : undefined}
    />
  );
}

function Ground({ x0, x1 }: { x0: number; x1: number }) {
  const s = useS();
  return (
    <g>
      <rect x={x0} y={B.axisH} width={x1 - x0} height={6 / s} fill="url(#hs)" />
      <Line x1={x0} y1={B.axisH} x2={x1} y2={B.axisH} w={0.7} />
    </g>
  );
}

// ---------------- vista lateral (1:2) ----------------
function SideView() {
  const c = B.cradle, t = B.tower, g = B.guard, h = B.hub, d = B.disc, cp = B.coupling;
  const F = B.axisH;
  return (
    <g>
      <Ground x0={-30} x1={330} />
      {/* berço (atrás do motor) */}
      <Box x0={c.x0} x1={c.x1} y0={-10} y1={F} />
      <Box x0={c.x0 - 12} x1={c.x1 + 6} y0={F - 8} y1={F} />
      {/* furo de alívio Ø18 (passante ao longo do eixo) — linhas ocultas */}
      <Line x1={c.x0} y1={95 - 9} x2={c.x1} y2={95 - 9} dash="hid" w={0.35} />
      <Line x1={c.x0} y1={95 + 9} x2={c.x1} y2={95 + 9} dash="hid" w={0.35} />
      {/* motor (MEC-001) */}
      <ExteriorSide />
      {/* mancal auxiliar */}
      <Box x0={t.x0} x1={t.x1} y0={-t.half} y1={F} rx={3} />
      <Box x0={t.x0 - 8} x1={t.x1 + 8} y0={F - 7} y1={F} />
      <Box x0={t.x0 + 9} x1={t.x1 - 9} y0={-11} y1={11} fill="none" dash />
      {/* eixo de extensão + luva */}
      <Box x0={cp.x1} x1={B.ext.x1} y0={-G.shaftR} y1={G.shaftR} fill="#f8fafc" />
      <Box x0={cp.x0} x1={cp.x1} y0={-cp.r} y1={cp.r} fill="#e8e6df" />
      <Box x0={cp.x0 + 4.5} x1={cp.x0 + 7.5} y0={-cp.r - 1.2} y1={-cp.r} fill="#4b5157" />
      <Box x0={cp.x1 - 7.5} x1={cp.x1 - 4.5} y0={-cp.r - 1.2} y1={-cp.r} fill="#4b5157" />
      <Line x1={B.ext.x0} y1={-cp.r} x2={B.ext.x0} y2={cp.r} dash="hid" w={0.35} />
      {/* cubo + flange */}
      <Box x0={h.x0} x1={h.x1 - h.flangeT} y0={-h.r} y1={h.r} />
      <Box x0={h.x1 - h.flangeT} x1={h.x1} y0={-h.flangeR} y1={h.flangeR} />
      {/* disco */}
      <Box x0={d.x0} x1={d.x1} y0={-d.r} y1={d.r} fill={MDF} />
      <Box x0={d.x1} x1={d.x1 + 5} y0={-7} y1={7} fill="#e8e6df" />
      {/* anteparo */}
      <Box x0={g.x0} x1={g.x1} y0={-g.top} y1={F} rx={2} />
      <Box x0={g.x0 - 4} x1={g.x1 + 18} y0={F - 7} y1={F} />
      <CL x1={-14} y1={0} x2={305} y2={0} />
      <CL x1={(d.x0 + d.x1) / 2} y1={-d.r - 8} x2={(d.x0 + d.x1) / 2} y2={d.r + 8} />

      {/* cotas */}
      <VDim y1={0} y2={F} xl={-22} f1={-5} f2={c.x0 - 14} text={String(F)} tol="±1" />
      <VDim y1={-d.r} y2={d.r} xl={322} f1={d.x1 + 4} f2={d.x1 + 4} text="Ø300" />
      <Leader x1={(d.x0 + d.x1) / 2} y1={d.r} x2={225} y2={135} text="folga 10 ao piso" anchor="end" />
      <HDim x1={0} x2={(d.x0 + d.x1) / 2} yl={-d.r - 10} f1={-G.canRo - 2} f2={-d.r - 4} text={String((d.x0 + d.x1) / 2).replace(".", ",")} tol="eixo do disco" />
      <HDim x1={c.x0 - 12} x2={g.x1 + 18} yl={F + 18} f1={F + 2} f2={F + 2} text={String(g.x1 + 18 - (c.x0 - 12))} tol="comprimento da bancada" />

      {/* chamada do detalhe A */}
      <circle cx={180} cy={0} r={52} fill="none" stroke={INK} strokeWidth={0.6} strokeDasharray="5 2.5" />
      <Txt x={214} y={-44} size={4.2} weight={700}>A</Txt>

      {/* balões */}
      <Balloon n="M" x={30} y={-75} tx={40} ty={-37.5} />
      <Balloon n={17} x={50} y={110} tx={c.x0 + 4} ty={100} />
      <Balloon n={24} x={40} y={135} tx={c.x0 - 8} ty={F - 6} />
      <Balloon n={19} x={140} y={-60} tx={150} ty={-cp.r} />
      <Balloon n={20} x={200} y={-60} tx={185} ty={-G.shaftR} />
      <Balloon n={18} x={175} y={95} tx={t.x0 + 2} ty={80} />
      <Balloon n={21} x={232} y={-70} tx={238} ty={-h.r} />
      <Balloon n={22} x={240} y={-130} tx={d.x0} ty={-120} />
      <Balloon n={23} x={312} y={70} tx={g.x1} ty={60} />
    </g>
  );
}

// ---------------- vista B pelo lado do disco (1:4) ----------------
function DiscView() {
  const d = B.disc, h = B.hub, g = B.guard, F = B.axisH;
  const bolts = [45, 135, 225, 315].map((a) => [30 * Math.cos((a * Math.PI) / 180), 30 * Math.sin((a * Math.PI) / 180)]);
  return (
    <g>
      <Ground x0={-110} x1={110} />
      <circle cx={0} cy={0} r={d.r} fill={MDF} stroke={INK} strokeWidth={1.8} />
      <circle cx={0} cy={0} r={h.flangeR} fill={PLA} stroke={INK} strokeWidth={1.6} />
      {bolts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.2} fill="#c4c6c7" stroke={INK} strokeWidth={1.2} />
      ))}
      <polygon points={Array.from({ length: 6 }, (_, k) => `${7 * Math.cos((k * Math.PI) / 3)},${7 * Math.sin((k * Math.PI) / 3)}`).join(" ")} fill="#e8e6df" stroke={INK} strokeWidth={1.2} />
      {/* anteparo à frente do disco (lado +x) */}
      <path d={`M${-g.half},${F} L${-g.half},${-g.top + 20} Q${-g.half},${-g.top} ${-g.half + 20},${-g.top} L${g.half - 20},${-g.top} Q${g.half},${-g.top} ${g.half},${-g.top + 20} L${g.half},${F} Z`} fill={PLA} fillOpacity={0.92} stroke={INK} strokeWidth={1.8} />
      <rect x={-g.half} y={F - 7} width={2 * g.half} height={7} fill={PLA} stroke={INK} strokeWidth={1.4} />
      <circle cx={0} cy={0} r={d.r} fill="none" stroke={INK} strokeWidth={1.2} strokeDasharray="10 4.4" />
      <CL x1={-d.r - 12} y1={0} x2={d.r + 12} y2={0} />
      <CL x1={0} y1={-d.r - 12} x2={0} y2={F + 4} />
      <Leader x1={-106} y1={-106} x2={-100} y2={-170} text="disco Ø300 × 15 (22)" anchor="start" />
      <Leader x1={g.half - 10} y1={F - 60} x2={170} y2={110} text="anteparo (23)" anchor="start" />
      <Leader x1={21} y1={-21} x2={170} y2={-60} text="4 × M4 no cubo (21)" anchor="start" />
    </g>
  );
}

// ---------------- detalhe A — acoplamento e mancal (1:1) ----------------
function DetailA() {
  const cp = B.coupling, t = B.tower;
  const wall = (x0: number, x1: number, r0: number, r1: number, fill: string) => (
    <>
      <Box x0={x0} x1={x1} y0={-r1} y1={-r0} fill={fill} />
      <Box x0={x0} x1={x1} y0={r0} y1={r1} fill={fill} />
    </>
  );
  return (
    <g>
      {/* face frontal do motor (interrompida) */}
      <Box x0={100} x1={108} y0={-34} y1={34} fill="url(#hs)" />
      <Line x1={100} y1={-34} x2={100} y2={34} w={0.3} dash="hid" />
      <Box x0={108} x1={108.8} y0={-8} y1={8} fill="#f8fafc" />
      {/* eixos */}
      <Box x0={108.8} x1={B.ext.x0} y0={-G.shaftR} y1={G.shaftR} fill="#f8fafc" />
      <Box x0={B.ext.x0 + 0.4} x1={228} y0={-G.shaftR} y1={G.shaftR} fill="#f8fafc" />
      {/* luva em corte */}
      {wall(cp.x0, cp.x1, G.shaftR, cp.r, "url(#hs)")}
      <Box x0={cp.x0 + 4.5} x1={cp.x0 + 7.5} y0={-cp.r} y1={-G.shaftR} fill="#6a7076" />
      <Box x0={cp.x1 - 7.5} x1={cp.x1 - 4.5} y0={-cp.r} y1={-G.shaftR} fill="#6a7076" />
      {/* torre em corte + rolamento 608-2Z */}
      {wall(t.x0, t.x1, 11, 34, "url(#hp)")}
      {wall(t.x0 + 9, t.x1 - 9, 9.2, 11, "url(#hv)")}
      {wall(t.x0 + 9, t.x1 - 9, G.shaftR, 6.2, "url(#hv)")}
      <circle cx={(t.x0 + t.x1) / 2} cy={-7.7} r={1.4} fill="#fff" stroke={INK} strokeWidth={0.3} />
      <circle cx={(t.x0 + t.x1) / 2} cy={7.7} r={1.4} fill="#fff" stroke={INK} strokeWidth={0.3} />
      <CL x1={98} y1={0} x2={232} y2={0} />
      <HDim x1={cp.x0} x2={cp.x1} yl={-20} f1={-cp.r - 1} f2={-cp.r - 1} text="40" tol="±0,2" />
      <VDim y1={-cp.r} y2={cp.r} xl={cp.x1 + 8} f1={cp.x1 + 1} f2={cp.x1 + 1} text="Ø20" />
      <Leader x1={cp.x0 + 6} y1={-cp.r} x2={120} y2={-28} text="2 × M4 s/ cabeça" tol="ponta cônica no chato" anchor="end" />
      <Leader x1={145} y1={G.shaftR} x2={128} y2={26} text="furo Ø8 H7" tol="(+0,015/0)" anchor="end" />
      <Leader x1={190} y1={G.shaftR} x2={182} y2={28} text="eixo ext. Ø8 h6" anchor="end" />
      <Leader x1={(t.x0 + t.x1) / 2} y1={-10} x2={222} y2={-30} text="608-2Z" tol="aloj. Ø22 H7" anchor="start" />
      <Leader x1={B.ext.x0} y1={-1} x2={160} y2={-30} text="topo dos eixos" tol="folga 0,2–0,5" anchor="start" />
    </g>
  );
}

export default function Bench() {
  const rows = [
    ["M", "Motor CC 12 V de ímã permanente", "1", "conjunto conforme MEC-001 (itens 1 a 16, sem a ventoinha 16)"],
    ...BENCH_PARTS.map((p) => [String(p.id), p.name, String(p.qty), `${p.material} · ${p.spec}`]),
  ];
  const jm = K.J * 1e3, jb = J_COUPLING.bench * 1e3;
  return (
    <DrawingFrame filename="MEC-006-bancada">
      <Sheet title="CONJUNTO DA BANCADA DE ENSAIO" code="MEC-006" scale="1:2 · 1:4 · 1:1" material="ver lista de peças" subtitle="Tol. geral ISO 2768-m · cotas em mm · 1º diedro · cotas da bancada estimadas pela foto">
        <Txt x={20} y={19} size={3.6} weight={700}>VISTA LATERAL (1:2)</Txt>
        <Txt x={215} y={19} size={3.6} weight={700}>VISTA B — lado do disco (1:4)</Txt>
        <Txt x={215} y={124} size={3.6} weight={700}>DETALHE A — acoplamento e mancal (1:1)</Txt>

        <View x={32} y={108} s={0.5}>
          <SideView />
        </View>
        <View x={262} y={72} s={0.25}>
          <DiscView />
        </View>
        <View x={111} y={163} s={1}>
          <DetailA />
        </View>

        <Table
          x={20}
          y={202}
          rowH={5.4}
          fs={2.6}
          cols={[{ w: 10, label: "ITEM" }, { w: 62, label: "DESCRIÇÃO" }, { w: 10, label: "QTD" }, { w: 108, label: "MATERIAL / ESPECIFICAÇÃO" }]}
          rows={rows}
        />
        <Table
          x={222}
          y={202}
          rowH={5.4}
          fs={2.6}
          cols={[{ w: 92, label: "INÉRCIA REFERIDA AO EIXO" }, { w: 96, label: "VALOR" }]}
          rows={[
            ["Rotor do motor", `${jm.toFixed(2).replace(".", ",")}×10⁻³ kg·m²`],
            ["Disco MDF Ø300×15 (m·r²/2)", "8,35×10⁻³ kg·m²"],
            ["Cubo + luva + eixo de extensão", "0,05×10⁻³ kg·m²"],
            ["Total com bancada", `${(jm + jb).toFixed(2).replace(".", ",")}×10⁻³ kg·m²`],
            ["τ mecânica = J·R/Ke²", `${(((K.J + J_COUPLING.bench) * 0.42) / (K.ke * K.ke)).toFixed(1).replace(".", ",")} s (R = 0,42 Ω)`],
            ["Partida até 95 % da rotação", "≈ 3·τ — use a janela longa no simulador"],
          ]}
        />

        <Txt x={20} y={262} size={3.4} weight={700}>NOTAS</Txt>
        {[
          "1. Suportes 17, 18, 21 e 23 impressos em 3D; fixar na bancada com itens 24.",
          "2. Alinhar o eixo do motor e o eixo de extensão: desalinhamento ≤ 0,1 mm (luva rígida).",
          "3. Montar primeiro a luva no eixo do motor e só depois apertar a torre 18.",
          "4. Disco 22 balanceado estaticamente; proteger com o anteparo 23 durante o ensaio.",
          "5. A ventoinha (item 16 do MEC-001) não é usada nesta montagem.",
        ].map((t, i) => (
          <Txt key={i} x={20} y={267 + i * 4.1} size={2.6}>{t}</Txt>
        ))}
      </Sheet>
    </DrawingFrame>
  );
}
