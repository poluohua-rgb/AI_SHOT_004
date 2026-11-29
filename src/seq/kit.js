// Small helpers shared by the choreographed sequences.
import { resample } from '../core/util.js';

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
