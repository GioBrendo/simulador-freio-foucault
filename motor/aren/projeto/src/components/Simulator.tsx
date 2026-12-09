import { useEffect, useRef, useState } from "react";
import Motor3D, { type CameraCmd, type ViewMode } from "./Motor3D";
import Scope, { type ScopeData } from "./sim/Scope";
import Curves from "./sim/Curves";
import CircuitLive, { type Live } from "./sim/CircuitLive";
import CrossSectionLive from "./sim/CrossSectionLive";
import Gauges from "./sim/Gauges";
import { Btn, Card, Seg, Slider, Stat, Toggle } from "./ui";
import { COUPLING_LABEL, DEFAULTS, initState, jTotal, K, rpmOf, step, type Coupling, type Inputs, type State } from "../lib/motorModel";
import { PARTS, STEPS } from "../lib/geometry";
import { cn } from "../utils/cn";

const WIN: Record<number, number> = { 1: 8, 0.2: 2.5, 0.05: 0.6 };
const LOG_MAX = 6000;

// registro de dados para exportação (CSV)
type LogRow = [number, number, number, number, number, number, number, number, number, number, number, number, number];
const LOG_HEAD = ["t (s)", "V fonte (V)", "V motor (V)", "I (A)", "rotação (rpm)", "FEM (V)", "T eletromag. (N·m)", "T carga (N·m)", "P elét. (W)", "P mec. (W)", "rendimento (%)", "temp. enrolamento (°C)", "imagem térmica F2 (%)"];

export default function Simulator() {
  const [inp, setInp] = useState<Inputs>(DEFAULTS);
  const [timeScale, setTimeScale] = useState(1);
  const [longWin, setLongWin] = useState(false);
  const [view, setView] = useState<ViewMode>("assembled");
  const [explode, setExplode] = useState(0);
  const showFan = inp.coupling === "fan";
  const showStand = inp.coupling === "bench";
  const [sel, setSel] = useState<number | null>(null);
  const [cam, setCam] = useState<CameraCmd>({ view: "iso", n: 0 });
  const [autoRotate, setAutoRotate] = useState(false);
  const [snap, setSnap] = useState<State>(initState());
  const [peak, setPeak] = useState(0);

  const stRef = useRef<State>(initState());
  const inpRef = useRef(inp);
  inpRef.current = inp;
  const tsRef = useRef(timeScale);
  tsRef.current = timeScale;
  const angleRef = useRef(0);
  const heatRef = useRef(0);
  const live = useRef<Live>({ I: 0, ang: 0 });
  const scope = useRef<ScopeData>({ t: [], rpm: [], i: [] });
  const win = useRef(WIN[1]);
  const peakRef = useRef(0);
  const wasOn = useRef(false);
  const log = useRef<LogRow[]>([]);
  const [logN, setLogN] = useState(0);

  useEffect(() => {
    win.current = (WIN[timeScale] ?? 8) * (longWin ? 2.5 : 1);
  }, [timeScale, longWin]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let accLog = 0;
    let visAng = 0;
    let hudT = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      // o carimbo do rAF pode ser anterior ao performance.now() inicial: dt negativo faria
      // exp(−dt/τ) estourar para ∞ e 0·∞ = NaN no estado
      const dtReal = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      const st = stRef.current;
      const ip = inpRef.current;
      if (ip.on && !wasOn.current) peakRef.current = 0;
      wasOn.current = ip.on;
      const simDt = dtReal * tsRef.current;
      const n = Math.max(1, Math.ceil(simDt / 2e-4));
      const dt = simDt / n;
      const sd = win.current / 600;
      const sc = scope.current;
      for (let k = 0; k < n; k++) {
        step(st, ip, dt);
        peakRef.current = Math.max(peakRef.current, Math.abs(st.I));
        acc += dt;
        if (acc >= sd) {
          acc = 0;
          sc.t.push(st.t);
          sc.rpm.push(Math.abs(rpmOf(st.w)));
          sc.i.push(Math.abs(st.I));
        }
        // registro grava só enquanto algo acontece (motor energizado ou girando)
        accLog += dt;
        if (accLog >= sd * 1.5 && (ip.on || Math.abs(st.w) > 0.5 || Math.abs(st.I) > 0.01)) {
          accLog = 0;
          const L = log.current;
          L.push([st.t, st.vsrc, st.vmot, st.I, rpmOf(st.w), st.emf, st.tem, st.tload, st.pel, st.pmec, st.eff, st.temp, st.ovlHeat * 100]);
          if (L.length > LOG_MAX) L.splice(0, L.length - LOG_MAX);
        }
      }
      while (sc.t.length && sc.t[0] < st.t - win.current * 1.05) {
        sc.t.shift();
        sc.rpm.shift();
        sc.i.shift();
      }
      // animação visual (saturada para evitar efeito estroboscópico)
      const wVis = Math.sign(st.w) * 16 * (1 - Math.exp(-Math.abs(st.w) / 55));
      visAng += wVis * dtReal;
      angleRef.current = visAng;
      live.current.I = st.I;
      live.current.ang = visAng;
      heatRef.current = (st.temp - K.tamb) / 110;
      hudT += dtReal;
      if (hudT > 0.07) {
        hudT = 0;
        setSnap({ ...st });
        setPeak(peakRef.current);
        setLogN(log.current.length);
        // F2 disparado: o contato 95-96 abre o comando e K1 cai (perde o selo) — exige novo LIGA
        if (st.ovlTrip && ip.on) setInp((p) => ({ ...p, on: false }));
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const set = <T extends keyof Inputs>(k: T, v: Inputs[T]) => setInp((p) => ({ ...p, [k]: v }));
  const resetAll = () => {
    stRef.current = initState();
    scope.current.t.length = scope.current.rpm.length = scope.current.i.length = 0;
    log.current.length = 0;
    setLogN(0);
    peakRef.current = 0;
    setPeak(0);
  };
  const exportCsv = () => {
    const f = (v: number) => (Number.isFinite(v) ? v.toFixed(4).replace(".", ",") : "");
    const lines = [LOG_HEAD.join(";"), ...log.current.map((r) => r.map(f).join(";"))];
    const meta = `# Motor CC 12 V · Vbat=${inp.vbat} V · PWM=${Math.round(inp.duty * 100)} % · partida=${inp.startMode} · carga=${inp.loadMode} ${inp.loadTorque} N·m · acoplamento=${COUPLING_LABEL[inp.coupling]} · J=${jTotal(inp.coupling).toExponential(2)} kg·m² · Ra=${inp.ra} Ω`;
    const url = URL.createObjectURL(new Blob(["﻿" + meta + "\n" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "ensaio-motor-cc.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  const emergency = (v: boolean) => setInp((p) => ({ ...p, estop: v, on: v ? false : p.on }));
  const rearmF2 = () => {
    stRef.current.ovlTrip = false;
  };
  const rpm = Math.abs(rpmOf(snap.w));
  // aceleração atual (J·dω/dt = T_em − T_carga − T_atrito), em rpm/s no sentido de giro
  const netT = snap.tem - snap.tload - K.tc * Math.tanh(snap.w / 3) - K.b * snap.w;
  const accRpm = Math.sign(snap.w || 1) * rpmOf(netT / jTotal(inp.coupling));
  const status = inp.estop
    ? { t: "EMERGÊNCIA acionada — comando bloqueado", c: "text-rose-400" }
    : snap.blown
    ? { t: "Fusível aberto — circuito interrompido", c: "text-rose-400" }
    : snap.ovlTrip
    ? { t: "Relé térmico F2 disparou — sobrecarga", c: "text-rose-400" }
    : !inp.on
      ? rpm > 30
        ? { t: "Desligado — desacelerando por inércia", c: "text-amber-300" }
        : { t: "Desligado", c: "text-slate-400" }
      : inp.locked
        ? { t: "Rotor travado — corrente de estol!", c: "text-rose-400" }
        : snap.tOn < 0.35
          ? { t: "Partida — corrente de pico", c: "text-amber-300" }
          : Math.abs(accRpm) > 40
            ? { t: `${accRpm > 0 ? "Acelerando" : "Desacelerando"} — ${Math.abs(accRpm).toFixed(0)} rpm/s`, c: "text-amber-300" }
            : { t: "Em regime", c: "text-emerald-400" };
  const part = sel ? PARTS.find((p) => p.id === sel) : null;
  const overT = snap.temp > 130;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
      <div className="min-w-0 space-y-4">
        {/* ===== viewport 3D ===== */}
        <div className="relative h-[580px] overflow-hidden rounded-[10px] border border-slate-800 bg-[radial-gradient(ellipse_at_50%_35%,#1c1f23_0%,#0f1113_72%)]">
          <Motor3D mode={view} explode={explode} showFan={showFan} showStand={showStand} angleRef={angleRef} heatRef={heatRef} selected={sel} onSelect={setSel} cameraCmd={cam} autoRotate={autoRotate} />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <Seg value={view} onChange={(v) => { setView(v); if (v === "section") setExplode(0); }} options={[{ v: "assembled", label: "Montado" }, { v: "xray", label: "Raio‑X" }, { v: "section", label: "Corte (seção)" }]} />
              <Seg
                value={inp.coupling}
                onChange={(v: Coupling) => set("coupling", v)}
                options={(["none", "fan", "bench"] as const).map((v) => ({ v, label: COUPLING_LABEL[v], title: `J total = ${(jTotal(v) * 1e3).toFixed(2)}×10⁻³ kg·m²` }))}
              />
            </div>
            <div className="pointer-events-auto flex gap-1">
              {(["iso", "side", "front", "rear", "top"] as const).map((v) => (
                <button key={v} onClick={() => setCam((c) => ({ view: v, n: c.n + 1 }))} className="rounded-[5px] border border-slate-800 bg-slate-950/70 px-2 py-1 font-mono text-[10.5px] text-[#a9aeb4] transition-colors hover:border-slate-600 hover:text-slate-100">
                  {{ iso: "ISO", side: "Lateral", front: "Frontal", rear: "Traseira", top: "Topo" }[v]}
                </button>
              ))}
              <button
                onClick={() => setAutoRotate((v) => !v)}
                title="Alternar rotação automática da câmera"
                className={cn(
                  "rounded-[5px] border px-2 py-1 font-mono text-[10.5px] transition-colors",
                  autoRotate ? "border-amber-400/70 bg-amber-400/15 text-amber-300" : "border-slate-800 bg-slate-950/70 text-[#a9aeb4] hover:border-slate-600 hover:text-slate-100"
                )}
              >
                ↻ Girar
              </button>
            </div>
          </div>

          {/* explodir */}
          <div className="pointer-events-auto absolute bottom-3 left-3 w-64 rounded-lg border border-slate-700 bg-slate-950/80 p-3 backdrop-blur">
            <Slider label="Vista explodida" value={Math.round(explode * 100)} min={0} max={100} unit="%" disabled={view === "section"} onChange={(v) => setExplode(v / 100)} />
            <p className="mt-1.5 text-[10px] leading-snug text-slate-500">{view === "section" ? "Plano de corte longitudinal pelo eixo (hachura por material)." : "Arraste para girar · roda do mouse = zoom · clique numa peça para ver detalhes."}</p>
          </div>

          {/* HUD */}
          <div className="pointer-events-none absolute bottom-3 right-3 w-60 rounded-lg border border-slate-700 bg-slate-950/80 p-3 backdrop-blur">
            <div className={cn("mb-1 text-[11px] font-medium", status.c)}>{status.t}</div>
            <div className="flex items-end justify-between">
              <div>
                <div className="font-mono text-4xl font-medium leading-none tabular-nums text-cyan-400">{rpm.toFixed(0)}</div>
                <div className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-slate-500">rpm</div>
              </div>
              <div className="text-right font-mono text-xs leading-5">
                <div className="text-amber-300">{Math.abs(snap.I).toFixed(1)} A</div>
                <div className="text-slate-300">{snap.vmot.toFixed(1)} V</div>
                <div className={overT ? "text-rose-400" : "text-slate-300"}>{snap.temp.toFixed(0)} °C</div>
              </div>
            </div>
          </div>

          {part && (
            <div className="pointer-events-auto absolute left-3 top-16 w-72 rounded-lg border border-amber-400/40 bg-slate-950/90 p-3 text-xs backdrop-blur">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-amber-400">Item {part.id} · montagem passo {part.step}</div>
                  <div className="text-sm font-semibold text-slate-100">{part.name}</div>
                </div>
                <button onClick={() => setSel(null)} className="text-slate-500 hover:text-slate-200">✕</button>
              </div>
              <dl className="mt-2 space-y-1 text-slate-300">
                <div><dt className="inline text-slate-500">Material: </dt><dd className="inline">{part.material}</dd></div>
                <div><dt className="inline text-slate-500">Especificação: </dt><dd className="inline">{part.spec}</dd></div>
                <div><dt className="inline text-slate-500">Quantidade: </dt><dd className="inline">{part.qty}</dd></div>
              </dl>
              <p className="mt-2 leading-snug text-slate-400">{part.note}</p>
            </div>
          )}
        </div>

        {/* ===== instrumentos analógicos ===== */}
        <Card title="Painel de instrumentos" right={<span className="text-[10px] text-slate-500">ponteiros ao vivo · faixas = valores típicos da bancada</span>}>
          <Gauges v={snap.vmot} i={snap.I} rpm={rpm} ovl={snap.ovlHeat} fuse={inp.fuse} ir={inp.ovlIr} />
        </Card>

        {/* ===== gráficos ===== */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card
            title="Osciloscópio · rpm e corrente"
            right={
              <div className="flex items-center gap-1.5">
                <Seg size="sm" value={timeScale} onChange={setTimeScale} options={[{ v: 1, label: "1×" }, { v: 0.2, label: "0,2×" }, { v: 0.05, label: "0,05×" }]} />
                <Seg size="sm" value={longWin ? "long" : "short"} onChange={(v) => setLongWin(v === "long")} options={[{ v: "short", label: "janela curta" }, { v: "long", label: "longa ×2,5" }]} />
              </div>
            }
          >
            <Scope data={scope} win={win} fuse={inp.fuse} />
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
              <span>Pico de corrente: <b className="font-mono text-amber-300">{peak.toFixed(1)} A</b></span>
              <span>Relação pico/nominal: <b className="font-mono text-slate-200">{(peak / 12).toFixed(1)}×</b></span>
              <span className="text-slate-500">Janela: {((WIN[timeScale] ?? 8) * (longWin ? 2.5 : 1)).toFixed(1).replace(".", ",")} s · {timeScale === 1 ? "tempo real" : `câmera lenta (${timeScale}×)`}</span>
              <Btn className="ml-auto" onClick={exportCsv} disabled={logN === 0} title="Baixa todas as grandezas registradas (separador ; e vírgula decimal, abre direto no Excel)">
                ⬇ Exportar CSV ({logN})
              </Btn>
            </div>
          </Card>
          <Card title="Curvas características em regime (V e Ra atuais)">
            <Curves inp={inp} st={snap} />
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Circuito de alimentação · fluxo de corrente ao vivo">
            <CircuitLive live={live} inp={inp} st={snap} />
          </Card>
          <Card title="Seção transversal 2D (rotor + estator) · ao vivo">
            <CrossSectionLive live={live} />
            <p className="mt-1 text-center text-[11px] text-slate-500">
              ⊙ corrente saindo · ⊗ entrando. As escovas comutam a corrente nas ranhuras que passam pela zona neutra, mantendo o torque sempre no mesmo sentido.
            </p>
          </Card>
        </div>

        <Card title="Lista de peças · clique para destacar no 3D">
          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
            {PARTS.map((p) => (
              <button key={p.id} onClick={() => setSel(sel === p.id ? null : p.id)} className={cn("flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition", sel === p.id ? "border-amber-400/60 bg-amber-400/[0.07] text-amber-200" : "border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-600")}>
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-slate-600 text-[10px] font-bold" style={{ background: p.color + "55" }}>{p.id}</span>
                <span className="min-w-0 truncate">{p.name}</span>
                <span className="ml-auto font-mono text-slate-500">×{p.qty}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 text-[11px] text-slate-500">Sequência de montagem: {STEPS.map((s) => `${s.n}. ${s.title}`).join(" → ")}</div>
        </Card>
      </div>

      {/* ===== coluna direita ===== */}
      <aside className="space-y-4">
        <Card title="Alimentação e comando">
          <div className="space-y-3">
            <div className="flex gap-2">
              <Btn tone={inp.on ? "danger" : "ok"} className="flex-1 py-2.5 text-sm" onClick={() => set("on", !inp.on)} disabled={!inp.on && (snap.blown || snap.ovlTrip || inp.estop)}>
                {inp.on ? "■ DESLIGAR (K1)" : "▶ LIGAR (K1)"}
              </Btn>
              <Btn onClick={resetAll} title="Reiniciar simulação">↺</Btn>
            </div>
            {/* botão de emergência (cogumelo com trava) */}
            <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
              <button
                onClick={() => emergency(!inp.estop)}
                title={inp.estop ? "Girar para destravar" : "Pressionar: abre o comando e trava"}
                className={cn(
                  "grid h-12 w-12 shrink-0 place-items-center rounded-full border-4 text-[9px] font-black text-white shadow-lg transition select-none",
                  inp.estop ? "translate-y-0.5 border-amber-400 bg-rose-800 shadow-inner" : "border-amber-400 bg-rose-600 hover:bg-rose-500"
                )}
              >
                STOP
              </button>
              <div className="text-[11px] leading-snug text-slate-400">
                <div className="font-semibold text-slate-200">Emergência S0 {inp.estop ? <span className="text-rose-400">· TRAVADO</span> : ""}</div>
                {inp.estop ? "Comando bloqueado. Clique de novo para destravar (girar); depois ligue K1 novamente." : "Contato NF em série com o selo de K1: abre o comando e permanece travado."}
              </div>
            </div>
            {/* relé térmico F2 */}
            <div className={cn("rounded-lg border px-3 py-2", snap.ovlTrip ? "border-rose-500/50 bg-rose-950/40" : "border-slate-800 bg-slate-950/40")}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">Relé térmico F2 <span className="text-slate-500">(classe 10)</span></span>
                <Seg size="sm" value={inp.ovlIr} onChange={(v) => set("ovlIr", v)} options={[10, 12, 14, 16].map((v) => ({ v, label: v + " A" }))} />
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                <div className={cn("h-full transition-all", snap.ovlHeat >= 0.7 ? "bg-rose-500" : snap.ovlHeat > 0.45 ? "bg-amber-400" : "bg-emerald-500")} style={{ width: `${Math.min(100, snap.ovlHeat * 100)}%` }} />
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                <span className={snap.ovlTrip ? "text-rose-300" : "text-slate-500"}>
                  {snap.ovlTrip ? "DISPAROU (95-96 aberto, 97-98 fechado → H2)" : `imagem térmica ${(snap.ovlHeat * 100).toFixed(0)} % · dispara a ${(K.ovlTripK * inp.ovlIr).toFixed(1).replace(".", ",")} A sustentados`}
                </span>
                {snap.ovlTrip && (
                  <Btn tone="warn" onClick={rearmF2} disabled={snap.ovlHeat > 0.7} title="O bimetal precisa esfriar abaixo de 70 % para rearmar">
                    {snap.ovlHeat > 0.7 ? "esfriando…" : "Rearmar"}
                  </Btn>
                )}
              </div>
            </div>
            {snap.blown && (
              <div className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                <span>Fusível F1 queimou (I²t).</span>
                <Btn tone="warn" onClick={() => { stRef.current.blown = false; stRef.current.fuseHeat = 0; }}>Trocar</Btn>
              </div>
            )}
            <Slider label="Tensão da bateria" value={inp.vbat} min={0} max={15} step={0.1} unit="V" fmt={(v) => v.toFixed(1)} onChange={(v) => set("vbat", v)} />
            <Slider label="Controle de velocidade (PWM)" value={Math.round(inp.duty * 100)} min={0} max={100} unit="%" onChange={(v) => set("duty", v / 100)} />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">Sentido</span>
              <Seg size="sm" value={inp.dir} onChange={(v) => set("dir", v)} options={[{ v: 1, label: "↻ Horário" }, { v: -1, label: "↺ Anti-horário" }]} />
            </div>
            <div>
              <div className="mb-1 text-xs text-slate-400">Tipo de partida</div>
              <Seg size="sm" value={inp.startMode} onChange={(v) => set("startMode", v)} options={[{ v: "direct", label: "Direta" }, { v: "resistor", label: "2 estágios (Rp)" }, { v: "soft", label: "Soft-start PWM" }]} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">Fusível F1</span>
              <Seg size="sm" value={inp.fuse} onChange={(v) => set("fuse", v)} options={[15, 20, 30, 40].map((v) => ({ v, label: v + " A" }))} />
            </div>
          </div>
        </Card>

        <Card title="Carga mecânica">
          <div className="space-y-3">
            <Seg size="sm" value={inp.loadMode} onChange={(v) => set("loadMode", v)} options={[{ v: "const", label: "Torque constante" }, { v: "fan", label: "Ventoinha (∝ ω²)" }]} />
            <Slider label={inp.loadMode === "fan" ? "Torque a ≈1800 rpm" : "Torque de carga"} value={inp.loadTorque} min={0} max={0.8} step={0.01} unit="N·m" fmt={(v) => v.toFixed(2)} onChange={(v) => set("loadTorque", v)} />
            <div className="flex flex-wrap gap-1.5">
              <Btn onClick={() => set("loadTorque", 0)}>Vazio</Btn>
              <Btn onClick={() => set("loadTorque", 0.4)}>Nominal 0,40</Btn>
              <Btn onClick={() => set("loadTorque", 0.7)}>Sobrecarga</Btn>
            </div>
            <Toggle checked={inp.locked} onChange={(v) => set("locked", v)} label="Travar o rotor (ensaio de rotor bloqueado)" />
          </div>
        </Card>

        <Card title="Medições">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Velocidade" value={rpm.toFixed(0)} unit="rpm" tone="text-cyan-300" />
            <Stat label="Corrente" value={Math.abs(snap.I).toFixed(1)} unit="A" tone={Math.abs(snap.I) > inp.fuse ? "text-rose-400" : "text-amber-300"} />
            <Stat label="Tensão no motor" value={snap.vmot.toFixed(1)} unit="V" />
            <Stat label="FEM (Ke·ω)" value={snap.emf.toFixed(1)} unit="V" />
            <Stat label="Torque eletromag." value={Math.abs(snap.tem).toFixed(2)} unit="N·m" />
            <Stat label="Potência mec." value={snap.pmec.toFixed(0)} unit="W" tone="text-violet-300" />
            <Stat label="Potência elét." value={snap.pel.toFixed(0)} unit="W" />
            <Stat label="Rendimento" value={snap.eff.toFixed(0)} unit="%" tone="text-emerald-300" />
            <Stat label="Temp. enrolamento" value={snap.temp.toFixed(0)} unit="°C" tone={overT ? "text-rose-400" : "text-slate-100"} sub={overT ? "acima da classe B (130 °C)" : "tempo térmico ×20"} />
            <Stat label="Ra a quente" value={snap.raHot.toFixed(2)} unit="Ω" sub="Ra·(1+0,00393·ΔT)" />
          </div>
        </Card>

        <Card title="Parâmetros do motor (modelo)">
          <Slider label="Resistência de armadura Ra (20 °C)" value={inp.ra} min={0.35} max={0.75} step={0.01} unit="Ω" fmt={(v) => v.toFixed(2)} onChange={(v) => set("ra", v)} />
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] text-slate-400">
            <dt>Ke = Kt</dt><dd className="text-right text-slate-200">{(K.ke * 1000).toFixed(1)} mV·s/rad</dd>
            <dt>L armadura</dt><dd className="text-right text-slate-200">{(K.L * 1000).toFixed(2)} mH</dd>
            <dt>Inércia J rotor</dt><dd className="text-right text-slate-200">{(K.J * 1e4).toFixed(1)}×10⁻⁴ kg·m²</dd>
            <dt>J total ({COUPLING_LABEL[inp.coupling]})</dt><dd className="text-right text-slate-200">{(jTotal(inp.coupling) * 1e3).toFixed(2)}×10⁻³ kg·m²</dd>
            <dt>τ mecânica</dt><dd className="text-right text-slate-200">{((jTotal(inp.coupling) * (inp.ra + inp.rs)) / (K.ke * K.ke)).toFixed(2)} s</dd>
            <dt>Rs (fonte+cabos)</dt><dd className="text-right text-slate-200">{inp.rs.toFixed(2)} Ω</dd>
            <dt>I estol (frio)</dt><dd className="text-right text-slate-200">{((inp.vbat * inp.duty) / (inp.ra + inp.rs)).toFixed(1)} A</dd>
            <dt>Vazio (12 V)</dt><dd className="text-right text-slate-200">≈ 2850 rpm · 2 A</dd>
          </dl>
          <p className="mt-3 text-[11px] leading-snug text-slate-500">V = (Ra+Rs)·I + L·dI/dt + Ke·ω; Ke·I = T_carga + T_atrito + J·dω/dt. A rotação mostrada no 3D é proporcional, porém saturada (câmera lenta visual).</p>
        </Card>
      </aside>
    </div>
  );
}
