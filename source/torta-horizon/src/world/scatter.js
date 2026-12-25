// Decides what grows and stands in each 256 m chunk. Deterministic: the same chunk always comes back the same.
import { rng, clamp, sat, hash2i, Noise } from '../core/math.js';
import { townSDF } from './terrain.js';
import { decodeTrails } from './world.js';

export const CHUNK = 256;
/** Plant catalog: spacing in meters, size range, slope limit, how far to stay off roads, collision radius. */
export const PLANTS = {
  palm: { d: 13, s: [0.8, 1.35], slope: 0.5, road: 2.6, col: 0.22 },
  ceiba: { d: 11, s: [0.75, 1.5], slope: 0.75, road: 3.4, col: 0.55 },
  banana: { d: 9, s: [0.8, 1.3], slope: 0.6, road: 2.4, col: 0 },
  fern: { d: 4.6, s: [0.7, 1.5], slope: 0.9, road: 1.4, col: 0, near: 1 },
  pine: { d: 9, s: [0.7, 1.45], slope: 0.85, road: 3, col: 0.3 },
  mesquite: { d: 19, s: [0.8, 1.35], slope: 0.5, road: 3.2, col: 0.26 },
  jacaranda: { d: 34, s: [0.85, 1.25], slope: 0.4, road: 3.4, col: 0.28 },
  bush: { d: 11, s: [0.6, 1.4], slope: 0.8, road: 1.6, col: 0 },
  cardon: { d: 23, s: [0.75, 1.5], slope: 0.6, road: 2.4, col: 0.36 },
  candelabro: { d: 27, s: [0.8, 1.3], slope: 0.6, road: 2.6, col: 0.5 },
  nopal: { d: 17, s: [0.7, 1.4], slope: 0.7, road: 1.8, col: 0 },
  agave: { d: 13, s: [0.7, 1.4], slope: 0.7, road: 1.5, col: 0 },
  ocotillo: { d: 24, s: [0.8, 1.3], slope: 0.6, road: 1.8, col: 0 },
  rock: { d: 21, s: [0.5, 2.3], slope: 1.6, road: 2.2, col: 0.75 },
};
export const PLANT_IDS = Object.keys(PLANTS);
/** Rough heights in meters at size 1, used to keep crowns out of bridges. */
const TALL = { palm: 10, ceiba: 14, banana: 4, pine: 15, mesquite: 6, jacaranda: 8, cardon: 7, candelabro: 6, nopal: 2.4 };

export class Scatter {
  constructor(region, baked, data) {
    this.r = region;
    this.d = data;
    this.N = new Noise(region.seed + 99);
    this.biomes = Object.values(region.biomes);
    this.towns = region.towns || [];
    this.flats = (region.features || []).filter((f) => f.type === 'flat');
    this.clear = region.clearings || [];
    // off-road courses and bridge decks as segments in 32 m cells, so that nothing grows on or through them
    this.tg = new Map();
    this.bg = new Map();
    const add = (g, ax, az, bx, bz, pad, ...more) => {
      for (let j = Math.floor((Math.min(az, bz) - pad) / 32); j <= Math.floor((Math.max(az, bz) + pad) / 32); j++)
        for (let k = Math.floor((Math.min(ax, bx) - pad) / 32); k <= Math.floor((Math.max(ax, bx) + pad) / 32); k++) {
          const key = k * 4096 + j;
          if (!g.has(key)) g.set(key, []);
          g.get(key).push([ax, az, bx - ax, bz - az, ...more]);
        }
    };
    for (const t of Object.values(decodeTrails(baked)))
      for (let i = 0; i < t.length - (t.closed ? 0 : 1); i++) {
        const a = t[i],
          b = t[(i + 1) % t.length];
        add(this.tg, a[0], a[2], b[0], b[2], 9);
      }
    for (const e of data.roads.edges)
      for (let i = 0; i < e.n - 1; i++)
        if (e.br[i] || e.br[i + 1])
          add(this.bg, e.x[i], e.z[i], e.x[i + 1], e.z[i + 1], 18, e.half, Math.min(e.y[i], e.y[i + 1]));
  }
  /** Would something `tall` meters high, standing at height y, reach a bridge deck above it? */
  bridge(x, z, y, tall) {
    for (const [ax, az, dx, dz, half, deck] of this.bg.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)) || []) {
      if (deck - y > tall) continue;
      const u = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      if (Math.hypot(x - ax - dx * u, z - az - dz * u) < half + 2 + tall * 0.24) return true;
    }
    return false;
  }
  /** Distance to the nearest off-road course, or 99 when there is none within a few meters. */
  trail(x, z) {
    let d = 99;
    for (const [ax, az, dx, dz] of this.tg.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)) || []) {
      const u = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u));
    }
    return d;
  }
  h(x, z) {
    const { n, cell, origin: o, H } = this.d;
    const u = clamp((x - o) / cell, 0, n - 1.001),
      v = clamp((z - o) / cell, 0, n - 1.001),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      k = j * n + i;
    const a = H[k],
      b = H[k + 1],
      c = H[k + n],
      d = H[k + n + 1];
    return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
  }
  /** extra: planted trees from towns, [x, z, plant id]. They are always kept, whatever the density setting. */
  chunk(cx, cz, extra = []) {
    const { d, r } = this;
    const x0 = -r.size / 2 + cx * CHUNK,
      z0 = -r.size / 2 + cz * CHUNK;
    const nb = this.biomes.length;
    const lists = PLANT_IDS.map(() => []);
    const R = rng(hash2i(cx, cz, r.seed) * 4294967295);
    const towns = this.towns.filter((t) => Math.hypot(t.x - x0 - CHUNK / 2, t.z - z0 - CHUNK / 2) < 900);
    const rd = (x, z) => {
      const u = clamp((x - d.origin) / d.cell, 0, d.n - 1.001),
        v = clamp((z - d.origin) / d.cell, 0, d.n - 1.001),
        k = (v | 0) * d.n + (u | 0),
        f = u - (u | 0),
        g = v - (v | 0),
        q = d.roadDist;
      return (q[k] * (1 - f) + q[k + 1] * f) * (1 - g) + (q[k + d.n] * (1 - f) + q[k + d.n + 1] * f) * g;
    };
    PLANT_IDS.forEach((id, pi) => {
      const P = PLANTS[id];
      let any = 0;
      const w = this.biomes.map((b) => {
        const v = b.plants[id] || 0;
        any += v;
        return v;
      });
      const row = id === 'agave' ? this.biomes.map((b) => b.plants.agaveRow || 0) : null;
      if (row) any += row.reduce((a, b) => a + b, 0);
      if (!any) return;
      const n = Math.ceil(CHUNK / P.d),
        st = CHUNK / n;
      const L = lists[pi];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = x0 + (i + R()) * st,
            z = z0 + (j + R()) * st,
            q = R(),
            q2 = R(),
            q3 = R();
          const bi =
            clamp(Math.round((z + r.size / 2) / 8), 0, d.bwN - 1) * d.bwN + clamp(Math.round((x + r.size / 2) / 8), 0, d.bwN - 1);
          let p = 0;
          for (let b = 0; b < nb; b++) p += (w[b] * d.bw[bi * nb + b]) / 255;
          if (p <= 0) continue;
          const cl = this.N.fbm(x * 0.009 + pi * 7, z * 0.009, 2);
          p *= sat(0.62 + cl * 1.5);
          if (q > p) continue;
          const y = this.h(x, z);
          if (y < (id === 'palm' ? 1.3 : 2.6)) continue;
          if (y > 610 && id !== 'rock') continue;
          const sx = this.h(x + 1.5, z) - this.h(x - 1.5, z),
            sz = this.h(x, z + 1.5) - this.h(x, z - 1.5),
            sl = Math.hypot(sx, sz) / 3;
          if (sl > P.slope) continue;
          if (id !== 'rock' && sl > 0.45 && q2 < sl - 0.3) continue;
          if (rd(x, z) < P.road || this.trail(x, z) < (P.col ? 7.4 : 4.2)) continue;
          let skip = false;
          for (const t of towns)
            if (townSDF(t, x, z) < 14) {
              skip = true;
              break;
            }
          if (!skip)
            for (const f of this.flats)
              if (Math.hypot(x - f.x, z - f.z) < f.r * (f.id === 'festival' ? 1.02 : 0.96)) {
                skip = true;
                break;
              }
          if (!skip)
            for (const c of this.clear)
              if (Math.hypot(x - c.x, z - c.z) < c.r) {
                skip = true;
                break;
              }
          if (skip) continue;
          const s = P.s[0] + (P.s[1] - P.s[0]) * q3 * (0.6 + 0.4 * q2);
          if (P.col && rd(x, z) < P.road + P.col * s) continue;
          if (this.bridge(x, z, y, (TALL[id] ?? 2.5) * s)) continue;
          L.push(x, y - 0.06 - sl * (id === 'rock' ? 0.35 : 0.22) * s, z, s, R() * 6.2832, q2);
        }
    });
    // cultivated agave: straight blue-green rows on the plains
    const ai = PLANT_IDS.indexOf('agave');
    const F = this.biomes.map((b) => b.plants.agaveRow || 0);
    if (F.some(Boolean)) {
      const sp = 3.4;
      for (let j = 0; j < CHUNK / sp; j++)
        for (let i = 0; i < CHUNK / 2.6; i++) {
          const x = x0 + (i + 0.5) * 2.6,
            z = z0 + (j + 0.5) * sp;
          const fx = Math.floor((x + 90) / 180),
            fz = Math.floor((z + 40) / 140);
          if (hash2i(fx, fz, 5) > 0.17) continue;
          const ux = x + 90 - fx * 180,
            uz = z + 40 - fz * 140;
          if (ux < 9 || ux > 171 || uz < 9 || uz > 131) continue;
          const bi =
            clamp(Math.round((z + r.size / 2) / 8), 0, d.bwN - 1) * d.bwN + clamp(Math.round((x + r.size / 2) / 8), 0, d.bwN - 1);
          let p = 0;
          for (let b = 0; b < nb; b++) p += (F[b] * d.bw[bi * nb + b]) / 255;
          if (p < 0.55) continue;
          if (rd(x, z) < 3 || this.trail(x, z) < 5) continue;
          const y = this.h(x, z);
          if (y < 4) continue;
          let skip = false;
          for (const t of towns)
            if (townSDF(t, x, z) < 60) {
              skip = true;
              break;
            }
          if (!skip)
            for (const f of this.flats)
              if (Math.hypot(x - f.x, z - f.z) < f.r * 1.05) {
                skip = true;
                break;
              }
          if (skip) continue;
          const sl = Math.abs(this.h(x + 2, z) - this.h(x - 2, z)) + Math.abs(this.h(x, z + 2) - this.h(x, z - 2));
          if (sl > 0.9) continue;
          const q = hash2i(i + cx * 997, j + cz * 991, 3);
          if (q > 0.93) continue;
          lists[ai].push(x + (q - 0.5) * 0.4, y - 0.03, z, 0.72 + q * 0.3, q * 40, 0.3 + q * 0.6);
        }
    }
    const planted = lists.map((L) => L.length);
    for (const [x, z, id] of extra) {
      const k = PLANT_IDS.indexOf(id);
      if (k < 0 || x < x0 || z < z0 || x >= x0 + CHUNK || z >= z0 + CHUNK) continue;
      lists[k].push(x, this.h(x, z) - 0.02, z, 0.9 + hash2i(x * 10, z * 10, 4) * 0.35, hash2i(x * 10, z * 10, 6) * 6.28, 0.5);
    }
    let tot = 0;
    for (const L of lists) tot += L.length / 6;
    const I = new Float32Array(tot * 4),
      M = new Uint8Array(tot * 4),
      order = [];
    lists.forEach((L, k) => {
      for (let i = 0; i < L.length; i += 6) order.push([k, i, i >= planted[k] ? -1 : hash2i(i, k, cx * 31 + cz)]);
    });
    order.sort((a, b) => a[2] - b[2]);
    order.forEach(([k, i], o) => {
      const L = lists[k];
      I[o * 4] = L[i];
      I[o * 4 + 1] = L[i + 1];
      I[o * 4 + 2] = L[i + 2];
      I[o * 4 + 3] = L[i + 3];
      M[o * 4] = k;
      M[o * 4 + 1] = ((L[i + 4] / 6.2832) % 1) * 255;
      M[o * 4 + 2] = L[i + 5] * 255;
      M[o * 4 + 3] = (o / Math.max(1, tot)) * 255;
    });
    let lo = 1e9,
      hi = -1e9;
    for (let j = 0; j <= 8; j++)
      for (let i = 0; i <= 8; i++) {
        const h = this.h(x0 + i * 32, z0 + j * 32);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
    return { cx, cz, n: tot, inst: I, meta: M, lo, hi, buffers: [I.buffer, M.buffer] };
  }
}
