// Cars of other players: how close the copy on this computer stays to the real one. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, Ground } from '../../src/world/world.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { Sim } from '../../src/game/sim.js';
import roster from '../../src/series/noodle-line/cars.js';
import { deriveSpec, Vehicle, DT } from '../../src/vehicle/physics.js';
import { packCar, readCar, F } from '../../src/net/codec.js';
import { RemoteCars, project } from '../../src/net/remote.js';

const { region, baked } = REGIONS._template;
const data = buildWorldData(region, baked);
region.towns.forEach((t, i) => {
  t.padY = data.pads[i];
});
const roads = new RoadNetwork(region, baked),
  ground = new Ground(region, data, roads);
const view = {
  add: () => ({
    M: { meta: { wheel: { r: 0.32 } } },
    R: new Float32Array(9),
    wheels: [0, 1, 2, 3].map(() => ({ ang: 0, steer: 0 })),
    dents: [0, 0, 0, 0],
    dist: 0,
  }),
  remove() {},
};
const world = () => ({ sim: new Sim({ ground, solids: { near: () => [] }, view }), player: null });
const spec = (id) => deriveSpec(roster.find((c) => c.id === id));
// the longest straight piece of road, to have room
const E = [...roads.edges].sort((a, b) => b.len - a.len)[0];
const rnd = (
  (s) => () =>
    (s = (s * 16807) % 2147483647) / 2147483647
)(7);

/** Drives a car for `sec` seconds and shows it on another computer. Returns how far the copy was from the real car, frame by frame. */
function chase({ id = 'sciabola', sec = 20, delay = 90, jitter = 40, rate = 15, loss = 0, drive, s0 = 60, gap }) {
  const a = roads.at(E, s0, {}),
    v = new Vehicle(spec(id), ground, {});
  v.place(a.x, a.z, Math.atan2(a.tx, a.tz), a.y);
  const W = world(),
    R = new RemoteCars(W),
    mail = [],
    out = [],
    trail = [];
  W.player = { veh: v }; // only to be near
  let now = 0,
    sent = -1,
    last = null,
    input = {};
  const make = () => ({ spec: spec(id), look: {}, cg: spec(id).cgH, aids: {}, sound: null });
  for (let f = 0; f < sec * 60; f++) {
    for (let i = 0; i < 2; i++) {
      input = drive(now + (i * 1000) / 120, v, input);
      v.step(DT, input);
    }
    now += 1000 / 60;
    if (now - sent >= 1000 / rate) {
      sent = now;
      if (rnd() >= loss && !(gap && now > gap[0] && now < gap[1]))
        mail.push({
          at: now + delay + rnd() * jitter,
          m: JSON.stringify(packCar(v, input, F.solid | (input.hand ? F.hand : 0), now)),
        });
    }
    for (const q of mail)
      if (!q.done && q.at <= now) {
        q.done = true;
        const r = readCar(JSON.parse(q.m));
        if (!last || r.t > last.t) last = r;
      }
    if (!last) continue;
    const c = R.show('m', { car: last, age: (now - last.t) / 1000, rev: 1, solid: false, pin: true, make }, 1 / 60);
    R.sweep();
    W.sim.step(1 / 60);
    const d = Math.hypot(c.rx - v.x, c.rz - v.z);
    trail.push([c.rx, c.rz, c.veh.vx, c.veh.vz]);
    out.push({ t: now, d, v: v.speed, yaw: Math.abs(Math.atan2(Math.sin(c.veh.yaw - v.yaw), Math.cos(c.veh.yaw - v.yaw))) });
  }
  // how much the copy moves from frame to frame beyond what its speed explains
  let jolt = 0;
  for (let i = 1; i < trail.length; i++)
    jolt = Math.max(
      jolt,
      Math.hypot(trail[i][0] - trail[i - 1][0] - trail[i][2] / 60, trail[i][1] - trail[i - 1][1] - trail[i][3] / 60),
    );
  const D = out.map((o) => o.d).sort((p, q) => p - q);
  return {
    out,
    mean: D.reduce((p, q) => p + q, 0) / D.length,
    p95: D[Math.floor(D.length * 0.95)],
    max: D.at(-1),
    jolt,
    yaw: Math.max(...out.map((o) => o.yaw)),
    top: Math.max(...out.map((o) => o.v)),
    R,
    W,
    v,
  };
}
/** Follows the road at speed, with a lift, a hard stop and a few flicks of the wheel, like a person. */
const road = (t, v, o) => {
  const q = roads.query(v.x, v.z, v.y, {});
  const e = q.e || E,
    s = e.s[q.i] + q.t * (e.s[q.i + 1] - e.s[q.i]),
    p = roads.at(E, Math.min(E.len - 2, s + 8 + v.speed * 0.6), {});
  const a = Math.atan2(p.x - v.x, p.z - v.z) - v.yaw,
    aim = Math.atan2(Math.sin(a), Math.cos(a));
  const T = t / 1000,
    stop = T % 9 > 7.4;
  return {
    ...o,
    steer: Math.max(-1, Math.min(1, aim * 2.2 + (T % 5 > 4.2 ? Math.sin(T * 9) * 0.5 : 0))),
    throttle: stop ? 0 : 1,
    brake: stop ? 0.9 : 0,
    hand: 0,
    analog: true,
  };
};
/** Full throttle and the wheel thrown around: donuts, slides, handbrake turns. */
const wild = (t, v, o) => {
  const T = t / 1000;
  return { ...o, steer: Math.sin(T * 1.7) * 1.2, throttle: 1, brake: 0, hand: T % 4 > 3.3 ? 1 : 0, analog: true };
};

test('a report is carried forward along the arc of the car', () => {
  const s = { x: 0, y: 5, z: 0, q: [0, 0, 0, 1], vx: 0, vy: 0, vz: 30, wx: 0, wy: 0.8, wz: 0 };
  const p = project(s, 0.3),
    r = 30 / 0.8;
  assert.ok(Math.abs(p.z - r * Math.sin(0.24)) < 0.05 && Math.abs(p.x - r * (1 - Math.cos(0.24))) < 0.05, `${p.x} ${p.z}`);
  assert.ok(Math.abs(Math.atan2(p.vx, p.vz) - 0.24) < 1e-6);
  assert.ok(Math.abs(2 * Math.asin(p.q[1]) - 0.24) < 1e-3);
  assert.equal(project(s, 5).vz, 0, 'without news the car stops');
});
test('the copy of a car on the road stays close to the real one', () => {
  const r = chase({ drive: road, sec: 26 });
  assert.ok(r.top > 30, `only ${r.top.toFixed(1)} m/s`);
  assert.ok(
    r.mean < 0.22 && r.p95 < 0.7 && r.max < 1.6,
    `mean ${r.mean.toFixed(2)} p95 ${r.p95.toFixed(2)} max ${r.max.toFixed(2)} m`,
  );
  assert.ok(r.jolt < 0.25, `jumps ${r.jolt.toFixed(2)} m in a frame`);
});
test('it also keeps up with slides, a slow line and lost messages', () => {
  const a = chase({ drive: wild, sec: 20, id: 'flambe' });
  assert.ok(a.mean < 0.5 && a.max < 3, `slides: mean ${a.mean.toFixed(2)} max ${a.max.toFixed(2)} m`);
  const b = chase({ drive: road, sec: 26, delay: 220, jitter: 120, loss: 0.15 });
  assert.ok(b.mean < 0.8 && b.max < 4.5, `slow line: mean ${b.mean.toFixed(2)} max ${b.max.toFixed(2)} m`);
});
test('when the line goes quiet the car is parked, and it finds its way back', () => {
  const r = chase({ drive: road, sec: 16, gap: [6000, 9500] });
  const quiet = r.out.filter((o) => o.t > 8600 && o.t < 9500),
    after = r.out.filter((o) => o.t > 10800);
  assert.ok(
    quiet.every((o) => o.d > 10),
    'it does not drive on without its driver',
  );
  assert.ok(Math.max(...after.map((o) => o.d)) < 1.8, `after the break ${Math.max(...after.map((o) => o.d)).toFixed(2)} m`);
});
test('cars far away are left out, and come back when they are near', () => {
  const W = world(),
    R = new RemoteCars(W),
    a = roads.at(E, 60, {}),
    me = new Vehicle(spec('crouton'), ground, {});
  me.place(a.x, a.z, 0, a.y);
  W.player = { veh: me };
  let made = 0;
  const show = (x, rev = 1) => {
    const car = { ...readCar(packCar(me, {}, F.solid, 0)), x };
    const c = R.show(
      'm',
      { car, age: 0, rev, solid: true, make: () => (made++, { spec: spec('crouton'), look: {}, cg: 0.5, aids: {} }) },
      1 / 60,
    );
    R.sweep();
    return c;
  };
  assert.equal(show(a.x + 900), null);
  assert.ok(show(a.x + 100));
  assert.ok(show(a.x + 700), 'stays a little longer than it takes to appear');
  assert.equal(show(a.x + 800), null);
  assert.equal(W.sim.cars.length, 0);
  show(a.x + 50);
  show(a.x + 50, 2);
  assert.equal(made, 3, 'a new coat of paint makes a new car');
  R.sweep();
  assert.equal(W.sim.cars.length, 0);
});
test('nobody can appear inside our car, and a touch moves us', () => {
  const W = world(),
    R = new RemoteCars(W),
    a = roads.at(E, 80, {}),
    yaw = Math.atan2(a.tx, a.tz);
  W.player = W.sim.add(spec('crouton'), {}, { x: a.x, z: a.z, y: a.y, yaw, kind: 'player' });
  const ghost = new Vehicle(spec('capretta'), ground, {});
  const make = () => ({ spec: spec('capretta'), look: {}, cg: spec('capretta').cgH, aids: {} });
  const run = (sec, at) => {
    let c;
    for (let i = 0; i < sec * 60; i++) {
      at(ghost, i / 60);
      c = R.show('m', { car: readCar(packCar(ghost, {}, F.solid, 0)), age: 0, rev: 1, solid: true, pin: true, make }, 1 / 60);
      R.sweep();
      W.sim.step(1 / 60);
    }
    return c;
  };
  const me = W.player.veh,
    x0 = me.x,
    z0 = me.z;
  // standing in the same spot: no contact, however long it lasts
  run(3, (g) => g.place(x0, z0, yaw, a.y));
  assert.ok(Math.hypot(me.x - x0, me.z - z0) < 0.3, 'pushed away by a car that appeared on top of it');
  // it drives off and comes back from behind at 8 m/s
  run(1.5, (g) => g.place(x0 - a.tx * 14, z0 - a.tz * 14, yaw, a.y));
  run(2.2, (g, t) => {
    g.place(x0 - a.tx * (14 - 8 * t), z0 - a.tz * (14 - 8 * t), yaw, a.y);
    g.vx = a.tx * 8;
    g.vz = a.tz * 8;
  });
  const push = (me.x - x0) * a.tx + (me.z - z0) * a.tz;
  assert.ok(push > 0.8, `pushed ${push.toFixed(2)} m`);
});
