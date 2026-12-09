import { Sheet } from "../drawings/svgKit";
import { ON, OFF, T, col } from "./symbols";
import type { Ctl, Mode, Motor } from "./controlSim";

interface P { motor: Motor; mode: Mode; c: Ctl; T: number }
interface In { l: string; on: boolean; neg?: boolean }

function Gate({ x, y, ins, type, label, out, pt }: { x: number; y: number; ins: In[]; type: "AND" | "TON"; label: string; out: boolean; pt?: string }) {
  const h = ins.length * 7 + 3;
  const cy = y + h / 2;
  return (
    <g>
      {ins.map((it, i) => {
        const iy = y + 5 + i * 7;
        return (
          <g key={i}>
            <T x={x - 14} y={iy + 1} anchor="end" size={2.8} weight={600}>{it.l}</T>
            <line x1={x - 12} y1={iy} x2={x} y2={iy} stroke={col(it.on)} strokeWidth={0.5} />
            {it.neg && <circle cx={x - 1.3} cy={iy} r={1.3} fill="#fff" stroke={col(it.on)} strokeWidth={0.4} />}
          </g>
        );
      })}
      <rect x={x} y={y} width={24} height={h} fill={out ? "#dcfce7" : "#fff"} stroke={col(out)} strokeWidth={0.6} />
      <T x={x + 12} y={cy + 1.5} anchor="middle" weight={700} size={type === "TON" ? 3.2 : 4}>{type === "AND" ? "&" : "TON"}</T>
      {pt && <T x={x + 12} y={y + h - 1.2} anchor="middle" size={2.2} fill="#4b5157">{pt}</T>}
      <line x1={x + 24} y1={cy} x2={x + 38} y2={cy} stroke={col(out)} strokeWidth={0.5} />
      <rect x={x + 38} y={cy - 4} width={22} height={8} fill={out ? ON : "#fff"} stroke={col(out)} strokeWidth={0.5} />
      <T x={x + 49} y={cy + 1.3} anchor="middle" size={3} weight={700} fill={out ? "#fff" : "#101215"}>{label}</T>
    </g>
  );
}

export default function Functional({ motor, mode, c, T: tset }: P) {
  const ac = motor === "ac";
  const direct = mode === "direct";
  const k1in = c.s1 || c.k1;
  const step = !c.k1 ? 0 : direct ? 1 : c.k3 ? 2 : 1;
  const gx = 72;
  const steps = direct ? 2 : 3;
  const stepY = [50, 80, 110];
  const stepBox = (i: number, label: string, actions: string) => {
    const on = step === i;
    return (
      <g key={i}>
        <rect x={307} y={stepY[i]} width={36} height={12} fill={on ? "#bbf7d0" : "#fff"} stroke={on ? ON : OFF} strokeWidth={0.7} />
        {i === 0 && <rect x={305} y={stepY[i] - 2} width={40} height={16} fill="none" stroke={on ? ON : OFF} strokeWidth={0.5} />}
        <T x={325} y={stepY[i] + 8} anchor="middle" weight={700} size={4}>{label}</T>
        {on && <circle cx={338} cy={stepY[i] + 6} r={1.8} fill="#15803d" />}
        <line x1={343} y1={stepY[i] + 6} x2={352} y2={stepY[i] + 6} stroke="#101215" strokeWidth={0.4} />
        <rect x={352} y={stepY[i] + 1} width={54} height={10} fill={on && i > 0 ? "#dcfce7" : "#fff"} stroke={on && i > 0 ? ON : OFF} strokeWidth={0.5} />
        <T x={379} y={stepY[i] + 7.6} anchor="middle" size={2.7}>{actions}</T>
      </g>
    );
  };
  const trans = (y: number, text: string, on: boolean) => (
    <g>
      <line x1={325} y1={y - 4} x2={325} y2={y + 4} stroke="#101215" strokeWidth={0.5} />
      <line x1={319} y1={y} x2={331} y2={y} stroke={on ? ON : OFF} strokeWidth={1} />
      <T x={334} y={y + 1} size={2.7} weight={on ? 700 : 400} fill={on ? "#15803d" : "#101215"}>{text}</T>
    </g>
  );
  const names = ac ? { a: "estrela", b: "triângulo" } : { a: "via Rp", b: "direto" };
  return (
    <Sheet
      title="DIAGRAMA FUNCIONAL · LÓGICA DE ACIONAMENTO"
      code="ELE-005"
      scale="s/ escala"
      project={ac ? "REFERÊNCIA TRIFÁSICA · LÓGICA DE ACIONAMENTO" : "MOTOR CC 12 V · LÓGICA DE ACIONAMENTO"}
      subtitle="Blocos lógicos (FBD – IEC 61131-3) e GRAFCET (IEC 60848) equivalentes ao esquema de comando"
    >
      <T x={20} y={22} size={4} weight={700}>LÓGICA EM BLOCOS (FBD)</T>
      <T x={300} y={22} size={4} weight={700}>GRAFCET</T>

      {/* linha 1: K1 */}
      <T x={20} y={34} size={2.9} weight={700}>① Autorretenção de K1</T>
      <Gate x={gx} y={38} type="AND" label="K1" out={c.k1} ins={[{ l: "S1 + K1", on: k1in }, { l: "S0", on: !c.s0, neg: true }, { l: "F2 (disparo)", on: !c.ovl, neg: true }]} />
      <T x={140} y={46} size={2.7}>K1 := (S1 + K1) · /S0 · /F2</T>
      <T x={140} y={51} size={2.4} fill="#4b5157">S0 e F2 são contatos NF no campo</T>

      {!direct && (
        <>
          <T x={20} y={72} size={2.9} weight={700}>② Temporizador (retardo na energização)</T>
          <Gate x={gx} y={76} type="TON" label="KT.Q" out={c.ktOut} pt={`PT=${tset.toFixed(1)}s`} ins={[{ l: "K1", on: c.k1 }, { l: "K3", on: !c.k3, neg: true }]} />
          <T x={140} y={86} size={2.7}>KT.Q := TON( K1 · /K3 , T = {tset.toFixed(1)} s )</T>
          <T x={140} y={91} size={2.4} fill="#4b5157">bobina KT1 em série com K1 13-14 e K3 21-22</T>

          <T x={20} y={104} size={2.9} weight={700}>③ Contator {names.a} K2</T>
          <Gate x={gx} y={108} type="AND" label="K2" out={c.k2} ins={[{ l: "K1", on: c.k1 }, { l: "K3", on: !c.k3, neg: true }, { l: "KT.Q", on: !c.ktOut, neg: true }]} />
          <T x={140} y={118} size={2.7}>K2 := K1 · /K3 · /KT.Q</T>

          <T x={20} y={140} size={2.9} weight={700}>④ Contator {names.b} K3</T>
          <Gate x={gx} y={144} type="AND" label="K3" out={c.k3} ins={[{ l: "K1", on: c.k1 }, { l: "K2", on: !c.k2, neg: true }, { l: "KT.Q + K3", on: c.ktOut || c.k3 }]} />
          <T x={140} y={154} size={2.7}>K3 := K1 · /K2 · (KT.Q + K3)</T>
          <T x={140} y={159} size={2.4} fill="#4b5157">intertravamento K2 ↔ K3 + selo de K3</T>
        </>
      )}
      {direct && (
        <g>
          <T x={20} y={80} size={2.9} weight={700}>Saída</T>
          <T x={20} y={87} size={2.7}>Motor = K1 (partida direta, sem temporização).</T>
          <T x={20} y={93} size={2.7}>Proteção: F2 (térmico) abre o comando; F1 (fusível) abre a potência.</T>
          <T x={20} y={104} size={2.9} weight={700}>Sinalização</T>
          <T x={20} y={111} size={2.7}>H1 = K1        H2 = F2 (disparo)</T>
        </g>
      )}

      {/* GRAFCET */}
      {stepBox(0, "0", "repouso (sem saídas)")}
      {trans(65, "S1 · /S0 · /F2", step === 0 && c.s1)}
      {stepBox(1, "1", direct ? "K1" : `K1 · K2 · KT1`)}
      {!direct && trans(95, `t(KT1) = ${tset.toFixed(1)} s`, step === 1 && c.ktOut)}
      {!direct && stepBox(2, "2", "K1 · K3")}
      {trans(direct ? 95 : 125, "S0 + F2 (disparo)", false)}
      <polyline points={`325,${direct ? 99 : 129} 325,${direct ? 108 : 138} 296,${direct ? 108 : 138} 296,38 325,38 325,48`} fill="none" stroke="#101215" strokeWidth={0.45} />
      <polygon points="325,50 323.2,45.5 326.8,45.5" fill="#101215" />
      <T x={300} y={direct ? 122 : 152} size={2.5} fill="#4b5157">{`etapa ${steps - 1} → 0 em qualquer falha`}</T>

      {/* legenda */}
      <T x={20} y={186} size={3} weight={700}>CONVENÇÕES</T>
      <T x={20} y={192} size={2.7}>& = AND · + = OR · ○ = entrada negada · TON = retardo na energização · := atribuição · / = negação</T>
      <T x={20} y={197.5} size={2.7}>Verde = sinal verdadeiro / etapa ativa na simulação. Etapa inicial com borda dupla.</T>
      <T x={20} y={205} size={3} weight={700}>CORRESPONDÊNCIA COM OS CONTATORES</T>
      <T x={20} y={211} size={2.7}>{ac ? "K1 = principal (rede) · K2 = estrela (Y) · K3 = triângulo (Δ) · KT1 = temporizador" : "K1 = relé principal · K2 = estágio com resistor Rp · K3 = estágio direto · KT1 = temporizador"}</T>
      <T x={20} y={216.5} size={2.7}>Transição Y→Δ (ou Rp→direto) em circuito aberto: tempo morto de ~100 ms entre a queda de K2 e o fechamento de K3.</T>
    </Sheet>
  );
}
