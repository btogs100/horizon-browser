// Fields: a patchwork of crops laid over the farmland. Pure JS; built with the rest of the world, read by the ground shader and the crop carpet.
import { clamp, sat, smooth, hash2i } from '../core/math.js';
import { townSDF, overLake } from './terrain.js';

/** Crop ids as they are stored in the field map. `sp` = distance between rows, `st` = distance between plants in a row. */
export const CROPS = [
  null,
  { id: 'lavender', key: 'lavRow', sp: 1.9, st: 1.15, slope: 0.34 },
  { id: 'wheat', key: 'wheatRow', sp: 1.1, st: 1.1, slope: 0.42 },
  { id: 'sunflower', key: 'sunRow', sp: 1.5, st: 0.95, slope: 0.4 },
  { id: 'vine', key: 'vineRow', sp: 2.6, st: 1.25, slope: 0.5 },
  { id: 'stubble', key: 'stubRow', sp: 0.8, st: 0, slope: 0.3 },
  { id: 'grove', key: 'groveRow', sp: 7.5, st: 6.4, slope: 0.5 },
];
const SITE = 168,
  STEP = 8;

/**
 * One texel per 8 m: crop id, direction of the rows (0..255 = half a turn), a shade of its own for every field, and how much of the
 * ground is planted. The crop id reaches one texel further than the planted ground, so that edges can be drawn smoothly.
 */
export function buildFields(region, { n, origin: o, heightAt, roadDist, weightAt, lakes, riverWet }) {
  const out = new Uint8Array(n * n * 4),
    biomes = Object.values(region.biomes),
    W = CROPS.map((c) => biomes.map((b) => (c && b.plants[c.key]) || 0));
  if (!W.some((w) => w.some(Boolean))) return out;
  const S = region.seed,
    sites = new Map(),
    m = Math.ceil((n * STEP) / SITE);
  // every site is the middle of one field; what grows there depends on the land around it
  for (let j = -1; j <= m; j++)
    for (let i = -1; i <= m; i++) {
      const x = o + (i + 0.5 + (hash2i(i, j, S + 1) - 0.5) * 0.8) * SITE,
        z = o + (j + 0.5 + (hash2i(i, j, S + 2) - 0.5) * 0.8) * SITE;
      let q = hash2i(i, j, S + 3),
        crop = 0;
      for (let c = 1; c < CROPS.length && !crop; c++) {
        let p = 0;
        for (let b = 0; b < biomes.length; b++) if (W[c][b]) p += W[c][b] * weightAt(x, z, b);
        if (q < p) crop = c;
        q -= p;
      }
      sites.set(i * 4096 + j, { x, z, crop, a: hash2i(i, j, S + 4), s: hash2i(i, j, S + 5) });
    }
  const near = (x, z) => {
    const ci = Math.floor((x - o) / SITE),
      cj = Math.floor((z - o) / SITE);
    let a = null,
      da = 1e9,
      b = null,
      db = 1e9;
    for (let j = cj - 1; j <= cj + 1; j++)
      for (let i = ci - 1; i <= ci + 1; i++) {
        const t = sites.get(i * 4096 + j);
        if (!t) continue;
        const d = Math.hypot(t.x - x, t.z - z);
        if (d < da) {
          b = a;
          db = da;
          a = t;
          da = d;
        } else if (d < db) {
          b = t;
          db = d;
        }
      }
    // distance to the edge between two neighbors
    const e = a && b ? (db * db - da * da) / (2 * Math.hypot(a.x - b.x, a.z - b.z)) : 99;
    return [a, e];
  };
  const flats = (region.features || []).filter((f) => f.type === 'flat'),
    clear = region.clearings || [],
    pits = (region.features || []).filter((f) => f.type === 'pit'),
    cover = new Float32Array(n * n);
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++) {
      const x = o + i * STEP,
        z = o + j * STEP,
        [t, e] = near(x, z);
      if (!t || !t.crop) continue;
      const k = j * n + i,
        C = CROPS[t.crop];
      let grow = 0;
      for (let b = 0; b < biomes.length; b++) if (W[t.crop][b]) grow += weightAt(x, z, b);
      let c = Math.min(smooth(4, 13, e), smooth(0.35, 0.6, grow));
      if (c <= 0) continue;
      const h = heightAt(x, z);
      c = Math.min(c, smooth(5, 9, h));
      const sl = Math.hypot(heightAt(x + 7, z) - heightAt(x - 7, z), heightAt(x, z + 7) - heightAt(x, z - 7)) / 14;
      c = Math.min(c, smooth(C.slope, C.slope * 0.72, sl), smooth(3.5, 9.5, roadDist(x, z)));
      if (riverWet) c = Math.min(c, 1 - smooth(20, 120, riverWet[k]));
      if (c <= 0) continue;
      for (const w of region.towns || [])
        if (Math.abs(w.x - x) < 700 && Math.abs(w.z - z) < 700) c = Math.min(c, smooth(30, 46, townSDF(w, x, z)));
      for (const f of flats) c = Math.min(c, smooth(f.r * 1.04, f.r * 1.04 + 12, Math.hypot(x - f.x, z - f.z)));
      for (const f of pits) c = Math.min(c, smooth(f.r * 1.3, f.r * 1.3 + 12, Math.hypot(x - f.x, z - f.z)));
      for (const f of clear) c = Math.min(c, smooth(f.r, f.r + 7, Math.hypot(x - f.x, z - f.z)));
      for (const l of lakes || []) if (overLake(l, x, z, 1.7)) c = 0;
      if (c <= 0) continue;
      cover[k] = c;
      out[k * 4] = t.crop;
      out[k * 4 + 1] = t.a * 255;
      out[k * 4 + 2] = t.s * 255;
    }
  // bare spots smaller than a field are not worth a tractor
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++) {
      const k = j * n + i;
      if (!cover[k]) continue;
      let c = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) c += cover[k + b * n + a] > 0.5 ? 1 : 0;
      out[k * 4 + 3] = c < 3 ? 0 : cover[k] * 255;
    }
  const src = out.slice();
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++) {
      const k = j * n + i;
      if (src[k * 4]) continue;
      for (const d of [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1])
        if (src[(k + d) * 4 + 3]) {
          for (let c = 0; c < 3; c++) out[k * 4 + c] = src[(k + d) * 4 + c];
          break;
        }
    }
  return out;
}

/** Reads the field map. */
export class Fields {
  constructor(data) {
    this.f = data.fields;
    this.n = data.splatN;
    this.o = data.origin;
  }
  /** How much of the ground is planted here, 0..1, smoothly. */
  cover(x, z) {
    const n = this.n,
      u = clamp((x - this.o) / STEP, 0, n - 1.001),
      v = clamp((z - this.o) / STEP, 0, n - 1.001),
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      k = (j * n + i) * 4 + 3,
      f = this.f;
    return ((f[k] * (1 - a) + f[k + 4] * a) * (1 - b) + (f[k + n * 4] * (1 - a) + f[k + n * 4 + 4] * a) * b) / 255;
  }
  /** Index of the texel a point belongs to. */
  at(x, z) {
    return clamp(Math.round((z - this.o) / STEP), 0, this.n - 1) * this.n + clamp(Math.round((x - this.o) / STEP), 0, this.n - 1);
  }
  /** The crop under a point, or null. */
  crop(x, z) {
    return sat(this.cover(x, z)) > 0.5 ? CROPS[this.f[this.at(x, z) * 4]] : null;
  }
}
