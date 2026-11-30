// 32.17 – 46.50  Water world, part 3: red raiders arrive over a fenced causeway, the king buys a barracks,
// blue soldiers counter-attack and capture the red camp, the town hall goes up, and the camera pulls out
// over the finished kingdom as night falls.
import * as THREE from 'three';
import { bake, box, group, instances } from '../core/build.js';
import { blobShadow, land, water } from '../core/ground.js';
import { Fence, RED, BLUE } from '../core/fence.js';
import { bubble, fxSprite, label } from '../core/sprites.js';
import { dust, floatUp, pillar, spark, stream } from '../core/fx.js';
import { blueSoldier, king, redSoldier } from '../models/chars.js';
import { barracks as barracksModel, coinStacks, goldRock, house, keep, logWall, mesa, pad, plankStack, ROOF_BLUE, ROOF_RED, stake, tower, townHall } from '../models/props.js';
import { arc, bump, clamp, counter, hash, inPoly, lerp, pop, seg, smooth, track, walker } from '../core/util.js';
import { LOOKS, person } from './kit.js';
import { ISLE, ISLE_C, L1C, L1POLY, L2C, L2POLY, SAND, SAND_O, sc, scCam, scKeys, seaWorld, SPOT, TOWER2 } from './world1.js';

const T0 = 32.17;
const T_BREAK = 33.0;
const T_PAID = 37.3;
const T_BARRACKS = 37.85;
const T_FIGHT = 39.7;
const T_WRECK = 39.77;
const T_FLIP_A = 41.75;
const T_FLIP_C = 41.55;
const T_SHELL = 43.5;
const T_HALL = 43.88;
const T_FAR = 44.6;

// causeway from the red camp (E1) to our grove fence (E0)
const E0 = sc([16.4, -3.4]);
const E1 = sc([23.0, -8.0]);
const CL = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]);
const D = [(E1[0] - E0[0]) / CL, (E1[1] - E0[1]) / CL];
const N = [-D[1], D[0]];
const HALF = 1.55;
const onWay = (s, side = 0) => [E0[0] + D[0] * s + N[0] * side, E0[1] + D[1] * s + N[1] * side];
const CAMP = [E1[0] + D[0] * 6.6 + 0.6, E1[1] + D[1] * 6.6 - 0.4];
const CAMP_R = 6.9;
const HOUSE_A = [CAMP[0] - 3.8, CAMP[1] - 3.2];
const HOUSE_B = [CAMP[0] + 2.9, CAMP[1] - 2.8];
const HOUSE_C = [CAMP[0] + 1.1, CAMP[1] + 3.3];
const HALL = sc([2.8, 8.4]);
const BARR = SPOT.barracks;
const COINPAD = SPOT.pad2;
const G = SPOT.gold;

const heroPath = walker([
  ...scKeys([
    [T0, 5.8, 10.3],
    [32.6, 5.8, 10.3, 90],
    [34.9, 7.6, 10.3, 90],
    [35.72, 7.6, 10.3, 60],
    [36.02, 10.3, 7.6],
    [36.9, 10.3, 7.6, 80],
    [37.25, 9.0, 4.7],
    [37.8, 9.0, 4.7, 180],
    [38.0, 11.2, 6.2],
    [38.3, 11.2, 6.2, 0],
  ]),
  [38.62, BARR[0] + 5.9, BARR[1] - 2.0],
  [39.1, BARR[0] + 5.9, BARR[1] - 2.0, 60],
  [39.6, BARR[0] + 6.2, BARR[1] - 0.8],
  [46.5, BARR[0] + 6.2, BARR[1] - 0.8, 60],
]);

// villagers at the grove
const V1 = sc([10.3, -3.5]);
const V2 = sc([12.0, -3.9]);

// raiders: six along the causeway, then into the grove
const RED_SPOTS = [
  [9.5, -2.7],
  [12.6, -2.6],
  [11.2, -2.4],
  [8.8, -3.0],
  [13.4, -3.9],
  [10.2, -2.2],
].map(sc);
const redPaths = RED_SPOTS.map((sp, i) => {
  const side = ((i % 3) - 1) * 0.8;
  const lag = Math.floor(i / 3) * 1.3 + (i % 3 === 1 ? 0 : 0.5);
  const a = onWay(4.8 + lag, side);
  const b = onWay(0.6 + lag * 0.5, side * 0.7);
  const c = onWay(-1.6, side * 0.5);
  return walker([
    [T0, a[0], a[1]],
    [T_BREAK - 0.05, b[0], b[1]],
    [T_BREAK + 0.4 + i * 0.04, c[0], c[1]],
    [34.0 + i * 0.05, sp[0], sp[1]],
    [38.3, sp[0], sp[1], i % 2 ? 250 : 120],
    [38.31, ...onWay(4.6 + (i % 2) * 0.9, (i % 3) - 1)],
    [41, ...onWay(4.6 + (i % 2) * 0.9, (i % 3) - 1), 235],
  ]);
});

// blue squad: out of the barracks, to the causeway mouth, on to the camp
const N_BLUE = 8;
const bluePaths = Array.from({ length: N_BLUE }, (_, i) => {
  const col = i % 4;
  const row = Math.floor(i / 4);
  const door = [BARR[0] + 1.6, BARR[1] + 0.4];
  const form = [BARR[0] + 1.5 + col * 0.95, BARR[1] - 3.2 + row * 1.4 - col * 0.3];
  // they charge two abreast, strung out along the causeway
  const rank = i >> 1;
  const file = (i % 2) - 0.5;
  const run = onWay(0.4 - rank * 1.85, file * 1.0 + rank * 0.2);
  const mouth = onWay(2.5 - rank * 1.55, file * 0.95);
  const gate = onWay(CL - 0.5 - rank * 0.7, file * 1.1);
  const tgt1 = i < 4 ? [HOUSE_A[0] - 0.6 + col * 0.75, HOUSE_A[1] + 2.5 + (col % 2) * 0.5] : [HOUSE_C[0] - 3.4 + col * 0.7, HOUSE_C[1] + 0.2 + (col % 2) * 0.5];
  const tgt2 = [HOUSE_B[0] - 1.6 + col * 0.8, HOUSE_B[1] + 2.6 + row * 0.8];
  const t0 = 38.32 + i * 0.02;
  return walker([
    [t0, door[0], door[1]],
    [t0 + 0.22, form[0], form[1]],
    [38.75, form[0] + 0.2, form[1]],
    [39.45, run[0], run[1]],
    [T_FIGHT, mouth[0], mouth[1]],
    [T_WRECK, mouth[0], mouth[1], 60],
    [40.08 + rank * 0.06, gate[0], gate[1]],
    [40.55 + col * 0.06, tgt1[0], tgt1[1]],
    [42.0, tgt1[0], tgt1[1], i < 4 ? 180 : 80],
    [42.45, tgt2[0], tgt2[1]],
    [43.1, tgt2[0], tgt2[1], 180],
  ]);
});

const camTrack = track([
  ...scCam([
    [T0, [9.2, 9.4, 42, 41]],
    [32.3, [13.6, 3.4, 42, 41]],
    [32.47, [19.4, -4.9, 42, 41], 'out'],
    [33.0, [17.8, -3.4, 42, 41], 'inout'],
    [33.3, [14.6, -3.5, 42, 41]],
    [33.8, [10.5, -4.1, 42, 41], 'out'],
    [34.96, [10.2, -3.8, 42, 41]],
    [35.1, [7.45, 10.25, 42, 41]],
    [35.7, [7.45, 10.25, 42, 41]],
    [36.02, [9.7, 7.3, 42, 41], 'inout'],
    [36.8, [9.8, 7.1, 42, 41]],
    [37.15, [8.3, 4.1, 42, 41], 'inout'],
    [38.3, [8.3, 4.0, 42, 41]],
    [38.62, [12.9, -5.8, 47, 41], 'inout'],
    [39.0, [12.9, -5.4, 47, 41]],
    [39.4, [16.5, -6.3, 47, 41]],
  ]),
  [40.35, [CAMP[0] - 3.8, CAMP[1] + 0.6, 50, 41], 'inout'],
  [40.75, [CAMP[0] + 0.6, CAMP[1] + 0.2, 50, 41], 'inout'],
  [43.03, [CAMP[0] + 0.8, CAMP[1] + 0.1, 49, 41]],
  ...scCam([
    [43.3, [2.8, 4.6, 51, 41], 'smooth'],
    [44.59, [3.0, 4.5, 50, 41]],
  ]),
  [T_FAR, [-0.5, 0.5, 44, 43]],
  [44.733, [-0.3, 0.2, 46, 43]],
  [44.8, [1.1, -2.0, 70, 46]],
  [44.867, [1.3, -5.6, 109, 49]],
  [44.933, [1.45, -6.0, 120, 50]],
  [45.0, [1.9, -6.5, 148, 50]],
  [45.1, [2.1, -6.4, 153, 50]],
  [46.5, [2.1, -6.2, 150, 50]],
]);

const coinHud = counter([
  [36.0, 25],
  [36.9, 50],
  [37.0, 50],
  [37.7, 0],
]);
const woodHud = counter([
  [43.4, 0],
  [43.5, 114],
  [43.6, 343],
  [43.7, 657],
  [43.75, 800],
]);

let root;
let near;
let far;
let w;
let fences;
let rails;
let campFence;
let hero;
let twr;
let grove;
let yardStack;
let barricade;
let padSwords;
let coinPile;
let barracks;
let v1;
let v2;
let g1;
let g2;
let reds;
let blues;
let redHouses;
let blueHouses;
let hallHouse;
let hallShell;
let hall;
let sprites;
let fx;
let farBits;

const ANNEX = [20.6, -10.8, 4.9];
const TOWN_R = 14.4;
const O_CAMP = [6.6, -23.6, 7.0];

function farWallPts() {
  const [ax, az, ar] = ANNEX;
  const rad = Math.PI / 180;
  const dir = Math.atan2(az, ax) / rad;
  const pts = [];
  const push = (list, cx, cz) => list.forEach((p) => pts.push([p[0], p[1], -Math.atan2(p[1] - cz, p[0] - cx) + Math.PI / 2]));
  push(arc(0, 0, TOWN_R, dir + 7.5, dir + 352.5, 52), 0, 0);
  push(arc(ax, az, ar, dir + 202, dir + 518, 15), ax, az);
  // the walled lane between the two rings
  const d = [Math.cos(dir * rad), Math.sin(dir * rad)];
  const n = [-d[1], d[0]];
  const len = Math.hypot(ax, az);
  for (const side of [-1, 1]) {
    for (let k = 0; k <= 2; k++) {
      const s = lerp(TOWN_R + 0.5, len - ar - 0.5, k / 2);
      pts.push([d[0] * s + n[0] * side * 1.85, d[1] * s + n[1] * side * 1.85, -Math.atan2(d[1], d[0])]);
    }
  }
  return pts;
}

function buildFar() {
  far = new THREE.Group();
  // seen from this high the sea is hazy and pale
  const farSea = water({ color: 0x8fc7ad, deep: 0x84bda3, light: 0x9fd2ba, foam: 0.12 });
  farSea.position.y = 0.01;
  // dusk: the sea goes dark while the lit town keeps its colour
  const dusk = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ color: 0x14232b, transparent: true, opacity: 0, depthWrite: false }));
  dusk.rotation.x = -Math.PI / 2;
  dusk.position.y = 0.02;
  far.add(farSea, dusk);
  const EARTH = 0xd9935a;
  const EARTH_O = { dark: 0xcc844e, light: 0xe2a066 };
  const disc = (cx, cz, r, y, c = SAND, o = SAND_O) => land(arc(cx, cz, r, 0, 360, 48), c, { ...o, y });
  const town = new THREE.Group();
  town.add(disc(0, 0, 14, 0.03, EARTH, EARTH_O));
  const road = new THREE.MeshLambertMaterial({ color: 0xb46c45 });
  for (const [r0, r1] of [
    [3.4, 4.3],
    [7.7, 8.6],
    [12.0, 12.7],
  ]) {
    const path = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), road);
    path.rotation.x = -Math.PI / 2;
    path.position.y = 0.06;
    path.receiveShadow = true;
    town.add(path);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.5;
    const spoke = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 8.6), road);
    spoke.rotation.set(-Math.PI / 2, 0, -a + Math.PI / 2);
    spoke.position.set(Math.cos(a) * 8.1, 0.058, Math.sin(a) * 8.1);
    spoke.receiveShadow = true;
    town.add(spoke);
  }
  const spur = new THREE.Group();
  spur.add(disc(ANNEX[0], ANNEX[1], ANNEX[2] + 0.2, 0.035, EARTH, EARTH_O));
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), new THREE.MeshLambertMaterial({ color: EARTH }));
  lane.rotation.set(-Math.PI / 2, 0, -Math.atan2(ANNEX[1], ANNEX[0]));
  lane.position.set(ANNEX[0] * 0.72, 0.034, ANNEX[1] * 0.72);
  lane.receiveShadow = true;
  spur.add(lane);
  far.add(town, spur, disc(O_CAMP[0], O_CAMP[1], O_CAMP[2] - 0.2, 0.03));
  const oFence = new Fence(arc(O_CAMP[0], O_CAMP[1], O_CAMP[2], 0, 360, 36), { closed: true, band: RED, seed: 5 });
  oFence.update(0);
  far.add(oFence.group);

  // the finished town as the reference lays it out: a loose inner and outer round of cottages, long houses and tall
  // houses about the hall. [x, z, kind (0 cottage, 1 long house, 2 tall house), scale]
  const hb = house({ roof: ROOF_BLUE });
  const kinds = [hb, house({ roof: ROOF_BLUE, w: 3.5, d: 2.1, h: 1.1, chimney: true }), house({ roof: ROOF_BLUE, w: 2.1, d: 2.1, h: 1.9, roofH: 1.3, wall: 0xf4f1ea })];
  const spots = [
    [-11.0, 0.9, 1, 0.82],
    [-5.7, 0.9, 0, 0.78],
    [-8.7, -4.6, 0, 0.78],
    [-3.8, -3.6, 0, 0.74],
    [2.3, -9.6, 1, 0.84],
    [1.9, -4.7, 0, 0.76],
    [5.4, 1.4, 0, 0.78],
    [10.3, 0.3, 2, 0.9],
    [8.1, 6.8, 1, 0.76],
    [1.9, 10.2, 0, 0.8],
    [-2.3, 6.3, 0, 0.76],
    [-8.0, 7.9, 2, 0.84],
    [-3.5, 11.6, 0, 0.6],
    [-11.4, -2.6, 0, 0.5],
    [-1.9, -9.4, 0, 0.66],
    [7.6, -6.2, 0, 0.62],
  ];
  const houses = new THREE.Group();
  kinds.forEach((proto, kind) => {
    const list = spots.map((p, i) => [p, i]).filter(([p]) => p[2] === kind);
    const inst = instances(proto, list.length);
    // doors look to the hall, give or take
    list.forEach(([p, i], j) => inst.set(j, p[0], 0, p[1], Math.atan2(-p[0], -p[1]) + (hash(i, 6) - 0.5) * 1.1 + (hash(i, 4) < 0.3 ? 1.571 : 0), p[3] * 1.16));
    inst.commit();
    houses.add(inst);
  });
  const hallFar = townHall();
  hallFar.scale.set(1.05, 1.75, 1.05);
  town.add(houses, hallFar);
  // odds and ends between the houses: a stone keep, a windmill, a field, carts and trees
  const bits = new THREE.Group();
  bits.add(box(2.2, 1.6, 1.8, 0x62636f, { x: -5.3, y: 0.8, z: -9.6, ry: 0.4 }), box(1.2, 2.6, 1.2, 0x70727e, { x: -4.3, y: 1.3, z: -8.9, ry: 0.9 }), box(1.0, 2.1, 1.0, 0x6a6c78, { x: -6.4, y: 1.05, z: -8.8, ry: 0.2 }));
  bits.add(box(1.0, 2.0, 1.0, 0xf2ead8, { x: -9.2, y: 1.0, z: -6.4 }));
  for (const rz of [0.5, 2.07]) bits.add(box(3.0, 0.42, 0.1, 0xffffff, { x: -9.2, y: 2.1, z: -5.8, rz, outline: false }));
  bits.add(box(3.4, 0.12, 2.6, 0xd9b44a, { x: -10.4, y: 0.1, z: 3.9, ry: 0.25, outline: false }));
  for (let i = 0; i < 6; i++) bits.add(box(3.2, 0.2, 0.16, 0x7fae45, { x: -10.4 + Math.sin(0.25) * (i - 2.5) * 0.42, y: 0.2, z: 3.9 + Math.cos(0.25) * (i - 2.5) * 0.42, ry: 0.25, outline: false }));
  for (let i = 0; i < 16; i++) {
    const a = hash(i, 21) * 6.283;
    const r = 2.6 + hash(i, 22) * 10.4;
    const c = [0xf2ead8, 0x8a5a3a, 0x3f9a55, 0xe8c15a][i % 4];
    bits.add(box(0.7, i % 4 === 2 ? 1.5 : 0.7, 0.7, c, { x: Math.cos(a) * r, y: i % 4 === 2 ? 0.75 : 0.35, z: Math.sin(a) * r, ry: a, outline: false }));
  }
  town.add(bake(bits));
  const spurHouses = instances(hb, 3);
  spurHouses.set(0, ANNEX[0] - 1.6, 0, ANNEX[1] - 1.4, 0.4, 0.7);
  spurHouses.set(1, ANNEX[0] + 1.9, 0, ANNEX[1] + 0.2, 2.0, 0.66);
  spurHouses.set(2, ANNEX[0] - 0.4, 0, ANNEX[1] + 2.4, 1.2, 0.5);
  spurHouses.commit();
  far.add(spurHouses);
  const hr = house({ roof: ROOF_RED });
  const rh = instances(hr, 3);
  rh.set(0, O_CAMP[0] - 3.0, 0, O_CAMP[1] + 1.6, 0.5, 0.95);
  rh.set(1, O_CAMP[0] + 3.2, 0, O_CAMP[1] + 0.6, -0.5, 0.95);
  rh.set(2, O_CAMP[0] - 0.2, 0, O_CAMP[1] - 2.6, 0, 1.05);
  rh.commit();
  far.add(rh);

  // sandstone mesas, washed out by the haze
  for (const [x, z, sx, sz, seed] of [
    [-14, -31, 15, 10, 1],
    [14, -35, 9, 7, 3],
    [3, -45, 7, 5, 2],
    [29, -20, 5, 4, 4],
    [-27, -9, 6, 5, 5],
    [27, 12, 4, 4, 6],
    [-23, 20, 6, 5, 7],
    [19, 6.5, 2.4, 2.1, 8],
    [-3, 23, 2.4, 2.2, 9],
    [-7, -16.5, 3, 2.3, 10],
  ]) {
    const m = bake(
      group(
        box(sx * 1.2, 1.0, sz * 1.2, 0xbf7f66, { y: 0.5, ry: hash(seed, 1) * 0.5 }),
        box(sx, 2.6, sz, 0xcd8e72, { y: 1.3, ry: hash(seed, 2) * 0.4 }),
        box(sx * 0.62, 1.6, sz * 0.6, 0xd89c80, { y: 3.3, x: (hash(seed, 3) - 0.5) * sx * 0.3, z: (hash(seed, 5) - 0.5) * sz * 0.2, ry: hash(seed, 4) }),
      ),
    );
    m.position.set(x, -0.2, z);
    far.add(m);
  }

  // stone ring that goes up round the finished kingdom, a turret every few spans
  const span = bake(group(box(1.9, 1.5, 0.7, 0xc3c7d2, { y: 0.75 }), box(0.5, 0.4, 0.8, 0xdde0e8, { x: -0.6, y: 1.7, outline: false }), box(0.5, 0.4, 0.8, 0xdde0e8, { x: 0.6, y: 1.7, outline: false })));
  const turret = bake(group(box(1.0, 2.1, 1.0, 0xcdd1db, { y: 1.05 }), box(1.25, 0.35, 1.25, 0xe4e7ee, { y: 2.25 })));
  const ringPts = farWallPts();
  const wall = instances(span, ringPts.length);
  const turretAt = ringPts.map((_, i) => i).filter((i) => i % 3 === 0);
  const turrets = instances(turret, turretAt.length);
  const lit = spots.filter((p) => p[3] > 0.7).concat([[0, 0, 2]]);
  const glows = Array.from({ length: lit.length + 6 }, () => fxSprite('glow', 0xff8a2a));
  glows.forEach((gl) => far.add(gl));
  far.add(wall, turrets);
  farBits = { town, spur, spurHouses, wall, turrets, turretAt, ringPts, glows, lit, farSea, dusk };
  return far;
}

function build() {
  root = new THREE.Group();
  w = seaWorld(root, { range: 34 });
  near = new THREE.Group();
  root.add(near, buildFar());

  // ground: island + both lobes + causeway + red camp
  near.add(land(ISLE, SAND, SAND_O), land(L1POLY, SAND, { ...SAND_O, y: 0.026 }), land(L2POLY, SAND, { ...SAND_O, y: 0.032 }));
  const way = [onWay(-0.8, HALF), onWay(CL + 1, HALF), onWay(CL + 1, -HALF), onWay(-0.8, -HALF)];
  near.add(land(way, SAND, { ...SAND_O, y: 0.036 }), land(arc(CAMP[0], CAMP[1], CAMP_R - 0.2, 0, 360, 40), SAND, { ...SAND_O, y: 0.03 }));

  // fences
  const fIsle = new Fence(ISLE_C, { closed: true, seed: 11 });
  const f1 = new Fence(L1C, { seed: 21 });
  const f2 = new Fence(L2C, { seed: 31 });
  for (let i = 0; i < fIsle.n; i++) if (inPoly(fIsle.pts[i][0], fIsle.pts[i][1], L1POLY) || inPoly(fIsle.pts[i][0], fIsle.pts[i][1], L2POLY)) fIsle.gone[i] = -1e9;
  const across = (p) => {
    const dx = p[0] - E0[0];
    const dz = p[1] - E0[1];
    return [dx * D[0] + dz * D[1], dx * N[0] + dz * N[1]];
  };
  for (let i = 0; i < f1.n; i++) {
    if (inPoly(f1.pts[i][0], f1.pts[i][1], L2POLY) && i > 3) f1.gone[i] = -1e9;
    const [s, n] = across(f1.pts[i]);
    if (Math.abs(s) < 2.2 && Math.abs(n) < HALF - 0.2) f1.gone[i] = T_BREAK + Math.abs(n) * 0.05;
  }
  rails = [1, -1].map((side) => {
    const f = new Fence([onWay(CL + 0.4, side * HALF), onWay(CL * 0.5, side * HALF), onWay(0.1, side * HALF)], { band: RED, sink: 0.05, seed: 40 + side });
    f.buildOver([
      [T0 - 2, 0],
      [T0 + 0.05, 0.62],
      [T_BREAK - 0.1, 1],
    ]);
    return f;
  });
  const campPts = arc(CAMP[0], CAMP[1], CAMP_R, 0, 360, 44).slice(0, -1);
  campFence = new Fence(campPts, { closed: true, band: RED, seed: 51 });
  for (let i = 0; i < campFence.n; i++) {
    const [s, n] = across(campFence.pts[i]);
    if (Math.abs(n) < HALF - 0.25 && s < CL + 3) campFence.gone[i] = -1e9;
  }
  fences = [fIsle, f1, f2, ...rails, campFence];
  for (const f of fences) near.add(f.group);

  hero = king({ scale: 1.12 });
  hero.scale.set(1.55, 1.1, 0.95);
  hero.add(blobShadow(0.8, 0.25));
  near.add(hero);

  twr = tower();
  twr.position.set(TOWER2[0], 0, TOWER2[1]);
  twr.scale.set(1.5, 1.15, 1.5);
  twr.archer.rotation.y = 2.6;
  near.add(twr);

  grove = SPOT.grove.map((p, i) => {
    const s = stake(5.3 + (i % 3) * 0.6, i + 11, 0.37);
    s.position.set(p[0], 0, p[1]);
    near.add(s);
    return s;
  });
  const yardPad = pad('none', null, 4.5);
  yardPad.position.set(SPOT.yard[0], 0.045, SPOT.yard[1]);
  yardPad.rotation.y = 0.3;
  yardStack = plankStack(8, 3.0, 2.6);
  yardStack.position.set(SPOT.yard[0], 0.05, SPOT.yard[1]);
  yardStack.rotation.y = 0.3;
  near.add(yardPad, yardStack);

  barricade = new THREE.Group();
  for (const [x, ry] of [
    [-1.05, 0.22],
    [1.05, -0.3],
  ]) {
    const wall = logWall(9, 2.0);
    wall.position.x = x;
    wall.rotation.y = ry;
    barricade.add(wall);
  }
  barricade.position.set(onWay(3.6)[0], 0, onWay(3.6)[1]);
  barricade.rotation.y = Math.atan2(D[0], D[1]);
  near.add(barricade);

  const gold = goldRock(3.1, 3);
  gold.position.set(G[0], 0, G[1]);
  near.add(gold);

  padSwords = pad('swords', 50, 3.0);
  padSwords.position.set(BARR[0], 0.05, BARR[1]);
  padSwords.rotation.y = 0.3;
  const coinPad = pad('none', null, 3.0);
  coinPad.position.set(COINPAD[0], 0.05, COINPAD[1]);
  coinPad.rotation.y = 0.3;
  coinPile = coinStacks(4, 7, 3);
  coinPile.scale.setScalar(1.7);
  coinPile.position.set(COINPAD[0], 0.06, COINPAD[1]);
  coinPile.rotation.y = 0.3;
  near.add(padSwords, coinPad, coinPile);

  barracks = barracksModel({ roof: ROOF_BLUE });
  barracks.position.set(BARR[0] - 1.4, 0, BARR[1] + 0.5);
  barracks.rotation.y = 0.45;
  near.add(barracks);

  v1 = person(LOOKS.blond, 'axe');
  v2 = person(LOOKS.dark, 'axe');
  g1 = person(LOOKS.brown, 'pick');
  g2 = person(LOOKS.white, 'pick');
  for (const v of [v1, v2, g1, g2]) v.scale.setScalar(1.15);
  near.add(v1, v2, g1, g2);

  reds = redPaths.map(() => {
    const r = redSoldier();
    r.scale.setScalar(1.15);
    near.add(r);
    return r;
  });
  blues = bluePaths.map(() => {
    const b = blueSoldier();
    b.scale.setScalar(1.3);
    near.add(b);
    return b;
  });

  const mkHouse = (roofC, pos, ry, kind) => {
    const h = kind === 'keep' ? keep({ roof: roofC }) : barracksModel({ roof: roofC });
    h.position.set(pos[0], 0, pos[1]);
    h.rotation.y = ry;
    h.scale.setScalar(kind === 'keep' ? 1.45 : 0.85);
    near.add(h);
    return h;
  };
  redHouses = [mkHouse(ROOF_RED, HOUSE_A, 0.5), mkHouse(ROOF_RED, HOUSE_B, -0.3, 'keep'), mkHouse(ROOF_RED, HOUSE_C, -0.6)];
  blueHouses = [mkHouse(ROOF_BLUE, HOUSE_A, 0.5), mkHouse(ROOF_BLUE, HOUSE_B, -0.3, 'keep'), mkHouse(ROOF_BLUE, HOUSE_C, -0.6)];

  hallHouse = keep({ roof: ROOF_BLUE });
  hallShell = townHall({ shell: true });
  hall = townHall();
  for (const h of [hallHouse, hallShell, hall]) {
    h.position.set(HALL[0], 0, HALL[1]);
    h.rotation.y = 0.35;
    near.add(h);
  }

  sprites = {
    scared1: bubble('😱', 2.2),
    scared2: bubble('😱', 2.2),
    ghost: label('👻', { size: 1.3, stroke: 'rgba(0,0,0,0)' }),
    angry: bubble('😡', 2.4),
    wow: bubble('😮', 2.5),
  };
  near.add(...Object.values(sprites));

  fx = {
    breach: dust(10, 0xfff0d0),
    hits: [spark(0xffffff), spark(0xffd0c0), spark(0xffffff)],
    collect: stream(12),
    collectGlow: spark(0xffe9a0, 'glow'),
    pay: stream(12),
    barracksFlash: pillar(0xcfe4ff),
    barracksPuff: dust(10, 0xffffff),
    fight: [dust(10, 0xf2e6d0), dust(10, 0xf2e6d0), dust(8, 0xf2e6d0)],
    clash: [spark(0xffffff), spark(0xfff0a0), spark(0xffffff)],
    wreck: dust(10, 0xe9d2b0),
    flipA: pillar(0x9fc8ff),
    flipC: pillar(0x9fc8ff),
    flipPuff: [dust(8, 0xffffff), dust(8, 0xffffff)],
    shellFlash: pillar(0xffffff),
    shellPuff: [dust(10, 0xffffff), dust(10, 0xffffff), dust(8, 0xffffff)],
    hallFlash: pillar(0xfff2b0),
  };
  for (const v of Object.values(fx)) for (const o of Array.isArray(v) ? v : [v]) near.add(o);
  return root;
}

function updateFar(t) {
  const F = farBits;
  F.farSea.tick(t);
  // the kingdom spreads to its full size, then the stone wall rises round it
  const g = lerp(0.8, 1, smooth(seg(t, 44.75, 44.95)));
  F.town.scale.set(g, 1, g);
  const spurIn = pop(t, 45.0, 0.2);
  F.spur.visible = F.spurHouses.visible = spurIn > 0;
  const n = F.ringPts.length;
  F.ringPts.forEach((p, i) => F.wall.set(i, p[0], 0, p[1], p[2], pop(t, 44.98 + (i / n) * 0.14, 0.18)));
  F.wall.commit();
  F.turretAt.forEach((i, k) => {
    const p = F.ringPts[i];
    F.turrets.set(k, p[0], 0, p[1], p[2], pop(t, 45.0 + (i / n) * 0.14, 0.18));
  });
  F.turrets.commit();
  const night = seg(t, 45.4, 46.3);
  F.dusk.material.opacity = night * 0.5;
  const nl = F.lit.length;
  F.glows.forEach((gl, i) => {
    const p = i < nl ? F.lit[i] : i < nl + 3 ? [O_CAMP[0] + [-3, 3.2, -0.2][i - nl], O_CAMP[1] + [1.6, 0.6, -2.6][i - nl]] : [ANNEX[0] + [-1.6, 1.9, -0.4][i - nl - 3], ANNEX[1] + [-1.4, 0.2, 2.4][i - nl - 3]];
    gl.visible = night > 0.1;
    gl.position.set(p[0], 1.2, p[1] + 1.5);
    gl.scale.setScalar(3.8 * night * (0.9 + Math.sin(t * 7 + i) * 0.1));
    gl.material.opacity = 0.8 * night;
  });
}

function update(t, env) {
  twr.visible = t >= 43.1;
  env.bg(0x35b3a0);
  w.sea.tick(t);
  const c = camTrack(t);
  env.cam({ target: [c[0], c[1]], dist: c[2], pitch: c[3], fov: 30 });
  w.rig.follow(c[0], c[1]);
  env.hud([
    ['coin', t < 36 ? 25 : coinHud(t)],
    ['wood', woodHud(t)],
  ]);
  env.alarm(t < 35.6 ? (0.42 + Math.sin(t * 7) * 0.16) * (1 - seg(t, 35.0, 35.6)) * seg(t, T0 - 0.01, T0 + 0.15) : 0);

  const isFar = t >= T_FAR;
  const night = isFar ? seg(t, 45.4, 46.3) : 0;
  w.rig.sun.intensity = lerp(1.75, 0.5, night);
  w.rig.hemi.intensity = lerp(1.35, 0.62, night);
  w.rig.hemi.color.setHex(night > 0 ? 0xb9a2d8 : 0xffffff);
  near.visible = !isFar;
  w.props.visible = !isFar;
  far.visible = isFar;
  if (isFar) {
    updateFar(t);
    env.dim(night * 0.16, '#141026');
    return;
  }

  for (const f of fences) f.update(t);

  // king
  const h = heroPath(t);
  hero.visible = t < 32.6 || t >= 34.95;
  hero.position.set(h.x, 0, h.z);
  hero.rotation.y = h.angle;
  hero.pose({ walk: h.dist, moving: h.moving, t });

  // woodcutters under attack
  const panic = t >= 33.6;
  const dead1 = t >= 34.5;
  const gone = t >= 38.3;
  v1.visible = !gone;
  v2.visible = !gone;
  v1.position.set(V1[0], 0, V1[1]);
  v2.position.set(V2[0] + (panic ? Math.sin(t * 9) * 0.25 : 0), 0, V2[1]);
  v1.rotation.y = panic ? 1.2 : 2.9;
  v2.rotation.y = panic ? Math.sin(t * 5) * 1.2 : 4.3;
  if (dead1) v1.use(false, { t, lie: 1 });
  else v1.use(!panic, panic ? { t, cheer: 1 } : { t, swing: t / 0.54 });
  v2.use(!panic, panic ? { t, cheer: 1 } : { t, swing: t / 0.54 + 0.5 });
  sprites.wow.position.set(h.x, 2.7, h.z);
  sprites.wow.show(t, 31.6, 32.34);
  sprites.scared1.position.set(V1[0], 2.5, V1[1]);
  sprites.scared1.show(t, 33.65, 34.5);
  sprites.scared2.position.set(v2.position.x, 2.5, V2[1]);
  sprites.scared2.show(t, 33.75, 35.0);
  floatUp(sprites.ghost, t, 34.5, V1[0], 1.0, V1[1], { rise: 1.6, dur: 1.4 });

  // miners
  const m1 = sc([10.2, 9.2]);
  const m2 = sc([7.3, 11.7]);
  g1.position.set(m1[0], 0, m1[1]);
  g1.rotation.y = 2.6;
  g1.use(true, { t, swing: t / 0.6 });
  g2.position.set(m2[0], 0, m2[1]);
  g2.rotation.y = 1.57;
  g2.use(true, { t, swing: t / 0.5 + 0.4 });

  // raiders
  const fighting = t >= T_FIGHT && t < T_WRECK;
  reds.forEach((r, i) => {
    const p = redPaths[i](t);
    const atGate = t >= 38.31;
    r.visible = atGate ? i < 3 && t < T_WRECK + 0.05 : true;
    r.position.set(p.x, 0, p.z);
    r.rotation.y = p.angle;
    const striking = !p.moving && t > 33.7;
    r.pose(striking ? { t, swing: t / 0.45 + i * 0.37 } : { walk: p.dist, moving: p.moving, t });
  });
  yardStack.rotation.z = t > 33.9 && t < 38.3 ? Math.sin(t * 31) * 0.012 : 0;
  barricade.visible = t >= 38.3 && t < T_WRECK;
  barricade.rotation.z = Math.sin(t * 37) * 0.02;
  fx.breach.play(t, T_BREAK, E0[0], E0[1], { spread: 1.6, size: 2, dur: 0.5, y: 0.6 });
  fx.hits.forEach((s, i) => {
    const sp = RED_SPOTS[i];
    const beat = 33.9 + Math.floor((t - 33.9) / 0.45) * 0.45 + i * 0.15;
    s.play(t, beat, sp[0] + (i === 0 ? -0.6 : 0.3), 1.2, sp[1] - 0.7, { size: 1.6, dur: 0.2 });
    if (t < 33.9 || t >= 38.3) s.visible = false;
  });

  // income pile → king → barracks pad
  const back = [h.x, 1.6, h.z];
  fx.collect.play(t, { t0: 36.0, t1: 36.85, from: [COINPAD[0], 1.8, COINPAD[1]], to: back, arc: 1.6, dur: 0.3 });
  fx.collectGlow.play(t, 36.0 + Math.floor((t - 36.0) / 0.3) * 0.3, COINPAD[0], 1.6, COINPAD[1], { size: 3, dur: 0.3, spin: 0 });
  if (t < 36.0 || t > 36.9) fx.collectGlow.visible = false;
  fx.pay.play(t, { t0: 37.0, t1: 37.65, from: back, to: [BARR[0], 0.1, BARR[1]], arc: 1.2, dur: 0.3 });
  const built = t >= T_BARRACKS;
  padSwords.visible = !built;
  padSwords.state(t >= T_PAID ? 'paid' : 'idle');
  const pp = 1 + (t >= T_PAID ? 0.22 + Math.sin((t - T_PAID) * 16) * 0.04 + bump(t, T_PAID, T_PAID + 0.25) * 0.15 : 0);
  padSwords.scale.set(pp, 1, pp);
  const bs = pop(t, T_BARRACKS, 0.3) * 1.25;
  barracks.visible = built;
  barracks.scale.set(bs, bs * (1 + bump(t, T_BARRACKS, T_BARRACKS + 0.35) * 0.15), bs);
  fx.barracksFlash.play(t, T_BARRACKS - 0.05, BARR[0], BARR[1], { w: 4, h: 7, dur: 0.6 });
  fx.barracksPuff.play(t, T_BARRACKS, BARR[0], BARR[1], { spread: 2.4, size: 2, dur: 0.5, y: 0.5 });
  sprites.angry.position.set(h.x, 2.8, h.z);
  sprites.angry.show(t, 35.05, 35.85);

  // blue squad
  blues.forEach((b, i) => {
    const p = bluePaths[i](t);
    b.visible = t >= bluePaths[i].keys[0][0];
    b.position.set(p.x, 0, p.z);
    b.rotation.y = p.angle;
    const striking = !p.moving && ((t > T_FIGHT && t < T_WRECK) || t > 40.85);
    b.pose(striking ? { t, swing: t / 0.4 + i * 0.3 } : { walk: p.dist, moving: p.moving, t });
    b.scale.setScalar(1.0 * pop(t, bluePaths[i].keys[0][0], 0.2));
  });
  const mouth = onWay(3.4);
  fx.fight.forEach((d, i) => d.play(t, T_FIGHT + i * 0.1 + Math.floor(clamp(t - T_FIGHT - i * 0.1, 0, 0.3) / 0.2) * 0.2, mouth[0] - 0.4 + i * 0.5, mouth[1] + (i - 1) * 0.6, { spread: 1.4, size: 1.8, dur: 0.45, y: 0.7 }));
  fx.clash.forEach((s, i) => {
    s.play(t, T_FIGHT + i * 0.1 + Math.floor(Math.max(0, t - T_FIGHT) / 0.25) * 0.25, mouth[0] + (i - 1) * 0.7, 1.3, mouth[1] + (i - 1) * 0.4, { size: 1.8, dur: 0.2 });
    if (!fighting) s.visible = false;
  });
  fx.wreck.play(t, T_WRECK, mouth[0], mouth[1], { spread: 2, size: 2.4, dur: 0.6, y: 1.2 });

  // red camp captured house by house
  const flips = [T_FLIP_A, 42.92, T_FLIP_C];
  redHouses.forEach((hs, i) => {
    const flipped = t >= flips[i];
    hs.visible = !flipped;
    const hit = t > 40.9 && !flipped && (i !== 1 || t > 42.5);
    hs.rotation.z = hit ? Math.sin(t * 40) * 0.012 : 0;
    if (blueHouses[i]) {
      blueHouses[i].visible = flipped;
      const s = (i === 1 ? 1.45 : 0.85) * (1 + bump(t, flips[i], flips[i] + 0.3) * 0.12);
      blueHouses[i].scale.set(s, s, s);
    }
  });
  fx.flipA.play(t, T_FLIP_A - 0.05, HOUSE_A[0], HOUSE_A[1], { w: 4.5, h: 6, dur: 0.6 });
  fx.flipC.play(t, T_FLIP_C - 0.05, HOUSE_C[0], HOUSE_C[1], { w: 4.5, h: 6, dur: 0.6 });
  fx.flipPuff[0].play(t, T_FLIP_A, HOUSE_A[0], HOUSE_A[1], { spread: 2, size: 2, dur: 0.5, y: 0.5 });
  fx.flipPuff[1].play(t, T_FLIP_C, HOUSE_C[0], HOUSE_C[1], { spread: 2, size: 2, dur: 0.5, y: 0.5 });

  // town hall
  const home = t >= 43.12;
  hallHouse.visible = t >= 38.6 && t < T_SHELL;
  hallHouse.scale.setScalar(1.75);
  hallShell.visible = t >= T_SHELL && t < T_HALL;
  const ss = pop(t, T_SHELL, 0.3) * 1.1;
  hallShell.scale.set(ss, ss * 1.6 * (0.75 + 0.25 * seg(t, T_SHELL, T_HALL)), ss);
  hall.visible = t >= T_HALL;
  const hs2 = 1.05 * (1 + bump(t, T_HALL, T_HALL + 0.35) * 0.12);
  hall.scale.set(hs2, hs2 * 1.7, hs2);
  fx.shellFlash.play(t, T_SHELL - 0.05, HALL[0], HALL[1], { w: 4.5, h: 6, dur: 0.5 });
  fx.shellPuff.forEach((d, i) => d.play(t, T_SHELL + i * 0.17, HALL[0] + (i - 1) * 1.9, HALL[1] + 1.4, { spread: 1.2, size: 1.8, dur: 0.5, y: 0.5 }));
  fx.hallFlash.play(t, T_HALL - 0.05, HALL[0], HALL[1], { w: 5, h: 8, dur: 0.6 });
  // by now every band in view is blue again
  if (home) for (const f of rails) f.setBand(BLUE);
  else for (const f of rails) f.setBand(RED);
}

export default { name: 'raid', start: 32.17, end: 46.5, build, update };
