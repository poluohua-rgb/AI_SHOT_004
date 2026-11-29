// Small helpers shared by the choreographed sequences.
import * as THREE from 'three';
import { resample } from '../core/util.js';
import { biped } from '../models/chars.js';

/**
 * Walker keys that travel along a polyline at constant speed between t0 and t1.
 * pts: [[x,z],...] (smoothed + resampled).  Returns [[t,x,z],...] for walker().
 */
export function alongKeys(pts, t0, t1, step = 0.6, closed = false) {
  const p = resample(pts, step, closed);
  return p.map((q, i) => [t0 + ((t1 - t0) * i) / (p.length - 1), q[0], q[1]]);
}

/**
 * Make fence posts pop in as a walker passes them: each post appears `delay` seconds after the moment
 * (within [t0,t1]) at which the walker is closest to it.
 */
export function trail(fence, walk, t0, t1, delay = 0.1, from = 0, to = fence.n - 1) {
  const samples = [];
  for (let t = t0; t <= t1 + 1e-6; t += 0.025) {
    const w = walk(t);
    samples.push([t, w.x, w.z]);
  }
  for (let i = from; i <= to; i++) {
    const p = fence.pts[i];
    let best = 1e9;
    let bt = t1;
    for (const s of samples) {
      const d = (s[1] - p[0]) ** 2 + (s[2] - p[1]) ** 2;
      if (d < best) {
        best = d;
        bt = s[0];
      }
    }
    fence.times[i] = bt + delay;
  }
  return fence;
}

/** Hide (permanently, from time t) every post of a fence that lies strictly inside polygon test fn. */
export function removeWhere(fence, t, test) {
  for (let i = 0; i < fence.n; i++) if (test(fence.pts[i][0], fence.pts[i][1], i)) fence.gone[i] = t;
}

/** Screen-fraction → ground position for a camera {tx,tz,dist,pitch} (ignores perspective). */
export function at(cam, fx, fy) {
  const w = 0.272 * cam[2];
  const h = (w * 866) / 440 / Math.sin((cam[3] * Math.PI) / 180);
  return [cam[0] + (fx - 0.5) * w, cam[1] + (fy - 0.5) * h];
}

/**
 * A villager that can pick up a tool: two bipeds in one group.
 *   v.use(withTool, poseArgs)
 */
export function person(opts, tool) {
  const plain = biped(opts);
  const tooled = biped({ ...opts, tool });
  const g = new THREE.Group();
  g.add(plain, tooled);
  g.use = (withTool, p) => {
    plain.visible = !withTool;
    tooled.visible = withTool;
    (withTool ? tooled : plain).pose(p);
  };
  return g;
}

export const LOOKS = {
  blond: { shirt: 0xcfa46a, pants: 0x6a4b33, hair: 0xe3c27e, skin: 0xf0c9a0 },
  dark: { shirt: 0xe8e2d6, pants: 0x3a3a44, hair: 0x2a2422 },
  brown: { shirt: 0xe8e2d6, pants: 0x4a4038, hair: 0x6a4026, beard: 0x6a4026 },
  white: { shirt: 0xd8d2c6, pants: 0x4a4038, hair: 0xf2f0ea, beard: 0xf2f0ea, skin: 0xe9b48f },
};
