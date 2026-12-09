import { G, pt } from "../../lib/geometry";
import { DrawingFrame, INK, Leader, Sheet, Table, Txt, View } from "./svgKit";
import { FrontView } from "./partGraphics";

const HOLES = [0, 120, 240].map((deg, idx) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  const r = G.pcd / 2;
  const x = r * Math.cos(rad);
  const y = r * Math.sin(rad);
  return { id: `F${idx + 1}`, deg, x, y };
});

export default function Drilling() {
  const a0 = pt(0, 0, 56, 0);
  const a1 = pt(0, 0, 56, 120);
  const t = pt(0, 0, 61, 60);

  return (
    <DrawingFrame filename="MEC-007-furacao">
      <Sheet title="PLANO DE FURAÇÃO · FLANGE, ABAS E COORDENADAS (1º DIEDRO)" code="MEC-007" scale="1,45:1" material="Aço SAE 1010/1020 (carcaça)">
        <Txt x={20} y={22} size={4} weight={700}>GABARITO DE FURAÇÃO — VISTA FRONTAL (AMPLIADA)</Txt>
        <Txt x={225} y={22} size={4} weight={700}>TABELA DE COORDENADAS (ORIGEM NO CENTRO DO EIXO)</Txt>

        <View x={115} y={132} s={1.45}>
          <FrontView />
          {HOLES.map((h) => (
            <g key={h.id}>
              <circle cx={h.x} cy={h.y} r={5.2} fill="none" stroke="#0284c7" strokeWidth={0.25} strokeDasharray="1.5 1" />
              <Txt x={h.x + (h.x >= 0 ? 5.5 : -11)} y={h.y - 4.5} size={3.2} weight={700}>{h.id}</Txt>
            </g>
          ))}
          <path d={`M${a0[0]},${a0[1]} A56,56 0 0 1 ${a1[0]},${a1[1]}`} fill="none" stroke={INK} strokeWidth={0.22 / 1.45} />
          <Txt x={t[0] + 1} y={t[1]} size={3}>120° ±0,5°</Txt>
          <Leader x1={-40.4} y1={-14.7} x2={-62} y2={-24} text={`PCD Ø${G.pcd} ±0,2`} anchor="end" />
          <Leader x1={-39.7} y1={21.5} x2={-62} y2={38} text="3 × Ø5,5 H12 (+0,12/0)" anchor="end" />
          <Leader x1={-4.95} y1={-4.95} x2={-62} y2={-4} text="furo central Ø14 H11" anchor="end" />
          <Leader x1={2.8} y1={2.8} x2={16} y2={58} text="origem (0, 0) · eixo Ø8 h6" />
        </View>

        <Table
          x={225}
          y={32}
          cols={[
            { w: 18, label: "FURO" },
            { w: 22, label: "ÂNGULO" },
            { w: 26, label: "X (mm)" },
            { w: 26, label: "Y (mm)" },
            { w: 36, label: "DIÂMETRO" },
            { w: 56, label: "APLICAÇÃO" },
          ]}
          rowH={6.5}
          rows={[
            ...HOLES.map((h) => [
              h.id,
              `${h.deg}° ±0,5°`,
              h.x.toFixed(2).replace(".", ","),
              (-h.y).toFixed(2).replace(".", ","),
              "Ø5,5 H12",
              "Prisioneiro M5 × 16",
            ]),
            ["F4", "Centro", "0,00", "0,00", "Ø14 H11", "Passagem colar/eixo"],
            ["V1–V4", "4 × 90°", "R = 23,0", "—", "Ø4,8 ±0,2", "Ventilação tampa"],
          ]}
        />

        <Table
          x={225}
          y={90}
          cols={[
            { w: 56, label: "AJUSTE / TOLERÂNCIA" },
            { w: 38, label: "CLASSE ISO" },
            { w: 90, label: "DESVIO / OBSERVAÇÃO" },
          ]}
          rowH={6.2}
          rows={[
            ["Carcaça × Tampa", "Ø70 H8 / n7", "Centragem com interferência leve"],
            ["Eixo × Rolamento 608-2RS", "Ø8 k5", "+0,001 / +0,007 mm"],
            ["Eixo × Núcleo do rotor", "Ø8 n6", "+0,006 / +0,015 mm"],
            ["Eixo livre × Luva/disco", "Ø8 h6", "0 / −0,009 mm (deslizante)"],
            ["Concentricidade PCD/eixo", "⌖ Ø0,3 (A)", "Relativo ao eixo de referência A"],
            ["Tolerância geral", "NBR ISO 2768-m", "Cotas sem indicação específica"],
          ]}
        />

        <Txt x={225} y={145} size={2.8} fill="#4b5157">
          Nota: Coordenadas (X, Y) referenciadas ao eixo geométrico do motor (0, 0) com eixo Y positivo para cima.
        </Txt>
        <Txt x={225} y={150} size={2.8} fill="#4b5157">
          Para furação manual sem CNC, utilizar gabarito impresso em escala 1:1 e punção de centro antes da broca Ø5,5 mm.
        </Txt>
      </Sheet>
    </DrawingFrame>
  );
}
