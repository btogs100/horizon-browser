// Dumps the 8 m heightmap of an entry for a quick look: node tools/preview/terrain.mjs <entry> <out.bin>
import path from 'node:path';
import fs from 'node:fs';
import { Terrain, buildMacro } from '../../src/world/terrain.js';
const dir = path.resolve(import.meta.dirname, '../../src/series', process.argv[2]);
const region = (await import(path.join(dir, 'region.js'))).default;
const T = new Terrain(region);
const t0 = Date.now();
const G = buildMacro(region, T);
fs.writeFileSync(process.argv[3], Buffer.from(G.h.buffer));
fs.writeFileSync(process.argv[3] + '.bw', Buffer.from(G.bw.buffer));
let lo = 1e9,
  hi = -1e9;
for (const v of G.h) {
  lo = Math.min(lo, v);
  hi = Math.max(hi, v);
}
console.log(
  JSON.stringify({
    n: G.n,
    lo,
    hi,
    ms: Date.now() - t0,
    lakes: G.lakes,
    towns: region.towns.map((t) => [t.id, t.padY]),
    rivers: G.rivers.map((r) => [r.id, r.pts[0][1], r.pts[r.pts.length >> 1][1], r.pts.at(-1)[1]]),
  }),
);
