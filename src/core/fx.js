import * as THREE from 'three';
import { bake, cyl, group, instances } from './build.js';
import { fxSprite, fxTex } from './sprites.js';
import { clamp, easeOut, hash, lerp, seg, TAU } from './util.js';

let coinProto = null;
/** Baked gold coin (flat cylinder, r=0.17). */
export function coinModel() {
  if (!coinProto) coinProto = bake(group(cyl(0.17, 0.17, 0.07, 0xf6b921, { seg: 10 }), cyl(0.11, 0.11, 0.075, 0xffdf5a, { seg: 10, outline: false })));
  return coinProto;
}

/**
 * Burst of N items that fly out of a point, bounce, lie on the ground, and can later be sucked to a collector.
 *   const b = burst(24, { proto: coinModel(), seed: 3 });  parent.add(b);
 *   b.play(t, { t0, x, z, y: 1, spread: 2.2, collect: tC, to: [x,y,z], gone: tGone });   // every frame
 * Before t0 nothing is visible. After `collect` each item flies to `to` (staggered ~0.4s) and vanishes.
 */
export function burst(n, o = {}) {
  const proto = o.proto || coinModel();
  const inst = instances(proto, n, { cast: o.cast });
  const seed = o.seed ?? 1;
  inst.play = (t, p) => {
    if (t < p.t0 || (p.gone !== undefined && t > p.gone)) {
      inst.visible = false;
      return;
    }
    inst.visible = true;
    const spread = p.spread ?? 2;
    const up = p.up ?? 5;
    for (let i = 0; i < n; i++) {
      const a = hash(i, seed) * TAU;
      const r = Math.sqrt(hash(i, seed + 1)) * spread;
      const dur = 0.45 + hash(i, seed + 2) * 0.3;
      const u = clamp((t - p.t0 - hash(i, seed + 4) * (p.stagger ?? 0.08)) / dur);
      const ground = p.ground ?? 0.05;
      let x = p.x + Math.cos(a) * r * easeOut(u);
      let z = p.z + Math.sin(a) * r * easeOut(u) * (p.flatZ ?? 1);
      let y = lerp(p.y ?? 0.8, ground, u) + Math.sin(Math.PI * u) * up * (0.4 + hash(i, seed + 3) * 0.6) * 0.3;
      let s = u <= 0 ? 0 : 1;
      let rx = u < 1 ? t * 9 + i : hash(i, seed + 6) * 0.3;
      if (u >= 1) y = ground + Math.max(0, Math.sin((t - p.t0 - dur) * 9)) * 0.12 * Math.exp(-(t - p.t0 - dur) * 4);
      if (p.collect !== undefined && t > p.collect) {
        const c = clamp((t - p.collect - hash(i, seed + 5) * (p.collectSpan ?? 0.45)) / 0.3);
        const e = c * c;
        const to = typeof p.to === 'function' ? p.to() : p.to;
        x = lerp(x, to[0], e);
        y = lerp(y, to[1], e) + Math.sin(Math.PI * c) * 0.6;
        z = lerp(z, to[2], e);
        if (c >= 1) s = 0;
      }
      inst.set(i, x, y, z, hash(i, seed + 7) * TAU + (u < 1 ? t * 6 : 0), s * (p.scale ?? 1), rx);
    }
    inst.commit();
  };
  inst.visible = false;
  return inst;
}

/**
 * Stream of N items travelling from A to B along an arc (paying a build pad, resources flying to the HUD carrier…).
 *   const s = stream(10, { proto });  parent.add(s);
 *   s.play(t, { t0, t1, from: [x,y,z], to: [x,y,z], arc: 1.2, dur: 0.35 });
 */
export function stream(n, o = {}) {
  const proto = o.proto || coinModel();
  const inst = instances(proto, n, { cast: false });
  inst.play = (t, p) => {
    const dur = p.dur ?? 0.35;
    if (t < p.t0 || t > p.t1 + dur) {
      inst.visible = false;
      return;
    }
    inst.visible = true;
    const from = typeof p.from === 'function' ? p.from() : p.from;
    const to = typeof p.to === 'function' ? p.to() : p.to;
    for (let i = 0; i < n; i++) {
      const ti = lerp(p.t0, p.t1, n === 1 ? 0 : i / (n - 1));
      const u = (t - ti) / dur;
      if (u <= 0 || u >= 1) {
        inst.set(i, 0, -100, 0, 0, 0);
        continue;
      }
      const j = (hash(i, 9) - 0.5) * (p.jitter ?? 0.3);
      inst.set(i, lerp(from[0], to[0], u) + j * Math.sin(Math.PI * u), lerp(from[1], to[1], u) + Math.sin(Math.PI * u) * (p.arc ?? 1.2), lerp(from[2], to[2], u), t * 8 + i, p.scale ?? 1, t * 10 + i);
    }
    inst.commit();
  };
  inst.visible = false;
  return inst;
}

/**
 * Vertical light pillar + ground glow used when a building pops in (white or golden).
 *   const p = pillar(0xfff2b0);  parent.add(p);  p.play(t, t0, x, z, { w: 3, h: 7, dur: 0.6 });
 */
export function pillar(color = 0xffffff) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: fxTex('beam'), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.translate(0, 0.5, 0);
  const a = new THREE.Mesh(geo, mat);
  const b = new THREE.Mesh(geo, mat);
  b.rotation.y = Math.PI / 2;
  const glow = fxSprite('glow', color);
  g.add(a, b, glow);
  a.renderOrder = b.renderOrder = 14;
  g.visible = false;
  g.play = (t, t0, x, z, o = {}) => {
    const dur = o.dur ?? 0.6;
    const u = (t - t0) / dur;
    if (u < 0 || u > 1) {
      g.visible = false;
      return;
    }
    g.visible = true;
    g.position.set(x, 0, z);
    const w = (o.w ?? 3) * (0.6 + 0.5 * easeOut(clamp(u * 3)));
    const h = (o.h ?? 7) * easeOut(clamp(u * 4));
    a.scale.set(w, h, 1);
    b.scale.set(w, h, 1);
    const al = clamp(1.2 - u * 1.2) * (o.alpha ?? 1);
    mat.opacity = al;
    glow.visible = true;
    glow.position.set(0, (o.h ?? 7) * 0.2, 0);
    glow.scale.setScalar(w * 2.2);
    glow.material.opacity = al * 0.9;
  };
  return g;
}

/**
 * Puffs of dust/smoke (soft white sprites that expand and fade).
 *   const d = dust(8, 0xffffff);  parent.add(d);  d.play(t, t0, x, z, { spread: 1.5, size: 1.4, dur: 0.7, y: 0.4 });
 */
export function dust(n = 8, color = 0xffffff) {
  const g = new THREE.Group();
  const list = [];
  for (let i = 0; i < n; i++) {
    const s = fxSprite('puff', color, { normal: true, depthTest: true });
    g.add(s);
    list.push(s);
  }
  g.play = (t, t0, x, z, o = {}) => {
    const dur = o.dur ?? 0.7;
    const u = (t - t0) / dur;
    const on = u >= 0 && u <= 1;
    g.visible = on;
    if (!on) return;
    const sp = o.spread ?? 1.4;
    for (let i = 0; i < n; i++) {
      const s = list[i];
      const a = hash(i, o.seed ?? 2) * TAU;
      const r = (0.25 + hash(i, 5) * 0.75) * sp * easeOut(u);
      s.visible = true;
      s.position.set(x + Math.cos(a) * r, (o.y ?? 0.4) + hash(i, 8) * (o.rise ?? 0.8) * u + 0.2, z + Math.sin(a) * r * 0.7);
      s.scale.setScalar((o.size ?? 1.3) * (0.5 + hash(i, 3) * 0.7) * (0.5 + u * 0.9));
      s.material.opacity = (1 - u) * (o.alpha ?? 0.95);
    }
  };
  g.visible = false;
  return g;
}

/**
 * One-shot spark / flash sprite (hits, sparkles).
 *   const s = spark(0xbfe8ff);  parent.add(s);  s.play(t, t0, x, y, z, { size: 2, dur: 0.25, spin: 3 });
 */
export function spark(color = 0xffffff, kind = 'spark') {
  const s = fxSprite(kind, color);
  s.play = (t, t0, x, y, z, o = {}) => {
    const dur = o.dur ?? 0.25;
    const u = (t - t0) / dur;
    if (u < 0 || u > 1) {
      s.visible = false;
      return false;
    }
    s.visible = true;
    s.position.set(x, y, z);
    s.scale.setScalar((o.size ?? 1.6) * (0.4 + easeOut(u) * 0.8));
    s.material.rotation = (o.spin ?? 2) * u + (o.rot ?? 0);
    s.material.opacity = 1 - u * u;
    return true;
  };
  return s;
}

/**
 * Projectile streak (arrow / bolt) between two points: a thin stretched quad facing up.
 *   const b = bolt(0xffffff);  parent.add(b);  b.play(t, t0, [x,y,z], [x,y,z], { dur: 0.18, w: 0.12, len: 2.5 });
 * Returns true while flying.
 */
export function bolt(color = 0xffffff) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(1, 1);
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 12;
  m.visible = false;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const p = new THREE.Vector3();
  m.play = (t, t0, from, to, o = {}) => {
    const dur = o.dur ?? 0.18;
    const u = (t - t0) / dur;
    if (u < 0 || u > 1) {
      m.visible = false;
      return false;
    }
    m.visible = true;
    a.set(from[0], from[1], from[2]);
    b.set(to[0], to[1], to[2]);
    const total = a.distanceTo(b);
    const len = Math.min(o.len ?? 2.5, total);
    p.lerpVectors(a, b, u);
    m.position.copy(p);
    m.lookAt(b);
    m.rotateY(Math.PI / 2);
    m.rotateX(Math.PI / 2 - 0.9);
    m.scale.set(len, o.w ?? 0.1, 1);
    mat.opacity = 0.95;
    return true;
  };
  return m;
}

/** Expanding ring on the ground (ripples, shockwaves). r.play(t, t0, x, z, {size, dur}) */
export function ring(color = 0xffffff) {
  const mat = new THREE.MeshBasicMaterial({ map: fxTex('ring'), color, transparent: true, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  m.visible = false;
  m.play = (t, t0, x, z, o = {}) => {
    const u = (t - t0) / (o.dur ?? 0.8);
    if (u < 0 || u > 1) {
      m.visible = false;
      return;
    }
    m.visible = true;
    m.position.set(x, o.y ?? 0.04, z);
    m.scale.setScalar((o.size ?? 3) * (0.3 + 0.7 * easeOut(u)));
    mat.opacity = (1 - u) * (o.alpha ?? 0.8);
  };
  return m;
}

/**
 * Floating label that rises and fades (e.g. "+100"). Pass any sprite from sprites.js.
 *   floatUp(spr, t, t0, x, y, z, { rise: 1.2, dur: 0.9 })
 */
export function floatUp(spr, t, t0, x, y, z, o = {}) {
  const dur = o.dur ?? 0.9;
  const u = (t - t0) / dur;
  if (u < 0 || u > 1) {
    spr.visible = false;
    return;
  }
  spr.visible = true;
  spr.position.set(x, y + (o.rise ?? 1.2) * easeOut(u), z);
  const k = Math.min(1, u * 6) * (o.k ?? 1);
  spr.scale.set(spr.userData.w * k, spr.userData.h * k, 1);
  spr.material.opacity = 1 - seg(u, 0.7, 1);
}

/** Health bar sprite-ish quad (billboard). hp.set(frac) ; colour 'red' for enemies, 'green' for allies. */
export function healthBar(color = 0xe6332a, w = 1.6) {
  const g = new THREE.Group();
  const mk = (c, ww, hh, z) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, depthTest: false, depthWrite: false }));
    s.scale.set(ww, hh, 1);
    s.renderOrder = 18 + z;
    return s;
  };
  const back = mk(0x1b1b1f, w + 0.1, 0.24, 0);
  const fill = mk(color, w, 0.15, 1);
  fill.center.set(0, 0.5);
  fill.position.x = -w / 2;
  g.add(back, fill);
  g.set = (f) => {
    fill.scale.x = Math.max(0.0001, w * clamp(f));
  };
  return g;
}
