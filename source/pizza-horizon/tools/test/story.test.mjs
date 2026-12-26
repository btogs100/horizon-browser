// The way up the mountain: what opens when, and whether one can really get there. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, Ground, decodeTrails } from '../../src/world/world.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { buildCourse, TYPES } from '../../src/game/courses.js';
import { Story } from '../../src/game/story.js';
import { newProfile } from '../../src/game/store.js';
import timberEvents from '../../src/series/timber-county/events.js';
import timberPeople from '../../src/series/timber-county/people.js';
import timberPlaces from '../../src/series/timber-county/places.js';
import timberCars from '../../src/series/timber-county/cars.js';
import sampleEvents from '../../src/series/_template/events.js';
import samplePlaces from '../../src/series/_template/places.js';

// index.js loads .glb files through the bundler, so the parts are put together here
const story = (chapters, need, finale) => ({
  name: 'Story',
  chapters: chapters.map((snow, i) => ({ n: i + 1, name: 'C' + (i + 1), snow })),
  need,
  finale,
  words: { after: {} },
  seasons: [
    { id: 'fall', snow: 640 },
    { id: 'winter', snow: 90 },
  ],
});
const ENTRIES = {
  'timber-county': {
    id: 'timber-county',
    events: timberEvents,
    people: timberPeople,
    places: timberPlaces,
    cars: timberCars,
    story: story([640, 600, 545, 480, 385, 300], 2, 'lastslice'),
    start: { credits: 1, hour: 9, x: 1996, z: 1040 },
  },
  _template: {
    id: '_template',
    events: sampleEvents,
    people: { ...timberPeople, champions: [{ ...timberPeople.champions[0], chapter: 1 }] },
    places: samplePlaces,
    cars: timberCars,
    story: story([900, 900], 1, 'over'),
    start: { credits: 1, hour: 9, x: -200, z: 590 },
  },
};
const game = (entry, gates = false) => {
  const G = { entry, p: newProfile(entry), settings: { drive: { gates } }, w: { places: { gates: entry.places.gates || [] } } };
  G.story = new Story(G);
  return G;
};
for (const [id, { region, baked }] of Object.entries(REGIONS)) {
  const entry = ENTRIES[id],
    data = buildWorldData(region, baked);
  region.towns.forEach((t, i) => {
    t.padY = data.pads[i];
  });
  const roads = new RoadNetwork(region, baked),
    ground = new Ground(region, data, roads),
    trails = decodeTrails(baked),
    champs = entry.people.champions,
    top = entry.story.chapters.length;
  /** The link each barrier stands on. */
  const barrier = (g) => {
    const l = roads.nodes.get(g.road[0]).links.find((q) => !q.e.town && (q.end ? q.e.a : q.e.b) === g.road[1]);
    assert.ok(l, `${g.id}: no road from ${g.road.join(' to ')}`);
    return l.e;
  };
  /** How far along its link a barrier stands. */
  const along = (g, e) => {
    const d = g.s < 0 ? e.len + g.s : g.s;
    return e.a === g.road[0] ? d : e.len - d;
  };
  /** The road closest to a point, however far away it is. */
  const nearest = (x, z) => {
    let e = null,
      s = 0,
      d = 1e9;
    for (const q of roads.edges) {
      if (q.cls === 'rail') continue;
      for (let i = 0; i < q.n; i++) {
        const k = Math.hypot(q.x[i] - x, q.z[i] - z);
        if (k < d) {
          d = k;
          e = q;
          s = q.s[i];
        }
      }
    }
    return { e, d, s };
  };
  /** Everything one can drive to from the start without passing a barrier. */
  const reach = (shut) => {
    const q = nearest(entry.start.x, entry.start.z);
    assert.ok(q.d < 120, 'the start is near a road');
    const seen = new Set([q.e]),
      nodes = [q.e.a, q.e.b];
    for (let i = 0; i < nodes.length; i++)
      for (const l of roads.nodes.get(nodes[i]).links) {
        if (l.e.cls === 'rail' || shut.has(l.e) || seen.has(l.e)) continue;
        seen.add(l.e);
        nodes.push(l.end ? l.e.a : l.e.b);
      }
    // a road with a barrier on it is open up to the barrier
    const at = new Set(nodes);
    return (r) => {
      if (!shut.has(r.e)) return seen.has(r.e);
      const b = along(shut.get(r.e), r.e);
      return (at.has(r.e.a) && r.s < b - 5) || (at.has(r.e.b) && r.s > b + 5);
    };
  };

  test(`${id}: every champion has a race, and every barrier somebody who lifts it`, () => {
    for (const c of champs) {
      assert.equal(entry.events.filter((e) => e.champ === c.id && e.type === 'duel' && e.chapter === c.chapter).length, 1, c.id);
      assert.ok(
        entry.cars.some((q) => q.id === c.car),
        c.id,
      );
      for (const k of ['about', 'hello', 'won', 'lost']) assert.match(c[k], /[.!?]$/, `${c.id} ${k}`);
    }
    for (const g of entry.places.gates || []) {
      assert.ok(
        champs.some((c) => c.id === g.by),
        g.id,
      );
      barrier(g);
    }
    assert.equal(entry.events.filter((e) => e.finale).length, 1);
    for (const e of entry.events) if (e.chapter < top && !TYPES[e.type].story) assert.ok(e.tier >= 1 && e.tier <= 3, e.id);
  });

  test(`${id}: whatever is open can be reached by road, and no course runs into a barrier`, () => {
    for (let n = 1; n <= top; n++) {
      const beaten = new Set(champs.filter((c) => c.chapter < n).map((c) => c.id)),
        shut = new Map((entry.places.gates || []).filter((g) => !beaten.has(g.by)).map((g) => [barrier(g), g])),
        roadsOpen = reach(shut);
      for (const e of entry.events.filter((q) => q.chapter <= n)) {
        const C = buildCourse(e, roads, trails),
          q = nearest(C.start.x, C.start.z);
        assert.ok(q.d < (e.trail ? 450 : 30), `${e.id} starts ${Math.round(q.d)} m from a road`);
        assert.ok(roadsOpen(q), `${e.id} can be reached in chapter ${n}`);
        for (const [edge, g] of shut) {
          const p = roads.at(edge, along(g, edge), {}),
            near = C.trk.locate(p.x, p.z, null);
          assert.ok(near.d > edge.half + 4, `${e.id} runs through the barrier on ${g.name}`);
        }
      }
    }
  });

  test(`${id}: the story opens one town after the other`, () => {
    const G = game(entry),
      S = G.story,
      good = (e) => (G.p.results[e.id] = { runs: 1, best: 90, place: 2, podium: true });
    for (let n = 1; n < top; n++) {
      assert.equal(S.chapter, n);
      const c = champs.find((q) => q.chapter === n),
        duel = entry.events.find((e) => e.champ === c.id),
        E = S.events(n);
      assert.ok(E.length >= entry.story.need, `enough events in chapter ${n}`);
      assert.equal(S.open(duel), false);
      assert.ok(S.why(duel).length > 5);
      let ready = null;
      for (const e of E.slice(0, entry.story.need)) {
        assert.ok(S.open(e), e.id);
        good(e);
        ready = S.finished(e, false, true).ready || ready;
      }
      assert.equal(ready?.id, c.id, 'the champion calls');
      assert.ok(S.open(duel));
      assert.equal(S.finished(duel, false, true).champ, undefined, 'second place changes nothing');
      assert.equal(S.chapter, n);
      const o = S.finished(duel, true, true);
      assert.equal(o.champ.id, c.id);
      assert.ok(S.snow() <= entry.story.chapters[n - 1].snow, 'the snow only comes down');
      assert.equal(S.finished(duel, true, true).champ, undefined, 'a champion is beaten once');
    }
    const last = entry.events.find((e) => e.finale);
    assert.ok(S.open(last));
    assert.equal(S.finished(last, false, true).finale, undefined);
    assert.equal(S.finished(last, true, true).finale, true);
    assert.equal(S.chapter, top + 1);
    for (const e of entry.events) assert.ok(S.open(e), e.id);
    G.p.story.season = entry.story.seasons.at(-1).id;
    assert.equal(S.snow(), entry.story.seasons.at(-1).snow);
  });

  test(`${id}: with the barriers switched off, everything but the last race is open at once`, () => {
    const { story: S } = game(entry, true);
    for (const e of entry.events) if (e.chapter < top && e.type !== 'duel') assert.ok(S.open(e), e.id);
    assert.equal(S.open(entry.events.find((e) => e.finale)), false);
  });

  test(`${id}: whoever ends up behind a barrier is noticed, and nobody else`, () => {
    const F = entry.places.festival,
      gates = entry.places.gates || [],
      bars = new Map(gates.map((g) => [barrier(g), along(g, barrier(g))]));
    assert.equal(roads.joined(F.x, F.z, entry.start.x, entry.start.z, bars), true, 'the start');
    for (const c of champs) {
      const e = entry.events.find((q) => q.champ === c.id),
        at = buildCourse(e, roads, trails).start,
        left = new Map(
          [...bars].filter(
            ([edge]) => !gates.some((g) => barrier(g) === edge && champs.find((q) => q.id === g.by).chapter < c.chapter),
          ),
        );
      assert.equal(roads.joined(F.x, F.z, at.x, at.z, bars), c.chapter === 1, `${c.id} with every barrier down`);
      assert.equal(roads.joined(F.x, F.z, at.x, at.z, left), true, `${c.id} once it is their turn`);
    }
    for (const g of gates) {
      const edge = barrier(g),
        at = along(g, edge),
        one = new Map([[edge, at]]),
        near = roads.at(edge, at - 8, {}),
        far = roads.at(edge, at + 8, {});
      // the two sides are told apart when no other way leads around the barrier
      assert.equal(roads.joined(near.x, near.z, near.x, near.z, one), true, g.id);
      if (gates.length > 1)
        assert.equal([near, far].filter((p) => roads.joined(F.x, F.z, p.x, p.z, bars)).length < 2, true, g.id);
    }
  });

  test(`${id}: hidden cars stand somewhere one can get to by the time people talk about them`, () => {
    for (const f of entry.places.finds || []) {
      const [x, z] = REGIONS[id].places.finds[f.id],
        beaten = new Set(champs.filter((c) => c.chapter < f.chapter).map((c) => c.id)),
        open = reach(new Map((entry.places.gates || []).filter((g) => !beaten.has(g.by)).map((g) => [barrier(g), g]))),
        q = nearest(x, z);
      assert.ok(q.e && q.d < 420, `${f.id} is ${Math.round(q.d)} m from a road`);
      assert.ok(open(q), `${f.id} in chapter ${f.chapter}`);
      assert.ok(
        entry.cars.some((c) => c.found === f.id || c.id === f.car),
        f.id,
      );
      assert.ok(ground.height(x, z) > (region.altitude?.y0 ?? 0) - 40);
    }
  });
}
