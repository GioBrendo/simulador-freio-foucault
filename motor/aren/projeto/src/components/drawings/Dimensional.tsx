import { G, pt } from "../../lib/geometry";
import { DrawingFrame, HDim, INK, Leader, Sheet, Table, Txt, VDim, View } from "./svgKit";
import { ExteriorSide, FrontView } from "./partGraphics";

export default function Dimensional() {
  const a0 = pt(0, 0, 58, 0);
  const a1 = pt(0, 0, 58, 120);
  const t = pt(0, 0, 63, 62);
  return (
    <DrawingFrame filename="MEC-005-dimensional">
      <Sheet title="DESENHO DIMENSIONAL · CARCAÇA, FLANGE, EIXO E FURAÇÃO" code="MEC-005" scale="1,15:1" material="vide MEC-001">
        <Txt x={20} y={22} size={4} weight={700}>VISTA LATERAL</Txt>
        <Txt x={290} y={22} size={4} weight={700}>VISTA FRONTAL (lado do eixo)</Txt>

        <View x={36} y={108} s={1.15}>
          <ExteriorSide />
          <HDim x1={0} x2={153} yl={62} f1={37.5} f2={4} text="153" tol="±0,5 (total)" />
          <HDim x1={0} x2={108} yl={50} f1={37.5} f2={37.5} text="108" tol="±0,3 (carcaça)" />
          <HDim x1={108} x2={153} yl={50} f1={37.5} f2={4} text="45" tol="±0,3 (eixo livre)" />
          <HDim x1={98} x2={108} yl={-62} f1={-50} f2={-37.5} text="10" tol="±0,3" />
          <VDim y1={-37.5} y2={37.5} xl={-17} f1={0} f2={0} text="Ø75" tol="±0,2" />
          <VDim y1={-4} y2={4} xl={163} f1={153} f2={153} text="Ø8 h6" tol="0/−0,009" />
          <HDim x1={135} x2={153} yl={-14} f1={-4} f2={-4} text="18" />
          <Leader x1={144} y1={-3.4} x2={127} y2={-26} text="chato 7,0 (0/−0,1)" anchor="end" />
          <Leader x1={-5} y1={-17} x2={-12} y2={-48} text="faston 6,3 × 0,8" anchor="start" />
          <Leader x1={61.5} y1={-1.5} x2={66} y2={-20} text="furo Ø4,8 (vent.)" />
          <Leader x1={104} y1={-43} x2={118} y2={-56} text="prisioneiro M5 × 16 (3×)" />
          <Leader x1={96.7} y1={-49.5} x2={78} y2={-72} text="aba esp. 2,5 (3×)" anchor="end" />
          <Leader x1={109.2} y1={7} x2={118} y2={24} text="arruela Ø16 + anel E-6" />
                  </View>

        <View x={335} y={108} s={1.15}>
          <FrontView />
          <Leader x1={-26.5} y1={-26.5} x2={-66} y2={-46} text="Ø75 ±0,2" anchor="end" />
          <Leader x1={-6.4} y1={-47.4} x2={-66} y2={-62} text="R50 (ponta da aba)" anchor="end" />
          <Leader x1={6.4} y1={-47.4} x2={22} y2={-66} text="R9 (3×)" />
          <Leader x1={-39.7} y1={21.5} x2={-66} y2={36} text="3 × Ø5,5 H12" tol="(+0,12/0)" anchor="end" />
          <Leader x1={-40.4} y1={-14.7} x2={-66} y2={-20} text="PCD Ø86 ±0,2" anchor="end" />
          <Leader x1={-4.95} y1={-4.95} x2={-60} y2={-4} text="furo frontal Ø14" anchor="end" />
          <Leader x1={2.8} y1={2.8} x2={12} y2={60} text="eixo Ø8 h6" />
          <path d={`M${a0[0]},${a0[1]} A58,58 0 0 1 ${a1[0]},${a1[1]}`} fill="none" stroke={INK} strokeWidth={0.22 / 1.15} />
          <Txt x={t[0] + 1} y={t[1]} size={3.2}>3 × 120°</Txt>
        </View>

        <Table
          x={20}
          y={192}
          cols={[{ w: 70, label: "FURAÇÃO / FIXAÇÃO" }, { w: 105, label: "ESPECIFICAÇÃO" }]}
          rowH={5.8}
          rows={[
            ["Furos de fixação", "3 × Ø5,5 H12 (+0,12 / 0), atravessantes"],
            ["Círculo primitivo (PCD)", "Ø86 ±0,2"],
            ["Divisão angular", "3 × 120° ±0,5°"],
            ["Posição axial das abas", "10 ±0,3 da face frontal"],
            ["Prisioneiros", "M5 × 16, rosca 6g, porca sextavada M5"],
            ["Concentricidade furos/eixo", "Ø0,3 em relação ao eixo (A)"],
            ["Envelope sobre as abas", "Ø100 (R50 máx.)"],
          ]}
        />
        <Table
          x={215}
          y={192}
          cols={[{ w: 70, label: "COTA PRINCIPAL" }, { w: 105, label: "VALOR · TOLERÂNCIA" }]}
          rowH={6}
          rows={[
            ["Diâmetro da carcaça", `Ø75 ±0,2  (parede 1,5)`],
            ["Comprimento da carcaça", "108 ±0,3"],
            ["Comprimento total (com eixo)", "153 ±0,5"],
            ["Eixo livre (face → ponta)", "45 ±0,3"],
            ["Diâmetro do eixo", "Ø8 h6 (0 / −0,009)"],
            ["Chato da ponta", "7,0 (0 / −0,1) × 18"],
            ["Boss do rolamento (interno)", `Ø${G.cupRo * 2} / alojamento Ø22 H7`],
          ]}
        />
      </Sheet>
    </DrawingFrame>
  );
}
