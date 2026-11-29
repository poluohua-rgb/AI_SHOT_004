export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (u) => u * u * (3 - 2 * u);
export const easeOut = (u) => 1 - (1 - u) * (1 - u) * (1 - u);
export const easeIn = (u) => u * u * u;
export const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const easeOutBack = (u) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

/** Pop-in scale: 0 before t0, overshoots, settles at 1 after `dur`. */
export const pop = (t, t0, dur = 0.25) => (t < t0 ? 0 : easeOutBack(clamp((t - t0) / dur)));
/** 1 inside [a,b] with soft edges of width e, else 0. */
export const window01 = (t, a, b, e = 0.15) => Math.min(seg(t, a, a + e), 1 - seg(t, b - e, b));
/** 0→1→0 bump over [a,b]. */
export const bump = (t, a, b) => Math.sin(Math.PI * seg(t, a, b));

const EASES = { lin: (u) => u, smooth, out: easeOut, in: easeIn, inout: easeInOut, back: easeOutBack, step: () => 0 };

/**
 * Keyframe track. keys: [[time, value, ease?], ...] where value is a number or an array of numbers.
 * `ease` (default 'lin') names the easing used to reach THIS key from the previous one.
 * Returns fn(t) → interpolated value (clamped outside the key range).
 */
export function track(keys) {
  const isArr = Array.isArray(keys[0][1]);
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    const last = keys[keys.length - 1];
    if (t >= last[0]) return last[1];
    let i = 1;
    while (keys[i][0] < t) i++;
    const a = keys[i - 1];
    const b = keys[i];
    const u = (EASES[b[2] || 'lin'] || EASES.lin)((t - a[0]) / (b[0] - a[0]));
    if (!isArr) return lerp(a[1], b[1], u);
    return a[1].map((v, k) => lerp(v, b[1][k], u));
  };
}

/** Integer counter track (HUD numbers). */
export function counter(keys) {
  const f = track(keys);
  return (t) => Math.round(f(t));
}

/** Deterministic PRNG (mulberry32). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable hash → [0,1) for index-based variation. */
export const hash = (i, s = 0) => {
  const x = Math.sin(i * 127.1 + s * 311.7 + 0.123) * 43758.5453;
  return x - Math.floor(x);
};

/** Catmull-Rom resample of a 2D polyline [[x,z],...] into points spaced ~step apart. */
export function resample(pts, step = 0.25, closed = false) {
  const n = pts.length;
  const get = (i) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  const dense = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    const d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const k = Math.max(2, Math.ceil(d / (step * 0.25)));
    for (let j = 0; j < k; j++) {
      const u = j / k;
      const u2 = u * u;
      const u3 = u2 * u;
      dense.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3),
      ]);
    }
  }
  if (!closed) dense.push(pts[n - 1]);
  else dense.push(dense[0]);
  const out = [dense[0]];
  let acc = 0;
  for (let i = 1; i < dense.length; i++) {
    let a = dense[i - 1];
    const b = dense[i];
    let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (acc + d >= step) {
      const u = (step - acc) / d;
      a = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
      out.push(a);
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      acc = 0;
    }
    acc += d;
  }
  return out;
}

/**
 * Timed walker. keys: [[t, x, z, faceDeg?], ...]. The actor moves in a straight line between keys
 * (Catmull-Rom smoothed when opts.smooth). Two consecutive keys at the same position = standing still.
 * Optional 4th element: heading in degrees to face while standing at that key.
 * Returns fn(t) → {x, z, angle, moving, dist}:
 *   angle = rotation.y so that local +Z faces the travel direction (0 = facing +Z, i.e. toward the camera),
 *   dist  = cumulative distance travelled (use as walk-cycle phase).
 */
export function walker(keys, opts = {}) {
  const n = keys.length - 1;
  const cum = [0];
  const dir = [null];
  for (let i = 1; i <= n; i++) {
    const dx = keys[i][1] - keys[i - 1][1];
    const dz = keys[i][2] - keys[i - 1][2];
    const d = Math.hypot(dx, dz);
    cum.push(cum[i - 1] + d);
    dir.push(d > 1e-4 ? Math.atan2(dx, dz) : keys[i][3] !== undefined ? keys[i][3] * DEG : null);
  }
  for (let i = 1; i <= n; i++) if (dir[i] === null) dir[i] = dir[i - 1];
  for (let i = n - 1; i >= 0; i--) if (dir[i] === null) dir[i] = dir[i + 1];
  if (dir[0] === null) dir.fill(opts.angle || 0);
  const turn = opts.turn || 0.22;
  const cr = (p0, a, b, p3, u) => {
    const u2 = u * u;
    const u3 = u2 * u;
    return 0.5 * (2 * a + (-p0 + b) * u + (2 * p0 - 5 * a + 4 * b - p3) * u2 + (-p0 + 3 * a - 3 * b + p3) * u3);
  };
  const fn = (t) => {
    if (t <= keys[0][0]) return { x: keys[0][1], z: keys[0][2], angle: dir[1 > n ? 0 : 1], moving: false, dist: 0 };
    if (t >= keys[n][0]) return { x: keys[n][1], z: keys[n][2], angle: dir[n], moving: false, dist: cum[n] };
    let i = 1;
    while (keys[i][0] < t) i++;
    const a = keys[i - 1];
    const b = keys[i];
    const u = (t - a[0]) / (b[0] - a[0]);
    let x;
    let z;
    let angle = dir[i];
    const moving = cum[i] - cum[i - 1] > 1e-4;
    if (opts.smooth && moving) {
      const p0 = keys[Math.max(0, i - 2)];
      const p3 = keys[Math.min(n, i + 1)];
      x = cr(p0[1], a[1], b[1], p3[1], u);
      z = cr(p0[2], a[2], b[2], p3[2], u);
      const e = 0.02;
      const u2 = Math.min(1, u + e);
      const u1 = Math.max(0, u - e);
      const dx = cr(p0[1], a[1], b[1], p3[1], u2) - cr(p0[1], a[1], b[1], p3[1], u1);
      const dz = cr(p0[2], a[2], b[2], p3[2], u2) - cr(p0[2], a[2], b[2], p3[2], u1);
      if (dx * dx + dz * dz > 1e-10) angle = Math.atan2(dx, dz);
    } else {
      x = lerp(a[1], b[1], u);
      z = lerp(a[2], b[2], u);
      const k = clamp((t - a[0]) / turn);
      if (k < 1 && i > 1) {
        let d = dir[i] - dir[i - 1];
        while (d > Math.PI) d -= TAU;
        while (d < -Math.PI) d += TAU;
        angle = dir[i - 1] + d * smooth(k);
      }
    }
    return { x, z, angle, moving, dist: lerp(cum[i - 1], cum[i], u) };
  };
  fn.keys = keys;
  return fn;
}

/** Point in polygon (2D [[x,z],...]). */
export function inPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Arc of points (handy for fences). a0/a1 in degrees, 0° = +X, 90° = +Z. */
export function arc(cx, cz, r, a0, a1, n = 16, rz = r) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n) * DEG;
    out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * rz]);
  }
  return out;
}
