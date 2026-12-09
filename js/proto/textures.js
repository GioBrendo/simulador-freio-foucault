// Texturas procedurais (canvas) e materiais PBR do protótipo real.
// Sem arquivos externos: tudo gerado no navegador. Cada material é criado 1× e compartilhado pelas peças.
import * as THREE from 'three';

// ---- ruído de valor 2D (determinístico) ----
function rng(seed){ let s = seed >>> 0; return () => ((s = (s*1664525 + 1013904223) >>> 0)/4294967296); }
function noiseField(w, h, cell, seed){
  const r = rng(seed), gw = Math.ceil(w/cell) + 2, gh = Math.ceil(h/cell) + 2, g = new Float32Array(gw*gh).map(() => r());
  const sm = t => t*t*(3 - 2*t), out = new Float32Array(w*h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const fx = x/cell, fy = y/cell, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
    const a = g[iy*gw + ix], b = g[iy*gw + ix + 1], c = g[(iy + 1)*gw + ix], d = g[(iy + 1)*gw + ix + 1];
    out[y*w + x] = a + (b - a)*tx + (c - a)*ty + (a - b - c + d)*tx*ty;
  }
  return out;
}
const fbm = (w, h, seed, cells = [64, 24, 8], amps = [0.55, 0.3, 0.15]) => {
  const out = new Float32Array(w*h);
  cells.forEach((c, k) => { const n = noiseField(w, h, c, seed + k*97); for (let i = 0; i < out.length; i++) out[i] += amps[k]*n[i]; });
  return out;
};
function canvas(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, { repeat = [1, 1], srgb = true, wrap = true } = {}){
  const t = new THREE.CanvasTexture(c);
  if (wrap){ t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.repeat.set(...repeat); t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}
function paint(w, h, f){   // f(x, y, i) → [r, g, b] 0..255
  const c = canvas(w, h), ctx = c.getContext('2d'), im = ctx.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++){ const p = f(x, y, i); im.data.set([p[0], p[1], p[2], 255], i*4); }
  ctx.putImageData(im, 0, 0); return c;
}
const clamp8 = v => Math.max(0, Math.min(255, v));

// ---- enrolamento de cobre esmaltado: espiras ao longo de v (eixo da bobina), leve variação por espira ----
export function texWinding(turnsInTex = 32){
  const W = 64, H = 512, r = rng(7), per = H/turnsInTex, tone = Array.from({ length:turnsInTex }, () => 0.85 + 0.3*r());
  const nz = fbm(W, H, 11, [32, 8], [0.7, 0.3]);
  const col = paint(W, H, (x, y, i) => {
    const k = Math.floor(y/per), f = (y % per)/per, prof = Math.sin(Math.PI*f), t = tone[k]*(0.55 + 0.45*prof)*(0.9 + 0.2*nz[i]);
    return [clamp8(205*t), clamp8(112*t), clamp8(62*t)];
  });
  const bump = paint(W, H, (x, y) => { const f = (y % per)/per, v = 255*Math.sin(Math.PI*f)**0.6; return [v, v, v]; });
  return { map:tex(col), bump:tex(bump, { srgb:false }) };
}
// ---- fita de papel (Bobina B): faixas sobrepostas, rugas e bordas ----
export function texTape(){
  const W = 512, H = 512, nz = fbm(W, H, 23, [96, 24, 6], [0.5, 0.3, 0.2]), r = rng(5);
  const bands = Array.from({ length:7 }, () => ({ y:r()*H, w:40 + r()*70, a:(r() - 0.5)*0.5, t:0.93 + r()*0.07 }));
  const col = paint(W, H, (x, y, i) => {
    let t = 0.9 + 0.12*nz[i];
    for (const b of bands){ const yy = y - b.y - x*b.a, d = Math.abs(((yy % H) + H) % H - b.w/2); if (d < b.w/2) t *= b.t; if (Math.abs(d - b.w/2) < 1.2) t *= 0.82; }
    const wr = Math.sin((x*0.11 + nz[i]*14))*Math.sin(y*0.05 + nz[i]*9); if (wr > 0.96) t *= 0.86;
    return [clamp8(236*t), clamp8(232*t), clamp8(222*t)];
  });
  const bump = paint(W, H, (x, y, i) => { const v = 128 + 90*(nz[i] - 0.5) + (Math.sin(x*0.11 + nz[i]*14) > 0.95 ? -60 : 0); return [v, v, v]; });
  return { map:tex(col), bump:tex(bump, { srgb:false }) };
}
// ---- PLA impresso: linhas de camada (0,2 mm) + leve ruído ----
export function texPrintLines(){
  const W = 64, H = 256, nz = fbm(W, H, 31, [32, 8], [0.6, 0.4]);
  const bump = paint(W, H, (x, y, i) => { const v = 128 + 70*Math.sin(2*Math.PI*y/8) + 30*(nz[i] - 0.5); return [v, v, v]; });
  const rough = paint(W, H, (x, y, i) => { const v = 150 + 40*(nz[i] - 0.5) + 20*Math.sin(2*Math.PI*y/8); return [v, v, v]; });
  return { bump:tex(bump, { srgb:false }), rough:tex(rough, { srgb:false }) };
}
// ---- disco de aço: carepa escura, manchas de oxidação, riscos concêntricos (UV polar da face) ----
export function texDiscSteel(){
  const S = 1024, nz = fbm(S, S, 41, [180, 60, 14], [0.5, 0.32, 0.18]), sp = noiseField(S, S, 3, 77);
  const col = paint(S, S, (x, y, i) => {
    const dx = x - S/2, dy = y - S/2, rr = Math.hypot(dx, dy)/(S/2);
    let t = 0.75 + 0.5*nz[i] + 0.04*Math.sin(rr*900);
    const rust = Math.max(0, nz[i] - 0.62)*2.6;
    const speck = sp[i] > 0.985 ? 0.7 : 1;
    const R = (92 + 46*rust)*t*speck, G = (82 + 20*rust)*t*speck, B = (76 + 4*rust)*t*speck;
    return [clamp8(R), clamp8(G), clamp8(B)];
  });
  const rough = paint(S, S, (x, y, i) => { const v = 150 + 80*(nz[i] - 0.5); return [v, v, v]; });
  return { map:tex(col, { wrap:false }), rough:tex(rough, { srgb:false, wrap:false }) };
}
// ---- barra roscada: filetes ao longo do comprimento ----
export function texThread(){
  const bump = paint(16, 64, (x, y) => { const v = 128 + 127*Math.sin(2*Math.PI*(y/16)); return [v, v, v]; });
  return { bump:tex(bump, { srgb:false }) };
}
// ---- carcaça do motor: aço galvanizado envelhecido (spangle + manchas escuras + ferrugem) ----
export function texMotorCan(){
  const W = 512, H = 512, nz = fbm(W, H, 53, [120, 40, 10], [0.5, 0.3, 0.2]), sp = noiseField(W, H, 18, 61);
  const col = paint(W, H, (x, y, i) => {
    let t = 0.72 + 0.4*nz[i] + 0.1*(sp[i] - 0.5);
    const stain = Math.max(0, 0.45 - nz[i])*2.2, rust = Math.max(0, nz[i] - 0.7)*3;
    return [clamp8((160 - 70*stain + 60*rust)*t), clamp8((160 - 70*stain + 10*rust)*t), clamp8((152 - 60*stain - 30*rust)*t)];
  });
  const rough = paint(W, H, (x, y, i) => { const v = 120 + 110*(nz[i] - 0.4); return [v, v, v]; });
  return { map:tex(col), rough:tex(rough, { srgb:false }) };
}
// ---- etiqueta de papel escrita à mão ----
export function texLabel(lines){
  const c = canvas(512, 256), x = c.getContext('2d');
  x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#1b1d24'; x.font = 'italic 600 40px "Segoe Print","Bradley Hand","Comic Sans MS",cursive';
  lines.forEach((l, k) => x.fillText(l, 22, 58 + k*56));
  return tex(c, { wrap:false });
}
// ---- mesa (tampo escuro fosco, grafite) ----
export function texTable(){
  const S = 512, nz = fbm(S, S, 91, [128, 32, 6], [0.5, 0.3, 0.2]);
  return tex(paint(S, S, (x, y, i) => { const t = 0.94 + 0.08*nz[i]; return [clamp8(46*t), clamp8(47*t), clamp8(50*t)]; }), { repeat:[6, 6] });
}

// ---------------------------------------------------------------- materiais (criados 1×)
let MATS = null;
export function materiais(){
  if (MATS) return MATS;
  const w = texWinding(), tp = texTape(), pl = texPrintLines(), dk = texDiscSteel(), th = texThread(), mc = texMotorCan();
  const pla = (color, rough = 0.58) => new THREE.MeshStandardMaterial({ color, roughness:rough, metalness:0, bumpMap:pl.bump, bumpScale:0.6, roughnessMap:pl.rough });
  MATS = {
    // cobre esmaltado: metal + verniz (clearcoat) — o esmalte classe F/H dá o brilho âmbar
    cobre: new THREE.MeshPhysicalMaterial({ color:0xffffff, map:w.map, bumpMap:w.bump, bumpScale:1.2, metalness:1, roughness:0.3,
             clearcoat:0.7, clearcoatRoughness:0.18, emissive:0x000000 }),
    fita:  new THREE.MeshStandardMaterial({ color:0xffffff, map:tp.map, bumpMap:tp.bump, bumpScale:0.8, roughness:0.93, metalness:0, emissive:0x000000 }),
    fioCu: new THREE.MeshPhysicalMaterial({ color:0xc8743f, metalness:1, roughness:0.25, clearcoat:0.8, clearcoatRoughness:0.1 }),
    // aço-Si GNO laminado: metálico acetinado; a cor por lâmina (setColorAt) imita o revestimento isolante C-5
    laminas: new THREE.MeshPhysicalMaterial({ color:0xffffff, metalness:0.86, roughness:0.36, clearcoat:0.25, clearcoatRoughness:0.5 }),
    plaPreto: pla(0x141517, 0.55),
    plaBranco: pla(0xe9e9e4, 0.6),
    plaCinza: pla(0xb8bbbd, 0.6),
    disco: new THREE.MeshStandardMaterial({ color:0xffffff, map:dk.map, roughnessMap:dk.rough, metalness:0.5, roughness:0.7, emissive:0x000000 }),
    discoBorda: new THREE.MeshStandardMaterial({ color:0x6d665f, metalness:0.85, roughness:0.45 }),
    rosca: new THREE.MeshStandardMaterial({ color:0x8f877c, metalness:1, roughness:0.42, bumpMap:th.bump, bumpScale:1.5 }),
    aco: new THREE.MeshStandardMaterial({ color:0xb4b6b8, metalness:1, roughness:0.3 }),
    carcaca: new THREE.MeshStandardMaterial({ color:0xffffff, map:mc.map, roughnessMap:mc.rough, metalness:0.82, roughness:0.55 }),
    tampa: new THREE.MeshStandardMaterial({ color:0x5d6064, metalness:0.8, roughness:0.45 }),
    latao: new THREE.MeshStandardMaterial({ color:0xc9a24a, metalness:1, roughness:0.35 }),
    ferrugem: new THREE.MeshStandardMaterial({ color:0x7b4a2c, metalness:0.5, roughness:0.85 }),
    mesa: new THREE.MeshStandardMaterial({ map:texTable(), roughness:0.88, metalness:0 }),
  };
  return MATS;
}
