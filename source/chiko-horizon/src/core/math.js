// Small maths + noise toolbox. No DOM, no Three.js: this file also runs in Node and in workers.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => sat((v - a) / (b - a));
export const smooth = (a, b, v) => {
  const t = sat((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const sign = (v) => (v < 0 ? -1 : 1);
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
export const wrapPi = (a) => {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
};
export const hypot2 = (x, y) => Math.sqrt(x * x + y * y);

/** Deterministic 32-bit RNG (mulberry32). */
export function rng(seed) {
  let a = (typeof seed === 'string' ? hashString(seed) : seed) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  f.gauss = () => {
    let u = 0,
      v = 0;
    while (!u) u = f();
    while (!v) v = f();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  };
  f.weighted = (items, w = (i) => i.weight) => {
    let sum = 0;
    for (const i of items) sum += w(i);
    let r = f() * sum;
    for (const i of items) {
      r -= w(i);
      if (r <= 0) return i;
    }
    return items[items.length - 1];
  };
  f.shuffle = (arr) => {
    const o = arr.slice();
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(f() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  };
  return f;
}
export function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function hash2i(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const G2 = [1, 1, -1, 1, 1, -1, -1, -1, 1.4142, 0, -1.4142, 0, 0, 1.4142, 0, -1.4142];

/** Seeded gradient noise in roughly [-1, 1] with fbm / ridged helpers. */
export class Noise {
  constructor(seed = 1) {
    const r = rng(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = p[i];
      p[i] = p[j];
      p[j] = t;
    }
    this.p = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
  }
  n(x, y) {
    const p = this.p;
    const xi = Math.floor(x),
      yi = Math.floor(y);
    const xf = x - xi,
      yf = y - yi;
    const X = xi & 255,
      Y = yi & 255;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const a = p[X] + Y,
      b = p[X + 1] + Y;
    const g00 = (p[a] & 7) << 1,
      g10 = (p[b] & 7) << 1,
      g01 = (p[a + 1] & 7) << 1,
      g11 = (p[b + 1] & 7) << 1;
    const n00 = G2[g00] * xf + G2[g00 + 1] * yf;
    const n10 = G2[g10] * (xf - 1) + G2[g10 + 1] * yf;
    const n01 = G2[g01] * xf + G2[g01 + 1] * (yf - 1);
    const n11 = G2[g11] * (xf - 1) + G2[g11 + 1] * (yf - 1);
    const a0 = n00 + u * (n10 - n00),
      b0 = n01 + u * (n11 - n01);
    return (a0 + v * (b0 - a0)) * 0.98;
  }
  fbm(x, y, oct = 4, gain = 0.5, lac = 2.03) {
    let s = 0,
      a = 1,
      t = 0;
    for (let i = 0; i < oct; i++) {
      s += a * this.n(x, y);
      t += a;
      a *= gain;
      x = x * lac + 17.3;
      y = y * lac - 9.1;
    }
    return s / t;
  }
  /** Ridged multifractal in [0, 1]: sharp crests, broad valleys. */
  ridged(x, y, oct = 5, gain = 0.5, lac = 2.07) {
    let s = 0,
      a = 1,
      t = 0,
      w = 1;
    for (let i = 0; i < oct; i++) {
      let v = 1 - Math.abs(this.n(x, y)) * 1.55;
      if (v < 0) v = 0;
      v *= v;
      s += a * v * w;
      t += a;
      w = sat(v * 1.6);
      a *= gain;
      x = x * lac - 5.7;
      y = y * lac + 11.9;
    }
    return s / t;
  }
  /** Rounded lumps in [0, 1]. */
  billow(x, y, oct = 3, gain = 0.45) {
    let s = 0,
      a = 1,
      t = 0;
    for (let i = 0; i < oct; i++) {
      s += a * Math.abs(this.n(x, y)) * 1.7;
      t += a;
      a *= gain;
      x = x * 2.1 + 3.1;
      y = y * 2.1 - 8.4;
    }
    return sat(s / t);
  }
}

/** Distance from point to segment; returns [dist, t]. Reuses the output array. */
export function distSeg(px, pz, ax, az, bx, bz, out) {
  const dx = bx - ax,
    dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = ax + dx * t - px,
    z = az + dz * t - pz;
  out[0] = Math.sqrt(x * x + z * z);
  out[1] = t;
  return out;
}

/** Centripetal-ish Catmull-Rom through [x, z] points, resampled at ~step meters. */
export function splineXZ(pts, step = 8, closed = false) {
  const n = pts.length;
  if (n < 2) return pts.map((p) => p.slice());
  const get = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  const out = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1),
      p1 = get(i),
      p2 = get(i + 1),
      p3 = get(i + 2);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const k = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k,
        t2 = t * t,
        t3 = t2 * t;
      const f = (a) =>
        0.5 *
        (2 * p1[a] +
          (-p0[a] + p2[a]) * t +
          (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 +
          (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1].slice(0, 2));
  return out;
}

/** Resample a polyline of N-component points to an even spacing (first two or x/z components define length). */
export function resample(pts, step, ix = 0, iz = 1) {
  if (pts.length < 2) return pts.map((p) => p.slice());
  const cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i][ix] - pts[i - 1][ix], pts[i][iz] - pts[i - 1][iz]));
  const total = cum[cum.length - 1];
  const n = Math.max(1, Math.round(total / step));
  const out = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const d = (total * i) / n;
    while (k < pts.length - 2 && cum[k + 1] < d) k++;
    const t = cum[k + 1] > cum[k] ? (d - cum[k]) / (cum[k + 1] - cum[k]) : 0;
    out.push(pts[k].map((v, c) => v + (pts[k + 1][c] - v) * t));
  }
  return out;
}

/** Laplacian smoothing with pinned ends. */
export function smoothPath(pts, iters = 4, w = 0.5, pin = 1) {
  let a = pts.map((p) => p.slice());
  for (let k = 0; k < iters; k++) {
    const b = a.map((p) => p.slice());
    for (let i = pin; i < a.length - pin; i++)
      for (let c = 0; c < a[i].length; c++) b[i][c] = a[i][c] * (1 - w) + (a[i - 1][c] + a[i + 1][c]) * 0.5 * w;
    a = b;
  }
  return a;
}

export function pointInPoly(x, z, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

export const hex = (h) => {
  const n = typeof h === 'string' ? parseInt(h.replace('#', ''), 16) : h;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const linToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
export const hexLin = (h) => hex(h).map(srgbToLin);
