// Decides what grows and stands in each 256 m chunk. Deterministic: the same chunk always comes back the same.
import { rng, clamp, sat, hash2i, Noise } from '../core/math.js';
import { townSDF, overLake } from './terrain.js';
import { decodeTrails } from './world.js';

export const CHUNK = 256;
/** Plant catalog: spacing in meters, size range, slope limit, how far to stay off roads, collision radius. */
export const PLANTS = {
  spruce: { d: 7.6, s: [0.62, 1.45], slope: 0.95, road: 3, col: 0.3, y: [230, 300, 610, 690] },
  aspen: { d: 6.6, s: [0.72, 1.35], slope: 0.7, road: 3, col: 0.17, y: [190, 235, 480, 560] },
  ponderosa: { d: 14, s: [0.8, 1.4], slope: 0.7, road: 3.2, col: 0.36, y: [80, 110, 330, 420] },
  cottonwood: { d: 46, s: [0.85, 1.35], slope: 0.4, road: 4, col: 0.5, y: [0, 0, 150, 190] },
  juniper: { d: 15, s: [0.7, 1.35], slope: 0.8, road: 2.4, col: 0.24, y: [90, 120, 330, 400] },
  oakbrush: { d: 9.5, s: [0.65, 1.4], slope: 0.8, road: 2, col: 0, y: [95, 125, 320, 390] },
  sage: { d: 6.4, s: [0.6, 1.35], slope: 0.7, road: 1.5, col: 0 },
  yucca: { d: 13, s: [0.7, 1.35], slope: 0.7, road: 1.6, col: 0 },
  bale: { d: 40, s: [0.95, 1.08], slope: 0.12, road: 4, col: 0.72 },
  corn: { d: 40, s: [0.85, 1.1], slope: 0.2, road: 3, col: 0 },
  deadwood: { d: 25, s: [0.7, 1.3], slope: 0.7, road: 3, col: 0.16, y: [300, 380, 640, 700] },
  rock: { d: 21, s: [0.5, 2.3], slope: 1.6, road: 2.2, col: 0.75 },
};
export const PLANT_IDS = Object.keys(PLANTS);
/** Rough heights in meters at size 1, used to keep crowns out of bridges. */
const TALL = { spruce: 16, aspen: 11, ponderosa: 16, cottonwood: 12, juniper: 4, oakbrush: 2.6, deadwood: 8 };

export class Scatter {
  constructor(region, baked, data) {
    this.r = region;
    this.d = data;
    this.N = new Noise(region.seed + 99);
    this.biomes = Object.values(region.biomes);
    this.towns = region.towns || [];
    this.flats = (region.features || []).filter((f) => f.type === 'flat');
    this.clear = region.clearings || [];
    this.lakes = data.lakes || [];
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
          if (P.y) {
            // every tree has its own band of altitude, with soft, wandering edges
            const yy = y + cl * 90;
            if (q3 > sat((yy - P.y[0]) / (P.y[1] - P.y[0] + 0.01)) || q3 > sat((P.y[3] - yy) / (P.y[3] - P.y[2]))) continue;
          }
          if (this.lakes.length && this.lakes.some((l) => overLake(l, x, z, 1.3) && y < l.y + 0.9)) continue;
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
    // farm fields on the plains: round bales on mown hay, and rows of standing corn
    const F = this.biomes.map((b) => b.plants.hayRow || 0);
    if (F.some(Boolean)) {
      const field = (x, z) => {
        const fx = Math.floor((x + 90) / 230),
          fz = Math.floor((z + 40) / 190),
          ux = x + 90 - fx * 230,
          uz = z + 40 - fz * 190;
        return ux < 12 || ux > 218 || uz < 12 || uz > 178 ? 1 : hash2i(fx, fz, 5);
      };
      const ok = (x, z, gap) => {
        const bi =
          clamp(Math.round((z + r.size / 2) / 8), 0, d.bwN - 1) * d.bwN + clamp(Math.round((x + r.size / 2) / 8), 0, d.bwN - 1);
        let p = 0;
        for (let b = 0; b < nb; b++) p += (F[b] * d.bw[bi * nb + b]) / 255;
        if (p < 0.5 || rd(x, z) < gap || this.trail(x, z) < gap + 3) return false;
        for (const t of towns) if (townSDF(t, x, z) < 60) return false;
        for (const f of this.flats) if (Math.hypot(x - f.x, z - f.z) < f.r * 1.15) return false;
        for (const c of this.clear) if (Math.hypot(x - c.x, z - c.z) < c.r + 2) return false;
        const sl = Math.abs(this.h(x + 2, z) - this.h(x - 2, z)) + Math.abs(this.h(x, z + 2) - this.h(x, z - 2));
        return sl < 0.8 && !this.lakes.some((l) => overLake(l, x, z, 1.6));
      };
      const ib = PLANT_IDS.indexOf('bale'),
        ic = PLANT_IDS.indexOf('corn');
      for (let j = 0; j < CHUNK / 26; j++)
        for (let i = 0; i < CHUNK / 30; i++) {
          const q = hash2i(i + cx * 997, j + cz * 991, 3),
            x = x0 + (i + 0.5) * 30 + (q - 0.5) * 14,
            z = z0 + (j + 0.5) * 26 + (hash2i(i, j + cz * 77 + cx, 9) - 0.5) * 9;
          const f = field(x, z);
          if (f > 0.2 || q > 0.82 || !ok(x, z, 5)) continue;
          lists[ib].push(x, this.h(x, z) - 0.05, z, 0.95 + q * 0.12, q * 40, q);
        }
      const sp = 1.75;
      for (let j = 0; j < CHUNK / sp; j++)
        for (let i = 0; i < CHUNK / 2.1; i++) {
          const x = x0 + (i + 0.5) * 2.1,
            z = z0 + (j + 0.5) * sp;
          const f = field(x, z);
          if (f < 0.2 || f > 0.285) continue;
          const q = hash2i(i + cx * 997, j + cz * 991, 4);
          if (q > 0.9 || !ok(x, z, 4)) continue;
          lists[ic].push(x + (q - 0.5) * 0.35, this.h(x, z) - 0.04, z, 0.85 + q * 0.28, q * 40, 0.2 + q * 0.7);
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
