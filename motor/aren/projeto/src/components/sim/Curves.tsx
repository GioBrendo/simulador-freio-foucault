import { K, type Inputs, type State, steadyAtTorque } from "../../lib/motorModel";

export default function Curves({ inp, st }: { inp: Inputs; st: State }) {
  const W = 460, H = 220, L = 40, R = 14, T = 12, B = 30;
  const w = W - L - R, h = H - T - B;
  const raHot = st.raHot || inp.ra;
  const v = inp.vbat * inp.duty;
  const rtot = raHot + inp.rs;
  const tStall = Math.max(0.2, (K.ke * v) / rtot - K.tc);
  const tMax = Math.min(1.6, tStall);
  const N = 50;
  const pts = Array.from({ length: N + 1 }, (_, k) => {
    const t = (tMax * k) / N;
    return { t, ...steadyAtTorque(inp, t, raHot) };
  });
  const X = (t: number) => L + (t / tMax) * w;
  const line = (f: (p: (typeof pts)[number]) => number) => pts.map((p, k) => `${k ? "L" : "M"}${X(p.t).toFixed(1)},${(T + h * (1 - Math.min(1.05, Math.max(0, f(p)))))
    .toFixed(1)}`).join(" ");
  const tOp = Math.min(tMax, Math.max(0, st.tload));
  const opRpm = Math.abs((st.w * 60) / (2 * Math.PI));
  const opI = Math.abs(st.I);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <rect x={L} y={T} width={w} height={h} fill="#0b0d0f" />
      {[0, 1, 2, 3, 4].map((g) => (
        <g key={g}>
          <line x1={L} x2={L + w} y1={T + (h * g) / 4} y2={T + (h * g) / 4} stroke="#1d2126" />
          <text x={L - 5} y={T + (h * g) / 4 + 3} textAnchor="end" fontSize="9" fill="#63c7d6" fontFamily="IBM Plex Mono, ui-monospace, monospace">{Math.round(3500 * (1 - g / 4))}</text>
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((g) => (
        <g key={g}>
          <line y1={T} y2={T + h} x1={L + (w * g) / 4} x2={L + (w * g) / 4} stroke="#1d2126" />
          <text x={L + (w * g) / 4} y={H - 15} textAnchor="middle" fontSize="9" fill="#6a7076" fontFamily="IBM Plex Mono, ui-monospace, monospace">{((tMax * g) / 4).toFixed(2)}</text>
        </g>
      ))}
      <text x={L + w / 2} y={H - 3} textAnchor="middle" fontSize="9.5" fill="#8e939a">Torque no eixo (N·m)</text>
      <path d={line((p) => p.rpm / 3500)} stroke="#63c7d6" fill="none" strokeWidth="1.8" />
      <path d={line((p) => p.I / 40)} stroke="#ffb454" fill="none" strokeWidth="1.8" />
      <path d={line((p) => p.eff / 100)} stroke="#74c48f" fill="none" strokeWidth="1.8" />
      <path d={line((p) => p.pm / 200)} stroke="#c084fc" fill="none" strokeWidth="1.8" />
      <line x1={X(tOp)} x2={X(tOp)} y1={T} y2={T + h} stroke="#f8fafc" strokeDasharray="3 3" opacity=".5" />
      <circle cx={X(tOp)} cy={T + h * (1 - Math.min(1, opRpm / 3500))} r="3.6" fill="#63c7d6" stroke="#fff" />
      <circle cx={X(tOp)} cy={T + h * (1 - Math.min(1, opI / 40))} r="3.6" fill="#ffb454" stroke="#fff" />
      <g fontSize="9.5" fontFamily="Space Grotesk, ui-sans-serif, sans-serif">
        <text x={L + 6} y={T + 11} fill="#63c7d6">rpm (0–3500)</text>
        <text x={L + 78} y={T + 11} fill="#ffb454">I (0–40 A)</text>
        <text x={L + 138} y={T + 11} fill="#74c48f">η (0–100 %)</text>
        <text x={L + 200} y={T + 11} fill="#c084fc">P mec (0–200 W)</text>
      </g>
    </svg>
  );
}
