import { useEffect, useRef } from "react";
import { rotorOutline, slotPath, sectorPath, pt } from "../../lib/geometry";
import type { Live } from "./CircuitLive";

const cx = 130, cy = 130, S = 3.1;

export default function CrossSectionLive({ live }: { live: React.MutableRefObject<Live> }) {
  const rotG = useRef<SVGGElement>(null);
  const marks = useRef<SVGGElement>(null);
  const commG = useRef<SVGGElement>(null);
  const arrow = useRef<SVGGElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const { I, ang } = live.current;
      const deg = (ang * 180) / Math.PI;
      rotG.current?.setAttribute("transform", `rotate(${deg} ${cx} ${cy})`);
      commG.current?.setAttribute("transform", `rotate(${deg} ${cx} ${cy})`);
      const m = marks.current;
      if (m) {
        const kids = m.children;
        const mag = Math.min(1, Math.abs(I) / 30);
        for (let i = 0; i < 12; i++) {
          const a = (((deg + i * 30) % 360) + 360) % 360;
          const topN = a < 78 || a > 282;
          const botS = a > 102 && a < 258;
          const g = kids[i] as SVGGElement;
          const [x, y] = pt(cx, cy, 24.5 * S, a);
          const on = Math.abs(I) > 0.05 && (topN || botS);
          const out = (topN ? 1 : -1) * (I >= 0 ? 1 : -1) > 0;
          g.setAttribute("transform", `translate(${x} ${y})`);
          g.style.opacity = on ? "1" : "0.12";
          const r = 4 + 4.5 * mag;
          const circ = g.children[0] as SVGCircleElement;
          circ.setAttribute("r", String(r));
          circ.setAttribute("stroke", out ? "#ffb454" : "#63c7d6");
          const dot = g.children[1] as SVGCircleElement;
          dot.style.display = out ? "block" : "none";
          dot.setAttribute("r", String(r * 0.38));
          const x1 = g.children[2] as SVGPathElement;
          x1.style.display = out ? "none" : "block";
          const q = r * 0.62;
          x1.setAttribute("d", `M${-q},${-q} L${q},${q} M${-q},${q} L${q},${-q}`);
        }
      }
      const ar = arrow.current;
      if (ar) {
        const dir = Math.sign(live.current.I) || 1;
        ar.setAttribute("transform", `scale(${dir} 1) translate(${dir < 0 ? -2 * cx : 0} 0)`);
        ar.style.opacity = Math.abs(live.current.I) > 0.05 ? "1" : "0.15";
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  return (
    <svg viewBox="0 0 260 260" className="mx-auto w-full max-w-[340px]">
      <defs>
        <pattern id="hs-live" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="5" fill="#1d2126" />
          <line x1="0" y1="0" x2="0" y2="5" stroke="#4b5157" strokeWidth="1.2" />
        </pattern>
        <marker id="fl" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#8ad7e3" />
        </marker>
      </defs>
      {/* carcaça */}
      <circle cx={cx} cy={cy} r={36.75 * S} fill="none" stroke="#8e939a" strokeWidth={1.5 * S} />
      {/* ímãs */}
      <path d={sectorPath(cx, cy, 31 * S, 36 * S, -60, 60)} fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1.2" />
      <path d={sectorPath(cx, cy, 31 * S, 36 * S, 120, 240)} fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.2" />
      <text x={cx} y={cy - 33.5 * S + 5} textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">N</text>
      <text x={cx} y={cy + 33.5 * S + 5} textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">S</text>
      {/* rotor */}
      <g ref={rotG}>
        <path d={rotorOutline(cx, cy, 30 * S, 19 * S, 12, 5, 0)} fill="url(#hs-live)" stroke="#8e939a" strokeWidth="1" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={slotPath(cx, cy, 30 * S, 19 * S, i * 30, 5)} fill="#b45309" opacity=".85" />
        ))}
        <circle cx={cx} cy={cy} r={4 * S} fill="#c4c6c7" stroke="#4b5157" />
        <line x1={cx} y1={cy} x2={cx} y2={cy - 4 * S} stroke="#ef4444" strokeWidth="2" />
      </g>
      {/* fluxo magnético */}
      <g stroke="#8ad7e3" strokeWidth="1.2" strokeDasharray="4 4" opacity=".55" fill="none">
        {[-34, -17, 0, 17, 34].map((dx) => (
          <path key={dx} d={`M${cx + dx},${cy - 31 * S + 2} L${cx + dx},${cy + 31 * S - 8}`} markerEnd="url(#fl)" />
        ))}
      </g>
      {/* comutador e escovas (projeção) */}
      <g ref={commG}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={sectorPath(cx, cy, 8 * S, 10 * S, i * 30 + 2, i * 30 + 28)} fill="#e8a15c" stroke="#78350f" strokeWidth=".8" />
        ))}
      </g>
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={cx + s * 16 * S - 6 * S * 1} y={cy - 2.5 * S} width={12 * S} height={5 * S} fill="#0f1113" stroke="#e8e6df" strokeWidth="1" opacity=".95" />
          <text x={cx + s * 16 * S} y={cy + 1.5} textAnchor="middle" fontSize="8" fill="#e8e6df">{s > 0 ? "+" : "−"}</text>
        </g>
      ))}
      {/* marcadores de corrente nas ranhuras */}
      <g ref={marks}>
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i}>
            <circle r="6" fill="#0f1113" stroke="#ffb454" strokeWidth="1.6" />
            <circle r="2.5" fill="#ffb454" />
            <path d="" stroke="#63c7d6" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
      {/* sentido de giro */}
      <g ref={arrow} fill="none" stroke="#a7f3d0" strokeWidth="2.4" strokeLinecap="round">
        <path d={`M${pt(cx, cy, 41 * S, -38)[0]},${pt(cx, cy, 41 * S, -38)[1]} A${41 * S},${41 * S} 0 0 1 ${pt(cx, cy, 41 * S, 38)[0]},${pt(cx, cy, 41 * S, 38)[1]}`} />
        <path d={`M${pt(cx, cy, 41 * S, 38)[0] - 7},${pt(cx, cy, 41 * S, 38)[1] - 7} L${pt(cx, cy, 41 * S, 38)[0]},${pt(cx, cy, 41 * S, 38)[1]} L${pt(cx, cy, 41 * S, 38)[0] - 8},${pt(cx, cy, 41 * S, 38)[1] + 5}`} />
      </g>
    </svg>
  );
}
