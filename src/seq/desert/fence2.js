import * as THREE from 'three';
import { bake, cyl, group, instances } from '../../core/build.js';
import { clamp, easeOutBack, hash, resample } from '../../core/util.js';

export const BLUE = 0x2b62d9;
export const RED = 0xd9392b;

let proto = null;
let bandGeo = null;

function protos() {
  if (proto) return;
  const g = group(
    cyl(0.5, 0.5, 2.2, 0xb98a63, { y: 0.4, seg: 9 }),
    cyl(0.43, 0.43, 0.03, 0xe9cdb0, { y: 1.515, seg: 9, outline: false, cast: false }),
    cyl(0.24, 0.24, 0.035, 0xd9b592, { y: 1.52, seg: 9, outline: false, cast: false }),
  );
  proto = bake(g);
  bandGeo = new THREE.CylinderGeometry(0.525, 0.525, 0.36, 9, 1, true);
  bandGeo.translate(0, 0.94, 0);
}

const _c = new THREE.Color();
const _d = new THREE.Object3D();

/**
 * Desert log fence: slim tall posts (unit proto of radius 0.5, height 1.5 above ground, scaled per post),
 * a fatter taller post every few posts, coloured band at mid height.
 * Same surface as core Fence: pts, times[], gone[], buildOver(), update(t), setBand(), bandColorAt(), shake().
 */
export class DFence {
  constructor(pts, o = {}) {
    protos();
    this.pts = o.raw ? pts.map((p) => [p[0], p[1]]) : resample(pts, o.spacing ?? 0.39, !!o.closed);
    if (o.closed && !o.raw) this.pts.pop();
    const n = this.pts.length;
    this.n = n;
    this.times = new Array(n).fill(-1e9);
    this.gone = new Array(n).fill(1e9);
    this.wob = new Float32Array(n);
    this.w = new Float32Array(n);
    this.h = new Float32Array(n);
    const seed = o.seed ?? Math.round(this.pts[0][0] * 7 + this.pts[0][1] * 13);
    this.seed = seed;
    let next = Math.floor(hash(0, seed) * 5);
    for (let i = 0; i < n; i++) {
      const fat = o.fat === false ? false : o.fatAll || i === next;
      if (i === next) next += 5 + Math.floor(hash(i, seed + 9) * 5);
      this.w[i] = fat ? 0.5 + hash(i, seed + 2) * 0.05 : 0.32 + hash(i, seed + 2) * 0.04;
      this.h[i] = (fat ? 1.08 + hash(i, seed + 4) * 0.08 : 0.84 + hash(i, seed + 4) * 0.1) * (o.height ?? 1);
    }
    this.group = new THREE.Group();
    this.posts = instances(proto, n);
    this.group.add(this.posts);
    this.bandMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.bands = new THREE.InstancedMesh(bandGeo, this.bandMat, n);
    this.bands.frustumCulled = false;
    this.group.add(this.bands);
    this.band = o.band ?? BLUE;
    this.setBand(this.band);
    this._key = null;
  }

  setBand(color) {
    _c.set(color);
    for (let i = 0; i < this.n; i++) this.bands.setColorAt(i, _c);
    this.bands.instanceColor.needsUpdate = true;
    this.band = color;
  }

  bandColorAt(i, color) {
    this.bands.setColorAt(i, _c.set(color));
    this.bands.instanceColor.needsUpdate = true;
  }

  /** keys: [[t, frac], ...] monotonic; post i (within from..to) pops when frac passes its normalised index. */
  buildOver(keys, o = {}) {
    const from = o.from ?? 0;
    const to = o.to ?? this.n - 1;
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    for (let i = lo; i <= hi; i++) {
      const f = to === from ? 0 : (i - from) / (to - from);
      let t = keys[keys.length - 1][0];
      if (f <= keys[0][1]) t = keys[0][0];
      else {
        for (let k = 1; k < keys.length; k++) {
          if (f <= keys[k][1]) {
            const a = keys[k - 1];
            const b = keys[k];
            t = a[0] + ((f - a[1]) / Math.max(1e-6, b[1] - a[1])) * (b[0] - a[0]);
            break;
          }
        }
      }
      this.times[i] = t;
    }
    return this;
  }

  /** Index of the post nearest to (x, z). */
  nearest(x, z) {
    let best = 0;
    let bd = 1e9;
    for (let i = 0; i < this.n; i++) {
      const d = (this.pts[i][0] - x) ** 2 + (this.pts[i][1] - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  shake(i, amount) {
    if (i >= 0 && i < this.n) this.wob[i] = amount;
  }

  clearShake() {
    this.wob.fill(0);
  }

  update(t) {
    let key = 0;
    let live = false;
    for (let i = 0; i < this.n; i++) {
      const t0 = this.times[i];
      const g = this.gone[i];
      if (this.wob[i] || (t >= t0 && t < t0 + 0.3) || (t >= g && t < g + 0.2)) {
        live = true;
        break;
      }
      if (t >= t0 && t < g) key += i + 1;
    }
    if (!live && key === this._key) return;
    this._key = live ? null : key;
    const d = _d;
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[i];
      const t0 = this.times[i];
      let s = t < t0 ? 0 : easeOutBack(clamp((t - t0) / 0.24));
      if (t >= this.gone[i]) s = 1 - clamp((t - this.gone[i]) / 0.18);
      const w = this.wob[i];
      d.position.set(p[0], 0, p[1]);
      d.rotation.set(w ? Math.sin(t * 43 + i) * 0.1 * w : (hash(i, this.seed + 3) - 0.5) * 0.04, hash(i, this.seed + 1) * 6.28, w ? Math.cos(t * 37 + i * 2) * 0.1 * w : (hash(i, this.seed + 5) - 0.5) * 0.04);
      d.scale.set(this.w[i] * s, this.h[i] * (0.35 + 0.65 * s) * (s > 0 ? 1 : 0), this.w[i] * s);
      d.updateMatrix();
      this.posts.children[0].setMatrixAt(i, d.matrix);
      if (this.posts.children[1]) this.posts.children[1].setMatrixAt(i, d.matrix);
      d.scale.y = 0.9 * (0.35 + 0.65 * s) * (s > 0 ? 1 : 0);
      d.updateMatrix();
      this.bands.setMatrixAt(i, d.matrix);
    }
    this.posts.commit();
    this.bands.instanceMatrix.needsUpdate = true;
  }
}

/** Tight clump of posts (the head of a fence while it is being laid). Returns raw points around (0,0). */
export function clump(n = 9, r = 0.55, seed = 1) {
  const out = [[0, 0]];
  for (let i = 1; i < n; i++) {
    const a = i * 2.39996 + hash(i, seed) * 0.5;
    const d = r * Math.sqrt(i / n) * 1.25;
    out.push([Math.cos(a) * d, Math.sin(a) * d * 0.9]);
  }
  return out;
}
