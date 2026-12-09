import { useState } from "react";
import Assembly from "./drawings/Assembly";
import Detail from "./drawings/Detail";
import Exploded from "./drawings/Exploded";
import Section from "./drawings/Section";
import Dimensional from "./drawings/Dimensional";
import Drilling from "./drawings/Drilling";
import Bench from "./drawings/Bench";
import { cn } from "../utils/cn";

const SUB = [
  { id: "conj", label: "Desenho de conjunto", hint: "motor montado + lista de peças" },
  { id: "det", label: "Desenho de detalhe", hint: "cada peça com tolerâncias" },
  { id: "exp", label: "Vista explodida", hint: "ordem de montagem (animada)" },
  { id: "cut", label: "Corte / seção", hint: "rotor, estator e rolamentos" },
  { id: "dim", label: "Desenho dimensional", hint: "carcaça, flange, eixo, furação" },
  { id: "fur", label: "Plano de furação", hint: "coordenadas PCD e ajustes ISO" },
  { id: "bench", label: "Conjunto da bancada", hint: "suportes 3D, luva, disco Ø300" },
] as const;

export default function Mechanical() {
  const [sub, setSub] = useState<(typeof SUB)[number]["id"]>("conj");
  const cur = SUB.find((s) => s.id === sub)!;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {SUB.map((s) => (
            <button key={s.id} onClick={() => setSub(s.id)} className={cn("rounded-lg border px-3 py-2 text-left transition", sub === s.id ? "border-amber-400/60 bg-amber-400/[0.07] text-amber-200" : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600")}>
              <div className="text-xs font-semibold">{s.label}</div>
              <div className="text-[10px] text-slate-500">{s.hint}</div>
            </button>
          ))}
        </div>
        <p className="max-w-md text-[11px] text-slate-500">Folhas A3 em SVG vetorial · cotas em mm · 1º diedro · use o zoom ou baixe o SVG para imprimir ({cur.label.toLowerCase()}).</p>
      </div>
      {sub === "conj" && <Assembly />}
      {sub === "det" && <Detail />}
      {sub === "exp" && <Exploded />}
      {sub === "cut" && <Section />}
      {sub === "dim" && <Dimensional />}
      {sub === "fur" && <Drilling />}
      {sub === "bench" && <Bench />}
    </div>
  );
}
