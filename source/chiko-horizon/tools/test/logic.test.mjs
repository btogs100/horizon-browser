// Tests for everything that does not need a screen. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import cars from '../../src/series/big-lap/cars.js';
import events from '../../src/series/big-lap/events.js';
import calendar from '../../src/series/big-lap/calendar.js';
import people from '../../src/series/big-lap/people.js';
import region from '../../src/series/big-lap/region.js';
import baked from '../../src/series/big-lap/roads.baked.js';
import { Market, DURATIONS, SNIPE } from '../../src/game/market.js';
import { Store, newProfile, newCar, cleanProfile } from '../../src/game/store.js';
import { SEGMENTS, TOTAL, pickSegment, award, odds, SPIN_COST } from '../../src/game/wheel.js';
import { week, dayCard, dayKey } from '../../src/game/calendar.js';
import { payout, levelOf, xpFor, carValue, partCost, ratingOf } from '../../src/game/economy.js';
import { Input } from '../../src/game/input.js';
import { rng } from '../../src/core/math.js';
import { DEFAULT_LIVERY } from '../../src/game/liveries.js';
import { buildCourse } from '../../src/game/courses.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { decodeTrails } from '../../src/world/world.js';
const entry = { id: 'big-lap', cars, events, calendar, people, start: { credits: 25000, hour: 9 } };
const car = (id) => cars.find((c) => c.id === id);
const mem = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    m,
  };
};
const setup = (credits = 5e7, seed = 3, now = 1.8e12) => {
  const p = newProfile(entry);
  p.credits = credits;
  p.cars = [newCar(car('anklebiter')), newCar(car('arvo'))];
  p.car = p.cars[0].uid;
  const M = new Market(entry, p, now);
  M.R = rng(seed);
  return { p, M, now };
};
const worth = (p) => p.credits + (p.market?.listings.filter((l) => l.by === 'you').reduce((a, l) => a + l.bid, 0) || 0);

test('every course can be built and its gates run in order', () => {
  region.towns.forEach((t) => {
    t.padY = t.y ?? 40;
  });
  const roads = new RoadNetwork(region, baked),
    trails = decodeTrails(baked);
  for (const e of events) {
    const c = buildCourse(e, roads, trails);
    assert.ok(c.total > (e.rivals === 1 ? 400 : 800), `${e.id} ${c.total}`); // a drag strip may be short
    assert.ok(c.gates.length >= 2, e.id);
    assert.equal(c.gates.filter((g) => g.finish).length, 1, e.id);
    for (let i = 1; i < c.gates.length; i++) assert.ok(c.gates[i].d > c.gates[i - 1].d, e.id);
    assert.ok(c.s0 > 30, e.id + ' has room for a grid: ' + c.s0);
  }
});
test('a won auction moves the car and exactly the bid', () => {
  const { p, M, now } = setup();
  const l = M.m.listings.find((q) => !q.me && q.ends > now + 6e4);
  l.cap = 0;
  l.buy = 0;
  const amt = M.minBid(l),
    n = p.cars.length,
    c0 = p.credits;
  const r = M.bid(l.n, amt, now + 1000);
  assert.ok(r.ok, r.msg);
  assert.equal(p.credits, c0 - amt);
  M.tick(l.ends + 10);
  assert.equal(p.cars.length, n + 1);
  assert.equal(p.credits, c0 - amt);
  assert.equal(p.cars.at(-1).id, l.id);
  assert.ok(M.take().some((i) => i.kind === 'won'));
});
test('being outbid returns the money', () => {
  const { p, M, now } = setup();
  const l = M.m.listings.find((q) => q.ends > now + 9e5) || M.m.listings[0];
  l.ends = now + 9e5;
  l.buy = 0;
  l.cap = M.minBid(l) * 4;
  const c0 = p.credits;
  M.bid(l.n, M.minBid(l), now + 1000);
  let t = now + 1000;
  for (let i = 0; i < 890 && l.by === 'you'; i++) M.tick((t += 1000));
  assert.notEqual(l.by, 'you');
  assert.equal(p.credits, c0);
  assert.ok(M.take().some((i) => i.kind === 'outbid'));
});
test('bids that are too low, too high or on a leading bid are refused', () => {
  const { p, M, now } = setup(12000);
  const l = M.m.listings.find((q) => M.minBid(q) > 13000 && q.ends > now + 1e5);
  assert.ok(!M.bid(l.n, M.minBid(l), now + 10).ok);
  const k = M.m.listings.find((q) => q.ends > now + 1e5);
  assert.ok(!M.bid(k.n, 1, now + 20).ok);
  assert.ok(!M.bid(k.n, NaN, now + 20).ok);
  assert.equal(p.credits, 12000);
});
test('late bids extend the auction', () => {
  const { M, now } = setup();
  const l = M.m.listings[0];
  l.ends = now + 5000;
  l.buy = 0;
  l.cap = 0;
  l.by = 'x';
  assert.ok(M.bid(l.n, M.minBid(l), now + 2000).ok);
  assert.ok(l.ends >= now + 2000 + SNIPE - 1);
});
test('selling charges both fees and pays out once', () => {
  const { p, M, now } = setup(100000);
  const rec = p.cars[1];
  const fair = M.fair(rec.id, rec.upgrades, now);
  const start = Math.round(fair * 0.5),
    c0 = p.credits,
    fee = M.listFee(start);
  const r = M.list(rec.uid, { start, dur: '10m' }, now);
  assert.ok(r.ok, r.msg);
  assert.equal(p.credits, c0 - fee);
  assert.equal(p.cars.length, 1);
  const l = M.m.listings.find((q) => q.me);
  let t = now;
  while (M.m.listings.includes(l) && t < now + 2e6) M.tick((t += 1000));
  const s = M.take().find((i) => i.kind === 'sold');
  assert.ok(s, 'sold');
  assert.ok(l.bid > start * 0.99);
  assert.equal(p.credits, c0 - fee + l.bid - Math.round((l.bid * 0.06) / 50) * 50);
  assert.equal(p.cars.length, 1);
});
test('an overpriced car comes back', () => {
  const { p, M, now } = setup(1e6);
  const rec = p.cars[1];
  M.list(rec.uid, { start: 9e5, dur: '10m' }, now);
  M.tick(now + 7e5);
  assert.equal(p.cars.length, 2);
  assert.ok(p.cars.includes(rec));
});
test('the last car and the car in use cannot be listed; bids block cancelling', () => {
  const { p, M, now } = setup();
  assert.ok(!M.list(p.car, { start: 9000 }, now).ok);
  const r = M.list(p.cars[1].uid, { start: 9000 }, now);
  assert.ok(r.ok);
  assert.ok(!M.list(p.cars[0].uid, { start: 9000 }, now).ok);
  const l = M.m.listings.find((q) => q.me);
  l.bids = 1;
  assert.ok(!M.cancel(l.n).ok);
  l.bids = 0;
  assert.ok(M.cancel(l.n).ok);
  assert.equal(p.cars.length, 2);
});
test('a week away neither creates nor destroys the player’s credits', () => {
  for (let s = 1; s < 12; s++) {
    const { p, M, now } = setup(3e5, s);
    const l = M.m.listings.find((q) => q.ends > now + 6e4 && M.minBid(q) < 2e5);
    M.bid(l.n, M.minBid(l), now + 500);
    const w0 = worth(p),
      n0 = p.cars.length;
    M.tick(now + 7 * 864e5);
    const won = p.cars.length - n0;
    assert.equal(M.m.listings.filter((q) => q.by === 'you').length, 0);
    if (won) assert.ok(p.credits < w0);
    else assert.equal(p.credits, w0);
    assert.ok(M.m.listings.length >= 20 && M.m.listings.every((q) => q.ends > now + 7 * 864e5));
  }
});
test('price history has thirty sane days', () => {
  const { M, now } = setup();
  for (const c of cars) {
    const h = M.history(c.id, now);
    assert.equal(h.length, 30);
    for (const d of h) {
      assert.ok(d.low <= d.avg && d.avg <= d.high && d.n > 0, c.id);
      assert.ok(d.avg > c.price * 0.6 && d.avg < c.price * 1.8, `${c.id} ${d.avg} ${c.price}`);
    }
  }
});
test('wheel odds match the published numbers', () => {
  assert.ok(Math.abs(odds().reduce((a, s) => a + s.p, 0) - 1) < 1e-9);
  const R = rng(5),
    n = 300000,
    k = {};
  for (let i = 0; i < n; i++) {
    const s = pickSegment(R());
    k[s.id] = (k[s.id] || 0) + 1;
  }
  for (const s of SEGMENTS) assert.ok(Math.abs(k[s.id] / n - s.weight / TOTAL) < 0.004, s.id);
  assert.equal(pickSegment(0).id, SEGMENTS[0].id);
  assert.ok(pickSegment(0.999999999));
});
test('paid spins do not print money', () => {
  const R = rng(8);
  const p = newProfile(entry);
  p.credits = 0;
  let v = 0;
  const N = 40000;
  for (let i = 0; i < N; i++) {
    const s = pickSegment(R());
    const a = award(p, s, entry, R);
    if (a.part) v += partCost(car('anklebiter'), a.part.split(':')[0], +a.part.split(':')[1]);
    if (a.car) p.cars.push(newCar(car(a.car)));
  }
  const mean = (p.credits + v) / N;
  assert.ok(mean < SPIN_COST * 0.95, 'mean ' + mean);
  assert.ok(mean > SPIN_COST * 0.4, 'mean ' + mean);
});
test('calendar is stable, rolls and never repeats an event within a day', () => {
  const d = new Date(2026, 11, 23, 9);
  const a = week(entry, d),
    b = week(entry, new Date(2026, 11, 23, 23));
  assert.deepEqual(
    a.map((q) => q.slots.map((s) => s.id)),
    b.map((q) => q.slots.map((s) => s.id)),
  );
  assert.equal(a.length, 7);
  assert.equal(dayKey(a[6].date), '2026-12-29');
  for (let i = 0; i < 400; i++) {
    const c = dayCard(entry, new Date(2026, 0, 1 + i, 12));
    assert.equal(new Set(c.slots.map((s) => s.event.id)).size, 3);
    assert.ok(
      c.slots.some((s) => s.event.tier === 1),
      c.key,
    );
  }
});
test('an entry without a calendar still gets a full week', () => {
  for (const c of week({ events: events.slice(0, 5) }, new Date(2026, 11, 23, 9))) assert.equal(c.slots.length, 3);
});
test('payouts grow with place and difficulty', () => {
  const e = events[0];
  const a = payout(e, { place: 1 }),
    b = payout(e, { place: 4 }),
    c = payout(e, { place: 1, difficulty: 'nan' });
  assert.ok(a.credits > b.credits && c.credits > a.credits && a.xp > b.xp);
  const k = events.find((q) => q.type === 'clock');
  assert.ok(payout(k, { medal: 3 }).credits > payout(k, { medal: 1 }).credits);
});
test('levels', () => {
  assert.equal(levelOf(0).level, 1);
  for (let l = 2; l < 30; l++) {
    assert.equal(levelOf(xpFor(l)).level, l);
    assert.equal(levelOf(xpFor(l) - 1).level, l - 1);
  }
});
test('upgrades raise value and rating', () => {
  for (const c of cars) {
    const up = { engine: 3, tires: 3, suspension: 3, aero: 3, weight: 3, brakes: 3 };
    if (c.freeParts) assert.equal(carValue(c, { upgrades: up }), c.price, 'free parts cannot be turned into money');
    else assert.ok(carValue(c, { upgrades: up }) > c.price);
    const a = ratingOf(c),
      b = ratingOf(c, { upgrades: up });
    assert.ok(b > a || a === 999, `${c.id} ${a} ${b}`);
  }
});
test('save, reload, export, import', () => {
  const st = mem();
  const S = new Store(entry, st);
  S.create();
  S.p.cars.push(newCar(car('arvo')));
  S.p.car = S.p.cars[0].uid;
  S.p.credits = 777;
  S.p.found.boards.push('b3');
  S.settings.audio.music = 0.1;
  assert.ok(S.save());
  const T = new Store(entry, st);
  assert.ok(T.load());
  assert.equal(T.p.credits, 777);
  assert.equal(T.p.cars[0].id, 'arvo');
  assert.equal(T.settings.audio.music, 0.1);
  const text = T.export();
  const U = new Store(entry, mem());
  U.import(text);
  assert.deepEqual(U.p.cars, T.p.cars);
  assert.deepEqual(U.p.found, T.p.found);
  assert.throws(() => U.import(text.slice(0, 400)), /could not be read/);
  assert.throws(() => U.import(text.replace('777', '999999')), /checksum/);
  assert.throws(() => U.import('{"a":1}'), /not a Chiko/);
});
test('damaged saves fall back to the backup', () => {
  const st = mem();
  const S = new Store(entry, st);
  S.create();
  S.p.cars.push(newCar(car('arvo')));
  S.p.credits = 5;
  S.save();
  S.p.credits = 6;
  S.bk = 0;
  S.save();
  st.m.set(S.key, '{"profile":{"v":1,');
  const T = new Store(entry, st);
  assert.ok(T.load());
  assert.equal(T.p.credits, 5);
  assert.ok(st.m.get(S.key + '.damaged'), 'the damaged text is kept');
});
test("entries of the series do not touch each other's saves", () => {
  const st = mem();
  const A = new Store(entry, st),
    B = new Store({ ...entry, id: 'elsewhere' }, st);
  A.create();
  A.p.credits = 11;
  A.settings.view.units = 'mph';
  A.save();
  assert.equal(B.load(), false);
  assert.ok(!B.damaged);
  assert.equal(B.settings.view.units, 'mph', 'settings are shared');
  B.create();
  B.p.credits = 22;
  B.save();
  const C = new Store(entry, st);
  C.load();
  assert.equal(C.p.credits, 11);
});
test('hostile save data is cleaned', () => {
  const p = cleanProfile(
    {
      v: 1,
      entry: 'big-lap',
      credits: 'NaN',
      xp: -5,
      cars: [{ id: 'nope' }, { id: 'arvo', upgrades: { engine: 99 }, livery: { paint: 'javascript:' } }, null],
      car: 'x',
      found: { boards: 'abc' },
    },
    entry,
  );
  assert.equal(p.credits, 25000);
  assert.equal(p.xp, 0);
  assert.equal(p.cars.length, 1);
  assert.equal(p.cars[0].upgrades.engine, 3);
  assert.equal(p.cars[0].livery.paint, DEFAULT_LIVERY.paint);
  assert.equal(p.car, p.cars[0].uid);
  assert.deepEqual(p.found.boards, []);
  assert.throws(() => cleanProfile({ v: 1, entry: 'other' }, entry));
  assert.throws(() => cleanProfile({ v: 9, entry: 'big-lap' }, entry));
});
test('settings of the wrong shape are left out, and a file decides neither about our PeerJS server nor about who may join us', () => {
  const st = mem();
  const a = new Store(entry, st);
  a.create();
  a.settings.net.peerjs = 'my.server';
  a.settings.view.camera = 'hood';
  const o = JSON.parse(a.export());
  delete o.sum;
  o.settings.gfx = 5;
  o.settings.audio.master = 'loud';
  o.settings.drive.steer = 0.25;
  o.settings.keys = [1, 2];
  Object.assign(o.settings.net, { peerjs: 'somewhere.else', open: true, tags: false });
  o.settings.later = 'fine';
  a.import(JSON.stringify(o));
  const S = a.settings;
  assert.equal(S.gfx.preset, 'auto');
  assert.equal(S.audio.master, 0.8);
  assert.equal(S.drive.steer, 0.25);
  assert.equal(S.view.camera, 'hood');
  assert.equal(S.keys, null);
  assert.deepEqual([S.net.peerjs, S.net.open, S.net.tags], ['my.server', false, false]);
  assert.equal(S.later, 'fine');
  const b = new Store(entry, st);
  b.load();
  assert.deepEqual(b.settings, S);
});
test('controls from an older save keep their keys when new actions arrive', () => {
  const load = (saved) => {
    const i = Object.create(Input.prototype);
    i.map = {};
    i.reset();
    i.load(saved);
    return i.map;
  };
  // before convoys: the horn on T and on the left of the D-pad, the camera without a gamepad button
  const old = JSON.parse(JSON.stringify(load(null)));
  delete old.talk;
  delete old.cameraBack;
  Object.assign(old, { horn: { keys: ['KeyT'], pad: 'b14' }, camera: { keys: ['KeyC'], pad: null } });
  const m = load(old);
  assert.deepEqual(m.horn, { keys: ['KeyT'], pad: 'b14' });
  assert.deepEqual(m.talk, { keys: [], pad: null });
  assert.deepEqual(m.camera, { keys: ['KeyC'], pad: null });
  assert.deepEqual(m.cameraBack.keys, ['KeyV']);
  assert.deepEqual(load(undefined), load(null));
});
test('storage that throws does not break the game', () => {
  const bad = {
    getItem() {
      throw new Error('no');
    },
    setItem() {
      throw new Error('no');
    },
    removeItem() {
      throw new Error('no');
    },
  };
  const S = new Store(entry, bad);
  assert.equal(S.ok, false);
  assert.equal(S.load(), false);
  S.create();
  assert.equal(S.save(), false);
  assert.equal(DURATIONS.length, 4);
});
