// =====================================================================================================================
// Modelo 3D PARAMÉTRICO do protótipo real. Construído em mm (o grupo raiz é escalado para cm na cena).
// Eixos: eixo do motor/disco = z (motor em −z); mesa = plano y = 0; o disco gira no plano xy em z = 0.
// Tudo vem de M.cfg.geom (params.js) e da ficha de cada bobina (coil.js: espessura radial c, espiras/camada).
// Mude a geometria → chame build() de novo (app.js faz isso no botão APLICAR).
// =====================================================================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materiais, texLabel } from './textures.js';
import { buildField } from './fieldfx.js';

const MM = 0.1;   // unidades de cena (cm) por mm
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');

function rrShape(w, h, r, cx = 0, cy = 0, path = new THREE.Shape()){
  const x0 = cx - w/2, y0 = cy - h/2; r = Math.min(r, w/2, h/2);
  path.moveTo(x0 + r, y0); path.lineTo(x0 + w - r, y0); path.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  path.lineTo(x0 + w, y0 + h - r); path.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  path.lineTo(x0 + r, y0 + h); path.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0);
  return path;
}
// placa com furo retangular (aba do carretel / tubo), extrudada em z ∈ [0, depth]
function plate(w, h, r, hw, hh, hr, depth, bevel = 0.4){
  const s = rrShape(w, h, r); s.holes.push(rrShape(hw, hh, hr, 0, 0, new THREE.Path()));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled:bevel > 0, bevelSize:bevel, bevelThickness:bevel, bevelSegments:2, curveSegments:10 });
}
// ponto no perímetro de um retângulo arredondado (meias-larguras hx, hy, raio r), u ∈ [0,1)
function rrPoint(u, hx, hy, r){
  const ex = hx - r, ey = hy - r, P = 4*ex + 4*ey + 2*Math.PI*r;
  let s = (((u % 1) + 1) % 1)*P;
  const arc = (a0, cx, cy) => { const a = a0 + s/r; return { x:cx + r*Math.cos(a), y:cy + r*Math.sin(a), nx:Math.cos(a), ny:Math.sin(a) }; };
  if (s < 2*ey) return { x:hx, y:-ey + s, nx:1, ny:0 };                 s -= 2*ey;
  if (s < Math.PI*r/2) return arc(0, ex, ey);                          s -= Math.PI*r/2;
  if (s < 2*ex) return { x:ex - s, y:hy, nx:0, ny:1 };                 s -= 2*ex;
  if (s < Math.PI*r/2) return arc(Math.PI/2, -ex, ey);                 s -= Math.PI*r/2;
  if (s < 2*ey) return { x:-hx, y:ey - s, nx:-1, ny:0 };               s -= 2*ey;
  if (s < Math.PI*r/2) return arc(Math.PI, -ex, -ey);                  s -= Math.PI*r/2;
  if (s < 2*ex) return { x:-ex + s, y:-hy, nx:0, ny:-1 };              s -= 2*ex;
  return arc(1.5*Math.PI, ex, -ey);
}
// superfície externa do enrolamento: retângulo arredondado ao redor do tubo, com leve "barriga" do enrolamento manual
function windingGeo(hx0, hy0, c, len, turnsLayer, bulge = 0.12){
  const nU = 120, nV = 16, pos = [], uv = [], idx = [];
  const r0 = Math.min(hx0, hy0)*0.18;
  for (let j = 0; j <= nV; j++){
    const v = j/nV, z = v*len, cc = c*(1 + bulge*Math.sin(Math.PI*v));
    const hx = hx0 + cc, hy = hy0 + cc, r = r0 + cc, per = 4*(hx - r) + 4*(hy - r) + 2*Math.PI*r;
    for (let i = 0; i <= nU; i++){
      const p = rrPoint(i/nU, hx, hy, r);
      pos.push(p.x, p.y, z); uv.push(i/nU*per/40, v*turnsLayer/32);
    }
  }
  for (let j = 0; j < nV; j++) for (let i = 0; i < nU; i++){
    const a = j*(nU + 1) + i, b = a + nU + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const cylZ = (r, len, seg = 40, open = false) => { const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open); g.rotateX(Math.PI/2); return g; };
const hotColor = (mat, T, T0 = 60, span = 140) => { const k = Math.max(0, Math.min(1, (T - T0)/span)); mat.emissive.setRGB(0.9*k*k, 0.18*k*k*k, 0); };

// =====================================================================================================================
export function buildPrototype(M){
  const G = M.cfg.geom, X = materiais(), root = new THREE.Group(), pick = [], dispose = [];
  root.scale.setScalar(MM);
  const add = (mesh, part, parent = root, shadow = true) => {
    mesh.castShadow = mesh.receiveShadow = shadow; mesh.userData.part = part; parent.add(mesh); pick.push(mesh);
    if (mesh.geometry) dispose.push(mesh.geometry); return mesh;
  };
  const H = G.eixo.altura, Rd = G.disco.D/2, t = G.disco.t;
  const ang = G.polo.ang*Math.PI/180, xp = G.polo.r*Math.cos(ang), yp = H + G.polo.r*Math.sin(ang);
  const zFace = t/2 + G.polo.gap;
  const lCore = M.lCore*1e3, a = G.nucleo.a, e = G.nucleo.e, cl = 0.5;

  // ------------------------------------------------ disco + cubo + eixo de extensão + luva + eixo do motor (giram juntos)
  // cotas da bancada: motor/aren/projeto/src/lib/geometry.ts (G, BENCH)
  const rot = new THREE.Group(); rot.position.set(0, H, 0); root.add(rot);
  const dg = new THREE.CylinderGeometry(Rd, Rd, t, 128, 1); dg.rotateX(Math.PI/2);
  const discMat = X.disco.clone();
  add(new THREE.Mesh(dg, [X.discoBorda, discMat, discMat]), 'disco', rot);
  const Cb = G.cubo, zH0 = -t/2;                                       // o cubo encosta no disco pelo lado do motor
  const hubF = add(new THREE.Mesh(cylZ(Cb.flD/2, Cb.flT, 56), X.plaBranco), 'cubo', rot); hubF.position.z = zH0 - Cb.flT/2;
  const hub = add(new THREE.Mesh(cylZ(Cb.D/2, Cb.t - Cb.flT, 48), X.plaBranco), 'cubo', rot); hub.position.z = zH0 - Cb.flT - (Cb.t - Cb.flT)/2;
  const boltG = new THREE.CylinderGeometry(3.5, 3.5, 2.8, 6); boltG.rotateX(Math.PI/2); dispose.push(boltG);
  for (let k = 0; k < Cb.parafusos; k++){   // 4 × M4: cabeça na flange, porca do outro lado do disco
    const q = k*2*Math.PI/Cb.parafusos + Math.PI/4, rr = (Cb.D/2 + Cb.flD/2)/2;
    const b1 = new THREE.Mesh(boltG, X.aco); b1.position.set(rr*Math.cos(q), rr*Math.sin(q), zH0 - Cb.flT - 1.4); b1.userData.part = 'cubo'; rot.add(b1);
    const b2 = new THREE.Mesh(boltG, X.aco); b2.position.set(rr*Math.cos(q), rr*Math.sin(q), t/2 + 1.4); b2.userData.part = 'cubo'; rot.add(b2);
  }
  const Mo = G.motor, Ac = G.acopl, zFront = Mo.z + Mo.L/2, zC0 = zFront + Ac.folga, zExt0 = zC0 + Ac.L/2, zExt1 = t/2 + 17;
  const ext = add(new THREE.Mesh(cylZ(G.eixo.d/2, zExt1 - zExt0, 20), X.rosca), 'eixo', rot);       // eixo de extensão Ø8, ponta M8
  ext.position.z = (zExt0 + zExt1)/2; X.rosca.bumpMap.repeat.set(1, (zExt1 - zExt0)/G.eixo.rosca);
  const shaftM = add(new THREE.Mesh(cylZ(4, Mo.ponta, 20), X.aco), 'motor', rot); shaftM.position.z = zFront + Mo.ponta/2;   // ponta livre do eixo do motor
  const nutG = new THREE.CylinderGeometry(G.eixo.d*0.85, G.eixo.d*0.85, G.eixo.d*0.8, 6); nutG.rotateX(Math.PI/2); dispose.push(nutG);
  for (const z of [t/2 + 4.5, zH0 - Cb.t - 4.5]){ const n = new THREE.Mesh(nutG, X.aco); n.position.z = z; n.userData.part = 'eixo'; rot.add(n); }
  const coup = add(new THREE.Mesh(cylZ(Ac.D/2, Ac.L, 32), X.aco), 'acopl', rot); coup.position.z = zC0 + Ac.L/2;
  const setG = new THREE.CylinderGeometry(1.6, 1.6, 3, 8); dispose.push(setG);   // 2 × M4 sem cabeça
  for (const dz of [-Ac.L/4, Ac.L/4]){ const sc = new THREE.Mesh(setG, X.tampa); sc.position.set(0, Ac.D/2 - 1, zC0 + Ac.L/2 + dz); rot.add(sc); }

  // ------------------------------------------------ mancal auxiliar (torre PETG cinza + rolamento 608-2Z)
  {
    const Mc = G.mancal, sh = new THREE.Shape(), rT = Mc.w/2;
    sh.moveTo(-Mc.pe/2, 0); sh.lineTo(Mc.pe/2, 0); sh.lineTo(rT, H - rT*0.2); sh.absarc(0, H, rT, -0.2, Math.PI + 0.2, false); sh.lineTo(-Mc.pe/2, 0);
    const hole = new THREE.Path(); hole.absarc(0, H, Mc.rol/2, 0, 2*Math.PI, true); sh.holes.push(hole);
    const pg = new THREE.ExtrudeGeometry(sh, { depth:Mc.t, bevelEnabled:true, bevelSize:1, bevelThickness:1, bevelSegments:2, curveSegments:40 });
    const m = add(new THREE.Mesh(pg, X.plaCinza), 'mancal'); m.position.z = Mc.z - Mc.t/2;
    const foot = add(new THREE.Mesh(new RoundedBoxGeometry(Mc.pe*1.35, 6, Mc.t*1.8, 2, 2), X.plaCinza), 'mancal'); foot.position.set(0, 3, Mc.z);
    const brO = add(new THREE.Mesh(cylZ(Mc.rol/2, 7, 32, true), X.aco), 'mancal'); brO.position.set(0, H, Mc.z);
    const brI = add(new THREE.Mesh(new THREE.RingGeometry(4.2, Mc.rol/2 - 1.5, 32), X.aco), 'mancal'); brI.position.set(0, H, Mc.z + 3.6);
  }

  // ------------------------------------------------ motor CC Ø75 × 108 (carcaça de aço estampado envelhecida) + berço PETG
  {
    const zc = Mo.z, zRear = zc - Mo.L/2;
    add(new THREE.Mesh(cylZ(Mo.D/2, Mo.L, 64), X.carcaca), 'motor').position.set(0, H, zc);
    add(new THREE.Mesh(cylZ(35.5, 1.2, 48), X.tampa), 'motor').position.set(0, H, zRear - 0.6);                 // tampa traseira fenólica
    add(new THREE.Mesh(cylZ(7, 2, 20), X.latao), 'motor').position.set(0, H, zRear - 2.2);                     // bucha de bronze
    add(new THREE.Mesh(cylZ(13, 2.5, 28), X.aco), 'motor').position.set(0, H, zFront + 1.25);                  // alojamento do 608-2Z
    for (const sx of [-12, 12]){ const ft = add(new THREE.Mesh(new THREE.BoxGeometry(6.3, 9, 0.8), X.latao), 'motor'); ft.position.set(sx, H + 18, zRear - 4.6); }   // faston T1/T2
    const earG = new THREE.BoxGeometry(18, 12.5, 2.5); dispose.push(earG);
    for (let k = 0; k < Mo.abas; k++){   // 3 abas a 120° (furo Ø5,5 em PCD Ø86), a 10 mm da face frontal
      const q = Math.PI/2 + k*2*Math.PI/Mo.abas, ear = new THREE.Mesh(earG, X.ferrugem);
      ear.position.set(43.75*Math.cos(q), H + 43.75*Math.sin(q), zFront - 10 - 1.25); ear.rotation.z = q - Math.PI/2;
      ear.castShadow = true; ear.userData.part = 'motor'; root.add(ear); pick.push(ear);
      const st = add(new THREE.Mesh(cylZ(2.5, 16, 10), X.aco), 'motor'); st.position.set(Mo.pcd/2*Math.cos(q), H + Mo.pcd/2*Math.sin(q), zFront - 10 - 2.5 + 8 - 16);
    }
    const Be = G.berco, sh = new THREE.Shape(), R = Mo.D/2 + 0.7, q0 = 0.25;
    sh.moveTo(-Be.pe/2, 0); sh.lineTo(Be.pe/2, 0); sh.lineTo(Be.topo/2, H - 6); sh.lineTo(R*Math.cos(-q0), H + R*Math.sin(-q0));
    sh.absarc(0, H, R, -q0, -Math.PI + q0, true); sh.lineTo(-Be.topo/2, H - 6); sh.lineTo(-Be.pe/2, 0);
    const cr = add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth:Be.L, bevelEnabled:true, bevelSize:1.2, bevelThickness:1.2, bevelSegments:2, curveSegments:36 }), X.plaCinza), 'berco');
    cr.position.z = zRear + 60;   // berço em x = 60–95 da carcaça
    const foot = add(new THREE.Mesh(new RoundedBoxGeometry(Be.pe*1.2, 6, Be.L*1.9, 2, 2), X.plaCinza), 'berco'); foot.position.set(0, 3, zRear + 77.5);
  }

  // ------------------------------------------------ bobinas (carretel preto + lâminas + enrolamento) e bases
  const coilMats = {}, labelTex = [];
  const unit = (slot, s) => {
    const bob = M.cfg.slots[slot], f = slot === 'A' ? M.fA : M.fB, C = G.carretel, B = G.base;
    const g = new THREE.Group(); g.position.set(xp, yp, s*zFace); if (s < 0) g.rotation.y = Math.PI; root.add(g);
    // pacote de lâminas (barra I): chapas verticais empilhadas em x
    const n = Math.max(1, Math.round(e/G.nucleo.tLam)), tp = G.nucleo.tLam*G.nucleo.kEmp;
    const lg = new THREE.BoxGeometry(tp, a, lCore); dispose.push(lg);
    const lam = new THREE.InstancedMesh(lg, X.laminas, n), m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (let k = 0; k < n; k++){
      m4.makeTranslation(-e/2 + (k + 0.5)*G.nucleo.tLam, 0, lCore/2); lam.setMatrixAt(k, m4);   // face no plano da aba interna; saliência sai pela aba externa
      const j = 0.5 + 0.08*Math.sin(k*12.9898)*Math.cos(k*4.1414); col.setRGB(j*1.02, j*1.04, j*1.1); lam.setColorAt(k, col);
    }
    lam.castShadow = lam.receiveShadow = true; lam.userData.part = 'nucleo' + slot; g.add(lam); pick.push(lam);
    // carretel: tubo + 2 abas (furo = núcleo + folga)
    const wi = e + 2*cl, hi = a + 2*cl, wo = wi + 2*C.parede, ho = hi + 2*C.parede;
    const tube = add(new THREE.Mesh(plate(wo, ho, 1.5, wi, hi, 0.5, C.janela, 0), X.plaPreto), 'carretel' + slot, g); tube.position.z = C.abaT;
    for (const z0 of [0, C.abaT + C.janela]){
      const fl = add(new THREE.Mesh(plate(C.aba, C.aba, C.raio, wi, hi, 0.5, C.abaT - 0.8), X.plaPreto), 'carretel' + slot, g); fl.position.z = z0 + 0.4;
    }
    // enrolamento: espessura radial c da ficha (planilha), espiras por camada N_cam
    const mat = (bob.acabamento === 'fita' ? X.fita : X.cobre).clone(); coilMats[slot] = mat;
    const wg = windingGeo(wo/2, ho/2, f.c, C.janela - 0.6, f.Ncam, bob.acabamento === 'fita' ? 0.18 : 0.1);
    const wm = add(new THREE.Mesh(wg, mat), 'bobina' + slot, g); wm.position.z = C.abaT + 0.3;
    // etiqueta de papel na aba externa
    const lt = texLabel([`L = ${fmt(bob.L*1e3)} mH`, `N ≈ ${Math.round(f.N)}e   R = ${fmt(bob.R, 1)} Ω`, `Inom = ${fmt(f.Inom)} A`, `AWG ${bob.awg}`]);
    labelTex.push(lt);
    const hL = Math.min(C.aba*0.43, C.aba/2 - ho/2 - 4);           // faixa acima do furo do núcleo (não cobre as lâminas)
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(C.aba*0.86, Math.max(1, hL)), new THREE.MeshStandardMaterial({ map:lt, roughness:0.9 }));
    lab.position.set(0, ho/2 + 2 + hL/2, 2*C.abaT + C.janela + 0.15); lab.userData.part = 'bobina' + slot; g.add(lab); dispose.push(lab.geometry, lab.material);
    lab.visible = hL >= 8;
    // pontas do fio
    const top = ho/2 + f.c*1.1;
    for (const dx of [-0.25, 0.2]){
      const p = [V3(wo*dx, top, C.abaT + C.janela*0.85), V3(wo*dx*1.2, top + 25, C.abaT + C.janela*0.95), V3(wo*dx*2 + 10, top + 70, C.abaT + C.janela + 30), V3(wo*dx*3 + 25, top + 95, C.abaT + C.janela + 70)];
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, 0.45, 6), X.fioCu), 'bobina' + slot, g, false);
    }
    // base impressa: do tampo da mesa até a aba (o carretel entra `encaixe` mm no rasgo); começa na face do núcleo (não invade o disco)
    const hb = Math.max(10, yp - C.aba/2 + B.encaixe), dz = Math.max(B.d, lCore);
    const blk = add(new THREE.Mesh(new RoundedBoxGeometry(B.w, hb, dz, 2, 2), X.plaPreto), 'base' + slot);
    blk.position.set(xp, hb/2, s*(zFace + dz/2));
    const slotG = new THREE.BoxGeometry(B.w*0.92, 1.2, C.abaT + 1.5);
    for (const z0 of [C.abaT/2, C.abaT*1.5 + C.janela]){ const sl = add(new THREE.Mesh(slotG, X.plaPreto), 'base' + slot); sl.position.set(xp, hb + 0.6, s*(zFace + z0)); }
    return { hb };
  };
  const uA = unit('A', 1), uB = unit('B', -1);

  // ------------------------------------------------ visualização do campo e das correntes parasitas (fieldfx.js)
  const field = buildField({ xp, yp, H, t, zFace, lCore, a, e, Rd, aE:M.aE*1e3, aba:G.carretel.aba, ang });
  const fx = field.group; root.add(fx);

  // ------------------------------------------------ atualização por quadro
  function update(s, dt){
    rot.rotation.z -= s.w*dt;
    field.update(s, dt);
    hotColor(coilMats.A, s.Tc.A); hotColor(coilMats.B, s.Tc.B); hotColor(discMat, s.Td, 80, 300);
  }
  return {
    root, pick, update, rot, fx, eddy:field.eddy, info:{ xp, yp, H, zFace, lCore, hbA:uA.hb, hbB:uB.hb, zMin:G.motor.z - G.motor.L/2, zMax:zFace + lCore },
    dispose(){ root.parent?.remove(root); dispose.forEach(g => g.dispose?.()); labelTex.forEach(t => t.dispose()); Object.values(coilMats).forEach(m => m.dispose()); discMat.dispose(); field.dispose(); },
  };
}
