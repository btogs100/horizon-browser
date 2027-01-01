// Offline road planner: finds terrain-following routes for every link in an entry's region file and stores the
// center-lines + elevation profiles as data. Usage: node tools/bake-roads.mjs <entry-folder>
import fs from 'node:fs';
import path from 'node:path';
import { Terrain, buildMacro, ROAD_CLASS, townSDF, overLake } from '../src/world/terrain.js';
import { layoutTown } from '../src/world/towns.js';
import { clamp, smooth, lerp, resample, smoothPath, splineXZ } from '../src/core/math.js';

const entry = process.argv[2] || 'big-lap';
const dir = path.resolve(import.meta.dirname, '../src/series', entry);
const region = (await import(path.join(dir, 'region.js'))).default;
const t0 = Date.now();
const T = new Terrain(region);
const G = buildMacro(region, T);
const half = region.size / 2;
const nodes = {};
for (const [k, v] of Object.entries(region.nodes || {})) nodes[k] = { ...v };
for (const t of region.towns || []) {
  const L = layoutTown(t);
  for (const [k, v] of Object.entries(L.nodes)) nodes[k] = { ...v, y: t.padY };
}

const C = 32,
  W = region.size / C;
const H = new Float32Array(W * W),
  wet = new Uint8Array(W * W),
  near = new Float32Array(W * W).fill(1e9),
  town = new Float32Array(W * W).fill(1e9);
const cx = (i) => -half + (i + 0.5) * C;
for (let j = 0; j < W; j++)
  for (let i = 0; i < W; i++) {
    let s = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += G.at(cx(i) + a * 10, cx(j) + b * 10);
    H[j * W + i] = s / 9;
    if (G.at(cx(i), cx(j)) < 1.2) wet[j * W + i] = 1;
    for (const t of region.towns || []) town[j * W + i] = Math.min(town[j * W + i], townSDF(t, cx(i), cx(j)));
  }
for (const r of G.rivers.filter((r) => !r.dry))
  for (const p of r.pts) {
    const i = Math.floor((p[0] + half) / C),
      j = Math.floor((p[2] + half) / C);
    if (i >= 0 && j >= 0 && i < W && j < W) wet[j * W + i] = 2;
  }
// places where no road may go, such as the good side of a mountain
const keep = new Uint8Array(W * W);
for (const a of region.avoid || [])
  for (let j = 0; j < W; j++)
    for (let i = 0; i < W; i++) {
      const x = cx(i),
        z = cx(j);
      if (a.r ? Math.hypot(x - a.x, z - a.z) < a.r : x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1) keep[j * W + i] = 1;
    }
// lakes: 1 = open water, 2 = ice or salt, which only trails may cross
const lake = new Uint8Array(W * W);
for (const l of G.lakes || [])
  for (let j = 0; j < W; j++)
    for (let i = 0; i < W; i++) if (overLake(l, cx(i), cx(j), 1.42)) lake[j * W + i] = l.frozen || l.dry ? 2 : 1;
// cells where a road came too close to itself on the last try
const hot = new Float32Array(W * W);
const markRoad = (pts) => {
  for (const p of pts) {
    const ci = Math.floor((p[0] + half) / C),
      cj = Math.floor((p[1] + half) / C);
    for (let b = -4; b <= 4; b++)
      for (let a = -4; a <= 4; a++) {
        const i = ci + a,
          j = cj + b;
        if (i < 0 || j < 0 || i >= W || j >= W) continue;
        const d = Math.hypot(cx(i) - p[0], cx(j) - p[1]);
        if (d < near[j * W + i]) near[j * W + i] = d;
      }
  }
};

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const DIRS = [];
for (let b = -3; b <= 3; b++)
  for (let a = -3; a <= 3; a++) if ((a || b) && gcd(Math.abs(a), Math.abs(b)) === 1) DIRS.push([a, b]);
DIRS.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
const ND = DIRS.length;
if (ND !== 32) throw new Error('dirs ' + ND);
const DLEN = DIRS.map(([a, b]) => Math.hypot(a, b) * C),
  DANG = DIRS.map(([a, b]) => Math.atan2(b, a));
class Heap {
  constructor(n) {
    this.k = new Float32Array(n);
    this.v = new Int32Array(n);
    this.n = 0;
  }
  push(key, val) {
    let i = this.n++;
    if (i >= this.k.length) {
      const k = new Float32Array(this.k.length * 2);
      k.set(this.k);
      this.k = k;
      const v = new Int32Array(this.v.length * 2);
      v.set(this.v);
      this.v = v;
    }
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.k[p] <= key) break;
      this.k[i] = this.k[p];
      this.v[i] = this.v[p];
      i = p;
    }
    this.k[i] = key;
    this.v[i] = val;
  }
  pop() {
    const top = this.v[0];
    const key = this.k[--this.n],
      val = this.v[this.n];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= this.n) break;
      if (c + 1 < this.n && this.k[c + 1] < this.k[c]) c++;
      if (this.k[c] >= key) break;
      this.k[i] = this.k[c];
      this.v[i] = this.v[c];
      i = c;
    }
    this.k[i] = key;
    this.v[i] = val;
    return top;
  }
}
const cost = new Float32Array(W * W * 32),
  from = new Int32Array(W * W * 32),
  done = new Uint8Array(W * W * 32);

function plan(a, b, cls) {
  const R = ROAD_CLASS[cls];
  cost.fill(1e30);
  done.fill(0);
  from.fill(-1);
  const ai = clamp(Math.floor((a.x + half) / C), 0, W - 1),
    aj = clamp(Math.floor((a.z + half) / C), 0, W - 1),
    bi = clamp(Math.floor((b.x + half) / C), 0, W - 1),
    bj = clamp(Math.floor((b.z + half) / C), 0, W - 1);
  const q = new Heap(1 << 16);
  const goal = bj * W + bi;
  const adiff = (p, r) => {
    let d = Math.abs(p - r) % (Math.PI * 2);
    return d > Math.PI ? Math.PI * 2 - d : d;
  };
  const crowd = (n, ang) => {
    let p = 0;
    for (const o of n.dirs || []) {
      const q = adiff(o, ang);
      if (q < 1.1) p += (1.1 - q) * 3300;
    }
    return p;
  };
  for (let d = 0; d < 32; d++) {
    const pen = (a.h != null && !a.free ? adiff(DANG[d], a.h) * 260 : 0) + crowd(a, DANG[d]);
    const s = (aj * W + ai) * 32 + d;
    cost[s] = pen;
    q.push(pen, s);
  }
  const wTurn = cls === 'rail' ? 150 : cls === 'highway' ? 95 : cls === 'road' ? 42 : 26;
  const trail = cls === 'trail';
  while (q.n) {
    const s = q.pop();
    if (done[s]) continue;
    done[s] = 1;
    const cell = s >> 5,
      d0 = s & 31;
    if (cell === goal) {
      const out = [];
      let k = s;
      while (k >= 0) {
        const c = k >> 5;
        out.push([cx(c % W), cx(Math.floor(c / W))]);
        k = from[k];
      }
      out.reverse();
      out[0] = [a.x, a.z];
      out[out.length - 1] = [b.x, b.z];
      return out;
    }
    const ci = cell % W,
      cj = (cell / W) | 0;
    for (let dd = -5; dd <= 5; dd++) {
      const d = (d0 + dd + 32) & 31;
      const i = ci + DIRS[d][0],
        j = cj + DIRS[d][1];
      if (i < 2 || j < 2 || i >= W - 2 || j >= W - 2) continue;
      const nc = j * W + i,
        L = DLEN[d];
      const g = Math.abs(H[nc] - H[cell]) / L;
      const gr = g / R.grade;
      let c = L * (1 + 0.55 * gr * gr + (gr > 1 ? 11 * (gr - 1) : 0));
      const u = dd / 4.2;
      c += wTurn * u * u * (cls === 'highway' ? 1.6 : 1);
      if (wet[nc] === 1) c += L * 14;
      else if (wet[nc] === 2) c += L * (trail ? 0.5 : 2.2);
      const da = Math.hypot(i - ai, j - aj) * C,
        db = Math.hypot(i - bi, j - bj) * C,
        m = Math.min(da, db);
      if (near[nc] < 90)
        c +=
          cls === 'rail'
            ? L * (near[nc] < 40 ? 3.2 : 0.9)
            : trail
              ? L * (near[nc] < 34 ? 1.2 : 0.3)
              : L * (m < 130 ? 0.6 : near[nc] < 34 ? 70 : 6 * (1 - near[nc] / 110));
      if (keep[nc]) c += L * 60;
      if (hot[nc]) c += L * hot[nc];
      if (lake[nc] && !(trail && lake[nc] === 2)) c += L * 46;
      if (town[nc] < 48) c += L * 40;
      if (DLEN[d] > 50) {
        const mi = Math.round((ci + i) / 2),
          mj = Math.round((cj + j) / 2),
          mc = mj * W + mi;
        if (wet[mc] === 1) c += L * 8;
        if (lake[mc] && !(trail && lake[mc] === 2)) c += L * 30;
        if (near[mc] < 34 && m > 130 && !trail) c += L * (cls === 'rail' ? 2 : 50);
        if (town[mc] < 48) c += L * 20;
      }
      const ns = nc * 32 + d;
      const v =
        cost[s] +
        c +
        (nc === goal ? (b.h != null && !b.free ? adiff(DANG[d], b.h + Math.PI) * 260 : 0) + crowd(b, DANG[d] + Math.PI) : 0);
      if (v < cost[ns]) {
        cost[ns] = v;
        from[ns] = s;
        q.push(v + Math.hypot(i - bi, j - bj) * C * 0.98, ns);
      }
    }
  }
  throw new Error('no route');
}
function relaxRadius(pts, minR, iters = 700) {
  // locally smooth anything tighter than the class allows
  const k = 2;
  let a = pts.map((p) => p.slice());
  const n = a.length;
  for (let it = 0; it < iters; it++) {
    let bad = 0;
    const w = new Float32Array(n);
    for (let i = k; i < n - k; i++) {
      const p = a[i - k],
        q = a[i],
        r = a[i + k];
      const A = Math.hypot(q[0] - p[0], q[1] - p[1]),
        B = Math.hypot(r[0] - q[0], r[1] - q[1]),
        D = Math.hypot(r[0] - p[0], r[1] - p[1]);
      const ar = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2;
      const Rr = ar > 1e-5 ? (A * B * D) / (4 * ar) : 1e9;
      if (Rr < minR) {
        bad++;
        for (let m = -3; m <= 3; m++) if (i + m > 1 && i + m < n - 2) w[i + m] = 1;
      }
    }
    if (!bad) break;
    const b = a.map((p) => p.slice());
    for (let i = 1; i < n - 1; i++)
      if (w[i]) for (let c = 0; c < 2; c++) b[i][c] = a[i][c] * 0.5 + (a[i - 1][c] + a[i + 1][c]) * 0.25;
    a = b;
    if (it % 40 === 39) a = resample(a, 8);
    if (a.length !== n) return relaxRadius(a, minR, iters - it - 1);
  }
  return a;
}
// Slide loose junctions to spots their roads can actually reach at a sane gradient.
const avgH = (x, z) => {
  let s = 0,
    c = 0;
  for (let b = -2; b <= 2; b++)
    for (let a = -2; a <= 2; a++) {
      s += G.at(x + a * 14, z + b * 14);
      c++;
    }
  return s / c;
};
{
  const inc = {};
  for (const l of region.links) {
    (inc[l[0]] ||= []).push([l[1], l[2]]);
    (inc[l[1]] ||= []).push([l[0], l[2]]);
  }
  const hOf = (n) => n.y ?? avgH(n.x, n.z);
  const loose = Object.entries(nodes).filter(([, n]) => n.loose);
  for (let pass = 0; pass < 5; pass++)
    for (const [id, n] of loose) {
      let best = 1e18,
        bx = n.x,
        bz = n.z;
      n.x0 ??= n.x;
      n.z0 ??= n.z;
      for (let b = -9; b <= 9; b++)
        for (let a = -9; a <= 9; a++) {
          const x = n.x0 + a * 38,
            z = n.z0 + b * 38;
          if (Math.hypot(a, b) > 9.2 || G.at(x, z) < 6) continue;
          const y = avgH(x, z);
          let c = Math.hypot(x - n.x0, z - n.z0) * 0.12;
          const sx = G.at(x + 24, z) - G.at(x - 24, z),
            sz = G.at(x, z + 24) - G.at(x, z - 24);
          c += Math.hypot(sx, sz) * 2.2;
          for (const t of region.towns || []) if (townSDF(t, x, z) < 110) c += 500;
          for (const r of G.rivers)
            for (const p of r.pts)
              if (Math.hypot(p[0] - x, p[2] - z) < 60) {
                c += 200;
                break;
              }
          for (const [o, cls] of inc[id] || []) {
            const q = nodes[o];
            const d = Math.hypot(q.x - x, q.z - z);
            const ex = Math.max(0, Math.abs(hOf(q) - y) / (d * 1.2) - ROAD_CLASS[cls].grade * 0.72);
            c += ex * 4200 + (d < 220 ? (220 - d) * 2 : 0);
          }
          if (c < best) {
            best = c;
            bx = x;
            bz = z;
          }
        }
      n.x = bx;
      n.z = bz;
    }
  for (const [id, n] of loose)
    if (Math.hypot(n.x - n.x0, n.z - n.z0) > 60)
      console.log(
        `  moved ${id} by ${Math.hypot(n.x - n.x0, n.z - n.z0).toFixed(0)} m -> ${n.x.toFixed(0)},${n.z.toFixed(0)} y=${avgH(n.x, n.z).toFixed(0)}`,
      );
}
// Limit crest and dip sharpness so that cars stay on the road at racing speed.
function vcurve(y, Rv, floor, gmax) {
  const n = y.length,
    lim = 64 / Rv;
  const y0 = y[0],
    y1 = y[n - 1];
  const N = 7000;
  for (let it = 0; it < N; it++) {
    let worst = 0;
    if (it < N - 1500)
      for (let i = 9; i < n - 9; i++) {
        const f = floor(i);
        if (y[i] < f) y[i] += (f - y[i]) * 0.5;
      }
    for (let i = 1; i < n - 1; i++) {
      const c = y[i + 1] - 2 * y[i] + y[i - 1];
      const ex = Math.abs(c) - lim;
      if (ex > 0) {
        worst = Math.max(worst, ex);
        const k = ((ex * Math.sign(c)) / 6) * 1.4;
        y[i] += 2 * k;
        if (i > 1) y[i - 1] -= k;
        if (i < n - 2) y[i + 1] -= k;
      }
    }
    if (it % 4 === 0)
      for (let i = 1; i < n; i++) {
        const d = y[i] - y[i - 1],
          m = 8 * gmax;
        if (Math.abs(d) > m) {
          const e = (Math.abs(d) - m) * 0.5 * Math.sign(d);
          if (i > 1) y[i - 1] += e;
          if (i < n - 1) y[i] -= e;
        }
      }
    y[0] = y0;
    y[n - 1] = y1;
    if (worst < lim * 0.05 && it > 60) break;
  }
  return y;
}
// Node heights: terrain average around the node, kept above water.
for (const n of Object.values(nodes))
  if (n.y == null) {
    let s = 0,
      c = 0;
    for (let b = -4; b <= 4; b++)
      for (let a = -4; a <= 4; a++) {
        s += G.at(n.x + a * 9, n.z + b * 9);
        c++;
      }
    n.y = Math.max(s / c, 3.4);
  }

const edges = [];
const crossingsAt = [];
const cross = (p, q, r, s) => {
  const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0;
};
const all = [];
for (const t of region.towns || []) for (const l of layoutTown(t).links) all.push(l);
for (const l of region.links) all.push(l);
const rank = (l) => ROAD_CLASS[l[2]].rank + (l[4]?.straight ? 10 : 0);
const wlCache = new Map();
const waterLevel = (x, z) => {
  const k = Math.round(x) * 20000 + Math.round(z);
  if (!wlCache.has(k)) wlCache.set(k, waterLevel0(x, z));
  return wlCache.get(k);
};
const waterLevel0 = (x, z) => {
  let y = -1;
  for (const r of G.rivers)
    if (!r.dry) for (const p of r.pts) if (Math.hypot(p[0] - x, p[2] - z) < r.width * 0.5 + 9) y = Math.max(y, p[1]);
  for (const l of G.lakes || []) if (!l.dry && overLake(l, x, z, 1.28)) y = Math.max(y, l.y);
  return y;
};
for (const [an, bn, cls, name, opt] of all
  .map((l, i) => [l, i])
  .sort((p, q) => rank(q[0]) - rank(p[0]) || p[1] - q[1])
  .map((p) => p[0])) {
  const a = nodes[an],
    b = nodes[bn];
  if (!a || !b) throw new Error(`missing node ${an} / ${bn}`);
  const R = ROAD_CLASS[cls];
  let pts;
  const inTown = a.town && a.town === b.town;
  if (inTown || opt?.straight) pts = resample(splineXZ([[a.x, a.z], ...(opt?.straight ? opt.via || [] : []), [b.x, b.z]], 8), 8);
  else {
    // stacked hairpins are fine, but the legs need room for a slope between them
    hot.fill(0);
    for (let go = 0; ; go++) {
      // `via` points are passed in order, at the heading the road already has
      const stops = [a, ...(opt?.via || []).map(([x, z]) => ({ x, z })), b];
      pts = [];
      let h = null;
      for (let i = 1; i < stops.length; i++) {
        const leg = plan(i > 1 ? { ...stops[i - 1], h } : stops[0], stops[i], cls),
          u = leg[leg.length - 1],
          v = leg[Math.max(0, leg.length - 3)];
        h = Math.atan2(u[1] - v[1], u[0] - v[0]);
        pts.push(...(i > 1 ? leg.slice(1) : leg));
      }
      if (pts.length < 3)
        pts = [
          [a.x, a.z],
          [(a.x + b.x) / 2, (a.z + b.z) / 2],
          [b.x, b.z],
        ];
      if (a.h != null) pts.splice(1, 0, [a.x + Math.cos(a.h) * 34, a.z + Math.sin(a.h) * 34]);
      if (b.h != null) pts.splice(pts.length - 1, 0, [b.x + Math.cos(b.h) * 34, b.z + Math.sin(b.h) * 34]);
      pts = smoothPath(resample(pts, 20), 7, 0.7);
      pts = resample(pts, 8);
      pts = smoothPath(pts, 10, 0.6);
      pts = relaxRadius(resample(pts, 8), R.minR);
      pts = resample(pts, 8);
      if (cls === 'trail' || cls === 'rail' || go > 7) break;
      let best = 38,
        at = null;
      for (let i = 0; i < pts.length; i++)
        for (let j = i + 15; j < pts.length; j++) {
          const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
          if (d < best) {
            best = d;
            at = [i, j];
          }
        }
      if (!at) break;
      const k = pts[at[go & 1]],
        ci = Math.floor((k[0] + half) / C),
        cj = Math.floor((k[1] + half) / C);
      for (let v = -1; v <= 1; v++)
        for (let u = -1; u <= 1; u++)
          if (cj + v >= 0 && cj + v < W && ci + u >= 0 && ci + u < W) hot[(cj + v) * W + ci + u] += u || v ? 5 : 9;
    }
  }
  const n = pts.length,
    raw = pts.map((p) => G.at(p[0], p[1]));
  let y = new Float32Array(n);
  const sg = R.sigma / 8,
    rad = Math.ceil(sg * 2.2);
  for (let i = 0; i < n; i++) {
    let s = 0,
      w = 0;
    for (let k = -rad; k <= rad; k++) {
      const q = clamp(i + k, 0, n - 1);
      const g = Math.exp(-(k * k) / (2 * sg * sg));
      s += raw[q] * g;
      w += g;
    }
    y[i] = s / w;
  }
  if (inTown || opt?.straight) for (let i = 0; i < n; i++) y[i] = lerp(a.y, b.y, i / (n - 1));
  const len = (n - 1) * 8;
  const fl = Math.min(R.half * 2.2 + 8, len * 0.2);
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < n; i++) {
      const da = i * 8,
        db = (n - 1 - i) * 8;
      const bl = Math.min(150, len * 0.42);
      y[i] = lerp(a.y, y[i], smooth(fl, bl, da));
      y[i] = lerp(b.y, y[i], smooth(fl, bl, db));
    }
    for (let i = 0; i < n; i++) {
      const wl = waterLevel(pts[i][0], pts[i][1]);
      if (wl > -0.5) y[i] = Math.max(y[i], wl + 3.4);
      y[i] = Math.max(y[i], 3.1);
    }
    const m = R.grade * 8 * (pass < 3 ? 1 : 1.25);
    for (let k = 0; k < 40; k++) {
      for (let i = 1; i < n; i++) {
        const d = y[i] - y[i - 1];
        if (Math.abs(d) > m) {
          const e = (Math.abs(d) - m) * 0.5 * Math.sign(d);
          if (i - 1 > 0) y[i - 1] += e;
          if (i < n - 1) y[i] -= e;
        }
      }
    }
    if (!inTown && !opt?.straight)
      for (let k = 0; k < 14; k++) {
        const o = Float32Array.from(y);
        for (let i = 1; i < n - 1; i++) y[i] = o[i] * 0.5 + (o[i - 1] + o[i + 1]) * 0.25;
      }
  }
  if (!inTown && !opt?.straight)
    y = vcurve(
      y,
      { highway: 1500, road: 480, dirt: 210, rail: 2600 }[cls] || 500,
      (i) => {
        const wl = waterLevel(pts[i][0], pts[i][1]);
        return Math.max(wl > -0.5 ? wl + 2.6 : -1e9, 2.4);
      },
      R.grade * 1.35,
    );
  y[0] = a.y;
  y[n - 1] = b.y;
  const span = new Set();
  if (cls === 'rail') {
    // level crossings: the track meets every road at the road's own height
    for (let pass = 0; pass < 4; pass++)
      for (const e of edges)
        for (let k = 1; k < e.pts.length; k++)
          for (let i = 1; i < n; i++) {
            if (Math.abs(e.pts[k][0] - pts[i][0]) > 12 || Math.abs(e.pts[k][1] - pts[i][1]) > 12) continue;
            if (!cross(e.pts[k - 1], e.pts[k], pts[i - 1], pts[i])) continue;
            // level crossing, or a trestle where the track is already well above the road
            const over = y[i] - e.y[k] > 3,
              dy = over ? Math.max(0, e.y[k] + 6.9 - y[i]) : e.y[k] - y[i];
            if (over) for (let q = Math.max(1, i - 3); q <= Math.min(n - 2, i + 2); q++) span.add(q);
            if (!pass)
              crossingsAt.push([
                (pts[i][0] + pts[i - 1][0]) / 2,
                (pts[i][1] + pts[i - 1][1]) / 2,
                e.a,
                e.b,
                Math.round(dy * 10) / 10,
                over,
              ]);
            for (let q = 1; q < n - 1; q++) {
              const w = 1 - smooth(0, 22, Math.abs(q - i));
              if (w > 0) y[q] += dy * w;
            }
          }
  }
  const br = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const wl = waterLevel(pts[i][0], pts[i][1]);
    if (y[i] - raw[i] > (cls === 'rail' ? 5 : 7) || wl > -0.5 || raw[i] < 0.4) br[i] = 1;
  }
  {
    let k = 0;
    while (k < n) {
      if (!br[k]) {
        k++;
        continue;
      }
      let m = k,
        w = 0;
      while (m < n && br[m]) {
        if (raw[m] < 0.4 || waterLevel(pts[m][0], pts[m][1]) > -0.5) w = 1;
        m++;
      }
      if (m - k < 4 && !w) for (let q = k; q < m; q++) br[q] = 0;
      k = m;
    }
  }
  if (!inTown) {
    const o = Uint8Array.from(br);
    for (let i = 1; i < n - 1; i++) if (o[i - 1] || o[i + 1]) br[i] = 1;
    for (let i = 2; i < n - 2; i++) if (!br[i] && br[i - 1] && (br[i + 1] || br[i + 2])) br[i] = 1;
  }
  {
    const q = Math.min(4, n - 1);
    (a.dirs ||= []).push(Math.atan2(pts[q][1] - a.z, pts[q][0] - a.x));
    (b.dirs ||= []).push(Math.atan2(pts[n - 1 - q][1] - b.z, pts[n - 1 - q][0] - b.x));
  }
  for (let i = 0; i < n; i++)
    if ((i < 6 || i > n - 7) && !opt?.straight && raw[i] > 0.4 && waterLevel(pts[i][0], pts[i][1]) < -0.4) br[i] = 0;
  for (const i of span) br[i] = 1;
  br[0] = br[n - 1] = 0;
  edges.push({ a: an, b: bn, c: cls, n: name || undefined, pts, y, br, inTown });
  markRoad(pts);
}
// Off-road trails for cross-country events.
const ROOM = 5.8; // meters between a track and the bridge over it
const trails = {};
for (const [id, t] of Object.entries(region.trails || {})) {
  const P = t.closed ? [...t.pts, t.pts[0]] : t.pts;
  let pts = [];
  let h = null;
  for (let i = 1; i < P.length; i++) {
    const a = { x: P[i - 1][0], z: P[i - 1][1], h },
      b = { x: P[i][0], z: P[i][1] };
    // a waypoint marked 'straight' is reached in a line; the others by whatever way suits the ground
    const leg =
      P[i][2] === 'straight'
        ? resample(
            [
              [a.x, a.z],
              [b.x, b.z],
            ],
            16,
          )
        : plan(a, b, 'trail');
    const u = leg[leg.length - 1],
      v = leg[Math.max(0, leg.length - 3)];
    h = Math.atan2(u[1] - v[1], u[0] - v[0]);
    pts.push(...(i > 1 ? leg.slice(1) : leg));
  }
  pts = resample(pts, 16);
  // cut out little out-and-back spurs that the planner leaves at waypoints
  for (let i = 0; i < pts.length - 3; i++)
    for (let j = Math.min(pts.length - 1, i + 10); j > i + 2; j--)
      if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < (j - i) * 16 * 0.42) {
        pts.splice(i + 1, j - i - 1);
        break;
      }
  pts = resample(pts, 16);
  if (t.closed) {
    const m = pts.length;
    pts = [...pts.slice(m - 13, m - 1), ...pts, ...pts.slice(1, 13)];
  }
  pts = smoothPath(pts, 9, 0.7);
  pts = resample(relaxRadius(resample(pts, 8), ROAD_CLASS.trail.minR), 8);
  if (t.closed) {
    let b = 1e9,
      k0 = 0,
      k1 = 0;
    for (let i = 0; i < 40; i++)
      for (let j = pts.length - 40; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < b) {
          b = d;
          k0 = i;
          k1 = j;
        }
      }
    pts = pts.slice(k0, k1 + 1);
    pts[pts.length - 1] = pts[0].slice();
  }
  const n = pts.length,
    y = new Float32Array(n),
    raw = pts.map((p) => G.at(p[0], p[1]));
  const ix = (i) => (t.closed ? ((i % (n - 1)) + n - 1) % (n - 1) : clamp(i, 0, n - 1));
  for (let i = 0; i < n; i++) {
    let s = 0,
      w = 0;
    for (let k = -6; k <= 6; k++) {
      const q = Math.exp(-(k * k) / 10);
      s += raw[ix(i + k)] * q;
      w += q;
    }
    y[i] = s / w;
    const wl = waterLevel(pts[i][0], pts[i][1]);
    if (wl > -0.5) y[i] = Math.max(y[i], wl - 0.45);
  }
  for (let k = 0; k < 160; k++) {
    for (let i = 1; i < n; i++) {
      const d = y[i] - y[i - 1],
        m = 8 * 0.27;
      if (Math.abs(d) > m) {
        const e = (Math.abs(d) - m) * 0.5 * Math.sign(d);
        y[i - 1] += e;
        y[i] -= e;
      }
    }
    if (t.closed) {
      const a = (y[0] + y[n - 1]) / 2;
      y[0] = y[n - 1] = a;
    }
  }
  // where the track crosses a road it has to meet the road's level
  const pins = new Map();
  for (let i = 0; i < n; i++)
    for (const e of edges) {
      let b = 1e9,
        bi = -1;
      for (let k = 0; k < e.pts.length; k += 1) {
        const d = Math.hypot(e.pts[k][0] - pts[i][0], e.pts[k][1] - pts[i][1]);
        if (d < b) {
          b = d;
          bi = k;
        }
      }
      if (b < ROAD_CLASS[e.c].half + 9 && !e.br[bi]) pins.set(i, e.y[bi]);
      // under a bridge there has to be room for a car with a roof rack
      else if (b < ROAD_CLASS[e.c].half + 9 && e.y[bi] - y[i] > 2 && e.y[bi] - y[i] < ROOM) pins.set(i, e.y[bi] - ROOM);
    }
  // and where it crosses a track that is there already, the two share the ground
  for (const o of Object.values(trails))
    for (let i = 0; i < n; i++)
      for (let k = 0; k < o.pts.length; k++)
        if (!pins.has(i) && Math.hypot(o.pts[k][0] - pts[i][0], o.pts[k][1] - pts[i][1]) < 9) pins.set(i, o.y[k]);
  for (let k = 0; k < 400; k++) {
    for (const [i, v] of pins) y[i] = v;
    for (let i = 1; i < n - 1; i++)
      if (!pins.has(i)) {
        const m = (y[i - 1] + y[i + 1]) / 2;
        y[i] += (m - y[i]) * (k < 60 ? 0.12 : 0.03);
      }
    for (let i = 1; i < n; i++) {
      const d = y[i] - y[i - 1],
        m = 8 * 0.27;
      if (Math.abs(d) > m) {
        const e = (Math.abs(d) - m) * 0.5 * Math.sign(d);
        if (!pins.has(i - 1)) y[i - 1] += e;
        if (!pins.has(i)) y[i] -= e;
      }
    }
  }
  vcurve(y, 130, (i) => pins.get(i) ?? -1e9, 0.29);
  // rounding the crests may have lifted the track off the road again: bring it back, easing out over the next 120 m
  const lift = new Float32Array(n),
    far = new Uint8Array(n).fill(99);
  for (const [i, v] of pins) {
    lift[i] = v - y[i];
    for (let k = -15; k <= 15; k++) if (i + k >= 0 && i + k < n) far[i + k] = Math.min(far[i + k], Math.abs(k));
  }
  for (let k = 0; k < 400; k++)
    for (let i = 1; i < n - 1; i++) if (far[i] > 0 && far[i] < 15) lift[i] = (lift[i - 1] + lift[i + 1]) / 2;
  for (let i = 0; i < n; i++) y[i] += lift[i];
  let g = 0,
    wetN = 0;
  for (let i = 2; i < pts.length; i++) {
    g = Math.max(g, Math.abs(y[i] - y[i - 2]) / 16);
    if (waterLevel(...pts[i]) > G.at(...pts[i])) wetN++;
  }
  console.log(`  trail ${id}: ${((pts.length * 8) / 1000).toFixed(1)} km, steepest ${(g * 100).toFixed(0)}%, water pts ${wetN}`);
  trails[id] = { closed: !!t.closed, pts, y };
}
// Report: lengths, grades, unintended crossings.
let km = {},
  worst = 0,
  crossings = 0;
const box = edges.map((e) => {
  let q = [1e9, 1e9, -1e9, -1e9];
  for (const p of e.pts) {
    q[0] = Math.min(q[0], p[0]);
    q[1] = Math.min(q[1], p[1]);
    q[2] = Math.max(q[2], p[0]);
    q[3] = Math.max(q[3], p[1]);
  }
  return q;
});
const X = (p, q, r, s) => {
  const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0;
};
for (let i = 0; i < edges.length; i++) {
  const e = edges[i];
  km[e.c] = (km[e.c] || 0) + ((e.pts.length - 1) * 8) / 1000;
  let g = 0;
  for (let k = 1; k < e.y.length; k++) g = Math.max(g, Math.abs(e.y[k] - e.y[k - 1]) / 8);
  if (g > ROAD_CLASS[e.c].grade * 1.6) console.log(`  steep ${(g * 100).toFixed(0)}% ${e.a}->${e.b}`);
  worst = Math.max(worst, g);
  for (let j = i + 1; j < edges.length; j++) {
    const f = edges[j];
    if (e.c === 'rail' || f.c === 'rail') continue;
    if (box[i][0] > box[j][2] || box[j][0] > box[i][2] || box[i][1] > box[j][3] || box[j][1] > box[i][3]) continue;
    for (let k = 1; k < e.pts.length; k++)
      for (let m = 1; m < f.pts.length; m++)
        if (
          X(e.pts[k - 1], e.pts[k], f.pts[m - 1], f.pts[m]) &&
          ![e.a, e.b].some((q) => (q === f.a || q === f.b) && Math.hypot(nodes[q].x - e.pts[k][0], nodes[q].z - e.pts[k][1]) < 26)
        ) {
          crossings++;
          console.log(`  CROSSING ${e.a}->${e.b} x ${f.a}->${f.b} at ${e.pts[k].map(Math.round)}`);
        }
  }
}
console.log(
  'km',
  Object.fromEntries(Object.entries(km).map(([k, v]) => [k, +v.toFixed(1)])),
  'total',
  Object.values(km)
    .reduce((a, b) => a + b, 0)
    .toFixed(1),
  'worst grade',
  (worst * 100).toFixed(1) + '%',
  'crossings',
  crossings,
  'bridge pts',
  edges.reduce((s, e) => s + e.br.reduce((a, b) => a + b, 0), 0),
  `${Date.now() - t0} ms`,
);
for (const c of crossingsAt)
  console.log(
    `  ${c[5] ? 'trestle' : 'level crossing'} at ${c[0].toFixed(0)},${c[1].toFixed(0)} with ${c[2]}->${c[3]}, moved ${c[4]} m`,
  );
const D = (v) => Math.round(v * 100);
const out = {
  v: 1,
  crossings: crossingsAt.filter((c) => !c[5]).map((c) => [Math.round(c[0]), Math.round(c[1])]),
  nodes: Object.fromEntries(
    Object.entries(nodes)
      .filter(([, n]) => !n.town || n.gate)
      .map(([k, n]) => [k, [D(n.x), D(n.y), D(n.z)]]),
  ),
  edges: edges
    .filter((e) => !e.inTown)
    .map((e) => {
      const p = [];
      let lx = 0,
        ly = 0,
        lz = 0;
      e.pts.forEach((q, i) => {
        const x = D(q[0]),
          y = D(e.y[i]),
          z = D(q[1]);
        p.push(x - lx, y - ly, z - lz);
        lx = x;
        ly = y;
        lz = z;
      });
      const runs = [];
      let k = 0;
      while (k < e.br.length) {
        if (e.br[k]) {
          let m = k;
          while (m < e.br.length && e.br[m]) m++;
          runs.push(k, m - 1);
          k = m;
        } else k++;
      }
      return { a: e.a, b: e.b, c: e.c, n: e.n, p, br: runs.length ? runs : undefined };
    }),
  trails: Object.fromEntries(
    Object.entries(trails).map(([k, t]) => {
      const p = [];
      let lx = 0,
        ly = 0,
        lz = 0;
      t.pts.forEach((q, i) => {
        const x = D(q[0]),
          y = D(t.y[i]),
          z = D(q[1]);
        p.push(x - lx, y - ly, z - lz);
        lx = x;
        ly = y;
        lz = z;
      });
      return [k, { closed: t.closed || undefined, p }];
    }),
  ),
};
fs.writeFileSync(
  path.join(dir, 'roads.baked.js'),
  `// Generated by tools/bake-roads.mjs from region.js. Do not edit by hand.\nexport default ${JSON.stringify(out)};\n`,
);
if (process.argv[3])
  fs.writeFileSync(
    process.argv[3],
    JSON.stringify({
      edges: edges.map((e) => ({ a: e.a, b: e.b, c: e.c, pts: e.pts, y: [...e.y], br: [...e.br] })),
      nodes,
      trails,
    }),
  );
