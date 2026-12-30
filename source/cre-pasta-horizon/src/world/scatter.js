// Decides what grows and stands in each 256 m chunk. Deterministic: the same chunk always comes back the same.
import { rng, clamp, sat, hash2i, Noise } from '../core/math.js';
import { townSDF, overLake } from './terrain.js';
import { decodeTrails } from './world.js';
import { Fields, CROPS } from './fields.js';
import { borderOf } from './border.js';

export const CHUNK = 256;
/**
 * Plant catalog: spacing in meters, size range, slope limit, how far to stay off roads, collision radius.
 * `clump`: grows in patches. `hedge` and `open`: how much more or less often it grows between two fields than in the open.
 */
export const PLANTS = {
  fir: { d: 7.6, s: [0.62, 1.45], slope: 0.95, road: 3, col: 0.3, y: [215, 300, 600, 690] },
  larch: { d: 9, s: [0.7, 1.35], slope: 0.9, road: 3, col: 0.26, y: [215, 280, 610, 690] },
  chestnut: { d: 9.5, s: [0.75, 1.35], slope: 0.75, road: 3.6, col: 0.42, y: [90, 130, 340, 420] },
  plane: { d: 44, s: [0.85, 1.3], slope: 0.4, road: 3.6, col: 0.5, y: [0, 0, 210, 260] },
  holmoak: { d: 9.5, s: [0.55, 1.35], slope: 0.85, road: 2.8, col: 0.3, y: [8, 20, 270, 340], hedge: 2.6, open: 0.62 },
  stonepine: { d: 19, s: [0.8, 1.3], slope: 0.75, road: 3.2, col: 0.4, y: [4, 9, 190, 260] },
  cypress: { d: 12, s: [0.6, 1.25], slope: 0.6, road: 2.4, col: 0.32, y: [6, 14, 260, 320], hedge: 1.5, open: 0.12 },
  olive: { d: 21, s: [0.85, 1.3], slope: 0.6, road: 2.6, col: 0.32, y: [6, 14, 230, 300] },
  lemon: { d: 16, s: [0.9, 1.2], slope: 0.5, road: 2.2, col: 0.16 },
  palm: { d: 40, s: [0.8, 1.25], slope: 0.4, road: 2.6, col: 0.32, y: [2, 4, 60, 90] },
  broom: { d: 8, s: [0.6, 1.35], slope: 0.85, road: 1.8, col: 0, hedge: 1.6, open: 0.7 },
  oleander: { d: 22, s: [0.7, 1.2], slope: 0.5, road: 1.8, col: 0, y: [2, 5, 160, 210] },
  thyme: { d: 6.4, s: [0.6, 1.35], slope: 0.8, road: 1.5, col: 0 },
  poppy: { d: 3.6, s: [0.7, 1.3], slope: 0.6, road: 1.4, col: 0, clump: true },
  reed: { d: 7, s: [0.7, 1.25], slope: 0.3, road: 2.4, col: 0, y: [0.6, 1.2, 9, 12] },
  bale: { d: 40, s: [0.95, 1.08], slope: 0.3, road: 4, col: 0.72 },
  rock: { d: 21, s: [0.5, 2.3], slope: 1.6, road: 2.2, col: 0.75 },
};
export const PLANT_IDS = Object.keys(PLANTS);
/** Rough heights in meters at size 1, used to keep crowns out of bridges. */
const TALL = {
  fir: 14,
  larch: 13,
  chestnut: 10,
  plane: 12,
  holmoak: 6,
  stonepine: 11,
  cypress: 13,
  olive: 4.4,
  lemon: 3.2,
  palm: 9,
};

export class Scatter {
  constructor(region, baked, data) {
    this.border = borderOf(region);
    this.r = region;
    this.d = data;
    this.N = new Noise(region.seed + 99);
    this.biomes = Object.values(region.biomes);
    this.towns = region.towns || [];
    this.flats = (region.features || []).filter((f) => f.type === 'flat');
    this.clear = region.clearings || [];
    this.lakes = data.lakes || [];
    this.fields = new Fields(data);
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
    this.rows = this._avenues(region.avenues || []);
  }
  /** Roads lined with trees: `{ link: [a, b], id, gap, off, from, to }`, filed by chunk as [x, z, plant id]. */
  _avenues(list) {
    const out = new Map(),
      { roadDist, n, cell, origin: o } = this.d,
      free = (x, z) => roadDist[clamp(Math.round((z - o) / cell), 0, n - 1) * n + clamp(Math.round((x - o) / cell), 0, n - 1)];
    for (const a of list) {
      const e = this.d.roads.edges.find(
        (q) => (q.a === a.link[0] && q.b === a.link[1]) || (q.a === a.link[1] && q.b === a.link[0]),
      );
      if (!e) throw new Error('avenue without a road: ' + a.link);
      const off = e.half + (a.off ?? 2.8);
      let run = a.gap / 2,
        k = 0;
      for (let i = 0; i < e.n - 1; i++) {
        const dx = e.x[i + 1] - e.x[i],
          dz = e.z[i + 1] - e.z[i],
          l = Math.hypot(dx, dz);
        for (; run < l; run += a.gap, k++) {
          const t = (i + run / l) / (e.n - 1);
          if (t < (a.from ?? 0) || t > (a.to ?? 1)) continue;
          const end = Math.min(t, 1 - t) * e.len;
          if (end < 30 || e.br[i] || e.br[i + 1] || e.br[Math.max(0, i - 2)] || e.br[Math.min(e.n - 1, i + 3)]) continue;
          for (const s of a.side ? [a.side] : [-1, 1]) {
            const q = hash2i(k, s + 2, e.id),
              x = e.x[i] + dx * (run / l) - (dz / l) * s * (off + q * 0.5),
              z = e.z[i] + dz * (run / l) + (dx / l) * s * (off + q * 0.5);
            // gaps where another road, a course or a clearing comes close
            if (q > 0.95 || free(x, z) < off - e.half - 1.3 || this.trail(x, z) < 9) continue;
            if (this.clear.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1) || this.towns.some((w) => townSDF(w, x, z) < 6))
              continue;
            const key = Math.floor((x - o) / CHUNK) + ',' + Math.floor((z - o) / CHUNK);
            if (!out.has(key)) out.set(key, []);
            out.get(key).push([x, z, a.id]);
          }
        }
        run -= l;
      }
    }
    return out;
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
    const clear = this.clear.filter(
      (c) => Math.abs(c.x - x0 - CHUNK / 2) < c.r + CHUNK && Math.abs(c.z - z0 - CHUNK / 2) < c.r + CHUNK,
    );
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
          p *= P.clump ? sat((cl - 0.06) * 7) : sat(0.62 + cl * 1.5);
          if (P.hedge && p > 0) {
            // most trees of the farmland stand between the fields
            const e = this.fields.cover(x, z);
            p *= e > 0.01 && e < 0.3 ? P.hedge : P.open;
          }
          if (q > p) continue;
          const y = this.h(x, z);
          if (r.coast && y < (id === 'reed' ? 0.7 : id === 'rock' ? -2 : 1.7)) continue;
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
          if (this.fields.cover(x, z) > (id === 'poppy' ? 0.62 : P.col ? 0.22 : 0.42)) continue;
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
            for (const c of clear)
              if (Math.hypot(x - c.x, z - c.z) < c.r) {
                skip = true;
                break;
              }
          if (skip) continue;
          // nothing bigger than a flower grows on the border
          if (this.border && P.road > 1 && this.border.gap(x, z) < (P.col ? 3.4 : 1.6)) continue;
          const s = P.s[0] + (P.s[1] - P.s[0]) * q3 * (0.6 + 0.4 * q2);
          if (P.col && rd(x, z) < P.road + P.col * s) continue;
          if (this.bridge(x, z, y, (TALL[id] ?? 2.5) * s)) continue;
          L.push(x, y - 0.06 - sl * (id === 'rock' ? 0.35 : 0.22) * s, z, s, R() * 6.2832, q2);
        }
    });
    // olive and lemon groves stand in straight rows; mown fields keep a few bales
    const F = this.fields,
      ig = CROPS.findIndex((c) => c?.id === 'grove'),
      is = CROPS.findIndex((c) => c?.id === 'stubble'),
      seen = new Set();
    for (let j = 0; j <= 16; j++)
      for (let i = 0; i <= 16; i++) {
        const k = F.at(x0 + i * 16, z0 + j * 16) * 4,
          crop = F.f[k];
        if ((crop !== ig && crop !== is) || !F.f[k + 3]) continue;
        const key = crop + (F.f[k + 1] << 8) + (F.f[k + 2] << 16);
        if (seen.has(key)) continue;
        seen.add(key);
        const an = (F.f[k + 1] / 255) * Math.PI,
          c = Math.cos(an),
          s = Math.sin(an),
          su = crop === ig ? CROPS[ig].st : 27,
          sv = crop === ig ? CROPS[ig].sp : 23,
          mx = x0 + CHUNK / 2,
          mz = z0 + CHUNK / 2,
          u0 = mx * c + mz * s,
          v0 = -mx * s + mz * c,
          rad = CHUNK * 0.72;
        const kind = PLANT_IDS.indexOf(crop === is ? 'bale' : F.f[k + 2] > 150 ? 'lemon' : 'olive');
        for (let v = Math.ceil((v0 - rad) / sv); v <= (v0 + rad) / sv; v++)
          for (let u = Math.ceil((u0 - rad) / su); u <= (u0 + rad) / su; u++) {
            const q = hash2i(u, v, key & 0xffff),
              uu = u * su + (q - 0.5) * (crop === ig ? 0.9 : 9),
              vv = v * sv + (hash2i(v, u, 9) - 0.5) * (crop === ig ? 0.5 : 7),
              x = uu * c - vv * s,
              z = uu * s + vv * c;
            if (x < x0 || z < z0 || x >= x0 + CHUNK || z >= z0 + CHUNK || q > (crop === ig ? 0.94 : 0.62)) continue;
            const t = F.at(x, z) * 4;
            if (F.f[t] !== crop || F.f[t + 1] !== F.f[k + 1] || F.cover(x, z) < 0.55) continue;
            if (this.trail(x, z) < 8 || rd(x, z) < 4) continue;
            lists[kind].push(
              x,
              this.h(x, z) - 0.06,
              z,
              crop === ig ? (kind === PLANT_IDS.indexOf('lemon') ? 0.95 : 0.8) + q * 0.3 : 0.95 + q * 0.12,
              crop === ig ? q * 40 : an + 1.57,
              q,
            );
          }
      }
    const planted = lists.map((L) => L.length);
    for (const [x, z, id] of [...extra, ...(this.rows.get(cx + ',' + cz) || [])]) {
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
