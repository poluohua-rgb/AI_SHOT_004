// Closing beat of the desert world (123.0 – 126.0): houses pop up round the keep, a stone wall rings the town,
// the camera pulls far out and dusk falls. Built into the desert sequence's own world.
import * as THREE from 'three';
import { bake, box, cone, cyl, group, instances } from '../../core/build.js';
import { house } from '../../models/props.js';
import { clamp, easeOutBack, lerp, rng, seg } from '../../core/util.js';
import { flat, goldHeap } from '../../models/desert-models.js';
import { HUT, PEN, SAW } from './layout.js';

export const T_TOWN = 123.12;
export const T_WALL = 123.52;
export const CITY_R = 14.5;
const SIDES = 12;
const STONE = 0xc6cbd8;
const STONE_D = 0x9aa2b6;
const BANNER = 0x2b62d9;

const CX = HUT[0];
const CZ = HUT[1];

function ringPoint(k, r = CITY_R) {
  const a = Math.PI / 2 + (k * Math.PI * 2) / SIDES;
  return [CX + Math.cos(a) * r, CZ + Math.sin(a) * r];
}

function wall() {
  const g = new THREE.Group();
  for (let k = 0; k < SIDES; k++) {
    const a = ringPoint(k);
    const b = ringPoint(k + 1);
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const s = group();
    s.add(box(len, 1.5, 0.55, 0xcfd2dc, { y: 0.75 }));
    s.add(box(len, 0.22, 0.75, 0xe9ebf1, { y: 1.5, outline: false }));
    const n = 7;
    for (let i = 0; i < n; i++) s.add(box(0.34, 0.26, 0.66, 0xcfd2dc, { x: (i + 0.5 - n / 2) * (len / n), y: 1.72, outline: false }));
    for (const sx of [-1, 1]) s.add(box(0.9, 0.95, 0.08, BANNER, { x: sx * len * 0.22, y: 0.8, z: -0.3, outline: false }));
    s.position.set(mx, 0, mz);
    s.rotation.y = ry;
    g.add(s);
    const t = group();
    t.add(box(1.15, 2.7, 1.15, 0xcfd2dc, { y: 1.35 }));
    t.add(box(1.45, 0.45, 1.45, 0xe9ebf1, { y: 2.9 }));
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      t.add(box(0.4, 0.4, 0.4, 0x8f96a8, { x: sx * 0.52, y: 3.3, z: sz * 0.52, outline: false }));
    }
    t.add(box(0.55, 1.0, 0.08, BANNER, { y: 1.5, z: 0.6, outline: false }));
    t.position.set(a[0], 0, a[1]);
    t.rotation.y = -Math.atan2(a[1] - CZ, a[0] - CX) + Math.PI / 2;
    g.add(t);
  }
  return bake(g);
}

function strip(pts, w) {
  const l = [];
  const r = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const d = Math.hypot(dx, dz) || 1;
    l.push([p[0] + (dz / d) * w, p[1] - (dx / d) * w]);
    r.push([p[0] - (dz / d) * w, p[1] + (dx / d) * w]);
  });
  return [...l, ...r.reverse()];
}

function roads() {
  const g = new THREE.Group();
  const s = CZ + CITY_R;
  const lines = [
    [
      [CX, s],
      [CX - 0.6, s + 4],
      [CX - 2.5, s + 8],
      [CX - 8, s + 12],
      [CX - 20, s + 16],
      [CX - 40, s + 18],
    ],
    [
      [CX - 1.6, s + 6.5],
      [CX + 3, s + 8],
      [CX + 10, s + 6.5],
      [CX + 18, s + 2],
      [CX + 30, s - 2],
      [CX + 44, s - 3],
    ],
    [
      [CX - 6, s + 11],
      [CX - 5, s + 17],
      [CX - 1, s + 24],
      [CX + 6, s + 40],
    ],
  ];
  for (const l of lines) g.add(flat(strip(l, 0.55), 0xc98549, 0.013));
  return g;
}

function crops() {
  const g = new THREE.Group();
  g.add(box(4.6, 0.08, 3.4, 0xa35f38, { y: 0.04, outline: false }));
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 5; j++) {
      const c = (i + j) % 3 === 0 ? 0xe2c04a : j % 2 ? 0x5fae45 : 0x4a9a3c;
      g.add(cone(0.24, 0.5, c, { x: -1.9 + i * 0.63, y: 0.3, z: -1.3 + j * 0.65, seg: 5, outline: false }));
    }
  }
  return bake(g, { cast: false });
}

function cacti(spots) {
  const g = new THREE.Group();
  for (const [x, z, h] of spots) {
    const c = group();
    c.add(cyl(0.2, 0.24, h, 0x4f9a5e, { y: h / 2, seg: 7 }));
    c.add(cyl(0.11, 0.11, h * 0.4, 0x4f9a5e, { x: 0.3, y: h * 0.62, seg: 6 }));
    c.add(cyl(0.11, 0.11, h * 0.32, 0x4f9a5e, { x: -0.3, y: h * 0.5, seg: 6 }));
    c.position.set(x, 0, z);
    g.add(c);
  }
  return bake(g);
}

function mineYard() {
  const g = new THREE.Group();
  const heap = goldHeap(5);
  heap.scale.setScalar(0.5);
  heap.position.set(1.3, 0, 0.3);
  g.add(heap);
  const silo = bake(
    group(
      cyl(0.95, 1.05, 1.5, 0x8d95a8, { y: 0.75, seg: 10 }),
      cone(1.15, 0.7, 0x6f7688, { y: 1.5, seg: 10 }),
      box(0.5, 0.7, 0.1, 0x4a3426, { y: 0.4, z: 1.0 }),
    ),
  );
  silo.position.set(-0.6, 0, 0);
  g.add(silo);
  return g;
}

const SPECIAL = [
  [PEN.pos[0], PEN.pos[1], 3.2],
  [SAW.pos[0], SAW.pos[1], 3.4],
  [CX + 9.6, CZ - 0.6, 3.4],
  [CX + 3.4, CZ - 9.6, 2.6],
];

// The finished town as the reference lays it out, relative to the hall: [dx, dz, kind (0 cottage, 1 long house,
// 2 tall house), scale, turn]. Loose rounds with open ground between them, not a packed grid.
const HOMES = [
  [-10.8, -1.1, 0, 1.0, 0.3],
  [-2.7, -7.8, 1, 1.0, 0.15],
  [-2.9, -3.4, 0, 0.95, -0.5],
  [-6.4, 0.4, 0, 0.95, 0.25],
  [5.4, -2.2, 1, 0.92, -0.3],
  [9.1, -4.4, 0, 0.95, 0.5],
  [5.7, 2.6, 0, 1.05, 0.1],
  [-4.1, 5.2, 0, 1.0, -0.35],
  [1.7, 6.1, 0, 1.0, 0.4],
  [8.8, 6.4, 2, 1.0, -0.6],
  [5.1, 9.3, 0, 1.0, 0.2],
  [0, 11.4, 1, 0.95, 0.05],
  [-6.4, 9.6, 0, 0.95, -0.2],
  [-8.6, 1.4, 0, 0.6, 0.6],
  [0.2, -9.6, 0, 0.7, -0.15],
  [10.8, 2.9, 0, 0.62, 0.3],
  [-1.2, 2.9, 0, 0.6, 1.2],
  [2.9, -5.7, 0, 0.7, 0.4],
  [-9.4, 6.9, 0, 0.7, -0.4],
  [-1.9, 8.9, 0, 0.62, 0.9],
  [3.6, 12.3, 0, 0.66, -0.1],
  [-5.9, -8.6, 0, 0.8, 0.2],
  [11.6, -1.9, 0, 0.7, -0.5],
];

function houseSpots() {
  const rnd = rng(41);
  return HOMES.filter(([dx, dz]) => !SPECIAL.some((s) => Math.hypot(CX + dx - s[0], CZ + dz - s[1]) < s[2] - 1.2)).map(([dx, dz, kind, sc, turn]) => {
    const rr = Math.hypot(dx, dz);
    return { x: CX + dx, z: CZ + dz, kind, ry: turn, s: sc, t: T_TOWN - 0.07 + (rr / 13) * 0.2 + rnd() * 0.04 };
  });
}

export function buildCity() {
  const g = new THREE.Group();
  const spots = houseSpots();
  const protos = [house({ w: 2.2, d: 1.7, h: 1.15, roofH: 0.95 }), house({ w: 3.3, d: 1.8, h: 1.2, roofH: 1.0, chimney: true }), house({ w: 1.9, d: 1.9, h: 2.0, roofH: 1.15, wall: 0xf4f1ea })];
  const homes = new THREE.Group();
  const byKind = protos.map((proto, kind) => {
    const list = spots.filter((h) => h.kind === kind);
    const inst = instances(proto, Math.max(1, list.length));
    homes.add(inst);
    return { inst, list };
  });
  g.add(homes);

  const ring = wall();
  g.add(ring);

  const poly = [];
  for (let k = 0; k < SIDES; k++) poly.push(ringPoint(k, CITY_R - 0.25));
  const disc = flat(poly, 0xff9c5a, 0.016);
  disc.material.transparent = true;
  disc.material.depthWrite = false;
  g.add(disc);

  const paths = roads();
  g.add(paths);

  const field = crops();
  field.position.set(SPECIAL[2][0], 0, SPECIAL[2][1]);
  field.rotation.y = 0.3;
  g.add(field);

  const yard = mineYard();
  yard.position.set(SPECIAL[3][0], 0, SPECIAL[3][1]);
  g.add(yard);

  const green = cacti([
    [CX - 11.5, CZ - 5.5, 1.5],
    [CX - 3.5, CZ - 12.4, 1.3],
    [CX + 7.5, CZ - 10.6, 1.6],
    [CX + 12.2, CZ + 3.6, 1.4],
    [CX - 12.3, CZ + 2.2, 1.2],
    [CX + 5.5, CZ + 12.0, 1.4],
    [CX - 6.5, CZ + 11.6, 1.5],
    [CX - 19, CZ - 16, 1.6],
    [CX + 19, CZ + 9, 1.5],
    [CX - 17, CZ + 16, 1.4],
  ]);
  g.add(green);

  const glow = new THREE.PointLight(0xffa860, 0, CITY_R + 6, 0);
  glow.position.set(CX, 7, CZ);
  g.add(glow);

  const update = (t) => {
    const town = t >= T_TOWN;
    homes.visible = town;
    if (town) {
      for (const { inst, list } of byKind) {
        list.forEach((h, i) => {
          const k = t < h.t ? 0 : easeOutBack(clamp((t - h.t) / 0.22));
          inst.set(i, h.x, 0, h.z, h.ry, h.s * k * 1.08);
        });
        if (!list.length) inst.set(0, 0, -50, 0, 0, 0.001);
        inst.commit();
      }
    }
    const walled = t >= T_WALL;
    ring.visible = paths.visible = field.visible = yard.visible = green.visible = walled;
    if (walled) {
      const k = easeOutBack(clamp((t - T_WALL) / 0.3));
      ring.scale.set(1, 0.15 + 0.85 * k, 1);
      const fk = clamp((t - T_WALL) / 0.2);
      field.scale.setScalar(fk);
      yard.scale.setScalar(fk);
      green.scale.set(1, fk, 1);
    }
    const d = dusk(t);
    disc.visible = d > 0.01;
    disc.material.opacity = d;
    glow.intensity = d * 1.4;
  };
  return { group: g, update };
}

/** 0 → 1 as evening falls over the finished city. */
export function dusk(t) {
  return seg(t, 123.55, 125.1);
}

const _a = new THREE.Color();
const _b = new THREE.Color();
export function mixHex(a, b, k) {
  return _a.set(a).lerp(_b.set(b), k).getHex();
}

export function duskLights(rig, t) {
  const d = dusk(t);
  rig.sun.intensity = lerp(1.75, 0.5, d);
  rig.sun.color.set(mixHex(0xfff2dc, 0xff8f7a, d));
  rig.hemi.intensity = lerp(1.35, 0.82, d);
  rig.hemi.color.set(mixHex(0xffffff, 0xc08cb8, d));
  rig.hemi.groundColor.set(mixHex(0xb9a58c, 0x7a5060, d));
}
