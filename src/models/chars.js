import * as THREE from 'three';
import { bake, ball, box, cone, cyl, group, pivot, vcMat } from '../core/build.js';
import { hash, TAU } from '../core/util.js';

const SKIN = 0xe9b48f;

function ownMat(mesh) {
  const m = vcMat.clone();
  mesh.material = m;
  return m;
}

/**
 * Chunky biped (villager / soldier / archer). Faces local +Z. Height ≈ 1.35 (built at 1.05, scaled ×1.3 by default).
 * o: { shirt, pants, skin, beard (colour|null), hair (colour|null), hood (colour|null), cape (colour|null),
 *      hat ('helmet'|null), tool ('sword'|'axe'|'pick'|'crossbow'|'hammer'|null), scale }
 * Returned Group has parts {body, head, armL, armR, legL, legR} and
 *   .pose({ walk: phase, t, wave: 0..1, swing: 0..1 (tool swing phase 0..1), lie: bool, cheer }) – call every frame.
 *   .flash(a) – white hit flash 0..1 (needs o.own).
 */
export function biped(o = {}) {
  const shirt = o.shirt ?? 0x4f7fc4;
  const pants = o.pants ?? 0x3b3f52;
  const skin = o.skin ?? SKIN;
  const g = new THREE.Group();

  const bodyG = group(box(0.4, 0.36, 0.28, shirt, { y: 0.18 }));
  if (o.cape) bodyG.add(box(0.44, 0.5, 0.08, o.cape, { y: 0.16, z: -0.19, rx: -0.18 }));
  if (o.belt) bodyG.add(box(0.42, 0.07, 0.3, o.belt, { y: 0.06, outline: false }));
  const body = bake(bodyG);
  body.position.y = 0.26;

  const headG = group(box(0.44, 0.4, 0.4, skin, { y: 0.2 }));
  if (o.beard) {
    headG.add(box(0.46, 0.17, 0.2, o.beard, { y: 0.08, z: 0.13, outline: false }));
    headG.add(box(0.26, 0.07, 0.06, o.beard, { y: 0.19, z: 0.215, outline: false }));
  }
  headG.add(box(0.06, 0.07, 0.03, 0x2a1a14, { x: -0.1, y: 0.27, z: 0.205, outline: false, cast: false }));
  headG.add(box(0.06, 0.07, 0.03, 0x2a1a14, { x: 0.1, y: 0.27, z: 0.205, outline: false, cast: false }));
  if (o.hair) headG.add(box(0.47, 0.14, 0.43, o.hair, { y: 0.37 }));
  if (o.hood) {
    headG.add(box(0.5, 0.3, 0.46, o.hood, { y: 0.31, z: -0.03 }));
    headG.add(box(0.5, 0.42, 0.14, o.hood, { y: 0.2, z: -0.2, outline: false }));
    headG.add(cone(0.16, 0.2, o.hood, { y: 0.52, z: -0.08, rx: -0.5, seg: 6 }));
  }
  if (o.hat === 'helmet') {
    headG.add(box(0.5, 0.2, 0.46, o.hatColor ?? 0x8f97a6, { y: 0.36 }));
    headG.add(box(0.1, 0.1, 0.5, o.hatColor ?? 0x8f97a6, { y: 0.5, outline: false }));
  }
  if (o.hat === 'crown') {
    headG.add(cyl(0.2, 0.18, 0.14, 0xf6c22a, { y: 0.47, seg: 8 }));
    for (let i = 0; i < 5; i++) headG.add(cone(0.05, 0.12, 0xffd84a, { x: Math.cos((i / 5) * TAU) * 0.17, y: 0.58, z: Math.sin((i / 5) * TAU) * 0.17, seg: 4, outline: false }));
  }
  const head = bake(headG);
  head.position.y = 0.62;

  const arm = (side) => {
    const a = group(box(0.13, 0.3, 0.13, shirt, { y: -0.13 }), box(0.17, 0.16, 0.17, skin, { y: -0.34 }));
    if (side > 0 && o.tool) a.add(tool(o.tool));
    const m = bake(a);
    m.position.set(side * 0.27, 0.58, 0);
    return m;
  };
  const leg = (side) => {
    const m = bake(group(box(0.15, 0.26, 0.17, pants, { y: -0.13 }), box(0.16, 0.08, 0.22, 0x3a2a22, { y: -0.24, z: 0.03, outline: false })));
    m.position.set(side * 0.11, 0.28, 0);
    return m;
  };
  const armL = arm(-1);
  const armR = arm(1);
  const legL = leg(-1);
  const legR = leg(1);
  const inner = group(body, head, armL, armR, legL, legR);
  const outer = group(inner);
  g.add(outer);
  g.parts = { body, head, armL, armR, legL, legR, inner };
  outer.scale.setScalar(o.scale ?? 1.3);

  let mats = null;
  if (o.own) mats = [body, head, armL, armR, legL, legR].map(ownMat);

  g.pose = (p = {}) => {
    const ph = p.walk ?? 0;
    const sw = p.walk !== undefined && p.moving !== false ? Math.sin(ph * 3.8) : 0;
    legL.rotation.x = sw * 0.75;
    legR.rotation.x = -sw * 0.75;
    armL.rotation.set(-sw * 0.6, 0, 0);
    armR.rotation.set(sw * 0.6, 0, 0);
    inner.position.y = Math.abs(sw) * 0.05;
    inner.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    body.rotation.x = 0;
    const t = p.t ?? 0;
    if (p.wave) {
      // arms up, flailing (drowning / cheering)
      armL.rotation.set(0, 0, -2.5 + Math.sin(t * 11) * 0.45 * p.wave);
      armR.rotation.set(0, 0, 2.5 + Math.sin(t * 11 + 1.3) * 0.45 * p.wave);
      head.rotation.z = Math.sin(t * 5.5) * 0.08;
    }
    if (p.swing !== undefined) {
      // tool swing: raise (0..0.55) then chop (0.55..0.75) then recover
      const s = p.swing % 1;
      const a = s < 0.55 ? -2.4 * (s / 0.55) : s < 0.75 ? -2.4 + 3.3 * ((s - 0.55) / 0.2) : 0.9 * (1 - (s - 0.75) / 0.25);
      armR.rotation.set(a, 0, 0.1);
      armL.rotation.set(a * 0.5, 0, -0.1);
      body.rotation.x = Math.max(0, a + 0.4) * 0.25;
    }
    if (p.aim) {
      armR.rotation.set(-1.5, 0, 0);
      armL.rotation.set(-1.5, 0, 0);
    }
    if (p.lie) {
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.2;
    }
    if (p.cheer) {
      inner.position.y = Math.abs(Math.sin(t * 9)) * 0.22 * p.cheer;
      armL.rotation.set(0, 0, -2.6);
      armR.rotation.set(0, 0, 2.6);
    }
    if (p.carry) {
      armL.rotation.set(-1.2, 0, 0);
      armR.rotation.set(-1.2, 0, 0);
    }
  };
  g.flash = (a) => {
    if (mats) for (const m of mats) m.emissive.setScalar(a);
  };
  g.pose({});
  return g;
}

function tool(kind) {
  const g = new THREE.Group();
  g.position.set(0, -0.36, 0.06);
  if (kind === 'sword') {
    g.add(box(0.07, 0.07, 0.62, 0xdfe6ee, { z: 0.36 }));
    g.add(box(0.26, 0.07, 0.07, 0xc9952c, { z: 0.06 }));
  } else if (kind === 'axe') {
    g.add(box(0.06, 0.06, 0.6, 0x8a5a33, { z: 0.26 }));
    g.add(box(0.06, 0.26, 0.2, 0xcfd6de, { z: 0.5, y: -0.1 }));
  } else if (kind === 'pick') {
    g.add(box(0.06, 0.06, 0.6, 0x8a5a33, { z: 0.26 }));
    g.add(box(0.06, 0.5, 0.09, 0xb9c1cb, { z: 0.54 }));
  } else if (kind === 'hammer') {
    g.add(box(0.07, 0.07, 0.75, 0x8a5a33, { z: 0.32 }));
    g.add(box(0.3, 0.26, 0.26, 0x7c8494, { z: 0.72 }));
  } else if (kind === 'crossbow') {
    g.add(box(0.08, 0.08, 0.5, 0x8a5a33, { z: 0.2 }));
    g.add(box(0.6, 0.06, 0.07, 0xc9952c, { z: 0.42 }));
  }
  return g;
}

export const villager = (o = {}) => biped({ shirt: 0x5b7fa8, pants: 0x4a4038, beard: 0x8a4f2e, ...o });
export const worker = (o = {}) => biped({ shirt: 0xb98a5a, pants: 0x5a4636, hair: 0x5a3a24, skin: 0xe9b48f, ...o });
export const blueSoldier = (o = {}) => biped({ shirt: 0x3c78ee, pants: 0x2c4ea6, hood: 0x4686f4, cape: 0x346ee0, skin: 0x3b3040, tool: 'sword', ...o });
export const redSoldier = (o = {}) => biped({ shirt: 0xd9392b, pants: 0x6e2323, hood: 0xe6402f, cape: 0xb92a20, skin: 0x40302e, tool: 'sword', ...o });

/**
 * The hero: king riding a small cream horse with golden mane. Faces local +Z. ≈1.7 long, ≈1.7 tall (scaled ×1.12 by default).
 *   k.pose({ walk: dist, moving: bool, t, wade: 0..1 (sink into water) })
 * Parts: k.parts.{horse, rider, legs[4], cape, tail, head}
 */
export function king(o = {}) {
  const g = new THREE.Group();
  const HORSE = 0xecb94c;
  const SOCK = 0xfaf3e2;
  const MANE = 0xfbe08a;
  const BLUE = o.blue ?? 0x2e6ef0;
  const STEEL = 0xa9b2c4;

  const horseBody = bake(
    group(
      box(0.5, 0.42, 0.95, HORSE, { y: 0 }),
      box(0.52, 0.2, 0.5, BLUE, { y: 0.14, z: -0.02 }), // saddle cloth
      box(0.54, 0.06, 0.52, 0xf6c22a, { y: 0.03, z: -0.02, outline: false }),
    ),
  );
  horseBody.position.y = 0.62;

  const headG = group(
    box(0.26, 0.5, 0.26, HORSE, { y: 0.16, z: 0.02, rx: 0.5 }),
    box(0.28, 0.26, 0.46, HORSE, { y: 0.4, z: 0.26, rx: 0.25 }),
    box(0.25, 0.2, 0.16, SOCK, { y: 0.36, z: 0.46, rx: 0.25, outline: false }),
    box(0.1, 0.5, 0.12, MANE, { y: 0.24, z: -0.13, rx: 0.5 }),
    box(0.12, 0.14, 0.14, MANE, { y: 0.56, z: 0.1 }),
    box(0.06, 0.12, 0.06, HORSE, { x: -0.1, y: 0.6, z: 0.02, outline: false }),
    box(0.06, 0.12, 0.06, HORSE, { x: 0.1, y: 0.6, z: 0.02, outline: false }),
    box(0.05, 0.06, 0.04, 0x2a1a14, { x: -0.145, y: 0.46, z: 0.24, outline: false, cast: false }),
    box(0.05, 0.06, 0.04, 0x2a1a14, { x: 0.145, y: 0.46, z: 0.24, outline: false, cast: false }),
  );
  const head = bake(headG);
  head.position.set(0, 0.7, 0.42);

  const tail = bake(group(box(0.12, 0.46, 0.12, MANE, { y: -0.2, rx: -0.5 })));
  tail.position.set(0, 0.8, -0.5);

  const legs = [];
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const l = bake(group(box(0.13, 0.2, 0.13, HORSE, { y: -0.09 }), box(0.135, 0.24, 0.135, SOCK, { y: -0.28 }), box(0.15, 0.08, 0.16, 0x8a6a3a, { y: -0.41, outline: false })));
    l.position.set(sx * 0.17, 0.46, sz * 0.34);
    legs.push(l);
  }

  // rider
  const riderG = group(
    box(0.4, 0.4, 0.3, STEEL, { y: 0.2 }),
    box(0.42, 0.08, 0.32, 0xf6c22a, { y: 0.06, outline: false }),
    box(0.5, 0.12, 0.34, BLUE, { y: 0.38, outline: false }),
    // head
    box(0.4, 0.36, 0.36, 0xf0c49c, { y: 0.56 }),
    box(0.42, 0.2, 0.3, 0x9a6234, { y: 0.47, z: 0.06, outline: false }),
    box(0.05, 0.06, 0.03, 0x2a1a14, { x: -0.09, y: 0.62, z: 0.185, outline: false, cast: false }),
    box(0.05, 0.06, 0.03, 0x2a1a14, { x: 0.09, y: 0.62, z: 0.185, outline: false, cast: false }),
    // crown
    cyl(0.3, 0.23, 0.2, 0xf9c62b, { y: 0.83, seg: 8 }),
    cyl(0.2, 0.2, 0.02, 0xd49a18, { y: 0.935, seg: 8, outline: false, cast: false }),
    // arms
    box(0.13, 0.3, 0.14, STEEL, { x: -0.26, y: 0.22, z: 0.08, rx: -0.7 }),
    box(0.13, 0.3, 0.14, STEEL, { x: 0.26, y: 0.22, z: 0.08, rx: -0.7 }),
    box(0.15, 0.14, 0.15, 0xf0c49c, { x: -0.26, y: 0.13, z: 0.24, outline: false }),
    box(0.15, 0.14, 0.15, 0xf0c49c, { x: 0.26, y: 0.13, z: 0.24, outline: false }),
    // legs astride
    box(0.14, 0.3, 0.18, 0x23386e, { x: -0.3, y: -0.1, z: 0.02 }),
    box(0.14, 0.3, 0.18, 0x23386e, { x: 0.3, y: -0.1, z: 0.02 }),
  );
  for (let i = 0; i < 6; i++) riderG.add(cone(0.085, 0.2, 0xffd84a, { x: Math.cos((i / 6) * TAU) * 0.26, y: 1.0, z: Math.sin((i / 6) * TAU) * 0.26, seg: 4, outline: false }));
  const rider = bake(riderG);
  rider.position.set(0, 0.86, -0.08);

  const capeG = group(box(0.56, 0.3, 0.07, BLUE, { y: -0.15 }), box(0.7, 0.3, 0.07, BLUE, { y: -0.44 }), box(0.82, 0.24, 0.07, BLUE, { y: -0.7 }));
  const cape = bake(capeG);
  cape.position.set(0, 1.28, -0.26);

  const pose = group(horseBody, head, tail, ...legs, rider, cape);
  const inner = group(pose);
  inner.scale.setScalar(o.scale ?? 1.12);
  g.add(inner);
  g.parts = { horse: horseBody, head, tail, legs, rider, cape, inner };

  g.pose = (p = {}) => {
    const moving = p.moving !== false && p.walk !== undefined;
    const ph = (p.walk ?? 0) * 2.4;
    const t = p.t ?? 0;
    const amp = moving ? 1 : 0;
    legs[0].rotation.x = Math.sin(ph) * 0.8 * amp;
    legs[1].rotation.x = Math.sin(ph + 0.9) * 0.8 * amp;
    legs[2].rotation.x = Math.sin(ph + Math.PI) * 0.8 * amp;
    legs[3].rotation.x = Math.sin(ph + Math.PI + 0.9) * 0.8 * amp;
    const bob = moving ? Math.abs(Math.sin(ph)) * 0.09 : Math.sin(t * 2.2) * 0.012;
    pose.position.y = bob - (p.wade ?? 0) * 0.5;
    pose.rotation.x = moving ? Math.sin(ph) * 0.07 : 0;
    head.rotation.x = moving ? Math.sin(ph + 0.6) * 0.14 : Math.sin(t * 1.7) * 0.04;
    tail.rotation.x = (moving ? -0.5 : 0) + Math.sin(t * 7) * 0.15;
    cape.rotation.x = (moving ? 0.95 : 0.3) + Math.sin(t * 9) * (moving ? 0.14 : 0.03);
    rider.position.y = 0.86 + (moving ? Math.abs(Math.sin(ph + 0.5)) * 0.05 : 0);
    rider.rotation.x = p.lean ?? 0;
  };
  g.pose({});
  return g;
}

/**
 * Giant crocodile. Faces local +Z, ≈7.5 long. Origin at belly centre on the water line.
 *   c.pose({ t, jaw: 0..1, swim: 0..1 (tail/leg motion), flash: 0..1, sink: units below water, roll })
 */
export function crocodile() {
  const g = new THREE.Group();
  const C1 = 0x857c5c;
  const C2 = 0xa39a76;
  const C3 = 0x6b624a;
  const BELLY = 0xb7a57a;

  const bodyG = group(ball(1, C1, { sx: 1.5, sy: 0.82, sz: 2.2, y: 0.25, seg: 16 }));
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 8; i++) {
      const z = -1.6 + i * 0.46;
      const w = Math.cos((z / 2.2) * 1.25);
      const x = (r - 1.5) * 0.44 * w;
      bodyG.add(ball(0.2, C2, { x, y: 0.98 + w * 0.08 - Math.abs(r - 1.5) * 0.16 * (1.2 - w * 0.4) - 0.1, z, sx: 0.85, sy: 0.5, sz: 1.0, seg: 6, k: 0.02 }));
    }
  }
  const body = bake(bodyG);

  const upperG = group(
    ball(1, C1, { sx: 0.78, sy: 0.42, sz: 0.8, y: 0.2, z: 0.3, seg: 12 }),
    ball(1, C1, { sx: 0.56, sy: 0.27, sz: 1.25, y: 0.1, z: 1.25, seg: 12 }),
    ball(0.3, C1, { sx: 1.4, sy: 0.75, sz: 1, y: 0.14, z: 2.3, seg: 8 }),
    ball(0.24, C3, { x: -0.44, y: 0.5, z: 0.5, sz: 1.3, seg: 8 }),
    ball(0.24, C3, { x: 0.44, y: 0.5, z: 0.5, sz: 1.3, seg: 8 }),
    ball(0.13, 0xf2d23a, { x: -0.58, y: 0.48, z: 0.62, outline: false, cast: false, seg: 8 }),
    ball(0.13, 0xf2d23a, { x: 0.58, y: 0.48, z: 0.62, outline: false, cast: false, seg: 8 }),
    box(0.05, 0.2, 0.07, 0x1a1a1a, { x: -0.7, y: 0.48, z: 0.64, outline: false, cast: false }),
    box(0.05, 0.2, 0.07, 0x1a1a1a, { x: 0.7, y: 0.48, z: 0.64, outline: false, cast: false }),
    ball(0.09, C3, { x: -0.18, y: 0.32, z: 2.45, outline: false, seg: 6 }),
    ball(0.09, C3, { x: 0.18, y: 0.32, z: 2.45, outline: false, seg: 6 }),
  );
  for (let i = 0; i < 5; i++) upperG.add(ball(0.13, C2, { y: 0.36 - i * 0.02, z: 0.95 + i * 0.3, sx: 1.2, sy: 0.4, seg: 6, outline: false }));
  for (let i = 0; i < 8; i++) {
    for (const s of [-1, 1]) upperG.add(cone(0.07, 0.2, 0xf7f2e0, { x: s * (0.47 - i * 0.012), y: -0.12, z: 0.8 + i * 0.2, rx: Math.PI, seg: 4, outline: false, cast: false }));
  }
  const upper = bake(upperG);
  const upperP = pivot(0, 0.42, 1.75, upper);

  const lowerG = group(ball(1, BELLY, { sx: 0.7, sy: 0.2, sz: 0.8, y: -0.06, z: 0.35, seg: 10 }), ball(1, BELLY, { sx: 0.5, sy: 0.16, sz: 1.3, y: -0.06, z: 1.2, seg: 10 }), box(0.7, 0.04, 1.7, 0xc9565a, { y: 0.06, z: 1.2, outline: false, cast: false }));
  for (let i = 0; i < 7; i++) {
    for (const s of [-1, 1]) lowerG.add(cone(0.06, 0.16, 0xf7f2e0, { x: s * 0.4, y: 0.12, z: 0.8 + i * 0.21, seg: 4, outline: false, cast: false }));
  }
  const lower = bake(lowerG);
  const lowerP = pivot(0, 0.3, 1.75, lower);

  const tailSegs = [];
  let parent = pivot(0, 0.25, -1.75);
  const tailRoot = parent;
  for (let i = 0; i < 7; i++) {
    const k = 1 - i * 0.125;
    const sg = bake(
      group(
        ball(1, C1, { sx: 0.95 * k, sy: 0.6 * k, sz: 0.62, z: -0.4, seg: 10 }),
        ball(0.17, C2, { x: -0.2 * k, y: 0.56 * k, z: -0.3, sy: 0.6, seg: 6, k: 0.02 }),
        ball(0.17, C2, { x: 0.2 * k, y: 0.56 * k, z: -0.3, sy: 0.6, seg: 6, k: 0.02 }),
        ball(0.15, C2, { y: 0.58 * k, z: -0.62, sy: 0.9, seg: 6, k: 0.02 }),
      ),
    );
    parent.add(sg);
    tailSegs.push(parent);
    const next = pivot(0, 0, -0.72);
    parent.add(next);
    parent = next;
  }

  const legs = [];
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const big = sz < 0 ? 1.35 : 1;
    const l = bake(group(ball(0.62 * big, C3, { sx: 1.0, sy: 0.85, sz: 1.25, seg: 10 }), ball(0.36, C3, { x: sx * 0.5, y: -0.3, z: 0.45, sx: 1.2, sy: 0.6, sz: 1.3, seg: 8 })));
    const pv = pivot(sx * 1.35, 0.12, sz * 1.25 - 0.1, l);
    legs.push(pv);
  }

  const inner = group(body, upperP, lowerP, tailRoot, ...legs);
  g.add(inner);
  g.parts = { body, upper: upperP, lower: lowerP, tail: tailSegs, legs, inner };
  const mats = [];
  inner.traverse((n) => {
    if (n.isMesh && !n.userData.isOutline) mats.push(ownMat(n));
  });

  g.pose = (p = {}) => {
    const t = p.t ?? 0;
    const sw = p.swim ?? 0.4;
    const jaw = p.jaw ?? 0;
    upperP.rotation.x = -jaw * 0.6;
    lowerP.rotation.x = jaw * 0.35;
    for (let i = 0; i < tailSegs.length; i++) tailSegs[i].rotation.y = Math.sin(t * 3.2 - i * 0.7) * 0.2 * sw + (p.curl ?? 0) * 0.16;
    tailRoot.rotation.x = p.tailPitch ?? 0;
    inner.rotation.y = Math.sin(t * 3.2 + 1) * 0.05 * sw;
    legs.forEach((l, i) => {
      l.rotation.x = Math.sin(t * 3.2 + (i % 2 ? 0 : Math.PI) + (i > 1 ? 1 : 0)) * 0.3 * sw;
    });
    inner.position.y = -(p.sink ?? 0.25) + Math.sin(t * 2.1) * 0.03;
    inner.rotation.z = p.roll ?? 0;
    inner.rotation.x = p.pitch ?? 0;
    const f = p.flash ?? 0;
    for (const m of mats) m.emissive.setScalar(f);
  };
  g.pose({});
  return g;
}

/** Fluffy sheep. Faces +Z. s.pose({walk, t, moving}) */
export function sheep() {
  const g = new THREE.Group();
  const body = bake(group(ball(0.42, 0xf4f1ea, { sx: 1, sy: 0.85, sz: 1.25, y: 0.48, seg: 10 }), ball(0.2, 0xf4f1ea, { y: 0.72, z: -0.4, seg: 8, outline: false })));
  const head = bake(group(box(0.26, 0.26, 0.3, 0x3a3038, { y: 0, z: 0.1 }), box(0.3, 0.14, 0.2, 0xf4f1ea, { y: 0.14, z: 0.0, outline: false })));
  head.position.set(0, 0.56, 0.5);
  const legs = [];
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const l = bake(group(box(0.1, 0.26, 0.1, 0x3a3038, { y: -0.12 })));
    l.position.set(sx * 0.2, 0.25, sz * 0.26);
    legs.push(l);
  }
  const inner = group(body, head, ...legs);
  const outer = group(inner);
  outer.scale.setScalar(1.3);
  g.add(outer);
  g.parts = { body, head, legs, inner };
  g.pose = (p = {}) => {
    const moving = p.moving !== false && p.walk !== undefined;
    const ph = (p.walk ?? 0) * 4;
    legs.forEach((l, i) => {
      l.rotation.x = moving ? Math.sin(ph + (i % 3 ? Math.PI : 0)) * 0.6 : 0;
    });
    inner.position.y = moving ? Math.abs(Math.sin(ph)) * 0.05 : 0;
    head.rotation.x = p.graze ? 0.6 + Math.sin((p.t ?? 0) * 3) * 0.1 : 0;
  };
  return g;
}

/** Static baked biped in a neutral/run pose for big instanced crowds (2 draw calls for the whole crowd). */
export function crowdProto(make, walkPhase = 0.3) {
  const b = make();
  b.pose({ walk: walkPhase });
  b.updateMatrixWorld(true);
  return bake(b);
}

export { hash };
