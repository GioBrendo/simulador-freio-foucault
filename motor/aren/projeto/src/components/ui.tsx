import type { ReactNode } from "react";
import { cn } from "../utils/cn";

export function Card({ title, right, children, className, pad = true }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cn("rounded-[10px] border border-slate-800 bg-[#121417]", className)}>
      {(title || right) && (
        <header className="flex min-h-11 items-center justify-between gap-3 border-b border-[#1d2126] px-4 py-2.5">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7d8388]">{title}</h3>
          {right}
        </header>
      )}
      <div className={pad ? "p-4" : ""}>{children}</div>
    </section>
  );
}

export function Slider({
  label, value, min, max, step = 1, unit, onChange, fmt, disabled, accent,
}: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void; fmt?: (v: number) => string; disabled?: boolean; accent?: string;
}) {
  return (
    <label className={cn("block", disabled && "opacity-40")}>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="font-mono text-[11px] tracking-[0.02em] text-[#a9aeb4]">{label}</span>
        <span className="font-mono text-[12px] font-medium text-amber-300">
          {fmt ? fmt(value) : value}
          {unit && <span className="ml-1 text-[#8e939a]">{unit}</span>}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(parseFloat(e.target.value))} style={{ ["--fill" as string]: `${((value - min) / (max - min || 1)) * 100}%` }} className={cn("block", accent)} />
    </label>
  );
}

export function Seg<T extends string | number>({ value, options, onChange, size = "md", className }: { value: T; options: { v: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; size?: "sm" | "md"; className?: string }) {
  return (
    <div className={cn("inline-flex rounded-[6px] border border-slate-800 bg-[#0c0e10] p-0.5", className)}>
      {options.map((o) => (
        <button
          key={String(o.v)}
          title={o.title}
          onClick={() => onChange(o.v)}
          className={cn(
            "whitespace-nowrap rounded-[4px] font-mono font-medium transition-colors",
            size === "sm" ? "px-2 py-1 text-[10.5px]" : "px-3 py-1.5 text-[11.5px]",
            value === o.v ? "bg-amber-400/15 text-amber-300 ring-1 ring-inset ring-amber-400/50" : "text-[#8e939a] hover:bg-[#181b1f] hover:text-slate-200"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-2.5 font-mono text-[11px] text-[#a9aeb4]">
      <span className={cn("relative h-4 w-7 rounded-full transition", checked ? "bg-amber-400/25 ring-1 ring-inset ring-amber-400/70" : "bg-[#2a2f35]")}>
        <span className={cn("absolute top-0.5 h-3 w-3 rounded-full transition-all", checked ? "left-3.5 bg-amber-300" : "left-0.5 bg-[#8e939a]")} />
      </span>
      {label}
    </button>
  );
}

export function Stat({ label, value, unit, tone = "text-slate-100", sub }: { label: string; value: string; unit?: string; tone?: string; sub?: string }) {
  return (
    <div className="rounded-[6px] border border-[#1d2126] bg-[#0f1113] px-3 py-2.5">
      <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6a7076]">{label}</div>
      <div className={cn("mt-0.5 font-mono text-xl font-medium leading-tight tabular-nums", tone)}>
        {value}
        {unit && <span className="ml-1 text-[11px] text-[#6a7076]">{unit}</span>}
      </div>
      {sub && <div className="mt-0.5 font-mono text-[9.5px] text-[#6a7076]">{sub}</div>}
    </div>
  );
}

export function Btn({ children, onClick, tone = "default", className, disabled, ...rest }: { children: ReactNode; onClick?: () => void; tone?: "default" | "primary" | "danger" | "ok" | "warn"; className?: string; disabled?: boolean } & Record<string, unknown>) {
  const tones = {
    default: "border-slate-800 bg-transparent text-[#a9aeb4] hover:border-slate-600 hover:text-slate-100",
    primary: "border-amber-400/70 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20",
    danger: "border-rose-400/70 bg-rose-400/10 text-rose-300 hover:bg-rose-400/20",
    ok: "border-emerald-400/70 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20",
    warn: "border-amber-400 bg-amber-400 text-[#17130c] hover:bg-amber-300",
  };
  return (
    <button disabled={disabled} onClick={onClick} {...rest} className={cn("rounded-[5px] border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors disabled:opacity-40 select-none", tones[tone], className)}>
      {children}
    </button>
  );
}
