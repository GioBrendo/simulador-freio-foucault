import { useEffect, useState } from "react";
import { PARTS, STEPS } from "../../lib/geometry";
import { Balloon, CL, DrawingFrame, Sheet, Table, Txt, View } from "./svgKit";
import { PartSection } from "./partGraphics";
import { Btn } from "../ui";
import { cn } from "../../utils/cn";

// balão: [bx, by, tx, ty] em coordenadas montadas
const BAL: Record<number, [number, number, number, number]> = {
  1: [40, -64, 40, -37.5],
  13: [102, -66, 96.7, -49],
  14: [114, -62, 99, -45],
  2: [55, -56, 55, -35],
  3: [72, -48, 68, -35.5],
  4: [118, -40, 118, -4],
  5: [64, -48, 64, -12],
  6: [46, -48, 46, -25],
  7: [19, -32, 19, -9],
  8: [103, -28, 103, -10.5],
  9: [6, -26, 5, -6],
  10: [4, -50, 4, -30],
  11: [24, -42, 20, -21],
  12: [-8, -34, -3, -18],
  15: [128, -30, 109, -8],
  16: [132, -92, 132, -76],
};

export default function Exploded() {
  const [n, setN] = useState(0);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => {
      setN((v) => {
        if (v >= STEPS.length) {
          setPlay(false);
          return v;
        }
        return v + 1;
      });
    }, 1500);
    return () => clearInterval(id);
  }, [play]);

  const stepOf = (id: number) => PARTS.find((p) => p.id === id)!.step;
  const cur = n > 0 ? STEPS[n - 1] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-slate-800 bg-slate-900/60 p-3">
        <Btn tone="primary" onClick={() => { if (n >= STEPS.length) setN(0); setPlay((p) => !p); }}>{play ? "❚❚ Pausar" : "▶ Reproduzir montagem"}</Btn>
        <Btn onClick={() => { setPlay(false); setN((v) => Math.max(0, v - 1)); }}>◀ Passo</Btn>
        <Btn onClick={() => { setPlay(false); setN((v) => Math.min(STEPS.length, v + 1)); }}>Passo ▶</Btn>
        <Btn onClick={() => { setPlay(false); setN(0); }}>↺ Explodir tudo</Btn>
        <div className="ml-2 flex flex-wrap gap-1">
          {STEPS.map((s) => (
            <button key={s.n} onClick={() => { setPlay(false); setN(s.n); }} className={cn("h-7 w-7 rounded-full border text-xs font-bold transition", n === s.n ? "border-amber-300 bg-amber-400 text-[#17130c]" : n > s.n ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300" : "border-slate-700 text-slate-400 hover:bg-slate-800")}>
              {s.n}
            </button>
          ))}
        </div>
        <div className="basis-full text-xs text-slate-400">
          {cur ? (<><b className="text-amber-300">Passo {cur.n} — {cur.title}:</b> {cur.text}</>) : "Todas as peças separadas ao longo do eixo. Use os passos para ver cada componente entrando na ordem de montagem."}
        </div>
      </div>

      <DrawingFrame filename="MEC-003-explodida">
        <Sheet title="VISTA EXPLODIDA · ORDEM DE MONTAGEM" code="MEC-003" scale="0,68:1 (reduzida)" material="ver lista de peças (MEC-001)">
          <Txt x={20} y={22} size={4} weight={700}>VISTA EXPLODIDA EM CORTE — eixo horizontal, peças deslocadas ao longo do eixo</Txt>
          <View x={221} y={104} s={0.68}>
            <CL x1={-310} y1={0} x2={290} y2={0} />
            {PARTS.map((p) => {
              const assembled = stepOf(p.id) <= n;
              const active = cur?.ids.includes(p.id);
              const bal = BAL[p.id];
              return (
                <g
                  key={p.id}
                  style={{
                    transform: `translateX(${assembled ? 0 : p.offset * 0.78}px)`,
                    transition: "transform 1s cubic-bezier(.4,0,.2,1), opacity .4s",
                    filter: active ? "drop-shadow(0 0 3px #06b6d4)" : undefined,
                    opacity: !assembled && p.id === 16 && n < 9 ? 0.75 : 1,
                  }}
                >
                  <PartSection id={p.id} />
                  {bal && (
                    <g style={{ opacity: assembled && !active ? 0 : 1, transition: "opacity .4s" }}>
                      <Balloon n={p.id} x={bal[0]} y={bal[1]} tx={bal[2]} ty={bal[3]} dashed={p.id === 3} />
                    </g>
                  )}
                </g>
              );
            })}
          </View>
          {/* trilhas de montagem */}
          <Txt x={20} y={156} size={3.4} weight={700}>SEQUÊNCIA DE MONTAGEM</Txt>
          {n > 0 && <rect x={20} y={159 + 6 * n} width={390} height={6} fill="#a5f3fc" opacity={0.7} />}
          <Table
            x={20}
            y={159}
            cols={[{ w: 14, label: "PASSO" }, { w: 52, label: "OPERAÇÃO" }, { w: 22, label: "ITENS" }, { w: 302, label: "DESCRIÇÃO" }]}
            rowH={6}
            rows={STEPS.map((s) => [String(s.n), s.title, s.ids.join(", "), s.text])}
          />
          <g fontSize={2.9} fill="#101215">
            <text x={20} y={229}>• Desmontagem = ordem inversa. Os itens 3 (grampos) e 11 (escovas) são mostrados rebatidos; o item 16 (ventoinha) é opcional.</text>
            <text x={20} y={234.5}>• Peças deslocadas ao longo do eixo na ordem inversa da montagem: terminais e tampa para a esquerda; rolamento, prisioneiros, arruela e ventoinha para a direita.</text>
          </g>
        </Sheet>
      </DrawingFrame>
    </div>
  );
}
