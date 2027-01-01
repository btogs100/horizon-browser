// The computer drives every event all the way around the island from start to finish, without graphics.
// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/series/regions.js';
import cars from '../../src/series/big-lap/cars.js';
import events from '../../src/series/big-lap/events.js';
import { buildWorldData, Ground, decodeTrails, SURF } from '../../src/world/world.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { Vehicle, deriveSpec, DT } from '../../src/vehicle/physics.js';
import { Driver, AI_ASSISTS, racingLine, speedProfile } from '../../src/game/driver.js';
import { buildCourse, estimate, wintry } from '../../src/game/courses.js';
import { medalTimes } from '../../src/game/economy.js';
import { matchSpec } from '../../src/game/race.js';

const { region, baked } = REGIONS['big-lap'],
  data = buildWorldData(region, baked);
region.towns.forEach((t, i) => {
  t.padY = data.pads[i];
});
const roads = new RoadNetwork(region, baked),
  ground = new Ground(region, data, roads),
  trails = decodeTrails(baked),
  byId = Object.fromEntries(cars.map((c) => [c.id, c])),
  SNOW = { w1: 700, e1: 700, w2: 640, e2: 640, w3: 470, e3: 470, nan: 300, seconds: 300 }; // about where the snow is by then
const usual = (ev, C) =>
  C.off || ev.dirt
    ? ev.heat < 520
      ? 'bushbasher'
      : 'gravelrash'
    : ev.heat < 500
      ? 'fairgo'
      : ev.heat > 610
        ? 'boomer'
        : 'shazza';
/** Drives one event and tells how it went. `wreck` is something standing in the road, `car` a car as it comes from the dealer. */
function drive(ev, { until = 1, wreck = null, car = null } = {}) {
  ground.snowLine = SNOW[ev.chapter];
  ground.fresh = ev.weather === 'snow' ? 0.5 : 0;
  const C = buildCourse(ev, roads, trails),
    wet = ev.weather === 'storm' ? 1 : 0,
    spec = car ? deriveSpec(byId[car]) : matchSpec(byId[usual(ev, C)], ev.heat).spec;
  if (wintry(C, ground.snowLine, ev.weather)) {
    spec.winter = 1;
    spec.grip *= 0.94;
  }
  const v = new Vehicle(spec, ground, AI_ASSISTS),
    s = C.start,
    others = wreck ? [wreck(C)] : [];
  v.wetness = wet;
  v.place(s.x, s.z, Math.atan2(s.tx, s.tz), s.y);
  const d = new Driver(v, { pts: C.pts, closed: C.closed }, { skill: 0.95, offroad: C.off, wob: 0, wet, ground });
  let t = 0,
    dist = 0,
    prev = C.s0,
    hint = null,
    lost = 0,
    near = 1e9;
  const gates = [];
  while (dist < C.total * until && t < ev.ref * 1.5 && !lost) {
    v.step(DT, d.update(DT, others));
    t += DT;
    const l = C.trk.locate(v.x, v.z, hint, hint == null ? 0 : 24);
    hint = l.i;
    let ds = l.s - prev;
    if (C.closed) ds -= Math.round(ds / C.len) * C.len;
    dist += ds;
    prev = l.s;
    if (d.needsReset) lost = Math.round(dist);
    if (gates.length < C.gates.length && dist >= C.gates[gates.length].d) gates.push(t);
    for (const o of others) near = Math.min(near, Math.hypot(v.x - o.x, v.z - o.z));
  }
  return { t, lost, near, gates, C, spec, wet, there: dist >= C.total * until, width: v.hw };
}

test('the computer finishes every event without losing its way, close to the reference time', () => {
  for (const ev of events) {
    if (ev.ref > 400) continue; // the long way around takes a while
    const r = drive(ev);
    assert.ok(!r.lost, `${ev.id}: lost after ${r.lost} m`);
    assert.ok(r.there, `${ev.id}: still not there after ${r.t.toFixed(0)} s`);
    assert.ok(r.t < ev.ref * 1.02 && r.t > ev.ref * 0.8, `${ev.id}: ${r.t.toFixed(0)} s, reference ${ev.ref} s`);
  }
});

test('every delivery can be made in time, checkpoint by checkpoint, in the cars one starts with and in the slowest one', () => {
  for (const ev of events.filter((e) => e.type === 'clock'))
    for (const car of ['arvo', 'smoko', 'bathtub', 'softserve']) {
      const r = drive(ev, { car }),
        times = medalTimes(ev, r.spec.rating),
        line = racingLine(r.C.pts, false, 1.2 + r.spec.width / 2, 200),
        d = new Driver(
          { spec: r.spec, hw: 0.9 },
          { pts: r.C.pts, closed: false },
          { skill: 1, offroad: r.C.off, wet: r.wet, ground, line },
        ),
        at = [];
      estimate(line, speedProfile(line, false, r.spec, d.gripAt, 1), r.C, r.spec, at);
      assert.equal(at.length, r.C.gates.length, `${ev.id}: a time for every checkpoint`);
      assert.ok(
        r.there && r.t < times[2] * 0.95,
        `${ev.id} in the ${car}: ${r.t.toFixed(0)} s, bronze is ${times[2].toFixed(0)} s`,
      );
      assert.ok(r.t > times[0] * 0.78, `${ev.id} in the ${car}: gold is not a gift`);
      r.gates.forEach((t, i) => {
        const left = (times[2] * at[i]) / at.at(-1) + 7 - t;
        assert.ok(left > 0, `${ev.id} in the ${car}: ${left.toFixed(1)} s left at checkpoint ${i + 1}`);
      });
    }
});

test('the computer goes around whatever stands in the road', () => {
  const ev = events.find((e) => e.id === 'mangorun');
  for (const [name, lat, turn] of [
    ['in the left lane', -2.2, 0],
    ['on the center line', 0, 0.3],
    ['sideways on the right', 1.6, 1.5],
  ]) {
    const wreck = (C) => {
      const p = C.trk.at(C.s0 + 700),
        yaw = Math.atan2(p.tx, p.tz) + turn,
        s = Math.sin(yaw),
        c = Math.cos(yaw);
      return {
        x: p.x - p.tz * lat,
        y: p.y,
        z: p.z + p.tx * lat,
        vx: 0,
        vz: 0,
        fwd: 0,
        speed: 0,
        hw: 0.95,
        hl: 2.3,
        R: [c, 0, s, 0, 1, 0, -s, 0, c],
        everyday: true,
      };
    };
    const r = drive(ev, { until: 0.5, wreck });
    assert.ok(r.there && !r.lost, `gets past a car ${name}`);
    assert.ok(r.near > r.width + 0.95, `and does not touch it: ${r.near.toFixed(2)} m`);
    assert.ok(r.t < 50, `without waiting: ${r.t.toFixed(0)} s`);
  }
});

test('no car is stranded on a snowy slope as steep as the steepest trail', () => {
  const grade = 0.27,
    l = Math.hypot(1, grade),
    hill = {
      sample: (x, z) => ({ h: z * grade, nx: 0, ny: 1 / l, nz: -grade / l, s: SURF.snow, water: 0, snow: 0 }),
      height: (x, z) => z * grade,
    };
  for (const c of cars) {
    const v = new Vehicle(deriveSpec(c), hill, AI_ASSISTS);
    v.place(0, 0, 0, 0);
    for (let t = 0; t < 1; t += DT) v.step(DT, { throttle: 0, brake: 1, steer: 0 });
    const z = v.z;
    for (let t = 0; t < 15; t += DT) v.step(DT, { throttle: 1, brake: 0, steer: 0 });
    assert.ok(v.z - z > 20, `${c.id}: ${(v.z - z).toFixed(0)} m in 15 s`);
  }
});
