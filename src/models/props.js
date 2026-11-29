import * as THREE from 'three';
import { bake, ball, box, cone, cyl, decal, extrude, group, pyramid, rock, roof } from '../core/build.js';
import { padTex } from '../core/sprites.js';
import { biped } from './chars.js';
import { hash, rng, TAU } from '../core/util.js';

const WOOD = 0xb07a4a;
const WOOD_D = 0x8a5a33;
const WOOD_L = 0xd3a26e;
const STONE = 0xaab0b8;
const STONE_D = 0x858c96;
const ROOF_BLUE = 0x2f6be6;
const ROOF_RED = 0xdc3b2c;
const CREAM = 0xf0e2c4;

/**
 * Build pad lying on the ground. kind: 'tower'|'swords'|'house'|'pen'|'none', cost number|null.
 *   p.state('idle'|'paid'|'blue')  swaps the slab colour;  p.pulse(t) gentle breathing.
 * size = side length in world units.
 */
export function pad(kind, cost, size = 2, currency = 'coin') {
  const g = new THREE.Group();
  const idle = decal(padTex(kind, cost, 'rgba(52,52,58,0.88)', currency), size, size);
  const paid = decal(padTex(kind, cost, 'rgba(40,200,60,0.95)', currency), size, size);
  const blue = decal(padTex(kind, cost, 'rgba(36,110,235,0.95)', currency), size, size);
  paid.visible = false;
  blue.visible = false;
  g.add(idle, paid, blue);
  g.state = (s) => {
    idle.visible = s === 'idle';
    paid.visible = s === 'paid';
    blue.visible = s === 'blue';
  };
  g.pulse = (t) => {
    const k = 1 + Math.sin(t * 5) * 0.03;
    g.scale.set(k, 1, k);
  };
  return g;
}

/**
 * Crossbow watch-tower (stone foot, timber frame, ladder, blue archer with a big crossbow). ≈3.1 tall.
 * tw.archer (Group, rotate .rotation.y to aim), tw.bow.
 */
export function tower(o = {}) {
  const g = new THREE.Group();
  const base = group(box(1.5, 0.55, 1.5, STONE, { y: 0.275 }), box(1.3, 0.3, 1.3, STONE_D, { y: 0.7 }));
  for (let i = 0; i < 4; i++) base.add(box(0.5, 0.2, 0.06, STONE_D, { x: (i % 2 ? 0.3 : -0.3) * (i < 2 ? 1 : -0.6), y: 0.2 + (i < 2 ? 0.15 : 0), z: 0.76, outline: false }));
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    base.add(box(0.16, 1.5, 0.16, WOOD, { x: sx * 0.5, y: 1.55, z: sz * 0.5 }));
  }
  base.add(box(0.1, 0.1, 1.45, WOOD_D, { x: -0.5, y: 1.5, rx: 0.75 }));
  base.add(box(0.1, 0.1, 1.45, WOOD_D, { x: 0.5, y: 1.5, rx: -0.75 }));
  base.add(box(1.45, 0.1, 0.1, WOOD_D, { z: -0.5, y: 1.5, rz: 0.75 }));
  // ladder (front, +Z)
  base.add(box(0.07, 1.9, 0.07, WOOD_L, { x: -0.2, y: 1.15, z: 0.68, rx: -0.12 }));
  base.add(box(0.07, 1.9, 0.07, WOOD_L, { x: 0.2, y: 1.15, z: 0.68, rx: -0.12 }));
  for (let i = 0; i < 5; i++) base.add(box(0.44, 0.06, 0.06, WOOD_L, { y: 0.45 + i * 0.36, z: 0.74 - i * 0.045, outline: false }));
  // platform + rail
  base.add(box(1.5, 0.14, 1.5, WOOD_L, { y: 2.32 }));
  base.add(box(1.56, 0.2, 0.1, WOOD, { y: 2.5, z: -0.73 }));
  base.add(box(0.1, 0.2, 1.56, WOOD, { y: 2.5, x: -0.73 }));
  base.add(box(0.1, 0.2, 1.56, WOOD, { y: 2.5, x: 0.73 }));
  const b = bake(base);
  g.add(b);

  const archer = new THREE.Group();
  const man = biped({ shirt: 0x2b62d9, pants: 0x23386e, hood: 0x2f6be6, skin: 0x3b3040 });
  man.pose({ aim: true });
  man.updateMatrixWorld(true);
  const manB = bake(man);
  manB.position.z = -0.15;
  const bow = bake(
    group(
      box(0.12, 0.1, 1.15, WOOD_D, { z: 0.3 }),
      box(1.2, 0.08, 0.1, 0xd9a437, { z: 0.72 }),
      box(0.1, 0.08, 0.34, 0xd9a437, { x: -0.62, z: 0.58, ry: -0.5 }),
      box(0.1, 0.08, 0.34, 0xd9a437, { x: 0.62, z: 0.58, ry: 0.5 }),
      box(0.05, 0.05, 1.1, 0xe9eef2, { y: 0.09, z: 0.45, outline: false }),
      cone(0.09, 0.2, 0xe9eef2, { y: 0.09, z: 1.05, rx: Math.PI / 2, seg: 4, outline: false }),
      box(0.2, 0.07, 0.2, 0x2b62d9, { z: 0.72, y: 0.06, outline: false }),
    ),
  );
  bow.position.set(0, 0.62, 0.2);
  archer.add(manB, bow);
  archer.position.y = 2.39;
  g.add(archer);
  g.archerMan = manB;
  g.archer = archer;
  g.bow = bow;
  if (o.scale) g.scale.setScalar(o.scale);
  return g;
}

/** Cluster of tall sharpened wooden stakes (the "trees" workers chop for wood). n stakes, ≈3.5 tall. */
export function stakes(n = 4, seed = 1, o = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.8;
    const d = n === 1 ? 0 : 0.35 + r() * (o.spread ?? 0.7);
    const h = (o.h ?? 3.2) * (0.75 + r() * 0.5);
    const s = cone(0.13 + r() * 0.04, h, 0xcfa983, { x: Math.cos(a) * d, y: h / 2 - 0.3, z: Math.sin(a) * d, rx: (r() - 0.5) * 0.14, rz: (r() - 0.5) * 0.14, seg: 6 });
    g.add(s);
  }
  return bake(g);
}

/** Single stake (for per-stake chop animations). */
export function stake(h = 3.2, seed = 1, r = 0.14) {
  const g = group(cone(r, h, 0xd2ac86, { y: h / 2 - 0.3, rx: (hash(seed) - 0.5) * 0.1, rz: (hash(seed, 2) - 0.5) * 0.1, seg: 7 }));
  if (r > 0.25) {
    // a couple of broken-off branch stubs, as on the big dead trunks
    g.add(cone(r * 0.22, r * 2.2, 0xc49d78, { x: r * 0.5, y: h * 0.62, rz: -1.0, seg: 5, k: 0.02 }));
    g.add(cone(r * 0.2, r * 1.8, 0xc49d78, { x: -r * 0.4, y: h * 0.74, rz: 1.1, seg: 5, k: 0.02 }));
  }
  return bake(g);
}

/** Gold ore outcrop: big faceted yellow rocks with a few dark stones. size ≈ radius. */
export function goldRock(size = 1.6, seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  const cols = [0xf8bd22, 0xffd43f, 0xeda615, 0xffe166, 0xf2ae18];
  g.add(rock(size * 0.44, cols[1], { y: size * 0.4, seed, squash: 1.15, jitter: 0.3, ry: 0.4 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + r() * 0.6;
    const d = size * (0.36 + r() * 0.16);
    const rr = size * (0.26 + r() * 0.1);
    g.add(rock(rr, cols[i % cols.length], { x: Math.cos(a) * d, y: rr * 0.75, z: Math.sin(a) * d * 0.85, seed: seed * 5 + i, ry: r() * 3, squash: 0.9 + r() * 0.4, jitter: 0.3 }));
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + r() * 0.5;
    const d = size * (0.72 + r() * 0.26);
    const rr = size * (0.13 + r() * 0.11);
    g.add(rock(rr, cols[(i + 2) % cols.length], { x: Math.cos(a) * d, y: rr * 0.6, z: Math.sin(a) * d * 0.8, seed: seed * 7 + i, ry: r() * 3, jitter: 0.3 }));
  }
  for (let i = 0; i < 4; i++) {
    const a = r() * TAU;
    const d = size * (0.8 + r() * 0.3);
    g.add(rock(size * 0.15, 0x5f6470, { x: Math.cos(a) * d, y: size * 0.08, z: Math.sin(a) * d * 0.8, seed: seed * 3 + i }));
  }
  return bake(g, { flat: true });
}

/** Neat stack of round logs (lumber yard on a pad). levels of logs lying along X; w × d ≈ footprint. */
export function plankStack(levels = 4, w = 1.7, d = 1.5) {
  const g = new THREE.Group();
  const cnt = Math.max(3, Math.round(d / 0.4));
  const dia = d / cnt;
  for (let l = 0; l < levels; l++) {
    const n = l % 2 ? cnt - 1 : cnt;
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * dia;
      const y = dia / 2 + l * dia * 0.86;
      const len = w * (0.94 + hash(i + l * 9, 3) * 0.08);
      g.add(cyl(dia / 2, dia / 2, len, (i + l) % 2 ? 0xc48e58 : 0xd3a26e, { y, z, rz: Math.PI / 2, seg: 8, k: 0.02 }));
      for (const sx of [-1, 1]) g.add(cyl(dia * 0.36, dia * 0.36, 0.03, 0xecc998, { x: (sx * len) / 2, y, z, rz: Math.PI / 2, seg: 8, outline: false }));
    }
  }
  return bake(g);
}

/** Wall of logs stacked one on top of another between two posts (the barricade thrown up in a breach). */
export function logWall(rows = 9, len = 2.0) {
  const g = new THREE.Group();
  const dia = 0.36;
  for (let r = 0; r < rows; r++) {
    const l = len * (0.9 + hash(r, 7) * 0.16);
    const y = dia / 2 + r * dia * 0.95;
    g.add(cyl(dia / 2, dia / 2, l, r % 2 ? 0xc48e58 : 0xd3a26e, { y, x: (hash(r, 2) - 0.5) * 0.12, rz: Math.PI / 2, seg: 8, k: 0.02 }));
    for (const sx of [-1, 1]) g.add(cyl(dia * 0.36, dia * 0.36, 0.03, 0xecc998, { x: (sx * l) / 2 + (hash(r, 2) - 0.5) * 0.12, y, rz: Math.PI / 2, seg: 8, outline: false }));
  }
  return bake(g);
}

/** Small stack of planks/logs carried behind the hero. count items. kind: 'plank' | 'log' | 'meat' */
export function carryStack(count = 8, kind = 'plank') {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    if (kind === 'plank') g.add(box(0.75, 0.11, 0.3, i % 2 ? 0xc48e58 : 0xd9ab78, { y: 0.06 + i * 0.115, ry: (hash(i) - 0.5) * 0.2, k: 0.02 }));
    else if (kind === 'log') g.add(cyl(0.12, 0.12, 0.7, i % 2 ? 0xb5825c : 0xc99668, { y: 0.12 + i * 0.22, rz: Math.PI / 2, ry: (hash(i) - 0.5) * 0.3, seg: 8, k: 0.02 }));
    else g.add(box(0.5, 0.1, 0.36, i % 2 ? 0xe0625c : 0xf3c7be, { y: 0.06 + i * 0.105, ry: (hash(i) - 0.5) * 0.3, k: 0.02 }));
  }
  return bake(g);
}

/** Stacks of gold coins (collectable income pile). stacks × height. */
export function coinStacks(stacks = 4, height = 5, seed = 1) {
  const g = new THREE.Group();
  const r = rng(seed);
  for (let s = 0; s < stacks; s++) {
    const x = ((s % 2) - 0.5) * 0.62 + (r() - 0.5) * 0.08;
    const z = (Math.floor(s / 2) - (Math.ceil(stacks / 2) - 1) / 2) * 0.62;
    const h = Math.max(1, Math.round(height * (0.6 + r() * 0.5)));
    for (let i = 0; i < h; i++) {
      g.add(cyl(0.27, 0.27, 0.11, i % 2 ? 0xf6b921 : 0xffd23a, { x: x + (r() - 0.5) * 0.04, y: 0.06 + i * 0.115, z: z + (r() - 0.5) * 0.04, seg: 10, k: 0.02 }));
    }
  }
  return bake(g);
}

function emblemSwords(color = 0xffffff) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const sw = group(box(0.1, 0.9, 0.05, color, { y: 0.1, outline: false }), box(0.34, 0.09, 0.06, color, { y: -0.22, outline: false }));
    sw.rotation.z = s * 0.78;
    g.add(sw);
  }
  return g;
}

/**
 * Gabled house / barracks. o: { roof: colour, wall, w, d, h, emblem: 'swords'|'crown'|null, chimney, flag }
 * Front (door) faces +Z, roof ridge along X. ≈2.4 tall for defaults.
 */
export function house(o = {}) {
  const w = o.w ?? 2.4;
  const d = o.d ?? 2.0;
  const h = o.h ?? 1.0;
  const roofC = o.roof ?? ROOF_BLUE;
  const g = new THREE.Group();
  g.add(box(w, h, d, o.wall ?? CREAM, { y: h / 2 }));
  g.add(box(w + 0.1, 0.22, d + 0.1, STONE_D, { y: 0.11 }));
  g.add(box(0.46, 0.64, 0.08, WOOD_D, { y: 0.34, z: d / 2 + 0.02 }));
  g.add(box(0.3, 0.3, 0.06, 0x6fb7e8, { x: -w * 0.3, y: h * 0.6, z: d / 2 + 0.02 }));
  g.add(box(0.3, 0.3, 0.06, 0x6fb7e8, { x: w * 0.3, y: h * 0.6, z: d / 2 + 0.02 }));
  const rf = roof(d + 0.5, (o.roofH ?? 1.1), w + 0.4, roofC, { y: h, ry: Math.PI / 2 });
  g.add(rf);
  // roof trim
  g.add(box(w + 0.46, 0.1, 0.12, 0xffffff, { y: h + 0.04, z: d / 2 + 0.22, outline: false }));
  g.add(box(w + 0.46, 0.1, 0.12, 0xffffff, { y: h + 0.04, z: -d / 2 - 0.22, outline: false }));
  if (o.emblem === 'swords') {
    const e = emblemSwords(0xffffff);
    const slope = Math.atan2(o.roofH ?? 1.1, (d + 0.5) / 2);
    e.position.set(0, h + (o.roofH ?? 1.1) * 0.5 + 0.06, (d + 0.5) / 4 + 0.05);
    e.rotation.x = -(Math.PI / 2 - slope);
    g.add(e);
  }
  if (o.chimney) g.add(box(0.3, 0.7, 0.3, STONE_D, { x: w * 0.3, y: h + 0.8, z: -0.3 }));
  if (o.flag) {
    g.add(cyl(0.04, 0.04, 1.3, WOOD_D, { x: -w * 0.35, y: h + 1.5, seg: 6 }));
    g.add(box(0.5, 0.3, 0.04, o.flag, { x: -w * 0.35 + 0.28, y: h + 1.95 }));
  }
  return bake(g);
}

const tint = (c, dl) => new THREE.Color(c).offsetHSL(0, 0, dl).getHex();

/**
 * Barracks: stone-white walls, big tiled roof and a timber-framed gable sign with crossed swords.
 * Front (door, sign) faces +Z; ≈4.2 × 3.8 footprint, ≈3.2 tall. o: { roof: colour }
 */
export function barracks(o = {}) {
  const roofC = o.roof ?? ROOF_BLUE;
  const dark = tint(roofC, -0.07);
  const light = tint(roofC, 0.07);
  const w = 3.6;
  const d = 3.0;
  const h = 1.15;
  const rh = 1.55;
  const y0 = 0.3 + h;
  const half = (d + 0.8) / 2;
  const span = w + 0.6;
  const g = new THREE.Group();
  g.add(box(w + 0.25, 0.3, d + 0.25, STONE_D, { y: 0.15 }));
  g.add(box(w, h, d, 0xe9e4d8, { y: 0.3 + h / 2 }));
  for (const sx of [-1, 1]) g.add(box(0.22, h + 0.1, 0.22, STONE, { x: sx * (w / 2), y: 0.3 + h / 2, z: d / 2 }));
  g.add(box(0.74, 0.92, 0.1, WOOD_D, { y: 0.76, z: d / 2 + 0.03 }));
  g.add(box(1.1, 0.16, 0.45, STONE, { y: 0.08, z: d / 2 + 0.32 }));
  g.add(box(0.36, 0.36, 0.08, 0x4f6f96, { x: -w * 0.3, y: 0.3 + h * 0.55, z: d / 2 + 0.02 }));
  g.add(box(0.36, 0.36, 0.08, 0x4f6f96, { x: w * 0.3, y: 0.3 + h * 0.55, z: d / 2 + 0.02 }));

  g.add(roof(d + 0.8, rh, span, roofC, { y: y0, ry: Math.PI / 2 }));
  const slope = Math.atan2(rh, half);
  const run = Math.hypot(rh, half);
  const ROWS = 4;
  const COLS = 7;
  for (const side of [-1, 1]) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const u = (r + 0.5) / ROWS;
        const tile = box(span / COLS - 0.05, 0.12, run / ROWS + 0.08, (r + c) % 2 ? light : dark, { outline: false });
        tile.position.set((c - (COLS - 1) / 2) * (span / COLS) + (r % 2 ? 0.12 : -0.12), y0 + rh * u + 0.03 - r * 0.012, side * half * (1 - u));
        tile.rotation.x = side * slope;
        g.add(tile);
      }
    }
  }
  g.add(box(span + 0.1, 0.16, 0.2, 0xd9a05b, { y: y0 + rh + 0.04 }));

  // dormer behind the sign + the leaning gable sign itself
  g.add(roof(2.3, 1.75, 1.5, roofC, { y: y0 + 0.02, z: 0.75 }));
  const sign = new THREE.Group();
  const SW = 2.7;
  const SH = 2.0;
  sign.add(
    extrude(
      [
        [-SW / 2, 0],
        [SW / 2, 0],
        [0, SH],
      ],
      0.14,
      roofC,
      {},
    ),
  );
  const beam = Math.hypot(SW / 2, SH);
  const ang = Math.atan2(SH, SW / 2);
  for (const sx of [-1, 1]) sign.add(box(beam + 0.25, 0.2, 0.22, 0xd9a05b, { x: (sx * SW) / 4, y: SH / 2, z: 0.06, rz: -sx * ang }));
  sign.add(box(SW + 0.3, 0.2, 0.22, 0xd9a05b, { y: 0.02, z: 0.06 }));
  const em = emblemSwords(0xffffff);
  em.scale.setScalar(1.05);
  em.position.set(0, 0.72, 0.12);
  sign.add(em);
  for (const sx of [-1, 1]) sign.add(box(0.34, 0.12, 0.08, 0xf6c22a, { x: sx * 0.3, y: 0.42, z: 0.14, rz: sx * 0.78, outline: false }));
  sign.position.set(0, y0 + 0.02, half + 0.2);
  sign.rotation.x = -0.62;
  g.add(sign);
  return bake(g);
}

/** Taller tower-house (the red/blue keep in enemy camps): stilts, body, pyramid roof, flag. */
export function keep(o = {}) {
  const roofC = o.roof ?? ROOF_BLUE;
  const g = new THREE.Group();
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    g.add(box(0.18, 1.1, 0.18, WOOD_D, { x: sx * 0.75, y: 0.55, z: sz * 0.75 }));
  }
  g.add(box(1.9, 0.16, 1.9, WOOD, { y: 1.1 }));
  g.add(box(1.5, 1.1, 1.5, o.wall ?? CREAM, { y: 1.75 }));
  g.add(box(0.36, 0.5, 0.06, WOOD_D, { y: 1.5, z: 0.77 }));
  g.add(pyramid(2.1, 1.2, 2.1, roofC, { y: 2.3 }));
  g.add(cyl(0.04, 0.04, 1.0, WOOD_D, { y: 3.9, seg: 6 }));
  g.add(box(0.5, 0.3, 0.04, roofC, { x: 0.28, y: 4.2 }));
  g.add(box(0.1, 0.1, 1.7, WOOD_D, { x: -0.75, y: 0.55, rx: 0.6 }));
  g.add(box(0.1, 0.1, 1.7, WOOD_D, { x: 0.75, y: 0.55, rx: -0.6 }));
  return bake(g);
}

/** Town hall: stone keep with blue hip roof and a golden shield. ≈4 tall. stage 0 = bare stone shell. */
export function townHall(o = {}) {
  const g = new THREE.Group();
  g.add(box(3.0, 0.4, 2.8, STONE_D, { y: 0.2 }));
  g.add(box(2.6, 1.6, 2.4, 0xe9dcc0, { y: 1.2 }));
  g.add(box(0.6, 0.9, 0.1, WOOD_D, { y: 0.85, z: 1.22 }));
  for (const sx of [-1, 1]) {
    g.add(box(0.5, 2.3, 0.5, STONE, { x: sx * 1.3, y: 1.35, z: 1.2 }));
    g.add(box(0.5, 2.3, 0.5, STONE, { x: sx * 1.3, y: 1.35, z: -1.2 }));
  }
  if (!o.shell) {
    g.add(pyramid(3.2, 1.5, 3.0, ROOF_BLUE, { y: 2.0 }));
    for (const sx of [-1, 1]) {
      g.add(pyramid(0.7, 0.7, 0.7, ROOF_BLUE, { x: sx * 1.3, y: 2.5, z: 1.2 }));
      g.add(pyramid(0.7, 0.7, 0.7, ROOF_BLUE, { x: sx * 1.3, y: 2.5, z: -1.2 }));
    }
    g.add(box(0.8, 0.8, 0.12, 0xf6c22a, { y: 2.2, z: 1.32, rz: Math.PI / 4 }));
    g.add(box(0.4, 0.4, 0.14, 0xffe27a, { y: 2.2, z: 1.34, rz: Math.PI / 4, outline: false }));
  } else {
    for (const sx of [-1, 1]) g.add(box(0.1, 1.2, 0.1, WOOD, { x: sx * 0.9, y: 2.6 }));
    g.add(box(2.2, 0.1, 0.1, WOOD, { y: 3.1 }));
  }
  return bake(g);
}

/** Saguaro-ish cactus standing in the shallows. */
export function cactus(h = 1.6) {
  const C = 0x79b89a;
  return bake(group(cyl(0.28, 0.3, h, C, { y: h / 2 - 0.2, seg: 8 }), ball(0.28, C, { y: h - 0.2, seg: 8, outline: false }), cyl(0.14, 0.14, 0.5, C, { x: 0.4, y: h * 0.5, seg: 6 }), cyl(0.14, 0.14, 0.3, C, { x: 0.28, y: h * 0.36, rz: Math.PI / 2, seg: 6, outline: false }), cyl(0.12, 0.12, 0.4, C, { x: -0.38, y: h * 0.62, seg: 6 })));
}

/** Smooth boulder poking out of water / lying on sand. */
export function boulder(r = 0.6, color = 0x8fb3aa, seed = 1) {
  return bake(group(rock(r, color, { y: r * 0.25, seed, squash: 0.7, jitter: 0.3, detail: 1 })), { flat: true });
}

/** Red sandstone mesa block for far backgrounds. */
export function mesa(w = 6, h = 3, d = 5, seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  g.add(box(w, h, d, 0xb5523a, { y: h / 2, ry: r() * 0.4 }));
  g.add(box(w * 0.7, h * 0.5, d * 0.7, 0xc4623f, { y: h * 1.25, x: (r() - 0.5) * w * 0.2, ry: r() }));
  g.add(box(w * 1.2, h * 0.3, d * 1.2, 0x9c4733, { y: h * 0.15, ry: r() * 0.3 }));
  return bake(g);
}

export { ROOF_BLUE, ROOF_RED, CREAM, WOOD, WOOD_D, WOOD_L, STONE, STONE_D };
