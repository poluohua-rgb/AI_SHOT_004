// 126.00 – 131.37  End card: the hammer knight slams the ground, the castle assembles itself piece by piece,
// the golden crest and the 奔奔王国 title drop in.
import * as THREE from 'three';
import { lights } from '../core/build.js';
import { dust, ring, spark } from '../core/fx.js';
import { clamp, DEG, easeOut, hash, lerp, pop, rng, seg, smooth, track } from '../core/util.js';
import { BACK, backdrop, builder, castle, crest, fallenLog, meadow, pathDist, pine, sunRays, tufts } from '../models/endcard-models.js';
import { titleGlyph } from '../models/endcard-models.js';

const FOV = 30;
const TAN = Math.tan((FOV / 2) * DEG);
const CUT = 126.34;

// camera: [target x, y, z, dist, pitch]
const camTrack = track([
  [126.0, [0.82, 2.34, 0.9, 13, -3.1]],
  [126.22, [0.82, 2.34, 0.9, 13, -3.1]],
  [126.31, [0.42, 2.34, 0.9, 13.6, -3.1]],
  [126.38, [-0.19, 4.55, 0, 26.9, -3.97], 'out'],
  [129.02, [-0.19, 4.55, 0, 26.9, -3.97]],
  [129.5, [-0.18, 4.58, 0, 25.1, -3.97], 'inout'],
]);
// backdrop: [dy px, scale, ray opacity]
const backTrack = track([
  [126.0, [-22, 1, 0]],
  [126.3, [-22, 1, 0]],
  [126.38, [0, 1, 0.3]],
  [129.02, [0, 1, 0.3]],
  [129.5, [7, 1.03, 0.25], 'inout'],
]);

const ROAD_CLOSE = [
  [-9, -1.2, -1.6, -1.2, 3.3],
  [0.23, -4.5, 0.41, -12.7, 0.55],
  [0.41, -12.7, -0.62, -23, 0.55],
  [-0.62, -23, 0.2, -70, 0.6],
];
const ROAD_WIDE = [
  [-9, 0.85, 1.9, 0.85, 1.05],
  [1.9, 1.2, 2.0, 4, 0.7],
  [2.0, 4, 2.6, 9, 0.95],
  [2.6, 9, 3.2, 16, 1.2],
  [0.2, -1.5, 0.2, -9, 0.6],
  [0.2, -9, -0.9, -17, 0.6],
  [-0.9, -17, 0.3, -24, 0.6],
  [0.3, -24, 0.6, -70, 0.7],
];

// knight
const KZ = 0.9;
const knightX = track([
  [126.0, 0.72],
  [126.07, 1.09],
  [126.3, 1.09],
  [126.37, 2.2],
  [128.3, 2.2],
  [128.6, 2.3],
]);
const angTrack = track([
  [126.0, 190],
  [126.07, 150],
  [126.2, 152],
  [126.233, -12],
  [126.53, -12],
  [126.63, -20],
  [126.7, 150],
  [126.75, 160],
  [126.97, 160],
  [127.0, 110],
  [127.033, -12],
  [127.3, -12],
  [127.34, -5],
  [127.367, 95],
  [127.4, 125],
  [127.433, 155],
  [127.47, 160],
  [127.8, 160],
  [127.833, 95],
  [127.867, -10],
  [128.1, -10],
  [128.2, -28],
]);
const wristTrack = track([
  [126.0, 40],
  [126.07, 72],
  [126.2, 75],
  [126.233, 0],
  [126.63, 0],
  [126.7, 55],
  [126.75, 75],
  [126.97, 75],
  [127.0, 20],
  [127.033, 0],
  [127.367, 0],
  [127.433, 30],
  [127.47, 75],
  [127.8, 75],
  [127.833, 10],
  [127.867, 0],
]);
const bendTrack = track([
  [126.0, 28],
  [126.07, -8],
  [126.2, -12],
  [126.233, 68],
  [126.53, 68],
  [126.63, 45],
  [126.7, 0],
  [126.77, -12],
  [126.97, -14],
  [127.0, -5],
  [127.033, 80],
  [127.23, 80],
  [127.3, 55],
  [127.367, 5],
  [127.47, -10],
  [127.55, -12],
  [127.6, -38],
  [127.8, -38],
  [127.833, 30],
  [127.867, 86],
  [128.1, 82],
  [128.2, 40],
  [128.3, 10],
  [128.4, 0],
]);
const liftTrack = track([
  [127.55, 0],
  [127.6, 0.42],
  [127.8, 0.46],
  [127.833, 0.4],
  [127.867, 0.22],
  [128.1, 0.14],
  [128.17, 0],
]);
const legsTrack = track([
  [127.0, 0],
  [127.033, 35],
  [127.23, 35],
  [127.3, 0],
  [127.55, 0],
  [127.6, -50],
  [127.8, -50],
  [127.867, 60],
  [128.1, 55],
  [128.2, 0],
]);
const yawTrack = track([
  [128.2, -90],
  [128.32, 0, 'smooth'],
]);
const restTrack = track([
  [128.3, [0.05, 0.6, 1.0]],
  [128.45, [0.25, 0.55, 0.8]],
  [128.56, [0.66, 0.1, 0.2], 'smooth'],
  [128.66, [0.68, 0.06, 0.07], 'smooth'],
]);
const T_IDLE = 128.27;
const SLAMS = [126.233, 126.38, 127.04, 127.87];

// title: glyph, face box in the final frame (px), landing time, draw order
const TITLE = [
  ['奔', 46, 112.4, 145, 208, 129.2, 2],
  ['奔', 149, 124, 232, 209, 129.3, 1],
  ['王', 236, 121, 309, 196, 129.36, 0],
  ['国', 312.4, 127, 391, 208, 129.44, 3],
];

let root;
let rig;
let back;
let rays;
let backRig;
let ground;
let tuftsClose;
let tuftsWide;
let knight;
let slabBlock;
let keep;
let P;
let emblem;
let titleRig;
let glyphs;
let fx;
let props;

function scatter(road, seed, region, n, extra = []) {
  const r = rng(seed);
  const out = [...extra];
  for (let i = 0; i < n; i++) {
    const x = lerp(region[0], region[1], r());
    const z = lerp(region[2], region[3], r());
    const d = pathDist(road, x, z);
    const keepIt = d > 0.02 && (d < 0.45 || r() < 0.07);
    if (keepIt) out.push([x, z, 0.8 + r() * 0.5]);
  }
  return out;
}

function build() {
  root = new THREE.Group();
  rig = lights(root, { dir: [-7, 11, 13], range: 13, hemi: 1.55, sun: 1.85, ground: 0x9aa58c });

  backRig = new THREE.Group();
  back = backdrop();
  rays = sunRays();
  backRig.add(back, rays);
  root.add(backRig);

  ground = meadow(ROAD_WIDE);
  root.add(ground);
  tuftsClose = tufts(scatter(ROAD_CLOSE, 3, [-5, 6, -8, 6], 900));
  const clump = [];
  for (let i = 0; i < 26; i++) clump.push([2.95 + hash(i, 1) * 0.9, 0.35 + hash(i, 2) * 1.7, 1.1 + hash(i, 3) * 0.5]);
  tuftsWide = tufts(scatter(ROAD_WIDE, 5, [-9, 9, -6, 9], 2600, clump), 7);
  root.add(tuftsClose, tuftsWide);

  props = new THREE.Group();
  const trees = [
    [6.3, -30, 2.9, 0],
    [9.5, -42, 3.4, 1],
    [-16, -40, 3.0, 1],
    [-13, -48, 3.6, 1],
    [12.5, -34, 2.6, 0],
    [-5.2, -52, 3.2, 1],
  ];
  for (const [x, z, h, tint] of trees) {
    const p = pine(h, tint);
    p.position.set(x, 0, z);
    props.add(p);
  }
  const log = fallenLog();
  log.position.set(-3.75, 0.2, 4.6);
  log.rotation.y = 0.5;
  props.add(log);
  root.add(props);

  knight = builder({ scale: 1.04 });
  root.add(knight);

  // the first slab that rises next to the knight before the camera pulls back
  slabBlock = new THREE.Mesh(new THREE.BoxGeometry(6, 0.85, 1.6), new THREE.MeshLambertMaterial({ color: 0xb9aeaa }));
  slabBlock.castShadow = true;
  root.add(slabBlock);

  keep = castle();
  P = keep.parts;
  root.add(keep);
  emblem = crest();
  root.add(emblem);

  titleRig = new THREE.Group();
  glyphs = TITLE.map(([ch, , , , , , order]) => {
    const m = titleGlyph(ch);
    m.renderOrder = 40 + order;
    titleRig.add(m);
    return m;
  });
  root.add(titleRig);

  fx = {
    dust: [dust(12, 0xd9d2cc), dust(10, 0xd9d2cc), dust(10, 0xd6cfca), dust(10, 0xd6cfca), dust(8, 0xd6cfca), dust(8, 0xd6cfca), dust(8, 0xe2dcd6)],
    sparks: SLAMS.map(() => spark(0xfff1b0)),
    stars: SLAMS.map(() => spark(0xffffff)),
    rings: SLAMS.map(() => ring(0xffd76a)),
  };
  for (const list of Object.values(fx)) for (const o of list) root.add(o);
  return root;
}

function drop(o, t, t0, t1, h = 9, zin = 4) {
  const home = o.userData.home;
  if (t < t0) {
    o.visible = false;
    return;
  }
  o.visible = true;
  const u = seg(t, t0, t1);
  const k = 1 - u * (0.6 + 0.4 * u);
  const tau = t - t1;
  const hop = tau > 0 ? Math.exp(-tau * 16) * Math.abs(Math.sin(tau * 30)) * 0.07 : 0;
  o.position.set(home.x, home.y + h * k + hop, home.z + zin * k);
}

function rise(o, t, t0, t1, h) {
  const home = o.userData.home;
  o.visible = t >= t0;
  o.position.set(home.x, home.y - h * (1 - easeOut(seg(t, t0, t1))), home.z);
}

const flagFall = track([
  [128.15, 6.5],
  [128.2, 1.7],
  [128.3, 4.4],
  [128.4, 0.5],
  [128.43, 0],
]);

function updateCastle(t) {
  P.base.visible = t >= CUT;
  rise(P.wallR, t, CUT, 126.6, 2.7);
  rise(P.wallL, t, 126.42, 126.64, 2.7);
  drop(P.shaftL, t, 127.045, 127.125, 10, 5);
  drop(P.shaftR, t, 127.055, 127.135, 10, 5);
  drop(P.pillarL, t, 127.1, 127.17);
  drop(P.pillarR, t, 127.11, 127.18);
  drop(P.arch, t, 127.19, 127.26);
  const ds = pop(t, 127.32, 0.1);
  P.door.visible = ds > 0;
  P.door.scale.setScalar(Math.max(ds, 0.001));
  drop(P.capL, t, 127.24, 127.32);
  drop(P.capR, t, 127.25, 127.33);
  drop(P.lintel, t, 127.245, 127.325);
  drop(P.wingL, t, 127.28, 127.36);
  drop(P.wingR, t, 127.29, 127.37);
  drop(P.turretL, t, 127.3, 127.38);
  drop(P.turretR, t, 127.31, 127.39);
  drop(P.frame, t, 127.3, 127.365);
  drop(P.frame2, t, 127.36, 127.42);
  if (t >= 128.07) P.frame2.visible = false;
  drop(P.pennantL, t, 127.93, 128.0, 7, 3);
  drop(P.pennantR, t, 127.94, 128.01, 7, 3);
  drop(P.gable, t, 127.99, 128.065, 5, 2);
  drop(P.roof, t, 128.1, 128.17, 6, 0);
  drop(P.wingRoofL, t, 128.02, 128.1);
  drop(P.wingRoofR, t, 128.06, 128.14);
  P.tiles.forEach((m, i) => {
    const t0 = 127.96 + hash(i, 3) * 0.2;
    const t1 = t0 + 0.14 + hash(i, 4) * 0.08;
    drop(m, t, t0, t1, 7 + hash(i, 5) * 3, 1.5);
    const k = 1 - seg(t, t0, t1);
    m.rotation.set(k * (hash(i, 6) - 0.5) * 6, k * (hash(i, 7) - 0.5) * 5, m.userData.rz + k * (hash(i, 8) - 0.5) * 4);
  });
  const fy = flagFall(t);
  P.flag.visible = t >= 128.15;
  P.flag.position.y = P.flag.userData.home.y + fy + (t > 128.43 ? Math.exp(-(t - 128.43) * 14) * Math.abs(Math.sin((t - 128.43) * 26)) * 0.1 : 0);
  P.flag.cloth.rotation.y = Math.sin(t * 3.1) * 0.16 + 0.1;
  P.flag.cloth.scale.y = 1 + Math.sin(t * 4.3 + 1) * 0.03;
  P.spires.forEach((list, si) => {
    const main = si < 2;
    const base = main ? 128.27 + si * 0.02 : si < 4 ? 128.36 + (si - 2) * 0.06 : 128.5 + (si - 4) * 0.07;
    list.forEach((m, i) => {
      const t1 = base + 0.1 + i * (main ? 0.045 : 0.06) + (i === 3 ? 0.03 : 0);
      drop(m, t, t1 - 0.13, t1, 7, 2);
    });
  });
}

const v = new THREE.Vector3();

function update(t, env) {
  env.bg(0x9db5cc);
  env.hud([]);
  env.logo(false);
  const c = camTrack(t);
  env.cam({ target: [c[0], c[1], c[2]], dist: c[3], pitch: c[4], fov: FOV });
  rig.follow(0.5, 0);
  const cam = env.camera;
  const wide = t >= CUT;

  // backdrop glued to the camera
  const b = backTrack(t);
  const D = 300;
  const u = (2 * D * TAN) / 866;
  backRig.position.copy(cam.position);
  backRig.quaternion.copy(cam.quaternion);
  const by = -(BACK.h / 2 - BACK.oy - 433 + b[0]) * u;
  back.position.set(0, by, -D);
  back.scale.set(BACK.w * u * b[1], BACK.h * u * b[1], 1);
  rays.position.set(-20 * u, by + 180 * u, -D + 1);
  rays.scale.set(BACK.w * u, BACK.h * 0.82 * u, 1);
  rays.material.opacity = b[2];
  rays.visible = b[2] > 0.01;

  // ground
  ground.setPaths(wide ? ROAD_WIDE : ROAD_CLOSE);
  const shade = seg(t, 127.05, 127.4);
  ground.setShade(0, 0.5, wide ? 4.6 : 0, 1.6 + shade * 0.7);
  tuftsClose.visible = !wide;
  tuftsWide.visible = wide;

  // first slab (close shot only)
  slabBlock.visible = !wide && t > 126.22;
  const sIn = seg(t, 126.22, 126.33);
  slabBlock.position.set(lerp(-4.6, -2.3, sIn), lerp(-0.3, 0.42, easeOut(seg(t, 126.22, 126.27))), -1.6);

  updateCastle(t);

  // crest
  const cu = seg(t, 129.05, 129.15);
  emblem.visible = t >= 129.05;
  const settle = t > 129.15 ? Math.exp(-(t - 129.15) * 18) * Math.sin((t - 129.15) * 34) * 0.1 : 0;
  emblem.position.set(0.03, 5.32 + (1 - cu) * 5 - settle, 0.3 + (1 - cu) * 5);
  emblem.rotation.x = (1 - cu) * 0.5;

  // knight
  const kx = knightX(t);
  knight.position.set(kx, 0, KZ);
  if (t < T_IDLE) {
    knight.rotation.y = yawTrack(t) * DEG;
    knight.pose({ ang: angTrack(t), wrist: wristTrack(t), bend: bendTrack(t), lift: liftTrack(t), legs: legsTrack(t), t });
  } else {
    knight.rotation.y = yawTrack(t) * DEG;
    const idle = smooth(seg(t, 129.0, 129.12));
    knight.pose({
      t,
      bend: bendTrack(t),
      lift: Math.abs(Math.sin((t - T_IDLE) * 7)) * 0.03 * (1 - seg(t, 129.0, 129.3)),
      rest: restTrack(t),
      out: 1 - smooth(seg(t, 128.45, 128.6)),
      idle,
      cross: smooth(seg(t, 128.8, 128.95)),
      look: Math.sin(t * 2.4) * 0.04,
    });
  }

  // title glued to the camera, in frame pixels
  const TD = 3;
  const tu = (2 * TD * TAN) / 866;
  titleRig.position.copy(cam.position);
  titleRig.quaternion.copy(cam.quaternion);
  TITLE.forEach(([, x0, y0, x1, y1, land], i) => {
    const m = glyphs[i];
    const t0 = land - 0.13;
    m.visible = t >= t0;
    if (!m.visible) return;
    const k = 1 - seg(t, t0, land);
    const tau = t - land;
    const bounce = tau > 0 ? Math.exp(-tau * 15) * Math.sin(tau * 36) : 0;
    const s = 1 + k * 0.38 + bounce * 0.05;
    const pw = ((x1 - x0) / 0.66) * s;
    const ph = ((y1 - y0) / 0.66) * (s - bounce * 0.09);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2 - 0.03 * ph - k * 150 - bounce * 5;
    m.position.set((cx - 220) * tu, (433 - cy) * tu, -TD);
    m.scale.set(pw * tu, ph * tu, 1);
    m.rotation.z = (i % 2 ? -1 : 1) * (k * 0.12 + bounce * 0.03) + (i === 3 ? 0.012 : 0);
  });

  // dust + hammer sparks
  const F = fx;
  F.dust[0].play(t, 126.345, -1.6, 0.6, { spread: 3.2, size: 3.6, dur: 0.5, y: 0.5, rise: 1.4, alpha: 0.8 });
  F.dust[1].play(t, 126.35, 1.3, 0.4, { spread: 2.2, size: 3.0, dur: 0.42, y: 0.6, rise: 1.2, alpha: 0.75, seed: 4 });
  F.dust[2].play(t, 126.25, -0.6, -1.2, { spread: 1.6, size: 1.5, dur: 0.3, y: 0.2, alpha: 0.6 });
  F.dust[3].play(t, 127.12, -1.9, 0.5, { spread: 1.5, size: 2.2, dur: 0.45, y: 0.5, alpha: 0.7, seed: 5 });
  F.dust[4].play(t, 127.13, 1.9, 0.5, { spread: 1.5, size: 2.2, dur: 0.45, y: 0.5, alpha: 0.7, seed: 6 });
  F.dust[5].play(t, 127.88, 1.5, 0.8, { spread: 1.8, size: 2.3, dur: 0.5, y: 0.5, alpha: 0.7, seed: 7 });
  F.dust[6].play(t, 128.07, 0, -0.2, { spread: 2.6, size: 2.0, dur: 0.4, y: 4.6, alpha: 0.5, seed: 8 });
  SLAMS.forEach((ts, i) => {
    const hx = knightX(ts + 0.02) - 1.62;
    F.sparks[i].play(t, ts, hx, 0.28, KZ + 0.25, { size: 0.9, dur: 0.16, spin: 1 });
    F.stars[i].play(t, ts + 0.02, hx + 0.25, 0.75, KZ + 0.2, { size: 0.5, dur: 0.14, spin: 2 });
    F.rings[i].play(t, ts, hx, KZ + 0.1, { size: 1.5, dur: 0.22, alpha: 0.85 });
  });
  void v;
  void clamp;
}

export default { name: 'endcard', start: 126, end: 131.37, build, update };
