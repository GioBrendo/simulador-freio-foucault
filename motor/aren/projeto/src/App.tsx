import { useState } from "react";
import Simulator from "./components/Simulator";
import Mechanical from "./components/Mechanical";
import Electrical from "./components/Electrical";
import Specs from "./components/Specs";
import { cn } from "./utils/cn";

const TABS = [
  { id: "sim", label: "Simulação 3D", sub: "motor + circuito" },
  { id: "mec", label: "Desenhos mecânicos", sub: "conjunto · detalhe · explodida · corte · bancada" },
  { id: "ele", label: "Esquemas elétricos", sub: "ligação · unifilar · multifilar · comando" },
  { id: "esp", label: "Ficha técnica", sub: "especificações e modelo" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function App() {
  const [tab, setTab] = useState<Tab>("sim");
  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 antialiased">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0f1113]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1560px] flex-wrap items-end gap-x-10 gap-y-3 px-5 pt-4">
          <div className="pb-3.5">
            <div className="mb-2 h-[2px] w-6 bg-amber-400" />
            <h1 className="text-[17px] font-bold uppercase leading-none tracking-[-0.01em] text-slate-200">Motor CC 12 V</h1>
            <p className="mt-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.24em] text-amber-400">Ímã permanente · eletroventilador</p>
          </div>
          <nav className="flex flex-wrap gap-x-7" aria-label="Seções">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                title={t.sub}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "relative pb-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition-colors",
                  tab === t.id ? "text-amber-300" : "text-[#8e939a] hover:text-slate-200"
                )}
              >
                {t.label}
                <span className={cn("absolute inset-x-0 -bottom-px h-[2px] transition-colors", tab === t.id ? "bg-amber-400" : "bg-transparent")} />
              </button>
            ))}
          </nav>
          <dl className="ml-auto hidden gap-x-5 pb-3.5 font-mono text-[10px] text-[#6a7076] xl:flex">
            <div><dt className="inline">carcaça </dt><dd className="inline text-[#a9aeb4]">Ø75 × 108 mm</dd></div>
            <div><dt className="inline">eixo </dt><dd className="inline text-[#a9aeb4]">Ø8 mm</dd></div>
            <div><dt className="inline">potência </dt><dd className="inline text-[#a9aeb4]">90–150 W</dd></div>
          </dl>
        </div>
      </header>
      <main className="mx-auto max-w-[1560px] px-5 py-5">{tab === "sim" && <Simulator />}
        {tab === "mec" && <Mechanical />}
        {tab === "ele" && <Electrical />}
        {tab === "esp" && <Specs />}</main>
    </div>
  );
}
