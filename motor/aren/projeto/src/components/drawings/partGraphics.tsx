import { G, SECTION, rad, type SecItem } from "../../lib/geometry";
import { CL, INK, hatchId, useS } from "./svgKit";

export function SecShape({ item }: { item: SecItem }) {
  const s = useS();
  const fill = `url(#${hatchId(item.mat)})`;
  const sw = 0.35 / s;
  const sh = item.shape;
  const signs = item.mirror === false ? [-1] : [-1, 1];
  if (sh.k === "rect") {
    if (sh.r0 === 0 && item.mirror !== false) {
      return <rect x={sh.x0} y={-sh.r1} width={sh.x1 - sh.x0} height={2 * sh.r1} fill={fill} stroke={INK} strokeWidth={sw} />;
    }
    return (
      <>
        {signs.map((sg) => (
          <rect key={sg} x={sh.x0} y={Math.min(sg * sh.r0, sg * sh.r1)} width={sh.x1 - sh.x0} height={Math.abs(sh.r1 - sh.r0)} fill={fill} stroke={INK} strokeWidth={sw} />
        ))}
      </>
    );
  }
  if (sh.k === "ellipse") {
    return (
      <>
        {signs.map((sg) => (
          <ellipse key={sg} cx={sh.cx} cy={sg * sh.cy} rx={sh.rx} ry={sh.ry} fill={fill} stroke={INK} strokeWidth={sw} />
        ))}
      </>
    );
  }
  return (
    <>
      {signs.map((sg) => (
        <circle key={sg} cx={sh.cx} cy={sg * sh.cy} r={sh.r} fill="#fff" stroke={INK} strokeWidth={sw} />
      ))}
    </>
  );
}

export function FanSide() {
  const s = useS();
  const sw = 0.4 / s;
  return (
    <g stroke={INK} strokeWidth={sw} fill="#e2e8f0">
      <rect x={125} y={-16} width={15} height={32} fill="#cbd5e1" />
      <rect x={140} y={-5} width={8} height={10} fill="#f1f5f9" />
      <polygon points="125.5,-16 139.5,-16 137,-76 127.5,-76" fill="#e2e8f0" />
      <polygon points="125.5,16 139.5,16 137,76 127.5,76" fill="#e2e8f0" />
    </g>
  );
}

export function Terminals() {
  const s = useS();
  const sw = 0.4 / s;
  return (
    <g stroke={INK} strokeWidth={sw}>
      {[-17, 17].map((y) => (
        <g key={y}>
          <rect x={-9} y={y - 0.4} width={4.5} height={0.8} fill="#e7d28a" />
          <rect x={-5} y={y - 1.5} width={5} height={3} fill={y < 0 ? "#fca5a5" : "#475569"} />
        </g>
      ))}
    </g>
  );
}

// aba inferior (não cortada) + prisioneiro inferior
export function LowerEars() {
  const s = useS();
  const sw = 0.35 / s;
  return (
    <g stroke={INK} strokeWidth={sw}>
      <rect x={G.earX0} y={8.7} width={G.earX1 - G.earX0} height={24.1} fill="#f1f5f9" />
      <rect x={90} y={19} width={16} height={5} fill="#f1f5f9" />
      <rect x={98} y={17.5} width={4} height={8} fill="#f1f5f9" />
    </g>
  );
}

export function PartSection({ id }: { id: number }) {
  if (id === 16) return <FanSide />;
  if (id === 12) return <Terminals />;
  return (
    <g>
      {SECTION.filter((i) => i.id === id).map((it, k) => (
        <SecShape key={k} item={it} />
      ))}
      {(id === 13 || id === 14) && <LowerEars />}
    </g>
  );
}

export const ORDER = [1, 2, 10, 9, 4, 5, 6, 7, 11, 8, 15, 13, 14, 12];

// vista lateral externa (sem cortes)
export function ExteriorSide({ fan = false }: { fan?: boolean }) {
  const s = useS();
  const sw = 0.5 / s;
  const th = 0.3 / s;
  return (
    <g stroke={INK} strokeWidth={sw} fill="#f1f5f9" strokeLinejoin="round">
      <LowerEars />
      <Terminals />
      <rect x={0} y={-G.canRo} width={G.canL} height={2 * G.canRo} fill="#e8edf3" />
      <line x1={2.2} y1={-G.canRo} x2={2.2} y2={G.canRo} strokeWidth={th} />
      <line x1={0} y1={-G.canRo + 1} x2={G.canL} y2={-G.canRo + 1} strokeWidth={0.12 / s} stroke="#94a3b8" />
      <circle cx={60} cy={0} r={2.4} fill="#fff" strokeWidth={th} />
      {/* aba superior + prisioneiro */}
      <rect x={G.earX0} y={-G.earR1} width={G.earX1 - G.earX0} height={G.earR1 - G.canRo} fill="#e8edf3" />
      <rect x={90} y={-45.5} width={16} height={5} fill="#f8fafc" />
      <rect x={98} y={-47} width={4} height={8} fill="#f8fafc" />
      {/* eixo livre */}
      <rect x={108} y={-8} width={0.8} height={16} fill="#f8fafc" />
      <rect x={108.8} y={-5.5} width={0.7} height={11} fill="#f8fafc" />
      <path d={`M109.5,-4 L152.5,-4 L153,-3.5 L153,3.5 L152.5,4 L109.5,4 Z`} fill="#f8fafc" />
      <line x1={135} y1={-3.3} x2={152.6} y2={-3.3} strokeWidth={0.18 / s} strokeDasharray={`${2 / s} ${1 / s}`} />
      <CL x1={-12} y1={0} x2={160} y2={0} />
      {fan && <FanSide />}
    </g>
  );
}

// vista frontal (lado do eixo)
export function FrontView() {
  const s = useS();
  const sw = 0.5 / s;
  const th = 0.3 / s;
  const hex = (r: number) => Array.from({ length: 6 }, (_, k) => `${(r * Math.cos(rad(60 * k))).toFixed(2)},${(r * Math.sin(rad(60 * k))).toFixed(2)}`).join(" ");
  const earPath = `M${-G.earHalf},${-G.earR0} L${G.earHalf},${-G.earR0} L${G.earHalf},${-(G.earR1 - G.earHalf)} A${G.earHalf},${G.earHalf} 0 0 0 ${-G.earHalf},${-(G.earR1 - G.earHalf)} Z`;
  return (
    <g stroke={INK} strokeWidth={sw} fill="#f1f5f9">
      {[0, 120, 240].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={earPath} fill="#e8edf3" />
          <circle cx={0} cy={-G.holeEarR} r={G.holeEarD / 2} fill="#fff" strokeWidth={th} />
          <polygon points={hex(4.6)} transform={`translate(0 ${-G.holeEarR})`} fill="#f8fafc" strokeWidth={th} />
          <circle cx={0} cy={-G.holeEarR} r={2.5} fill="#cbd5e1" strokeWidth={th} />
        </g>
      ))}
      <circle r={G.canRo} fill="#e8edf3" />
      <circle r={G.canRo - 1} fill="none" strokeWidth={0.15 / s} stroke="#94a3b8" />
      <circle r={G.holeR} fill="#fff" strokeWidth={th} />
      <circle r={8} fill="#f8fafc" strokeWidth={th} />
      <circle r={5.5} fill="#e2e8f0" strokeWidth={th} />
      <circle r={4} fill="#cbd5e1" />
      <line x1={-4} y1={3.3} x2={4} y2={3.3} strokeWidth={0.2 / s} strokeDasharray={`${1.5 / s} ${0.8 / s}`} />
      <circle r={G.pcd / 2} fill="none" stroke="#b91c1c" strokeWidth={0.2 / s} strokeDasharray={`${6 / s} ${1.2 / s} ${1 / s} ${1.2 / s}`} />
      <CL x1={-58} y1={0} x2={58} y2={0} />
      <CL x1={0} y1={-58} x2={0} y2={58} />
    </g>
  );
}
