import type { ReactNode } from "react";
import { Sheet } from "../drawings/svgKit";
import { Dot, Fuse, MotorSym, Slash3, T, W, col } from "./symbols";
import type { Ctl, Mode, Motor } from "./controlSim";

interface P { motor: Motor; mode: Mode; c: Ctl }

function Blk({ x, y, w = 26, h = 12, tag, note, on }: { x: number; y: number; w?: number; h?: number; tag: string; note: string; on?: boolean }) {
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height={h} fill={on ? "#dcfce7" : "#fff"} stroke={col(on)} strokeWidth={0.6} />
      <T x={x} y={y + h / 2 + 1.2} anchor="middle" weight={700} size={3.4}>{tag}</T>
      <T x={x + w / 2 + 4} y={y + h / 2 + 1}>{note}</T>
    </g>
  );
}

export default function SingleLine({ motor, mode, c }: P) {
  const ac = motor === "ac";
  const X = 90;
  const els: ReactNode[] = [];
  let y = 40;
  let on = c.q1;
  const seg = (len: number, three: boolean, onSeg: boolean) => {
    els.push(<W key={`w${y}`} p={[[X, y], [X, y + len]]} on={onSeg} />);
    if (three) els.push(<Slash3 key={`s${y}`} x={X} y={y + len / 2} />);
    y += len;
  };
  const item = (tag: string, note: string, pass: boolean, w = 26) => {
    seg(10, ac, on);
    els.push(<Blk key={tag} x={X} y={y} w={w} tag={tag} note={note} on={on && pass} />);
    y += 12;
    on = on && pass;
  };

  // fonte
  if (ac) {
    els.push(<circle key="src" cx={X} cy={32} r={7} fill="#fff" stroke={col(c.q1)} strokeWidth={0.6} />, <T key="srct" x={X} y={34} anchor="middle" size={6} weight={700}>~</T>);
    els.push(<T key="srcl" x={X + 12} y={31} weight={700}>REDE 3~ · 380 V · 60 Hz</T>, <T key="srcl2" x={X + 12} y={35.5} size={2.6}>(L1, L2, L3 + PE)</T>);
    y = 39;
  } else {
    els.push(
      <g key="bat" stroke={col(c.q1)} strokeWidth={0.7}>
        <line x1={X - 8} y1={28} x2={X + 8} y2={28} />
        <line x1={X - 4} y1={32} x2={X + 4} y2={32} strokeWidth={1.8} />
        <line x1={X - 8} y1={36} x2={X + 8} y2={36} />
      </g>
    );
    els.push(<T key="bl" x={X + 12} y={31} weight={700}>BATERIA 12 V · 60 Ah</T>, <T key="bl2" x={X + 12} y={35.5} size={2.6}>(+) positivo · retorno pelo chassi</T>);
    y = 38;
  }

  if (ac) {
    item("Q1", "Disjuntor-motor / seccionadora com fusíveis F1", c.q1);
    item("K1", "Contator principal (AC-3) — rede → motor", c.k1);
    item("F2", "Relé de sobrecarga térmico (ajuste = In)", !c.ovl);
  } else {
    seg(10, false, on);
    els.push(<Fuse key="f1" x={X} y={y} len={12} on={on} tag="F1 · fusível lâmina 30 A" />);
    y += 12;
    item("S", "Chave geral / seccionadora da bateria", c.q1);
    item("K1", "Relé de potência 40 A (30–87)", c.k1);
  }

  // estágios
  const motorOn = ac ? c.k1 && !c.ovl && (mode === "direct" || c.k2 || c.k3) : c.k1 && (mode === "direct" || c.k2 || c.k3);
  const stageBlock = mode === "reduced";
  if (stageBlock) {
    const y0 = y + 10;
    seg(10, ac, on);
    const live = on;
    els.push(<Dot key="nd" x={X} y={y0} on={live} />);
    // ramo 1
    const yk = y0 + 6;
    els.push(
      <W key="r1" p={[[X, y0], [X - 28, y0], [X - 28, yk]]} on={live} />,
      <Blk key="k2" x={X - 28} y={yk} w={22} tag="K2" note="" on={live && c.k2} />,
      <T key="k2n" x={X - 42} y={yk + 7} anchor="end" size={2.8}>{ac ? "K2 · estrela (Y)" : "K2 · via Rp"}</T>
    );
    els.push(
      <W key="r2" p={[[X, y0], [X + 28, y0], [X + 28, yk]]} on={live} />,
      <Blk key="k3" x={X + 28} y={yk} w={22} tag="K3" note="" on={live && c.k3} />,
      <T key="k3n" x={X + 42} y={yk + 7} size={2.8}>{ac ? "K3 · triângulo (Δ)" : "K3 · direto (curto em Rp)"}</T>
    );
    const yj = yk + 12 + 10;
    els.push(
      <W key="j1" p={[[X - 28, yk + 12], [X - 28, yj], [X, yj]]} on={live && c.k2} />,
      <W key="j2" p={[[X + 28, yk + 12], [X + 28, yj], [X, yj]]} on={live && c.k3} />
    );
    if (!ac) els.push(<rect key="rp" x={X - 31} y={yk + 13} width={6} height={0} />);
    els.push(<Dot key="jn" x={X} y={yj} on={motorOn} />);
    y = yj;
    on = motorOn;
    els.push(
      <rect key="box" x={X - 62} y={y0 - 5} width={124} height={yj - y0 + 9} fill="none" stroke="#6a7076" strokeWidth={0.3} strokeDasharray="2 1.5" />,
      <T key="bt" x={X - 60} y={y0 - 1.5} size={2.4} fill="#6a7076">{ac ? "partida estrela-triângulo (K2/K3 + KT1)" : "partida em 2 estágios (Rp + KT1)"}</T>
    );
  }
  const mY = y + 22;
  seg(22, ac, motorOn && on);
  els.push(<MotorSym key="m" x={X} y={mY} r={11} label="M" sub={ac ? "3~" : "CC"} on={motorOn} />);
  els.push(<T key="ml" x={X + 15} y={mY - 1} weight={700}>{ac ? "Motor de indução trifásico" : "Motor CC 12 V · ímã permanente"}</T>, <T key="ml2" x={X + 15} y={mY + 3.5} size={2.6}>{ac ? "6 bornes · Y–Δ" : "90–150 W · 8–14 A nominal"}</T>);
  if (!ac) {
    els.push(
      <W key="gnd" p={[[X, mY + 11], [X, mY + 24]]} on={motorOn} />,
      <g key="g" stroke="#101215" strokeWidth={0.5}>
        <line x1={X - 6} y1={mY + 24} x2={X + 6} y2={mY + 24} />
        <line x1={X - 4} y1={mY + 26.5} x2={X + 4} y2={mY + 26.5} />
        <line x1={X - 2} y1={mY + 29} x2={X + 2} y2={mY + 29} />
      </g>,
      <T key="gt" x={X + 10} y={mY + 28} size={2.6}>retorno pelo chassi/negativo da bateria (cabo ≥ 6 mm²)</T>
    );
  }

  return (
    <Sheet title="DIAGRAMA UNIFILAR · ALIMENTAÇÃO E PROTEÇÃO" code="ELE-002" scale="s/ escala" project={ac ? "REFERÊNCIA TRIFÁSICA · PARTIDA DIRETA / ESTRELA-TRIÂNGULO" : "MOTOR CC 12 V · ÍMÃ PERMANENTE (ELETROVENTILADOR)"} subtitle={ac ? "Linha traço-corte = 3 condutores (L1 L2 L3)" : "Condutor único + retorno pelo chassi"}>
      <T x={20} y={22} size={4} weight={700}>{ac ? "UNIFILAR — MOTOR TRIFÁSICO" : "UNIFILAR — MOTOR CC 12 V"}</T>
      {els}
      <g transform="translate(250 40)">
        <T x={0} y={0} size={3.4} weight={700}>DIMENSIONAMENTO DA PROTEÇÃO</T>
        {(ac
          ? [
              "• Q1: disjuntor-motor curva D ou fusível gG/aM ≈ 1,5–2 × In.",
              "• K1 (e K2/K3): categoria AC-3; K2 ≈ 1/3 de K1 (só corrente em Y).",
              "• F2: relé térmico classe 10, ajustado em 1,0 × In do motor.",
              "• Cabos: seção pela corrente + queda de tensão ≤ 4 %.",
              "• PE: condutor de proteção ligado à carcaça do motor.",
            ]
          : [
              `• F1: fusível lâmina 30 A (2,5 × In) — ver curva I²t no simulador.`,
              "• In = 8–14 A · I partida = 25–40 A (< 0,3 s) · I vazio 1,5–3 A.",
              "• K1: relé automotivo 40 A / 12 V (30–87), bobina 85/86 com F2 5 A.",
              "• Cabos 6 mm² (≤ 2 m); terminais crimpados e estanhados.",
              "• D1: diodo roda livre (ou supressor RC) em paralelo ao motor.",
              mode === "reduced" ? "• Rp 0,25 Ω/100 W por 2 s limita a partida a ≈ 18 A (pico igual na comutação)." : "• Alternativa: soft-start PWM (rampa 2 s) com MOSFET 60 A.",
            ]
        ).map((t, i) => (
          <T key={i} x={0} y={8 + i * 6} size={2.8}>{t}</T>
        ))}
        <T x={0} y={52} size={3.2} weight={700}>ESTADO DA SIMULAÇÃO</T>
        <T x={0} y={58} size={2.8}>Q1: {c.q1 ? "ligado" : "desligado"}   K1: {c.k1 ? "fechado" : "aberto"}   F2: {c.ovl ? "DISPARADO" : "normal"}</T>
        {mode === "reduced" && <T x={0} y={64} size={2.8}>K2: {c.k2 ? "fechado" : "aberto"}   K3: {c.k3 ? "fechado" : "aberto"}   KT1: {c.ktOn ? `${c.kt.toFixed(1)} s` : "—"}</T>}
        <T x={0} y={72} size={2.7} fill="#16a34a" weight={700}>Verde = condutor energizado</T>
      </g>
    </Sheet>
  );
}
