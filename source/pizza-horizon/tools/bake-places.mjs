// Finds spots for landmarks, painted boards, roadside stands, farms, billboards, stations and hidden cars, and writes places.baked.js.
// Usage: node tools/bake-places.mjs <entry-folder>
import path from 'node:path';
import fs from 'node:fs';
import { buildWorldData, Ground } from '../src/world/world.js';
import { RoadNetwork } from '../src/world/roads.js';
import { rng, clamp } from '../src/core/math.js';
import { layoutTown, toWorld } from '../src/world/towns.js';
const entry = process.argv[2] || 'timber-county',
  dir = path.resolve(import.meta.dirname, '../src/series', entry);
const { default: region } = await import(path.join(dir, 'region.js'));
const { default: baked } = await import(path.join(dir, 'roads.baked.js'));
const { default: P } = await import(path.join(dir, 'places.js'));
region.clearings = [];
const data = buildWorldData(region, baked);
(region.towns || []).forEach((t, i) => {
  t.padY = data.pads[i];
});
const roads = new RoadNetwork(region, baked),
  G = new Ground(region, data, roads);
const R = rng(region.seed + 7);
const r1 = (v) => Math.round(v * 10) / 10,
  deg = Math.PI / 180;
/** Rough footprint radius of the props that matter when looking for room. */
const SIZE = {
  silos: 14,
  gus: 14,
  turbine: 7,
  bigtable: 7,
  kettle: 6,
  nightcap: 11,
  headframe: 14,
  lodge: 20,
  lastslice: 11,
  duster: 7,
  kiosk: 7,
  moose: 7,
  heron: 4,
  barn: 11,
  shed: 8,
  watertower: 7,
  depot: 12,
  gstation: 10,
  arch: 30,
  tent: 5,
  icehut: 4,
};
const sizeOf = (p, s = 1) => (SIZE[p] || 3) * s;
const roadD = (x, z) => {
  const q = roads.query(x, z, null, {});
  return q.e ? q.d - q.e.half : 1e9;
};
const wide = (x, z) =>
  data.roadDist[
    clamp(Math.round((z - data.origin) / 4), 0, data.n - 1) * data.n + clamp(Math.round((x - data.origin) / 4), 0, data.n - 1)
  ];
const slope = (x, z, d = 3) =>
  Math.hypot(G.terrain(x + d, z) - G.terrain(x - d, z), G.terrain(x, z + d) - G.terrain(x, z - d)) / (2 * d);
/** Worst height difference inside a circle. */
const rough = (x, z, r) => {
  let a = 1e9,
    b = -1e9;
  for (let i = 0; i < 12; i++)
    for (const q of [0.5, 1]) {
      const y = G.terrain(x + Math.cos(i * 0.5236) * r * q, z + Math.sin(i * 0.5236) * r * q);
      a = Math.min(a, y);
      b = Math.max(b, y);
    }
  return b - a;
};
const nearRoad = (x, z, ok = () => true) => {
  let d = 1e9,
    b = null;
  for (const e of roads.edges) {
    if (e.cls === 'rail' || e.cls === 'runway' || !ok(e)) continue;
    for (let i = 0; i < e.n; i += 3) {
      const q = Math.hypot(e.x[i] - x, e.z[i] - z);
      if (q < d) {
        d = q;
        b = { e, i, x: e.x[i], z: e.z[i], d: q };
      }
    }
  }
  return b;
};
/** Can a car drive in a straight line from the road to this spot? */
const reachable = (x, z, b, lim = 0.42) => {
  let py = G.terrain(b.x, b.z);
  const n = Math.max(8, Math.ceil(b.d / 6));
  for (let k = 1; k <= n; k++) {
    const t = k / n,
      qx = b.x + (x - b.x) * t,
      qz = b.z + (z - b.z) * t,
      qy = G.terrain(qx, qz);
    if (Math.abs(qy - py) / (b.d / n) > lim || G.waterAt(qx, qz) > qy + 0.2) return false;
    py = qy;
  }
  return true;
};
const inTown = (x, z, m = 30) =>
  region.towns.some((t) => Math.hypot(t.x - x, t.z - z) < Math.hypot(t.cols.at(-1), t.rows.at(-1)) + m);
const far = (list, x, z, d) => list.every((p) => Math.hypot(p[0] - x, p[1] - z) > d);
const trail = (x, z) => {
  let d = 1e9;
  for (const t of Object.values(region.trails || {}))
    for (let i = 0; i < t.pts.length - (t.closed ? 0 : 1); i++) {
      const a = t.pts[i],
        b = t.pts[(i + 1) % t.pts.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
      d = Math.min(d, Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k));
    }
  return d;
};
const trailPoint = (x, z) => {
  let b = null;
  for (const t of Object.values(region.trails || {}))
    for (let i = 0; i < t.pts.length - (t.closed ? 0 : 1); i++)
      for (let k = 0; k <= 10; k++) {
        const a = t.pts[i],
          c = t.pts[(i + 1) % t.pts.length],
          px = a[0] + ((c[0] - a[0]) * k) / 10,
          pz = a[1] + ((c[1] - a[1]) * k) / 10,
          d = Math.hypot(px - x, pz - z);
        if (!b || d < b.d) b = { x: px, z: pz, d };
      }
  return b;
};
const out = {
  landmarks: {},
  boards: [],
  stands: [],
  shore: [],
  farms: [],
  fences: [],
  billboards: [],
  stations: [],
  finds: {},
  clearings: [],
};
const clear = (x, z, r) => out.clearings.push([r1(x), r1(z), r1(r)]);

// ---- landmarks
for (const l of P.landmarks) {
  let x = l.x,
    z = l.z,
    yaw = l.yaw ?? 0;
  if (l.town) {
    const t = region.towns.find((q) => q.id === l.town),
      b = layoutTown(t).blocks.find((q) => q.kind === l.spot);
    [x, z] = toWorld(t, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2);
    yaw = -t.rot / deg;
  } else if (l.along) {
    // astride a road: [from, to, meters from the first end]
    const [a, b, d] = l.along,
      k = roads.nodes.get(a).links.find((q) => !q.e.town && (q.end ? q.e.a : q.e.b) === b),
      p = roads.at(k.e, k.end ? k.e.len - d : d, {});
    x = p.x;
    z = p.z;
    yaw = Math.atan2(p.tx, p.tz) / deg;
  } else if (l.at) {
    const n = roads.nodes.get(l.at);
    x = n.x + l.off[0];
    z = n.z + l.off[1];
    if (l.shift !== 0) {
      const free = (qx, qz) =>
        (l.props || []).every(([p, a, b, , s = 1]) => {
          const c = Math.cos(yaw * deg),
            q = Math.sin(yaw * deg);
          return roadD(qx + a * c + b * q, qz - a * q + b * c) > sizeOf(p, s) + 2;
        });
      const main = sizeOf(l.props[0][0]);
      if (!free(x, z) || rough(x, z, main) > 1.6) {
        let best = 1e9,
          X = x,
          Z = z;
        for (let k = 0; k < 2600; k++) {
          const a = R() * 6.283,
            d = R.range(6, 90),
            qx = n.x + Math.cos(a) * d,
            qz = n.z + Math.sin(a) * d;
          if (!free(qx, qz)) continue;
          const c = rough(qx, qz, main) * 9 + Math.abs(G.terrain(qx, qz) - n.y) * 1.6 + Math.hypot(qx - x, qz - z) * 0.3;
          if (c < best) {
            best = c;
            X = qx;
            Z = qz;
          }
        }
        x = X;
        z = Z;
      }
    }
  }
  out.landmarks[l.id] = [r1(x), r1(z), r1(yaw)];
  if (!l.town) {
    const c = Math.cos(yaw * deg),
      s = Math.sin(yaw * deg);
    for (const [p, a, b, , k = 1] of l.props || [])
      clear(x + a * c + b * s, z - a * s + b * c, p === 'arch' ? 34 : sizeOf(p, k) * 1.25 + 2);
  }
  console.log(
    l.id.padEnd(10),
    r1(x),
    r1(z),
    'h',
    r1(G.height(x, z)),
    'terrain',
    r1(G.terrain(x, z)),
    'rough',
    rough(x, z, l.props ? sizeOf(l.props[0][0]) : 8).toFixed(1),
    'road',
    r1(roadD(x, z)),
  );
}
const marks = Object.values(out.landmarks);

// ---- the stops of the train: a flat strip beside the rails, away from the crossings
for (const s of P.rail?.stops || []) {
  const n = roads.nodes.get(s.at);
  let best = 1e9,
    pick = null;
  for (const l of n.links)
    for (
      let d = l.end ? l.e.len - 12 : 12;
      l.end ? d > Math.max(0, l.e.len - 260) : d < Math.min(l.e.len, 260);
      d += l.end ? -6 : 6
    )
      for (const side of [1, -1]) {
        const p = roads.at(l.e, d, {}),
          x = p.x - p.tz * 8 * side,
          z = p.z + p.tx * 8 * side;
        let bad =
          Math.abs(G.terrain(x, z) - p.y) * 6 +
          rough(x, z, 9) * 5 +
          Math.hypot(x - n.x, z - n.z) * 0.03 +
          (side === s.side ? 0 : 4);
        for (const e of roads.edges)
          if (e.cls !== 'rail') for (let i = 0; i < e.n; i += 4) if (Math.hypot(e.x[i] - x, e.z[i] - z) < e.half + 15) bad += 60;
        if (bad < best) {
          best = bad;
          pick = [r1(x), r1(z), r1(Math.atan2(p.tz * side, -p.tx * side) / deg), l.e.id, r1(d)];
        }
      }
  out.stations.push(pick);
  clear(pick[0], pick[1], 14);
  console.log('station', s.at, pick.join(' '), 'cost', best.toFixed(1));
}

// ---- the gondola: a swath through the forest
if (P.lift) {
  const { from: a, to: b } = P.lift,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let d = 0; d <= l; d += 11) clear(a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, 8.5);
  clear(a[0], a[1], 14);
  clear(b[0], b[1], 14);
}

// ---- hidden cars
for (const f of P.finds || []) {
  let best = 1e9,
    pick = null;
  for (let k = 0; k < 9000; k++) {
    const a = R() * 6.283,
      d = Math.sqrt(R()) * (f.room || f.r * 0.85),
      x = f.near[0] + Math.cos(a) * d,
      z = f.near[1] + Math.sin(a) * d;
    if (inTown(x, z, 60) || !far(marks, x, z, 130) || G.waterAt(x, z) > G.terrain(x, z) - 0.5 || wide(x, z) < 16) continue;
    const q = rough(x, z, 11);
    if (q > 3) continue;
    let b = nearRoad(x, z);
    if (b.d < 55 || b.d > 330) continue;
    const t = trail(x, z);
    const c = q * 30 + Math.abs(b.d - 150) * 0.2 + (t < 16 ? 100 : 0);
    if (c > best) continue;
    // a trail will do as well as a road
    if (!reachable(x, z, b, 0.36) && !(t < 130 && (b = trailPoint(x, z)) && reachable(x, z, b, 0.4))) continue;
    best = c;
    pick = [r1(x), r1(z), r1(Math.atan2(b.x - x, b.z - z) / deg)];
  }
  if (!pick) throw new Error('no room for ' + f.id);
  out.finds[f.id] = pick;
  clear(pick[0], pick[1], 12);
  clear(pick[0] + Math.sin(pick[2] * deg) * 14, pick[1] + Math.cos(pick[2] * deg) * 14, 8);
  console.log('find', f.id.padEnd(9), pick.join(' '), 'y', r1(G.terrain(pick[0], pick[1])), 'cost', best.toFixed(1));
}
const secrets = Object.values(out.finds);

// ---- painted boards
const H = region.size / 2 - 160;
const LOW = region.altitude ? -50 : 3.5;
// first a fair share for the high country, then the rest anywhere
for (const [n, lo, gap, steep, max] of [
  [6, 480, 380, 0.36, 0.55],
  [15, 280, 420, 0.3, 0.5],
  [50, LOW, 560, 0.2, 0.42],
  [50, LOW, 420, 0.2, 0.42],
])
  for (let tries = 0; out.boards.length < n && tries < 90000; tries++) {
    const x = R.range(-H, lo > 100 ? 200 : H),
      z = R.range(-H, H);
    if (!far(out.boards, x, z, gap)) continue;
    const y = G.terrain(x, z);
    if (y < lo || y > 1000 || wide(x, z) > 60) continue;
    const s = G.sample(x, z, null, false);
    if (s.road || s.water > 0 || G.waterAt(x, z) > y - 0.4) continue;
    if (slope(x, z) > steep) continue;
    const b = nearRoad(x, z);
    if (b.d < 15 || b.d > 95 || inTown(x, z) || !far(secrets, x, z, 60) || !far(marks, x, z, 40)) continue;
    if (P.festival?.clear && Math.hypot(x - P.festival.clear[0], z - P.festival.clear[1]) < P.festival.clear[2]) continue;
    if (!reachable(x, z, b, max)) continue;
    out.boards.push([r1(x), r1(z), Math.round(R() * 360)]);
    clear(x, z, 5);
  }

// ---- roadside pizza stands
const cand = [];
for (const e of roads.edges) {
  if (e.town || !['road', 'highway', 'dirt'].includes(e.cls)) continue;
  for (let s = 70; s < e.len - 70; s += 35)
    for (const sd of [1, -1]) {
      const p = roads.at(e, s, {});
      const off = e.half + 5.6;
      const x = p.x - p.tz * off * sd,
        z = p.z + p.tx * off * sd;
      const y = G.terrain(x, z);
      if (Math.abs(y - p.y) > 1.1 || slope(x, z) > 0.12 || y < LOW || G.waterAt(x, z) > y - 0.4) continue;
      if (e.br[p.i] || roadD(x, z) < 3.6) continue;
      cand.push([x, z, Math.atan2(p.tz * sd, -p.tx * sd) / deg, slope(x, z)]);
    }
}
const names = P.standNames || [];
for (const q of R.shuffle(cand)) {
  if (out.stands.length >= 14) break;
  if (!far(out.stands, q[0], q[1], 1050) || !far(marks, q[0], q[1], 160) || !far(out.stations, q[0], q[1], 60)) continue;
  if (P.festival?.clear && Math.hypot(q[0] - P.festival.clear[0], q[1] - P.festival.clear[1]) < P.festival.clear[2] + 250)
    continue;
  out.stands.push([r1(q[0]), r1(q[1]), r1(q[2]), names[out.stands.length] || 'Stand ' + (out.stands.length + 1)]);
  clear(q[0], q[1], 7);
}

// ---- farms, with fences along the road
const plains = (x, z) => x > 1150 && G.terrain(x, z) < 95 && !(z > 2500 && x < 3000);
for (let k = 0; k < 60000 && out.farms.length < (P.decor?.farms || 0); k++) {
  const x = R.range(1150, H),
    z = R.range(-H, H);
  if (
    !plains(x, z) ||
    !far(out.farms, x, z, 560) ||
    !far(marks, x, z, 260) ||
    !far(secrets, x, z, 240) ||
    !far(out.stands, x, z, 120) ||
    !far(out.boards, x, z, 60)
  )
    continue;
  if (inTown(x, z, 160) || trail(x, z) < 40 || wide(x, z) < 26 || rough(x, z, 12) > 1.2) continue;
  if (P.festival?.clear && Math.hypot(x - P.festival.clear[0], z - P.festival.clear[1]) < P.festival.clear[2] + 220) continue;
  let rail = 1e9;
  for (const e of roads.edges)
    if (e.cls === 'rail' || e.cls === 'runway')
      for (let i = 0; i < e.n; i += 5) rail = Math.min(rail, Math.hypot(e.x[i] - x, e.z[i] - z));
  if (rail < 60) continue;
  const b = nearRoad(x, z, (e) => ['road', 'highway', 'dirt'].includes(e.cls) && !e.town);
  if (!b || b.d < 34 || b.d > 74 || Math.abs(G.terrain(x, z) - G.terrain(b.x, b.z)) > 3) continue;
  out.farms.push([r1(x), r1(z), r1(Math.atan2(b.x - x, b.z - z) / deg), R.int(0, 3)]);
  clear(x, z, 20);
  const e = b.e,
    s0 = e.s[b.i],
    m = roads.query(x, z, null, {}).lat >= 0 ? 1 : -1;
  const side = (x - e.x[b.i]) * -e.tz[b.i] + (z - e.z[b.i]) * e.tx[b.i] > 0 ? 1 : -1;
  void m;
  for (let d = -96; d <= 96; d += 6) {
    if (Math.abs(d) < 10) continue;
    const s = s0 + d;
    if (s < 40 || s > e.len - 40) continue;
    const p = roads.at(e, s, {}),
      o = e.half + 7.2,
      fx = p.x - p.tz * o * side,
      fz = p.z + p.tx * o * side;
    if (Math.abs(G.terrain(fx, fz) - p.y) > 1.6 || roadD(fx, fz) < 5 || !far(out.stands, fx, fz, 14) || e.br[p.i]) continue;
    out.fences.push([r1(fx), r1(fz), r1(Math.atan2(-p.tz, p.tx) / deg)]);
  }
}

// ---- billboards beside the highways, turned toward the drivers
for (const e of R.shuffle(roads.edges.filter((q) => q.cls === 'highway')))
  for (let s = 160; s < e.len - 120; s += 25)
    for (const dirn of [1, -1]) {
      if (out.billboards.length >= (P.decor?.billboards || 0)) break;
      const p = roads.at(e, s, {}),
        o = e.half + 9,
        x = p.x - p.tz * o * dirn,
        z = p.z + p.tx * o * dirn;
      if (
        !far(out.billboards, x, z, 620) ||
        !far(marks, x, z, 130) ||
        !far(out.stands, x, z, 70) ||
        !far(out.farms, x, z, 60) ||
        inTown(x, z, 90)
      )
        continue;
      if (Math.abs(G.terrain(x, z) - p.y) > 1.4 || rough(x, z, 4) > 1 || roadD(x, z) < 6 || e.br[p.i]) continue;
      if (P.festival?.clear && Math.hypot(x - P.festival.clear[0], z - P.festival.clear[1]) < P.festival.clear[2] + 40) continue;
      out.billboards.push([r1(x), r1(z), r1(Math.atan2(-p.tx * dirn, -p.tz * dirn) / deg + 14 * dirn)]);
      clear(x, z, 8);
    }
const f = P.festival;
if (f) out.clearings.push(f.clear || [f.x, f.z + 60, 190]);
fs.writeFileSync(
  path.join(dir, 'places.baked.js'),
  `// Generated by tools/bake-places.mjs. Do not edit by hand.\nexport default ${JSON.stringify(out)};\n`,
);
console.log(
  'boards',
  out.boards.length,
  'stands',
  out.stands.length,
  'of',
  cand.length,
  'candidates; farms',
  out.farms.length,
  'fences',
  out.fences.length,
  'billboards',
  out.billboards.length,
  'clearings',
  out.clearings.length,
);
const up = (y) => out.boards.filter(([x, z]) => G.terrain(x, z) > y).length;
console.log('boards above 300 m:', up(300), 'above 500 m:', up(500));
