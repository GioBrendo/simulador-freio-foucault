import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BENCH, G, PARTS, SECTION, rad, type MatKind } from "../lib/geometry";

export type ViewMode = "assembled" | "xray" | "section";
export interface CameraCmd {
  view: "iso" | "side" | "front" | "rear" | "top" | "sec";
  n: number;
}

interface Props {
  mode: ViewMode;
  explode: number;
  showFan: boolean;
  showStand: boolean;
  angleRef: React.MutableRefObject<number>;
  heatRef: React.MutableRefObject<number>;
  selected: number | null;
  onSelect: (id: number | null) => void;
  cameraCmd: CameraCmd;
  autoRotate?: boolean;
}

const ROTATING = new Set([4, 5, 6, 7, 16]);
const capColors: Record<MatKind, [string, string]> = {
  steel: ["#cfd6de", "#5b6572"],
  copper: ["#eaa467", "#8a4a14"],
  magnet: ["#74808f", "#1d2126"],
  bronze: ["#e2b66d", "#7a5520"],
  carbon: ["#3d4452", "#0f1113"],
  plastic: ["#939bab", "#374151"],
  silver: ["#eef1f4", "#7b8794"],
};

function hatchTexture(kind: MatKind) {
  const [bg, fg] = capColors[kind];
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = fg;
  g.lineWidth = 3;
  g.beginPath();
  for (let k = -64; k <= 128; k += 32) {
    g.moveTo(k, 64);
    g.lineTo(k + 64, 0);
  }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 3, 1 / 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const mk = (color: number, metal = 0.6, rough = 0.4) =>
  new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, side: THREE.DoubleSide });

function cylX(r0: number, r1: number, x0: number, x1: number, mat: THREE.Material, seg = 64, open = false) {
  const g = new THREE.CylinderGeometry(r1, r0, x1 - x0, seg, 1, open);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return new THREE.Mesh(g, mat);
}
function discX(rIn: number, rOut: number, x: number, mat: THREE.Material, seg = 64) {
  const g = new THREE.RingGeometry(rIn, rOut, seg);
  g.rotateY(Math.PI / 2);
  g.translate(x, 0, 0);
  return new THREE.Mesh(g, mat);
}
function ringSolid(r0: number, r1: number, x0: number, x1: number, mat: THREE.Material, seg = 64) {
  const grp = new THREE.Group();
  grp.add(cylX(r1, r1, x0, x1, mat, seg, true));
  if (r0 > 0) grp.add(cylX(r0, r0, x0, x1, mat, seg, true));
  grp.add(discX(r0, r1, x0, mat, seg));
  grp.add(discX(r0, r1, x1, mat, seg));
  return grp;
}

interface Rec {
  id: number;
  group: THREE.Group;
  spin: THREE.Group;
  caps: THREE.Group;
  offset: number;
  mats: THREE.MeshStandardMaterial[];
  cage?: THREE.Group;
}

function buildMotor() {
  const root = new THREE.Group();
  const recs = new Map<number, Rec>();
  const mk3 = (id: number) => {
    const group = new THREE.Group();
    const spin = new THREE.Group();
    const caps = new THREE.Group();
    caps.visible = false;
    group.add(spin, caps);
    root.add(group);
    const rec: Rec = { id, group, spin, caps, offset: PARTS.find((p) => p.id === id)!.offset, mats: [] };
    recs.set(id, rec);
    return rec;
  };
  const target = (rec: Rec) => (ROTATING.has(rec.id) ? rec.spin : rec.group);

  // ---- genérico: sólidos de revolução a partir dos dados de seção
  const axisymIds = [1, 4, 9, 10, 15];
  const colors: Record<number, [number, number, number]> = {
    1: [0xaab0b8, 0.75, 0.42],
    4: [0xa7adb5, 0.9, 0.28],
    9: [0xb88a4a, 0.8, 0.35],
    10: [0x3d3d44, 0.1, 0.6],
    15: [0xcbd5e1, 0.9, 0.3],
  };
  axisymIds.forEach((id) => {
    const rec = mk3(id);
    const [c, m, r] = colors[id];
    const mat = mk(c, m, r);
    SECTION.filter((s) => s.id === id && s.axisym).forEach((s) => {
      if (s.shape.k !== "rect") return;
      target(rec).add(ringSolid(s.shape.r0, s.shape.r1, s.shape.x0, s.shape.x1, mat));
    });
  });
  // detalhes do eixo: marca de referência (visualizar giro)
  {
    const rec = recs.get(4)!;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(14, 0.35, 2.4), mk(0xdc2626, 0.2, 0.5));
    stripe.position.set(131, 4.0, 0);
    rec.spin.add(stripe);
    const flat = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 5), mk(0x6b7280, 0.9, 0.3));
    flat.position.set(144, 3.9, 0);
    rec.spin.add(flat);
  }
  // detalhes da carcaça: furo de ventilação + rebite
  {
    const rec = recs.get(1)!;
    const dim = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2, 24), mk(0x1f2937, 0.4, 0.6));
    dim.position.set(60, 0, 37.2);
    dim.rotation.x = Math.PI / 2;
    rec.group.add(dim);
    const crimp = ringSolid(36, 38.4, 0, 2.2, mk(0x9aa0a8, 0.8, 0.45));
    rec.group.add(crimp);
  }

  // ---- ímãs
  {
    const rec = mk3(2);
    const arc = (center: number, col: number) => {
      const a0 = rad(center - G.magHalf);
      const a1 = rad(center + G.magHalf);
      const sh = new THREE.Shape();
      sh.moveTo(G.magRo * Math.cos(a0), G.magRo * Math.sin(a0));
      sh.absarc(0, 0, G.magRo, a0, a1, false);
      sh.lineTo(G.magRi * Math.cos(a1), G.magRi * Math.sin(a1));
      sh.absarc(0, 0, G.magRi, a1, a0, true);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: G.magX1 - G.magX0, bevelEnabled: false, curveSegments: 28 });
      geo.rotateY(Math.PI / 2);
      geo.translate(G.magX0, 0, 0);
      rec.group.add(new THREE.Mesh(geo, mk(col, 0.35, 0.55)));
    };
    arc(90, 0x3b4a6e);
    arc(270, 0x6e3b3b);
  }
  // ---- grampos
  {
    const rec = mk3(3);
    const m = mk(0x9aa6b5, 0.9, 0.3);
    [1, -1].forEach((s) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(56, 12, 0.8), m);
      b.position.set(55, 0, s * 35.3);
      rec.group.add(b);
    });
  }

  // ---- rotor: pacote
  {
    const rec = mk3(5);
    const pitch = 360 / G.slots;
    const sh = new THREE.Shape();
    const P = (r: number, a: number): [number, number] => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
    let first = true;
    for (let i = 0; i < G.slots; i++) {
      const c = i * pitch;
      const a0 = c + G.slotHalf;
      const a1 = c + pitch - G.slotHalf;
      for (let k = 0; k <= 6; k++) {
        const [x, y] = P(G.coreR, a0 + ((a1 - a0) * k) / 6);
        if (first) {
          sh.moveTo(x, y);
          first = false;
        } else sh.lineTo(x, y);
      }
      sh.lineTo(...P(G.slotR, a1));
      sh.lineTo(...P(G.slotR, c + pitch + G.slotHalf));
    }
    sh.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, G.shaftR, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: G.coreX1 - G.coreX0, bevelEnabled: false, curveSegments: 12 });
    geo.rotateY(Math.PI / 2);
    geo.translate(G.coreX0, 0, 0);
    const m = new THREE.Mesh(geo, mk(0x6f7782, 0.75, 0.45));
    rec.spin.add(m);
  }
  // ---- enrolamento
  {
    const rec = mk3(6);
    const m = mk(0xc8742f, 0.85, 0.28);
    [28.5, 81.5].forEach((x) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(24.5, 5.5, 18, 64), m);
      t.rotation.y = Math.PI / 2;
      t.scale.set(1, 1, 3 / 5.5);
      t.position.x = x;
      rec.spin.add(t);
    });
    for (let i = 0; i < G.slots; i++) {
      const piv = new THREE.Group();
      piv.rotation.x = rad(i * 30);
      const b = new THREE.Mesh(new THREE.BoxGeometry(G.coreX1 - G.coreX0 + 0.4, 9, 4), m);
      b.position.set((G.coreX0 + G.coreX1) / 2, 24.5, 0);
      piv.add(b);
      rec.spin.add(piv);
    }
  }
  // ---- comutador
  {
    const rec = mk3(7);
    const core = cylX(8, 8, 9, 27, mk(0x1c1917, 0.1, 0.7), 40);
    rec.spin.add(core);
    const cm = mk(0xd98a3d, 0.9, 0.25);
    for (let i = 0; i < 12; i++) {
      const g = new THREE.CylinderGeometry(G.commR, G.commR, G.commX1 - G.commX0, 4, 1, false, rad(i * 30 + 2), rad(26));
      g.rotateZ(-Math.PI / 2);
      g.translate((G.commX0 + G.commX1) / 2, 0, 0);
      rec.spin.add(new THREE.Mesh(g, cm));
    }
  }
  // ---- rolamento
  {
    const rec = mk3(8);
    const silver = mk(0xe1e6ec, 1, 0.22);
    const shield = mk(0x8b94a0, 0.9, 0.35);
    rec.group.add(ringSolid(9.2, 11, G.bearX0, G.bearX1, silver));
    rec.group.add(ringSolid(6.2, 9.2, G.bearX0, G.bearX0 + 0.5, shield));
    rec.group.add(ringSolid(6.2, 9.2, G.bearX1 - 0.5, G.bearX1, shield));
    rec.spin.add(ringSolid(4, 6.2, G.bearX0, G.bearX1, silver));
    rec.spin.visible = true;
    const cage = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), mk(0xf3f4f6, 1, 0.12));
      const a = (i / 7) * Math.PI * 2;
      s.position.set((G.bearX0 + G.bearX1) / 2, 7.7 * Math.cos(a), 7.7 * Math.sin(a));
      cage.add(s);
    }
    rec.group.add(cage);
    rec.cage = cage;
  }
  // ---- tampa: suportes das escovas
  {
    const rec = recs.get(10)!;
    const m = mk(0xb8bcc4, 0.8, 0.35);
    [1, -1].forEach((s) => {
      const back = new THREE.Mesh(new THREE.BoxGeometry(18, 11, 1.2), m);
      back.position.set(17, 0, s * 25.4);
      rec.group.add(back);
      [1, -1].forEach((t) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.8, 15), m);
        rail.position.set(17, t * 3.1, s * 17);
        rec.group.add(rail);
      });
    });
  }
  // ---- escovas
  {
    const rec = mk3(11);
    const m = mk(0x15171c, 0.1, 0.8);
    const spring = mk(0xcbd5e1, 0.9, 0.3);
    [1, -1].forEach((s) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(G.brX1 - G.brX0, G.brT, G.brR1 - G.brR0), m);
      b.position.set(20, 0, s * 16);
      rec.group.add(b);
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.6, 16), spring);
      sp.rotation.x = Math.PI / 2;
      sp.position.set(20, 0, s * 23.3);
      rec.group.add(sp);
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 8, 8), mk(0xc8742f, 0.8, 0.3));
      wire.position.set(20, 3.2, s * 21);
      rec.group.add(wire);
    });
  }
  // ---- terminais
  {
    const rec = mk3(12);
    const brass = mk(0xd4b155, 0.9, 0.3);
    [
      { y: 17, c: 0xdc2626 },
      { y: -17, c: 0x111827 },
    ].forEach(({ y, c }) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(9, 0.8, 6.3), brass);
      blade.position.set(-4.5, y, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 8.5), mk(c, 0.1, 0.6));
      sleeve.position.set(-2.5, y, 0);
      rec.group.add(blade, sleeve);
    });
  }
  // ---- abas + prisioneiros
  {
    const ears = mk3(13);
    const studs = mk3(14);
    const earMat = mk(0xaab0b8, 0.75, 0.42);
    const studMat = mk(0xd1d5db, 0.9, 0.3);
    const sh = new THREE.Shape();
    sh.moveTo(-G.earHalf, G.earR0);
    sh.lineTo(G.earHalf, G.earR0);
    sh.lineTo(G.earHalf, G.earR1 - G.earHalf);
    sh.absarc(0, G.earR1 - G.earHalf, G.earHalf, 0, Math.PI, false);
    sh.lineTo(-G.earHalf, G.earR0);
    const hole = new THREE.Path();
    hole.absarc(0, G.holeEarR, G.holeEarD / 2, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    for (let k = 0; k < 3; k++) {
      const geo = new THREE.ExtrudeGeometry(sh, { depth: G.earX1 - G.earX0, bevelEnabled: false, curveSegments: 20 });
      geo.rotateY(Math.PI / 2);
      geo.translate(G.earX0, 0, 0);
      const pe = new THREE.Group();
      pe.rotation.x = rad(k * 120);
      pe.add(new THREE.Mesh(geo, earMat));
      ears.group.add(pe);

      const ps = new THREE.Group();
      ps.rotation.x = rad(k * 120);
      const stud = cylX(2.5, 2.5, 90, 106, studMat, 20);
      stud.position.y = G.holeEarR;
      const nutG = new THREE.CylinderGeometry(4.6, 4.6, 4, 6);
      nutG.rotateZ(-Math.PI / 2);
      const nut = new THREE.Mesh(nutG, studMat);
      nut.position.set(100, G.holeEarR, 0);
      ps.add(stud, nut);
      studs.group.add(ps);
    }
  }
  // ---- ventoinha
  const fan = mk3(16);
  {
    const m = mk(0x4a5568, 0.15, 0.5);
    fan.spin.add(cylX(16, 16, 125, 140, m, 40));
    fan.spin.add(cylX(5, 5, 140, 148, mk(0x9ca3af, 0.9, 0.3), 6));
    for (let k = 0; k < 5; k++) {
      const piv = new THREE.Group();
      piv.rotation.x = rad(k * 72);
      const pitch = new THREE.Group();
      pitch.position.set(132.5, 46, 0);
      pitch.rotation.y = 0.5;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(2.4, 60, 26), m);
      pitch.add(blade);
      piv.add(pitch);
      fan.spin.add(piv);
    }
  }

  // ---- tampas de corte (hachuradas)
  const texCache = new Map<MatKind, THREE.Texture>();
  const getMat = (k: MatKind) => {
    if (!texCache.has(k)) texCache.set(k, hatchTexture(k));
    return new THREE.MeshBasicMaterial({ map: texCache.get(k)!, side: THREE.DoubleSide });
  };
  SECTION.forEach((s) => {
    if (s.rebat) return;
    const rec = recs.get(s.id);
    if (!rec) return;
    const addShape = (sh: THREE.Shape) => {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), getMat(s.mat));
      m.position.z = -0.05;
      rec.caps.add(m);
    };
    const signs = s.mirror === false ? [1] : [1, -1];
    signs.forEach((sg) => {
      if (s.shape.k === "rect") {
        const { x0, x1, r0, r1 } = s.shape;
        const sh = new THREE.Shape();
        sh.moveTo(x0, sg * r0);
        sh.lineTo(x1, sg * r0);
        sh.lineTo(x1, sg * r1);
        sh.lineTo(x0, sg * r1);
        sh.closePath();
        addShape(sh);
      } else if (s.shape.k === "ellipse") {
        const { cx, cy, rx, ry } = s.shape;
        const sh = new THREE.Shape();
        sh.absellipse(cx, sg * cy, rx, ry, 0, Math.PI * 2, false, 0);
        addShape(sh);
      }
    });
  });

  // ---- tags de picking + coleta de materiais
  recs.forEach((rec) => {
    const set = new Set<THREE.MeshStandardMaterial>();
    rec.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.userData.pid = rec.id;
        const mt = mesh.material as THREE.MeshStandardMaterial;
        if (mt && (mt as THREE.MeshStandardMaterial).isMeshStandardMaterial) set.add(mt);
      }
    });
    rec.mats = [...set];
  });

  // ---- bancada real (foto): suportes brancos impressos em 3D, luva + eixo de extensão,
  //      mancal auxiliar, cubo e disco de trabalho Ø300 — geometria em BENCH (geometry.ts)
  const stand = new THREE.Group();
  const benchSpin = new THREE.Group(); // tudo que gira com o eixo
  stand.add(benchSpin);
  {
    const B = BENCH;
    const F = -B.axisH; // cota do piso
    const wm = new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: 0.62, metalness: 0 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.32, metalness: 0.9 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.5, metalness: 0.6 });
    // perfil extrudado no plano (z, y) e posicionado entre x0 e x1
    const extrudeX = (sh: THREE.Shape, x0: number, x1: number, mat: THREE.Material) => {
      const g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 48 });
      g.rotateY(Math.PI / 2);
      g.translate(x0, 0, 0);
      const m = new THREE.Mesh(g, mat);
      stand.add(m);
      return m;
    };
    const boxAt = (x0: number, x1: number, y0: number, y1: number, hz: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 2 * hz), mat);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
      stand.add(m);
      return m;
    };
    const cyl = (r: number, x0: number, x1: number, mat: THREE.Material, seg = 48) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, seg), mat);
      m.rotation.z = Math.PI / 2;
      m.position.x = (x0 + x1) / 2;
      return m;
    };

    // (17) berço do motor — perfil afunilado com sela para a carcaça Ø75
    {
      const c = B.cradle;
      const sh = new THREE.Shape();
      const rs = G.canRo + 0.7;
      const top = 10;
      const ax = Math.sqrt(rs * rs - top * top);
      sh.moveTo(-c.footHalf, F);
      sh.lineTo(c.footHalf, F);
      sh.lineTo(c.footHalf, F + 12);
      sh.lineTo(c.topHalf, -45);
      sh.lineTo(c.topHalf, top);
      sh.lineTo(ax, top);
      sh.absarc(0, 0, rs, Math.atan2(top, ax), Math.PI - Math.atan2(top, ax), true);
      sh.lineTo(-c.topHalf, top);
      sh.lineTo(-c.topHalf, -45);
      sh.lineTo(-c.footHalf, F + 12);
      sh.closePath();
      const hole = new THREE.Path();
      hole.absarc(0, -95, 9, 0, Math.PI * 2, true); // alívio de material
      sh.holes.push(hole);
      extrudeX(sh, c.x0, c.x1, wm);
      boxAt(c.x0 - 12, c.x1 + 6, F, F + 8, c.footHalf + 4, wm); // sapata
      [-1, 1].forEach((s) => {
        const b = cyl(4.2, 0, 2, dark, 16);
        b.rotation.set(0, 0, 0);
        b.position.set(c.x0 - 5, F + 9, s * (c.footHalf - 4));
        stand.add(b);
      });
    }
    // (18) mancal auxiliar — torre com rolamento 608 para o eixo de extensão
    {
      const t = B.tower;
      const sh = new THREE.Shape();
      sh.moveTo(-t.footHalf, F);
      sh.lineTo(t.footHalf, F);
      sh.lineTo(t.half, F + 30);
      sh.lineTo(t.half, 0);
      sh.absarc(0, 0, t.half, 0, Math.PI, false);
      sh.lineTo(-t.half, F + 30);
      sh.closePath();
      const h = new THREE.Path();
      h.absarc(0, 0, 11, 0, Math.PI * 2, true);
      sh.holes.push(h);
      extrudeX(sh, t.x0, t.x1, wm);
      boxAt(t.x0 - 8, t.x1 + 8, F, F + 7, t.footHalf + 2, wm);
      // rolamento (anel externo fixo + anel interno girante)
      const outer = cyl(11, t.x0 + 9, t.x1 - 9, steel);
      stand.add(outer);
      const inner = cyl(6.2, t.x0 + 8.5, t.x1 - 8.5, steel);
      benchSpin.add(inner);
    }
    // (23) anteparo do disco
    {
      const g = B.guard;
      const sh = new THREE.Shape();
      sh.moveTo(-g.half, F);
      sh.lineTo(g.half, F);
      sh.lineTo(g.half, g.top - 20);
      sh.quadraticCurveTo(g.half, g.top, g.half - 20, g.top);
      sh.lineTo(-g.half + 20, g.top);
      sh.quadraticCurveTo(-g.half, g.top, -g.half, g.top - 20);
      sh.closePath();
      extrudeX(sh, g.x0, g.x1, wm);
      boxAt(g.x0 - 4, g.x1 + 18, F, F + 7, g.half, wm);
    }
    // (19) luva de acoplamento rígida + parafusos sem cabeça
    {
      const c = B.coupling;
      benchSpin.add(cyl(c.r, c.x0, c.x1, steel));
      [c.x0 + 6, c.x1 - 6].forEach((x) => {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 3, 12), dark);
        s.position.set(x, c.r + 0.6, 0);
        benchSpin.add(s);
      });
    }
    // (20) eixo de extensão Ø8
    benchSpin.add(cyl(G.shaftR, B.ext.x0, B.ext.x1, steel, 24));
    // (21) cubo do disco (PLA branco) com flange e 4 parafusos
    {
      const h = B.hub;
      benchSpin.add(cyl(h.r, h.x0, h.x1, wm));
      benchSpin.add(cyl(h.flangeR, h.x1 - h.flangeT, h.x1, wm));
    }
    // (22) disco de trabalho Ø300 (MDF) — marcas para tornar a rotação visível
    {
      const d = B.disc;
      const mdf = new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.85, metalness: 0 });
      benchSpin.add(cyl(d.r, d.x0, d.x1, mdf, 96));
      const mark = new THREE.MeshStandardMaterial({ color: 0xd9b48a, roughness: 0.8 });
      [0, Math.PI].forEach((a) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10, d.r * 0.55), mark);
        m.position.set(d.x1 + 0.3, Math.sin(a) * d.r * 0.6, Math.cos(a) * d.r * 0.6);
        benchSpin.add(m);
      });
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        const b = cyl(3.2, d.x1, d.x1 + 3, dark, 12);
        b.position.y = Math.sin(a) * 30;
        b.position.z = Math.cos(a) * 30;
        benchSpin.add(b);
      }
      benchSpin.add(cyl(7, d.x1, d.x1 + 5, steel, 6)); // porca M8
    }
  }

  return { root, recs, stand, benchSpin };
}

export default function Motor3D(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;

    const camera = new THREE.PerspectiveCamera(32, 1, 1, 6000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 2200;
    controls.minDistance = 60;

    const dl = new THREE.DirectionalLight(0xffffff, 1.6);
    dl.position.set(200, 300, 250);
    scene.add(dl);
    scene.add(new THREE.AmbientLight(0xb4aea4, 0.35));

    const { root, recs, stand, benchSpin } = buildMotor();
    scene.add(root);
    scene.add(stand);

    // piso + sombra
    const grid = new THREE.GridHelper(1600, 32, 0x30353c, 0x1c1f23);
    grid.position.y = -68.5;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.55;
    scene.add(grid);
    const sc = document.createElement("canvas");
    sc.width = sc.height = 128;
    const sg = sc.getContext("2d")!;
    const grad = sg.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    sg.fillStyle = grad;
    sg.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -68.3;
    scene.add(shadow);

    const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

    // câmera inicial
    const target0 = new THREE.Vector3(75, 0, 0);
    controls.target.copy(target0);
    camera.position.copy(target0).add(new THREE.Vector3(0.75, 0.42, 0.95).normalize().multiplyScalar(430));

    // enquadramento: e = explosão (0..1), b = bancada visível (0..1)
    const distFor = (e: number, b = 0) => 430 + 520 * e + 430 * b;
    const txFor = (e: number, b = 0) => 75 - 115 * e + 70 * b;
    const tyFor = (b: number) => -55 * b;
    const floorFor = (b: number) => -68.5 + (-BENCH.axisH - 0.5 + 68.5) * b;
    let curE = 0;
    let curB = 0;
    let lastMode: ViewMode | "" = "";
    let lastCmd = -1;
    let goal: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;

    const resize = () => {
      const w = el.clientWidth || 800;
      const h = el.clientHeight || 500;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // picking
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pick = (ev: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const list: THREE.Object3D[] = [];
      root.traverseVisible((o) => {
        if ((o as THREE.Mesh).isMesh && o.userData.pid) list.push(o);
      });
      if (propsRef.current.mode === "section") {
        // ignora o que está recortado
        const hit = ray.intersectObjects(list, false).find((h) => -h.point.z >= -0.01);
        return hit ? (hit.object.userData.pid as number) : null;
      }
      const hits = ray.intersectObjects(list, false);
      return hits.length ? (hits[0].object.userData.pid as number) : null;
    };
    let down: { x: number; y: number } | null = null;
    let hoverId: number | null = null;
    let pending = false;
    const onMove = (ev: PointerEvent) => {
      if (tip.current) tip.current.style.transform = `translate(${ev.clientX - el.getBoundingClientRect().left + 14}px, ${ev.clientY - el.getBoundingClientRect().top + 14}px)`;
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        const id = pick(ev);
        if (id !== hoverId) {
          hoverId = id;
          setHover(id);
          renderer.domElement.style.cursor = id ? "pointer" : "grab";
        }
      });
    };
    const onDown = (ev: PointerEvent) => (down = { x: ev.clientX, y: ev.clientY });
    const onUp = (ev: PointerEvent) => {
      if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) < 4) {
        const id = pick(ev);
        propsRef.current.onSelect(id === propsRef.current.selected ? null : id);
      }
      down = null;
    };
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointerleave", () => {
      hoverId = null;
      setHover(null);
    });

    const dirFor = (v: CameraCmd["view"]) => {
      switch (v) {
        case "side": return new THREE.Vector3(0, 0, 1);
        case "front": return new THREE.Vector3(1, 0.001, 0);
        case "rear": return new THREE.Vector3(-1, 0.001, 0);
        case "top": return new THREE.Vector3(0.001, 1, 0.001);
        case "sec": return new THREE.Vector3(0.45, 0.35, 1);
        default: return new THREE.Vector3(0.75, 0.42, 0.95);
      }
    };

    let lastT = performance.now();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowT = performance.now();
      const dt = Math.min(0.05, (nowT - lastT) / 1000);
      lastT = nowT;
      const p = propsRef.current;

      // modo
      if (p.mode !== lastMode) {
        lastMode = p.mode;
        const sec = p.mode === "section";
        renderer.clippingPlanes = sec ? [plane] : [];
        recs.forEach((r) => (r.caps.visible = sec));
        recs.forEach((r) => {
          const xr = p.mode === "xray" && (r.id === 1 || r.id === 10 || r.id === 13);
          r.mats.forEach((m) => {
            m.transparent = xr;
            m.opacity = xr ? 0.14 : 1;
            m.depthWrite = !xr;
            m.needsUpdate = true;
          });
        });
        if (sec) {
          const d = dirFor("sec").normalize();
          goal = { from: camera.position.clone().sub(controls.target).normalize(), to: d, t: 0 };
        }
      }
      // comandos de câmera
      if (p.cameraCmd.n !== lastCmd) {
        lastCmd = p.cameraCmd.n;
        goal = { from: camera.position.clone().sub(controls.target).normalize(), to: dirFor(p.cameraCmd.view).normalize(), t: 0 };
      }

      // explosão
      const eT = p.mode === "section" ? 0 : p.explode;
      const bT = p.showStand && p.mode !== "section" && eT < 0.03 ? 1 : 0;
      const prevE = curE;
      const prevB = curB;
      curE += (eT - curE) * Math.min(1, dt * 6);
      curB += (bT - curB) * Math.min(1, dt * 5);
      if (Math.abs(curE - prevE) > 1e-6 || Math.abs(curB - prevB) > 1e-6) {
        const off = camera.position.clone().sub(controls.target);
        off.multiplyScalar(distFor(curE, curB) / distFor(prevE, prevB));
        controls.target.x = txFor(curE, curB);
        controls.target.y = tyFor(curB);
        camera.position.copy(controls.target).add(off);
      }
      recs.forEach((r) => {
        r.group.position.x = r.offset * curE;
        r.group.visible = r.id === 16 ? p.showFan && p.mode !== "section" : true;
      });
      stand.visible = p.showStand && p.mode !== "section" && curE < 0.03;
      const fy = floorFor(curB);
      grid.position.y = fy;
      shadow.position.y = fy + 0.2;
      shadow.scale.set(260 + 700 * curE + 260 * curB, 160 + 120 * curB, 1);
      shadow.position.x = txFor(curE, curB) + 5;

      // animação de câmera
      if (goal) {
        goal.t = Math.min(1, goal.t + dt / 0.7);
        const k = goal.t * goal.t * (3 - 2 * goal.t);
        const dist = camera.position.distanceTo(controls.target);
        const d = goal.from.clone().lerp(goal.to, k).normalize();
        camera.position.copy(controls.target).add(d.multiplyScalar(dist));
        if (goal.t >= 1) goal = null;
      }

      // rotor
      controls.autoRotate = Boolean(p.autoRotate);
      controls.autoRotateSpeed = 0.8;
      const ang = p.angleRef.current;
      recs.forEach((r) => {
        if (ROTATING.has(r.id)) r.spin.rotation.x = ang;
      });
      benchSpin.rotation.x = ang;
      const br = recs.get(8)!;
      br.spin.rotation.x = ang;
      if (br.cage) br.cage.rotation.x = ang * 0.4;

      // destaque / calor
      const heat = Math.min(1, Math.max(0, p.heatRef.current));
      recs.forEach((r) => {
        const sel = p.selected === r.id;
        const hov = hoverId === r.id;
        r.mats.forEach((m) => {
          if (sel) {
            m.emissive.setRGB(0.05, 0.55, 0.7);
            m.emissiveIntensity = 0.55 + 0.25 * Math.sin(performance.now() / 250);
          } else if (hov) {
            m.emissive.setRGB(0.05, 0.4, 0.5);
            m.emissiveIntensity = 0.4;
          } else if (r.id === 6) {
            m.emissive.setRGB(1, 0.2, 0.02);
            m.emissiveIntensity = heat * 0.7;
          } else {
            m.emissiveIntensity = 0;
          }
        });
      });

      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  const part = hover ? PARTS.find((p) => p.id === hover) : null;
  return (
    <div ref={host} className="absolute inset-0 cursor-grab">
      <div ref={tip} className="pointer-events-none absolute left-0 top-0 z-20">
        {part && (
          <div className="rounded-md border border-amber-400/40 bg-slate-950/90 px-2.5 py-1.5 text-xs shadow-lg backdrop-blur">
            <div className="font-semibold text-amber-300">
              {part.id} · {part.name}
            </div>
            <div className="text-slate-400">{part.spec}</div>
          </div>
        )}
      </div>
    </div>
  );
}
