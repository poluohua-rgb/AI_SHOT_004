// 14.80 – 32.17  Water world, part 2: two drowning villagers, wood from the lone stake, fencing the stake
// grove into land, the lumber yard, and a second fence round the gold outcrop.
import * as THREE from 'three';
import { bake, box, group } from '../core/build.js';
import { blobShadow, land } from '../core/ground.js';
import { clusterPts, Fence } from '../core/fence.js';
import { bubble, label, shout } from '../core/sprites.js';
import { dust, floatUp, pillar, spark, stream } from '../core/fx.js';
import { king } from '../models/chars.js';
import { goldRock, pad, plankStack, stake, tower } from '../models/props.js';
import { bump, clamp, counter, inPoly, lerp, pop, resample, seg, smooth, track, walker } from '../core/util.js';
import { alongKeys, LOOKS, person, trail } from './kit.js';
import { ISLE, ISLE_C, L1C, L1POLY, L2C, L2POLY, SAND, SAND_O, sc, scCam, scKeys, seaWorld, SPOT, STK, TOWER2 } from './world1.js';

const T1_START = 18.9;
const T1_CLOSE = 21.22;
const T1_LAND = 21.3;
const T2_START = 28.35;
const T2_CLOSE = 30.4;
const T2_LAND = 30.55;
const T_YARD = 24.95;

const B1 = L1C[0];
const B2 = L2C[0];
const J2 = L1C[L1C.length - 1];
const J3 = L2C[L2C.length - 1];
const LC1 = sc([11.5, -1.5]);

// For the second ride the outcrop sits a little nearer the grove, still half under water, and the loop hugs
// it; once the land has filled in (T_CUT2) everything eases back onto the shared layout while the camera glides.
const T_SNAP = 25.59;
const T_CUT2 = 30.56;
const T_SETTLE = 30.98;
const RIDE_D = [0, 0];
const J3R = ISLE.reduce((b, p) => (Math.hypot(p[0] - 5.6, p[1] - 13.2) < Math.hypot(b[0] - 5.6, b[1] - 13.2) ? p : b));
const L2R = [B2, [12.9, 7.0], [13.3, 9.3], [13.8, 11.7], [13.5, 14.0], [12.1, 16.0], [9.7, 16.7], [7.3, 15.6], J3R];
const L2RPOLY = [...resample(L2R, 0.5), sc([8.0, 10.5]), sc([10.4, 4.6])];

// second ride: slower down the east side, faster round the bottom (arc length → time measured on the reference)
function ride2Keys() {
  const p = resample(L2R, 0.6);
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const total = cum[cum.length - 1];
  const map = [[0, T2_START], [0.24, 28.8], [0.5, 29.3], [0.75, 29.8], [0.92, 30.15], [1, T2_CLOSE]];
  return p.map((q, i) => {
    const u = cum[i] / total;
    let j = 1;
    while (j < map.length - 1 && u > map[j][0]) j++;
    const [u0, t0] = map[j - 1];
    const [u1, t1] = map[j];
    return [t0 + ((u - u0) / (u1 - u0)) * (t1 - t0), q[0], q[1]];
  });
}

const heroPath = walker([
  ...scKeys([
    [15.8, -1.0, 2.4],
    [16.05, -0.4, 2.8],
  ]),
  [16.95, STK[0] - 1.3, STK[1] + 0.6],
  [17.55, STK[0] - 1.3, STK[1] + 0.6, 70],
  [18.35, B1[0], B1[1] + 0.9],
  [T1_START, B1[0], B1[1] + 0.9, 180],
  ...alongKeys(L1C, T1_START, T1_CLOSE, 0.6).slice(1),
  ...scKeys([
    [21.75, 10.3, 2.0],
    [22.5, 10.3, -1.4],
    [23.0, 10.3, -1.4, 120],
    [23.4, 10.6, -2.3],
    [24.5, 10.6, -2.3, 20],
    [25.3, 8.7, -3.9],
    [26.9, 8.7, -3.9, 20],
  ]),
  [27.72, B2[0] - 0.5, B2[1] - 0.9],
  [T2_START, B2[0] - 0.5, B2[1] - 0.9, 0],
  ...ride2Keys(),
  [T_CUT2, J3R[0] + 0.5, J3R[1] + 0.3],
  ...scKeys([
    [30.95, 5.8, 10.3],
    [32.2, 5.8, 10.3, 90],
  ]),
]);

// drowning villagers → woodcutters
const v1Path = walker(scKeys([
  [0, 11.3, -2.1],
  [22.7, 11.3, -2.1, 200],
  [23.3, 10.0, -3.2],
  [23.9, 10.0, -3.2, 100],
  [24.5, 10.3, -3.5],
  [40, 10.3, -3.5, 170],
]));
const v2Path = walker(scKeys([
  [0, 13.3, -0.3],
  [23.05, 13.3, -0.3, 240],
  [23.6, 11.9, -2.3],
  [24.0, 11.9, -2.3, 250],
  [24.7, 12.0, -3.9],
  [40, 12.0, -3.9, 250],
]));
// the two stuck on the gold outcrop → builder + miner
const G = SPOT.gold;
const g1Path = walker([
  [0, G[0] + 0.1, G[1] - 0.5],
  [T_CUT2, G[0] + 0.1, G[1] - 0.5, 0],
  [T_CUT2 + 0.4, SPOT.pad2[0], SPOT.pad2[1]],
  [40, SPOT.pad2[0], SPOT.pad2[1], 160],
]);
const g2Path = walker([
  [0, G[0] - 2.5, G[1] + 0.5],
  [T_CUT2, G[0] - 2.5, G[1] + 0.5, -30],
  [T_CUT2 + 0.4, ...sc([7.3, 11.7])],
  [40, ...sc([7.3, 11.7]), 90],
]);

// [x, z, dist, pitch]; from 18.3 the camera rides with the king (see camAt)
const camTrack = track(scCam([
  [14.8, [11.5, -2.7, 38, 41]],
  [15.79, [11.7, -2.8, 38, 41]],
  [15.8, [0.6, 1.9, 42, 41]],
  [16.2, [0.9, 2.0, 42, 41], 'inout'],
  [17.2, [7.2, 1.4, 42, 41], 'inout'],
  [17.7, [7.2, 1.2, 41, 41]],
  [18.5, [6.6, -0.9, 40, 41], 'inout'],
  [19.2, [6.6, -0.9, 46, 41]],
  [19.8, [6.6, -0.9, 49, 41]],
  [21.22, [11.4, -0.75, 48, 41]],
  [21.5, [11.4, -0.75, 42, 41], 'inout'],
  [21.9, [11.4, -0.75, 42, 41]],
  [22.6, [11.4, -3.0, 42, 41], 'inout'],
  [T_SNAP - 0.01, [11.6, -3.1, 42, 41]],
  [T_SNAP, [8.4, -5.6, 40, 41]],
  [26.9, [8.5, -5.5, 40, 41]],
  [27.45, [8.5, -5.5, 38, 41], 'inout'],
  [29.9, [8.5, -5.5, 38, 41]],
  [30.4, [8.5, -5.5, 34, 41], 'inout'],
  [T_CUT2 - 0.02, [8.5, -5.5, 34, 41]],
  [T_CUT2 - 0.01, [8.5, 9.4, 34, 41]],
  [T_SETTLE, [8.5, 9.4, 42, 41], 'inout'],
  [32.1, [8.6, 9.6, 42, 41]],
  [32.17, [9.2, 9.4, 42, 41], 'in'],
]));

const woodHud = counter([
  [16.95, 200],
  [17.2, 200],
  [17.3, 400],
  [18.25, 400],
  [18.8, 0],
  [25.7, 0],
  [26.75, 600],
  [27.35, 600],
  [28.4, 0],
]);
const carryTrack = track([
  [16.95, 0],
  [17.0, 4],
  [17.3, 8],
  [18.25, 8],
  [18.8, 0],
  [25.7, 0],
  [26.75, 18],
  [27.35, 18],
  [28.4, 0],
]);

const CHOPS = [];
for (let i = 0, tc = 24.25; tc < 27.25; i++, tc += 0.27) CHOPS.push([tc, i % 2]);
const KCHOPS = [16.98, 17.24];

let root;
let w;
let fIsle;
let f1;
let f2;
let fHead;
let land0;
let land1;
let land2;
let land2r;
let f2r;
let hero;
let carry;
let twr;
let stk;
let grove;
let yardPad;
let yardLog;
let yard;
let gold;
let padSwords;
let padEmpty;
let v1;
let v2;
let g1;
let g2;
let sprites;
let fx;

function build() {
  root = new THREE.Group();
  w = seaWorld(root);

  land0 = land(ISLE, SAND, SAND_O);
  land1 = land(L1POLY, SAND, { ...SAND_O, y: 0.026 });
  land2 = land(L2POLY, SAND, { ...SAND_O, y: 0.032 });
  land2r = land(L2RPOLY, SAND, { ...SAND_O, y: 0.032 });
  root.add(land0, land1, land2, land2r);

  fIsle = new Fence(ISLE_C, { closed: true, seed: 11 });
  f1 = new Fence(L1C, { sink: 0.2, seed: 21 });
  f2 = new Fence(L2C, { sink: 0.2, seed: 31 });
  trail(f1, heroPath, T1_START - 0.05, T1_CLOSE, 0.1);
  f2r = new Fence(L2R, { sink: 0.2, seed: 33 });
  trail(f2r, heroPath, T2_START - 0.05, T2_CLOSE, 0.1);
  for (let i = 0; i < fIsle.n; i++) {
    const [x, z] = fIsle.pts[i];
    if (inPoly(x, z, L1POLY)) fIsle.gone[i] = T1_LAND;
    else if (inPoly(x, z, L2RPOLY)) fIsle.gone[i] = T2_LAND;
    else if (inPoly(x, z, L2POLY)) fIsle.gone[i] = T_CUT2;
  }
  for (let i = 0; i < f1.n; i++) if (inPoly(f1.pts[i][0], f1.pts[i][1], L2POLY) && i > 3) f1.gone[i] = inPoly(f1.pts[i][0], f1.pts[i][1], L2RPOLY) ? T2_LAND : T_CUT2;
  fHead = new Fence(clusterPts(0, 0, 1, 0.5), { raw: true, sink: 0.2, seed: 7 });
  root.add(fIsle.group, f1.group, f2.group, f2r.group, fHead.group);

  hero = king({ scale: 1.12 });
  hero.scale.set(1.55, 1.1, 0.95);
  hero.add(blobShadow(0.8, 0.25));
  carry = new THREE.Group();
  carry.planks = [];
  for (let i = 0; i < 18; i++) {
    const p = box(0.78, 0.11, 0.32, i % 2 ? 0xc48e58 : 0xd9ab78, { y: 0.06 + i * 0.115, ry: Math.sin(i * 2.4) * 0.12, k: 0.02 });
    carry.planks.push(p);
    carry.add(p);
  }
  carry.position.set(0, 0.45, -0.9);
  carry.scale.set(1.0, 1.3, 1.5);
  hero.add(carry);
  root.add(hero);

  twr = tower();
  twr.position.set(TOWER2[0], 0, TOWER2[1]);
  twr.scale.set(1.5, 1.15, 1.5);
  twr.archer.rotation.y = 2.6;
  root.add(twr);

  stk = stake(5.6, 4, 0.36);
  stk.position.set(STK[0], 0, STK[1]);
  root.add(stk);

  grove = SPOT.grove.map((p, i) => {
    const s = stake(5.3 + (i % 3) * 0.6, i + 11, 0.37);
    s.position.set(p[0], 0, p[1]);
    root.add(s);
    return s;
  });

  yardPad = pad('none', null, 4.5);
  yardPad.position.set(SPOT.yard[0], 0.045, SPOT.yard[1]);
  yardPad.rotation.y = 0.3;
  yardLog = bake(group(box(2.6, 0.4, 0.5, 0xc48e58, { y: 0.2 }), box(2.6, 0.4, 0.5, 0xd3a26e, { y: 0.2, z: 0.6, ry: 0.1 })));
  yardLog.position.set(SPOT.yard[0], 0.05, SPOT.yard[1]);
  yardLog.rotation.y = 0.5;
  yard = plankStack(4, 2.9, 2.5);
  yard.position.set(SPOT.yard[0], 0.05, SPOT.yard[1]);
  yard.rotation.y = 0.3;
  root.add(yardPad, yardLog, yard);

  gold = goldRock(3.1, 3);
  gold.position.set(G[0], -0.1, G[1]);
  root.add(gold);

  padSwords = pad('swords', 50, 3.0);
  padSwords.position.set(SPOT.barracks[0], 0.05, SPOT.barracks[1]);
  padSwords.rotation.y = 0.3;
  padEmpty = pad('none', null, 3.2);
  padEmpty.position.set(SPOT.pad2[0], 0.05, SPOT.pad2[1]);
  padEmpty.rotation.y = 0.3;
  root.add(padSwords, padEmpty);

  v1 = person(LOOKS.blond, 'axe');
  v2 = person(LOOKS.dark, 'axe');
  g1 = person(LOOKS.brown, 'hammer');
  g2 = person(LOOKS.white, 'pick');
  for (const v of [v1, v2, g1, g2]) v.scale.setScalar(1.15);
  root.add(v1, v2, g1, g2);

  sprites = {
    sos1: shout('救命!', 1.9),
    sos2: shout('救命!', 1.9),
    sos3: shout('救命!', 1.9),
    plus: Array.from({ length: 4 }, () => label('+100', { color: '#46e04f', stroke: '#0c3d12', size: 0.46, font: 'num' })),
    smile: bubble('😊', 2.5),
    wow: bubble('😮', 2.5),
  };
  root.add(sprites.sos1, sprites.sos2, sprites.sos3, sprites.smile, sprites.wow, ...sprites.plus);

  const plank = bake(group(box(1.2, 0.16, 0.48, 0xd9ab78, { k: 0.02 })));
  fx = {
    headFlash1: pillar(0xfff4c4),
    headFlash2: pillar(0xfff4c4),
    headGlow: spark(0xffe9a0, 'glow'),
    rescue: [spark(0xcfeaff), spark(0xffffff), spark(0xcfeaff), spark(0xffffff)],
    land1: dust(12, 0xfff0d0),
    land2: dust(12, 0xfff0d0),
    stkPuff: dust(6, 0xe9d2b0),
    planksIn1: stream(8, { proto: plank }),
    planksIn2: stream(16, { proto: plank }),
    planksOut1: stream(8, { proto: plank }),
    planksOut2: stream(14, { proto: plank }),
    yardFlash: pillar(0xffffff),
    yardPuff: dust(8, 0xffffff),
    chips: [dust(4, 0xe9d2b0), dust(4, 0xe9d2b0)],
  };
  for (const v of Object.values(fx)) for (const o of Array.isArray(v) ? v : [v]) root.add(o);
  return root;
}

function camAt(t, h) {
  const c = camTrack(t);
  const ride1 = t >= 18.5 && t < 21.9;
  const ride2 = t >= 26.9 && t < T_SETTLE;
  if (!ride1 && !ride2) return c;
  // the camera rides with the king, and lets go of him once the new land has filled in
  const k = ride1 ? seg(t, 18.5, 19.2) * (1 - smooth(seg(t, 21.4, 21.9))) : smooth(seg(t, 26.9, 27.45)) * (1 - smooth(seg(t, T_CUT2, T_SETTLE)));
  const oz = ride1 ? -0.6 : -0.8 - 0.9 * seg(t, 28.4, 28.9) + 0.7 * smooth(seg(t, 29.9, 30.4));
  const ox = ride1 ? -0.7 * smooth(seg(t, 20.2, 21.0)) : -0.8 * seg(t, 28.4, 29.3);
  return [lerp(c[0], h.x + ox, k), lerp(c[1], h.z + oz, k), c[2], c[3]];
}

function update(t, env) {
  // the reference never shows the first tower once the camera leaves for the second grove
  twr.visible = t < T_SNAP;
  env.bg(0x35b3a0);
  w.sea.tick(t);
  const h = heroPath(t);
  const c = camAt(t, h);
  env.cam({ target: [c[0], c[1]], dist: c[2], pitch: c[3], fov: 30 });
  w.rig.follow(c[0], c[1]);
  env.hud(t >= 16.95 ? [['coin', 25], ['wood', woodHud(t)]] : [['coin', 25]]);

  // land + fences
  land1.reveal(seg(t, T1_LAND, T1_LAND + 0.15));
  const take2 = t >= T_SNAP && t < T_CUT2;
  const shift = t < T_SNAP ? 0 : 1 - smooth(seg(t, T_CUT2, T_SETTLE));
  land2.reveal(t >= T_CUT2 ? 1 : 0);
  land2r.visible = t < T_CUT2;
  land2r.reveal(seg(t, T2_LAND, T2_LAND + 0.15));
  f1.sink = t >= T1_LAND ? 0 : 0.2;
  f2.group.visible = t >= T_CUT2;
  f2r.group.visible = t < T_CUT2;
  f2r.sink = t >= T2_LAND ? 0 : 0.2;
  fIsle.update(t);
  f1.update(t);
  f2.update(t);
  f2r.update(t);

  // the travelling fence head (bundle of posts the king drags along)
  const laying1 = t >= 18.45 && t < T1_CLOSE + 0.05;
  const laying2 = t >= 27.8 && t < T2_CLOSE + 0.05;
  fHead.group.visible = laying1 || laying2;
  if (laying1 || laying2) {
    const t0 = laying1 ? 18.45 : 27.8;
    const ts = laying1 ? T1_START : T2_START;
    const start = laying1 ? B1 : B2;
    const k = seg(t, ts, ts + 0.25);
    const bx = Math.sin(h.angle);
    const bz = Math.cos(h.angle);
    const hx = lerp(start[0], h.x - bx * 1.3, k);
    const hz = lerp(start[1] - (laying1 ? 0.5 : -0.5), h.z - bz * 1.3, k);
    fHead.group.position.set(hx, 0, hz);
    const s = pop(t, t0, 0.25);
    fHead.group.scale.set(s, s, s);
    fHead.update(t);
    fx.headGlow.play(t, t0, hx, 0.9, hz, { size: 3.4, dur: 0.75, spin: 0 });
  } else fx.headGlow.visible = false;
  fx.headFlash1.play(t, 18.45, B1[0], B1[1] - 0.5, { w: 2.2, h: 5, dur: 0.5 });
  fx.headFlash2.play(t, 27.8, B2[0], B2[1] + 0.5, { w: 2.2, h: 5, dur: 0.5 });
  fx.land1.play(t, T1_LAND, LC1[0], LC1[1], { spread: 3.4, size: 3, dur: 0.5, y: 0.3 });
  fx.land2.play(t, T2_LAND, G[0], G[1], { spread: 3, size: 3, dur: 0.5, y: 0.3 });

  // king
  hero.position.set(h.x, 0, h.z);
  hero.rotation.y = h.angle;
  hero.visible = t >= 15.8;
  const inWater = (t > T1_START + 0.15 && t < T1_CLOSE + 0.1) || (t > T2_START + 0.15 && t < T2_CLOSE + 0.1);
  hero.pose({ walk: h.dist, moving: h.moving, t, wade: inWater ? 1 : 0 });
  const nCarry = carryTrack(t);
  carry.visible = nCarry > 0.3;
  for (let i = 0; i < carry.planks.length; i++) carry.planks[i].visible = i < Math.round(nCarry);
  carry.rotation.x = h.moving ? -0.22 + Math.sin(t * 11) * 0.03 : -0.05;

  // lone stake on the island
  stk.visible = t < 17.42;
  stk.rotation.z = Math.max(bump(t, KCHOPS[0], KCHOPS[0] + 0.2), bump(t, KCHOPS[1], KCHOPS[1] + 0.2)) * 0.12;
  fx.stkPuff.play(t, 17.4, STK[0], STK[1], { spread: 0.8, size: 1.4, dur: 0.45, y: 0.6 });

  // drowning pair
  const rescued1 = t >= 22.55;
  const rescued2 = t >= 23.0;
  const p1 = v1Path(t);
  const p2 = v2Path(t);
  const wet = t < T1_LAND;
  const chopping1 = t >= 24.55;
  const chopping2 = t >= 24.75;
  const poseV = (v, p, rescued, chopping, ph) => {
    v.position.set(p.x, wet ? -0.5 + Math.sin(t * 5 + ph) * 0.06 : 0, p.z);
    v.rotation.y = wet ? Math.sin(t * 2 + ph) * 0.4 : p.angle;
    if (wet) v.use(false, { t: t + ph, wave: 1 });
    else if (!rescued) v.use(false, { t, lie: 1 });
    else if (chopping) v.use(true, { t, swing: (t - 24.25) / 0.54 + ph * 0.5 });
    else v.use(t > 23.95, { walk: p.dist, moving: p.moving, t });
  };
  poseV(v1, p1, rescued1, chopping1, 0);
  poseV(v2, p2, rescued2, chopping2, 1);
  sprites.sos1.position.set(p1.x - 0.3, 1.5, p1.z);
  sprites.sos1.show(t, 14.0, T1_LAND, 1 + Math.sin(t * 9) * 0.05);
  sprites.sos2.position.set(p2.x + 0.3, 1.5, p2.z);
  sprites.sos2.show(t, 14.0, T1_LAND, 1 + Math.sin(t * 9 + 2) * 0.05);
  fx.rescue[0].play(t, 22.5, p1.x - 0.2, 1.2, p1.z, { size: 1.6, dur: 0.4 });
  fx.rescue[1].play(t, 22.7, p1.x + 0.3, 0.8, p1.z, { size: 1.9, dur: 0.4 });
  fx.rescue[2].play(t, 22.95, p2.x - 0.2, 1.2, p2.z, { size: 1.6, dur: 0.4 });
  fx.rescue[3].play(t, 23.15, p2.x + 0.3, 0.8, p2.z, { size: 1.9, dur: 0.4 });

  // grove being chopped
  grove.forEach((s, i) => {
    let lean = 0;
    for (const [tc, who] of CHOPS) if (who === (i < 2 ? 0 : 1)) lean = Math.max(lean, bump(t, tc, tc + 0.2));
    s.rotation.z = lean * 0.07 * (i % 2 ? 1 : -1);
  });
  const P = sprites.plus;
  P.forEach((s) => (s.visible = false));
  const all = [...KCHOPS.map((tc) => [tc, 2]), ...CHOPS];
  all.forEach(([tc, who], i) => {
    if (t < tc || t > tc + 0.8) return;
    const at = who === 2 ? [STK[0] + 0.5, STK[1]] : who === 0 ? [SPOT.grove[0][0] + 0.2, SPOT.grove[0][1]] : [SPOT.grove[2][0] + 0.3, SPOT.grove[2][1]];
    floatUp(P[i % P.length], t, tc, at[0], 3.2 + (i % 2) * 0.5, at[1], { rise: 1.3, dur: 0.8 });
  });
  fx.chips.forEach((d, i) => {
    const mine = CHOPS.filter((q) => q[1] === i && q[0] <= t);
    const last = mine.length ? mine[mine.length - 1][0] : -9;
    const sp = SPOT.grove[i ? 2 : 0];
    d.play(t, last, sp[0], sp[1], { spread: 0.5, size: 0.7, dur: 0.25, y: 1.0 });
  });

  // planks: stake → king, grove → king, king → fence head
  const back = [h.x - Math.sin(h.angle) * 1.2, 1.8, h.z - Math.cos(h.angle) * 1.2];
  fx.planksIn1.play(t, { t0: 16.98, t1: 17.35, from: [STK[0], 1.6, STK[1]], to: back, arc: 1.2, dur: 0.3 });
  fx.planksIn2.play(t, { t0: 25.7, t1: 26.7, from: [SPOT.grove[1][0], 2.2, SPOT.grove[1][1]], to: back, arc: 1.6, dur: 0.35 });
  fx.planksOut1.play(t, { t0: 18.25, t1: 18.75, from: back, to: [B1[0], 0.8, B1[1] - 0.5], arc: 1.4, dur: 0.3 });
  fx.planksOut2.play(t, { t0: 27.4, t1: 28.4, from: back, to: [B2[0], 0.8, B2[1] + 0.5], arc: 1.4, dur: 0.3 });

  // lumber yard
  const landed1 = t >= T1_LAND;
  yardPad.visible = landed1;
  const ps = pop(t, T1_LAND + 0.05, 0.25);
  yardPad.scale.set(ps, 1, ps);
  yardLog.visible = t >= 23.7 && t < T_YARD;
  yardLog.scale.setScalar(pop(t, 23.7, 0.25));
  const ys = pop(t, T_YARD, 0.3);
  yard.visible = ys > 0;
  yard.scale.set(ys, ys * (1 + bump(t, T_YARD, T_YARD + 0.35) * 0.2), ys);
  fx.yardFlash.play(t, T_YARD - 0.05, SPOT.yard[0], SPOT.yard[1], { w: 3, h: 5, dur: 0.5 });
  fx.yardPuff.play(t, T_YARD, SPOT.yard[0], SPOT.yard[1], { spread: 1.6, size: 1.6, dur: 0.5, y: 0.5 });

  // gold outcrop + the two stuck on it
  const landed2 = t >= T2_LAND;
  gold.position.set(G[0] + RIDE_D[0] * shift, landed2 ? 0 : take2 ? -0.95 : -0.12, G[1] + RIDE_D[1] * shift);
  const q1 = g1Path(t);
  const q2 = g2Path(t);
  q1.x += RIDE_D[0] * shift;
  q1.z += RIDE_D[1] * shift;
  q2.x += (RIDE_D[0] + 0.5) * shift;
  q2.z += RIDE_D[1] * shift;
  if (!landed2) {
    g1.position.set(q1.x, take2 ? 0.7 : 1.5, q1.z);
    g1.rotation.y = Math.sin(t * 3) * 0.3;
    g1.use(false, { t, wave: 1 });
    g2.position.set(q2.x, take2 ? -0.35 : 0.1, q2.z);
    g2.rotation.y = -0.5;
    g2.use(false, { t: t + 1, wave: 1 });
  } else {
    g1.position.set(q1.x, 0, q1.z);
    g1.rotation.y = q1.angle;
    g1.use(true, { t, swing: t / 0.6 });
    g2.position.set(q2.x, 0, q2.z);
    g2.rotation.y = q2.angle;
    g2.use(true, { t, swing: t / 0.5 + 0.4 });
  }
  sprites.sos3.position.set(q1.x, take2 ? 1.9 : 2.6, q1.z);
  sprites.sos3.show(t, 27.3, T2_LAND, 1 + Math.sin(t * 9) * 0.05);

  padSwords.visible = padEmpty.visible = landed2;
  const p2s = pop(t, T2_LAND + 0.15, 0.25);
  padSwords.scale.set(p2s, 1, p2s);
  padEmpty.scale.set(p2s, 1, p2s);

  sprites.smile.position.set(h.x, 2.7, h.z);
  sprites.smile.show(t, 30.85, 31.6);
  sprites.wow.position.set(h.x, 2.7, h.z);
  sprites.wow.show(t, 31.6, 32.3);
}

export default { name: 'rescue', start: 14.8, end: 32.17, build, update };
