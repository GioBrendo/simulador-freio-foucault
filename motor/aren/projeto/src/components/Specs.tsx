import { Card } from "./ui";
import { DEFAULTS, J_COUPLING, K, steadyAtTorque } from "../lib/motorModel";
import { BENCH_PARTS, PARTS } from "../lib/geometry";
import photo from "../assets/bancada-real.jpeg";

const nom = steadyAtTorque(DEFAULTS, 0.4, DEFAULTS.ra);

// [grandeza, faixa da bancada/artigo, valor do modelo, como aferir na bancada]
const rows: [string, string, string, string][] = [
  ["Modelo", "Motor CC 12 V de ímã permanente (eletroventilador automotivo)", "", ""],
  ["Diâmetro da carcaça", "~75 mm", "75 (±0,2)", "paquímetro (externo)"],
  ["Comprimento da carcaça", "~108 mm", "108 (±0,3)", "paquímetro"],
  ["Comprimento total (com eixo)", "~153 mm", "153 (±0,5)", "paquímetro / escala"],
  ["Eixo livre", "~45 mm · Ø ~8 mm", "45 · Ø8 h6", "paquímetro · micrômetro no Ø"],
  ["Fixação", "3 abas laterais com prisioneiros", "PCD Ø86 · 3 × 120°", "inspeção dimensional"],
  ["Tensão nominal", "12 V CC", "10,5–14,4 V", "multímetro nos bornes (fonte/bateria)"],
  ["Potência mecânica", "~90 a 150 W", `≈ ${nom.pm.toFixed(0)} W a 0,40 N·m (${nom.rpm.toFixed(0)} rpm)`, "P = T·ω (torque × tacômetro)"],
  ["Rotação em vazio", "~2500 a 3200 rpm", "≈ 2850 rpm a 12 V", "tacômetro óptico (fita reflexiva)"],
  ["Corrente em vazio", "~1,5 a 3 A", "≈ 2 A", "alicate amperímetro CC"],
  ["Corrente nominal", "~8 a 14 A", "12 A a 0,40 N·m", "alicate CC com carga no disco"],
  ["Corrente de partida", "~25 a 40 A", "≈ 28 A (rotor bloqueado)", "osciloscópio + shunt 50 mV/50 A"],
  ["Torque nominal", "~0,35 a 0,55 N·m", "0,40 N·m", "freio de Prony / célula de carga com braço"],
  ["Resistência de armadura", "~0,35 a 0,75 Ω", "0,40 Ω (ajustável)", "método 4 fios (Kelvin), rotor parado"],
];

export default function Specs() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Card title="Especificações da bancada / artigo">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-left text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="py-1.5 pr-3 font-medium">Grandeza</th>
                  <th className="py-1.5 pr-3 font-medium">Bancada / artigo</th>
                  <th className="py-1.5 pr-3 font-medium">Modelo</th>
                  <th className="py-1.5 font-medium">Aferição</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([a, b, c, d]) => (
                  <tr key={a} className="border-b border-slate-800/80 last:border-0">
                    <td className="py-1.5 pr-3 text-slate-400">{a}</td>
                    <td className="py-1.5 pr-3 font-medium text-slate-100">{b}</td>
                    <td className="py-1.5 pr-3 font-mono text-[11px] text-amber-300/90">{c}</td>
                    <td className="py-1.5 text-[11px] text-slate-500">{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Montagem real da bancada">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,220px)_1fr]">
            <img src={photo} alt="Motor CC 12 V montado na bancada: berço impresso em 3D, eixo prolongado por mancal auxiliar e disco de trabalho acoplado" className="w-full rounded-lg border border-slate-700 object-cover" />
            <div className="space-y-2 text-xs text-slate-300">
              <p className="leading-snug text-slate-400">
                Carcaça Ø75 × 108 apoiada num berço impresso em 3D e presa pelas abas; o eixo Ø8 é prolongado por luva rígida, passa por um mancal auxiliar e aciona um disco de trabalho Ø300. O modelo 3D (opção <b className="text-slate-200">Bancada</b>) e o desenho <b className="text-slate-200">MEC-006</b> reproduzem esta montagem, com cotas estimadas pela foto.
              </p>
              <ul className="space-y-0.5">
                {BENCH_PARTS.map((p) => (
                  <li key={p.id} className="flex gap-2">
                    <span className="w-5 shrink-0 font-mono text-amber-400">{p.id}</span>
                    <span className="truncate">{p.name}</span>
                    <span className="ml-auto font-mono text-slate-500">×{p.qty}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <Card title="Modelo matemático usado na simulação">
          <div className="space-y-2 font-mono text-[12px] leading-relaxed text-slate-300">
            <div>V = (Ra + Rs)·I + L·dI/dt + Ke·ω</div>
            <div>T_em = Kt·I        (Kt = Ke, em SI)</div>
            <div>J·dω/dt = T_em − T_atrito − T_carga</div>
            <div>T_atrito = Tc·tanh(ω/3) + B·ω</div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            {[
              ["Ke = Kt", `${(K.ke * 1000).toFixed(1)} mV·s/rad (N·m/A)`],
              ["Indutância L", `${(K.L * 1000).toFixed(1)} mH`],
              ["Inércia do rotor J", `${(K.J * 1e4).toFixed(1)} × 10⁻⁴ kg·m²`],
              ["Atrito seco Tc", `${K.tc} N·m`],
              ["Atrito viscoso B", `${(K.b * 1e4).toFixed(1)} × 10⁻⁴ N·m·s`],
              ["Coef. do cobre α", `${K.alpha} /°C`],
              ["Rth / Cth (térmico)", `${K.rth} K/W · ${K.cth} J/K`],
              ["Resistor de partida Rp", `${K.rp} Ω por ${K.tRp} s`],
              ["J + ventoinha Ø300", `${((K.J + J_COUPLING.fan) * 1e3).toFixed(2)} × 10⁻³ kg·m²`],
              ["J + bancada (disco Ø300)", `${((K.J + J_COUPLING.bench) * 1e3).toFixed(2)} × 10⁻³ kg·m²`],
              ["Relé térmico F2", `classe 10 · disparo 1,15·Ir · τ ${K.tauOvl} s`],
            ].map(([a, b]) => (
              <div key={a} className="contents">
                <dt className="text-slate-500">{a}</dt>
                <dd className="text-right font-mono text-slate-200">{b}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[11px] leading-snug text-slate-500">
            Em rotor bloqueado: I_estol = V/(Ra + Rs) ≈ 28 A. Em vazio: ω₀ ≈ (V − Ra·I₀)/Ke. A queima do fusível usa o critério I²t acumulado, e o aquecimento do enrolamento realimenta a resistência (Ra·(1 + α·ΔT)). O relé F2 usa imagem térmica de 1ª ordem: dh/dt = ((I/1,15·Ir)² − h)/τ, disparando em h = 1; τ = Rth·Cth do enrolamento, de modo que, com rotor bloqueado a 12 V e Ir = 14 A, F2 abre em ≈ 3,4 s (tempo térmico ×20) com o enrolamento perto de 130 °C. A inércia acoplada (ventoinha ou disco) só muda a dinâmica — o regime permanente depende apenas da carga.
          </p>
        </Card>
        <Card title="Ajustes e tolerâncias ISO (NBR ISO 2768-m)">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700 text-left text-[10px] uppercase tracking-wider text-slate-500">
                <th className="py-1.5 pr-3 font-medium">Acoplamento</th>
                <th className="py-1.5 pr-3 font-medium">Ajuste ISO</th>
                <th className="py-1.5 font-medium">Aplicação</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Carcaça × Tampa", "Ø70 H8 / n7", "Centragem com interferência leve"],
                ["Eixo × Rolamento 608-2RS", "Ø8 k5", "Pista interna fixa no eixo"],
                ["Eixo × Núcleo do rotor", "Ø8 n6", "Ajuste prensado sem folga"],
                ["Eixo × Comutador", "Ø8 h6", "Deslizante com cola/trava"],
                ["Eixo livre × Luva/hélice", "Ø8 h6", "Acoplamento desmontável"],
                ["Abas × Prisioneiros M6", "3 × Ø6,6 · PCD Ø86", "120° ±1° · passagem M6"],
              ].map(([a, b, c]) => (
                <tr key={a} className="border-b border-slate-800/80 last:border-0">
                  <td className="py-1.5 pr-3 text-slate-400">{a}</td>
                  <td className="py-1.5 pr-3 font-mono text-[11px] text-amber-300/90">{b}</td>
                  <td className="py-1.5 text-[11px] text-slate-400">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Itens da lista de peças">
          <ul className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
            {PARTS.map((p) => (
              <li key={p.id} className="flex gap-2 text-slate-300">
                <span className="w-5 shrink-0 font-mono text-amber-400">{p.id}</span>
                <span className="truncate">{p.name}</span>
                <span className="ml-auto font-mono text-slate-500">×{p.qty}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
