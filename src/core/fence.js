import * as THREE from 'three';
import { bake, cyl, group, instances, M } from './build.js';
import { clamp, easeOutBack, hash, resample } from './util.js';

export const BLUE = 0x2b62d9;
export const RED = 0xd9392b;

/** Posts are this much fatter / taller than the unit proto (measured against the king in the reference). */
export const FAT = 1.38;
const TALL = 1.32;

let postProto = null;
let bandGeo = null;

function protos() {
  if (postProto) return;
  const g = group(cyl(0.27, 0.27, 1.7, 0xb5825c, { y: 0.15, seg: 10 }), cyl(0.235, 0.235, 0.03, 0xecc7a6, { y: 1.012, seg: 10, outline: false, cast: false }));
  postProto = bake(g);
  bandGeo = new THREE.CylinderGeometry(0.285, 0.285, 0.3, 10, 1, true);
  bandGeo.translate(0, 0.36, 0);
}

/** Hex-packed cluster of post positions around (cx, cz): the little log rafts / fence end-caps. */
export function clusterPts(cx, cz, rings = 2, d = 0.5) {
  const out = [[cx, cz]];
  for (let q = -rings; q <= rings; q++) {
    for (let r = -rings; r <= rings; r++) {
      if (!q && !r) continue;
      if (Math.abs(q + r) > rings) continue;
      out.push([cx + d * FAT * (q + r * 0.5), cz + d * FAT * r * 0.866]);
    }
  }
  return out;
}

/**
 * A run of wooden fence posts with a coloured band (the trail the king lays).
 *
 *   const f = new Fence(pts, { closed, band: BLUE, spacing: 0.52, raw: false, sink: 0 });
 *   parent.add(f.group);
 *   f.buildOver([[t0, 0], [t1, 1]]);   // fraction of the run built over time (posts pop in order)
 *   f.update(t);                        // every frame
 *
 * pts: [[x,z],...] control points (Catmull-Rom smoothed + resampled unless o.raw).
 * f.pts = final post positions; f.times[i] = pop-in time of post i (edit freely);
 * f.bandColorAt(i, color) recolours one band; f.setBand(color) all; f.shake(i, amount) wobbles a post.
 */
export class Fence {
  constructor(pts, o = {}) {
    protos();
    this.o = o;
    this.pts = o.raw ? pts.map((p) => [p[0], p[1]]) : resample(pts, o.spacing ?? 0.52 * FAT, !!o.closed);
    if (o.closed && !o.raw) this.pts.pop();
    const n = this.pts.length;
    this.n = n;
    this.times = new Array(n).fill(-1e9);
    this.gone = new Array(n).fill(1e9);
    this.wob = new Float32Array(n);
    this.group = new THREE.Group();
    this.posts = instances(postProto, n);
    this.group.add(this.posts);
    this.bandMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.bands = new THREE.InstancedMesh(bandGeo, this.bandMat, n);
    this.bands.frustumCulled = false;
    this.group.add(this.bands);
    this._c = new THREE.Color();
    this._d = new THREE.Object3D();
    this.setBand(o.band ?? BLUE);
    this.sink = o.sink ?? 0;
    this.seed = o.seed ?? Math.round(this.pts[0][0] * 7 + this.pts[0][1] * 13);
    this._settled = false;
    this._lastT = null;
    this.maxT = -1e9;
    this.update(0, true);
  }

  setBand(color) {
    this._c.set(color);
    for (let i = 0; i < this.n; i++) this.bands.setColorAt(i, this._c);
    this.bands.instanceColor.needsUpdate = true;
  }

  bandColorAt(i, color) {
    this.bands.setColorAt(i, this._c.set(color));
    this.bands.instanceColor.needsUpdate = true;
  }

  /** keys: [[t, frac], ...] monotonic. Post i pops in when frac passes i/(n-1). */
  buildOver(keys, o = {}) {
    const n = this.n;
    const from = o.from ?? 0;
    const to = o.to ?? n - 1;
    for (let i = from; i <= to; i++) {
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
    this._settled = false;
    return this;
  }

  /** All posts pop at time t (optionally staggered outward from index `from`). */
  appearAt(t, stagger = 0, from = 0) {
    for (let i = 0; i < this.n; i++) this.times[i] = t + Math.abs(i - from) * stagger;
    this._settled = false;
    return this;
  }

  shake(i, amount) {
    if (i >= 0 && i < this.n) {
      this.wob[i] = amount;
      this._settled = false;
    }
  }

  update(t, force) {
    const d = this._d;
    let maxT = -1e9;
    let minGone = 1e9;
    let anyWob = false;
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[i];
      const t0 = this.times[i];
      if (t0 > maxT && t0 < 1e8) maxT = t0;
      if (this.gone[i] < minGone) minGone = this.gone[i];
      let s = t < t0 ? 0 : easeOutBack(clamp((t - t0) / 0.22));
      if (t >= this.gone[i]) s = 0;
      const hj = 0.94 + hash(i, this.seed) * 0.12;
      const w = this.wob[i];
      if (w) anyWob = true;
      d.position.set(p[0], -this.sink + (s < 1 ? (1 - s) * 0.25 : 0), p[1]);
      d.rotation.set(w ? Math.sin(t * 43 + i) * 0.1 * w : (hash(i, this.seed + 3) - 0.5) * 0.05, hash(i, this.seed + 1) * 6.28, w ? Math.cos(t * 37 + i * 2) * 0.1 * w : (hash(i, this.seed + 5) - 0.5) * 0.05);
      d.scale.set(s * FAT, s * hj * TALL, s * FAT);
      d.updateMatrix();
      this.posts.children[0].setMatrixAt(i, d.matrix);
      if (this.posts.children[1]) this.posts.children[1].setMatrixAt(i, d.matrix);
      this.bands.setMatrixAt(i, d.matrix);
    }
    this.posts.commit();
    this.bands.instanceMatrix.needsUpdate = true;
    this.maxT = maxT;
    this.minGone = minGone;
    this._settled = !anyWob;
    this._lastT = t;
  }

  clearShake() {
    this.wob.fill(0);
  }
}

/** Convenience: fence material colour helper for external use. */
export const bandMaterial = (c) => M(c);
