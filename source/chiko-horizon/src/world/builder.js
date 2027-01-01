// Builds the world, then answers chunk and town requests as the player drives. Runs in a worker (world.worker.js); where workers are
// blocked, the engine runs it on the page itself.
import { REGIONS } from '../series/regions.js';
import { buildWorldData } from './world.js';
import { Scatter, CHUNK } from './scatter.js';
import { buildTown } from './townbuild.js';

export function createBuilder(post) {
  let data, scatter, region;
  const towns = new Map();
  const town = (id) => {
    if (!towns.has(id))
      towns.set(
        id,
        buildTown(
          region.towns.find((t) => t.id === id),
          region,
        ),
      );
    return towns.get(id);
  };
  return (m) => {
    if (m.t === 'init') {
      const entry = REGIONS[m.entry];
      region = entry.region;
      data = buildWorldData(region, entry.baked, (p) => post({ t: 'progress', p }));
      scatter = new Scatter(region, entry.baked, data);
      const { n, cell, origin, H, nrm, splatN, splatA, splatB, surf, snowMap, fields, rivers, lakes, outer, pads } = data;
      const out = {
        n,
        cell,
        origin,
        H: H.slice(),
        nrm,
        splatN,
        splatA,
        splatB,
        surf: surf.slice(),
        snowMap,
        fields: fields.slice(),
        rivers,
        lakes,
        outer,
        pads,
      };
      data.nrm = data.splatA = data.splatB = data.snowMap = null;
      post({ t: 'ready', data: out }, [
        out.H.buffer,
        nrm.buffer,
        splatA.buffer,
        splatB.buffer,
        out.surf.buffer,
        snowMap.buffer,
        out.fields.buffer,
      ]);
    } else if (m.t === 'town') {
      const o = town(m.id);
      post({ t: 'town', o }, o.buffers);
      towns.set(m.id, { spots: o.spots }); // the geometry has moved to the main thread; the planted trees are still needed
    } else if (m.t === 'chunk') {
      const x = (m.cx + 0.5) * CHUNK - region.size / 2,
        z = (m.cz + 0.5) * CHUNK - region.size / 2;
      const extra = [];
      for (const t of region.towns || []) if (Math.hypot(t.x - x, t.z - z) < 760) extra.push(...town(t.id).spots.trees);
      const c = scatter.chunk(m.cx, m.cz, extra);
      post({ t: 'chunk', key: m.key, c }, c.buffers);
    }
  };
}
