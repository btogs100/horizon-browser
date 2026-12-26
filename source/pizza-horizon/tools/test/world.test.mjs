// Builds the real worlds and checks what a driver would trip over. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/series/regions.js';
import { buildWorldData, Ground, decodeTrails } from '../../src/world/world.js';
import { Scatter, PLANTS, PLANT_IDS, CHUNK } from '../../src/world/scatter.js';
import { RoadNetwork } from '../../src/world/roads.js';
import { buildCourse } from '../../src/game/courses.js';
import timberEvents from '../../src/series/timber-county/events.js';
import sampleEvents from '../../src/series/_template/events.js';

const EVENTS = { 'timber-county': timberEvents, _template: sampleEvents };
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
