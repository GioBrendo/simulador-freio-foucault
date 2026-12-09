import { useEffect, useRef } from "react";
import { K, type Inputs, type State } from "../../lib/motorModel";

export interface Live {
  I: number;
  ang: number;
}

export default function CircuitLive({ live, inp, st }: { live: React.MutableRefObject<Live>; inp: Inputs; st: State }) {
  const flows = useRef<(SVGPathElement | null)[]>([]);
  const rotor = useRef<SVGGElement>(null);
  const off = useRef(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const I = live.current.I;
      const sp = Math.sign(I) * (14 + (Math.min(Math.abs(I), 40) / 40) * 140);
      off.current -= (Math.abs(I) > 0.05 ? sp : 0) * dt;
      flows.current.forEach((p) => {
        if (p) p.style.strokeDashoffset = String(off.current);
      });
      if (rotor.current) rotor.current.setAttribute("transform", `rotate(${(live.current.ang * 180) / Math.PI} 370 115)`);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  const closed = inp.on && !st.blown;
  const flowing = Math.abs(st.I) > 0.05;
  const stage1 = inp.startMode === "resistor" && st.rext > 0;
  const resMode = inp.startMode === "resistor";
  const wire = "#6a7076";
  const flowProps = {
    fill: "none" as const,
    stroke: "#ffb454",
    strokeWidth: 3.2,
    strokeDasharray: "1.5 10",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const FP = (i: number, d: string, show = true) => (
    <path key={i} ref={(el) => { flows.current[i] = el; }} d={d} {...flowProps} opacity={flowing && show ? 1 : 0} />
  );

  return (
    <svg viewBox="0 0 480 230" className="w-full">
      {/* fios */}
      <g stroke={wire} strokeWidth="2" fill="none" strokeLinejoin="round">
        <path d="M40,105 L40,40 L90,40" />
        <path d="M130,40 L170,40" />
        <path d="M220,40 L250,40" />
        {resMode ? (
          <>
            <path d="M250,40 L250,76 L266,76" />
            <path d="M314,76 L330,76 L330,40" />
            <path d="M250,40 L262,40" />
            <path d="M318,40 L330,40" />
          </>
        ) : (
          <path d="M250,40 L330,40" />
        )}
        <path d="M330,40 L370,40 L370,85" />
        <path d="M370,40 L440,40 L440,100" />
        <path d="M370,145 L370,200 L262,200" />
        <path d="M238,200 L40,200 L40,123" />
        <path d="M440,128 L440,200 L370,200" />
      </g>
      {/* fluxo de corrente */}
      {FP(0, "M40,105 L40,40 L90,40")}
      {FP(1, "M130,40 L170,40", closed || flowing)}
      {FP(2, "M220,40 L250,40", closed)}
      {FP(3, resMode ? "M250,40 L262,40" : "M250,40 L330,40", closed)}
      {FP(4, "M250,40 L250,76 L266,76 M314,76 L330,76 L330,40", stage1 && closed)}
      {FP(5, "M330,40 L370,40 L370,85", closed)}
      {FP(6, "M370,145 L370,200 L262,200", closed)}
      {FP(7, "M238,200 L40,200 L40,123", closed)}

      {/* bateria */}
      <g stroke="#e8e6df" strokeWidth="2.4">
        <line x1="26" y1="105" x2="54" y2="105" />
        <line x1="33" y1="111" x2="47" y2="111" strokeWidth="4" />
        <line x1="26" y1="117" x2="54" y2="117" />
        <line x1="33" y1="123" x2="47" y2="123" strokeWidth="4" />
      </g>
      <text x="60" y="108" fontSize="10" fill="#fca5a5">+</text>
      <text x="60" y="126" fontSize="10" fill="#93c5fd">−</text>
      <text x="8" y="150" fontSize="10" fill="#8e939a">Bateria</text>
      <text x="8" y="162" fontSize="11" fill="#e8e6df" fontFamily="IBM Plex Mono, ui-monospace, monospace">{inp.vbat.toFixed(1)} V</text>

      {/* fusível */}
      <rect x="90" y="33" width="40" height="14" rx="3" fill="#101215" stroke={st.blown ? "#ff5c45" : "#e8e6df"} strokeWidth="1.8" />
      {st.blown ? (
        <g stroke="#ff5c45" strokeWidth="2">
          <path d="M94,40 L108,40 M114,40 L126,40" />
          <path d="M108,34 L114,46 M114,34 L108,46" />
        </g>
      ) : (
        <path d="M94,40 C100,33 104,47 110,40 C116,33 120,47 126,40" stroke={st.fuseHeat > 0.5 ? "#fb923c" : "#e8e6df"} strokeWidth="1.6" fill="none" />
      )}
      <text x="110" y="24" textAnchor="middle" fontSize="10" fill={st.blown ? "#ff8f7c" : "#8e939a"}>
        F1 · {inp.fuse} A {st.blown ? "(aberto)" : ""}
      </text>

      {/* contato K1 */}
      <g stroke="#e8e6df" strokeWidth="2.2" fill="none">
        <circle cx="170" cy="40" r="2.6" fill="#101215" />
        <circle cx="220" cy="40" r="2.6" fill="#101215" />
        <line x1="170" y1="40" x2={closed ? 220 : 212} y2={closed ? 40 : 20} stroke={closed ? "#74c48f" : "#e8e6df"} />
      </g>
      <text x="195" y="12" textAnchor="middle" fontSize="10" fill="#8e939a">K1 {inp.duty < 0.995 ? `· PWM ${(inp.duty * 100).toFixed(0)}%` : ""}</text>

      {/* resistor de partida */}
      {resMode && (
        <g>
          <rect x="266" y="69" width="48" height="14" fill="#101215" stroke={stage1 ? "#ffb454" : "#e8e6df"} strokeWidth="1.8" />
          <text x="290" y="98" textAnchor="middle" fontSize="10" fill="#8e939a">Rp {K.rp.toFixed(2)} Ω</text>
          <circle cx="262" cy="40" r="2.4" fill="#101215" stroke="#e8e6df" strokeWidth="1.6" />
          <circle cx="318" cy="40" r="2.4" fill="#101215" stroke="#e8e6df" strokeWidth="1.6" />
          <line x1="262" y1="40" x2={stage1 ? 308 : 318} y2={stage1 ? 22 : 40} stroke={stage1 ? "#e8e6df" : "#74c48f"} strokeWidth="2.2" />
          <text x="290" y="16" textAnchor="middle" fontSize="10" fill="#8e939a">K3 (curto em Rp)</text>
        </g>
      )}

      {/* motor */}
      <circle cx="370" cy="115" r="30" fill="#0f1113" stroke="#63c7d6" strokeWidth="2.2" />
      <g ref={rotor}>
        <line x1="370" y1="115" x2="370" y2="93" stroke="#63c7d6" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="370" cy="93" r="2.6" fill="#63c7d6" />
      </g>
      <circle cx="370" cy="115" r="9" fill="#0f1113" stroke="#63c7d6" strokeWidth="1.6" />
      <text x="370" y="119" textAnchor="middle" fontSize="12" fontWeight="700" fill="#e0f2fe">M</text>
      <text x="370" y="162" textAnchor="middle" fontSize="10" fill="#8e939a">Motor CC · Ra {st.raHot.toFixed(2)} Ω</text>

      {/* diodo roda livre */}
      <g stroke="#e8e6df" strokeWidth="2" fill="#101215">
        <path d="M432,128 L448,128 L440,112 Z" />
        <line x1="431" y1="110" x2="449" y2="110" />
      </g>
      <text x="456" y="122" fontSize="10" fill="#8e939a">D1</text>
      <text x="438" y="152" textAnchor="middle" fontSize="9" fill="#6a7076">roda livre</text>

      {/* amperímetro */}
      <circle cx="250" cy="200" r="12" fill="#101215" stroke="#ffb454" strokeWidth="1.8" />
      <text x="250" y="204" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffb454">A</text>
      <text x="250" y="226" textAnchor="middle" fontSize="11" fill="#ffd29a" fontFamily="IBM Plex Mono, ui-monospace, monospace">{Math.abs(st.I).toFixed(1)} A</text>
      <text x="120" y="218" textAnchor="middle" fontSize="10" fill="#8e939a" fontFamily="IBM Plex Mono, ui-monospace, monospace">Vmotor {st.vmot.toFixed(1)} V · FEM {st.emf.toFixed(1)} V</text>
    </svg>
  );
}
