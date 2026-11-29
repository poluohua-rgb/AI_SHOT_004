// Models for the end card (126.0 – 131.37): painted backdrop, meadow, the hammer knight, the castle kit
// (one object per piece that drops in), the golden crest and the big title glyphs.
import * as THREE from 'three';
import { bake, ball, box, cone, cyl, extrude, group, INK, instances, OUTLINE, pivot, roof } from '../core/build.js';
import { drawLogo } from '../core/hud.js';
import { hash, TAU } from '../core/util.js';

const STONE = 0xc0b3b1;
const STONE_HI = 0xcdc1be;
const STONE_MID = 0x8e8081;
const STONE_FOOT = 0x776c6b;
const FRAME = 0x665c5e;
const WALL = 0xc2b7b6;
const BLUE = 0x3d72f2;
const BLUE_HI = 0x6c9eff;
const BLUE_LO = 0x2a52c8;
const STEP = 0x3060d2;
const GOLD = 0xffc936;
const GOLD_HI = 0xffd85a;
const GOLD_LO = 0xc9812a;
const WOOD = 0xa9582f;
const SKIN = 0xf0a98c;

const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

function offsetPoly(pts, k) {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const s = area > 0 ? 1 : -1;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n];
    const b = pts[(i + 1) % n];
    let n1x = p[1] - a[1];
    let n1y = -(p[0] - a[0]);
    let l = Math.hypot(n1x, n1y) || 1;
    n1x /= l;
    n1y /= l;
    let n2x = b[1] - p[1];
    let n2y = -(b[0] - p[0]);
    l = Math.hypot(n2x, n2y) || 1;
    n2x /= l;
    n2y /= l;
    const d = Math.max(0.4, 1 + n1x * n2x + n1y * n2y);
    return [p[0] + (s * k * (n1x + n2x)) / d, p[1] + (s * k * (n1y + n2y)) / d];
  });
}

/** Extruded polygon (XY outline, depth along Z) with the same inverted-hull outline as the box primitives. */
function slab(pts, depth, color, o = {}) {
  const m = extrude(pts, depth, color, o);
  if (o.outline !== false) {
    const k = o.k ?? OUTLINE;
    const sh = new THREE.Shape();
    offsetPoly(pts, k).forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
    sh.closePath();
    const og = new THREE.ExtrudeGeometry(sh, { depth: depth + 2 * k, bevelEnabled: false });
    og.translate(0, 0, -depth / 2 - k);
    const ol = new THREE.Mesh(og, ink);
    ol.userData.isOutline = true;
    m.add(ol);
  }
  return m;
}

const arcPts = (cx, cy, r, a0, a1, n) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
};

// ---------------------------------------------------------------------------------------------------------
// Backdrop: sky, clouds and the blocky blue mountains, painted once into a canvas. Logical size 520×1000 px
// with the 440×866 game frame at (40, 60); the sequence keeps the quad glued to the camera.
// ---------------------------------------------------------------------------------------------------------
export const BACK = { w: 520, h: 1000, ox: 40, oy: 60 };

function paintCloud(g, lumps) {
  for (const [x, y, r] of lumps.slice().sort((p, q) => p[1] - q[1])) {
    const gr = g.createLinearGradient(x + r * 0.35, y - r, x - r * 0.3, y + r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.62, '#f6f7fb');
    gr.addColorStop(1, '#cfd3e3');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
}

function paintCliff(g, x0, x1, top, color, o = {}) {
  const bottom = o.bottom ?? 660;
  const tilt = o.tilt ?? 0;
  const r = o.r ?? 7;
  const lean = o.lean ?? 3;
  const path = () => {
    g.beginPath();
    g.moveTo(x0 - lean, bottom);
    g.lineTo(x0, top + r);
    g.quadraticCurveTo(x0 + 1, top, x0 + r, top - 1);
    g.lineTo(x1 - r, top + tilt);
    g.quadraticCurveTo(x1, top + tilt, x1 + 1, top + tilt + r);
    g.lineTo(x1 + lean, bottom);
    g.closePath();
  };
  const gr = g.createLinearGradient(0, top, 0, bottom);
  gr.addColorStop(0, color);
  gr.addColorStop(0.6, o.mid ?? color);
  gr.addColorStop(1, '#92a8d2');
  g.fillStyle = gr;
  path();
  g.fill();
  g.save();
  path();
  g.clip();
  // shaded right flank, sun-lit left edge and a few vertical cracks
  const side = (x1 - x0) * (o.side ?? 0.2);
  const sg = g.createLinearGradient(x1 - side, 0, x1, 0);
  sg.addColorStop(0, 'rgba(70,80,128,0)');
  sg.addColorStop(0.15, 'rgba(70,80,128,0.2)');
  sg.addColorStop(1, 'rgba(70,80,128,0.3)');
  g.fillStyle = sg;
  g.fillRect(x1 - side, top - 10, side + 6, bottom - top + 10);
  const lg = g.createLinearGradient(x0, 0, x0 + 14, 0);
  lg.addColorStop(0, 'rgba(210,222,246,0.14)');
  lg.addColorStop(1, 'rgba(210,222,246,0)');
  g.fillStyle = lg;
  g.fillRect(x0 - 6, top - 10, 22, bottom - top + 10);
  const tg = g.createLinearGradient(0, top - 2, 0, top + 16);
  tg.addColorStop(0, 'rgba(214,224,246,0.3)');
  tg.addColorStop(1, 'rgba(214,224,246,0)');
  g.fillStyle = tg;
  g.fillRect(x0 - 6, top - 6, x1 - x0 + 12, 24 + Math.abs(tilt));
  g.strokeStyle = 'rgba(84,96,146,0.22)';
  g.lineWidth = 2;
  for (const c of o.cracks || []) {
    const x = x0 + (x1 - x0) * c;
    g.beginPath();
    g.moveTo(x, top + 4);
    g.lineTo(x + 2, top + 60);
    g.lineTo(x - 1, bottom);
    g.stroke();
  }
  g.restore();
}

export function backdrop() {
  const S = 2;
  const cv = document.createElement('canvas');
  cv.width = BACK.w * S;
  cv.height = BACK.h * S;
  const g = cv.getContext('2d');
  g.scale(S, S);
  g.translate(BACK.ox, BACK.oy);
  const sky = g.createLinearGradient(0, -60, 0, 600);
  sky.addColorStop(0, '#7fa5d6');
  sky.addColorStop(0.3, '#93b5dd');
  sky.addColorStop(0.7, '#a1bfe2');
  sky.addColorStop(1, '#c0d6ea');
  g.fillStyle = sky;
  g.fillRect(-40, -60, BACK.w, BACK.h);

  g.filter = 'blur(2.6px)';
  paintCloud(g, [
    [-14, 50, 74],
    [62, 34, 80],
    [142, 36, 72],
    [192, 78, 46],
    [214, 112, 22],
    [164, 118, 34],
    [104, 138, 42],
    [46, 148, 46],
    [-6, 146, 42],
  ]);
  paintCloud(g, [
    [366, 184, 12],
    [392, 166, 26],
    [428, 152, 38],
    [468, 164, 42],
    [300, -30, 50],
    [390, -44, 60],
  ]);

  g.filter = 'blur(1.6px)';
  // back row (darker), then the lighter blocks in front of it
  paintCliff(g, -40, 27, 88, '#7283b4', { mid: '#7a8cbc', cracks: [0.45], r: 4 });
  paintCliff(g, 20, 50, 208, '#7687b8', { mid: '#7e91c0', r: 5 });
  paintCliff(g, 44, 76, 270, '#7a8cbc', { mid: '#8396c4', r: 5 });
  paintCliff(g, 338, 486, 183, '#6e81b4', { mid: '#778bbc', cracks: [0.5], side: 0.1 });
  paintCliff(g, 412, 486, 246, '#7488b9', { mid: '#7c90c0' });
  paintCliff(g, 236, 342, 186, '#6d80b3', { mid: '#768abb', cracks: [0.62], side: 0.14 });
  paintCliff(g, 70, 102, 366, '#8295c4', { r: 5 });
  paintCliff(g, 354, 486, 312, '#7c91c1', { mid: '#869bc9', cracks: [0.4] });
  paintCliff(g, 96, 224, 281, '#8397c4', { mid: '#8b9fcb', tilt: 9, cracks: [0.5, 0.82], side: 0.16 });
  paintCliff(g, 214, 362, 300, '#778ebe', { mid: '#879cc9', tilt: 9, cracks: [0.3, 0.74], side: 0.12 });
  paintCliff(g, 392, 486, 426, '#869bc9', {});
  paintCliff(g, 176, 286, 404, '#8ba0ce', { cracks: [0.55] });
  paintCliff(g, -40, 64, 452, '#8a9fce', { cracks: [0.6] });
  paintCliff(g, 98, 182, 470, '#96abd8', {});
  paintCliff(g, 316, 380, 530, '#8da2d0', { r: 5 });
  g.filter = 'none';

  const mist = g.createLinearGradient(0, 400, 0, 640);
  mist.addColorStop(0, 'rgba(166,187,214,0)');
  mist.addColorStop(0.55, 'rgba(166,187,214,0.45)');
  mist.addColorStop(0.8, 'rgba(160,183,208,1)');
  mist.addColorStop(1, 'rgba(150,178,200,1)');
  g.fillStyle = mist;
  g.fillRect(-40, 400, BACK.w, 540);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, depthWrite: false, depthTest: false, fog: false }));
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

/** Soft god rays slanting down from the upper right (additive quad over the backdrop). */
export function sunRays() {
  const cv = document.createElement('canvas');
  cv.width = 260;
  cv.height = 500;
  const g = cv.getContext('2d');
  g.filter = 'blur(7px)';
  const beams = [
    [150, 40, 30, 70, 0.5],
    [215, 60, 96, 92, 0.42],
    [262, 34, 170, 60, 0.3],
    [96, 24, -30, 44, 0.3],
    [300, 40, 236, 70, 0.22],
  ];
  for (const [xt, wt, xb, wb, a] of beams) {
    const gr = g.createLinearGradient(0, 0, 0, 320);
    gr.addColorStop(0, `rgba(255,255,255,${a * 0.5})`);
    gr.addColorStop(0.5, `rgba(255,255,255,${a})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(xt * 0.5, -10);
    g.lineTo((xt + wt) * 0.5, -10);
    g.lineTo((xb + wb) * 0.5, 320);
    g.lineTo(xb * 0.5, 320);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0.5 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.renderOrder = -9;
  m.frustumCulled = false;
  return m;
}

// ---------------------------------------------------------------------------------------------------------
// Meadow: lit ground plane with a dirt road given as capsule segments [x1, z1, x2, z2, halfWidth], fading
// into the mist with distance. `.setPaths(list)` swaps the road layout, `pathDist(list, x, z)` is the same
// distance field in JS (for scattering tufts along the verges).
// ---------------------------------------------------------------------------------------------------------
const MAXSEG = 10;

export function pathDist(list, x, z) {
  let d = 1e9;
  for (const [x1, z1, x2, z2, w] of list) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - x1 - dx * u, z - z1 - dz * u) - w);
  }
  return d;
}

export function meadow(paths) {
  const uSeg = { value: [] };
  const uWid = { value: [] };
  for (let i = 0; i < MAXSEG; i++) {
    uSeg.value.push(new THREE.Vector4(0, 0, 0, 0));
    uWid.value.push(-100);
  }
  const uShade = { value: new THREE.Vector4(0, 0, 0, 0) };
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSeg = uSeg;
    sh.uniforms.uWid = uWid;
    sh.uniforms.uShade = uShade;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWp;
uniform vec4 uSeg[${MAXSEG}];
uniform float uWid[${MAXSEG}];
uniform vec4 uShade;
float eh21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float evn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(eh21(i),eh21(i+vec2(1,0)),f.x), mix(eh21(i+vec2(0,1)),eh21(i+vec2(1,1)),f.x), f.y); }
float efbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*evn(p); p=p*2.03+17.1; a*=0.5; } return s; }
float roadDist(vec2 p){
  float d = 1e9;
  for (int i = 0; i < ${MAXSEG}; i++) {
    vec2 a = uSeg[i].xy; vec2 b = uSeg[i].zw - a;
    float u = clamp(dot(p - a, b) / max(dot(b, b), 1e-4), 0.0, 1.0);
    d = min(d, length(p - a - b*u) - uWid[i]);
  }
  return d;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    vec2 wp = vWp.xz;
    float n1 = efbm(wp*0.35 + 3.0);
    float n2 = efbm(wp*1.3 + 11.0);
    float n3 = efbm(wp*vec2(5.0, 2.2) + 5.0);
    vec3 grass = mix(vec3(0.03, 0.36, 0.075), vec3(0.065, 0.56, 0.115), smoothstep(0.3, 0.62, n1));
    grass = mix(grass, vec3(0.2, 0.62, 0.2), smoothstep(0.52, 0.8, n2)*0.55);
    grass *= 0.88 + 0.24*n3;
    vec3 dirt = mix(vec3(0.27, 0.2, 0.17), vec3(0.4, 0.3, 0.26), smoothstep(0.3, 0.7, n2));
    dirt = mix(dirt, vec3(0.44, 0.36, 0.33), smoothstep(0.55, 0.85, n1)*0.6);
    float d = roadDist(wp) + (n2 - 0.5)*0.5 + (n3 - 0.5)*0.12;
    float road = smoothstep(0.08, -0.06, d);
    vec3 gc = mix(grass, dirt, road);
    gc = mix(gc, grass*0.62, smoothstep(0.3, 0.0, abs(d - 0.06))*0.55*(1.0 - road*0.5));
    // contact shade under the castle front
    vec2 q = (wp - uShade.xy) / max(uShade.zw, vec2(1e-3));
    gc *= 1.0 - 0.62*smoothstep(1.0, 0.25, length(q))*step(0.01, uShade.z);
    diffuseColor.rgb = gc;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `float haze = 1.0 - exp(min(0.0, vWp.z + 4.0) / 46.0);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.615, 0.71, 0.8), clamp(haze*1.06, 0.0, 1.0));
    #include <dithering_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'endcard-meadow';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.z = -300;
  m.receiveShadow = true;
  m.setPaths = (list) => {
    for (let i = 0; i < MAXSEG; i++) {
      const s = list[i];
      if (s) {
        uSeg.value[i].set(s[0], s[1], s[2], s[3]);
        uWid.value[i] = s[4];
      } else uWid.value[i] = -100;
    }
  };
  /** Soft dark ellipse on the ground: centre (x, z), radii (rx, rz); rx = 0 turns it off. */
  m.setShade = (x, z, rx, rz) => uShade.value.set(x, z, rx, rz);
  m.setPaths(paths);
  return m;
}

/** Instanced grass tufts. spots: [[x, z, scale], ...] */
export function tufts(spots, seed = 1) {
  const blades = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    const r = i ? 0.11 : 0;
    const c = [0x2fc24a, 0x24a83f, 0x46d15a, 0x1f9a3a, 0x38c64e][i];
    blades.push(cone(0.045, 0.15 + (i % 3) * 0.04, c, { x: Math.cos(a) * r * 0.5, y: 0.06, z: Math.sin(a) * r * 0.5, rz: Math.cos(a) * 0.35, rx: -Math.sin(a) * 0.35, seg: 4, outline: false, cast: false }));
  }
  const proto = bake(group(...blades), { flat: true });
  const inst = instances(proto, spots.length, { cast: false, outline: false });
  spots.forEach(([x, z, s], i) => inst.set(i, x, 0, z, hash(i, seed) * TAU, s * (0.75 + hash(i, seed + 1) * 0.6)));
  inst.commit();
  return inst;
}

/** Distant pine (hazy colours, no outline). */
export function pine(h = 3, tint = 0) {
  const c1 = tint ? 0x5f957f : 0x3f8a5c;
  const c2 = tint ? 0x6ea48c : 0x4c9a68;
  return bake(
    group(
      cyl(0.09 * h, 0.11 * h, 0.3 * h, 0x7a6a66, { y: 0.15 * h, seg: 6, outline: false }),
      cone(0.34 * h, 0.42 * h, c1, { y: 0.42 * h, seg: 7, outline: false }),
      cone(0.27 * h, 0.38 * h, c2, { y: 0.64 * h, seg: 7, outline: false }),
      cone(0.19 * h, 0.34 * h, c1, { y: 0.85 * h, seg: 7, outline: false }),
    ),
    { flat: true },
  );
}

/** Raised cushion of grass in the foreground (hides the foot of the castle the way the reference meadow does). */
export function mound() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12), new THREE.MeshLambertMaterial({ color: 0x30b949 }));
  m.receiveShadow = true;
  return m;
}

export function fallenLog() {
  return bake(group(cyl(0.17, 0.19, 1.3, 0x8a5a33, { rz: Math.PI / 2, seg: 8 }), cyl(0.14, 0.14, 0.04, 0xd9a86a, { x: 0.66, rz: Math.PI / 2, seg: 8, outline: false }), cyl(0.07, 0.08, 0.3, 0x7a4c2a, { x: -0.2, y: 0.22, rz: 0.5, seg: 6 })));
}

// ---------------------------------------------------------------------------------------------------------
// The hammer knight: stout builder with a steel bucket helmet, ginger moustache, blue dungarees and gloves.
// Faces local +Z, ≈1.36 tall.  k.pose({ ang, bend, lift, legs, idle, t }) – see below.
// ---------------------------------------------------------------------------------------------------------
function hammerMesh(len) {
  const STEEL = 0x353a52;
  return bake(
    group(
      cyl(0.042, 0.042, len, 0x9a5f34, { y: -len / 2, seg: 6 }),
      box(0.07, 0.06, 0.07, 0x5a3a26, { y: -0.08, outline: false }),
      box(0.32, 0.3, 0.5, STEEL, { y: -len }),
      box(0.26, 0.24, 0.03, 0x8e94a6, { y: -len, z: 0.25, outline: false }),
      box(0.26, 0.24, 0.03, 0x8e94a6, { y: -len, z: -0.25, outline: false }),
      box(0.33, 0.06, 0.4, 0x4a5070, { y: -len + 0.13, outline: false }),
    ),
  );
}

export function builder(o = {}) {
  const g = new THREE.Group();
  const OVER = 0x2f5fe0;
  const GLOVE = 0x2a55dc;
  const BELT = 0x6b4630;

  const body = bake(
    group(
      ball(0.31, SKIN, { y: 0.4, sy: 0.96, sz: 0.88, seg: 12 }),
      cyl(0.3, 0.31, 0.3, OVER, { y: 0.25, sz: 0.88, seg: 12, outline: false }),
      box(0.37, 0.3, 0.06, OVER, { y: 0.44, z: 0.245, outline: false }),
      box(0.37, 0.3, 0.06, OVER, { y: 0.44, z: -0.245, outline: false }),
      box(0.26, 0.2, 0.03, 0xf4efe6, { y: 0.61, z: 0.235, rx: -0.25, outline: false }),
      box(0.08, 0.22, 0.05, OVER, { x: -0.15, y: 0.6, z: 0.225, rx: -0.3, outline: false }),
      box(0.08, 0.22, 0.05, OVER, { x: 0.15, y: 0.6, z: 0.225, rx: -0.3, outline: false }),
      box(0.08, 0.22, 0.05, OVER, { x: -0.15, y: 0.6, z: -0.225, rx: 0.3, outline: false }),
      box(0.08, 0.22, 0.05, OVER, { x: 0.15, y: 0.6, z: -0.225, rx: 0.3, outline: false }),
      box(0.05, 0.05, 0.03, 0xdfe6f2, { x: -0.15, y: 0.56, z: 0.28, outline: false }),
      box(0.05, 0.05, 0.03, 0xdfe6f2, { x: 0.15, y: 0.56, z: 0.28, outline: false }),
      cyl(0.325, 0.325, 0.1, BELT, { y: 0.14, sz: 0.88, seg: 12, outline: false }),
      box(0.15, 0.14, 0.04, 0xbfc5d0, { y: 0.14, z: 0.285, outline: false }),
      box(0.07, 0.07, 0.045, BELT, { y: 0.14, z: 0.287, outline: false }),
      box(0.52, 0.2, 0.42, OVER, { y: 0.0 }),
    ),
  );
  const head = bake(
    group(
      ball(0.205, SKIN, { y: 0.17, sy: 0.92, seg: 12 }),
      ball(0.065, 0xf3927a, { y: 0.15, z: 0.2, seg: 8, outline: false }),
      ball(0.085, 0xc8632c, { x: -0.085, y: 0.085, z: 0.165, sy: 0.6, seg: 8, outline: false }),
      ball(0.085, 0xc8632c, { x: 0.085, y: 0.085, z: 0.165, sy: 0.6, seg: 8, outline: false }),
      box(0.12, 0.05, 0.05, 0x7a2a22, { y: 0.03, z: 0.165, outline: false }),
      cyl(0.175, 0.25, 0.27, 0x474b5c, { y: 0.31, ry: Math.PI / 6, seg: 6, flat: true }),
      box(0.17, 0.25, 0.03, 0x9a9fad, { y: 0.31, z: 0.185, rx: -0.27, outline: false }),
      cyl(0.17, 0.17, 0.02, 0x6a6f80, { y: 0.45, ry: Math.PI / 6, seg: 6, outline: false }),
    ),
  );
  const leg = () => bake(group(box(0.13, 0.26, 0.15, SKIN, { y: -0.13 }), box(0.15, 0.09, 0.23, 0xf6ece2, { y: -0.27, z: 0.035 })));
  const arm = () => {
    const fore = bake(group(cyl(0.07, 0.075, 0.12, SKIN, { y: -0.05, seg: 8, outline: false }), cyl(0.115, 0.1, 0.12, GLOVE, { y: -0.12, seg: 8 }), ball(0.125, GLOVE, { y: -0.24, sy: 0.95, seg: 8 })));
    const elbow = pivot(0, -0.2, 0, fore);
    const upper = bake(group(ball(0.1, SKIN, { seg: 8 }), cyl(0.085, 0.08, 0.22, SKIN, { y: -0.11, seg: 8 })));
    const p = group(upper, elbow);
    p.elbow = elbow;
    return p;
  };

  const legL = leg();
  const legR = leg();
  legL.position.set(-0.13, 0.32, 0);
  legR.position.set(0.13, 0.32, 0);
  head.position.y = 0.66;
  const armL = arm();
  const armR = arm();
  armL.position.set(0.31, 0.52, 0);
  armR.position.set(-0.31, 0.52, 0);

  // two-handed swing rig: both arms on the handle, hammer along the rig's −Y
  const HL = 1.2;
  const gripL = arm();
  const gripR = arm();
  gripL.position.set(0.3, 0, 0);
  gripR.position.set(-0.3, 0, 0);
  gripL.rotation.z = -0.52;
  gripR.rotation.z = 0.62;
  const hammer = hammerMesh(HL - 0.2);
  hammer.position.y = 0.22;
  const wrist = pivot(0, -0.42, 0, hammer);
  const rig = pivot(0, 0.54, 0, gripL, gripR, wrist);

  const torso = pivot(0, 0.34, 0, body, head, armL, armR, rig);
  const inner = group(torso, legL, legR);
  const standing = hammerMesh(1.15);
  standing.position.y = 1.15;
  standing.rotation.y = Math.PI / 2;
  const restHammer = group(standing);
  const outer = group(inner, restHammer);
  outer.scale.setScalar(o.scale ?? 1);
  g.add(outer);
  g.parts = { body, head, legL, legR, armL, armR, rig, torso, inner, restHammer };

  /**
   * ang  – two-handed swing: elevation of the arms in degrees (0 = straight ahead, 90 = overhead, 180 = back);
   *        wrist – extra hammer rotation at the grip; ang undefined → idle arms, hammer standing beside him.
   * bend – forward lean of the whole body in degrees, lift – height above the ground,
   * legs – leg swing in degrees (+ = kicked back), idle – 0 arm stretched out … 1 fist up by the helmet,
   * rest – [x, z, tilt] of the standing hammer (local units), lean – sideways tilt of the whole body (rad).
   */
  g.pose = (p = {}) => {
    const t = p.t ?? 0;
    const bend = ((p.bend ?? 0) * Math.PI) / 180;
    inner.position.y = p.lift ?? 0;
    torso.rotation.set(bend, 0, 0);
    const lg = ((p.legs ?? 0) * Math.PI) / 180;
    legL.rotation.set(lg, 0, 0);
    legR.rotation.set(lg * 0.8 + (p.cross ?? 0) * 0.25, 0, (p.cross ?? 0) * 0.5);
    legR.position.z = (p.cross ?? 0) * 0.1;
    head.rotation.set(p.look ?? 0, 0, 0);
    const swinging = p.ang !== undefined;
    rig.visible = swinging;
    armL.visible = armR.visible = restHammer.visible = !swinging;
    if (swinging) {
      inner.rotation.z = 0;
      rig.rotation.x = -(Math.PI / 2 + (p.ang * Math.PI) / 180) - bend;
      wrist.rotation.x = (-(p.wrist ?? 0) * Math.PI) / 180;
      return;
    }
    const idle = p.idle ?? 0;
    const breathe = Math.sin(t * 3.2) * 0.03;
    torso.rotation.z = idle * 0.16;
    inner.rotation.z = p.lean ?? 0;
    const rest = p.rest || [0.68, 0.06, 0];
    restHammer.position.set(rest[0], 0.15, rest[1]);
    restHammer.rotation.set(0, 0, rest[2]);
    const out = p.out ?? 0;
    armL.rotation.set(0, 0, 1.0 + out * 0.5 + breathe);
    armL.elbow.rotation.set(0, 0, 1.3 - out * 1.2);
    armR.rotation.set(0, 0, -1.45 - idle * 0.75 + breathe);
    armR.elbow.rotation.set(0, 0, -idle * 2.25);
  };
  g.pose({});
  return g;
}

// ---------------------------------------------------------------------------------------------------------
// Castle kit. Units: 1 = 60 px of the reference at the wide shot; x = 0 is the door axis, the front faces of
// the tower feet sit at z = 0. castle() returns a Group whose .parts[name] are the pieces the sequence drops
// in one after another (each stays at its final place when untouched).
// ---------------------------------------------------------------------------------------------------------
function coneTiers(sc = 1) {
  const tiers = [
    [0.63, 0.25, 0.37, 0],
    [0.47, 0.15, 0.35, 0.3],
    [0.32, 0.03, 0.36, 0.58],
  ];
  return tiers.map(([rb, rt, h, y], i) => {
    const m = bake(
      group(
        cyl(rt * sc, rb * sc, h * sc, BLUE, { y: (h * sc) / 2, ry: i * 0.39, seg: 8, flat: true }),
        cyl(rb * sc * 0.95, rb * sc * 1.03, 0.07 * sc, BLUE_HI, { y: 0.035 * sc, ry: i * 0.39, seg: 8, flat: true, outline: false }),
      ),
      { flat: true },
    );
    m.position.y = y * sc;
    return m;
  });
}

function spire(x, y, z, sc, parts, name) {
  const tiers = coneTiers(sc);
  const list = [];
  tiers.forEach((m, i) => {
    m.position.set(x, y + m.position.y, z);
    list.push(m);
    parts[`${name}${i}`] = m;
  });
  const tip = bake(group(cone(0.125 * sc, 0.52 * sc, GOLD, { y: 0.26 * sc, seg: 8 }), cyl(0.13 * sc, 0.14 * sc, 0.06 * sc, GOLD_LO, { y: 0.02 * sc, seg: 8, outline: false })));
  tip.position.set(x, y + 0.9 * sc, z);
  parts[`${name}Tip`] = tip;
  list.push(tip);
  return list;
}

export function castle() {
  const g = new THREE.Group();
  const parts = {};
  const add = (name, ...prims) => {
    const m = bake(group(...prims));
    parts[name] = m;
    g.add(m);
    return m;
  };

  // foundation: four foot blocks, the landing and the blue steps with their side blocks
  const foot = (x, w, h, d) => [box(w, h, d, STONE_FOOT, { x, y: h / 2, z: -d / 2 }), box(w - 0.04, 0.05, d - 0.04, 0xbcb0ae, { x, y: h - 0.02, z: -d / 2, outline: false })];
  add(
    'base',
    ...foot(-2.25, 1.32, 0.92, 1.3),
    ...foot(2.25, 1.32, 0.92, 1.3),
    ...foot(-1.14, 0.9, 0.87, 1.25),
    ...foot(1.14, 0.9, 0.87, 1.25),
    box(1.5, 0.82, 1.5, STONE_MID, { y: 0.41, z: -0.95 }),
    box(0.98, 0.4, 0.9, STEP, { y: 0.2, z: 0 }),
    box(0.96, 0.28, 0.6, STEP, { y: 0.54, z: -0.15 }),
    box(0.94, 0.15, 0.3, STEP, { y: 0.755, z: -0.3 }),
    box(0.96, 0.03, 0.28, BLUE_HI, { y: 0.4, z: 0.3, outline: false }),
    box(0.94, 0.03, 0.28, BLUE_HI, { y: 0.68, z: 0.0, outline: false }),
    box(0.92, 0.03, 0.28, BLUE_HI, { y: 0.83, z: -0.3, outline: false }),
    box(0.2, 0.42, 0.9, STONE_FOOT, { x: -0.59, y: 0.21, z: 0 }),
    box(0.2, 0.42, 0.9, STONE_FOOT, { x: 0.59, y: 0.21, z: 0 }),
    box(0.2, 0.3, 0.55, STONE_FOOT, { x: -0.59, y: 0.56, z: -0.17 }),
    box(0.2, 0.3, 0.55, STONE_FOOT, { x: 0.59, y: 0.56, z: -0.17 }),
  );

  // crenellated curtain walls behind
  const wall = (x0, x1) => {
    const list = [box(x1 - x0, 2.0, 0.5, WALL, { x: (x0 + x1) / 2, y: 1.0, z: -1.75 })];
    const n = Math.round((x1 - x0) / 0.66);
    for (let i = 0; i < n; i++) list.push(box(0.36, 0.32, 0.5, WALL, { x: x0 + 0.2 + (i * (x1 - x0 - 0.4)) / Math.max(1, n - 1), y: 2.14, z: -1.75 }));
    return list;
  };
  add('wallL', ...wall(-5.2, -1.9));
  add('wallR', ...wall(1.5, 5.2));

  // tower shafts (tapered, outer edge leaning in)
  const shaft = (s) => {
    const pts = [
      [s * 2.66, 0.9],
      [s * 1.55, 0.9],
      [s * 1.55, 3.9],
      [s * 2.45, 3.9],
    ];
    const bricks = [
      [2.05, 1.25, 0.5],
      [2.3, 1.62, 0.36],
      [1.85, 2.0, 0.42],
      [2.2, 2.42, 0.4],
      [1.9, 2.85, 0.36],
    ];
    return [slab(s > 0 ? pts : pts.slice().reverse(), 1.0, STONE, { z: -0.55 }), ...bricks.map(([x, y, w]) => box(w, 0.26, 0.03, STONE_HI, { x: s * x, y, z: -0.04, outline: false }))];
  };
  add('shaftL', ...shaft(-1));
  add('shaftR', ...shaft(1));
  add('pillarL', box(0.52, 2.92, 0.5, STONE_MID, { x: -1.13, y: 2.33, z: -0.3 }), box(0.5, 2.9, 0.3, 0x5a5052, { x: -1.5, y: 2.33, z: -0.7, outline: false }));
  add('pillarR', box(0.52, 2.92, 0.5, STONE_MID, { x: 1.13, y: 2.33, z: -0.3 }), box(0.5, 2.9, 0.3, 0x5a5052, { x: 1.5, y: 2.33, z: -0.7, outline: false }));

  // recessed wall + arch
  const ring = [...arcPts(0, 2.65, 0.83, 0, Math.PI, 14), ...arcPts(0, 2.65, 0.53, Math.PI, 0, 12)];
  add(
    'arch',
    box(1.9, 3.1, 0.2, STONE, { y: 2.35, z: -0.7 }),
    box(0.3, 1.8, 0.3, FRAME, { x: -0.68, y: 1.75, z: -0.42 }),
    box(0.3, 1.8, 0.3, FRAME, { x: 0.68, y: 1.75, z: -0.42 }),
    slab(ring, 0.3, 0x7a7072, { z: -0.42 }),
    box(0.4, 0.25, 0.38, FRAME, { x: -0.67, y: 2.66, z: -0.4 }),
    box(0.4, 0.25, 0.38, FRAME, { x: 0.67, y: 2.66, z: -0.4 }),
    slab(
      [
        [-0.2, 3.68],
        [-0.14, 3.2],
        [0.14, 3.2],
        [0.2, 3.68],
      ],
      0.38,
      FRAME,
      { z: -0.38 },
    ),
    box(1.0, 0.08, 0.08, 0xcfc4c0, { y: 2.45, z: -0.56, outline: false }),
  );

  // door (own origin at its centre so it can pop)
  const studs = [];
  for (const y of [0.42, -0.3]) for (const x of [-0.38, -0.25, -0.12, 0.12, 0.25, 0.38]) studs.push(box(0.05, 0.05, 0.03, 0x6a3a22, { x, y, z: 0.06, outline: false }));
  const door = bake(
    group(
      box(0.98, 1.55, 0.1, WOOD),
      box(0.03, 1.55, 0.11, 0x6a3520, { outline: false }),
      box(0.98, 0.04, 0.11, 0x8a4526, { y: 0.42, outline: false }),
      box(0.98, 0.04, 0.11, 0x8a4526, { y: -0.3, outline: false }),
      ...studs,
      cyl(0.075, 0.075, 0.03, 0x4a3026, { x: -0.13, y: 0.04, z: 0.07, rx: Math.PI / 2, seg: 10, outline: false }),
      cyl(0.075, 0.075, 0.03, 0x4a3026, { x: 0.13, y: 0.04, z: 0.07, rx: Math.PI / 2, seg: 10, outline: false }),
      cyl(0.045, 0.045, 0.035, WOOD, { x: -0.13, y: 0.04, z: 0.072, rx: Math.PI / 2, seg: 10, outline: false }),
      cyl(0.045, 0.045, 0.035, WOOD, { x: 0.13, y: 0.04, z: 0.072, rx: Math.PI / 2, seg: 10, outline: false }),
    ),
  );
  door.position.set(0, 1.64, -0.55);
  parts.door = door;
  g.add(door);

  // tower caps with the little turrets, lintel
  const cap = (s) => [
    box(1.22, 0.4, 1.15, 0xd2cbca, { x: s * 2.0, y: 4.08, z: -0.47 }),
    box(0.92, 0.44, 0.9, STONE, { x: s * 2.0, y: 4.5, z: -0.47 }),
    box(0.2, 0.25, 0.04, 0x2e2826, { x: s * 2.0, y: 4.46, z: -0.01, outline: false }),
    cyl(0.1, 0.1, 0.04, 0x2e2826, { x: s * 2.0, y: 4.58, z: -0.01, rx: Math.PI / 2, seg: 10, outline: false }),
    box(0.04, 0.27, 0.2, 0x2e2826, { x: s * 2.0 - s * 0.47, y: 4.47, z: -0.47, outline: false }),
  ];
  add('capL', ...cap(-1));
  add('capR', ...cap(1));
  add('lintel', box(2.9, 0.42, 0.7, FRAME, { y: 3.98, z: -0.4 }));

  // gable frame (two rafters + finial), the second rafter pair further back, then the stone gable face
  const rafters = (apex, half, base, thick, col, depth) => {
    const a = Math.atan2(apex - base, half);
    const len = Math.hypot(apex - base, half) + 0.1;
    const cx = half / 2 - (Math.sin(a) * thick) / 2;
    const cy = (apex + base) / 2 - (Math.cos(a) * thick) / 2;
    return [box(len, thick, depth, col, { x: -cx, y: cy, rz: a }), box(len, thick, depth, col, { x: cx, y: cy, rz: -a })];
  };
  const frame = add('frame', ...rafters(6.72, 2.03, 4.18, 0.27, FRAME, 0.42), box(0.3, 0.34, 0.42, FRAME, { y: 6.56 }), box(0.09, 0.2, 0.44, 0x9a8f90, { y: 6.36, outline: false }));
  frame.position.z = -0.75;
  const frame2 = add('frame2', ...rafters(6.2, 1.7, 4.18, 0.24, FRAME, 0.36));
  frame2.position.set(0.22, 0, -1.7);
  const gable = add(
    'gable',
    slab(
      [
        [-1.84, 4.16],
        [1.84, 4.16],
        [0, 6.46],
      ],
      0.2,
      STONE,
      {},
    ),
    box(0.35, 0.36, 0.2, FRAME, { x: -0.27, y: 4.37, z: 0.1 }),
    box(0.35, 0.36, 0.2, FRAME, { x: 0.3, y: 4.37, z: 0.1 }),
  );
  gable.position.z = -0.75;

  // golden pennant shields
  const pennant = (s) => {
    const x = s * 1.98;
    const a = Math.atan2(0.76, 0.42);
    return [
      slab(
        [
          [-0.42, 3.9],
          [-0.42, 3.46],
          [0, 2.7],
          [0.42, 3.46],
          [0.42, 3.9],
        ],
        0.1,
        0xe0952f,
        { x, z: 0.0 },
      ),
      box(0.9, 0.09, 0.15, GOLD_HI, { x: x - 0.22, y: 3.06, z: 0.03, rz: -a }),
      box(0.9, 0.09, 0.15, GOLD_HI, { x: x + 0.22, y: 3.06, z: 0.03, rz: a }),
      box(0.14, 0.09, 0.15, GOLD_HI, { x: x - 0.45, y: 3.46, z: 0.03 }),
      box(0.14, 0.09, 0.15, GOLD_HI, { x: x + 0.45, y: 3.46, z: 0.03 }),
    ];
  };
  add('pennantL', ...pennant(-1));
  add('pennantR', ...pennant(1));

  // main roof behind the gable + loose tiles along its front edge
  const RH = 2.1;
  const RA = 6.82;
  const RB = 4.1;
  const mainRoof = bake(group(roof(RH * 2, RA - RB, 1.7, BLUE_LO, { y: RB })));
  mainRoof.position.set(-0.1, 0, -1.62);
  parts.roof = mainRoof;
  g.add(mainRoof);
  parts.tiles = [];
  const slope = Math.atan2(RA - RB, RH);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const u = 0.2 + i * 0.088;
      const tile = bake(group(box(0.6, 0.15, 0.55, i % 2 ? BLUE : BLUE_HI)));
      tile.position.set(s * (RH * (1 - u) + 0.02) - 0.14, RB + (RA - RB) * u + 0.05, -1.0 - (i % 2) * 0.1);
      tile.rotation.z = -s * slope;
      tile.userData.rz = tile.rotation.z;
      parts.tiles.push(tile);
      g.add(tile);
    }
  }

  // side wings with striped lean-to roofs, outer turrets
  const wing = (s) => [box(0.95, 3.15, 1.0, WALL, { x: s * 2.85, y: 1.575, z: -1.35 }), box(0.3, 0.75, 0.04, 0x6f6460, { x: s * 2.95, y: 2.3, z: -0.84, outline: false })];
  add('wingL', ...wing(-1));
  add('wingR', ...wing(1));
  const wingRoof = (s) => {
    const list = [box(1.0, 0.16, 1.2, BLUE, { x: s * 2.92, y: 3.86, z: -1.35 })];
    for (let i = 0; i < 4; i++) list.push(box(1.12 + i * 0.03, 0.17, 0.3, i % 2 ? BLUE : BLUE_HI, { x: s * 2.9, y: 3.7 - i * 0.16, z: -0.95 + i * 0.1 }));
    return list;
  };
  add('wingRoofL', ...wingRoof(-1));
  add('wingRoofR', ...wingRoof(1));
  const turret = (x, z) => [box(0.88, 2.15, 0.88, WALL, { x, y: 1.075, z }), box(1.04, 0.34, 1.04, 0xcdc4c4, { x, y: 2.25, z })];
  add('turretL', ...turret(-3.55, -0.9));
  add('turretR', ...turret(3.15, -0.9));

  // flag
  const flag = bake(
    slab(
      [
        [0, 0],
        [-1.58, 0.04],
        [-1.4, 0.37],
        [-1.6, 0.72],
        [0, 0.73],
      ],
      0.05,
      0x3672ff,
      {},
    ),
  );
  flag.position.set(-0.3, 7.1, -1.05);
  const pole = bake(group(cyl(0.07, 0.07, 2.1, 0xc9924e, { y: 6.9, seg: 8 }), cyl(0.1, 0.1, 0.16, 0xd9a25a, { y: 7.95, seg: 8 })));
  pole.position.set(-0.23, 0, -1.05);
  const flagG = group(pole, flag);
  flagG.cloth = flag;
  parts.flag = flagG;
  g.add(flagG);

  // spires
  parts.spires = [];
  for (const [x, y, z, sc, name] of [
    [-2.0, 4.72, -0.47, 1, 'spireL'],
    [2.0, 4.72, -0.47, 1, 'spireR'],
    [-3.55, 2.42, -0.9, 0.92, 'sideL'],
    [3.15, 2.42, -0.9, 0.92, 'sideR'],
    [-3.38, 2.62, -1.9, 0.84, 'backL'],
    [3.5, 2.1, -1.9, 0.8, 'backR'],
  ]) {
    const list = spire(x, y, z, sc, parts, name);
    for (const m of list) g.add(m);
    parts.spires.push(list);
  }

  for (const m of Object.values(parts)) {
    for (const o of Array.isArray(m) ? m.flat() : [m]) o.userData.home = o.position.clone();
  }
  g.parts = parts;
  return g;
}

/** Golden crest that lands on the gable: a chunky 凵 with the centre tooth hanging in its notch. */
export function crest() {
  const u = [
    [-1.06, 0.74],
    [-0.44, 0.8],
    [-0.44, 0.2],
    [0.44, 0.2],
    [0.44, 0.8],
    [1.06, 0.74],
    [0.88, -0.62],
    [0.72, -0.8],
    [-0.72, -0.8],
    [-0.88, -0.62],
  ];
  const tooth = [
    [-0.42, 0.84],
    [0.42, 0.84],
    [0.36, -0.03],
    [0.28, -0.11],
    [-0.28, -0.11],
    [-0.36, -0.03],
  ];
  return bake(
    group(
      slab(u, 0.22, GOLD_LO, { y: -0.07, z: -0.08 }),
      slab(u, 0.2, GOLD, { z: 0.02, outline: false }),
      box(1.1, 0.66, 0.05, 0xdf9a1c, { y: -0.2, z: 0.11, outline: false }),
      box(1.1, 0.05, 0.07, 0xb06c16, { y: 0.11, z: 0.12, outline: false }),
      box(0.05, 0.66, 0.07, 0xb9781a, { x: -0.55, y: -0.2, z: 0.12, outline: false }),
      box(1.14, 0.05, 0.07, 0xffe27a, { y: -0.54, z: 0.12, outline: false }),
      box(0.05, 0.66, 0.07, 0xffe27a, { x: 0.56, y: -0.2, z: 0.12, outline: false }),
      slab(tooth, 0.2, GOLD_LO, { y: -0.06, z: 0.13 }),
      slab(tooth, 0.2, GOLD_HI, { z: 0.2, outline: false }),
    ),
  );
}

/** Screen-facing quad carrying one glyph of the wordmark (canvas painted by drawLogo). */
export function titleGlyph(ch) {
  const cv = document.createElement('canvas');
  cv.width = 384;
  cv.height = 384;
  drawLogo(cv, ch);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  m.renderOrder = 40;
  m.frustumCulled = false;
  return m;
}

