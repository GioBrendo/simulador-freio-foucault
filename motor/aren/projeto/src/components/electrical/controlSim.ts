import { useCallback, useEffect, useRef, useState } from "react";

export type Motor = "dc" | "ac";
export type Mode = "direct" | "reduced";

export interface Ctl {
  q1: boolean; // seccionadora / disjuntor geral
  s1: boolean; // botão liga (NA) pressionado
  s0: boolean; // botão desliga (NF) pressionado
  ovl: boolean; // relé térmico disparado
  k1: boolean;
  k2: boolean; // estágio 1 (estrela / resistor)
  k3: boolean; // estágio 2 (triângulo / direto)
  kt: number; // tempo acumulado do temporizador (s)
  ktOn: boolean; // bobina KT1 energizada
  ktOut: boolean; // contatos temporizados comutados
}

export const initCtl: Ctl = { q1: true, s1: false, s0: false, ovl: false, k1: false, k2: false, k3: false, kt: 0, ktOn: false, ktOut: false };

export function stepCtl(c: Ctl, mode: Mode, T: number, dt: number): Ctl {
  const ctrl = c.q1 && !c.s0 && !c.ovl;
  const k1 = ctrl && (c.s1 || c.k1);
  if (mode === "direct") return { ...c, k1, k2: false, k3: false, kt: 0, ktOn: false, ktOut: false };
  // bobina do temporizador: K1 (13-14) em série com K3 (21-22 NF)
  const ktOn = c.q1 && c.k1 && !c.k3;
  const kt = ktOn ? c.kt + dt : 0;
  const ktOut = ktOn && kt >= T;
  // K2: K1 · K3(NF) · KT1(55-56, NF temporizado)
  const k2 = c.q1 && c.k1 && !c.k3 && !c.ktOut;
  // K3: K1 · K2(NF) · (KT1(67-68, NA temporizado) + K3 selo)
  const k3 = c.q1 && c.k1 && !c.k2 && (c.ktOut || c.k3);
  return { ...c, k1, k2, k3, kt, ktOn, ktOut };
}

export type Stage = "off" | "run" | "star" | "trans" | "delta";
export function stageOf(c: Ctl, mode: Mode): Stage {
  if (!c.k1) return "off";
  if (mode === "direct") return "run";
  if (c.k3) return "delta";
  if (c.k2) return "star";
  return "trans";
}

export function useControl(mode: Mode, T: number) {
  const [c, setC] = useState<Ctl>(initCtl);
  const modeRef = useRef(mode);
  const tRef = useRef(T);
  modeRef.current = mode;
  tRef.current = T;
  useEffect(() => {
    const id = setInterval(() => setC((p) => stepCtl(p, modeRef.current, tRef.current, 0.05)), 50);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    setC((p) => ({ ...initCtl, q1: p.q1 }));
  }, [mode]);
  const act = {
    // mantém o botão ao menos um ciclo de varredura (≥ 120 ms) para toques rápidos
    s1: useCallback((v: boolean) => (v ? setC((p) => ({ ...p, s1: true })) : void setTimeout(() => setC((p) => ({ ...p, s1: false })), 120)), []),
    s0: useCallback((v: boolean) => (v ? setC((p) => ({ ...p, s0: true })) : void setTimeout(() => setC((p) => ({ ...p, s0: false })), 120)), []),
    ovl: useCallback((v: boolean) => setC((p) => ({ ...p, ovl: v })), []),
    q1: useCallback((v: boolean) => setC((p) => ({ ...p, q1: v })), []),
    reset: useCallback(() => setC({ ...initCtl }), []),
  };
  return { c, act };
}
