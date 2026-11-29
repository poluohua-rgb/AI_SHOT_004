// Props, items and UI sprites of the orange desert world (90.5 – 126 s).
import * as THREE from 'three';
import { bake, ball, box, cone, cyl, group, instances, pyramid, rock, roof } from '../core/build.js';
import { canvasTex } from '../core/sprites.js';
import { clamp, easeOutBack, hash, rng, seg, TAU } from '../core/util.js';
import { king } from './chars.js';

const WOOD = 0xb9824f;
const WOOD_D = 0x8f5c35;
const WOOD_L = 0xd9ab78;
const PLANK = 0xe0b98a;
const CREAM = 0xf3e7d2;
const STONE = 0xb9bec4;
const STONE_D = 0x8f969e;
const ROOF_BLUE = 0x2a63dc;
const ROOF_BLUE_D = 0x1f4fb8;
const GOLD = 0xf6c22a;

function crown(color, s = 1) {
  const g = group(box(0.5 * s, 0.16 * s, 0.05, color, { y: -0.06 * s, outline: false }));
  for (const x of [-0.19, 0, 0.19]) g.add(box(0.12 * s, 0.2 * s, 0.05, color, { x: x * s, y: 0.1 * s, outline: false }));
  return g;
}

function plankRoofSide(w, len, color, dark) {
  const g = new THREE.Group();
  const n = Math.max(3, Math.round(len / 0.34));
  for (let i = 0; i < n; i++) {
    const z = (i - (n - 1) / 2) * (len / n);
    g.add(box(w, 0.07, len / n - 0.02, i % 2 ? color : dark, { z, y: (i % 2) * 0.012, k: 0.02 }));
  }
  return g;
}

/**
 * Stilt hut with crown emblem (the king's hall, levels 1–2). Front faces +Z. o.blue → blue plank roofs (level 2).
 * ≈2.3 wide, ≈4 tall plus mast: stilts, lower room with four skirt roofs, upper room under a steep gable.
 */
export function stiltHut(o = {}) {
  const rc = o.blue ? ROOF_BLUE : 0xb5804c;
  const rd = o.blue ? ROOF_BLUE_D : 0x9c6a3c;
  const g = new THREE.Group();
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    g.add(box(0.14, 1.2, 0.14, WOOD_D, { x: sx * 0.66, y: 0.6, z: sz * 0.66 }));
  }
  g.add(box(0.08, 0.08, 1.6, WOOD_D, { x: -0.66, y: 0.6, rx: 0.65 }));
  g.add(box(0.08, 0.08, 1.6, WOOD_D, { x: 0.66, y: 0.6, rx: -0.65 }));
  g.add(box(1.6, 0.08, 0.08, WOOD_D, { z: 0.66, y: 0.6, rz: 0.65 }));
  g.add(box(1.75, 0.12, 1.75, WOOD, { y: 1.22 }));
  g.add(box(1.3, 0.95, 1.3, CREAM, { y: 1.75 }));
  g.add(box(0.3, 0.42, 0.05, 0x6d8fb3, { x: -0.3, y: 1.8, z: 0.66, outline: false }));
  g.add(box(0.3, 0.6, 0.05, WOOD_D, { x: 0.28, y: 1.6, z: 0.66, outline: false }));
  for (const [x, z, ry] of [
    [0, 0.93, 0],
    [0, -0.93, Math.PI],
    [0.93, 0, Math.PI / 2],
    [-0.93, 0, -Math.PI / 2],
  ]) {
    const sk = plankRoofSide(0.62, 1.8, rc, rd);
    sk.rotation.y = Math.PI / 2;
    const p = group(sk);
    p.rotation.x = 0.6;
    const q = group(p);
    q.position.set(x, 2.1, z);
    q.rotation.y = ry;
    g.add(q);
  }
  g.add(box(1.12, 1.0, 1.12, CREAM, { y: 2.72 }));
  const em = crown(GOLD, 0.85);
  em.position.set(0, 2.78, 0.58);
  g.add(em);
  const run = 0.72;
  const rise = 0.86;
  const slope = Math.atan2(rise, run);
  const wd = Math.hypot(run, rise) + 0.12;
  for (const sx of [-1, 1]) {
    const sl = plankRoofSide(wd, 1.75, rc, rd);
    const p = group(sl);
    p.rotation.z = -sx * slope;
    p.position.set(sx * (run / 2 + 0.03), 3.2 + rise / 2, 0);
    g.add(p);
  }
  g.add(box(0.12, 0.12, 1.9, WOOD_D, { y: 3.2 + rise + 0.05 }));
  g.add(extrudeTri(1.2, rise - 0.05, 0.06, CREAM, 0, 3.2, 0.5));
  g.add(extrudeTri(1.2, rise - 0.05, 0.06, CREAM, 0, 3.2, -0.56));
  g.add(cyl(0.035, 0.035, 1.5, WOOD_D, { x: -0.2, y: 4.5, z: -0.2, seg: 6 }));
  g.add(box(0.6, 0.2, 0.03, 0x7fd0f5, { x: 0.12, y: 5.1, z: -0.2, rz: 0.25 }));
  g.add(cyl(0.03, 0.03, 0.8, WOOD_D, { x: -0.95, y: 0.4, z: 0.9, seg: 5 }));
  g.add(cyl(0.2, 0.15, 0.2, 0x2e3340, { x: -0.95, y: 0.86, z: 0.9, seg: 8 }));
  for (let i = 0; i < 5; i++) g.add(box(0.1, 0.9, 0.1, i % 2 ? 0x8a4f32 : 0x9c5c3a, { x: 1.05, y: 0.5, z: -0.3 + i * 0.14, rz: 0.12 }));
  const m = bake(g);
  m.scale.setScalar(o.scale ?? 1);
  return m;
}

function extrudeTri(w, h, d, color, x, y, z) {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, 0);
  sh.lineTo(w / 2, 0);
  sh.lineTo(0, h);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
  geo.translate(x, y, z);
  const c = new THREE.Color(color);
  const col = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
  m.userData.outline = false;
  return m;
}

/**
 * Stone keep the hut is rebuilt into. stage 0 = low stone shell, 1 = walls + tower block + porch,
 * 2 = with tall blue shingle roof (o.gold → golden crown). Front faces +Z. ≈3.2 wide.
 */
export function keepStage(stage = 2, o = {}) {
  const g = new THREE.Group();
  const TRIM = 0xe2a24c;
  g.add(box(3.2, 0.3, 2.9, STONE_D, { y: 0.15 }));
  g.add(box(2.9, 1.2, 2.6, 0xeadfc9, { y: 0.85 }));
  g.add(box(2.4, 0.06, 2.1, 0xc08a5c, { y: 1.47, outline: false }));
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    g.add(box(0.5, 1.55, 0.5, STONE, { x: sx * 1.3, y: 0.82, z: sz * 1.15 }));
  }
  g.add(box(0.62, 0.86, 0.1, 0x4a3426, { y: 0.66, z: 1.3 }));
  g.add(cyl(0.31, 0.31, 0.1, 0x4a3426, { y: 1.06, z: 1.3, rx: Math.PI / 2, seg: 10, outline: false }));
  // side stairs
  for (let i = 0; i < 4; i++) g.add(box(0.7, 0.14, 0.34, PLANK, { x: 1.85, y: 0.2 + i * 0.3, z: 0.9 - i * 0.36, k: 0.02 }));
  if (stage >= 1) {
    g.add(box(1.75, 1.75, 1.75, 0xf4f0e6, { y: 2.35 }));
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      g.add(box(0.18, 1.85, 0.18, TRIM, { x: sx * 0.88, y: 2.35, z: sz * 0.88 }));
    }
    g.add(box(2.0, 0.16, 2.0, TRIM, { y: 3.26 }));
    g.add(box(2.0, 0.14, 2.0, TRIM, { y: 1.5 }));
    const em = crown(o.gold ? GOLD : 0x9aa3ad, 1.5);
    em.position.set(0, 2.5, 0.9);
    g.add(em);
    // porch
    for (const sx of [-1, 1]) g.add(box(0.14, 1.1, 0.14, TRIM, { x: sx * 0.55, y: 0.6, z: 1.85 }));
    const pr = roof(1.5, 0.6, 0.9, ROOF_BLUE, { y: 1.15, z: 1.6 });
    g.add(pr);
    // ladder
    g.add(box(0.06, 1.5, 0.06, WOOD_L, { x: 1.15, y: 0.8, z: 1.5, rx: -0.2 }));
    g.add(box(0.06, 1.5, 0.06, WOOD_L, { x: 1.5, y: 0.8, z: 1.5, rx: -0.2 }));
    for (let i = 0; i < 4; i++) g.add(box(0.4, 0.05, 0.05, WOOD_L, { x: 1.32, y: 0.3 + i * 0.33, z: 1.6 - i * 0.07, outline: false }));
    g.add(cyl(0.22, 0.22, 0.1, 0x3a3f4a, { x: 1.02, y: 2.0, z: 0.4, rz: Math.PI / 2, seg: 10 }));
  }
  if (stage >= 2) {
    const r = pyramid(2.3, 2.1, 2.3, ROOF_BLUE, { y: 3.3 });
    g.add(r);
    for (let i = 0; i < 4; i++) {
      const w = 2.1 - i * 0.48;
      g.add(pyramid(w + 0.22, 0.12, w + 0.22, ROOF_BLUE_D, { y: 3.42 + i * 0.44, outline: false }));
    }
    g.add(box(0.26, 0.26, 0.26, 0xf0d9a0, { y: 5.42 }));
    g.add(cyl(0.03, 0.03, 0.7, WOOD_D, { y: 5.87, seg: 5 }));
    g.add(box(0.3, 0.18, 0.03, 0x7fd0f5, { x: 0.17, y: 6.12 }));
  }
  return bake(g);
}

/** Starving villager slumped on the ground (round head, hunched body). o: { hair, shirt } */
export function slumped(o = {}) {
  const g = new THREE.Group();
  g.add(ball(0.3, o.shirt ?? 0x8c7b6c, { y: 0.27, z: -0.06, sx: 1.05, sy: 0.82, seg: 8 }));
  g.add(ball(0.27, 0xf0c8a0, { y: 0.52, z: 0.2, seg: 10 }));
  g.add(ball(0.285, o.hair ?? 0x6b4a2e, { y: 0.59, z: 0.14, sy: 0.82, seg: 10, outline: false }));
  for (const sx of [-1, 1]) {
    g.add(box(0.12, 0.1, 0.32, 0x5a4a3e, { x: sx * 0.15, y: 0.06, z: 0.3 }));
    g.add(box(0.1, 0.1, 0.3, 0xf0c8a0, { x: sx * 0.3, y: 0.14, z: 0.12, ry: sx * 0.5 }));
  }
  return bake(g);
}

/** Sheep pen: stone trough yard (4.1 × 3.1), blue plank shed over the left half, water trough along the front. */
export function penShed() {
  const g = new THREE.Group();
  const W = 4.1;
  const D = 3.1;
  g.add(box(W, 0.05, D, 0xd9a25f, { y: 0.03, outline: false, cast: false }));
  g.add(box(W, 0.42, 0.3, STONE, { y: 0.21, z: -D / 2 + 0.15 }));
  g.add(box(W, 0.42, 0.3, STONE, { y: 0.21, z: D / 2 - 0.15 }));
  g.add(box(0.3, 0.42, D, STONE, { y: 0.21, x: -W / 2 + 0.15 }));
  g.add(box(0.3, 0.42, D, STONE, { y: 0.21, x: W / 2 - 0.15 }));
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    g.add(box(0.42, 0.52, 0.42, STONE_D, { x: (sx * (W - 0.4)) / 2, y: 0.26, z: (sz * (D - 0.4)) / 2 }));
  }
  g.add(box(W - 1.0, 0.36, 0.2, STONE, { y: 0.18, z: D / 2 - 0.85, x: 0.3 }));
  g.add(box(W - 1.1, 0.06, 0.46, 0x8fdaf2, { y: 0.3, z: D / 2 - 0.52, x: 0.3, outline: false, cast: false }));
  // hay
  const r = rng(5);
  for (let i = 0; i < 14; i++) {
    g.add(cone(0.1 + r() * 0.08, 0.3 + r() * 0.2, i % 2 ? 0xd9b04a : 0xc9963c, { x: 0.4 + r() * 2.2, y: 0.18, z: -1.1 + r() * 2.6, seg: 4, outline: false, rz: (r() - 0.5) * 0.8 }));
  }
  // shed
  for (const [x, z] of [
    [-1.85, -1.3],
    [-1.85, 1.3],
    [-0.1, -1.3],
    [-0.1, 1.3],
  ]) {
    g.add(box(0.14, 1.2, 0.14, WOOD_D, { x, y: 0.8, z }));
  }
  const slope = 0.42;
  for (const sx of [-1, 1]) {
    const s = plankRoofSide(1.2, 3.2, ROOF_BLUE, ROOF_BLUE_D);
    const p = group(s);
    p.rotation.z = -sx * slope;
    p.position.set(-0.98 + sx * 0.54, 1.55, 0);
    g.add(p);
  }
  g.add(box(0.12, 0.12, 3.4, WOOD, { x: -0.98, y: 1.8 }));
  g.add(box(2.3, 0.1, 0.1, WOOD, { x: -0.98, y: 1.36, z: 1.5 }));
  g.add(box(2.3, 0.1, 0.1, WOOD, { x: -0.98, y: 1.36, z: -1.5 }));
  return bake(g);
}

/** The white woolly sheep packed inside the pen (one baked blob group). */
export function penSheep() {
  const g = new THREE.Group();
  for (const [x, z, s] of [
    [0.0, -0.5, 1],
    [0.75, -0.15, 1.05],
    [1.45, 0.25, 0.95],
    [0.35, 0.3, 0.9],
  ]) {
    g.add(ball(0.5 * s, 0xf6f4ee, { x, y: 0.55, z, sy: 0.85, seg: 10 }));
    g.add(ball(0.3 * s, 0xf6f4ee, { x: x + 0.25, y: 0.75, z: z + 0.2, seg: 8, outline: false }));
    g.add(ball(0.28 * s, 0xf6f4ee, { x: x - 0.28, y: 0.7, z: z - 0.1, seg: 8, outline: false }));
  }
  return bake(g);
}

/**
 * Sawmill: timber table with a big circular saw blade (spins: m.blade.rotation.z), machine block underneath.
 * Long axis = local X, blade in the XY plane. m.roofPart (blue lean-to + conveyor mouth) is shown after the upgrade.
 */
export function sawmill() {
  const g = new THREE.Group();
  const t = new THREE.Group();
  t.add(box(3.2, 0.16, 1.1, 0xcf9a52, { y: 0.95, z: -0.15 }));
  t.add(box(3.2, 0.1, 0.16, 0xe2b26a, { y: 1.02, z: 0.33, outline: false }));
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    t.add(box(0.18, 0.9, 0.18, WOOD_D, { x: sx * 1.4, y: 0.45, z: -0.15 + sz * 0.42 }));
  }
  t.add(box(2.9, 0.1, 0.1, WOOD_D, { y: 0.35, z: 0.27 }));
  t.add(box(0.1, 0.1, 0.9, WOOD_D, { x: -1.4, y: 0.35, z: -0.15 }));
  t.add(box(0.1, 0.1, 0.9, WOOD_D, { x: 1.4, y: 0.35, z: -0.15 }));
  t.add(box(0.8, 0.6, 0.5, 0x3a3d47, { x: -0.55, y: 0.5, z: 0.1 }));
  t.add(box(0.16, 1.3, 0.16, WOOD_D, { x: -1.5, y: 0.65, z: 0.55 }));
  t.add(box(0.16, 1.3, 0.16, WOOD_D, { x: 0.45, y: 0.65, z: 0.55 }));
  g.add(bake(t));
  const b = new THREE.Group();
  b.add(cyl(1.3, 1.3, 0.08, 0x4b4e59, { rx: Math.PI / 2, seg: 20 }));
  b.add(cyl(0.3, 0.3, 0.16, 0xaab0ba, { rx: Math.PI / 2, seg: 10 }));
  b.add(cyl(0.1, 0.1, 0.24, 0x5b606b, { rx: Math.PI / 2, seg: 8 }));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.add(box(0.5, 0.3, 0.07, 0xd5d9df, { x: Math.cos(a) * 1.4, y: Math.sin(a) * 1.4, rz: a + 0.75, k: 0.02 }));
  }
  const blade = bake(b);
  blade.position.set(-0.5, 1.32, 0.62);
  g.add(blade);
  g.blade = blade;
  const r = new THREE.Group();
  for (const [x, z] of [
    [0.2, -0.95],
    [1.75, -0.95],
  ]) {
    r.add(box(0.14, 1.35, 0.14, WOOD_D, { x, y: 0.68, z }));
  }
  const s = plankRoofSide(1.45, 1.8, ROOF_BLUE, ROOF_BLUE_D);
  s.rotation.y = Math.PI / 2;
  const sp = group(s);
  sp.rotation.x = 0.42;
  sp.position.set(0.98, 1.14, -0.3);
  r.add(sp);
  r.add(box(2.1, 0.16, 0.22, 0xcf9a52, { x: 0.98, y: 1.48, z: -0.98 }));
  const roofPart = bake(r);
  g.add(roofPart);
  g.roofPart = roofPart;
  return g;
}

/** Dead desert tree: bare tapered trunk with a few broken branch stubs. h ≈ 3. */
export function deadTree(h = 3, seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  const C = 0xa9744f;
  g.add(cyl(0.05, 0.27, h, C, { y: h / 2, seg: 6, rz: (r() - 0.5) * 0.12, rx: (r() - 0.5) * 0.12 }));
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU;
    const y = 0.25 + r() * h * 0.55;
    const len = 0.35 + r() * 0.4;
    const br = cyl(0.025, 0.06, len, i % 2 ? C : 0x96643f, { seg: 5, outline: i < 3 });
    br.position.set(Math.cos(a) * len * 0.42, y + len * 0.2, Math.sin(a) * len * 0.42);
    br.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
    g.add(br);
  }
  for (let i = 0; i < 3; i++) {
    const a = r() * TAU;
    g.add(box(0.5, 0.07, 0.09, 0x96643f, { x: Math.cos(a) * 0.3, y: 0.06, z: Math.sin(a) * 0.3, ry: -a, outline: false }));
  }
  return bake(g);
}

/** Small wooden mine shack that stands against the gold rocks. */
export function mineShack() {
  const g = new THREE.Group();
  g.add(box(1.5, 1.2, 1.3, 0x9a6a44, { y: 0.6 }));
  g.add(box(0.5, 0.8, 0.06, 0x2a1d18, { y: 0.42, z: 0.66, outline: false }));
  g.add(box(1.9, 0.12, 1.7, 0xb9824f, { y: 1.3, rz: 0.12 }));
  g.add(box(1.9, 0.08, 0.2, 0x8f5c35, { y: 1.4, z: 0.6, rz: 0.12, outline: false }));
  return bake(g);
}

/** Mine shed beside the gold: timber frame, dark doorway, slanted plank roof in the owner's colour. */
export function mineCart(color = 0xd9392b) {
  const g = new THREE.Group();
  const dark = new THREE.Color(color).multiplyScalar(0.82).getHex();
  g.add(box(1.45, 1.05, 1.15, 0x7d5539, { y: 0.52 }));
  g.add(box(0.72, 0.78, 0.06, 0x231711, { y: 0.4, z: 0.59, outline: false }));
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    g.add(box(0.14, sz > 0 ? 1.15 : 1.75, 0.14, WOOD_D, { x: sx * 0.76, y: sz > 0 ? 0.57 : 0.87, z: sz * 0.62 }));
  }
  for (let i = 0; i < 6; i++) g.add(box(0.3, 0.08, 1.7, i % 2 ? color : dark, { x: -0.75 + i * 0.3, y: 1.45, rx: 0.4, k: 0.02 }));
  g.add(box(1.95, 0.1, 0.12, WOOD_L, { y: 1.19, z: 0.8, k: 0.02 }));
  g.add(box(1.95, 0.1, 0.12, WOOD_L, { y: 1.82, z: -0.76, k: 0.02 }));
  return bake(g);
}

/** Gold ore heap with dark boulders at its foot (≈3.6 wide, 2 tall). */
export function goldHeap(seed = 3) {
  const r = rng(seed);
  const g = new THREE.Group();
  const cols = [0xf09a0a, 0xfbb41a, 0xe58c06, 0xffc233];
  const lumps = [
    [0, 0.9, -0.25, 0.92],
    [-0.9, 0.58, 0.35, 0.7],
    [0.8, 0.58, 0.5, 0.68],
    [0.0, 0.48, 0.95, 0.62],
    [1.2, 0.5, -0.5, 0.58],
    [-0.75, 0.55, -0.75, 0.6],
    [-0.3, 1.3, 0.25, 0.48],
    [0.55, 1.22, -0.05, 0.46],
    [-1.4, 0.36, -0.15, 0.4],
    [0.7, 0.34, 1.15, 0.38],
  ];
  lumps.forEach(([x, y, z, s], i) => g.add(rock(s, cols[i % 4], { x, y, z, seed: 3 + i * 7, jitter: 0.4 })));
  for (let i = 0; i < 5; i++) {
    const a = 2.2 + r() * 2.2;
    g.add(rock(0.3 + r() * 0.25, i % 2 ? 0x6f7480 : 0x5b606b, { x: Math.cos(a) * (1.6 + r() * 0.5), y: 0.2, z: -Math.sin(a) * 0.9 + 0.4, seed: 20 + i }));
  }
  g.add(rock(0.4, 0x5b606b, { x: 1.5, y: 0.25, z: -1.0, seed: 31 }));
  return bake(g, { flat: true });
}

/** Rail / conveyor track along a polyline: grey bed, timber edges, sleepers. */
export function railTrack(pts, o = {}) {
  const w = o.w ?? 0.42;
  const g = new THREE.Group();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    const sgm = group(
      box(w, 0.08, len + 0.02, 0x8f97ad, { y: 0.05, outline: false, cast: false }),
      box(0.08, 0.14, len + 0.02, 0xc79a66, { x: -w / 2 - 0.03, y: 0.07, k: 0.02 }),
      box(0.08, 0.14, len + 0.02, 0xc79a66, { x: w / 2 + 0.03, y: 0.07, k: 0.02 }),
    );
    const n = Math.max(1, Math.round(len / 0.55));
    for (let k = 0; k < n; k++) sgm.add(box(w, 0.03, 0.12, 0x6f7791, { y: 0.1, z: (k + 0.5 - n / 2) * (len / n), outline: false, cast: false }));
    sgm.position.set(mx, 0, mz);
    sgm.rotation.y = ry;
    g.add(sgm);
  }
  return bake(g, { cast: false });
}

/** Tall carried stack. kind: 'meat' | 'plank'. Scale .scale.y to shrink it. */
export function tallStack(kind = 'meat', n = 26) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    if (kind === 'meat') {
      const top = i === n - 1;
      g.add(box(0.46, 0.1, 0.38, top ? 0xe07a72 : i % 2 ? 0xf9e3de : 0xf2b9b1, { y: 0.05 + i * 0.1, ry: (hash(i, 3) - 0.5) * 0.25, k: 0.018 }));
      if (top) g.add(box(0.3, 0.03, 0.22, 0xf7e3de, { y: 0.115 + i * 0.1, outline: false }));
    } else {
      g.add(box(0.62, 0.11, 0.26, i % 2 ? 0xd3a877 : 0xe6c69d, { y: 0.055 + i * 0.11, ry: (hash(i, 4) - 0.5) * 0.12, k: 0.018 }));
    }
  }
  return bake(g);
}

/** One plank lying on the conveyor / a log / a gold nugget, as instancable baked meshes. */
export function plankItem() {
  return bake(group(box(0.2, 0.09, 0.8, PLANK, { y: 0.16, k: 0.02 })));
}
export function nuggetItem() {
  return bake(group(rock(0.2, 0xffcc2e, { y: 0.24, seed: 3, squash: 0.8 })), { flat: true });
}

/** Grey petrified silhouette left behind by the dead enemy rider. */
export function ghostRider() {
  const k = king({});
  k.pose({});
  k.updateMatrixWorld(true);
  const m = bake(k, { outline: false });
  const col = m.geometry.attributes.color;
  for (let i = 0; i < col.count; i++) {
    const v = 0.5 + ((col.getX(i) + col.getY(i) + col.getZ(i)) / 3) * 0.14;
    col.setXYZ(i, v, v, v * 1.04);
  }
  col.needsUpdate = true;
  return m;
}

/** Plank bridge (len × w) over the river. */
export function bridge(len = 6.4, w = 2.6) {
  const g = new THREE.Group();
  const n = Math.round(len / 0.5);
  for (let i = 0; i < n; i++) g.add(box(len / n - 0.03, 0.14, w, i % 2 ? 0xb67a4c : 0xa86c40, { x: (i + 0.5 - n / 2) * (len / n), y: 0.1, k: 0.02 }));
  g.add(box(len, 0.2, 0.16, 0x8f5c35, { y: 0.02, z: w / 2 - 0.1 }));
  g.add(box(len, 0.2, 0.16, 0x8f5c35, { y: 0.02, z: -w / 2 + 0.1 }));
  return bake(g);
}

/** Flat polygon at height y (river water, banks, dirt). pts [[x,z],...]. */
export function flat(pts, color, y = 0.01, o = {}) {
  const sh = new THREE.Shape();
  pts.forEach((p, i) => (i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])));
  sh.closePath();
  const mat = o.basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color });
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = !o.basic;
  return m;
}

/** Red sandstone canyon block cluster. */
export function canyonRock(w = 5, h = 3, d = 4, seed = 1, base = 0xb9583c) {
  const r = rng(seed);
  const g = new THREE.Group();
  const c = new THREE.Color(base);
  const shade = (k) => c.clone().multiplyScalar(k).getHex();
  g.add(box(w, h, d, shade(1), { y: h / 2, ry: (r() - 0.5) * 0.5 }));
  g.add(box(w * 0.62, h * 0.55, d * 0.7, shade(1.12), { x: (r() - 0.5) * w * 0.3, y: h * 1.25, z: (r() - 0.5) * d * 0.2, ry: r() }));
  g.add(box(w * 0.5, h * 0.7, d * 0.5, shade(0.9), { x: w * 0.55, y: h * 0.35, z: d * 0.2, ry: r() }));
  g.add(box(w * 0.4, h * 0.45, d * 0.5, shade(0.95), { x: -w * 0.55, y: h * 0.22, z: d * 0.3, ry: r() }));
  return bake(g);
}

// ---------------------------------------------------------------- sprites

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

function sprite(tex, w, h, anchorY = 0) {
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true });
  const s = new THREE.Sprite(mat);
  s.center.set(0.5, anchorY);
  s.userData.w = w;
  s.userData.h = h;
  s.scale.set(w, h, 1);
  s.renderOrder = 20;
  s.visible = false;
  s.show = (t, t0, t1 = 1e9, k = 1) => {
    if (t < t0 || t >= t1) {
      s.visible = false;
      return 0;
    }
    const a = easeOutBack(clamp((t - t0) / 0.22)) * (1 - seg(t, t1 - 0.12, t1));
    s.visible = a > 0.01;
    s.scale.set(w * a * k, h * a * k, 1);
    return a;
  };
  s.size = (k) => s.scale.set(w * k, h * k, 1);
  return s;
}

/** Bare emoji floating over a character (no speech bubble). */
export function emoji(ch, size = 0.9) {
  const tex = canvasTex(`dz-emoji|${ch}`, 128, 128, (g) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `100px ${EMOJI_FONT}`;
    g.fillText(ch, 64, 70);
  });
  return sprite(tex, size, size, 0);
}

function steak(g, x, y, r, rot = -0.35) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.beginPath();
  g.moveTo(-r, -r * 0.1);
  g.bezierCurveTo(-r * 1.05, -r * 0.85, -r * 0.2, -r * 0.95, r * 0.25, -r * 0.7);
  g.bezierCurveTo(r * 1.05, -r * 0.75, r * 1.15, r * 0.1, r * 0.7, r * 0.5);
  g.bezierCurveTo(r * 0.3, r * 0.95, -r * 0.75, r * 0.85, -r, -r * 0.1);
  g.closePath();
  g.restore();
}

function drawSteak(g, x, y, r) {
  steak(g, x, y, r);
  g.fillStyle = '#f7d9d2';
  g.fill();
  g.lineWidth = r * 0.1;
  g.strokeStyle = '#8f3a34';
  g.stroke();
  steak(g, x, y, r * 0.72);
  g.fillStyle = '#e0605a';
  g.fill();
  g.strokeStyle = '#f4b7ae';
  g.lineWidth = r * 0.08;
  g.beginPath();
  g.moveTo(x - r * 0.35, y + r * 0.05);
  g.quadraticCurveTo(x - r * 0.05, y - r * 0.3, x + r * 0.3, y - r * 0.12);
  g.stroke();
  g.beginPath();
  g.arc(x + r * 0.2, y + r * 0.22, r * 0.13, 0, 7);
  g.fillStyle = '#f7e6e0';
  g.fill();
}

function drawLog(g, x, y, r, rot = -0.45) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.lineJoin = 'round';
  g.fillStyle = '#8a5633';
  g.strokeStyle = '#3d2212';
  g.lineWidth = r * 0.12;
  g.beginPath();
  g.roundRect(-r * 1.05, -r * 0.5, r * 1.9, r, r * 0.3);
  g.fill();
  g.stroke();
  g.fillStyle = '#a56c42';
  g.fillRect(-r * 0.9, -r * 0.36, r * 1.5, r * 0.22);
  g.beginPath();
  g.ellipse(r * 0.85, 0, r * 0.36, r * 0.5, 0, 0, 7);
  g.fillStyle = '#edc9a2';
  g.fill();
  g.stroke();
  g.beginPath();
  g.ellipse(r * 0.85, 0, r * 0.16, r * 0.24, 0, 0, 7);
  g.strokeStyle = '#c99a6b';
  g.lineWidth = r * 0.07;
  g.stroke();
  g.restore();
}

function drawNugget(g, x, y, r) {
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x - r, y + r * 0.35);
  g.lineTo(x - r * 0.75, y - r * 0.45);
  g.lineTo(x - r * 0.1, y - r * 0.85);
  g.lineTo(x + r * 0.75, y - r * 0.5);
  g.lineTo(x + r, y + r * 0.3);
  g.lineTo(x + r * 0.35, y + r * 0.8);
  g.lineTo(x - r * 0.55, y + r * 0.8);
  g.closePath();
  g.fillStyle = '#f5b81c';
  g.fill();
  g.lineWidth = r * 0.12;
  g.strokeStyle = '#7a4a08';
  g.stroke();
  g.beginPath();
  g.moveTo(x - r * 0.75, y - r * 0.45);
  g.lineTo(x - r * 0.1, y - r * 0.85);
  g.lineTo(x + r * 0.75, y - r * 0.5);
  g.lineTo(x + r * 0.05, y - r * 0.1);
  g.closePath();
  g.fillStyle = '#ffe064';
  g.fill();
  g.beginPath();
  g.moveTo(x + r * 0.05, y - r * 0.1);
  g.lineTo(x + r * 0.75, y - r * 0.5);
  g.lineTo(x + r, y + r * 0.3);
  g.lineTo(x + r * 0.35, y + r * 0.8);
  g.closePath();
  g.fillStyle = '#e09a10';
  g.fill();
}

function glowOutline(g, draw, color = '#ffe600', blur = 0) {
  g.save();
  g.shadowColor = color;
  g.shadowBlur = blur;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.save();
    g.translate(Math.cos(a) * 7, Math.sin(a) * 7);
    draw(true);
    g.restore();
  }
  g.restore();
}

/** Billboard item icon with the yellow pick-up outline. kind: 'meat' | 'log'. */
export function itemSprite(kind, size = 0.7) {
  const tex = canvasTex(`dz-item|${kind}`, 128, 128, (g) => {
    const shape = () => {
      if (kind === 'meat') steak(g, 64, 64, 44);
      else {
        g.save();
        g.translate(64, 64);
        g.rotate(-0.45);
        g.beginPath();
        g.roundRect(-46, -22, 96, 44, 14);
        g.restore();
      }
    };
    g.lineJoin = 'round';
    shape();
    g.lineWidth = 16;
    g.strokeStyle = '#ffe81a';
    g.stroke();
    shape();
    g.lineWidth = 10;
    g.strokeStyle = '#fff36a';
    g.stroke();
    if (kind === 'meat') drawSteak(g, 64, 64, 44);
    else drawLog(g, 62, 64, 40);
  });
  return sprite(tex, size, size, 0.5);
}

function bubblePath(g) {
  g.beginPath();
  g.arc(80, 78, 66, Math.PI * 0.62, Math.PI * 2.38);
  g.lineTo(80, 184);
  g.closePath();
}

function drawStomach(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-r * 0.15, -r * 0.95);
  g.bezierCurveTo(-r * 0.1, -r * 0.3, r * 0.75, -r * 0.75, r * 0.8, 0);
  g.bezierCurveTo(r * 0.85, r * 0.8, -r * 0.4, r * 0.95, -r * 0.75, r * 0.45);
  g.bezierCurveTo(-r * 1.0, r * 0.1, -r * 0.6, -r * 0.2, -r * 0.45, -r * 0.3);
  g.bezierCurveTo(-r * 0.4, -r * 0.5, -r * 0.45, -r * 0.8, -r * 0.45, -r * 0.95);
  g.closePath();
  g.fillStyle = '#ee6b78';
  g.fill();
  g.lineWidth = r * 0.12;
  g.strokeStyle = '#8f2535';
  g.stroke();
  g.beginPath();
  g.moveTo(-r * 0.2, r * 0.3);
  g.quadraticCurveTo(r * 0.2, r * 0.5, r * 0.45, r * 0.1);
  g.strokeStyle = '#f9a7ae';
  g.lineWidth = r * 0.14;
  g.stroke();
  g.restore();
}

function drawCheck(g, x, y, r) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x - r * 0.6, y);
  g.lineTo(x - r * 0.15, y + r * 0.5);
  g.lineTo(x + r * 0.7, y - r * 0.6);
  g.lineWidth = r * 0.5;
  g.strokeStyle = '#0b6b1c';
  g.stroke();
  g.lineWidth = r * 0.3;
  g.strokeStyle = '#3fe055';
  g.stroke();
}

function redBang(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.rotate(0.3);
  g.fillStyle = '#e8261c';
  g.strokeStyle = '#7a0d08';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-s * 0.2, -s);
  g.lineTo(s * 0.2, -s);
  g.lineTo(s * 0.1, s * 0.25);
  g.lineTo(-s * 0.1, s * 0.25);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(0, s * 0.62, s * 0.17, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
}

/** Hungry worker speech bubble. state: 'hungry' (stomach + !), 'eat' (steak + green ring), 'done' (stomach + check). */
export function needBubble(state = 'hungry', size = 1.15) {
  const fill = state.startsWith('fill') ? Number(state.slice(4)) / 3 : 0;
  const tex = canvasTex(`dz-need|${state}`, 180, 200, (g) => {
    g.translate(0, 8);
    g.lineJoin = 'round';
    bubblePath(g);
    g.fillStyle = '#fff';
    g.fill();
    if (fill > 0) {
      g.save();
      bubblePath(g);
      g.clip();
      g.fillStyle = '#3fd655';
      g.fillRect(0, 150 - 150 * fill, 180, 200);
      g.restore();
    }
    bubblePath(g);
    g.lineWidth = state === 'hungry' ? 4 : 7;
    g.strokeStyle = state === 'hungry' ? '#cfd6da' : fill >= 1 ? '#27b83d' : '#dfe6e2';
    g.stroke();
    if (state === 'eat') drawSteak(g, 80, 78, 40);
    else drawStomach(g, 80, 80, 42);
    if (state === 'done') drawCheck(g, 96, 62, 34);
    if (state === 'hungry' || fill > 0) redBang(g, 140, 34, 30);
  });
  return sprite(tex, (size * 180) / 200, size, 0);
}

/** Upgrade request bubble over the hut: rounded square with gold ore + log, green fill level, red !. */
export function upgradeBubble(fill = 0, size = 1.3) {
  const tex = canvasTex(`dz-upg|${fill}`, 190, 200, (g) => {
    const path = () => {
      g.beginPath();
      g.roundRect(14, 30, 132, 128, 22);
    };
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(62, 150);
    g.lineTo(80, 192);
    g.lineTo(98, 150);
    g.closePath();
    g.fillStyle = fill >= 1 ? '#35d24c' : '#fff';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#c9d0d4';
    g.stroke();
    path();
    g.fillStyle = '#fff';
    g.fill();
    if (fill > 0) {
      g.save();
      path();
      g.clip();
      g.fillStyle = '#4fdc5f';
      g.fillRect(0, 158 - 128 * fill, 190, 128 * fill + 4);
      g.restore();
    }
    path();
    g.lineWidth = 5;
    g.strokeStyle = fill >= 1 ? '#27b53c' : '#c9d0d4';
    g.stroke();
    drawNugget(g, 66, 78, 32);
    drawLog(g, 96, 116, 30, -0.5);
    redBang(g, 160, 36, 30);
  });
  return sprite(tex, (size * 190) / 200, size, 0);
}

/** Green tick speech bubble (request fulfilled). */
export function checkBubble(size = 1.2) {
  const tex = canvasTex('dz-check', 160, 192, (g) => {
    g.lineJoin = 'round';
    bubblePath(g);
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#35d24c';
    g.stroke();
    drawCheck(g, 80, 80, 42);
  });
  return sprite(tex, (size * 160) / 192, size, 0);
}

/** Small "……" chat bubble. */
export function dotsBubble(size = 0.5) {
  const tex = canvasTex('dz-dots', 220, 100, (g) => {
    g.beginPath();
    g.roundRect(6, 6, 208, 60, 28);
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#c9d0d4';
    g.stroke();
    g.beginPath();
    g.moveTo(40, 62);
    g.lineTo(30, 94);
    g.lineTo(70, 64);
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
    g.fillStyle = '#555';
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(50 + i * 24, 36, 5.5, 0, 7);
      g.fill();
    }
  });
  return sprite(tex, size * 2.2, size, 0);
}

/** Green "+100" with a little log (wood gained). */
export function plusWood(text = '+100', size = 0.42) {
  const tex = canvasTex(`dz-plus|${text}`, 260, 96, (g) => {
    drawLog(g, 44, 48, 30, -0.5);
    g.font = '900 56px "Arial Black",Arial,sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = '#0c6a1a';
    g.strokeText(text, 92, 52);
    g.fillStyle = '#3fe84f';
    g.fillText(text, 92, 52);
  });
  return sprite(tex, (size * 260) / 96, size, 0.5);
}

/** Slanted red exclamation mark (aggro warning). */
export function redMark(size = 1.0) {
  const tex = canvasTex('dz-redmark', 96, 160, (g) => {
    g.translate(48, 80);
    g.rotate(0.22);
    g.fillStyle = '#ee2018';
    g.strokeStyle = '#6e0a06';
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-17, -68);
    g.lineTo(17, -68);
    g.lineTo(8, 22);
    g.lineTo(-8, 22);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, 50, 14, 0, 7);
    g.fill();
    g.stroke();
  });
  return sprite(tex, size * 0.6, size, 0);
}

/** Curved slash / magic streak sprite (purple hit arcs). */
export function slashSprite(color = '#b06cff') {
  const tex = canvasTex(`dz-slash|${color}`, 128, 128, (g) => {
    const gr = g.createLinearGradient(10, 110, 118, 18);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, color);
    gr.addColorStop(1, '#ffffff');
    g.strokeStyle = gr;
    g.lineCap = 'round';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(10, 112);
    g.quadraticCurveTo(40, 30, 118, 18);
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = '#fff';
    g.beginPath();
    g.moveTo(40, 80);
    g.quadraticCurveTo(64, 36, 118, 18);
    g.stroke();
  });
  const s = sprite(tex, 1, 1, 0.5);
  s.material.blending = THREE.NormalBlending;
  return s;
}

export { instances, sprite };
