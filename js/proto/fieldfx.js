// =====================================================================================================================
// Visualização do CAMPO e das CORRENTES DE FOUCAULT do protótipo (coordenadas em mm, dentro do grupo raiz do modelo).
//   • linhas de fluxo principais: núcleo A → entreferro → disco → entreferro → núcleo B → retorno pelo ar contornando
//     a borda do disco (o núcleo é ABERTO: não há culatra, o fluxo fecha pelo ar);
//   • linhas de dispersão de cada bobina (dipolo): saem da face externa, contornam o carretel e voltam pelo disco;
//   • pulsos que correm ao longo das linhas + partículas: sentido = sinal de Φ, velocidade e brilho ∝ |B|;
//   • correntes parasitas: 2 vórtices contra-rotativos FIXOS no espaço (antes/depois do polo), J = σ·v×B radial sob
//     o polo; brilho ∝ potência de frenagem, velocidade ∝ ω; mancha de aquecimento sob o polo;
//   • polaridade N/S nas faces externas dos núcleos.
// Cores em HDR (> 1) para o bloom do app. Nada aqui entra na física.
// =====================================================================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// altura do canvas em pixels, compartilhada pelos sprites de partículas (o app atualiza no resize)
export const fxShared = { uViewH: { value: 800 } };

const COL_B = new THREE.Color(0.30, 0.82, 1.0);     // fluxo (ciano)
const COL_LEAK = new THREE.Color(0.42, 0.62, 1.0);  // dispersão (azul)
const COL_J = new THREE.Color(1.0, 0.52, 0.16);     // correntes parasitas (laranja)
const clamp01 = v => Math.max(0, Math.min(1, v));

// ---------------------------------------------------------------- shaders
const tubeVS = /* glsl */`
  attribute float aS; varying float vS; varying vec3 vN; varying vec3 vV;
  void main(){
    vS = aS; vN = normalize(normalMatrix*normal);
    vec4 mv = modelViewMatrix*vec4(position, 1.0); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix*mv;
  }`;
const tubeFS = /* glsl */`
  uniform vec3 uColor; uniform float uI, uPhase, uPer, uBase;
  varying float vS; varying vec3 vN; varying vec3 vV;
  void main(){
    if (uI < 0.003) discard;
    float x = fract((vS - uPhase)/uPer);
    float dash = smoothstep(0.0, 0.10, x)*(1.0 - smoothstep(0.18, 0.62, x));      // pulso com cauda
    float core = pow(abs(dot(normalize(vN), normalize(vV))), 1.4);                 // centro do tubo mais claro
    float a = uI*(uBase + (1.0 - uBase)*dash)*(0.25 + 0.75*core);
    gl_FragColor = vec4(uColor*(0.7 + 2.6*dash*core), a);
  }`;
const ptsVS = /* glsl */`
  uniform float uSize, uViewH; attribute float aK; varying float vK;
  void main(){
    vK = aK; vec4 mv = modelViewMatrix*vec4(position, 1.0);
    gl_PointSize = uSize*projectionMatrix[1][1]*uViewH*0.5/max(0.1, -mv.z)*(0.75 + 0.5*aK);
    gl_Position = projectionMatrix*mv;
  }`;
const ptsFS = /* glsl */`
  uniform vec3 uColor; uniform float uI; varying float vK;
  void main(){
    vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d)*4.0;
    float a = (exp(-r2*4.0)*0.55 + exp(-r2*22.0))*uI;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor*(1.2 + 2.8*exp(-r2*18.0)), a);
  }`;
const spotFS = /* glsl */`
  uniform vec3 uColor; uniform float uI; varying vec2 vUv;
  void main(){
    float r = length(vUv - 0.5)*2.0; float a = uI*pow(clamp(1.0 - r, 0.0, 1.0), 2.2);
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColor*(0.8 + 1.6*a), a);
  }`;
const uvVS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`;

const additive = { transparent:true, depthWrite:false, blending:THREE.AdditiveBlending };
const tubeMat = (color, per, base) => new THREE.ShaderMaterial({ ...additive, vertexShader:tubeVS, fragmentShader:tubeFS,
  uniforms:{ uColor:{ value:color.clone() }, uI:{ value:0 }, uPhase:{ value:0 }, uPer:{ value:per }, uBase:{ value:base } } });
const ptsMat = (color, size) => new THREE.ShaderMaterial({ ...additive, vertexShader:ptsVS, fragmentShader:ptsFS,
  uniforms:{ uColor:{ value:color.clone() }, uI:{ value:0 }, uSize:{ value:size }, uViewH:fxShared.uViewH } });

function poleLabel(txt, color){
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 8, 64, 64, 62); grd.addColorStop(0, color + 'cc'); grd.addColorStop(1, color + '00');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  g.font = '700 64px "JetBrains Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.fillText(txt, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- curvas → tubos (com comprimento de arco aS) + amostras
function tubeOf(curve, radius, sign = 1, seg = 0){
  const len = curve.getLength(), n = seg || Math.max(24, Math.round(len/3));
  const g = new THREE.TubeGeometry(curve, n, radius, 6, curve.closed);
  const uv = g.getAttribute('uv'), aS = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) aS[i] = sign*uv.getX(i)*len;
  g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
  return g;
}
function samples(curve){
  const len = curve.getLength(), n = Math.max(32, Math.round(len/2));
  return { len, pts:curve.getSpacedPoints(n), n };
}
function at(S, s, out){
  const u = ((s % S.len) + S.len) % S.len/S.len*S.n, i = Math.floor(u), f = u - i, p = S.pts[i], q = S.pts[Math.min(S.n, i + 1)];
  return out.set(p.x + (q.x - p.x)*f, p.y + (q.y - p.y)*f, p.z + (q.z - p.z)*f);
}

// =====================================================================================================================
// P = { xp, yp, H, t, zFace, lCore, a, e, Rd, aE, aba, ang }   (mm)
export function buildField(P){
  const { xp, yp, H, t, zFace, lCore, a, e, Rd, aE, aba, ang } = P;
  const disp = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const group = new THREE.Group(), eddy = new THREE.Group(); group.add(eddy);
  const zOut = zFace + lCore;
  const ux = Math.cos(ang), uy = Math.sin(ang);              // radial (centro do disco → polo)
  const rPole = Math.hypot(xp, yp - H);

  // ---------- 1) linhas principais (núcleo A → disco → núcleo B → ar → A)
  const mainCurves = [];
  const fan = [-34, -20, -7, 7, 20, 34, 48];
  fan.forEach((deg, k) => {
    const q = ang + deg*Math.PI/180, dx = Math.cos(q), dy = Math.sin(q), px = -dy, py = dx;
    const lat = (k - (fan.length - 1)/2)/((fan.length - 1)/2);                // −1…1 através da seção do núcleo
    const ox = xp + px*lat*e*0.32 + dx*e*0.12, oy = yp + py*lat*a*0.32 + dy*a*0.12;
    // distância até cruzar z = 0 por fora da borda do disco: |p + d·dir − c| = Rd + folga
    const R = Rd + 16 + 7*Math.abs(lat), rx = ox, ry = oy - H, b = rx*dx + ry*dy;
    const d = -b + Math.sqrt(Math.max(0, b*b - (rx*rx + ry*ry - R*R)));
    const Z = zOut + 20 + 6*Math.abs(lat), pts = [];
    for (const z of [zOut, zFace + lCore*0.5, zFace, 0, -zFace, -zFace - lCore*0.5, -zOut]) pts.push(V(ox, oy, z));
    pts.push(V(ox, oy, -zOut - 9));
    const N = 13;
    for (let i = 1; i < N; i++){                                                // semielipse "cheia" no plano (dir, z)
      const th = -Math.PI/2 + i*Math.PI/N, rr = d*Math.pow(Math.cos(th), 0.62);
      pts.push(V(ox + dx*rr, oy + dy*rr, Z*Math.sin(th)));
    }
    pts.push(V(ox, oy, zOut + 9));
    mainCurves.push(new THREE.CatmullRomCurve3(pts, true, 'centripetal'));
  });

  // ---------- 2) dispersão de cada bobina (dipolo aberto), sem atravessar a base
  const leakCurves = [];
  const half = aba/2;
  const leak = (sgn, deg) => {
    const q = deg*Math.PI/180, dx = Math.cos(q), dy = Math.sin(q);
    const Rfl = half/Math.max(Math.abs(dx), Math.abs(dy)) + 7, R1 = Rfl + 9;
    const o = 0.22*Math.min(a, e), mz = z => sgn*z, P2 = (r, z) => V(xp + dx*r, yp + dy*r, mz(z));
    let pts = [P2(o, zOut), P2(o, zFace + lCore*0.5), P2(o, zFace), P2(o, t*0.3), P2(Math.min(a, e)*0.55, 0),
               P2(Math.min(a, e)*0.62, t/2 + 1.2), P2(half*0.7, t/2 + 1.5), P2(Rfl, t/2 + 2.2), P2(R1, zFace + 14),
               P2(R1 + 4, zFace + lCore*0.5), P2(R1, zOut - 12), P2(Rfl, zOut + 10), P2(half*0.55, zOut + 15), P2(o*1.6, zOut + 7)];
    if (sgn < 0) pts = pts.reverse();                                           // fluxo no núcleo B também em −z
    leakCurves.push(new THREE.CatmullRomCurve3(pts, true, 'centripetal'));
  };
  for (const deg of [0, 42, 90, 138, 180]){ leak(1, deg); leak(-1, deg + 21); }

  // ---------- tubos
  const mainMat = tubeMat(COL_B, 34, 0.22), leakMat = tubeMat(COL_LEAK, 26, 0.14);
  const mainGeo = mergeGeometries(mainCurves.map(c => tubeOf(c, 0.85))), leakGeo = mergeGeometries(leakCurves.map(c => tubeOf(c, 0.55)));
  group.add(new THREE.Mesh(mainGeo, mainMat), new THREE.Mesh(leakGeo, leakMat));
  disp.push(mainGeo, leakGeo, mainMat, leakMat);

  // ---------- entreferros (fluxo concentrado) + brilho nas faces dos polos
  const gapMat = new THREE.MeshBasicMaterial({ color:COL_B.clone().multiplyScalar(1.6), ...additive, opacity:0 });
  const gapG = new THREE.BoxGeometry(e*1.04, a*1.04, Math.max(0.3, zFace - t/2)); disp.push(gapG, gapMat);
  for (const s of [1, -1]){ const m = new THREE.Mesh(gapG, gapMat); m.position.set(xp, yp, s*(t/2 + zFace)/2); group.add(m); }
  const haloT = poleLabel('', '#58cfff'), haloM = new THREE.SpriteMaterial({ map:haloT, ...additive, opacity:0, color:0xbfefff });
  const halos = [];
  for (const s of [1, -1]){ const h = new THREE.Sprite(haloM); h.position.set(xp, yp, s*zFace); h.scale.setScalar(Math.max(a, e)*1.9); group.add(h); halos.push(h); }
  disp.push(haloT, haloM);

  // ---------- polaridade nas faces externas
  const texN = poleLabel('N', '#ff4f4f'), texS = poleLabel('S', '#4f8bff');
  const lblA = new THREE.Sprite(new THREE.SpriteMaterial({ map:texS, transparent:true, depthWrite:false, opacity:0 }));
  const lblB = new THREE.Sprite(new THREE.SpriteMaterial({ map:texN, transparent:true, depthWrite:false, opacity:0 }));
  lblA.position.set(xp, yp, zOut + 14); lblB.position.set(xp, yp, -zOut - 14);
  for (const l of [lblA, lblB]){ l.scale.setScalar(22); group.add(l); disp.push(l.material); }
  disp.push(texN, texS);

  // ---------- correntes de Foucault: 2 vórtices × 2 faces, fixos no espaço
  const tx = -Math.sin(ang), ty = Math.cos(ang);                                // tangente (direção do movimento)
  const hA = aE*0.95, rB = Math.max(6, Math.min(aE*1.25, Rd - rPole - 5)), hOff = aE*1.02;
  const eddyCurves = [], eddySign = [];
  for (const zs of [1, -1]) for (const m of [1, -1]){
    const cx = xp + m*tx*hOff, cy = yp + m*ty*hOff, pts = [];
    for (let i = 0; i < 48; i++){
      const th = i/48*2*Math.PI, c = Math.cos(th), s = Math.sin(th);
      const k = 1/Math.pow(Math.pow(Math.abs(c), 2.6) + Math.pow(Math.abs(s), 2.6), 1/2.6);   // superelipse
      pts.push(V(cx + tx*hA*c*k + ux*rB*s*k, cy + ty*hA*c*k + uy*rB*s*k, zs*(t/2 + 0.45)));
    }
    eddyCurves.push(new THREE.CatmullRomCurve3(pts, true, 'centripetal'));
    eddySign.push(-m);                         // os dois vórtices correm no MESMO sentido radial sob o polo
  }
  const eddyMat = tubeMat(COL_J, 16, 0.18);
  const eddyGeo = mergeGeometries(eddyCurves.map((c, i) => tubeOf(c, 0.55, eddySign[i])));
  eddy.add(new THREE.Mesh(eddyGeo, eddyMat)); disp.push(eddyGeo, eddyMat);
  // canal de corrente sob o polo (J radial) + mancha de aquecimento
  const spotMat = new THREE.ShaderMaterial({ ...additive, vertexShader:uvVS, fragmentShader:spotFS, uniforms:{ uColor:{ value:COL_J.clone() }, uI:{ value:0 } } });
  const spotG = new THREE.PlaneGeometry(1, 1); disp.push(spotMat, spotG);
  for (const zs of [1, -1]){
    const sp = new THREE.Mesh(spotG, spotMat); sp.position.set(xp, yp, zs*(t/2 + 0.3)); sp.scale.set(hOff*4.4, hOff*4.4, 1);
    sp.rotation.z = ang; if (zs < 0) sp.rotation.y = Math.PI; eddy.add(sp);
  }

  // ---------- partículas
  const mkPts = (curves, spacing, size, color, signs) => {
    const S = curves.map(samples), items = [];
    S.forEach((c, ci) => { const n = Math.max(3, Math.round(c.len/spacing)); for (let j = 0; j < n; j++) items.push({ ci, s0:(j + 0.35*Math.random())/n*c.len }); });
    const pos = new Float32Array(items.length*3), aK = new Float32Array(items.length).map(() => Math.random());
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.BufferAttribute(aK, 1));
    const mat = ptsMat(color, size), pts = new THREE.Points(g, mat); pts.frustumCulled = false; disp.push(g, mat);
    const v = new THREE.Vector3();
    const upd = phase => {
      items.forEach((it, k) => { at(S[it.ci], it.s0 + phase*(signs ? signs[it.ci] : 1), v); pos[3*k] = v.x; pos[3*k + 1] = v.y; pos[3*k + 2] = v.z; });
      g.attributes.position.needsUpdate = true;
    };
    upd(0); return { pts, mat, upd };
  };
  const pMain = mkPts(mainCurves, 30, 0.55, COL_B, null);
  const pLeak = mkPts(leakCurves, 34, 0.42, COL_LEAK, null);
  const pEddy = mkPts(eddyCurves, 11, 0.42, COL_J, eddySign);
  group.add(pMain.pts, pLeak.pts); eddy.add(pEddy.pts);

  // ---------------------------------------------------------------- por quadro
  let Bs = 0, Bsig = 0, Es = 0, phB = 0, phE = 0, time = 0;
  function update(s, dt){
    time += dt;
    const k = 1 - Math.exp(-dt/0.06), sg = s.Phi >= 0 ? 1 : -1, Bm = Math.abs(s.B);
    Bs += (Bm - Bs)*k; Bsig += (sg*Bm - Bsig)*k;                                     // CA (60 Hz) → média ≈ 0: pulsos quase parados, só brilho
    const vis = Math.sqrt(clamp01(Bs/0.09)), dirB = clamp01(Math.abs(Bsig)/Math.max(1e-6, Bs))*Math.sign(Bsig);
    phB += dt*dirB*(70 + 120*vis);
    const breathe = 0.92 + 0.08*Math.sin(time*2.4);
    mainMat.uniforms.uI.value = 0.95*vis*breathe; mainMat.uniforms.uPhase.value = phB;
    leakMat.uniforms.uI.value = 0.6*vis*breathe; leakMat.uniforms.uPhase.value = phB*0.8;
    pMain.mat.uniforms.uI.value = vis; pLeak.mat.uniforms.uI.value = 0.75*vis;
    if (vis > 0.01){ pMain.upd(phB); pLeak.upd(phB*0.8); }
    gapMat.opacity = 0.12 + 0.5*vis*(0.85 + 0.15*Math.sin(time*9)); gapMat.opacity *= vis > 0.01 ? 1 : 0;
    haloM.opacity = 0.75*vis;
    const pol = Math.abs(Bsig) > 0.25*Bs && vis > 0.05;
    lblA.material.map = Bsig >= 0 ? texS : texN; lblB.material.map = Bsig >= 0 ? texN : texS;
    lblA.material.opacity = lblB.material.opacity = pol ? Math.min(1, 1.6*vis) : 0;

    Es += (Math.sqrt(clamp01(Math.abs(s.Pb)/15)) - Es)*k;                          // brilho ∝ √(potência de frenagem)
    const Sr = Math.sign(s.w || 0)*(Math.sign(Bsig) || 1);                           // sentido radial de J = σ v×B
    const vE = Math.sqrt(clamp01(Math.abs(s.w)/260));
    phE += dt*Sr*(14 + 70*vE)*(Es > 0.01 ? 1 : 0);
    eddyMat.uniforms.uI.value = 0.95*Es; eddyMat.uniforms.uPhase.value = phE;
    pEddy.mat.uniforms.uI.value = Es; if (Es > 0.01) pEddy.upd(phE);
    spotMat.uniforms.uI.value = 0.55*Es;
  }
  return { group, eddy, update, dispose(){ disp.forEach(o => o.dispose?.()); } };
}
