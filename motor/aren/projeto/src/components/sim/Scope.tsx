import { useEffect, useRef } from "react";

export interface ScopeData {
  t: number[];
  rpm: number[];
  i: number[];
}

export default function Scope({ data, win, fuse }: { data: React.MutableRefObject<ScopeData>; win: React.MutableRefObject<number>; fuse: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fuseRef = useRef(fuse);
  fuseRef.current = fuse;

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      if (cv.width !== W * dpr || cv.height !== H * dpr) {
        cv.width = W * dpr;
        cv.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const L = 44, Rr = 40, T = 10, B = 22;
      const w = W - L - Rr, h = H - T - B;
      ctx.fillStyle = "#0b0d0f";
      ctx.fillRect(L, T, w, h);
      const d = data.current;
      const n = d.t.length;
      const win0 = win.current;
      const tEnd = Math.max(n ? d.t[n - 1] : 0, win0);
      const tStart = tEnd - win0;
      let imax = 10;
      for (let k = 0; k < n; k++) imax = Math.max(imax, Math.abs(d.i[k]));
      imax = Math.ceil((imax * 1.1) / 5) * 5;
      const rmax = 3500;
      // grade
      ctx.strokeStyle = "#1d2126";
      ctx.lineWidth = 1;
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillStyle = "#6a7076";
      for (let g = 0; g <= 5; g++) {
        const y = T + (h * g) / 5;
        ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + w, y); ctx.stroke();
        ctx.textAlign = "right";
        ctx.fillStyle = "#63c7d6";
        ctx.fillText(String(Math.round(rmax * (1 - g / 5))), L - 5, y + 3);
        ctx.textAlign = "left";
        ctx.fillStyle = "#ffb454";
        ctx.fillText((imax * (1 - g / 5)).toFixed(0), L + w + 5, y + 3);
      }
      for (let g = 0; g <= 5; g++) {
        const x = L + (w * g) / 5;
        ctx.strokeStyle = "#1d2126";
        ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + h); ctx.stroke();
        ctx.fillStyle = "#6a7076";
        ctx.textAlign = "center";
        const tt = tStart + (win0 * g) / 5;
        ctx.fillText(tt.toFixed(win0 < 1 ? 2 : 1) + "s", x, H - 7);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#63c7d6"; ctx.fillText("rpm", 6, T + 8);
      ctx.fillStyle = "#ffb454"; ctx.textAlign = "right"; ctx.fillText("A", W - 6, T + 8);
      // fusível
      const fy = T + h * (1 - fuseRef.current / imax);
      if (fuseRef.current < imax) {
        ctx.strokeStyle = "rgba(255,92,69,.7)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(L, fy); ctx.lineTo(L + w, fy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#ff8f7c"; ctx.textAlign = "left"; ctx.fillText("fusível", L + 4, fy - 3);
      }
      const trace = (arr: number[], max: number, color: string, abs: boolean) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let first = true;
        for (let k = 0; k < n; k++) {
          const x = L + ((d.t[k] - tStart) / win0) * w;
          if (x < L) continue;
          const v = abs ? Math.abs(arr[k]) : arr[k];
          const y = T + h * (1 - Math.max(-0.05, Math.min(1.05, v / max)));
          if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      ctx.save();
      ctx.beginPath(); ctx.rect(L, T, w, h); ctx.clip();
      trace(d.rpm, rmax, "#63c7d6", true);
      trace(d.i, imax, "#ffb454", true);
      ctx.restore();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [data, win]);

  return <canvas ref={ref} className="h-52 w-full" />;
}
