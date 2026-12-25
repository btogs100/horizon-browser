// Finds spots for landmarks, boards, roadside stands and beach dressing, and writes places.baked.js.
// Usage: node tools/bake-places.mjs <entry-folder>
import path from 'node:path';
import fs from 'node:fs';
import { buildWorldData, Ground } from '../src/world/world.js';
import { RoadNetwork } from '../src/world/roads.js';
import { rng, clamp } from '../src/core/math.js';
import { layoutTown, toWorld } from '../src/world/towns.js';
const entry = process.argv[2] || 'costa-sombra',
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
const roadD = (x, z) => {
  let b = 1e9;
  const q = roads.query(x, z, null, {});
  if (q.e) b = q.d - q.e.half;
  return b;
};
const wide = (x, z) =>
  data.roadDist[
    clamp(Math.round((z - data.origin) / 4), 0, data.n - 1) * data.n + clamp(Math.round((x - data.origin) / 4), 0, data.n - 1)
  ];
const slope = (x, z, d = 3) =>
  Math.hypot(G.terrain(x + d, z) - G.terrain(x - d, z), G.terrain(x, z + d) - G.terrain(x, z - d)) / (2 * d);
const out = { landmarks: {}, boards: [], stands: [], shore: [], clearings: [] };
for (const l of P.landmarks) {
  let x = l.x,
    z = l.z,
    yaw = l.yaw ?? 0;
  if (l.town) {
    const t = region.towns.find((q) => q.id === l.town),
      b = layoutTown(t).blocks.find((q) => q.kind === l.spot);
    [x, z] = toWorld(t, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2);
    yaw = -t.rot / deg + 0;
  } else if (l.at) {
    const n = roads.nodes.get(l.at);
    if (l.yaw === 'road') {
      const e = n.links[0];
      const a = e.end ? e.e.n - 2 : 1;
      yaw = Math.atan2(e.e.tx[a], e.e.tz[a]) / deg;
    }
    x = n.x + l.off[0];
    z = n.z + l.off[1];
    if (l.shift !== 0 && l.yaw !== 'road')
      for (let k = 0; k < 60; k++) {
        let ok = true;
        for (const [p, a, b] of l.props) {
          const c = Math.cos(yaw * deg),
            s = Math.sin(yaw * deg);
          if (roadD(x + a * c + b * s, z - a * s + b * c) < ({ temple: 27, lighthouse: 9, dish: 6, kiosk: 5 }[p] || 3) + 2)
            ok = false;
        }
        if (ok) break;
        const d = Math.hypot(x - n.x, z - n.z) || 1;
        x += ((x - n.x) / d) * 3;
        z += ((z - n.z) / d) * 3;
      }
  }
  if (l.at && l.yaw !== 'road' && slope(x, z, 6) > 0.2) {
    const n = roads.nodes.get(l.at);
    let best = 1e9,
      X = x,
      Z = z;
    const need = Math.max(...l.props.map(([p]) => ({ temple: 27, lighthouse: 9, dish: 6, kiosk: 6 })[p] || 3)) + 2;
    for (let k = 0; k < 1600; k++) {
      const a = R() * 6.283,
        d = R.range(6, 70),
        qx = n.x + Math.cos(a) * d,
        qz = n.z + Math.sin(a) * d;
      if (roadD(qx, qz) < need) continue;
      const c = slope(qx, qz, 6) * 90 + Math.abs(G.terrain(qx, qz) - n.y) * 2.5 + Math.hypot(qx - x, qz - z) * 0.35;
      if (c < best) {
        best = c;
        X = qx;
        Z = qz;
      }
    }
    x = X;
    z = Z;
  }
  out.landmarks[l.id] = [r1(x), r1(z), r1(yaw)];
  const big = Math.max(
    6,
    ...(l.props || []).map(
      ([p, a, b]) => Math.hypot(a, b) + ({ temple: 36, lighthouse: 16, dish: 12, wreck: 22, arch: 30, bigtorta: 14 }[p] || 9),
    ),
  );
  if (!l.town) out.clearings.push([r1(x), r1(z), big]);
  console.log(
    l.id.padEnd(10),
    r1(x),
    r1(z),
    'h',
    r1(G.height(x, z)),
    'terrain',
    r1(G.terrain(x, z)),
    'slope',
    slope(x, z, 8).toFixed(2),
    'road',
    r1(roadD(x, z)),
  );
}
const H = region.size / 2 - 160;
const far = (list, x, z, d) => list.every((p) => Math.hypot(p[0] - x, p[1] - z) > d);
for (let tries = 0; out.boards.length < 50 && tries < 90000; tries++) {
  const x = R.range(-H, H),
    z = R.range(-H, H);
  if (!far(out.boards, x, z, tries < 45000 ? 560 : 420)) continue;
  const y = G.terrain(x, z);
  if (y < 3.5 || y > 520) continue;
  const w = wide(x, z);
  if (w > 60) continue;
  const s = G.sample(x, z, null, false);
  if (s.road || s.water > 0) continue;
  let d = 1e9,
    bx = 0,
    bz = 0;
  for (const e of roads.edges) {
    if (e.cls === 'runway') continue;
    for (let i = 0; i < e.n; i += 3) {
      const q = Math.hypot(e.x[i] - x, e.z[i] - z);
      if (q < d) {
        d = q;
        bx = e.x[i];
        bz = e.z[i];
      }
    }
  }
  if (d < 17 || d > 95) continue;
  if (slope(x, z) > 0.2) continue;
  let ok = true,
    py = G.terrain(bx, bz);
  for (let k = 1; k <= 12; k++) {
    const t = k / 12,
      qx = bx + (x - bx) * t,
      qz = bz + (z - bz) * t,
      qy = G.terrain(qx, qz);
    if (Math.abs(qy - py) / (d / 12) > 0.42 || G.waterAt(qx, qz) > qy + 0.2) {
      ok = false;
      break;
    }
    py = qy;
  }
  for (const t of region.towns) if (Math.hypot(t.x - x, t.z - z) < Math.hypot(t.cols.at(-1), t.rows.at(-1)) + 30) ok = false;
  if (!ok) continue;
  out.boards.push([r1(x), r1(z), Math.round(R() * 360)]);
  out.clearings.push([r1(x), r1(z), 5]);
}
const names = [
  'La Primera',
  'La Segunda',
  'El Bocado',
  'Dos Hermanas',
  'La Prisa',
  'El Descanso',
  'La Ahogada',
  'Don Migajas',
  'El Último',
  'La Curva',
  'Mostaza',
  'El Mirador',
  'La Desvelada',
  'Buen Pan',
];
const cand = [];
for (const e of roads.edges) {
  if (e.town || !['road', 'highway', 'dirt'].includes(e.cls)) continue;
  for (let s = 70; s < e.len - 70; s += 35)
    for (const sd of [1, -1]) {
      const p = roads.at(e, s, {});
      const off = e.half + 5.4;
      const x = p.x - p.tz * off * sd,
        z = p.z + p.tx * off * sd;
      const y = G.terrain(x, z);
      if (Math.abs(y - p.y) > 1.1 || slope(x, z) > 0.12 || y < 3) continue;
      const b = e.br[p.i];
      if (b) continue;
      if (roadD(x, z) < 3.6) continue;
      cand.push([x, z, Math.atan2(p.tz * sd, -p.tx * sd) / deg, slope(x, z)]);
    }
}
for (const q of R.shuffle(cand)) {
  if (out.stands.length >= 14) break;
  if (!far(out.stands, q[0], q[1], 1050) || !far(Object.values(out.landmarks), q[0], q[1], 160)) continue;
  out.stands.push([r1(q[0]), r1(q[1]), r1(q[2]), names[out.stands.length]]);
  out.clearings.push([r1(q[0]), r1(q[1]), 7]);
}
for (const s of P.shore || []) {
  let n = 0;
  for (let k = 0; k < 9000 && n < s.n; k++) {
    const a = R() * 6.283,
      d = Math.sqrt(R()) * s.r,
      x = s.x + Math.cos(a) * d,
      z = s.z + Math.sin(a) * d,
      y = G.terrain(x, z);
    if (
      y < 0.7 ||
      y > 3.6 ||
      slope(x, z) > 0.2 ||
      wide(x, z) < 4 ||
      roadD(x, z) < 5 ||
      !far(
        out.shore.map((q) => [q[1], q[2]]),
        x,
        z,
        5,
      )
    )
      continue;
    let sea = false;
    for (let j = 0; j < 8; j++) if (G.terrain(x + Math.cos(j * 0.785) * 40, z + Math.sin(j * 0.785) * 40) < 0) sea = true;
    if (!sea) continue;
    if (
      region.towns.some((t) => {
        const L = layoutTown(t);
        const c = Math.cos(t.rot),
          q = Math.sin(t.rot),
          u = (x - t.x) * c + (z - t.z) * q,
          v = -(x - t.x) * q + (z - t.z) * c;
        return L.blocks.some((b) => u > b.u0 - 4 && u < b.u1 + 4 && v > b.v0 - 4 && v < b.v1 + 4);
      })
    )
      continue;
    const p = R.pick(s.props);
    out.shore.push([p, r1(x), r1(z), Math.round(R() * 360), r1(R.range(0.9, 1.15) * 10) / 10]);
    if (p !== 'umbrella') out.clearings.push([r1(x), r1(z), 3.5]);
    n++;
  }
  console.log('shore', s.x, s.z, n);
}
const f = P.festival;
if (f) out.clearings.push([f.x, f.z + 60, 190]);
fs.writeFileSync(
  path.join(dir, 'places.baked.js'),
  `// Generated by tools/bake-places.mjs. Do not edit by hand.\nexport default ${JSON.stringify(out)};\n`,
);
console.log('boards', out.boards.length, 'stands', out.stands.length, 'of', cand.length, 'candidates; shore', out.shore.length);
