// The direct lines between players, on a pretend internet: meeting at the door, broken lines, blocked lines, sudden goodbyes, the list of open
// convoys. Run with: npm test. The same code meets real browsers in e2e-convoy.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import cars from '../../src/series/noodle-line/cars.js';
import events from '../../src/series/noodle-line/events.js';
import palette from '../../src/series/noodle-line/palette.js';
import { Convoy, Lobby } from '../../src/net/convoy.js';
import { PeerLink, peerServer, serverText } from '../../src/net/peer.js';
import * as C from '../../src/net/codec.js';
import { World } from './peers.mjs';

const entry = { id: 'noodle-line', cars, events, palette },
  CODE = 'cv1.basil-417';
/** A computer that is in a convoy: with both channels, and a diary of who came and went. */
async function member(w, name, o = {}) {
  const pc = o.pc || w.computer(name),
    link = o.link || (await w.wait(pc.link().open())),
    log = [],
    m = { name, pc, link, log };
  link.changed = (s) => log.push(s);
  m.slow = await w.wait(link.join(`${CODE}.s`, { seats: 8, fresh: o.fresh }));
  m.fast = await w.wait(link.join(CODE, { fast: true }));
  m.slow.peer = (id, d) => log.push([d ? 'news' : 'gone', id]);
  m.slow.ended = (code) => log.push(['ended', code]);
  m.slow.set({ n: name });
  return m;
}
/** The names a member sees, sorted. */
const sees = (m) =>
  [...m.slow.peers.values()]
    .map((d) => d.n)
    .sort()
    .join(' ');
const straight = (m) => m.link.group.reach().length;
const gone = (m) => m.log.filter((l) => l[0] === 'gone').length;
const keepers = (...M) => M.filter((m) => m.link.group.door?.here).map((m) => m.name);

test('the first one keeps the door, the second one knocks, and both see what the other shows', async () => {
  const w = new World(),
    a = await member(w, 'Ana');
  assert.ok(w.names.has('test-game-cv1-basil-417'), 'the code is the name of the door');
  a.slow.set({ k: 1, j: 2 });
  a.slow.set({ k: null });
  await w.run(200);
  const t = w.t,
    b = await member(w, 'Beto');
  assert.ok(w.t - t < 1000, `in after ${w.t - t} ms`);
  assert.deepEqual([...b.slow.peers], [[a.link.id, { n: 'Ana', j: 2 }]]);
  await w.run(300);
  assert.deepEqual([...a.slow.peers], [[b.link.id, { n: 'Beto' }]]);
  a.slow.set({ j: 3 });
  b.slow.set({ n: 'Beto the Great', q: [1, { x: null }] });
  await w.run(300);
  assert.deepEqual(b.slow.peers.get(a.link.id), { n: 'Ana', j: 3 });
  assert.deepEqual(a.slow.peers.get(b.link.id), { n: 'Beto the Great', q: [1, { x: null }] });
  assert.deepEqual(keepers(a, b), ['Ana']);
});
test('quick messages: the newest one counts, whatever the line does to the others', async () => {
  let k = 0;
  const w = new World(() => 20 + ((k++ * 41) % 90)),
    a = await member(w, 'Ana'),
    b = await member(w, 'Beto');
  await w.run(500);
  const heard = [];
  b.fast.peer = (id, d) => d && heard.push(d.p[0]);
  for (let i = 1; i <= 200; i++) {
    a.fast.set({ p: [i], r: i % 2 ? [i] : null });
    await w.run(16);
  }
  await w.run(300);
  assert.ok(heard.length > 80, `${heard.length} of 200 were new when they came`);
  assert.deepEqual(
    heard,
    [...heard].sort((p, q) => p - q),
    'never back in time',
  );
  assert.ok(heard.at(-1) >= 197);
  const last = b.fast.peers.get(a.link.id);
  assert.equal('r' in last, last.p[0] % 2 === 1, 'each message replaces the one before');
});
test('a full convoy: everybody has a line to everybody, and the ninth has to stay outside', async () => {
  const w = new World(),
    M = [];
  for (let i = 1; i <= 8; i++) {
    M.push(await member(w, 'D' + i));
    assert.equal(M.at(-1).slow.peers.size, i - 1, 'whoever comes in knows everybody at once');
  }
  await w.run(4000);
  for (const m of M) {
    assert.equal(straight(m), 7);
    assert.equal(
      sees(m),
      M.filter((q) => q !== m)
        .map((q) => q.name)
        .join(' '),
    );
  }
  assert.equal(w.lines, 28, 'one line for each pair');
  const late = w.computer('late').link();
  await w.wait(late.open());
  await assert.rejects(w.wait(late.join(`${CODE}.s`, { seats: 8 })), { code: 'full' });
  late.close();
  // a seat gets free
  M.pop().link.close();
  await w.run(500);
  const next = await member(w, 'D9');
  assert.equal(next.slow.peers.size, 7);
});
test('several people come in at the same moment', async () => {
  const w = new World(),
    M = await w.wait(
      Promise.all(
        ['A', 'B', 'C', 'D', 'E'].map(async (name) => {
          // each step waits for the same clock, so nobody may turn it alone
          const link = w.computer(name).link();
          await link.open();
          const slow = await link.join(`${CODE}.s`, { seats: 8 });
          slow.set({ n: name });
          return { name, link, slow };
        }),
      ),
    );
  await w.run(8000);
  for (const m of M) {
    assert.equal(sees(m).length, 7, `${m.name} sees ${sees(m)}`);
    assert.equal(straight(m), 4);
  }
  assert.equal(keepers(...M).length, 1);
});
test('a new convoy never ends up in somebody else’s', async () => {
  const w = new World(),
    a = await member(w, 'Ana'),
    pc = w.computer('b'),
    link = await w.wait(pc.link().open()),
    lines = w.lines;
  await assert.rejects(w.wait(link.join(`${CODE}.s`, { seats: 8, fresh: true })), { code: 'taken' });
  assert.equal(w.lines, lines, 'and nobody was called to find that out');
  const c = await w.wait(link.join('cv1.olive-001.s', { seats: 8, fresh: true }));
  c.set({ n: 'Beto' });
  await w.run(1000);
  assert.equal(sees(a), '');
});
test('the doorkeeper leaves: everybody knows at once, and the next one opens to newcomers', async () => {
  const w = new World(),
    M = [await member(w, 'A'), await member(w, 'B'), await member(w, 'C')];
  await w.run(3000);
  assert.deepEqual(keepers(...M), ['A']);
  M[0].slow.leave();
  M[0].fast.leave();
  M[0].link.close();
  await w.run(200);
  assert.deepEqual([sees(M[1]), sees(M[2])], ['C', 'B']);
  await w.run(6000);
  assert.equal(keepers(...M.slice(1)).length, 1);
  const d = await member(w, 'D');
  assert.equal(sees(d), 'B C');
});
test('a computer goes dark: the others miss it, then drop it, and get the door back when the server gives up on it', async () => {
  const w = new World(),
    M = [await member(w, 'A'), await member(w, 'B'), await member(w, 'C')];
  await w.run(3000);
  M[0].pc.crash();
  await w.run(6000);
  assert.equal(sees(M[1]), 'A C', 'it may only be a short break');
  await w.run(16000);
  assert.deepEqual([sees(M[1]), sees(M[2])], ['C', 'B']);
  assert.deepEqual([gone(M[1]), gone(M[2])], [1, 1]);
  // until the server notices, nobody answers at the door
  const late = await w.wait(w.computer('late').link().open());
  await assert.rejects(w.wait(late.join(`${CODE}.s`, { seats: 8 })), { code: 'silent' });
  await w.run(60000);
  assert.equal(keepers(...M.slice(1)).length, 1);
  const d = await member(w, 'D');
  assert.equal(sees(d), 'B C');
});
test('no way through between two networks: a friend passes the words on, and stops when a line is made after all', async () => {
  const w = new World(),
    a = await member(w, 'Ana'),
    b = await member(w, 'Beto');
  const pc = w.computer('Caro');
  w.wall(pc, a.pc); // Caro cannot reach the doorkeeper
  const c = await member(w, 'Caro', { pc });
  assert.equal(sees(c), 'Ana Beto');
  assert.equal(straight(c), 1);
  c.slow.set({ k: 5 });
  a.slow.set({ k: 6 });
  const heard = [];
  a.fast.peer = (id, d) => id === c.link.id && d && heard.push(d.p[0]);
  for (let i = 1; i <= 60; i++) {
    c.fast.set({ p: [i] });
    await w.run(66);
  }
  await w.run(500);
  assert.equal(a.slow.peers.get(c.link.id).k, 5);
  assert.equal(c.slow.peers.get(a.link.id).k, 6);
  assert.ok(heard.length > 45 && heard.at(-1) > 57, `${heard.length} of 60 came through`);
  assert.equal(gone(a) + gone(c), 0);
  // the wall comes down; one of the next calls gets through
  w.wall(pc, a.pc, false);
  await w.run(120000);
  assert.equal(straight(c), 2);
  assert.equal(
    [...b.link.group.lines].reduce((n, l) => n + l.wants.size, 0),
    0,
    'nothing is passed on any more',
  );
  c.slow.set({ k: 7 });
  await w.run(300);
  assert.equal(a.slow.peers.get(c.link.id).k, 7);
  assert.equal(gone(a) + gone(c), 0);
});
test('the friend in the middle goes: the two sides lose each other, not the convoy', async () => {
  const w = new World(),
    a = await member(w, 'Ana'),
    b = await member(w, 'Beto'),
    pc = w.computer('Caro');
  w.wall(pc, a.pc);
  const c = await member(w, 'Caro', { pc });
  await w.run(1000);
  b.link.close();
  await w.run(20000);
  assert.deepEqual([sees(a), sees(c)], ['', '']);
  assert.equal(a.log.concat(c.log).filter((l) => l[0] === 'ended').length, 0);
});
test('a goodbye also reaches those who only know the member through a friend', async () => {
  const w = new World(),
    a = await member(w, 'Ana'),
    b = await member(w, 'Beto'),
    pc = w.computer('Caro');
  w.wall(pc, a.pc);
  const c = await member(w, 'Caro', { pc });
  await w.run(1000);
  c.link.close();
  await w.run(300);
  assert.deepEqual([sees(a), sees(b)], ['Beto', 'Ana']);
});
test('two players whose networks keep them apart are told so', async () => {
  const w = new World(),
    a = await member(w, 'Ana'),
    pc = w.computer('b');
  w.wall(pc, a.pc);
  const link = await w.wait(pc.link().open());
  await assert.rejects(w.wait(link.join(`${CODE}.s`, { seats: 8 })), { code: 'blocked' });
  await w.run(20000);
  assert.equal(sees(a), '');
  assert.equal(a.log.filter((l) => l[0] === 'gone').length, 0, 'nobody was here, so nobody left');
});
test('a short break in somebody’s line is nobody’s business', async () => {
  const w = new World(),
    M = [await member(w, 'A'), await member(w, 'B'), await member(w, 'C')];
  await w.run(3000);
  M[1].pc.cut();
  await w.run(5000);
  M[1].slow.set({ k: 1 });
  M[1].pc.cut(false);
  await w.run(6000);
  assert.deepEqual(M.map(gone), [0, 0, 0]);
  assert.equal(M[0].slow.peers.get(M[1].link.id).k, 1);
  assert.ok(M[1].link.me.here, 'and the server knows them again');
});
test('after a long break the lost one finds the way back into the same convoy', async () => {
  for (const who of [0, 1]) {
    const w = new World(),
      M = [await member(w, 'A'), await member(w, 'B'), await member(w, 'C')],
      m = M[who],
      rest = M.filter((q) => q !== m);
    await w.run(3000);
    m.pc.cut();
    await w.run(12000);
    assert.equal(m.link.state, 'lost');
    assert.equal(sees(m), rest.map((q) => q.name).join(' '), 'it is our own line: the friends are kept for later');
    await w.run(78000);
    for (const q of rest) assert.ok(!sees(q).includes(m.name));
    assert.equal(keepers(...rest).length, 1);
    m.pc.cut(false);
    await w.run(30000);
    assert.equal(m.link.state, 'ready');
    for (const q of M) assert.equal(sees(q).length, 3, `${q.name} sees ${sees(q)}`);
    assert.equal(keepers(...M).length, 1);
    assert.equal(m.log.filter((l) => l[0] === 'ended').length, 0);
  }
});
test('a page that stands still while it loads something is not given up', async () => {
  const w = new World(),
    M = [await member(w, 'A'), await member(w, 'B'), await member(w, 'C')];
  await w.run(3000);
  M[0].pc.busy = true;
  await w.run(15000);
  M[0].pc.wake();
  await w.run(3000);
  assert.deepEqual(M.map(gone), [0, 0, 0]);
  assert.deepEqual(M.map(straight), [2, 2, 2]);
});
test('a computer that was asleep for minutes comes back', async () => {
  const w = new World(),
    M = [await member(w, 'A'), await member(w, 'B'), await member(w, 'C')];
  await w.run(3000);
  M[0].pc.busy = true;
  M[0].pc.cut();
  await w.run(300000);
  assert.deepEqual([sees(M[1]), sees(M[2])], ['C', 'B']);
  M[0].pc.offline = false;
  M[0].pc.wake();
  await w.run(40000);
  for (const q of M) assert.equal(sees(q).length, 3, `${q.name} sees ${sees(q)}`);
  assert.equal(keepers(...M).length, 1);
});
test('the PeerJS server fails: the convoy drives on, and lets people in again when it is back', async () => {
  const w = new World(),
    M = [await member(w, 'A'), await member(w, 'B')];
  await w.run(3000);
  w.down = true;
  w.names.clear();
  for (const m of M) for (const p of [...m.pc.peers]) p._drop(false);
  await w.run(120000);
  M[0].slow.set({ k: 3 });
  await w.run(300);
  assert.equal(M[1].slow.peers.get(M[0].link.id).k, 3);
  assert.deepEqual(
    M.map((m) => m.link.state),
    ['ready', 'ready'],
  );
  await assert.rejects(w.wait(w.computer('c').link().open()), { code: 'unreachable' });
  w.down = false;
  await w.run(45000);
  assert.equal(keepers(...M).length, 1);
  assert.equal(sees(await member(w, 'C')), 'A B');
});
test('one convoy in two halves grows together again', async () => {
  const w = new World(),
    a = await member(w, 'A'),
    b = await member(w, 'B');
  await w.run(2000);
  // the doorkeeper is cut off from the player, but not from the server
  w.wall(a.pc, b.pc);
  await w.run(40000);
  assert.deepEqual([sees(a), sees(b)], ['', '']);
  w.wall(a.pc, b.pc, false);
  await w.run(60000);
  assert.deepEqual([sees(a), sees(b)], ['B', 'A']);
  assert.equal(keepers(a, b).length, 1);
});
test('random trouble, then quiet: everybody who is still there finds everybody', async () => {
  for (let seed = 1; seed <= 12; seed++) {
    let s = seed * 7919;
    const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff,
      pick = (L) => L[Math.floor(rnd() * L.length)],
      w = new World(() => 20 + rnd() * 120),
      M = [],
      live = () => M.filter((m) => m.slow && !m.out && !m.pc.dead);
    const add = () => {
      const pc = w.computer('P' + M.length),
        m = { pc, out: false, hard: M.length > 0 && rnd() < 0.35 }; // some sit behind a network that only talks to easy-going ones
      for (const o of M) if (m.hard && o.hard) w.wall(pc, o.pc);
      M.push(m);
      (async () => {
        m.link = pc.link();
        await m.link.open();
        const slow = await m.link.join(`${CODE}.s`, { seats: 8 });
        slow.ended = () => (m.out = true);
        slow.set({ n: pc.name });
        m.slow = slow;
      })().catch(() => (m.out = true));
    };
    add();
    await w.run(1500);
    for (let i = 0; i < 12; i++) {
      const L = live(),
        m = L.length && pick(L),
        r = rnd(),
        t = rnd() * 40000;
      if (r < 0.4 && L.length < 7) add();
      else if (r < 0.5 && L.length > 2) {
        m.link.close();
        m.out = true;
      } else if (r < 0.6 && L.length > 2) m.pc.crash();
      else if (r < 0.75 && m) {
        m.pc.cut();
        w.at(t, () => m.pc.dead || m.pc.cut(false));
      } else if (r < 0.85 && m && !m.pc.busy) {
        m.pc.busy = true;
        w.at(t, () => m.pc.wake());
      } else if (r < 0.92) {
        w.down = true;
        w.names.clear();
        for (const q of M) for (const p of [...q.pc.peers]) p._drop(false);
        w.at(t, () => (w.down = false));
      }
      await w.run(rnd() * 15000);
    }
    await w.run(100000);
    const L = live();
    if (L.every((m) => m.hard)) continue; // nobody left who could be reached by all
    for (const m of L) assert.equal(m.slow.peers.size, L.length - 1, `round ${seed}`);
    assert.equal(L.filter((m) => m.link.group.door?.here).length, 1, `round ${seed}`);
  }
});
test('nonsense on a line is ignored, and a flood ends it', async () => {
  const w = new World(),
    a = await member(w, 'Ana'),
    b = await member(w, 'Beto');
  await w.run(1000);
  const [l] = b.link.group.lines,
    say = (...m) => l.conn.send(typeof m[0] === 'string' && m.length === 1 ? m[0] : JSON.stringify(m)),
    before = sees(a);
  for (const m of [
    '',
    'x',
    '{}',
    '[',
    '[]',
    '[null]',
    '["hi"]',
    '["b",5,5]',
    '["want"]',
    '["want",{}]',
    '["new","' + 'a'.repeat(20) + '"]',
  ])
    say(m);
  say('s', 's', null);
  say('s', 'toolong', { n: 'x' });
  say('s', { a: 1 }, { n: 'x' });
  say('v', a.link.id, 's', { n: 'somebody else' });
  say('v', 'f'.repeat(20), 's', { n: 'a ghost' });
  say('gone', a.link.id);
  say(5, 'q', null);
  say(6, 'q', { p: [1] }, 'f'.repeat(20));
  say('[' + '1,'.repeat(30000) + '1]');
  say('["s","s",{"__proto__":{"n":"evil"},"constructor":1,"a-b":2,"ok":3}]');
  await w.run(1000);
  assert.equal(sees(a), before);
  const d = a.slow.peers.get(b.link.id);
  assert.equal(d.ok, 3);
  assert.equal(Object.getPrototypeOf(d), Object.prototype);
  assert.equal('a-b' in d, false);
  assert.equal(a.link.group.members.size, 1, 'only the doorkeeper announces people');
  for (let i = 0; i < 900; i++) say('s', 's', { k: i });
  await w.run(1500);
  assert.equal(l.gone, false, 'a page that was busy may have a lot to catch up with');
  for (let t = 0; t < 10 && !l.gone; t++) {
    for (let i = 0; i < 900; i++) say('s', 's', { k: i });
    await w.run(400);
  }
  assert.equal(l.gone, true);
});
test('closing while it still looks for the others', async () => {
  const w = new World(),
    a = await member(w, 'Ana'),
    link = w.computer('b').link();
  const opening = link.open();
  await w.run(10);
  link.close();
  await assert.rejects(w.wait(opening), { code: 'closed' });
  const two = await w.wait(w.computer('c').link().open()),
    joining = two.join(`${CODE}.s`, { seats: 8 });
  await w.run(60);
  two.close();
  await assert.rejects(w.wait(joining), { code: 'closed' });
  await w.run(15000);
  assert.equal(sees(a), '');
  assert.deepEqual(
    [...w.names.keys()].sort(),
    [a.link.id, 'test-game-cv1-basil-417'].sort(),
    'no names are left behind on the server',
  );
});
test('the list of open convoys: read by strangers, kept by one of those who are on it', async () => {
  const w = new World(),
    open = async (name) => {
      const link = await w.wait(w.computer(name).link().open());
      return { link, list: new Lobby(await link.join('lobby'), entry) };
    };
  const x = await open('x'),
    read = async () => {
      await w.wait(x.list.look());
      return x.list.list();
    };
  assert.deepEqual(await read(), []);
  const a = await open('a'),
    b = await open('b');
  a.list.show('basil-417', 3, 'Ana');
  await w.run(1000);
  b.list.show('olive-002', 1, 'Beto');
  await w.run(1000);
  assert.deepEqual(await read(), [
    { code: 'basil-417', names: ['Ana'], drivers: 3 },
    { code: 'olive-002', names: ['Beto'], drivers: 1 },
  ]);
  b.list.show('olive-002', 4, 'Beto');
  await w.run(500);
  assert.equal((await read())[0].code, 'olive-002', 'the fullest first');
  // the one who keeps the list leaves it; the other one goes on
  a.list.show(null);
  a.link.close();
  await w.run(12000);
  assert.deepEqual(await read(), [{ code: 'olive-002', names: ['Beto'], drivers: 4 }]);
  b.list.show(null);
  await w.run(1000);
  assert.deepEqual(await read(), []);
  assert.deepEqual([...w.names.keys()].sort(), [b.link.id, x.link.id].sort());
});
test('whoever keeps the list goes dark: the others make a new one', async () => {
  const w = new World(),
    L = [];
  for (const [name, code] of [
    ['a', 'basil-417'],
    ['b', 'olive-002'],
    ['c', 'thyme-003'],
  ]) {
    const pc = w.computer(name),
      link = await w.wait(pc.link().open()),
      list = new Lobby(await link.join('lobby'), entry);
    list.show(code, 1, name);
    await w.run(1500);
    L.push({ pc, link, list });
  }
  const x = await w.wait(w.computer('x').link().open()),
    list = new Lobby(await x.join('lobby'), entry);
  await w.wait(list.look());
  assert.equal(list.list().length, 3);
  L[0].pc.crash();
  await w.run(3000);
  await assert.rejects(w.wait(list.look()), { code: 'silent' });
  await w.run(90000);
  await w.wait(list.look());
  assert.deepEqual(
    list
      .list()
      .map((l) => l.code)
      .sort(),
    ['olive-002', 'thyme-003'],
  );
});

test('two players in a convoy over direct lines: names, clocks, a race, and a goodbye', async () => {
  const w = new World(() => 35),
    players = [];
  for (const [name, clock] of [
    ['Ana', 0],
    ['Beto', 5e6],
  ]) {
    const link = await w.wait(w.computer(name).link().open()),
      log = [],
      on = Object.fromEntries(['joined', 'left', 'call', 'grid', 'gone'].map((k) => [k, (...a) => log.push([k, ...a])])),
      me = { name, car: C.packRec({ id: 'crouton' }), suit: '#112233', horn: 'normal', aids: [10, 10, 10, 6, 6], doing: 'free' },
      c = new Convoy({ entry, me: () => me, on, now: () => w.t + clock, pace: 60 }),
      p = { c, log, link };
    p.found = await w.wait(c.enter(link, 'basil-417'));
    const report = () => {
      if (!c.code) return;
      c.tick();
      const still = {
        x: 1,
        y: 2,
        z: 3,
        q: [0, 0, 0, 1],
        vx: 0,
        vy: 0,
        vz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        damage: { front: 0, rear: 0, left: 0, right: 0 },
      };
      c.report(C.packCar(still, {}, C.F.solid, c.now()));
      w.at(66, report);
    };
    report();
    players.push(p);
  }
  const [a, b] = players;
  assert.deepEqual([a.found, b.found], [0, 1]);
  await w.run(5000);
  const mb = a.c.members.get(b.link.id),
    ma = b.c.members.get(a.link.id);
  assert.deepEqual([ma.name, mb.name, ma.same, mb.same], ['Ana', 'Beto', true, true]);
  assert.ok(Math.abs(ma.shift - 5e6) < 30, `clocks are off by ${ma.shift - 5e6} ms`);
  assert.deepEqual([a.c.keeper, b.c.keeper], [true, false]);
  a.c.callRace(
    events.find((e) => e.type === 'circuit'),
    { rivals: 6, target: 420, hour: 12, weather: 'clear', difficulty: 'normal', bump: true },
  );
  await w.run(300);
  b.c.answer(ma, true);
  await w.run(500);
  assert.deepEqual(b.c.race.call.grid, [a.link.id, b.link.id]);
  a.c.leave();
  a.link.close();
  await w.run(300);
  assert.deepEqual(
    b.log.map((l) => l[0]),
    ['joined', 'call', 'grid', 'left'],
  );
});

test('addresses of a PeerJS server, as people type them', () => {
  const file = { protocol: 'file:' },
    safe = { protocol: 'https:' };
  const at = (t, page = file) => {
    const s = peerServer(t, page);
    return s && serverText(s);
  };
  assert.equal(at('192.168.1.20'), 'http://192.168.1.20:9000/');
  assert.equal(at('192.168.1.20:8000/friends'), 'http://192.168.1.20:8000/friends');
  assert.equal(at('play.example.com', safe), 'https://play.example.com:443/');
  assert.equal(at('https://play.example.com/x'), 'https://play.example.com:443/x');
  assert.equal(at('wss://play.example.com'), 'https://play.example.com:443/');
  assert.equal(at('[::1]:9000'), 'http://[::1]:9000/');
  for (const bad of ['', '  ', 'ftp://x', 'not an address', 'not%20an%20address', 'a..b', null])
    assert.equal(peerServer(bad, file), null, bad);
  const s = peerServer('http://10.0.0.5:9000/a', safe);
  assert.deepEqual(peerServer(serverText(s), safe), s, 'the address in an invitation says the same');
});
test('PeerJS is there, and the names we use suit it', async () => {
  const lib = await import('peerjs'),
    { util, Peer } = lib.Peer ? lib : lib.default;
  assert.equal(typeof Peer, 'function');
  for (const name of ['0123456789abcdef0123', 'cre-pasta-horizon-cv1-basil-417', 'cre-pasta-horizon-cv1-open'])
    assert.ok(util.validateId(name), name);
  assert.ok(new PeerLink({ game: 'x' }).kind === 'peer');
});
