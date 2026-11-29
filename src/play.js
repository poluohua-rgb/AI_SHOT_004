// Free play: take over the king. Drag anywhere (virtual stick) or use WASD / arrow keys.
// Riding through water lays a fence; closing a loop turns the water inside into land, rescues whoever was
// drowning in it and harvests the stakes. Coins buy the crossbow tower that deals with the crocodile.
import * as THREE from 'three';
import { blobShadow, land, shoals, water } from './core/ground.js';
import { lights } from './core/build.js';
import { clusterPts, FAT, Fence } from './core/fence.js';
import { bang, bubble, label, shout } from './core/sprites.js';
import { bolt, burst, dust, floatUp, healthBar, pillar, spark } from './core/fx.js';
import { blueSoldier, crocodile, king, villager } from './models/chars.js';
import { boulder, cactus, pad, stake, tower } from './models/props.js';
import { clamp, inPoly, lerp, pop } from './core/util.js';
import { audio } from './audio.js';

const MAX_POSTS = 900;
const SPEED = 6.2;
const STEP = 0.52 * FAT;

let root = null;
let env = null;
let S = null;

function build() {
  root = new THREE.Group();
  const rig = lights(root, { range: 30, dir: [-7, 13, 6] });
  const sea = water();
  root.add(sea);
  root.add(
    shoals([
      [-6, 5, 2.4, 0.4],
      [9, -7, 2.2, 1],
      [14, 8, 2.6, 0.2],
      [-12, -8, 3, 0.7],
      [2, 16, 3, 0.2],
    ]),
  );
  for (const [m, x, z] of [
    [cactus(2.0), -9, -6],
    [cactus(1.4), 13, -3],
    [boulder(0.7, 0x86b8ac, 2), -5, 9],
    [boulder(0.6, 0x86b8ac, 5), 11, 11],
    [boulder(0.8, 0x86b8ac, 7), -14, 2],
  ]) {
    m.position.set(x, -0.15, z);
    root.add(m);
  }

  const fence = new Fence(
    Array.from({ length: MAX_POSTS }, () => [0, 1e4]),
    { raw: true, sink: 0.2, seed: 9 },
  );
  fence.times.fill(1e9);
  const raft = new Fence(clusterPts(0, 0, 2, 0.5).filter((p) => Math.hypot(p[0], p[1]) < 0.95 * FAT), { raw: true, sink: 0.2, seed: 3 });
  root.add(fence.group, raft.group);

  const hero = king({ scale: 1.12 });
  hero.scale.set(1.55, 1.1, 0.95);
  hero.add(blobShadow(0.8, 0.25));
  root.add(hero);

  const man = villager();
  const ally = blueSoldier();
  root.add(man, ally);

  const croc = crocodile();
  croc.scale.setScalar(1.05);
  const crocHp = healthBar(0xe6332a, 1.7);
  root.add(croc, crocHp);

  const twr = tower();
  twr.scale.setScalar(1.2);
  twr.visible = false;
  const towerPad = pad('tower', 20, 3.0);
  towerPad.visible = false;
  root.add(twr, towerPad);

  const drowning = [
    [9.5, -5.5],
    [11.2, -4.4],
  ].map(([x, z], i) => {
    const v = villager(i ? { hair: 0x2a2422, beard: undefined, shirt: 0xe8e2d6 } : { hair: 0xe3c27e, beard: undefined, shirt: 0xcfa46a });
    v.position.set(x, -0.5, z);
    const sos = shout('救命!', 2.2);
    root.add(v, sos);
    return { v, sos, x, z, saved: false, t: 0 };
  });
  const stakes = [
    [8.6, -7.6],
    [10.2, -8.2],
    [11.6, -7.2],
    [-7.5, 7.5],
  ].map(([x, z], i) => {
    const s = stake(5.6 + (i % 2), i + 3, 0.4);
    s.position.set(x, 0, z);
    root.add(s);
    return { s, x, z, cut: false };
  });

  const sprites = {
    cry: bubble('😭', 2.4),
    happy: bubble('😃', 2.4),
    alert: bang('!!', 2.4),
    plus: Array.from({ length: 4 }, () => label('+100', { color: '#46e04f', stroke: '#0c3d12', size: 0.5, font: 'num' })),
  };
  root.add(sprites.cry, sprites.happy, sprites.alert, ...sprites.plus);

  const fx = {
    flash: pillar(0xffffff),
    puff: dust(12, 0xfff0d0),
    bolt: bolt(0xffffff),
    hit: spark(0xffffff),
    coins: burst(30, { seed: 5 }),
    boom: dust(12, 0xffc46b),
    glow: spark(0x9fd4ff, 'glow'),
  };
  for (const o of Object.values(fx)) root.add(o);

  S = {
    rig,
    sea,
    fence,
    raft,
    hero,
    man,
    ally,
    croc,
    crocHp,
    twr,
    towerPad,
    drowning,
    stakes,
    sprites,
    fx,
    lands: [],
    polys: [],
  };
  reset();
}

function reset() {
  Object.assign(S, {
    T: 0,
    x: 3.2,
    z: 3.4,
    angle: Math.PI,
    dist: 0,
    moving: false,
    stick: [0, 0],
    origin: null,
    keys: {},
    nPosts: 0,
    trail: [],
    lastPost: null,
    startedOnLand: false,
    coins: 20,
    wood: 0,
    showWood: false,
    follower: false,
    converted: -1,
    padAt: null,
    towerAt: null,
    towerT: -1,
    crocPos: [7.5, -9],
    crocAng: 0,
    crocHpV: 1,
    crocDead: -1,
    crocHome: 0,
    nextShot: 0,
    shotT: -9,
    shotTo: [0, 0, 0],
    coinsT: -1,
    coinsAt: [0, 0],
    collected: false,
    happyT: -9,
    alertT: -9,
    landT: -9,
    landAt: [0, 0],
    plusN: 0,
    plusT: [-9, -9, -9, -9],
    plusAt: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
  });
  for (const l of S.lands) root.remove(l);
  S.lands = [];
  S.polys = [];
  S.fence.times.fill(1e9);
  S.fence.gone.fill(1e9);
  S.raft.gone.fill(1e9);
  S.twr.visible = false;
  S.towerPad.visible = false;
  S.drowning.forEach((d) => {
    d.saved = false;
  });
  S.stakes.forEach((s) => {
    s.cut = false;
    s.s.visible = true;
  });
}

const onLand = (x, z) => S.polys.some((p) => inPoly(x, z, p));

function addPost(x, z) {
  if (S.nPosts >= MAX_POSTS) return;
  const i = S.nPosts++;
  S.fence.pts[i] = [x, z];
  S.fence.times[i] = S.T;
  S.trail.push(i);
  if (S.trail.length % 3 === 0) audio.sfx('chop');
}

function claim(indices, viaLand) {
  const poly = indices.map((i) => S.fence.pts[i].slice());
  if (poly.length < 5) return;
  const m = land(poly, 0xe3a25b, { dark: 0xd8934f, light: 0xedb06a, y: 0.02 + S.lands.length * 0.004 });
  m.userData.t0 = S.T;
  root.add(m);
  S.lands.push(m);
  S.polys.push(poly);
  S.trail = [];
  S.lastPost = null;
  let cx = 0;
  let cz = 0;
  for (const p of poly) {
    cx += p[0] / poly.length;
    cz += p[1] / poly.length;
  }
  S.landT = S.T;
  S.landAt = [cx, cz];
  S.happyT = S.T;
  S.coins += 5;
  audio.sfx('land');
  // posts that ended up inside the new land (but are not part of its outline) are no longer needed
  const own = new Set(indices);
  for (let i = 0; i < S.nPosts; i++) {
    if (own.has(i) || S.fence.gone[i] < 1e8) continue;
    const p = S.fence.pts[i];
    let inside = inPoly(p[0], p[1], poly);
    if (inside) {
      // keep posts that still border open water
      const edge = [0.7, -0.7].some((d) => !onLand(p[0] + d, p[1]) || !onLand(p[0], p[1] + d));
      if (edge) inside = false;
    }
    if (inside) S.fence.gone[i] = S.T;
  }
  for (let i = 1; i < S.raft.n; i++) if (inPoly(S.raft.pts[i][0], S.raft.pts[i][1], poly)) S.raft.gone[i] = S.T;
  if (!S.padAt && !viaLand) {
    S.padAt = [cx, cz];
    S.towerPad.position.set(cx, 0.05, cz);
    S.towerPad.visible = true;
    S.towerPad.state('idle');
  }
  S.drowning.forEach((d) => {
    if (!d.saved && inPoly(d.x, d.z, poly)) {
      d.saved = true;
      d.t = S.T;
      S.coins += 10;
      audio.sfx('sparkle');
    }
  });
  S.stakes.forEach((s) => {
    if (!s.cut && inPoly(s.x, s.z, poly)) {
      s.cut = true;
      s.s.visible = false;
      S.wood += 100;
      S.showWood = true;
      const k = S.plusN++ % 4;
      S.plusT[k] = S.T + 0.15 * k;
      S.plusAt[k] = [s.x, s.z];
    }
  });
}

function step(dt) {
  S.T += dt;
  const T = S.T;
  // input → velocity
  let vx = S.stick[0];
  let vz = S.stick[1];
  const K = S.keys;
  if (K.ArrowLeft || K.a) vx -= 1;
  if (K.ArrowRight || K.d) vx += 1;
  if (K.ArrowUp || K.w) vz -= 1;
  if (K.ArrowDown || K.s) vz += 1;
  const mag = Math.hypot(vx, vz);
  S.moving = mag > 0.15;
  if (S.moving) {
    const k = Math.min(1, mag) / mag;
    const wasLand = onLand(S.x, S.z);
    S.x = clamp(S.x + vx * k * SPEED * dt, -22, 22);
    S.z = clamp(S.z + vz * k * SPEED * dt, -22, 22);
    S.dist += Math.min(1, mag) * SPEED * dt;
    let d = Math.atan2(vx, vz) - S.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    S.angle += d * Math.min(1, dt * 14);
    const nowLand = onLand(S.x, S.z);

    if (!nowLand) {
      if (!S.trail.length) {
        S.startedOnLand = wasLand || S.polys.length > 0;
        S.lastPost = null;
      }
      const bx = S.x - Math.sin(S.angle) * 0.9;
      const bz = S.z - Math.cos(S.angle) * 0.9;
      if (!S.lastPost || Math.hypot(bx - S.lastPost[0], bz - S.lastPost[1]) >= STEP) {
        if (!onLand(bx, bz)) {
          addPost(bx, bz);
          S.lastPost = [bx, bz];
        }
      }
      // closing on our own trail
      if (S.trail.length > 12) {
        for (let j = 0; j < S.trail.length - 10; j++) {
          const p = S.fence.pts[S.trail[j]];
          if (Math.hypot(p[0] - S.x, p[1] - S.z) < 1.0) {
            addPost(S.x, S.z);
            claim(S.trail.slice(j), false);
            break;
          }
        }
      }
      // closing on the starting raft
      if (S.trail.length > 12 && !S.polys.length && Math.hypot(S.x, S.z) < 1.5) claim(S.trail.slice(), false);
    } else if (S.trail.length > 5 && S.startedOnLand) {
      claim(S.trail.slice(), true);
    } else if (S.trail.length) {
      S.trail = [];
      S.lastPost = null;
    }
  }

  // stranded villager → follower → soldier
  if (!S.follower && Math.hypot(S.x, S.z) < 2.0) {
    S.follower = true;
    S.fx.glow.userData.t0 = T;
    audio.sfx('sparkle');
  }
  if (S.follower && S.converted < 0 && S.polys.length) S.converted = T;

  // tower pad
  if (S.padAt && !S.towerAt && S.coins >= 20 && Math.hypot(S.x - S.padAt[0], S.z - S.padAt[1]) < 1.5) {
    S.coins -= 20;
    S.towerAt = S.padAt;
    S.towerT = T + 0.35;
    S.towerPad.state('paid');
    audio.sfx('coins');
    setTimeout(() => audio.sfx('build'), 350);
  }

  // crocodile
  if (S.crocDead < 0) {
    const tx = onLand(S.x, S.z) ? S.crocPos[0] + Math.cos(T * 0.4) * 2 : S.x;
    const tz = onLand(S.x, S.z) ? S.crocPos[1] + Math.sin(T * 0.4) * 2 : S.z;
    const dx = tx - S.crocPos[0];
    const dz = tz - S.crocPos[1];
    const d = Math.hypot(dx, dz);
    if (d > 0.1) {
      const sp = onLand(S.x, S.z) ? 0.8 : 2.3;
      const nx = S.crocPos[0] + (dx / d) * sp * dt;
      const nz = S.crocPos[1] + (dz / d) * sp * dt;
      if (!onLand(nx, nz)) {
        S.crocPos[0] = nx;
        S.crocPos[1] = nz;
      }
      let da = Math.atan2(dx, dz) - S.crocAng;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      S.crocAng += da * Math.min(1, dt * 3);
    }
    if (d < 4.2 && !onLand(S.x, S.z) && T - S.alertT > 1.2) {
      S.alertT = T;
      S.x += (dx / d) * 2.2;
      S.z += (dz / d) * 2.2;
      audio.sfx('bite');
    }
    if (S.towerAt && T > S.towerT + 0.3 && T >= S.nextShot) {
      const td = Math.hypot(S.crocPos[0] - S.towerAt[0], S.crocPos[1] - S.towerAt[1]);
      if (td < 13) {
        S.nextShot = T + 0.45;
        S.shotT = T;
        S.shotTo = [S.crocPos[0], 0.8, S.crocPos[1]];
        S.crocHpV -= 0.2;
        audio.sfx('shot');
        if (S.crocHpV <= 0.01) {
          S.crocDead = T + 0.16;
          S.coinsT = T + 0.16;
          S.coinsAt = [S.crocPos[0], S.crocPos[1]];
          setTimeout(() => audio.sfx('boom'), 160);
        }
      }
    }
  } else if (!S.collected && T > S.coinsT + 1.2) {
    S.collected = true;
    S.collectT = T;
    S.coins += 25;
    audio.sfx('coins');
  }
}

function draw() {
  const T = S.T;
  env.bg(0x35b3a0);
  S.sea.tick(T);
  env.cam({ target: [S.x, S.z - 0.6], dist: 44, pitch: 43, fov: 30 });
  S.rig.follow(S.x, S.z);
  env.hud(S.showWood ? [['coin', S.coins], ['wood', S.wood]] : [['coin', S.coins]]);
  env.logo(true);

  const wet = !onLand(S.x, S.z);
  S.hero.position.set(S.x, 0, S.z);
  S.hero.rotation.y = S.angle;
  S.hero.pose({ walk: S.dist, moving: S.moving, t: T, wade: wet ? 1 : 0 });

  S.fence.update(T);
  S.raft.update(T);
  for (const l of S.lands) l.reveal(clamp((T - l.userData.t0) / 0.15));

  // villager
  const conv = S.converted >= 0 && T > S.converted + 0.5;
  S.man.visible = !conv;
  S.ally.visible = conv;
  const who = conv ? S.ally : S.man;
  if (!S.follower) {
    who.position.set(0, 0.78, 0);
    who.rotation.y = 0.3;
    who.pose({ t: T, wave: 1 });
  } else {
    const fx = S.x - Math.sin(S.angle + 0.5) * 1.7;
    const fz = S.z - Math.cos(S.angle + 0.5) * 1.7;
    who.position.x = lerp(who.position.x, fx, 0.12);
    who.position.z = lerp(who.position.z, fz, 0.12);
    who.position.y = onLand(who.position.x, who.position.z) ? 0 : -0.42;
    who.rotation.y = S.angle;
    who.pose({ walk: S.dist, moving: S.moving, t: T });
  }
  S.sprites.cry.position.set(0, 2.9, 0);
  S.sprites.cry.show(T, 0, S.follower ? T - 1 : 1e9);
  if (S.follower && !S.fx.glow.userData.t0) S.fx.glow.userData.t0 = T;
  S.fx.glow.play(T, S.fx.glow.userData.t0 ?? -9, who.position.x, 0.6, who.position.z, { size: 2.6, dur: 0.9, spin: 0 });

  S.drowning.forEach((d, i) => {
    if (!d.saved) {
      d.v.position.set(d.x, -0.5 + Math.sin(T * 5 + i) * 0.06, d.z);
      d.v.rotation.y = Math.sin(T * 2 + i) * 0.4;
      d.v.pose({ t: T + i, wave: 1 });
    } else {
      d.v.position.set(d.x, 0, d.z);
      d.v.rotation.y = 0;
      d.v.pose({ t: T, cheer: T - d.t < 2.5 ? 1 : 0 });
    }
    d.sos.position.set(d.x, 1.5, d.z);
    d.sos.show(T, 0, d.saved ? d.t : 1e9, 1 + Math.sin(T * 9 + i) * 0.05);
  });

  // crocodile
  const dead = S.crocDead >= 0 && T >= S.crocDead;
  S.croc.visible = !dead;
  S.croc.position.set(S.crocPos[0], 0, S.crocPos[1]);
  S.croc.rotation.y = S.crocAng;
  const near = Math.hypot(S.crocPos[0] - S.x, S.crocPos[1] - S.z) < 7;
  S.croc.pose({ t: T, jaw: near ? 0.3 + Math.abs(Math.sin(T * 8)) * 0.5 : 0.1, swim: 0.8, sink: 0.2, flash: T - S.shotT > 0.16 && T - S.shotT < 0.36 ? 0.6 : 0 });
  S.crocHp.visible = !dead && S.crocHpV < 1;
  S.crocHp.position.set(S.crocPos[0], 2.6, S.crocPos[1]);
  S.crocHp.set(S.crocHpV);

  // tower
  const ts = S.towerAt ? pop(T, S.towerT, 0.3) : 0;
  S.twr.visible = ts > 0;
  if (S.towerAt) {
    S.twr.position.set(S.towerAt[0], 0, S.towerAt[1]);
    S.twr.scale.setScalar(1.2 * ts);
    S.twr.archer.rotation.y = Math.atan2(S.crocPos[0] - S.towerAt[0], S.crocPos[1] - S.towerAt[1]);
    S.towerPad.visible = ts < 0.5;
    S.fx.flash.play(T, S.towerT - 0.05, S.towerAt[0], S.towerAt[1], { w: 2.6, h: 6, dur: 0.6 });
    S.fx.bolt.play(T, S.shotT, [S.towerAt[0], 3.6, S.towerAt[1]], S.shotTo, { dur: 0.16, len: 2.2, w: 0.09 });
    S.fx.hit.play(T, S.shotT + 0.16, S.shotTo[0], S.shotTo[1], S.shotTo[2], { size: 2.2, dur: 0.25 });
  } else if (S.padAt) S.towerPad.pulse(T);

  S.fx.puff.play(T, S.landT, S.landAt[0], S.landAt[1], { spread: 3, size: 2.6, dur: 0.5, y: 0.3 });
  S.fx.boom.play(T, S.crocDead, S.coinsAt[0], S.coinsAt[1], { spread: 2.4, size: 2.2, dur: 0.55, y: 0.8 });
  S.fx.coins.play(T, { t0: S.coinsT < 0 ? 1e9 : S.coinsT, x: S.coinsAt[0], z: S.coinsAt[1], y: 1, spread: 2.6, up: 7, ground: 0.06, collect: S.collected ? S.collectT : undefined, collectSpan: 0.4, to: [S.x, 1.1, S.z] });

  S.sprites.happy.position.set(S.x, 2.9, S.z);
  S.sprites.happy.show(T, S.happyT, S.happyT + 1.1);
  S.sprites.alert.position.set(S.x, 2.9, S.z);
  S.sprites.alert.show(T, S.alertT, S.alertT + 0.5);
  S.sprites.plus.forEach((p, i) => floatUp(p, T, S.plusT[i], S.plusAt[i][0], 3.0, S.plusAt[i][1], { rise: 1.3, dur: 0.9 }));
}

export const play = {
  show(e) {
    env = e;
    if (!root) {
      build();
      env.scene.add(root);
    } else reset();
    root.visible = true;
    draw();
  },
  hide() {
    if (root) root.visible = false;
  },
  update(dt) {
    if (!root || !root.visible) return;
    step(dt);
    draw();
  },
  pointer(type, e) {
    if (!S) return;
    if (type === 'down') {
      S.origin = [e.clientX, e.clientY];
      S.stick = [0, 0];
    } else if (type === 'move' && S.origin) {
      const dx = e.clientX - S.origin[0];
      const dy = e.clientY - S.origin[1];
      const m = Math.hypot(dx, dy);
      S.stick = m < 8 ? [0, 0] : [(dx / m) * Math.min(1, m / 40), (dy / m) * Math.min(1, m / 40)];
    } else if (type === 'up') {
      S.origin = null;
      S.stick = [0, 0];
    }
  },
  key(e, down) {
    if (S) S.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = down;
  },
  /** Test hook: advance the simulation with a fixed stick direction. */
  drive(vx, vz, seconds, dt = 1 / 60) {
    S.stick = [vx, vz];
    for (let i = 0; i < seconds / dt; i++) step(dt);
    S.stick = [0, 0];
    draw();
    return { x: S.x, z: S.z, posts: S.nPosts, lands: S.polys.length, coins: S.coins, wood: S.wood, tower: !!S.towerAt, crocHp: S.crocHpV };
  },
};
