import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import type { MatKind } from "../../lib/geometry";

export const INK = "#101215";
const ScaleCtx = createContext(1);
export const useS = () => useContext(ScaleCtx);

export const hatchId = (m: MatKind) => ({ steel: "hs", copper: "hc", magnet: "hm", bronze: "hb", carbon: "hk", plastic: "hp", silver: "hv" })[m];

export function View({ x = 0, y = 0, s = 1, children }: { x?: number; y?: number; s?: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ScaleCtx.Provider value={s}>{children}</ScaleCtx.Provider>
    </g>
  );
}

function Defs() {
  return (
    <defs>
      <pattern id="hs" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="2" height="2" fill="#f8fafc" />
        <line x1="0" y1="0" x2="0" y2="2" stroke="#2f353b" strokeWidth="0.2" />
      </pattern>
      <pattern id="hc" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="1.6" height="1.6" fill="#fde2c4" />
        <line x1="0" y1="0" x2="0" y2="1.6" stroke="#b45309" strokeWidth="0.25" />
      </pattern>
      <pattern id="hm" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="2" height="2" fill="#e8e6df" />
        <line x1="0" y1="0" x2="0" y2="2" stroke="#4b5157" strokeWidth="0.2" />
        <line x1="0" y1="0" x2="2" y2="0" stroke="#4b5157" strokeWidth="0.2" />
      </pattern>
      <pattern id="hb" width="1.8" height="1.8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <rect width="1.8" height="1.8" fill="#fef3c7" />
        <line x1="0" y1="0" x2="0" y2="1.8" stroke="#a16207" strokeWidth="0.22" />
      </pattern>
      <pattern id="hk" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="1.2" height="1.2" fill="#4b5157" />
        <line x1="0" y1="0" x2="0" y2="1.2" stroke="#101215" strokeWidth="0.3" />
      </pattern>
      <pattern id="hp" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
        <rect width="2.4" height="2.4" fill="#eef2f7" />
        <line x1="0" y1="1.2" x2="2.4" y2="1.2" stroke="#6a7076" strokeWidth="0.2" />
      </pattern>
      <pattern id="hv" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="3" height="3" fill="#ffffff" />
        <line x1="0" y1="0" x2="0" y2="3" stroke="#6a7076" strokeWidth="0.2" />
      </pattern>
      <pattern id="hknurl" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="1.4" height="1.4" fill="#f1f5f9" />
        <line x1="0" y1="0" x2="1.4" y2="0" stroke="#2f353b" strokeWidth="0.16" />
        <line x1="0" y1="0" x2="0" y2="1.4" stroke="#2f353b" strokeWidth="0.16" />
      </pattern>
    </defs>
  );
}

export function Sheet({ title, code, subtitle, children, material = "—", sheet = "1/1", scale = "conforme indicado", project = "MOTOR CC 12 V · ÍMÃ PERMANENTE (ELETROVENTILADOR)" }: { title: string; code: string; subtitle?: string; children: ReactNode; material?: string; sheet?: string; scale?: string; project?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" className="block h-auto w-full bg-white" fontFamily="'Arial Narrow', Arial, Helvetica, sans-serif">
      <Defs />
      <rect x="0" y="0" width="420" height="297" fill="#fff" />
      <rect x="5" y="5" width="410" height="287" fill="none" stroke={INK} strokeWidth="0.35" />
      <rect x="10" y="10" width="400" height="277" fill="none" stroke={INK} strokeWidth="0.8" />
      {children}
      {/* legenda */}
      <g transform="translate(230 257)" stroke={INK} strokeWidth="0.35" fill="none">
        <rect width="180" height="30" strokeWidth="0.8" />
        <line x1="0" y1="10" x2="180" y2="10" />
        <line x1="0" y1="20" x2="180" y2="20" />
        <line x1="110" y1="10" x2="110" y2="30" />
        <line x1="145" y1="10" x2="145" y2="30" />
        <line x1="145" y1="20" x2="180" y2="20" />
        <g fill={INK} stroke="none">
          <text x="2" y="4.2" fontSize="2.2" fill="#4b5157">PROJETO</text>
          <text x="2" y="8.6" fontSize="3.6" fontWeight="700">{project}</text>
          <text x="2" y="13.2" fontSize="2.2" fill="#4b5157">TÍTULO</text>
          <text x="2" y="18.4" fontSize="3.8" fontWeight="700">{title}</text>
          <text x="2" y="23" fontSize="2.2" fill="#4b5157">{subtitle ?? "Tol. geral ISO 2768-m · cotas em mm · 1º diedro"}</text>
          <text x="2" y="28" fontSize="2.6">Material: {material}</text>
          <text x="112" y="13.2" fontSize="2.2" fill="#4b5157">Nº DO DESENHO</text>
          <text x="112" y="18.6" fontSize="4" fontWeight="700">{code}</text>
          <text x="112" y="23" fontSize="2.2" fill="#4b5157">ESCALA</text>
          <text x="112" y="28" fontSize="2.8">{scale}</text>
          <text x="147" y="13.2" fontSize="2.2" fill="#4b5157">FOLHA</text>
          <text x="147" y="18.4" fontSize="3.4">{sheet} · A3</text>
          <text x="147" y="23" fontSize="2.2" fill="#4b5157">UNID.</text>
          <text x="147" y="28" fontSize="3">mm</text>
          <text x="112" y="4.2" fontSize="2.2" fill="#4b5157">REV. A · DESENHO DIDÁTICO</text>
        </g>
      </g>
    </svg>
  );
}

export function Txt({ x, y, children, size = 3.2, anchor = "start", weight = 400, fill = INK, rotate, italic }: { x: number; y: number; children: ReactNode; size?: number; anchor?: "start" | "middle" | "end"; weight?: number; fill?: string; rotate?: number; italic?: boolean }) {
  const s = useS();
  return (
    <text x={x} y={y} fontSize={size / s} textAnchor={anchor} fontWeight={weight} fill={fill} fontStyle={italic ? "italic" : undefined} transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}>
      {children}
    </text>
  );
}

export function CL({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const s = useS();
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b91c1c" strokeWidth={0.2 / s} strokeDasharray={`${6 / s} ${1.2 / s} ${1 / s} ${1.2 / s}`} />;
}

export function Line({ x1, y1, x2, y2, w = 0.5, dash, color = INK }: { x1: number; y1: number; x2: number; y2: number; w?: number; dash?: "hid" | "thin"; color?: string }) {
  const s = useS();
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w / s} strokeDasharray={dash === "hid" ? `${2.4 / s} ${1.1 / s}` : undefined} strokeLinecap="round" />;
}

const arrowPts = (px: number, py: number, dx: number, dy: number, len: number, wd: number) => {
  const bx = px - dx * len;
  const by = py - dy * len;
  return `${px},${py} ${bx - dy * wd},${by + dx * wd} ${bx + dy * wd},${by - dx * wd}`;
};

export function Arrow({ x, y, dx, dy, len = 2.6 }: { x: number; y: number; dx: number; dy: number; len?: number }) {
  const s = useS();
  return <polygon points={arrowPts(x, y, dx, dy, len / s, 0.55 / s)} fill={INK} />;
}

interface DimBase {
  text: string;
  tol?: string;
  f1?: number;
  f2?: number;
  box?: boolean;
}
const halo = (s: number): React.CSSProperties => ({ paintOrder: "stroke", stroke: "#fff", strokeWidth: 0.9 / s, strokeLinejoin: "round" });

export function HDim({ x1, x2, yl, f1, f2, text, tol, box, textDy = 0 }: DimBase & { x1: number; x2: number; yl: number; textDy?: number }) {
  const s = useS();
  const sg = yl >= (f1 ?? yl) ? 1 : -1;
  const lw = 0.22 / s;
  const e1 = f1 ?? yl - sg * 3;
  const e2 = f2 ?? yl - sg * 3;
  const al = Math.min(2.6, Math.abs(x2 - x1) * s * 0.35);
  const out = Math.abs(x2 - x1) * s < 6;
  const dir = x2 >= x1 ? 1 : -1;
  const mid = (x1 + x2) / 2;
  return (
    <g stroke={INK} strokeWidth={lw} fill="none">
      <line x1={x1} y1={e1 + sg * 0.9 / s} x2={x1} y2={yl + sg * 1.8 / s} />
      <line x1={x2} y1={e2 + sg * 0.9 / s} x2={x2} y2={yl + sg * 1.8 / s} />
      {out ? (
        <>
          <line x1={x1 - dir * 6 / s} y1={yl} x2={x2 + dir * 6 / s} y2={yl} />
        </>
      ) : (
        <line x1={x1} y1={yl} x2={x2} y2={yl} />
      )}
      <g fill={INK} stroke="none">
        <polygon points={arrowPts(x1, yl, -dir * (out ? -1 : 1), 0, al / s, 0.55 / s)} />
        <polygon points={arrowPts(x2, yl, dir * (out ? -1 : 1), 0, al / s, 0.55 / s)} />
        <text x={mid + (out ? dir * 9 / s : 0)} y={yl - 0.9 / s + textDy / s} fontSize={3.2 / s} textAnchor="middle" style={halo(s)}>
          {text}
        </text>
        {tol && (
          <text x={mid + (out ? dir * 9 / s : 0)} y={yl + 3.1 / s + textDy / s} fontSize={2.5 / s} textAnchor="middle" fill="#2f353b" style={halo(s)}>
            {tol}
          </text>
        )}
      </g>
      {box && <rect x={mid - 8 / s} y={yl - 4.4 / s} width={16 / s} height={5.2 / s} />}
    </g>
  );
}

export function VDim({ y1, y2, xl, f1, f2, text, tol, textDx = 0 }: DimBase & { y1: number; y2: number; xl: number; textDx?: number }) {
  const s = useS();
  const sg = xl >= (f1 ?? xl) ? 1 : -1;
  const lw = 0.22 / s;
  const e1 = f1 ?? xl - sg * 3;
  const e2 = f2 ?? xl - sg * 3;
  const al = Math.min(2.6, Math.abs(y2 - y1) * s * 0.35);
  const out = Math.abs(y2 - y1) * s < 6;
  const dir = y2 >= y1 ? 1 : -1;
  const mid = (y1 + y2) / 2;
  const tx = xl - 0.9 / s + textDx / s;
  const ty = mid + (out ? dir * 9 / s : 0);
  return (
    <g stroke={INK} strokeWidth={lw} fill="none">
      <line x1={e1 + sg * 0.9 / s} y1={y1} x2={xl + sg * 1.8 / s} y2={y1} />
      <line x1={e2 + sg * 0.9 / s} y1={y2} x2={xl + sg * 1.8 / s} y2={y2} />
      <line x1={xl} y1={out ? y1 - dir * 6 / s : y1} x2={xl} y2={out ? y2 + dir * 6 / s : y2} />
      <g fill={INK} stroke="none">
        <polygon points={arrowPts(xl, y1, 0, -dir * (out ? -1 : 1), al / s, 0.55 / s)} />
        <polygon points={arrowPts(xl, y2, 0, dir * (out ? -1 : 1), al / s, 0.55 / s)} />
        <text x={tx} y={ty} fontSize={3.2 / s} textAnchor="middle" transform={`rotate(-90 ${tx} ${ty})`} style={halo(s)}>
          {text}
        </text>
        {tol && (
          <text x={tx + 3.6 / s} y={ty} fontSize={2.5 / s} textAnchor="middle" fill="#2f353b" transform={`rotate(-90 ${tx + 3.6 / s} ${ty})`} style={halo(s)}>
            {tol}
          </text>
        )}
      </g>
    </g>
  );
}

// chamada com seta apontando para (x1,y1) e texto em (x2,y2)
export function Leader({ x1, y1, x2, y2, text, tol, anchor, arrow = true }: { x1: number; y1: number; x2: number; y2: number; text: string; tol?: string; anchor?: "start" | "end"; arrow?: boolean }) {
  const s = useS();
  const a = anchor ?? (x2 >= x1 ? "start" : "end");
  const shelf = (a === "start" ? 1 : -1) * 4 / s;
  const dx = x1 - x2, dy = y1 - y2;
  const L = Math.hypot(dx, dy) || 1;
  return (
    <g>
      <polyline points={`${x1},${y1} ${x2},${y2} ${x2 + shelf},${y2}`} fill="none" stroke={INK} strokeWidth={0.22 / s} />
      {arrow ? <polygon points={arrowPts(x1, y1, dx / L, dy / L, 2.4 / s, 0.5 / s)} fill={INK} /> : <circle cx={x1} cy={y1} r={0.6 / s} fill={INK} />}
      <text x={x2 + shelf + (a === "start" ? 1 : -1) * 0.8 / s} y={y2 + 1.1 / s} fontSize={3 / s} textAnchor={a} fill={INK} style={halo(s)}>
        {text}
      </text>
      {tol && (
        <text x={x2 + shelf + (a === "start" ? 1 : -1) * 0.8 / s} y={y2 + 4.2 / s} fontSize={2.4 / s} textAnchor={a} fill="#2f353b" style={halo(s)}>
          {tol}
        </text>
      )}
    </g>
  );
}

export function Balloon({ n, x, y, tx, ty, dashed }: { n: number | string; x: number; y: number; tx: number; ty: number; dashed?: boolean }) {
  const s = useS();
  const r = 3.8 / s;
  const dx = tx - x, dy = ty - y;
  const L = Math.hypot(dx, dy) || 1;
  return (
    <g>
      <line x1={x + (dx / L) * r} y1={y + (dy / L) * r} x2={tx} y2={ty} stroke={INK} strokeWidth={0.25 / s} strokeDasharray={dashed ? `${1.5 / s} ${1 / s}` : undefined} />
      <circle cx={tx} cy={ty} r={0.7 / s} fill={INK} />
      <circle cx={x} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth={0.4 / s} />
      <text x={x} y={y + 1.3 / s} fontSize={3.6 / s} textAnchor="middle" fontWeight={700} fill={INK}>
        {n}
      </text>
    </g>
  );
}

// quadro de tolerâncias geométricas
export function GDT({ x, y, sym, val, datum }: { x: number; y: number; sym: string; val: string; datum: string }) {
  const s = useS();
  const w = (val.length * 1.9 + datum.length * 2 + 10) / s;
  return (
    <g stroke={INK} strokeWidth={0.25 / s} fill="#fff">
      <rect x={x} y={y} width={w} height={5 / s} />
      <line x1={x + 5 / s} y1={y} x2={x + 5 / s} y2={y + 5 / s} />
      <line x1={x + (5 + val.length * 1.9 + 2) / s} y1={y} x2={x + (5 + val.length * 1.9 + 2) / s} y2={y + 5 / s} />
      <g stroke="none" fill={INK} fontSize={3 / s}>
        <text x={x + 2.5 / s} y={y + 3.6 / s} textAnchor="middle">{sym}</text>
        <text x={x + 6 / s} y={y + 3.6 / s}>{val}</text>
        <text x={x + (5 + val.length * 1.9 + 3) / s} y={y + 3.6 / s}>{datum}</text>
      </g>
    </g>
  );
}

export function DatumTri({ x, y, label }: { x: number; y: number; label: string }) {
  const s = useS();
  return (
    <g>
      <polygon points={`${x},${y} ${x - 1.8 / s},${y + 3.2 / s} ${x + 1.8 / s},${y + 3.2 / s}`} fill={INK} />
      <line x1={x} y1={y + 3.2 / s} x2={x} y2={y + 6 / s} stroke={INK} strokeWidth={0.25 / s} />
      <rect x={x - 2.2 / s} y={y + 6 / s} width={4.4 / s} height={4.4 / s} fill="#fff" stroke={INK} strokeWidth={0.3 / s} />
      <text x={x} y={y + 9.4 / s} fontSize={3.2 / s} textAnchor="middle" fill={INK}>{label}</text>
    </g>
  );
}

// tabela de tolerâncias (coordenadas da folha, s=1)
export function Table({ x, y, cols, rows, rowH = 6, fs = 2.7, head = true }: { x: number; y: number; cols: { w: number; label: string }[]; rows: string[][]; rowH?: number; fs?: number; head?: boolean }) {
  const W = cols.reduce((a, c) => a + c.w, 0);
  let cx = x;
  const xs = cols.map((c) => { const v = cx; cx += c.w; return v; });
  const H = rowH * (rows.length + (head ? 1 : 0));
  return (
    <g stroke={INK} strokeWidth="0.25" fill="none">
      <rect x={x} y={y} width={W} height={H} strokeWidth="0.5" />
      {head && <rect x={x} y={y} width={W} height={rowH} fill="#e8e6df" />}
      {Array.from({ length: rows.length + (head ? 1 : 0) - 1 }, (_, i) => (
        <line key={i} x1={x} x2={x + W} y1={y + rowH * (i + 1)} y2={y + rowH * (i + 1)} />
      ))}
      {xs.slice(1).map((v, i) => (
        <line key={i} x1={v} x2={v} y1={y} y2={y + H} />
      ))}
      <g stroke="none" fill={INK} fontSize={fs}>
        {head && cols.map((c, i) => <text key={i} x={xs[i] + 1.5} y={y + rowH * 0.68} fontWeight={700}>{c.label}</text>)}
        {rows.map((r, ri) => r.map((t, ci) => <text key={`${ri}-${ci}`} x={xs[ci] + 1.5} y={y + rowH * (ri + (head ? 1 : 0)) + rowH * 0.68}>{t}</text>))}
      </g>
    </g>
  );
}

// moldura de visualização com zoom e download
export function DrawingFrame({ children, filename }: { children: ReactNode; filename: string }) {
  const [zoom, setZoom] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const download = () => {
    const svg = box.current?.querySelector("svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename + ".svg";
    a.click();
    URL.revokeObjectURL(url);
  };
  const printSheet = () => {
    const svg = box.current?.querySelector("svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>${filename}</title><style>@page{size:A3 landscape;margin:6mm}body{margin:0;display:grid;place-items:center;background:#fff}svg{width:100%;height:auto;max-height:100vh}</style></head><body>${xml}<script>window.onload=()=>{window.print();}</script></body></html>`);
    w.document.close();
  };
  return (
    <div className="rounded-[10px] border border-slate-800 bg-slate-900/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
        <div className="flex items-center gap-1">
          {[1, 1.5, 2, 3].map((z) => (
            <button key={z} onClick={() => setZoom(z)} className={`rounded px-2 py-1 text-[11px] font-medium ${zoom === z ? "bg-amber-400/15 text-amber-300" : "text-slate-300 hover:bg-slate-800"}`}>
              {z * 100}%
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={printSheet} className="rounded-md border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800">
            🖨 Imprimir / PDF
          </button>
          <button onClick={download} className="rounded-md border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800">
            ⬇ Baixar SVG
          </button>
        </div>
      </div>
      <div ref={box} className="max-h-[78vh] overflow-auto p-2">
        <div style={{ width: `${zoom * 100}%` }} className="mx-auto shadow-2xl shadow-black/50">
          {children}
        </div>
      </div>
    </div>
  );
}
