// 0.00 – 14.80  Water world, part 1: the stranded villager, the crocodile, closing the first fence,
// buying the crossbow tower and killing the crocodile.
import * as THREE from 'three';
import { lights } from '../core/build.js';
import { blobShadow, land, shoals, water } from '../core/ground.js';
import { clusterPts, FAT, Fence, RED } from '../core/fence.js';
import { bang, bubble, emoji } from '../core/sprites.js';
import { bolt, burst, dust, healthBar, pillar, ring, spark, stream } from '../core/fx.js';
import { blueSoldier, crocodile, king, villager } from '../models/chars.js';
import { boulder, cactus, mesa, pad, stake, tower } from '../models/props.js';
import { bump, clamp, counter, easeOut, lerp, pop, resample, seg, smooth, track, walker } from '../core/util.js';

const RAFT = [0, 0];
// enclosure outline, clockwise from the raft: top side (closed at 7.9s), right, bottom, left
const TOP = [
  [0, 0],
  [2, -1.2],
  [4.5, -1.6],
  [7, -1.5],
  [8.6, -0.9],
];
const REST = [
  [8.6, -0.9],
  [10, 1.5],
  [10.6, 5],
  [10, 8.5],
  [8, 11.3],
  [4.5, 12.6],
  [1, 12.8],
  [-2, 12.2],
  [-4.4, 10.2],
  [-5.3, 7],
  [-4.6, 3.8],
  [-2.6, 1.4],
  [0, 0],
];
const PAD = [3.0, 0.26];
const TOWER = PAD;

let root;
let sea;
let sand;
let rig;
let fTop;
let fRest;
let fRaft;
let hero;
let man;
let soldier;
let croc;
let crocHp;
let twr;
let buildPad;
let bubbles;
let fx;
let stk;
let farCactus;
let farMesa;

const heroKeys = [
  [0.6, 6.4, 8.9],
  [0.9, 4.65, 7.05],
  [1.3, 4.65, 7.05, 315],
  [2.3, 2.0, 3.3],
  [5.2, 2.0, 3.3, 250],
  [5.7, -0.8, 1.12],
  [7.9, -0.8, 1.12, 250],
  [8.4, 4.6, -0.8],
  [8.8, 4.6, -0.8, 200],
  [9.3, 4.2, 0.4],
  [9.9, 4.2, 0.4, 250],
  [10.5, 1.2, 1.4],
  [11.85, 1.2, 1.4, 195],
  [14.8, 1.2, 1.4, 20],
];

const manKeys = [
  [0, 0, 0],
  [2.35, 0, 0, 20],
  [2.75, -0.9, 2.8],
  [5.6, -0.9, 2.8, 70],
  [6.1, -2.0, 2.07],
  [7.9, -2.0, 2.07, 30],
  [8.4, 3.35, -0.9],
  [9.7, 3.35, -0.9, 60],
  [10.3, 4.7, 1.0],
  [14.8, 4.7, 1.0, -20],
];

// crocodile: [t, [x, z, headingDeg]]
const crocKeys = [
  // it rears up behind the raft, whips it with its tail and backs off to the right
  [0, [1.1, -2.9, 214]],
  [0.12, [1.2, -2.9, 214]],
  [0.66, [2.9, -4.1, 204]],
  // it turns its back on the king and idles, then whips the raft with its tail
  [0.67, [0.9, -6.4, 205]],
  [1.7, [1.1, -5.2, 205]],
  [2.4, [1.4, -3.8, 203], 'out'],
  [5.6, [1.4, -3.7, 203]],
  [6.3, [-0.7, -3.84, 222], 'inout'],
  [7.85, [-0.7, -3.8, 222]],
  [8.3, [-2.0, -5.0, 200]],
  [8.6, [-3.6, -5.6, 290]],
  [9.6, [-4.6, -6.2, 335]],
  [10.35, [-1.4, -6.2, 380], 'out'],
  [11.2, [-1.2, -6.1, 374], 'inout'],
  [11.95, [-1.2, -6.3, 370]],
  [12.4, [-1.6, -8.0, 362], 'out'],
  [12.8, [-1.6, -8.1, 362]],
];

const camKeys = [
  [0, [0.26, -0.9, 27.5, 37]],
  [0.66, [0.9, 0.2, 27.5, 37]],
  [0.67, [3.5, 4.75, 37, 55]],
  [0.8, [4.0, 4.7, 37, 55], 'out'],
  [1.1, [4.0, 4.7, 37, 55]],
  [1.5, [3.2, 5.0, 37.5, 55], 'inout'],
  [2.3, [0.2, 2.2, 40, 55], 'inout'],
  [3.0, [-0.25, 2.0, 41, 55], 'inout'],
  [5.0, [-0.25, 2.0, 41, 55]],
  [5.9, [-1.1, -0.3, 34, 55], 'inout'],
  [7.8, [-1.1, -0.3, 34, 55]],
  [8.35, [4.6, -0.86, 42, 41], 'inout'],
  [9.5, [3.6, -1.2, 42, 41], 'inout'],
  [10.0, [3.6, -0.8, 41, 41], 'inout'],
  [10.6, [0.62, -3.3, 37.5, 41], 'inout'],
  [14.15, [0.62, -3.28, 37, 41]],
  [14.8, [0.9, -2.3, 37, 41], 'inout'],
];

const coinHud = counter([
  [9.25, 20],
  [9.3, 19],
  [9.4, 14],
  [9.5, 8],
  [9.6, 5],
  [9.7, 1],
  [9.78, 0],
  [13.75, 0],
  [13.8, 1],
  [13.9, 9],
  [14.0, 13],
  [14.1, 19],
  [14.18, 25],
]);

const crocHpTrack = track([
  [10.7, 1],
  [11.2, 0.78],
  [11.7, 0.5],
  [12.1, 0.14],
  [12.35, 0],
]);
const SHOTS = [10.75, 11.15, 11.55, 11.95, 12.3];
// The layout above was measured for a 55° camera; the shots really sit at ~45°, so stretch depth to match.
const ZS = 1.16;
for (const p of [...TOP, ...REST]) p[1] *= ZS;
PAD[1] *= ZS;
for (const k of [...heroKeys, ...manKeys]) k[2] *= ZS;
for (const k of crocKeys) k[1][1] *= ZS;
for (const k of camKeys) {
  k[1][1] *= ZS;
  if (k[1][3] === 55) k[1][3] = 45;
}
/** Island outline (clockwise) + tower spot, shared with the following sequences. */
export const ISLAND = { outline: [...TOP, ...REST.slice(1, -1)], tower: PAD, stake: [6.5, 2.8] };
const crocTrack = track(crocKeys);
const camTrack = track(camKeys);
const heroPath = walker(heroKeys);
const manPath = walker(manKeys);
const OPEN_CURL = -1.3;
const T_CLOSE = 7.9;
const T_LAND = 8.42;
const T_TOWER = 9.85;
const T_DIE = 12.76;
const T_COLLECT = 13.72;

function build() {
  root = new THREE.Group();
  rig = lights(root, { range: 26, dir: [-7, 13, 6] });
  sea = water();
  root.add(sea);
  root.add(
    shoals([
      [-4.5, 5, 2.2, 0.4],
      [6, 3.2, 1.6, 1],
      [12, -3, 2.5, 0.2],
      [-7, -6, 3, 0.7],
      [3, 16, 3, 0.2],
      [14, 9, 2.6, 1.2],
      [-8, 13, 2.6, 2],
      [8, -9, 2.2, 0.5],
    ]),
  );

  // scenery
  const deco = [
    [(farCactus = cactus(2.2)), -1.6, -5.3, 1.4],
    [cactus(1.3), -4.6, -0.6, 1],
    [cactus(1.2), 7.5, -6.5, 1],
    [cactus(1.5), 13, 2, 1],
    [boulder(0.7, 0x86b8ac, 2), -3.6, -1.6, 1],
    [boulder(0.5, 0x86b8ac, 3), 6.2, -5.4, 1],
    [boulder(0.6, 0x86b8ac, 5), -5.5, 6.5, 1],
    [boulder(0.8, 0x86b8ac, 7), 11.5, -4.5, 1],
    [boulder(0.5, 0x86b8ac, 8), -1.2, -8.4, 1],
    [(farMesa = mesa(5, 2.4, 4, 3)), -6.5, -9.5, 1],
  ];
  for (const [m, x, z, s] of deco) {
    m.position.set(x, -0.15, z);
    m.scale.setScalar(s);
    root.add(m);
  }

  // land that appears when the loop closes
  const loop = resample([...TOP, ...REST.slice(1, -1)], 0.5, true);
  sand = land(loop, 0xe3a25b, { dark: 0xd8934f, light: 0xedb06a });
  root.add(sand);

  fRest = new Fence(REST, { sink: 0.2, seed: 11 });
  fTop = new Fence(TOP.slice(0, -1), { sink: 0.2, seed: 5 });
  for (let i = 0; i < fTop.n; i++) fTop.times[i] = i < 1 ? -1e9 : T_CLOSE + i * 0.012;
  fRaft = new Fence(clusterPts(RAFT[0], RAFT[1], 2, 0.5).filter((p) => Math.hypot(p[0], p[1]) < 0.95 * FAT), { raw: true, sink: 0.2, seed: 3 });
  for (let i = 1; i < fRaft.n; i++) fRaft.gone[i] = T_CLOSE + 0.05;
  root.add(fRest.group, fTop.group, fRaft.group);

  hero = king({ scale: 1.12 });
  hero.scale.set(1.55, 1.1, 0.95);
  root.add(hero);
  hero.add(blobShadow(0.8, 0.25));
  man = villager();
  root.add(man);
  soldier = blueSoldier();
  root.add(soldier);

  croc = crocodile();
  croc.scale.setScalar(1.4);
  root.add(croc);
  crocHp = healthBar(0xe6332a, 1.7);
  root.add(crocHp);

  twr = tower();
  twr.position.set(TOWER[0], 0, TOWER[1]);
  root.add(twr);
  buildPad = pad('tower', 20, 3.3);
  buildPad.position.set(PAD[0], 0.03, PAD[1]);
  buildPad.rotation.y = 0.25;
  root.add(buildPad);

  stk = stake(5.5, 4, 0.42);
  stk.position.set(6.5, 0, 2.8);
  root.add(stk);

  bubbles = {
    cry: bubble('😭', 2.6),
    shake: emoji('🤝', 3.5),
    pain: bubble('😣', 2.6),
    happy: bubble('😃', 2.6),
    rich: bubble('🤑', 2.6),
    bang1: bang('!!', 2.8),
    bang2: bang('!!', 2.6),
    bang3: bang('!!', 2.4),
  };
  for (const b of Object.values(bubbles)) root.add(b);

  fx = {
    glowUp: spark(0x9fd4ff, 'glow'),
    sparkle: [spark(0xcfeaff), spark(0xcfeaff), spark(0xffffff)],
    splash: dust(10, 0xffffff),
    splash2: dust(8, 0xffffff),
    tailSplash: dust(7, 0xffffff),
    wake: [ring(0xffffff), ring(0xffffff), ring(0xffffff)],
    pay: stream(10),
    flash: pillar(0xffffff),
    bolts: SHOTS.map(() => bolt(0xffffff)),
    hits: SHOTS.map(() => spark(0xffffff)),
    coins: burst(46, { seed: 4 }),
    boom: dust(12, 0xff8a2a),
    bite: [spark(0xff5a4a, 'glow'), spark(0xff5a4a, 'glow')],
    whip: spark(0xffffff),
  };
  for (const v of Object.values(fx)) for (const o of Array.isArray(v) ? v : [v]) root.add(o);
  return root;
}

const v3 = new THREE.Vector3();

function update(t, env) {
  env.bg(0x35b3a0);
  sea.tick(t);
  const c = camTrack(t);
  env.cam({ target: [c[0], c[1]], dist: c[2], pitch: c[3], fov: 30 });
  rig.follow(c[0], c[1]);
  env.hud(t < 0.67 ? [] : [['coin', coinHud(t)]]);

  // fences + land
  fTop.update(t);
  fRest.update(t);
  fRaft.update(t);
  sand.reveal(seg(t, T_LAND, T_LAND + 0.12));
  const onLand = t >= T_LAND;
  const sink = onLand ? 0 : 0.2;
  fTop.sink = fRest.sink = fRaft.sink = sink;
  if (Math.abs(t - T_LAND) < 0.3) {
    fTop.update(t, true);
    fRest.update(t, true);
  }

  // hero
  const h = heroPath(t);
  hero.position.set(h.x, 0, h.z);
  hero.rotation.y = h.angle;
  const heroInWater = t < T_LAND - 0.3;
  hero.pose({ walk: h.dist, moving: h.moving, t, wade: heroInWater ? 1 : 0 });

  // villager → soldier
  const m = manPath(t);
  const turned = t >= 4.75;
  man.visible = !turned;
  soldier.visible = turned && t < 10.72;
  twr.archerMan.visible = t >= 10.72;
  const who = turned ? soldier : man;
  const onRaft = t < 2.35;
  const hop = bump(t, 2.35, 2.75);
  const climb = smooth(seg(t, 0.03, 0.2));
  who.position.set(m.x, onRaft ? 0.78 : lerp(0.78, heroInWater ? -0.42 : 0, seg(t, 2.35, 2.75)) + hop * 0.5 + (t > T_LAND - 0.3 && t < 8.4 ? 0 : 0), m.z);
  if (t >= T_LAND - 0.3) who.position.y = 0;
  if (t < 0.2) who.position.set(lerp(-1.7, m.x, climb), lerp(-0.45, 0.78, climb) + bump(t, 0.03, 0.2) * 0.9, lerp(1.9, m.z, climb));
  who.rotation.y = m.angle;
  who.pose({ walk: m.dist, moving: m.moving, t, wave: onRaft ? 1 : 0 });

  // the tower shots are a different take of the same bay: its cactus and mesa stand further out
  const take = t < 0.67 ? 0 : t < 8.0 ? 1 : 2;
  farCactus.position.set([-1.5, -4.9, 4.4][take], -0.15, [-6.6, -8.7, -12.6][take]);
  farMesa.position.set([-7.6, -10.5, -6.2][take], -0.15, [-11.8, -14.5, -17.5][take]);

  // crocodile
  const k = crocTrack(t);
  const dead = t >= T_DIE;
  croc.visible = !dead;
  croc.position.set(k[0], 0, k[1]);
  croc.scale.setScalar(t < 0.67 ? 1.05 : t < 8.3 ? 1.0 : 1.25);
  croc.rotation.y = k[2] * (Math.PI / 180);
  // shot dead: it rolls onto its back before it bursts into coins
  const roll = smooth(seg(t, 12.46, 12.6));
  croc.rotation.z = roll * Math.PI * 0.94;
  croc.position.y = roll * 0.75 + bump(t, 12.46, 12.62) * 0.35;
  const biting1 = t > 6.5 && t < T_CLOSE;
  const biting2 = t > 10.4 && t < 11.95;
  const roar = bump(t, 9.75, 10.45);
  let jaw = t < 0.67 ? 0.2 - 0.12 * seg(t, 0.1, 0.5) : 0.12;
  if (biting2) jaw = 0.25 + Math.abs(Math.sin(t * 10)) * 0.6;
  const rear = seg(t, 11.95, 12.3) * (1 - seg(t, 12.42, 12.55));
  jaw = Math.max(jaw, roar * 0.95, rear);
  let flash = 0;
  for (const s of SHOTS) flash = Math.max(flash, bump(t, s + 0.16, s + 0.36));
  flash = Math.max(flash, bump(t, T_CLOSE, T_CLOSE + 0.3) * 0.5);
  const lunge = biting1 || biting2 ? Math.abs(Math.sin(t * 10)) * 0.25 : 0;
  croc.translateZ(biting1 ? -lunge : lunge);
  croc.pose({ t, jaw, tailPitch: t < 0.67 ? 0.42 : 0, swim: biting1 || biting2 ? 1 : 0.6, flash: t > 12.4 ? 0 : flash * 0.75, sink: t < 0.67 ? -0.5 : 0.2, pitch: -roar * 0.25 - rear * 0.42 - (t < 0.67 ? 0.36 : 0), curl: t < 0.67 ? OPEN_CURL * (1.2 - 1.32 * smooth(seg(t, 0.1, 0.45))) : t < 8.3 ? 0.25 - seg(t, 5.7, 6.4) * (1.9 + Math.sin(t * 9) * 0.7) : 0 });
  const hpOn = t > 10.7 && t < 12.42;
  crocHp.visible = hpOn;
  if (hpOn) {
    crocHp.position.set(k[0] + 0.8, 2.6, k[1] + 1.4);
    crocHp.set(crocHpTrack(t));
  }

  // fence under attack: shake + red tint
  fTop.clearShake();
  fRaft.clearShake();
  if (biting1) for (let i = 0; i < fRaft.n; i++) fRaft.shake(i, 0.5);
  for (let i = 0; i < fTop.n; i++) {
    const near = biting2 && Math.abs(fTop.pts[i][0] - 0.3) < 1.1;
    if (near) fTop.shake(i, 0.7);
    fTop.bandColorAt(i, near && Math.sin(t * 20) > -0.3 ? RED : 0x2b62d9);
  }
  if (biting1 || biting2 || Math.abs(t - T_DIE) < 0.5 || Math.abs(t - T_CLOSE) < 0.5) {
    fTop.update(t, true);
    fRaft.update(t, true);
  }

  // tower + pad
  buildPad.visible = onLand && t < T_TOWER + 0.1;
  buildPad.state(t > 9.42 ? 'paid' : 'idle');
  const padIn = pop(t, T_LAND + 0.05, 0.25);
  buildPad.scale.set(padIn, 1, padIn);
  const ts = pop(t, T_TOWER, 0.3);
  twr.visible = ts > 0;
  twr.scale.set(ts * 1.5, ts * 1.15 * (1 + bump(t, T_TOWER, T_TOWER + 0.35) * 0.15), ts * 1.5);
  const aim = Math.atan2(k[0] - TOWER[0], k[1] - TOWER[1]);
  twr.archer.rotation.y = dead ? lerp(aim, 2.6, smooth(seg(t, T_DIE, T_DIE + 0.6))) : t > 10.3 ? aim : 2.6;
  stk.visible = onLand;
  stk.scale.setScalar(pop(t, T_LAND + 0.1, 0.3));

  // bubbles
  const B = bubbles;
  B.cry.position.set(RAFT[0], 2.9, RAFT[1]);
  B.cry.show(t, 0.3, 1.9, t < 0.67 ? 0.8 : 1);
  B.bang1.position.set(h.x - 0.2, 3.6, h.z);
  B.bang1.show(t, 0.88, 1.4, 0.8);
  B.shake.position.set((h.x + m.x) / 2 + 0.3, 2.2, (h.z + m.z) / 2 - 1.2);
  B.shake.show(t, 3.85, 4.75, 0.55 + 0.45 * seg(t, 3.85, 4.15));
  B.bang2.position.set(h.x, 2.9, h.z - 0.3);
  B.bang2.show(t, 5.9, 6.35);
  B.pain.position.set(h.x, 2.9, h.z);
  B.pain.show(t, 6.4, 8.25, 0.66);
  B.happy.position.set(h.x, 2.9, h.z);
  B.happy.show(t, 8.45, 9.22);
  B.rich.position.set(h.x, 2.9, h.z);
  B.rich.show(t, 12.0, 13.4, 0.62);
  B.bang3.position.set(h.x - 0.5, 4.3, h.z);
  B.bang3.show(t, 14.3, 14.85);

  // FX
  const F = fx;
  F.glowUp.play(t, 3.9, m.x, 0.5, m.z, { size: 2.6, dur: 1.1, spin: 0 });
  F.sparkle[0].play(t, 4.0, m.x - 0.3, 0.9, m.z, { size: 1.3, dur: 0.4 });
  F.sparkle[1].play(t, 4.35, m.x + 0.35, 0.6, m.z, { size: 1.5, dur: 0.4 });
  F.sparkle[2].play(t, 4.7, m.x, 0.8, m.z, { size: 2.2, dur: 0.35 });
  // crocodile wake / splashes
  F.whip.play(t, 0.04, 2.1, 0.9, 0.7, { size: 4.6, dur: 0.15 });
  F.splash.play(t, 0.12, 2.6, 0.4, { spread: 1.8, size: 1.0, dur: 0.55, y: 0.3 });
  F.tailSplash.play(t, 6.3 + Math.floor(clamp(t - 6.3, 0, 1.5) / 0.5) * 0.5, 0.2, 0.9, { spread: 1.5, size: 1.3, dur: 0.5, y: 0.3 });
  F.splash2.play(t, T_CLOSE, 0.3, -2.4, { spread: 2.6, size: 1.6, dur: 0.7, y: 0.3 });
  F.wake.forEach((r, i) => r.play(t, 9.7 + i * 0.28, k[0], k[1], { size: 6, dur: 1.0, alpha: 0.5 }));
  // paying the pad
  F.pay.play(t, { t0: 9.0, t1: 9.4, from: [h.x, 1.2, h.z], to: [PAD[0], 0.1, PAD[1]], arc: 1.0, dur: 0.3 });
  F.flash.play(t, T_TOWER - 0.05, TOWER[0], TOWER[1], { w: 2.6, h: 6, dur: 0.6 });
  // tower shots
  SHOTS.forEach((s, i) => {
    const from = [TOWER[0], 3.6, TOWER[1]];
    const to = [k[0] + 1.2, 0.8, k[1] + 2.2];
    F.bolts[i].play(t, s, from, to, { dur: 0.16, len: 2.2, w: 0.09 });
    F.hits[i].play(t, s + 0.16, to[0], to[1], to[2], { size: 2.2, dur: 0.25 });
  });
  F.bite[0].play(t, 10.5 + Math.floor((t - 10.5) / 0.3) * 0.3, 0.3, 0.6, -1.9, { size: 2.2, dur: 0.3, spin: 0 });
  F.bite[0].visible = F.bite[0].visible && biting2;
  F.bite[1].visible = false;
  // death burst → coins
  F.boom.play(t, 12.6, k[0], k[1] + 0.2, { spread: 1.7, size: 2.3, dur: 0.34, y: 2.3 });
  v3.set(h.x, 1.2, h.z);
  F.coins.play(t, { t0: T_DIE, x: k[0], z: k[1] + 0.4, y: 1.2, spread: 3.3, up: 10, ground: 0.06, scale: 1.9, stagger: 0.14, collect: T_COLLECT, collectSpan: 0.4, to: [h.x, 1.1, h.z] });
}

export default { name: 'croc', start: 0, end: 14.8, build, update };
