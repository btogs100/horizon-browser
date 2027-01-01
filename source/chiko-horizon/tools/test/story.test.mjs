// The loyalty card: what opens when, in which order its two sides can be played, and whether one can really get there. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, decodeTrails, Ground } from '../../src/world/world.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { buildCourse, TYPES } from '../../src/game/courses.js';
import { Story } from '../../src/game/story.js';
import { newProfile } from '../../src/game/store.js';
import lapEvents from '../../src/series/big-lap/events.js';
import lapPeople from '../../src/series/big-lap/people.js';
import lapPlaces from '../../src/series/big-lap/places.js';
import lapCars from '../../src/series/big-lap/cars.js';
import sampleEvents from '../../src/series/_template/events.js';
import samplePlaces from '../../src/series/_template/places.js';
import sampleStory from '../../src/series/_template/story.js';

// index.js loads .glb files through the bundler, so the story is cut out of it here
const source = fs.readFileSync(new URL('../../src/series/big-lap/index.js', import.meta.url), 'utf8');
const bare = source
  .replace(/^import .*$/gm, '')
  .replace(
    /\b(carsUrl|propsUrl|peopleUrl|region|baked|palette|cars|placesBaked|events|calendar|music|people)\b(?=[,\s}])/g,
    'null',
  )
  .replace(/^ {2}null,$/gm, '')
  .replace('places.festival.name', "''")
  .replace('places.signs', '[]')
  .replace(/^ {2}places,$/m, '')
  .replace('export default', 'return');
const lap = new Function(bare)();

const ENTRIES = {
  'big-lap': {
    id: 'big-lap',
    events: lapEvents,
    people: lapPeople,
    places: lapPlaces,
    cars: lapCars,
    story: lap.story,
    start: lap.start,
  },
  _template: {
    id: '_template',
    events: sampleEvents,
    people: {
      ...lapPeople,
      champions: [
        { ...lapPeople.champions.find((c) => c.id === 'opal'), chapter: 'west' },
        { ...lapPeople.champions.find((c) => c.id === 'rupert'), chapter: 'east' },
      ],
    },
    places: samplePlaces,
    cars: lapCars,
    story: sampleStory,
    start: { credits: 1, hour: 9, x: -200, z: 590 },
  },
};
const game = (entry, free = false) => {
  const G = { entry, p: newProfile(entry), settings: { drive: { gates: free } } };
  G.story = new Story(G);
  return G;
};
/** Drives whatever is needed to win the stamp of one chapter. */
const win = (G, id) => {
  const S = G.story,
    duel = G.entry.events.find((e) => e.type === 'duel' && e.chapter === id);
  for (const e of S.events(id).slice(0, S.data.need)) {
    G.p.results[e.id] = { runs: 1, best: 90, place: 2, podium: true };
    S.finished(e, false, true);
  }
  return S.finished(duel, true, true);
};

for (const [id, { region, baked }] of Object.entries(REGIONS)) {
  const entry = ENTRIES[id],
    D = entry.story,
    data = buildWorldData(region, baked);
  region.towns.forEach((t, i) => {
    t.padY = data.pads[i];
  });
  const roads = new RoadNetwork(region, baked),
    ground = new Ground(region, data, roads),
    trails = decodeTrails(baked),
    champs = entry.people.champions,
    pages = D.chapters.filter((c) => !c.kind);
  /** The road closest to a point, however far away it is. */
  const nearest = (x, z) => {
    let e = null,
      d = 1e9;
    for (const q of roads.edges)
      for (let i = 0; i < q.n; i++) {
        const k = Math.hypot(q.x[i] - x, q.z[i] - z);
        if (k < d) {
          d = k;
          e = q;
        }
      }
    return { e, d };
  };
  /** Every road one can drive to from the start. */
  const reach = () => {
    const q = nearest(entry.start.x, entry.start.z);
    assert.ok(q.d < 160, `the start is ${Math.round(q.d)} m from a road`);
    const seen = new Set([q.e]),
      nodes = [q.e.a, q.e.b];
    for (let i = 0; i < nodes.length; i++)
      for (const l of roads.nodes.get(nodes[i]).links) {
        if (seen.has(l.e)) continue;
        seen.add(l.e);
        nodes.push(l.end ? l.e.a : l.e.b);
      }
    return seen;
  };

  test(`${id}: every stamp has a town, a legend and a race`, () => {
    for (const c of pages) {
      assert.ok(D.sides[c.side], `${c.id} belongs to one side of the card`);
      assert.ok(
        region.towns.some((t) => t.id === c.town),
        c.id,
      );
      assert.ok(c.page && c.rules.length, c.id);
      const keepers = champs.filter((q) => q.chapter === c.id);
      assert.equal(keepers.length, 1, c.id);
      const [k] = keepers;
      assert.equal(entry.events.filter((e) => e.champ === k.id && e.type === 'duel' && e.chapter === c.id).length, 1, k.id);
      assert.ok(
        entry.cars.some((q) => q.id === k.car),
        k.id,
      );
      for (const w of ['about', 'hello', 'won', 'lost']) assert.match(k[w], /[.!?]$/, `${k.id} ${w}`);
    }
    assert.equal(champs.length, pages.length);
    const last = entry.events.filter((e) => e.finale);
    assert.deepEqual(
      last.map((e) => e.id),
      [D.finale],
    );
    for (const e of entry.events) {
      const c = D.chapters.find((q) => q.id === e.chapter);
      assert.ok(c, `${e.id} belongs to a chapter`);
      if (!c.kind && !TYPES[e.type].story) assert.ok(e.tier >= 1 && e.tier <= 3, e.id);
    }
    assert.equal(D.snow.length, pages.length + 1);
    for (let i = 1; i < D.snow.length; i++) assert.ok(D.snow[i] <= D.snow[i - 1], 'the snow only comes down');
  });

  test(`${id}: the two ways around can be played in any order`, () => {
    const sides = Object.keys(D.sides),
      of = (s) => pages.filter((c) => c.side === s).map((c) => c.id);
    const mix = [];
    for (let i = 0; i < Math.max(...sides.map((s) => of(s).length)); i++)
      for (const s of [...sides].reverse()) if (of(s)[i]) mix.push(of(s)[i]);
    for (const order of [sides.flatMap(of), [...sides].reverse().flatMap(of), mix]) {
      const G = game(entry),
        S = G.story,
        last = entry.events.find((e) => e.finale);
      for (const [n, k] of order.entries()) {
        assert.equal(S.count(), n);
        assert.equal(S.snow(), D.snow[n]);
        assert.ok(S.opened(k), `${k} is open after ${order.slice(0, n).join(', ') || 'nothing'}`);
        assert.equal(S.open(last), false);
        assert.ok(S.steps().every((q) => q.chapter && q.title && q.text));
        assert.ok(S.steps().length >= 1 && S.steps().length <= sides.length);
        const duel = entry.events.find((e) => e.type === 'duel' && e.chapter === k),
          E = S.events(k);
        assert.ok(E.length >= D.need, `enough events around ${k}`);
        assert.equal(S.open(duel), false);
        assert.ok(S.why(duel).length > 5);
        const o = win(G, k);
        assert.equal(o.champ.id, S.legend(k).id);
        assert.equal(o.page.id, k);
        const c = S.ch(k);
        assert.equal(o.half, S.count(c.side) === S.pages(c.side).length ? c.side : null, `${k} completes a half`);
        assert.equal(o.whole, n === order.length - 1);
        assert.equal(S.finished(duel, true, true).champ, undefined, 'a legend is beaten once');
      }
      assert.ok(S.open(last));
      assert.equal(S.steps()[0].ev.id, last.id);
      assert.equal(S.finished(last, false, true).finale, undefined);
      assert.equal(S.finished(last, true, true).finale, true);
      for (const e of entry.events) assert.ok(S.open(e), e.id);
      G.p.story.season = D.seasons.at(-1).id;
      assert.equal(S.snow(), D.seasons.at(-1).snow);
      assert.equal(S.steps()[0].title, D.words.after.title);
    }
  });

  test(`${id}: a legend calls after enough podiums, and second place in the duel changes nothing`, () => {
    const G = game(entry),
      S = G.story;
    for (const c of pages.filter((q) => !q.after.length)) {
      const duel = entry.events.find((e) => e.type === 'duel' && e.chapter === c.id),
        k = S.legend(c.id);
      let ready = null;
      for (const e of S.events(c.id).slice(0, D.need)) {
        assert.ok(S.open(e), e.id);
        assert.equal(ready, null);
        G.p.results[e.id] = { runs: 1, best: 90, place: 3, podium: true };
        ready = S.finished(e, false, true).ready || null;
      }
      assert.equal(ready?.id, k.id, 'the legend calls');
      assert.equal(S.next(c.side).champ.id, k.id);
      assert.ok(S.open(duel));
      assert.equal(S.finished(duel, false, true).champ, undefined);
      assert.equal(S.won(c.id), false);
    }
  });

  test(`${id}: with "everything open", all but the legends and the last race can be driven at once`, () => {
    const { story: S } = game(entry, true);
    for (const e of entry.events) {
      const kind = S.ch(e.chapter).kind;
      if (e.type === 'duel') assert.equal(S.open(e), false, e.id);
      else assert.equal(S.open(e), !kind, e.id);
    }
  });

  test(`${id}: every event starts on or near a road that leads there from the start`, () => {
    const seen = reach();
    for (const e of entry.events) {
      const C = buildCourse(e, roads, trails),
        q = nearest(C.start.x, C.start.z);
      assert.ok(q.d < (e.trail ? 460 : 30), `${e.id} starts ${Math.round(q.d)} m from a road`);
      assert.ok(seen.has(q.e), e.id);
    }
  });

  test(`${id}: most events are driven near the town they belong to`, () => {
    if (id === '_template') return; // the sample is too small to be tidy
    const towns = pages.map((c) => ({ c, t: region.towns.find((t) => t.id === c.town) }));
    for (const c of pages) {
      const E = entry.events.filter((e) => e.chapter === c.id);
      let own = 0;
      for (const e of E) {
        const { pts } = buildCourse(e, roads, trails),
          here = pts.filter((p) => {
            const d = ({ t }) => Math.hypot(t.x - p.x, t.z - p.z);
            return towns.reduce((a, b) => (d(b) < d(a) ? b : a)).c === c;
          }).length;
        if (here / pts.length > 0.4) own++;
      }
      assert.ok(own >= E.length * 0.6, `${own} of ${E.length} events of ${c.id} are driven around ${c.name}`);
    }
  });

  test(`${id}: hidden cars stand somewhere one can get to`, () => {
    const seen = reach();
    for (const f of entry.places.finds || []) {
      const [x, z] = REGIONS[id].places.finds[f.id],
        q = nearest(x, z);
      assert.ok(q.e && q.d < 420, `${f.id} is ${Math.round(q.d)} m from a road`);
      assert.ok(seen.has(q.e), f.id);
      assert.ok(
        D.chapters.some((c) => c.id === f.chapter),
        f.id,
      );
      assert.ok(
        entry.cars.some((c) => c.found === f.id || c.id === f.car),
        f.id,
      );
      assert.ok(ground.height(x, z) > (region.altitude?.y0 ?? 0) - 40);
    }
  });
}
