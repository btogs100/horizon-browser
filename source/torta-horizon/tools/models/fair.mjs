// Everything on the festival ground -> fair.glb. The front of a model looks at +z, meters.
// Usage: node tools/models/fair.mjs <entry-folder> [ids or -] [out.glb]
import path from 'node:path';
import fs from 'node:fs';
import { P } from './shapes.mjs';
import { LOOK } from './fair-look.mjs';
import './fair-common.mjs';
import './fair-own.mjs';
import { bakeAO, simplifyMesh, writer } from './build.mjs';
const entry = process.argv[2] || LOOK.entry,
  src = path.resolve(import.meta.dirname, '../../src/series', entry);

const W = writer();
/** Lamps, screens and tintable parts carry a negative number: squeeze it into 0..1 so that it packs well. The shader undoes this. */
const pack = (m) => {
  const o = Object.assign(Object.create(Object.getPrototypeOf(m)), m, { u: m.u.slice() });
  for (let k = 1; k < o.u.length; k += 2) o.u[k] = (o.u[k] + 1) / 2;
  return o;
};
const only = process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : null;
let total = 0;
for (const [id, { m, o }] of Object.entries(P)) {
  if ((only && !only.includes(id)) || LOOK.skip?.includes(id)) continue;
  let span = 0;
  for (let k = 0; k < m.count * 3; k++) span = Math.max(span, Math.abs(m.p[k]));
  const big = span > 7;
  // models that hang in the air get no contact shadow from the ground
  bakeAO([m], [], { rays: big ? 24 : 28, dist: span > 18 ? 6 : big ? 4 : 1.2, floor: !(o.air ?? LOOK.air.test(id)) });
  const T = m.i.length / 3,
    cap = o.max || 14000,
    g0 = T > cap ? simplifyMesh(m, cap / T, 0.002) : m,
    T0 = g0.i.length / 3;
  W.put(`${id}_0`, pack(g0), 'prop');
  // three levels: near, middle, and a handful of triangles for the far side of the festival
  const mid = Math.max(60, Math.min(o.mid || (big ? 2200 : 420), T0 * 0.4)),
    low = Math.max(24, Math.min(o.low || (big ? 420 : 70), T0 * 0.12)),
    // some things are better drawn anew than taken apart
    g1 = o.mesh1 || (T0 > 260 ? simplifyMesh(m, mid / T, o.err1 || 0.035) : g0),
    g2 = o.mesh2 || (T0 > 160 ? simplifyMesh(m, low / T, o.err2 || 0.12) : g1);
  for (const g of [o.mesh1, o.mesh2]) if (g) bakeAO([g], [], { rays: 20, dist: 1.2 });
  W.put(`${id}_1`, pack(g1), 'prop');
  W.put(`${id}_2`, pack(g2.i.length ? g2 : g1), 'prop');
  total += T0;
  console.log(
    id.padEnd(13),
    String(T).padStart(6),
    String(T0).padStart(6),
    String(g1.i.length / 3).padStart(5),
    String(g2.i.length / 3).padStart(5),
    span.toFixed(1),
  );
}
fs.mkdirSync(path.join(src, 'assets'), { recursive: true });
const size = await W.save(process.argv[4] || path.join(src, 'assets/fair.glb'));
console.log(`fair.glb ${(size / 1024).toFixed(0)} KB, ${total} triangles close up`);
