// Heightfield generator. Pure JS so it runs in Node (baking, tests) and in a worker (runtime).
import { Noise, clamp, sat, smooth, lerp, pointInPoly, distSeg, splineXZ, hash2i } from '../core/math.js';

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
  /** The railway. Nobody drives here on purpose. */
  rail: {
    half: 2.3,
    shoulder: 1.3,
    grade: 0.034,
    sigma: 150,
    minR: 150,
    cut: 0.85,
    lanes: 0,
    speed: 0,
    surface: 'ballast',
    rank: 0.5,
  },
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

/** Soft noisy mask in [0, 1]: an ellipse, or everything beyond a north-south line (`band: [starts, full]`). */
function areaWeight(a, x, z, noise) {
  if (a.band) {
    const w = noise * (a.wobble ?? 900);
    const v = smooth(-a.band[0], -a.band[1], -x - w);
    return a.z ? v * smooth(a.z[0], a.z[1], z + w) : v;
  }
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
      const up = r.lift ? Math.pow(v, 1.15) * r.lift * smooth(-r.liftX[0], -r.liftX[1], -x) : 0;
      return r.level + r.amp * (v * 1.12 - 0.12) + up + N.fbm(x * 0.0036, z * 0.0036, 3) * 26;
    }
    // open prairie: long swells, and hardly anything else for miles
    case 'swell':
      return (
        r.level +
        r.amp * N.fbm(x * k, z * k, 3) * 1.4 +
        r.amp * 0.22 * Math.sin((x * 0.31 + z * 0.95) * 0.0125 + N.n(x * 0.002, z * 0.002) * 3) +
        (r.rise ? r.rise.h * smooth(-r.rise.from, -r.rise.to, -x) : 0)
      );
    // tilted layers that run north to south: a long back, then a sharp edge
    case 'hogback': {
      const w = N.fbm(x * k * 0.7 + 21, z * k * 0.7, 3) * 1.5;
      const p = x * k + z * k * 0.16 + w,
        f = p - Math.floor(p);
      const up = f < 0.3 ? smooth(0, 0.3, f) : 1 - smooth(0.3, 1, f);
      const gap = 0.35 + 0.65 * smooth(-0.42, 0.12, N.fbm(x * 0.0012, z * 0.0019 + Math.floor(p) * 3.7, 3));
      return (
        r.level +
        r.amp * up * gap +
        N.fbm(x * 0.0026, z * 0.0026, 4) * r.amp * 0.5 +
        (r.rise ? r.rise.h * smooth(-r.rise.from, -r.rise.to, -x) : 0)
      );
    }
    // sandstone slabs standing on edge, with level ground in between
    case 'fins': {
      let h = r.level + N.fbm(x * 0.0021, z * 0.0021, 3) * r.amp * 0.42;
      const S = r.scale,
        ci = Math.floor(x / S),
        cj = Math.floor(z / (S * 1.35));
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const i = ci + a,
            j = cj + b,
            q = hash2i(i, j, 71);
          if (q < 0.18) continue;
          const px = (i + 0.2 + 0.6 * hash2i(i, j, 72)) * S,
            pz = (j + 0.2 + 0.6 * hash2i(i, j, 73)) * S * 1.35;
          const rot = 0.1 + (hash2i(i, j, 74) - 0.5) * 0.7,
            c = Math.cos(rot),
            s = Math.sin(rot);
          const dx = x - px + N.n(x * 0.021, z * 0.021) * 7,
            dz = z - pz;
          const u = dx * c + dz * s,
            v = -dx * s + dz * c;
          const L = S * (0.36 + 0.3 * hash2i(i, j, 75)),
            W = 24 + 26 * hash2i(i, j, 76),
            H = r.amp * (0.42 + 0.7 * q);
          const along = 1 - (v / L) ** 2;
          if (along <= 0) continue;
          const crest =
            Math.pow(along, 0.4) * (0.74 + 0.46 * N.n(v * 0.019 + i * 5, j * 3.1 + u * 0.01) + 0.1 * N.n(v * 0.07, i * 2.3));
          // steep on the west side, leaning back on the east side
          const across = u < 0 ? smooth(-W * 0.62, -W * 0.12, u) : 1 - smooth(W * 0.1, W * 1.9, u);
          h = Math.max(h, r.level + N.fbm(x * 0.0021, z * 0.0021, 3) * r.amp * 0.42 + H * crest * across);
        }
      return h + N.n(x * 0.013, z * 0.013) * 1.6;
    }
    // a high mountain park: a wide, nearly level valley with soft edges
    case 'park':
      return r.level + r.amp * N.fbm(x * k, z * k, 4) * 1.3 + (r.lean ? r.lean[0] * x + r.lean[1] * z : 0);
    case 'dunes': {
      const w = N.fbm(x * 0.0021, z * 0.0021, 2) * 130;
      const p = (x * 0.42 + z * 0.9 + w) / r.scale;
      const f = p - Math.floor(p);
      const d = f < 0.68 ? smooth(0, 0.68, f) : 1 - smooth(0.68, 1, f);
      const q = N.n(x * 0.0042, z * 0.0042) * 0.5 + 0.5;
      let up = r.amp * d * (0.35 + q);
      if (r.cross) {
        const p2 = (x * 0.93 - z * 0.36 + w * 0.8) / (r.scale * 1.7),
          g = p2 - Math.floor(p2);
        up += r.cross * (g < 0.6 ? smooth(0, 0.6, g) : 1 - smooth(0.6, 1, g)) * (0.4 + 0.8 * q);
      }
      return r.level + up + N.n(x * 0.02, z * 0.02) * 0.5;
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
    if (region.coast) this._buildCoast();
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
    if (!this.sd) return 3200;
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
  /**
   * A mountain that looks like a slice of pizza from one side: a broad, even triangle standing on a rolled crust.
   * `face` is the direction the good side looks at (radians, 0 = east). The back is an ordinary, gentler mountainside for the road.
   */
  _slice(f, h, dx, dz) {
    const c = Math.cos(f.face || 0),
      sn = Math.sin(f.face || 0);
    const N = this.N;
    let u = dx * c + dz * sn, // toward the viewer
      v = -dx * sn + dz * c; // left and right
    if (u > f.front * 1.7 || u < -f.back * 1.6 || Math.abs(v) > f.half * 1.7) return h;
    const n1 = N.fbm(dx * 0.0017 + 3, dz * 0.0017, 4),
      n2 = N.ridged(dx * 0.0021 + 11, dz * 0.0021 - 4, 4, 0.45),
      n3 = N.fbm(dx * 0.0052 + 8, dz * 0.0052 + 2, 3);
    const out = sat(Math.hypot(u, v) / 420); // the tip stays exact, the edges wander
    const rear = smooth(120, -260, u); // 0 on the face, 1 on the back
    v += (n1 * 130 + n3 * 34) * out * lerp(0.55, 1.25, rear);
    const back = f.back * (1 + n3 * 0.2 * out);
    const side = 1 - Math.abs(v) / (f.half * (1 + 0.12 * n2 * out * rear)),
      slope = u > 0 ? 1 - u / f.front : 1 + (u - n1 * 170 * out) / back;
    const t = Math.min(side, slope);
    // the tip is rounded just enough for a road and a small house
    const top = t > 0 ? 1 - Math.sqrt((1 - Math.min(1, t)) ** 2 + 0.0009) + 0.03 * Math.min(1, t) : t * 1.25;
    let y = f.foot + (f.top - f.foot) * top;
    const mid = smooth(0, 0.16, 1 - t) * smooth(-0.1, 0.2, t);
    y += (n2 - 0.4) * lerp(38, 170, rear) * mid + n3 * 14 * mid;
    // the crust: a long rounded ridge, bowed outward, along the bottom edge of the face
    const w = v / f.half,
      cu = (u - f.front - 120 * (1 - w * w)) / (84 + n3 * 26),
      cv = smooth(1.06, 0.74, Math.abs(w));
    if (Math.abs(cu) < 1 && Math.abs(w) < 1.06)
      y = Math.max(y, f.foot - 60 + (34 + 104 * Math.sqrt(1 - cu * cu)) * cv * (0.86 + 0.3 * N.n(v * 0.0052, 4.2)));
    // toppings: round, darker outcrops scattered over the face
    if (u > 0)
      for (const [a, b, r] of f.toppings || []) {
        const d = Math.hypot(u - a, v - b);
        if (d < r * 1.25) y += 13 * (1 - smooth(r * 0.72, r * 1.08, d));
      }
    // nothing stands in front of the good side
    const clear =
      smooth(-160, 40, u) * smooth(f.front + 420, f.front + 230, u) * smooth(f.half * 1.12, f.half * 0.92, Math.abs(v));
    const base = lerp(h, Math.min(h, Math.max(f.foot - 8 + n3 * 18, y - 30)), clear);
    // the two surfaces run into each other instead of meeting at a line
    const k = 46,
      q = sat(0.5 + (0.5 * (y - base)) / k);
    return lerp(base, y, q) + k * q * (1 - q);
  }
  /** A crest line with heights, `[x, z, y]` per point, that falls off to both sides over `width` meters. */
  _range(f, h, x, z) {
    const N = this.N,
      tmp = (this._t2 ||= [0, 0]);
    const wx = x + N.fbm(x * 0.0016 + 4, z * 0.0016, 3) * 190,
      wz = z + N.fbm(x * 0.0016, z * 0.0016 + 9, 3) * 190;
    let d = 1e9,
      y = 0;
    for (let i = 0; i < f.pts.length - 1; i++) {
      const a = f.pts[i],
        b = f.pts[i + 1];
      distSeg(wx, wz, a[0], a[1], b[0], b[1], tmp);
      if (tmp[0] < d) {
        d = tmp[0];
        y = lerp(a[2], b[2], smooth(0, 1, tmp[1]));
      }
    }
    if (d > f.width * 1.5) return h;
    const r = N.ridged(x * 0.0024 + 2, z * 0.0024 + 6, 4, 0.45);
    const top = f.foot + (y - f.foot) * (1 - d / f.width) + (r - 0.4) * 120 * smooth(0, 0.35, d / f.width);
    const k = 60,
      q = sat(0.5 + (0.5 * (top - h)) / k);
    return lerp(h, lerp(h, top, q) + k * q * (1 - q), smooth(1.46, 0.95, d / f.width));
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
      if (f.type === 'slice') h = this._slice(f, h, dx, dz);
      if (f.type === 'range') h = this._range(f, h, x, z);
    }
    if (!this.sd) return h;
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

/** Is a point over a lake (its outline, a little generous)? */
export function overLake(l, x, z, k = 1.26) {
  const c = Math.cos(l.rot || 0),
    s = Math.sin(l.rot || 0),
    dx = x - l.x,
    dz = z - l.z;
  return ((dx * c + dz * s) / l.rx) ** 2 + ((-dx * s + dz * c) / l.rz) ** 2 < k * k;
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

/** Piecewise linear lookup in [[t, value], ...]. */
const along = (k, t) => {
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  return lerp(k[i][1], k[i + 1][1], sat((t - k[i][0]) / (k[i + 1][0] - k[i][0])));
};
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
  const rivers = [],
    lakes = [];
  for (const f of region.features || []) {
    if (f.type !== 'lake') continue;
    const N2 = terrain.N2,
      rot = f.rot || 0,
      c = Math.cos(rot),
      sn = Math.sin(rot);
    const edge = (px, pz) => {
      const dx = px - f.x,
        dz = pz - f.z,
        u = (dx * c + dz * sn) / f.rx,
        v = (-dx * sn + dz * c) / f.rz;
      return Math.hypot(u, v) + N2.fbm(px * 0.0052, pz * 0.0052, 3) * 0.24;
    };
    let y = f.y;
    if (y == null) {
      let a = 0,
        k = 0;
      disc(f.x, f.z, Math.max(f.rx, f.rz), (i, _d, px, pz) => {
        if (Math.abs(edge(px, pz) - 1) < 0.16) {
          a += h[i];
          k++;
        }
      });
      y = a / Math.max(1, k) - 3;
    }
    y = Math.round(y * 10) / 10;
    disc(f.x, f.z, Math.max(f.rx, f.rz) * 2.4, (i, _d, px, pz) => {
      const e = edge(px, pz);
      if (e < 1) h[i] = f.frozen ? y : y - f.depth * smooth(1, 0.55, e) - 0.7 * smooth(1, 0.94, e);
      else {
        const r = (e - 1) * Math.min(f.rx, f.rz),
          c0 = clamp(h[i], y + 0.5 + r * 0.03, y + 1.4 + r * (0.16 + 0.22 * smooth(10, 160, r)));
        h[i] = lerp(c0, h[i], smooth(1.45, 2.05, e));
      }
    });
    lakes.push({
      id: f.id,
      name: f.name,
      x: f.x,
      z: f.z,
      rx: f.rx,
      rz: f.rz,
      rot,
      y,
      frozen: !!f.frozen,
      r: Math.max(f.rx, f.rz) * 1.35,
    });
  }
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
      const [c0, c1, c2, c3] = rv.canyon?.span || [0, 0.12, 0.8, 1];
      const cut = rv.canyon ? rv.canyon.depth * smooth(c0, c1, t) * smooth(c3, c2, t) + 5 : 5;
      cur = Math.min(cur, Math.max(sm[i] - cut, rv.low ? along(rv.low, t) : -1e9));
      lvl[i] = region.coast ? Math.max(cur, 0.25 * (1 - t)) : cur;
    }
    for (let k = 0; k < 6; k++) for (let i = 1; i < m - 1; i++) lvl[i] = lvl[i] * 0.5 + (lvl[i - 1] + lvl[i + 1]) * 0.25;
    for (let i = 1; i < m; i++) lvl[i] = Math.min(lvl[i], lvl[i - 1]);
    const gorge = new Float32Array(m); // 1 = full canyon walls, 0 = open valley
    for (let i = 0; i < m; i++) {
      const [c0, c1, c2, c3] = rv.canyon?.span || [-1, -0.5, 1.5, 2],
        t = i / (m - 1);
      gorge[i] = rv.canyon ? smooth(c0, c1, t) * smooth(c3, c2, t) : 0;
    }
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
        if (!p) best.set(k, [tmp[0], lerp(lvl[i], lvl[i + 1], tmp[1]), gorge[i]]);
        else if (tmp[0] < p[0]) {
          p[0] = tmp[0];
          p[1] = lerp(lvl[i], lvl[i + 1], tmp[1]);
          p[2] = gorge[i];
        }
      });
    }
    for (const [k, [d, y0, gk]] of best) {
      const px = o + (k % n) * cell,
        pz = o + Math.floor(k / n) * cell;
      const wob = terrain.N2.fbm(px * 0.013, pz * 0.013, 2);
      const open = y0 + 0.4 + (d - half) * rv.valley * (0.75 + wob * 0.5) + ((d - half) / 100) ** 2 * 14;
      let ceil;
      if (d < half) ceil = y0 - rv.depth * (1 - (d / half) ** 2 * 0.7);
      else if (gk > 0.01) {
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
        ceil = lerp(open, ceil, gk);
      } else ceil = open;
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
  G.lakes = lakes;
  return G;
}
