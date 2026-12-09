import { PARTS } from "../../lib/geometry";
import { Balloon, CL, DrawingFrame, Sheet, Table, Txt, View } from "./svgKit";
import { ExteriorSide, FrontView, ORDER, PartSection } from "./partGraphics";

const cols = [
  { w: 10, label: "ITEM" },
  { w: 62, label: "DESCRIÇÃO" },
  { w: 10, label: "QTD" },
  { w: 93, label: "MATERIAL / ESPECIFICAÇÃO" },
];

export function BomTables({ y }: { y: number }) {
  const rows = PARTS.map((p) => [String(p.id), p.name, String(p.qty), `${p.material} · ${p.spec}`]);
  return (
    <>
      <Table x={20} y={y} cols={cols} rows={rows.slice(0, 8)} />
      <Table x={215} y={y} cols={cols} rows={rows.slice(8)} />
    </>
  );
}

export default function Assembly() {
  const top = -62;
  return (
    <DrawingFrame filename="MEC-001-conjunto">
      <Sheet title="DESENHO DE CONJUNTO · MOTOR MONTADO" code="MEC-001" scale="1:1" material="ver lista de peças">
        <Txt x={20} y={19} size={3.6} weight={700}>VISTA LATERAL — meia-vista (acima) / meio-corte longitudinal (abaixo)</Txt>
        <Txt x={235} y={19} size={3.6} weight={700}>VISTA FRONTAL (lado do eixo)</Txt>

        <View x={36} y={92} s={1}>
          <defs>
            <clipPath id="cTop"><rect x={-30} y={-90} width={230} height={90} /></clipPath>
            <clipPath id="cBot"><rect x={-30} y={0} width={230} height={90} /></clipPath>
          </defs>
          <g clipPath="url(#cBot)">
            {ORDER.map((id) => (id === 12 ? null : <PartSection key={id} id={id} />))}
          </g>
          <g clipPath="url(#cTop)">
            <ExteriorSide />
          </g>
          <CL x1={-14} y1={0} x2={162} y2={0} />
          {/* balões — metade externa */}
          <Balloon n={12} x={-14} y={top + 4} tx={-3} ty={-17} />
          <Balloon n={1} x={45} y={top} tx={45} ty={-37.5} />
          <Balloon n={14} x={80} y={top} tx={91} ty={-43} />
          <Balloon n={13} x={104} y={top - 2} tx={96.7} ty={-48} />
          <Balloon n={15} x={126} y={-30} tx={108.9} ty={-6.5} />
          <Balloon n={4} x={142} y={-20} tx={142} ty={-4} />
          {/* balões — metade em corte */}
          <Balloon n={9} x={-16} y={18} tx={4} ty={5.5} />
          <Balloon n={10} x={-16} y={36} tx={4} ty={28} />
          <Balloon n={11} x={20} y={62} tx={20} ty={16} />
          <Balloon n={7} x={32} y={62} tx={13} ty={9} />
          <Balloon n={2} x={46} y={62} tx={46} ty={33.5} />
          <Balloon n={3} x={60} y={62} tx={62} ty={35.5} dashed />
          <Balloon n={5} x={74} y={62} tx={62} ty={12} />
          <Balloon n={6} x={88} y={62} tx={74} ty={25} />
          <Balloon n={8} x={106} y={62} tx={103} ty={10} />
        </View>

        <View x={290} y={92} s={1}>
          <FrontView />
          <Balloon n={13} x={26} y={-58} tx={5} ty={-47} />
          <Balloon n={14} x={-26} y={-58} tx={-2} ty={-44} />
          <Balloon n={1} x={50} y={-32} tx={26.5} ty={-26.5} />
          <Balloon n={15} x={-50} y={-6} tx={-7.5} ty={-2} />
          <Balloon n={4} x={-50} y={18} tx={-2.5} ty={2.5} />
        </View>

        <BomTables y={166} />

        <Txt x={20} y={226} size={3.4} weight={700}>NOTAS</Txt>
        {[
          "1. Dimensões em milímetros; tolerância geral ISO 2768-m; arestas vivas quebradas 0,2 × 45°.",
          "2. Sequência de montagem conforme vista explodida (MEC-003): passos 1 a 9.",
          "3. Rolamento 608-2Z prensado no alojamento (H7); eixo com ajuste k5.",
          "4. Folga axial do rotor 0,2–0,5 mm (arruela + anel E).",
          "5. Balancear o rotor: G6,3 a 3000 rpm.",
          "6. Ensaio final: 12 V CC, I₀ ≤ 3 A, 2500–3200 rpm em vazio.",
          "7. Itens 3 (grampos) e 11 (escovas) estão a 90° do plano de corte — representados rebatidos.",
        ].map((t, i) => (
          <Txt key={i} x={20} y={231 + i * 4.6} size={2.8}>{t}</Txt>
        ))}
        <Table
          x={215}
          y={224}
          cols={[{ w: 52, label: "DADOS NOMINAIS" }, { w: 123, label: "VALOR" }]}
          rowH={5}
          fs={2.6}
          rows={[
            ["Tensão nominal", "12 V CC"],
            ["Potência mecânica", "90 a 150 W"],
            ["Rotação em vazio", "2500 a 3200 rpm"],
            ["Corrente", "1,5–3 A (vazio) · 8–14 A (nominal) · 25–40 A (partida)"],
            ["Torque nominal / Ra", "0,35 a 0,55 N·m  /  0,35 a 0,75 Ω"],
          ]}
        />
      </Sheet>
    </DrawingFrame>
  );
}
