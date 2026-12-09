import type { ReactNode } from "react";
import { Sheet } from "../drawings/svgKit";
import { Coil, Dot, Lamp, Pole, T, W, col } from "./symbols";
import type { Ctl, Mode, Motor } from "./controlSim";

interface P { motor: Motor; mode: Mode; c: Ctl; T: number }

interface Item {
  t: "nc" | "no" | "coil" | "lamp";
  tag: string;
  term?: string;
  kind?: "pb" | "ovl" | "tm";
  closed?: (c: Ctl) => boolean;
  par?: Item;
  color?: string;
  note?: string;
}
interface Branch { x: number; off?: number; items: Item[] }

const nc = (tag: string, term: string, closed: (c: Ctl) => boolean, kind?: Item["kind"]): Item => ({ t: "nc", tag, term, closed, kind });
const no = (tag: string, term: string, closed: (c: Ctl) => boolean, kind?: Item["kind"]): Item => ({ t: "no", tag, term, closed, kind });

function build(mode: Mode): Branch[] {
  const k1aux = no("K1", "13-14", (c) => c.k1);
  const b1: Branch = {
    x: 45,
    off: 27,
    items: [
      nc("S0", "11-12", (c) => !c.s0, "pb"),
      nc("F2", "95-96", (c) => !c.ovl, "ovl"),
      { ...no("S1", "13-14", (c) => c.s1, "pb"), par: no("K1", "13-14", (c) => c.k1) },
      { t: "coil", tag: "K1", note: "contator principal" },
    ],
  };
  if (mode === "direct") {
    return [
      b1,
      { x: 150, items: [k1aux, { t: "lamp", tag: "H1", color: "#16a34a", note: "motor ligado" }] },
      { x: 215, items: [no("F2", "97-98", (c) => c.ovl), { t: "lamp", tag: "H2", color: "#dc2626", note: "falha" }] },
    ];
  }
  return [
    b1,
    { x: 125, items: [k1aux, nc("K3", "21-22", (c) => !c.k3), { t: "coil", tag: "KT1", note: "temporizador" }] },
    { x: 190, items: [k1aux, nc("K3", "21-22", (c) => !c.k3), nc("KT1", "55-56", (c) => !c.ktOut, "tm"), { t: "coil", tag: "K2", note: "estágio 1" }] },
    {
      x: 255,
      off: 27,
      items: [k1aux, nc("K2", "21-22", (c) => !c.k2), { ...no("KT1", "67-68", (c) => c.ktOut, "tm"), par: no("K3", "13-14", (c) => c.k3) }, { t: "coil", tag: "K3", note: "estágio 2" }],
    },
    { x: 335, items: [k1aux, { t: "lamp", tag: "H1", color: "#16a34a" }] },
    { x: 365, items: [no("K2", "13-14", (c) => c.k2), { t: "lamp", tag: "H2", color: "#e8a15c" }] },
    { x: 395, items: [no("K3", "13-14", (c) => c.k3), { t: "lamp", tag: "H3", color: "#2563eb" }] },
  ];
}

const RT = 45, RB = 208, Y0 = 64, ST = 36;

function Contact({ it, x, cy, flow, c, left }: { it: Item; x: number; cy: number; flow: boolean; c: Ctl; left: boolean }) {
  const closed = it.closed!(c);
  const isNc = it.t === "nc";
  const tx = left ? x - 11 : x + 5;
  const anchor = left ? "end" : "start";
  return (
    <g>
      <Pole x={x} y={cy - 11} len={22} closed={closed} onTop={flow} nc={isNc} />
      {it.kind === "pb" && left && (
        <g stroke={col(flow && closed)} strokeWidth={0.4}>
          <line x1={x - 1} y1={cy} x2={x - 7} y2={cy} strokeDasharray="1 0.8" />
          <line x1={x - 7} y1={cy - 2.5} x2={x - 7} y2={cy + 2.5} strokeWidth={0.7} />
        </g>
      )}
      {it.kind === "ovl" && <rect x={x - 8} y={cy - 2.8} width={5} height={5.6} fill="#fff" stroke={col(flow)} strokeWidth={0.4} />}
      {it.kind === "tm" && <path d={`M${x - 8.5},${cy + 2} a2.6,2.6 0 0 1 5.2,0`} fill="none" stroke={col(flow)} strokeWidth={0.45} />}
      <T x={tx} y={cy - 0.5} anchor={anchor} weight={700} size={3}>{it.tag}</T>
      <T x={tx} y={cy + 3.6} anchor={anchor} size={2.2} fill="#4b5157">{it.term}</T>
    </g>
  );
}

function BranchView({ b, c, T: tset }: { b: Branch; c: Ctl; T: number }) {
  const els: ReactNode[] = [];
  let flow = c.q1;
  let lastY = RT;
  const x = b.x;
  els.push(<Dot key="d0" x={x} y={RT} on={c.q1} />);
  b.items.forEach((it, k) => {
    const cy = Y0 + k * ST;
    const top = cy - 11, bot = cy + 11;
    if (it.t === "coil") {
      els.push(<W key={`w${k}`} p={[[x, lastY], [x, cy - 6.5]]} on={flow} />);
      els.push(<Coil key={`c${k}`} x={x} y={cy} label={it.tag} on={flow} />);
      els.push(<W key={`wb${k}`} p={[[x, cy + 6.5], [x, RB]]} on={flow} />);
      els.push(<Dot key="d1" x={x} y={RB} on={flow} />);
      if (it.note) els.push(<T key="n" x={x} y={RB + 6} anchor="middle" size={2.4} fill="#4b5157">{it.note}</T>);
      if (it.tag === "KT1") els.push(<T key="kt" x={x} y={cy + 12} anchor="middle" size={2.4} fill={c.ktOn ? "#16a34a" : "#4b5157"}>{c.ktOn ? `${c.kt.toFixed(1)} s` : "T = "}</T>);
      return;
    }
    if (it.t === "lamp") {
      els.push(<W key={`w${k}`} p={[[x, lastY], [x, cy - 5]]} on={flow} />);
      els.push(<Lamp key={`l${k}`} x={x} y={cy} label={it.tag} on={flow} color={it.color} />);
      els.push(<W key={`wb${k}`} p={[[x, cy + 5], [x, RB]]} on={flow} />);
      els.push(<Dot key="d1" x={x} y={RB} on={flow} />);
      if (it.note) els.push(<T key="n" x={x} y={RB + 6} anchor="middle" size={2.4} fill="#4b5157">{it.note}</T>);
      return;
    }
    if (it.par) {
      const off = b.off ?? 27;
      const a = it.closed!(c), bb = it.par.closed!(c);
      els.push(<W key={`w${k}`} p={[[x, lastY], [x, top]]} on={flow} />);
      els.push(<W key={`pt${k}`} p={[[x, top - 3], [x + off, top - 3], [x + off, top]]} on={flow} />);
      els.push(<Dot key={`pd${k}`} x={x} y={top - 3} on={flow} />);
      els.push(<Contact key={`a${k}`} it={it} x={x} cy={cy} flow={flow} c={c} left />);
      els.push(<Contact key={`b${k}`} it={it.par} x={x + off} cy={cy} flow={flow} c={c} left={false} />);
      els.push(<W key={`pb${k}`} p={[[x + off, bot], [x + off, bot + 3], [x, bot + 3]]} on={flow && bb} />);
      els.push(<W key={`pa${k}`} p={[[x, bot], [x, bot + 3]]} on={flow && a} />);
      els.push(<Dot key={`pe${k}`} x={x} y={bot + 3} on={flow && (a || bb)} />);
      flow = flow && (a || bb);
      lastY = bot + 3;
      return;
    }
    const closed = it.closed!(c);
    els.push(<W key={`w${k}`} p={[[x, lastY], [x, top]]} on={flow} />);
    els.push(<Contact key={`c${k}`} it={it} x={x} cy={cy} flow={flow} c={c} left />);
    flow = flow && closed;
    lastY = bot;
  });
  void tset;
  return <g>{els}</g>;
}

export default function Ladder({ motor, mode, c, T: tset }: P) {
  const ac = motor === "ac";
  const bs = build(mode);
  const lastX = bs[bs.length - 1].x + 11;
  const names = ac
    ? { k2: "K2 (estrela Y)", k3: "K3 (triângulo Δ)" }
    : { k2: "K2 (estágio 1, via Rp)", k3: "K3 (estágio 2, direto)" };
  return (
    <Sheet
      title={mode === "direct" ? "ESQUEMA DE COMANDO · PARTIDA DIRETA" : ac ? "ESQUEMA DE COMANDO · PARTIDA ESTRELA-TRIÂNGULO" : "ESQUEMA DE COMANDO · PARTIDA EM 2 ESTÁGIOS"}
      code="ELE-004"
      scale="s/ escala"
      project={ac ? "REFERÊNCIA TRIFÁSICA · COMANDO" : "MOTOR CC 12 V · COMANDO DO RELÉ DE POTÊNCIA"}
      subtitle="Comando vertical (norma ABNT/IEC): botões, selo, intertravamento e temporização"
    >
      <T x={20} y={22} size={4} weight={700}>{mode === "direct" ? "COMANDO — PARTIDA DIRETA" : ac ? "COMANDO — ESTRELA-TRIÂNGULO COM TEMPORIZADOR KT1" : "COMANDO — 2 ESTÁGIOS COM TEMPORIZADOR KT1"}</T>
      {/* barramentos */}
      <W p={[[22, RT], [lastX, RT]]} on={c.q1} w={0.9} />
      <W p={[[22, RB], [lastX, RB]]} on={c.q1} w={0.9} />
      <T x={22} y={RT - 3} size={3} weight={700}>{ac ? "F (fase 220 V) · F1 2 A" : "+12 V · F1 5 A"}</T>
      <T x={22} y={RB + 12} size={3} weight={700}>{ac ? "N (neutro)" : "0 V (chassi)"}</T>
      {bs.map((b, i) => (
        <BranchView key={i} b={b} c={c} T={tset} />
      ))}
      <T x={22} y={230} size={2.9} weight={700}>LEITURA DO ESQUEMA</T>
      {(mode === "direct"
        ? [
            "• S0 (NF) e F2 (NF) em série cortam o comando; S1 (NA) energiza K1 e o contato 13-14 de K1 faz o selo (autorretenção).",
            "• H1 sinaliza motor ligado; o contato 97-98 de F2 acende H2 quando o relé térmico dispara.",
          ]
        : [
            `• S1 energiza K1 (selo). KT1 e ${names.k2} partem juntos (via K1 13-14 e K3 21-22); após T = ${tset.toFixed(1)} s KT1 abre 55-56 e fecha 67-68.`,
            `• ${names.k2} cai, seu contato NF 21-22 fecha e energiza ${names.k3} (selada por 13-14); o NF de K3 desliga KT1 e ${names.k2}.`,
            "• Intertravamento: K2 e K3 jamais energizam juntos (NF 21-22 cruzados). H1/H2/H3 sinalizam K1/K2/K3.",
          ]
      ).map((t, i) => (
        <T key={i} x={22} y={235.5 + i * 5} size={2.6}>{t}</T>
      ))}
    </Sheet>
  );
}
