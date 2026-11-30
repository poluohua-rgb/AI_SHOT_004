// 90.50 – 126.00  Desert world: closing the ring round the hall, fencing in the sheep, feeding the starving
// workers, the sawmill, taking the enemy's gold mine, upgrading the hall into a keep and the final city.
import * as THREE from 'three';
import { instances, lights } from '../core/build.js';
import { bang, shout } from '../core/sprites.js';
import { dust, floatUp, healthBar, pillar, spark } from '../core/fx.js';
import { biped, crowdProto, king, sheep } from '../models/chars.js';
import { bump, clamp, counter, hash, lerp, pop, resample, seg, smooth, track, walker } from '../core/util.js';
import * as M from '../models/desert-models.js';
import { BLUE, clump, DFence, RED } from './desert/fence2.js';
import { CAM_KEYS } from './desert/cams.js';
import * as L from './desert/layout.js';
import { grass, SAND, scenery } from './desert/scene.js';
import { buildCity, dusk, duskLights, T_WALL } from './desert/city.js';

const T_CUT1 = 92.45;
const T_PEN = 98.1;
// the ring closes itself once the head is near the old fence; the pen building pops a moment later
const T_AUTO = 97.95;
const T_PENUP = 98.2;
const T_SAW = 107.1;
const T_MINE = 117.0;
const T_DEAD = 119.0;
const T_END = 126;
const T_CLEAR = 122.8;
const KS = 1.0;
const WS = 0.85;
const SHEEP = 0.75;
const HS = 0.85;
const redHeadX = track([
  [90.3, 10.4],
  [90.6, 8.3],
  [91.0, 5.9],
  [91.4, 4.2],
  [91.7, 2.75],
  [92.0, 1.2],
  [92.15, -0.3],
]);

// ---------------------------------------------------------------- camera  [t, [x, z, dist]]
const camTrack = track(CAM_KEYS);

// ---------------------------------------------------------------- HUD
const woodHud = counter([
  [90.5, 49],
  [90.6, 47],
  [91.0, 34],
  [91.4, 23],
  [91.7, 14],
  [92.0, 5],
  [92.2, 0],
  [93.9, 0],
  [94.0, 150],
  [94.2, 171],
  [94.5, 546],
  [94.85, 546],
  [95.0, 450],
  [95.2, 320],
  [95.5, 120],
  [95.8, 0],
  [103.75, 0],
  [104.0, 300],
  [104.3, 409],
  [104.6, 600],
  [104.8, 758],
  [105.0, 930],
  [105.2, 1170],
  [105.4, 975],
  [105.5, 638],
  [105.6, 375],
  [105.8, 0],
  [110.25, 0],
  [110.3, 80],
  [110.4, 160],
  [110.48, 200],
  [110.62, 200],
  [110.7, 286],
  [110.8, 400],
  [110.92, 400],
  [111.0, 600],
  [111.22, 600],
  [111.3, 700],
  [111.4, 800],
  [111.52, 800],
  [111.6, 873],
  [111.8, 1000],
  [112.1, 1203],
  [112.5, 1220],
  [112.9, 1234],
  [113.5, 1259],
  [113.8, 1274],
  [114.3, 1299],
  [114.6, 1314],
  [114.7, 1319],
  [114.8, 1320],
  [114.9, 1073],
  [115.0, 880],
  [115.1, 732],
  [115.2, 454],
  [115.3, 237],
  [115.4, 113],
  [115.5, 23],
  [115.6, 26],
  [115.8, 37],
  [116.0, 44],
  [116.4, 65],
  [116.8, 83],
  [117.0, 96],
  [117.3, 107],
  [117.6, 119],
  [118.0, 134],
  [118.4, 152],
  [118.8, 169],
  [119.2, 186],
  [119.5, 200],
  [119.8, 210],
  [120.0, 217],
  [120.3, 227],
  [120.6, 238],
  [120.9, 249],
  [121.2, 260],
  [121.4, 267],
  [121.8, 284],
  [122.2, 302],
  [122.6, 319],
  [123.0, 337],
  [123.2, 342],
  [123.4, 349],
  [123.5, 394],
  [123.6, 439],
  [123.8, 535],
  [124.0, 639],
  [124.2, 720],
  [124.4, 832],
  [124.6, 928],
  [124.8, 1009],
  [125.0, 1120],
  [125.2, 1224],
  [125.4, 1306],
  [125.6, 1417],
  [125.8, 1513],
  [125.9, 1565],
  [126.0, 1590],
]);
const meatHud = counter([
  [99.85, 0],
  [99.9, 22],
  [100.1, 49],
  [100.3, 84],
  [100.5, 117],
  [100.8, 150],
  [107.9, 150],
  [108.0, 132],
  [108.2, 105],
  [108.4, 82],
  [108.6, 63],
  [108.8, 34],
  [109.0, 11],
  [109.15, 0],
  [123.3, 0],
  [123.4, 1],
  [123.5, 7],
  [123.6, 13],
  [123.8, 25],
  [124.0, 37],
  [124.2, 47],
  [124.4, 61],
  [124.6, 73],
  [124.8, 83],
  [125.0, 97],
  [125.2, 109],
  [125.4, 119],
  [125.6, 133],
  [125.8, 144],
  [125.9, 151],
  [126.0, 154],
]);
const goldHud = counter([
  [120.3, 0],
  [120.6, 15],
  [120.9, 33],
  [121.2, 52],
  [121.4, 64],
  [121.8, 95],
  [122.2, 126],
  [122.6, 155],
  [123.0, 185],
  [123.2, 195],
  [123.4, 207],
  [123.6, 220],
  [123.8, 232],
  [124.0, 245],
  [124.2, 255],
  [124.4, 269],
  [124.6, 281],
  [124.8, 291],
  [125.0, 306],
  [125.2, 318],
  [125.4, 328],
  [125.6, 342],
  [125.8, 354],
  [125.9, 361],
  [126.0, 364],
]);

// ---------------------------------------------------------------- helpers
function sections(parts, step = 0.39) {
  const pts = [];
  const range = {};
  for (const [name, poly] of parts) {
    const r = resample(poly, step);
    range[name] = [pts.length, pts.length + r.length - 1];
    pts.push(...r);
  }
  return { pts, range };
}

/** Lay posts from..to of fence f following keys [[t, frac], ...]; returns the moving fence head. */
function layJob(f, keys, o = {}) {
  const from = o.from ?? 0;
  const to = o.to ?? f.n - 1;
  f.buildOver(keys, { from, to });
  const prog = track(keys);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const dir = to >= from ? 1 : -1;
  const at = (t, lead = 0) => {
    const fi = clamp(lerp(from, to, prog(t)) + lead * dir, lo, hi);
    const a = Math.min(hi - 1, Math.floor(fi));
    const u = fi - a;
    return [lerp(f.pts[a][0], f.pts[a + 1][0], u), lerp(f.pts[a][1], f.pts[a + 1][1], u)];
  };
  return { t0: keys[0][0], t1: keys[keys.length - 1][0], at };
}

/** Rider / walker state while dragging a fence head along a job. */
function onJob(job, t, off = [0, 0], lead = 1.2) {
  const p = job.at(t, lead);
  const q = job.at(t + 0.04, lead);
  const r = job.at(t - 0.04, lead);
  return { x: p[0] + off[0], z: p[1] + off[1], angle: Math.atan2(q[0] - r[0], q[1] - r[1]), moving: true, dist: t * 7 };
}

/** Sprites that pop up at a spot and then fly off to a (moving) target one after another. */
function swarm(make, n) {
  const list = [];
  for (let i = 0; i < n; i++) list.push(make());
  const g = new THREE.Group();
  g.add(...list);
  g.list = list;
  g.play = (t, events) => {
    let ev = null;
    for (const e of events) if (t >= e.t0 && t <= e.t1 + (e.dur ?? 0.35)) ev = e;
    if (!ev) {
      g.visible = false;
      return;
    }
    g.visible = true;
    const cnt = Math.min(n, ev.n ?? n);
    const dur = ev.dur ?? 0.35;
    const from = typeof ev.from === 'function' ? ev.from() : ev.from;
    const to = typeof ev.to === 'function' ? ev.to() : ev.to;
    const sp = ev.spread ?? 0.8;
    for (let i = 0; i < n; i++) {
      const s = list[i];
      if (i >= cnt) {
        s.visible = false;
        continue;
      }
      const born = ev.hover ? ev.t0 + (i / cnt) * (ev.stagger ?? 0.1) : lerp(ev.t0, ev.t1, cnt === 1 ? 0 : i / (cnt - 1));
      const go = ev.hover ? lerp(ev.t0 + ev.hover, ev.t1, cnt === 1 ? 0 : i / (cnt - 1)) : born;
      const u = (t - go) / dur;
      if (t < born || u >= 1) {
        s.visible = false;
        continue;
      }
      let a = hash(i, 31) * 6.283;
      let r = Math.sqrt(hash(i, 17)) * sp;
      let hy = from[1] + hash(i, 5) * sp * 0.8;
      if (ev.burst) {
        // the whole load bursts out of the stack at once and hangs as a ring of icons (one in the middle, two rings round it)
        const ring = i === 0 ? 0 : i < 6 ? 1 : 2;
        a = ring === 1 ? ((i - 1) / 5) * 6.283 + 0.4 : ((i - 6) / Math.max(1, cnt - 6)) * 6.283;
        r = sp * [0, 0.52, 1][ring];
        hy = from[1] + Math.sin(a) * r * 1.25;
        r *= 0.8;
      }
      const hx = from[0] + Math.cos(a) * r;
      const hz = from[2] + (ev.burst ? 0 : Math.sin(a) * r * 0.6);
      const k = pop(t, born, 0.18) * (ev.scale ?? 1);
      s.visible = true;
      s.renderOrder = ev.burst ? 20 + i : 0;
      if (u <= 0) {
        const o = ev.burst ? 1 - smooth(seg(t, born, born + 0.12)) : 0;
        const org = ev.burst || [hx, hy, hz];
        s.position.set(lerp(hx, org[0], o), lerp(hy, org[1], o) + Math.sin(t * 9 + i) * 0.04, lerp(hz, org[2], o));
        s.size(k);
      } else {
        const e = smooth(u);
        const tx = ev.split ? to[i % to.length] : to;
        s.position.set(lerp(hx, tx[0], e), lerp(hy, tx[1], e) + Math.sin(Math.PI * u) * (ev.arc ?? 0.8), lerp(hz, tx[2], e));
        s.size(k * (1 - 0.45 * u));
      }
    }
  };
  g.visible = false;
  return g;
}

// ---------------------------------------------------------------- choreography
const kingKeys = [
  [T_CUT1, -3.3, -1.6],
  [93.6, -3.3, -1.5, 120],
  [94.0, -3.15, -1.25],
  [94.6, -3.15, -1.25, 100],
  [95.0, -3.05, -1.5],
  [95.6, -3.2, -1.9, 200],
  [95.9, -3.45, -2.3],
  [T_PEN, -6.0, 1.0],
  [98.3, -5.7, -0.5],
  [99.3, -5.7, -0.5, 100],
  [99.6, -3.9, -0.8],
  [100.0, -4.3, -2.0],
  [100.4, -4.9, -1.95],
  [100.9, -5.6, -1.4, 60],
  [101.2, -4.3, -0.5],
  [101.85, -4.4, -0.4, 200],
  [101.95, -6.4, 2.0],
  [102.95, -6.4, 2.0, 200],
  [103.15, -4.1, 0.5],
  [103.55, -5.6, 2.5],
  [103.8, -4.7, 2.7],
  [104.0, -4.5, 3.0],
  [104.3, -4.4, 3.3],
  [105.0, -3.3, 4.7],
  [105.4, -3.3, 5.4],
  [105.6, -3.7, 6.0],
  [105.8, -3.5, 6.4],
  [T_SAW, -6.3, 2.3],
  [107.5, -6.3, 2.6],
  [108.0, -5.6, 2.8],
  [113.5, -5.6, 2.8, 250],
  [113.8, -3.9, 1.4],
  [114.1, -1.9, -1.2],
  [114.5, 0.4, -2.5],
  [114.9, 1.0, -3.6],
  [115.3, 0.3, -3.0],
  [117.2, 0.9, -3.1, 20],
  [117.6, 1.4, -5.6],
  [117.9, 1.65, -6.0],
  [119.3, 1.65, -6.0, 170],
  [119.8, 2.4, -8.9],
  [120.05, 2.7, -10.4],
  [T_END, 2.7, -10.4, 120],
];
const redKeys = [
  [T_CUT1, 0.3, -8.9],
  [95.6, 0.3, -8.9, 250],
  [96.0, -0.1, -8.4],
  [98.2, -0.1, -8.4, 250],
  [99.0, 2.2, -9.4],
  [113.0, 2.2, -9.4, 200],
  [114.0, 3.0, -10.3],
  [116.6, 3.4, -10.2, 200],
  [117.1, 2.3, -11.1],
  [117.5, 2.5, -9.1],
  [T_DEAD + 1, 2.5, -9.0, 190],
];
const W_FIGHT = [
  [0.1, -10.2],
  [5.8, -9.3],
];
const W_DIG = [
  [4.3, -9.7],
  [5.3, -10.1],
];
const workKeys = [
  [
    [109.4, L.LYING[0][0], L.LYING[0][1], 30],
    [110.1, L.LYING[0][0], L.LYING[0][1], 30],
    [110.35, -9.9, 3.6],
    [110.75, -9.9, 3.6, 250],
    [111.0, -10.4, 5.3],
    [111.45, -10.4, 5.3, 260],
    [111.8, -8.4, 4.0],
    [113.6, -8.4, 4.0, 90],
    [114.3, -2.6, -1.4],
    [114.9, -2.2, -3.6],
    [115.0, -2.2, -3.8, 0],
  ],
  [
    [109.4, L.LYING[1][0], L.LYING[1][1], -20],
    [110.1, L.LYING[1][0], L.LYING[1][1], -20],
    [110.4, -9.3, 4.9],
    [110.9, -9.3, 4.9, 230],
    [111.2, -11.3, 6.9],
    [111.7, -11.3, 6.9, 250],
    [112.0, -7.4, 4.6],
    [113.6, -7.4, 4.6, 90],
    [114.4, 1.9, -1.2],
    [114.9, 3.4, -2.9],
    [115.0, 3.5, -3.0, 0],
  ],
];
const fightKeys = [
  [
    [T_MINE, 6.5, -15.2],
    [117.55, W_FIGHT[0][0], W_FIGHT[0][1]],
    [119.3, W_FIGHT[0][0], W_FIGHT[0][1], 100],
    [119.8, 1.36, -10.4],
    [120.1, W_DIG[0][0], W_DIG[0][1]],
    [T_END, W_DIG[0][0], W_DIG[0][1], 200],
  ],
  [
    [T_MINE, 7.9, -14.6],
    [117.55, W_FIGHT[1][0], W_FIGHT[1][1]],
    [119.3, W_FIGHT[1][0], W_FIGHT[1][1], 260],
    [119.8, 5.3, -9.6],
    [120.1, W_DIG[1][0], W_DIG[1][1]],
    [T_END, W_DIG[1][0], W_DIG[1][1], 215],
  ],
];
const kingPath = walker(kingKeys);
const redPath = walker(redKeys);
const workPath = workKeys.map((k) => walker(k));
const fightPath = fightKeys.map((k) => walker(k));

// trees: index into L.TREES → time it is felled
const FELLED = { 0: 94.2, 1: 104.25, 2: 104.6, 3: 104.95, 8: 110.75, 7: 111.0, 5: 111.4, 6: 111.7, 11: 111.9, 9: 112.1 };
// "+100" pop-ups: [t, x, z]
const PLUS = [
  [93.95, -2.6, -1.0],
  [94.1, -2.4, -0.8],
  [94.25, -2.7, -1.2],
  [94.4, -2.5, -0.9],
  [103.85, -3.3, 2.1],
  [104.0, -3.1, 2.3],
  [104.2, -3.4, 2.0],
  [104.4, -2.2, 2.9],
  [104.55, -2.0, 3.1],
  [104.75, -2.4, 4.3],
  [104.9, -2.2, 4.5],
  [105.05, -2.5, 4.2],
  [110.3, -11.1, 2.3],
  [110.5, -10.9, 2.5],
  [110.7, -11.2, 6.1],
  [110.9, -11.0, 6.3],
  [111.1, -12.2, 5.6],
  [111.3, -12.4, 6.9],
  [111.5, -10.6, 8.9],
  [111.7, -12.3, 6.7],
  [111.9, -8.8, 9.3],
  [112.05, -8.9, 9.1],
];
const SHEEP_A = [
  [-3.2, -5.7, -1.0],
  [-5.7, -3.5, 2.6],
  [-7.3, -5.6, 1.2],
];
const sheepTrack = [
  track([
    [T_CUT1, [-7.1, -4.7, 1.2]],
    [95.0, [-6.8, -4.7, 1.2]],
    [96.5, [-6.4, -4.6, 1.6]],
    [97.6, [-7.6, -4.3, 2.2]],
    [98.1, [-7.6, -3.5, 2.2]],
  ]),
  track([
    [T_CUT1, [-4.6, -4.6, -1.0]],
    [95.0, [-5.2, -4.2, -1.0]],
    [96.5, [-5.6, -4.4, -1.5]],
    [97.6, [-6.6, -3.9, -1.8]],
    [98.1, [-6.3, -2.9, -1.8]],
  ]),
  track([
    [T_CUT1, [-6.2, -2.1, 2.6]],
    [95.0, [-5.8, -3.1, 2.6]],
    [96.5, [-6.2, -3.5, 2.9]],
    [97.6, [-7.2, -3.3, 3.3]],
    [98.1, [-6.2, -1.7, 3.3]],
  ]),
];
// enemy shots at the king while he fences in the sheep, and the mine fight volleys: [t, who→whom]
const RED_SHOTS = [96.45, 96.95, 97.35, 97.8];
const VOLLEY = [
  [117.85, 0],
  [117.95, 1],
  [118.15, 2],
  [118.3, 0],
  [118.45, 3],
  [118.6, 1],
  [118.75, 2],
  [118.85, 3],
  [118.95, 0],
];
const redHp = track([
  [117.85, 1],
  [118.0, 0.82],
  [118.4, 0.5],
  [118.8, 0.2],
  [T_DEAD, 0],
]);
const kingHp = track([
  [96.4, 1],
  [96.6, 0.85],
  [97.0, 0.7],
  [97.4, 0.55],
  [97.9, 0.45],
  [117.8, 1],
  [118.5, 0.72],
  [T_DEAD, 0.6],
]);

let root;
let rig;
let fRing;
let ringR;
let fPen;
let fSaw;
let fMine;
let fRed;
let clumps;
let jobs;
let hero;
let foe;
let ghost;
let lying;
let crew;
let flock;
let props;
let trees;
let spr;
let fx;
let stacks;
let belt;
let land;
let town;

function build() {
  root = new THREE.Group();
  rig = lights(root, { range: 34, dir: [-7, 14, 2], mapSize: 2048 });
  land = scenery();
  root.add(land);
  town = buildCity();
  root.add(town.group);

  // ----- fences
  const ring = sections(L.RING);
  ringR = ring.range;
  fRing = new DFence(ring.pts, { raw: true, seed: 3 });
  for (let i = ringR.NW[0] + 1; i <= ringR.NW[1]; i++) fRing.gone[i] = T_PEN - 0.05 + (i - ringR.NW[0]) * 0.01;
  for (let i = ringR.SW[0] + 1; i <= ringR.SW[1]; i++) fRing.gone[i] = T_SAW - 0.05 + (i - ringR.SW[0]) * 0.008;
  for (let i = ringR.N[0] + 1; i < ringR.N[1]; i++) fRing.gone[i] = T_MINE + (i - ringR.N[0]) * 0.012;
  fPen = new DFence(L.PEN_LOBE, { seed: 5 });
  fSaw = new DFence(L.SAW_LOBE, { seed: 7 });
  fMine = new DFence(L.MINE_RING, { seed: 9 });
  fRed = new DFence(L.RED_RING, { closed: true, band: RED, seed: 13 });
  for (let i = 0; i < fRed.n; i++) {
    const p = fRed.pts[i];
    if (p[1] > -7.9 && p[0] < 7.8) {
      let tt = 90.3;
      while (tt < 92.3 && redHeadX(tt) > p[0]) tt += 0.02;
      fRed.times[i] = tt;
    }
    fRed.gone[i] = T_MINE + hash(i, 3) * 0.12;
  }
  // first shot: the king closes the north arc, east → west (head x falls 4.4 u/s)
  const nFrom = fRing.nearest(5.5, 2.0);
  const nTo = ringR.STUB[1];
  const headX = (t) => 4.6 - 4.4 * (t - 90.6);
  const northKeys = [];
  for (let t = 90.3; t < T_CUT1; t += 0.1) {
    let best = nFrom;
    for (let i = nFrom; i <= nTo; i++) if (fRing.pts[i][0] >= headX(t)) best = i;
    northKeys.push([t, (best - nFrom) / (nTo - nFrom)]);
  }
  northKeys.push([T_CUT1, northKeys[northKeys.length - 1][1]], [T_CUT1 + 0.001, 1]);
  jobs = {
    north: layJob(fRing, northKeys, { from: nFrom, to: nTo }),
    pen: layJob(fPen, [
      [95.9, 0],
      [96.4, 0.07],
      [96.9, 0.14],
      [97.1, 0.25],
      [97.3, 0.37],
      [97.5, 0.455],
      [97.6, 0.55],
      [97.8, 0.72],
      [T_AUTO, 0.8],
      [T_AUTO + 0.09, 1],
      [T_PEN, 1],
    ]),
    saw: layJob(fSaw, [
      [105.8, 0],
      [106.0, 0.16],
      [106.5, 0.56],
      [107.0, 0.92],
      [T_SAW, 1],
    ]),
  };
  for (let i = nFrom; i <= nTo; i++) if (fRing.times[i] > T_CUT1) fRing.times[i] = T_CUT1 - 0.3;
  const iw = fMine.nearest(0.3, -14.8);
  const ie = fMine.nearest(10.6, -7.0);
  const im = fMine.nearest(7.2, -14.9);
  const last = fMine.n - 1;
  jobs.mineW = layJob(
    fMine,
    [
      [115.45, 0],
      [116.0, 0.32],
      [116.4, iw / im],
      [T_MINE, 1],
    ],
    { from: 0, to: im },
  );
  jobs.mineE = layJob(
    fMine,
    [
      [115.45, 0],
      [116.0, 0.4],
      [116.4, (last - ie) / (last - im - 1)],
      [T_MINE, 1],
    ],
    { from: last, to: im + 1 },
  );
  jobs.red = { at: (t) => fRed.pts[fRed.nearest(redHeadX(t), -6.0)] };
  for (const f of [fRing, fPen, fSaw, fMine]) {
    for (let i = 0; i < f.n; i++) if (f.gone[i] > T_CLEAR) f.gone[i] = T_CLEAR + hash(i, 5) * 0.02;
  }
  for (const f of [fRing, fPen, fSaw, fMine, fRed]) root.add(f.group);
  clumps = {
    king: new DFence(clump(9, 0.62, 2), { raw: true, seed: 31 }),
    w0: new DFence(clump(9, 0.62, 5), { raw: true, seed: 33 }),
    w1: new DFence(clump(9, 0.62, 8), { raw: true, seed: 35 }),
    red: new DFence(clump(9, 0.62, 11), { raw: true, seed: 37, band: RED }),
  };
  for (const c of Object.values(clumps)) {
    c.update(0);
    root.add(c.group);
  }

  // ----- buildings and props
  props = {
    hut1: M.stiltHut({ scale: HS }),
    hut2: M.stiltHut({ blue: true, scale: HS }),
    keep0: M.keepStage(0),
    keep1: M.keepStage(1),
    keep2: M.keepStage(2),
    keep3: M.keepStage(2, { gold: true }),
    pen: M.penShed(),
    penSheep: penFlock(),
    mill: M.sawmill(),
    railSaw: M.railTrack(L.RAIL_SAW),
    railMine: M.railTrack(L.RAIL_MINE),
    heap: M.goldHeap(),
    cartWood: M.mineCart(0xa9744f),
    cartRed: M.mineCart(0xd9392b),
    cartBlue: M.mineCart(0x2b62d9),
    grass2: grass(18, 1.3, 4),
  };
  for (const k of ['hut1', 'hut2', 'keep0', 'keep1', 'keep2', 'keep3']) props[k].position.set(L.HUT[0], 0, L.HUT[1]);
  props.hut1.rotation.y = props.hut2.rotation.y = 0.12;
  props.hut1.position.x = props.hut2.position.x = L.HUT[0] - 0.25;
  for (const k of ['keep0', 'keep1', 'keep2', 'keep3']) props[k].rotation.y = -0.65;
  props.pen.position.set(L.PEN.pos[0], 0, L.PEN.pos[1]);
  props.pen.rotation.y = L.PEN.ry;
  props.penSheep.position.set(L.PEN.pos[0], 0.1, L.PEN.pos[1]);
  props.penSheep.rotation.y = L.PEN.ry;
  props.mill.position.set(L.SAW.pos[0], 0, L.SAW.pos[1]);
  props.mill.rotation.y = L.SAW.ry;
  props.heap.position.set(L.GOLD[0], 0, L.GOLD[1]);
  props.heap.scale.setScalar(1.42);
  for (const k of ['cartWood', 'cartRed', 'cartBlue']) {
    props[k].position.set(L.CART[0], 0, L.CART[1]);
    props[k].rotation.y = -0.35;
    props[k].scale.setScalar(0.72);
  }
  props.grass2.position.set(-6.0, 0, -3.9);
  for (const p of Object.values(props)) root.add(p);

  trees = [instances(M.deadTree(3, 2), L.TREES.length), instances(M.deadTree(3, 7), L.TREES.length)];
  root.add(trees[0], trees[1]);

  belt = { planks: instances(M.plankItem(), 8, { cast: false }), nuggets: instances(M.nuggetItem(), 9, { cast: false }) };
  root.add(belt.planks, belt.nuggets);

  // ----- actors
  hero = king({ scale: KS });
  foe = king({ scale: 1.25, blue: 0xd9392b });
  ghost = M.ghostRider();
  ghost.scale.setScalar(1.25);
  ghost.rotation.set(0, 2.2, Math.PI / 2);
  root.add(hero, foe, ghost);
  lying = [M.slumped({ hair: 0xe6c88a }), M.slumped({ hair: 0x6b4a2e })];
  crew = [0, 1].map(() => biped({ shirt: 0x2b62d9, pants: 0x23386e, hair: 0x4a3222, skin: 0xe9b48f, tool: 'axe', scale: WS }));
  root.add(...lying, ...crew);
  flock = instances(crowdProto(sheep), 3);
  root.add(flock);

  stacks = {
    meat: M.tallStack('meat', 28),
    wood: M.tallStack('plank', 30),
    crew: [M.tallStack('plank', 22), M.tallStack('plank', 22)],
  };
  stacks.meat.position.set(0, 0.55 * KS, -0.95 * KS);
  stacks.wood.position.set(0, 0.55 * KS, -1.5 * KS);
  hero.add(stacks.meat, stacks.wood);
  crew.forEach((c, i) => {
    stacks.crew[i].position.set(0, 0.5, -0.55);
    c.add(stacks.crew[i]);
  });

  // ----- sprites
  spr = {
    markKing: M.redMark(1.7),
    markFoe: M.redMark(1.7),
    markHit: M.redMark(1.3),
    plus: PLUS.map(() => M.plusWood('+100', 0.5)),
    logs: swarm(() => M.itemSprite('log', 0.85), 12),
    meat: swarm(() => M.itemSprite('meat', 0.8), 20),
    devil: M.emoji('😈', 1.0),
    scream: M.emoji('😱', 1.0),
    angry: M.emoji('😡', 1.0),
    smirk: M.emoji('😏', 1.0),
    love: M.emoji('🥰', 1.0),
    grin: [M.emoji('😄', 1.0), M.emoji('😄', 1.0)],
    help: shout('救救我!', 1.5),
    alarm: [M.redMark(1.25), M.redMark(1.25)],
    hungry: [M.needBubble('hungry', 2.1), M.needBubble('hungry', 2.1)],
    fed: [1, 1, 2, 2, 3, 3].map((k) => M.needBubble(`fill${k}`, 2.1)),
    dots: M.dotsBubble(0.55),
    upg: [0, 0.34, 0.67, 1].map((f) => M.upgradeBubble(f, 1.9)),
    check: M.checkBubble(1.7),
    bang: bang('!!', 1.5),
    hpKing: healthBar(0x3fd24a, 1.1),
    hpFoe: healthBar(0xe6332a, 1.1),
    hpCrew: [healthBar(0x3fd24a, 1.0), healthBar(0x3fd24a, 1.0)],
    slashes: VOLLEY.map(() => M.slashSprite('#b06cff')),
    shots: RED_SHOTS.map(() => M.slashSprite('#b06cff')),
  };
  for (const v of Object.values(spr)) for (const o of Array.isArray(v) ? v : [v]) root.add(o);

  fx = {
    clumpFlash: [spark(0xffffff, 'glow'), spark(0xffffff, 'glow'), spark(0xffffff, 'glow'), spark(0xffffff, 'glow')],
    hits: RED_SHOTS.map(() => spark(0xffffff)),
    fightHits: VOLLEY.map(() => spark(0xffffff)),
    whiteKing: spark(0xffffff, 'glow'),
    whiteFoe: spark(0xffffff, 'glow'),
    penPuff: dust(12, 0xffffff),
    millPuff: dust(12, 0xffffff),
    railSpark: [0, 1, 2, 3, 4, 5].map(() => spark(0xffffff)),
    mineSpark: [0, 1, 2, 3, 4].map(() => spark(0xffffff)),
    crewGlow: [pillar(0x9fd8ff), pillar(0x9fd8ff)],
    crewSpark: [spark(0xcfeaff), spark(0xcfeaff)],
    hutFlash: pillar(0xffffff),
    keepPuff: [dust(10, 0xffffff), dust(10, 0xffffff), dust(10, 0xffffff)],
    railPuff: [dust(6, 0xffffff), dust(6, 0xffffff), dust(6, 0xffffff), dust(6, 0xffffff)],
    gold: pillar(0xffd75a),
    goldGlow: spark(0xffe9a0, 'glow'),
    death: dust(10, 0xd8d8e0),
    ringPop: dust(14, 0xffffff),
    hutPuff: dust(8, 0xffffff),
  };
  for (const v of Object.values(fx)) for (const o of Array.isArray(v) ? v : [v]) root.add(o);
  return root;
}

function penFlock() {
  const f = instances(crowdProto(sheep), 3);
  f.set(0, 0.15, 0, -0.45, 0.7, 0.9);
  f.set(1, 1.1, 0, 0.05, 2.3, 0.95);
  f.set(2, 0.45, 0, 0.5, -1.2, 0.85);
  f.commit();
  const g = new THREE.Group();
  g.add(f);
  return g;
}

function setChar(c, s, t, extra = {}) {
  c.position.set(s.x, 0, s.z);
  c.rotation.y = s.angle;
  c.pose({ walk: s.dist, moving: s.moving, t, ...extra });
}

function placeClump(c, on, x, z, k = 1) {
  c.group.visible = on && k > 0.01;
  if (!c.group.visible) return;
  c.group.position.set(x, 0, z);
  c.group.scale.setScalar(k);
}

function kingState(t) {
  if (t < T_CUT1) return onJob(jobs.north, t, [0.4, 0.7], 0.2);
  if (t >= T_AUTO && t < 98.3) {
    const a = onJob(jobs.pen, T_AUTO, [0.25 + 0.45, 0.45 - 1.7], 0.2);
    const u = smooth(seg(t, T_AUTO, 98.3));
    return { x: lerp(a.x, -5.7, u), z: lerp(a.z, -0.5, u), angle: a.angle, moving: true, dist: t * 7 };
  }
  if (t >= jobs.pen.t0 && t < jobs.pen.t1) {
    // on the last stretch he runs inside the lobe while the fence closes behind him
    const u = smooth(seg(t, 97.5, 97.9));
    return onJob(jobs.pen, t, [0.25 + 0.45 * u, 0.45 - 1.7 * u], 0.2);
  }
  if (t >= jobs.saw.t0 && t < jobs.saw.t1) return onJob(jobs.saw, t, [0.2, -0.5], 0.2);
  return kingPath(t);
}

function update(t, env) {
  env.bg(SAND);
  const c = camTrack(t);
  env.cam({ target: [c[0], c[1]], dist: c[2], pitch: c[4], yaw: c[3], fov: 30 });
  rig.follow(c[0], c[1]);
  duskLights(rig, t);
  land.tick(t);
  land.dusk(dusk(t));
  town.update(t);
  const lag = t > 116 ? 0.03 : 0;
  const hud = [['wood', woodHud(t - lag)]];
  if (t >= 99.8) hud.push(['meat', meatHud(t - lag)]);
  if (t >= 120.25) hud.push(['gold', goldHud(t - lag)]);
  env.hud(hud);

  const shotA = t < T_CUT1;

  // ----- fences
  for (const f of [fPen, fSaw, fMine]) f.group.visible = !shotA;
  for (const f of [fRing, fPen, fSaw, fMine, fRed]) if (f.group.visible) f.update(t);

  // ----- king
  const h = kingState(t);
  setChar(hero, h, t);
  const hx = h.x;
  const hz = h.z;
  const meat = t < 99.9 ? 0 : meatHud(t);
  const wood = t < 110.2 ? woodHud(t) : 0;
  stacks.meat.visible = meat > 0;
  stacks.meat.scale.set(1, Math.max(0.04, meat / 150), 1);
  stacks.wood.visible = wood > 20 && !shotA;
  stacks.wood.scale.set(1, clamp(wood / 1170, 0.03, 1), 1);
  stacks.wood.position.z = (meat > 0 ? -1.5 : -0.95) * KS;

  // ----- clumps (fence heads)
  const C = clumps;
  if (shotA) {
    const p = jobs.north.at(t, 1.4);
    placeClump(C.king, true, p[0], p[1]);
    const r = jobs.red.at(t);
    placeClump(C.red, t < 92.25, r[0] - 0.5, r[1] + 0.1, 1 - seg(t, 92.1, 92.25));
  } else {
    C.red.group.visible = false;
    let on = false;
    let p = [0, 0];
    let k = 1;
    if (t >= 95.15 && t < jobs.pen.t1) {
      on = true;
      p = jobs.pen.at(t, 1.2);
      k = pop(t, 95.15, 0.25) * (1 - seg(t, T_AUTO, T_AUTO + 0.1));
    } else if (t >= 105.45 && t < jobs.saw.t1) {
      on = true;
      p = jobs.saw.at(t, 1.2);
      k = pop(t, 105.45, 0.25) * (1 - seg(t, T_SAW - 0.12, T_SAW));
    }
    placeClump(C.king, on, p[0], p[1], k);
  }
  const mineOn = t >= 115.0 && t < T_MINE;
  const mw = jobs.mineW.at(t, 1.2);
  const me = jobs.mineE.at(t, 1.2);
  const mk = pop(t, 115.0, 0.25) * (1 - seg(t, T_MINE - 0.12, T_MINE));
  placeClump(C.w0, mineOn, mw[0], mw[1], mk);
  placeClump(C.w1, mineOn, me[0], me[1], mk);

  // ----- enemy king
  const dead = t >= T_DEAD;
  let r;
  if (shotA) {
    const p = jobs.red.at(t);
    r = { x: p[0] + 1.1, z: p[1] - 1.7, angle: -1.4, moving: t < 92.2, dist: t * 5 };
  } else r = redPath(t);
  foe.visible = !dead;
  setChar(foe, r, t);
  ghost.visible = dead && t < 119.65;
  ghost.position.set(2.5, 0.32, -8.9);

  // ----- workers
  const up = t >= 109.4;
  const blue = t >= 109.85;
  const W = [0, 1].map((i) => {
    if (t >= T_MINE) return fightPath[i](t);
    if (t >= 115.0) return onJob(i ? jobs.mineE : jobs.mineW, t, [i ? 0.5 : -0.5, 0.4], 0.1);
    return workPath[i](t);
  });
  lying.forEach((w, i) => {
    w.visible = !blue;
    if (!w.visible) return;
    const s = W[i];
    w.position.set(s.x, 0, s.z);
    w.rotation.y = up ? s.angle : i ? 2.2 : 1.2;
    w.scale.setScalar(up ? 1.3 : 1.12);
  });
  const chop = [
    [
      [110.35, 110.75],
      [111.0, 111.45],
    ],
    [
      [110.4, 110.9],
      [111.2, 111.7],
    ],
  ];
  crew.forEach((w, i) => {
    w.visible = blue;
    if (!blue) return;
    const s = W[i];
    const extra = {};
    for (const [a, b] of chop[i]) if (t >= a && t < b) extra.swing = (t - a) * 4;
    if (t >= 120.1) extra.swing = (t - 120.1) * 3.2 + i * 0.4;
    if (t >= T_DEAD + 0.1 && t < 119.3) extra.cheer = 1;
    setChar(w, s, t, extra);
    const load = clamp((woodHud(t) - 300) / 1000) * (1 - seg(t, 114.85, 115.35));
    stacks.crew[i].visible = t >= 110.6 && t < 115.4 && load > 0.02;
    stacks.crew[i].scale.set(1, Math.max(0.03, load), 1);
  });

  // ----- sheep
  flock.visible = t < T_PENUP;
  if (flock.visible) {
    for (let i = 0; i < 3; i++) {
      const p = shotA ? SHEEP_A[i] : sheepTrack[i](t);
      flock.set(i, p[0], 0, p[1], p[2], shotA ? SHEEP : SHEEP * 1.12);
    }
    flock.commit();
  }

  // ----- buildings
  const P = props;
  P.hut1.visible = t < 92.2;
  P.hut2.visible = t >= 92.2 && t < 121.6;
  P.hut2.scale.setScalar(HS * (0.8 + 0.2 * pop(t, 92.2, 0.3)));
  const stage = t < 121.6 ? -1 : t < 122.0 ? 0 : t < 122.3 ? 1 : t < 122.6 ? 2 : 3;
  const stageT = [121.6, 122.0, 122.3, 122.6];
  ['keep0', 'keep1', 'keep2', 'keep3'].forEach((k, i) => {
    P[k].visible = stage === i;
    if (stage === i) {
      const b = bump(t, stageT[i], stageT[i] + 0.3);
      P[k].scale.set(1.12 * (1 + b * 0.06), 1.12 * (1 - b * 0.1), 1.12 * (1 + b * 0.06));
    }
  });
  const penOn = t >= T_PENUP;
  P.pen.visible = P.penSheep.visible = penOn;
  if (penOn) {
    const k = pop(t, T_PENUP, 0.3);
    P.pen.scale.set(k, 0.6 + 0.4 * k, k);
    P.penSheep.scale.setScalar(k);
    const local = [0.25 + Math.sin(t * 1.3) * 0.04, 0];
    const cs = Math.cos(L.PEN.ry);
    const sn = Math.sin(L.PEN.ry);
    P.penSheep.position.set(L.PEN.pos[0] + local[0] * cs, 0.12, L.PEN.pos[1] - local[0] * sn);
  }
  const milled = t >= T_SAW;
  P.mill.roofPart.visible = milled;
  P.mill.blade.rotation.z = milled ? -(t - T_SAW) * (t > 110.3 ? 14 : 5) : 0.4;
  const ms = milled ? 1 + bump(t, T_SAW, T_SAW + 0.3) * 0.08 : 1;
  P.mill.scale.setScalar(ms);
  P.railSaw.visible = milled;
  P.railMine.visible = t >= 120.3;
  P.cartWood.visible = t < 92.2;
  P.cartRed.visible = t >= 92.2 && t < T_MINE;
  P.cartBlue.visible = t >= T_MINE;
  if (P.cartBlue.visible) P.cartBlue.scale.setScalar(0.72 * (1 + bump(t, T_MINE, T_MINE + 0.3) * 0.12));

  // ----- trees
  {
    L.TREES.forEach((p, i) => {
      const gone = FELLED[i] ?? 1e9;
      const k = 1 - seg(t, gone, gone + 0.18);
      const shake = bump(t, gone - 0.5, gone) * Math.sin(t * 50) * 0.07;
      trees[i % 2].set(i, p[0], 0, p[1], i * 2.1, (p[2] / 3) * k, 0, shake);
      trees[(i + 1) % 2].set(i, 0, -100, 0, 0, 0);
    });
    trees[0].commit();
    trees[1].commit();
  }

  // ----- conveyor belts
  belt.planks.visible = t >= 110.6;
  if (belt.planks.visible) {
    const path = L.RAIL_SAW;
    for (let i = 0; i < 8; i++) {
      const u = (((t - 110.6) * 0.55 + i / 8) % 1) * (path.length - 1);
      const a = Math.min(path.length - 2, Math.floor(u));
      const f = u - a;
      const x = lerp(path[a][0], path[a + 1][0], f);
      const z = lerp(path[a][1], path[a + 1][1], f);
      belt.planks.set(i, x, 0.02, z, Math.atan2(path[a + 1][0] - path[a][0], path[a + 1][1] - path[a][1]), 1);
    }
    belt.planks.commit();
  }
  belt.nuggets.visible = t >= 120.2;
  if (belt.nuggets.visible) {
    const path = L.RAIL_MINE;
    for (let i = 0; i < 9; i++) {
      const u = (1 - (((t - 120.2) * 0.7 + i / 9) % 1)) * (path.length - 1);
      const a = Math.min(path.length - 2, Math.floor(u));
      const f = u - a;
      const on = (t - 120.2) * 0.7 + i / 9 >= 1;
      belt.nuggets.set(i, lerp(path[a][0], path[a + 1][0], f), on ? 0.05 : -100, lerp(path[a][1], path[a + 1][1], f), i * 1.3, on ? 1 : 0);
    }
    belt.nuggets.commit();
  }

  // ----- sprites
  const S = spr;
  const top = 2.25 * (KS / 1.12) * 0.95;
  S.markKing.position.set(hx + 0.1, top + 0.2, hz);
  S.markKing.show(t, 91.2, 91.9);
  S.markFoe.position.set(r.x + 0.15, 2.6, r.z);
  S.markFoe.show(t, 91.15, 91.95);
  S.markHit.position.set(hx + 0.3, top + 0.1, hz);
  S.markHit.show(t, 96.3, 96.85);
  PLUS.forEach((p, i) => floatUp(S.plus[i], t, p[0], p[1] + 0.3, 2.2, p[2], { rise: 1.1, dur: 0.55 }));
  const carry = [hx, 2.4, hz];
  S.logs.play(t, [
    { t0: 94.95, t1: 95.7, n: 9, from: carry, to: [-3.6, 0.8, -2.7], spread: 0.5, arc: 1.2, dur: 0.3 },
    { t0: 105.3, t1: 105.8, n: 10, from: carry, to: [-3.7, 0.8, 6.9], spread: 0.6, arc: 1.2, dur: 0.3 },
    {
      t0: 114.85,
      t1: 115.4,
      n: 12,
      from: [0.4, 3.2, -4.4],
      to: [
        [-2.3, 0.8, -3.6],
        [3.6, 0.8, -2.8],
      ],
      split: true,
      spread: 1.6,
      arc: 1.0,
      dur: 0.3,
    },
  ]);
  S.meat.play(t, [
    { t0: 99.85, t1: 100.75, hover: 0.12, stagger: 0.12, from: [L.PEN.pos[0] + 0.6, 1.3, L.PEN.pos[1] + 0.3], to: [hx, 2.2, hz], spread: 1.7, arc: 0.5, dur: 0.3 },
    {
      t0: 107.92,
      t1: 108.5,
      n: 16,
      hover: 0.34,
      stagger: 0.14,
      scale: 1.5,
      burst: [hx - 0.2, 1.8, hz - 0.5],
      from: [hx - 0.75, 3.2, hz - 0.6],
      to: [
        [L.LYING[0][0], 1.6, L.LYING[0][1]],
        [L.LYING[1][0], 1.6, L.LYING[1][1]],
      ],
      split: true,
      spread: 1.15,
      arc: 0.3,
      dur: 0.22,
    },
  ]);
  S.devil.position.set(r.x, 2.55, r.z);
  S.devil.show(t, 95.95, 97.95);
  S.scream.position.set(hx, top + 0.25, hz);
  S.scream.show(t, 96.9, 98.05);
  S.angry.position.set(hx, top, hz);
  S.angry.show(t, 98.1, 99.35);
  S.smirk.position.set(hx, top, hz);
  S.smirk.show(t, 117.0, 117.85);
  S.love.position.set(hx, top, hz);
  S.love.show(t, T_DEAD + 0.08, 119.85);
  S.grin.forEach((e, i) => {
    e.position.set(W[i].x, 2.0, W[i].z);
    e.show(t, T_DEAD + 0.08, 119.85);
  });
  S.help.position.set((L.LYING[0][0] + L.LYING[1][0]) / 2 + 0.2, 1.0, (L.LYING[0][1] + L.LYING[1][1]) / 2 - 0.6);
  S.help.show(t, 101.35, 103.0, 0.92 + Math.sin(t * 22) * 0.05);
  S.alarm.forEach((e, i) => {
    e.position.set(hx - 0.22 + i * 0.44, top + 0.1, hz);
    e.show(t, 101.95, 102.7);
  });
  [0, 1].forEach((i) => {
    const x = L.LYING[i][0] + (i ? 0.15 : -0.35);
    const z = L.LYING[i][1] - 0.5;
    const y = 0.9 + Math.sin(t * 3 + i) * 0.05;
    S.hungry[i].position.set(x, y, z);
    S.hungry[i].show(t, 103.0 + i * 0.05, 1e9);
    S.hungry[i].visible = t >= 103.0 + i * 0.05 && t < 108.5;
    const level = t < 108.5 ? -1 : t < 108.7 ? 0 : t < 108.9 ? 1 : 2;
    for (let k = 0; k < 3; k++) {
      const b = S.fed[k * 2 + i];
      b.position.set(x, y, z);
      b.size(k === 2 ? 1 + bump(t, 108.9, 109.1) * 0.12 : 1);
      b.visible = k === level && t < 109.2;
    }
  });
  S.dots.position.set(W[1].x + 1.1, 2.3, W[1].z);
  S.dots.show(t, 112.85, 113.4);
  const fill = t < 120.9 ? 0 : t < 120.98 ? 1 : t < 121.06 ? 2 : 3;
  S.upg.forEach((b, i) => {
    b.position.set(L.HUT[0] + 0.1, 4.9, L.HUT[1] - 0.2);
    if (i === fill) b.show(t, 113.7, 121.15, 1 + bump(t, 120.9, 121.15) * 0.12);
    else b.visible = false;
  });
  S.check.position.set(L.HUT[0] + 0.1, 4.9, L.HUT[1] - 0.2);
  S.check.show(t, 121.15, 121.6);
  S.bang.position.set(r.x + 0.2, 2.8, r.z);
  S.bang.show(t, 116.95, 117.6);

  // health bars
  const fight = t >= 117.8 && t < 119.5;
  const hurt = t >= 96.5 && t < 98.1;
  S.hpKing.visible = fight || hurt;
  S.hpKing.position.set(hx, top - 0.25, hz);
  S.hpKing.set(kingHp(t));
  S.hpFoe.visible = t >= 117.8 && !dead;
  S.hpFoe.position.set(r.x, 2.45, r.z);
  S.hpFoe.set(redHp(t));
  S.hpCrew.forEach((b, i) => {
    b.visible = fight;
    b.position.set(W[i].x, 1.75, W[i].z);
    b.set(1);
  });

  // ----- FX
  const F = fx;
  F.clumpFlash[0].play(t, 95.15, -3.6, 0.9, -2.7, { size: 3.2, dur: 0.3, spin: 0 });
  F.clumpFlash[1].play(t, 105.45, -3.6, 0.9, 6.8, { size: 3.2, dur: 0.3, spin: 0 });
  F.clumpFlash[2].play(t, 115.0, -2.3, 0.9, -3.5, { size: 3.2, dur: 0.3, spin: 0 });
  F.clumpFlash[3].play(t, 115.0, 3.6, 0.9, -2.6, { size: 3.2, dur: 0.3, spin: 0 });
  let kingFlash = 0;
  let foeFlash = 0;
  RED_SHOTS.forEach((s, i) => {
    const u = (t - s) / 0.22;
    const sl = S.shots[i];
    sl.visible = u >= 0 && u <= 1;
    if (sl.visible) {
      const x = lerp(r.x, hx, u);
      const z = lerp(r.z, hz, u);
      sl.position.set(x, 1.4 + Math.sin(u * Math.PI) * 0.8, z);
      sl.scale.set(3.0, 3.0, 1);
      sl.material.rotation = Math.atan2(-(hz - r.z) * 0.77, hx - r.x) + 2.4;
      sl.material.opacity = 1 - u * 0.3;
    }
    F.hits[i].play(t, s + 0.2, hx, 1.3, hz, { size: 1.8, dur: 0.2 });
    kingFlash = Math.max(kingFlash, bump(t, s + 0.18, s + 0.5));
  });
  const who = [
    [hx, hz],
    [W[0].x, W[0].z],
    [W[1].x, W[1].z],
    [r.x, r.z],
  ];
  VOLLEY.forEach(([s, src], i) => {
    const from = who[src];
    const to = src === 3 ? who[0] : who[3];
    const u = (t - s) / 0.2;
    const sl = S.slashes[i];
    sl.visible = u >= 0 && u <= 1 && !dead;
    if (sl.visible) {
      sl.position.set(lerp(from[0], to[0], u), 1.2 + Math.sin(u * Math.PI) * 0.7, lerp(from[1], to[1], u));
      sl.scale.set(2.6, 2.6, 1);
      sl.material.rotation = Math.atan2(-(to[1] - from[1]) * 0.77, to[0] - from[0]) + 2.4;
      sl.material.opacity = 1 - u * 0.3;
    }
    F.fightHits[i].play(t, s + 0.18, to[0], 1.2, to[1], { size: 1.6, dur: 0.2 });
    if (src === 3) kingFlash = Math.max(kingFlash, bump(t, s + 0.15, s + 0.45));
    else foeFlash = Math.max(foeFlash, bump(t, s + 0.15, s + 0.45));
  });
  if (dead) foeFlash = 0;
  F.whiteKing.visible = kingFlash > 0.05;
  if (F.whiteKing.visible) {
    F.whiteKing.position.set(hx, 1.1, hz);
    F.whiteKing.scale.setScalar(2.6);
    F.whiteKing.material.opacity = kingFlash * 0.85;
  }
  F.whiteFoe.visible = foeFlash > 0.05;
  if (F.whiteFoe.visible) {
    F.whiteFoe.position.set(r.x, 1.1, r.z);
    F.whiteFoe.scale.setScalar(2.6);
    F.whiteFoe.material.opacity = foeFlash * 0.85;
  }
  F.penPuff.play(t, T_PENUP, L.PEN.pos[0], L.PEN.pos[1], { spread: 2.6, size: 1.6, dur: 0.5, y: 0.6 });
  F.millPuff.play(t, T_SAW, L.SAW.pos[0], L.SAW.pos[1], { spread: 2.4, size: 1.5, dur: 0.5, y: 0.6 });
  // the mine track is laid in a run of dust from the heap down to the bank
  F.railPuff.forEach((d, i) => {
    const a = L.RAIL_MINE[3 - Math.min(i, 2)];
    const b = L.RAIL_MINE[Math.max(2 - i, 0)];
    const u = i === 3 ? 0.9 : 0.5;
    d.play(t, 120.2 + i * 0.06, lerp(a[0], b[0], u), lerp(a[1], b[1], u), { spread: 1.5, size: 0.9, dur: 0.4, y: 0.4 });
  });
  F.railSpark.forEach((s, i) => {
    const u = (i + 0.5) / 6;
    const a = L.RAIL_SAW[0];
    const b = L.RAIL_SAW[2];
    s.play(t, T_SAW + 0.25 + (i % 3) * 0.12, lerp(a[0], b[0], u), 0.5 + hash(i, 2) * 0.6, lerp(a[1], b[1], u) + (hash(i, 4) - 0.5), { size: 0.7, dur: 0.45 });
  });
  F.mineSpark.forEach((s, i) => {
    const u = (i + 0.5) / 5;
    const a = L.RAIL_MINE[3];
    const b = L.RAIL_MINE[1];
    s.play(t, 120.25 + i * 0.05, lerp(a[0], b[0], u), 0.5 + hash(i, 6) * 0.5, lerp(a[1], b[1], u), { size: 0.8, dur: 0.5 });
  });
  [0, 1].forEach((i) => {
    F.crewGlow[i].play(t, 109.55, L.LYING[i][0], L.LYING[i][1], { w: 1.5, h: 3.2, dur: 0.5 });
    F.crewSpark[i].play(t, 109.8, L.LYING[i][0], 1.0, L.LYING[i][1], { size: 1.8, dur: 0.3 });
  });
  F.hutPuff.play(t, 92.2, L.HUT[0], L.HUT[1], { spread: 1.8, size: 1.6, dur: 0.4, y: 1.5 });
  F.hutFlash.play(t, 121.55, L.HUT[0], L.HUT[1], { w: 3.4, h: 6, dur: 0.4 });
  F.keepPuff.forEach((d, i) => d.play(t, stageT[i] - 0.02, L.HUT[0], L.HUT[1] + 0.6, { spread: 2.4, size: 1.5, dur: 0.4, y: 0.6 + i * 0.9, seed: 3 + i }));
  F.gold.play(t, 122.62, L.HUT[0], L.HUT[1], { w: 3.8, h: 7.5, dur: 0.6 });
  F.goldGlow.play(t, 122.62, L.HUT[0], 2.6, L.HUT[1], { size: 3.6, dur: 0.5, spin: 0 });
  F.death.play(t, T_DEAD, 2.3, -9.4, { spread: 1.6, size: 1.6, dur: 0.5, y: 0.6 });
  F.ringPop.play(t, T_MINE, L.GOLD[0], L.GOLD[1] + 4.5, { spread: 5, size: 1.4, dur: 0.45, y: 0.5 });
  cityMode(t);
}

function cityMode(t) {
  const on = t < T_WALL;
  props.heap.visible = on;
  hero.visible = on;
  if (on) return;
  props.cartBlue.visible = props.railMine.visible = belt.nuggets.visible = ghost.visible = false;
  for (const c of crew) c.visible = false;
}

export default { name: 'desert', start: 90.5, end: 125.967, build, update };

