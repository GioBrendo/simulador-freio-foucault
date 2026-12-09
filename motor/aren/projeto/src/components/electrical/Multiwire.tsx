import type { ReactNode } from "react";
import { Sheet, Table } from "../drawings/svgKit";
import { Coil, Diode, Dot, MotorSym, Pole, T, Thermal, W, col } from "./symbols";
import type { Ctl, Mode, Motor, Stage } from "./controlSim";

interface P { motor: Motor; mode: Mode; c: Ctl; stage: Stage }

function Pole3({ xs, y, len = 22, closed, onTop, tag }: { xs: number[]; y: number; len?: number; closed: boolean; onTop?: boolean; tag: string }) {
  const ym = y + len / 2;
  return (
    <g>
      {xs.map((x) => (
        <Pole key={x} x={x} y={y} len={len} closed={closed} onTop={onTop} />
      ))}
      <line x1={xs[0]} y1={ym} x2={xs[xs.length - 1]} y2={ym} stroke="#6a7076" strokeWidth={0.3} strokeDasharray="1.2 0.8" />
      <T x={xs[0] - 6} y={ym + 1} anchor="end" weight={700}>{tag}</T>
    </g>
  );
}

const Notes = ({ x, y, lines, title }: { x: number; y: number; lines: string[]; title: string }) => (
  <g>
    <T x={x} y={y} size={3.2} weight={700}>{title}</T>
    {lines.map((t, i) => (
      <T key={i} x={x} y={y + 7 + i * 5.2} size={2.7}>{t}</T>
    ))}
  </g>
);

/* ---------------- trifásico direto ---------------- */
function AcDirect({ c }: P) {
  const xs = [60, 80, 100];
  const live = c.q1 && c.k1 && !c.ovl;
  const els: ReactNode[] = [];
  xs.forEach((x, i) => {
    els.push(
      <T key={`l${i}`} x={x} y={25} anchor="middle" weight={700} size={3.4}>{["L1", "L2", "L3"][i]}</T>,
      <W key={`a${i}`} p={[[x, 28], [x, 40]]} on={c.q1} />,
      <W key={`b${i}`} p={[[x, 62], [x, 72]]} on={c.q1} />,
      <W key={`c${i}`} p={[[x, 94], [x, 104]]} on={c.q1 && c.k1} />,
      <Thermal key={`t${i}`} x={x} y={104} w={7} h={10} on={c.q1 && c.k1} />,
      <W key={`d${i}`} p={[[x, 114], [x, 176]]} on={live} />,
      <T key={`u${i}`} x={x + 2.5} y={140} size={2.6}>{["U", "V", "W"][i]}</T>
    );
  });
  return (
    <Sheet title="DIAGRAMA MULTIFILAR · PARTIDA DIRETA (TRIFÁSICO)" code="ELE-003" scale="s/ escala" project="REFERÊNCIA TRIFÁSICA · PARTIDA DIRETA" subtitle="Circuito de potência: fases, contator e relé térmico">
      <T x={20} y={16} size={4} weight={700}>CIRCUITO DE POTÊNCIA</T>
      {els}
      <Pole3 xs={xs} y={40} closed onTop={c.q1} tag="Q1" />
      <Pole3 xs={xs} y={72} closed={c.k1} onTop={c.q1} tag="K1" />
      <T x={54} y={112} anchor="end" weight={700}>F2</T>
      <MotorSym x={80} y={180} r={22} label="M" sub="3~" on={live} />
      <T x={110} y={170} size={2.8}>Motor</T>
      <T x={110} y={175} size={2.8}>trifásico</T>
      <Notes x={160} y={44} title="LEGENDA E NOTAS" lines={[
        "Q1  disjuntor-motor / seccionadora tripolar com fusíveis",
        "K1  contator tripolar (bobina A1–A2 · ver ELE-004)",
        "F2  relé térmico de sobrecarga (ajuste = In)",
        "M   motor de indução ligado em Y ou Δ conforme a placa",
        "",
        "• Corrente de partida direta ≈ 6 a 8 × In.",
        "• Contatos de potência (1-2, 3-4, 5-6) e auxiliar (13-14).",
        "• Verde = condutor energizado na simulação.",
      ]} />
    </Sheet>
  );
}

/* ---------------- estrela-triângulo ---------------- */
function AcYD({ c, stage }: P) {
  const xs = [60, 80, 100];
  const live = c.q1 && c.k1 && !c.ovl;
  const run = live && (c.k2 || c.k3);
  const els: ReactNode[] = [];
  xs.forEach((x, i) => {
    els.push(
      <T key={`l${i}`} x={x} y={25} anchor="middle" weight={700} size={3.4}>{["L1", "L2", "L3"][i]}</T>,
      <W key={`a${i}`} p={[[x, 28], [x, 36]]} on={c.q1} />,
      <W key={`b${i}`} p={[[x, 58], [x, 66]]} on={c.q1} />,
      <W key={`c${i}`} p={[[x, 88], [x, 98]]} on={c.q1 && c.k1} />,
      <Thermal key={`t${i}`} x={x} y={98} w={7} h={10} on={c.q1 && c.k1} />,
      <W key={`d${i}`} p={[[x, 108], [x, 168]]} on={live} />,
      <T key={`tn${i}`} x={x + 2.5} y={116} size={2.4}>{["1", "3", "5"][i]}</T>
    );
  });
  // taps para K3
  const taps = [122, 128, 134];
  const k3x = [140, 160, 180];
  const lanes = [199, 204, 209];
  const toX = [100, 60, 80]; // W2, U2, V2
  xs.forEach((x, i) => {
    els.push(
      <W key={`tp${i}`} p={[[x, taps[i]], [k3x[i], taps[i]], [k3x[i], 140]]} on={live} />,
      <Dot key={`td${i}`} x={x} y={taps[i]} on={live} />,
      <W key={`ln${i}`} p={[[k3x[i], 162], [k3x[i], lanes[i]], [toX[i], lanes[i]]]} on={live && c.k3} />,
      <Dot key={`ld${i}`} x={toX[i]} y={lanes[i]} on={live && c.k3} />
    );
  });
  // enrolamentos
  const wnd = live && (c.k2 || c.k3);
  xs.forEach((x, i) => {
    els.push(
      <circle key={`ct${i}`} cx={x} cy={170} r={1.4} fill="#fff" stroke={col(live)} strokeWidth={0.5} />,
      <T key={`ctl${i}`} x={x - 3} y={169} anchor="end" size={2.4} weight={700}>{["U1", "V1", "W1"][i]}</T>,
      <rect key={`w${i}`} x={x - 3} y={173} width={6} height={17} fill="#fff" stroke={col(wnd)} strokeWidth={0.5} />,
      <W key={`wb${i}`} p={[[x, 190], [x, 194]]} on={wnd} />,
      <circle key={`cb${i}`} cx={x} cy={194.5} r={1.4} fill="#fff" stroke={col(wnd)} strokeWidth={0.5} />,
      <T key={`cbl${i}`} x={x - 3} y={197} anchor="end" size={2.4} weight={700}>{["U2", "V2", "W2"][i]}</T>,
      <W key={`wd${i}`} p={[[x, 196], [x, 214]]} on={wnd} />,
      <W key={`ke${i}`} p={[[x, 236], [x, 241]]} on={live && c.k2} />
    );
  });
  return (
    <Sheet title="DIAGRAMA MULTIFILAR · PARTIDA ESTRELA-TRIÂNGULO" code="ELE-003" scale="s/ escala" project="REFERÊNCIA TRIFÁSICA · PARTIDA ESTRELA-TRIÂNGULO" subtitle="Contatores K1 (rede), K2 (estrela), K3 (triângulo) e relé térmico F2">
      <T x={20} y={16} size={4} weight={700}>CIRCUITO DE POTÊNCIA Y–Δ</T>
      {els}
      <Pole3 xs={xs} y={36} len={22} closed onTop={c.q1} tag="Q1" />
      <Pole3 xs={xs} y={66} len={22} closed={c.k1} onTop={c.q1} tag="K1" />
      <T x={54} y={106} anchor="end" weight={700}>F2</T>
      <Pole3 xs={k3x} y={140} len={22} closed={c.k3} onTop={live} tag="K3" />
      <Pole3 xs={xs} y={214} len={22} closed={c.k2} onTop={wnd} tag="K2" />
      <W p={[[60, 241], [100, 241]]} on={live && c.k2} />
      <Dot x={80} y={241} on={live && c.k2} />
      <T x={110} y={244} size={2.6}>ponto de estrela</T>
      <rect x={46} y={161} width={68} height={42} fill="none" stroke="#6a7076" strokeWidth={0.3} strokeDasharray="2 1.5" />
      <T x={48} y={159.5} size={2.4} fill="#6a7076">M 3~ — caixa de ligação (6 bornes)</T>
      {run && null}
      <T x={20} y={250} size={2.6} fill="#4b5157">K3 liga U1→W2, V1→U2, W1→V2 (triângulo) · K2 curto-circuita W2·U2·V2 (estrela)</T>

      <Table
        x={215}
        y={40}
        cols={[{ w: 40, label: "ESTADO" }, { w: 28, label: "K1" }, { w: 28, label: "K2" }, { w: 28, label: "K3" }, { w: 70, label: "LIGAÇÃO" }]}
        rowH={6.5}
        fs={2.8}
        rows={[
          ["Repouso", "aberto", "aberto", "aberto", "—"],
          ["Partida", "fechado", "fechado", "aberto", "Y · 1/√3 da tensão"],
          ["Transição", "fechado", "aberto", "aberto", "tempo morto ≈ 100 ms"],
          ["Regime", "fechado", "aberto", "fechado", "Δ · tensão plena"],
        ]}
      />
      <rect x={215} y={46.5 + 6.5 * (stage === "off" ? 0 : stage === "star" ? 1 : stage === "trans" ? 2 : 3)} width={194} height={6.5} fill="#16a34a" opacity={0.2} />
      <Notes x={215} y={80} title="NOTAS" lines={[
        "• K2 e K3 jamais podem fechar juntos (curto entre fases):",
        "  intertravamento por contatos NF 21-22 cruzados (ELE-004).",
        "• Corrente de partida em Y ≈ 1/3 da partida direta.",
        "• Temporizador KT1 (retardo na energização) define a",
        "  troca Y→Δ, em geral quando o motor atinge ~90 % da rpm.",
        "• Condutores K1/F2: In;  K2: ≈ 0,58·In/√3... (menor);",
        "  K3: 0,58·In (corrente de fase).",
        "• Verde = condutor energizado na simulação.",
      ]} />
    </Sheet>
  );
}

/* ---------------- CC: partida direta ---------------- */
function DcDirect({ c }: P) {
  const bat = c.q1;
  const live = bat && c.k1 && !c.ovl;
  return (
    <Sheet title="DIAGRAMA MULTIFILAR · POTÊNCIA E COMANDO (CC 12 V)" code="ELE-003" scale="s/ escala" subtitle="Partida direta com relé de potência K1, fusível F1 e diodo de roda livre D1">
      <T x={20} y={22} size={4} weight={700}>PARTIDA DIRETA — MOTOR CC 12 V</T>
      {/* bateria */}
      <g stroke="#101215" strokeWidth={0.6}>
        <line x1={31} y1={180} x2={49} y2={180} strokeWidth={1.2} />
        <line x1={35} y1={185} x2={45} y2={185} strokeWidth={2.4} />
        <line x1={31} y1={190} x2={49} y2={190} strokeWidth={1.2} />
        <line x1={35} y1={195} x2={45} y2={195} strokeWidth={2.4} />
      </g>
      <T x={26} y={179} anchor="end" weight={700} fill="#b91c1c">+</T>
      <T x={26} y={198} anchor="end" weight={700} fill="#1d4ed8">−</T>
      <T x={26} y={212} size={2.8} weight={700}>BAT 12 V</T>
      <W p={[[40, 180], [40, 60], [98, 60]]} on={bat} />
      <rect x={98} y={57} width={20} height={6} fill="#fff" stroke={col(bat)} strokeWidth={0.5} />
      <line x1={100} y1={60} x2={116} y2={60} stroke={col(bat)} strokeWidth={0.4} />
      <T x={108} y={54} anchor="middle" size={2.8} weight={700}>F1 30 A</T>
      <W p={[[118, 60], [189, 60]]} on={bat} />
      <Pole x={200} y={49} len={22} rot closed={c.k1} onTop={bat} />
      <T x={200} y={46} anchor="middle" weight={700}>K1 (30–87)</T>
      <W p={[[211, 60], [260, 60], [260, 114]]} on={live} />
      {/* comando */}
      <Dot x={150} y={60} on={bat} />
      <W p={[[150, 60], [150, 92]]} on={bat} />
      <rect x={138} y={92} width={24} height={16} fill="#fff" stroke={col(bat)} strokeWidth={0.5} />
      <T x={150} y={98.5} anchor="middle" size={2.6} weight={700}>S0/S1</T>
      <T x={150} y={103} anchor="middle" size={2.2}>ELE-004</T>
      <W p={[[150, 108], [150, 123.5]]} on={c.k1} />
      <Coil x={150} y={130} label="K1" on={c.k1} a1="86" a2="85" />
      <W p={[[150, 136.5], [150, 240]]} on={c.k1} />
      <polyline points="158,130 200,130 200,66" fill="none" stroke="#6a7076" strokeWidth={0.35} strokeDasharray="1.6 1" />
      {/* motor */}
      <MotorSym x={260} y={130} r={16} label="M" sub="CC" on={live} />
      <T x={282} y={128} size={2.8} weight={700}>Motor CC</T>
      <T x={282} y={133} size={2.6}>12 V · PM</T>
      <W p={[[260, 146], [260, 240]]} on={live} />
      <W p={[[40, 195], [40, 240], [260, 240]]} on={live} />
      <Dot x={150} y={240} on={c.k1} />
      <Dot x={260} y={240} on={live} />
      {/* diodo */}
      <Dot x={260} y={90} on={live} />
      <W p={[[260, 90], [310, 90], [310, 110]]} on={false} />
      <Diode x={310} y={110} up on={false} />
      <W p={[[310, 120], [310, 200], [260, 200]]} on={false} />
      <Dot x={260} y={200} on={live} />
      <T x={318} y={118} size={2.8} weight={700}>D1</T>
      <T x={318} y={123} size={2.4}>roda livre</T>
      <Notes x={330} y={150} title="NOTAS" lines={[
        "• Cabo 6 mm² (potência);",
        "  comando 1,5 mm².",
        "• F1 junto ao polo (+).",
        "• D1 absorve o pico",
        "  indutivo ao abrir K1.",
        "• Retorno pelo chassi (−).",
      ]} />
      <T x={60} y={230} size={2.7} fill="#4b5157">Verde = condutor energizado · linha tracejada = acoplamento mecânico bobina → contato</T>
    </Sheet>
  );
}

/* ---------------- CC: dois estágios ---------------- */
function DcTwo({ c }: P) {
  const bat = c.q1;
  const l1 = bat && c.k1;
  const mon = l1 && (c.k2 || c.k3) && !c.ovl;
  return (
    <Sheet title="DIAGRAMA MULTIFILAR · PARTIDA EM 2 ESTÁGIOS (CC 12 V)" code="ELE-003" scale="s/ escala" subtitle="K1 principal · K2 estágio via resistor Rp · K3 estágio direto (análogo CC da partida Y–Δ)">
      <T x={20} y={22} size={4} weight={700}>PARTIDA EM 2 ESTÁGIOS — REDUÇÃO DA CORRENTE DE PARTIDA</T>
      <g stroke="#101215" strokeWidth={0.6}>
        <line x1={31} y1={180} x2={49} y2={180} strokeWidth={1.2} />
        <line x1={35} y1={185} x2={45} y2={185} strokeWidth={2.4} />
        <line x1={31} y1={190} x2={49} y2={190} strokeWidth={1.2} />
        <line x1={35} y1={195} x2={45} y2={195} strokeWidth={2.4} />
      </g>
      <T x={26} y={179} anchor="end" weight={700} fill="#b91c1c">+</T>
      <T x={26} y={198} anchor="end" weight={700} fill="#1d4ed8">−</T>
      <T x={26} y={212} size={2.8} weight={700}>BAT 12 V</T>
      <W p={[[40, 180], [40, 60], [98, 60]]} on={bat} />
      <rect x={98} y={57} width={20} height={6} fill="#fff" stroke={col(bat)} strokeWidth={0.5} />
      <line x1={100} y1={60} x2={116} y2={60} stroke={col(bat)} strokeWidth={0.4} />
      <T x={108} y={54} anchor="middle" size={2.8} weight={700}>F1 30 A</T>
      <W p={[[118, 60], [149, 60]]} on={bat} />
      <Pole x={160} y={49} len={22} rot closed={c.k1} onTop={bat} />
      <T x={160} y={46} anchor="middle" weight={700}>K1</T>
      <W p={[[171, 60], [290, 60], [290, 80]]} on={l1} />
      <Dot x={240} y={60} on={l1} />
      <W p={[[240, 60], [240, 80]]} on={l1} />
      {/* ramo K2 + Rp */}
      <Pole x={240} y={80} len={22} closed={c.k2} onTop={l1} />
      <T x={236} y={92} anchor="end" weight={700}>K2</T>
      <W p={[[240, 102], [240, 112]]} on={l1 && c.k2} />
      <rect x={237} y={112} width={6} height={16} fill={l1 && c.k2 ? "#fef3c7" : "#fff"} stroke={col(l1 && c.k2)} strokeWidth={0.5} />
      <T x={236} y={121} anchor="end" weight={700}>Rp</T>
      <T x={236} y={125.5} anchor="end" size={2.4}>0,25 Ω/100 W</T>
      <W p={[[240, 128], [240, 150]]} on={l1 && c.k2} />
      {/* ramo K3 */}
      <Pole x={290} y={80} len={22} closed={c.k3} onTop={l1} />
      <T x={294} y={92} weight={700}>K3</T>
      <W p={[[290, 102], [290, 150]]} on={l1 && c.k3} />
      <W p={[[240, 150], [290, 150]]} on={mon} />
      <Dot x={240} y={150} on={mon} />
      <Dot x={290} y={150} on={mon} />
      <W p={[[265, 150], [265, 174]]} on={mon} />
      <MotorSym x={265} y={190} r={16} label="M" sub="CC" on={mon} />
      <W p={[[265, 206], [265, 245], [40, 245], [40, 195]]} on={mon} />
      <Dot x={265} y={225} on={mon} />
      <W p={[[290, 150], [340, 150], [340, 165]]} on={false} />
      <Diode x={340} y={165} up on={false} />
      <W p={[[340, 175], [340, 225], [265, 225]]} on={false} />
      <T x={348} y={172} size={2.8} weight={700}>D1</T>
      <Notes x={62} y={90} title="FUNCIONAMENTO" lines={[
        "1) K1 + K2: motor parte através de Rp",
        "   (I ≈ 12/(0,4+0,6+0,02) ≈ 12 A).",
        "2) Após KT1 (≈ 2 s) K2 abre e K3 fecha",
        "   (intertravados): Rp é curto-circuitada.",
        "3) Regime: K1 + K3, tensão plena.",
        "",
        "• Bobinas K1, K2, K3 (12 V): ver ELE-004.",
        "• Alternativa eletrônica: soft-start PWM.",
      ]} />
      <T x={62} y={236} size={2.7} fill="#4b5157">Verde = energizado</T>
    </Sheet>
  );
}

export default function Multiwire(p: P) {
  if (p.motor === "ac") return p.mode === "direct" ? <AcDirect {...p} /> : <AcYD {...p} />;
  return p.mode === "direct" ? <DcDirect {...p} /> : <DcTwo {...p} />;
}

