import type { ReactNode } from "react";

export const ON = "#16a34a";
export const OFF = "#1d2126";
export const col = (on?: boolean) => (on ? ON : OFF);

export function W({ p, on, w = 0.5, dash }: { p: number[][]; on?: boolean; w?: number; dash?: boolean }) {
  return <polyline points={p.map((q) => q.join(",")).join(" ")} fill="none" stroke={col(on)} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash ? "2 1.2" : undefined} />;
}
export function Dot({ x, y, on }: { x: number; y: number; on?: boolean }) {
  return <circle cx={x} cy={y} r={0.95} fill={col(on)} />;
}
export function T({ x, y, children, size = 2.8, anchor = "start", weight = 400, fill = "#101215", italic }: { x: number; y: number; children: ReactNode; size?: number; anchor?: "start" | "middle" | "end"; weight?: number; fill?: string; italic?: boolean }) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} fontWeight={weight} fill={fill} stroke="none" fontStyle={italic ? "italic" : undefined}>
      {children}
    </text>
  );
}

// polo de contato vertical: terminal superior em (x,y), inferior em (x,y+len)
export function Pole({ x, y, len = 22, closed, onTop, nc, rot }: { x: number; y: number; len?: number; closed: boolean; onTop?: boolean; nc?: boolean; rot?: boolean }) {
  const ym = y + len / 2;
  const low = !!onTop && closed;
  const g = (
    <g strokeLinecap="round">
      <line x1={x} y1={y} x2={x} y2={ym - 3.5} stroke={col(onTop)} strokeWidth={0.5} />
      <line x1={x} y1={ym + 3.5} x2={x} y2={y + len} stroke={col(low)} strokeWidth={0.5} />
      <line x1={x} y1={ym + 3.5} x2={closed ? x : x + (nc ? 4.2 : -4.2)} y2={closed ? ym - 3.5 : ym - 3.2} stroke={col(low)} strokeWidth={0.55} />
      <circle cx={x} cy={ym - 3.5} r={0.75} fill="#fff" stroke={col(onTop)} strokeWidth={0.3} />
      <circle cx={x} cy={ym + 3.5} r={0.75} fill="#fff" stroke={col(low)} strokeWidth={0.3} />
      {nc && <line x1={x - 1.8} y1={ym - 3.5} x2={x + 1.8} y2={ym - 3.5} stroke={col(onTop)} strokeWidth={0.45} />}
    </g>
  );
  return rot ? <g transform={`rotate(-90 ${x} ${ym})`}>{g}</g> : g;
}

export function Coil({ x, y, label, on, w = 16, h = 13, a1 = "A1", a2 = "A2" }: { x: number; y: number; label: string; on?: boolean; w?: number; h?: number; a1?: string; a2?: string }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill={on ? "#bbf7d0" : "#fff"} stroke={col(on)} strokeWidth={0.55} />
      <T x={x} y={y + 1.2} anchor="middle" weight={700} size={3.2}>{label}</T>
      <T x={x + w / 2 + 1} y={y - h / 2 + 2} size={2}>{a1}</T>
      <T x={x + w / 2 + 1} y={y + h / 2 - 0.3} size={2}>{a2}</T>
    </g>
  );
}

export function Lamp({ x, y, label, on, color = "#16a34a" }: { x: number; y: number; label: string; on?: boolean; color?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={5} fill={on ? color : "#fff"} stroke={on ? color : OFF} strokeWidth={0.5} />
      <path d={`M${x - 3.5},${y - 3.5} L${x + 3.5},${y + 3.5} M${x - 3.5},${y + 3.5} L${x + 3.5},${y - 3.5}`} stroke={on ? "#fff" : OFF} strokeWidth={0.45} />
      <T x={x} y={y + 10} anchor="middle" size={2.8} weight={700}>{label}</T>
    </g>
  );
}

export function MotorSym({ x, y, r = 11, label, sub, on }: { x: number; y: number; r?: number; label: string; sub?: string; on?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fff" stroke={col(on)} strokeWidth={0.6} />
      <T x={x} y={y - 0.3} anchor="middle" weight={700} size={r * 0.5}>{label}</T>
      {sub && <T x={x} y={y + r * 0.5 + 0.5} anchor="middle" size={r * 0.34}>{sub}</T>}
      {on && (
        <g>
          <animateTransform attributeName="transform" type="rotate" from={`0 ${x} ${y}`} to={`360 ${x} ${y}`} dur="0.9s" repeatCount="indefinite" />
          <line x1={x} y1={y - r + 1} x2={x} y2={y - r + 4} stroke={ON} strokeWidth={0.9} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

export function Fuse({ x, y, len = 10, on, tag, blown }: { x: number; y: number; len?: number; on?: boolean; tag?: string; blown?: boolean }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + len} stroke={col(on)} strokeWidth={0.5} />
      <rect x={x - 2} y={y + 1.5} width={4} height={len - 3} fill="#fff" stroke={blown ? "#dc2626" : col(on)} strokeWidth={0.5} />
      {tag && <T x={x + 4} y={y + len / 2 + 1}>{tag}</T>}
    </g>
  );
}

export function Resistor({ x, y, w = 14, h = 5, on, label }: { x: number; y: number; w?: number; h?: number; on?: boolean; label?: string }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="#fff" stroke={col(on)} strokeWidth={0.5} />
      {label && <T x={x} y={y - h / 2 - 1.2} anchor="middle" size={2.6}>{label}</T>}
    </g>
  );
}

export function Thermal({ x, y, w = 8, h = 10, on }: { x: number; y: number; w?: number; h?: number; on?: boolean }) {
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height={h} fill="#fff" stroke={col(on)} strokeWidth={0.5} />
      <path d={`M${x},${y + 1} L${x - 2},${y + 3} L${x + 2},${y + 5} L${x - 2},${y + 7} L${x},${y + 9}`} fill="none" stroke={col(on)} strokeWidth={0.4} />
    </g>
  );
}

export function Diode({ x, y, on, up }: { x: number; y: number; on?: boolean; up?: boolean }) {
  // diodo vertical: terminais em y e y+10; catodo no topo se up
  const d = up ? 1 : -1;
  return (
    <g stroke={col(on)} strokeWidth={0.5} fill="#fff">
      <line x1={x} y1={y} x2={x} y2={y + 10} />
      <path d={`M${x - 3},${y + 5 + d * 2.5} L${x + 3},${y + 5 + d * 2.5} L${x},${y + 5 - d * 2.5} Z`} />
      <line x1={x - 3.2} y1={y + 5 - d * 2.5} x2={x + 3.2} y2={y + 5 - d * 2.5} />
    </g>
  );
}

export function Term({ x, y, label, on, anchor = "middle", dy = -3.5 }: { x: number; y: number; label: string; on?: boolean; anchor?: "start" | "middle" | "end"; dy?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={1.5} fill="#fff" stroke={col(on)} strokeWidth={0.5} />
      <T x={x} y={y + dy} anchor={anchor} size={2.6} weight={700}>{label}</T>
    </g>
  );
}

export function Slash3({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={OFF} strokeWidth={0.35}>
      {[-1.4, 0, 1.4].map((d) => (
        <line key={d} x1={x - 2 + d} y1={y + 1.6} x2={x + 2 + d} y2={y - 1.6} />
      ))}
    </g>
  );
}
