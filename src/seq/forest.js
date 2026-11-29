// 46.50 – 90.50  The dark forest: the sleeping cobra on the gold, the first tower, house, miners, the wall
// breach to the sheep, the red raiders, barracks, the sheep pen, the horde and the zoom-out over the map.
import * as THREE from 'three';
import { lights } from '../core/build.js';
import { blobShadow } from '../core/ground.js';
import { bubble, mark } from '../core/sprites.js';
import { bolt, burst, dust, healthBar, pillar, spark, stream } from '../core/fx.js';
import { king, redSoldier } from '../models/chars.js';
import { pad, tower } from '../models/props.js';
import { flameSprite, gainLabel, heroRing, slashSprite, snake } from '../models/forest-models.js';
import { bump, clamp, counter, lerp, pop, seg, smooth, track, walker } from '../core/util.js';
import { buildWorld, POS } from './forest/world.js';

const START = 46.5;
const END = 90.5;

let root;
let rig;
let W;
let hero;
let ring;
let cobra;
let cobraHp;
let heroHp;
let red1;
let twr1;
let pad1;
let pad2;
let B;
let F;
let coinStack;

// ---------------- camera: [t, [targetX, targetZ, dist, pitch]] ----------------
const HOLD = 39;
const camKeys = [
  [46.5, [-0.25, 0.35, 40, 46]],
  [48.1, [0.75, -0.88, 38, 46], 'out'],
  [49.4, [0.75, -0.88, 38, 46]],
  [50.05, [1.26, -1.81, 37, 46], 'inout'],
  [51.33, [-5.86, 3.96, HOLD, 46], 'inout'],
  [57.2, [-5.86, 3.96, HOLD, 46]],
  [57.73, [-5.35, 9.5, HOLD, 46], 'inout'],
  [59.9, [-5.35, 9.5, HOLD, 46]],
  [61.63, [3.0, -3.3, 36, 46], 'inout'],
  [63.07, [3.0, -3.3, 36, 46]],
  [63.37, [-0.1, 10.5, HOLD, 46], 'inout'],
  [63.57, [-0.1, 10.5, HOLD, 46]],
  [63.83, [-2.42, 21.06, HOLD, 46], 'inout'],
  [64.4, [-2.2, 22.2, HOLD, 46], 'lin'],
  [64.9, [-0.82, 25.6, HOLD, 46], 'inout'],
  [68.2, [-0.82, 25.6, HOLD, 46]],
  [69.25, [1.06, 30.27, HOLD, 46], 'inout'],
  [70.57, [1.06, 30.27, HOLD, 46]],
  [71.4, [-2.5, 23.5, HOLD, 46], 'inout'],
  [72.83, [-2.5, 23.5, HOLD, 46]],
  [73.53, [-2.6, 17.48, HOLD, 46], 'inout'],
  [75.43, [-2.6, 17.48, HOLD, 46]],
  [76.7, [0.58, 28.95, HOLD, 46], 'inout'],
  [80.47, [0.58, 28.95, HOLD, 46]],
  [82.5, [-8.79, 24.43, HOLD, 46], 'inout'],
  [85.33, [-8.79, 24.43, HOLD, 46]],
  [85.87, [1.9, 28.0, HOLD, 46], 'inout'],
  [86.0, [1.9, 28.0, HOLD, 46]],
  [88.0, [-3.8, 22.9, HOLD, 46], 'inout'],
  [89.07, [-3.8, 22.9, HOLD, 46]],
  [90.2, [-6, 22.5, 120, 42], 'inout'],
  [90.5, [-6, 22.5, 122, 42]],
];
const camTrack = track(camKeys);

// ---------------- hero path: [t, x, z, faceDeg?] ----------------
const heroPath = walker([
  [46.5, -3.0, 4.8, 150],
  [48.85, -3.0, 4.8, 150],
  [49.75, 0.3, -0.5],
  [50.15, 0.3, -0.5, 60],
  [50.6, -2.7, 3.5],
  [51.05, -6.2, 7.0],
  [51.35, -6.9, 8.0],
  [53.2, -6.9, 8.0, 20],
  [53.6, -7.6, 8.8],
  [55.6, -7.6, 8.8, 100],
  [56.2, -5.6, 7.6],
  [57.15, -5.4, 7.6, 20],
]);

const coinHud = counter([
  [49.45, 5],
  [49.95, 15],
  [51.2, 15],
  [51.3, 13],
  [51.6, 4],
  [51.85, 0],
]);
const meatHud = counter([
  [56.1, 0],
  [56.4, 13],
  [56.8, 39],
  [57.05, 50],
]);

// ---------------- the cobra ----------------
const LEN = 23;
const T_WAKE = 48.85;
const T_REAR = 49.6;
const T_CHASE = 50.55;
const T_DIE = 54.55;
const T_GONE = 57.05;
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
  const fade = 1 - seg(t, T_GONE - 0.25, T_GONE);
  cobra.shape(spine, {
    roll: (u) => dead * Math.PI * smooth(clamp((u - 0.45) * 2.6)),
    pale: Math.max(dead, seg(t, T_DIE, T_DIE + 0.2) * 0.6),
    flash,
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

function build() {
  root = new THREE.Group();
  rig = lights(root, { range: 30, dir: [8, 13, -3], hemi: 1.15, sun: 1.9, sky: 0xdfe8ff, ground: 0x3a5a66 });
  W = buildWorld(root);

  hero = king({ scale: 1.12 });
  root.add(hero);
  ring = heroRing(0.92);
  hero.add(ring);
  hero.add(blobShadow(0.8, 0.2));
  heroHp = healthBar(0x55d43a, 1.0);
  root.add(heroHp);

  cobra = snake({ r: 0.92 });
  root.add(cobra);
  cobraHp = healthBar(0xe6231a, 3.0);
  root.add(cobraHp);

  red1 = redSoldier({ tool: 'pick' });
  root.add(red1);

  twr1 = tower();
  twr1.position.set(POS.tower1[0], 0, POS.tower1[1]);
  twr1.rotation.y = -0.5;
  root.add(twr1);
  pad1 = pad('tower', 15, 2.3);
  pad1.position.set(POS.tower1[0], 0.04, POS.tower1[1]);
  pad1.rotation.y = 0.45;
  root.add(pad1);
  pad2 = pad('house', 50, 2.5, 'meat');
  pad2.position.set(POS.house1[0], 0.04, POS.house1[1]);
  pad2.rotation.y = 0.5;
  root.add(pad2);

  B = {
    devil: bubble('😈', 1.75),
    fear: bubble('😨', 1.75),
    sweat: bubble('😓', 1.75),
    anxious: bubble('😰', 1.75),
    party: bubble('🥳', 1.75),
    what: mark('?', '#ffcf1c', 2.2),
    bang: mark('!', '#ffcf1c', 1.6),
  };
  for (const b of Object.values(B)) root.add(b);

  F = {
    flames: [flameSprite(7, 9), flameSprite(5, 7), flameSprite(4.5, 6)],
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
  };
  for (const v of Object.values(F)) for (const o of Array.isArray(v) ? v : [v]) root.add(o);
  return root;
}

function update(t, env) {
  env.bg(0x000000);
  const c = camTrack(t);
  env.cam({ target: [c[0], c[1]], dist: c[2], pitch: c[3], fov: 30 });
  if (typeof window !== 'undefined') window.__envCam = env.camera;
  rig.follow(c[0], c[1]);
  const hud = [['coin', coinHud(t)]];
  if (t >= 56.05) hud.push(['meat', meatHud(t)]);
  env.hud(hud);

  // world state
  W.landSheep.reveal(seg(t, 67.25, 67.6));
  W.sheepDeco.visible = t > 67.25;
  W.goldMid.visible = t >= 57.15;
  W.house1.visible = t > 58.4;
  W.barracks.visible = t > 74.3;
  W.hall.visible = true;
  W.hall2.visible = false;
  W.pen.visible = t > 83.4;
  W.forge.visible = false;
  W.mill.visible = false;
  W.westHouse.visible = false;
  W.dock.visible = false;
  W.torch.tick(t);
  W.sparkles.forEach((s, i) => {
    const ph = (t * 0.9 + i * 0.37) % 1.6;
    const a = bump(ph, 0, 0.55);
    s.visible = a > 0.02;
    s.scale.setScalar(a * (0.7 + (i % 3) * 0.35));
    s.material.opacity = a;
    s.material.rotation = 0;
  });

  // hero
  const h = heroPath(t);
  hero.position.set(h.x, 0, h.z);
  hero.rotation.y = h.angle;
  hero.pose({ walk: h.dist, moving: h.moving, t });
  ring.rotation.z = -h.angle;
  const hpOn = t > 51.85 && t < 55.0;
  heroHp.visible = hpOn;
  if (hpOn) {
    heroHp.position.set(h.x, 2.75, h.z);
    heroHp.set(t > 53.3 ? 0.8 : 1);
  }

  updCobra(t);

  // the red scout by the gold
  const T_HIT = 48.55;
  const rx = lerp(0.6, 1.5, seg(t, 46.5, T_HIT));
  const rz = -1.5;
  red1.visible = t < 49.1;
  if (red1.visible) {
    red1.position.set(rx, 0, rz);
    red1.rotation.y = 1.2;
    red1.pose({ walk: (t - 46.5) * 0.4, moving: t < T_HIT, t, lie: t > T_HIT + 0.15 });
    red1.scale.setScalar(1 - seg(t, 48.95, 49.1));
  }
  F.shot0.play(t, T_HIT - 0.12, [h.x + 0.4, 1.3, h.z - 0.5], [rx, 0.8, rz], { dur: 0.12, len: 5, w: 0.1 });
  F.slash0.play(t, T_HIT, rx, 0.9, rz, { size: 2.6, dur: 0.3 });
  F.redHp.visible = t > T_HIT - 0.05 && t < T_HIT + 0.3;
  F.redHp.position.set(rx, 2.1, rz);
  F.redHp.set(0.35);
  F.coins0.play(t, { t0: 48.95, x: rx, z: rz, y: 0.6, spread: 0.9, up: 3, collect: 49.45, collectSpan: 0.3, to: [h.x, 1.4, h.z] });

  // flames behind the rearing cobra
  F.flames.forEach((f, i) => {
    const a = seg(t, 49.6 + i * 0.05, 49.85 + i * 0.05) * (1 - seg(t, 50.45, 50.8));
    f.visible = a > 0.02;
    const k = a * (1 + Math.sin(t * 17 + i * 2) * 0.06);
    f.position.set(POS.gold[0] + [3.4, 6.6, 0.2][i], 0, POS.gold[1] - [5.2, 3.6, 6.2][i]);
    f.scale.set(f.userData.w * k * (i === 1 ? -1 : 1), f.userData.h * k * (1 + Math.sin(t * 23 + i) * 0.07), 1);
  });

  // pad 1 → tower 1
  const T_PAID1 = 51.55;
  const T_TWR1 = 51.9;
  pad1.visible = t < T_TWR1 + 0.15;
  pad1.state(t > T_PAID1 ? 'blue' : 'idle');
  const ts = pop(t, T_TWR1 + 0.1, 0.3);
  twr1.visible = ts > 0;
  twr1.scale.set(ts, ts * (1 + bump(t, T_TWR1 + 0.1, T_TWR1 + 0.5) * 0.12), ts);
  const head = headTrack(t);
  const aim = Math.atan2(head[0] - POS.tower1[0], head[1] - POS.tower1[1]) - twr1.rotation.y;
  twr1.archer.rotation.y = t > 52.2 && t < T_DIE + 0.3 ? aim : 1.9;
  F.pay1.play(t, { t0: 51.2, t1: 51.75, from: [h.x, 1.5, h.z], to: [POS.tower1[0], 0.1, POS.tower1[1]], arc: 1.3, dur: 0.3 });
  F.flash1.play(t, T_TWR1 - 0.05, POS.tower1[0], POS.tower1[1], { w: 3.4, h: 7, dur: 0.75 });
  F.dust1.play(t, T_TWR1, POS.tower1[0], POS.tower1[1], { spread: 1.6, size: 1.2, dur: 0.6, y: 0.3 });
  SHOTS.forEach((s, i) => {
    const from = [POS.tower1[0], 3.2, POS.tower1[1]];
    const to = [head[0] - 0.4, 1.6, head[1] + 0.3];
    F.bolts[i].play(t, s, from, to, { dur: 0.14, len: 3.2, w: 0.1 });
    F.hits[i].play(t, s + 0.12, to[0], to[1], to[2], { size: 3.0, dur: 0.3, rot: i });
    F.hits2[i].play(t, s + 0.12, to[0], to[1], to[2], { size: 2.0, dur: 0.2 });
  });

  // pad 2 + meat from the carcass
  pad2.visible = t > 55.3;
  const p2 = pop(t, 55.3, 0.25);
  pad2.scale.set(p2, 1, p2);
  F.meat.forEach((m, i) => {
    const t0 = 56.15 + i * 0.2;
    const u = (t - t0) / 0.75;
    m.visible = u > 0 && u < 1;
    if (m.visible) {
      m.position.set(-5.9 + (i % 2) * 0.5, 1.9 + u * 0.9, 6.2);
      m.material.opacity = 1 - seg(u, 0.7, 1);
    }
  });

  // bubbles
  B.devil.position.set(h.x, 2.6, h.z);
  B.devil.show(t, 46.0, 47.9);
  B.fear.position.set(h.x, 2.6, h.z);
  B.fear.show(t, 49.55, 50.3);
  B.sweat.position.set(h.x, 2.6, h.z);
  B.sweat.show(t, 50.3, 50.9);
  B.anxious.position.set(h.x, 2.6, h.z);
  B.anxious.show(t, 50.9, 51.5);
  B.party.position.set(h.x, 2.6, h.z);
  B.party.show(t, 54.6, 55.75);
  B.bang.position.set(POS.gold[0] - 0.6, 3.4, POS.gold[1] + 1.2);
  B.bang.show(t, 48.75, 49.05);
  B.what.position.set(POS.gold[0] - 0.4, 6.4, POS.gold[1] - 1.6);
  B.what.show(t, 49.0, 49.65);
}

if (typeof window !== 'undefined') {
  // dev helper: stage pixel → ground point for the camera of the current frame
  window.__un = (list, h = 0) => {
    const cam = window.__envCam;
    const rc = new THREE.Raycaster();
    return list.map(([px, py, hh]) => {
      rc.setFromCamera(new THREE.Vector2((px / 440) * 2 - 1, 1 - (py / 866) * 2), cam);
      const k = ((hh ?? h) - rc.ray.origin.y) / rc.ray.direction.y;
      return [+(rc.ray.origin.x + rc.ray.direction.x * k).toFixed(2), +(rc.ray.origin.z + rc.ray.direction.z * k).toFixed(2)];
    });
  };
}

export default { name: 'forest', start: START, end: END, build, update };
