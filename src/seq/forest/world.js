// Static layout of the forest world: walls of hexagonal pillars, lit ground, scenery and buildings.
// World frame: the camera of the opening shot (47.0 s) looks at (0, 0); screen-up is −Z.
import * as THREE from 'three';
import { instances } from '../../core/build.js';
import { land } from '../../core/ground.js';
import { fxSprite } from '../../core/sprites.js';
import { hash, resample } from '../../core/util.js';
import { barracks, bush, cottage, goldPile, grassTuft, groundPatch, hexPillar, outBuilding, pine, sheepPen, stiltHall, stoneChunk, torch } from '../../models/forest-models.js';

export const GROUND = 0x00675b;

// ---- wall polylines (pillar centre lines) ----
const DEN_LEFT = [
  [-2.2, -11.9],
  [-4.2, -10.1],
  [-5.0, -7.6],
  [-5.1, -5.5],
  [-4.8, -3.5],
  [-4.3, -1.3],
  [-3.9, 0.1],
];
const BASE_NORTH = [
  [-3.9, 0.1],
  [-4.7, 1.2],
  [-5.6, 2.2],
  [-6.5, 3.0],
  [-7.6, 3.5],
  [-8.8, 3.4],
  [-10.0, 3.1],
  [-11.4, 2.9],
  [-12.8, 3.1],
  [-14.2, 3.7],
  [-15.6, 4.2],
  [-17.2, 4.3],
  [-19, 4.0],
  [-21, 3.4],
  [-23.5, 3.0],
  [-27, 3.0],
];
const DEN_TOP = [
  [-2.2, -11.9],
  [-0.2, -13.0],
  [2.3, -13.7],
  [5, -14.0],
  [8, -13.5],
  [10.8, -12.0],
  [12.8, -9.6],
  [13.9, -6.6],
  [13.9, -3.5],
  [12.9, -0.6],
  [10.9, 1.8],
  [8, 3.2],
  [4.5, 3.6],
];
const EAST = [
  [4.5, 3.6],
  [2.9, 3.2],
  [1.65, 3.4],
  [0.76, 4.4],
  [-0.04, 5.6],
  [-0.8, 6.8],
  [-0.96, 8.0],
  [-0.2, 9.2],
  [0.6, 10.25],
  [1.2, 11.2],
  [1.7, 12.2],
  [2.0, 13.5],
  [2.2, 14.8],
  [2.35, 16],
  [2.4, 17.4],
  [2.25, 18.7],
  [1.95, 19.9],
  [1.6, 21.0],
  [1.1, 22.1],
  [0.5, 23.1],
];
const BREACH = [
  [0.5, 23.1],
  [-0.35, 24.4],
  [-1.3, 25.15],
  [-2.0, 25.8],
  [-2.8, 26.45],
  [-3.65, 27.4],
  [-4.5, 28.0],
  [-5.1, 28.6],
];
const SOUTH = [
  [-5.1, 28.6],
  [-6.2, 28.9],
  [-7.6, 29.1],
  [-9.8, 29.4],
  [-12, 29.5],
  [-14.5, 29.3],
  [-17, 29.4],
  [-19.5, 29.9],
  [-22, 30.1],
  [-27, 30.0],
];
const SHEEP_NE = [
  [0.5, 23.1],
  [1.4, 23.9],
  [2.4, 24.0],
  [3.4, 24.2],
  [4.3, 24.8],
  [5.1, 25.8],
  [5.5, 27.0],
  [5.4, 28.3],
  [5.0, 29.5],
  [4.9, 30.6],
  [5.4, 31.6],
  [6.1, 32.7],
  [6.9, 33.9],
  [7.8, 35.3],
  [8.8, 36.8],
  [9.9, 38.5],
  [11.0, 40.2],
  [12.2, 42],
  [13.4, 43.8],
  [14.6, 45.5],
  [15.8, 47.2],
  [17, 49],
  [18.5, 51.5],
  [20.5, 55],
  [23, 60],
];
const SHEEP_SW = [
  [-5.1, 28.6],
  [-4.7, 30.3],
  [-4.3, 31.7],
  [-3.7, 32.8],
  [-2.6, 33.6],
  [-1.4, 33.9],
  [-0.2, 34.5],
  [0.5, 35.4],
  [1.1, 36.5],
  [1.7, 37.7],
  [2.4, 39.0],
  [3.2, 40.1],
  [3.8, 41.2],
  [4.5, 42.5],
  [5.4, 44],
  [6.5, 45.7],
  [7.6, 47.4],
  [8.7, 49.1],
  [9.8, 50.8],
  [11, 52.7],
  [12.5, 55.2],
  [14.5, 58.7],
  [16, 62],
];
// locked rooms + far walls that only the final zoom-out sees
const ROOM_TOP = ring(-13.5, -8.5, 6.6, 6.0);
const ROOM_SW = ring(-19, 40.5, 8.2, 8.0);

function ring(cx, cz, rx, rz, n = 28) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]);
  }
  return out;
}

export const POS = {
  gold: [3.6, -5.8],
  bush1: [-3.7, 0.7],
  tower1: [-9.1, 6.6],
  house1: [-3.4, 11.75],
  barracks: [-1.0, 17.8],
  hall: [-11.6, 16.2],
  torch: [-7.9, 15.8],
  pen: [-10.6, 25.7],
  penPad: [-10.0, 25.0],
  tower2: [-1.3, 21.6],
  tower3: [-5.6, 25.6],
  breachMid: [-2.2, 26.3],
};

const STEP = 1.36;

export function buildWorld(root) {
  const W = {};
  // ---- ground ----
  const sm = (pts) => resample(pts, 0.7);
  const mainPoly = [...sm(DEN_TOP), ...sm(EAST).slice(1), ...sm(BREACH).slice(1), ...sm(SOUTH).slice(1), ...sm(BASE_NORTH).reverse().slice(1), ...sm(DEN_LEFT).reverse().slice(1, -1)];
  W.landMain = land(mainPoly, GROUND, { dark: 0x005a50, light: 0x037062, y: 0.0 });
  W.landMain.reveal(1);
  root.add(W.landMain);
  const sheepPoly = [...sm(SHEEP_NE), ...sm(SHEEP_SW).reverse().slice(1), ...sm(BREACH).reverse().slice(1, -1)];
  W.landSheep = land(sheepPoly, GROUND, { dark: 0x005a50, light: 0x037062, y: 0.0 });
  root.add(W.landSheep);

  // ---- walls ----
  const runs = [
    [DEN_LEFT, 1],
    [BASE_NORTH, 2],
    [DEN_TOP, 3],
    [EAST, 4],
    [SOUTH, 6],
    [SHEEP_NE, 7],
    [SHEEP_SW, 8],
    [ROOM_TOP, 9],
    [ROOM_SW, 10],
  ];
  const pil = [];
  const seen = [];
  const add = (x, z, seed, i) => {
    for (const s of seen) if (Math.hypot(s[0] - x, s[1] - z) < 0.75) return -1;
    seen.push([x, z]);
    pil.push({ x: x + (hash(i, seed) - 0.5) * 0.14, z: z + (hash(i, seed + 1) - 0.5) * 0.14, h: 1.05 + hash(i, seed + 2) * 0.7, ry: Math.floor(hash(i, seed + 3) * 6) * (Math.PI / 6) + (hash(i, seed + 4) - 0.5) * 0.2 });
    return pil.length - 1;
  };
  for (const [pts, seed] of runs) resample(pts, STEP).forEach((p, i) => add(p[0], p[1], seed * 17, i));
  W.breachIdx = [];
  resample(BREACH, STEP).forEach((p, i) => {
    if (i === 0) return;
    const k = add(p[0], p[1], 99, i);
    if (k >= 0 && i <= 4) W.breachIdx.push(k);
  });
  W.pillars = pil;
  const proto = hexPillar();
  W.wall = instances(proto, pil.length, { cast: true });
  pil.forEach((p, i) => W.wall.setScale3(i, p.x, 0, p.z, p.ry, 1, p.h, 1));
  W.wall.commit();
  root.add(W.wall);
  W.setPillar = (i, dx, dy, dz, sc, rx = 0) => {
    const p = pil[i];
    W.wall.setScale3(i, p.x + dx, dy, p.z + dz, p.ry + rx, sc, p.h * sc, sc);
  };

  // ---- scenery ----
  const put = (m, x, z, s = 1, ry = 0) => {
    m.position.set(x, 0, z);
    m.scale.setScalar(s);
    m.rotation.y = ry;
    root.add(m);
    return m;
  };
  put(pine(4.6, 1), -3.5, -10.3);
  put(pine(4.2, 2), -1.5, -12.3);
  put(pine(3.6, 3), -4.6, -11.9);
  put(pine(4.4, 4), 9.6, -12.2);
  put(pine(3.8, 5), 11.8, -10.2);
  put(bush('berry', 0.85, 1), -0.1, -11.7);
  put(bush('berry', 0.55, 2), -2.1, -11.0);
  put(grassTuft(1), -2.9, -9.2, 1.3);
  put(grassTuft(2), -3.3, -8.6, 1.1);
  put(bush('plain', 0.38, 3), POS.bush1[0], POS.bush1[1]);
  put(grassTuft(3), POS.bush1[0] - 0.5, POS.bush1[1] + 0.3, 1.3);
  put(grassTuft(4), POS.bush1[0] + 0.3, POS.bush1[1] - 0.4, 1.1);
  put(grassTuft(5), -1.1, 6.2, 1.3);
  put(grassTuft(6), -0.2, 4.9, 1.1);
  put(bush('orange', 0.72, 4), 0.85, 13.9);
  put(grassTuft(7), 1.1, 14.6, 1.2);
  put(bush('plain', 0.6, 9), 0.9, 21.0);
  put(grassTuft(11), -9.6, 4.2, 1.2);
  put(bush('berry', 0.5, 12), -10.6, 4.1);
  // sheep meadow
  W.sheepDeco = new THREE.Group();
  root.add(W.sheepDeco);
  const putS = (m, x, z, s = 1) => {
    m.position.set(x, 0, z);
    m.scale.setScalar(s);
    W.sheepDeco.add(m);
  };
  putS(bush('flower', 0.6, 5), 3.5, 26.2);
  putS(grassTuft(8), 2.7, 26.0, 1.3);
  putS(grassTuft(9), 4.3, 26.9, 1.2);
  putS(bush('plain', 0.45, 6), -2.9, 33.4);
  putS(grassTuft(10), -3.4, 32.9, 1.3);
  putS(grassTuft(12), 5.4, 30.2, 1.2);
  putS(grassTuft(13), 2.2, 39.4, 1.2);

  // ---- gold deposit ----
  const [gx, gz] = POS.gold;
  const pave = groundPatch(6.4, '#5d7a76', 'pave');
  pave.position.set(gx + 0.6, 0.03, gz + 0.6);
  root.add(pave);
  const outer = [
    [-5.0, -2.6, 1.15, 2],
    [-2.7, -5.2, 1.1, 0],
    [0.6, -6.4, 1.5, 0],
    [3.4, -5.6, 1.2, 3],
    [-3.2, -1.2, 0.95, 2],
    [-5.1, -0.6, 0.55, 2],
    [-4.3, 0.9, 0.75, 0],
    [-3.0, 2.6, 0.5, 2],
    [-1.4, 3.3, 0.62, 1],
    [0.8, 3.7, 0.55, 0],
    [-3.7, -4.6, 0.55, 4],
    [-3.3, -3.7, 0.5, 4],
    [5.6, -3.4, 1.0, 1],
    [6.3, -0.8, 1.1, 0],
    [5.9, 1.8, 0.9, 3],
    [4.4, 3.4, 0.8, 1],
    [2.6, 4.2, 0.7, 0],
    [7.4, 0.9, 0.6, 2],
    [7.0, -2.4, 0.6, 4],
    [1.9, -4.7, 0.6, 4],
    [-1.6, -4.2, 0.5, 1],
    [6.6, 3.3, 0.5, 2],
    [-5.9, 1.9, 0.3, 4],
  ];
  W.goldOuter = goldPile(outer.map(([x, z, r, c]) => [gx + x, gz + z, r, c]), 3);
  root.add(W.goldOuter);
  const inner = [
    [-0.9, 0.3, 1.0, 3],
    [0.5, -0.6, 0.9, 1],
    [0.9, 0.9, 1.05, 0],
    [-0.3, 1.4, 0.7, 2],
    [-0.2, -1.3, 0.6, 2],
  ];
  W.goldInner = goldPile(inner.map(([x, z, r, c]) => [gx + x, gz + z, r, c]), 7);
  root.add(W.goldInner);
  const mid = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + hash(i, 4) * 0.3;
    const d = 2.6 + hash(i, 5) * 1.9;
    mid.push([gx + Math.cos(a) * d, gz + Math.sin(a) * d * 0.95, 0.5 + hash(i, 6) * 0.55, i % 7 === 3 ? 4 : i % 4]);
  }
  W.goldMid = goldPile(mid, 11);
  root.add(W.goldMid);
  W.sparkles = [];
  for (let i = 0; i < 16; i++) {
    const s = fxSprite('spark', 0xfff6d0);
    const a = hash(i, 21) * Math.PI * 2;
    const d = Math.sqrt(hash(i, 22)) * 6.2;
    s.userData.p = [gx + Math.cos(a) * d, 0.9 + hash(i, 23) * 1.6, gz + Math.sin(a) * d];
    s.position.set(...s.userData.p);
    root.add(s);
    W.sparkles.push(s);
  }

  // ---- buildings (hidden until built) ----
  const building = (m, [x, z], ry, patchR) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    m.rotation.y = ry;
    g.add(m);
    g.model = m;
    if (patchR) {
      g.patch = groundPatch(patchR, '#c5ae96');
      g.add(g.patch);
    }
    root.add(g);
    return g;
  };
  W.house1 = building(cottage(), POS.house1, 0.67, 2.5);
  W.barracks = building(barracks(), POS.barracks, -0.06, 3.3);
  W.hall = building(stiltHall(), POS.hall, 0.5, 3.9);
  W.pen = building(sheepPen(), POS.pen, 0.84, 0);
  W.torch = torch();
  W.torch.position.set(POS.torch[0], 0, POS.torch[1]);
  root.add(W.torch);
  // far-west extras for the zoom-out
  W.forge = building(cottage({ chimney: true }), POS.house1, 0.67, 2.6);
  W.mill = building(outBuilding('mill'), [-19.5, 24.5], 0.4, 2.6);
  W.westHouse = building(cottage(), [-21.5, 18.5], -0.3, 2.4);
  W.dock = building(outBuilding('dock'), [-14.8, 9.2], 0.3, 0);
  W.hall2 = building(stiltHall(), POS.hall, 0.5, 4.2);
  W.hall2.model.scale.setScalar(1.25);

  W.chunkProto = stoneChunk(2);
  return W;
}
