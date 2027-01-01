// Full-resolution world data: carved heightfield, ground cover, surface lookup. Pure JS; runs in the worker and in Node tests.
import { Noise, clamp, sat, smooth, lerp } from '../core/math.js';
import { Terrain, buildMacro, townSDF, overLake } from './terrain.js';
import { RoadNetwork } from './roads.js';
import { layoutTown, toTown, CURB } from './towns.js';
import { buildSnowMap, groundSnow, roadSnow, OFF } from './snow.js';

/** Grip = friction multiplier, drag = rolling resistance (N per N of load), rough = suspension chatter in meters. */
export const SURFACES = [
  { id: 'asphalt', grip: 1.0, wet: 0.8, drag: 0.012, rough: 0.002, dust: 0, color: [0.35, 0.34, 0.33] },
  { id: 'cobble', grip: 0.9, wet: 0.72, drag: 0.016, rough: 0.012, dust: 0.05, color: [0.45, 0.42, 0.38] },
  { id: 'dirt', grip: 0.76, wet: 0.8, drag: 0.03, rough: 0.022, dust: 1, color: [0.52, 0.38, 0.25], loose: 1 },
  { id: 'grass', grip: 0.66, wet: 0.72, drag: 0.05, rough: 0.034, dust: 0.45, color: [0.42, 0.4, 0.22], loose: 1 },
  { id: 'sand', grip: 0.6, wet: 1.1, drag: 0.085, rough: 0.026, dust: 1, color: [0.78, 0.66, 0.47], loose: 1 },
  { id: 'rock', grip: 0.82, wet: 0.8, drag: 0.03, rough: 0.05, dust: 0.3, color: [0.45, 0.4, 0.36], loose: 0 },
  { id: 'mud', grip: 0.58, wet: 0.85, drag: 0.07, rough: 0.034, dust: 0.25, color: [0.27, 0.2, 0.13], loose: 1 },
  { id: 'stone', grip: 0.94, wet: 0.8, drag: 0.014, rough: 0.004, dust: 0, color: [0.6, 0.56, 0.5] },
  { id: 'snow', grip: 0.5, wet: 1, drag: 0.062, rough: 0.018, dust: 1, color: [0.84, 0.88, 0.95], loose: 1, winter: 1 },
  { id: 'ice', grip: 0.34, wet: 0.9, drag: 0.008, rough: 0.003, dust: 0.3, color: [0.86, 0.92, 0.98], loose: 1, winter: 1 },
  { id: 'ballast', grip: 0.68, wet: 0.92, drag: 0.05, rough: 0.05, dust: 0.3, color: [0.42, 0.4, 0.38], loose: 1 },
];
export const SURF = Object.fromEntries(SURFACES.map((s, i) => [s.id, i]));
/** How far the road shoulder falls before it meets the terrain. The road mesh uses the same number. */
export const DROP = 0.62;
export const LAYERS = ['sand', 'desert', 'dry', 'grass', 'duff', 'alpine'];
const LAYER_SURF = [SURF.sand, SURF.dirt, SURF.grass, SURF.grass, SURF.grass, SURF.dirt];

export function buildWorldData(region, baked, onProgress = () => {}) {
  const terrain = new Terrain(region);
  onProgress(0.02);
  const M = buildMacro(region, terrain, (t) => onProgress(0.02 + t * 0.4));
  onProgress(0.44);
  const roads = new RoadNetwork(region, baked);
  const cell = region.cell,
    n = region.size / cell,
    o = -region.size / 2;
  const H = new Float32Array(n * n);
  const N = new Noise(region.seed + 31);
  const mn = M.n,
    mh = M.h,
    nb = terrain.biomes.length;
  const roughOf = terrain.biomes.map(
    (b) =>
      ({ ridges: 1.3, karst: 0.8, mesa: 0.55, hills: 0.3, dunes: 0.1, swell: 0.16, hogback: 0.6, fins: 0.4, park: 0.35 })[
        b.relief.type
      ] ?? 0.4,
  );
  const ice = M.lakes.filter((l) => l.frozen);
  // Upsample 8 m -> 4 m with a Catmull-Rom kernel on the odd samples, then add small-scale relief.
  const at = (i, j) => mh[clamp(j, 0, mn - 1) * mn + clamp(i, 0, mn - 1)];
  const mid = (a, b, c, d) => (b + c) * 0.5625 - (a + d) * 0.0625;
  for (let j = 0; j < n; j++) {
    const mj = j >> 1,
      oj = j & 1;
    for (let i = 0; i < n; i++) {
      const mi = i >> 1,
        oi = i & 1;
      let h;
      if (!oi && !oj) h = mh[mj * mn + mi];
      else if (oi && !oj) h = mid(at(mi - 1, mj), at(mi, mj), at(mi + 1, mj), at(mi + 2, mj));
      else if (!oi) h = mid(at(mi, mj - 1), at(mi, mj), at(mi, mj + 1), at(mi, mj + 2));
      else
        h =
          (mid(at(mi - 1, mj), at(mi, mj), at(mi + 1, mj), at(mi + 2, mj)) +
            mid(at(mi - 1, mj + 1), at(mi, mj + 1), at(mi + 1, mj + 1), at(mi + 2, mj + 1))) *
          0.5;
      if (h > 1.2) {
        const k = (mj * mn + mi) * nb;
        let r = 0;
        for (let b = 0; b < nb; b++) r += M.bw[k + b] * roughOf[b];
        r /= 255;
        const x = o + i * cell,
          z = o + j * cell;
        for (const l of ice) if (Math.abs(h - l.y) < 0.5 && Math.hypot(x - l.x, z - l.z) < l.r) r = 0;
        h += (N.n(x * 0.034, z * 0.034) * 0.75 + N.n(x * 0.083 + 5, z * 0.083) * 0.35) * r * Math.min(1, (h - 1.2) * 0.4);
      }
      H[j * n + i] = h;
    }
  }
  onProgress(0.56);
  for (const f of region.features || [])
    if (f.type === 'flat') {
      const r = f.r * 0.98;
      eachCell(f.x, f.z, r, (k, d) => {
        H[k] = lerp(H[k], f.h, 1 - smooth(r * 0.8, r, d));
      });
    }
  for (const t of region.towns || [])
    eachCell(t.x, t.z, 700, (k, _d, x, z) => {
      if (townSDF(t, x, z) < 32) H[k] = t.padY - 0.03;
    });
  // Cut and fill: every road adds a lower and an upper bound to the terrain around it, so crossings stay continuous.
  const lo = new Float32Array(n * n).fill(-1e9),
    hi = new Float32Array(n * n).fill(1e9),
    rd = new Float32Array(n * n).fill(99);
  const paved = new Uint8Array(n * n),
    rough = new Uint8Array(n * n),
    own = new Float32Array(n * n).fill(-1e9),
    cap = new Float32Array(n * n).fill(1e9); // ground never rises through a bridge deck, not even at the ends
  for (const e of roads.edges) {
    const flat = e.half + e.R.shoulder + 2.6,
      reach = 58,
      k1 = e.R.cut,
      k0 = 0.58;
    const isPaved = e.R.surface !== 'dirt' && e.R.surface !== 'ballast';
    for (let i = 0; i < e.n - 1; i++) {
      const br = e.br[i] && e.br[i + 1];
      const ax = e.x[i],
        az = e.z[i],
        dx = e.x[i + 1] - ax,
        dz = e.z[i + 1] - az,
        l2 = dx * dx + dz * dz;
      const R = br ? e.half + 6 : reach;
      const i0 = clamp(Math.ceil((Math.min(ax, ax + dx) - R - o) / cell), 0, n - 1),
        i1 = clamp(Math.floor((Math.max(ax, ax + dx) + R - o) / cell), 0, n - 1),
        j0 = clamp(Math.ceil((Math.min(az, az + dz) - R - o) / cell), 0, n - 1),
        j1 = clamp(Math.floor((Math.max(az, az + dz) + R - o) / cell), 0, n - 1);
      for (let b = j0; b <= j1; b++)
        for (let a = i0; a <= i1; a++) {
          const x = o + a * cell,
            z = o + b * cell;
          let t = ((x - ax) * dx + (z - az) * dz) / l2;
          t = sat(t);
          const px = x - ax - dx * t,
            pz = z - az - dz * t;
          const d = Math.sqrt(px * px + pz * pz);
          if (d > R) continue;
          const k = b * n + a;
          const y = lerp(e.y[i], e.y[i + 1], t);
          if (br) {
            if (d < e.half + 3) hi[k] = Math.min(hi[k], y - 2.2);
            if (d < e.half + 5.8) cap[k] = Math.min(cap[k], y - 0.66 - Math.abs(e.bank[i]) * d);
            continue;
          }
          const lat = px * -e.tz[i] + pz * e.tx[i];
          const q = Math.max(0, d - flat);
          const yb = y + e.bank[i] * clamp(lat, -e.half - 2, e.half + 2);
          const inner = lerp(0.62, 0.2, smooth(e.half + 1.2, flat, d));
          const l = yb - inner - q * k0,
            u = yb - inner + q * k1;
          if (l > lo[k]) lo[k] = l;
          if (u < hi[k]) hi[k] = u;
          const s = d - e.half;
          if (s < rd[k]) {
            rd[k] = s;
            own[k] = d < flat ? yb - inner : -1e9;
          }
          const m = Math.round(255 * sat((e.half + 2.2 - d) / 3.2));
          if (isPaved) paved[k] = Math.max(paved[k], m);
          else rough[k] = Math.max(rough[k], m);
        }
    }
  }
  const trails = decodeTrails(baked),
    td = new Float32Array(n * n).fill(99); // off-road routes: eased slopes and a worn track, but the ground keeps its bumps
  for (const t of Object.values(trails))
    for (let i = 0; i < t.length - 1; i++) {
      const [ax, ay, az] = t[i],
        [bx, by, bz] = t[i + 1];
      eachCell((ax + bx) / 2, (az + bz) / 2, 44, (k, _d, x, z) => {
        const dx = bx - ax,
          dz = bz - az,
          u = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
        const d = Math.hypot(x - ax - dx * u, z - az - dz * u);
        if (d > 40) return;
        const y = lerp(ay, by, u),
          q = Math.max(0, d - 8);
        const l = y - 0.05 - q * 0.55,
          h = y + 0.05 + q * 0.75;
        if (l > lo[k]) lo[k] = l;
        if (h < hi[k]) hi[k] = h;
        if (d < 8 && d < td[k] && rd[k] > 3.5) {
          td[k] = d;
          own[k] = y + clamp(H[k] - y, -0.05, 0.05);
        }
        if (d - 6.5 < rd[k]) rd[k] = Math.max(d - 6.5, Math.min(rd[k], 3.6));
        rough[k] = Math.max(rough[k], 190 * smooth(7.5, 3, d));
      });
    }
  for (let k = 0; k < H.length; k++) {
    let h = H[k];
    if (own[k] > -1e8) h = own[k];
    else if (lo[k] > hi[k]) h = (lo[k] + hi[k]) * 0.5;
    else h = h < lo[k] ? lo[k] : h > hi[k] ? hi[k] : h;
    H[k] = Math.min(h, cap[k]);
  }
  onProgress(0.68);

  // Ground cover weights at 8 m.
  const sn = region.size / 8;
  const splatA = new Uint8Array(sn * sn * 4),
    splatB = new Uint8Array(sn * sn * 4),
    surf = new Uint8Array(sn * sn);
  const G = terrain.biomes.map((b) => LAYERS.map((l) => b.ground[l] || 0)),
    strata = terrain.biomes.map((b) => b.strata || 0);
  const L = new Float32Array(LAYERS.length);
  const treeline = region.treeline ?? 620;
  const slice = (region.features || []).find((f) => f.type === 'slice');
  const toppings = (slice?.toppings || []).map(([a, b, r]) => {
    const c = Math.cos(slice.face || 0),
      s = Math.sin(slice.face || 0);
    return [slice.x + a * c - b * s, slice.z + a * s + b * c, r * 1.02, 1];
  });
  const crust =
    slice &&
    ((x, z) => {
      const c = Math.cos(slice.face || 0),
        s = Math.sin(slice.face || 0),
        u = (x - slice.x) * c + (z - slice.z) * s,
        q = (-(x - slice.x) * s + (z - slice.z) * c) / slice.half;
      if (u < 0 || Math.abs(q) > 1) return 0;
      return 1 - smooth(0.6, 1.1, Math.abs((u - slice.front - 120 * (1 - q * q)) / 96));
    });
  const riverWet = new Uint8Array(sn * sn);
  for (const r of M.rivers)
    for (const p of r.pts) {
      const R = r.width * 0.5 + 46;
      const i0 = Math.floor((p[0] - R - o) / 8),
        i1 = Math.ceil((p[0] + R - o) / 8),
        j0 = Math.floor((p[2] - R - o) / 8),
        j1 = Math.ceil((p[2] + R - o) / 8);
      for (let b = Math.max(0, j0); b <= Math.min(sn - 1, j1); b++)
        for (let a = Math.max(0, i0); a <= Math.min(sn - 1, i1); a++) {
          const d = Math.hypot(o + a * 8 - p[0], o + b * 8 - p[2]);
          const v = 255 * (1 - smooth(r.width * 0.5, R, d));
          const k = b * sn + a;
          if (v > riverWet[k]) riverWet[k] = v;
        }
    }
  for (let j = 0; j < sn; j++)
    for (let i = 0; i < sn; i++) {
      const x = o + i * 8,
        z = o + j * 8,
        k = j * mn + i,
        s = j * sn + i;
      const h = H[j * 2 * n + i * 2];
      L.fill(0);
      let st = 0;
      for (let b = 0; b < nb; b++) {
        const w = M.bw[k * nb + b] / 255;
        if (w < 0.004) continue;
        for (let l = 0; l < L.length; l++) L[l] += w * G[b][l];
        st += w * strata[b];
      }
      const f = N.fbm(x * 0.0062, z * 0.0062, 3) * 1.6,
        g = N.n(x * 0.021 + 9, z * 0.021) * 0.8;
      L[2] *= sat(0.62 + f + g * 0.4);
      L[3] *= sat(0.6 - f + g * 0.3);
      L[1] *= sat(0.9 + g * 0.3);
      L[5] *= sat(0.4 + f + (h - 330) / 260);
      L[4] *= sat(0.75 - f * 0.5 + g * 0.3) * smooth(treeline + 40, treeline - 90, h);
      const d = M.coast[k] / 10;
      const beach = h < 7 ? smooth(105, 34, d) * smooth(6.5, 3.4, h) : 0;
      const wet = riverWet[s] / 255;
      L[0] += beach * 6;
      L[3] += wet * 1.1 * (1 - st * 0.4);
      L[2] *= 1 - wet;
      if (h > treeline - 60) L[5] += smooth(treeline - 60, treeline + 80, h) * 4;
      if (toppings.length)
        for (const [tx, tz, tr, kind] of toppings) {
          const q = Math.hypot(x - tx, z - tz) / tr;
          if (q > 1) continue;
          if (kind) {
            L[1] += 9 * (1 - smooth(0.8, 1, q));
            st = Math.max(st, 1 - smooth(0.85, 1, q));
          }
        }
      if (crust) {
        const w = crust(x, z);
        if (w > 0) {
          L[2] += 5 * w;
          L[5] *= 1 - w;
          st *= 1 - w;
        }
      }
      let sum = 0;
      for (let l = 0; l < L.length; l++) {
        L[l] = L[l] * L[l];
        sum += L[l];
      }
      sum = sum || 1;
      const kk = j * 2 * n + i * 2;
      const dr = rough[kk] / 255;
      for (let l = 0; l < L.length; l++) L[l] = (L[l] / sum) * (1 - dr * 0.92);
      L[1] += dr * 0.92;
      splatA[s * 4] = L[0] * 255;
      splatA[s * 4 + 1] = L[1] * 255;
      splatA[s * 4 + 2] = L[2] * 255;
      splatA[s * 4 + 3] = L[3] * 255;
      splatB[s * 4] = L[4] * 255;
      splatB[s * 4 + 1] = L[5] * 255;
      splatB[s * 4 + 2] = sat(st) * 255;
      splatB[s * 4 + 3] = Math.max(wet, smooth(4, 0.4, h)) * 255;
      let bi = 0;
      for (let l = 1; l < L.length; l++) if (L[l] > L[bi]) bi = l;
      surf[s] = LAYER_SURF[bi];
    }
  const at4 = (x, z) => H[clamp(Math.round((z - o) / cell), 0, n - 1) * n + clamp(Math.round((x - o) / cell), 0, n - 1)];
  const snowMap = buildSnowMap(region, sn, o, new Noise(region.seed + 57), at4, M.lakes);
  for (let k = 0; k < sn * sn; k++) if (snowMap[k * 4 + 1] > 127) surf[k] = SURF.ice;
  onProgress(0.8);
  for (const t of region.towns || [])
    eachCell(t.x, t.z, 560, (k, _d, x, z) => {
      const s = townSDF(t, x, z);
      if (s < 16) paved[k] = Math.max(paved[k], 150 * smooth(16, 4, s));
    });
  for (const f of region.features || [])
    if (f.id === 'festival')
      // worn by thousands of shoes: dusty in the middle, no tall grass anywhere
      eachCell(f.x, f.z, f.r, (k, d) => {
        paved[k] = Math.max(paved[k], 70 * smooth(f.r * 0.8, f.r * 0.5, d), 20 * smooth(f.r, f.r * 0.96, d));
      });
  // Normals, road mask and cavity at full resolution.
  const nrm = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const l = H[i ? k - 1 : k],
        r = H[i < n - 1 ? k + 1 : k],
        u = H[j ? k - n : k],
        d = H[j < n - 1 ? k + n : k];
      let nx = (l - r) / (2 * cell),
        nz = (u - d) / (2 * cell);
      const il = 1 / Math.sqrt(nx * nx + nz * nz + 1);
      nx *= il;
      nz *= il;
      const i3 = i > 3 ? k - 4 : k,
        i4 = i < n - 4 ? k + 4 : k,
        j3 = j > 3 ? k - 4 * n : k,
        j4 = j < n - 4 ? k + 4 * n : k;
      const cav = (H[i3] + H[i4] + H[j3] + H[j4]) * 0.25 - H[k];
      nrm[k * 4] = nx * 127 + 128;
      nrm[k * 4 + 1] = nz * 127 + 128;
      nrm[k * 4 + 2] = paved[k];
      nrm[k * 4 + 3] = clamp(200 - cav * 17, 70, 255);
    }
  onProgress(0.92);
  // Scenery beyond the playable square, on a net that is dense at the edge of the map and gets wider with the distance.
  const lim = region.size / 2,
    half = [];
  for (let x = 128; x < lim; x += 128) half.push(x);
  half.push(lim);
  for (let x = lim, d = 90; x < lim * 3; d *= 1.09) half.push((x = Math.min(x + d, lim * 3)));
  const net = new Float32Array([...half.map((x) => -x).reverse(), 0, ...half]),
    on = net.length,
    outer = new Float32Array(on * on),
    hidden = lim - 200; // under the real ground, where nobody sees it
  for (let j = 0; j < on; j++)
    for (let i = 0; i < on; i++)
      if (Math.abs(net[i]) > hidden || Math.abs(net[j]) > hidden) outer[j * on + i] = terrain.height(net[i], net[j]);
  onProgress(0.98);
  return {
    n,
    cell,
    origin: o,
    H,
    nrm,
    splatN: sn,
    splatA,
    splatB,
    surf,
    snowMap,
    rivers: M.rivers,
    lakes: M.lakes,
    outer: { net, h: outer },
    pads: (region.towns || []).map((t) => t.padY),
    bw: M.bw,
    bwN: mn,
    biomes: terrain.biomes.map((b) => b.id),
    roadDist: rd,
    roads,
  };

  function eachCell(x, z, r, fn) {
    const i0 = clamp(Math.floor((x - r - o) / cell), 0, n - 1),
      i1 = clamp(Math.ceil((x + r - o) / cell), 0, n - 1),
      j0 = clamp(Math.floor((z - r - o) / cell), 0, n - 1),
      j1 = clamp(Math.ceil((z + r - o) / cell), 0, n - 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = o + i * cell,
          pz = o + j * cell,
          d = Math.hypot(px - x, pz - z);
        if (d <= r) fn(j * n + i, d, px, pz);
      }
  }
}

export function decodeTrails(baked) {
  const o = {};
  for (const [k, t] of Object.entries(baked.trails || {})) {
    const a = [];
    let x = 0,
      y = 0,
      z = 0;
    for (let i = 0; i < t.p.length; i += 3) {
      x += t.p[i];
      y += t.p[i + 1];
      z += t.p[i + 2];
      a.push([x / 100, y / 100, z / 100]);
    }
    a.closed = !!t.closed;
    o[k] = a;
  }
  return o;
}

/** Everything the simulation needs to know about the ground under a point. */
export class Ground {
  constructor(region, data, roads) {
    this.region = region;
    this.H = data.H;
    this.n = data.n;
    this.cell = data.cell;
    this.o = data.origin;
    this.roads = roads;
    this.surf = data.surf;
    this.sn = data.splatN;
    this.rivers = data.rivers;
    this.lakes = data.lakes || [];
    this.sea = region.coast ? 0 : -1e9;
    this.snowMap = data.snowMap;
    /** Altitude above which snow lies, and how much has just fallen (0..1). Set by the game, read by tires and shaders alike. */
    this.snowLine = OFF;
    this.fresh = 0;
    this.limit = region.size / 2 - 40;
    (region.towns || []).forEach((t, i) => {
      t.padY = data.pads[i];
      t._r = Math.hypot(t.cols.at(-1) - t.cols[0], t.rows.at(-1) - t.rows[0]) / 2 + 90;
      t._cx = t.x;
      t._cz = t.z;
    });
    this.towns = region.towns || [];
    this.out = { h: 0, nx: 0, ny: 1, nz: 0, s: 0, road: null, lat: 0, water: 0, bridge: 0, snow: 0 };
    this._riverGrid();
    this._q = { d: 1e9 };
  }
  _riverGrid() {
    this.rg = new Map();
    for (const r of this.rivers)
      for (let i = 0; i < r.pts.length - 1; i++) {
        const p = r.pts[i],
          q = r.pts[i + 1];
        const k0 = Math.floor((Math.min(p[0], q[0]) - r.width) / 64),
          k1 = Math.floor((Math.max(p[0], q[0]) + r.width) / 64),
          m0 = Math.floor((Math.min(p[2], q[2]) - r.width) / 64),
          m1 = Math.floor((Math.max(p[2], q[2]) + r.width) / 64);
        for (let b = m0; b <= m1; b++)
          for (let a = k0; a <= k1; a++) {
            const key = a * 4096 + b;
            if (!this.rg.has(key)) this.rg.set(key, []);
            this.rg.get(key).push([r, i]);
          }
      }
  }
  /** Terrain only, split into the same triangles the renderer draws. */
  terrain(x, z) {
    const n = this.n;
    let u = (x - this.o) / this.cell,
      v = (z - this.o) / this.cell;
    u = clamp(u, 0, n - 1.001);
    v = clamp(v, 0, n - 1.001);
    const i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      H = this.H,
      k = j * n + i;
    const a = H[k],
      b = H[k + 1],
      c = H[k + n],
      d = H[k + n + 1];
    return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
  }
  waterAt(x, z) {
    // surface level of the sea or a river here, or -1e9
    let w = -1e9;
    const l = this.rg.get(Math.floor(x / 64) * 4096 + Math.floor(z / 64));
    if (l)
      for (const [r, i] of l) {
        const p = r.pts[i],
          q = r.pts[i + 1];
        const dx = q[0] - p[0],
          dz = q[2] - p[2];
        let t = ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz);
        if (t < -0.2 || t > 1.2) continue;
        t = sat(t);
        if (Math.hypot(p[0] + dx * t - x, p[2] + dz * t - z) < r.width * 0.5 + 6) w = Math.max(w, lerp(p[1], q[1], t));
      }
    for (const l of this.lakes) if (!l.frozen && overLake(l, x, z)) w = Math.max(w, l.y);
    return Math.max(w, this.sea);
  }
  /** Snow on the road (0..1) near a point; used by the drivers of other cars. */
  roadSnowAt(x, z, h) {
    if (this.snowLine >= OFF && !this.fresh) return 0;
    const i = clamp(((x - this.o) / 8) | 0, 0, this.sn - 1),
      j = clamp(((z - this.o) / 8) | 0, 0, this.sn - 1);
    return roadSnow(h, this.snowMap[(j * this.sn + i) * 4], this.snowLine, this.fresh);
  }
  height(x, z, yHint = null) {
    return this.sample(x, z, yHint, false).h;
  }
  sample(x, z, yHint = null, normal = true) {
    const o = this.out;
    let h = this.terrain(x, z);
    const si = clamp(((x - this.o) / 8) | 0, 0, this.sn - 1),
      sj = clamp(((z - this.o) / 8) | 0, 0, this.sn - 1);
    let s = this.surf[sj * this.sn + si],
      street = false;
    o.road = null;
    o.bridge = 0;
    o.lat = 0;
    const q = this.roads.query(x, z, yHint, this._q);
    if (q.e) {
      const e = q.e,
        edge = e.half + 0.35,
        w = e.R.shoulder + 1.1;
      if (q.d < edge) {
        if (q.bridge || q.y > h - 1.5) {
          h = Math.max(q.y, q.bridge ? -1e9 : q.y);
          s = e.cls === 'dirt' ? SURF.dirt : e.cls === 'cobble' ? SURF.cobble : e.cls === 'rail' ? SURF.ballast : SURF.asphalt;
          o.road = e;
          o.bridge = q.bridge;
        }
      } else if (!q.bridge && q.d < edge + w) {
        const hs = q.y - DROP * smooth(0, 1, (q.d - edge) / w);
        if (hs > h) h = hs;
        if (q.d < edge + w * 0.6 && s === SURF.grass) s = SURF.dirt;
      } else if (q.bridge && q.d < e.half + 0.8) {
        h = q.y;
        o.bridge = 1;
        s = SURF.stone;
      }
      o.lat = q.lat;
    }
    for (const t of this.towns) {
      const dx = x - t._cx,
        dz = z - t._cz;
      if (dx * dx + dz * dz > t._r * t._r) continue;
      const [u, v] = toTown(t, x, z);
      for (const b of layoutTown(t).blocks)
        if (u > b.u0 && u < b.u1 && v > b.v0 && v < b.v1) {
          const ed = Math.min(u - b.u0, b.u1 - u, v - b.v0, b.v1 - v);
          h = t.padY + CURB * smooth(0, 0.22, ed);
          s = SURF.stone;
          o.road = null;
          street = true;
          break;
        }
    }
    o.snow = 0;
    if (this.snowLine < OFF || this.fresh > 0) {
      const m = (sj * this.sn + si) * 4;
      if ((o.road && s !== SURF.ballast) || street) o.snow = roadSnow(h, this.snowMap[m], this.snowLine, this.fresh);
      else if (s !== SURF.ice) {
        o.snow = groundSnow(h, this.snowMap[m], this.snowMap[m + 2], this.snowLine, this.fresh);
        if (o.snow > 0.5) {
          s = SURF.snow;
          o.snow = 0; // the surface itself is snow now
        }
      }
    }
    o.h = h;
    o.s = s;
    o.water = 0;
    if (h < 40 || this.rg.size || this.lakes.length) {
      const lv = this.waterAt(x, z);
      if (lv > h) o.water = lv - h;
    }
    if (normal) {
      const y = yHint ?? h + 0.5;
      const e = 0.7;
      const hx1 = this._h(x + e, z, y),
        hx0 = this._h(x - e, z, y),
        hz1 = this._h(x, z + e, y),
        hz0 = this._h(x, z - e, y);
      let nx = (hx0 - hx1) / (2 * e),
        nz = (hz0 - hz1) / (2 * e);
      nx = clamp(nx, -2, 2);
      nz = clamp(nz, -2, 2);
      const l = 1 / Math.sqrt(nx * nx + nz * nz + 1);
      o.nx = nx * l;
      o.ny = l;
      o.nz = nz * l;
      o.h = h;
      o.s = s;
    }
    return o;
  }
  _h(x, z, y) {
    let h = this.terrain(x, z);
    const q = this.roads.query(x, z, y, (this._q2 ||= {}));
    if (q.e) {
      const edge = q.e.half + 0.35,
        w = q.e.R.shoulder + 1.1;
      if (q.d < edge) {
        if (q.bridge || q.y > h - 1.5) return q.y;
      } else if (q.bridge && q.d < q.e.half + 0.8) return q.y;
      else if (!q.bridge && q.d < edge + w) return Math.max(h, q.y - DROP * smooth(0, 1, (q.d - edge) / w));
    }
    return h;
  }
}
