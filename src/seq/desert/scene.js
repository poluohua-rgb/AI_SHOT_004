// Static scenery shared by the desert gameplay sequence and the closing city shot: sand, river, bridge, canyon rocks.
import * as THREE from 'three';
import { bake, cone, group } from '../../core/build.js';
import { groundPlane } from '../../core/ground.js';
import { rng } from '../../core/util.js';
import { bridge, flat } from '../../models/desert-models.js';
import { BRIDGE, FALL, RIVER_FAR, RIVER_NEAR } from './layout.js';

export const SAND = 0xe9a55f;

function offset(line, d) {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    return [p[0] + (dz / l) * d, p[1] - (dx / l) * d];
  });
}

/** River band between the two banks, widened by d on both sides. */
function band(d) {
  return [...offset(RIVER_NEAR, -d), ...offset(RIVER_FAR, d).reverse()];
}

const WATER = [
  [0.75, 0xd08f52, 0x7a4f48],
  [0.22, 0x8fdcf8, 0x3f7fd6],
  [-0.12, 0x2f96ec, 0x1f6fe6],
  [-1.5, 0x2389e4, 0x1a5fd8],
];

export function river() {
  const g = new THREE.Group();
  const layers = WATER.map(([d, day], i) => flat(band(d), day, 0.012 + i * 0.007, { basic: true }));
  g.add(...layers);
  const a = new THREE.Color();
  const b = new THREE.Color();
  g.dusk = (k) => layers.forEach((m, i) => m.material.color.copy(a.set(WATER[i][1])).lerp(b.set(WATER[i][2]), k));
  return g;
}

export function riverBridge() {
  const dx = BRIDGE.to[0] - BRIDGE.from[0];
  const dz = BRIDGE.to[1] - BRIDGE.from[1];
  const len = Math.hypot(dx, dz) + 1.3;
  const b = bridge(len, 1.9);
  b.position.set((BRIDGE.from[0] + BRIDGE.to[0]) / 2, 0.05, (BRIDGE.from[1] + BRIDGE.to[1]) / 2);
  b.rotation.y = -Math.atan2(dz, dx);
  return b;
}

/** Dry grass tuft patch (sheep pasture). */
export function grass(n = 16, r = 1.1, seed = 1) {
  const rnd = rng(seed);
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283;
    const d = Math.sqrt(rnd()) * r;
    g.add(cone(0.07 + rnd() * 0.05, 0.3 + rnd() * 0.3, i % 3 ? 0x9a6a34 : 0xb07a3a, { x: Math.cos(a) * d, y: 0.14, z: Math.sin(a) * d * 0.7, seg: 4, outline: false, rz: (rnd() - 0.5) * 0.7, rx: (rnd() - 0.5) * 0.7 }));
  }
  return bake(g, { cast: false });
}

/** Mesa blocks in one mesh: sloped red-brown flanks, lighter flat tops. list: [x, z, w, d, h, seed, sandy?] */
export function mesas(list) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  const tri = (a, b, d, hex, k) => {
    pos.push(...a, ...b, ...d);
    c.set(hex).multiplyScalar(k);
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b);
  };
  for (const [x, z, w, d, h, seed, sandy] of list) {
    const r = rng(seed);
    const n = 6 + Math.floor(r() * 3);
    const base = [];
    const top = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.5;
      const k = 0.82 + r() * 0.36;
      const px = (Math.cos(a) * w * k) / 2;
      const pz = (Math.sin(a) * d * k) / 2;
      base.push([x + px, 0, z + pz]);
      top.push([x + px * 0.86, h, z + pz * 0.86]);
    }
    const side = sandy ? 0xc98a50 : 0xb9573a;
    const cap = sandy ? 0xeab270 : 0xdb9c60;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const k = 0.8 + r() * 0.34;
      tri(base[i], top[j], base[j], side, k);
      tri(base[i], top[i], top[j], side, k);
      tri([x, h, z], top[j], top[i], cap, 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.receiveShadow = true;
  return m;
}

export function canyon() {
  const g = new THREE.Group();
  g.add(
    mesas([
      [0.7, -37.2, 16, 13.5, FALL.h, 1],
      [-5.2, -33.6, 5.5, 5.5, FALL.h + 3.4, 31],
      [6.6, -34.0, 6, 5.5, FALL.h + 3.0, 32],
      [0.8, -37.6, 7, 4.5, FALL.h + 4.4, 33],
      [-13, -36, 14, 11, 10, 2],
      [-27, -33, 16, 12, 8, 3],
      [-42, -29, 16, 14, 9, 4],
      [-8.5, -29.5, 6, 5, 4.2, 5],
      [-16, -27.5, 5, 4, 3, 6],
      [12.5, -33, 12, 11, 11, 7],
      [9.6, -27.2, 5.5, 5, 4, 8],
      [21, -29, 11, 10, 8.5, 9],
      [16, -23.5, 5, 4.5, 3.2, 10],
      [28, -23, 11, 10, 7, 11],
      [23, -17.5, 5, 4.5, 3, 12],
      [34, -14, 11, 11, 7, 13],
      [29, -7, 6, 6, 3.2, 14],
      [38, -1, 10, 12, 6, 15],
      [26.5, 2.5, 4, 4, 2.2, 16],
      [0, -52, 70, 18, 13, 17],
      [-45, -46, 30, 16, 11, 18],
      [45, -40, 30, 18, 11, 19],
      [8.4, -24.0, 2.4, 1.8, 0.9, 20, 1],
      [10.2, -22.9, 1.5, 1.3, 0.6, 21, 1],
      [12.6, -24.6, 1.9, 1.5, 0.75, 22, 1],
      [-23, -12.5, 5, 4.5, 2.4, 23],
      [-31, -21, 7, 6, 3.6, 24],
    ]),
  );
  return g;
}

/** Waterfall dropping off the canyon rim into the river head, plus the stream on top of the rim. */
export function waterfall() {
  const g = new THREE.Group();
  const [x0, x1] = FALL.x;
  const w = x1 - x0 - 0.6;
  const cx = (x0 + x1) / 2;
  const z = FALL.z + 0.25;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, FALL.h), new THREE.MeshBasicMaterial({ color: 0x4aa8f5 }));
  sheet.position.set(cx, FALL.h / 2, z);
  g.add(sheet);
  const r = rng(9);
  const streaks = [];
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.16 + r() * 0.2, 1.2 + r() * 1.6), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xbfe6ff : 0xffffff }));
    s.userData = { x: cx + (r() - 0.5) * (w - 0.5), ph: r(), sp: 0.9 + r() * 0.6 };
    streaks.push(s);
    g.add(s);
  }
  // only the lip shows: the stream comes out of a notch between two taller shoulders of the rim
  g.add(flat([[x0 + 0.3, z - 0.2], [x1 - 0.3, z - 0.2], [x1 - 0.5, z - 3.2], [x0 + 0.5, z - 3.2]], 0x2f96ec, FALL.h + 0.03, { basic: true }));
  const foam = new THREE.Mesh(new THREE.CircleGeometry(1, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  foam.rotation.x = -Math.PI / 2;
  foam.scale.set(w * 0.62, 1.3, 1);
  foam.position.set(cx, 0.05, z + 1.1);
  g.add(foam);
  g.tick = (t) => {
    for (const s of streaks) {
      const u = (t * 0.55 * s.userData.sp + s.userData.ph) % 1;
      s.position.set(s.userData.x, FALL.h * (1 - u), z + 0.03);
    }
    // the splash only reads from the pulled-back view; closer shots that catch the river head show plain water
    foam.visible = t >= 123.3;
    foam.scale.set(w * (0.56 + Math.sin(t * 9) * 0.03), 1.0 + Math.sin(t * 7) * 0.08, 1);
  };
  return g;
}

export function scenery() {
  const g = group();
  g.add(groundPlane(SAND, { dark: 0xdc9652, light: 0xf0b06a, size: 400 }));
  const water = river();
  g.add(water);
  g.dusk = water.dusk;
  g.add(riverBridge());
  g.add(canyon());
  const fall = waterfall();
  g.add(fall);
  g.tick = fall.tick;
  return g;
}
