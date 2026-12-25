// Heightfield generator. Pure JS so it runs in Node (baking, tests) and in a worker (runtime).
import { Noise, clamp, sat, smooth, lerp, pointInPoly, distSeg, splineXZ } from '../core/math.js';

export const ROAD_CLASS = {
  highway: {
    half: 7.4,
    shoulder: 1.8,
    grade: 0.075,
    sigma: 95,
    minR: 95,
    cut: 0.75,
    lanes: 4,
    speed: 30,
    surface: 'asphalt',
    rank: 4,
  },
  road: {
    half: 4.9,
    shoulder: 1.5,
    grade: 0.115,
    sigma: 55,
    minR: 26,
    cut: 0.95,
    lanes: 2,
    speed: 21,
    surface: 'asphalt',
    rank: 3,
  },
  street: {
    half: 4.6,
    shoulder: 0.2,
    grade: 0.08,
    sigma: 40,
    minR: 8,
    cut: 0.8,
    lanes: 2,
    speed: 11,
    surface: 'asphalt',
    rank: 2,
  },
  cobble: {
    half: 4.4,
    shoulder: 0.2,
    grade: 0.08,
    sigma: 40,
    minR: 8,
    cut: 0.8,
    lanes: 2,
    speed: 10,
    surface: 'cobble',
    rank: 2,
  },
  dirt: { half: 3.7, shoulder: 1.2, grade: 0.17, sigma: 30, minR: 15, cut: 1.0, lanes: 2, speed: 13, surface: 'dirt', rank: 1 },
  trail: { half: 5.5, shoulder: 1, grade: 0.24, sigma: 20, minR: 17, cut: 1, lanes: 0, speed: 0, surface: 'dirt', rank: 0 },
  runway: {
    half: 13,
    shoulder: 2,
    grade: 0.03,
    sigma: 200,
    minR: 200,
    cut: 0.4,
    lanes: 0,
    speed: 0,
    surface: 'asphalt',
    rank: 3,
  },
};

/** Soft noisy ellipse mask in [0, 1]. */
function areaWeight(a, x, z, noise) {
  const c = Math.cos(a.rot || 0),
    s = Math.sin(a.rot || 0);
  const dx = x - a.x,
    dz = z - a.z;
  const u = (dx * c + dz * s) / a.rx,
    v = (-dx * s + dz * c) / a.rz;
  const d = Math.sqrt(u * u + v * v) + noise;
  const soft = a.soft ?? 0.4;
  return 1 - smooth(1 - soft * 0.5, 1 + soft * 0.5, d);
}

function relief(r, x, z, N) {
  const k = 1 / r.scale;
  switch (r.type) {
    case 'hills':
      return r.level + r.amp * N.fbm(x * k, z * k, 4) * 1.5;
    case 'karst': {
      const b = N.billow(x * k + 40, z * k - 12, 3);
      const big = N.fbm(x * k * 0.35 + 9, z * k * 0.35, 3) * 0.5 + 0.5;
      return r.level + r.amp * (Math.pow(b, 1.35) * 0.95 * (0.35 + big) + big * 0.35);
    }
    case 'mesa': {
      const v = sat(N.fbm(x * k + 3, z * k + 77, 4, 0.48) * 0.95 + 0.42) * r.tiers;
      const f = Math.floor(v),
        t = v - f;
      const step = f + smooth(0.62, 0.84, t) + (smooth(0.0, 0.62, t) * 0.16 - 0.0);
      return r.level + (r.amp / r.tiers) * step + N.fbm(x * 0.011, z * 0.011, 3) * 5;
    }
    case 'ridges': {
      const wx = x + N.fbm(x * k * 1.4, z * k * 1.4, 2) * 260,
        wz = z + N.fbm(x * k * 1.4 + 50, z * k * 1.4, 2) * 260;
      const v = N.ridged(wx * k, wz * k, 5, 0.4);
      return r.level + r.amp * (v * 1.12 - 0.12) + N.fbm(x * 0.0036, z * 0.0036, 3) * 26;
    }
    case 'dunes': {
      const w = N.fbm(x * 0.0021, z * 0.0021, 2) * 130;
      const p = (x * 0.42 + z * 0.9 + w) / r.scale;
      const f = p - Math.floor(p);
      const d = f < 0.68 ? smooth(0, 0.68, f) : 1 - smooth(0.68, 1, f);
      const q = N.n(x * 0.0042, z * 0.0042) * 0.5 + 0.5;
      return r.level + r.amp * d * (0.35 + q) + N.n(x * 0.02, z * 0.02) * 0.5;
    }
  }
  return r.level || 0;
}

/** Continuous "design" height before rivers, pads and roads. */
export class Terrain {
  constructor(region) {
    this.region = region;
    this.N = new Noise(region.seed);
    this.N2 = new Noise(region.seed + 7);
    this.biomes = Object.entries(region.biomes).map(([id, b]) => ({ id, ...b }));
    this._buildCoast();
    this._w = new Float32Array(this.biomes.length);
  }
  _buildCoast() {
    // Signed distance to the shore on a coarse grid that also covers the far scenery.
    const R = this.region,
      ext = R.size;
    const n = 257,
      step = (ext * 2) / (n - 1),
      o = -ext;
    this.sd = new Float32Array(n * n);
    this.sdN = n;
    this.sdStep = step;
    this.sdO = o;
    const c = R.coast,
      tmp = [0, 0];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = o + i * step,
          z = o + j * step;
        let d = 1e9;
        for (let k = 0; k < c.length; k++) {
          const a = c[k],
            b = c[(k + 1) % c.length];
          const q = distSeg(x, z, a[0], a[1], b[0], b[1], tmp)[0];
          if (q < d) d = q;
        }
        this.sd[j * n + i] = pointInPoly(x, z, c) ? d : -d;
      }
  }
  /** Distance inland from the shore (negative at sea), with a natural wobble. */
  coastDist(x, z) {
    const n = this.sdN;
    let u = (x - this.sdO) / this.sdStep,
      v = (z - this.sdO) / this.sdStep;
    u = clamp(u, 0, n - 1.001);
    v = clamp(v, 0, n - 1.001);
    const i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      s = this.sd,
      k = j * n + i;
    const d = (s[k] * (1 - f) + s[k + 1] * f) * (1 - g) + (s[k + n] * (1 - f) + s[k + n + 1] * f) * g;
    if (d > 900 || d < -900) return d;
    return d + this.N2.fbm(x * 0.0036, z * 0.0036, 3) * 70 + this.N2.n(x * 0.017, z * 0.017) * 9;
  }
  /** Normalised biome weights at a point. Returns a shared array ordered like this.biomes. */
  biomeWeights(x, z) {
    const w = this._w;
    let sum = 0;
    const nz = this.N2.fbm(x * 0.0019 + 8, z * 0.0019 - 3, 3) * 0.34 + this.N2.n(x * 0.012, z * 0.012) * 0.035;
    for (let i = 0; i < this.biomes.length; i++) {
      const b = this.biomes[i];
      let v = b.base || 0;
      if (b.areas)
        for (const a of b.areas) {
          const q = areaWeight(a, x, z, nz);
          if (q > v) v = q;
        }
      if (!b.areas) v *= 1;
      w[i] = v;
      sum += v;
    }
    // The default biome only fills what the others leave open.
    let other = 0;
    for (let i = 0; i < w.length; i++) if (this.biomes[i].areas) other = Math.max(other, w[i]);
    sum = 0;
    for (let i = 0; i < w.length; i++) {
      if (!this.biomes[i].areas) w[i] *= Math.pow(1 - other, 1.5);
      w[i] = Math.pow(w[i], 1.4);
      sum += w[i];
    }
    const inv = sum > 0 ? 1 / sum : 0;
    for (let i = 0; i < w.length; i++) w[i] *= inv;
    return w;
  }
  cliffness(x, z) {
    let c = 0;
    for (const a of this.region.cliffs || []) c = Math.max(c, areaWeight({ soft: 0.6, ...a }, x, z, 0));
    return c;
  }
  height(x, z) {
    const N = this.N,
      R = this.region;
    const d = (this._cd = this.coastDist(x, z));
    if (d < -700) return -34;
    const w = this.biomeWeights(x, z);
    let h = 0;
    for (let i = 0; i < w.length; i++) if (w[i] > 0.002) h += w[i] * relief(this.biomes[i].relief, x, z, N);
    for (const f of R.features || []) {
      const dx = x - f.x,
        dz = z - f.z,
        r = Math.sqrt(dx * dx + dz * dz);
      if (f.type === 'volcano' && r < f.r * 1.25) {
        const a = Math.atan2(dz, dx);
        const gully = N.fbm(Math.cos(a) * 3.2 + 7, Math.sin(a) * 3.2 + r * 0.0012, 4) * 0.5;
        const t = sat(1 - r / f.r);
        let c = Math.pow(t, 1.75) * f.h * (1 + gully * 0.28 * smooth(0.04, 0.35, 1 - t));
        const rimY = Math.pow(1 - f.craterR / f.r, 1.75) * f.h;
        if (r < f.craterR) c = rimY - f.craterDepth * smooth(1, 0.35, r / f.craterR);
        const mix = smooth(1.2, 0.72, r / f.r);
        h = lerp(h, 190 + c, mix);
      }
    }
    // Shape the shore: a gentle beach, or cliffs where the region asks for them.
    const cl = this.cliffness(x, z),
      ramp = lerp(430, 62, cl);
    if (d > 0) {
      const beach = Math.min(d * 0.045, 3.2);
      const up = smooth(lerp(26, 4, cl), ramp, d);
      h = lerp(beach, h, up * up * lerp(1, 0.55, cl) + up * lerp(0, 0.45, cl));
    } else h = -1.2 * sat(-d / 26) * 2.2 - 31 * smooth(0, 620, -d);
    return h;
  }
}

/** Rounded-box distance to a town footprint (negative inside). */
export function townSDF(t, x, z) {
  const c = Math.cos(t.rot),
    s = Math.sin(t.rot);
  const dx = x - t.x,
    dz = z - t.z;
  const u = dx * c + dz * s,
    v = -dx * s + dz * c;
  const x0 = t.cols[0],
    x1 = t.cols[t.cols.length - 1],
    z0 = t.rows[0],
    z1 = t.rows[t.rows.length - 1];
  const qx = Math.abs(u - (x0 + x1) / 2) - (x1 - x0) / 2,
    qz = Math.abs(v - (z0 + z1) / 2) - (z1 - z0) / 2;
  return Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qz, 0) ** 2) + Math.min(Math.max(qx, qz), 0);
}

export function riverSamples(river, step = 14) {
  return splineXZ(river.pts, step);
}

/** Grid of heights with bilinear access. n x n samples, `cell` meters apart, starting at -size/2. */
export class HeightGrid {
  constructor(n, cell, origin, data) {
    this.n = n;
    this.cell = cell;
    this.o = origin;
    this.h = data || new Float32Array(n * n);
  }
  at(x, z) {
    const n = this.n;
    let u = (x - this.o) / this.cell,
      v = (z - this.o) / this.cell;
    u = clamp(u, 0, n - 1.001);
    v = clamp(v, 0, n - 1.001);
    const i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      h = this.h,
      k = j * n + i;
    return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + n] * (1 - f) + h[k + n + 1] * f) * g;
  }
}

/** Macro heightmap (8 m) with rivers, pads and features applied, but no roads. */
export function buildMacro(region, terrain = new Terrain(region), onRow) {
  const cell = 8,
    n = region.size / cell + 1,
    o = -region.size / 2;
  const G = new HeightGrid(n, cell, o);
  const h = G.h;
  const nb = terrain.biomes.length;
  G.bw = new Uint8Array(n * n * nb);
  G.coast = new Int16Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      terrain._w.fill(0);
      h[k] = terrain.height(o + i * cell, o + j * cell);
      for (let b = 0; b < nb; b++) G.bw[k * nb + b] = terrain._w[b] * 255;
      G.coast[k] = clamp(terrain._cd, -3200, 3200) * 10;
    }
    if (onRow && (j & 31) === 0) onRow(j / n);
  }
  const disc = (x, z, r, fn) => {
    const i0 = clamp(Math.floor((x - r - o) / cell), 0, n - 1),
      i1 = clamp(Math.ceil((x + r - o) / cell), 0, n - 1);
    const j0 = clamp(Math.floor((z - r - o) / cell), 0, n - 1),
      j1 = clamp(Math.ceil((z + r - o) / cell), 0, n - 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = o + i * cell,
          pz = o + j * cell;
        const d = Math.hypot(px - x, pz - z);
        if (d <= r) fn(j * n + i, d, px, pz);
      }
  };
  // Rivers first, so pads and roads can bridge or fill over them.
  const rivers = [];
  for (const rv of region.rivers || []) {
    const pts = riverSamples(rv, 12);
    const m = pts.length;
    const y = new Float32Array(m);
    for (let i = 0; i < m; i++) y[i] = G.at(pts[i][0], pts[i][1]);
    const sm = Float32Array.from(y); // valley level: blurred, always downhill, ending at the sea
    for (let i = 0; i < m; i++) {
      let s = 0,
        c = 0;
      for (let k = -14; k <= 14; k++) {
        const q = clamp(i + k, 0, m - 1);
        s += y[q];
        c++;
      }
      sm[i] = s / c;
    }
    const lvl = new Float32Array(m);
    let cur = 1e9;
    for (let i = 0; i < m; i++) {
      const t = i / (m - 1);
      const cut = rv.canyon ? rv.canyon.depth * smooth(0, 0.12, t) * smooth(1, 0.8, t) + 5 : 5;
      cur = Math.min(cur, sm[i] - cut);
      lvl[i] = Math.max(cur, 0.25 * (1 - t));
    }
    for (let k = 0; k < 6; k++) for (let i = 1; i < m - 1; i++) lvl[i] = lvl[i] * 0.5 + (lvl[i - 1] + lvl[i + 1]) * 0.25;
    for (let i = 1; i < m; i++) lvl[i] = Math.min(lvl[i], lvl[i - 1]);
    const half = rv.width / 2;
    const reach = rv.canyon ? 240 : 190;
    const best = new Map();
    const tmp = [0, 0];
    for (let i = 0; i < m - 1; i++) {
      const ax = pts[i][0],
        az = pts[i][1],
        bx = pts[i + 1][0],
        bz = pts[i + 1][1];
      disc((ax + bx) / 2, (az + bz) / 2, reach + 8, (k, _d, px, pz) => {
        distSeg(px, pz, ax, az, bx, bz, tmp);
        const p = best.get(k);
        if (!p) best.set(k, [tmp[0], lerp(lvl[i], lvl[i + 1], tmp[1])]);
        else if (tmp[0] < p[0]) {
          p[0] = tmp[0];
          p[1] = lerp(lvl[i], lvl[i + 1], tmp[1]);
        }
      });
    }
    for (const [k, [d, y0]] of best) {
      const px = o + (k % n) * cell,
        pz = o + Math.floor(k / n) * cell;
      const wob = terrain.N2.fbm(px * 0.013, pz * 0.013, 2);
      let ceil;
      if (d < half) ceil = y0 - rv.depth * (1 - (d / half) ** 2 * 0.7);
      else if (rv.canyon) {
        const c = rv.canyon;
        const e = d - half - c.floor * 0.5 * (1 + wob * 0.5); // terraced walls
        if (e < 0) ceil = y0 + 0.6 + (d - half) * 0.03;
        else {
          const th = (c.depth / c.tiers) * 1.1;
          const v = e / 26;
          const f = Math.floor(v),
            q = v - f;
          ceil = y0 + 1.5 + th * (f + smooth(0.05, 0.42, q)) + wob * 5;
        }
      } else ceil = y0 + 0.4 + (d - half) * rv.valley * (0.75 + wob * 0.5) + ((d - half) / 100) ** 2 * 14;
      if (ceil < h[k]) h[k] = ceil;
    }
    rivers.push({ id: rv.id, width: rv.width, pts: pts.map((p, i) => [p[0], lvl[i], p[1]]) });
  }
  for (const f of region.features || []) {
    if (f.type === 'flat')
      disc(f.x, f.z, f.r + f.blend, (k, d) => {
        h[k] = lerp(h[k], f.h, 1 - smooth(f.r, f.r + f.blend, d));
      });
    if (f.type === 'pit') {
      const y0 = G.at(f.x, f.z);
      disc(f.x, f.z, f.r * 1.35, (k, d) => {
        const t = sat(1 - d / f.r) * f.steps;
        const s = Math.floor(t) + smooth(0.55, 0.95, t - Math.floor(t));
        const base = lerp(h[k], y0, 1 - smooth(f.r * 0.9, f.r * 1.35, d));
        h[k] = base - (s / f.steps) * f.depth * 1.25;
      });
    }
    if (f.type === 'cenote') {
      const y0 = G.at(f.x, f.z);
      disc(f.x, f.z, f.r * 2.6, (k, d) => {
        const base = lerp(h[k], y0, 1 - smooth(f.r * 1.2, f.r * 2.6, d));
        h[k] = base - f.depth * (1 - smooth(f.r * 0.82, f.r * 1.06, d));
      });
    }
  }
  for (const t of region.towns || []) {
    let y = t.y;
    if (y == null) {
      let s = 0,
        c = 0;
      disc(t.x, t.z, 180, (k) => {
        s += h[k];
        c++;
      });
      y = s / c;
    }
    t.padY = Math.round(y * 10) / 10;
    const rad = 900;
    disc(t.x, t.z, rad, (k, _d, px, pz) => {
      const d = townSDF(t, px, pz) - 34;
      if (d <= 0) h[k] = t.padY - 0.02;
      else {
        const g = 0.62,
          lo = t.padY - d * g - 0.02,
          hi = t.padY + d * g;
        h[k] = clamp(h[k], h[k] < 0 ? Math.min(lo, h[k] + 0) : lo, hi);
        if (h[k] < 0 && d > 0) h[k] = Math.max(h[k], lo);
      }
    });
  }
  G.rivers = rivers;
  return G;
}
