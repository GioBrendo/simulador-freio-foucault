import { useState } from "react";
import { Btn, Seg, Slider, Toggle } from "./ui";
import { DrawingFrame } from "./drawings/svgKit";
import { stageOf, useControl, type Mode, type Motor } from "./electrical/controlSim";
import Wiring from "./electrical/Wiring";
import SingleLine from "./electrical/SingleLine";
import Multiwire from "./electrical/Multiwire";
import Ladder from "./electrical/Ladder";
import Functional from "./electrical/Functional";
import { cn } from "../utils/cn";

const SUB = [
  { id: "lig", label: "Diagrama de ligação", hint: "bornes · estrela/triângulo" },
  { id: "uni", label: "Diagrama unifilar", hint: "alimentação e proteção" },
  { id: "mul", label: "Diagrama multifilar", hint: "fases, contatores, relés" },
  { id: "cmd", label: "Esquema de comando", hint: "partida direta · Y-Δ" },
  { id: "fun", label: "Diagrama funcional", hint: "lógica de acionamento" },
] as const;

function Lamp({ on, color, label }: { on: boolean; color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
      <span className={cn("h-3.5 w-3.5 rounded-full border border-slate-600 transition", on && "shadow-[0_0_10px_2px]")} style={{ background: on ? color : "#101215", boxShadow: on ? `0 0 10px 2px ${color}88` : undefined }} />
      {label}
    </div>
  );
}

export default function Electrical() {
  const [motor, setMotor] = useState<Motor>("dc");
  const [mode, setMode] = useState<Mode>("direct");
  const [T, setT] = useState(3);
  const [sub, setSub] = useState<(typeof SUB)[number]["id"]>("mul");
  const { c, act } = useControl(mode, T);
  const stage = stageOf(c, mode);
  const ac = motor === "ac";
  const props = { motor, mode, c, stage, T };
  const stageText = {
    off: "Desligado",
    run: "Em regime (partida direta)",
    star: ac ? "Partida em ESTRELA (K1+K2) — contando KT1" : "Estágio 1 (K1+K2) — via resistor Rp",
    trans: "Transição (K2 aberto, K3 ainda não fechou)",
    delta: ac ? "Regime em TRIÂNGULO (K1+K3)" : "Regime — estágio 2 (K1+K3), Rp curto-circuitado",
  }[stage];

  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs leading-relaxed text-amber-100/90">
        <b className="text-amber-300">Observação técnica:</b> o motor da bancada é de <b>corrente contínua com ímã permanente (2 bornes)</b>. A partida <b>estrela-triângulo</b> é própria de motores <b>trifásicos de indução (6 bornes)</b>.
        Por isso cada diagrama traz as duas versões: <b>CC 12 V (motor real)</b>, com o análogo de partida reduzida em 2 estágios (resistor Rp), e a <b>referência trifásica Y–Δ</b>. A simulação de comando abaixo atua em todos os diagramas.
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-3 rounded-[10px] border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Motor</div>
              <Seg size="sm" value={motor} onChange={setMotor} options={[{ v: "dc", label: "CC 12 V (real)" }, { v: "ac", label: "Trifásico (referência)" }]} />
            </div>
            <div>
              <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Partida</div>
              <Seg size="sm" value={mode} onChange={setMode} options={[{ v: "direct", label: "Direta" }, { v: "reduced", label: ac ? "Estrela-triângulo" : "2 estágios (Rp)" }]} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Btn tone="ok" className="px-4 py-2 select-none" onPointerDown={() => act.s1(true)} onPointerUp={() => act.s1(false)} onPointerLeave={() => act.s1(false)}>▶ LIGA (S1)</Btn>
            <Btn tone="danger" className="px-4 py-2 select-none" onPointerDown={() => act.s0(true)} onPointerUp={() => act.s0(false)} onPointerLeave={() => act.s0(false)}>■ DESLIGA (S0)</Btn>
            <Btn tone={c.ovl ? "warn" : "default"} onClick={() => act.ovl(!c.ovl)}>{c.ovl ? "↺ Rearmar F2" : "⚡ Simular sobrecarga (F2)"}</Btn>
            <Toggle checked={c.q1} onChange={act.q1} label={ac ? "Q1 ligado" : "Chave geral ligada"} />
          </div>
          {mode === "reduced" && <Slider label="Tempo do temporizador KT1" value={T} min={1} max={10} step={0.5} unit="s" onChange={setT} fmt={(v) => v.toFixed(1)} />}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2">
            <Lamp on={c.k1} color="#22c55e" label="K1" />
            {mode === "reduced" && <Lamp on={c.k2} color="#e8a15c" label={ac ? "K2 (Y)" : "K2 (Rp)"} />}
            {mode === "reduced" && <Lamp on={c.k3} color="#3b82f6" label={ac ? "K3 (Δ)" : "K3"} />}
            <Lamp on={c.ovl} color="#ef4444" label="F2 disparado" />
            <span className="ml-auto font-mono text-[11px] font-medium text-amber-300">{stageText}</span>
          </div>
        </div>
        <div className="rounded-[10px] border border-slate-800 bg-slate-900/60 p-4 text-xs leading-relaxed text-slate-400">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Como usar</div>
          Segure <b className="text-emerald-300">LIGA (S1)</b> por um instante: K1 faz o selo e permanece ligado. {mode === "reduced" ? <>Após o tempo de KT1 ocorre a troca automática de estágio (<b>{ac ? "Y→Δ" : "Rp→direto"}</b>) com intertravamento K2/K3.</> : <>O motor passa a funcionar em partida direta.</>} <b className="text-rose-300">DESLIGA (S0)</b> ou o disparo de <b className="text-amber-300">F2</b> cortam o comando.
          <br />
          Os condutores energizados ficam <b className="text-emerald-400">verdes</b> em todos os diagramas (unifilar, multifilar, comando e funcional) e acompanham o estado de cada contator em tempo real.
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUB.map((s) => (
          <button key={s.id} onClick={() => setSub(s.id)} className={cn("rounded-lg border px-3 py-2 text-left transition", sub === s.id ? "border-amber-400/60 bg-amber-400/[0.07] text-amber-200" : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600")}>
            <div className="text-xs font-semibold">{s.label}</div>
            <div className="text-[10px] text-slate-500">{s.hint}</div>
          </button>
        ))}
      </div>

      <DrawingFrame filename={`ELE-${sub}-${motor}-${mode}`}>
        {sub === "lig" && <Wiring {...props} />}
        {sub === "uni" && <SingleLine {...props} />}
        {sub === "mul" && <Multiwire {...props} />}
        {sub === "cmd" && <Ladder {...props} />}
        {sub === "fun" && <Functional {...props} />}
      </DrawingFrame>
    </div>
  );
}
