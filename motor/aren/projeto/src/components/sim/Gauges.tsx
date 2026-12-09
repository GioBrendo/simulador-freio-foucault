// Instrumentos analógicos de painel (voltímetro, amperímetro, tacômetro e imagem térmica de F2).
// Escala de 240° com faixas coloridas; o ponteiro segue o valor instantâneo da simulação.

interface Band {
  from: number;
  to: number;
  color: string;
}

const A0 = -210; // ângulo do início da escala (graus, 0 = leste, sentido anti-horário)
const SWEEP = 240;

const ang = (v: number, min: number, max: number) => {
  const k = Math.max(-0.02, Math.min(1.04, (v - min) / (max - min)));
  return ((A0 + SWEEP * k) * Math.PI) / 180;
};
const pt = (a: number, r: number) => [50 + r * Math.cos(a), 54 + r * Math.sin(a)] as const;

function arc(a1: number, a2: number, r: number) {
  const [x1, y1] = pt(a1, r);
  const [x2, y2] = pt(a2, r);
  const large = Math.abs(a2 - a1) > Math.PI ? 1 : 0;
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 ${large} 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
}

export function Gauge({
  label, unit, value, min = 0, max, major, minor = 5, bands = [], fmt = (v: number) => v.toFixed(0), sub,
}: {
  label: string; unit: string; value: number; min?: number; max: number; major: number; minor?: number; bands?: Band[]; fmt?: (v: number) => string; sub?: string;
}) {
  const ticks: React.ReactNode[] = [];
  const nMajor = Math.round((max - min) / major);
  for (let i = 0; i <= nMajor * minor; i++) {
    const v = min + (major / minor) * i;
    const a = ang(v, min, max);
    const isMajor = i % minor === 0;
    const [x1, y1] = pt(a, isMajor ? 33 : 35.5);
    const [x2, y2] = pt(a, 38);
    ticks.push(<line key={"t" + i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c4c6c7" strokeWidth={isMajor ? 1 : 0.5} />);
    if (isMajor) {
      const [tx, ty] = pt(a, 26.5);
      ticks.push(
        <text key={"l" + i} x={tx} y={ty + 2} fontSize="6" textAnchor="middle" fill="#8e939a" fontFamily="IBM Plex Mono, ui-monospace, monospace">
          {Number.isInteger(v) ? v : v.toFixed(1).replace(".", ",")}
        </text>
      );
    }
  }
  const a = ang(value, min, max);
  const [nx, ny] = pt(a, 34);
  const [bx, by] = pt(a + Math.PI, 6);
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-1.5">
      <svg viewBox="0 0 100 84" className="block w-full">
        <circle cx="50" cy="54" r="44" fill="#0f1113" stroke="#2f353b" strokeWidth="1" />
        {bands.map((b, i) => (
          <path key={i} d={arc(ang(b.from, min, max), ang(b.to, min, max), 40.5)} fill="none" stroke={b.color} strokeWidth="3.2" opacity="0.85" />
        ))}
        <path d={arc(ang(min, min, max), ang(max, min, max), 38)} fill="none" stroke="#4b5157" strokeWidth="0.6" />
        {ticks}
        <text x="50" y="40" fontSize="6.5" textAnchor="middle" fill="#6a7076">{unit}</text>
        <line x1={bx} y1={by} x2={nx} y2={ny} stroke="#f97316" strokeWidth="1.6" strokeLinecap="round" style={{ transition: "all 90ms linear" }} />
        <circle cx="50" cy="54" r="3.4" fill="#e8e6df" stroke="#101215" strokeWidth="0.8" />
        <text x="50" y="76" fontSize="9" textAnchor="middle" fill="#e8e6df" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontWeight="700">
          {fmt(value)}
        </text>
      </svg>
      <div className="text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
      {sub && <div className="text-center text-[10px] text-slate-500">{sub}</div>}
    </div>
  );
}

export default function Gauges({ v, i, rpm, ovl, fuse, ir }: { v: number; i: number; rpm: number; ovl: number; fuse: number; ir: number }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Gauge label="Voltímetro (motor)" unit="V" value={v} max={15} major={3} bands={[{ from: 10.5, to: 14.4, color: "#4fa86f" }]} fmt={(x) => x.toFixed(1)} sub="faixa 10,5–14,4 V" />
      <Gauge
        label="Amperímetro"
        unit="A"
        value={Math.abs(i)}
        max={40}
        major={10}
        bands={[
          { from: 8, to: 14, color: "#4fa86f" },
          { from: 1.15 * ir, to: fuse, color: "#e8a15c" },
          { from: fuse, to: 40, color: "#ff5c45" },
        ]}
        fmt={(x) => x.toFixed(1)}
        sub={`F2 ${ir} A · F1 ${fuse} A`}
      />
      <Gauge label="Tacômetro" unit="krpm" value={rpm / 1000} max={3.5} major={0.5} bands={[{ from: 2.5, to: 3.2, color: "#63c7d6" }]} fmt={() => rpm.toFixed(0)} sub="vazio 2500–3200 rpm" />
      <Gauge label="Imagem térmica F2" unit="%" value={ovl * 100} max={120} major={20} bands={[{ from: 70, to: 100, color: "#e8a15c" }, { from: 100, to: 120, color: "#ff5c45" }]} fmt={(x) => x.toFixed(0) + " %"} sub="disparo em 100 %" />
    </div>
  );
}
