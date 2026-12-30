// Tests for the car list: every car has a body, a voice and a fair place in the shop, finds rivals, and stays on its wheels.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import cars from '../../src/series/noodle-line/cars.js';
import { wheels } from '../../src/series/noodle-line/car-designs.mjs';
import { ENGINES } from '../../src/audio/engine-synth.js';
import { PATTERNS, FINISHES, DECALS, factoryLivery } from '../../src/game/liveries.js';
import { pickRivals, matchSpec } from '../../src/game/race.js';
import { SURF } from '../../src/world/world.js';
import { Vehicle, deriveSpec, DT } from '../../src/vehicle/physics.js';

const entry = { cars, people: { rivals: Array.from({ length: 12 }, (_, i) => ({ name: 'R' + i })) } };
/** The table of contents of a .glb file. */
const contents = (f) => {
  const b = fs.readFileSync(new URL(f, import.meta.url));
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
};
const field = (s) => ({
  sample: () => ({ h: 0, nx: 0, ny: 1, nz: 0, s, water: 0, snow: 0, road: null }),
  height: () => 0,
  limit: 0,
});

test('thirty cars, each with a body, wheels, a voice, four colors and something to say', () => {
  const nodes = new Map(contents('../../src/series/noodle-line/assets/cars.glb').nodes.map((n) => [n.name, n]));
  assert.equal(cars.length, 30);
  assert.equal(new Set(cars.map((c) => c.id)).size, 30);
  assert.equal(new Set(cars.map((c) => `${c.maker} ${c.name}`)).size, 30);
  for (const c of cars) {
    for (const l of [0, 1, 2])
      for (const part of ['paint', 'trim']) assert.ok(nodes.has(`${c.model}_${l}_${part}`), `${c.id} ${l} ${part}`);
    assert.ok(nodes.has(`${c.model}_0_lamps`), c.id + ' has lamps');
    const meta = nodes.get(`${c.model}_0_paint`).extras;
    assert.ok(wheels[meta.wheel.type] && nodes.has(`wheel_${meta.wheel.type}_0`), `${c.id} has wheels: ${meta.wheel.type}`);
    assert.ok(meta.driver, c.id + ' has a seat');
    // the body that is drawn and the car that is simulated have the same footprint
    assert.ok(Math.abs(meta.wheel.zf - meta.wheel.zr - c.phys.wheelbase) < 0.02, `${c.id} wheelbase`);
    assert.ok(Math.abs(meta.wheel.x * 2 - c.phys.track) < 0.02, `${c.id} track`);
    assert.ok(Math.abs(meta.wheel.r - c.phys.radius) < 0.02, `${c.id} wheel radius`);
    assert.ok(ENGINES[c.engine], `${c.id} engine ${c.engine}`);
    assert.equal(c.engine === 'ev', c.phys.curve === 'ev', c.id);
    assert.equal(new Set(c.paints).size, 4, c.id);
    for (const p of c.paints) assert.match(p, /^#[0-9a-f]{6}$/);
    assert.match(c.blurb, /[.!?]$/);
    assert.ok(c.price > 0 && c.year > 1900 && c.kind && c.maker);
  }
});
test('factory looks use only what every player owns, or what the car itself came with', () => {
  for (const c of cars)
    for (let i = -1; i < 6; i++) {
      const L = factoryLivery(c, i);
      assert.ok(c.paints.includes(L.paint));
      assert.ok(
        PATTERNS.some((p) => p.id === L.pattern && (!p.lock || c.look?.pattern === p.id)),
        c.id,
      );
      assert.ok(
        FINISHES.some((f) => f.id === L.finish && (!f.lock || c.look?.finish === f.id)),
        c.id,
      );
      for (const d of L.decals)
        assert.ok(
          DECALS.some((q) => q.id === d.id && !q.lock),
          c.id,
        );
    }
  const a = factoryLivery(cars[0]),
    b = factoryLivery(cars[0]);
  a.decals.push({ id: 'num' });
  assert.equal(b.decals.length, 0, 'two cars never share a list of decals');
});
test('dearer shelves hold faster cars', () => {
  const by = Map.groupBy(cars, (c) => c.tier),
    mean = [...by.keys()].sort().map((t) => {
      const L = by.get(t);
      return L.reduce((a, c) => a + deriveSpec(c).rating, 0) / L.length;
    });
  assert.equal(mean.length, 7);
  for (let i = 1; i < mean.length; i++) assert.ok(mean[i] > mean[i - 1] + 40, mean.map(Math.round).join());
  const top = cars.filter((c) => !c.rare).sort((a, b) => b.price - a.price)[0];
  assert.ok(deriveSpec(top).rating > 900, 'the dearest car in the shop belongs in the top class');
  assert.ok(cars.filter((c) => c.rare).length >= 3);
});
test('every grid finds rivals that fit the road and the player', () => {
  for (let target = 150; target <= 990; target += 40)
    for (const off of [false, true]) {
      const L = pickRivals(entry, { off }, target, 7, target);
      assert.equal(L.length, 7);
      assert.ok(new Set(L.map((r) => r.car.id)).size >= 4, `${target} ${off}: enough different cars`);
      for (const r of L) {
        assert.ok(!r.car.rare);
        if (off) assert.ok(r.car.phys.offroad >= 0.55, r.car.id);
        const { spec } = matchSpec(r.car, r.target);
        if (target > (off ? 260 : 180) && target < 900)
          assert.ok(Math.abs(spec.rating - r.target) < 70, `${r.car.id} brought to ${r.target}, got ${spec.rating}`);
      }
    }
});
test('every car gets going, corners, stops, and stays on its wheels', () => {
  for (const c of cars) {
    const s = deriveSpec(c);
    for (const surf of [SURF.asphalt ?? 0, SURF.dirt]) {
      const v = new Vehicle(s, field(surf));
      v.place(0, 0, 0);
      const run = (sec, f) => {
        for (let i = 0; i < sec / DT; i++) {
          v.step(DT, f(i * DT));
          assert.ok(Number.isFinite(v.x) && v.R[4] > 0.75, `${c.id} fell over on surface ${surf}`);
        }
      };
      run(14, () => ({ throttle: 1 }));
      assert.ok(v.fwd > 21, `${c.id} reaches ${Math.round(v.fwd * 3.6)} km/h on surface ${surf}`);
      run(6, (t) => ({ throttle: 0.7, steer: Math.floor(t / 0.6) % 2 ? 1 : -1 }));
      run(2, () => ({ steer: 1, hand: 1 }));
      run(9, () => ({ brake: v.fwd > 0.5 ? 1 : 0 }));
      assert.ok(v.speed < 6, `${c.id} stops on surface ${surf}`);
    }
  }
});
