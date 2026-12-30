// Builds the real worlds and checks what a driver would trip over. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, Ground, decodeTrails } from '../../src/world/world.js';
import { Scatter, PLANTS, PLANT_IDS, CHUNK } from '../../src/world/scatter.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { buildCourse } from '../../src/game/courses.js';
import noodleEvents from '../../src/series/noodle-line/events.js';
import sampleEvents from '../../src/series/_template/events.js';

const EVENTS = { 'noodle-line': noodleEvents, _template: sampleEvents };
for (const [id, { region, baked }] of Object.entries(REGIONS)) {
  const data = buildWorldData(region, baked);
  region.towns.forEach((t, i) => {
    t.padY = data.pads[i];
  });
  const roads = new RoadNetwork(region, baked),
    ground = new Ground(region, data, roads),
    trails = decodeTrails(baked);

  test(`${id}: the ground stays below every road surface`, () => {
    let bad = 0,
      n = 0;
    const q = {};
    for (const e of roads.edges)
      for (let s = 1; s < e.len - 1; s += 2) {
        roads.at(e, s, q);
        for (const l of [-0.9, 0, 0.9]) {
          n++;
          const o = l * e.half;
          if (ground.terrain(q.x - q.tz * o, q.z + q.tx * o) > q.y + q.bank * o + 0.1) bad++;
        }
      }
    assert.ok(n > 3000);
    assert.equal(bad, 0, `${bad} of ${n} points`);
  });

  test(`${id}: the arms of a junction meet without a step`, () => {
    const p = {};
    for (const n of roads.nodes.values())
      for (const l of n.rail ? [] : n.legs)
        for (let s = 3; s < Math.min(44, l.e.len / 2); s += 1.5) {
          roads.at(l.e, l.end ? l.e.len - s : s, p);
          let last = null;
          for (let o = 0.4 - l.half; o < l.half; o += 0.6) {
            const h = ground.height(p.x - p.tz * o, p.z + p.tx * o, p.y + 1);
            if (last != null) assert.ok(Math.abs(h - last) < 0.3, `${n.id}: ${Math.abs(h - last).toFixed(2)} m, ${s} m out`);
            last = h;
          }
        }
  });

  test(`${id}: nothing solid grows on an off-road course`, () => {
    const S = new Scatter(region, baked, data),
      N = region.size / CHUNK,
      seen = new Set();
    for (const t of Object.values(trails))
      for (const [x, , z] of t)
        seen.add(Math.floor((x + region.size / 2) / CHUNK) + ',' + Math.floor((z + region.size / 2) / CHUNK));
    let checked = 0;
    for (const k of seen) {
      const [cx, cz] = k.split(',').map(Number);
      if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue;
      const c = S.chunk(cx, cz);
      for (let i = 0; i < c.n; i++) {
        const P = PLANTS[PLANT_IDS[c.meta[i * 4]]];
        if (!P.col) continue;
        checked++;
        const d = S.trail(c.inst[i * 4], c.inst[i * 4 + 2]);
        assert.ok(d > 5, `${PLANT_IDS[c.meta[i * 4]]} ${d.toFixed(1)} m from the middle of a trail`);
      }
    }
    assert.ok(checked > 50);
  });

  test(`${id}: every event has a course`, () => {
    for (const e of EVENTS[id]) assert.ok(buildCourse(e, roads, trails).total > 500, e.id);
  });
}
