// Puts every landmark, farm, stand and signpost of the real worlds in place and checks that none of them stands in the way.
// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, Ground, decodeTrails } from '../../src/world/world.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { Colliders } from '../../src/world/colliders.js';
import { Places } from '../../src/world/places.js';
import { buildCourse } from '../../src/game/courses.js';
import noodlePlaces from '../../src/series/noodle-line/places.js';
import noodleEvents from '../../src/series/noodle-line/events.js';
import samplePlaces from '../../src/series/_template/places.js';
import sampleEvents from '../../src/series/_template/events.js';

const DATA = { 'noodle-line': [noodlePlaces, noodleEvents], _template: [samplePlaces, sampleEvents] };
/** Distance from a point to the outside of a box or a cylinder, below zero inside it. */
const gap = (o, x, z) => {
  if (o.r) return Math.hypot(x - o.x, z - o.z) - o.r;
  const dx = x - o.x,
    dz = z - o.z,
    u = Math.abs(dx * o.c + dz * o.s) - o.hx,
    v = Math.abs(-dx * o.s + dz * o.c) - o.hz;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v));
};
for (const [id, { region, baked, places }] of Object.entries(REGIONS)) {
  const [src, events] = DATA[id],
    P = { ...src, festival: { ...src.festival, carpet: null } }, // the one thing that has to be painted on a canvas
    data = buildWorldData(region, baked);
  region.towns.forEach((t, i) => {
    t.padY = data.pads[i];
  });
  const roads = new RoadNetwork(region, baked),
    ground = new Ground(region, data, roads),
    trails = decodeTrails(baked),
    solids = new Colliders(),
    scene = { add() {} },
    // enough of the engine to put things on the ground
    props = { add: (type, o = {}) => ({ type, s: 1, yaw: 0, ...o }), remove() {}, moving: new Set() },
    all = new Places(
      { ground, roads, scene, systems: [], sky: null, q: {}, entry: { region, baked, places: P } },
      props,
      { byId: {}, addLights() {} },
      solids,
      P,
      places,
      props,
    );
  const inTheWay = (x, y, z, r) =>
    [...solids.near(x, z, r + 1)]
      .filter((o) => !o.knock && y + 0.6 > (o.y0 ?? -1e9) && y + 0.4 < (o.y1 ?? 1e9) && gap(o, x, z) < r)
      .map((o) => o.prop?.type || 'something');

  test(`${id}: no landmark, farm, stand or post stands on a road`, () => {
    const bad = new Set(),
      q = {};
    for (const e of roads.edges) {
      if (e.cls === 'rail') continue;
      for (let s = 2; s < e.len - 2; s += 3) {
        roads.at(e, s, q);
        for (const l of [-0.8, -0.4, 0, 0.4, 0.8]) {
          const o = l * e.half;
          for (const t of inTheWay(q.x - q.tz * o, q.y, q.z + q.tx * o, 0.9))
            bad.add(`${t} on ${e.a} to ${e.b} at ${Math.round(s / 20) * 20} m`);
        }
      }
    }
    assert.deepEqual([...bad], []);
  });

  test(`${id}: nothing stands on an off-road course`, () => {
    const bad = new Set();
    for (const ev of events) {
      if (!ev.trail) continue;
      const { trk } = buildCourse(ev, roads, trails);
      for (let s = 0; s < trk.len; s += 2.5) {
        const p = trk.at(s);
        for (const t of inTheWay(p.x, p.y, p.z, 2.6)) bad.add(`${t} on ${ev.id} at ${Math.round(s / 20) * 20} m`);
      }
    }
    assert.deepEqual([...bad], []);
  });

  test(`${id}: off-road courses cross roads on the level, or have room under the bridge`, () => {
    const bad = new Set(),
      q = {};
    for (const [name, t] of Object.entries(trails))
      for (const [x, y, z] of t) {
        roads.query(x, z, null, q);
        if (!q.e || q.e.cls === 'rail' || q.d > q.e.half + 2) continue;
        const near = [-2, -1, 0, 1, 2].some((k) => q.e.br[Math.max(0, Math.min(q.e.n - 1, q.i + k))]);
        const room = q.y - y;
        if (near ? room > -1 && room < 5 : Math.abs(room) > 1.2)
          bad.add(`${name} meets ${q.e.a} to ${q.e.b} at ${Math.round(x)}, ${Math.round(z)}, ${room.toFixed(1)} m below it`);
      }
    assert.deepEqual([...bad], []);
  });

  test(`${id}: the ground on an off-road course is where the course says it is`, () => {
    const bad = [];
    for (const ev of events) {
      if (!ev.trail) continue;
      const { trk } = buildCourse(ev, roads, trails);
      for (let s = 0; s < trk.len; s += 2.5) {
        const p = trk.at(s);
        for (const l of [-2, 0, 2]) {
          const over = ground.height(p.x - p.tz * l, p.z + p.tx * l, p.y) - p.y;
          if (Math.abs(over) > 1) bad.push(`${ev.id} at ${Math.round(s)} m: ${over.toFixed(1)} m`);
        }
      }
    }
    assert.deepEqual(bad, []);
  });

  test(`${id}: off-road courses have no kinks and no walls to climb`, () => {
    const bad = [];
    for (const [name, t] of Object.entries(trails)) {
      const far = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]),
        dir = (a, b) => Math.atan2(b[2] - a[2], b[0] - a[0]);
      for (let i = 2; i < t.length - 2; i++) {
        const [a, , b, , c] = t.slice(i - 2, i + 3),
          turn = dir(b, c) - dir(a, b),
          radius = (far(a, b) + far(b, c)) / 2 / Math.max(1e-6, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))),
          slope = Math.abs(c[1] - a[1]) / far(a, c);
        if (radius < 15 || slope > 0.33)
          bad.push(
            `${name} at ${Math.round(b[0])}, ${Math.round(b[2])}: radius ${radius.toFixed(0)} m, slope ${(slope * 100).toFixed(0)}%`,
          );
      }
    }
    assert.deepEqual(bad, []);
  });

  test(`${id}: whatever can be found stands where one can get to it`, () => {
    assert.equal(new Set(all.landmarks.map((l) => l.id)).size, P.landmarks.length);
    for (const l of all.landmarks) assert.ok(Number.isFinite(l.y) && l.r > 10 && l.note.length > 10, l.id);
    for (const s of all.stands) {
      const q = roads.query(s.x, s.z, null, {});
      assert.ok(q.e && q.d < q.e.half + 14, `${s.name} is at the roadside`);
    }
    assert.equal(new Set(all.stands.map((s) => s.name)).size, all.stands.length, 'every stand has its own name');
  });
}
