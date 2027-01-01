// Turns a town's street grid into road-graph nodes, street links and building blocks. Pure JS.
export const toWorld = (t, u, v) => {
  const c = Math.cos(t.rot),
    s = Math.sin(t.rot);
  return [t.x + u * c - v * s, t.z + u * s + v * c];
};
export const toTown = (t, x, z) => {
  const c = Math.cos(t.rot),
    s = Math.sin(t.rot),
    dx = x - t.x,
    dz = z - t.z;
  return [dx * c + dz * s, -dx * s + dz * c];
};
export const SIDEWALK = 2.6,
  CURB = 0.14,
  GATE_OUT = 62;

export function layoutTown(t) {
  if (t._layout) return t._layout;
  const { cols, rows } = t;
  const nc = cols.length,
    nr = rows.length;
  const cls = t.cls || (t.cobble ? 'cobble' : 'street');
  const dropped = new Set((t.drop || []).map(([i, j]) => i + '_' + j));
  const has = (i, j) => i >= 0 && j >= 0 && i < nc - 1 && j < nr - 1 && !dropped.has(i + '_' + j);
  // blocks that were joined to a bigger one, [i, j, width, height]: no streets inside
  const joined = new Map();
  for (const m of t.merge || [])
    for (let b = 0; b < m[3]; b++) for (let a = 0; a < m[2]; a++) joined.set(m[0] + a + '_' + (m[1] + b), m);
  const same = (a, b) => joined.has(a) && joined.get(a) === joined.get(b);
  const nodes = {},
    links = [],
    used = new Set();
  const nid = (i, j) => `${t.id}.${i}_${j}`;
  const add = (i, j, i2, j2) => {
    links.push([nid(i, j), nid(i2, j2), cls, null]);
    used.add(i + '_' + j);
    used.add(i2 + '_' + j2);
  };
  for (let j = 0; j < nr; j++)
    for (let i = 0; i < nc; i++) {
      if (i < nc - 1 && (has(i, j) || has(i, j - 1)) && !same(i + '_' + j, i + '_' + (j - 1))) add(i, j, i + 1, j);
      if (j < nr - 1 && (has(i, j) || has(i - 1, j)) && !same(i + '_' + j, i - 1 + '_' + j)) add(i, j, i, j + 1);
    }
  const gates = {};
  for (const [g, [axis, k, at]] of Object.entries(t.gates)) {
    let i,
      j,
      du = 0,
      dv = 0;
    if (axis === 'row') {
      j = k;
      i = at;
      dv = k === 0 ? -1 : 1;
    } else {
      i = k;
      j = at;
      du = k === 0 ? -1 : 1;
    }
    const [x, z] = toWorld(t, cols[i] + du * GATE_OUT, rows[j] + dv * GATE_OUT);
    const c = Math.cos(t.rot),
      s = Math.sin(t.rot);
    gates[g] = { id: `${t.id}.${g}`, x, z, h: Math.atan2(du * s + dv * c, du * c - dv * s) };
    nodes[`${t.id}.${g}`] = { x, z, h: gates[g].h, town: t.id, gate: true };
    links.push([nid(i, j), `${t.id}.${g}`, 'road', null, { straight: true }]);
    used.add(i + '_' + j);
  }
  for (const k of used) {
    const [i, j] = k.split('_').map(Number);
    const [x, z] = toWorld(t, cols[i], rows[j]);
    nodes[nid(i, j)] = { x, z, town: t.id };
  }
  const blocks = [];
  const hw = t.cls === 'dirt' ? 3.7 : t.cobble ? 4.4 : 4.6;
  for (let j = 0; j < nr - 1; j++)
    for (let i = 0; i < nc - 1; i++) {
      if (!has(i, j)) continue;
      const m = joined.get(i + '_' + j);
      if (m) {
        if (m[0] === i && m[1] === j)
          blocks.push({
            i,
            j,
            kind: 'block',
            u0: cols[i] + hw,
            u1: cols[i + m[2]] - hw,
            v0: rows[j] + hw,
            v1: rows[j + m[3]] - hw,
          });
        continue;
      }
      const kind =
        t.plaza && t.plaza[0] === i && t.plaza[1] === j
          ? 'plaza'
          : t.church && t.church[0] === i && t.church[1] === j
            ? 'church'
            : 'block';
      blocks.push({ i, j, kind, u0: cols[i] + hw, u1: cols[i + 1] - hw, v0: rows[j] + hw, v1: rows[j + 1] - hw });
    }
  return (t._layout = { nodes, links, blocks, gates });
}
