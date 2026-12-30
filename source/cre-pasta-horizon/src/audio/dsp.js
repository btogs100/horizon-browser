// Tiny synthesis toolbox shared by sound effects and music. Works on plain Float32Arrays.
import { rng } from '../core/math.js';
export const TAU = Math.PI * 2;
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const buf = (sec, sr) => new Float32Array(Math.max(1, Math.round(sec * sr)));
/** State-variable filter over a whole buffer (trapezoidal, stable at any setting). type: lp | hp | bp. f may be a number or a function of t (seconds). */
export function svf(x, type, f, q, sr) {
  const fn = typeof f === 'function',
    k = 1 / q;
  let g = 0,
    a1 = 0,
    a2 = 0,
    a3 = 0,
    i1 = 0,
    i2 = 0;
  for (let i = 0; i < x.length; i++) {
    if (fn ? i % 16 === 0 : i === 0) {
      g = Math.tan(Math.PI * Math.min(0.46, Math.max(10, fn ? f(i / sr) : f) / sr));
      a1 = 1 / (1 + g * (g + k));
      a2 = g * a1;
      a3 = g * a2;
    }
    const v0 = x[i],
      v3 = v0 - i2,
      v1 = a1 * i1 + a2 * v3,
      v2 = i2 + a2 * i1 + a3 * v3;
    i1 = 2 * v1 - i1;
    i2 = 2 * v2 - i2;
    x[i] = type === 'lp' ? v2 : type === 'hp' ? v0 - k * v1 - v2 : v1;
  }
  return x;
}
export function noise(sec, sr, seed = 1) {
  const o = buf(sec, sr),
    R = rng(seed);
  for (let i = 0; i < o.length; i++) o[i] = R() * 2 - 1;
  return o;
}
/** Brownish noise: darker, for rumble and wind. */
export function brown(sec, sr, seed = 1) {
  const o = buf(sec, sr),
    R = rng(seed);
  let v = 0;
  for (let i = 0; i < o.length; i++) {
    v = v * 0.985 + (R() * 2 - 1) * 0.16;
    o[i] = v;
  }
  return o;
}
export const env = (x, fn, sr) => {
  for (let i = 0; i < x.length; i++) x[i] *= fn(i / sr);
  return x;
};
export const mix = (dst, src, at, g = 1) => {
  const n = Math.min(src.length, dst.length - at);
  for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * g;
  return dst;
};
export const norm = (x, peak = 0.9) => {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  return x;
};
/** Crossfades the end into the beginning so that a texture loops without a seam. */
export function seamless(x, fade, sr) {
  const f = Math.round(fade * sr),
    n = x.length - f,
    o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = x[i];
  for (let i = 0; i < f; i++) {
    const t = i / f;
    o[i] = x[i] * Math.sqrt(t) + x[n + i] * Math.sqrt(1 - t);
  }
  return o;
}
export function tone(sec, sr, f, shape = 'sine') {
  const o = buf(sec, sr);
  let p = 0;
  const fn = typeof f === 'function';
  for (let i = 0; i < o.length; i++) {
    p += (fn ? f(i / sr) : f) / sr;
    const q = p - Math.floor(p);
    o[i] =
      shape === 'sine'
        ? Math.sin(q * TAU)
        : shape === 'saw'
          ? q * 2 - 1
          : shape === 'square'
            ? q < 0.5
              ? 1
              : -1
            : 1 - 4 * Math.abs(q - 0.5);
  }
  return o;
}
export const add = (...l) => {
  const n = Math.max(...l.map((x) => x.length)),
    o = new Float32Array(n);
  for (const x of l) for (let i = 0; i < x.length; i++) o[i] += x[i];
  return o;
};
export const gain = (x, g) => {
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return x;
};
export const drive = (x, k) => {
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k);
  return x;
};

/** Band-limited saw or square (polyBLEP), for musical notes where naive shapes would whistle. */
export function osc(sec, sr, f, shape = 'saw', pw = 0.5, ph = 0) {
  const o = buf(sec, sr);
  const fn = typeof f === 'function';
  let p = ph;
  const bl = (t, dt) => (t < dt ? ((t /= dt), t + t - t * t - 1) : t > 1 - dt ? ((t = (t - 1) / dt), t * t + t + t + 1) : 0);
  for (let i = 0; i < o.length; i++) {
    const dt = (fn ? f(i / sr) : f) / sr;
    p += dt;
    if (p >= 1) p -= 1;
    if (shape === 'saw') o[i] = 2 * p - 1 - bl(p, dt);
    else {
      let q = p + 1 - pw;
      if (q >= 1) q -= 1;
      o[i] = 2 * p - 1 - bl(p, dt) - (2 * q - 1 - bl(q, dt));
    }
  }
  return o;
}
