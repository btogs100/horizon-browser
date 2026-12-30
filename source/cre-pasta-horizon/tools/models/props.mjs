// Landmarks, stands, festival gear and roadside things of the Noodle Line -> props.glb.
// Usage: node tools/models/props.mjs <entry-folder> [ids] [out]. Meters; the front of a prop looks at +z.
import path from 'node:path';
import fs from 'node:fs';
import { Mesh, box, cyl, lathe, sphere, tube, extrude, xf, lerp, circle, spline } from './kit.mjs';
import { bakeAO, simplifyMesh, writer } from './build.mjs';
import { rng } from '../../src/core/math.js';
const entry = process.argv[2] || 'noodle-line';
const src = path.resolve(import.meta.dirname, '../../src/series', entry);
const P = {};
/** Defines a model. A(mesh, color, transform, rough, metal) adds a part, glow(...) one that shines at night. */
const put = (id, fn, o = {}) => {
  const m = new Mesh();
  const R = rng(id);
  const A = (g, col, t, rough = 0.8, metal = 0) => m.add(g.paint(col, rough, metal), t ? xf(t) : null);
  const glow = (g, col, t) => {
    g.paint(col, 0, -1);
    m.add(g, t ? xf(t) : null);
  };
  fn(A, glow, m, R);
  P[id] = { m, o };
};
const B = (w, h, d, b = 0) => box(w, h, d, b);
const PI = Math.PI,
  HP = PI / 2,
  TAU = PI * 2;
const C = {
  blue: '#2a4fa3',
  navy: '#27407e',
  sky: '#a9c4da',
  red: '#c8352b',
  wine: '#7c2f3a',
  basil: '#2f7d4f',
  bottle: '#2e5a45',
  lemon: '#f2cf3c',
  white: '#f9f6ee',
  cream: '#f3e6c8',
  dough: '#e9c98c',
  crepe: '#e8bd74',
  brown: '#b8762f',
  noodle: '#f3d67c',
  sauce: '#c23a22',
  meat: '#7a4326',
  butter: '#f6d873',
  cheese: '#f0c75a',
  rind: '#c98f3a',
  wood: '#80593a',
  dark: '#4d3626',
  pale: '#c2a072',
  iron: '#26242a',
  steel: '#c3c8cc',
  copper: '#c9774a',
  stone: '#cbbf9f',
  stone2: '#b3a684',
  lime: '#e6dfcc',
  tile: '#c0653f',
  slate: '#4d5462',
  leaf: '#5b7a3a',
  lamp: '#ffd08a',
};
const post = (a, b, r, seg = 7) => tube([a, b], r, seg);
/** n things in a circle: fn(angle, x, z, i). */
const ring = (n, r, fn, a0 = 0) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU;
    fn(a, Math.sin(a) * r, Math.cos(a) * r, i);
  }
};
/** Flat gingham cloth in x-z, `w` by `d`, with squares of about `s`. The checks are painted, not printed. */
const gingham = (A, w, d, col, t = [0, 0, 0], s = 0.24, hang = 0, r = [0, 0, 0]) => {
  const nx = Math.max(2, Math.round(w / s)),
    nz = Math.max(2, Math.round(d / s)),
    base = [new Mesh(), new Mesh(), new Mesh()];
  const cell = (a, b, c, e, k, n) => {
    const m = base[k],
      q = [a, b, c, e].map((p) => m.vert(p, n));
    m.quad(q[0], q[3], q[2], q[1]);
    m.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  const X = (i) => (i / nx - 0.5) * w,
    Z = (j) => (j / nz - 0.5) * d;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      cell([X(i), 0, Z(j)], [X(i + 1), 0, Z(j)], [X(i + 1), 0, Z(j + 1)], [X(i), 0, Z(j + 1)], (i % 2) + (j % 2), [0, 1, 0]);
  if (hang) {
    const n = Math.max(1, Math.round(hang / s));
    for (let k = 0; k < n; k++) {
      const y0 = -(k / n) * hang,
        y1 = -((k + 1) / n) * hang;
      for (let i = 0; i < nx; i++)
        for (const sd of [1, -1])
          cell(
            [X(i), y0, (sd * d) / 2],
            [X(i + 1), y0, (sd * d) / 2],
            [X(i + 1), y1, (sd * d) / 2 + sd * 0.02],
            [X(i), y1, (sd * d) / 2 + sd * 0.02],
            (i % 2) + (k % 2),
            [0, 0.3, sd],
          );
      for (let j = 0; j < nz; j++)
        for (const sd of [1, -1])
          cell(
            [(sd * w) / 2, y0, Z(j)],
            [(sd * w) / 2, y0, Z(j + 1)],
            [(sd * w) / 2 + sd * 0.02, y1, Z(j + 1)],
            [(sd * w) / 2 + sd * 0.02, y1, Z(j)],
            (j % 2) + (k % 2),
            [sd, 0.3, 0],
          );
    }
  }
  const mid = { [C.blue]: '#9db0d6', [C.red]: '#e6a19b', [C.basil]: '#9cc4a8' }[col] || '#d8cdbd';
  [C.white, mid, col].forEach((c, k) => base[k].i.length && A(base[k], c, { t, r }, 0.95));
};
/** A striped cloth roof: rows = [[z, y], ...] from back to front. */
const awning = (A, w, rows, c1, c2, n = 9, x0 = 0) => {
  for (let i = 0; i < n; i++) {
    const x = x0 - w / 2 + ((i + 0.5) * w) / n,
      h = w / n / 2,
      o = new Mesh(),
      q = rows.map(([z, y]) => [o.vert([x - h, y, z], [0, 1, 0]), o.vert([x + h, y, z], [0, 1, 0])]);
    for (let k = 0; k < rows.length - 1; k++) {
      o.quad(q[k][0], q[k + 1][0], q[k + 1][1], q[k][1]);
      o.i.push(q[k][0], q[k + 1][1], q[k + 1][0], q[k][0], q[k][1], q[k + 1][1]);
    }
    A(o.smooth(50), i % 2 ? c1 : c2, null, 0.9);
  }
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
  L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001',
  N: '10001110011010110011100011000110001',
  O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000',
  R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110',
  T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100',
  ' ': '00000000000000000000000000000000000',
};
/** Block letters `h` meters high, centered on t, standing out by `d`. */
const letters = (A, text, h, col, t = [0, 0, 0], d = 0.05, r = [0, 0, 0], light = null) => {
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
  light ? light(m, col, { t, r }) : A(m, col, { t, r }, 0.6);
};
/** A crepe: thin, wavy at the edge, with brown lace. */
const crepe = (A, r, t = [0, 0, 0], R0 = [0, 0, 0], spots = 9) => {
  const m = new Mesh(),
    n = 28,
    c = m.vert([0, 0.03, 0], [0, 1, 0]),
    e = [],
    d = m.vert([0, -0.03, 0], [0, -1, 0]);
  ring(n, 1, (a, x, z, i) => {
    const q = r * (1 + 0.03 * Math.sin(i * 2.7)),
      y = 0.02 * r * Math.sin(i * 1.9);
    e.push([m.vert([x * q, y + 0.03, z * q], [0, 1, 0]), m.vert([x * q, y - 0.03, z * q], [0, -1, 0])]);
  });
  for (let i = 0; i < n; i++) {
    const a = e[i],
      b = e[(i + 1) % n];
    m.tri(c, a[0], b[0]);
    m.tri(d, b[1], a[1]);
    m.quad(a[1], b[1], b[0], a[0]);
  }
  A(m.smooth(30), C.crepe, { t, r: R0 });
  const q = new Mesh();
  for (let i = 0; i < spots; i++) {
    const a = i * 2.4,
      l = Math.sqrt((i + 0.5) / spots) * r * 0.82;
    q.add(
      cyl(r * (0.07 + (i % 3) * 0.03), 0.075 + 0.01 * (i % 2), 9),
      xf({ t: [Math.sin(a) * l, 0.01, Math.cos(a) * l], s: [1, 1, 0.7] }),
    );
  }
  A(q, C.brown, { t, r: R0 });
};
/** Spaghetti wound around the y axis from y0 to y1. */
const twirl = (A, r0, r1, y0, y1, turns, th, t = [0, 0, 0], loose = 3, col = C.noodle) => {
  for (let k = 0; k < loose; k++) {
    const pts = [],
      n = Math.round(turns * 16);
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        a = f * turns * TAU + (k * TAU) / loose,
        r = lerp(r0, r1, f) * (1 + 0.1 * Math.sin(a * 2.3 + k * 2));
      pts.push([Math.sin(a) * r, lerp(y0, y1, f) + 0.12 * (y1 - y0) * Math.sin(a * 1.7 + k), Math.cos(a) * r]);
    }
    A(tube(pts, th, 6), k % 2 ? '#ecc968' : col, { t }, 0.55);
  }
};
/** A fork standing on its tines or handle: length l along y, tines at the bottom when `down`. */
const forkShape = (A, l, t = [0, 0, 0], r = [0, 0, 0], col = C.steel, down = true) => {
  const m = new Mesh(),
    s = down ? -1 : 1,
    w = l * 0.075,
    d = l * 0.014;
  m.add(
    tube(
      [
        [0, s * -l * 0.5, 0],
        [0, s * -l * 0.1, 0],
        [0, s * l * 0.12, 0],
      ],
      [l * 0.024, l * 0.013, l * 0.018],
      8,
    ),
    null,
  );
  m.add(sphere(l * 0.03, 10, 7), xf({ t: [0, s * -l * 0.5, 0], s: [1, 1.7, 0.5] }));
  m.add(
    tube(
      [
        [-w, s * l * 0.2, 0],
        [-w * 0.55, s * l * 0.145, 0],
        [0, s * l * 0.12, 0],
        [w * 0.55, s * l * 0.145, 0],
        [w, s * l * 0.2, 0],
      ],
      d * 1.25,
      7,
    ),
    null,
  );
  for (const x of [-w, -w / 3, w / 3, w])
    m.add(
      tube(
        [
          [x, s * l * (Math.abs(x) === w ? 0.2 : 0.14), 0],
          [x, s * l * 0.4, d],
          [x, s * l * 0.5, 0],
        ],
        [d, d * 0.85, d * 0.3],
        6,
      ),
      null,
    );
  A(m, col, { t, r }, 0.28, 0.85);
};
/** Gable house body: walls plus two roof planes. Ridge runs along z. */
const gable = (A, w, h, d, rise, wall, roof, t = [0, 0, 0], over = 0.5, ry = 0) => {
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
    g.add(box(l, 0.16, d + over * 2), xf({ r: [0, 0, -k * a] }));
    A(g, roof, { t: at(cx, cy, 0), r: [0, ry, 0] });
  }
};
/** Half-round opening as an outline: width w, springing at y0. */
const archway = (cx, w, y0, n = 12) => [
  [cx - w / 2, 0],
  ...Array.from({ length: n + 1 }, (_, i) => {
    const a = PI - (i / n) * PI;
    return [cx + (Math.cos(a) * w) / 2, y0 + (Math.sin(a) * w) / 2];
  }),
  [cx + w / 2, 0],
];
const shutters = (A, x, y, z, w, h, col, ry = 0) => {
  const c = Math.cos(ry),
    s = Math.sin(ry),
    at = (a, d) => [x + a * c + d * s, y, z - a * s + d * c];
  A(B(w, h, 0.1), '#3a4850', { t: at(0, 0.02), r: [0, ry, 0] }, 0.3);
  A(B(w + 0.24, 0.12, 0.2), C.lime, { t: [at(0, 0.06)[0], y - h / 2 - 0.06, at(0, 0.06)[2]], r: [0, ry, 0] });
  A(B(0.06, h, 0.14), C.white, { t: at(0, 0.02), r: [0, ry, 0] });
  for (const k of [1, -1]) A(B(w * 0.5, h, 0.07), col, { t: at(k * w * 0.77, 0.07), r: [0, ry, 0] });
};
const pot = (A, r, h, t, col = C.copper) => {
  A(cyl(r, h, 20, r * 1.02), col, { t: [t[0], t[1] + h / 2, t[2]] }, 0.35, 0.7);
  A(
    tube(
      circle(0, 0, r * 1.04, 22).map((p) => [p[0], 0, p[1]]),
      r * 0.05,
      6,
      true,
    ),
    col,
    { t: [t[0], t[1] + h, t[2]] },
    0.35,
    0.7,
  );
  for (const s of [1, -1])
    A(
      tube(
        [
          [s * r, h * 0.7, -r * 0.3],
          [s * r * 1.35, h * 0.76, -r * 0.2],
          [s * r * 1.35, h * 0.76, r * 0.2],
          [s * r, h * 0.7, r * 0.3],
        ],
        r * 0.06,
        6,
      ),
      C.iron,
      { t },
    );
};

// ---- stands ----------------------------------------------------------------------------------------------------
/** The French side: a blue cart with two round griddles and a crepe on the roof. */
put('crepestand', (A, glow) => {
  A(B(3.8, 0.14, 2.0, 0.03), C.wood, { t: [0, 0.56, 0] });
  for (const x of [-1.35, 1.35]) {
    A(
      tube(
        circle(0, 0, 0.42, 20).map((p) => [0, p[1], p[0]]),
        0.05,
        6,
        true,
      ),
      C.iron,
      { t: [x, 0.44, 1.12] },
    );
    for (let k = 0; k < 6; k++) A(B(0.04, 0.82, 0.05), C.lemon, { t: [x, 0.44, 1.12], r: [(k * PI) / 6, 0, 0] });
    A(cyl(0.09, 0.2, 10, 0.09, 'x'), C.lemon, { t: [x, 0.44, 1.12] });
  }
  A(B(3.8, 0.78, 1.7, 0.03), C.blue, { t: [0, 1.0, 0] });
  for (let i = 0; i < 6; i++) A(B(0.46, 0.5, 0.05), i % 2 ? C.white : '#5f7fc4', { t: [-1.5 + i * 0.6, 1.0, 0.86] });
  A(B(4.0, 0.08, 1.95, 0.02), C.pale, { t: [0, 1.43, 0.04] });
  // griddles: one with a crepe on it, one being spread
  for (const x of [-0.95, 0.35]) {
    A(cyl(0.46, 0.16, 22), C.iron, { t: [x, 1.55, 0.25] }, 0.4, 0.4);
    A(cyl(0.42, 0.03, 22), '#3a3a40', { t: [x, 1.65, 0.25] }, 0.3, 0.5);
  }
  crepe(A, 0.4, [-0.95, 1.69, 0.25]);
  A(cyl(0.3, 0.02, 18), '#f2dca0', { t: [0.33, 1.68, 0.27] });
  A(cyl(0.018, 0.34, 6, 0.018, 'x'), C.pale, { t: [0.5, 1.72, 0.3] });
  A(cyl(0.02, 0.5, 6), C.pale, { t: [0.5, 1.9, 0.3], r: [0.4, 0, 0.3] });
  for (const [x, c, h] of [
    [1.15, C.wine, 0.42],
    [1.32, C.basil, 0.46],
    [1.5, C.lemon, 0.3],
    [1.68, C.red, 0.3],
  ]) {
    A(cyl(0.065, h, 9), c, { t: [x, 1.47 + h / 2, -0.35] }, 0.3);
    A(cyl(0.03, 0.12, 7), C.cream, { t: [x, 1.5 + h, -0.35] });
  }
  for (let k = 0; k < 4; k++) crepe(A, 0.24, [1.35, 1.5 + k * 0.035, 0.45], [0, k, 0], 5);
  for (const [x, z] of [
    [-1.85, 0.85],
    [1.85, 0.85],
    [-1.85, -0.85],
    [1.85, -0.85],
  ])
    A(cyl(0.045, 1.7, 7), C.white, { t: [x, 2.3, z] });
  awning(
    A,
    4.3,
    [
      [-1.15, 2.95],
      [0.0, 3.3],
      [1.3, 2.95],
      [1.55, 2.66],
    ],
    C.blue,
    C.white,
    11,
  );
  A(B(3.0, 0.62, 0.1, 0.03), C.navy, { t: [0, 3.42, 1.0] });
  letters(A, 'CREPES', 0.42, C.white, [0, 3.42, 1.07], 0.05);
  // a crepe folded in four, strawberries on top, bigger than the cook
  const f = [],
    N = 12;
  for (let i = 0; i <= N; i++) {
    const a = PI * 0.25 + (i / N) * HP;
    f.push([Math.cos(a) * 1.75, Math.sin(a) * 1.75]);
  }
  for (let k = 0; k < 4; k++)
    A(
      extrude([[0, 0], ...f.map(([x, y]) => [x * (1 - k * 0.03), y * (1 - k * 0.03 - 0.015)])], -0.05, 0.05),
      k % 2 ? C.crepe : '#dba95c',
      {
        t: [0, 3.62, -0.34 + k * 0.11],
        r: [-0.08, 0, 0],
      },
    );
  for (const [x, y, r] of [
    [-0.42, 0.98, 0.1],
    [0.3, 1.15, 0.13],
    [0.05, 0.62, 0.09],
    [-0.12, 1.4, 0.11],
  ])
    A(cyl(r, 0.06, 9, r, 'z'), C.brown, { t: [x, 3.62 + y, 0.08] });
  for (const x of [-0.45, 0.05, 0.52]) {
    A(sphere(0.2, 10, 8), C.red, { t: [x, 5.32, 0.02], s: [1, 1.2, 1] }, 0.35);
    A(cyl(0.14, 0.05, 6, 0.02), C.leaf, { t: [x, 5.55, 0.02] });
  }
  glow(sphere(0.09, 7, 5), C.lamp, { t: [-1.2, 2.72, 0.8] });
  glow(sphere(0.09, 7, 5), C.lamp, { t: [1.2, 2.72, 0.8] });
  // the menu
  A(B(0.72, 1.1, 0.05), C.iron, { t: [-2.55, 0.62, 0.95], r: [-0.16, 0.25, 0] });
  for (let i = 0; i < 4; i++)
    A(B(0.46 - (i % 2) * 0.12, 0.03, 0.06), C.white, { t: [-2.55, 0.92 - i * 0.16, 1.0 + i * 0.026], r: [-0.16, 0.25, 0] });
});
/** The Italian side: a wooden shack with a pot on the boil and a fork through the roof. */
put('pastashack', (A, glow, m, R) => {
  A(B(4.2, 0.16, 2.9), C.dark, { t: [0, 0.08, -0.2] });
  const plank = (x, y, z, w, h, d, i) => A(B(w, h, d), ['#b0793f', '#a56f38', '#bb8549', '#9c6733'][i % 4], { t: [x, y, z] });
  for (let i = 0; i < 9; i++) plank(-1.85 + i * 0.4625, 1.45, -1.5, 0.45, 2.6, 0.1, i);
  for (const s of [1, -1])
    for (let i = 0; i < 5; i++) plank(s * 2.03, 1.45, -1.28 + i * 0.5, 0.1, 2.6, 0.48, i + (s > 0 ? 2 : 0));
  for (let i = 0; i < 9; i++) plank(-1.85 + i * 0.4625, 0.68, 1.0, 0.45, 1.05, 0.1, i + 1);
  A(B(4.5, 0.1, 0.7, 0.02), C.pale, { t: [0, 1.26, 1.12] });
  for (const s of [1, -1]) A(B(0.16, 2.8, 0.16), C.dark, { t: [s * 2.0, 1.5, 1.0] });
  // the roof: clay tiles in rows
  for (const s of [1, -1])
    for (let i = 0; i < 12; i++) {
      const x = -2.42 + i * 0.44;
      A(
        tube(
          [
            [x, 3.98, s * 0.04 - 0.2],
            [x, 2.76, s * 1.75 - 0.2],
          ],
          0.16,
          6,
        ),
        i % 3 ? C.tile : '#d27a50',
      );
    }
  A(
    tube(
      [
        [-2.6, 4.02, -0.2],
        [2.6, 4.02, -0.2],
      ],
      0.17,
      7,
    ),
    '#a9532f',
  );
  for (const s of [1, -1])
    A(
      extrude(
        [
          [-1.5, 0],
          [1.5, 0],
          [0, 1.12],
        ],
        -0.05,
        0.05,
      ),
      '#a56f38',
      { t: [s * 2.03, 2.74, -0.2], r: [0, HP, 0] },
    );
  awning(
    A,
    4.4,
    [
      [1.0, 2.72],
      [1.95, 2.3],
      [2.02, 2.05],
    ],
    C.red,
    C.white,
    11,
  );
  // a pot big enough for the whole valley, spaghetti sticking out
  pot(A, 0.52, 0.66, [-1.05, 1.32, 0.78]);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 22) * 0.36;
    A(
      tube(
        [
          [-1.05 + Math.sin(a) * r, 1.8, 0.78 + Math.cos(a) * r],
          [-1.05 + Math.sin(a) * (r + 0.16), 2.45 + (i % 3) * 0.1, 0.78 + Math.cos(a) * (r + 0.16)],
        ],
        0.018,
        4,
      ),
      C.noodle,
    );
  }
  for (let i = 0; i < 5; i++) {
    A(cyl(0.11, 0.3, 10), ['#f3d67c', '#d9853f', '#8fae5a', '#f3d67c', '#c8523a'][i], { t: [0.3 + i * 0.3, 1.47, 0.95] }, 0.25);
    A(cyl(0.09, 0.05, 9), C.wood, { t: [0.3 + i * 0.3, 1.64, 0.95] });
  }
  for (let i = 0; i < 8; i++)
    A(
      tube(
        [
          [0.2 + i * 0.2, 2.5, -0.9],
          [0.2 + i * 0.2, 1.7 + (i % 2) * 0.1, -0.88],
        ],
        0.05,
        5,
      ),
      C.noodle,
    );
  A(cyl(0.03, 2.0, 6, 0.03, 'x'), C.wood, { t: [0.9, 2.5, -0.9] });
  A(B(2.7, 0.64, 0.1, 0.03), C.basil, { t: [0, 3.12, 1.42] });
  letters(A, 'PASTA', 0.44, C.white, [0, 3.12, 1.49], 0.05);
  // the fork, with a proper mouthful on it
  forkShape(A, 4.4, [0.95, 5.0, -0.2], [0.1, 0.35, -0.22], C.steel, true);
  twirl(A, 0.62, 0.26, 3.72, 4.78, 5, 0.065, [0.62, 0, -0.14], 4);
  A(sphere(0.3, 12, 8), C.meat, { t: [0.28, 4.82, 0.2] });
  A(sphere(0.24, 12, 8), C.meat, { t: [0.98, 4.66, 0.28] });
  A(sphere(0.34, 12, 8), C.sauce, { t: [0.62, 4.86, 0.02], s: [1.2, 0.5, 1.1] }, 0.4);
  glow(sphere(0.1, 7, 5), C.lamp, { t: [-1.3, 2.42, 1.3] });
  glow(sphere(0.1, 7, 5), C.lamp, { t: [1.3, 2.42, 1.3] });
  glow(B(3.6, 1.2, 0.04), '#ffcf8a', { t: [0, 1.95, -1.42] });
  for (let i = 0; i < 9; i++)
    A(
      sphere(0.12, 9, 7),
      C.red,
      { t: [2.6 + (i % 3) * 0.24, 0.42 + Math.floor(i / 6) * 0.18, 0.95 + (Math.floor(i / 3) % 2) * 0.24] },
      0.35,
    );
  A(B(0.9, 0.34, 0.66), C.pale, { t: [2.84, 0.18, 1.06] });
});
/** A menu on an easel. Chalk crepe on the left, chalk spaghetti on the right. */
put('board', (A) => {
  for (const x of [-0.72, 0.72]) A(post([x, 0, 0.28], [x * 0.75, 2.35, -0.06], 0.055, 6), C.wood);
  A(post([0, 0, -0.75], [0, 2.25, -0.08], 0.05, 6), C.wood);
  A(B(1.95, 1.62, 0.09, 0.02), C.wood, { t: [0, 1.42, 0.09], r: [-0.13, 0, 0] });
  A(B(1.78, 1.45, 0.1), '#2b3a35', { t: [0, 1.42, 0.1], r: [-0.13, 0, 0] });
  const chalk = (pts, col = C.white, closed = false) =>
    A(
      tube(
        pts.map(([x, y]) => [x, y, 0]),
        0.022,
        5,
        closed,
      ),
      col,
      { t: [0, 1.42, 0.165], r: [-0.13, 0, 0] },
    );
  chalk(circle(-0.44, 0.1, 0.3, 18), C.white, true);
  chalk([
    [-0.44, 0.1],
    [-0.2, 0.28],
  ]);
  chalk([
    [-0.44, 0.1],
    [-0.14, 0.04],
  ]);
  for (let k = 0; k < 3; k++) chalk(circle(0.44, 0.06 + k * 0.1, 0.27 - k * 0.07, 16, 0.09), k % 2 ? C.lemon : C.white, true);
  chalk(
    [
      [0.44, 0.24],
      [0.62, 0.62],
    ],
    C.sky,
  );
  chalk(
    [
      [0, 0.55],
      [-0.04, 0.3],
      [0.05, 0.08],
      [-0.05, -0.16],
      [0.03, -0.32],
    ],
    C.lemon,
  );
  for (const [x, y, w] of [
    [-0.44, -0.4, 0.5],
    [0.44, -0.4, 0.5],
    [-0.44, -0.55, 0.32],
    [0.44, -0.55, 0.36],
  ])
    chalk([
      [x - w / 2, y],
      [x + w / 2, y],
    ]);
  A(B(1.9, 0.06, 0.16), C.wood, { t: [0, 0.6, 0.27] });
});

// ---- the festival ---------------------------------------------------------------------------------------------------
/** Gate over a road: a fork on one side, a whisk on the other, and a cloth of two colors between them. */
put('gate', (A, glow) => {
  for (const s of [1, -1]) A(cyl(0.95, 1.1, 12, 0.8), C.stone, { t: [s * 8.6, 0.55, 0] });
  forkShape(A, 11, [8.6, 6.2, 0], [0, 0, 0], C.steel, false);
  A(cyl(0.2, 6, 10, 0.16), C.wood, { t: [-8.6, 3.6, 0] });
  A(cyl(0.3, 0.7, 10, 0.24), C.steel, { t: [-8.6, 6.8, 0] }, 0.3, 0.8);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI,
      pts = spline(
        [
          [0.12, 7.0],
          [0.75, 8.3],
          [0.95, 9.8],
          [0.5, 11.2],
          [0, 11.6],
          [-0.5, 11.2],
          [-0.95, 9.8],
          [-0.75, 8.3],
          [-0.12, 7.0],
        ],
        24,
      );
    A(
      tube(
        pts.map(([x, y]) => [x * Math.cos(a) - 8.6, y, x * Math.sin(a)]),
        0.045,
        5,
      ),
      C.steel,
      null,
      0.3,
      0.8,
    );
  }
  for (const y of [7.3, 5.3]) A(cyl(0.09, 17, 8, 0.09, 'x'), C.iron, { t: [0, y, 0] });
  for (const z of [0.09, -0.09]) {
    gingham(A, 8.3, 1.9, C.blue, [-4.15, 6.3, z], 0.62, 0, [HP, 0, 0]);
    gingham(A, 8.3, 1.9, C.red, [4.15, 6.3, z], 0.62, 0, [HP, 0, 0]);
  }
  for (const s of [1, -1]) {
    A(B(8.6, 0.98, 0.1, 0.03), C.white, { t: [0, 6.3, s * 0.16] });
    letters(A, 'THE LONG TABLE', 0.66, '#23203a', [0, 6.3, s * 0.23], 0.05, [0, s > 0 ? 0 : PI, 0]);
  }
  for (let i = 0; i < 24; i++)
    glow(sphere(0.1, 6, 5), i % 2 ? '#ffe2a8' : C.lamp, { t: [-8.05 + i * 0.7, 4.95 - Math.abs(Math.sin(i * 0.785)) * 0.22, 0] });
});
/** The stage under a silver serving dome that somebody has just lifted. Its front looks at -z. */
put('stage', (A, glow) => {
  A(cyl(13.2, 1.3, 40), C.dark, { t: [0, 0.65, 0], s: [1, 1, 0.52] });
  A(cyl(13.4, 0.2, 40), C.white, { t: [0, 1.4, 0], s: [1, 1, 0.52] });
  A(
    tube(
      circle(0, 0, 13.2, 48, 6.9).map((p) => [p[0], 1.52, p[1]]),
      0.2,
      6,
      true,
    ),
    C.lemon,
    null,
    0.35,
    0.6,
  );
  // dome: half a sphere, open toward the crowd
  const dome = (r, col, inn, rough, metal) => {
    const m = new Mesh(),
      N = 26,
      M = 12,
      rows = [];
    for (let j = 0; j <= M; j++) {
      const e = (j / M) * HP,
        row = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * PI;
        row.push(
          m.vert([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 1.02, Math.sin(a) * Math.cos(e) * r * 0.56], [0, 0, 0]),
        );
      }
      rows.push(row);
    }
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++)
        inn
          ? m.quad(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
          : m.quad(rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1]);
    A(m.smooth(60), col, { t: [0, 1.5, -0.6] }, rough, metal);
  };
  dome(12.4, '#d7dbde', false, 0.22, 0.85);
  dome(12.1, C.cream, true, 0.8, 0);
  const rim = [];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * PI;
    rim.push([Math.cos(a) * 12.25, 1.5 + Math.sin(a) * 12.5, -0.6]);
  }
  A(tube(rim, 0.3, 7), C.steel, null, 0.25, 0.85);
  A(cyl(0.5, 0.9, 14, 0.35), C.steel, { t: [0, 14.5, 0.2] }, 0.25, 0.85);
  A(sphere(1.0, 16, 10), C.steel, { t: [0, 15.5, 0.2] }, 0.2, 0.9);
  for (let i = 1; i < 18; i++) {
    const a = (i / 18) * PI;
    glow(sphere(0.17, 7, 5), i % 2 ? '#ffe2a8' : C.lamp, { t: [Math.cos(a) * 11.7, 1.5 + Math.sin(a) * 11.9, -0.7] });
  }
  // the dish of the day behind the band: one rolled crepe with spaghetti coming out of both ends
  A(cyl(1.35, 9, 22, 1.35, 'x'), C.crepe, { t: [0, 4.6, 3.0] });
  A(
    tube(
      [
        [-4.4, 5.75, 2.4],
        [4.4, 5.75, 2.4],
      ],
      0.1,
      5,
    ),
    C.brown,
  );
  for (const s of [1, -1])
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 16) * 1.05;
      A(
        tube(
          spline(
            [
              [s * 4.3, 4.6 + Math.sin(a) * r, 3.0 + Math.cos(a) * r],
              [s * (5.4 + (i % 4) * 0.35), 4.7 + Math.sin(a) * r, 2.8 + Math.cos(a) * r],
              [s * (6.1 + (i % 4) * 0.4), 3.4 + Math.sin(a) * r * 0.6, 2.7 + Math.cos(a) * r],
            ],
            8,
          ),
          0.11,
          5,
        ),
        i % 3 ? C.noodle : '#ecc968',
      );
    }
  A(cyl(7.6, 0.35, 34, 7.2), C.white, { t: [0, 3.0, 2.8], s: [1, 1, 0.3] });
  A(B(10, 1.4, 1.4), C.dark, { t: [0, 2.2, 3.0] });
  for (const s of [1, -1]) {
    for (let k = 0; k < 4; k++) A(B(2.0, 1.25, 1.4, 0.05), C.iron, { t: [s * 9.6, 2.2 + k * 1.3, -2.6], r: [0, s * -0.2, 0] });
    for (let k = 0; k < 4; k++)
      A(cyl(0.42, 0.06, 14, 0.42, 'z'), '#5a5a62', { t: [s * 9.45, 2.2 + k * 1.3, -3.34], r: [0, s * -0.2, 0] });
  }
  for (let i = 0; i < 7; i++)
    glow(cyl(0.24, 0.1, 10), i % 2 ? '#9db8ff' : '#ff9a86', {
      t: [-7.5 + i * 2.5, 11.2 - Math.abs(i - 3) * 0.9, -1.0],
      r: [0.7, 0, 0],
    });
  // a small band's gear
  A(cyl(0.62, 0.6, 18, 0.62, 'z'), C.white, { t: [0, 2.2, 0.8] });
  for (const [x, z, r] of [
    [-0.9, 0.5, 0.32],
    [0.95, 0.5, 0.36],
  ])
    A(cyl(r, 0.34, 14), C.red, { t: [x, 2.35, z] });
  for (const x of [-1.5, 1.6]) A(cyl(0.42, 0.03, 18), C.lemon, { t: [x, 3.1, 0.9], r: [0.2, 0, 0.1] }, 0.3, 0.8);
  for (const x of [-4, -1.2, 1.2, 4]) {
    A(cyl(0.03, 1.5, 6), C.iron, { t: [x, 2.25, -2.4] });
    A(sphere(0.09, 8, 6), C.iron, { t: [x, 3.05, -2.45] });
  }
});
/** Legs and ticket booth of the big wheel. The hub is 17 m up. */
put('wheelbase', (A, glow) => {
  for (const z of [2.6, -2.6])
    for (const s of [1, -1]) {
      A(
        tube(
          [
            [s * 8.6, 0, z * 1.5],
            [0, 17, z * 0.85],
          ],
          0.4,
          9,
        ),
        s > 0 ? C.red : C.blue,
      );
      A(cyl(0.9, 0.6, 12), C.stone, { t: [s * 8.6, 0.3, z * 1.5] });
    }
  for (const z of [3.2, -3.2])
    A(
      tube(
        [
          [-5.2, 6.8, z],
          [5.2, 6.8, z],
        ],
        0.16,
        7,
      ),
      C.white,
    );
  A(cyl(0.5, 5.2, 14, 0.5, 'z'), C.steel, { t: [0, 17, 0] }, 0.3, 0.8);
  for (const z of [2.7, -2.7]) A(cyl(1.0, 0.3, 18, 1.0, 'z'), C.lemon, { t: [0, 17, z] }, 0.4, 0.5);
  A(B(20, 0.5, 7.4), C.pale, { t: [0, 0.25, 0] });
  gingham(A, 9.9, 7.2, C.blue, [-4.95, 0.52, 0], 0.9);
  gingham(A, 9.9, 7.2, C.red, [4.95, 0.52, 0], 0.9);
  A(B(2.2, 2.6, 2.0, 0.05), C.white, { t: [7.2, 1.8, 2.3] });
  awning(
    A,
    2.8,
    [
      [1.0, 3.5],
      [2.4, 3.7],
      [3.9, 3.25],
    ],
    C.red,
    C.white,
    7,
    7.2,
  );
  glow(B(1.2, 0.8, 0.05), '#ffd890', { t: [7.2, 2.1, 3.32] });
});
/** The wheel turns around z; seats hang at 14.5 m. Half of it is France, the other half Italy. */
put('wheelring', (A, glow) => {
  for (const z of [1.35, -1.35]) {
    for (const [r, th] of [
      [14.5, 0.2],
      [9.2, 0.13],
    ])
      for (const h of [0, 1]) {
        const pts = [];
        for (let i = 0; i <= 32; i++) {
          const a = HP + (h + i / 32) * PI;
          pts.push([Math.cos(a) * r, Math.sin(a) * r, z]);
        }
        A(tube(pts, th, 6), h ? C.red : C.blue);
      }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      A(
        tube(
          [
            [Math.cos(a) * 1.2, Math.sin(a) * 1.2, z],
            [Math.cos(a) * 14.5, Math.sin(a) * 14.5, z],
          ],
          0.07,
          5,
        ),
        C.white,
      );
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    A(
      tube(
        [
          [c * 14.5, s * 14.5, -1.35],
          [c * 14.5, s * 14.5, 1.35],
        ],
        0.09,
        5,
      ),
      C.iron,
    );
    for (let k = 1; k < 7; k++)
      glow(sphere(0.13, 6, 4), k % 2 ? C.lamp : c < 0 ? '#a9c0ff' : '#ff9a86', {
        t: [c * (2.6 + k * 1.7), s * (2.6 + k * 1.7), 1.5],
      });
    for (let k = 0; k < 3; k++) {
      const q = a + (k / 3) * (PI / 8);
      glow(sphere(0.12, 6, 4), '#fff0c8', { t: [Math.cos(q) * 14.5, Math.sin(q) * 14.5, 1.6] });
    }
  }
  // the plate in the middle
  A(cyl(4.4, 0.5, 40, 4.0, 'z'), C.white, { t: [0, 0, 1.55] }, 0.3);
  A(cyl(3.3, 0.2, 36, 3.3, 'z'), '#ebe6da', { t: [0, 0, 1.8] }, 0.3);
  A(extrude([[0, -2.6], ...circle(0, 0, 2.6, 30).filter((p) => p[0] < 0.01)], 0, 0.16), C.crepe, { t: [-0.05, 0, 1.86] });
  for (let k = 0; k < 5; k++)
    A(
      tube(
        circle(1.15, 0.0, 0.35 + k * 0.32, 22, 0.5 + k * 0.45)
          .filter((p) => p[0] > 0.05)
          .map((p) => [p[0], p[1], 1.98]),
        0.12,
        5,
      ),
      k % 2 ? C.noodle : '#ecc968',
    );
  A(sphere(0.5, 12, 8), C.meat, { t: [1.2, 0.5, 2.1] });
  A(sphere(0.42, 12, 8), C.meat, { t: [1.5, -0.7, 2.1] });
});
/** One seat of the big wheel: a copper saucepan with a parasol for a lid. */
put('gondola', (A, glow) => {
  A(cyl(1.05, 1.0, 20, 1.12), C.copper, { t: [0, -2.35, 0] }, 0.35, 0.6);
  A(
    tube(
      circle(0, 0, 1.14, 22).map((p) => [p[0], -1.85, p[1]]),
      0.06,
      6,
      true,
    ),
    C.lemon,
    null,
    0.35,
    0.6,
  );
  A(
    tube(
      [
        [1.1, -2.1, 0],
        [2.0, -1.95, 0],
      ],
      0.08,
      6,
    ),
    C.iron,
  );
  A(cyl(1.45, 0.6, 12, 0.1), C.white, { t: [0, -0.45, 0] });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU,
      o = new Mesh(),
      p = [
        o.vert([Math.sin(a) * 1.5, -0.72, Math.cos(a) * 1.5], [0, 1, 0]),
        o.vert([Math.sin(a + 0.52) * 1.5, -0.72, Math.cos(a + 0.52) * 1.5], [0, 1, 0]),
        o.vert([0, -0.1, 0], [0, 1, 0]),
      ];
    o.tri(p[0], p[1], p[2]);
    A(o, C.blue);
  }
  A(cyl(0.05, 2.1, 6), C.white, { t: [0, -1.2, 0] });
  A(cyl(0.06, 0.4, 6), C.iron, { t: [0, 0, 0] });
  glow(sphere(0.12, 7, 5), C.lamp, { t: [0, -0.85, 0] });
});
put('balloon', () => {});
put('basket', (A, glow) => {
  A(B(1.7, 1.15, 1.7, 0.08), '#a5743f', { t: [0, 0.6, 0] });
  for (let i = 0; i < 4; i++) A(B(1.74, 0.05, 1.74, 0.02), '#7d5226', { t: [0, 0.2 + i * 0.27, 0] });
  A(
    tube(
      [
        [-0.9, 1.2, -0.9],
        [0.9, 1.2, -0.9],
        [0.9, 1.2, 0.9],
        [-0.9, 1.2, 0.9],
      ],
      0.1,
      6,
      true,
    ),
    C.dark,
  );
  for (const [x, z] of [
    [0.8, 0.8],
    [-0.8, 0.8],
    [0.8, -0.8],
    [-0.8, -0.8],
  ])
    A(post([x, 1.2, z], [x * 1.35, 3.6, z * 1.35], 0.025, 4), C.iron);
  A(B(0.5, 0.3, 0.5), C.steel, { t: [0, 2.5, 0] }, 0.35, 0.7);
  glow(cyl(0.12, 0.9, 8, 0.02), '#ffb04a', { t: [0, 3.1, 0] });
});
/** Market stall: four posts, a pointed cloth roof, a table full of things to eat. */
const stall = (col, goods) => (A, glow, m, R) => {
  const r = 2.6;
  for (let i = 0; i < 4; i++) {
    const P3 = (k, q, y) => {
      const e = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ][k % 4];
      return [e[0] * q, y, e[1] * q];
    };
    for (let s = 0; s < 6; s++) {
      const o = new Mesh(),
        L = (q, y, f) => P3(i, q, y).map((v, k) => lerp(v, P3(i + 1, q, y)[k], f)),
        a = L(r + 0.3, 2.5, s / 6),
        b = L(r + 0.3, 2.5, (s + 1) / 6),
        c = L(0.5, 3.9, (s + 1) / 6),
        d = L(0.5, 3.9, s / 6),
        q = [a, b, c, d].map((p) => o.vert(p, [0, 1, 0]));
      o.quad(q[0], q[1], q[2], q[3]);
      o.i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
      const w = [a, b, [b[0], 2.14, b[2]], [a[0], 2.14, a[2]]].map((p) => o.vert(p, [0, 0, 0]));
      o.quad(w[0], w[3], w[2], w[1]);
      o.i.push(w[0], w[1], w[2], w[0], w[2], w[3]);
      A(o.smooth(20), s % 2 ? col : C.white, null, 0.95);
    }
    A(cyl(0.05, 2.5, 6), C.white, { t: [P3(i, r, 0)[0], 1.25, P3(i, r, 0)[2]] });
  }
  A(cyl(0.75, 1.0, 4, 0.02), col, { t: [0, 4.35, 0], r: [0, PI / 4, 0] });
  A(sphere(0.13, 8, 6), C.lemon, { t: [0, 4.9, 0] });
  A(B(4.4, 0.06, 1.5), C.pale, { t: [0, 0.92, 0.6] });
  gingham(A, 4.4, 1.5, col, [0, 0.96, 0.6], 0.3, 0.6);
  for (let i = 0; i < 6; i++) {
    const x = -1.8 + i * 0.72;
    A(B(0.62, 0.2, 0.9), C.pale, { t: [x, 1.06, 0.6] });
    for (let k = 0; k < 6; k++) goods(A, x - 0.16 + (k % 2) * 0.32, 1.22, 0.34 + Math.floor(k / 2) * 0.26, i, R);
  }
  glow(sphere(0.16, 8, 6), C.lamp, { t: [0, 3.2, 0] });
};
put(
  'stallfr',
  stall(C.blue, (A, x, y, z, i) => {
    if (i % 3 === 0) A(cyl(0.05, 0.75, 7, 0.05, 'z'), '#d59a4a', { t: [x, y, 0.6], s: [1.1, 1, 1] });
    else if (i % 3 === 1) A(cyl(0.13, 0.09, 12), C.cream, { t: [x, y, z] });
    else A(sphere(0.12, 8, 6), '#8d7cc0', { t: [x, y, z], s: [1, 1.2, 1] });
  }),
);
put(
  'stallit',
  stall(C.red, (A, x, y, z, i) => {
    if (i % 3 === 0) A(sphere(0.12, 8, 6), C.red, { t: [x, y, z] }, 0.35);
    else if (i % 3 === 1) A(sphere(0.12, 8, 6), C.lemon, { t: [x, y, z], s: [1, 1, 1.3] });
    else A(cyl(0.11, 0.3, 9), C.noodle, { t: [x, y + 0.06, z] });
  }),
);
/** Bandstand for the middle of a square: thin iron columns and a scalloped zinc roof. */
put('kiosk', (A, glow) => {
  A(cyl(5.2, 0.9, 8), C.stone, { t: [0, 0.45, 0] });
  A(cyl(5.3, 0.14, 8), C.lime, { t: [0, 0.95, 0] });
  ring(
    8,
    4.7,
    (a, x, z, i) => {
      const x2 = Math.sin(a + PI / 4) * 4.7,
        z2 = Math.cos(a + PI / 4) * 4.7;
      A(cyl(0.09, 3.7, 8), C.bottle, { t: [x, 2.8, z] });
      A(cyl(0.17, 0.3, 8, 0.1), C.bottle, { t: [x, 1.15, z] });
      A(post([x, 4.55, z], [x2, 4.55, z2], 0.09), C.bottle);
      // iron lace between the columns
      const arc = [];
      for (let k = 0; k <= 8; k++) arc.push([lerp(x, x2, k / 8), 4.5 - 0.6 * (1 - Math.sin((k / 8) * PI)), lerp(z, z2, k / 8)]);
      A(tube(arc, 0.04, 5), C.bottle);
      if (i !== 0) {
        A(post([x, 1.95, z], [x2, 1.95, z2], 0.05), C.bottle);
        for (let k = 1; k < 8; k++) A(cyl(0.025, 0.9, 5), C.bottle, { t: [lerp(x, x2, k / 8), 1.5, lerp(z, z2, k / 8)] });
      }
      glow(sphere(0.12, 6, 5), C.lamp, { t: [(x + x2) / 2, 4.2, (z + z2) / 2] });
      A(sphere(0.12, 7, 5), C.lemon, { t: [Math.sin(a) * 5.7, 4.75, Math.cos(a) * 5.7] }, 0.35, 0.6);
    },
    PI / 8,
  );
  A(
    lathe(
      [
        [0, 5.8],
        [0.5, 4.6],
        [1.1, 2.6],
        [1.7, 1.3],
        [2.3, 0.9],
      ],
      8,
      20,
      TAU,
      PI / 8,
    ),
    '#7f95a8',
    { t: [0, 4.7, 0], r: [0, 0, HP] },
    0.45,
    0.4,
  );
  A(cyl(0.85, 0.8, 8, 0.85), C.white, { t: [0, 7.3, 0] });
  A(cyl(1.2, 1.2, 8, 0.05), '#7f95a8', { t: [0, 8.2, 0] }, 0.45, 0.4);
  A(sphere(0.18, 8, 6), C.lemon, { t: [0, 8.95, 0] }, 0.35, 0.7);
  for (let i = 0; i < 3; i++) A(B(2.6, 0.24, 0.5), C.stone, { t: [0, 0.12 + i * 0.26, 6.0 - i * 0.42] });
});
/** Stone fountain with two basins. */
put('fountain', (A) => {
  A(cyl(3.2, 0.3, 24, 3.2), C.stone2, { t: [0, 0.15, 0] });
  A(
    lathe(
      [
        [0.3, 2.9],
        [1.0, 3.0],
        [1.12, 3.05],
        [1.12, 2.7],
        [0.5, 2.6],
      ],
      24,
      30,
    ),
    C.stone,
    { r: [0, 0, HP] },
  );
  A(cyl(2.68, 0.04, 24), '#4f9db0', { t: [0, 0.82, 0] }, 0.1, 0.3);
  A(cyl(0.34, 2.3, 12, 0.24), C.stone, { t: [0, 1.5, 0] });
  A(
    lathe(
      [
        [2.2, 0.2],
        [2.35, 0.9],
        [2.62, 1.3],
        [2.62, 1.12],
        [2.45, 0.8],
      ],
      20,
      40,
    ),
    C.stone,
    { r: [0, 0, HP] },
  );
  A(cyl(1.14, 0.04, 20), '#5fb0c0', { t: [0, 2.54, 0] }, 0.1, 0.3);
  A(sphere(0.3, 12, 8), C.stone, { t: [0, 2.95, 0], s: [1, 1.5, 1] });
  ring(8, 1.24, (a, x, z) => {
    const pts = [];
    for (let k = 0; k <= 6; k++) pts.push([x * (1 + k * 0.055), 2.56 - k * k * 0.048, z * (1 + k * 0.055)]);
    A(tube(pts, 0.035, 5), '#cfe6ea', null, 0.1, 0.2);
  });
});
put('cone', (A) => {
  A(B(0.42, 0.04, 0.42, 0.01), C.iron, { t: [0, 0.02, 0] });
  A(cyl(0.16, 0.66, 14, 0.035), '#e2642c', { t: [0, 0.37, 0] });
  A(cyl(0.121, 0.13, 14, 0.096), C.white, { t: [0, 0.42, 0] });
});
const chevron = (c1, c2) => (A) => {
  A(B(1.95, 0.72, 0.07, 0.02), C.steel, { t: [0, 1.0, -0.02] });
  A(B(1.87, 0.64, 0.08), c1, { t: [0, 1.0, 0] });
  for (let i = 0; i < 3; i++)
    A(
      extrude(
        [
          [-0.02, -0.27],
          [0.2, -0.27],
          [0.42, 0],
          [0.2, 0.27],
          [-0.02, 0.27],
          [0.2, 0],
        ],
        -0.05,
        0.05,
      ),
      c2,
      { t: [-0.82 + i * 0.6, 1.0, 0] },
    );
  for (const x of [-0.7, 0.7]) A(cyl(0.04, 1.1, 6), C.steel, { t: [x, 0.5, -0.05] });
};
put('chevron', chevron(C.navy, C.white));
put('chevronit', chevron(C.iron, C.white));
put('flag', (A) => {
  A(cyl(0.055, 6.4, 7, 0.04), '#ffffff', { t: [0, 3.2, 0] });
  A(sphere(0.1, 7, 5), '#ffffff', { t: [0, 6.45, 0] });
  const o = new Mesh(),
    n = 7;
  const V = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      z = Math.sin(t * 5.2) * 0.14 * t;
    V.push([o.vert([0.05 + t * 2.1, 6.25 - t * 0.12, z], [0, 0, 1]), o.vert([0.05 + t * 2.1, 5.0 - t * 0.02, z], [0, 0, 1])]);
  }
  for (let i = 0; i < n; i++) {
    o.quad(V[i][1], V[i + 1][1], V[i + 1][0], V[i][0]);
    o.i.push(V[i][1], V[i + 1][0], V[i + 1][1], V[i][1], V[i][0], V[i + 1][0]);
  }
  A(o.smooth(60), '#ffffff', null, 0.95);
});
/** Bulbs and pennants over the fair's street. The poles stand at +-12.4 m. */
put('bulbs', (A, glow) => {
  for (const s of [1, -1]) {
    A(cyl(0.1, 6.9, 8, 0.07), C.white, { t: [s * 12.4, 3.45, 0] });
    A(sphere(0.17, 8, 6), C.lemon, { t: [s * 12.4, 6.95, 0] });
  }
  const at = (t) => [(t - 0.5) * 24.8, 6.6 - Math.sin(t * PI) * 1.1, 0],
    pts = [];
  for (let i = 0; i <= 24; i++) pts.push(at(i / 24));
  A(tube(pts, 0.02, 4), C.iron);
  for (let i = 1; i < 24; i++) {
    const p = at(i / 24);
    if (i % 2) glow(sphere(0.13, 7, 5), '#ffe0a0', { t: [p[0], p[1] - 0.16, 0] });
    else
      A(
        extrude(
          [
            [-0.26, 0],
            [0, -0.62],
            [0.26, 0],
          ],
          -0.01,
          0.01,
        ),
        i < 12 ? (i % 4 ? C.blue : C.white) : i % 4 ? C.red : C.basil,
        { t: [p[0], p[1] - 0.02, 0] },
        0.95,
      );
  }
});
put('bale', (A) => {
  A(cyl(0.75, 1.15, 20, 0.75, 'x'), '#cfa550', { t: [0, 0.73, 0] });
  for (const s of [1, -1])
    for (let k = 1; k < 5; k++)
      A(
        tube(
          circle(0, 0, k * 0.15, 16).map((p) => [s * 0.58, p[1] + 0.73, p[0]]),
          0.02,
          4,
          true,
        ),
        '#b0863a',
      );
});
put('barrier', (A) => {
  for (const x of [-1.0, 1.0]) {
    A(post([x, 0, 0.26], [x, 0.95, 0], 0.045, 6), C.steel);
    A(post([x, 0, -0.26], [x, 0.95, 0], 0.045, 6), C.steel);
  }
  for (const y of [0.82, 0.48])
    for (let i = 0; i < 5; i++) A(B(0.5, 0.2, 0.05), i % 2 ? C.white : i < 2 ? C.blue : C.red, { t: [-1.0 + i * 0.5, y, 0] });
});
/** Wooden signpost of the festival: a crepe and a fork, and an arrow. */
put('sign', (A) => {
  for (const x of [-1.6, 1.6]) A(cyl(0.12, 3.5, 8), C.wood, { t: [x, 1.75, 0] });
  A(B(3.8, 1.7, 0.12, 0.04), C.white, { t: [0, 2.6, 0.06] });
  A(B(3.8, 0.24, 0.16), C.blue, { t: [-0.95, 3.34, 0.06], s: [0.5, 1, 1] });
  A(B(3.8, 0.24, 0.16), C.red, { t: [0.95, 3.34, 0.06], s: [0.5, 1, 1] });
  A(cyl(0.46, 0.08, 20, 0.46, 'z'), C.crepe, { t: [-1.1, 2.5, 0.14] });
  forkShape(A, 1.25, [-0.15, 2.5, 0.16], [0, 0, 0.2], C.steel, false);
  A(
    extrude(
      [
        [0, 0.1],
        [0.85, 0.1],
        [0.85, 0.32],
        [1.3, 0],
        [0.85, -0.32],
        [0.85, -0.1],
        [0, -0.1],
      ],
      0,
      0.08,
    ),
    '#23203a',
    { t: [0.35, 2.5, 0.1] },
  );
});
put('pole', (A) => {
  A(cyl(0.12, 7.4, 8, 0.09), C.pale, { t: [0, 3.7, 0] });
  A(B(1.7, 0.1, 0.1), C.wood, { t: [0, 6.9, 0] });
  for (const x of [-0.75, 0, 0.75]) A(cyl(0.05, 0.16, 6), '#6f8a78', { t: [x, 7.03, 0] });
});
/** Bistro table with two chairs. */
const bistro = (col) => (A) => {
  A(cyl(0.03, 0.74, 6), C.iron, { t: [0, 0.37, 0] });
  A(cyl(0.26, 0.03, 12), C.iron, { t: [0, 0.015, 0] });
  A(cyl(0.44, 0.03, 20), C.white, { t: [0, 0.75, 0] });
  gingham(A, 0.98, 0.98, col, [0, 0.775, 0], 0.16, 0.16, [0, 0.4, 0]);
  A(cyl(0.14, 0.02, 12), C.white, { t: [0.16, 0.79, 0.1] });
  A(cyl(0.035, 0.26, 8, 0.03), col === C.blue ? C.basil : C.wine, { t: [-0.16, 0.9, -0.06] }, 0.3);
  for (const s of [1, -1]) {
    A(cyl(0.2, 0.03, 12), col, { t: [s * 0.78, 0.45, 0] });
    for (const [x, z] of [
      [0.14, 0.14],
      [-0.14, 0.14],
      [0.14, -0.14],
      [-0.14, -0.14],
    ])
      A(post([s * 0.78 + x, 0.45, z], [s * 0.78 + x * 1.35, 0, z * 1.35], 0.016, 4), C.iron);
    A(
      tube(
        spline(
          [
            [s * 0.95, 0.45, -0.17],
            [s * 1.0, 0.86, -0.15],
            [s * 1.02, 0.92, 0],
            [s * 1.0, 0.86, 0.15],
            [s * 0.95, 0.45, 0.17],
          ],
          12,
        ),
        0.016,
        5,
      ),
      C.iron,
    );
    A(B(0.03, 0.12, 0.28), col, { t: [s * 0.99, 0.78, 0] });
  }
};
put('table', bistro(C.blue));
put('tavolo', bistro(C.red));
/** Six meters of the long table, laid for twelve. */
const banquet = (col, wine) => (A, glow, m, R) => {
  A(B(1.25, 0.06, 6.0), C.pale, { t: [0, 0.76, 0] });
  gingham(A, 1.4, 6.0, col, [0, 0.8, 0], 0.25, 0.42);
  for (const z of [-2.3, 0, 2.3]) for (const x of [-0.45, 0.45]) A(B(0.08, 0.75, 0.08), C.wood, { t: [x, 0.38, z] });
  for (const s of [1, -1]) {
    A(B(0.32, 0.06, 5.8), C.pale, { t: [s * 1.15, 0.46, 0] });
    for (const z of [-2.4, 0, 2.4]) A(B(0.26, 0.44, 0.08), C.wood, { t: [s * 1.15, 0.22, z] });
    for (let i = 0; i < 6; i++) {
      const z = -2.5 + i;
      A(cyl(0.15, 0.025, 14), C.white, { t: [s * 0.45, 0.82, z] }, 0.3);
      if ((i + (s > 0 ? 1 : 0)) % 2)
        A(cyl(0.11, 0.05, 10, 0.05), col === C.blue ? C.crepe : C.noodle, { t: [s * 0.45, 0.85, z] });
      A(cyl(0.035, 0.13, 8), '#dfe9ec', { t: [s * 0.24, 0.87, z + 0.2] }, 0.15);
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = -2.1 + i * 1.4;
    A(cyl(0.045, 0.3, 8), wine, { t: [0.06, 0.95, z] }, 0.25);
    A(cyl(0.018, 0.12, 6), wine, { t: [0.06, 1.15, z] }, 0.25);
    A(cyl(0.012, 0.3, 5), C.white, { t: [-0.1, 0.95, z + 0.5] });
    glow(sphere(0.03, 6, 5), '#ffcf7a', { t: [-0.1, 1.13, z + 0.5], s: [1, 1.8, 1] });
  }
};
put('banquetfr', banquet(C.blue, C.basil));
put('banquetit', banquet(C.red, C.wine));
/** Six meters of The Long Table, laid for twelve: France sits on the left, Italy on the right. */
put('longtable', (A, glow) => {
  A(B(2.0, 0.07, 6.0), C.pale, { t: [0, 0.78, 0] });
  gingham(A, 1.12, 6.0, C.blue, [-0.56, 0.83, 0], 0.28, 0);
  gingham(A, 1.12, 6.0, C.red, [0.56, 0.83, 0], 0.28, 0);
  for (const s of [1, -1]) {
    // the cloth hangs over the outside edge
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 21; i++) {
        const mix = (i % 2) + (k % 2),
          c =
            s < 0 ? (mix === 0 ? C.white : mix === 1 ? '#9db0d6' : C.blue) : mix === 0 ? C.white : mix === 1 ? '#e6a19b' : C.red;
        A(B(0.02, 0.25, 6.0 / 21), c, { t: [s * (1.12 + k * 0.015), 0.7 - k * 0.24, -3 + (i + 0.5) * (6.0 / 21)] });
      }
    A(B(0.36, 0.06, 5.8), C.pale, { t: [s * 1.55, 0.47, 0] });
    for (const z of [-2.4, 0, 2.4]) A(B(0.3, 0.45, 0.08), C.wood, { t: [s * 1.55, 0.22, z] });
    for (let i = 0; i < 6; i++) {
      const z = -2.5 + i;
      A(cyl(0.17, 0.025, 14), C.white, { t: [s * 0.8, 0.85, z] }, 0.3);
      if ((i + (s > 0 ? 1 : 0)) % 2) A(cyl(0.13, 0.06, 12, 0.06), s < 0 ? C.crepe : C.noodle, { t: [s * 0.8, 0.88, z] });
      A(cyl(0.035, 0.14, 8), '#dfe9ec', { t: [s * 0.54, 0.9, z + 0.22] }, 0.15);
    }
    for (let i = 0; i < 3; i++) {
      const z = -2 + i * 2;
      A(cyl(0.05, 0.32, 8), s < 0 ? C.basil : C.wine, { t: [s * 0.36, 0.99, z] }, 0.25);
      A(cyl(0.02, 0.13, 6), s < 0 ? C.basil : C.wine, { t: [s * 0.36, 1.21, z] }, 0.25);
      A(cyl(0.013, 0.32, 5), C.white, { t: [s * 0.4, 0.99, z + 0.9] });
      glow(sphere(0.035, 6, 5), '#ffcf7a', { t: [s * 0.4, 1.19, z + 0.9], s: [1, 1.8, 1] });
    }
  }
  for (const z of [-2.3, 0, 2.3]) for (const x of [-0.7, 0.7]) A(B(0.09, 0.77, 0.09), C.wood, { t: [x, 0.39, z] });
});
put('crates', (A, _, m, R) => {
  const box3 = (x, y, z, ry, col, n) => {
    A(B(0.95, 0.34, 0.62), C.pale, { t: [x, y + 0.17, z], r: [0, ry, 0] });
    A(B(0.87, 0.06, 0.54), '#7a5a36', { t: [x, y + 0.33, z], r: [0, ry, 0] });
    for (let i = 0; i < n; i++)
      A(sphere(0.105, 8, 6), col, { t: [x + ((i % 4) - 1.5) * 0.21, y + 0.4, z + (Math.floor(i / 4) - 1) * 0.18] }, 0.4);
  };
  box3(0, 0, 0, 0.1, C.red, 12);
  box3(1.02, 0, 0.1, -0.12, C.lemon, 12);
  box3(0.45, 0.42, 0.02, 0.05, '#5d8a3a', 12);
  A(cyl(0.26, 0.5, 12, 0.32), '#a5743f', { t: [-0.86, 0.25, 0.15] });
  for (let i = 0; i < 7; i++)
    A(cyl(0.045, 0.85, 7), '#d59a4a', {
      t: [-0.86 + Math.sin(i * 2.4) * 0.14, 0.72, 0.15 + Math.cos(i * 2.4) * 0.14],
      r: [Math.cos(i * 2.4) * 0.16, 0, -Math.sin(i * 2.4) * 0.16],
    });
});
put('barrels', (A) => {
  const barrel = (x, y, z, lie) => {
    A(
      lathe(
        [
          [-0.45, 0.3],
          [-0.2, 0.38],
          [0.2, 0.38],
          [0.45, 0.3],
        ],
        14,
        60,
      ),
      C.wood,
      { t: [x, y, z], r: lie ? [0, HP, 0] : [0, 0, HP] },
    );
    for (const q of [-0.3, 0.3])
      A(cyl(0.375, 0.05, 14, 0.375, lie ? 'z' : 'y'), C.iron, { t: lie ? [x, y, z + q] : [x, y + q, z] });
    for (const q of [-0.44, 0.44])
      A(cyl(0.29, 0.02, 14, 0.29, lie ? 'z' : 'y'), C.pale, { t: lie ? [x, y, z + q] : [x, y + q, z] });
  };
  barrel(-0.8, 0.45, 0, false);
  barrel(0.05, 0.45, 0.1, false);
  barrel(0.95, 0.38, 0, true);
  barrel(1.72, 0.38, 0, true);
  barrel(1.33, 1.03, 0, true);
});

// ---- the border ------------------------------------------------------------------------------------------------------
/** A border stone: one side blue, the other red. It stands with its sides to the two countries (+x is Italy). */
put('stone', (A) => {
  A(B(0.42, 0.9, 0.36, 0.05), C.lime, { t: [0, 0.45, 0] });
  A(cyl(0.3, 0.3, 4, 0.05), C.lime, { t: [0, 1.0, 0], r: [0, PI / 4, 0] });
  A(B(0.03, 0.26, 0.38), C.blue, { t: [-0.21, 0.62, 0] });
  A(B(0.03, 0.26, 0.38), C.red, { t: [0.21, 0.62, 0] });
});
/** Country signs. The front greets whoever is driving in. */
const welcome = (name, col, plate) => (A) => {
  for (const x of [-1.15, 1.15]) A(cyl(0.05, 3.1, 8), C.steel, { t: [x, 1.55, -0.06] }, 0.35, 0.6);
  A(B(3.0, 1.75, 0.08, 0.04), C.white, { t: [0, 2.3, 0] });
  A(B(2.84, 1.59, 0.1, 0.03), col, { t: [0, 2.3, 0] });
  letters(A, name, 0.42, C.white, [0, 1.92, 0.07], 0.04);
  plate(A);
  A(B(2.84, 1.59, 0.03), C.steel, { t: [0, 2.3, -0.06] }, 0.4, 0.5);
};
put(
  'signfr',
  welcome('FRANCE', C.blue, (A) => {
    A(cyl(0.34, 0.05, 20, 0.34, 'z'), C.crepe, { t: [0, 2.66, 0.07] });
    for (const [x, y] of [
      [-0.12, 0.08],
      [0.1, 0.13],
      [0.04, -0.12],
    ])
      A(cyl(0.05, 0.07, 8, 0.05, 'z'), C.brown, { t: [x, 2.66 + y, 0.075] });
  }),
);
put(
  'signit',
  welcome('ITALIA', C.basil, (A) => {
    forkShape(A, 0.9, [0, 2.68, 0.09], [0, 0, 1.2], C.white, false);
    for (let k = 0; k < 3; k++)
      A(
        tube(
          circle(0.33, 2.8, 0.1 + k * 0.05, 14, 0.13).map((p) => [p[0], p[1], 0.1]),
          0.022,
          5,
          true,
        ),
        C.noodle,
      );
  }),
);
/** The old customs house: one roof, two doors, two flags, and two officers who have not agreed since 1961. */
put('customs', (A, glow) => {
  for (const [s, wall, sh] of [
    [-1, '#dfe4ea', C.blue],
    [1, '#f0c9a0', C.bottle],
  ]) {
    A(B(5.2, 3.7, 6.4), wall, { t: [s * 2.6, 1.85, 0] });
    A(B(5.25, 0.8, 6.45), s < 0 ? C.blue : C.red, { t: [s * 2.6, 0.4, 0] });
    A(B(1.1, 2.3, 0.12), sh, { t: [s * 1.5, 1.15, 3.24] });
    A(cyl(0.05, 0.1, 6, 0.05, 'z'), C.lemon, { t: [s * 1.1, 1.15, 3.33] });
    shutters(A, s * 3.7, 2.0, 3.22, 0.9, 1.25, sh);
    shutters(A, s * 5.22, 2.0, 0.6, 0.9, 1.25, sh, s * HP);
    glow(B(0.8, 1.1, 0.03), '#ffd890', { t: [s * 3.7, 2.0, 3.32] });
    A(B(3.2, 0.52, 0.08), C.white, { t: [s * 2.8, 3.3, 3.26] });
    letters(A, s < 0 ? 'DOUANE' : 'DOGANA', 0.34, '#23203a', [s * 2.8, 3.3, 3.32], 0.05);
    // the barrier is up, as always
    A(B(0.5, 1.1, 0.5, 0.04), s < 0 ? C.blue : C.red, { t: [s * 6.6, 0.55, 5.0] });
    for (let k = 0; k < 7; k++)
      A(cyl(0.07, 0.72, 7), k % 2 ? C.white : s < 0 ? C.blue : C.red, {
        t: [s * (6.6 + (k + 0.5) * 0.14), 1.2 + k * 0.7, 5.0],
        r: [0, 0, -s * 0.2],
      });
    A(cyl(0.05, 6.6, 7), C.white, { t: [s * 4.9, 6.2, 2.6] });
    for (let k = 0; k < 3; k++)
      s < 0
        ? A(B(0.42, 0.95, 0.03), [C.blue, C.white, C.red][k], { t: [s * 4.9 + 0.28 + k * 0.42, 8.9, 2.6] })
        : A(B(0.42, 0.95, 0.03), [C.basil, C.white, C.red][k], { t: [s * 4.9 + 0.28 + k * 0.42, 8.9, 2.6] });
  }
  gable(A, 6.4, 0.01, 10.4, 2.2, C.lime, C.tile, [0, 3.7, 0], 0.5, HP);
  A(B(0.9, 1.6, 0.9), C.lime, { t: [0, 6.2, 0] });
  A(B(1.1, 0.16, 1.1), C.tile, { t: [0, 7.05, 0] });
  A(B(1.9, 0.1, 0.4), C.wood, { t: [0, 0.5, 3.7] });
  for (const x of [-0.8, 0.8]) A(B(0.1, 0.5, 0.36), C.wood, { t: [x, 0.25, 3.7] });
});
/** Toll plaza over a motorway: 9.4 m free on each side of the middle. */
put('toll', (A, glow) => {
  for (const s of [1, -1]) {
    A(B(1.5, 6.4, 3.0, 0.1), C.white, { t: [s * 10.4, 3.2, 0] });
    A(B(1.6, 1.0, 3.1, 0.05), s < 0 ? C.blue : C.red, { t: [s * 10.4, 0.5, 0] });
    glow(B(1.56, 1.1, 1.7), '#ffe2a8', { t: [s * 10.4, 2.0, 0] });
    A(cyl(0.12, 1.1, 8), C.lemon, { t: [s * 9.4, 0.55, 3.0] });
    A(cyl(0.12, 1.1, 8), C.lemon, { t: [s * 9.4, 0.55, -3.0] });
  }
  A(B(27, 0.9, 8.6, 0.25), C.white, { t: [0, 6.8, 0] });
  for (const z of [1, -1]) {
    A(B(13.4, 0.5, 0.08), C.blue, { t: [-6.7, 6.8, z * 4.32] });
    A(B(13.4, 0.5, 0.08), C.red, { t: [6.7, 6.8, z * 4.32] });
    A(B(7.4, 1.35, 0.2, 0.05), C.blue, { t: [-5.8, 8.2, z * 2.2] });
    A(B(7.4, 1.35, 0.2, 0.05), C.basil, { t: [5.8, 8.2, z * 2.2] });
    letters(A, 'PEAGE', 0.9, C.white, [-5.8, 8.2, z * 2.32], 0.08, [0, z > 0 ? 0 : PI, 0]);
    letters(A, 'CASELLO', 0.9, C.white, [5.8, 8.2, z * 2.32], 0.08, [0, z > 0 ? 0 : PI, 0]);
    for (let i = 0; i < 4; i++) glow(B(0.9, 0.5, 0.1), '#57e08a', { t: [-6.6 + i * 4.4, 6.0, z * 3.9] });
  }
  forkShape(A, 7.4, [0, 9.6, 0], [0, 0, HP], C.steel, false);
});

// ---- town and country --------------------------------------------------------------------------------------------------
/** French village church: a square tower with an open iron cage for the bell. */
put('church', (A, glow) => {
  gable(A, 9.0, 6.4, 16, 3.2, C.stone, C.tile, [0, 0.3, -1.2]);
  A(B(9.8, 0.5, 16.8), C.stone2, { t: [0, 0.2, -1.2] });
  A(cyl(3.6, 5.6, 14, 3.6), C.stone, { t: [0, 2.8, -9.4] });
  A(cyl(4.0, 1.9, 14, 0.1), C.tile, { t: [0, 6.5, -9.4] });
  A(B(4.4, 13.2, 4.4), C.stone, { t: [0, 6.6, 6.6] });
  for (const y of [4.4, 9.2, 13.1]) A(B(4.7, 0.28, 4.7), C.lime, { t: [0, y, 6.6] });
  for (const [x, z, ry] of [
    [0, 2.22, 0],
    [2.22, 0, HP],
    [-2.22, 0, HP],
  ])
    A(extrude(archway(0, 1.3, 1.6), -0.06, 0.06), '#3b342b', { t: [x, 9.7, 6.6 + z], r: [0, ry, 0] });
  for (const x of [-1.5, 1.5])
    for (const z of [-1.5, 1.5])
      A(
        tube(
          spline(
            [
              [x, 13.2, 6.6 + z],
              [x * 0.9, 14.6, 6.6 + z * 0.9],
              [x * 0.5, 15.8, 6.6 + z * 0.5],
              [0, 16.5, 6.6],
            ],
            10,
          ),
          0.07,
          5,
        ),
        C.iron,
      );
  for (const y of [13.9, 14.7])
    A(
      tube(
        circle(0, 6.6, y > 14 ? 1.72 : 2.0, 16).map((p) => [p[0], y, p[1]]),
        0.05,
        5,
        true,
      ),
      C.iron,
    );
  A(
    lathe(
      [
        [0, 0.62],
        [0.2, 0.5],
        [0.7, 0.36],
        [0.9, 0.05],
      ],
      12,
      40,
    ),
    C.lemon,
    { t: [0, 14.0, 6.6], r: [0, 0, HP] },
    0.35,
    0.8,
  );
  A(B(0.08, 1.2, 0.08), C.iron, { t: [0, 17.0, 6.6] });
  A(B(0.62, 0.08, 0.08), C.iron, { t: [0, 17.2, 6.6] });
  A(extrude(archway(0, 2.5, 1.9), 0, 0.2), C.lime, { t: [0, 0.4, 8.72] });
  A(extrude(archway(0, 1.8, 1.8), 0, 0.26), C.blue, { t: [0, 0.4, 8.72] });
  glow(cyl(0.95, 0.14, 20, 0.95, 'z'), '#ffd68a', { t: [0, 6.6, 8.78] });
  for (let k = 0; k < 6; k++) A(B(0.07, 1.9, 0.08), C.stone2, { t: [0, 6.6, 8.86], r: [0, 0, (k * PI) / 6] });
  for (const s of [1, -1])
    for (let i = 0; i < 3; i++) {
      glow(B(0.1, 2.4, 0.7), '#ffcf86', { t: [s * 4.52, 3.8, -6.4 + i * 4.0] });
      A(B(1.0, 4.6, 0.7), C.stone2, { t: [s * 4.8, 2.3, -4.4 + i * 4.0] });
    }
  for (let i = 0; i < 3; i++) A(B(3.4 - i * 0.4, 0.2, 0.6), C.stone2, { t: [0, 0.1 + i * 0.16, 10.0 - i * 0.45] });
});
/** Italian church: striped front, a rose window, and a bell tower that stands on its own feet. */
put('campanile', (A, glow) => {
  for (let i = 0; i < 9; i++) A(B(9.4, 0.8, 0.5), i % 2 ? '#5f7f6c' : C.white, { t: [0, 0.7 + i * 0.8, 6.3] });
  for (let i = 0; i < 4; i++) A(B(9.4 - (i + 1) * 2.05, 0.7, 0.5), i % 2 ? C.white : '#5f7f6c', { t: [0, 7.85 + i * 0.7, 6.3] });
  gable(A, 9.0, 6.6, 15, 2.6, '#e9d3ab', C.tile, [0, 0.3, -1.4]);
  A(B(10, 0.5, 17), C.lime, { t: [0, 0.2, -0.8] });
  A(cyl(1.35, 0.2, 26, 1.35, 'z'), C.white, { t: [0, 6.0, 6.5] });
  glow(cyl(1.05, 0.24, 24, 1.05, 'z'), '#ffd68a', { t: [0, 6.0, 6.5] });
  for (let k = 0; k < 6; k++) A(B(0.08, 2.1, 0.1), C.white, { t: [0, 6.0, 6.64], r: [0, 0, (k * PI) / 6] });
  for (const x of [-3.1, 0, 3.1]) {
    A(extrude(archway(x, x ? 1.7 : 2.4, x ? 2.0 : 2.5), 0, 0.14), C.white, { t: [0, 0.4, 6.5] });
    A(extrude(archway(x, x ? 1.25 : 1.9, x ? 1.95 : 2.4), 0, 0.2), C.wood, { t: [0, 0.4, 6.5] });
  }
  // the tower
  const T = [8.2, 1.8];
  A(B(4.2, 17, 4.2), '#cf8f5c', { t: [T[0], 8.5, T[1]] });
  for (let i = 0; i < 7; i++) A(B(4.26, 0.5, 4.26), C.white, { t: [T[0], 1.6 + i * 2.4, T[1]] });
  for (const [dx, dz, ry] of [
    [0, 2.14, 0],
    [2.14, 0, HP],
    [0, -2.14, 0],
    [-2.14, 0, HP],
  ])
    for (const o of [-0.8, 0.8])
      A(extrude(archway(o, 1.05, 1.6), -0.05, 0.05), '#3b342b', { t: [T[0] + dx, 13.7, T[1] + dz], r: [0, ry, 0] });
  A(B(4.9, 0.4, 4.9), C.white, { t: [T[0], 17.1, T[1]] });
  A(cyl(3.4, 3.4, 4, 0.05), C.tile, { t: [T[0], 19.0, T[1]], r: [0, PI / 4, 0] });
  A(sphere(0.2, 8, 6), C.lemon, { t: [T[0], 20.8, T[1]] }, 0.35, 0.8);
  for (let i = 0; i < 3; i++) A(B(8 - i * 0.6, 0.2, 0.6), C.lime, { t: [0, 0.1 + i * 0.16, 8.0 - i * 0.45] });
});
/** Farmhouse in Provence. */
put('mas', (A, glow, m, R) => {
  gable(A, 7.2, 5.6, 12, 1.5, '#d8c49a', C.tile, [0, 0, 0], 0.45, HP);
  gable(A, 5.6, 3.8, 6, 1.2, '#cdb88c', '#b45a37', [8.6, 0, 0.4], 0.4, HP);
  A(B(4.0, 7.4, 4.0), '#d8c49a', { t: [-6.4, 3.7, -0.6] });
  A(cyl(3.2, 1.3, 4, 0.1), C.tile, { t: [-6.4, 8.0, -0.6], r: [0, PI / 4, 0] });
  for (const [x, y] of [
    [-3.4, 1.6],
    [3.4, 1.6],
    [-3.4, 4.3],
    [0, 4.3],
    [3.4, 4.3],
  ])
    shutters(A, x, y, 3.62, 0.85, 1.3, '#7f93b8');
  A(extrude(archway(0, 1.5, 1.7), 0, 0.1), C.lime, { t: [0, 0, 3.58] });
  A(extrude(archway(0, 1.15, 1.6), 0, 0.16), C.blue, { t: [0, 0, 3.58] });
  A(extrude(archway(8.6, 2.6, 1.6), 0, 0.1), C.dark, { t: [0, 0, 3.2] });
  shutters(A, -6.4, 5.4, 1.42, 0.7, 1.0, '#7f93b8');
  // lavender along the wall, a vine over the door
  for (let i = 0; i < 9; i++)
    A(sphere(R.range(0.34, 0.5), 8, 6), i % 3 ? '#7d6bbd' : '#8f7fca', {
      t: [-5 + i * 1.05 + (i > 4 ? 1.5 : 0), 0.32, 4.3],
      s: [1, 0.8, 1],
    });
  for (let i = 0; i < 14; i++)
    A(sphere(R.range(0.25, 0.42), 7, 5), i % 2 ? C.leaf : '#6f8f45', {
      t: [-1.6 + (i % 7) * 0.55, 2.7 + Math.floor(i / 7) * 0.35, 3.75],
    });
  A(B(0.7, 1.5, 0.7), '#cdb88c', { t: [3.6, 7.0, -1.2] });
  glow(sphere(0.12, 7, 5), C.lamp, { t: [1.0, 2.5, 3.8] });
});
/** Farmhouse in the clay hills, with a loggia and a tower for the pigeons. */
put('casale', (A, glow, m, R) => {
  const wall = '#dca35c';
  A(B(11, 6.4, 8), wall, { t: [0, 3.2, 0] });
  A(cyl(8.6, 1.9, 4, 0.6), C.tile, { t: [0, 7.3, 0], r: [0, PI / 4, 0], s: [0.93, 1, 0.7] });
  A(B(3.2, 3.6, 3.2), wall, { t: [0, 8.6, 0] });
  A(cyl(2.7, 1.1, 4, 0.05), C.tile, { t: [0, 10.9, 0], r: [0, PI / 4, 0] });
  for (const [x, z, ry] of [
    [0, 1.62, 0],
    [1.62, 0, HP],
    [-1.62, 0, HP],
  ])
    for (const o of [-0.7, 0, 0.7]) A(extrude(archway(o, 0.42, 0.6), -0.04, 0.04), '#3b342b', { t: [x, 8.6, z], r: [0, ry, 0] });
  // arcade on the ground floor
  for (const x of [-3.4, 0, 3.4]) {
    A(extrude(archway(x, 2.7, 1.8), 0, 0.1), C.lime, { t: [0, 0, 3.98] });
    A(extrude(archway(x, 2.2, 1.7), 0, 0.14), x ? '#4a3626' : C.bottle, { t: [0, 0, 3.98] });
    shutters(A, x, 4.7, 4.02, 0.85, 1.3, C.bottle);
  }
  for (const s of [1, -1]) shutters(A, s * 5.52, 4.7, 1, 0.85, 1.3, C.bottle, s * HP);
  A(B(5.4, 3.4, 5.4), '#cf8f4a', { t: [-8.0, 1.7, -0.6] });
  A(cyl(4.4, 1.2, 4, 0.3), C.tile, { t: [-8.0, 4.0, -0.6], r: [0, PI / 4, 0] });
  A(extrude(archway(-8, 2.4, 1.3), 0, 0.12), C.wood, { t: [0, 0, 2.06] });
  for (let i = 0; i < 4; i++) {
    A(cyl(0.3, 0.55, 10, 0.4), C.tile, { t: [-4.9 + i * 3.3, 0.28, 5.0] });
    A(sphere(0.48, 9, 7), C.leaf, { t: [-4.9 + i * 3.3, 0.95, 5.0] });
    for (let k = 0; k < 4; k++)
      A(sphere(0.1, 6, 5), C.lemon, {
        t: [-4.9 + i * 3.3 + Math.sin(k * 1.7) * 0.4, 0.95 + (k % 2) * 0.2, 5.0 + Math.cos(k * 1.7) * 0.4],
      });
  }
  glow(sphere(0.12, 7, 5), C.lamp, { t: [1.6, 2.6, 4.2] });
  void R;
});
/** Hiding places for forgotten cars: a wine cellar, a boathouse and a lavender shed. The door looks at +z. */
put('cellar', (A, glow, m, R) => {
  A(cyl(4.6, 9, 18, 4.6, 'z'), '#7d9a52', { t: [0, 0.2, -1.2], s: [1, 0.98, 1] });
  A(
    extrude(
      [
        [-5.4, 0],
        [5.4, 0],
        [5.4, 3.4],
        [3.4, 5.4],
        [-3.4, 5.4],
        [-5.4, 3.4],
      ],
      0,
      0.7,
    ),
    C.stone,
    { t: [0, 0, 3.2] },
  );
  A(extrude(archway(0, 5.0, 1.6, 16), 0, 0.12), C.lime, { t: [0, 0, 3.86] });
  A(extrude(archway(0, 4.3, 1.5, 16), 0, 0.2), '#2b211a', { t: [0, 0, 3.8] });
  for (const s of [1, -1]) A(B(2.1, 3.2, 0.12), C.wine, { t: [s * 3.0, 1.62, 4.8], r: [0, s * 0.95, 0] });
  A(sphere(0.4, 10, 8), C.lemon, { t: [0, 4.5, 3.95], s: [1, 1, 0.4] }, 0.35, 0.7);
  for (let i = 0; i < 12; i++)
    A(sphere(R.range(0.3, 0.6), 7, 5), i % 2 ? C.leaf : '#6f8f45', { t: [-5 + i * 0.9, 5.3 + R() * 0.2, 3.4] });
  glow(sphere(0.14, 7, 5), C.lamp, { t: [2.6, 3.2, 4.1] });
});
put('boathouse', (A, glow) => {
  gable(A, 7.0, 3.2, 8.4, 2.1, '#e8e2d0', C.bottle, [0, 0, 0], 0.5);
  for (let i = 0; i < 9; i++) A(B(0.5, 3.0, 0.1), i % 2 ? '#7fa9b0' : '#8fb8bd', { t: [-2.9 + i * 0.725, 1.6, -4.26] });
  A(B(5.0, 3.0, 0.1), '#2b211a', { t: [0, 1.5, 4.2] });
  for (const s of [1, -1]) A(B(2.4, 2.9, 0.12), C.red, { t: [s * 3.35, 1.5, 5.2], r: [0, s * 1.15, 0] });
  A(
    tube(
      circle(0, 4.2, 0.55, 18).map((p) => [p[0], p[1], 4.32]),
      0.13,
      8,
      true,
    ),
    C.white,
  );
  for (let k = 0; k < 4; k++)
    A(cyl(0.15, 0.3, 8, 0.15, 'x'), C.red, {
      t: [Math.cos((k * PI) / 2) * 0.55, 4.2 + Math.sin((k * PI) / 2) * 0.55, 4.32],
      r: [0, 0, (k * PI) / 2 + HP],
    });
  A(
    tube(
      [
        [3.9, 0.2, -2],
        [3.9, 3.4, 1.8],
      ],
      0.05,
      6,
    ),
    C.pale,
  );
  A(B(0.3, 0.9, 0.05), C.pale, { t: [3.9, 0.5, -1.7], r: [0.7, 0, 0] });
  glow(sphere(0.14, 7, 5), C.lamp, { t: [0, 3.35, 4.5] });
});
put('lavshed', (A, glow, m, R) => {
  gable(A, 6.8, 3.0, 7.6, 1.5, '#cdbb92', C.tile, [0, 0, 0], 0.4);
  A(B(4.6, 2.8, 0.1), '#2b211a', { t: [0, 1.4, 3.8] });
  for (const s of [1, -1]) A(B(2.2, 2.75, 0.12), '#8d7cc0', { t: [s * 3.1, 1.4, 4.75], r: [0, s * 1.15, 0] });
  for (let i = 0; i < 7; i++) {
    A(cyl(0.16, 0.7, 7, 0.26), '#7a68b8', { t: [-1.9 + i * 0.63, 2.45, 4.0] });
    A(cyl(0.06, 0.3, 5), C.pale, { t: [-1.9 + i * 0.63, 2.85, 4.0] });
  }
  for (let i = 0; i < 9; i++)
    A(cyl(0.45, 0.9, 9, 0.55), i % 2 ? '#8475c2' : '#7565b4', {
      t: [4.4 + (i % 3) * 0.95, 0.45 + (i > 5 ? 0.85 : 0), -1.6 + (i % 2) * 0.95 + R() * 0.2],
    });
  glow(sphere(0.14, 7, 5), C.lamp, { t: [0, 3.2, 4.1] });
});
put('tarp', (A, glow, m, R) => {
  const S = [
      [-2.35, 0.55],
      [-2.2, 0.98],
      [-1.35, 1.08],
      [-0.75, 1.5],
      [0.55, 1.52],
      [1.15, 1.1],
      [2.15, 0.95],
      [2.4, 0.5],
    ],
    o = new Mesh(),
    rows = [];
  for (let i = 0; i <= 28; i++) {
    const z = lerp(-2.45, 2.5, i / 28);
    let y = 0.5;
    for (let k = 0; k < S.length - 1; k++)
      if (z >= S[k][0] && z <= S[k + 1][0]) y = lerp(S[k][1], S[k + 1][1], (z - S[k][0]) / (S[k + 1][0] - S[k][0]));
    const row = [],
      end = Math.min(1, (2.55 - Math.abs(z)) * 3.2);
    for (let j = 0; j <= 14; j++) {
      const t = (j / 14) * 2 - 1,
        a = Math.abs(t);
      const x = Math.sign(t) * Math.min(1.12, a * 1.5) * (0.92 + 0.08 * end),
        h = a < 0.62 ? y * (1 - a * a * 0.12) : lerp(y * 0.95, 0.03, Math.min(1, (a - 0.62) / 0.38));
      row.push(
        o.vert(
          [x + (a > 0.75 ? Math.sin(i * 1.9) * 0.05 : 0), h * end + 0.02 + (a < 0.6 ? Math.sin(i * 1.3 + j) * 0.012 : 0), z],
          [0, 1, 0],
        ),
      );
    }
    rows.push(row);
  }
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 14; j++) o.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
  A(o.smooth(50), '#8f8a70', null, 0.95);
  A(
    tube(
      [
        [-1.05, 0.5, 0.3],
        [-0.6, 1.5, 0.28],
        [0.6, 1.5, 0.26],
        [1.05, 0.5, 0.3],
      ],
      0.02,
      4,
    ),
    '#d9c79a',
  );
});
/** Road closure: a post on each shoulder. The arm is a prop of its own, so that it can swing up. */
/** Roadside advertisement: the same picnic, seen from two countries. */
put('billboard', (A, glow) => {
  for (const x of [-2.6, 2.6]) A(cyl(0.16, 6.6, 8, 0.13), C.iron, { t: [x, 3.3, -0.12] });
  A(B(7.6, 3.6, 0.2, 0.04), C.white, { t: [0, 4.9, 0] });
  A(B(3.6, 3.2, 0.06), C.sky, { t: [-1.8, 4.9, 0.1] });
  A(B(3.6, 3.2, 0.06), '#f6d8a8', { t: [1.8, 4.9, 0.1] });
  A(cyl(1.15, 0.1, 26, 1.15, 'z'), C.crepe, { t: [-1.8, 4.7, 0.18] });
  for (const [x, y, r] of [
    [-0.4, 0.3, 0.2],
    [0.35, 0.45, 0.24],
    [0.2, -0.45, 0.18],
    [-0.5, -0.4, 0.15],
  ])
    A(cyl(r, 0.12, 12, r, 'z'), C.brown, { t: [-1.8 + x, 4.7 + y, 0.19] });
  A(B(0.7, 0.5, 0.12, 0.08), C.butter, { t: [-1.75, 4.85, 0.24], r: [0, 0, 0.2] }, 0.4);
  for (let k = 0; k < 5; k++)
    A(
      tube(
        circle(1.8, 4.5 + k * 0.13, 1.15 - k * 0.19, 24, 0.55 - k * 0.07).map((p) => [p[0], p[1], 0.2 + k * 0.03]),
        0.1,
        6,
        true,
      ),
      k % 2 ? C.noodle : '#ecc968',
    );
  A(sphere(0.34, 12, 8), C.sauce, { t: [1.8, 5.3, 0.34], s: [1.5, 0.8, 0.6] }, 0.4);
  A(sphere(0.2, 10, 7), C.meat, { t: [1.6, 5.42, 0.5] });
  A(
    extrude(
      [
        [0, 0],
        [0.3, 0.34],
        [0.1, 0.5],
      ],
      0,
      0.05,
    ),
    C.basil,
    { t: [1.95, 5.4, 0.46] },
  );
  for (const x of [-2.4, 0, 2.4]) {
    A(post([x, 2.9, 0.1], [x, 2.7, 0.95], 0.04, 5), C.iron);
    glow(B(0.7, 0.1, 0.2), '#ffe2b0', { t: [x, 2.72, 0.98] });
  }
});
/** Sign on a mountain pass, half in each language. */
put('marker', (A) => {
  for (const x of [-1.0, 1.0]) A(cyl(0.1, 2.9, 8), C.wood, { t: [x, 1.45, 0] });
  A(B(3.0, 1.5, 0.12, 0.04), C.white, { t: [0, 2.2, 0.08] });
  A(B(1.42, 1.36, 0.14), C.blue, { t: [-0.71, 2.2, 0.08] });
  A(B(1.42, 1.36, 0.14), C.basil, { t: [0.71, 2.2, 0.08] });
  A(
    extrude(
      [
        [-1.1, 0],
        [-0.35, 0.72],
        [0.0, 0.38],
        [0.45, 0.88],
        [1.1, 0],
      ],
      -0.08,
      0.08,
    ),
    C.white,
    { t: [0, 1.86, 0.1] },
  );
  letters(A, 'COL', 0.2, C.white, [-0.75, 1.68, 0.17], 0.03);
  letters(A, 'PASSO', 0.2, C.white, [0.72, 1.68, 0.17], 0.03);
});
/** Cable car across the border: support and cabin. */
put('pylon', (A) => {
  for (const [x, z] of [
    [1.6, 1.6],
    [-1.6, 1.6],
    [1.6, -1.6],
    [-1.6, -1.6],
  ])
    A(post([x, -0.6, z], [x * 0.22, 17.0, z * 0.22], 0.14, 6), C.steel);
  for (let k = 1; k < 6; k++) {
    const r = lerp(1.6, 0.35, (k * 2.8) / 17),
      y = k * 2.8;
    A(
      tube(
        [
          [r, y, r],
          [-r, y, r],
          [-r, y, -r],
          [r, y, -r],
        ],
        0.06,
        5,
        true,
      ),
      C.steel,
    );
  }
  A(B(6.6, 0.4, 0.6, 0.06), C.red, { t: [0, 17.35, 0] });
  for (const s of [1, -1]) {
    A(B(0.26, 0.4, 2.6, 0.06), C.iron, { t: [s * 2.9, 17.1, 0] });
    for (const z of [-0.9, 0, 0.9]) A(cyl(0.2, 0.14, 10, 0.2, 'x'), C.lemon, { t: [s * 2.9, 16.84, z] });
  }
});
put('cabin', (A, glow) => {
  // a gravy boat? no: a proper little cabin, blue in front and red behind
  A(B(1.9, 1.0, 1.35, 0.22), C.blue, { t: [0, -3.1, 0.7] });
  A(B(1.9, 1.0, 1.35, 0.22), C.red, { t: [0, -3.1, -0.7] });
  glow(B(1.78, 0.9, 2.5, 0.12), '#ffe6b0', { t: [0, -2.3, 0] });
  for (const [x, z] of [
    [0.88, 1.26],
    [-0.88, 1.26],
    [0.88, -1.26],
    [-0.88, -1.26],
    [0.9, 0],
    [-0.9, 0],
  ])
    A(B(0.1, 1.1, 0.12), C.white, { t: [x, -2.3, z] });
  A(B(1.96, 0.24, 2.76, 0.1), C.white, { t: [0, -1.74, 0] });
  A(
    tube(
      [
        [0, -1.65, 0],
        [0, -0.8, 0.25],
        [0, 0, 0.1],
      ],
      0.08,
      6,
    ),
    C.iron,
  );
  A(B(0.3, 0.26, 0.9, 0.05), C.iron, { t: [0, 0.05, 0] });
});
put('gstation', (A, glow) => {
  A(B(9.6, 1.2, 12.4), C.stone2, { t: [0, 0.6, -1.2] });
  for (const s of [1, -1]) {
    A(B(0.5, 7.4, 11.6), s < 0 ? '#c9d2e2' : '#ecc9a2', { t: [s * 4.5, 4.6, -1.2] });
    for (let i = 0; i < 3; i++)
      glow(extrude(archway(0, 1.7, 1.9), -0.05, 0.05), '#ffe0a8', { t: [s * 4.78, 3.0, -4.6 + i * 3.4], r: [0, HP, 0] });
  }
  A(B(9.4, 7.4, 0.5), C.white, { t: [0, 4.6, -6.9] });
  A(
    lathe(
      [
        [-6.8, 5.6],
        [6.8, 5.6],
      ],
      18,
      30,
      PI,
      0,
    ),
    C.tile,
    { t: [0, 6.6, -1.2], r: [0, -HP, 0], s: [1, 0.62, 1] },
  );
  A(
    lathe(
      [
        [-6.7, 5.45],
        [6.7, 5.45],
      ],
      18,
      30,
      PI,
      0,
    ),
    C.dark,
    { t: [0, 6.55, -1.2], r: [0, -HP, 0], s: [1, 0.62, 1] },
  );
  A(cyl(2.9, 0.4, 28, 2.9), C.red, { t: [0, 7.0, -1.8] });
  A(cyl(0.4, 5.6, 10), C.iron, { t: [0, 4.0, -1.8] });
  A(B(6.4, 1.2, 0.2, 0.05), C.navy, { t: [0, 9.0, 4.9] });
  A(cyl(0.42, 0.1, 18, 0.42, 'z'), C.crepe, { t: [-2.4, 9.0, 5.04] });
  forkShape(A, 1.6, [2.2, 9.0, 5.06], [0, 0, HP], C.white, false);
  for (let i = 0; i < 3; i++) glow(sphere(0.2, 8, 6), C.lamp, { t: [-3 + i * 3, 6.2, 4.2] });
});

// ---- landmarks in France ---------------------------------------------------------------------------------------------
/** Le Phare du Fouet: a lighthouse whose lantern is a whisk. */
put('whisk', (A, glow) => {
  A(cyl(5.2, 1.4, 20, 4.8), C.stone2, { t: [0, 0.7, 0] });
  A(
    lathe(
      [
        [1.2, 3.3],
        [6, 2.7],
        [15, 2.15],
        [17, 2.1],
      ],
      24,
      30,
    ),
    C.white,
    { r: [0, 0, HP] },
  );
  for (const [y, r, h] of [
    [4.2, 2.98, 2.2],
    [10.6, 2.5, 2.2],
  ])
    A(cyl(r + 0.2, h, 24, r - 0.06), C.blue, { t: [0, y, 0] });
  A(extrude(archway(0, 1.3, 1.6), 0, 0.3), C.red, { t: [0, 1.3, 3.0] });
  for (const [y, a] of [
    [7.4, 0.3],
    [13.2, -0.5],
  ])
    glow(B(0.6, 1.0, 0.2), '#ffd890', { t: [Math.sin(a) * 2.6, y, Math.cos(a) * 2.6], r: [0, a, 0] });
  A(cyl(3.1, 0.35, 24, 3.1), C.white, { t: [0, 17.1, 0] });
  ring(16, 2.95, (a, x, z) => A(cyl(0.05, 1.1, 5), C.iron, { t: [x, 17.8, z] }));
  A(
    tube(
      circle(0, 0, 2.95, 24).map((p) => [p[0], 18.35, p[1]]),
      0.06,
      5,
      true,
    ),
    C.iron,
  );
  A(cyl(1.0, 2.0, 16, 0.75), C.steel, { t: [0, 18.3, 0] }, 0.3, 0.8);
  A(cyl(0.95, 0.5, 16, 0.95), C.lemon, { t: [0, 19.4, 0] }, 0.35, 0.6);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * PI,
      pts = spline(
        [
          [0.5, 19.6],
          [2.2, 22.2],
          [3.1, 25.4],
          [2.1, 28.6],
          [0, 30.2],
          [-2.1, 28.6],
          [-3.1, 25.4],
          [-2.2, 22.2],
          [-0.5, 19.6],
        ],
        30,
      );
    A(
      tube(
        pts.map(([x, y]) => [x * Math.cos(a), y, x * Math.sin(a)]),
        0.11,
        6,
      ),
      C.steel,
      null,
      0.28,
      0.85,
    );
  }
  glow(sphere(1.15, 16, 12), '#fff2c0', { t: [0, 24.8, 0] });
  A(cyl(0.16, 4.6, 8), C.iron, { t: [0, 21.9, 0] });
});
/** Le Pont du Beurre: an aqueduct made to carry melted butter. The road runs through the middle arch, along z. */
put('aqueduct', (A) => {
  const H = 20,
    out = [
      [-41, -9],
      [41, -9],
      [41, H],
      [-41, H],
    ],
    hole = (c, w, y0, base) => [[c - w / 2, base], [c + w / 2, base], ...archway(c, w, y0).slice(1, -1).reverse()];
  A(
    extrude(
      out,
      -1.9,
      1.9,
      [
        hole(0, 17, 6.2, -8.9),
        hole(-17.4, 12.6, 5.4, -8.9),
        hole(17.4, 12.6, 5.4, -8.9),
        hole(-32.6, 12.6, 5.4, -8.9),
        hole(32.6, 12.6, 5.4, -8.9),
      ],
      25,
    ),
    '#e9d59c',
  );
  // small arches above, one row
  for (let i = 0; i < 15; i++) {
    const x = -38.5 + i * 5.5;
    A(
      extrude(
        [
          [-2.75, 0],
          [2.75, 0],
          [2.75, 5.4],
          [-2.75, 5.4],
        ],
        -1.45,
        1.45,
        [[[-1.7, 0.02], [1.7, 0.02], ...archway(0, 3.4, 2.4).slice(1, -1).reverse()]],
        25,
      ),
      '#e3cb8c',
      { t: [x, H, 0] },
    );
  }
  for (const y of [15.6, H, H + 5.4]) A(B(83, 0.5, y === 15.6 ? 4.2 : 4.4), '#f0e0b0', { t: [0, y, 0] });
  A(B(83, 0.9, 0.5), '#e3cb8c', { t: [0, H + 6.0, 1.5] });
  A(B(83, 0.9, 0.5), '#e3cb8c', { t: [0, H + 6.0, -1.5] });
  A(B(83, 0.5, 2.6), C.butter, { t: [0, H + 5.85, 0] }, 0.18);
  // it runs over in places
  for (const [x, z, l] of [
    [-12.5, 2, 6.5],
    [-9.4, 2, 3.4],
    [13.6, 2, 5.2],
    [25, 2, 7.2],
    [-27, -2, 6.0],
    [10, -2, 4.6],
  ]) {
    A(B(1.1, l, 0.36, 0.17), C.butter, { t: [x, H + 6.3 - l / 2, z * 1.06] }, 0.16);
    A(sphere(0.62, 10, 8), C.butter, { t: [x, H + 6.3 - l, z * 1.06], s: [1, 1.2, 0.5] }, 0.16);
  }
  A(B(3.4, 1.7, 2.4, 0.25), C.butter, { t: [0, H + 7.3, 0], r: [0, 0.3, 0] }, 0.25);
  A(B(3.6, 0.3, 2.6, 0.05), C.white, { t: [0, H + 6.4, 0], r: [0, 0.3, 0] }, 0.4);
});
/** Abbaye de la Pincée, founded by a monk who cooked without a scale. */
put('abbey', (A, glow) => {
  gable(A, 9, 7.6, 24, 3.4, C.stone, '#9a9484', [0, 0, 0], 0.4);
  gable(A, 7, 5.6, 14, 2.6, '#c4b795', '#928c7c', [0, 0, -4], 0.4, HP);
  A(cyl(3.4, 6.2, 16, 3.4), C.stone, { t: [0, 3.1, -12.2] });
  A(cyl(3.8, 2.0, 16, 0.1), '#9a9484', { t: [0, 7.2, -12.2] });
  A(B(5.2, 17, 5.2), C.stone, { t: [0, 8.5, -4] });
  A(cyl(4.2, 4.2, 4, 0.05), '#9a9484', { t: [0, 19.0, -4], r: [0, PI / 4, 0] });
  for (const [x, z, ry] of [
    [0, 2.64, 0],
    [2.64, 0, HP],
    [-2.64, 0, HP],
    [0, -2.64, 0],
  ])
    for (const o of [-1.0, 1.0])
      A(extrude(archway(o, 1.2, 1.8), -0.05, 0.05), '#38322a', { t: [x, 12.8, -4 + z], r: [0, ry, 0] });
  // the holy pinch on top: thumb, two fingers, and a little salt
  const hand = (pts, r) => A(tube(spline(pts, 8), r, 7), C.lemon, { t: [0, 21.0, -4] }, 0.3, 0.85);
  hand(
    [
      [0, 0, 0],
      [0.1, 0.7, 0],
      [0.5, 1.3, 0],
      [0.12, 1.9, 0],
    ],
    0.2,
  );
  hand(
    [
      [0, 0, 0],
      [-0.15, 0.7, 0],
      [-0.55, 1.35, 0.1],
      [-0.05, 1.95, 0.05],
    ],
    0.2,
  );
  hand(
    [
      [0, 0, 0],
      [-0.1, 0.6, -0.1],
      [-0.45, 1.2, -0.25],
      [0, 1.95, -0.08],
    ],
    0.17,
  );
  A(extrude(archway(0, 3.4, 2.6), 0, 0.4), C.lime, { t: [0, 0, 11.9] });
  A(extrude(archway(0, 2.4, 2.4), 0, 0.5), C.dark, { t: [0, 0, 11.9] });
  glow(cyl(1.0, 0.2, 22, 1.0, 'z'), '#ffd68a', { t: [0, 7.4, 12.0] });
  for (const s of [1, -1])
    for (let i = 0; i < 4; i++)
      glow(extrude(archway(0, 0.9, 1.8), -0.05, 0.05), '#ffcf86', { t: [s * 4.52, 3.0, 9.4 - i * 3.0], r: [0, HP, 0] });
  // cloister walk on the sunny side
  A(B(5.0, 0.3, 18), C.lime, { t: [9.4, 0.15, 2.4] });
  for (let i = 0; i < 7; i++) {
    const z = -5.4 + i * 2.6;
    A(cyl(0.17, 2.2, 8), C.lime, { t: [11.6, 1.3, z] });
    A(B(0.5, 0.25, 0.5), C.lime, { t: [11.6, 2.5, z] });
    if (i < 6)
      A(
        extrude(
          [
            [-1.3, 0],
            [1.3, 0],
            [1.3, 1.6],
            [-1.3, 1.6],
          ],
          -0.2,
          0.2,
          [[[-1.05, 0.02], [1.05, 0.02], ...archway(0, 2.1, 0.15).slice(1, -1).reverse()]],
          25,
        ),
        C.stone,
        { t: [11.6, 2.6, z + 1.3], r: [0, HP, 0] },
      );
  }
  A(B(7.4, 0.2, 16.4), '#9a9484', { t: [8.4, 4.75, 2.4], r: [0, 0, -0.17] });
});
/** Le Moulin Rond. Its sails are a separate model, 11 m up. */
put('mill', (A, glow) => {
  A(cyl(4.6, 1.0, 20, 4.5), C.stone2, { t: [0, 0.5, 0] });
  A(cyl(4.2, 10.4, 22, 3.4), C.white, { t: [0, 6.0, 0] });
  A(cyl(4.0, 4.2, 22, 0.15), C.slate, { t: [0, 13.2, 0] });
  A(sphere(0.3, 8, 6), C.lemon, { t: [0, 15.4, 0] }, 0.35, 0.7);
  A(extrude(archway(0, 1.5, 1.8), 0, 0.3), C.blue, { t: [0, 1.0, 4.0] });
  for (const [a, y] of [
    [0.9, 5.2],
    [-0.9, 5.2],
    [0, 7.6],
    [2.4, 6.4],
    [-2.4, 8.4],
  ]) {
    const r = lerp(4.2, 3.4, (y - 0.8) / 10.4);
    glow(B(0.7, 1.0, 0.16), '#ffd890', { t: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] });
    for (const s of [1, -1])
      A(B(0.36, 1.05, 0.12), C.blue, {
        t: [Math.sin(a) * (r + 0.03) + s * 0.56 * Math.cos(a), y, Math.cos(a) * (r + 0.03) - s * 0.56 * Math.sin(a)],
        r: [0, a, 0],
      });
  }
  A(cyl(0.42, 1.8, 12, 0.42, 'z'), C.wood, { t: [0, 11.0, 3.6] });
  for (let i = 0; i < 6; i++)
    A(B(0.9, 0.5, 0.6, 0.2), i % 2 ? '#e9dfc4' : '#ddd0ac', {
      t: [3.2 + (i % 3) * 0.8, 0.25 + Math.floor(i / 3) * 0.46, 4.2 + (i % 2) * 0.1],
      r: [0, 0.3 * i, 0],
    });
});
put('sails', (A) => {
  A(cyl(0.6, 0.7, 14, 0.6, 'z'), C.iron, null);
  for (let k = 0; k < 4; k++) {
    const g = new Mesh();
    const c = new Mesh();
    g.add(box(0.26, 8.4, 0.2), xf({ t: [0, 4.3, 0] }));
    for (let i = 0; i < 9; i++) g.add(box(1.9, 0.08, 0.08), xf({ t: [0.85, 1.6 + i * 0.8, 0.08] }));
    for (const x of [0.95, 1.8]) g.add(box(0.08, 6.6, 0.08), xf({ t: [x, 4.85, 0.08] }));
    c.add(box(1.62, 6.3, 0.03), xf({ t: [0.92, 4.85, 0.0] }));
    A(g, C.wood, { r: [0, 0, k * HP] });
    A(c, k % 2 ? '#dfe6f2' : C.white, { r: [0, 0, k * HP] }, 0.95);
  }
});
put('saltpile', (A, _, m, R) => {
  const h = new Mesh(),
    n = 26,
    top = h.vert([0, 5.2, 0], [0, 1, 0]),
    rows = [];
  for (let j = 1; j <= 5; j++) {
    const row = [];
    ring(n, 1, (a, x, z) => {
      const r = (j / 5) * 7.4 * (1 + R.range(-0.04, 0.04));
      row.push(h.vert([x * r, 5.2 * (1 - j / 5) * (1 + R.range(-0.02, 0.02)), z * r], [0, 1, 0]));
    });
    rows.push(row);
  }
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    h.tri(top, rows[0][i], rows[0][k]);
    for (let j = 0; j < 4; j++) h.quad(rows[j][i], rows[j + 1][i], rows[j + 1][k], rows[j][k]);
  }
  A(h.smooth(50), '#f7f1ef', null, 0.9);
  A(
    tube(
      [
        [6.6, 0.0, 3.0],
        [7.6, 1.5, 3.2],
      ],
      0.04,
      5,
    ),
    C.wood,
  );
  A(B(0.5, 0.7, 0.05), C.steel, { t: [6.6, 0.3, 3.0], r: [0, 0, -0.5] }, 0.4, 0.6);
});
/** Five flamingos, none of them bothered by cars. */
put('flamingos', (A, _, m, R) => {
  for (let i = 0; i < 5; i++) {
    const x = R.range(-2.6, 2.6),
      z = R.range(-2.0, 2.0),
      a = R() * TAU,
      down = i % 3 === 2,
      c = Math.cos(a),
      s = Math.sin(a),
      at = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c],
      col = ['#f29aa5', '#ee8593', '#f6b3b8'][i % 3];
    A(sphere(0.24, 10, 7), col, { t: at(0, 1.0, 0), r: [0, a, 0], s: [0.8, 0.72, 1.35] });
    A(cyl(0.06, 0.3, 6, 0.01, 'z'), '#d9566b', { t: at(0, 1.0, -0.36), r: [0, a + PI, 0] });
    for (const q of [0.06, -0.06]) A(post(at(q, 0, 0.02), at(q, 0.86, 0), 0.014, 4), '#e27b86');
    const neck = down
      ? [
          [0, 1.08, 0.26],
          [0, 1.3, 0.5],
          [0, 0.9, 0.72],
          [0, 0.42, 0.66],
          [0, 0.22, 0.56],
        ]
      : [
          [0, 1.08, 0.26],
          [0, 1.2, 0.5],
          [0, 1.5, 0.42],
          [0, 1.8, 0.4],
          [0, 1.88, 0.56],
        ];
    A(
      tube(
        spline(neck, 10).map((p) => at(...p)),
        0.045,
        6,
      ),
      col,
    );
    const e = neck[4];
    A(sphere(0.075, 8, 6), col, { t: at(...e) });
    A(cyl(0.035, 0.14, 6, 0.01, 'z'), C.iron, {
      t: at(0, e[1] - 0.06, e[2] + (down ? -0.06 : 0.09)),
      r: [down ? 2.4 : 0.7, a, 0],
    });
  }
});
/** A crepe pan for a very large breakfast, one crepe in it and one in the air. */
put('pan', (A) => {
  ring(3, 3.4, (a, x, z) => A(cyl(0.4, 1.1, 10, 0.3), C.iron, { t: [x, 0.55, z] }));
  A(
    lathe(
      [
        [1.0, 4.6],
        [1.15, 5.0],
        [1.9, 5.25],
        [1.9, 5.05],
        [1.4, 4.8],
      ],
      40,
      30,
    ),
    C.iron,
    { r: [0, 0, HP] },
    0.45,
    0.4,
  );
  A(cyl(4.85, 0.1, 40), '#34333a', { t: [0, 1.35, 0] }, 0.35, 0.5);
  A(
    tube(
      [
        [5.0, 1.7, 0],
        [7.4, 2.5, 0],
        [11.6, 3.5, 0],
      ],
      [0.32, 0.3, 0.42],
      10,
    ),
    C.iron,
    null,
    0.45,
    0.4,
  );
  A(sphere(0.5, 10, 8), C.iron, { t: [11.7, 3.52, 0], s: [1.2, 0.7, 0.9] }, 0.45, 0.4);
  crepe(A, 4.3, [0, 1.5, 0], [0, 0, 0], 16);
  crepe(A, 3.6, [-0.7, 6.4, 0.2], [0.5, 0, 0.55], 14);
  A(cyl(0.09, 4.8, 7), C.steel, { t: [-0.7, 3.9, 0.2] }, 0.3, 0.8);
  A(B(0.9, 0.5, 0.7, 0.1), C.butter, { t: [1.4, 1.85, 1.6], r: [0, 0.5, 0] }, 0.2);
});
/** Three balls and a jack from a game that nobody has dared to finish. */
put('boules', (A) => {
  for (const [x, z, r, a] of [
    [0, 0, 2.6, 0.4],
    [5.6, 1.7, 2.4, 1.3],
    [-4.6, 3.6, 2.5, -0.6],
  ]) {
    A(sphere(r, 28, 18), '#b4b9bd', { t: [x, r * 0.93, z] }, 0.22, 0.9);
    for (const q of [-0.5, 0, 0.5]) {
      const rr = Math.sqrt(1 - q * q) * r * 1.004;
      A(
        tube(
          circle(0, 0, rr, 32).map((p) => [p[0], q * r, p[1]]),
          0.04,
          5,
          true,
        ),
        '#6d7378',
        { t: [x, r * 0.93, z], r: [0.6, a, 0.5] },
        0.4,
        0.7,
      );
    }
  }
  A(sphere(0.62, 14, 10), '#d99a45', { t: [1.6, 0.58, 4.6] });
});
/** L'Œuf à la Coque: an observatory in an egg cup, with a soldier for a telescope. */
put('egg', (A, glow) => {
  A(cyl(5.6, 0.7, 28, 5.2), C.white, { t: [0, 0.35, 0] }, 0.35);
  A(
    lathe(
      [
        [0.7, 3.0],
        [2.0, 2.3],
        [3.6, 2.6],
        [5.4, 4.6],
        [7.6, 5.7],
        [7.6, 5.4],
        [6.0, 4.6],
      ],
      32,
      40,
    ),
    C.white,
    { r: [0, 0, HP] },
    0.35,
  );
  for (let i = 0; i < 3; i++)
    A(cyl([5.0, 5.42, 5.68][i], 0.42, 32, [5.24, 5.56, 5.78][i]), C.blue, { t: [0, 5.8 + i * 0.72, 0] }, 0.35);
  // the shell, open at the top
  const pr = [];
  for (let i = 0; i <= 12; i++) {
    const a = PI * 0.18 + (i / 12) * PI * 0.56;
    pr.push([10.8 - Math.cos(a) * 6.9, Math.sin(a) * 5.2]);
  }
  A(lathe(pr, 32, 60), '#f0dcc0', { r: [0, 0, HP] }, 0.5);
  A(cyl(3.75, 0.4, 28), '#fffaf0', { t: [0, 15.2, 0] }, 0.4);
  A(cyl(2.4, 0.5, 24), '#f6b52c', { t: [0, 15.3, 0] }, 0.25);
  // the cap has been knocked off
  A(sphere(4.0, 26, 8, 0, PI * 0.36), '#f0dcc0', { t: [6.6, 14.6, 1.4], r: [0, 0.4, 0.7] }, 0.5);
  A(B(1.5, 9.2, 1.5, 0.16), '#c98238', { t: [0.6, 19.0, -0.8], r: [-0.55, 0.5, 0] });
  A(B(1.2, 9.24, 1.2, 0.1), '#f1cf90', { t: [0.6, 19.0, -0.8], r: [-0.55, 0.5, 0] });
  glow(cyl(0.5, 0.3, 14), '#cfe6ff', { t: [-1.55, 22.9, -3.2], r: [-0.55, 0.5, 0] });
  A(extrude(archway(0, 1.3, 1.6), 0, 0.3), C.blue, { t: [0, 0.7, 2.7] });
  ring(9, 4.95, (a, x, z) => glow(B(0.7, 0.9, 0.2), '#ffd890', { t: [x, 9.0, z], r: [0, a, 0] }), 0.3);
  for (let i = 0; i < 8; i++) A(B(1.7, 0.2, 0.5), C.stone, { t: [6.0 + i * 0.1, 0.5 - i * 0.06, i * 0.4 - 1.4] });
});
/** La Dernière Fondue, the last hut before the pass. */
put('fonduehut', (A, glow) => {
  A(B(11, 2.6, 8.4), C.stone2, { t: [0, 1.3, 0] });
  for (let i = 0; i < 7; i++) A(cyl(0.22, 11.4, 8, 0.22, 'x'), i % 2 ? '#7a5236' : '#6b4830', { t: [0, 2.8 + i * 0.4, 4.1] });
  for (let i = 0; i < 7; i++) A(cyl(0.22, 8.6, 8, 0.22, 'z'), i % 2 ? '#7a5236' : '#6b4830', { t: [5.4, 2.8 + i * 0.4, 0] });
  A(B(10.8, 2.8, 8.2), '#6b4830', { t: [0, 3.9, 0] });
  gable(A, 9.4, 0.01, 11.6, 2.8, '#7a5236', C.slate, [0, 5.3, 0], 1.0, HP);
  for (const x of [-3.4, 0, 3.4]) {
    glow(B(1.3, 1.1, 0.06), '#ffd890', { t: [x, 4.1, 4.34] });
    A(B(1.7, 0.3, 0.3), C.red, { t: [x, 3.4, 4.5] });
    for (const s of [1, -1]) A(B(0.45, 1.2, 0.08), C.red, { t: [x + s * 0.95, 4.1, 4.36] });
  }
  A(B(1.3, 2.1, 0.2), C.red, { t: [-3.4, 1.05, 4.24] });
  // the caquelon on the roof, boiling over
  pot(A, 2.3, 2.2, [0.6, 7.4, 0], C.red);
  A(cyl(2.2, 0.2, 26), C.cheese, { t: [0.6, 9.55, 0] }, 0.25);
  for (const [a, l] of [
    [0.5, 2.0],
    [1.3, 1.3],
    [-0.4, 1.6],
    [2.6, 2.4],
    [3.6, 1.2],
  ])
    A(B(0.8, l, 0.3, 0.14), C.cheese, { t: [0.6 + Math.sin(a) * 2.36, 9.66 - l / 2, Math.cos(a) * 2.36], r: [0, a, 0] }, 0.25);
  for (const [a, b] of [
    [0.5, 0.35],
    [-0.8, 0.5],
    [2.5, 0.42],
  ]) {
    A(
      tube(
        [
          [0.6, 9.3, 0],
          [0.6 + Math.sin(a) * 6 * b, 13.4, Math.cos(a) * 6 * b],
        ],
        0.06,
        6,
      ),
      C.steel,
      null,
      0.3,
      0.8,
    );
    A(cyl(0.16, 1.3, 8, 0.12), C.wood, {
      t: [0.6 + Math.sin(a) * 6.4 * b, 13.9, Math.cos(a) * 6.4 * b],
      r: [Math.cos(a) * b, 0, -Math.sin(a) * b],
    });
  }
  A(B(4.6, 0.12, 2.0), C.pale, { t: [2.6, 0.8, 6.0] });
  gingham(A, 4.6, 2.0, C.red, [2.6, 0.88, 6.0], 0.3, 0.3);
});
/** Château Bouchon: two bottles, one cork, and four hundred years of family arguments between them. */
put('chateau', (A, glow) => {
  A(B(20, 9, 11), '#e4d8b8', { t: [0, 4.5, 0] });
  A(B(20.4, 0.4, 11.4), C.lime, { t: [0, 9.0, 0] });
  for (const z of [1, -1])
    A(
      extrude(
        [
          [-10.2, 0],
          [10.2, 0],
          [8.4, 3.6],
          [-8.4, 3.6],
        ],
        -0.1,
        0.1,
      ),
      C.slate,
      { t: [0, 9.1, z * 4.4], r: [z * -0.75, 0, 0] },
    );
  A(B(17.4, 3.3, 6.2), C.slate, { t: [0, 10.6, 0] });
  for (const y of [2.6, 6.4])
    for (let i = 0; i < 6; i++) shutters(A, -7.5 + i * 3 + (i > 2 ? 0 : 0), y, 5.55, 0.95, 1.7, '#8296b4');
  for (let i = 0; i < 4; i++) A(B(1.2, 1.5, 0.9), '#e4d8b8', { t: [-6 + i * 4, 10.9, 3.4] });
  A(extrude(archway(0, 2.2, 2.2), 0, 0.3), C.wine, { t: [0, 0, 5.5] });
  for (const s of [1, -1]) {
    // the bottles
    const x = s * 12.2;
    A(
      lathe(
        [
          [0, 3.6],
          [0.4, 3.9],
          [11.2, 3.9],
          [13.4, 3.2],
          [15.2, 1.5],
          [18.6, 1.3],
          [18.6, 1.55],
          [19.4, 1.55],
          [19.4, 0.01],
        ],
        26,
        35,
      ),
      s > 0 ? '#2f5a38' : '#6b2233',
      { t: [x, 0, 1.5], r: [0, 0, HP] },
      0.18,
      0.1,
    );
    A(cyl(3.96, 5.0, 26, 3.96), C.cream, { t: [x, 6.2, 1.5] });
    A(cyl(4.0, 0.3, 26, 4.0), C.lemon, { t: [x, 8.5, 1.5] }, 0.4, 0.4);
    A(cyl(4.0, 0.3, 26, 4.0), C.lemon, { t: [x, 3.9, 1.5] }, 0.4, 0.4);
    A(cyl(1.3, 1.9, 18, 1.42), '#c9a06a', { t: [x, 20.2, 1.5] });
    for (let k = 0; k < 3; k++)
      glow(B(0.7, 1.0, 0.2), '#ffd890', {
        t: [x + Math.sin(-0.5 + k * 0.5) * 3.96, 6.2, 1.5 + Math.cos(-0.5 + k * 0.5) * 3.96],
        r: [0, -0.5 + k * 0.5, 0],
      });
  }
  // the cork tower
  A(cyl(2.5, 6.4, 20, 2.5), '#d2aa74', { t: [0, 14.6, -1.5] });
  A(sphere(3.4, 20, 10, 0, HP), '#cda068', { t: [0, 17.4, -1.5], r: [0, 0, -HP], s: [0.8, 1, 1] });
  for (let i = 0; i < 9; i++)
    A(sphere(0.22, 7, 5), '#9a7040', {
      t: [Math.sin(i * 2.1) * 2.46, 12.4 + (i % 4) * 1.3, -1.5 + Math.cos(i * 2.1) * 2.46],
      s: [1, 0.7, 1],
    });
  A(cyl(0.05, 3.2, 6), C.white, { t: [0, 21.4, -1.5] });
  A(
    extrude(
      [
        [0, 0],
        [1.7, 0.45],
        [0, 0.9],
      ],
      -0.02,
      0.02,
    ),
    C.wine,
    { t: [0, 22.0, -1.5] },
  );
  for (let i = 0; i < 3; i++) A(B(5 - i, 0.25, 0.7), C.lime, { t: [0, 0.12 + i * 0.22, 7.0 - i * 0.55] });
});
/** Small seaplane, parked on its own wheels. */
put('seaplane', (A) => {
  A(
    lathe(
      [
        [-4.2, 0.12],
        [-3.0, 0.42],
        [-0.4, 0.78],
        [1.8, 0.82],
        [3.0, 0.6],
        [3.5, 0.1],
      ],
      18,
      50,
    ),
    C.white,
    { t: [0, 1.7, 0], r: [0, -HP, 0], s: [1, 1.1, 1] },
    0.35,
  );
  A(B(0.9, 0.5, 5.6, 0.2), C.blue, { t: [0, 1.1, 0.6] }, 0.35);
  A(B(11.6, 0.2, 1.7, 0.08), C.lemon, { t: [0, 3.3, 0.5] }, 0.4);
  for (const s of [1, -1]) {
    A(post([s * 0.6, 1.9, 0.5], [s * 2.6, 3.2, 0.5], 0.06, 6), C.steel);
    A(post([s * 4.6, 3.2, 0.5], [s * 4.6, 1.5, 0.5], 0.06, 6), C.steel);
    A(
      lathe(
        [
          [-1.2, 0.05],
          [-0.7, 0.26],
          [0.6, 0.28],
          [1.2, 0.05],
        ],
        10,
        50,
      ),
      C.blue,
      { t: [s * 4.6, 1.3, 0.5], r: [0, -HP, 0] },
      0.4,
    );
    A(cyl(0.34, 0.2, 14, 0.34, 'x'), C.iron, { t: [s * 0.9, 0.34, 0.8] });
  }
  A(B(3.6, 0.12, 0.9, 0.05), C.lemon, { t: [0, 2.4, -3.8] });
  A(
    extrude(
      [
        [-4.4, 0],
        [-3.2, 0],
        [-3.7, 1.5],
        [-4.5, 1.5],
      ],
      -0.06,
      0.06,
    ),
    C.lemon,
    { t: [0, 2.0, 0], r: [0, -HP, 0] },
  );
  A(cyl(0.55, 1.2, 14, 0.45, 'z'), C.lemon, { t: [0, 3.9, 0.4] }, 0.4);
  A(B(2.5, 0.2, 0.06), C.wood, { t: [0, 3.9, 1.06], r: [0, 0, 0.5] });
  A(B(0.95, 0.5, 1.5, 0.2), '#2c3d48', { t: [0, 2.5, 1.5] }, 0.15, 0.2);
});
/** Hangar of the Aérodrome de la Baguette. It smells like one, too. */
put('baguette', (A, glow) => {
  const pr = [
    [-13, 0.6],
    [-12.2, 3.6],
    [-10, 5.2],
    [-4, 5.9],
    [4, 5.9],
    [10, 5.2],
    [12.2, 3.6],
    [13, 0.6],
  ];
  A(lathe(pr, 26, 60, PI, 0), '#cf9142', { r: [0, 0, 0], s: [1, 1.05, 1] }, 0.75);
  for (let i = 0; i < 6; i++) {
    const x = -9 + i * 3.6,
      g = [];
    for (let k = 0; k <= 10; k++) {
      const a = PI * 0.2 + (k / 10) * PI * 0.6;
      g.push([x + (k / 10 - 0.5) * 3.0, Math.sin(a) * 6.28, Math.cos(a) * 5.98]);
    }
    A(tube(g, [0.1, 0.4, 0.55, 0.62, 0.66, 0.68, 0.66, 0.62, 0.55, 0.4, 0.1], 7), '#f0d199');
  }
  A(
    extrude(
      [
        [-4, 0],
        [4, 0],
        [4, 3.6],
        [-4, 3.6],
      ],
      0,
      0.1,
    ),
    '#2b211a',
    { t: [0, 0, 5.92] },
  );
  for (const s of [1, -1]) A(B(4.2, 3.9, 0.2), C.blue, { t: [s * 6.0, 1.95, 6.2] });
  A(B(9, 0.4, 0.6), C.white, { t: [0, 3.9, 5.95] });
  glow(sphere(0.2, 8, 6), C.lamp, { t: [0, 4.3, 6.4] });
  A(cyl(0.08, 7, 7), C.white, { t: [15.4, 3.5, 5] });
  A(cyl(0.55, 3.0, 12, 0.24, 'x', false), C.red, { t: [17.0, 6.7, 5], r: [0, 0, -0.14] });
  A(cyl(0.57, 0.8, 12, 0.5, 'x', false), C.white, { t: [16.6, 6.76, 5], r: [0, 0, -0.14] });
});
/** Sugar cubes for a city that takes its name seriously. */
put('sugar', (A) => {
  A(cyl(5.4, 0.4, 32, 5.4), C.white, { t: [0, 0.2, 0] }, 0.35);
  A(
    lathe(
      [
        [0.4, 4.4],
        [0.9, 5.6],
        [0.9, 5.2],
        [0.5, 4.2],
      ],
      32,
      30,
    ),
    C.white,
    { r: [0, 0, HP] },
    0.35,
  );
  A(
    tube(
      circle(0, 0, 5.4, 40).map((p) => [p[0], 0.92, p[1]]),
      0.1,
      6,
      true,
    ),
    C.blue,
    null,
    0.35,
  );
  for (const [x, y, z, r, q] of [
    [-1.6, 1.4, 0.4, 0.3, 0],
    [1.2, 1.4, 1.0, -0.4, 0],
    [0.2, 1.4, -1.8, 0.8, 0],
    [-0.2, 3.3, 0.1, 0.5, 0.05],
    [0.1, 5.1, 0.0, 1.1, -0.04],
    [3.0, 1.0, -1.6, 0.6, 0.6],
  ])
    A(B(1.9, 1.8, 1.9, 0.14), '#fdfaf4', { t: [x, y + 0.1, z], r: [q, r, 0] }, 0.96);
  A(
    tube(
      [
        [4.6, 1.0, 2.0],
        [2.2, 2.3, 2.6],
        [-2.4, 5.9, 3.4],
      ],
      [0.2, 0.12, 0.16],
      8,
    ),
    C.steel,
    null,
    0.25,
    0.85,
  );
  A(sphere(0.95, 16, 10), C.steel, { t: [-3.0, 6.4, 3.5], s: [1.15, 0.36, 0.8], r: [0, 0, -0.65] }, 0.25, 0.85);
});
/** A cowbell from Blénoir's cow, who was larger than most. */
put('cowbell', (A) => {
  for (const s of [1, -1]) {
    A(
      tube(
        [
          [s * 3.4, 0, 1.4],
          [s * 2.5, 6.4, 0],
        ],
        0.24,
        8,
      ),
      C.wood,
    );
    A(
      tube(
        [
          [s * 3.4, 0, -1.4],
          [s * 2.5, 6.4, 0],
        ],
        0.24,
        8,
      ),
      C.wood,
    );
  }
  A(cyl(0.26, 6.2, 9, 0.26, 'x'), C.wood, { t: [0, 6.4, 0] });
  A(
    extrude(
      [
        [-1.0, 0],
        [-0.8, 0.5],
        [0.8, 0.5],
        [1.0, 0],
        [0.7, 0],
        [0.55, 0.28],
        [-0.55, 0.28],
        [-0.7, 0],
      ],
      -0.4,
      0.4,
    ),
    C.wine,
    { t: [0, 5.75, 0] },
  );
  A(
    lathe(
      [
        [0.95, 1.95],
        [1.1, 1.8],
        [2.4, 1.55],
        [4.6, 1.15],
        [5.5, 0.9],
        [5.8, 0.4],
        [5.85, 0.01],
      ],
      26,
      40,
    ),
    '#c99a3c',
    { r: [0, 0, HP], s: [1, 1, 0.78] },
    0.3,
    0.85,
  );
  A(
    tube(
      circle(0, 0, 1.92, 28).map((p) => [p[0], 1.0, p[1] * 0.78]),
      0.12,
      6,
      true,
    ),
    '#a87a28',
    null,
    0.3,
    0.85,
  );
  A(sphere(0.55, 12, 8), C.iron, { t: [0, 0.75, 0] }, 0.4, 0.6);
  A(cyl(0.5, 0.05, 20, 0.5, 'z'), C.white, { t: [0, 3.3, 1.1], r: [-0.12, 0, 0] });
  A(
    tube(
      circle(0, 0, 0.3, 14).map((p) => [p[0], p[1] + 3.3, 1.2]),
      0.06,
      5,
      true,
    ),
    C.red,
  );
});

// ---- landmarks in Italy ----------------------------------------------------------------------------------------------
/** La Torre di Formaggio: seven wheels of cheese, stacked in a hurry. */
put('cheesetower', (A, glow, m) => {
  const lean = 0.095,
    g = new Mesh();
  const add = (q, col, t, r = 0.6) => g.add(q.paint(col, r, 0), xf(t));
  let y = 0;
  const L = [5.2, 5.0, 4.9, 4.7, 4.5, 4.3, 3.7];
  L.forEach((r, k) => {
    const h = k === 6 ? 2.8 : 3.4;
    if (k === 4) {
      // somebody took a wedge
      const pts = [[0, 0]];
      for (let i = 0; i <= 26; i++) {
        const a = 0.55 + (i / 26) * (TAU - 1.0);
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      add(extrude(pts, 0.1, h - 0.1, [], 30), C.cheese, { t: [0, y, 0], r: [-HP, 0, 0] });
    } else add(cyl(r - 0.05, h - 0.2, 34, r - 0.05), k % 2 ? C.cheese : '#f4d77e', { t: [0, y + h / 2, 0] });
    if (k !== 4)
      for (const q of [0.12, h - 0.12])
        add(
          tube(
            circle(0, 0, r, 36).map((p) => [p[0], y + q, p[1]]),
            0.22,
            7,
            true,
          ),
          C.rind,
          {},
        );
    const n = 13;
    if (k !== 4)
      ring(
        n,
        r + 0.02,
        (a, x, z) => {
          add(cyl(0.24, h - 0.5, 9, 0.24), '#fbeec2', { t: [x * 1.045, y + h / 2, z * 1.045] });
          add(sphere(0.42, 9, 6), '#fbeec2', { t: [x * 1.045, y + h - 0.32, z * 1.045], s: [1, 0.5, 1] });
        },
        k * 0.2,
      );
    ring(
      6,
      r - 0.1,
      (a, x, z, i) =>
        add(sphere(0.34 + (i % 3) * 0.12, 9, 7), '#c98f3a', { t: [x, y + h * (0.35 + (i % 2) * 0.3), z], s: [1, 1, 1] }),
      k * 0.7 + 0.2,
    );
    y += h;
  });
  add(cyl(3.9, 0.3, 30, 3.9), C.rind, { t: [0, y + 0.1, 0] });
  add(cyl(0.06, 4.0, 6), C.white, { t: [0, y + 2, 0] });
  add(
    extrude(
      [
        [0, 0],
        [2.2, 0],
        [2.2, 1.3],
        [0, 1.3],
      ],
      -0.02,
      0.02,
    ),
    C.basil,
    { t: [0, y + 2.6, 0], s: [0.34, 1, 1] },
  );
  add(
    extrude(
      [
        [0, 0],
        [2.2, 0],
        [2.2, 1.3],
        [0, 1.3],
      ],
      -0.02,
      0.02,
    ),
    C.white,
    { t: [0.75, y + 2.6, 0], s: [0.34, 1, 1] },
  );
  add(
    extrude(
      [
        [0, 0],
        [2.2, 0],
        [2.2, 1.3],
        [0, 1.3],
      ],
      -0.02,
      0.02,
    ),
    C.red,
    { t: [1.5, y + 2.6, 0], s: [0.34, 1, 1] },
  );
  A(cyl(6.4, 0.8, 32, 6.2), C.white, { t: [0, 0.3, 0] });
  m.add(g, xf({ t: [0, 0.5, 0], r: [0, 0, -lean] }));
  for (let i = 0; i < 6; i++) glow(sphere(0.2, 7, 5), C.lamp, { t: [Math.sin(i * 1.05) * 6.1, 0.9, Math.cos(i * 1.05) * 6.1] });
});
/** Il Colapasta: an arena shaped like a colander. Two openings, along z; two handles, along x. */
put('colander', (A, glow, m) => {
  const N = 72,
    gap = 0.23, // half the opening, in radians
    prof = [
      [21.5, 0],
      [22.6, 2.4],
      [24.2, 5.2],
      [26.2, 8.0],
      [27.0, 8.6],
    ],
    wall = (flip, off) => {
      const g = new Mesh();
      for (const c of [0, PI]) {
        const rows = prof.map(([r, y]) => {
          const row = [];
          for (let i = 0; i <= N / 2; i++) {
            const a = c + gap + (i / (N / 2)) * (PI - gap * 2);
            row.push(g.vert([Math.sin(a) * (r + off), y, Math.cos(a) * (r + off)], [0, 1, 0]));
          }
          return row;
        });
        for (let j = 0; j < rows.length - 1; j++)
          for (let i = 0; i < N / 2; i++)
            flip
              ? g.quad(rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1])
              : g.quad(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]);
      }
      return g.smooth(50);
    };
  A(wall(false, 0.25), '#cfd4d8', null, 0.26, 0.85);
  A(wall(true, -0.05), '#c2c8cd', null, 0.3, 0.8);
  for (const c of [0, PI]) {
    const rim = [];
    for (let i = 0; i <= 40; i++) {
      const a = c + gap + (i / 40) * (PI - gap * 2);
      rim.push([Math.sin(a) * 27.1, 8.6, Math.cos(a) * 27.1]);
    }
    A(tube(rim, 0.42, 7), C.steel, null, 0.22, 0.9);
    for (const e of [0, 40]) {
      const a = c + gap + (e / 40) * (PI - gap * 2);
      A(
        tube(
          prof.map(([r, y]) => [Math.sin(a) * (r + 0.1), y, Math.cos(a) * (r + 0.1)]),
          0.36,
          7,
        ),
        C.steel,
        null,
        0.22,
        0.9,
      );
      glow(sphere(0.4, 9, 7), C.lamp, { t: [Math.sin(a) * 27.1, 9.4, Math.cos(a) * 27.1] });
    }
  }
  // holes, in three rows
  for (const [r, y, tilt, n, q] of [
    [22.05, 1.5, 0.42, 34, 0.42],
    [23.35, 3.9, 0.52, 34, 0.5],
    [25.1, 6.6, 0.64, 34, 0.56],
  ])
    ring(n, 1, (a, x, z) => {
      const d = Math.min(Math.abs(Math.sin(a)) < 0.3 ? 0 : 1, 1);
      if (!d) return;
      for (const s of [1, -1])
        A(cyl(q, 0.1, 10, q, 'z'), '#20242a', {
          t: [x * (r + (s > 0 ? 0.34 : -0.14)), y, z * (r + (s > 0 ? 0.34 : -0.14))],
          r: [tilt, a, 0],
        });
    });
  for (const s of [1, -1])
    A(
      tube(
        spline(
          [
            [s * 26.6, 7.6, -5],
            [s * 32.5, 8.4, -3.8],
            [s * 33.4, 8.6, 0],
            [s * 32.5, 8.4, 3.8],
            [s * 26.6, 7.6, 5],
          ],
          16,
        ),
        0.55,
        8,
      ),
      C.steel,
      null,
      0.22,
      0.9,
    );
  // seats made of penne, and what is left of lunch
  for (const c of [0, PI])
    for (let i = 0; i < 13; i++) {
      const a = c + 0.42 + (i / 12) * (PI - 0.84);
      A(cyl(0.5, 2.6, 10, 0.5, 'x'), i % 2 ? C.noodle : '#ecc968', {
        t: [Math.sin(a) * 19.6, 0.5, Math.cos(a) * 19.6],
        r: [0, a, 0],
      });
    }
  void m;
});
/** Capo Forchetta: a fork planted by a giant who meant to come back. */
put('fork', (A, glow) => {
  forkShape(A, 27, [0, 14.2, 0], [0.05, 0.3, -0.07], C.steel, true);
  twirl(A, 4.6, 1.5, 0.5, 9.0, 6, 0.42, [0, 0, 0], 4);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      pts = [];
    for (let k = 0; k <= 12; k++) {
      const f = k / 12,
        q = a + f * 1.9;
      pts.push([Math.sin(q) * (3.6 + f * 4.6), 0.5 + Math.sin(f * PI) * 1.3 * (1 - f) + 0.1, Math.cos(q) * (3.6 + f * 4.6)]);
    }
    A(tube(pts, 0.36, 7), i % 2 ? C.noodle : '#ecc968', null, 0.55);
  }
  A(cyl(8.8, 0.5, 36, 8.6), C.white, { t: [0, 0.2, 0] }, 0.35);
  A(sphere(3.1, 22, 12), C.sauce, { t: [0.5, 8.9, 0.6], s: [1.15, 0.5, 1.1] }, 0.3);
  for (const [x, y, z, r] of [
    [2.2, 9.4, 1.4, 1.25],
    [-1.6, 9.6, 1.7, 1.1],
    [0.4, 9.7, -2.1, 1.15],
    [5.2, 1.4, 3.2, 1.1],
    [-5.6, 1.4, -1.2, 1.2],
  ])
    A(sphere(r, 14, 10), C.meat, { t: [x, y, z] }, 0.96);
  for (const a of [0.4, 1.6, 3.9])
    A(
      extrude(
        [
          [0, 0],
          [0.9, 0.7],
          [1.1, 1.7],
          [0.2, 1.3],
          [-0.1, 0.6],
        ],
        -0.04,
        0.04,
      ),
      C.basil,
      { t: [Math.sin(a) * 1.4, 10.2, Math.cos(a) * 1.4], r: [-0.7, a, 0] },
    );
  for (let i = 0; i < 6; i++) glow(sphere(0.22, 7, 5), C.lamp, { t: [Math.sin(i * 1.05) * 9.0, 0.5, Math.cos(i * 1.05) * 9.0] });
});
/** Parmesan, straight out of the quarry. */
put('cheesewheels', (A, _, m, R) => {
  const wheel = (x, y, z, r, h, ry, up) => {
    const q = up ? [0, ry, 0] : [HP, ry, 0];
    A(
      lathe(
        [
          [-h / 2, r * 0.985],
          [-h / 2 + 0.12, r],
          [h / 2 - 0.12, r],
          [h / 2, r * 0.985],
        ],
        26,
        30,
      ),
      '#d9a54a',
      { t: [x, y, z], r: up ? [0, 0, HP] : [0, ry + HP, 0] },
    );
    for (const s of [1, -1])
      A(cyl(r * 0.985, 0.06, 26), '#e7bb62', {
        t: up ? [x, y + (s * h) / 2, z] : [x + (Math.sin(ry) * s * h) / 2, y, z + (Math.cos(ry) * s * h) / 2],
        r: q,
      });
    void R;
  };
  wheel(0, 0.75, 0, 2.2, 1.5, 0, true);
  wheel(0.2, 2.25, 0.1, 2.2, 1.5, 0.4, true);
  wheel(-0.1, 3.75, -0.1, 2.2, 1.5, 0.9, true);
  wheel(4.9, 0.75, 0.6, 2.2, 1.5, 0, true);
  wheel(5.0, 2.25, 0.5, 2.2, 1.5, 0.3, true);
  wheel(-4.6, 2.1, 1.0, 2.2, 1.5, 0.5, false);
  // blocks of marble that only look like cheese
  for (const [x, y, z, w, h, d, r] of [
    [1.6, 0.9, 5.2, 3.2, 1.8, 2.2, 0.2],
    [-2.6, 0.8, 5.8, 2.6, 1.6, 2.0, -0.3],
    [0.4, 2.5, 5.4, 2.4, 1.4, 1.8, 0.5],
  ]) {
    A(B(w, h, d, 0.06), '#f1efe9', { t: [x, y, z], r: [0, r, 0] }, 0.5);
    for (let i = 0; i < 2; i++) A(B(w * 0.8, 0.05, d * 1.01), '#c9cdd2', { t: [x, y + (i - 0.5) * h * 0.4, z], r: [0, r, 0.12] });
  }
});
put('crane', (A, glow) => {
  A(B(3.6, 0.8, 3.6), C.stone2, { t: [0, 0.4, 0] });
  A(
    tube(
      [
        [0, 0.6, 0],
        [0, 15, 0],
      ],
      0.36,
      8,
    ),
    C.lemon,
  );
  A(
    tube(
      [
        [0, 2.2, 0.3],
        [0, 14.4, 12.6],
      ],
      0.26,
      8,
    ),
    C.lemon,
  );
  A(
    tube(
      [
        [0, 15, 0],
        [0, 14.4, 12.6],
      ],
      0.06,
      5,
    ),
    C.iron,
  );
  A(
    tube(
      [
        [0, 15, 0],
        [2.8, 0.6, -5.4],
      ],
      0.05,
      5,
    ),
    C.iron,
  );
  A(
    tube(
      [
        [0, 15, 0],
        [-2.8, 0.6, -5.4],
      ],
      0.05,
      5,
    ),
    C.iron,
  );
  A(
    tube(
      [
        [0, 14.4, 12.6],
        [0, 5.6, 12.6],
      ],
      0.05,
      5,
    ),
    C.iron,
  );
  A(B(2.4, 1.6, 1.8, 0.05), '#f1efe9', { t: [0, 4.4, 12.6], r: [0, 0.4, 0] }, 0.5);
  A(B(2.0, 2.0, 2.2), C.red, { t: [0, 1.8, -1.2] });
  glow(B(1.4, 0.7, 0.05), '#ffd890', { t: [0, 2.2, -0.08] });
});
/** I Grissini: breadsticks in a glass, or seven family towers. Depends whom you ask. */
put('grissini', (A) => {
  A(cyl(4.4, 0.5, 28, 4.2), C.white, { t: [0, 0.25, 0] }, 0.35);
  A(
    lathe(
      [
        [0.4, 2.7],
        [3.2, 3.1],
        [6.6, 3.5],
        [6.6, 3.3],
        [3.2, 2.9],
        [0.6, 2.5],
      ],
      30,
      30,
    ),
    '#cfe0e4',
    { r: [0, 0, HP] },
    0.12,
    0.2,
  );
  for (const y of [1.4, 4.8])
    A(
      tube(
        circle(0, 0, 2.86 + y * 0.1, 30).map((p) => [p[0], y, p[1]]),
        0.1,
        6,
        true,
      ),
      C.red,
    );
  [15.5, 12, 17.5, 10.5, 14, 11.5, 16].forEach((h, i) => {
    const a = i * 0.898,
      r = i === 6 ? 0 : 1.7,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      lx = Math.sin(a) * r * 0.07,
      lz = Math.cos(a) * r * 0.07,
      pts = [],
      rad = [];
    for (let k = 0; k <= 14; k++) {
      const f = k / 14;
      pts.push([x + lx * h * f, 0.6 + h * f, z + lz * h * f]);
      rad.push(0.52 * (1 + 0.12 * Math.sin(k * 2.1 + i)) * (k === 0 || k === 14 ? 0.7 : 1));
    }
    A(tube(pts, rad, 10), i % 2 ? '#d79f55' : '#c98d42');
    for (let k = 0; k < 9; k++) {
      const f = 0.45 + (k / 9) * 0.5,
        q = k * 2.4;
      A(sphere(0.1, 6, 4), '#f6ecd0', {
        t: [x + lx * h * f + Math.sin(q) * 0.52, 0.6 + h * f, z + lz * h * f + Math.cos(q) * 0.52],
      });
    }
  });
});
/** Villa Tiramisù, five layers and a roof terrace. */
put('tiramisu', (A, glow, m, R) => {
  const L = [
    [22, 15, 2.6, '#a8703c'],
    [21.4, 14.4, 1.5, '#fbf3de'],
    [21, 14, 2.6, '#9c6533'],
    [20.4, 13.4, 1.5, '#fbf3de'],
  ];
  let y = 0;
  L.forEach(([w, d, h, col], k) => {
    A(B(w, h, d, 0.3), col, { t: [0, y + h / 2, 0] });
    if (k % 2 === 0) {
      for (let i = 0; i < 10; i++)
        for (const s of [1, -1]) {
          if (k === 0 && s > 0 && (i === 4 || i === 5)) continue;
          A(B(w / 10 - 0.16, h * 0.84, 0.5, 0.2), i % 2 ? '#c08a4e' : '#b67f45', {
            t: [-w / 2 + (i + 0.5) * (w / 10), y + h / 2, (s * d) / 2],
          });
          if ((i + k) % 3 === 0 && s > 0)
            glow(B(0.9, 1.1, 0.1), '#ffd890', { t: [-w / 2 + (i + 0.5) * (w / 10), y + h / 2, (s * d) / 2 + 0.28] });
        }
      for (let i = 0; i < 6; i++)
        for (const s of [1, -1])
          A(B(0.5, h * 0.84, d / 6 - 0.16, 0.2), i % 2 ? '#c08a4e' : '#b67f45', {
            t: [(s * w) / 2, y + h / 2, -d / 2 + (i + 0.5) * (d / 6)],
          });
    }
    y += h;
  });
  A(B(20.6, 0.3, 13.6, 0.1), '#5a3620', { t: [0, y + 0.1, 0] }, 0.96);
  // whipped cream around the edge, strawberries on top, a glass room for the view
  for (let i = 0; i < 12; i++)
    for (const s of [1, -1])
      A(
        lathe(
          [
            [0, 0.72],
            [0.3, 0.7],
            [0.7, 0.42],
            [1.05, 0.05],
          ],
          9,
          50,
        ),
        '#fffaf0',
        { t: [-9.6 + i * 1.745, y + 0.2, s * 6.2], r: [0, 0, HP] },
      );
  A(B(7.4, 2.8, 5.4), '#c9dde2', { t: [-3.4, y + 1.6, -0.6] }, 0.12, 0.25);
  A(B(8.2, 0.3, 6.2, 0.1), C.white, { t: [-3.4, y + 3.1, -0.6] });
  for (const [x, z] of [
    [4.4, -1.2],
    [6.4, 1.0],
    [4.0, 2.0],
  ]) {
    A(sphere(0.95, 14, 10), C.red, { t: [x, y + 1.1, z], s: [1, 1.25, 1] }, 0.35);
    A(cyl(0.7, 0.24, 7, 0.1), C.leaf, { t: [x, y + 2.15, z] });
  }
  A(extrude(archway(0, 2.4, 1.3), 0, 0.5), C.lime, { t: [0, 0, 7.4] });
  A(extrude(archway(0, 1.8, 1.2), 0, 0.6), C.bottle, { t: [0, 0, 7.4] });
  for (const s of [1, -1])
    for (let i = 0; i < 3; i++) {
      A(cyl(0.42, 0.8, 10, 0.56), C.tile, { t: [s * (3 + i * 3.2), 0.4, 9.6] });
      A(sphere(0.62, 9, 7), C.leaf, { t: [s * (3 + i * 3.2), 1.4, 9.6], s: [1, 1.5, 1] });
    }
  void R;
});
/** A fishing platform on stilts, which is also the best table on the coast. Stands on water; deck 4 m up. */
put('trabocco', (A, glow, m, R) => {
  for (const x of [-4, 0, 4])
    for (const z of [-3.4, 0, 3.4])
      A(
        tube(
          [
            [x * 1.1 + R.range(-0.2, 0.2), -7, z * 1.1],
            [x, 4, z],
          ],
          0.16,
          6,
        ),
        C.dark,
      );
  for (const z of [-3.4, 3.4])
    for (const s of [1, -1])
      A(
        tube(
          [
            [-4, 0.6, z],
            [4, 3.6, z],
          ].map(([x, y, q]) => [x * s, y, q]),
          0.09,
          5,
        ),
        C.dark,
      );
  for (let i = 0; i < 11; i++) A(B(0.86, 0.1, 8.4), i % 2 ? '#a48560' : '#957650', { t: [-4.4 + i * 0.88, 4.05, 0] });
  gable(A, 4.6, 2.5, 5.0, 1.0, '#8fb8bd', '#a9753f', [-1.8, 4.1, -0.4], 0.5, HP);
  glow(B(1.2, 1.0, 0.05), '#ffd890', { t: [-3.0, 5.6, 1.94] });
  A(B(0.95, 1.9, 0.08), C.red, { t: [-0.9, 5.05, 1.92] });
  for (const [x, z, a] of [
    [2.8, 2.6, 0.5],
    [3.4, -2.2, 1.2],
    [-4.2, 3.2, -0.6],
  ]) {
    A(
      tube(
        [
          [x, 3.4, z],
          [x + Math.sin(a) * 11, 10.5, z + Math.cos(a) * 11],
        ],
        [0.12, 0.05],
        6,
      ),
      C.dark,
    );
    A(
      tube(
        [
          [x, 9.6, z],
          [x + Math.sin(a) * 11, 10.5, z + Math.cos(a) * 11],
        ],
        0.025,
        4,
      ),
      C.iron,
    );
    A(
      tube(
        [
          [x, 4, z],
          [x, 9.6, z],
        ],
        0.12,
        6,
      ),
      C.dark,
    );
    A(
      tube(
        [
          [x + Math.sin(a) * 11, 10.5, z + Math.cos(a) * 11],
          [x + Math.sin(a) * 11, 3.4, z + Math.cos(a) * 11],
        ],
        0.02,
        4,
      ),
      C.iron,
    );
    A(cyl(1.6, 0.9, 10, 0.2, 'y', false), '#c9d4cf', { t: [x + Math.sin(a) * 11, 3.1, z + Math.cos(a) * 11], r: [PI, 0, 0] });
  }
  for (const [x, z] of [
    [1.6, 1.4],
    [3.2, 0.2],
    [1.4, -1.6],
  ]) {
    A(cyl(0.45, 0.04, 16), C.white, { t: [x, 4.86, z] });
    gingham(A, 0.95, 0.95, C.red, [x, 4.89, z], 0.16, 0.16);
    A(cyl(0.04, 0.76, 6), C.iron, { t: [x, 4.48, z] });
    for (const s of [1, -1]) A(cyl(0.17, 0.44, 8), C.blue, { t: [x + s * 0.72, 4.32, z] });
  }
  for (let i = 0; i < 8; i++)
    glow(sphere(0.1, 6, 5), i % 2 ? '#ffe2a8' : C.lamp, {
      t: [0.4 + i * 0.52, 7.0 - Math.sin((i / 7) * PI) * 0.4, 3.4 - i * 0.9],
    });
  // gangway to the shore, along +z
  A(B(1.2, 0.1, 22), '#a48560', { t: [0.4, 4.0, 15] });
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) A(cyl(0.08, 10, 5), C.dark, { t: [0.4 + s * 0.55, -0.6, 5.6 + i * 4] });
});
/** Where the oil comes from. */
put('oilfountain', (A) => {
  A(cyl(4.4, 0.4, 28, 4.4), C.stone, { t: [0, 0.2, 0] });
  A(
    lathe(
      [
        [0.4, 3.8],
        [1.2, 4.0],
        [1.2, 3.6],
        [0.7, 3.4],
      ],
      28,
      30,
    ),
    C.stone,
    { r: [0, 0, HP] },
  );
  A(cyl(3.6, 0.05, 28), '#b9a62a', { t: [0, 1.0, 0] }, 0.08, 0.2);
  const g = [0.0, 0.1, 0.42];
  A(
    lathe(
      [
        [0, 0.95],
        [0.2, 1.15],
        [3.0, 1.15],
        [3.8, 0.8],
        [4.4, 0.4],
        [5.6, 0.34],
        [5.6, 0.44],
        [5.9, 0.44],
        [5.9, 0.01],
      ],
      22,
      35,
    ),
    '#5d7a2a',
    { t: [-1.0, 1.3, -0.6], r: [0, 0, HP - 0.72] },
    0.12,
    0.15,
  );
  A(cyl(1.18, 1.6, 22), C.cream, { t: [0.42, 2.55, -0.6], r: [0, 0, -0.72] });
  void g;
  A(
    tube(
      spline(
        [
          [2.78, 5.65, -0.6],
          [3.2, 5.6, -0.3],
          [3.1, 4.0, 0.2],
          [2.6, 1.0, 0.6],
        ],
        14,
      ),
      [0.2, 0.22, 0.2, 0.2, 0.19, 0.19, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.2, 0.24],
      9,
    ),
    '#d1bb35',
    null,
    0.08,
    0.2,
  );
  for (const [x, z, r] of [
    [-2.2, 1.6, 0.62],
    [-1.2, 2.5, 0.55],
    [1.0, 2.5, 0.6],
    [2.4, -1.8, 0.58],
  ]) {
    A(sphere(r, 14, 10), x > 0 ? '#4b5a24' : '#3a2b33', { t: [x, 1.15, z], s: [1, 0.9, 1.25] }, 0.25);
    A(cyl(0.16, 0.08, 10, 0.16, 'z'), '#1d1a18', { t: [x, 1.2, z + r * 1.22] });
  }
});
/** Terme del Brodo: pools of golden broth on white terraces, and the ladle to go with them. */
put('broth', (A, glow) => {
  const pool = (x, y, z, r, k = 1) => {
    A(
      lathe(
        [
          [-1.2, r * 1.12],
          [0.0, r * 1.05],
          [0.34, r],
          [0.34, r * 0.86],
          [0.1, r * 0.82],
        ],
        26,
        40,
      ),
      '#f4efe2',
      { t: [x, y, z], r: [0, 0, HP], s: [1, 1, k] },
    );
    A(cyl(r * 0.9, 0.06, 26), '#e0a83a', { t: [x, y + 0.2, z], s: [1, 1, k] }, 0.06, 0.15);
  };
  pool(0, 2.4, -4.6, 4.2);
  pool(-4.6, 1.5, 0.4, 3.4, 0.9);
  pool(4.0, 1.3, 0.9, 3.7, 0.86);
  pool(-0.6, 0.5, 5.2, 4.4, 0.7);
  for (const [x, y, z, r, c] of [
    [1.0, 2.75, -4.2, 0.42, '#e2782a'],
    [-1.4, 2.75, -5.4, 0.36, '#e2782a'],
    [-4.0, 1.82, 0.9, 0.4, '#7ea03e'],
    [4.6, 1.62, 1.4, 0.44, '#e2782a'],
    [0.6, 0.82, 5.6, 0.4, '#7ea03e'],
  ])
    A(cyl(r, 0.22, 12), c, { t: [x, y, z] });
  for (let i = 0; i < 7; i++)
    A(
      tube(
        circle(0, 0, 0.34, 12).map((p) => [p[0] - 2.6 + i * 0.7, 0.78, p[1] + 4.6 + (i % 2) * 1.2]),
        0.07,
        5,
        true,
      ),
      C.noodle,
    );
  A(
    lathe(
      [
        [0, 0.05],
        [0.12, 1.0],
        [0.55, 1.75],
        [1.15, 2.05],
        [1.15, 1.9],
        [0.6, 1.6],
      ],
      22,
      45,
    ),
    C.steel,
    { t: [0.4, 2.1, -4.8], r: [0, 0, HP] },
    0.22,
    0.9,
  );
  A(
    tube(
      [
        [2.2, 3.2, -5.2],
        [4.4, 7.4, -7.0],
        [5.0, 12.4, -7.6],
        [4.2, 13.4, -7.4],
        [3.6, 12.8, -7.2],
      ],
      [0.3, 0.26, 0.24, 0.24, 0.22],
      9,
    ),
    C.steel,
    null,
    0.22,
    0.9,
  );
  A(B(5.4, 0.16, 2.2), C.pale, { t: [7.6, 0.6, 5.0], r: [0, -0.5, 0] });
  glow(sphere(0.18, 7, 5), C.lamp, { t: [7.6, 2.8, 5.0] });
  A(cyl(0.05, 2.4, 6), C.wood, { t: [7.6, 1.7, 5.0] });
});
/** Two small fishing boats. `afloat` sits in the water. */
const dory = (A, col, trim) => {
  const S = [
      [-2.5, 0.5, 0.85],
      [-1.6, 0.95, 0.6],
      [0, 1.1, 0.5],
      [1.6, 0.82, 0.62],
      [2.7, 0.06, 1.0],
    ],
    g = new Mesh(),
    rows = S.map(([z, w, y]) => [
      [0, -0.45 + (z > 2 ? 0.5 : 0), z * 0.92],
      [w * 0.62, -0.28 + (z > 2 ? 0.4 : 0), z * 0.96],
      [w, y, z],
      [w * 0.86, y, z * 0.97],
      [w * 0.5, 0.02, z * 0.92],
      [0, 0.0, z * 0.9],
    ]);
  for (const s of [1, -1]) {
    const v = rows.map((r) => r.map(([x, y, z]) => g.vert([x * s, y, z], [0, 1, 0])));
    for (let j = 0; j < v.length - 1; j++)
      for (let k = 0; k < 5; k++)
        s > 0
          ? g.quad(v[j][k], v[j][k + 1], v[j + 1][k + 1], v[j + 1][k])
          : g.quad(v[j][k], v[j + 1][k], v[j + 1][k + 1], v[j][k + 1]);
    s > 0
      ? (g.quad(v[0][0], v[0][1], v[0][2], v[0][3]), g.quad(v[0][0], v[0][3], v[0][4], v[0][5]))
      : (g.quad(v[0][3], v[0][2], v[0][1], v[0][0]), g.quad(v[0][5], v[0][4], v[0][3], v[0][0]));
    A(
      tube(
        rows.map((r) => [r[2][0] * s, r[2][1], r[2][2]]),
        0.07,
        6,
      ),
      trim,
    );
  }
  A(g.smooth(35), col, null, 0.5);
  for (const z of [-1.3, 0.2, 1.5]) A(B(z > 1 ? 1.3 : 1.9, 0.07, 0.34), C.pale, { t: [0, 0.38, z] });
};
put('dory', (A) => {
  dory(A, C.blue, C.white);
  A(
    tube(
      [
        [0.4, 0.45, -1.6],
        [0.5, 0.5, 2.0],
      ],
      0.04,
      5,
    ),
    C.pale,
  );
  A(
    tube(
      [
        [-0.4, 0.45, -1.8],
        [-0.3, 0.5, 1.8],
      ],
      0.04,
      5,
    ),
    C.pale,
  );
  for (let i = 0; i < 4; i++) A(sphere(0.16, 8, 6), C.red, { t: [-0.4 + i * 0.26, 0.2, -1.7] });
});
put('dory2', (A) => {
  dory(A, C.red, C.basil);
  A(cyl(0.045, 3.4, 6), C.pale, { t: [0, 1.9, 0.5] });
  A(B(0.5, 0.3, 0.7, 0.05), C.white, { t: [0, 0.6, -1.5] });
  A(
    tube(
      circle(0, 0, 0.32, 14).map((p) => [p[0], 0.24, p[1] - 0.5]),
      0.12,
      6,
      true,
    ),
    '#d8c79a',
  );
});
put(
  'sailboat',
  (A) => {
    dory(A, C.white, C.navy);
    A(cyl(0.06, 7.6, 7), C.pale, { t: [0, 3.9, 0.5] });
    A(
      tube(
        [
          [0, 1.1, 0.4],
          [0, 1.0, -2.6],
        ],
        0.05,
        6,
      ),
      C.pale,
    );
    const sail = (p, col) => {
      const g = new Mesh(),
        a = p.map((q) => g.vert(q, [1, 0, 0]));
      g.tri(a[0], a[1], a[2]);
      g.i.push(a[0], a[2], a[1]);
      A(g, col, null, 0.95);
    };
    sail(
      [
        [0, 1.25, 0.36],
        [0.35, 1.15, -2.5],
        [0, 7.4, 0.42],
      ],
      C.white,
    );
    sail(
      [
        [0, 0.95, 2.6],
        [0.3, 1.2, 0.8],
        [0, 6.4, 0.6],
      ],
      C.blue,
    );
  },
  {},
);
/** Porto Penne thanks the pasta that made it famous. */
put('pennetube', (A) => {
  A(cyl(3.2, 0.7, 24, 3.0), C.stone, { t: [0, 0.35, 0] });
  A(cyl(2.4, 0.5, 24, 2.3), C.white, { t: [0, 0.9, 0] });
  const tubeAt = (l, t, r) => {
    const g = new Mesh(),
      n = 22,
      ro = 0.72,
      ri = 0.56,
      cut = 0.62,
      V = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        k = i % 2 ? 1 : 1.06;
      V.push([
        g.vert([c * ro * k, -l / 2 + s * cut, s * ro * k], [0, 0, 0]),
        g.vert([c * ro * k, l / 2 + s * cut, s * ro * k], [0, 0, 0]),
        g.vert([c * ri, l / 2 + s * cut, s * ri], [0, 0, 0]),
        g.vert([c * ri, -l / 2 + s * cut, s * ri], [0, 0, 0]),
      ]);
    }
    for (let i = 0; i < n; i++) {
      const a = V[i],
        b = V[(i + 1) % n];
      for (let k = 0; k < 4; k++) g.quad(a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]);
    }
    A(g.smooth(35), C.noodle, { t, r }, 0.45);
  };
  tubeAt(5.6, [0, 3.8, 0], [0.15, 0.4, 0.28]);
  tubeAt(4.6, [-0.4, 3.1, 0.5], [0.5, 1.2, -0.62]);
  tubeAt(4.0, [0.5, 2.8, -0.6], [-0.6, 0.2, -0.1]);
});
/** La Polpetta itself. */
put('meatball', (A, glow) => {
  A(cyl(8.6, 0.6, 40, 8.2), C.white, { t: [0, 0.2, 0] }, 0.35);
  A(
    tube(
      circle(0, 0, 8.4, 44).map((p) => [p[0], 0.55, p[1]]),
      0.2,
      6,
      true,
    ),
    C.red,
    null,
    0.4,
  );
  twirl(A, 6.4, 3.2, 0.7, 2.2, 5, 0.42, [0, 0, 0], 4);
  const g = sphere(4.7, 40, 26);
  for (let k = 0; k < g.count; k++) {
    const x = g.p[k * 3],
      y = g.p[k * 3 + 1],
      z = g.p[k * 3 + 2],
      f = 1 + 0.035 * Math.sin(x * 2.1 + y) * Math.sin(z * 2.3 - y * 1.7) + 0.02 * Math.sin(x * 5 + z * 4);
    g.p[k * 3] *= f;
    g.p[k * 3 + 1] *= f;
    g.p[k * 3 + 2] *= f;
  }
  A(g.smooth(80), C.meat, { t: [0, 5.6, 0] }, 0.97);
  // sauce runs down from the top
  A(sphere(4.86, 34, 9, 0, PI * 0.33), C.sauce, { t: [0, 5.66, 0], r: [0, 0, -HP] }, 0.25);
  ring(9, 1, (a, x, z, i) => {
    const l = 2.0 + (i % 3) * 0.9,
      pts = [];
    for (let k = 0; k <= 6; k++) {
      const e = PI * 0.3 + (k / 6) * (l / 4.7);
      pts.push([x * Math.sin(e) * 4.84, 5.66 + Math.cos(e) * 4.84, z * Math.sin(e) * 4.84]);
    }
    A(tube(pts, [0.7, 0.7, 0.62, 0.55, 0.5, 0.5, 0.42], 8), C.sauce, null, 0.25);
  });
  for (const a of [0.3, 2.2, 4.4])
    A(
      extrude(
        [
          [0, 0],
          [0.8, 0.5],
          [1.0, 1.6],
          [0.1, 1.2],
          [-0.2, 0.5],
        ],
        -0.05,
        0.05,
      ),
      C.basil,
      { t: [Math.sin(a) * 0.7, 10.6, Math.cos(a) * 0.7], r: [-1.0, a, 0] },
    );
  for (let i = 0; i < 8; i++)
    glow(sphere(0.2, 7, 5), C.lamp, { t: [Math.sin(i * 0.785) * 8.5, 0.95, Math.cos(i * 0.785) * 8.5] });
});
/** L'Île Flottante, a very French dessert in the middle of Italy. */
put('floating', (A, glow, m, R) => {
  A(
    lathe(
      [
        [-0.3, 7.6],
        [0.5, 9.4],
        [1.5, 10.2],
        [1.5, 9.8],
        [0.7, 8.8],
      ],
      44,
      35,
    ),
    C.white,
    { r: [0, 0, HP] },
    0.3,
  );
  A(
    tube(
      circle(0, 0, 10.05, 48).map((p) => [p[0], 1.5, p[1]]),
      0.16,
      6,
      true,
    ),
    C.blue,
    null,
    0.3,
  );
  A(cyl(9.3, 0.1, 44), '#f8dd8a', { t: [0, 0.95, 0] }, 0.15);
  for (const [x, y, z, r] of [
    [0, 2.4, 0, 4.2],
    [2.6, 2.2, 1.4, 2.8],
    [-2.8, 2.1, 1.0, 2.9],
    [0.4, 2.2, -2.8, 2.7],
    [0.2, 4.4, 0.2, 2.8],
    [1.4, 4.2, 1.6, 1.8],
    [-1.4, 4.4, -0.9, 1.9],
    [0, 6.2, 0, 1.5],
  ])
    A(sphere(r, 20, 14), '#fffdf6', { t: [x, y, z], s: [1, 0.72, 1] }, 0.95);
  A(cyl(0.1, 1.2, 8, 0.7), '#fffdf6', { t: [0.1, 7.5, 0] });
  // caramel thread
  const pts = [];
  for (let i = 0; i <= 70; i++) {
    const f = i / 70,
      a = f * 26,
      r = 1.2 + f * 3.8;
    pts.push([Math.sin(a) * r, 7.0 - f * f * 3.6 + Math.sin(a * 3) * 0.2, Math.cos(a) * r]);
  }
  A(tube(pts, 0.1, 5), '#b8671f', null, 0.15, 0.2);
  for (let i = 0; i < 9; i++)
    A(sphere(0.3, 7, 5), '#dba95c', {
      t: [Math.sin(i * 2.4) * R.range(4.5, 8), 1.15, Math.cos(i * 2.4) * R.range(4.5, 8)],
      s: [1.4, 0.4, 0.8],
    });
  glow(sphere(0.2, 7, 5), C.lamp, { t: [10.2, 2.0, 0] });
  A(cyl(0.05, 1.2, 6), C.iron, { t: [10.2, 1.4, 0] });
});

// ---- machines to race ---------------------------------------------------------------------------------------------------
/** La Fuggitiva: a wheel of cheese on the run. The axle is x; the center is the origin. */
put('bigcheese', (A) => {
  A(
    lathe(
      [
        [-1.25, 3.1],
        [-1.1, 3.3],
        [1.1, 3.3],
        [1.25, 3.1],
      ],
      40,
      30,
    ),
    '#d9a54a',
    null,
    0.6,
  );
  for (const s of [1, -1]) {
    A(cyl(3.12, 0.06, 40, 3.12, 'x'), '#ecc169', { t: [s * 1.25, 0, 0] }, 0.6);
    A(
      tube(
        circle(0, 0, 2.7, 36).map((p) => [s * 1.29, p[0], p[1]]),
        0.07,
        5,
        true,
      ),
      C.rind,
    );
    for (let i = 0; i < 9; i++)
      A(cyl(0.18 + (i % 3) * 0.1, 0.05, 10, 0.18 + (i % 3) * 0.1, 'x'), '#a8742c', {
        t: [s * 1.29, Math.sin(i * 2.4) * (0.6 + (i % 4) * 0.55), Math.cos(i * 2.4) * (0.6 + (i % 4) * 0.55)],
      });
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    A(B(1.7 - (i % 3) * 0.4, 0.05, 0.2), C.rind, { t: [0, Math.cos(a) * 3.31, Math.sin(a) * 3.31], r: [a, 0, 0] });
  }
  A(B(1.3, 0.05, 1.5), C.red, { t: [0, 3.32, 0] });
});
/** Its stand at the top of the pass. */
put('cheesestand', (A) => {
  for (const s of [1, -1]) {
    A(
      tube(
        [
          [s * 1.9, 0, 2.6],
          [s * 1.7, 1.6, 0],
          [s * 1.9, 0, -2.6],
        ],
        0.2,
        7,
      ),
      C.wood,
    );
    A(B(0.3, 0.3, 5.0), C.dark, { t: [s * 1.7, 0.2, 0] });
  }
  A(B(4.2, 0.24, 0.3), C.dark, { t: [0, 0.2, 2.4] });
  A(B(4.2, 0.24, 0.3), C.dark, { t: [0, 0.2, -2.4] });
  A(cyl(0.06, 3.2, 6), C.wood, { t: [3.4, 1.6, 1.4] });
  A(B(1.9, 1.1, 0.1, 0.03), C.white, { t: [3.4, 2.8, 1.48] });
  A(cyl(0.34, 0.12, 18, 0.34, 'z'), C.cheese, { t: [3.0, 2.8, 1.52] });
  A(
    extrude(
      [
        [0, 0.08],
        [0.5, 0.08],
        [0.5, 0.24],
        [0.8, 0],
        [0.5, -0.24],
        [0.5, -0.08],
        [0, -0.08],
      ],
      0,
      0.06,
    ),
    C.red,
    { t: [3.45, 2.8, 1.54], r: [0, 0, -0.35] },
  );
});
/** Il Mestolo Volante, a wooden runabout with far too much engine. Bow at +z, waterline at y = 0. */
put('speedboat', (A, glow) => {
  const st = [
      [-4.4, 1.25, 0.95, -0.35],
      [-2.0, 1.45, 0.92, -0.45],
      [0.6, 1.42, 0.98, -0.45],
      [2.8, 1.05, 1.16, -0.32],
      [4.4, 0.5, 1.34, 0.1],
      [5.2, 0.03, 1.46, 0.75],
    ],
    hull = new Mesh(),
    deck = new Mesh();
  for (const s of [1, -1]) {
    const v = st.map(([z, w, y, k]) => [
      hull.vert([0, k, z], [0, 1, 0]),
      hull.vert([w * 0.86 * s, k * 0.35, z], [0, 1, 0]),
      hull.vert([w * s, y, z], [0, 1, 0]),
    ]);
    for (let j = 0; j < v.length - 1; j++)
      for (let k = 0; k < 2; k++)
        s > 0
          ? hull.quad(v[j][k], v[j][k + 1], v[j + 1][k + 1], v[j + 1][k])
          : hull.quad(v[j][k], v[j + 1][k], v[j + 1][k + 1], v[j][k + 1]);
    s > 0 ? hull.tri(v[0][0], v[0][2], v[0][1]) : hull.tri(v[0][0], v[0][1], v[0][2]);
    const d = st.map(([z, w, y]) => [deck.vert([0, y + 0.06, z], [0, 1, 0]), deck.vert([w * s, y, z], [0, 1, 0])]);
    for (let j = 0; j < d.length - 1; j++)
      s > 0 ? deck.quad(d[j][0], d[j + 1][0], d[j + 1][1], d[j][1]) : deck.quad(d[j][0], d[j][1], d[j + 1][1], d[j + 1][0]);
    A(
      tube(
        st.map(([z, w, y]) => [w * s, y + 0.02, z]),
        0.06,
        6,
      ),
      C.steel,
      null,
      0.25,
      0.85,
    );
  }
  A(hull.smooth(35), '#8a3f1e', null, 0.22, 0.1);
  A(deck.smooth(35), '#b5652f', null, 0.2, 0.1);
  for (let i = -3; i <= 3; i++) A(B(0.03, 0.03, 4.0), C.cream, { t: [i * 0.2, 1.24, 3.0], r: [-0.1, 0, 0] });
  A(B(2.0, 0.24, 2.4, 0.1), C.cream, { t: [0, 0.96, -0.4] });
  A(B(1.9, 0.5, 0.3, 0.1), C.red, { t: [0, 1.2, -1.2] });
  A(B(1.9, 0.3, 0.7, 0.1), C.red, { t: [0, 1.06, -0.8] });
  A(B(2.0, 0.55, 0.05), '#cfe6ea', { t: [0, 1.36, 0.86], r: [-0.5, 0, 0] }, 0.08, 0.2);
  A(B(1.5, 0.7, 1.5, 0.15), C.steel, { t: [0, 1.2, -2.7] }, 0.25, 0.85);
  for (const s of [1, -1])
    for (let k = 0; k < 4; k++)
      A(
        tube(
          [
            [s * 0.6, 1.4, -2.2 - k * 0.3],
            [s * 1.0, 1.7, -2.4 - k * 0.3],
            [s * 1.15, 1.6, -3.2 - k * 0.24],
          ],
          0.07,
          6,
        ),
        C.steel,
        null,
        0.25,
        0.85,
      );
  A(sphere(0.2, 10, 8), C.dough, { t: [0.4, 1.66, -0.7] });
  A(sphere(0.23, 10, 6, 0, HP), C.red, { t: [0.4, 1.68, -0.7], r: [0, 0, -HP] });
  A(B(0.5, 0.5, 0.3, 0.1), C.navy, { t: [0.4, 1.3, -0.72] });
  A(cyl(0.04, 1.6, 6), C.steel, { t: [0, 1.7, -4.2], r: [-0.2, 0, 0] });
  A(B(0.03, 0.5, 0.8), C.basil, { t: [0, 2.2, -4.7] });
  glow(sphere(0.1, 7, 5), '#fff0c0', { t: [0, 1.62, 4.6] });
});

const W = writer();
const only = process.argv[3]?.split(',');
/** Models that hang in the air: no contact shadow from the ground. */
const AIR = [
  'wheelring',
  'gondola',
  'balloon',
  'basket',
  'sails',
  'cabin',
  'bigcheese',
  'speedboat',
  'dory',
  'dory2',
  'sailboat',
  'trabocco',
];
for (const [id, { m }] of Object.entries(P)) {
  if (only && !only.includes(id)) continue;
  let g = m;
  if (id === 'balloon') {
    // gingham, blue on one half and red on the other, with a noodle around the middle
    const pr = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pr.push([t * 15, Math.max(0.02, i === 0 ? 1.3 : 7.2 * Math.pow(Math.sin(Math.min(1, t * 0.78 + 0.13) * PI), 0.8))]);
    }
    g = new Mesh();
    for (let k = 0; k < 16; k++)
      for (let i = 0; i < 14; i++) {
        const mix = (k % 2) + (i % 2),
          c = i === 6 ? C.noodle : mix === 0 ? C.white : k < 8 ? (mix === 1 ? '#9db0d6' : C.blue) : mix === 1 ? '#e6a19b' : C.red;
        g.add(lathe([pr[i], pr[i + 1]], 2, 80, PI / 8, (k * PI) / 8).paint(c, 0.85, 0), xf({ t: [0, 3.4, 0], r: [0, 0, HP] }));
      }
    g.smooth(80);
  }
  let span = 0;
  for (let k = 0; k < g.count * 3; k++) span = Math.max(span, Math.abs(g.p[k]));
  const big = span > 7;
  bakeAO([g], [], { rays: big ? 24 : 28, dist: span > 18 ? 6 : big ? 4 : 1.2, floor: !AIR.includes(id) });
  const T = g.i.length / 3;
  const g0 = T > 12000 ? simplifyMesh(g, 12000 / T, 0.002) : g;
  W.put(`${id}_0`, g0, 'prop');
  const g1 = T > 500 ? simplifyMesh(g, Math.max(0.12, Math.min(0.3, 900 / T)), 0.03) : g;
  W.put(`${id}_1`, g1, 'prop');
  console.log(id.padEnd(13), T, g0.i.length / 3, g1.i.length / 3, span.toFixed(1));
}
fs.mkdirSync(path.join(src, 'assets'), { recursive: true });
const size = await W.save(process.argv[4] || path.join(src, 'assets/props.glb'));
console.log(`props.glb ${(size / 1024).toFixed(0)} KB`);
