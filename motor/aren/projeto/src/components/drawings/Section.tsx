import { G, rotorOutline, sectorPath, slotPath } from "../../lib/geometry";
import { Arrow, CL, DrawingFrame, INK, Leader, Sheet, Txt, View, useS } from "./svgKit";
import { ORDER, PartSection } from "./partGraphics";

function CrossBB() {
  const s = useS();
  const sw = 0.4 / s;
  const ring = `M${G.canRo},0 A${G.canRo},${G.canRo} 0 1 1 ${-G.canRo},0 A${G.canRo},${G.canRo} 0 1 1 ${G.canRo},0 Z M${G.canRi},0 A${G.canRi},${G.canRi} 0 1 0 ${-G.canRi},0 A${G.canRi},${G.canRi} 0 1 0 ${G.canRi},0 Z`;
  return (
    <g stroke={INK} strokeWidth={sw}>
      <path d={ring} fill="url(#hs)" fillRule="evenodd" />
      <path d={sectorPath(0, 0, G.magRi, G.magRo, -60, 60)} fill="url(#hm)" />
      <path d={sectorPath(0, 0, G.magRi, G.magRo, 120, 240)} fill="url(#hm)" />
      <path d={rotorOutline(0, 0, G.coreR, G.slotR, 12, G.slotHalf, 0)} fill="url(#hs)" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={slotPath(0, 0, G.coreR, G.slotR, i * 30, G.slotHalf)} fill="url(#hc)" />
      ))}
      <circle r={G.shaftR} fill="url(#hs)" />
      <circle r={G.slotR - 4} fill="none" strokeWidth={0.15 / s} stroke="#8e939a" strokeDasharray={`${1.5 / s} ${1 / s}`} />
      <g stroke="none">
        <rect x={-4} y={-35.2} width={8} height={4.4} fill="#fff" />
        <rect x={-4} y={30.8} width={8} height={4.4} fill="#fff" />
        <text x={0} y={-31.6} fontSize={4 / s} textAnchor="middle" fontWeight={800} fill="#b91c1c">N</text>
        <text x={0} y={34.4} fontSize={4 / s} textAnchor="middle" fontWeight={800} fill="#1d4ed8">S</text>
      </g>
      <CL x1={-44} y1={0} x2={44} y2={0} />
      <CL x1={0} y1={-44} x2={0} y2={44} />
      <Leader x1={-19.2} y1={-27.4} x2={-44} y2={-36} text="Ímã (ferrite)" anchor="end" />
      <Leader x1={-34.5} y1={12.6} x2={-46} y2={26} text="Carcaça (aço)" anchor="end" />
      <Leader x1={19.6} y1={-23.4} x2={36} y2={-32} text="Entreferro 1,0" />
      <Leader x1={21.2} y1={-12.3} x2={36} y2={8} text="Ranhura + cobre" />
      <Leader x1={6.5} y1={-24.1} x2={14} y2={-46} text="Dente (aço-Si)" />
      <Leader x1={2} y1={2} x2={10} y2={46} text="Eixo Ø8" />
    </g>
  );
}

export default function Section() {
  return (
    <DrawingFrame filename="MEC-004-corte">
      <Sheet title="CORTE / SEÇÃO · ROTOR, ESTATOR E ROLAMENTOS" code="MEC-004" scale="A–A 1,25:1 · B–B 1,9:1" material="hachuras por material">
        <Txt x={20} y={22} size={4} weight={700}>CORTE A–A (longitudinal, pelo eixo e pelo centro dos polos)</Txt>
        <Txt x={270} y={22} size={4} weight={700}>CORTE B–B (x = 55 mm)</Txt>

        <View x={62} y={110} s={1.15}>
          {ORDER.map((id) => (id === 12 ? null : <PartSection key={id} id={id} />))}
          <CL x1={-14} y1={0} x2={158} y2={0} />
          {/* plano B–B */}
          <g stroke="#b91c1c" strokeWidth={0.5 / 1.15} strokeDasharray={`${5 / 1.15} ${1 / 1.15} ${1 / 1.15} ${1 / 1.15}`}>
            <line x1={55} y1={-50} x2={55} y2={50} />
          </g>
          <Arrow x={61} y={-50} dx={1} dy={0} />
          <Arrow x={61} y={50} dx={1} dy={0} />
          <Txt x={52} y={-52} size={4} weight={700} fill="#b91c1c">B</Txt>
          <Txt x={52} y={56} size={4} weight={700} fill="#b91c1c">B</Txt>

          <Leader x1={45} y1={-33.5} x2={20} y2={-60} text="ESTATOR (carcaça + ímãs)" anchor="start" />
          <Leader x1={72} y1={-24} x2={78} y2={-60} text="ROTOR (pacote + enrolamento)" />
          <Leader x1={103} y1={-10} x2={96} y2={-47} text="ROLAMENTO 608-2Z" anchor="start" />
          <Leader x1={135} y1={-2} x2={118} y2={-30} text="EIXO Ø8 h6" anchor="start" />
          <Leader x1={31} y1={-30.5} x2={-9} y2={-48} text="ENTREFERRO 1,0" anchor="start" />
          <Leader x1={11.5} y1={9} x2={-8} y2={24} text="COMUTADOR (12 delgas)" anchor="end" />
          <Leader x1={18} y1={16} x2={-8} y2={34} text="ESCOVAS (rebatidas 90°)" anchor="end" />
          <Leader x1={3} y1={5.5} x2={-8} y2={14} text="BUCHA SINTERIZADA" anchor="end" />
          <Leader x1={2} y1={28} x2={-8} y2={44} text="TAMPA TRASEIRA (fenólico)" anchor="end" />
        </View>

        <View x={318} y={112} s={1.55}>
          <CrossBB />
        </View>
        <Txt x={318} y={192} size={3} anchor="middle" fill="#4b5157" italic>Vista de x = 55 para −x (olhando a traseira)</Txt>

        {/* legenda de hachuras */}
        <Txt x={20} y={196} size={3.4} weight={700}>LEGENDA DE MATERIAIS (HACHURA)</Txt>
        {[
          ["hs", "Aço / aço-silício"],
          ["hc", "Cobre (enrolamento, delgas)"],
          ["hm", "Ímã de ferrite"],
          ["hb", "Bronze sinterizado"],
          ["hk", "Carbono-grafite"],
          ["hp", "Fenólico / isolante"],
          ["hv", "Rolamento (aço cromo)"],
        ].map(([id, t], i) => (
          <g key={id} transform={`translate(${20 + (i % 4) * 52} ${202 + Math.floor(i / 4) * 9})`}>
            <rect width={10} height={5.5} fill={`url(#${id})`} stroke={INK} strokeWidth={0.3} />
            <text x={12} y={4} fontSize={2.7} fill={INK}>{t}</text>
          </g>
        ))}
        <g fontSize={2.9} fill={INK}>
          <text x={20} y={228}>• O plano A–A atravessa o centro de uma ranhura do rotor: o cobre aparece como faixa entre o pacote e o entreferro.</text>
          <text x={20} y={233.5}>• Estator = carcaça de aço (retorno do fluxo) + 2 ímãs de ferrite, 120° cada, zona neutra a 90° onde ficam as escovas.</text>
          <text x={20} y={239}>• Rolamento 608-2Z no lado do eixo (carga da ventoinha) e bucha sinterizada no lado do comutador.</text>
          <text x={20} y={244.5}>• Entreferro nominal 1,0 mm (rotor Ø60 / ímã Ø62); folga axial 0,2–0,5 mm.</text>
        </g>
      </Sheet>
    </DrawingFrame>
  );
}
