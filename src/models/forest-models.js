// Props, creatures and sprites of the dark forest world (46.5 – 90.5 s).
import * as THREE from 'three';
import { bake, ball, box, cone, cyl, decal, group, pyramid, rock, roof } from '../core/build.js';
import { canvasTex, padTex } from '../core/sprites.js';
import { clamp, hash, lerp, rng, TAU } from '../core/util.js';
import { biped, sheep } from './chars.js';

const WOOD = 0xa9683a;
const WOOD_D = 0x6e4526;
const WOOD_L = 0xc98a52;
const STONE = 0x8f97ab;
const STONE_D = 0x636b80;
const ROOF = 0x1f55e0;
const ROOF_L = 0x3a78f2;
const CREAM = 0xe6dcc6;

/** Unit-height hexagonal stone pillar (origin at the base, flat-to-flat ≈ 1.3). Instance it and scale Y. */
export function hexPillar() {
  const g = group(cyl(0.7, 0.72, 0.9, 0x7f8ba6, { y: 0.45, seg: 6, outline: false }), cyl(0.62, 0.7, 0.1, 0xa3aec8, { y: 0.95, seg: 6, outline: false }));
  return bake(g, { flat: true, outline: false });
}

/** Stone chunk for the crumbling wall / tower hits. */
export function stoneChunk(seed = 1) {
  return bake(group(rock(0.3, 0x8e99b3, { seed, jitter: 0.5, outline: false })), { flat: true, outline: false });
}

export function pine(h = 4, seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  g.add(cyl(0.09, 0.13, h * 0.3, 0x3a2c2a, { y: h * 0.15, seg: 6, outline: false }));
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const rad = h * 0.27 * (1 - k * 0.45);
    const hh = h * 0.42;
    g.add(cone(rad, hh, i % 2 ? 0x0f5550 : 0x0a4747, { y: h * 0.22 + hh / 2 + k * h * 0.56, seg: 7, outline: false, ry: r() * 3 }));
    const a = r() * TAU;
    g.add(rock(rad * 0.42, 0x3f8a52, { x: Math.cos(a) * rad * 0.5, y: h * 0.3 + k * h * 0.56 + hh * 0.2, z: Math.sin(a) * rad * 0.5, squash: 1.5, seed: seed + i, outline: false }));
  }
  return bake(g, { flat: true, outline: false });
}

/** Leafy bush. kind: 'berry' (red berries) | 'plain' | 'flower' (white) | 'orange'. */
export function bush(kind = 'berry', size = 0.7, seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  g.add(rock(size, 0x2d6b34, { y: size * 0.7, detail: 1, jitter: 0.25, seed, outline: false }));
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU;
    const e = 0.15 + r() * 1.25;
    const x = Math.cos(a) * Math.sin(e) * size;
    const z = Math.sin(a) * Math.sin(e) * size;
    const y = size * 0.75 + Math.cos(e) * size * 0.95;
    g.add(rock(size * 0.3, i % 3 ? 0x5fae45 : 0x86cc5a, { x, y, z, squash: 0.45, seed: seed + i, rx: Math.sin(a) * e * 0.6, rz: -Math.cos(a) * e * 0.6, outline: false }));
  }
  const dots = kind === 'plain' ? 0 : 9;
  const col = kind === 'berry' ? 0xd0202a : kind === 'orange' ? 0xf0a030 : 0xf3f6ff;
  for (let i = 0; i < dots; i++) {
    const a = r() * TAU;
    const e = 0.2 + r() * 1.1;
    g.add(ball(size * (kind === 'berry' ? 0.14 : 0.11), col, { x: Math.cos(a) * Math.sin(e) * size * 1.05, y: size * 0.78 + Math.cos(e) * size * 1.05, z: Math.sin(a) * Math.sin(e) * size * 1.05, seg: 6, outline: false }));
  }
  return bake(g, { flat: true, outline: false });
}

export function grassTuft(seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU;
    const d = r() * 0.4;
    g.add(cone(0.05, 0.5 + r() * 0.4, i % 2 ? 0x2e8a48 : 0x1f6e44, { x: Math.cos(a) * d, y: 0.25, z: Math.sin(a) * d * 0.7, rx: (r() - 0.5) * 0.9, rz: (r() - 0.5) * 0.9, seg: 3, outline: false, cast: false }));
  }
  return bake(g, { flat: true, outline: false });
}

/** Standing torch with a glowing flame sprite (returns Group; .tick(t) flickers). */
export function torch() {
  const g = new THREE.Group();
  g.add(bake(group(cyl(0.06, 0.07, 1.5, WOOD_D, { y: 0.75, seg: 6 }), cyl(0.05, 0.05, 0.7, WOOD_D, { x: -0.2, y: 0.3, rz: -0.6, seg: 5, outline: false }), cyl(0.26, 0.14, 0.24, 0x8a8fa8, { y: 1.55, seg: 8 }), cone(0.13, 0.34, 0xff5a1e, { y: 1.8, seg: 6, outline: false }), cone(0.07, 0.24, 0xffe14a, { y: 1.78, seg: 6, outline: false }))));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }));
  glow.position.y = 1.85;
  glow.scale.setScalar(1.5);
  g.add(glow);
  g.tick = (t) => {
    glow.scale.setScalar(1.45 + Math.sin(t * 13) * 0.12 + Math.sin(t * 7.3) * 0.08);
  };
  return g;
}

function glowTex() {
  return canvasTex('forest-glow', 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,0.5)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });
}

/**
 * The big gold deposit of the snake den: boulders around (0,0), radius ≈ 6.5. Returns baked mesh.
 * spots: [[x, z, r, colourIndex], ...] override.
 */
export function goldPile(spots, seed = 3) {
  const cols = [0xe58a17, 0xf5a21c, 0xffc233, 0xd97a12, 0x5d5a66];
  const g = new THREE.Group();
  spots.forEach(([x, z, r, c = 0, y = 0], i) => {
    g.add(rock(r, cols[c], { x, y: y + r * 0.55, z, seed: seed + i * 3, jitter: 0.38, squash: 0.95, ry: hash(i, seed) * 6, outline: false }));
  });
  return bake(g, { flat: true, outline: false });
}

/** Soft round ground patch (sand under buildings, paving under the gold). */
export function groundPatch(r, color = '#c9b49a', key = 'sand') {
  const tex = canvasTex(`fpatch|${color}`, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64);
    gr.addColorStop(0, color);
    gr.addColorStop(0.72, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.globalAlpha = 0.999;
    g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = 'destination-in';
    const a = g.createRadialGradient(64, 64, 30, 64, 64, 64);
    a.addColorStop(0, 'rgba(0,0,0,1)');
    a.addColorStop(0.75, 'rgba(0,0,0,0.95)');
    a.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
  });
  const m = decal(tex, r * 2, r * 2, { y: 0.035, order: 1 });
  m.userData.key = key;
  return m;
}

/** Green selection ring under the hero. */
export function heroRing(r = 0.92) {
  const tex = canvasTex('hero-ring', 128, 128, (g) => {
    g.fillStyle = 'rgba(20,150,60,0.35)';
    g.beginPath();
    g.arc(64, 64, 54, 0, TAU);
    g.fill();
    g.lineWidth = 9;
    g.strokeStyle = '#27d044';
    g.beginPath();
    g.arc(64, 64, 54, 0, TAU);
    g.stroke();
  });
  return decal(tex, r * 2, r * 2, { y: 0.05, order: 3 });
}

/** Cottage: cream timber-framed walls, blue plank roof with a wooden ridge beam and a little lantern dormer. Door faces +Z. */
export function cottage(o = {}) {
  const w = 2.3;
  const d = 1.9;
  const h = 0.95;
  const g = new THREE.Group();
  g.add(box(w, h, d, CREAM, { y: h / 2 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.14, h, 0.14, WOOD_D, { x: (sx * w) / 2, y: h / 2, z: (sz * d) / 2, outline: false }));
  g.add(box(w + 0.06, 0.14, d + 0.06, 0x7c7468, { y: 0.07, outline: false }));
  g.add(box(0.08, 0.62, 0.42, WOOD_D, { x: -w / 2 - 0.02, y: 0.31, z: 0.1 }));
  g.add(box(0.3, 0.3, 0.06, 0x394a66, { x: -0.6, y: 0.55, z: d / 2 + 0.02 }));
  g.add(roof(d + 0.7, 1.05, w + 0.5, o.roof ?? ROOF, { y: h - 0.02, ry: Math.PI / 2 }));
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) g.add(box(0.03, 0.03, 1.5, ROOF_L, { x: -w / 2 + 0.1 + i * (w / 4.4), y: h + 0.56, z: s * 0.62, rx: s * 0.72, outline: false, cast: false }));
  }
  g.add(box(w + 0.8, 0.16, 0.2, WOOD_L, { y: h + 1.06 }));
  g.add(box(0.4, 0.5, 0.4, CREAM, { x: 0.5, y: h + 0.75, z: 0.55 }));
  g.add(box(0.5, 0.2, 0.5, ROOF, { x: 0.5, y: h + 1.05, z: 0.55 }));
  g.add(box(0.26, 0.04, 0.26, 0xffe45a, { x: 0.5, y: h + 1.16, z: 0.55, outline: false }));
  if (o.chimney) {
    g.add(box(0.5, 1.9, 0.5, 0x4f5568, { x: -0.7, y: h + 0.9, z: -0.4 }));
    g.add(box(0.36, 0.1, 0.36, 0xff7a1e, { x: -0.7, y: h + 1.86, z: -0.4, outline: false }));
  }
  return bake(g);
}

function swordsEmblem() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const sw = group(box(0.16, 0.72, 0.05, 0xf4f6fa, { y: 0.2, outline: false }), box(0.4, 0.1, 0.06, 0xf4d030, { y: -0.2, outline: false }), box(0.1, 0.26, 0.06, 0xf4d030, { y: -0.36, outline: false }));
    sw.rotation.z = s * 0.78;
    g.add(sw);
  }
  return g;
}

/** Barracks: stone ground floor, blue shingle roof, a front gable under a timber gate frame carrying crossed swords. Front faces +Z. */
export function barracks() {
  const g = new THREE.Group();
  const w = 3.5;
  const d = 2.5;
  const h = 1.15;
  g.add(box(w, h, d, 0x8a90a2, { y: h / 2 }));
  g.add(box(w + 0.12, 0.22, d + 0.12, 0x5d6375, { y: 0.11, outline: false }));
  g.add(box(0.56, 0.74, 0.1, 0x343947, { x: -0.5, y: 0.37, z: d / 2 + 0.02 }));
  for (const x of [0.45, 1.15]) g.add(box(0.36, 0.34, 0.08, 0x2a3040, { x, y: 0.66, z: d / 2 + 0.02 }));
  for (const sx of [-1, 1]) g.add(box(0.2, h, 0.2, WOOD_D, { x: (sx * w) / 2, y: h / 2, z: d / 2, outline: false }));
  g.add(roof(d + 0.7, 1.05, w + 0.5, ROOF, { y: h - 0.02, ry: Math.PI / 2 }));
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 8; i++) {
      g.add(box(0.42, 0.05, 0.4, (i + r) % 2 ? ROOF_L : 0x2b62e8, { x: -w / 2 + 0.0 + (i + (r % 2) * 0.5) * 0.48, y: h + 0.2 + (2 - r) * 0.26, z: 1.36 - (2 - r) * 0.4, rx: 0.6, outline: false, cast: false }));
    }
  }
  // front gable with the sign
  g.add(box(1.7, 1.25, 1.3, 0x2456d8, { x: -0.5, y: h + 0.75, z: 0.55 }));
  g.add(box(1.9, 0.14, 1.5, ROOF_L, { x: -0.5, y: h + 1.42, z: 0.55 }));
  g.add(box(0.2, 2.5, 0.2, WOOD, { x: -1.5, y: h + 1.2, z: 1.25 }));
  g.add(box(0.2, 2.5, 0.2, WOOD, { x: 0.5, y: h + 1.2, z: 1.25 }));
  g.add(box(2.7, 0.24, 0.34, WOOD_L, { x: -0.5, y: h + 2.5, z: 1.25 }));
  g.add(box(2.2, 0.16, 0.24, WOOD, { x: -0.5, y: h + 2.08, z: 1.25 }));
  const e = swordsEmblem();
  e.position.set(-0.5, h + 1.3, 1.28);
  e.scale.setScalar(2.0);
  g.add(e);
  g.add(box(0.3, 0.9, 1.2, 0xe9e2d2, { x: w / 2 + 0.3, y: h + 0.2, z: 0.2, rz: -0.5 }));
  return bake(g);
}

/** Town hall on stilts: tall cream house, blue roofs, crown shield, stairs and crates. Front faces +Z. */
export function stiltHall() {
  const g = new THREE.Group();
  for (const [x, z] of [
    [-1.2, -0.9],
    [1.2, -0.9],
    [-1.2, 0.9],
    [1.2, 0.9],
    [0, 0.9],
  ]) {
    g.add(cyl(0.1, 0.11, 1.3, WOOD_D, { x, y: 0.65, z, seg: 6 }));
  }
  g.add(box(2.9, 0.16, 2.3, WOOD, { y: 1.3 }));
  g.add(box(2.2, 1.9, 1.7, 0xe9e4d8, { y: 2.3, z: -0.1 }));
  g.add(box(0.14, 1.9, 0.14, ROOF, { x: -1.1, y: 2.3, z: 0.75, outline: false }));
  g.add(box(0.14, 1.9, 0.14, ROOF, { x: 1.1, y: 2.3, z: 0.75, outline: false }));
  g.add(box(0.4, 0.4, 0.06, 0x394a66, { x: -0.6, y: 2.3, z: 0.77 }));
  g.add(roof(2.4, 1.2, 2.7, ROOF, { y: 3.22, ry: Math.PI / 2, z: -0.1 }));
  g.add(box(3.0, 0.16, 0.2, WOOD_L, { y: 4.42, z: -0.1 }));
  // crown shield
  g.add(box(0.46, 0.4, 0.08, 0xf2d24a, { x: 0.45, y: 2.75, z: 0.78 }));
  for (const dx of [-0.17, 0, 0.17]) g.add(box(0.1, 0.14, 0.08, 0xf2d24a, { x: 0.45 + dx, y: 3.0, z: 0.78, outline: false }));
  // lean-to roofs
  g.add(box(1.3, 0.1, 1.1, ROOF, { x: 0.5, y: 1.95, z: 1.25, rx: 0.5 }));
  g.add(box(1.4, 0.1, 0.24, WOOD_L, { x: 0.5, y: 2.22, z: 0.8, outline: false }));
  g.add(box(1.1, 0.1, 1.2, ROOF, { x: -1.5, y: 1.75, z: 0.6, rz: 0.35 }));
  // stairs + crates
  for (let i = 0; i < 5; i++) g.add(box(0.7, 0.1, 0.26, WOOD_D, { x: -1.6, y: 0.2 + i * 0.24, z: 1.9 - i * 0.26 }));
  g.add(box(0.6, 0.6, 0.6, WOOD_D, { x: -2.2, y: 0.3, z: 0.4 }));
  g.add(box(0.5, 0.5, 0.5, WOOD, { x: -2.3, y: 0.85, z: 0.3 }));
  g.add(box(0.55, 0.55, 0.55, WOOD_D, { x: -2.0, y: 0.28, z: -0.4 }));
  return bake(g);
}

/** Sheep pen: low stone-block fence (w × d), wooden posts, water trough and an open blue-roofed shed at −X. */
export function sheepPen() {
  const g = new THREE.Group();
  const w = 5.2;
  const d = 3.3;
  const blk = (x, z, ry) => g.add(box(0.62, 0.42, 0.34, (Math.round(x * 3 + z * 5) & 1) ? STONE : STONE_D, { x, y: 0.21, z, ry, k: 0.02 }));
  for (let i = 0; i < 8; i++) {
    const x = -w / 2 + 0.35 + i * 0.64;
    if (i > 2) blk(x, -d / 2, 0);
    blk(x, d / 2, 0);
  }
  for (let i = 0; i < 5; i++) {
    const z = -d / 2 + 0.33 + i * 0.64;
    blk(w / 2, z, Math.PI / 2);
    if (i > 2) blk(-w / 2, z, Math.PI / 2);
  }
  for (const [x, z] of [
    [w / 2, -d / 2],
    [0.2, -d / 2],
    [w / 2, d / 2],
  ]) {
    g.add(cyl(0.16, 0.17, 0.75, WOOD, { x, y: 0.37, z, seg: 8 }));
  }
  g.add(box(2.2, 0.3, 0.7, 0x6c7488, { x: 1.2, y: 0.15, z: d / 2 - 0.55 }));
  g.add(box(1.96, 0.06, 0.5, 0x7fb4d8, { x: 1.2, y: 0.3, z: d / 2 - 0.55, outline: false }));
  // shed
  for (const [x, z] of [
    [-2.5, -1.25],
    [-1.0, -1.25],
    [-2.5, 1.25],
    [-1.0, 1.25],
  ]) {
    g.add(cyl(0.1, 0.1, 1.3, WOOD_D, { x, y: 0.65, z, seg: 6 }));
  }
  g.add(box(1.7, 0.8, 0.2, STONE_D, { x: -1.75, y: 0.4, z: -1.3 }));
  g.add(roof(2.1, 0.8, 3.1, ROOF, { x: -1.75, y: 1.25 }));
  g.add(box(0.2, 0.16, 3.3, WOOD_L, { x: -1.75, y: 2.07 }));
  return bake(g);
}

/** Small utility buildings that pop in during the final zoom-out. kind: 'forge' | 'mill' | 'dock'. */
export function outBuilding(kind) {
  const g = new THREE.Group();
  if (kind === 'forge') {
    g.add(box(2.6, 0.9, 2.0, 0x4f5568, { y: 0.45 }));
    g.add(roof(2.5, 0.9, 2.9, ROOF, { y: 0.9, ry: Math.PI / 2 }));
    g.add(cyl(0.42, 0.55, 3.0, 0x565c70, { x: -0.5, y: 1.5, z: -0.5, seg: 8 }));
    g.add(box(0.7, 0.8, 0.3, 0xff8a22, { x: 0.3, y: 0.5, z: 1.0, outline: false }));
  } else if (kind === 'mill') {
    g.add(box(1.9, 1.2, 1.7, CREAM, { y: 0.6 }));
    g.add(roof(2.3, 1.0, 2.3, ROOF, { y: 1.2, ry: Math.PI / 2 }));
    g.add(box(0.14, 2.6, 0.14, WOOD, { x: 0.9, y: 1.9, z: 0.9, rz: 0.5 }));
    g.add(box(0.14, 2.6, 0.14, WOOD, { x: 0.9, y: 1.9, z: 0.9, rz: -1.07 }));
  } else {
    g.add(box(2.2, 0.14, 1.6, WOOD_L, { y: 0.5 }));
    for (const [x, z] of [
      [-1, -0.7],
      [1, -0.7],
      [-1, 0.7],
      [1, 0.7],
    ]) {
      g.add(cyl(0.08, 0.08, 0.6, WOOD_D, { x, y: 0.3, z, seg: 5 }));
    }
  }
  return bake(g);
}

/** Sprite with an icon and a text, e.g. meat + "+10" (green). kind: 'meat' | 'coin'. size = world height. */
export function gainLabel(kind, text = '+10', size = 0.62) {
  const tex = canvasTex(`gain|${kind}|${text}`, 256, 96, (g) => {
    if (kind === 'coin') {
      g.fillStyle = '#7a4a08';
      g.beginPath();
      g.arc(46, 50, 34, 0, TAU);
      g.fill();
      g.fillStyle = '#f5b81f';
      g.beginPath();
      g.arc(46, 47, 32, 0, TAU);
      g.fill();
      g.fillStyle = '#ffdc55';
      g.beginPath();
      g.arc(46, 47, 23, 0, TAU);
      g.fill();
      g.fillStyle = '#a8640a';
      g.beginPath();
      g.moveTo(31, 58);
      g.lineTo(29, 37);
      g.lineTo(39, 46);
      g.lineTo(46, 33);
      g.lineTo(53, 46);
      g.lineTo(63, 37);
      g.lineTo(61, 58);
      g.closePath();
      g.fill();
    } else {
      g.save();
      g.translate(46, 48);
      g.rotate(-0.35);
      g.fillStyle = '#7a2a22';
      g.beginPath();
      g.ellipse(0, 0, 40, 30, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f6c9c0';
      g.beginPath();
      g.ellipse(0, 0, 36, 26, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#e0605a';
      g.beginPath();
      g.ellipse(0, 0, 28, 19, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f6dcd4';
      g.beginPath();
      g.arc(6, -3, 6, 0, TAU);
      g.fill();
      g.restore();
    }
    g.font = '900 60px "Arial Black",Arial,sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = '#0c3d14';
    g.strokeText(text, 92, 52);
    g.fillStyle = '#3ee04a';
    g.fillText(text, 92, 50);
  });
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true });
  const s = new THREE.Sprite(mat);
  s.userData.w = (size * 256) / 96;
  s.userData.h = size;
  s.scale.set(s.userData.w, size, 1);
  s.renderOrder = 21;
  s.visible = false;
  return s;
}

/** Golden padlock badge floating over a locked region. */
export function padlock(size = 5) {
  const tex = canvasTex('padlock', 160, 160, (g) => {
    g.fillStyle = 'rgba(30,22,8,0.85)';
    g.beginPath();
    g.arc(80, 80, 70, 0, TAU);
    g.fill();
    g.lineWidth = 9;
    g.strokeStyle = '#c99a2e';
    g.beginPath();
    g.arc(80, 80, 70, 0, TAU);
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = '#ffe9a0';
    g.beginPath();
    g.arc(80, 80, 62, 0, TAU);
    g.stroke();
    g.lineWidth = 12;
    g.strokeStyle = '#e8b93a';
    g.beginPath();
    g.arc(80, 62, 22, Math.PI, 0);
    g.lineTo(102, 80);
    g.moveTo(58, 62);
    g.lineTo(58, 80);
    g.stroke();
    g.fillStyle = '#f2c84a';
    g.fillRect(46, 76, 68, 50);
    g.fillStyle = '#b07d18';
    g.fillRect(46, 116, 68, 10);
    g.fillStyle = '#5a3c08';
    g.beginPath();
    g.arc(80, 96, 8, 0, TAU);
    g.fill();
    g.fillRect(76, 98, 8, 16);
    // chain
    g.strokeStyle = '#d9aa3c';
    g.lineWidth = 5;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.ellipse(26 + i * 18, 132 - Math.sin((i / 6) * Math.PI) * -6, 9, 6, i % 2 ? 0.5 : -0.5, 0, TAU);
      g.stroke();
    }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1);
  s.userData.w = size;
  s.userData.h = size;
  s.renderOrder = 19;
  return s;
}

/** Cartoon flame sprite (red → orange → yellow tongues), anchored at its base. */
export function flameSprite(w = 6, h = 8) {
  const tex = canvasTex('flame', 192, 256, (g) => {
    const tongue = (cx, base, ww, hh, col, lean) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(cx - ww, base);
      g.bezierCurveTo(cx - ww * 1.3, base - hh * 0.5, cx - ww * 0.2 + lean, base - hh * 0.6, cx + lean, base - hh);
      g.bezierCurveTo(cx + ww * 0.5 + lean, base - hh * 0.55, cx + ww * 1.4, base - hh * 0.45, cx + ww, base);
      g.closePath();
      g.fill();
    };
    tongue(60, 256, 52, 200, '#e8240e', -14);
    tongue(132, 256, 54, 246, '#e8240e', 10);
    tongue(96, 256, 60, 170, '#f0320f', 0);
    tongue(64, 256, 30, 140, '#ff8a14', -8);
    tongue(130, 256, 32, 186, '#ff8a14', 8);
    tongue(98, 256, 30, 120, '#ffd21e', 2);
    tongue(134, 256, 14, 120, '#ffe84a', 6);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, depthWrite: false, transparent: true }));
  s.center.set(0.5, 0);
  s.userData.w = w;
  s.userData.h = h;
  s.scale.set(w, h, 1);
  s.renderOrder = 4;
  s.visible = false;
  return s;
}

/** Slash / hit flash: jagged blue-white star. */
export function slashSprite(color = 0xbfe6ff) {
  const tex = canvasTex('slash', 128, 128, (g) => {
    g.translate(64, 64);
    const r = rng(5);
    g.fillStyle = '#fff';
    g.beginPath();
    const n = 11;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU;
      const rr = i % 2 ? 14 + r() * 8 : 34 + r() * 28;
      g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  s.renderOrder = 16;
  s.visible = false;
  s.play = (t, t0, x, y, z, o = {}) => {
    const u = (t - t0) / (o.dur ?? 0.22);
    if (u < 0 || u > 1) {
      s.visible = false;
      return;
    }
    s.visible = true;
    s.position.set(x, y, z);
    s.scale.setScalar((o.size ?? 2) * (0.5 + u * 0.7));
    s.material.rotation = (o.rot ?? 0) + u * 0.6;
    s.material.opacity = 1 - u * u;
  };
  return s;
}

const SNAKE_N = 84;
const SNAKE_M = 12;

function scaleTex() {
  const tex = canvasTex('snake-scales', 128, 128, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(40,40,60,0.55)';
    g.lineWidth = 3;
    for (let r = -1; r < 5; r++) {
      for (let c = -1; c < 5; c++) {
        const x = c * 32 + (r % 2 ? 16 : 0);
        const y = r * 32;
        g.beginPath();
        g.arc(x + 16, y, 17, 0.1, Math.PI - 0.1);
        g.stroke();
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Giant cobra as a dynamic tube. Call s.shape(spineFn, o) every frame:
 *   spineFn(u) → [x, y, z] for u in 0 (tail tip) .. 1 (nose);
 *   o: { roll(u) → radians (π = belly up), pale: 0..1, flash: 0..1, glow: 0..1 (red hood marks), jaw: 0..1 }
 * Body radius ≈ 1 (o.r), length is whatever the spine spans.
 */
export function snake(o = {}) {
  const R = o.r ?? 1;
  const g = new THREE.Group();
  const N = SNAKE_N;
  const M = SNAKE_M;
  const pos = new Float32Array((N + 1) * (M + 1) * 3);
  const nor = new Float32Array((N + 1) * (M + 1) * 3);
  const col = new Float32Array((N + 1) * (M + 1) * 3);
  const uv = new Float32Array((N + 1) * (M + 1) * 2);
  const idx = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j;
      const b = a + M + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= M; j++) {
      const k = (i * (M + 1) + j) * 2;
      uv[k] = (j / M) * 5;
      uv[k + 1] = (i / N) * 34;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: scaleTex() });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  g.add(mesh);

  // width / height profile along u (0 tail .. 1 nose)
  const prof = (u) => {
    const tail = Math.min(1, u / 0.22);
    let w = R * (0.25 + 0.75 * Math.sqrt(tail));
    let h = w;
    const hood = Math.exp(-(((u - 0.925) / 0.035) ** 2));
    w *= 1 + hood * 0.95;
    h *= 1 - hood * 0.42;
    if (u > 0.955) {
      const k = (u - 0.955) / 0.045;
      const head = Math.sqrt(Math.max(0, 1 - k * k * k));
      w *= 0.82 * head + 0.02;
      h *= 0.72 * head + 0.02;
    }
    return [w, h];
  };

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x15151a });
  const eyes = [new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), eyeMat), new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), eyeMat)];
  g.add(eyes[0], eyes[1]);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff4a1a, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const markShape = new THREE.Shape();
  markShape.moveTo(-0.55, 0.28);
  markShape.quadraticCurveTo(0.1, 0.2, 0.55, -0.3);
  markShape.quadraticCurveTo(-0.2, -0.22, -0.55, 0.28);
  const markGeo = new THREE.ShapeGeometry(markShape);
  const marks = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Group();
    const a = new THREE.Mesh(markGeo, glowMat);
    const b = new THREE.Mesh(markGeo, coreMat);
    a.scale.set(1.25, 1.4, 1);
    b.scale.set(0.8, 0.7, 1);
    b.position.z = 0.02;
    a.renderOrder = 6;
    b.renderOrder = 7;
    m.add(a, b);
    m.userData.side = s;
    g.add(m);
    marks.push(m);
  }
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.1), new THREE.MeshBasicMaterial({ color: 0xc23a4a }));
  g.add(tongue);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8a2238 }));
  g.add(mouth);

  const P = new THREE.Vector3();
  const Q = new THREE.Vector3();
  const T = new THREE.Vector3();
  const S = new THREE.Vector3();
  const U = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const V = new THREE.Vector3();
  const mtx = new THREE.Matrix4();
  const cTop = new THREE.Color();
  const cBelly = new THREE.Color();
  const cA = new THREE.Color(0x565866);
  const cB = new THREE.Color(0xc9b98f);
  const cPaleTop = new THREE.Color(0xb9ad92);
  const cPaleBelly = new THREE.Color(0xeee3c4);

  g.shape = (spine, p = {}) => {
    const pale = p.pale ?? 0;
    cTop.copy(cA).lerp(cPaleTop, pale);
    cBelly.copy(cB).lerp(cPaleBelly, pale);
    const pts = [];
    for (let i = 0; i <= N; i++) pts.push(spine(i / N));
    S.set(0, 0, 0);
    for (let i = 0; i <= N; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(N, i + 1)];
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (i === 0 || S.lengthSq() < 1e-6) {
        S.crossVectors(T, UP);
        if (S.lengthSq() < 1e-4) S.set(1, 0, 0);
        S.normalize();
      } else {
        // keep the frame level when the body is near horizontal, parallel-transport when it rears up
        V.crossVectors(T, UP);
        const lev = V.length();
        S.addScaledVector(T, -S.dot(T)).normalize();
        if (lev > 0.35) {
          V.normalize();
          if (V.dot(S) < 0) V.negate();
          S.lerp(V, Math.min(1, (lev - 0.35) * 0.6)).normalize();
        }
      }
      U.crossVectors(S, T).normalize();
      const u = i / N;
      const [w, h] = prof(u);
      const roll = p.roll ? p.roll(u) : 0;
      P.set(pts[i][0], pts[i][1], pts[i][2]);
      for (let j = 0; j <= M; j++) {
        const ang = (j / M) * TAU;
        const ca = Math.cos(ang + roll);
        const sa = Math.sin(ang + roll);
        const k = (i * (M + 1) + j) * 3;
        pos[k] = P.x + S.x * ca * w + U.x * sa * h;
        pos[k + 1] = P.y + S.y * ca * w + U.y * sa * h;
        pos[k + 2] = P.z + S.z * ca * w + U.z * sa * h;
        nor[k] = S.x * ca * h + U.x * sa * w;
        nor[k + 1] = S.y * ca * h + U.y * sa * w;
        nor[k + 2] = S.z * ca * h + U.z * sa * w;
        const belly = clamp((-Math.sin(ang) - 0.45) * 5);
        col[k] = lerp(cTop.r, cBelly.r, belly);
        col[k + 1] = lerp(cTop.g, cBelly.g, belly);
        col[k + 2] = lerp(cTop.b, cBelly.b, belly);
      }
      if (i === N - 3) {
        const [we, he] = prof(u);
        eyes[0].position.copy(P).addScaledVector(S, we * 0.86).addScaledVector(U, he * 0.35);
        eyes[1].position.copy(P).addScaledVector(S, -we * 0.86).addScaledVector(U, he * 0.35);
      }
      if (i === N - 7) {
        mtx.makeBasis(S, T, U);
        for (const m of marks) {
          m.position.copy(P).addScaledVector(U, h + 0.03).addScaledVector(S, m.userData.side * w * 0.45);
          m.quaternion.setFromRotationMatrix(mtx);
          m.scale.set(m.userData.side * 1.35, 1.35, 1);
        }
      }
      if (i === N) {
        mtx.makeBasis(S, U, T);
        tongue.position.copy(P).addScaledVector(T, 0.3).addScaledVector(U, -0.1);
        tongue.quaternion.setFromRotationMatrix(mtx);
        Q.copy(P).addScaledVector(T, -0.45);
        mouth.position.copy(Q);
        mouth.quaternion.copy(tongue.quaternion);
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    mat.emissive.setScalar((p.flash ?? 0) * 0.85);
    const gl = p.glow ?? 0;
    for (const m of marks) m.visible = gl > 0.02;
    glowMat.opacity = gl;
    coreMat.opacity = gl;
    tongue.visible = (p.tongue ?? 0) > 0.05;
    tongue.scale.z = p.tongue ?? 0;
    const jaw = p.jaw ?? 0;
    mouth.visible = jaw > 0.05;
    mouth.scale.set(jaw * 1.1, jaw * 0.9, jaw * 1.2);
    eyes[0].visible = eyes[1].visible = pale < 0.5;
  };
  return g;
}

/** Build pad as in the forest world: white corner marks on the bare ground, turns solid blue once paid. p.state('idle'|'blue') */
export function sitePad(kind, cost, size = 2.4, currency = 'coin') {
  const g = new THREE.Group();
  const idle = decal(padTex(kind, cost, 'rgba(0,44,40,0.4)', currency), size, size);
  const blue = decal(padTex(kind, cost, 'rgba(36,110,235,0.95)', currency), size, size);
  blue.visible = false;
  g.add(idle, blue);
  g.state = (s) => {
    idle.visible = s !== 'blue';
    blue.visible = s === 'blue';
  };
  return g;
}

/** Small raw-meat chunk (stream / burst prototype). */
export function meatProto() {
  return bake(group(ball(0.2, 0xf27f8f, { sx: 1.35, sy: 0.55, sz: 1, seg: 6 }), ball(0.09, 0xfff0ea, { x: 0.12, y: 0.05, sy: 0.5, seg: 5, outline: false })));
}

/** Vivid red swordsman of the horde. */
export function hordeSoldier(scale = 1.4) {
  return biped({ shirt: 0xff2a1a, pants: 0xb81a10, hood: 0xff3324, cape: 0xe31c10, skin: 0x40302e, tool: 'sword', scale });
}

/** Grey "petrified" soldier colours for the bodies the towers blast out of the horde. */
export function stoneSoldier(scale = 1.3) {
  return biped({ shirt: 0x8a8d99, pants: 0x6c6f7a, hood: 0x9a9da8, cape: 0x777a86, skin: 0x55565e, tool: 'sword', scale });
}

/** Sheep with a team collar. s.collar(null | 'blue' | 'red'); s.pose(...) as the plain sheep. */
export function collarSheep() {
  const s = sheep();
  const mat = new THREE.MeshLambertMaterial({ color: 0x2b62d9 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 6, 14), mat);
  band.position.set(0, 0.5, 0.33);
  band.scale.set(1, 0.9, 1);
  s.parts.inner.add(band);
  band.visible = false;
  s.collar = (c) => {
    band.visible = !!c;
    if (c) mat.color.set(c === 'red' ? 0xe0291f : 0x2b62d9);
  };
  return s;
}

/** The raiders' leader: red robe, golden crown. */
export function redKing() {
  return biped({ shirt: 0xd9392b, pants: 0x7a2420, cape: 0xc0281e, skin: 0xe9b48f, beard: 0xf0e6d8, hat: 'crown', tool: 'sword', scale: 1.15 });
}

/** Three slanted yellow dashes ("did I hear something?"). */
export function tickMarks(size = 1.1) {
  const tex = canvasTex('ticks', 128, 128, (g) => {
    g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = 30 + i * 30;
      const y = 34 + i * 26;
      g.strokeStyle = '#7a4a08';
      g.lineWidth = 17;
      g.beginPath();
      g.moveTo(x - 14, y - 18);
      g.lineTo(x + 12, y + 16);
      g.stroke();
      g.strokeStyle = '#ffd21f';
      g.lineWidth = 10;
      g.stroke();
    }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1);
  s.userData.w = size;
  s.userData.h = size;
  s.renderOrder = 20;
  s.visible = false;
  return s;
}

/** iconBubble painter: a gold nugget. */
export function drawGoldOre(g, cx, cy, r) {
  const pts = [
    [-0.75, 0.2],
    [-0.5, -0.45],
    [0.1, -0.75],
    [0.7, -0.35],
    [0.8, 0.3],
    [0.25, 0.7],
    [-0.45, 0.65],
  ];
  const path = (list) => {
    g.beginPath();
    list.forEach((p, i) => (i ? g.lineTo(cx + p[0] * r, cy + p[1] * r) : g.moveTo(cx + p[0] * r, cy + p[1] * r)));
    g.closePath();
  };
  path(pts);
  g.fillStyle = '#e8920f';
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = '#8a4f0a';
  g.stroke();
  path([pts[1], pts[2], pts[3], [0.15, -0.1], [-0.3, -0.05]]);
  g.fillStyle = '#ffd53a';
  g.fill();
  path([[0.15, -0.1], pts[3], pts[4], [0.3, 0.25]]);
  g.fillStyle = '#f7b21c';
  g.fill();
}

/** Flat lake polygon [[x,z],...] with a pale rim; l.tick(t) is a no-op placeholder for symmetry. */
export function lake(poly, y = 0.05) {
  const sh = new THREE.Shape();
  poly.forEach((p, i) => (i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])));
  sh.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), new THREE.MeshBasicMaterial({ color: 0x3fa4f0 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.renderOrder = 1;
  return m;
}

/** Waterfall sheet: w wide, h tall, facing +Z, origin at the foot. */
export function waterfall(w = 4, h = 6) {
  const tex = canvasTex('waterfall', 64, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#8fd0ff');
    gr.addColorStop(0.7, '#55b2f5');
    gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 9; i++) g.fillRect(4 + i * 7, (i * 37) % 60, 3, 50 + ((i * 53) % 40));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.y = h / 2;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

export { WOOD, WOOD_D, WOOD_L, STONE, STONE_D, ROOF, CREAM, pyramid };
