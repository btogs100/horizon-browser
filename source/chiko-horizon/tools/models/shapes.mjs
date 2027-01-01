// Building blocks for the props: painted parts, tintable parts, lamps, signs, corrugated iron, little people and fried food.
import { Mesh, box, cyl, lathe, sphere, tube, extrude, xf, lerp, circle, spline } from './kit.mjs';
import { rng } from '../../src/core/math.js';

export { Mesh, box, cyl, lathe, sphere, tube, extrude, xf, lerp, circle, spline };
export const PI = Math.PI,
  HP = PI / 2,
  TAU = PI * 2;
export const C = {
  white: '#f7f4ec',
  cream: '#f4e7c6',
  ink: '#2b2a30',
  iron: '#26242a',
  steel: '#c0c6ca',
  zinc: '#a9b3b6',
  rust: '#8f4d2e',
  red: '#c7352a',
  sauce: '#b8281c',
  brick: '#a5553a',
  earth: '#b4552f',
  sand: '#dcc79a',
  gold: '#e8a62c',
  batter: '#cf8b38',
  crust: '#a3632a',
  dark: '#4b3527',
  wood: '#8a6240',
  pale: '#c6a576',
  grey: '#8d8f90',
  gum: '#5f8060',
  leaf: '#4f7a3a',
  bottle: '#2d5a45',
  mint: '#a9d3bd',
  aqua: '#3fa7a5',
  sky: '#7fb9d6',
  blue: '#2f6fae',
  navy: '#26406b',
  galah: '#e78fa8',
  pink: '#d9537c',
  plum: '#6d4a86',
  orange: '#e8702a',
  mustard: '#d9a21b',
  yellow: '#f3c931',
  skin: '#c98d66',
  skin2: '#8a5637',
  skin3: '#e0ac86',
  lamp: '#ffd08a',
  warm: '#ffb45c',
  cool: '#a9d8ff',
};
export const P = {};
/**
 * Defines a model. A(mesh, color, transform, rough, metal) adds a painted part. T(...) adds a part that takes the tint of the single
 * object, G(...) a lamp, K(...) a lamp of a running light, S(...) a screen with moving pictures.
 */
export const put = (id, fn, o = {}) => {
  const m = new Mesh(),
    R = rng(id);
  const part = (rough, metal) => (g, col, t) => m.add(g.paint(col, rough, metal), t ? xf(t) : null);
  const A = (g, col, t, rough = 0.8, metal = 0) => m.add(g.paint(col, rough, metal), t ? xf(t) : null);
  const H = { A, T: part(0.85, -0.2), G: part(0, -1), K: part(0, -0.8), S: part(0, -0.6), m, R };
  fn(H, A, H.T, H.G);
  P[id] = { m, o };
};
export const B = (w, h, d, b = 0) => box(w, h, d, b);
export const post = (a, b, r, seg = 6) => tube([a, b], r, seg);
/** n things in a circle: fn(angle, x, z, i). */
export const ring = (n, r, fn, a0 = 0) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU;
    fn(a, Math.sin(a) * r, Math.cos(a) * r, i);
  }
};
export const every = (n, fn) => {
  for (let i = 0; i < n; i++) fn(i, n > 1 ? i / (n - 1) : 0.5);
};
/** Body of revolution standing on the ground: profile = [[radius, height], ...] from bottom to top on the outside. */
export const rev = (profile, seg = 20, deg = 35, arc = TAU, a0 = 0) =>
  new Mesh().add(
    lathe(
      profile.map(([r, y]) => [y, Math.max(1e-4, r)]),
      seg,
      deg,
      arc,
      a0,
    ),
    xf({ r: [0, 0, HP] }),
  );
export const dome = (r, seg = 16, rings = 6, k = 1) =>
  new Mesh().add(sphere(r, seg, rings, HP, PI), xf({ r: [0, 0, HP], s: [1, 1, 1] })) && scaleY(sphereUp(r, seg, rings), k);
function sphereUp(r, seg, rings) {
  return new Mesh().add(sphere(r, seg, rings, HP, PI), xf({ r: [0, 0, HP] }));
}
export function scaleY(m, k) {
  return k === 1 ? m : new Mesh().add(m, xf({ s: [1, k, 1] }));
}
/** A light bulb with eight faces. */
export const bulb = (r = 0.1) => {
  const m = new Mesh(),
    v = [
      [r, 0, 0],
      [-r, 0, 0],
      [0, r, 0],
      [0, -r, 0],
      [0, 0, r],
      [0, 0, -r],
    ].map((p) => m.vert(p, [p[0] / r, p[1] / r, p[2] / r]));
  for (const [a, b, c] of [
    [0, 2, 4],
    [4, 2, 1],
    [1, 2, 5],
    [5, 2, 0],
    [4, 3, 0],
    [1, 3, 4],
    [5, 3, 1],
    [0, 3, 5],
  ])
    m.tri(v[a], v[b], v[c]);
  return m;
};
/** Bulbs along a path, colors in turn. L = H.G for steady lamps or H.K for running ones. */
export const lights = (L, path, step, r = 0.1, cols = [C.lamp], closed = false) => {
  let left = 0,
    k = 0;
  const N = closed ? path.length : path.length - 1;
  for (let i = 0; i < N; i++) {
    const a = path[i],
      b = path[(i + 1) % path.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (; left < l; left += step) {
      const t = left / l;
      L(bulb(r), cols[k++ % cols.length], { t: [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] });
    }
    left -= l;
  }
};
/** Two-sided flat polygon in space, corners in order. */
export const sheet = (pts, n = null) => {
  const m = new Mesh(),
    a = pts[0],
    b = pts[1],
    c = pts[2],
    u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let q = n || [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const l = Math.hypot(...q) || 1;
  q = q.map((x) => x / l);
  const f = pts.map((p) => m.vert(p, q)),
    g = pts.map((p) => m.vert(p, [-q[0], -q[1], -q[2]]));
  for (let i = 1; i < pts.length - 1; i++) {
    m.tri(f[0], f[i], f[i + 1]);
    m.tri(g[0], g[i + 1], g[i]);
  }
  return m;
};
/** Corrugated iron: w along x, l along z, n waves. Two-sided. */
export const iron = (w, l, n = 8, h = 0.05) => {
  const m = new Mesh(),
    N = n * 2,
    row = [[], []];
  for (let i = 0; i <= N; i++) {
    const x = (i / N - 0.5) * w,
      y = i % 2 ? h / 2 : -h / 2;
    for (const [k, z] of [
      [0, -l / 2],
      [1, l / 2],
    ])
      row[k].push([x, y, z]);
  }
  const e = w / N,
    q = Math.hypot(e, h);
  for (let i = 0; i < N; i++) {
    const s = i % 2 ? 1 : -1,
      nn = [(s * h) / q, e / q, 0],
      a = row[0][i],
      b = row[0][i + 1],
      c = row[1][i + 1],
      d = row[1][i];
    const f = [a, b, c, d].map((p) => m.vert(p, nn)),
      g = [a, b, c, d].map((p) => m.vert(p, [-nn[0], -nn[1], 0]));
    m.tri(f[0], f[2], f[1]);
    m.tri(f[0], f[3], f[2]);
    m.tri(g[0], g[1], g[2]);
    m.tri(g[0], g[2], g[3]);
  }
  return m;
};
/** Gable roof of corrugated iron, ridge along x: width w, depth d, wall height y, rise. */
export const ironRoof = (A, w, d, y, rise, col, t = [0, 0, 0], over = 0.5, n = null, ry = 0) => {
  const a = Math.atan2(rise, d / 2),
    l = Math.hypot(d / 2, rise) + over,
    m = new Mesh();
  for (const s of [1, -1])
    m.add(
      iron(w + over * 2, l, n ?? Math.max(4, Math.round(w * 1.1)), 0.09),
      xf({ t: [0, y + rise / 2 - (over / 2) * Math.sin(a), s * (d / 4 + (over / 2) * Math.cos(a))], r: [s * a, 0, 0] }),
    );
  m.add(cyl(0.12, w + over * 2, 6, 0.12, 'x'), xf({ t: [0, y + rise + 0.02, 0] }));
  A(m, col, { t, r: [0, ry, 0] }, 0.5, 0.3);
};
/** Lattice mast or girder from a to b, `w` wide, with zigzag bracing. */
export const truss = (A, a, b, w, col, { n = null, r = 0.05, sides = 4 } = {}) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    L = Math.hypot(...d),
    t = d.map((q) => q / L),
    up = Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0],
    s = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]],
    sl = Math.hypot(...s),
    S = s.map((q) => q / sl),
    V = [t[1] * S[2] - t[2] * S[1], t[2] * S[0] - t[0] * S[2], t[0] * S[1] - t[1] * S[0]],
    N = n || Math.max(2, Math.round(L / (w * 1.3))),
    at = (f, i) => {
      const q = (i / sides) * TAU + PI / sides,
        k = (w / 2) * (sides === 4 ? 1.414 : 1);
      return [0, 1, 2].map((e) => a[e] + d[e] * f + (S[e] * Math.cos(q) + V[e] * Math.sin(q)) * k);
    };
  const m = new Mesh();
  for (let i = 0; i < sides; i++) {
    m.add(tube([at(0, i), at(1, i)], r, 4), null);
    m.add(
      tube(
        Array.from({ length: N + 1 }, (_, k) => at(k / N, k % 2 ? i + 1 : i)),
        r * 0.6,
        3,
      ),
      null,
    );
  }
  A(m, col, null, 0.45, 0.5);
};
/** A striped cloth roof: rows = [[z, y], ...] from back to front. The odd stripes go to A2. */
export const awning = (A, A2, w, rows, c1, c2, n = 9, x0 = 0, scallop = 0) => {
  const M = [new Mesh(), new Mesh()];
  for (let i = 0; i < n; i++) {
    const x = x0 - w / 2 + ((i + 0.5) * w) / n,
      h = w / n / 2,
      o = M[i % 2];
    for (let k = 0; k < rows.length - 1; k++) {
      const [z0, y0] = rows[k],
        [z1, y1] = rows[k + 1];
      o.add(
        sheet([
          [x - h, y0, z0],
          [x - h, y1, z1],
          [x + h, y1, z1],
          [x + h, y0, z0],
        ]),
        null,
      );
    }
    if (scallop) {
      const [z, y] = rows.at(-1);
      o.add(
        sheet([
          [x - h, y, z],
          [x - h * 0.6, y - scallop, z + 0.02],
          [x + h * 0.6, y - scallop, z + 0.02],
          [x + h, y, z],
        ]),
        null,
      );
    }
  }
  A(M[0], c1, null, 0.9);
  A2(M[1], c2, null, 0.9);
};
/** Cloth parasol with n sides around the y axis. T takes the tint for every other side. */
export const parasol = (A, T, r, y, h, c1, c2, n = 8, t = [0, 0, 0], drop = 0.18) => {
  const M = [new Mesh(), new Mesh()],
    p = (i, k, q) => [t[0] + Math.sin((i / n) * TAU) * r * k, t[1] + q, t[2] + Math.cos((i / n) * TAU) * r * k];
  for (let i = 0; i < n; i++) {
    const o = M[i % 2];
    o.add(sheet([p(0, 0, y + h), p(i, 1, y), p(i + 1, 1, y)]), null);
    o.add(sheet([p(i, 1, y), p(i, 1.01, y - drop), p(i + 1, 1.01, y - drop), p(i + 1, 1, y)]), null);
  }
  A(M[0], c1, null, 0.9);
  T(M[1], c2, null, 0.9);
};
const FONT = {
  A: '01110100011000111111100011000110001',
  B: '11110100011000111110100011000111110',
  C: '01111100001000010000100001000001111',
  D: '11110100011000110001100011000111110',
  E: '11111100001000011110100001000011111',
  F: '11111100001000011110100001000010000',
  G: '01111100001000010011100011000101111',
  H: '10001100011000111111100011000110001',
  I: '11111001000010000100001000010011111',
  J: '00111000100001000010000101001001100',
  K: '10001100101010011000101001001010001',
  L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001',
  N: '10001110011010110011100011000110001',
  O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000',
  Q: '01110100011000110001101011001001101',
  R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110',
  T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100',
  W: '10001100011000110101101011101110001',
  X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100',
  Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110',
  1: '00100011000010000100001000010001110',
  2: '01110100010000100110010001000011111',
  3: '11110000010000101110000010000111110',
  4: '00010001100101010010111110001000010',
  5: '11111100001111000001000011000101110',
  6: '01110100001000011110100011000101110',
  7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010000101110',
  '!': '00100001000010000100001000000000100',
  '&': '01100100101010001000101011001001101',
  "'": '00100001000100000000000000000000000',
  '.': '00000000000000000000000000011000110',
  '-': '00000000000000011111000000000000000',
  ' ': '00000000000000000000000000000000000',
};
/** Block letters `h` meters high, centered on t, standing out by `d`. L = A for paint, H.G or H.K for lamps. */
export const letters = (L, text, h, col, t = [0, 0, 0], d = 0.05, r = [0, 0, 0]) => {
  const p = h / 7,
    W = (text.length * 6 - 1) * p,
    m = new Mesh();
  [...text].forEach((ch, k) => {
    const f = FONT[ch] || FONT[' '];
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5;) {
        if (f[j * 5 + i] !== '1') {
          i++;
          continue;
        }
        let e = i;
        while (e < 5 && f[j * 5 + e] === '1') e++;
        m.add(box((e - i) * p, p * 1.02, d), xf({ t: [-W / 2 + (k * 6 + (i + e) / 2) * p, h / 2 - (j + 0.5) * p, 0] }));
        i = e;
      }
  });
  L(m, col, { t, r }, 0.6);
};
/** The width of a line of block letters. */
export const textW = (text, h) => ((text.length * 6 - 1) * h) / 7;
/** Gable house body: walls plus two roof planes. Ridge runs along z. */
export const gable = (A, w, h, d, rise, wall, roof, t = [0, 0, 0], over = 0.5, ry = 0) => {
  const c = Math.cos(ry),
    s = Math.sin(ry);
  const at = (x, y, z) => [t[0] + x * c + z * s, t[1] + y, t[2] - x * s + z * c];
  A(
    extrude(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2, h],
        [0, h + rise],
        [-w / 2, h],
      ],
      -d / 2,
      d / 2,
    ),
    wall,
    { t: at(0, 0, 0), r: [0, ry, 0] },
  );
  const a = Math.atan2(rise, w / 2),
    l = Math.hypot(w / 2, rise) + over;
  for (const k of [1, -1]) {
    const cx = k * (w / 4 + (over / 2) * Math.cos(a)),
      cy = h + rise / 2 - (over / 2) * Math.sin(a) + 0.08;
    const g = new Mesh();
    g.add(box(l, 0.14, d + over * 2), xf({ r: [0, 0, -k * a] }));
    A(g, roof, { t: at(cx, cy, 0), r: [0, ry, 0] }, 0.5, 0.25);
  }
};
const SHIRTS = ['#d9537c', '#2f6fae', '#e8a62c', '#4f7a3a', '#c7352a', '#f3c931', '#6d4a86', '#3fa7a5', '#e8702a', '#f7f4ec'];
const SKINS = [C.skin, C.skin2, C.skin3, '#6b412b'];
const HAIR = ['#2a1c14', '#5a3a22', '#8d5a2c', '#c79a4c', '#1b1512', '#6e2a1c'];
let who = 0;
/** A small person made of about ninety triangles. pose: 'sit', 'up' (sitting, arms in the air), 'stand', 'wave', 'play'. */
export const person = (A, t, yaw = 0, pose = 'sit', o = {}) => {
  const k = who++,
    shirt = o.shirt || SHIRTS[k % SHIRTS.length],
    skin = o.skin || SKINS[(k * 7) % SKINS.length],
    hair = o.hair || HAIR[(k * 5) % HAIR.length],
    s = o.s || 1;
  const X = xf({ t, r: [0, yaw, 0], s }),
    add = (g, col, q) => {
      const m = new Mesh();
      m.add(g, q ? xf(q) : null);
      const w = new Mesh();
      w.add(m.paint(col, 0.9, 0), X);
      A(w, col, null, 0.9);
    };
  const sit = pose === 'sit' || pose === 'up',
    y = sit ? 0 : 0.86;
  add(box(0.36, 0.52, 0.22), shirt, { t: [0, y + 0.28, 0] });
  add(sphere(0.13, 6, 4), skin, { t: [0, y + 0.7, 0.01], s: [0.92, 1.12, 1] });
  add(sphere(0.152, 7, 3, 1.5, PI), hair, { t: [0, y + 0.71, -0.03], r: [-0.5, 0, HP] });
  if (sit) add(box(0.34, 0.16, 0.5), '#2b3550', { t: [0, 0.06, 0.24] });
  else for (const q of [1, -1]) add(box(0.14, 0.86, 0.16), '#2b3550', { t: [q * 0.1, 0.43, 0] });
  const arm = (q, a, b) => {
    add(tube([[q * 0.2, y + 0.48, 0], a, b], [0.06, 0.05, 0.045], 4), skin);
  };
  for (const q of [1, -1])
    if (pose === 'up' || (pose === 'wave' && q > 0))
      arm(q, [q * 0.32, y + 0.74, 0.04], [q * (0.28 + (k % 3) * 0.05), y + 1.06, 0.1]);
    else if (pose === 'play') arm(q, [q * 0.3, y + 0.26, 0.14], [q * 0.1 - 0.05, y + 0.22 + q * 0.08, 0.32]);
    else arm(q, [q * 0.27, y + 0.24, 0.05], [q * 0.17, y + 0.12, 0.26]);
};
/**
 * The deep-fried roll: length l, radius r, along x, middle at t. `bite`: how much is missing at the +x end, with the filling on view.
 */
export const roll = (A, l, r, t = [0, 0, 0], rot = [0, 0, 0], { bite = 1, seg = 18, spots = 26, seed = 'roll' } = {}) => {
  const R = rng(seed),
    X = xf({ t, r: rot }),
    add = (g, col, q, rough = 0.62) => {
      const m = new Mesh();
      m.add(g, q ? xf(q) : null);
      const w = new Mesh();
      w.add(m, X);
      A(w, col, null, rough);
    };
  // a thick tube of dough with square ends, never perfectly straight
  const n = 14,
    pr = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * l;
    pr.push([x, r * (1 + 0.035 * Math.sin(i * 1.9 + 1) + (i === 0 || i === n ? -0.1 : 0))]);
  }
  pr.unshift([-l / 2 - r * 0.06, r * 0.5], [-l / 2 - r * 0.03, r * 0.78]);
  pr[0] = [-l / 2 - r * 0.05, 1e-3];
  if (!bite) pr.push([l / 2 + r * 0.03, r * 0.78], [l / 2 + r * 0.05, 1e-3]);
  add(lathe(pr, seg, 50), C.batter);
  // blisters and dark patches of crisp batter
  for (let i = 0; i < spots; i++) {
    const a = R() * TAU,
      x = R.range(-0.46, 0.46) * l,
      s = r * R.range(0.1, 0.24);
    add(
      sphere(s, 7, 4),
      i % 3 ? C.crust : '#e0a24a',
      { t: [x, Math.sin(a) * r * 0.985, Math.cos(a) * r * 0.985], r: [-a + HP, 0, 0], s: [R.range(1, 2.2), 0.24, 1] },
      0.5,
    );
  }
  if (bite) {
    // the open end: pale dough, then cabbage, carrot, barley and something brown
    const e = l / 2 - r * 0.02;
    add(cyl(r * 0.9, r * 0.1, seg, r * 0.86, 'x'), '#ecd3a0', { t: [e, 0, 0] });
    add(cyl(r * 0.72, r * 0.14, seg, r * 0.64, 'x'), '#a98452', { t: [e + r * 0.02, 0, 0] });
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4,
        q = Math.sqrt((i + 0.4) / 30) * r * 0.66,
        s = r * R.range(0.08, 0.15);
      add(
        i % 4 === 0 ? box(s * 1.7, s * 1.5, s * 1.5) : sphere(s, 6, 4),
        ['#e07a28', '#9fbf5a', '#c7d98a', '#f0e2b8', '#7f9f45', '#7a4a2c'][i % 6],
        { t: [e + r * 0.1 + R() * r * 0.08, Math.sin(a) * q, Math.cos(a) * q], r: [a, a * 2, 0], s: [1, 1, R.range(1, 1.7)] },
      );
    }
  }
};
/** Flat paper bag with a zigzag top, standing on the ground, open at the top: w by d, h high, striped. */
export const paperBag = (A, w, d, h, t = [0, 0, 0], c1 = C.white, c2 = C.red, n = 7, flare = 1.12) => {
  const M = [new Mesh(), new Mesh()];
  const side = (ax, az, bx, bz, k) => {
    for (let i = 0; i < k; i++) {
      const f0 = i / k,
        f1 = (i + 1) / k,
        fm = (f0 + f1) / 2,
        P0 = (f, y) => {
          const q = y > 0 ? flare : 1;
          return [t[0] + lerp(ax, bx, f) * q, t[1] + y, t[2] + lerp(az, bz, f) * q];
        };
      M[i % 2].add(sheet([P0(f0, 0), P0(f1, 0), P0(f1, h), P0(fm, h * 1.05), P0(f0, h)]), null);
    }
  };
  const x = w / 2,
    z = d / 2,
    k = Math.max(3, Math.round((n * d) / w) | 1);
  side(-x, z, x, z, n);
  side(x, -z, -x, -z, n);
  side(x, z, x, -z, k);
  side(-x, -z, -x, z, k);
  A(M[0], c1, null, 0.95);
  A(M[1], c2, null, 0.95);
};
/** Wheel with a tire, axle along x. */
export const wheel = (A, r, w, t, hub = C.steel, seg = 14) => {
  A(cyl(r, w, seg, r, 'x'), '#1c1b1d', { t }, 0.95);
  A(cyl(r * 0.58, w * 1.06, Math.max(8, seg - 4), r * 0.58, 'x'), hub, { t }, 0.4, 0.5);
};
/** Rounded slab lying in x-z, corners rounded by r: handy for counters and floors. */
export const plate = (w, d, h, r = 0.2, n = 3) => {
  const o = [],
    x = w / 2,
    z = d / 2;
  for (const [sx, sz, a] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (let i = 0; i <= n; i++) {
      const q = ((a + i / n) * PI) / 2;
      o.push([sx * (x - r) + Math.cos(q) * r, sz * (z - r) + Math.sin(q) * r]);
    }
  return new Mesh().add(extrude(o, -h / 2, h / 2), xf({ r: [HP, 0, 0] }));
};
