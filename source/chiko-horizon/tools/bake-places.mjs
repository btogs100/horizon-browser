// Finds spots for landmarks, bin chickens, roadside stands, farms, billboards and hidden cars, and writes places.baked.js.
// Usage: node tools/bake-places.mjs <entry-folder>
import path from 'node:path';
import fs from 'node:fs';
import { buildWorldData, decodeTrails, Ground } from '../src/world/world.js';
import { RoadNetwork } from '../src/world/roads.js';
import { rng, clamp } from '../src/core/math.js';
import { layoutTown, toWorld } from '../src/world/towns.js';
import { Parts } from '../src/world/parts.js';
import { PROP_INFO } from '../src/world/prop-info.js';
const entry = process.argv[2] || 'big-lap',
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
const B = new Parts(region);
/** Every part of the island gets its share of whatever is spread over the map, by the amount of land it has. */
const LANDS = B.list.map((p) => p.id);
const land = (x, z) => B.at(x, z);
const AREA = Object.fromEntries(LANDS.map((id) => [id, 0]));
for (let x = -region.size / 2 + 32; x < region.size / 2; x += 64)
  for (let z = -region.size / 2 + 32; z < region.size / 2; z += 64) if (G.terrain(x, z) > 2) AREA[land(x, z)]++;
/** How many of `total` things each part gets: at least one, and all of them together exactly `total`. */
const quota = (total) => {
  const sum = LANDS.reduce((a, id) => a + AREA[id], 0),
    want = LANDS.map((id) => ({ id, v: (AREA[id] / sum) * total })),
    out = Object.fromEntries(want.map((q) => [q.id, Math.max(1, Math.floor(q.v))]));
  let left = total - LANDS.reduce((a, id) => a + out[id], 0);
  want.sort((a, b) => b.v - Math.floor(b.v) - (a.v - Math.floor(a.v)));
  for (let i = 0; left > 0; i++, left--) out[want[i % want.length].id]++;
  return out;
};
/** Radius of the circle that a prop and its collision shapes fit into. */
const sizeOf = (p, s = 1) => {
  const I = PROP_INFO[p] || {};
  let r = I.r || 1.5;
  for (const [x, z, q] of I.circles || []) r = Math.max(r, Math.hypot(x, z) + q);
  for (const [x, z, hx, hz] of I.boxes || []) r = Math.max(r, Math.hypot(Math.abs(x) + hx, Math.abs(z) + hz));
  return (r + 1) * s;
};
const wide = (x, z) =>
  data.roadDist[
    clamp(Math.round((z - data.origin) / 4), 0, data.n - 1) * data.n + clamp(Math.round((x - data.origin) / 4), 0, data.n - 1)
  ];
/** Meters to the edge of the nearest road; exact close by, from the 4 m map farther away. */
const roadD = (x, z) => {
  const q = roads.query(x, z, null, {});
  return q.e ? q.d - q.e.half : Math.max(12, wide(x, z));
};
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
    if (e.cls === 'runway' || !ok(e)) continue;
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
/** The courses as they were baked, one point every 8 m: [x, z]. */
const TRACKS = Object.values(decodeTrails(baked)).map((t) => t.map((p) => [p[0], p[2]]));
const trailPoint = (x, z) => {
  let b = null;
  for (const t of TRACKS)
    for (const [px, pz] of t) {
      const d = Math.hypot(px - x, pz - z);
      if (!b || d < b.d) b = { x: px, z: pz, d };
    }
  return b;
};
const trail = (x, z) => trailPoint(x, z)?.d ?? 1e9;
const out = {
  landmarks: {},
  boards: [],
  stands: [],
  farms: [],
  billboards: [],
  finds: {},
  clearings: [],
};
const clear = (x, z, r) => out.clearings.push([r1(x), r1(z), r1(r)]);

// ---- landmarks
for (const l of P.landmarks) {
  let x = l.x,
    z = l.z,
    // turned toward the road it belongs to, once its place is known
    yaw = l.yaw === 'road' ? 0 : (l.yaw ?? 0);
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
    if (l.shift !== 0 && !l.float && l.sea == null) {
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
            d = R.range(6, 120),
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
  if (l.yaw === 'road') {
    const b = nearRoad(x, z);
    yaw = Math.atan2(b.x - x, b.z - z) / deg;
  }
  out.landmarks[l.id] = [r1(x), r1(z), r1(yaw)];
  if (!l.town) {
    const c = Math.cos(yaw * deg),
      s = Math.sin(yaw * deg);
    for (const [p, a, b, , k = 1] of l.props || []) {
      // long things get a row of circles instead of one big one
      const R0 = sizeOf(p, k);
      if (R0 > 30) for (let d = -R0; d <= R0; d += 9) clear(x + (a + d) * c + b * s, z - (a + d) * s + b * c, 9);
      else clear(x + a * c + b * s, z - a * s + b * c, R0 * 1.2 + 2 + Math.min(12, (PROP_INFO[p]?.h || 1) * 0.6));
    }
    // and a view of it from the road
    const b = nearRoad(x, z);
    if (!l.along && b.d < 260)
      for (let d = 12; d < b.d - 6; d += 9) clear(x + ((b.x - x) * d) / b.d, z + ((b.z - z) * d) / b.d, 8);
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

// ---- where a road comes into another part of the island, the sign should be easy to see
for (const e of roads.edges) {
  if (e.town || e.cls === 'runway') continue;
  for (let i = 1, was = land(e.x[0], e.z[0]); i < e.n; i++) {
    const now = land(e.x[i], e.z[i]);
    if (now !== was)
      for (const d of [-26, -9, 9, 26]) clear(roads.at(e, e.s[i] + d, {}).x, roads.at(e, e.s[i] + d, {}).z, e.half + 7);
    was = now;
  }
}

// ---- the cable car: a swath through the forest
if (P.lift) {
  const { from: a, to: b } = P.lift,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let d = 0; d <= l; d += 11) clear(a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, 8.5);
  clear(a[0], a[1], 14);
  clear(b[0], b[1], 14);
}

for (const m of P.machines || []) if (m.stand) clear(m.stand[0], m.stand[1], 9);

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

// ---- bins with something on top of them
const H = region.size / 2 - 160;
const LOW = region.altitude ? -50 : 3.5;
const COUNT = P.decor?.boards || 50;
const SHARE = quota(COUNT);
// first a fair share for the high country, then the rest anywhere
for (const side of LANDS)
  for (const [part, lo, gap, steep, max] of [
    [0.16, 330, 380, 0.36, 0.55],
    [0.36, 190, 420, 0.3, 0.5],
    [1, LOW, 560, 0.2, 0.42],
    [1, LOW, 420, 0.22, 0.44],
    [1, LOW, 330, 0.26, 0.46],
  ]) {
    const mine = () => out.boards.filter(([x, z]) => land(x, z) === side).length;
    let have = mine();
    for (let tries = 0; have < Math.round(SHARE[side] * part) && tries < 60000; tries++) {
      const x = R.range(-H, H),
        z = R.range(-H, H);
      if (land(x, z) !== side || !far(out.boards, x, z, gap)) continue;
      const y = G.terrain(x, z);
      if (y < lo || y > 640 || wide(x, z) > 60) continue;
      const s = G.sample(x, z, null, false);
      if (s.road || s.water > 0 || G.waterAt(x, z) > y - 0.4 || y < 1) continue;
      if (slope(x, z) > steep) continue;
      const b = nearRoad(x, z);
      if (b.d < 15 || b.d > 95 || inTown(x, z) || !far(secrets, x, z, 60) || !far(marks, x, z, 40)) continue;
      if (P.festival?.clear && Math.hypot(x - P.festival.clear[0], z - P.festival.clear[1]) < P.festival.clear[2]) continue;
      if (!reachable(x, z, b, max)) continue;
      out.boards.push([r1(x), r1(z), Math.round(R() * 360)]);
      clear(x, z, 5);
      have++;
    }
  }

// ---- roadside stands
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
      if (e.br[p.i] || roadD(x, z) < 3.6 || trail(x, z) < 19) continue;
      cand.push([x, z, Math.atan2(p.tz * sd, -p.tx * sd) / deg, slope(x, z)]);
    }
}
const names = P.standNames || [];
const PER = quota(P.decor?.stands || 16);
for (const side of LANDS) {
  let n = 0;
  for (const gap of [1300, 1050, 850, 650])
    for (const q of R.shuffle([...cand])) {
      if (n >= PER[side]) break;
      if (land(q[0], q[1]) !== side || !far(out.stands, q[0], q[1], gap) || !far(marks, q[0], q[1], 160)) continue;
      if (P.festival?.clear && Math.hypot(q[0] - P.festival.clear[0], q[1] - P.festival.clear[1]) < P.festival.clear[2] + 250)
        continue;
      out.stands.push([r1(q[0]), r1(q[1]), r1(q[2]), names[out.stands.length] || 'Stand ' + (out.stands.length + 1)]);
      clear(q[0], q[1], 7);
      n++;
    }
}

// ---- farmhouses, looking at the road
const FARMS = quota(P.decor?.farms || 0);
for (const side of LANDS) {
  let n = 0;
  for (let k = 0; k < 60000 && n < FARMS[side]; k++) {
    const x = R.range(-H, H),
      z = R.range(-H, H),
      y = G.terrain(x, z);
    if (
      land(x, z) !== side ||
      y < 3 ||
      y > 330 ||
      !far(out.farms, x, z, 560) ||
      !far(marks, x, z, 260) ||
      !far(secrets, x, z, 240) ||
      !far(out.stands, x, z, 120) ||
      !far(out.boards, x, z, 60)
    )
      continue;
    if (inTown(x, z, 160) || trail(x, z) < 40 || wide(x, z) < 26 || rough(x, z, 13) > 2.4 || G.waterAt(x, z) > y - 0.5) continue;
    if (P.festival?.clear && Math.hypot(x - P.festival.clear[0], z - P.festival.clear[1]) < P.festival.clear[2] + 220) continue;
    const b = nearRoad(x, z, (e) => ['road', 'highway', 'dirt'].includes(e.cls) && !e.town);
    if (!b || b.d < 36 || b.d > 110 || Math.abs(y - G.terrain(b.x, b.z)) > 9) continue;
    out.farms.push([r1(x), r1(z), r1(Math.atan2(b.x - x, b.z - z) / deg), R.int(0, 3)]);
    clear(x, z, 19);
    n++;
  }
}

// ---- billboards beside the highways, turned toward the drivers
for (const e of R.shuffle(roads.edges.filter((q) => q.cls === 'highway' || /Lap|Straight/.test(q.name || ''))))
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
      if (Math.abs(G.terrain(x, z) - p.y) > 1.4 || rough(x, z, 4) > 1 || roadD(x, z) < 6 || e.br[p.i] || trail(x, z) < 16)
        continue;
      if (P.festival?.clear && Math.hypot(x - P.festival.clear[0], z - P.festival.clear[1]) < P.festival.clear[2] + 40) continue;
      out.billboards.push([r1(x), r1(z), r1(Math.atan2(-p.tx * dirn, -p.tz * dirn) / deg + 14 * dirn)]);
      clear(x, z, 8);
    }

// ---- herds, where they like to live and where somebody will drive by
out.herds = [];
{
  const nb = data.biomes.length,
    share = (x, z, list) => {
      const at = (v) => clamp(Math.round((v + region.size / 2) / 8), 0, data.bwN - 1),
        i = at(z) * data.bwN + at(x);
      let w = 0;
      for (let b = 0; b < nb; b++) if (list.includes(data.biomes[b])) w += data.bw[i * nb + b];
      return w / 255;
    };
  for (const [kind, n, size, where] of P.wildlife || []) {
    const wet = where.includes('wet'),
      beach = where.includes('beach');
    let got = 0;
    for (let k = 0; k < 90000 && got < n; k++) {
      const x = R.range(-H, H),
        z = R.range(-H, H),
        y = G.terrain(x, z),
        w = G.waterAt(x, z);
      if (wet) {
        if (!(y > 0.6 && w > y - 0.35 && w < y + 0.5) || y > 40 || wide(x, z) > 400) continue;
      } else if (beach) {
        if (y < 0.7 || y > 2.6 || w > y - 0.3 || wide(x, z) > 260) continue;
      } else {
        if (y < 3 || w > y - 0.5 || share(x, z, where) < 0.55) continue;
        if (wide(x, z) < 13 || wide(x, z) > 90 || slope(x, z, 6) > 0.28) continue;
      }
      if (inTown(x, z, 60) || !far(marks, x, z, 60) || !far(out.farms, x, z, 34) || !far(out.stands, x, z, 40)) continue;
      if (out.herds.some((h) => Math.hypot(h[1] - x, h[2] - z) < (h[0] === kind ? 330 : 130))) continue;
      out.herds.push([kind, r1(x), r1(z), Math.max(2, Math.round(size * R.range(0.6, 1.3)))]);
      got++;
    }
    console.log('herds', kind, got, 'of', n);
  }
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
  'billboards',
  out.billboards.length,
  'clearings',
  out.clearings.length,
);
for (const side of LANDS)
  console.log(
    side || 'everywhere',
    'boards',
    out.boards.filter(([x, z]) => land(x, z) === side).length,
    'stands',
    out.stands.filter(([x, z]) => land(x, z) === side).length,
    'farms',
    out.farms.filter(([x, z]) => land(x, z) === side).length,
  );
const up = (y) => out.boards.filter(([x, z]) => G.terrain(x, z) > y).length;
console.log('boards above 190 m:', up(190), 'above 330 m:', up(330));
