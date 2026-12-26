// Everyday traffic on the real road network, without a screen. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, Ground } from '../../src/world/world.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { boxBox } from '../../src/world/colliders.js';
import { Traffic } from '../../src/game/traffic.js';
import { Sim } from '../../src/game/sim.js';
import timber from '../../src/series/timber-county/cars.js';
import { deriveSpec, Vehicle } from '../../src/vehicle/physics.js';

const { region, baked } = REGIONS._template;
const data = buildWorldData(region, baked);
region.towns.forEach((t, i) => {
  t.padY = data.pads[i];
});
const roads = new RoadNetwork(region, baked),
  ground = new Ground(region, data, roads);
const view = {
  add: () => ({ R: new Float32Array(9), wheels: [0, 1, 2, 3].map(() => ({ ang: 0, steer: 0 })), dist: 0 }),
  remove() {},
};
const model = { bounds: [0.9, 1.4, 2.1, -2.1], meta: { wheel: { x: 0.72, w: 0.2, r: 0.32, zf: 1.3, zr: -1.3 } } };
const roster = [{ model: 'sedan', w: 1, mass: 1200, paints: ['#fff'] }];
const world = (count) => {
  const T = new Traffic({ roads, ground, view, assets: { models: { get: () => model } }, roster, count });
  const sim = {
    cars: [],
    box: [{}, {}],
    solids: { near: () => [] },
    outline: Sim.prototype.outline,
    pair: Sim.prototype.pair,
  };
  return { T, sim };
};
const cam = (x, z) => ({ position: { x, y: 60, z }, matrixWorld: { elements: new Float32Array(16) } });
const touching = (sim, a, b) => {
  if (Math.hypot(a.x - b.x, a.z - b.z) > 9 || Math.abs(a.y - b.y) > 2) return 0;
  const h = boxBox(sim.outline(a, {}), sim.outline(b, {}));
  return h ? h.pen : 0;
};
const put = (T, e, s, dir) => {
  const a = roads.at(e, s, {}),
    L = T._lane(e) * dir;
  const c = T._make(roster[0], a.x - a.tz * L, a.y, a.z + a.tx * L, Math.atan2(a.tx * dir, a.tz * dir));
  Object.assign(c, { e, dir, s, v: 10 });
  T._choose(c);
  T.cars.push(c);
  return c;
};
const park = (sim, e, s, off, turn = 0) => {
  const a = roads.at(e, s, {});
  const veh = new Vehicle(deriveSpec(timber.find((c) => c.id === 'tumbleweed')), ground, {});
  veh.place(a.x - a.tz * off, a.z + a.tx * off, Math.atan2(a.tx, a.tz) + turn, a.y);
  for (let i = 0; i < 240; i++) veh.step(1 / 120, { steer: 0, throttle: 0, brake: 0, hand: 1 });
  veh.vx = veh.vz = veh.speed = 0;
  sim.cars.push({ veh });
  return veh;
};
const long = [...roads.edges].filter((e) => e.cls === 'road').sort((a, b) => b.len - a.len)[0];

for (const [name, off, turn] of [
  ['in the lane', 2.4, 0],
  ['across the lane', 2, 1.3],
  ['on the center line', 0.3, 0.2],
])
  test(`traffic queues behind a car that stops ${name}, then goes around it`, () => {
    const { T, sim } = world(0);
    T.enabled = false;
    const at = long.len / 2,
      P = park(sim, long, at, off, turn),
      home = [P.x, P.z];
    const L = [0, 1, 2, 3].map((i) => put(T, long, at - 60 - i * 14, 1));
    const M = [0, 1, 2, 3].map((i) => put(T, long, at + 70 + i * 55, -1)); // and some from the other side
    const C = cam(P.x, P.z);
    let worst = 0,
      hit = 0;
    const done = new Set();
    T.max = 8; // keeps the cleanup from removing them
    T.enabled = true;
    T.spawn = () => null;
    for (let i = 0; i < 60 * 75; i++) {
      T.update(1 / 60, C, sim);
      for (let a = 0; a < L.length; a++) {
        hit = Math.max(hit, touching(sim, L[a].b, P));
        if (L[a].e !== long || L[a].s > at + 12) done.add(a);
        for (let b = a + 1; b < L.length; b++) worst = Math.max(worst, touching(sim, L[a].b, L[b].b));
        for (const m of M) worst = Math.max(worst, touching(sim, L[a].b, m.b));
      }
      for (const m of M) hit = Math.max(hit, touching(sim, m.b, P));
    }
    assert.ok(hit < 0.02, `touched the parked car by ${hit.toFixed(3)} m`); // a millimeter is rounding, not a bump
    assert.ok(worst < 0.02, `cars overlap by ${worst.toFixed(3)} m`);
    assert.ok(done.size >= 3, `${done.size} of 4 got past`);
    assert.deepEqual([P.x, P.z], home);
  });

test('a bumped car slides, waits, and drives on', () => {
  const { T, sim } = world(3);
  T.spawn = () => null;
  const at = long.len / 2,
    L = [0, 1, 2].map((i) => put(T, long, at - i * 16, 1));
  const a = roads.at(long, at, {}),
    C = cam(a.x, a.z);
  Object.assign(L[0], { state: 'loose', calm: 0 });
  L[0].b.vx += a.tz * -3;
  L[0].b.vz += a.tx * 3;
  L[0].b.wy = 0.8;
  let worst = 0;
  for (let i = 0; i < 60 * 45; i++) {
    T.update(1 / 60, C, sim);
    if (i > 240)
      for (const [p, q] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ])
        worst = Math.max(worst, touching(sim, L[p].b, L[q].b));
  }
  assert.ok(worst < 0.05, `cars overlap by ${worst.toFixed(2)} m`);
  for (const c of L) assert.ok(c.state === 'lane' && (c.e !== long || c.s > at + 40), 'still there');
});
test('free traffic keeps moving and does not pile up', () => {
  const { T, sim } = world(26);
  const C = cam(-200, 300);
  let t = 0,
    over = 0,
    jam = 0,
    km = 0;
  for (let i = 0; i < 26; i++) T.spawn(C, true);
  for (let i = 0; i < 60 * 240; i++) {
    T.update(1 / 60, C, sim);
    if (i % 6) continue;
    for (let a = 0; a < T.cars.length; a++) {
      t++;
      km += (T.cars[a].v * 0.1) / 1000;
      jam = Math.max(jam, T.cars[a].stuck);
      for (let b = a + 1; b < T.cars.length; b++) if (touching(sim, T.cars[a].b, T.cars[b].b) > 0.15) over++;
    }
  }
  assert.ok(t > 30000, 'cars on the road');
  assert.ok(over / t < 0.004, `${((over / t) * 100).toFixed(2)} % of the time in contact`);
  assert.ok(jam < 25, `somebody waited ${jam.toFixed(0)} s`);
  assert.ok((km / t) * 36000 > 25, `average ${((km / t) * 36000).toFixed(0)} km/h`);
});

test('during a race people keep to the side, and a car that was hit clears the road', () => {
  const { T, sim } = world(5);
  T.spawn = () => null;
  T.race = true;
  const at = long.len / 2,
    a = roads.at(long, at, {}),
    C = cam(a.x, a.z),
    c = put(T, long, at - 90, 1),
    side = (o) => Math.abs(roads.query(o.b.x, o.b.z, o.b.y, {}).lat);
  for (let i = 0; i < 60 * 4; i++) T.update(1 / 60, C, sim);
  assert.ok(
    side(c) + c.b.hw > long.half - 0.6 && side(c) + c.b.hw <= long.half,
    `drives ${side(c).toFixed(1)} m from the middle`,
  );
  // sideways across the middle of the road
  const w = put(T, long, at, 1);
  Object.assign(w, { state: 'loose', calm: 0, mess: 0 });
  Object.assign(w.b, { x: a.x, z: a.z, vx: 0, vz: 0, yaw: w.b.yaw + 1.4 });
  for (let i = 0; i < 60 * 5; i++) T.update(1 / 60, C, sim);
  assert.ok(side(w) > long.half - w.b.hw - 0.6, `still ${side(w).toFixed(1)} m from the middle`);
});
