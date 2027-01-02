// Tests for the car list: every car has a body, a voice and a fair place in the shop, finds rivals, and stays on its wheels.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import cars from '../../src/series/big-lap/cars.js';
import { wheels } from '../../src/series/big-lap/car-designs.mjs';
import { ENGINES } from '../../src/audio/engine-synth.js';
import { PATTERNS, FINISHES, DECALS, factoryLivery } from '../../src/game/liveries.js';
import { pickRivals, matchSpec } from '../../src/game/race.js';
import { SURF } from '../../src/world/world.js';
import { Vehicle, deriveSpec, DT } from '../../src/vehicle/physics.js';
import { testDrive } from '../../src/game/testdrive.js';
import { PARTS, partCost } from '../../src/game/economy.js';
import { Market } from '../../src/game/market.js';
import { newProfile } from '../../src/game/store.js';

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
  const nodes = new Map(contents('../../src/series/big-lap/assets/cars.glb').nodes.map((n) => [n.name, n]));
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
test('rivals never get more than the scale can show', () => {
  for (const c of cars) assert.deepEqual(matchSpec(c, 1015).spec, matchSpec(c, 999).spec, c.id);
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
test('the Bathtub gets its parts for nothing, and one small one is all it needs', () => {
  const tub = cars.find((c) => c.id === 'bathtub'),
    all = Object.fromEntries(PARTS.map((p) => [p.id, 3])),
    plug = { upgrades: { suspension: 1 } },
    best = testDrive(deriveSpec(tub, plug));
  assert.deepEqual(
    cars.filter((c) => c.freeParts || c.maxedBy).map((c) => c.id),
    ['bathtub'],
  );
  for (const c of cars) for (const p of PARTS) for (const n of [1, 2, 3]) assert.equal(partCost(c, p.id, n) === 0, c === tub);
  // every bar on the plate is full, and no other car beats it in anything, however much was spent on it
  assert.ok(best.top >= 115 && best.t100 <= 2 && best.stop <= 24 && best.lat >= 1.6 && best.off === 1, JSON.stringify(best));
  assert.equal(deriveSpec(tub, plug).rating, 999);
  for (const c of cars) {
    const q = testDrive(deriveSpec(c, c === tub ? {} : { upgrades: all }));
    assert.ok(q.top <= best.top && q.t100 >= best.t100 && q.stop >= best.stop && q.lat <= best.lat && q.off <= best.off, c.id);
  }
  // the order does not matter, the other parts add nothing, and it still looks like a bathtub
  assert.deepEqual(deriveSpec(tub, { upgrades: all }), deriveSpec(tub, plug));
  for (const k of ['mass', 'ride', 'wheelbase', 'track', 'radius', 'width', 'len', 'height', 'cgH', 'travel', 'redline', 'gears'])
    assert.equal(deriveSpec(tub, plug)[k], deriveSpec(tub)[k], k);
  // it holds the road at any speed
  for (const surf of [SURF.asphalt ?? 0, SURF.dirt]) {
    const v = new Vehicle(deriveSpec(tub, plug), field(surf));
    v.place(0, 0, 0);
    for (let t = 0; t < 40; t += DT) {
      v.step(DT, { throttle: 1, steer: t % 5 > 3.8 ? (t % 10 > 5 ? 1 : -1) : 0 });
      assert.ok(Number.isFinite(v.x) && v.R[4] > 0.9 && Math.abs(v.beta) < 0.6, `at ${Math.round(v.speed * 3.6)} km/h`);
    }
  }
  // it turns while the accelerator is down, and its front wheels can be seen doing it
  for (const [kmh, deg, wheels] of [
    [100, 60, 18],
    [200, 45, 13],
  ]) {
    const v = new Vehicle(deriveSpec(tub, plug), field(SURF.asphalt ?? 0));
    v.place(0, 0, 0);
    v.vz = kmh / 3.6;
    for (const w of v.wheels) w.omega = v.vz / v.spec.radius;
    for (let t = 0; t < 1.5; t += DT) v.step(DT, { throttle: 1, steer: 1 });
    const turned = (Math.atan2(v.vx, v.vz) * 180) / Math.PI;
    assert.ok(turned > deg, `${turned.toFixed(0)} degrees in 1.5 s from ${kmh} km/h`);
    assert.ok((v.steer * 180) / Math.PI > wheels - 4, `wheels at ${((v.steer * 180) / Math.PI).toFixed(0)} degrees`);
  }
  // rivals and sellers have not heard of it
  for (let target = 150; target < 1000; target += 30) assert.ok(!matchSpec(tub, target).up.suspension, String(target));
  const e = { id: 'big-lap', cars, people: { sellers: ['A', 'B'], notes: ['.'] }, calendar: [], start: { credits: 1, hour: 9 } },
    p = newProfile(e),
    M = new Market(e, p, 1.8e12);
  for (let i = 0; i < 3000; i++) M._spawn(1.8e12);
  const L = p.market.listings;
  assert.ok(L.filter((l) => l.id === 'bathtub').length > 30 && L.some((l) => Object.keys(l.up).length));
  assert.ok(L.every((l) => l.id !== 'bathtub' || !Object.keys(l.up).length));
});
