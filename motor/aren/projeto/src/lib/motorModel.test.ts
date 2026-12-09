import { describe, expect, it } from "vitest";
import { DEFAULTS, initState, jTotal, K, rpmOf, step, type Inputs } from "./motorModel";

function runFor(inp: Inputs, seconds: number, dt = 5e-4) {
  const s = initState();
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) step(s, inp, dt);
  return s;
}

describe("motorModel", () => {
  it("motor em vazio (12 V) atinge rotação nominal esperada (~2850 rpm)", () => {
    const inp: Inputs = { ...DEFAULTS, on: true, loadTorque: 0, coupling: "none", fuse: 40, ovlIr: 16 };
    const s = runFor(inp, 2.5);
    const rpm = rpmOf(s.w);
    expect(rpm).toBeGreaterThan(2650);
    expect(rpm).toBeLessThan(3100);
    expect(s.I).toBeGreaterThan(0.5);
    expect(s.I).toBeLessThan(3.5);
    expect(s.blown).toBe(false);
    expect(s.ovlTrip).toBe(false);
  });

  it("rotor bloqueado gera corrente de estol (~28 A) e aciona proteção", () => {
    const inp: Inputs = { ...DEFAULTS, on: true, locked: true, fuse: 20, ovlIr: 14 };
    const s = runFor(inp, 5.0);
    expect(s.w).toBe(0);
    expect(s.blown || s.ovlTrip).toBe(true);
  });

  it("partida em 2 estágios (Rp) reduz pico de corrente em relação à direta", () => {
    const base: Inputs = { ...DEFAULTS, on: true, coupling: "bench", loadTorque: 0.4, fuse: 40, ovlIr: 16 };
    const peakOf = (inp: Inputs) => {
      const s = initState();
      let pk = 0;
      for (let i = 0; i < 600; i++) {
        step(s, inp, 5e-4);
        pk = Math.max(pk, Math.abs(s.I));
      }
      return pk;
    };
    const pkDirect = peakOf({ ...base, startMode: "direct" });
    const pkRes = peakOf({ ...base, startMode: "resistor" });
    expect(pkRes).toBeLessThan(pkDirect * 0.75);
  });

  it("parada de emergência (E-STOP) corta alimentação e zera tensão aplicada", () => {
    const inp: Inputs = { ...DEFAULTS, on: true, estop: true };
    const s = runFor(inp, 0.2);
    expect(s.vsrc).toBe(0);
    expect(s.vmot).toBe(0);
    expect(s.I).toBe(0);
    expect(s.w).toBe(0);
  });

  it("acoplamento de bancada aumenta inércia total em relação ao rotor isolado", () => {
    expect(jTotal("bench")).toBeGreaterThan(jTotal("fan"));
    expect(jTotal("fan")).toBeGreaterThan(jTotal("none"));
    expect(jTotal("none")).toBe(K.J);
  });
});
