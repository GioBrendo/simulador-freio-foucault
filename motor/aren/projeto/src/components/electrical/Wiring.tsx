import { useState } from "react";
import { sectorPath, pt } from "../../lib/geometry";
import { Sheet, Table } from "../drawings/svgKit";
import { Dot, Fuse, Pole, T, W } from "./symbols";
import type { Ctl, Mode, Motor, Stage } from "./controlSim";
import { Btn } from "../ui";

interface P { motor: Motor; mode: Mode; c: Ctl; stage: Stage }

function DcWiring({ c, mode }: P) {
  const [rev, setRev] = useState(false);
  const pw = c.q1 && c.k1 && !c.ovl && (mode === "direct" || c.k2 || c.k3);
  const cx = 120, cy = 100;
  const wireT1 = rev ? "#15181b" : "#dc2626";
  const wireT2 = rev ? "#dc2626" : "#15181b";
  const flowAnim = (p: string, rev2?: boolean) =>
    pw && (
      <polyline points={p} fill="none" stroke="#4ade80" strokeWidth={0.8} strokeDasharray="1.4 4" strokeLinecap="round">
        <animate attributeName="stroke-dashoffset" from={rev2 ? "-11" : "0"} to={rev2 ? "0" : "-11"} dur="0.6s" repeatCount="indefinite" />
      </polyline>
    );
  return (
    <>
      <Sheet title="DIAGRAMA DE LIGAÇÃO · BORNES E POLARIDADE" code="ELE-001" scale="s/ escala" material="—" subtitle="Motor CC de ímã permanente — 2 bornes (T1/T2). Estrela-triângulo não se aplica a CC (ver painel trifásico).">
        <T x={20} y={22} size={4} weight={700}>LIGAÇÃO DO MOTOR CC 12 V (visto de cima, em corte esquemático)</T>
        {/* motor */}
        <circle cx={cx} cy={cy} r={42} fill="#f1f5f9" stroke="#101215" strokeWidth={0.7} />
        <path d={sectorPath(cx, cy, 32, 38, -60, 60)} fill="#fecaca" stroke="#101215" strokeWidth={0.4} />
        <path d={sectorPath(cx, cy, 32, 38, 120, 240)} fill="#bfdbfe" stroke="#101215" strokeWidth={0.4} />
        <T x={cx} y={cy - 33.2} anchor="middle" weight={800} size={4} fill="#b91c1c">N</T>
        <T x={cx} y={cy + 37} anchor="middle" weight={800} size={4} fill="#1d4ed8">S</T>
        <circle cx={cx} cy={cy} r={30} fill="#fff" stroke="#101215" strokeWidth={0.5} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = pt(cx, cy, 20, i * 30), b = pt(cx, cy, 30, i * 30);
          return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#b45309" strokeWidth={1.1} />;
        })}
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={sectorPath(cx, cy, 6, 9.5, i * 30 + 2, i * 30 + 28)} fill="#e8a15c" stroke="#78350f" strokeWidth={0.25} />
        ))}
        <rect x={cx - 22} y={cy - 2.8} width={12} height={5.6} fill="#15181b" />
        <rect x={cx + 10} y={cy - 2.8} width={12} height={5.6} fill="#15181b" />
        <T x={cx - 16} y={cy - 5} anchor="middle" size={2.3}>escova</T>
        <T x={cx + 16} y={cy - 5} anchor="middle" size={2.3}>escova</T>
        <T x={cx} y={cy + 22} anchor="middle" size={2.4} fill="#4b5157">armadura (rotor)</T>
        <polyline points={`${cx - 22},${cy} ${cx - 62},${cy}`} stroke={wireT1} strokeWidth={1.1} fill="none" />
        <polyline points={`${cx + 22},${cy} ${cx + 62},${cy}`} stroke={wireT2} strokeWidth={1.1} fill="none" />
        {[[cx - 62, "T1", wireT1], [cx + 62, "T2", wireT2]].map(([x, l, col]) => (
          <g key={l as string}>
            <rect x={(x as number) - 4} y={cy - 4} width={8} height={8} fill="#e8e6df" stroke="#101215" strokeWidth={0.5} />
            <circle cx={x as number} cy={cy} r={1.4} fill={col as string} />
            <T x={x as number} y={cy - 6} anchor="middle" weight={700}>{l}</T>
          </g>
        ))}
        {/* cabos externos */}
        <polyline points={`${cx - 62},${cy + 4} ${cx - 62},215 ${cx - 16},215`} stroke={wireT1} strokeWidth={1.1} fill="none" />
        <polyline points={`${cx + 62},${cy + 4} ${cx + 62},215 ${cx + 16},215`} stroke={wireT2} strokeWidth={1.1} fill="none" />
        {flowAnim(`${cx - 16},215 ${cx - 62},215 ${cx - 62},${cy + 4}`, !rev ? false : true)}
        <rect x={cx - 66} y={140} width={8} height={16} fill="#fff" />
        <Fuse x={cx - 62} y={138} len={12} on={pw} tag="F1 30 A" />
        <rect x={cx - 66} y={164} width={8} height={26} fill="#fff" />
        <Pole x={cx - 62} y={166} len={22} closed={pw} onTop={c.q1} />
        <T x={cx - 70} y={179} anchor="end" weight={700}>K1</T>
        {/* bateria */}
        <g stroke="#101215" strokeWidth={0.6}>
          <line x1={cx - 16} y1={215} x2={cx - 12} y2={215} />
          <line x1={cx - 12} y1={208} x2={cx - 12} y2={222} strokeWidth={1.2} />
          <line x1={cx - 8} y1={211} x2={cx - 8} y2={219} strokeWidth={2.4} />
          <line x1={cx - 4} y1={208} x2={cx - 4} y2={222} strokeWidth={1.2} />
          <line x1={cx} y1={211} x2={cx} y2={219} strokeWidth={2.4} />
          <line x1={cx + 4} y1={208} x2={cx + 4} y2={222} strokeWidth={1.2} />
          <line x1={cx + 8} y1={211} x2={cx + 8} y2={219} strokeWidth={2.4} />
          <line x1={cx + 8} y1={215} x2={cx + 16} y2={215} />
        </g>
        <T x={cx - 20} y={212} anchor="end" weight={700} fill={rev ? "#1d4ed8" : "#b91c1c"}>{rev ? "−" : "+"}</T>
        <T x={cx + 20} y={212} weight={700} fill={rev ? "#b91c1c" : "#1d4ed8"}>{rev ? "+" : "−"}</T>
        <T x={cx} y={232} anchor="middle" weight={700}>BATERIA 12 V</T>
        <T x={cx} y={150} anchor="middle" size={3.4} weight={700} fill={rev ? "#b45309" : "#047857"}>{rev ? "↺ anti-horário" : "↻ horário"}</T>
        <T x={cx} y={155} anchor="middle" size={2.4} fill="#4b5157">(visto do lado do eixo)</T>

        {/* circuito equivalente */}
        <T x={250} y={40} size={3.4} weight={700}>CIRCUITO EQUIVALENTE DA ARMADURA</T>
        <W p={[[250, 60], [268, 60]]} on={pw} />
        <rect x={268} y={57} width={20} height={6} fill="#fff" stroke="#101215" strokeWidth={0.5} />
        <T x={278} y={55} anchor="middle" size={2.6}>Ra 0,40 Ω</T>
        <W p={[[288, 60], [296, 60]]} on={pw} />
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M${296 + k * 6},60 a3,3 0 0 1 6,0`} fill="none" stroke="#101215" strokeWidth={0.5} />
        ))}
        <T x={308} y={55} anchor="middle" size={2.6}>La 0,5 mH</T>
        <W p={[[320, 60], [338, 60]]} on={pw} />
        <circle cx={346} cy={60} r={8} fill="#fff" stroke="#101215" strokeWidth={0.5} />
        <T x={346} y={61} anchor="middle" size={3} weight={700}>E</T>
        <T x={346} y={52} anchor="middle" size={2.4}>+</T>
        <W p={[[354, 60], [376, 60]]} on={pw} />
        <circle cx={250} cy={60} r={1.6} fill="#fff" stroke="#dc2626" strokeWidth={0.6} />
        <circle cx={376} cy={60} r={1.6} fill="#fff" stroke="#15181b" strokeWidth={0.6} />
        <T x={250} y={68} anchor="middle" weight={700}>T1</T>
        <T x={376} y={68} anchor="middle" weight={700}>T2</T>
        <T x={346} y={74} anchor="middle" size={2.6}>E = Ke·ω</T>
        <T x={250} y={81} size={2.9}>V = Ra·I + La·dI/dt + Ke·ω   ·   T = Kt·I</T>
        <T x={250} y={86} size={2.7} fill="#4b5157">Ke = Kt = 37,2 mN·m/A (em SI, numericamente iguais)</T>

        <Table
          x={250}
          y={94}
          cols={[{ w: 22, label: "BORNE" }, { w: 24, label: "COR" }, { w: 112, label: "FUNÇÃO" }]}
          rowH={6}
          fs={2.7}
          rows={[
            ["T1", rev ? "preto" : "vermelho", rev ? "negativo (−) → sentido anti-horário" : "positivo (+) → sentido horário"],
            ["T2", rev ? "vermelho" : "preto", rev ? "positivo (+)" : "negativo (−) / retorno pelo chassi"],
            ["F1", "—", "fusível lâmina 30 A no cabo positivo, junto à bateria"],
            ["K1", "85/86/30/87", "relé 40 A: bobina 12 V · contatos 30–87"],
            ["D1", "—", "diodo de roda livre 1N5408 em antiparalelo ao motor"],
          ]}
        />
        <T x={250} y={136} size={2.9} weight={700}>REGRAS DE LIGAÇÃO</T>
        {[
          "• Para inverter o sentido de giro, inverta a polaridade em T1/T2 (ou use 2 relés SPDT em ponte H).",
          "• Cabo ≥ 6 mm² (corrente de partida 25–40 A) e queda máxima de 0,3 V no total.",
          "• Zona neutra: as escovas ficam a 90° elétricos dos polos; não girar a tampa.",
          "• Motor de ímã permanente NÃO possui bobina de campo: não há ligação série/shunt.",
          "• Estrela-triângulo é partida de motor trifásico (6 bornes); aqui a redução de corrente",
          "  de partida é feita com resistor Rp ou PWM (soft-start).",
        ].map((t, i) => (
          <T key={i} x={250} y={142 + i * 5.6} size={2.7}>{t}</T>
        ))}
        <Dot x={cx - 62} y={215} on={pw} />
      </Sheet>
      <div className="mt-2 flex gap-2">
        <Btn tone={!rev ? "primary" : "default"} onClick={() => setRev(false)}>Polaridade normal (↻)</Btn>
        <Btn tone={rev ? "primary" : "default"} onClick={() => setRev(true)}>Polaridade invertida (↺)</Btn>
      </div>
    </>
  );
}

function Panel({ x, kind, active }: { x: number; kind: "star" | "delta" | "yd"; active: boolean }) {
  const px = x + 36, py = 62;
  const xs = [px, px + 22, px + 44];
  const top = ["W2", "U2", "V2"];
  const bot = ["U1", "V1", "W1"];
  const title = kind === "star" ? "ESTRELA (Y)" : kind === "delta" ? "TRIÂNGULO (Δ)" : "PARTIDA Y–Δ (6 CABOS)";
  const jum = { stroke: "#b45309", strokeWidth: 1.8, strokeLinecap: "round" as const };
  const wc = px + 22; // centro do bloco
  return (
    <g>
      <rect x={x} y={30} width={124} height={176} fill="none" stroke={active ? "#16a34a" : "#101215"} strokeWidth={active ? 1.2 : 0.35} rx={1.5} />
      <T x={x + 62} y={37} anchor="middle" weight={700} size={3.2}>{title}</T>
      <rect x={px - 8} y={py - 8} width={60} height={32} fill="#e8e6df" stroke="#101215" strokeWidth={0.5} />
      {xs.map((xx, i) => (
        <g key={i}>
          <circle cx={xx} cy={py} r={3} fill="#fff" stroke="#101215" strokeWidth={0.5} />
          <circle cx={xx} cy={py + 16} r={3} fill="#fff" stroke="#101215" strokeWidth={0.5} />
          <T x={xx} y={py + 1} anchor="middle" size={2.2} weight={700}>{top[i]}</T>
          <T x={xx} y={py + 17} anchor="middle" size={2.2} weight={700}>{bot[i]}</T>
        </g>
      ))}
      {kind === "star" && <line x1={xs[0]} y1={py - 4.6} x2={xs[2]} y2={py - 4.6} {...jum} />}
      {kind === "star" && xs.map((xx) => <line key={xx} x1={xx} y1={py - 3} x2={xx} y2={py - 4.6} stroke="#b45309" strokeWidth={0.8} />)}
      {kind === "delta" && xs.map((xx) => <line key={xx} x1={xx} y1={py + 3} x2={xx} y2={py + 13} {...jum} />)}
      {kind === "yd" && xs.map((xx, i) => (
        <g key={i}>
          <line x1={xx} y1={py - 3} x2={xx} y2={py - 14} stroke="#101215" strokeWidth={0.6} />
          <T x={xx} y={py - 16} anchor="middle" size={2.4} weight={700}>{4 + i}</T>
        </g>
      ))}
      {(kind === "yd" ? xs : xs).map((xx, i) => (
        <g key={i}>
          <line x1={xx} y1={py + 19} x2={xx} y2={py + 30} stroke="#101215" strokeWidth={0.6} />
          <T x={xx} y={py + 34} anchor="middle" size={2.6} weight={700}>{kind === "yd" ? i + 1 : ["L1", "L2", "L3"][i]}</T>
        </g>
      ))}
      <T x={wc} y={py + 40} anchor="middle" size={2.4} fill="#4b5157">{kind === "star" ? "ponte W2–U2–V2" : kind === "delta" ? "pontes U1–W2 · V1–U2 · W1–V2" : "sem pontes: K2/K3 no painel"}</T>
      {/* esquema dos enrolamentos */}
      {kind === "star" && (
        <g stroke="#101215" strokeWidth={0.6} fill="#fff">
          {[0, 120, 240].map((a, i) => {
            const e = pt(wc, 140, 24, a), m1 = pt(wc, 140, 9, a), m2 = pt(wc, 140, 19, a);
            return (
              <g key={a}>
                <line x1={wc} y1={140} x2={m1[0]} y2={m1[1]} />
                <line x1={m2[0]} y1={m2[1]} x2={e[0]} y2={e[1]} />
                <rect x={0} y={0} width={0} height={0} />
                <line x1={m1[0]} y1={m1[1]} x2={m2[0]} y2={m2[1]} strokeWidth={3.2} stroke="#b45309" />
                <T x={e[0] + (a === 0 ? 0 : a === 120 ? 3 : -3)} y={e[1] + (a === 0 ? -2 : 4)} anchor={a === 120 ? "start" : a === 240 ? "end" : "middle"} size={2.6} weight={700}>{bot[i]}</T>
              </g>
            );
          })}
          <circle cx={wc} cy={140} r={1.4} fill="#101215" />
        </g>
      )}
      {kind === "delta" && (
        <g stroke="#101215" strokeWidth={0.6} fill="none">
          {(() => {
            const v = [pt(wc, 142, 24, 0), pt(wc, 142, 24, 120), pt(wc, 142, 24, 240)];
            const lbl = ["L1 (U1·W2)", "L2 (V1·U2)", "L3 (W1·V2)"];
            return (
              <g>
                <polygon points={v.map((q) => q.join(",")).join(" ")} />
                {v.map((q, i) => {
                  const n = v[(i + 1) % 3];
                  return <line key={i} x1={(q[0] * 2 + n[0]) / 3} y1={(q[1] * 2 + n[1]) / 3} x2={(q[0] + n[0] * 2) / 3} y2={(q[1] + n[1] * 2) / 3} stroke="#b45309" strokeWidth={3.2} />;
                })}
                {v.map((q, i) => (
                  <T key={i} x={q[0]} y={q[1] + (i === 0 ? -3 : 5)} anchor="middle" size={2.4} weight={700}>{lbl[i]}</T>
                ))}
              </g>
            );
          })()}
        </g>
      )}
      {kind === "yd" && (
        <g>
          <T x={x + 6} y={116} size={2.7} weight={700}>1) Partida em Y (K1 + K2):</T>
          <T x={x + 10} y={121} size={2.6}>cada bobina recebe Ufase = Ulinha/√3</T>
          <T x={x + 6} y={130} size={2.7} weight={700}>2) Regime em Δ (K1 + K3):</T>
          <T x={x + 10} y={135} size={2.6}>cada bobina recebe a tensão de linha</T>
          <T x={x + 6} y={144} size={2.7} weight={700}>Efeito da partida em Y:</T>
          <T x={x + 10} y={149} size={2.6}>I_partida e T_partida ≈ 1/3 do valor em Δ</T>
          <T x={x + 6} y={158} size={2.7} weight={700}>Condição:</T>
          <T x={x + 10} y={163} size={2.6}>placa do motor = tensão de rede em Δ</T>
          <T x={x + 10} y={168} size={2.6}>(ex.: 380/660 V em rede de 380 V)</T>
        </g>
      )}
      {kind !== "yd" && (
        <g>
          <T x={x + 6} y={168} size={2.7} weight={700}>{kind === "star" ? "Ulinha = √3 · Ufase" : "Ulinha = Ufase"}</T>
          <T x={x + 6} y={174} size={2.6}>{kind === "star" ? "ex.: placa 220/380 V em rede 380 V" : "ex.: placa 220/380 V em rede 220 V"}</T>
          <T x={x + 6} y={180} size={2.6}>{kind === "star" ? "I_linha = I_fase" : "I_linha = √3 · I_fase"}</T>
          <T x={x + 6} y={186} size={2.6}>{kind === "star" ? "P = √3·U·I·cosφ·η (1/3 da P em Δ)" : "P = √3·U·I·cosφ·η"}</T>
        </g>
      )}
    </g>
  );
}

function AcWiring({ stage }: P) {
  return (
    <Sheet title="DIAGRAMA DE LIGAÇÃO · BORNES ESTRELA / TRIÂNGULO" code="ELE-001" scale="s/ escala" project="REFERÊNCIA TRIFÁSICA · MOTOR DE INDUÇÃO 6 BORNES" subtitle="Não se aplica ao motor CC 12 V — referência para partida estrela-triângulo.">
      <T x={20} y={22} size={4} weight={700}>CAIXA DE LIGAÇÃO — 6 BORNES (U1 V1 W1 / W2 U2 V2)</T>
      <Panel x={15} kind="star" active={stage === "star"} />
      <Panel x={148} kind="delta" active={stage === "delta" || stage === "run"} />
      <Panel x={281} kind="yd" active={stage === "star" || stage === "delta" || stage === "trans"} />
      <T x={20} y={216} size={2.9} weight={700}>OBSERVAÇÕES</T>
      <T x={20} y={222} size={2.8}>• Jumpers (pontes) de cobre em laranja; ordem dos bornes conforme IEC 60034-8 (W2 U2 V2 sobre U1 V1 W1).</T>
      <T x={20} y={227.5} size={2.8}>• Na partida Y–Δ automática, as 3 pontes são substituídas pelos contatores K2 (estrela) e K3 (triângulo), com 6 cabos entre motor e painel.</T>
      <T x={20} y={233} size={2.8}>• Tensão de linha da rede = tensão do enrolamento em Δ. Trocar duas fases de rede inverte o sentido de giro.</T>
      <T x={20} y={238.5} size={2.8}>• O painel verde indica o estado atual da simulação de comando (use os botões Liga/Desliga acima).</T>
    </Sheet>
  );
}

export default function Wiring(p: P) {
  return p.motor === "dc" ? <DcWiring {...p} /> : <AcWiring {...p} />;
}
