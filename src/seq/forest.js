// 46.50 – 90.50  The dark forest: the sleeping cobra on the gold, the first tower, house, miners, the wall
// breach to the sheep, the red raiders, barracks, the sheep pen, the horde and the zoom-out over the map.
import * as THREE from 'three';
import { bake, cyl, group, instances, lights } from '../core/build.js';
import { blobShadow } from '../core/ground.js';
import { bubble, iconBubble, label, mark } from '../core/sprites.js';
import { bolt, burst, coinModel, dust, healthBar, pillar, spark, stream } from '../core/fx.js';
import { blueSoldier, crowdProto, king, redSoldier, villager, worker } from '../models/chars.js';
import { tower } from '../models/props.js';
import { collarSheep, drawGoldOre, flameSprite, gainLabel, heroRing, hordeSoldier, meatProto, padlock, redKing, sitePad, slashSprite, snake, stoneSoldier, tickMarks } from '../models/forest-models.js';
import { bump, clamp, counter, hash, lerp, pop, seg, smooth, track, walker } from '../core/util.js';
import { CAM_KEYS } from './forest/camera.js';
import { buildWorld, POS } from './forest/world.js';

const START = 46.5;
const BIPED = 1.05;
const END = 90.5;

let root;
let rig;
let W;
let hero;
let lootCoin;
let backCoins;
let ring;
let cobra;
let cobraHp;
let heroHp;
let red1;
let twr1;
let pad1;
let B;
let F;
let S;
let A;
let H;

const camTrack = track(CAM_KEYS);

// ---------------- hero path: [t, x, z, faceDeg?] ----------------
const heroPath = walker([
  [46.5, -4.1, 5.8],
  [48.3, -2.0, 3.1],
  [48.85, -2.0, 3.1, 140],
  [49.75, 0.7, -0.9],
  [50.15, 0.7, -0.9, 60],
  [50.6, -2.7, 3.5],
  [51.05, -6.2, 7.0],
  [51.35, -6.9, 8.0],
  [53.2, -6.9, 8.0, 20],
  [53.6, -7.6, 8.8],
  [55.6, -7.6, 8.8, 100],
  [56.2, -5.6, 7.6],
  [57.15, -5.4, 7.6, 20],
  [57.75, -6.3, 11.2],
  [60.0, -6.3, 11.2, 90],
  [61.5, -5.6, 15.0],
  [63.45, -2.9, 21.2],
  [63.6, -2.5, 22.0],
  [64.75, -2.5, 22.0, 45],
  [65.2, -3.3, 22.7],
  [65.75, -3.3, 22.7, 45],
  [66.1, -2.7, 24.1],
  [67.35, -2.7, 24.1, 35],
  [67.6, -2.7, 24.5],
  [68.35, -2.5, 24.8, 50],
  [68.9, 0.2, 27.9],
  [69.45, 2.2, 30.7],
  [70.02, 2.0, 30.5, 20],
  [70.2, 1.9, 30.1],
  [70.45, 1.5, 29.5],
  [71.3, -3.5, 22.9],
  [71.5, -3.5, 22.95, 35],
  [72.75, -3.5, 22.95, 35],
  [73.35, -4.4, 19.3],
  [75.4, -4.4, 19.3, 100],
  [75.9, -3.3, 23.4],
  [76.3, -2.2, 26.0],
  [76.9, -0.2, 29.0],
  [80.5, -0.2, 28.7, 45],
  [80.9, 0.7, 29.4],
  [81.2, 0.3, 28.8],
  [81.5, -2.26, 27.8],
  [81.8, -4.2, 26.3],
  [82.1, -6.7, 24.1],
  [82.4, -8.6, 22.8],
  [82.5, -8.8, 22.9],
  [86.9, -8.8, 22.9, 335],
  [87.5, -8.8, 22.9, 100],
  [89.0, -7.6, 21.8],
  [90.5, -7.6, 21.8, 100],
]);

const coinHud = counter([
  [49.45, 5],
  [49.95, 15],
  [51.2, 15],
  [51.3, 13],
  [51.6, 4],
  [51.85, 0],
  [61.3, 0],
  [61.8, 2],
  [62.3, 8],
  [62.8, 14],
  [63.1, 17],
  [63.4, 20],
  [63.7, 24],
  [64.0, 27],
  [64.4, 31],
  [64.7, 33],
  [65.05, 36],
  [65.4, 40],
  [65.8, 44],
  [66.2, 48],
  [66.5, 51],
  [67.0, 56],
  [67.3, 59],
  [67.6, 62],
  [68.0, 66],
  [68.4, 70],
  [68.8, 74],
  [69.2, 78],
  [69.6, 82],
  [70.0, 86],
  [70.5, 91],
  [71.0, 96],
  [71.5, 100],
  [72.0, 105],
  [72.6, 111],
  [72.7, 112],
  [72.8, 114],
  [72.9, 115],
  [73.0, 115],
  [73.1, 117],
  [73.3, 118],
  [73.4, 120],
  [73.5, 119],
  [73.6, 111],
  [73.7, 100],
  [73.8, 94],
  [73.9, 86],
  [74.0, 75],
  [74.1, 70],
  [74.2, 71],
  [74.4, 72],
  [74.5, 72],
  [74.8, 74],
  [75.1, 76],
  [75.45, 77],
  [75.8, 79],
  [76.1, 81],
  [76.4, 82],
  [76.75, 84],
  [77.1, 86],
  [77.5, 89],
  [77.9, 91],
  [78.3, 93],
  [78.7, 95],
  [79.1, 97],
  [79.5, 99],
  [80.0, 102],
  [80.5, 106],
  [81.0, 110],
  [81.4, 112],
  [81.7, 114],
  [82.0, 116],
  [82.4, 119],
  [82.55, 119],
  [82.7, 112],
  [82.8, 103],
  [83.2, 84],
  [83.6, 71],
  [84.0, 74],
  [84.4, 77],
  [84.8, 80],
  [85.2, 83],
  [85.5, 85],
  [85.7, 87],
  [86.0, 89],
  [86.15, 90],
  [86.3, 76],
  [86.4, 66],
  [86.6, 51],
  [86.8, 54],
  [86.9, 58],
  [87.2, 63],
  [87.6, 72],
  [88.0, 80],
  [88.3, 86],
  [88.5, 89],
  [89.0, 101],
  [89.25, 108],
  [89.4, 110],
  [89.6, 115],
  [89.9, 121],
  [90.4, 130],
  [90.5, 133],
]);
const meatHud = counter([
  [56.1, 0],
  [56.4, 13],
  [56.8, 39],
  [57.05, 50],
  [57.5, 50],
  [57.6, 49],
  [57.9, 21],
  [58.0, 13],
  [58.3, 0],
  [84.6, 0],
  [84.8, 1],
  [85.2, 5],
  [85.5, 8],
  [85.7, 10],
  [86.0, 13],
  [86.3, 16],
  [86.6, 19],
  [86.9, 22],
  [87.2, 25],
  [87.6, 29],
  [88.0, 32],
  [88.3, 35],
  [88.5, 37],
  [89.0, 42],
  [89.25, 45],
  [89.6, 48],
  [89.9, 51],
  [90.4, 55],
  [90.5, 56],
]);

// ---------------- the cobra ----------------
const LEN = 23;
const T_WAKE = 48.85;
const T_REAR = 49.6;
const T_CHASE = 50.55;
const T_DIE = 54.55;
const T_GONE = 57.12;
const SHOTS = [52.35, 52.75, 53.15, 53.55, 53.95, 54.35];
const cobraHpTrack = track([
  [52.35, 1],
  [52.5, 0.95],
  [52.9, 0.82],
  [53.3, 0.6],
  [53.7, 0.42],
  [54.1, 0.24],
  [54.5, 0.03],
  [54.55, 0],
]);
// head (nose) position on the ground during the chase: [t, [x, z]]
const headTrack = track([
  [50.55, [1.6, -2.4]],
  [51.3, [-0.6, -3.2]],
  [51.6, [-1.6, 0.2], 'lin'],
  [51.9, [-2.2, 2.3], 'out'],
  [52.6, [-2.4, 2.6]],
  [52.85, [-3.9, 4.3], 'out'],
  [53.2, [-5.3, 5.6], 'out'],
  [53.55, [-2.6, 2.5], 'inout'],
  [54.3, [-2.4, 2.4]],
  [54.55, [-3.6, 3.6]],
  [54.75, [-4.6, 3.2]],
  [55.0, [-6.6, 6.9], 'in'],
]);

const RING_R = 2.6;
const SPLIT = 16.3;
const A_Q = -0.7;

function coilPoint(s, loose) {
  // s = distance from the tail tip along the body: one ring on the ground, then a dome spiralling up
  const [cx, cz] = POS.gold;
  const r0 = lerp(1.9, RING_R, loose);
  const split = lerp(11.9, SPLIT, loose);
  let th;
  let rho;
  let y;
  if (s < split) {
    rho = r0;
    th = (split - s) / r0;
    y = 0.95;
  } else {
    const k = (s - split) / (LEN - split);
    rho = lerp(r0, 0.55, smooth(clamp(k * 1.25)));
    th = -(s - split) / ((r0 + rho) / 2 + 0.25);
    y = 0.95 + smooth(clamp(k * 1.8)) * 1.45 - smooth(clamp((k - 0.8) * 5)) * 0.35;
  }
  const a = A_Q + th;
  return [cx + Math.cos(a) * rho, y, cz + Math.sin(a) * rho];
}

function rearPoint(s, lean) {
  // loose ring on the ground; the neck leaves it at the back right, rises and arches toward the lower left
  const [cx, cz] = POS.gold;
  if (s < SPLIT) {
    const a = A_Q + (SPLIT - s) / RING_R;
    return [cx + Math.cos(a) * RING_R, 0.95, cz + Math.sin(a) * RING_R];
  }
  const k = (s - SPLIT) / (LEN - SPLIT);
  const qx = cx + Math.cos(A_Q) * RING_R;
  const qz = cz + Math.sin(A_Q) * RING_R;
  const tx = Math.sin(A_Q);
  const tz = -Math.cos(A_Q);
  const ex = -0.78;
  const ez = 0.62;
  const A = [qx + tx * 1.3 + ex * 0.3, 3.4, qz + tz * 1.3 + ez * 0.3];
  const Bc = [qx + ex * lerp(1.6, 2.6, lean), lerp(6.4, 5.6, lean), qz + ez * lerp(1.6, 2.6, lean)];
  const H = [qx + ex * lerp(2.9, 5.3, lean), lerp(3.7, 1.25, lean), qz + ez * lerp(2.9, 5.3, lean)];
  const m = 1 - k;
  const b0 = m * m * m;
  const b1 = 3 * m * m * k;
  const b2 = 3 * m * k * k;
  const b3 = k * k * k;
  return [b0 * qx + b1 * A[0] + b2 * Bc[0] + b3 * H[0], b0 * 0.95 + b1 * A[1] + b2 * Bc[1] + b3 * H[1], b0 * qz + b1 * A[2] + b2 * Bc[2] + b3 * H[2]];
}

// body lane from the den down to the tower (the chase): points the spine runs through, tail side first
const LANE = [
  [5.8, -4.0],
  [4.6, -2.4],
  [2.8, -1.6],
  [1.0, -1.9],
  [-0.4, -1.4],
  [-1.3, 0.2],
];
function chasePoint(s, t) {
  const h = headTrack(t);
  // polyline: lane points then the head; the body is laid along its last LEN units
  const pts = [...LANE, h];
  let total = 0;
  const d = [];
  for (let i = 1; i < pts.length; i++) {
    d.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    total += d[i - 1];
  }
  let q = total - (LEN - s);
  let x;
  let z;
  if (q <= 0) {
    // still wrapped around the pile
    const [cx, cz] = POS.gold;
    const a = A_Q - q / RING_R;
    x = cx + Math.cos(a) * RING_R + (pts[0][0] - (cx + Math.cos(A_Q) * RING_R));
    z = cz + Math.sin(a) * RING_R + (pts[0][1] - (cz + Math.sin(A_Q) * RING_R));
  } else {
    let i = 0;
    while (i < d.length - 1 && q > d[i]) {
      q -= d[i];
      i++;
    }
    const u = clamp(q / d[i]);
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cr = (a, b, c, e) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (-a + 3 * b - 3 * c + e) * u * u * u);
    x = cr(p0[0], p1[0], p2[0], p3[0]);
    z = cr(p0[1], p1[1], p2[1], p3[1]);
  }
  const k = s / LEN;
  const wig = Math.sin(s * 0.55 - t * 5) * 0.35 * smooth(clamp((k - 0.2) * 3)) * (1 - smooth(clamp((k - 0.86) * 8)));
  return [x + wig * 0.7, 0.95, z + wig * 0.7];
}

function updCobra(t) {
  const on = t < T_GONE;
  cobra.visible = on;
  cobraHp.visible = false;
  if (!on) return;
  const wake = smooth(seg(t, T_WAKE, T_WAKE + 0.4));
  const rear = smooth(seg(t, T_WAKE + 0.1, T_WAKE + 0.55));
  const lean = smooth(seg(t, T_REAR, T_REAR + 0.4));
  const chase = smooth(seg(t, T_CHASE, T_CHASE + 0.7));
  const dead = smooth(seg(t, T_DIE + 0.15, T_DIE + 0.45));
  const dying = bump(t, T_DIE - 0.05, T_DIE + 0.4);
  // strike lift of the neck during the chase
  let lift = 0;
  if (t > 51.5 && t < T_DIE + 0.2) lift = 0.9 + Math.sin(t * 6) * 0.15;
  lift = Math.max(lift, dying * 2.6) * (1 - dead);
  const spine = (u) => {
    const s = u * LEN;
    let p = coilPoint(s, wake);
    if (rear > 0) {
      const q = rearPoint(s, lean);
      p = [lerp(p[0], q[0], rear), lerp(p[1], q[1], rear), lerp(p[2], q[2], rear)];
    }
    if (chase > 0) {
      const q = chasePoint(s, t);
      const nk = smooth(clamp((u - 0.8) * 6));
      q[1] += nk * lift * (1 - clamp((u - 0.97) * 30) * 0.4);
      p = [lerp(p[0], q[0], chase), lerp(p[1], q[1], chase), lerp(p[2], q[2], chase)];
    }
    return p;
  };
  let flash = 0;
  for (const s of SHOTS) flash = Math.max(flash, bump(t, s + 0.12, s + 0.42));
  const fade = 1 - seg(t, T_GONE - 0.1, T_GONE);
  cobra.shape(spine, {
    roll: (u) => dead * Math.PI * smooth(clamp((u - 0.45) * 2.6)),
    pale: Math.max(dead, seg(t, T_DIE, T_DIE + 0.2) * 0.6),
    flash: flash * 0.22,
    glow: seg(t, T_REAR + 0.05, T_REAR + 0.3) * (1 - seg(t, 51.0, 51.4)),
    tongue: t > T_REAR + 0.2 && t < T_DIE ? 0.7 + Math.sin(t * 20) * 0.3 : 0,
    jaw: dying * (1 - dead),
  });
  cobra.position.y = -(1 - fade) * 2.4;
  const hpOn = t > 51.85 && t < T_DIE + 0.25;
  cobraHp.visible = hpOn;
  if (hpOn) {
    const h = headTrack(t);
    cobraHp.position.set(h[0] + 1.3, 4.6, h[1] - 1.2);
    cobraHp.set(cobraHpTrack(t));
  }
}

// ---------------- build sites: pad → payment stream → building pops in ----------------
const SITE = {
  house: { at: POS.house1, show: 55.3, pay0: 57.5, pay1: 58.2, up: 58.35, r: 2.2 },
  barracks: { at: POS.barracks, show: 60.2, pay0: 73.3, pay1: 73.95, up: 74.1, r: 2.8 },
  pen: { at: POS.penPad, bAt: POS.pen, show: 74.6, pay0: 82.5, pay1: 83.1, up: 83.22, dustAt: 83.3, padOff: 83.15, flat: true, r: 2.8 },
  t2: { at: POS.tower2, show: 83.12, pay0: 86.15, pay1: 86.4, up: 86.62, r: 1.4, gold: true },
  t3: { at: POS.tower3, show: 83.12, pay0: 86.4, pay1: 86.65, up: 86.98, r: 1.4, gold: true },
};

function updSite(t, s, h) {
  const a = pop(t, s.show, 0.25);
  s.pad.visible = t >= s.show && t < (s.padOff ?? s.up + 0.12);
  s.pad.scale.set(a, 1, a);
  s.pad.state(t > lerp(s.pay0, s.pay1, 0.5) ? 'blue' : 'idle');
  s.stream.play(t, { t0: s.pay0, t1: s.pay1, from: [h.x, 1.6, h.z], to: [s.at[0], 0.15, s.at[1]], arc: 1.8, dur: 0.34 });
  const c = s.bAt || s.at;
  // plain buildings appear at once inside a white flash and shed a few chips; gold ones rise in a light pillar
  const plain = !s.gold && !s.flat;
  if (plain) s.pad.visible = s.pad.visible && t < s.up;
  s.dust.play(t, s.dustAt ?? (plain ? s.up + 0.3 : s.up - 0.05), c[0], c[1], plain ? { spread: s.r * 1.2, size: s.r * 0.4, dur: 0.5, y: 0.7 } : { spread: s.r, size: s.r * 0.85, dur: 0.8, y: 0.5 });
  s.flash.play(t, s.gold ? s.up - 0.08 : 1e9, c[0], c[1], { w: 3.6, h: 7.5, dur: 0.75 });
  // the pen is laid out white on the ground first, then takes its colours
  s.white.play(t, !s.gold ? s.up - 0.04 : 1e9, c[0], plain ? 1.3 : 0.6, c[1], { size: s.r * 2.5, dur: 0.5, spin: 0 });
  if (!s.gold && s.white.visible) {
    const u = (t - s.up + 0.04) / 0.5;
    s.white.scale.setScalar(s.r * 2.5);
    s.white.material.opacity = 1 - Math.max(0, u - 0.35) / 0.65;
  }
  const k = pop(t, s.up, plain ? 0.14 : 0.4);
  s.b.visible = k > 0;
  if (k > 0) s.b.scale.set(k, k * (1 + bump(t, s.up, s.up + (plain ? 0.3 : 0.5)) * (plain ? 0.08 : 0.14)), k);
  if (s.b.model) {
    s.b.model.rotation.x = 0;
    s.b.model.rotation.z = 0;
    s.b.model.position.y = 0;
  }
}

// ---------------- miners ----------------
const MINERS = [
  { t0: 58.85, dig: 61.6, path: walker([[58.85, -4.9, 11.4], [59.15, -5.1, 9.3], [60.0, -5.1, 9.3, 150], [60.55, -3.4, 4.2], [61.1, -1.2, 0.2], [61.6, -0.1, -1.7], [90.5, -0.1, -1.7, 70]]) },
  { t0: 59.0, dig: 61.7, path: walker([[59.0, -4.9, 11.4], [59.3, -4.7, 9.9], [60.05, -4.7, 9.9, 150], [60.7, -1.8, 3.0], [61.25, 2.4, 0.9], [61.7, 4.3, -0.6], [90.5, 4.3, -0.6, 200]]) },
];

// ---------------- the wall between the base and the sheep meadow ----------------
const WHACK = [66.25, 66.6, 66.95];
const T_BREAK = 67.03;
const BAA = [
  [0.9, 26.6],
  [-1.6, 27.6],
  [-0.3, 28.2],
  [-2.2, 29.6],
  [0.4, 29.4],
  [-0.6, 26.0],
  [1.2, 30.8],
  [-1.2, 29.2],
];

// ---------------- sheep ----------------
const SHEEP = [
  walker([[67.0, 2.3, 27.3, 200], [70.6, 2.3, 27.3, 200], [71.4, 0.9, 25.9], [71.9, 0.9, 25.9, 90], [72.3, 1.5, 27.2], [72.9, 2.2, 29.5], [74.5, 5.0, 32.8], [80.6, 5.0, 32.8, 250], [81.2, 3.3, 31.1], [81.9, -1.6, 26.2], [82.6, -7.8, 22.8], [83.9, -7.8, 22.8, 240], [84.5, -10.6, 24.5], [90.5, -10.6, 24.5, 100]]),
  walker([[67.0, 2.1, 29.0, 120], [69.0, 2.1, 29.0, 120], [69.6, 1.8, 28.8], [70.6, 1.8, 28.8, 200], [71.4, 1.1, 27.2], [71.9, 1.1, 27.2, 90], [72.3, 1.6, 28.4], [72.9, 1.7, 30.9], [74.5, 4.3, 34.1], [80.6, 4.3, 34.1, 250], [81.2, 2.6, 31.9], [81.95, -2.0, 26.0], [82.65, -6.4, 22.1], [84.0, -6.4, 22.1, 240], [84.65, -9.5, 25.5], [90.5, -9.5, 25.5, 60]]),
  walker([[67.0, -1.3, 29.4, 80], [69.0, -1.3, 29.4, 80], [69.6, -0.9, 29.9], [70.6, -0.9, 29.9, 100], [71.4, -2.2, 28.7], [71.9, -2.2, 28.7, 90], [72.3, -1.0, 29.6], [72.9, -0.2, 31.5], [74.5, 3.3, 34.4], [80.6, 3.3, 34.4, 250], [81.2, 1.9, 33.0], [82.0, -2.3, 26.2], [82.7, -5.7, 23.3], [84.15, -5.7, 23.3, 250], [84.8, -10.2, 26.4], [90.5, -10.2, 26.4, 130]]),
];

// ---------------- the red raiders (leader + two swordsmen) ----------------
const RAID = [
  {
    die: 79.3,
    path: walker([[68.5, 7.0, 39.5], [69.4, 3.2, 33.7], [69.9, 3.2, 33.7, 225], [70.0, 2.7, 31.9], [70.3, 3.0, 32.8], [70.6, 3.0, 32.8, 225], [71.4, -1.0, 26.6], [72.2, -1.0, 26.6, 225], [72.3, -0.4, 27.6], [73.8, 3.0, 31.9], [76.5, 3.0, 31.9, 225], [79.3, 3.0, 31.9, 225]]),
    hp: track([[77.0, 1], [78.0, 0.75], [78.8, 0.35], [79.3, 0]]),
  },
  {
    die: 79.0,
    path: walker([[68.5, 6.2, 40.8], [69.4, 2.4, 35.0], [70.5, 2.4, 35.0, 225], [71.4, -2.5, 27.5], [72.2, -2.5, 27.5, 225], [72.3, -1.7, 28.2], [73.8, 1.6, 33.3], [76.5, 1.6, 33.3, 225], [79.0, 1.6, 33.3, 225]]),
    hp: track([[77.0, 1], [78.2, 0.6], [79.0, 0]]),
  },
  {
    die: 78.5,
    path: walker([[68.5, 8.2, 39.3], [69.4, 4.4, 33.5], [70.5, 4.4, 33.5, 225], [71.4, -0.1, 26.3], [72.2, -0.1, 26.3, 225], [72.3, 0.6, 27.2], [73.8, 4.0, 31.8], [76.5, 4.0, 31.8, 225], [78.5, 4.0, 31.8, 225]]),
    hp: track([[77.0, 1], [77.8, 0.5], [78.5, 0]]),
  },
];

// ---------------- blue soldiers from the barracks ----------------
const DOOR = [-1.6, 19.8];
const BLUE = [
  { t0: 74.8, die: 99, hp: 0.75, path: walker([[74.8, ...DOOR], [75.2, -3.6, 21.1], [75.95, -3.6, 21.1, 0], [76.45, -3.3, 26.1], [77.0, -2.4, 29.2], [81.3, -2.4, 29.2, 45], [81.9, -3.4, 25.4], [82.6, -7.1, 20.8], [90.5, -7.1, 20.8, 120]]) },
  { t0: 75.0, die: 78.9, hp: 0, path: walker([[75.0, ...DOOR], [75.35, -2.3, 20.6], [76.0, -2.3, 20.6, 0], [76.5, -2.4, 24.6], [77.05, -1.2, 29.3], [78.9, -1.2, 29.3, 45]]) },
  { t0: 75.2, die: 78.3, hp: 0, path: walker([[75.2, ...DOOR], [75.5, -0.9, 21.1], [76.0, -0.9, 21.1, 0], [76.5, -0.2, 24.6], [77.1, 0.5, 28.1], [78.3, 0.5, 28.1, 45]]) },
  { t0: 75.4, die: 99, hp: 0.6, path: walker([[75.4, ...DOOR], [75.65, 0.1, 20.4], [76.05, 0.1, 20.4, 0], [76.55, 0.2, 26.4], [77.1, 1.7, 27.6], [81.3, 1.7, 27.6, 45], [81.9, -2.6, 26.0], [82.7, -6.6, 24.6], [90.5, -6.6, 24.6, 100]]) },
];
const T_FIGHT0 = 76.95;
const T_FIGHT1 = 79.3;

// ---------------- the horde ----------------
const HORDE_N = 196;
const HORDE_PATH = [
  [-1.4, 26.0],
  [0.2, 28.2],
  [1.9, 30.5],
  [3.8, 33.0],
  [5.66, 35.34],
  [7.52, 37.68],
  [9.38, 40.02],
  [11.24, 42.36],
  [13.1, 44.7],
  [14.96, 47.04],
  [16.82, 49.38],
  [18.68, 51.72],
  [20.54, 54.06],
  [22.4, 56.4],
];
const hordeCum = [0];
for (let i = 1; i < HORDE_PATH.length; i++) hordeCum.push(hordeCum[i - 1] + Math.hypot(HORDE_PATH[i][0] - HORDE_PATH[i - 1][0], HORDE_PATH[i][1] - HORDE_PATH[i - 1][1]));
const hordeFront = track([
  [84.6, 17],
  [85.3, 10.8],
  [85.9, 6.6],
  [86.8, 3.6],
  [87.5, 1.3],
]);
const KILL_SPEED = 2.2;
const frontD = (t) => (t <= 87.5 ? hordeFront(t) : 1.3 - (t - 87.5) * KILL_SPEED);

function hordeAt(d, lat) {
  let i = 1;
  while (i < HORDE_PATH.length - 1 && hordeCum[i] < d) i++;
  const a = HORDE_PATH[i - 1];
  const b = HORDE_PATH[i];
  const L = hordeCum[i] - hordeCum[i - 1];
  const tx = (b[0] - a[0]) / L;
  const tz = (b[1] - a[1]) / L;
  const u = d - hordeCum[i - 1];
  const hw = lerp(0.9, 2.05, smooth(clamp(d / 4))) - clamp((d - 9) * 0.15, 0, 0.45);
  return [a[0] + tx * u + tz * lat * hw, a[1] + tz * u - tx * lat * hw, tx, tz];
}

function buildHorde() {
  const h = { m: [] };
  for (let i = 0; i < HORDE_N; i++) {
    const row = Math.floor(i / 5);
    const off = row * 0.8 + hash(i, 31) * 0.45;
    const lat = (((i % 5) + 0.5) / 5 - 0.5) * 2 + (hash(i, 32) - 0.5) * 0.3;
    const kill = 0.3 + hash(i, 33) * 1.8;
    const die = 87.5 + Math.max(0.05, (1.3 + off - kill) / KILL_SPEED);
    const p = hordeAt(kill, lat);
    h.m.push({ off, lat, kill, die, x: p[0], z: p[1], bx: p[2], bz: p[3], ph: hash(i, 34) * 6 });
  }
  h.order = h.m.map((_, i) => i).sort((a, b) => h.m[a].die - h.m[b].die);
  h.inst = instances(crowdProto(() => hordeSoldier(1.15)), HORDE_N);
  h.bodies = instances(crowdProto(() => stoneSoldier(1.2)), 16);
  h.coins = instances(coinModel(), 24, { cast: false });
  h.cuts = [0, 1, 2, 3].map(() => slashSprite(0x9fd8ff));
  h.bolts = [bolt(0xeaf6ff), bolt(0xeaf6ff)];
  return h;
}

function updHorde(t) {
  const on = t > 84.5;
  H.inst.visible = on;
  H.bodies.visible = on && t > 87.5;
  H.coins.visible = on && t > 87.5;
  if (!on) {
    H.cuts.forEach((c) => (c.visible = false));
    H.bolts.forEach((b) => (b.visible = false));
    return;
  }
  const f = frontD(t);
  let dead = 0;
  for (let i = 0; i < HORDE_N; i++) {
    const m = H.m[i];
    if (t >= m.die) {
      dead++;
      H.inst.set(i, 0, -100, 0, 0, 0);
      continue;
    }
    const d = Math.max(f + m.off, m.kill);
    const p = hordeAt(d, m.lat);
    H.inst.set(i, p[0], Math.abs(Math.sin(t * 9 + m.ph)) * 0.09, p[1], Math.atan2(-p[2], -p[3]) + Math.sin(t * 5 + m.ph) * 0.12, 1);
  }
  H.inst.commit();
  const latest = (k, n) => dead - 1 - ((((dead - 1 - k) % n) + n) % n);
  for (let k = 0; k < 16; k++) {
    const j = latest(k, 16);
    const m = j >= 0 ? H.m[H.order[j]] : null;
    const u = m ? (t - m.die) / 0.6 : 2;
    if (u > 1) H.bodies.set(k, 0, -100, 0, 0, 0);
    else H.bodies.set(k, m.x + m.bx * u * 1.8 + (hash(j, 5) - 0.5) * 2 * u, 0.3 + Math.sin(Math.PI * u) * (1.5 + hash(j, 6) * 1.3), m.z + m.bz * u * 1.8, j + u * 5, 1 - u * 0.25, u * 7, u * 4);
  }
  H.bodies.commit();
  for (let k = 0; k < 24; k++) {
    const j = latest(k, 24);
    const m = j >= 0 ? H.m[H.order[j]] : null;
    const u = m ? (t - m.die) / 0.9 : 2;
    if (u > 1) H.coins.set(k, 0, -100, 0, 0, 0);
    else H.coins.set(k, m.x + (hash(j, 7) - 0.5) * 3.2 * u, 0.6 + Math.sin(Math.PI * Math.min(1, u * 1.15)) * (2.2 + hash(j, 8) * 1.6), m.z + (hash(j, 9) - 0.7) * 2.4 * u, t * 9 + j, 1.15, t * 11 + j);
  }
  H.coins.commit();
  H.cuts.forEach((c, k) => {
    const j = latest(k, 4);
    if (j < 0) {
      c.visible = false;
      return;
    }
    const m = H.m[H.order[j]];
    c.play(t, m.die - 0.05, m.x, 1.1, m.z, { size: 2.9, dur: 0.26, rot: j });
  });
}
function bigTower() {
  const tw = tower();
  tw.scale.set(1.3, 1.15, 1.3);
  const g = group(tw);
  g.archer = tw.archer;
  return g;
}

function build() {
  root = new THREE.Group();
  rig = lights(root, { range: 34, dir: [8, 13, -3], hemi: 1.15, sun: 1.9, sky: 0xdfe8ff, ground: 0x3a5a66 });
  W = buildWorld(root);

  hero = king({ scale: 0.86 });
  root.add(hero);
  lootCoin = bake(group(cyl(0.17, 0.17, 0.07, 0xe58a1c, { seg: 10 }), cyl(0.11, 0.11, 0.075, 0xffb83c, { seg: 10, outline: false })));
  backCoins = group();
  for (let i = 0; i < 8; i++) {
    const c = lootCoin.clone();
    c.position.set(Math.sin(i * 2.1) * 0.03, i * 0.075, Math.cos(i * 1.7) * 0.03);
    backCoins.add(c);
  }
  backCoins.position.set(0, 1.05, -0.5);
  hero.add(backCoins);
  ring = heroRing(0.92);
  hero.add(ring);
  hero.add(blobShadow(0.7, 0.2));
  heroHp = healthBar(0x55d43a, 1.0);
  root.add(heroHp);

  cobra = snake({ r: 0.92 });
  root.add(cobra);
  cobraHp = healthBar(0xe6231a, 3.0);
  root.add(cobraHp);

  red1 = redSoldier({ tool: 'pick', scale: BIPED });
  root.add(red1);

  twr1 = bigTower();
  twr1.position.set(POS.tower1[0], 0, POS.tower1[1]);
  twr1.rotation.y = -0.5;
  twr1.archer.scale.setScalar(0.82);
  root.add(twr1);
  pad1 = sitePad('tower', 15, 2.3);
  pad1.position.set(POS.tower1[0], 0.04, POS.tower1[1]);
  pad1.rotation.y = 0.45;
  root.add(pad1);

  S = SITE;
  const site = (key, padObj, building, proto) => {
    const s = SITE[key];
    s.pad = padObj;
    padObj.position.set(s.at[0], 0.04, s.at[1]);
    padObj.rotation.y = 0.5;
    root.add(padObj);
    s.b = building;
    s.stream = stream(12, proto ? { proto } : {});
    s.dust = dust(10, 0xffffff);
    s.flash = pillar(s.gold ? 0xffd35a : 0xdcefff);
    s.white = spark(0xffffff, 'glow');
    root.add(s.stream, s.dust, s.flash, s.white);
  };
  site('house', sitePad('house', 50, 2.5, 'meat'), W.house1, meatProto());
  site('barracks', sitePad('swords', 50, 2.6), W.barracks);
  site('pen', sitePad('pen', 50, 2.6), W.pen);
  for (const key of ['t2', 't3']) {
    const tw = bigTower();
    tw.position.set(SITE[key].at[0], 0, SITE[key].at[1]);
    tw.rotation.y = key === 't2' ? 0.25 : -0.2;
    tw.archer.scale.setScalar(0.82);
    root.add(tw);
    site(key, sitePad('tower', 20, 2.3), tw);
  }

  A = {
    miners: [villager({ tool: 'pick', scale: BIPED }), worker({ tool: 'pick', scale: BIPED })],
    sheep: SHEEP.map(() => collarSheep()),
    raid: [redKing(), redSoldier({ own: true, scale: BIPED }), redSoldier({ own: true, scale: BIPED })],
    raidHp: RAID.map((_, i) => healthBar(0xe6231a, i ? 0.9 : 1.1)),
    blue: BLUE.map(() => blueSoldier({ own: true, scale: BIPED })),
    blueHp: BLUE.map(() => healthBar(0x55d43a, 0.9)),
    locks: [padlock(3.4), padlock(3.4)],
  };
  for (const v of Object.values(A)) for (const o of v) root.add(o);
  A.locks[0].position.set(POS.lockTop[0], 1.2, POS.lockTop[1]);
  A.locks[1].position.set(POS.lockSW[0], 1.2, POS.lockSW[1]);

  B = {
    devil: bubble('😈', 1.75),
    fear: bubble('😨', 1.75),
    sweat: bubble('😓', 1.75),
    anxious: bubble('😰', 1.75),
    party: bubble('🥳', 1.75),
    gold: iconBubble('gold-ore', drawGoldOre, 1.75),
    love: bubble('😍', 1.75),
    scream: bubble('😱', 1.75),
    angry: bubble('😡', 1.75),
    raid: bubble('😈', 1.75),
    grin0: bubble('😀', 1.75),
    grin1: bubble('😄', 1.75),
    grin2: bubble('😃', 1.75),
    what: mark('?', '#ffcf1c', 2.2),
    bang: mark('!', '#ffcf1c', 1.6),
    what2: mark('?', '#ffcf1c', 1.7),
    ticks: tickMarks(1.2),
  };
  for (const b of Object.values(B)) root.add(b);

  F = {
    flames: [flameSprite(9, 12), flameSprite(7, 9.5), flameSprite(6, 8)],
    shot0: bolt(0xbfe6ff),
    slash0: slashSprite(0xbfe6ff),
    redHp: healthBar(0xe6231a, 0.9),
    coins0: burst(12, { seed: 7 }),
    pay1: stream(12),
    flash1: pillar(0xffd35a),
    dust1: dust(8, 0xfff0c0),
    bolts: SHOTS.map(() => bolt(0xeaf6ff)),
    hits: SHOTS.map(() => slashSprite(0xa8dcff)),
    hits2: SHOTS.map(() => spark(0xffffff)),
    meat: [0, 1, 2, 3, 4].map(() => gainLabel('meat', '+10')),
    penMeat: [0, 1, 2].map(() => gainLabel('meat', '+10')),
    coinGain: [0, 1, 2, 3, 4, 5].map(() => gainLabel('coin', '+10')),
    baa: BAA.map(() => label('咩~', { color: '#ffb11f', stroke: '#fff4d8', stroke2: '#c2500a', size: 1.45 })),
    whack: WHACK.map(() => spark(0xffe9a8)),
    rubble: burst(16, { proto: W.chunkProto, seed: 5, cast: true }),
    breachDust: [dust(8, 0xdfe4ee), dust(8, 0xdfe4ee)],
    kingHit: slashSprite(0x9fd4ff),
    cuts: Array.from({ length: 16 }, () => slashSprite(0xbfe6ff)),
    streaks: Array.from({ length: 6 }, () => bolt(0xffffff)),
    kingFlash: spark(0xffffff),
    loot: RAID.map((_, i) => burst(20, { seed: 11 + i, proto: lootCoin })),
    zdust: Array.from({ length: 5 }, () => dust(6, 0xffffff)),
  };
  for (const v of Object.values(F)) for (const o of Array.isArray(v) ? v : [v]) root.add(o);

  H = buildHorde();
  root.add(H.inst, H.bodies, H.coins, ...H.cuts, ...H.bolts);
  return root;
}

function gain(m, t, t0, x, y, z) {
  const u = (t - t0) / 0.8;
  m.visible = u > 0 && u < 1;
  if (!m.visible) return;
  m.position.set(x, y + u * 0.9, z);
  m.material.opacity = 1 - seg(u, 0.7, 1);
}

function biped(o, w, t, extra) {
  o.position.set(w.x, 0, w.z);
  o.rotation.y = w.angle;
  o.pose({ walk: w.dist, moving: w.moving, t, ...extra });
}

function update(t, env) {
  env.bg(0x000000);
  const c = camTrack(t);
  env.cam({ target: [c[0], c[1]], dist: c[2], pitch: c[3], yaw: c[4], fov: 30 });
  rig.follow(c[0], c[1]);
  const hud = [['coin', coinHud(t)]];
  if (t >= 56.05) hud.push(['meat', meatHud(t)]);
  env.hud(hud);
  env.alarm(seg(t, 84.4, 85.0) * (1 - seg(t, 86.95, 87.3)) * (0.6 + 0.12 * Math.sin(t * 9)));

  // ---- world state ----
  const open = seg(t, T_BREAK, T_BREAK + 0.3);
  W.landSheep.reveal(open);
  W.sheepDeco.visible = open > 0;
  W.goldMid.visible = t >= T_GONE;
  W.torch.tick(t);
  W.sparkles.forEach((s, i) => {
    const ph = (t * 0.9 + i * 0.37) % 1.6;
    const a = bump(ph, 0, 0.55);
    s.visible = a > 0.02;
    s.scale.setScalar(a * (0.7 + (i % 3) * 0.35));
    s.material.opacity = a;
  });

  // ---- hero ----
  const h = heroPath(t);
  let lunge = 0;
  for (const w of WHACK) lunge = Math.max(lunge, bump(t, w - 0.14, w + 0.12));
  const hx = h.x + Math.sin(h.angle) * lunge * 0.45;
  const hz = h.z + Math.cos(h.angle) * lunge * 0.45;
  hero.position.set(hx, 0, hz);
  hero.rotation.y = h.angle;
  hero.pose({ walk: h.dist, moving: h.moving, t, lean: lunge * 0.35 });
  const nBack = Math.round(8 * seg(t, 81.0, 81.4) * (1 - seg(t, 82.55, 83.05)));
  backCoins.visible = nBack > 0;
  backCoins.children.forEach((c, i) => (c.visible = i < nBack));
  ring.rotation.z = -h.angle;
  const hpOn = (t > 51.85 && t < 55.0) || (t > 70.0 && t < 72.1);
  heroHp.visible = hpOn;
  if (hpOn) {
    heroHp.position.set(hx, 2.75, hz);
    heroHp.set(t > 70 ? 0.72 : t > 53.3 ? 0.8 : 1);
  }

  updCobra(t);

  // ---- the red scout by the gold ----
  const T_HIT = 48.55;
  const rx = 1.15;
  const rz = -1.35;
  red1.visible = t < 49.1;
  if (red1.visible) {
    red1.position.set(rx, 0, rz);
    red1.rotation.y = 1.2;
    red1.pose({ t, swing: t < T_HIT ? (t * 1.5) % 1 : undefined, lie: t > T_HIT + 0.15 });
    red1.scale.setScalar(1 - seg(t, 48.95, 49.1));
  }
  F.shot0.play(t, T_HIT - 0.12, [hx + 0.4, 1.3, hz - 0.5], [rx, 0.8, rz], { dur: 0.12, len: 5, w: 0.1 });
  F.slash0.play(t, T_HIT, rx, 0.9, rz, { size: 2.6, dur: 0.3 });
  F.redHp.visible = t > T_HIT - 0.05 && t < T_HIT + 0.3;
  F.redHp.position.set(rx, 2.1, rz);
  F.redHp.set(0.35);
  F.coins0.play(t, { t0: 48.95, x: rx, z: rz, y: 0.6, spread: 0.9, up: 3, collect: 49.45, collectSpan: 0.3, to: [hx, 1.4, hz] });

  // ---- flames behind the rearing cobra ----
  F.flames.forEach((f, i) => {
    const a = seg(t, 49.6 + i * 0.05, 49.85 + i * 0.05) * (1 - seg(t, 50.45, 50.8));
    f.visible = a > 0.02;
    const k = a * (1 + Math.sin(t * 17 + i * 2) * 0.06);
    f.position.set(POS.gold[0] + [3.2, 7.0, -0.6][i], 0, POS.gold[1] - [5.6, 3.2, 6.6][i]);
    f.scale.set(f.userData.w * k * (i === 1 ? -1 : 1), f.userData.h * k * (1 + Math.sin(t * 23 + i) * 0.07), 1);
  });

  // ---- pad 1 → tower 1 ----
  const T_PAID1 = 51.55;
  const T_TWR1 = 51.8;
  pad1.visible = t < T_TWR1 + 0.15;
  pad1.state(t > T_PAID1 ? 'blue' : 'idle');
  const ts = pop(t, T_TWR1 + 0.1, 0.3);
  twr1.visible = ts > 0;
  twr1.scale.set(ts, ts * (1 + bump(t, T_TWR1 + 0.1, T_TWR1 + 0.5) * 0.12), ts);
  const head = headTrack(t);
  const aim = Math.atan2(head[0] - POS.tower1[0], head[1] - POS.tower1[1]) - twr1.rotation.y;
  twr1.archer.rotation.y = t > 52.2 && t < T_DIE + 0.3 ? aim : 1.9;
  F.pay1.play(t, { t0: 51.2, t1: 51.75, from: [hx, 1.5, hz], to: [POS.tower1[0], 0.1, POS.tower1[1]], arc: 1.3, dur: 0.3 });
  F.flash1.play(t, T_TWR1 - 0.05, POS.tower1[0], POS.tower1[1], { w: 3.4, h: 7, dur: 0.75 });
  F.dust1.play(t, T_TWR1, POS.tower1[0], POS.tower1[1], { spread: 1.6, size: 1.2, dur: 0.6, y: 0.3 });
  SHOTS.forEach((s, i) => {
    const from = [POS.tower1[0], 3.2, POS.tower1[1]];
    const to = [head[0] - 0.4, 1.6, head[1] + 0.3];
    F.bolts[i].play(t, s, from, to, { dur: 0.14, len: 3.2, w: 0.1 });
    F.hits[i].play(t, s + 0.12, to[0], to[1], to[2], { size: 3.0, dur: 0.3, rot: i });
    F.hits2[i].play(t, s + 0.12, to[0], to[1], to[2], { size: 2.0, dur: 0.2 });
  });

  // ---- meat from the carcass ----
  F.meat.forEach((m, i) => gain(m, t, 56.15 + i * 0.2, -5.9 + (i % 2) * 0.5, 1.9, 6.2));

  // ---- build sites ----
  const hp = { x: hx, z: hz };
  for (const s of Object.values(S)) updSite(t, s, hp);

  // ---- miners ----
  A.miners.forEach((m, i) => {
    const d = MINERS[i];
    const k = pop(t, d.t0, 0.25);
    m.visible = k > 0 && (t < 64.6 || t > 89.0);
    if (!m.visible) return;
    const w = d.path(t);
    biped(m, w, t, t > d.dig ? { swing: (t * 1.7 + i * 0.45) % 1 } : null);
    m.scale.setScalar(k);
  });
  F.coinGain.forEach((m, j) => {
    const w = MINERS[j % 2].path(62);
    gain(m, t, 61.75 + j * 0.3, w.x, 1.8, w.z);
  });

  // ---- the hidden sheep: bleats, the wall coming down ----
  F.baa.forEach((b, i) => {
    for (let n = 0; n < 2; n++) {
      const t0 = 63.75 + (i + n * BAA.length) * 0.22;
      const u = (t - t0) / 1.0;
      if (u < 0 || u > 1 || t0 > T_BREAK - 0.5) continue;
      const k = pop(t, t0, 0.2) * (1 - seg(u, 0.75, 1));
      b.visible = k > 0.02;
      b.position.set(BAA[i][0] + n * 0.7, 1.2 + u * 0.5, BAA[i][1] + n * 0.9);
      b.setSize(k);
      b.material.rotation = (hash(i, 3) - 0.5) * 0.3;
      return;
    }
    b.visible = false;
  });
  const shake = Math.max(...WHACK.map((w) => bump(t, w, w + 0.25)));
  const crack = seg(t, 66.95, T_BREAK);
  const gone = seg(t, T_BREAK, T_BREAK + 0.14);
  W.breachIdx.forEach((i, k) => {
    const j = shake * 0.06 + crack * 0.1;
    W.setPillar(i, Math.sin(t * 70 + k * 2) * j, -gone * 1.3 - crack * 0.12, Math.cos(t * 63 + k) * j, 1 - gone, Math.sin(t * 40 + k) * crack * 0.15);
  });
  W.wall.commit();
  const bm = POS.breachMid;
  F.whack.forEach((s, i) => s.play(t, WHACK[i], bm[0] - 0.5, 1.1, bm[1] - 0.7, { size: 2.2, dur: 0.22 }));
  F.rubble.play(t, { t0: T_BREAK - 0.03, x: bm[0], z: bm[1], y: 0.9, spread: 2.5, up: 3.2, gone: T_BREAK + 0.5, scale: 1.1 });
  F.breachDust[0].play(t, T_BREAK - 0.05, bm[0] - 0.9, bm[1] + 0.8, { spread: 1.3, size: 0.9, dur: 0.38, y: 0.5 });
  F.breachDust[1].play(t, T_BREAK + 0.02, bm[0] + 0.9, bm[1] - 0.6, { spread: 1.3, size: 0.9, dur: 0.38, y: 0.5, seed: 4 });

  // ---- sheep ----
  A.sheep.forEach((s, i) => {
    s.visible = t > T_BREAK;
    if (!s.visible) return;
    const w = SHEEP[i](t);
    s.position.set(w.x, 0, w.z);
    s.rotation.y = w.angle;
    s.pose({ walk: w.dist, moving: w.moving, t, graze: !w.moving && t < 68.4 });
    s.collar(t < 68.9 + i * 0.2 ? null : t < 70.9 + i * 0.15 ? 'blue' : t < 80.55 + i * 0.1 ? 'red' : 'blue');
  });

  // ---- raiders ----
  const fight = t > T_FIGHT0 && t < T_FIGHT1;
  A.raid.forEach((r, i) => {
    const d = RAID[i];
    r.visible = t > 68.45 && t < d.die + 0.12;
    A.raidHp[i].visible = r.visible && t > 76.4;
    if (!r.visible) return;
    const w = d.path(t);
    biped(r, w, t, fight || (t > 69.9 && t < 70.3) ? { swing: (t * 2.1 + i * 0.37) % 1 } : null);
    r.scale.setScalar(1 - seg(t, d.die, d.die + 0.12));
    if (r.flash) r.flash(seg(t, d.die - 0.25, d.die) * 0.9);
    A.raidHp[i].position.set(w.x, i ? 2.2 : 2.7, w.z);
    A.raidHp[i].set(d.hp(t));
    F.loot[i].play(t, { t0: d.die, x: w.x, z: w.z, y: 0.8, spread: 1.8, up: 3.5, scale: 1.25, collect: 80.72 + i * 0.02, collectSpan: 0.15, to: [hx, 1.4, hz] });
  });
  RAID.forEach((d, i) => {
    if (t >= d.die + 0.12) {
      const w = d.path(d.die);
      F.loot[i].play(t, { t0: d.die, x: w.x, z: w.z, y: 0.8, spread: 1.8, up: 3.5, scale: 1.25, collect: 80.72 + i * 0.02, collectSpan: 0.15, to: [hx, 1.4, hz] });
    } else if (t < d.die) F.loot[i].visible = false;
  });
  F.kingHit.play(t, 70.0, hx, 1.2, hz, { size: 3.4, dur: 0.35 });

  // ---- blue soldiers ----
  A.blue.forEach((b, i) => {
    const d = BLUE[i];
    const k = pop(t, d.t0, 0.2);
    b.visible = k > 0 && t < d.die + 0.12;
    A.blueHp[i].visible = b.visible && t > 76.2 && t < 79.45;
    if (!b.visible) return;
    const w = d.path(t);
    biped(b, w, t, fight ? { swing: (t * 2.3 + i * 0.29) % 1 } : null);
    b.scale.setScalar(k * (1 - seg(t, d.die, d.die + 0.12)));
    b.flash(seg(t, d.die - 0.3, d.die) * 0.9);
    A.blueHp[i].position.set(w.x, 2.2, w.z);
    A.blueHp[i].set(lerp(1, d.hp, seg(t, T_FIGHT0, Math.min(d.die, T_FIGHT1))));
  });
  F.cuts.forEach((s, k) => {
    const t0 = T_FIGHT0 + k * 0.15;
    let w;
    if (k % 2 === 0) {
      const d = RAID[(k >> 1) % 3];
      w = (t0 < d.die ? d : RAID[0]).path(t0);
    } else {
      const d = BLUE[(k >> 1) % 4];
      w = t0 < d.die ? d.path(t0) : heroPath(t0);
    }
    s.play(t, t0, w.x + (hash(k, 2) - 0.5) * 0.6, 1.0, w.z, { size: 2.7, dur: 0.28, rot: k });
  });
  F.streaks.forEach((s, k) => {
    const t0 = T_FIGHT0 + 0.2 + k * 0.33;
    const a = k % 3 === 0 ? heroPath(t0) : BLUE[k % 4].path(Math.min(t0, BLUE[k % 4].die));
    const d = RAID[k % 3];
    const b = (t0 < d.die ? d : RAID[0]).path(t0);
    s.play(t, t0, [a.x, 1.1, a.z], [b.x, 1.0, b.z], { dur: 0.17, len: 3.6, w: 0.18 });
  });
  F.kingFlash.play(t, 77.9, hx, 1.3, hz, { size: 4.2, dur: 0.3 });

  // ---- pen: meat income ----
  F.penMeat.forEach((m, i) => gain(m, t, 84.45 + i * 0.5, POS.pen[0] + 0.6 + (i % 2) * 0.5, 1.6, POS.pen[1] - 0.2));

  // ---- towers 2 + 3 against the horde ----
  updHorde(t);
  ['t2', 't3'].forEach((key, i) => {
    const s = S[key];
    const start = 87.35 + i * 0.17;
    const p = hordeAt(0.9, i ? -0.5 : 0.5);
    s.b.archer.rotation.y = Math.atan2(p[0] - s.at[0], p[1] - s.at[1]) - s.b.rotation.y;
    const bo = H.bolts[i];
    if (t < start) {
      bo.visible = false;
      return;
    }
    const t0 = start + Math.floor((t - start) / 0.34) * 0.34;
    bo.play(t, t0, [s.at[0], 3.2, s.at[1]], [p[0], 1.0, p[1]], { dur: 0.15, len: 3.4, w: 0.1 });
  });

  // ---- zoom-out: the rest of the kingdom pops in ----
  W.hall.visible = t < 89.32;
  const zpop = (g, t0, i) => {
    const k = pop(t, t0, 0.35);
    g.visible = k > 0;
    g.scale.setScalar(Math.max(k, 0.001));
    F.zdust[i].play(t, t0 - 0.05, g.position.x, g.position.z, { spread: 2.6, size: 2.4, dur: 0.7, y: 0.6 });
  };
  zpop(W.dock, 89.3, 0);
  zpop(W.hall2, 89.55, 1);
  zpop(W.forge, 89.8, 2);
  zpop(W.mill, 89.9, 3);
  zpop(W.westHouse, 90.0, 4);
  if (t > 89.75) W.house1.visible = false;
  A.locks.forEach((l, i) => {
    const k = pop(t, 89.45 + i * 0.25, 0.3);
    l.visible = k > 0;
    l.scale.set(l.userData.w * k, l.userData.h * k, 1);
  });

  // ---- bubbles ----
  const over = (b, t0, t1, x = hx, z = hz, y = 2.6) => {
    b.position.set(x, y, z);
    b.show(t, t0, t1);
  };
  over(B.devil, 46.0, 47.9);
  over(B.fear, 49.55, 50.3);
  over(B.sweat, 50.3, 50.9);
  over(B.anxious, 50.9, 51.5);
  over(B.party, 54.6, 55.75);
  over(B.gold, 59.15, 60.05);
  over(B.what2, 64.95, 65.65, hx, hz, 3.3);
  over(B.love, 67.58, 69.35);
  over(B.scream, 70.0, 71.35);
  over(B.angry, 71.4, 72.7);
  over(B.grin1, 79.35, 80.65);
  const b0 = BLUE[0].path(t);
  const b3 = BLUE[3].path(t);
  over(B.grin0, 79.4, 80.6, b0.x, b0.z, 2.1);
  over(B.grin2, 79.45, 80.7, b3.x, b3.z, 2.1);
  const rk = RAID[0].path(t);
  over(B.raid, 68.7, 70.5, rk.x, rk.z, 2.7);
  over(B.bang, 48.75, 49.05, POS.gold[0] - 0.6, POS.gold[1] + 1.2, 3.4);
  over(B.what, 49.0, 49.65, POS.gold[0] - 0.4, POS.gold[1] - 1.6, 6.4);
  const tk = bump(t, 64.05, 64.65);
  B.ticks.visible = tk > 0.02;
  B.ticks.position.set(hx + 0.9, 2.5, hz);
  B.ticks.scale.setScalar(1.2 * (0.7 + 0.3 * tk));
}

export default { name: 'forest', start: START, end: END, build, update };
