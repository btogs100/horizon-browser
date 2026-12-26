// Convoys without a browser: messages, clocks, order, race calls, and the relay server. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cars from '../../src/series/timber-county/cars.js';
import events from '../../src/series/timber-county/events.js';
import palette from '../../src/series/timber-county/palette.js';
import { Convoy, Lobby } from '../../src/net/convoy.js';
import { RoomLink, SocketLink, LinkError, firstOf, relayUrl, relays } from '../../src/net/link.js';
import * as C from '../../src/net/codec.js';
import { DEFAULT_LIVERY } from '../../src/game/liveries.js';
import { relay } from '../../server/convoy.mjs';

const entry = { id: 'timber-county', cars, events, palette };
const RACE = events.find((e) => e.type === 'circuit');

/** A pretend network with its own time: messages take a while, and every member has a clock of their own. */
class Net {
  t = 0;
  queue = [];
  rooms = new Map();
  n = 0;
  constructor(delay = () => 60) {
    this.delay = delay;
  }
  link(clock = 0) {
    const net = this,
      id = 'm' + ++this.n;
    return {
      id,
      state: 'ready',
      clock,
      async join(name) {
        const R = net.rooms.get(name) || net.rooms.set(name, new Map()).get(name),
          ch = { peers: new Map(), peer() {}, ended() {}, own: {} };
        for (const [o, c] of R) {
          ch.peers.set(o, { ...c.own });
          net.at(net.delay(), () => c.in && ch.in && c.hear(id, { ...ch.own }));
        }
        ch.in = true;
        ch.hear = (from, d) => {
          if (d) ch.peers.set(from, d);
          else if (!ch.peers.delete(from)) return;
          ch.peer(from, d);
        };
        ch.set = (patch) => {
          for (const k in patch) patch[k] == null ? delete ch.own[k] : (ch.own[k] = JSON.parse(JSON.stringify(patch[k])));
          assert.ok(JSON.stringify(ch.own).length < 4096, 'too big for one message');
          const d = { ...ch.own };
          for (const [o, c] of R) if (o !== id) net.at(net.delay(), () => c.in && c.hear(id, d));
        };
        ch.leave = () => {
          ch.in = false;
          R.delete(id);
          for (const c of R.values()) net.at(net.delay(), () => c.in && c.hear(id, null));
        };
        R.set(id, ch);
        return ch;
      },
    };
  }
  at(ms, run) {
    this.queue.push({ t: this.t + ms, n: this.queue.length, run });
  }
  /** Lets time pass in small steps; `each` runs on every step. */
  run(ms, each = () => {}, step = 10) {
    for (const end = this.t + ms; this.t < end;) {
      this.t += step;
      const due = this.queue.filter((q) => q.t <= this.t).sort((a, b) => a.t - b.t);
      this.queue = this.queue.filter((q) => q.t > this.t);
      for (const q of due) q.run();
      each();
    }
  }
}
const still = {
  x: 10,
  y: 20,
  z: 30,
  q: [0, 0, 0, 1],
  vx: 0,
  vy: 0,
  vz: 0,
  wx: 0,
  wy: 0,
  wz: 0,
  damage: { front: 0, rear: 0, left: 0, right: 0 },
};
/** A member with a car that reports fifteen times a second. */
async function join(net, name, { clock = 0, code = 'fork-417', car = 'sprout', plays = entry } = {}) {
  const link = net.link(clock),
    log = [],
    me = {
      name,
      car: C.packRec({ id: car, upgrades: {}, tune: {}, livery: {} }),
      suit: '#112233',
      horn: 'normal',
      aids: [10, 10, 10, 6, 6],
      doing: 'free',
    };
  const on = Object.fromEntries(
    ['joined', 'left', 'said', 'sky', 'call', 'callOff', 'grid', 'gone'].map((k) => [k, (...a) => log.push([k, ...a])]),
  );
  const c = new Convoy({ entry: plays, me: () => me, on, now: () => net.t + clock, pace: 60 });
  await c.enter(link, code, 0);
  let last = -1e9;
  const m = {
    c,
    me,
    log,
    link,
    stage: 0,
    race: null,
    step() {
      if (!c.code) return;
      c.tick(m.stage);
      if (net.t - last < 66) return;
      last = net.t;
      c.report(C.packCar(still, {}, C.F.solid, c.now()), c.race && m.stage ? C.packRace(c.race.call.id, m.stage, 0, 0, 0) : null);
    },
    heard: (k) => log.filter((l) => l[0] === k),
  };
  return m;
}
const all =
  (...m) =>
  () =>
    m.forEach((q) => q.step());

test('a car survives the trip as whole numbers', () => {
  const v = {
    ...still,
    x: -1234.567,
    y: 88.123,
    z: 3999.994,
    q: [0.1, -0.7, 0.05, -0.7053],
    vx: 41.27,
    vy: -1.1,
    vz: -30.4,
    wx: 0.1,
    wy: -1.7,
    wz: 0.03,
    damage: { front: 1, rear: 0.34, left: 0, right: 0.12 },
  };
  const l = Math.hypot(...v.q);
  v.q = v.q.map((q) => q / l);
  const a = C.packCar(v, { steer: -0.42, throttle: 1, brake: 0 }, C.F.solid | C.F.lights, 123456.7);
  assert.ok(a.every(Number.isInteger));
  assert.ok(JSON.stringify(a).length < 125);
  const b = C.readCar(JSON.parse(JSON.stringify(a)));
  for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'wy']) assert.ok(Math.abs(b[k] - v[k]) < 0.011, k);
  assert.ok(Math.abs(b.q.reduce((s, q, i) => s + q * v.q[i], 0)) > 0.99999, 'same direction');
  assert.equal(b.steer, -0.42);
  assert.deepEqual(
    b.dents.map((d) => Math.round(d * 9)),
    [9, 3, 0, 1],
  );
});
test('nonsense from outside is refused or tamed', () => {
  const ok = C.packCar(still, {}, 0, 5);
  for (const bad of [
    null,
    {},
    'x',
    [],
    ok.slice(1),
    ok.map(String),
    ok.with(1, NaN),
    ok.with(1, 1e9),
    ok.with(4, 2e4),
    ok.with(7, 1e6),
    ok.with(3, null),
  ])
    assert.equal(C.readCar(bad), null);
  assert.equal(C.cleanName('  Ana\u202e\u0000  María \n'), 'Ana María');
  assert.ok([...C.cleanName('Z' + '\u0301'.repeat(50))].length <= 2, 'no towers of accents');
  assert.equal([...C.cleanName('<b>'.repeat(40))].length, 18);
  assert.equal(C.cleanName({}), 'Driver');
  assert.equal(C.readRec({ i: 'spaceship' }, entry), null);
  const r = C.readRec(
    {
      i: 'sprout',
      u: [9, -4, 'x'],
      t: [1e9, null],
      p: ['red', 'velvet', {}, '#ABCDEF'],
      d: [['num', 7, 1e9, 0, 9999, 0, 'x', '#123456', '<img>'], ['nope'], 5],
    },
    entry,
  );
  assert.deepEqual(Object.values(r.upgrades), [3, 0, 0, 0, 0, 0]);
  assert.equal(r.tune.stiffF, 1);
  assert.equal(r.livery.paint, DEFAULT_LIVERY.paint);
  assert.equal(r.livery.finish, 'gloss');
  assert.equal(r.livery.c1, '#ABCDEF');
  assert.equal(r.livery.decals.length, 1);
  assert.equal(r.livery.decals[0].text, 'img');
  assert.ok(r.livery.decals[0].s <= 3 && r.livery.decals[0].x <= 1.2);
  assert.equal(C.readCall({ i: 1, u: 5, e: 'nowhere' }, entry), null);
  assert.equal(C.readCall({ i: 1, u: 5, e: RACE.id, w: '__proto__', n: 99, g: [1, 'a'] }, entry).weather, 'clear');
  assert.equal(C.readRace([1, 2, 3]), null);
});
test('a call names an event that friends can drive together, and keeps its settings', () => {
  const call = (e, more) =>
    C.readCall(
      JSON.parse(
        JSON.stringify(
          C.packCall({
            id: 3,
            event: e,
            until: 9,
            hour: 12.5,
            weather: 'snow',
            rivals: 4,
            target: 480,
            difficulty: 'avalanche',
            bump: 1,
            seed: 77,
            ...more,
          }),
        ),
      ),
      entry,
    );
  for (const e of events) {
    const o = call(e);
    if (e.type === 'duel' || e.type === 'versus' || e.type === 'clock') assert.equal(o, null, e.id);
    else {
      assert.equal(o.event, e);
      assert.deepEqual(
        [o.hour, o.weather, o.rivals, o.target, o.difficulty, o.bump, o.seed],
        [12.5, 'snow', 4, 480, 'avalanche', true, 77],
      );
    }
  }
  assert.ok(events.filter(C.together).length >= 22);
  assert.equal(call(RACE, { difficulty: 'impossible' }).difficulty, 'normal');
});
test('paint, decals and tuning arrive as they left', () => {
  const rec = {
    id: 'tumbleweed',
    upgrades: { engine: 2, tires: 3, suspension: 1, aero: 0, brakes: 1, weight: 0 },
    tune: { stiffF: 0.62, tireType: 'rally', split: 0.4 },
    livery: {
      paint: '#1b7f79',
      finish: 'pearl',
      pattern: 'trout',
      c1: '#ffffff',
      c2: '#000000',
      rim: '#c9a227',
      decals: [{ id: 'num', zone: 'top', x: 0.2, y: 0.5, s: 0.66, r: -90, c1: '#fffaf0', c2: '#2a1a14', text: '7' }],
    },
  };
  const o = C.readRec(JSON.parse(JSON.stringify(C.packRec(rec))), entry);
  assert.deepEqual(o.upgrades, rec.upgrades);
  assert.equal(o.tune.stiffF, 0.62);
  assert.equal(o.tune.tireType, 'rally');
  assert.deepEqual(o.livery, rec.livery);
});
test('two clocks that are hours apart find each other, whatever the line does', async () => {
  let k = 0;
  const net = new Net(() => 50 + [0, 7, 90, 13, 200, 3][k++ % 6]);
  const a = await join(net, 'Ana', { clock: 0 }),
    b = await join(net, 'Beto', { clock: 7.2e6 });
  net.run(6000, all(a, b));
  const ma = b.c.members.get(a.link.id),
    mb = a.c.members.get(b.link.id);
  assert.ok(Math.abs(ma.shift - 7.2e6) < 12, `off by ${ma.shift - 7.2e6} ms`);
  assert.ok(Math.abs(mb.shift + 7.2e6) < 12);
  assert.ok(ma.lag > 45 && ma.lag < 65, `lag ${ma.lag}`);
  const age = b.c.age(ma);
  assert.ok(age > 0.04 && age < 0.35, `age ${age}`);
});
test('the longest member keeps the sky, and time goes on without a jump when they leave', async () => {
  const net = new Net();
  const a = await join(net, 'Ana', { clock: 500 });
  a.c.setSky(9, 'clear');
  net.run(1000, all(a));
  const b = await join(net, 'Beto', { clock: -9000 });
  net.run(3000, all(a, b));
  const c = await join(net, 'Caro', { clock: 123 });
  net.run(3000, all(a, b, c));
  assert.deepEqual(
    [a, b, c].map((m) => m.c.keeper),
    [true, false, false],
  );
  a.c.setSky(a.c.skyNow().hour, 'storm');
  net.run(1500, all(a, b, c));
  const h = [a, b, c].map((m) => m.c.skyNow());
  assert.ok(Math.max(...h.map((q) => q.hour)) - Math.min(...h.map((q) => q.hour)) < 0.002);
  assert.ok(h.every((q) => q.weather === 'storm'));
  a.c.leave();
  const before = b.c.skyNow().hour;
  net.run(2000, all(b, c));
  assert.equal(b.c.keeper, true);
  assert.ok(Math.abs(b.c.skyNow().hour - before - 2 / 60) < 0.003);
  assert.ok(Math.abs(c.c.skyNow().hour - b.c.skyNow().hour) < 0.003);
  assert.equal(b.heard('left').length, 1);
  assert.equal(b.heard('left')[0][1].name, 'Ana');
});
test('newcomers are announced once, members who were there before are not news', async () => {
  const net = new Net();
  const a = await join(net, 'Ana');
  net.run(3000, all(a));
  const b = await join(net, 'Beto');
  net.run(3000, all(a, b));
  assert.deepEqual(
    a.heard('joined').map((l) => [l[1].name, l[2]]),
    [['Beto', false]],
  );
  assert.deepEqual(
    b.heard('joined').map((l) => [l[1].name, l[2]]),
    [['Ana', true]],
  );
});
test('quick messages arrive once, and never late', async () => {
  const net = new Net();
  const a = await join(net, 'Ana'),
    b = await join(net, 'Beto');
  net.run(2000, all(a, b));
  assert.ok(a.c.say(1));
  assert.equal(a.c.say(2), false, 'one a second');
  net.run(2500, all(a, b));
  assert.deepEqual(
    b.heard('said').map((l) => l[2]),
    [C.PHRASES[1]],
  );
  const c = await join(net, 'Caro');
  net.run(2500, all(a, b, c));
  assert.equal(c.heard('said').length, 0);
});
test('a race: called, answered, loaded, and started at the same moment everywhere', async () => {
  let k = 0;
  const net = new Net(() => 40 + ((k++ * 37) % 60));
  const a = await join(net, 'Ana', { clock: 1000 }),
    b = await join(net, 'Beto', { clock: 88888 }),
    c = await join(net, 'Caro', { clock: -4000 }),
    d = await join(net, 'Dani', { clock: 0 });
  const M = [a, b, c, d];
  net.run(4000, all(...M));
  a.c.callRace(RACE, { rivals: 7, target: 420, hour: 18.5, weather: 'fog', difficulty: 'serio', bump: true });
  net.run(500, all(...M));
  for (const m of [b, c, d]) assert.equal(m.heard('call').length, 1);
  const from = (m) => m.c.members.get(a.link.id);
  assert.ok(from(b).call.event === RACE && from(b).call.bump && from(b).call.hour === 18.5);
  assert.ok(Math.abs(b.c.left(from(b)) - a.c.left()) < 0.05);
  b.c.answer(from(b), true);
  c.c.answer(from(c), true);
  net.run(600, all(...M));
  assert.equal(a.heard('grid').length, 0, 'Dani may still answer');
  d.c.answer(from(d), false);
  net.run(600, all(...M));
  for (const m of [a, b, c]) assert.equal(m.heard('grid').length, 1);
  assert.equal(d.heard('grid').length, 0);
  assert.equal(d.heard('callOff')[0][3], 'started');
  const call = b.c.race.call;
  assert.deepEqual(
    call.grid,
    [a, b, c].map((m) => m.link.id),
  );
  assert.equal(call.rivals, 5, 'three people and five rivals fill eight places');
  assert.equal(call.seed, a.c.race.call.seed);
  // everybody loads for a different time
  a.stage = b.stage = c.stage = C.STAGE.loading;
  net.run(900, all(...M));
  a.stage = C.STAGE.ready;
  net.run(2000, all(...M));
  b.stage = C.STAGE.ready;
  net.run(2000, all(...M));
  assert.equal(a.c.countdown(), null, 'Caro is not there yet');
  c.stage = C.STAGE.ready;
  const go = new Map();
  net.run(9000, () => {
    all(...M)();
    for (const m of [a, b, c]) if (!go.has(m) && m.c.countdown() != null && m.c.countdown() <= 0) go.set(m, net.t);
  });
  const t = [...go.values()];
  assert.equal(t.length, 3);
  assert.ok(Math.max(...t) - Math.min(...t) <= 30, `starts ${t}`);
  // the caller goes home; the others finish their race
  a.c.leave();
  net.run(1000, all(...M));
  assert.ok(b.c.race && c.c.race);
  assert.equal(b.heard('callOff').length, 0);
  b.c.endRace();
  assert.equal(b.c.race, null);
});
test('a race that never gets to the start is called off', async () => {
  const net = new Net();
  const a = await join(net, 'Ana'),
    b = await join(net, 'Beto');
  net.run(2000, all(a, b));
  const from = b.c.members.get(a.link.id);
  // nobody answers
  a.c.callRace(RACE, { rivals: 0, target: 400, hour: 12, weather: 'clear', difficulty: 'normal' });
  net.run(31000, all(a, b));
  assert.equal(a.heard('callOff').at(-1)[3], 'nobody');
  assert.equal(b.heard('callOff').at(-1)[3], 'withdrawn');
  assert.equal(from.call, null);
  // the caller takes it back
  a.c.callRace(RACE, { rivals: 0, target: 400, hour: 12, weather: 'clear', difficulty: 'normal' });
  net.run(500, all(a, b));
  a.c.cancel();
  net.run(500, all(a, b));
  assert.equal(b.heard('callOff').length, 2);
  // the caller is gone while the other one stands on the grid
  a.c.callRace(RACE, { rivals: 0, target: 400, hour: 12, weather: 'clear', difficulty: 'normal' });
  net.run(500, all(a, b));
  b.c.answer(from, true);
  net.run(500, all(a, b));
  assert.ok(b.c.race);
  b.stage = C.STAGE.ready;
  a.c.leave();
  net.run(500, all(a, b));
  assert.equal(b.c.race, null);
  assert.equal(b.heard('callOff').at(-1)[3], 'race');
});
test('eight seats, and another version stays off the road', async () => {
  const net = new Net(() => 0);
  const M = [];
  for (let i = 0; i < 8; i++) {
    M.push(await join(net, 'Driver ' + i));
    net.run(100, all(...M));
  }
  await assert.rejects(join(net, 'One too many'), { code: 'full' });
  net.run(1000, all(...M));
  assert.equal(M[0].c.members.size, 7);
  assert.equal(
    M[7].c.line().findIndex((q) => q.me),
    7,
  );
  M.pop().c.leave();
  net.run(1000, all(...M));
  const ch = await net.link().join('cv1.fork-417.s');
  ch.set({ v: 99, e: 'timber-county', n: 'From the future', j: 50, s: 0 });
  net.run(1000, all(...M));
  assert.equal(M[0].c.members.size, 7);
  assert.equal(M[0].c.mates().length, 6);
});
test('players whose games know different cars are listed, but do not share the road', async () => {
  const net = new Net(() => 0),
    older = { ...entry, cars: cars.slice(0, 17) };
  const a = await join(net, 'Ana', { car: 'gale' }),
    b = await join(net, 'Beto', { plays: older });
  net.run(1500, all(a, b));
  for (const m of [a, b]) {
    assert.equal(m.c.members.size, 1);
    assert.equal([...m.c.members.values()][0].same, false);
    assert.equal(m.c.mates().length, 0);
  }
  const open = new Lobby(await net.link().join('lobby'), entry),
    list = new Lobby(await net.link().join('lobby'), older);
  open.show('fork-417', 1, 'Ana');
  net.run(50);
  assert.deepEqual(list.list(), []);
});
test('open convoys are listed once each', async () => {
  const net = new Net(() => 0);
  const L = [];
  for (let i = 0; i < 4; i++) L.push(new Lobby(await net.link().join('lobby'), entry));
  L[0].show('fork-417', 2, 'Ana');
  L[1].show('fork-417', 2, 'Beto');
  L[2].show('elote-002', 1, 'Caro');
  net.run(50);
  assert.deepEqual(L[3].list(), [
    { code: 'fork-417', names: ['Ana', 'Beto'] },
    { code: 'elote-002', names: ['Caro'] },
  ]);
  L[2].show(null);
  L[0].ch.set({ convoy: '<script>' });
  net.run(50);
  assert.deepEqual(L[3].list(), [{ code: 'fork-417', names: ['Beto'] }]);
});
test('the biggest message a member can send still fits', () => {
  const d = Array.from({ length: 24 }, () => ({
    id: 'calavera',
    zone: 'sides',
    x: 1.2,
    y: 1.2,
    s: 3,
    r: -360,
    c1: '#fffaf0',
    c2: '#2a1a14',
  }));
  const id = 'k3v6q2rt7wacd4fnk3v6';
  const o = {
    v: 1,
    e: C.kin(entry),
    n: 'W'.repeat(18),
    j: 999999,
    s: 5,
    c: C.packRec({
      id: 'silverdollar',
      upgrades: {},
      tune: {},
      livery: { pattern: 'contour', finish: 'metallic', rim: '#c9a227', decals: d },
    }),
    q: '#b8402c',
    h: 'whistle',
    a: [10, 10, 10, 6, 6],
    m: [999, 7],
    d: Array(7).fill([id, 123456789]),
    w: [23999, 123456789, 'clear'],
    k: C.packCall({
      id: 999999999,
      event: { id: 'x'.repeat(30) },
      until: 1e9,
      hour: 23.5,
      weather: 'clear',
      rivals: 7,
      target: 999,
      difficulty: 'avalanche',
      bump: 1,
      seed: 999999999,
      grid: Array(8).fill(id),
      start: 1e9,
    }),
    r: [id, 999999999, 1],
  };
  // on a hosted page everything a member says shares one object of at most 4096 bytes
  const fast = { p: Array(18).fill(-409600), r: [999999999, 4, 99, 99999, 9999999], b: Array(7).fill(Array(16).fill(-409600)) };
  const all = {
    lobby: { convoy: 'xxxxxxxxxx-999', drivers: 8, driver: o.n, entry: C.kin(entry), version: 1 },
    cv1_xxxxxxxxxx_999: fast,
    cv1_xxxxxxxxxx_999_s: o,
  };
  const size = Buffer.byteLength(JSON.stringify(all));
  assert.ok(size < 4096, `${size} bytes`);
});
/** A hosted page with one room for everybody, the way claude.ai describes it: one object per member, always sent whole. */
class Page {
  members = new Map();
  tell() {
    setTimeout(() => {
      for (const m of this.members.values()) for (const f of m.fns) f({ peers: this.list(m) });
    }, 4);
  }
  list(me) {
    const L = [...this.members.values()].filter((m) => m === me || !m.away);
    return [
      ...L.map((m) => ({ peer: m.peer, isMe: m === me, sameTab: m === me, kind: 'viewer', presence: m.shown })),
      { peer: 'x', kind: 'agent', isMe: false, sameTab: false, presence: { lobby: { convoy: 'fork-417' } } },
    ];
  }
  async link(stay = 60) {
    const page = this,
      me = { peer: 'p' + (this.members.size + 1), shown: Object.freeze({}), fns: new Set() };
    this.members.set(me.peer, me);
    const room = {
      presence(patch) {
        const next = { ...me.shown, ...JSON.parse(JSON.stringify(patch)) };
        for (const k in next) if (next[k] === null) delete next[k];
        for (const k in next) assert.match(k, /^[A-Za-z_][A-Za-z0-9_]*$/);
        me.shown = Object.freeze(next);
        page.tell();
        return Promise.resolve();
      },
      onPeers(f) {
        me.fns.add(f);
        queueMicrotask(() => f({ peers: page.list(me) }));
        return () => me.fns.delete(f);
      },
      onConnection(f, e) {
        me.end = (code) => e({ code });
        queueMicrotask(() => f(true));
        return () => {};
      },
      join: () => Promise.reject({ code: 'not_permitted' }),
    };
    globalThis.window = { claude: { use: async (n) => (n === 'room' ? room : null) } };
    try {
      const l = new RoomLink();
      l.stay = stay;
      await l.open();
      return Object.assign(l, { me });
    } finally {
      delete globalThis.window;
    }
  }
}
test('a hosted page: many channels in one object, short breaks, and the end', async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    page = new Page(),
    a = await page.link(),
    b = await page.link();
  assert.deepEqual([a.id, b.id, a.state], ['p1', 'p2', 'ready']);
  const heard = [];
  const s = await a.join('cv1.fork-417.s'),
    f = await a.join('cv1.fork-417'),
    other = await b.join('cv1.yeast-001'),
    t = await b.join('cv1.fork-417.s');
  t.peer = (id, d) => heard.push([id, d]);
  other.peer = () => assert.fail('somebody else’s convoy');
  s.set({ n: 'Ana', k: 1 });
  s.set({ k: null, j: 2 });
  await wait(20);
  assert.deepEqual(heard, [['p1', { n: 'Ana', j: 2 }]]);
  f.set({ p: [1, 2] }); // news on one channel are no news on the other
  await wait(20);
  assert.equal(heard.length, 1);
  // whoever comes later finds what is already there
  const c = await page.link();
  await wait(20);
  assert.deepEqual([...(await c.join('cv1.fork-417')).peers], [['p1', { p: [1, 2] }]]);
  // a short break is nobody's business, a long one is
  a.me.away = true;
  page.tell();
  await wait(30);
  a.me.away = false;
  page.tell();
  await wait(60);
  assert.equal(heard.length, 1);
  a.me.away = true;
  page.tell();
  await wait(90);
  assert.deepEqual(heard.at(-1), ['p1', null]);
  a.me.away = false;
  page.tell();
  await wait(20);
  assert.equal(heard.length, 3);
  s.leave();
  await wait(20);
  assert.deepEqual(heard.at(-1), ['p1', null]);
  assert.deepEqual(a.me.shown, { cv1_fork_417: { p: [1, 2] } });
  // the host takes the room away
  let end = null;
  f.ended = (code) => (end = code);
  a.me.end('revoked');
  assert.deepEqual([end, a.state], ['refused', 'closed']);
});
test('two players on a hosted page find each other', async () => {
  const page = new Page(),
    L = [await page.link(), await page.link()],
    names = ['Ana', 'Beto'];
  const C2 = L.map(
    (link, i) =>
      new Convoy({
        entry,
        me: () => ({
          name: names[i],
          car: C.packRec({ id: 'sprout' }),
          suit: '#b8402c',
          horn: 'normal',
          aids: [10, 10, 10, 6, 6],
          doing: 'free',
        }),
      }),
  );
  const list = new Lobby(await L[1].join('lobby'), entry),
    show = new Lobby(await L[0].join('lobby'), entry);
  await C2[0].enter(L[0], 'fork-417', 20);
  show.show('fork-417', 1, 'Ana');
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(list.list(), [{ code: 'fork-417', names: ['Ana'] }]);
  assert.equal(await C2[1].enter(L[1], 'fork-417', 20), 1);
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(
    C2.map((q) => q.line().map((m) => (m.me ? 'me' : m.m.name))),
    [
      ['me', 'Beto'],
      ['Ana', 'me'],
    ],
  );
  C2[0].leave();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(C2[1].members.size, 0);
});

test('addresses of the relay, as people type them', () => {
  const file = { protocol: 'file:', search: '', host: '', hostname: '' },
    web = { protocol: 'http:', search: '?server=play.example.com:9000', host: '10.0.0.7:8480', hostname: '10.0.0.7' },
    safe = { protocol: 'https:', search: '', host: 'a.example', hostname: 'a.example' };
  assert.equal(relayUrl('192.168.1.20', file), 'ws://192.168.1.20:8480/convoy');
  assert.equal(relayUrl('192.168.1.20:9000', file), 'ws://192.168.1.20:9000/convoy');
  assert.equal(relayUrl('https://play.example.com', file), 'wss://play.example.com/convoy');
  assert.equal(relayUrl('play.example.com', safe), 'wss://play.example.com/convoy');
  assert.equal(relayUrl('ftp://x', file), null);
  assert.equal(relayUrl('not an address', file), null);
  assert.deepEqual(relays('', '', file), ['ws://localhost:8480/convoy']);
  assert.deepEqual(relays('old.example', '', web), ['ws://play.example.com:9000/convoy'], 'an address in the link decides');
  assert.deepEqual(relays('old.example', '', { ...web, search: '' }), [
    'ws://old.example:8480/convoy',
    'ws://10.0.0.7:8480/convoy',
  ]);
  assert.deepEqual(relays('', '', safe), ['wss://a.example/convoy']);
});
const until = async (f, ms = 3000) => {
  for (const t = Date.now(); Date.now() - t < ms;) {
    if (f()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  assert.fail('waited too long for ' + f);
};
test('friends end up on the same relay: the best address wins, not the fastest', async () => {
  const link = (name, ms, code) => ({
    name,
    open: () => new Promise((ok, no) => setTimeout(() => (code ? no(new LinkError(code)) : ok()), ms)),
    close() {
      this.closed = true;
    },
  });
  const pick = async (...L) => {
    const l = await firstOf(L, 1000, 60);
    assert.ok(L.every((q) => q === l || q.closed));
    return l.name;
  };
  assert.equal(await pick(link('mine', 25), link('other', 2)), 'mine');
  assert.equal(await pick(link('mine', 15, 'unreachable'), link('other', 2)), 'other');
  assert.equal(await pick(link('silent', 400), link('other', 2)), 'other');
  await assert.rejects(firstOf([link('a', 5, 'unreachable'), link('b', 2, 'refused')], 1000), { code: 'refused' });
});
test('the relay: hello, news, a broken line, and goodbye', async () => {
  const S = await relay({ port: 0, host: '127.0.0.1', grace: 2500 }),
    url = `ws://127.0.0.1:${S.port}/convoy`,
    a = new SocketLink(url),
    b = new SocketLink(url);
  try {
    await Promise.all([a.open(), b.open()]);
    assert.notEqual(a.id, b.id);
    const ca = await a.join('cv1.x-1'),
      cb = await b.join('cv1.x-1');
    ca.set({ p: [1, 2], r: null });
    ca.set({ n: 'Ana' });
    await until(() => cb.peers.get(a.id)?.n === 'Ana');
    assert.deepEqual(cb.peers.get(a.id).p, [1, 2]);
    ca.set({ p: null });
    await until(() => !('p' in cb.peers.get(a.id)));
    // the line breaks: the same member is back before anybody notices
    const was = a.id;
    let gone = 0;
    cb.peer = (id, d) => (gone += d ? 0 : 1);
    a.ws.close(4000);
    await until(() => a.state === 'lost');
    ca.set({ n: 'Ana again' });
    await until(() => a.state === 'ready' && cb.peers.get(was)?.n === 'Ana again', 5000);
    assert.equal(a.id, was);
    assert.equal(gone, 0);
    a.close();
    await until(() => gone === 1);
    b.close();
    await until(() => !S.rooms.size);
  } finally {
    a.close();
    b.close();
    await S.close();
  }
});
test('the relay refuses what does not belong there', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<p>game');
  fs.writeFileSync(path.join(dir, '..', path.basename(dir) + '-secret.txt'), 'secret');
  const S = await relay({ port: 0, host: '127.0.0.1', files: dir, limits: { seats: 2, own: 200 } }),
    url = `ws://127.0.0.1:${S.port}/convoy`,
    web = `http://127.0.0.1:${S.port}`;
  try {
    const L = await Promise.all([0, 1, 2].map(() => new SocketLink(url).open()));
    const [a, b] = [await L[0].join('cv1.y'), await L[1].join('cv1.y')];
    await assert.rejects(L[2].join('cv1.y'), { code: 'full' });
    await assert.rejects(
      Promise.race([
        L[2].join('../etc'),
        new Promise((_, no) => setTimeout(no, 400, Object.assign(new Error(), { code: 'silence' }))),
      ]),
      { code: 'silence' },
    );
    a.set({ n: 'x'.repeat(500) });
    a.set({ n: 'x'.repeat(500), k: 1 });
    await new Promise((r) => setTimeout(r, 150));
    a.set({ n: 'ok' });
    await until(() => b.peers.get(L[0].id)?.n === 'ok');
    assert.equal(b.peers.get(L[0].id).k, undefined);
    L.forEach((l) => l.close());
    const { WebSocket: WS } = await import('ws');
    const opens = (o) =>
      new Promise((r) => {
        const w = new WS(url, { origin: o });
        w.on('open', () => (w.close(), r(true)));
        w.on('error', () => r(false));
      });
    assert.equal(await opens('https://evil.example'), false);
    assert.equal(await opens(web), true);
    assert.equal(await opens('null'), true);
    assert.equal(await (await fetch(web + '/')).text(), '<p>game');
    const http = await import('node:http');
    const raw = (p) =>
      new Promise((r) => http.get({ host: '127.0.0.1', port: S.port, path: p }, (q) => (q.resume(), r(q.statusCode))));
    for (const p of [
      `/../${path.basename(dir)}-secret.txt`,
      `/%2e%2e/${path.basename(dir)}-secret.txt`,
      '/..%2f..%2fetc%2fpasswd',
      '/nope.js',
    ])
      assert.equal(await raw(p), 404, p);
  } finally {
    await S.close();
    fs.rmSync(dir, { recursive: true });
    fs.rmSync(dir + '-secret.txt');
  }
});
