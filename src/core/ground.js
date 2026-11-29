import * as THREE from 'three';
import { canvasTex } from './sprites.js';
import { rng } from './util.js';

const NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=0.5; } return s; }
`;

function patch(mat, uniforms, header, body) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWp;\n${NOISE}\n${header}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${body}`);
  };
  mat.customProgramCacheKey = () => header + body;
  return mat;
}

/**
 * Animated stylised water plane at y=0 (receives shadows). Returns Mesh with .tick(t).
 * o: {size, color, deep, light, foam}
 */
export function water(o = {}) {
  const uTime = { value: 0 };
  const uniforms = {
    uTime,
    uBase: { value: new THREE.Color(o.color ?? 0x3fb8a4) },
    uDeep: { value: new THREE.Color(o.deep ?? 0x1ea892) },
    uLight: { value: new THREE.Color(o.light ?? 0x7fd8c4) },
    uFoam: { value: o.foam ?? 1 },
  };
  const mat = patch(
    new THREE.MeshLambertMaterial({ color: 0xffffff }),
    uniforms,
    'uniform float uTime; uniform vec3 uBase; uniform vec3 uDeep; uniform vec3 uLight; uniform float uFoam;',
    `
    vec2 wp = vWp.xz;
    float n1 = fbm(wp*0.16 + vec2(uTime*0.03, 0.0));
    float n2 = fbm(wp*0.42 + vec2(-uTime*0.05, uTime*0.04) + 9.0);
    vec3 wc = mix(uDeep, uBase, smoothstep(0.25, 0.6, n1));
    wc = mix(wc, uLight, smoothstep(0.55, 0.85, n2)*0.45);
    // drifting foam flecks
    vec2 fp = wp*vec2(0.55, 0.9) + vec2(uTime*0.12, uTime*0.02);
    float f = fbm(fp*1.7) * fbm(fp*0.45 + 3.7);
    float fleck = smoothstep(0.36, 0.385, f) * smoothstep(0.45, 0.7, vnoise(fp*5.0 + uTime*0.2));
    float streak = smoothstep(0.415, 0.44, f);
    wc = mix(wc, vec3(0.9, 0.97, 0.95), clamp(fleck*0.7 + streak*0.7, 0.0, 1.0)*uFoam);
    diffuseColor.rgb = wc;
    `,
  );
  const s = o.size ?? 300;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  m.tick = (t) => {
    uTime.value = t;
  };
  return m;
}

function mottled(color, o = {}) {
  const uniforms = {
    uA: { value: new THREE.Color(color) },
    uB: { value: new THREE.Color(o.dark ?? color).multiplyScalar(o.dark ? 1 : 0.9) },
    uC: { value: new THREE.Color(o.light ?? color).multiplyScalar(o.light ? 1 : 1.06) },
    uScale: { value: o.scale ?? 0.22 },
  };
  const params = { color: 0xffffff };
  if (o.transparent) {
    params.transparent = true;
    params.opacity = 1;
  }
  return patch(
    new THREE.MeshLambertMaterial(params),
    uniforms,
    'uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uScale;',
    `
    float gn = fbm(vWp.xz*uScale + 3.0);
    float gd = fbm(vWp.xz*uScale*3.1 + 11.0);
    vec3 gc = mix(uB, uA, smoothstep(0.3, 0.55, gn));
    gc = mix(gc, uC, smoothstep(0.5, 0.8, gd)*0.6);
    diffuseColor.rgb = gc;
    `,
  );
}

/** Big mottled ground plane (sand, grass…) at height y. */
export function groundPlane(color, o = {}) {
  const s = o.size ?? 300;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mottled(color, o));
  m.rotation.x = -Math.PI / 2;
  m.position.y = o.y ?? 0;
  m.receiveShadow = true;
  return m;
}

/**
 * Flat land patch from a polygon [[x,z],...] (e.g. the area enclosed by a fence), slightly above y=0.
 * Returns Mesh with .reveal(a) (0..1 opacity) for the water→land claim animation.
 * o: {y, dark, light, holes: [[[x,z],...]]}
 */
export function land(poly, color = 0xe3a25b, o = {}) {
  const sh = new THREE.Shape();
  poly.forEach((p, i) => (i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])));
  sh.closePath();
  for (const hole of o.holes || []) {
    const hp = new THREE.Path();
    hole.forEach((p, i) => (i ? hp.lineTo(p[0], -p[1]) : hp.moveTo(p[0], -p[1])));
    hp.closePath();
    sh.holes.push(hp);
  }
  const mat = mottled(color, { ...o, transparent: true });
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = o.y ?? 0.02;
  m.receiveShadow = true;
  m.renderOrder = 0;
  m.reveal = (a) => {
    m.visible = a > 0.004;
    mat.opacity = a;
    mat.transparent = a < 0.999;
    mat.depthWrite = a >= 0.999;
  };
  return m;
}

/** Soft translucent blobs under the water (sand bars / deep spots). spots: [[x,z,r,ry?],...] */
export function shoals(spots, color = 0xe58a4a, opacity = 0.5) {
  const tex = canvasTex('shoal', 128, 128, (g) => {
    const r = rng(7);
    g.fillStyle = '#fff';
    g.filter = 'blur(7px)';
    g.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const rr = 38 + r() * 14;
      g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  });
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false });
  const geo = new THREE.PlaneGeometry(1, 1);
  for (const [x, z, r, ry = 0, sx = 1] of spots) {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry;
    m.position.set(x, 0.012, z);
    m.scale.set(r * 2 * sx, r * 2, 1);
    m.renderOrder = 0;
    grp.add(m);
  }
  return grp;
}

/** Dark soft blob shadow decal (for things standing in water etc.). */
export function blobShadow(r = 1, opacity = 0.28) {
  const tex = canvasTex('blobshadow', 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,40,50,1)');
    gr.addColorStop(1, 'rgba(0,40,50,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  m.renderOrder = 1;
  return m;
}
