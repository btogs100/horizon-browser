// The festival ground: models for everything that has been set down, streets one can drive on, a way out, and nothing on the public roads.
// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, Ground } from '../../src/world/world.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { Colliders } from '../../src/world/colliders.js';
import { Places } from '../../src/world/places.js';
import { infoOf } from '../../src/world/fair-info.js';
import mainPlaces from '../../src/series/timber-county/places.js';
import { LOOK } from '../models/fair-look.mjs';

const ID = 'timber-county',
  { region, baked, places } = REGIONS[ID],
  P = { ...mainPlaces, festival: { ...mainPlaces.festival, carpet: null } }, // the one thing that has to be painted on a canvas
  data = buildWorldData(region, baked);
region.towns.forEach((t, i) => {
  t.padY = data.pads?.[i];
});
const roads = data.roads || new RoadNetwork(region, baked),
  ground = new Ground(region, data, roads),
  solids = new Colliders(),
  // enough of the engine to put things on the ground
  shelf = () => {
    const all = [];
    return {
      all,
      add: (type, o = {}) => (all.push({ type, s: 1, yaw: 0, ...o }), all.at(-1)),
      remove() {},
      swap: (p, type) => (p.type = type),
      moving: new Set(),
    };
  },
  props = shelf(),
  goods = shelf(),
  world = new Places(
    {
      ground,
      roads,
      scene: { add() {} },
      systems: [],
      sky: null,
      q: {},
      renderer: { domElement: { height: 720 } },
      entry: { region, baked, places: P },
    },
    props,
    { byId: {}, addLights() {} },
    solids,
    P,
    places,
    goods,
  ),
  fair = world.fair;
/** Distance from a point to the outside of a box or a cylinder, below zero inside it. */
const gap = (o, x, z) => {
  if (o.r) return Math.hypot(x - o.x, z - o.z) - o.r;
  const dx = x - o.x,
    dz = z - o.z,
    u = Math.abs(dx * o.c + dz * o.s) - o.hx,
    v = Math.abs(-dx * o.s + dz * o.c) - o.hz;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v));
};
/** What a car of this radius would run into. Things that give way do not count, and neither does what hangs overhead. */
const hits = (x, z, r) =>
  [...solids.near(x, z, r + 1)]
    .filter((o) => !o.knock && fair.y + 0.3 < (o.y1 ?? 1e9) && fair.y + 1 > (o.y0 ?? -1e9) && gap(o, x, z) < r)
    .map((o) => o.prop?.type || 'post');

test('there is a model for everything on the festival ground, and a word about how it behaves', () => {
  const file = fs.readFileSync(new URL(`../../src/series/${ID}/assets/fair.glb`, import.meta.url)),
    json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString('utf8')),
    have = new Set((json.nodes || []).map((n) => n.name).concat((json.meshes || []).map((m) => m.name)));
  const used = [...new Set(goods.all.map((p) => p.type))];
  assert.ok(used.length > 60, `${used.length} kinds of things`);
  assert.ok(goods.all.length > 3000, `${goods.all.length} things`);
  assert.deepEqual(
    used.filter((t) => ![0, 1, 2].every((l) => have.has(`${t}_${l}`))),
    [],
  );
  assert.deepEqual(
    used.filter((t) => LOOK.skip?.includes(t)),
    [],
  );
  assert.ok(used.every((t) => infoOf(t).far > 100));
});

test('nothing on the festival ground stands on a public road', () => {
  const bad = new Set(),
    q = {};
  for (const e of roads.edges)
    for (let s = 2; s < e.len - 2; s += 3) {
      roads.at(e, s, q);
      if (Math.hypot(q.x - fair.T.x, q.z - fair.T.z) > 420) continue;
      for (const l of [-0.8, -0.4, 0, 0.4, 0.8])
        for (const t of hits(q.x - q.tz * l * e.half, q.z + q.tx * l * e.half, 0.9))
          bad.add(`${t} on ${e.a} to ${e.b} at ${Math.round(s)} m`);
    }
  assert.deepEqual([...bad], []);
});

test('the streets of the festival are wide enough for a car from one end to the other', () => {
  const bad = new Set();
  for (const [u0, v0, u1, v1, half] of fair.lanes) {
    const L = Math.hypot(u1 - u0, v1 - v0),
      nu = -(v1 - v0) / L,
      nv = (u1 - u0) / L;
    for (let s = 0; s <= L; s += 1) {
      const u = u0 + ((u1 - u0) * s) / L,
        v = v0 + ((v1 - v0) * s) / L;
      // somewhere across the street there has to be room
      let free = false,
        what = [];
      for (let o = -half + 1.1; o <= half - 1.1 && !free; o += 0.3) {
        const h = hits(...fair.w(u + nu * o, v + nv * o), 1.15);
        if (!h.length) free = true;
        else what = h;
      }
      if (!free) bad.add(`${what[0]} at ${Math.round(u)}, ${Math.round(v)}`);
    }
  }
  assert.deepEqual([...bad], []);
});

test('from the parking spot one can get to every street, to the dirt arena, and out to the road', () => {
  const C = 1.5,
    N = 260,
    at = (i, j) => [fair.T.x + (i - N) * C, fair.T.z + (j - N) * C],
    M = 2 * N + 1,
    seen = new Uint8Array(M * M),
    [px, pz] = P.festival.park,
    start = [Math.round((px - fair.T.x) / C) + N, Math.round((pz - fair.T.z) / C) + N],
    list = [start];
  seen[start[1] * M + start[0]] = 1;
  while (list.length) {
    const [i, j] = list.pop();
    for (const [a, b] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ]) {
      if (a < 0 || b < 0 || a >= M || b >= M || seen[b * M + a]) continue;
      if (hits(...at(a, b), 1.2).length) continue;
      seen[b * M + a] = 1;
      list.push([a, b]);
    }
  }
  const reached = (x, z, r = 2) => {
    const i = Math.round((x - fair.T.x) / C) + N,
      j = Math.round((z - fair.T.z) / C) + N;
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (seen[(j + b) * M + i + a]) return true;
    return false;
  };
  for (const [u0, v0, u1, v1] of fair.lanes)
    for (const f of [0.1, 0.5, 0.9])
      assert.ok(reached(...fair.w(u0 + (u1 - u0) * f, v0 + (v1 - v0) * f)), `street at ${u0}, ${v0}`);
  assert.ok(reached(fair.arenaAt[0], fair.arenaAt[1], 5), 'the arena');
  const q = {};
  let n = 0;
  for (const e of roads.edges)
    for (let s = 0; s < e.len; s += 10) {
      roads.at(e, s, q);
      if (Math.hypot(q.x - fair.T.x, q.z - fair.T.z) < 380 && reached(q.x, q.z, 1)) n++;
    }
  assert.ok(n > 12, `${n} places on the roads`);
});

test('show cars and stage audience have room', () => {
  assert.ok(fair.cars.length >= 8);
  for (const [x, z, , id] of fair.cars) assert.deepEqual(hits(x, z, 1.1), [], id);
  const people = fair.crowds.reduce((n, l) => n + l.length, 0);
  assert.ok(people > 4000, `${people} people`);
  assert.ok(fair.crowds.every((l) => l.every((p) => Number.isFinite(p.x + p.y + p.z + p.yaw))));
  assert.ok(Math.hypot(fair.stageAt[0] - fair.T.x, fair.stageAt[2] - fair.T.z) < 340);
});

test('everybody who sits has something to sit on', () => {
  const reach = { grandstand: 6.2, feast: 3.3, longtable: 2.8, eating: 2.8, cafe: 2.8, pew: 2.8, blanket: 2.8 },
    seats = [...goods.all, ...props.all].filter((p) => reach[p.type]),
    bad = [];
  for (const p of fair.crowds.flat()) {
    // on their feet, or down on the ground
    if (p.act < 4 || p.y < fair.y - 0.4) continue;
    if (!seats.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < reach[s.type]))
      bad.push(fair.back(p.x, p.z).map(Math.round).join(', '));
  }
  assert.deepEqual(bad, []);
});

test('the rides turn, drop and swing for an hour without coming apart', () => {
  const eye = { x: fair.T.x, y: fair.y + 2, z: fair.T.z };
  for (let i = 0; i < 1800; i++) fair.update(i % 60 ? 0.05 : 120, eye, 0, null);
  for (const p of goods.all) assert.ok(Number.isFinite(p.x + p.y + p.z + (p.yaw || 0) + (p.pitch || 0) + (p.roll || 0)), p.type);
});
