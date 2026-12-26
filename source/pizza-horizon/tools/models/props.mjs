// Landmarks, fairground gear, the railway, the gondola and roadside props of Timber County -> props.glb.
// Usage: node tools/models/props.mjs <entry-folder>. Meters; the front of a prop looks at +z.
import path from 'node:path';
import fs from 'node:fs';
import { Mesh, box, cyl, lathe, sphere, tube, extrude, xf, lerp, circle, spline } from './kit.mjs';
import { bakeAO, simplifyMesh, writer } from './build.mjs';
import { rng } from '../../src/core/math.js';
const entry = process.argv[2] || 'timber-county';
const src = path.resolve(import.meta.dirname, '../../src/series', entry);
const P = {};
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
const HP = Math.PI / 2;
const C = {
  red: '#a8392a',
  rust: '#c4623a',
  gold: '#e0a53a',
  cream: '#f1e6cc',
  spruce: '#2f5a4f',
  night: '#2c4664',
  wood: '#7a5636',
  dark: '#4a3322',
  pale: '#b79a72',
  iron: '#2a2a2c',
  steel: '#b9bdc0',
  stone: '#a39b8e',
  dough: '#e6c78a',
  cheese: '#f2c65a',
  brick: '#a34d38',
  leaf: '#5d7a3a',
  white: '#f4f0e6',
  copper: '#c07a48',
};
/** A round log or post between two points. */
const log = (a, b, r, seg = 7) => tube([a, b], r, seg);
/** Slice of pizza lying flat in x-z: tip at +z, crust at -z. */
const slice = (A, s, t, top = 1) => {
  const M = (g, col, tt, r = 0.8) =>
    A(g, col, { t: [t[0] + tt[0] * s, t[1] + tt[1] * s, t[2] + tt[2] * s], r: tt[3] || [0, 0, 0], s }, r);
  M(
    extrude(
      [
        [-0.5, 0],
        [0.5, 0],
        [0, 1.25],
      ],
      0,
      0.09,
    ),
    C.cheese,
    [0, 0, 0, [HP, 0, 0]],
  );
  M(cyl(0.115, 1.1, 9, 0.115, 'x'), C.dough, [0, 0.0, -0.03]);
  if (top)
    for (const [x, z, r] of [
      [-0.2, 0.22, 0.12],
      [0.17, 0.34, 0.12],
      [-0.03, 0.66, 0.1],
    ])
      M(cyl(r, 0.05, 12), C.red, [x, 0.02, z]);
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

// ---- town and country ------------------------------------------------------------------------------------------
put('church', (A, glow) => {
  gable(A, 9.4, 6.2, 17, 4.6, C.white, '#5b5f62', [0, 0.5, -1]);
  A(B(10, 0.6, 17.6), C.stone, { t: [0, 0.25, -1] });
  A(B(3.6, 11.5, 3.6), C.white, { t: [0, 6.2, 8] });
  A(B(4.1, 0.35, 4.1), C.cream, { t: [0, 11.9, 8] });
  for (const [x, z] of [
    [1.4, 1.4],
    [-1.4, 1.4],
    [1.4, -1.4],
    [-1.4, -1.4],
  ])
    A(B(0.35, 2.4, 0.35), C.white, { t: [x, 13.2, 8 + z] });
  A(cyl(0.7, 1, 12, 0.42), '#b98a3e', { t: [0, 13.3, 8] }, 0.35, 0.8);
  A(B(3.6, 0.3, 3.6), C.cream, { t: [0, 14.5, 8] });
  A(cyl(2.5, 5.6, 4, 0.05), '#5b5f62', { t: [0, 17.4, 8], r: [0, Math.PI / 4, 0] });
  A(B(0.1, 1.3, 0.1), C.iron, { t: [0, 20.7, 8] });
  A(B(0.7, 0.1, 0.1), C.iron, { t: [0, 20.9, 8] });
  A(B(1.9, 3.1, 0.2), C.red, { t: [0, 2.3, 9.86] });
  A(B(2.3, 0.25, 0.35), C.cream, { t: [0, 3.95, 9.86] });
  glow(cyl(0.65, 0.14, 18, 0.65, 'z'), '#ffd68a', { t: [0, 6.6, 9.84] });
  for (const s of [1, -1])
    for (let i = 0; i < 4; i++) {
      glow(B(0.12, 2.7, 1.05), '#ffcf86', { t: [s * 4.72, 3.7, -6.8 + i * 3.6] });
      A(B(0.2, 0.18, 1.4), C.cream, { t: [s * 4.76, 2.2, -6.8 + i * 3.6] });
      A(B(0.2, 0.18, 1.4), C.cream, { t: [s * 4.76, 5.2, -6.8 + i * 3.6] });
    }
  for (let i = 0; i < 3; i++) A(B(3.6 - i * 0.5, 0.2, 0.6), C.stone, { t: [0, 0.1 + i * 0.2, 11.2 - i * 0.45] });
});
/** The pizza stand: a wood-fired oven on a trailer, under a striped roof. */
put('stand', (A, glow, m) => {
  A(B(3.7, 0.16, 1.9, 0.03), C.wood, { t: [0, 0.6, 0.1] });
  for (const x of [-1.25, 1.25]) {
    A(cyl(0.34, 0.2, 16, 0.34, 'x'), C.iron, { t: [x, 0.34, -0.75] });
    A(cyl(0.16, 0.22, 12, 0.16, 'x'), C.gold, { t: [x, 0.34, -0.75] }, 0.4, 0.5);
  }
  A(B(3.7, 0.75, 0.14, 0.02), C.red, { t: [0, 1.0, 1.0] });
  A(B(3.9, 0.09, 0.62, 0.02), C.pale, { t: [0, 1.42, 0.95] });
  for (let i = 0; i < 7; i++) A(B(0.24, 0.62, 0.04), i % 2 ? C.cream : C.gold, { t: [-1.56 + i * 0.52, 1.0, 1.09] });
  // the dome, laid in brick, with the fire inside
  A(sphere(0.98, 20, 10, HP, Math.PI), C.brick, { t: [-0.75, 0.68, -0.05], r: [0, 0, HP] });
  for (let i = 0; i < 3; i++)
    A(
      tube(
        circle(-0.75, -0.05, 0.985 - i * i * 0.075, 26).map((p) => [p[0], 0.95 + i * 0.27, p[1]]),
        0.022,
        5,
        true,
      ),
      '#c98f6a',
    );
  A(B(0.86, 0.6, 0.35, 0.1), '#7d3a2a', { t: [-0.75, 1.0, 0.8] });
  glow(B(0.6, 0.36, 0.05, 0.02), '#ff8a2c', { t: [-0.75, 0.98, 0.985] });
  A(cyl(0.12, 1.7, 9), C.iron, { t: [-0.75, 2.35, -0.35] });
  A(cyl(0.24, 0.12, 10, 0.02), C.iron, { t: [-0.75, 3.26, -0.35] });
  for (const [x, z] of [
    [-1.8, 0.95],
    [1.8, 0.95],
    [-1.8, -0.8],
    [1.8, -0.8],
  ])
    A(cyl(0.05, 2.0, 7), C.wood, { t: [x, 1.65, z] });
  for (let i = 0; i < 9; i++) {
    const x = -1.8 + i * 0.45,
      o = new Mesh();
    const rows = [
      [-1.15, 2.5],
      [0.1, 2.95],
      [1.25, 2.55],
      [1.5, 2.28],
    ].map(([z, y]) => [o.vert([x - 0.225, y, z], [0, 1, 0]), o.vert([x + 0.225, y, z], [0, 1, 0])]);
    for (let k = 0; k < 3; k++) {
      o.quad(rows[k][0], rows[k + 1][0], rows[k + 1][1], rows[k][1]);
      o.i.push(rows[k][0], rows[k + 1][1], rows[k + 1][0], rows[k][0], rows[k][1], rows[k + 1][1]);
    }
    A(o.smooth(50), i % 2 ? C.cream : C.red, null, 0.9);
  }
  // a slice on the roof, lit from below
  slice(A, 1.35, [0, 3.35, -0.35]);
  A(B(2.6, 0.5, 0.08, 0.02), C.dark, { t: [0, 2.98, 1.18] });
  glow(B(2.36, 0.32, 0.1), '#ffcf7a', { t: [0, 2.98, 1.19] });
  A(B(0.8, 0.28, 0.4), C.pale, { t: [0.9, 1.6, 0.8] });
  slice(A, 0.32, [0.72, 1.78, 0.72]);
  slice(A, 0.32, [1.1, 1.78, 0.72]);
  for (const [x, c] of [
    [1.62, C.red],
    [1.5, C.gold],
  ])
    A(cyl(0.04, 0.22, 8, 0.03), c, { t: [x, 1.58, 0.9] }, 0.4);
  for (const x of [-2.9, 2.9]) {
    A(B(1.5, 0.07, 0.7), C.pale, { t: [x, 0.76, 1.9] });
    for (const z of [1.35, 2.45]) A(B(1.5, 0.06, 0.26), C.pale, { t: [x, 0.45, z] });
    for (const s of [-0.5, 0.5]) {
      A(log([x + s, 0, 1.35], [x + s, 0.74, 1.75], 0.035, 5), C.wood);
      A(log([x + s, 0, 2.45], [x + s, 0.74, 2.05], 0.035, 5), C.wood);
      A(log([x + s, 0.42, 1.3], [x + s, 0.42, 2.5], 0.03, 5), C.wood);
    }
  }
});
/** A barn quilt: one painted square on two posts. */
put('board', (A) => {
  for (const x of [-0.95, 0.95]) A(B(0.13, 2.5, 0.13, 0.01), C.wood, { t: [x, 1.25, -0.03] });
  A(B(2.3, 2.3, 0.1, 0.02), C.dark, { t: [0, 1.75, 0] });
  A(B(2.14, 2.14, 0.12), C.cream, { t: [0, 1.75, 0] });
  const T = (pts, col, z = 0.075) =>
    A(
      extrude(
        pts.map(([x, y]) => [x, y + 1.75]),
        -z,
        z,
      ),
      col,
    );
  const q = 0.5;
  for (let k = 0; k < 4; k++) {
    const a = k * HP,
      r = ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    T(
      [
        [0, q],
        [q, q],
        [q, q * 2],
      ].map(r),
      k % 2 ? C.red : C.spruce,
    );
    T(
      [
        [0, q],
        [-q, q],
        [-q, q * 2],
      ]
        .map((p) => r(p))
        .reverse(),
      C.gold,
    );
    T(
      [
        [q, q],
        [q * 2, q],
        [q * 2, q * 2],
        [q, q * 2],
      ].map(r),
      k % 2 ? C.night : C.rust,
    );
  }
  T(
    [
      [-q, 0],
      [0, -q],
      [q, 0],
      [0, q],
    ],
    C.red,
    0.085,
  );
  T(
    [
      [-q * 0.5, 0],
      [0, -q * 0.5],
      [q * 0.5, 0],
      [0, q * 0.5],
    ],
    C.gold,
    0.095,
  );
});
/** Log gateway over the fair road. */
put('gate', (A, glow) => {
  for (const s of [1, -1]) {
    for (const z of [0.35, -0.35]) A(cyl(0.36, 7.8, 10, 0.3), C.wood, { t: [s * 8.6, 3.9, z] });
    A(B(1.9, 1.2, 1.9, 0.12), C.stone, { t: [s * 8.6, 0.6, 0] });
    A(log([s * 8.6, 5.2, 0], [s * 6.6, 7.2, 0], 0.16), C.wood);
    slice(A, 1.2, [s * 8.6, 8.2, -0.5]);
  }
  for (const y of [7.35, 5.6]) A(cyl(0.3, 19, 10, 0.3, 'x'), C.wood, { t: [0, y, 0] });
  A(B(11, 1.45, 0.24, 0.05), C.dark, { t: [0, 6.48, 0.1] });
  A(B(10.6, 1.12, 0.3, 0.03), C.cream, { t: [0, 6.48, 0.1] });
  // a mountain range and a rolling pin, cut out of the board
  for (const s of [1, -1]) {
    A(
      extrude(
        [
          [-5.0, 0],
          [-4.2, 0.78],
          [-3.7, 0.35],
          [-2.9, 0.92],
          [-1.6, 0],
        ],
        -0.18,
        0.18,
      ),
      C.spruce,
      { t: [0, 5.98, 0.1], r: [0, s > 0 ? 0 : Math.PI, 0] },
    );
    A(
      extrude(
        [
          [-3.25, 0.62],
          [-2.9, 0.92],
          [-2.45, 0.62],
          [-2.7, 0.7],
          [-2.92, 0.58],
          [-3.1, 0.7],
        ],
        -0.2,
        0.2,
      ),
      C.white,
      { t: [0, 5.98, 0.1], r: [0, s > 0 ? 0 : Math.PI, 0] },
    );
  }
  A(cyl(0.2, 2.4, 10, 0.2, 'x'), C.rust, { t: [0, 6.48, 0.1] });
  for (const x of [-1.5, 1.5]) A(cyl(0.09, 0.7, 8, 0.09, 'x'), C.dark, { t: [x, 6.48, 0.1] });
  for (let i = 0; i < 24; i++)
    glow(sphere(0.1, 6, 5), '#ffd08a', { t: [-8.05 + i * 0.7, 5.2 - Math.abs(Math.sin(i * 0.785)) * 0.22, 0.28] });
});
/** Harvest stage: half a barn, opened to the crowd. Its front looks at -z, like the old one. */
put('stage', (A, glow, m, R) => {
  A(B(26, 1.4, 13), C.wood, { t: [0, 0.7, 0] });
  A(B(26.4, 0.22, 13.4), C.pale, { t: [0, 1.5, 0] });
  A(
    extrude(
      [
        [-12.4, 0],
        [12.4, 0],
        [12.4, 8.6],
        [8, 13.6],
        [0, 16],
        [-8, 13.6],
        [-12.4, 8.6],
      ],
      0,
      0.5,
    ),
    C.red,
    { t: [0, 1.6, 5.7] },
  );
  for (let i = 0; i < 12; i++)
    A(B(0.12, 11.5 + 2.8 * Math.cos((i - 5.5) * 0.28), 0.1), '#8d2f22', {
      t: [-11 + i * 2, 6.6 + 1.4 * Math.cos((i - 5.5) * 0.28), 5.64],
    });
  const edge = [
    [-12.4, 8.6],
    [-8, 13.6],
    [0, 16],
    [8, 13.6],
    [12.4, 8.6],
  ];
  for (let k = 0; k < 4; k++)
    for (const z of [-5.8, -1.2, 5.4])
      A(log([edge[k][0], edge[k][1] + 1.6, z], [edge[k + 1][0], edge[k + 1][1] + 1.6, z], 0.26), C.dark);
  for (const s of [1, -1])
    for (const z of [-5.8, -1.2, 5.4]) {
      A(B(0.5, 8.7, 0.5), C.dark, { t: [s * 12.4, 5.9, z] });
      A(log([s * 12.4, 7, z], [s * 10.6, 10.4, z], 0.16), C.dark);
    }
  for (let k = 0; k < 4; k++) {
    const a = edge[k],
      b = edge[k + 1],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    A(B(l + 0.6, 0.2, 13.2), k % 2 ? '#53585c' : '#5d6266', {
      t: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2.0, 0.2],
      r: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])],
    });
  }
  // backdrop: the Big Slice at sunset
  A(B(17, 7.6, 0.2), C.night, { t: [0, 6.6, 5.5] });
  A(
    extrude(
      [
        [-6, 0],
        [6, 0],
        [0, 6.2],
      ],
      -0.1,
      0.1,
    ),
    C.cream,
    { t: [0, 2.9, 5.35] },
  );
  A(cyl(0.45, 12.6, 10, 0.45, 'x'), C.dough, { t: [0, 2.95, 5.2] });
  for (const [x, y, r] of [
    [-2.4, 1.6, 0.62],
    [1.9, 1.5, 0.6],
    [0.1, 3.0, 0.56],
    [0.2, 4.6, 0.34],
  ])
    A(cyl(r, 0.2, 16, r, 'z'), C.red, { t: [x, 2.9 + y, 5.2] });
  for (let i = 0; i < 9; i++) {
    const x = -9.6 + i * 2.4;
    A(cyl(0.2, 0.5, 9, 0.28), C.iron, { t: [x, 13.0 - Math.abs(x) * 0.12, -5.6], r: [0.7, 0, 0] });
    glow(cyl(0.24, 0.06, 10), ['#ffb45a', '#ff7a4a', '#ffe0a0'][i % 3], {
      t: [x, 12.76 - Math.abs(x) * 0.12, -5.8],
      r: [0.7, 0, 0],
    });
  }
  for (const s of [1, -1]) {
    for (let k = 0; k < 4; k++) A(B(2.1, 1.3, 1.5, 0.05), C.iron, { t: [s * 10.4, 2.3 + k * 1.36, -4.6], r: [0, s * -0.16, 0] });
    for (let i = 0; i < 5; i++)
      A(B(1.2, 0.62, 0.7, 0.06), '#c9a254', {
        t: [s * (11.6 - (i % 3) * 1.25), 0.32 + Math.floor(i / 3) * 0.62, -7.6 - (i % 2) * 0.1],
        r: [0, R.range(-0.1, 0.1), 0],
      });
    for (let i = 0; i < 6; i++)
      A(sphere(R.range(0.24, 0.4), 10, 7), i % 3 ? C.rust : C.gold, {
        t: [s * R.range(5, 9), 0.3, -7.4 - R() * 0.8],
        s: [1.15, 0.85, 1.15],
      });
  }
  // a small band's gear
  A(cyl(0.62, 0.6, 18, 0.62, 'z'), C.cream, { t: [0, 2.35, 1.6] });
  for (const [x, z, r] of [
    [-0.9, 1.3, 0.32],
    [0.95, 1.3, 0.36],
    [0.5, 0.9, 0.24],
  ])
    A(cyl(r, 0.34, 14), C.red, { t: [x, 2.5, z] });
  for (const x of [-1.5, 1.6]) A(cyl(0.42, 0.03, 18), C.gold, { t: [x, 3.3, 1.7], r: [0.2, 0, 0.1] }, 0.3, 0.8);
  for (const x of [-4.6, 4.4]) {
    A(cyl(0.03, 1.6, 6), C.iron, { t: [x, 2.4, -3.4] });
    A(sphere(0.09, 8, 6), C.steel, { t: [x, 3.25, -3.45] });
    A(B(1.1, 0.8, 0.6, 0.05), C.dark, { t: [x, 2.0, -0.4] });
  }
  for (let i = 0; i < 30; i++)
    glow(sphere(0.1, 6, 5), '#ffd08a', { t: [-12.2 + i * 0.84, 10.6 + 2.6 * Math.cos((i - 14.5) * 0.1), -6.5] });
});
/** The big wheel is a pizza cutter standing on its blade. The base holds the axle, the handle leans back into the sky. */
put('wheelbase', (A, glow) => {
  for (const z of [-4.2, 4.2])
    for (const s of [1, -1]) {
      A(log([s * 9, 0, z], [0, 17, z * 0.72], 0.42, 9), C.spruce);
      A(log([s * 5, 7.6, z * 0.88], [-s * 5, 7.6, z * 0.88], 0.2, 7), C.spruce);
    }
  A(B(21, 1.0, 11, 0.1), C.stone, { t: [0, 0.5, 0] });
  A(cyl(0.7, 9, 14, 0.7, 'z'), C.steel, { t: [0, 17, 0] }, 0.35, 0.8);
  for (const z of [-3.9, 3.9]) A(cyl(1.7, 0.8, 22, 1.7, 'z'), C.gold, { t: [0, 17, z] }, 0.4, 0.4);
  // fork and grip
  for (const z of [-3.4, 3.4])
    A(
      tube(
        spline(
          [
            [0, 17, z],
            [3.6, 21, z * 1.02],
            [9.5, 27.2, z * 0.7],
            [13.4, 31.2, z * 0.25],
          ],
          14,
        ),
        0.55,
        9,
      ),
      C.steel,
      null,
      0.3,
      0.8,
    );
  const grip = lathe(
    [
      [0, 0.9],
      [0.8, 1.5],
      [3.6, 1.75],
      [7.2, 1.5],
      [9.6, 1.72],
      [11.4, 1.35],
      [12.2, 0.4],
      [12.25, 1e-3],
    ],
    20,
    60,
  );
  A(grip, C.red, { t: [13.0, 30.8, 0], r: [0, 0, Math.PI / 4] }, 0.4);
  A(cyl(1.35, 0.6, 20, 1.35, 'x'), C.gold, { t: [13.1, 30.9, 0], r: [0, 0, Math.PI / 4] }, 0.35, 0.6);
  for (let i = 0; i < 14; i++) glow(sphere(0.16, 6, 5), '#ffd08a', { t: [-9.5 + i * 1.46, 1.15, 5.6] });
});
put('wheelring', (A, glow) => {
  const N = 16;
  // the blade: a thin bright disc edge between two rims
  for (const z of [-1.7, 1.7]) {
    A(
      tube(
        circle(0, 0, 14.5, 64).map((p) => [p[0], p[1], z]),
        0.17,
        6,
        true,
      ),
      C.steel,
      null,
      0.3,
      0.8,
    );
    A(
      tube(
        circle(0, 0, 11.6, 48).map((p) => [p[0], p[1], z]),
        0.1,
        5,
        true,
      ),
      C.steel,
      null,
      0.3,
      0.8,
    );
    A(
      tube(
        circle(0, 0, 4.2, 28).map((p) => [p[0], p[1], z]),
        0.14,
        6,
        true,
      ),
      C.gold,
      null,
      0.4,
      0.4,
    );
  }
  const edge = new Mesh();
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2,
      b = ((i + 1) / 64) * Math.PI * 2;
    for (const z of [0.05, -0.05]) {
      const q = [
        [Math.cos(a) * 14.4, Math.sin(a) * 14.4, z],
        [Math.cos(b) * 14.4, Math.sin(b) * 14.4, z],
        [Math.cos(b) * 15.9, Math.sin(b) * 15.9, 0],
        [Math.cos(a) * 15.9, Math.sin(a) * 15.9, 0],
      ].map((p) => edge.vert(p, [0, 0, z > 0 ? 1 : -1]));
      z > 0 ? edge.quad(...q) : edge.quad(q[0], q[3], q[2], q[1]);
    }
  }
  A(edge, '#d5dadd', null, 0.2, 0.9);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a);
    for (const z of [-1.7, 1.7]) A(log([c * 1.2, s * 1.2, z * 1.1], [c * 14.5, s * 14.5, z], 0.07, 5), C.steel, null, 0.35, 0.7);
    A(log([c * 14.5, s * 14.5, -1.7], [c * 14.5, s * 14.5, 1.7], 0.09, 6), C.steel, null, 0.35, 0.7);
    for (let k = 1; k < 7; k++)
      glow(sphere(0.13, 6, 4), k % 2 ? '#ffd08a' : '#ff8a5a', { t: [c * (2.6 + k * 1.7), s * (2.6 + k * 1.7), 1.86] });
    for (let k = 0; k < 3; k++) {
      const q = a + (k / 3) * (Math.PI / 8);
      glow(sphere(0.12, 6, 4), '#fff0c8', { t: [Math.cos(q) * 14.5, Math.sin(q) * 14.5, 1.95] });
    }
  }
  A(cyl(1.6, 4.2, 20, 1.6, 'z'), C.red, null, 0.4);
});
/** One seat of the big wheel. */
put('gondola', (A, glow) => {
  A(B(2.0, 0.9, 1.5, 0.14), C.gold, { t: [0, -2.3, 0] });
  A(B(2.1, 0.14, 1.6, 0.05), C.cream, { t: [0, -1.85, 0] });
  A(cyl(1.35, 0.55, 14, 0.12), C.red, { t: [0, -0.45, 0] });
  for (const [x, z] of [
    [0.9, 0.65],
    [-0.9, 0.65],
    [0.9, -0.65],
    [-0.9, -0.65],
  ])
    A(cyl(0.035, 1.4, 5), C.cream, { t: [x, -1.25, z] });
  A(cyl(0.06, 0.4, 6), C.iron, { t: [0, 0, 0] });
  glow(sphere(0.12, 7, 5), '#ffd08a', { t: [0, -0.85, 0] });
});
put('balloon', () => {});
put('basket', (A, glow) => {
  A(B(1.7, 1.15, 1.7, 0.08), '#9a6b3c', { t: [0, 0.6, 0] });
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
    A(log([x, 1.2, z], [x * 1.35, 3.6, z * 1.35], 0.025, 4), C.iron);
  A(B(0.5, 0.3, 0.5), C.steel, { t: [0, 2.5, 0] }, 0.35, 0.7);
  glow(cyl(0.12, 0.9, 8, 0.02), '#ffb04a', { t: [0, 3.1, 0] });
});
put('tent', (A, glow) => {
  const n = 8,
    r = 4.2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832,
      b = ((i + 1) / n) * 6.2832,
      o = new Mesh();
    const P3 = (q, rr, y) => [Math.sin(q) * rr, y, Math.cos(q) * rr];
    const q = [
      o.vert(P3(a, r, 2.5), [0, 1, 0]),
      o.vert(P3(b, r, 2.5), [0, 1, 0]),
      o.vert(P3(b, r * 0.36, 3.9), [0, 1, 0]),
      o.vert(P3(a, r * 0.36, 3.9), [0, 1, 0]),
      o.vert([0, 5.2, 0], [0, 1, 0]),
    ];
    o.quad(q[0], q[1], q[2], q[3]);
    o.tri(q[3], q[2], q[4]);
    o.i.push(q[0], q[2], q[1], q[0], q[3], q[2], q[3], q[4], q[2]);
    A(o.smooth(20), i % 2 ? C.cream : C.spruce, null, 0.95);
    const v = new Mesh();
    const w = [
      v.vert(P3(a, r, 2.5), P3(a, 1, 0)),
      v.vert(P3(b, r, 2.5), P3(b, 1, 0)),
      v.vert(P3(b, r * 1.01, 2.05), P3(b, 1, 0)),
      v.vert(P3(a, r * 1.01, 2.05), P3(a, 1, 0)),
    ];
    v.quad(w[0], w[3], w[2], w[1]);
    v.i.push(w[0], w[1], w[2], w[0], w[2], w[3]);
    A(v, i % 2 ? C.gold : C.cream, null, 0.95);
    A(cyl(0.05, 2.5, 6), C.wood, { t: P3(a, r, 1.25) });
  }
  A(cyl(0.09, 5.2, 7), C.wood, { t: [0, 2.6, 0] });
  A(sphere(0.16, 8, 6), C.gold, { t: [0, 5.3, 0] });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    A(B(1.5, 0.07, 0.6), C.pale, { t: [Math.sin(a) * 2.2, 0.75, Math.cos(a) * 2.2], r: [0, a + HP, 0] });
    A(B(1.1, 0.7, 0.08), C.wood, { t: [Math.sin(a) * 2.2, 0.36, Math.cos(a) * 2.2], r: [0, a + HP, 0] });
    for (let k = 0; k < 3; k++)
      A(sphere(0.15, 8, 6), [C.rust, C.gold, C.red][k], {
        t: [Math.sin(a) * 2.2 + (k - 1) * 0.32 * Math.cos(a), 0.9, Math.cos(a) * 2.2 - (k - 1) * 0.32 * Math.sin(a)],
        s: [1.1, 0.9, 1.1],
      });
  }
  glow(sphere(0.2, 8, 6), '#ffd08a', { t: [0, 3.3, 0] });
});
/** Bandstand for the middle of a town. */
put('kiosk', (A, glow) => {
  A(cyl(5.2, 0.9, 8, 5.2), C.stone, { t: [0, 0.45, 0] });
  A(cyl(5.3, 0.14, 8, 5.3), C.pale, { t: [0, 0.95, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832 + 0.3927,
      x = Math.sin(a) * 4.7,
      z = Math.cos(a) * 4.7,
      a2 = a + 0.7854,
      x2 = Math.sin(a2) * 4.7,
      z2 = Math.cos(a2) * 4.7;
    A(cyl(0.13, 3.7, 8), C.white, { t: [x, 2.8, z] });
    A(log([x, 4.45, z], [x2, 4.45, z2], 0.12), C.white);
    if (i !== 7) {
      A(log([x, 1.95, z], [x2, 1.95, z2], 0.07), C.white);
      for (let k = 1; k < 7; k++) A(cyl(0.035, 0.85, 5), C.white, { t: [lerp(x, x2, k / 7), 1.5, lerp(z, z2, k / 7)] });
    }
    A(log([x, 3.7, z], [lerp(x, x2, 0.17), 4.4, lerp(z, z2, 0.17)], 0.06), C.white);
    A(log([x2, 3.7, z2], [lerp(x2, x, 0.17), 4.4, lerp(z2, z, 0.17)], 0.06), C.white);
    glow(sphere(0.12, 6, 5), '#ffd08a', { t: [(x + x2) / 2, 4.2, (z + z2) / 2] });
  }
  A(cyl(6.1, 2.2, 8, 1.3), C.spruce, { t: [0, 5.6, 0] });
  A(cyl(1.2, 0.9, 8, 1.2), C.white, { t: [0, 7.1, 0] });
  A(cyl(1.7, 1.3, 8, 0.05), C.spruce, { t: [0, 8.2, 0] });
  A(sphere(0.16, 8, 6), C.gold, { t: [0, 9.0, 0] }, 0.35, 0.7);
  for (let i = 0; i < 3; i++) A(B(2.6, 0.24, 0.5), C.stone, { t: [Math.sin(0) * 5.4, 0.12 + i * 0.26, 6.2 - i * 0.42] });
});
put('fountain', (A, glow, m, R) => {
  // a ring of fieldstone with a log fire: this is where people stand in fall
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.2832;
    A(B(0.56, 0.5, 0.42, 0.12), i % 2 ? C.stone : '#8c8478', {
      t: [Math.sin(a) * 1.35, 0.24 + R() * 0.05, Math.cos(a) * 1.35],
      r: [0, a, R.range(-0.08, 0.08)],
    });
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    A(log([Math.sin(a) * 0.8, 0.1, Math.cos(a) * 0.8], [-Math.sin(a) * 0.12, 0.85, -Math.cos(a) * 0.12], 0.09), C.dark);
  }
  glow(cyl(0.42, 1.0, 9, 0.04), '#ff8a2c', { t: [0, 0.62, 0] });
  glow(cyl(0.26, 1.25, 8, 0.03), '#ffd05a', { t: [0.05, 0.72, 0.04] });
  for (let i = 0; i < 4; i++) {
    const a = i * HP + 0.4;
    A(cyl(0.26, 2.2, 10, 0.26, 'x'), C.wood, { t: [Math.sin(a) * 3.0, 0.42, Math.cos(a) * 3.0], r: [0, a, 0] });
    for (const s of [-0.7, 0.7])
      A(B(0.24, 0.3, 0.5), C.dark, {
        t: [Math.sin(a) * 3.0 + Math.cos(a) * s, 0.12, Math.cos(a) * 3.0 - Math.sin(a) * s],
        r: [0, a, 0],
      });
  }
});
put('cone', (A) => {
  A(B(0.42, 0.04, 0.42, 0.01), C.iron, { t: [0, 0.02, 0] });
  A(cyl(0.16, 0.66, 14, 0.035), '#e2642c', { t: [0, 0.37, 0] });
  A(cyl(0.121, 0.13, 14, 0.096), C.white, { t: [0, 0.42, 0] });
});
/** Bend marker: a brown trail board with cream arrows. */
put('chevron', (A) => {
  A(B(1.95, 0.9, 0.1, 0.03), C.dark, { t: [0, 1.05, 0] });
  A(B(1.83, 0.78, 0.115, 0.02), C.wood, { t: [0, 1.05, 0] });
  for (let i = 0; i < 3; i++)
    A(
      extrude(
        [
          [-0.2, 0.29],
          [0.02, 0.29],
          [0.24, 0],
          [0.02, -0.29],
          [-0.2, -0.29],
          [0.02, 0],
        ],
        -0.075,
        0.075,
      ),
      C.cream,
      { t: [-0.55 + i * 0.53, 1.05, 0] },
    );
  for (const x of [-0.72, 0.72]) A(cyl(0.07, 1.5, 7), C.wood, { t: [x, 0.7, -0.09] });
});
put('flag', (A) => {
  A(cyl(0.05, 6, 6, 0.03), C.cream, { t: [0, 3, 0] });
  const o = new Mesh(),
    rows = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    rows.push([
      o.vert([0.05 + t * 1.25, 5.9 - t * 0.5, Math.sin(t * 4) * 0.12], [0, 0, 1]),
      o.vert([0.05 + t * 1.25, 4.4 + t * 0.7, Math.sin(t * 4 + 0.6) * 0.14], [0, 0, 1]),
    ]);
  }
  for (let i = 0; i < 6; i++) {
    const [a, b] = rows[i],
      [c, d] = rows[i + 1];
    o.quad(a, b, d, c);
    o.i.push(a, d, b, a, c, d);
  }
  A(o.smooth(60), '#ffffff', null, 0.95);
});
/** Poles on both sides of an avenue with a string of lamps between them. */
put('bulbs', (A, glow) => {
  for (const s of [1, -1]) {
    A(cyl(0.12, 7.2, 8, 0.09), C.wood, { t: [s * 12.4, 3.6, 0] });
    A(cyl(0.34, 0.5, 9), C.stone, { t: [s * 12.4, 0.25, 0] });
  }
  for (const [k, sag] of [
    [0, 1.7],
    [0.35, 2.3],
  ]) {
    const L = Array.from({ length: 19 }, (_, i) => {
      const t = i / 18;
      return [lerp(-12.4, 12.4, t), 7 - k - Math.sin(t * Math.PI) * sag, k];
    });
    A(tube(L, 0.018, 4), C.iron);
    for (let i = 1; i < 18; i++)
      glow(sphere(0.11, 7, 5), i % 4 === 2 ? '#ff9a5a' : '#ffd89a', { t: [L[i][0], L[i][1] - 0.16, L[i][2]] });
  }
});
put('bale', (A, _, m, R) => {
  A(B(1.2, 0.6, 0.62, 0.05), '#cda551', { t: [0, 0.3, 0] });
  A(B(1.16, 0.58, 0.6, 0.05), '#c09542', { t: [0.02, 0.9, 0] });
  for (const x of [-0.33, 0.33]) A(B(0.03, 1.22, 0.66), C.dark, { t: [x, 0.6, 0] });
  for (let i = 0; i < 9; i++)
    A(B(0.02, 0.02, 0.3), '#e4c070', {
      t: [R.range(-0.6, 0.6), R.range(0.1, 1.15), R() < 0.5 ? 0.34 : -0.34],
      r: [R.range(-0.5, 0.5), R.range(-0.8, 0.8), 0],
    });
});
put('barrier', (A) => {
  for (const x of [-1.05, 1.05]) for (const s of [1, -1]) A(log([x, 0, s * 0.27], [x, 0.98, -s * 0.03], 0.05, 6), C.wood);
  for (const y of [0.82, 0.46]) {
    A(B(2.5, 0.24, 0.07, 0.01), C.cream, { t: [0, y, 0.06] });
    for (let i = 0; i < 6; i++)
      A(
        extrude(
          [
            [0, 0],
            [0.2, 0],
            [0.32, 0.24],
            [0.12, 0.24],
          ],
          -0.045,
          0.045,
        ),
        C.red,
        { t: [-1.22 + i * 0.41, y - 0.12, 0.06] },
      );
  }
});
/** Carved wooden sign, as they stand at the edge of a forest. */
put('sign', (A) => {
  for (const s of [1, -1]) {
    A(cyl(0.17, 3.6, 9), C.wood, { t: [s * 1.55, 1.8, -0.1] });
    A(B(0.8, 0.55, 0.7, 0.1), C.stone, { t: [s * 1.55, 0.27, -0.1] });
  }
  A(
    extrude(
      [
        [-1.95, 0],
        [1.95, 0],
        [1.95, 1.15],
        [1.1, 1.3],
        [0.55, 1.72],
        [0.1, 1.42],
        [-0.5, 1.9],
        [-1.15, 1.32],
        [-1.95, 1.2],
      ],
      -0.1,
      0.1,
    ),
    '#6a4526',
    { t: [0, 1.45, 0.08] },
  );
  A(
    extrude(
      [
        [-1.75, 0.12],
        [1.75, 0.12],
        [1.75, 0.2],
        [-1.75, 0.2],
      ],
      -0.13,
      0.13,
    ),
    C.gold,
    { t: [0, 1.45, 0.08] },
  );
  for (let i = 0; i < 3; i++) A(B([2.6, 1.9, 2.3][i], 0.1, 0.24), C.cream, { t: [[-0.2, -0.5, -0.3][i], 2.38 - i * 0.24, 0.08] });
  A(
    extrude(
      [
        [0.2, 1.32],
        [0.55, 1.62],
        [0.85, 1.34],
        [0.62, 1.42],
        [0.48, 1.3],
      ],
      -0.12,
      0.12,
    ),
    C.white,
    { t: [0, 1.45, 0.08] },
  );
});
put('pole', (A) => {
  A(cyl(0.11, 7.5, 7, 0.08), C.wood, { t: [0, 3.75, 0] });
  A(B(1.8, 0.1, 0.1), C.wood, { t: [0, 7.1, 0] });
});

// ---- landmarks -------------------------------------------------------------------------------------------------
/** The Bagel: a round hole in a wall of sandstone, with the road through it. */
put('arch', (A, glow, m, R) => {
  const g = new Mesh(),
    N = 56,
    K = 22,
    rows = [];
  const n3 = (a, b) => Math.sin(a * 3.1 + b) * 0.5 + Math.sin(a * 7.3 - b * 2.1) * 0.28 + Math.sin(a * 13.7 + b * 3.3) * 0.16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2,
      row = [];
    for (let j = 0; j < K; j++) {
      const b = (j / K) * Math.PI * 2;
      const thick = 6.4 + n3(a, 1.3) * 1.5 + (Math.sin(a) > 0.4 ? -0.6 : 0.7),
        flat = 0.62;
      const r = 17.2 + Math.cos(b) * thick * (1 + n3(b, a * 2) * 0.13) + n3(a, b * 0.4) * 0.8;
      row.push(
        g.vert([Math.cos(a) * r, 11.5 + Math.sin(a) * r, Math.sin(b) * thick * flat * (1 + n3(b + 2, a * 3) * 0.16)], [0, 1, 0]),
      );
    }
    rows.push(row);
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < K; j++) {
      const a = rows[i],
        b = rows[(i + 1) % N],
        k = (j + 1) % K;
      g.quad(a[j], b[j], b[k], a[k]);
    }
  g.smooth(60);
  const bands = ['#b85a34', '#c97346', '#a84a2a', '#d58a5c', '#b4552f', '#cf7f52'];
  g.paint('#b85a34', 1, 0);
  for (let k = 0; k < g.count; k++) {
    const y = g.p[k * 3 + 1] + Math.sin(g.p[k * 3] * 0.23) * 1.1,
      c = bands[((Math.floor(y / 2.1) % 6) + 6) % 6],
      q = [1, 3, 5].map((o) => (parseInt(c.slice(o, o + 2), 16) / 255) ** 2.2);
    for (let a = 0; a < 3; a++) g.c[k * 3 + a] = q[a] * (0.9 + 0.2 * R());
  }
  m.add(g);
  for (const s of [1, -1])
    for (let i = 0; i < 7; i++)
      A(
        B(R.range(1.4, 4), R.range(1.2, 3), R.range(1.4, 3.4), 0.5),
        i % 2 ? '#b85a34' : '#c97346',
        { t: [s * R.range(16, 27), R.range(-0.2, 0.9), R.range(-6, 6)], r: [R() * 0.5, R() * 3, R() * 0.5] },
        1,
      );
});
/** The Salt and the Pepper: a grain elevator with a sense of humor. */
put('silos', (A, glow) => {
  for (const [x, body, cap, holes] of [
    [-6.4, C.white, C.steel, 5],
    [6.4, '#4a4644', C.steel, 3],
  ]) {
    A(cyl(5.2, 21, 26, 4.7), body, { t: [x, 10.5, 0] });
    for (let i = 0; i < 4; i++)
      A(cyl(5.24 - i * 0.12, 0.22, 26), i % 2 ? '#c9c2b2' : body === C.white ? '#dcd5c5' : '#5a5552', { t: [x, 3.6 + i * 5, 0] });
    A(cyl(4.9, 2.6, 26, 4.75), cap, { t: [x, 22.3, 0] }, 0.35, 0.7);
    A(sphere(4.75, 26, 8, HP, Math.PI), cap, { t: [x, 23.5, 0], r: [0, 0, HP], s: [0.42, 1, 1] }, 0.35, 0.7);
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * 6.2832 + 0.4;
      A(cyl(0.42, 0.3, 10), '#151515', { t: [x + Math.cos(a) * 1.9, 25.25, Math.sin(a) * 1.9] });
    }
    A(cyl(0.42, 0.3, 10), '#151515', { t: [x, 25.52, 0] });
    // letters three stories high
    const L = body === C.white ? C.red : C.cream,
      S = (w, h, dx, dy) => A(B(w, h, 0.5), L, { t: [x + dx, 13.4 + dy, 4.85] });
    if (body === C.white) {
      S(2.8, 0.7, 0, 2.6);
      S(2.8, 0.7, 0, 0);
      S(2.8, 0.7, 0, -2.6);
      S(0.7, 2.6, -1.05, 1.3);
      S(0.7, 2.6, 1.05, -1.3);
    } else {
      S(0.7, 5.9, -1.05, 0);
      S(2.6, 0.7, 0, 2.6);
      S(2.6, 0.7, 0, 0.1);
      S(0.7, 2.7, 1.05, 1.35);
    }
  }
  A(B(9, 17, 6.5), '#cfc7b6', { t: [0, 8.5, -4.2] });
  gable(A, 6.4, 27, 6, 2.2, '#c4bcab', '#5b5f62', [0, 0, -4.6]);
  A(B(17, 1.1, 1.5), C.steel, { t: [0, 26.6, -3.6] }, 0.4, 0.6);
  A(B(9, 4.4, 5, 0.05), C.red, { t: [0, 2.2, 4.6] });
  A(B(4.4, 3.6, 0.2), '#3b3b3d', { t: [0, 1.8, 7.15] });
  for (const x of [-3.4, 3.4]) glow(B(0.9, 0.9, 0.1), '#ffcf86', { t: [x, 2.8, 7.14] });
  for (const x of [-6.4, 6.4]) glow(sphere(0.3, 8, 6), '#ff5a4a', { t: [x, 26.2, 0] });
});
/** Gus, a concrete dinosaur who has been guarding this road since before there was one. */
put('gus', (A, glow) => {
  const skin = '#5f8f6a',
    belly = '#e6d7a6';
  const S = spline(
    [
      [0, 5.6, -13.4],
      [0, 4.7, -10],
      [0, 4.6, -6.6],
      [0, 5.3, -3],
      [0, 5.6, 0.6],
      [0, 6.0, 3.4],
      [0, 7.6, 5.6],
      [0, 10, 7.0],
      [0, 12, 7.9],
      [0, 13.1, 8.8],
    ],
    44,
  );
  const rad = (t) => 0.12 + 2.35 * Math.exp(-(((t - 0.42) / 0.17) ** 2)) + 0.62 * Math.exp(-(((t - 0.7) / 0.2) ** 2)) + 0.32 * t;
  A(
    tube(
      S,
      S.map((_, i) => rad(i / 44)),
      18,
    ),
    skin,
  );
  A(
    tube(
      S.slice(12, 30).map((p) => [p[0], p[1] - 0.42, p[2]]),
      S.slice(12, 30).map((_, i) => rad((i + 12) / 44) * 0.92),
      16,
    ),
    belly,
  );
  A(sphere(1.0, 16, 10), skin, { t: [0, 13.3, 9.5], s: [0.92, 0.82, 1.35] });
  A(sphere(0.62, 12, 8), skin, { t: [0, 13.0, 10.5], s: [1, 0.72, 1.1] });
  for (const s of [1, -1]) {
    A(sphere(0.23, 10, 8), C.white, { t: [s * 0.66, 13.7, 9.9] });
    A(sphere(0.12, 8, 6), '#141414', { t: [s * 0.78, 13.74, 10.05] }, 0.2);
    A(B(0.09, 0.05, 0.75), '#3c5f45', { t: [s * 0.45, 12.85, 10.72], r: [0, s * -0.3, 0] });
    for (const z of [2.0, -3.6]) {
      A(cyl(0.95, 4.6, 14, 1.15), skin, { t: [s * 1.35, 2.3, z] });
      for (let k = 0; k < 3; k++) A(sphere(0.24, 8, 6), belly, { t: [s * 1.35 + (k - 1) * 0.5, 0.2, z + 0.98] });
    }
  }
  for (let i = 0; i < 13; i++) {
    const p = S[3 + i * 3],
      r = rad((3 + i * 3) / 44);
    A(
      extrude(
        [
          [-0.4, 0],
          [0.4, 0],
          [0, 0.75],
        ],
        -0.14,
        0.14,
      ),
      C.rust,
      { t: [0, p[1] + r * 0.93, p[2]], r: [0, HP, 0] },
    );
  }
  for (const [x, y, z, r] of [
    [1.9, 6.4, -1, 0.5],
    [-1.9, 6.2, 0.6, 0.6],
    [1.7, 6.8, 1.4, 0.4],
    [-1.6, 6.7, -2.4, 0.45],
    [2.2, 5.3, 0.4, 0.4],
  ])
    A(sphere(r, 10, 7), '#4a7355', { t: [x, y, z], s: [0.55, 1, 1] });
  // somebody knits him a scarf every October
  A(
    tube(
      circle(0, 0, 1.16, 22).map((p) => [p[0], 10.3 + p[1] * 0.32, 7.15 + p[1]]),
      0.42,
      9,
      true,
    ),
    C.red,
  );
  A(B(0.75, 2.8, 0.26, 0.08), C.red, { t: [0.75, 8.8, 8.45], r: [0.14, 0, 0.1] });
  for (let i = 0; i < 3; i++)
    A(B(0.78, 0.24, 0.29, 0.04), C.gold, { t: [0.72 + i * 0.05, 9.5 - i * 0.75, 8.36 + i * 0.1], r: [0.14, 0, 0.1] });
  A(cyl(8.5, 0.5, 28, 8.7), C.stone, { t: [0, 0.05, -1.5] });
});
/** The Nightcap: an observatory in a knitted hat. */
put('nightcap', (A, glow) => {
  A(cyl(5.8, 5, 28, 5.6), C.white, { t: [0, 2.5, 0] });
  A(cyl(6.1, 0.4, 28), C.stone, { t: [0, 5.1, 0] });
  for (let k = 0; k < 9; k++) {
    const a = HP + (k / 9) * HP * 0.98,
      b = HP + ((k + 1) / 9) * HP * 0.98;
    A(
      lathe(
        [
          [-Math.cos(a) * 5.7, Math.sin(a) * 5.7],
          [-Math.cos(b) * 5.7, Math.max(0.02, Math.sin(b) * 5.7)],
        ],
        30,
        60,
      ),
      k % 2 ? C.white : C.night,
      { t: [0, 5.3, 0], r: [0, 0, HP] },
    );
  }
  A(
    tube(
      spline(
        [
          [0, 10.7, 0],
          [1.5, 12, 0.2],
          [3.4, 11.7, 0.5],
          [4.7, 10.2, 0.7],
        ],
        14,
      ),
      Array.from({ length: 15 }, (_, i) => 1.15 - i * 0.062),
      12,
    ),
    C.night,
  );
  A(sphere(0.85, 14, 10), C.white, { t: [4.9, 9.7, 0.75] });
  A(
    tube(
      circle(0, 0, 5.85, 36).map((p) => [p[0], 5.5, p[1]]),
      0.42,
      8,
      true,
    ),
    C.white,
  );
  A(B(1.7, 5.6, 0.5), '#1b2030', { t: [0, 7.6, 4.35], r: [-0.62, 0, 0] });
  A(cyl(0.55, 4.2, 14, 0.62), C.steel, { t: [0, 8.1, 3.9], r: [0.95, 0, 0] }, 0.35, 0.7);
  A(B(6, 3.4, 5, 0.05), C.white, { t: [-7.6, 1.7, 0] });
  A(B(6.6, 0.3, 5.6), C.night, { t: [-7.6, 3.55, 0] });
  A(B(1.2, 2.3, 0.12), C.red, { t: [-7.6, 1.15, 2.53] });
  for (const x of [-9.4, -5.9]) glow(B(1.1, 1.1, 0.1), '#ffcf86', { t: [x, 1.9, 2.53] });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.5;
    glow(B(0.8, 1.1, 0.1), '#ffcf86', { t: [Math.sin(a) * 5.72, 3, Math.cos(a) * 5.72], r: [0, a, 0] });
  }
});
/** Penny Candle Mine: the headframe carries a lamp the size of a truck. */
put('headframe', (A, glow, m, R) => {
  const W = C.wood;
  for (const s of [1, -1]) {
    A(log([s * 3.4, 0, 3], [s * 1.6, 17, 0.8], 0.32), W);
    A(log([s * 3.4, 0, -3], [s * 1.6, 17, -0.8], 0.32), W);
    A(log([s * 2.6, 0, -13], [s * 1.5, 15.8, -0.9], 0.3), W);
    for (let i = 0; i < 5; i++) {
      const y = 2 + i * 3,
        k = 1 - y / 19;
      A(log([s * (1.5 + 1.9 * k), y, 0.8 + 2.2 * k], [s * (1.5 + 1.9 * k), y, -0.8 - 2.2 * k], 0.16), W);
      const y2 = y + 3,
        k2 = 1 - y2 / 19;
      A(log([s * (1.5 + 1.9 * k), y, 0.8 + 2.2 * k], [s * (1.5 + 1.9 * k2), y2, -0.8 - 2.2 * k2], 0.11), W);
    }
  }
  for (let i = 0; i < 5; i++) {
    const y = 2 + i * 3,
      k = 1 - y / 19;
    for (const z of [0.8 + 2.2 * k, -0.8 - 2.2 * k]) A(log([-(1.5 + 1.9 * k), y, z], [1.5 + 1.9 * k, y, z], 0.16), W);
  }
  A(B(4.6, 0.4, 3.4), C.dark, { t: [0, 17.1, 0] });
  for (const x of [-0.7, 0.7]) {
    A(
      tube(
        circle(0, 0, 1.7, 26).map((p) => [x, 19 + p[0], p[1]]),
        0.13,
        6,
        true,
      ),
      C.iron,
    );
    for (let i = 0; i < 6; i++)
      A(log([x, 19, 0], [x, 19 + Math.cos(i * 1.047) * 1.7, Math.sin(i * 1.047) * 1.7], 0.05, 5), C.iron);
  }
  A(cyl(0.12, 2.4, 8, 0.12, 'x'), C.iron, { t: [0, 19, 0] });
  // the candle
  A(cyl(0.75, 3.4, 14, 0.8), C.cream, { t: [0, 22.6, 0] });
  A(cyl(1.3, 0.3, 16), C.copper, { t: [0, 20.9, 0] }, 0.35, 0.8);
  glow(cyl(0.45, 1.7, 10, 0.03), '#ffb040', { t: [0, 25.1, 0] });
  glow(cyl(0.62, 0.8, 10, 0.3), '#ffdf90', { t: [0, 24.7, 0] });
  gable(A, 9, 4.6, 12, 2.6, '#8a6f52', '#7d5a45', [8.6, 0, -4]);
  A(B(3, 3, 0.2), '#241a12', { t: [8.6, 1.5, 2.1] });
  for (const z of [-7, -4, -1]) glow(B(0.1, 1, 1.2), '#ffbf70', { t: [4.05, 3, z] });
  for (let i = 0; i < 3; i++) {
    A(B(1.3, 0.9, 1.9, 0.08), '#6b5b50', { t: [-6.6, 0.95, 5 - i * 2.6] });
    A(B(1.1, 0.5, 1.6, 0.2), i % 2 ? '#8b7d6c' : '#a08d74', { t: [-6.6, 1.5, 5 - i * 2.6] });
    for (const [x, z] of [
      [0.5, 0.6],
      [-0.5, 0.6],
      [0.5, -0.6],
      [-0.5, -0.6],
    ])
      A(cyl(0.24, 0.12, 10, 0.24, 'x'), C.iron, { t: [-6.6 + x, 0.26, 5 - i * 2.6 + z] });
  }
  for (const x of [-7.05, -6.15]) A(B(0.08, 0.1, 13), C.iron, { t: [x, 0.05, 1] });
  for (let i = 0; i < 12; i++)
    A(
      B(R.range(0.8, 2.4), R.range(0.5, 1.4), R.range(0.8, 2), 0.3),
      '#8c8175',
      { t: [R.range(-11, -8.4), 0.3, R.range(-8, 6)], r: [0, R() * 3, 0] },
      1,
    );
});
/** A cabin nobody came back to. */
put('ghosthut', (A, glow, m, R) => {
  const c = ['#8f8576', '#7d7365', '#9c917f'];
  for (let i = 0; i < 10; i++) {
    const y = 0.16 + i * 0.28;
    for (const z of [2, -2]) A(cyl(0.16, 5.6 + (i % 2) * 0.5, 6, 0.16, 'x'), c[i % 3], { t: [0.03 * i, y, z] });
    for (const x of [2.5, -2.5])
      A(cyl(0.16, 4.3 + (i % 2) * 0.4, 6, 0.16, 'z'), c[(i + 1) % 3], { t: [x + 0.03 * i, y + 0.02, 0] });
  }
  for (const s of [1, -1])
    for (let i = 0; i < 9; i++)
      if (!(s > 0 && (i === 3 || i === 4 || i === 7)))
        A(B(0.6, 0.07, 3.0), c[(i * 2) % 3], {
          t: [-2.5 + i * 0.64 + 0.3, 3.75, s * 1.25],
          r: [s * 0.62, 0, R.range(-0.04, 0.04)],
        });
  A(cyl(0.13, 6, 6, 0.13, 'x'), c[1], { t: [0.3, 4.55, 0] });
  A(B(0.95, 1.9, 0.5), '#17120d', { t: [-0.7, 0.98, 2.02] });
  A(B(0.8, 0.7, 0.5), '#17120d', { t: [1.3, 1.6, 2.02] });
  A(B(0.95, 1.85, 0.08), c[2], { t: [-1.55, 0.92, 2.5], r: [0, 1.1, 0.06] });
  A(B(0.9, 3.4, 0.9, 0.08), '#857c70', { t: [2.9, 1.7, -0.6], r: [0, 0, -0.05] }, 1);
  // one pair of boots by the door
  for (const x of [0.15, 0.42]) {
    A(cyl(0.1, 0.42, 9, 0.12), '#4c3020', { t: [x, 0.25, 2.55] });
    A(B(0.17, 0.13, 0.4, 0.05), '#4c3020', { t: [x, 0.07, 2.66] });
  }
});
put('turbine', (A, glow) => {
  A(cyl(1.7, 34, 18, 0.95), C.white, { t: [0, 17, 0] });
  A(cyl(2.4, 0.7, 20), C.stone, { t: [0, 0.3, 0] });
  A(B(2.3, 2.3, 6.4, 0.7), C.white, { t: [0, 35, -0.8] });
  A(B(0.9, 2.1, 0.1), C.spruce, { t: [0, 1.6, 1.68] });
  glow(sphere(0.22, 8, 6), '#ff5a4a', { t: [0, 36.4, -2.8] });
});
/** The fan itself; turns about z. */
put('rotor', (A) => {
  A(sphere(1.25, 16, 10), C.white, { s: [1, 1, 1.3] });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * 6.2832,
      o = new Mesh(),
      rows = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        r = 1 + t * 16.5,
        w = (0.55 + 1.25 * Math.sin(Math.min(1, t * 1.5 + 0.12) * 2.2)) * (1 - t * 0.55),
        tw = 0.5 * (1 - t);
      const p = (x, z) => {
        const X = x * Math.cos(tw) - z * Math.sin(tw),
          Z = x * Math.sin(tw) + z * Math.cos(tw);
        return [X * Math.cos(a) - r * Math.sin(a), X * Math.sin(a) + r * Math.cos(a), Z];
      };
      rows.push([
        o.vert(p(-w * 0.35, 0), [0, 0, 1]),
        o.vert(p(0, 0.18 * (1 - t * 0.7)), [0, 0, 1]),
        o.vert(p(w, 0), [0, 0, 1]),
        o.vert(p(0, -0.14 * (1 - t * 0.7)), [0, 0, -1]),
      ]);
    }
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 4; j++) o.quad(rows[i][j], rows[i][(j + 1) % 4], rows[i + 1][(j + 1) % 4], rows[i + 1][j]);
    const q = o.i.slice();
    for (let i = 0; i < q.length; i += 3) o.i.push(q[i], q[i + 2], q[i + 1]);
    A(o.smooth(60), C.white);
    A(B(0.1, 1.4, 0.05), C.red, { t: [-Math.sin(a) * 16, Math.cos(a) * 16, 0.1], r: [0, 0, a] });
  }
});
/** Table for One. */
put('bigtable', (A) => {
  A(cyl(5.2, 0.6, 30), C.wood, { t: [0, 8, 0] });
  A(cyl(5.3, 0.12, 30), C.cream, { t: [0, 8.36, 0] });
  for (let i = 0; i < 8; i++)
    A(B(1.6, 0.13, 1.6), C.red, { t: [Math.cos(i * 0.785) * 3.4, 8.38, Math.sin(i * 0.785) * 3.4], r: [0, -i * 0.785, 0] });
  A(
    lathe(
      [
        [0, 2.2],
        [0.5, 1.9],
        [1.2, 0.6],
        [6, 0.45],
        [7.6, 1.2],
        [7.7, 0.01],
      ],
      18,
      40,
    ),
    C.dark,
    { t: [0, 0, 0], r: [0, 0, HP] },
  );
  slice(A, 3.4, [0, 8.6, -1.6]);
  A(cyl(0.7, 2.2, 14, 0.82), '#9fc3cf', { t: [3.1, 9.5, 1.4] }, 0.15, 0.1);
  A(B(3.6, 0.45, 3.6, 0.1), C.spruce, { t: [0, 4.6, 7.4] });
  for (const [x, z] of [
    [-1.5, 6],
    [1.5, 6],
    [-1.5, 8.9],
    [1.5, 8.9],
  ])
    A(cyl(0.2, z > 8 ? 9.2 : 4.6, 8), C.spruce, { t: [x, z > 8 ? 4.6 : 2.3, z] });
  for (let i = 0; i < 3; i++) A(B(3.0, 0.5, 0.25, 0.05), C.spruce, { t: [0, 6.2 + i * 1.2, 8.9] });
});
/** Kettle Springs: a boiler that was never turned off. */
put('kettle', (A, glow) => {
  A(
    lathe(
      [
        [0, 2.0],
        [0.4, 2.7],
        [1.8, 3.1],
        [3.4, 2.7],
        [4.4, 1.6],
        [4.6, 0.9],
      ],
      26,
      60,
    ),
    C.copper,
    { t: [0, 1.4, 0], r: [0, 0, HP] },
    0.32,
    0.8,
  );
  A(cyl(1.0, 0.35, 18, 0.9), C.copper, { t: [0, 6.1, 0] }, 0.3, 0.8);
  A(sphere(0.32, 10, 8), C.dark, { t: [0, 6.5, 0] });
  A(
    tube(
      spline(
        [
          [2.4, 3.2, 0],
          [3.6, 3.9, 0],
          [4.1, 5.2, 0],
          [5.0, 5.7, 0],
        ],
        14,
      ),
      Array.from({ length: 15 }, (_, i) => 0.62 - i * 0.025),
      12,
    ),
    C.copper,
    null,
    0.32,
    0.8,
  );
  A(
    tube(
      spline(
        [
          [-1.7, 5.2, 0],
          [-1.6, 8, 0],
          [0, 9, 0],
          [1.6, 8, 0],
          [1.7, 5.2, 0],
        ],
        22,
      ),
      0.17,
      8,
    ),
    C.iron,
  );
  A(cyl(0.24, 2.7, 10, 0.24, 'x'), C.dark, { t: [0, 9, 0] });
  for (let i = 0; i < 3; i++)
    A(
      log(
        [Math.sin(i * 2.09) * 2.6, 0, Math.cos(i * 2.09) * 2.6],
        [Math.sin(i * 2.09) * 1.9, 1.8, Math.cos(i * 2.09) * 1.9],
        0.22,
      ),
      C.iron,
    );
  for (let i = 0; i < 9; i++)
    A(
      B(1.1, 0.8, 0.8, 0.2),
      i % 2 ? C.stone : '#8c8478',
      { t: [Math.sin(i * 0.7) * 2.4, 0.25, Math.cos(i * 0.7) * 2.4], r: [0, i * 0.7, 0] },
      1,
    );
  glow(cyl(1.2, 0.6, 12, 0.5), '#ff7a2c', { t: [0, 0.6, 0] });
});
/** The lost nickel, found, half of it: a mountain under a big sky, and the number below it. */
put('nickel', (A) => {
  const cy = 2.1,
    T = 0.12,
    // a point on the face: x to the right, y up from the middle, d in front of it
    F = (x, y, d) => ({
      t: [x, cy + y * Math.cos(T) - (0.35 + d) * Math.sin(T), y * Math.sin(T) + (0.35 + d) * Math.cos(T)],
      r: [T, 0, 0],
    });
  A(cyl(3.4, 0.7, 44, 3.4, 'z'), C.steel, { t: [0, cy, 0], r: [T, 0, 0] }, 0.34, 0.85);
  A(
    tube(
      circle(0, 0, 3.28, 44).map((p) => [p[0], p[1], 0]),
      0.17,
      6,
      true,
    ),
    '#dfe3e4',
    F(0, 0, 0.02),
    0.3,
    0.85,
  );
  for (let i = 0; i < 40; i++)
    A(sphere(0.085, 6, 5), '#eceeee', F(Math.sin(i * 0.157) * 2.92, Math.cos(i * 0.157) * 2.92, 0.02), 0.4, 0.6);
  A(
    extrude(
      [
        [2.45, 0],
        [1.5, 1.4],
        [1.12, 1.05],
        [0.25, 2.25],
        [-1.02, 0.82],
        [-1.5, 1.25],
        [-2.45, 0],
      ],
      0,
      0.2,
    ),
    '#6e767a',
    F(0, -0.1, 0),
    0.5,
    0.6,
  );
  A(
    extrude(
      [
        [-0.08, 1.66],
        [0.18, 1.42],
        [0.42, 1.68],
        [0.78, 1.52],
        [0.25, 2.25],
        [-0.42, 1.5],
      ],
      0,
      0.3,
    ),
    '#f1f3f2',
    F(0, -0.1, 0),
    0.5,
    0.4,
  );
  A(B(5.1, 0.2, 0.24, 0.03), '#6e767a', F(0, -0.22, 0.06), 0.5, 0.6);
  const S = (w, h, x, y) => A(B(w, h, 0.34, 0.04), '#565e62', F(x, y - 1.36, 0.08), 0.5, 0.6);
  S(1.36, 0.32, 0, 0.76);
  S(0.32, 0.9, -0.52, 0.46);
  S(1.2, 0.32, 0, 0.12);
  S(0.32, 0.86, 0.52, -0.3);
  S(1.36, 0.32, 0, -0.62);
  for (let i = 0; i < 9; i++)
    A(sphere(0.4 + (i % 3) * 0.16, 8, 6), '#8c8175', { t: [-3 + i * 0.75, 0.05, (i % 2) * 0.9 - 0.3], s: [1.3, 0.6, 1] }, 1);
});
/** Neon on a pole: the Painted Mare. */
put('mare', (A, glow) => {
  for (const x of [-0.7, 0.7]) A(cyl(0.16, 9.4, 9), C.spruce, { t: [x, 4.7, 0] }, 0.4, 0.4);
  A(B(5.4, 1.5, 0.5, 0.06), C.cream, { t: [0, 5.0, 0] });
  A(B(5.1, 1.2, 0.56, 0.03), C.spruce, { t: [0, 5.0, 0] });
  for (let i = 0; i < 5; i++) glow(B(0.62, 0.62, 0.62), '#ffc94a', { t: [-1.9 + i * 0.95, 5.0, 0] });
  // a horse at a gallop, drawn in one line
  const H = spline(
    [
      [-2.5, 8.2],
      [-1.9, 8.55],
      [-1.2, 8.4],
      [-0.2, 8.45],
      [0.7, 8.7],
      [1.2, 9.5],
      [1.55, 10.1],
      [1.75, 10.35],
      [1.85, 10.05],
      [2.6, 9.55],
      [2.45, 9.3],
      [1.85, 9.35],
      [1.5, 8.7],
      [1.45, 8.05],
      [2.2, 7.55],
      [2.75, 7.0],
      [2.55, 6.9],
      [1.8, 7.3],
      [1.1, 7.5],
      [0.2, 7.5],
      [-0.8, 7.55],
      [-1.2, 7.1],
      [-1.9, 6.6],
      [-2.5, 6.75],
      [-2.4, 6.95],
      [-1.85, 6.95],
      [-1.65, 7.4],
      [-1.85, 7.85],
      [-2.2, 7.75],
      [-2.9, 7.4],
    ],
    90,
  );
  for (const z of [0.2, -0.2])
    glow(
      tube(
        H.map((p) => [p[0], p[1], z]),
        0.055,
        6,
        true,
      ),
      '#ff6a5a',
    );
  A(
    extrude(
      H.map((p) => [p[0], p[1]]),
      -0.12,
      0.12,
    ),
    '#40332e',
  );
  for (const z of [0.2, -0.2])
    glow(
      tube(
        spline(
          [
            [1.6, 10.2],
            [1.0, 9.7],
            [0.55, 9.0],
            [0.1, 9.1],
          ].map((p) => [p[0], p[1], z]),
          12,
        ),
        0.05,
        5,
      ),
      '#ffc94a',
    );
  glow(
    tube(
      spline(
        [
          [-2.6, 8.1, 0.2],
          [-3.2, 8.3, 0.2],
          [-3.7, 7.8, 0.2],
        ],
        8,
      ),
      0.05,
      5,
    ),
    '#ffc94a',
  );
});
/** Upper Crust Lodge. */
put('lodge', (A, glow) => {
  A(B(30, 4, 14, 0.1), C.stone, { t: [0, 2, 0] }, 1);
  gable(A, 13, 5, 16, 9, '#7a5636', '#4d5357', [0, 4, 0], 1.6);
  for (const s of [1, -1]) {
    gable(A, 10, 4, 11, 4.4, '#8a6340', '#4d5357', [s * 10.6, 4, -0.6], 1.2, 0);
    A(B(1.9, 13, 1.9, 0.12), C.stone, { t: [s * 6.6, 10, -4] }, 1);
  }
  for (let k = 0; k < 4; k++) {
    const y = 5.4 + k * 2.9,
      w = [10.4, 10.0, 6.2, 2.6][k],
      n = [6, 6, 4, 2][k];
    for (let i = 0; i < n; i++)
      glow(B(w / n - 0.24, 2.4, 0.12), k % 2 ? '#ffc675' : '#ffd591', { t: [-w / 2 + (i + 0.5) * (w / n), y, 8.06] });
  }
  A(B(26, 0.3, 4.6), C.wood, { t: [0, 4.1, 9.6] });
  for (let i = 0; i < 14; i++) A(cyl(0.09, 1.1, 6), C.wood, { t: [-12.6 + i * 1.94, 4.8, 11.7] });
  A(cyl(0.09, 25.4, 6, 0.09, 'x'), C.wood, { t: [0, 5.35, 11.7] });
  for (let i = 0; i < 7; i++) A(cyl(0.26, 4, 8), C.dark, { t: [-12 + i * 4, 2, 11.4] });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) glow(B(1.8, 1.6, 0.1), '#ffcf86', { t: [s * (8 + i * 2.6), 6.4, 4.98] });
  for (const x of [-9, -3, 3, 9]) glow(B(1.6, 1.7, 0.12), '#ffbf70', { t: [x, 2.2, 7.06] });
  slice(A, 3, [0, 18.6, 6.2]);
});
/** Station at either end of the gondola. The cable enters at the front, 6 m up. */
put('gstation', (A, glow) => {
  A(B(9, 0.8, 14), C.stone, { t: [0, 0.4, 0] });
  for (const [x, z] of [
    [4, 6],
    [-4, 6],
    [4, -6],
    [-4, -6],
    [4, 0],
    [-4, 0],
  ])
    A(B(0.5, 7, 0.5), C.dark, { t: [x, 3.9, z] });
  for (const s of [1, -1]) A(B(5.6, 0.3, 15.6), '#4d5357', { t: [s * 2.5, 8.6, 0], r: [0, 0, -s * 0.42] });
  A(cyl(2.3, 0.4, 26), C.gold, { t: [0, 6.2, -2.6] }, 0.4, 0.4);
  A(cyl(0.4, 6, 10), C.iron, { t: [0, 3.4, -2.6] });
  A(B(8.4, 3, 0.3), C.red, { t: [0, 2.2, -6] });
  A(B(3, 2.6, 3, 0.05), C.cream, { t: [-2.4, 2.1, -4] });
  glow(B(1.9, 1, 0.1), '#ffcf86', { t: [-2.4, 2.6, -2.46] });
  for (let i = 0; i < 8; i++) glow(sphere(0.13, 6, 5), '#ffd08a', { t: [-3.5 + i, 7.0, 7.4] });
  A(B(5, 1.1, 0.24, 0.04), C.dark, { t: [0, 8.1, 7.5] });
  A(B(4.6, 0.8, 0.3, 0.02), C.gold, { t: [0, 8.1, 7.5] });
});
put('pylon', (A) => {
  A(cyl(0.75, 18, 12, 0.42), C.spruce, { t: [0, 8.5, 0] }, 0.5, 0.3);
  A(B(6.6, 0.5, 0.6), C.spruce, { t: [0, 17.3, 0] }, 0.5, 0.3);
  for (const s of [1, -1]) {
    A(B(0.3, 0.4, 3), C.iron, { t: [s * 2.9, 17, 0] });
    for (let i = 0; i < 4; i++) A(cyl(0.24, 0.12, 10, 0.24, 'x'), C.gold, { t: [s * 2.9, 16.72, -1.2 + i * 0.8] });
  }
  A(cyl(1.4, 1, 12), C.stone, { t: [0, 0, 0] });
  for (let i = 0; i < 12; i++) A(B(0.5, 0.05, 0.06), C.steel, { t: [0, 1.5 + i * 1.2, 0.72 - i * 0.02] }, 0.4, 0.7);
});
/** Gondola cabin; hangs below its origin on the cable. The golden one is the one you race. */
put(
  'cabin',
  (A, glow) => {
    A(B(2.0, 1.15, 1.9, 0.22), '#ffffff', { t: [0, -3.75, 0] });
    A(B(1.94, 0.95, 1.84, 0.12), '#1d2a30', { t: [0, -2.75, 0] }, 0.15, 0.2);
    A(B(2.04, 0.3, 1.94, 0.12), '#ffffff', { t: [0, -2.2, 0] });
    for (const [x, z] of [
      [0.95, 0.9],
      [-0.95, 0.9],
      [0.95, -0.9],
      [-0.95, -0.9],
    ])
      A(B(0.1, 1.1, 0.1), '#ffffff', { t: [x, -2.75, z] });
    A(cyl(0.05, 2.1, 7), C.iron, { t: [0, -1.05, 0] });
    A(B(0.2, 0.22, 0.9), C.iron, { t: [0, 0, 0] });
    for (const s of [1, -1]) A(B(0.08, 0.9, 1.0), C.steel, { t: [s * 1.06, -3.5, 0] });
    glow(B(0.7, 0.1, 0.7), '#ffe0a8', { t: [0, -2.38, 0] });
  },
  { tinted: 1 },
);
/** The Last Slice: a round stone oven house on the very top. */
put('lastslice', (A, glow, m, R) => {
  A(cyl(8.4, 0.7, 30, 8.7), C.stone, { t: [0, 0.2, 0] }, 1);
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < 22; i++) {
      const a = ((i + (k % 2) * 0.5) / 22) * 6.2832;
      if (k < 4 && Math.abs(((a + 3.1416) % 6.2832) - 3.1416) < 0.3) continue;
      A(
        B(1.12, 0.62, 0.7, 0.14),
        ['#a39b8e', '#8f877b', '#b3aa9b'][(i + k * 2) % 3],
        { t: [Math.sin(a) * 3.8, 0.85 + k * 0.6, Math.cos(a) * 3.8], r: [0, a, R.range(-0.04, 0.04)] },
        1,
      );
    }
  A(sphere(3.95, 26, 9, HP, Math.PI), C.brick, { t: [0, 4.3, 0], r: [0, 0, HP], s: [0.72, 1, 1] });
  A(cyl(0.62, 3, 12), C.brick, { t: [-1.4, 7.6, -1.2] });
  A(cyl(0.8, 0.3, 12), C.stone, { t: [-1.4, 9.1, -1.2] });
  A(B(2.3, 2.6, 0.7, 0.1), '#241812', { t: [0, 1.75, 3.7] });
  glow(B(1.7, 0.8, 0.1), '#ff8a2c', { t: [0, 2.6, 4.02] });
  A(B(3, 0.16, 1, 0.03), C.pale, { t: [0, 1.5, 4.4] });
  slice(A, 0.6, [-0.7, 1.68, 4.35]);
  slice(A, 0.6, [0.6, 1.68, 4.35]);
  // the roof sign: one slice, two stories high, standing on its crust
  A(
    extrude(
      [
        [-2.5, 0],
        [2.5, 0],
        [0, 5.6],
      ],
      -0.25,
      0.25,
    ),
    C.cheese,
    { t: [0, 7.1, 0.4] },
  );
  A(cyl(0.5, 5.6, 12, 0.5, 'x'), C.dough, { t: [0, 7.1, 0.4] });
  for (const [x, y, r] of [
    [-0.9, 1.3, 0.5],
    [0.85, 1.5, 0.48],
    [0, 2.9, 0.42],
  ])
    A(cyl(r, 0.62, 16, r, 'z'), C.red, { t: [x, 7.1 + y, 0.4] });
  for (let i = 0; i < 9; i++)
    for (const s of [1, -1]) glow(sphere(0.12, 6, 5), '#ffe0a0', { t: [s * lerp(2.75, 0.15, i / 8), 7.3 + (i / 8) * 5.5, 0.7] });
  for (let i = 0; i < 5; i++) {
    const a = 1.1 + i * 0.95;
    A(cyl(0.62, 0.1, 14), C.pale, { t: [Math.sin(a) * 6.6, 1.35, Math.cos(a) * 6.6] });
    A(cyl(0.12, 0.9, 8), C.wood, { t: [Math.sin(a) * 6.6, 0.9, Math.cos(a) * 6.6] });
    for (const q of [0.8, 3.9])
      A(cyl(0.24, 0.55, 9, 0.2), C.wood, {
        t: [Math.sin(a) * 6.6 + Math.cos(q) * 1.1, 0.8, Math.cos(a) * 6.6 + Math.sin(q) * 1.1],
      });
  }
  for (let i = 0; i < 26; i++) {
    const a = 0.55 + (i / 25) * 5.2;
    A(cyl(0.06, 1.1, 5), C.wood, { t: [Math.sin(a) * 8.2, 1.05, Math.cos(a) * 8.2] });
  }
  A(
    tube(
      Array.from({ length: 30 }, (_, i) => [Math.sin(0.55 + (i / 29) * 5.2) * 8.2, 1.6, Math.cos(0.55 + (i / 29) * 5.2) * 8.2]),
      0.07,
      6,
    ),
    C.wood,
  );
});
/** Two moose, cut from plywood, standing in the lake that is named after them. */
put('moose', (A) => {
  const M = [
    [-2.6, 2.6],
    [-2.8, 3.4],
    [-2.2, 3.9],
    [-0.6, 4.1],
    [0.6, 4.6],
    [1.5, 5.0],
    [1.9, 5.6],
    [1.2, 6.0],
    [0.7, 6.9],
    [1.3, 6.6],
    [1.5, 7.3],
    [1.8, 6.5],
    [2.3, 7.1],
    [2.3, 6.3],
    [2.9, 6.7],
    [2.6, 5.9],
    [3.1, 5.6],
    [3.6, 5.0],
    [3.5, 4.6],
    [2.7, 4.6],
    [2.5, 4.0],
    [2.1, 3.4],
    [1.9, 2.6],
    [1.9, 0],
    [1.45, 0],
    [1.4, 2.0],
    [1.1, 0],
    [0.7, 0],
    [0.8, 2.4],
    [-1.4, 2.4],
    [-1.5, 0],
    [-1.95, 0],
    [-1.9, 1.8],
    [-2.3, 0],
    [-2.7, 0],
  ];
  for (const [x, z, s, f] of [
    [-2.6, 0, 1, 1],
    [3.6, 2.4, 0.82, -1],
  ]) {
    A(extrude(f > 0 ? M : M.map((p) => [-p[0], p[1]]).reverse(), -0.09, 0.09), C.dark, { t: [x, -0.6, z], s });
    A(sphere(0.12, 7, 5), C.cream, { t: [x + f * 2.75 * s, 5.15 * s - 0.6, z + 0.1] });
  }
});
/** Heron on one leg, bronze, three of them make a landmark. */
put('heron', (A) => {
  const b = '#4e6a6e';
  A(cyl(0.06, 3.2, 6), b, { t: [0, 1.6, 0] }, 0.4, 0.6);
  A(log([0.1, 3.1, 0.1], [0.5, 2.2, 0.35], 0.05, 5), b, null, 0.4, 0.6);
  A(sphere(0.62, 14, 10), b, { t: [0, 3.6, -0.15], s: [0.62, 0.72, 1.35], r: [-0.35, 0, 0] }, 0.4, 0.6);
  A(
    tube(
      spline(
        [
          [0, 3.8, 0.45],
          [0, 4.5, 0.75],
          [0, 5.1, 0.35],
          [0, 5.6, 0.5],
        ],
        14,
      ),
      Array.from({ length: 15 }, (_, i) => 0.17 - i * 0.004),
      9,
    ),
    b,
    null,
    0.4,
    0.6,
  );
  A(sphere(0.19, 10, 8), b, { t: [0, 5.66, 0.6], s: [0.85, 0.9, 1.4] }, 0.4, 0.6);
  A(cyl(0.07, 0.95, 7, 0.01, 'z'), C.gold, { t: [0, 5.64, 1.22] }, 0.4, 0.5);
  A(cyl(0.9, 0.4, 14, 1), C.stone, { t: [0, 0.1, 0] }, 1);
});
/** Ice-fishing hut on Cold Plate Lake. */
put('icehut', (A, glow) => {
  gable(A, 2.6, 2.1, 3, 0.9, C.red, C.white, [0, 0.2, 0], 0.3);
  for (const x of [-1.1, 1.1]) A(B(0.16, 0.16, 4), C.wood, { t: [x, 0.08, 0] });
  A(B(0.9, 1.7, 0.1), C.cream, { t: [-0.4, 1.1, 1.52] });
  glow(B(0.5, 0.5, 0.1), '#ffcf86', { t: [0.75, 1.5, 1.52] });
  A(cyl(0.09, 1.6, 7), C.iron, { t: [0.8, 3.2, -0.8] });
  A(cyl(0.3, 0.05, 14), '#173540', { t: [2.4, 0.03, 1.2] }, 0.2);
  A(cyl(0.16, 0.42, 9, 0.2), C.gold, { t: [2.9, 0.21, 1.7] });
  A(log([2.4, 0.05, 1.2], [3.1, 1.2, 1.4], 0.025, 5), C.wood);
});
/** Crop duster, parked by the strip. */
put('duster', (A) => {
  A(
    lathe(
      [
        [0, 0.32],
        [0.5, 0.62],
        [2.2, 0.72],
        [4.4, 0.5],
        [6.6, 0.16],
        [6.7, 0.01],
      ],
      16,
      60,
    ),
    C.gold,
    { t: [0, 1.7, 2.6], r: [0, HP, 0] },
    0.45,
  );
  for (const y of [1.25, 2.75]) A(B(10.6, 0.14, 1.5, 0.06), C.cream, { t: [0, y, 1.0] });
  for (const x of [-3.7, 3.7]) for (const z of [0.55, 1.45]) A(log([x, 1.3, z], [x, 2.75, z], 0.045, 5), C.dark);
  for (const x of [-0.5, 0.5]) A(log([x, 2.2, 1.1], [x * 1.4, 2.75, 1.1], 0.045, 5), C.dark);
  A(B(3.4, 0.1, 0.9, 0.04), C.cream, { t: [0, 1.95, -3.7] });
  A(
    extrude(
      [
        [0, 0],
        [0.95, 0],
        [0.7, 1.35],
        [0.25, 1.4],
      ],
      -0.05,
      0.05,
    ),
    C.red,
    { t: [0, 1.95, -3.2], r: [0, HP, 0] },
  );
  A(B(0.7, 0.42, 0.9, 0.1), '#1d2a30', { t: [0, 2.35, 0.2] }, 0.15);
  A(cyl(0.2, 0.3, 12, 0.05, 'z'), C.red, { t: [0, 1.7, 2.8] });
  A(B(0.16, 2.4, 0.06), C.dark, { t: [0, 1.7, 2.82], r: [0, 0, 0.5] });
  for (const x of [-0.95, 0.95]) {
    A(cyl(0.36, 0.2, 14, 0.36, 'x'), C.iron, { t: [x, 0.36, 1.5] });
    A(log([x, 0.4, 1.5], [x * 0.4, 1.3, 1.5], 0.06, 6), C.steel);
  }
});

// ---- farm buildings, forgotten cars, road closures ----------------------------------------------------------------
put('barn', (A, glow) => {
  const w = 11,
    d = 16;
  A(
    extrude(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2, 5],
        [w / 2 - 1.7, 8.2],
        [0, 10],
        [-w / 2 + 1.7, 8.2],
        [-w / 2, 5],
      ],
      -d / 2,
      d / 2 - 0.3,
    ),
    C.red,
  );
  const E = [
    [-w / 2 - 0.5, 4.5],
    [-w / 2 + 1.6, 8.35],
    [0, 10.2],
    [w / 2 - 1.6, 8.35],
    [w / 2 + 0.5, 4.5],
  ];
  for (let k = 0; k < 4; k++) {
    const a = E[k],
      b = E[k + 1],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    A(B(l + 0.1, 0.18, d + 1.4), '#5b5f62', {
      t: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0],
      r: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])],
    });
  }
  for (let i = 0; i < 11; i++) {
    A(B(0.07, 5, 0.06), '#8d2f22', { t: [-5 + i, 2.5, d / 2 - 0.28] });
    for (const s of [1, -1]) A(B(0.06, 5, 0.07), '#8d2f22', { t: [(s * w) / 2, 2.5, -7 + i * 1.4] });
  }
  const X = (cx, cy, ww, hh, z) => {
    for (const [a, b, c, e] of [
      [0, hh / 2, ww, 0.18],
      [0, -hh / 2, ww, 0.18],
      [ww / 2, 0, 0.18, hh],
      [-ww / 2, 0, 0.18, hh],
    ])
      A(B(c, e, 0.12), C.white, { t: [cx + a, cy + b, z] });
    const l = Math.hypot(ww, hh);
    for (const s of [1, -1]) A(B(l, 0.16, 0.1), C.white, { t: [cx, cy, z], r: [0, 0, s * Math.atan2(hh, ww)] });
  };
  // one door slid open: there is something inside
  A(B(5.2, 3.9, 0.2), '#120d0a', { t: [0, 1.95, d / 2 - 0.32] });
  A(B(2.6, 3.9, 0.14), '#9c3527', { t: [-3.9, 1.95, d / 2 - 0.1] });
  X(-3.9, 1.95, 2.4, 3.6, d / 2 + 0.02);
  A(B(8.4, 0.16, 0.2), C.iron, { t: [-1.2, 4.0, d / 2 - 0.12] });
  A(B(2, 1.8, 0.2), '#120d0a', { t: [0, 6.6, d / 2 - 0.3] });
  X(0, 6.6, 2.1, 1.9, d / 2 - 0.14);
  A(log([0, 9.4, d / 2 - 0.4], [0, 9.4, d / 2 + 1.5], 0.12), C.dark);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) A(B(0.12, 0.9, 1), C.white, { t: [(s * w) / 2, 3.2, -5.4 + i * 3.4] });
  glow(cyl(0.2, 0.2, 9, 0.28), '#ffd08a', { t: [2.9, 4.5, d / 2 + 0.2] });
  A(cyl(1.7, 10.5, 16), '#b9b4a8', { t: [8.4, 5.2, -4] });
  A(sphere(1.75, 16, 7, HP, Math.PI), C.steel, { t: [8.4, 10.4, -4], r: [0, 0, HP], s: [0.7, 1, 1] }, 0.35, 0.7);
  for (let i = 0; i < 5; i++) A(cyl(1.74, 0.1, 16), '#8f8a7e', { t: [8.4, 1.4 + i * 2, -4] });
});
/** Mine shed: the mountain version of a barn. */
put('shed', (A, glow, m, R) => {
  const c = ['#8a7a66', '#79695a', '#998870'];
  A(
    extrude(
      [
        [-3.6, 0],
        [3.6, 0],
        [3.6, 3.2],
        [-3.6, 4.4],
      ],
      -4,
      3.8,
    ),
    '#7d6c58',
  );
  for (let i = 0; i < 12; i++) {
    A(B(0.56, 3.3 + (11 - i) * 0.1, 0.1), c[i % 3], {
      t: [-3.3 + i * 0.6, 1.65 + (11 - i) * 0.05, -4.02],
      r: [0, 0, R.range(-0.015, 0.015)],
    });
    if (i < 2 || i > 9)
      A(B(0.56, 3.3 + (11 - i) * 0.1, 0.1), c[(i + 1) % 3], { t: [-3.3 + i * 0.6, 1.65 + (11 - i) * 0.05, 3.84] });
    for (const s of [1, -1])
      A(B(0.1, s > 0 ? 3.1 : 4.3, 0.6), c[(i + 2) % 3], { t: [s * 3.62, s > 0 ? 1.55 : 2.15, -3.7 + i * 0.66] });
  }
  A(B(4.6, 2.9, 0.12), '#120d0a', { t: [0, 1.45, 3.84] });
  A(B(8.4, 0.14, 9.2), '#8a5a42', { t: [0, 3.98, -0.1], r: [0, 0, -0.165] });
  for (let i = 0; i < 9; i++) A(B(0.1, 0.1, 9.2), '#74472f', { t: [-3.9 + i * 0.97, 4.72 - i * 0.162, -0.1] });
  A(B(1.4, 2.7, 0.1), c[2], { t: [-2.9, 1.35, 4.35], r: [0, 0.7, 0.05] });
  glow(cyl(0.14, 0.24, 8, 0.1), '#ffc06a', { t: [2.7, 2.9, 4.0] });
  for (let i = 0; i < 6; i++)
    A(B(1.1, 0.5, 0.8, 0.2), '#8c8175', { t: [4.4 + (i % 2) * 0.8, 0.2, -3 + i * 1.1], r: [0, i, 0] }, 1);
});
/** The shape of a car under a dusty tarp. */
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
put('closepost', (A, glow) => {
  A(B(1.0, 0.7, 1.0, 0.1), C.stone, { t: [0, 0.35, 0] }, 1);
  A(B(0.42, 2.2, 0.42, 0.04), C.dark, { t: [0, 1.4, 0] });
  A(B(0.7, 0.5, 0.5, 0.08), C.gold, { t: [0, 1.25, 0.05] });
  A(B(0.34, 0.5, 0.34, 0.05), C.iron, { t: [0, 2.7, 0] });
  glow(cyl(0.13, 0.4, 10, 0.13, 'z'), '#ff5a3a', { t: [0, 2.72, 0] });
});
/** Reaches along +x from its hinge. */
put('closearm', (A) => {
  A(B(5.8, 0.24, 0.12, 0.02), C.cream, { t: [2.9, 0, 0] });
  for (let i = 0; i < 9; i++)
    A(
      extrude(
        [
          [0, 0],
          [0.3, 0],
          [0.42, 0.25],
          [0.12, 0.25],
        ],
        -0.075,
        0.075,
      ),
      C.red,
      { t: [0.25 + i * 0.62, -0.125, 0] },
    );
  A(B(1.1, 0.42, 0.34, 0.06), C.iron, { t: [-0.75, 0, 0] });
  A(B(2.3, 0.95, 0.08, 0.03), C.dark, { t: [3.5, -0.62, 0] });
  A(B(2.14, 0.8, 0.1, 0.02), C.gold, { t: [3.5, -0.62, 0] });
  for (const [w, y] of [
    [1.6, -0.46],
    [1.2, -0.76],
  ])
    A(B(w, 0.13, 0.13), C.dark, { t: [3.5, y, 0] });
  for (const x of [2.6, 4.4]) A(cyl(0.02, 0.2, 5), C.iron, { t: [x, -0.12, 0] });
});
put('billboard', (A, glow) => {
  for (const x of [-3, 0, 3]) A(cyl(0.18, 6.4, 8), C.wood, { t: [x, 3.2, -0.25] });
  A(B(8.6, 3.7, 0.24, 0.03), C.dark, { t: [0, 5.1, 0] });
  A(B(8.3, 3.4, 0.28), C.spruce, { t: [0, 5.1, 0] });
  A(
    extrude(
      [
        [-1.3, 0],
        [1.3, 0],
        [0, 2.6],
      ],
      -0.2,
      0.2,
    ),
    C.cheese,
    { t: [-2.5, 3.75, 0] },
  );
  A(cyl(0.26, 2.9, 10, 0.26, 'x'), C.dough, { t: [-2.5, 3.75, 0] });
  for (const [x, y, r] of [
    [-0.45, 0.6, 0.24],
    [0.45, 0.7, 0.23],
    [0, 1.35, 0.2],
  ])
    A(cyl(r, 0.46, 14, r, 'z'), C.red, { t: [-2.5 + x, 3.75 + y, 0] });
  for (const [w, y] of [
    [3.7, 6.1],
    [2.7, 5.4],
  ])
    A(B(w, 0.36, 0.34), C.cream, { t: [1.6, y, 0] });
  A(
    extrude(
      [
        [-1.4, 0.18],
        [0.5, 0.18],
        [0.5, 0.5],
        [1.3, 0],
        [0.5, -0.5],
        [0.5, -0.18],
        [-1.4, -0.18],
      ],
      -0.18,
      0.18,
    ),
    C.gold,
    { t: [1.6, 4.3, 0] },
  );
  for (const x of [-2.6, 0, 2.6]) {
    A(log([x, 3.1, 0.1], [x, 3.0, 1.1], 0.03, 5), C.iron);
    glow(B(0.4, 0.1, 0.16), '#ffe0a0', { t: [x, 3.05, 1.12] });
  }
});
put('watertower', (A, glow) => {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566;
    A(
      log([Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4], [Math.sin(a) * 3.6, 17, Math.cos(a) * 3.6], 0.22, 8),
      C.steel,
      null,
      0.45,
      0.5,
    );
    for (const y of [5.6, 11.2]) {
      const k = 5.4 - (1.8 * y) / 17,
        b = a + 1.2566;
      A(log([Math.sin(a) * k, y, Math.cos(a) * k], [Math.sin(b) * k, y, Math.cos(b) * k], 0.1, 6), C.steel, null, 0.45, 0.5);
    }
  }
  A(cyl(0.7, 17, 12), C.steel, { t: [0, 8.5, 0] }, 0.45, 0.5);
  A(
    lathe(
      [
        [0, 0.8],
        [1.6, 3.6],
        [2.6, 4.5],
        [6.6, 4.6],
        [6.8, 4.5],
        [9.2, 1.2],
        [9.5, 0.01],
      ],
      26,
      40,
    ),
    C.cream,
    { t: [0, 16.6, 0], r: [0, 0, HP] },
  );
  A(cyl(4.66, 0.9, 26, 4.66), C.night, { t: [0, 20.0, 0] });
  A(cyl(4.66, 0.4, 26, 4.66), C.gold, { t: [0, 22.2, 0] });
  A(
    tube(
      circle(0, 0, 5.1, 28).map((p) => [p[0], 19.6, p[1]]),
      0.05,
      4,
      true,
    ),
    C.iron,
  );
  A(cyl(5.2, 0.1, 28), C.steel, { t: [0, 18.7, 0] }, 0.45, 0.5);
  glow(sphere(0.2, 8, 6), '#ff5a4a', { t: [0, 26.3, 0] });
});
put('fence', (A, _, m, R) => {
  for (const x of [-3, 0]) {
    A(cyl(0.1, 1.35, 6), C.pale, { t: [x, 0.62, 0], r: [0, 0, R.range(-0.05, 0.05)] });
    for (const y of [0.45, 0.95]) A(log([x, y, 0.06], [x + 3, y + R.range(-0.05, 0.05), -0.04], 0.06, 6), '#a8916c');
  }
});
put('table', (A) => {
  A(B(1.9, 0.07, 0.8), C.pale, { t: [0, 0.76, 0] });
  for (const z of [-0.7, 0.7]) A(B(1.9, 0.06, 0.28), C.pale, { t: [0, 0.45, z] });
  for (const x of [-0.7, 0.7]) {
    A(log([x, 0, -0.72], [x, 0.74, -0.2], 0.04, 5), C.wood);
    A(log([x, 0, 0.72], [x, 0.74, 0.2], 0.04, 5), C.wood);
    A(log([x, 0.42, -0.8], [x, 0.42, 0.8], 0.035, 5), C.wood);
  }
});
put('pumpkins', (A, _, m, R) => {
  A(B(1.5, 0.5, 1.1), C.pale, { t: [0, 0.25, 0] });
  for (let i = 0; i < 13; i++) {
    const r = R.range(0.17, 0.3),
      up = i > 8 ? 0.62 : 0.55,
      x = i > 8 ? R.range(-0.35, 0.35) : R.range(-0.62, 0.62),
      z = i > 8 ? R.range(-0.2, 0.2) : R.range(-0.42, 0.42);
    const y = i > 8 ? up + 0.32 : up + 0.06;
    A(sphere(r, 10, 7), [C.rust, '#d9822b', C.gold][i % 3], { t: [x, y, z], s: [1.15, 0.86, 1.15] });
    A(cyl(0.025, 0.1, 5), C.leaf, { t: [x, y + r * 0.86, z] });
  }
  for (let i = 0; i < 5; i++)
    A(sphere(R.range(0.2, 0.34), 10, 7), i % 2 ? C.rust : '#d9822b', {
      t: [R.range(-1.4, 1.4), 0.22, 0.95 + R() * 0.5],
      s: [1.15, 0.86, 1.15],
    });
});

// ---- the Nickel and Dime Railroad. Vehicles drive toward +z and stand on the rails at y = 0 --------------------------
const axle = (A, z, r, spokes = 0) => {
  for (const s of [1, -1]) {
    A(cyl(r, 0.12, 20, r, 'x'), C.iron, { t: [s * 0.76, r, z] }, 0.5, 0.4);
    A(cyl(r * 1.12, 0.04, 20, r * 1.12, 'x'), '#4b4b4e', { t: [s * 0.69, r, z] }, 0.4, 0.6);
    if (spokes) A(cyl(r * 0.8, 0.05, 20, r * 0.8, 'x'), C.red, { t: [s * 0.83, r, z] });
    A(cyl(r * 0.24, 0.1, 10, r * 0.24, 'x'), spokes ? C.gold : '#4b4b4e', { t: [s * 0.87, r, z] }, 0.4, 0.5);
  }
};
put('loco', (A, glow) => {
  const G = '#24483f';
  A(cyl(0.82, 5.0, 24, 0.82, 'z'), G, { t: [0, 2.15, 1.0] }, 0.35, 0.3);
  for (const z of [-1.2, 0.1, 1.5, 3.0]) A(cyl(0.845, 0.12, 24, 0.845, 'z'), C.gold, { t: [0, 2.15, z] }, 0.3, 0.8);
  A(cyl(0.86, 0.9, 24, 0.86, 'z'), C.iron, { t: [0, 2.15, 3.85] }, 0.5, 0.4);
  A(cyl(0.7, 0.12, 24, 0.62, 'z'), C.iron, { t: [0, 2.15, 4.34] }, 0.5, 0.4);
  A(cyl(0.2, 0.14, 12, 0.2, 'z'), C.gold, { t: [0, 2.15, 4.42] }, 0.3, 0.8);
  // the funnel is shaped like a chef's hat, by accident
  A(
    lathe(
      [
        [0, 0.24],
        [0.85, 0.26],
        [1.25, 0.62],
        [1.6, 0.66],
        [1.85, 0.4],
        [1.86, 0.3],
      ],
      20,
      45,
    ),
    C.iron,
    { t: [0, 2.85, 3.7], r: [0, 0, HP] },
    0.5,
    0.4,
  );
  A(
    lathe(
      [
        [0, 0.38],
        [0.35, 0.36],
        [0.6, 0.2],
        [0.66, 0.01],
      ],
      16,
      50,
    ),
    C.gold,
    { t: [0, 2.9, 1.9], r: [0, 0, HP] },
    0.3,
    0.8,
  );
  A(
    lathe(
      [
        [0, 0.34],
        [0.35, 0.32],
        [0.58, 0.18],
        [0.62, 0.01],
      ],
      16,
      50,
    ),
    C.gold,
    { t: [0, 2.9, 0.3], r: [0, 0, HP] },
    0.3,
    0.8,
  );
  A(B(0.62, 0.62, 0.5, 0.05), C.red, { t: [0, 3.35, 4.4] });
  glow(cyl(0.24, 0.14, 16, 0.24, 'z'), '#fff0c0', { t: [0, 3.35, 4.7] });
  // cab
  A(B(2.3, 1.5, 0.1), G, { t: [0, 2.0, -1.55] });
  for (const s of [1, -1]) {
    A(B(0.1, 1.3, 2.0), G, { t: [s * 1.12, 1.9, -2.5] });
    A(B(0.12, 0.14, 2.0), C.gold, { t: [s * 1.12, 2.58, -2.5] }, 0.3, 0.8);
    for (const z of [-1.55, -3.45]) A(B(0.14, 1.5, 0.14), G, { t: [s * 1.1, 3.0, z] });
    A(B(0.2, 0.12, 5.9), C.red, { t: [s * 1.02, 1.28, 1.1] });
    A(B(0.34, 0.5, 0.95, 0.05), C.iron, { t: [s * 0.98, 0.8, 3.35] }, 0.5, 0.4);
    A(B(0.08, 0.13, 3.0), C.steel, { t: [s * 0.95, 0.66, 0.9] }, 0.3, 0.8);
    A(log([s * 0.98, 0.8, 2.9], [s * 0.95, 0.66, 1.0], 0.05, 6), C.steel, null, 0.3, 0.8);
  }
  A(
    extrude(
      [
        [-1.35, 0],
        [1.35, 0],
        [1.25, 0.22],
        [0, 0.42],
        [-1.25, 0.22],
      ],
      -1.2,
      1.2,
    ),
    C.red,
    { t: [0, 3.7, -2.5] },
  );
  glow(B(0.7, 0.5, 0.05), '#ff8a2c', { t: [0, 1.75, -1.62] });
  A(B(1.9, 0.3, 7.4), C.iron, { t: [0, 1.12, 0.6] });
  for (const z of [-0.4, 0.9, 2.2]) axle(A, z, 0.56, 1);
  axle(A, 3.5, 0.32);
  // the plow in front
  for (let i = -4; i <= 4; i++) A(log([i * 0.24, 0.95, 4.35], [i * 0.29, 0.14, 5.25 - Math.abs(i) * 0.17], 0.045, 5), C.gold);
  A(B(2.3, 0.2, 0.2), C.red, { t: [0, 0.98, 4.35] });
  for (let i = 0; i < 6; i++) A(B(0.1, 0.1, 0.1), C.gold, { t: [0, 3.03, -0.7] });
  A(cyl(0.16, 0.2, 12, 0.24), C.gold, { t: [0, 3.18, 1.1] }, 0.3, 0.8);
});
const deck = (A, w, l, col = C.dark) => {
  A(B(w, 0.26, l), col, { t: [0, 0.98, 0] });
  for (const e of [1, -1]) {
    for (const d of [-0.55, 0.55]) axle(A, e * (l / 2 - 1.35) + d, 0.36);
    A(B(1.2, 0.3, 1.7), C.iron, { t: [0, 0.56, e * (l / 2 - 1.35)] });
    A(B(0.2, 0.2, 0.7), C.iron, { t: [0, 0.86, e * (l / 2 + 0.25)] });
  }
};
put('tender', (A) => {
  deck(A, 2.0, 4.4);
  A(B(2.2, 1.35, 4.1, 0.08), '#24483f', { t: [0, 1.8, 0] }, 0.4, 0.3);
  A(B(2.26, 0.1, 4.16), C.gold, { t: [0, 2.42, 0] }, 0.3, 0.8);
  A(B(1.8, 0.7, 2.6, 0.3), '#1b1917', { t: [0, 2.6, 0.4] }, 1);
  for (const s of [1, -1]) slice(A, 0.7, [s * 1.14, 1.8, 0]);
});
put('coach', (A, glow) => {
  deck(A, 2.4, 10.6);
  A(B(2.5, 1.15, 9.2, 0.04), C.red, { t: [0, 1.7, 0] });
  A(B(2.54, 0.12, 9.24), C.gold, { t: [0, 2.3, 0] });
  A(B(2.36, 0.95, 9.0), '#231a14', { t: [0, 2.8, 0] });
  for (let i = 0; i < 8; i++)
    for (const s of [1, -1]) {
      glow(B(0.06, 0.72, 0.84), '#ffcf86', { t: [s * 1.2, 2.8, -3.95 + i * 1.13] });
      A(B(0.12, 1.0, 0.2), C.red, { t: [s * 1.2, 2.8, -4.5 + i * 1.13] });
    }
  A(
    extrude(
      [
        [-1.42, 0],
        [1.42, 0],
        [1.2, 0.34],
        [0, 0.56],
        [-1.2, 0.34],
      ],
      -5.2,
      5.2,
    ),
    '#4d5357',
    { t: [0, 3.26, 0] },
  );
  A(
    extrude(
      [
        [-0.55, 0],
        [0.55, 0],
        [0.45, 0.3],
        [-0.45, 0.3],
      ],
      -4,
      4,
    ),
    C.cream,
    { t: [0, 3.72, 0] },
  );
  for (const e of [1, -1])
    for (const s of [1, -1]) {
      A(cyl(0.05, 2.2, 6), C.gold, { t: [s * 1.15, 2.2, e * 5.15] }, 0.3, 0.8);
      A(B(0.05, 0.05, 0.6), C.gold, { t: [s * 1.15, 1.9, e * 4.85] }, 0.3, 0.8);
    }
});
put('hopper', (A, glow, m, R) => {
  deck(A, 2.2, 7.4);
  A(
    extrude(
      [
        [-0.8, 0],
        [0.8, 0],
        [1.25, 1.6],
        [-1.25, 1.6],
      ],
      -3.5,
      3.5,
    ),
    '#8a5a3a',
    { t: [0, 1.1, 0] },
  );
  for (let i = 0; i < 7; i++)
    for (const s of [1, -1]) A(B(0.12, 1.7, 0.14), '#74472f', { t: [s * 1.08, 1.9, -3.3 + i * 1.1], r: [0, 0, s * -0.26] });
  // a load of tomatoes, if anybody asks
  for (let i = 0; i < 46; i++)
    A(
      sphere(0.3, 7, 5),
      i % 5 ? '#b83a26' : '#d0603a',
      { t: [R.range(-0.95, 0.95), 2.72 + R() * 0.16, R.range(-3.2, 3.2)] },
      0.4,
    );
});
put('caboose', (A, glow) => {
  deck(A, 2.4, 7);
  A(B(2.4, 2.0, 5, 0.04), C.gold, { t: [0, 2.1, 0] });
  A(B(2.9, 0.18, 6.8), C.spruce, { t: [0, 3.2, 0] });
  A(B(1.7, 0.9, 1.7), C.gold, { t: [0, 3.7, -0.4] });
  A(B(2.1, 0.14, 2.1), C.spruce, { t: [0, 4.2, -0.4] });
  for (const s of [1, -1]) {
    for (const z of [-1.4, 1.4]) glow(B(0.06, 0.7, 0.8), '#ffcf86', { t: [s * 1.2, 2.4, z] });
    glow(B(0.06, 0.4, 1.0), '#ffcf86', { t: [s * 0.86, 3.75, -0.4] });
    A(cyl(0.04, 2, 6), C.iron, { t: [s * 1.1, 2.1, -3.3] });
    A(cyl(0.04, 2, 6), C.iron, { t: [s * 1.1, 2.1, 3.3] });
    glow(sphere(0.14, 8, 6), '#ff4a3a', { t: [s * 0.95, 2.6, -3.35] });
  }
  A(cyl(0.12, 1.1, 8), C.iron, { t: [0.6, 3.8, 1.5] });
});
put('depot', (A, glow) => {
  A(B(18, 0.9, 5.4), '#9b8a72', { t: [0, 0.45, 3.4] });
  A(B(14, 0.9, 6.4), C.stone, { t: [0, 0.45, -2.2] });
  A(B(13, 3.6, 5.4), C.cream, { t: [0, 2.7, -2.2] });
  A(B(13.06, 1.0, 5.46), C.spruce, { t: [0, 1.4, -2.2] });
  for (const s of [1, -1]) A(B(19, 0.2, 5.2), C.red, { t: [0, 5.1, -2.2 + s * 2.3], r: [s * 0.36, 0, 0] });
  A(B(19, 0.2, 0.7), C.dark, { t: [0, 5.95, -2.2] });
  for (let i = 0; i < 6; i++) {
    A(cyl(0.12, 3.4, 7), C.spruce, { t: [-8.4 + i * 3.36, 2.6, 2.1] });
    A(log([-8.4 + i * 3.36, 3.7, 2.1], [-8.4 + i * 3.36, 4.4, 1.1], 0.07, 5), C.spruce);
  }
  for (const x of [-4.4, 0, 4.4]) {
    A(B(1.2, 2.4, 0.1), C.red, { t: [x + 1.6, 2.1, 0.52] });
    glow(B(1.2, 1.2, 0.1), '#ffcf86', { t: [x - 0.4, 2.8, 0.52] });
  }
  A(B(5, 0.8, 0.16, 0.03), C.dark, { t: [0, 4.35, 2.3] });
  A(B(4.7, 0.56, 0.2), C.gold, { t: [0, 4.35, 2.3] });
  A(cyl(0.5, 0.16, 18, 0.5, 'z'), C.white, { t: [6.6, 3.9, 2.25] });
  A(B(0.9, 0.8, 0.7, 0.05), C.wood, { t: [-6.2, 1.3, 4.4] });
  A(B(1.1, 0.6, 0.8, 0.05), C.rust, { t: [-7.3, 1.2, 4.2] });
  A(B(2.4, 0.1, 0.6), C.wood, { t: [3.2, 1.35, 2.9] });
});
/** Level crossing: two crossed planks and two lamps. */
put('crossing', (A, glow) => {
  A(cyl(0.07, 3.6, 8), C.white, { t: [0, 1.8, 0] });
  for (const s of [1, -1]) A(B(1.7, 0.24, 0.05, 0.01), C.white, { t: [0, 3.2, 0.09 + s * 0.02], r: [0, 0, s * 0.72] });
  A(B(1.3, 0.1, 0.1), C.iron, { t: [0, 2.25, 0.02] });
  for (const s of [1, -1]) {
    A(cyl(0.24, 0.06, 16, 0.24, 'z'), '#17120f', { t: [s * 0.55, 2.25, 0.08] });
    glow(cyl(0.13, 0.08, 12, 0.13, 'z'), '#ff4030', { t: [s * 0.55, 2.25, 0.12] });
  }
  A(cyl(0.3, 0.2, 10), C.stone, { t: [0, 0.05, 0] });
});
/** Ski lift hut, race banner over the snow, and a shovel nobody uses. */
put('snowcat', (A, glow) => {
  for (const s of [1, -1]) {
    A(
      extrude(
        circle(0, 0, 0.5, 14).map((p) => [p[0] * 3.6, p[1] + 0.52]),
        -0.45,
        0.45,
      ),
      C.iron,
      { t: [s * 1.35, 0, 0], r: [0, HP, 0] },
      1,
    );
    for (let i = 0; i < 5; i++) A(cyl(0.3, 0.94, 12, 0.3, 'x'), C.gold, { t: [s * 1.35, 0.52, -1.25 + i * 0.62] });
  }
  A(B(2.2, 0.5, 3.6, 0.1), C.red, { t: [0, 1.2, -0.1] });
  A(B(2.0, 1.4, 1.7, 0.18), C.red, { t: [0, 2.1, 0.6] });
  A(B(2.04, 0.7, 1.5, 0.1), '#1d2a30', { t: [0, 2.35, 0.75] }, 0.15);
  A(B(4.2, 0.9, 0.24, 0.05), C.gold, { t: [0, 0.75, 2.5], r: [-0.2, 0, 0] });
  A(log([0.7, 1.0, 1.6], [0.7, 0.8, 2.4], 0.1, 6), C.iron);
  A(log([-0.7, 1.0, 1.6], [-0.7, 0.8, 2.4], 0.1, 6), C.iron);
  for (const x of [-0.6, 0.6]) glow(cyl(0.13, 0.1, 10, 0.13, 'z'), '#fff0c0', { t: [x, 2.95, 1.3] });
});
/** Mile marker with a number of feet on it that nobody believes. */
put('marker', (A) => {
  A(cyl(0.11, 2.9, 8), C.wood, { t: [-1.0, 1.45, 0] });
  A(cyl(0.11, 2.9, 8), C.wood, { t: [1.0, 1.45, 0] });
  A(B(2.9, 1.5, 0.12, 0.04), '#6a4526', { t: [0, 2.2, 0.08] });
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
    C.cream,
    { t: [0, 2.0, 0.1] },
  );
  A(B(2.3, 0.1, 0.18), C.gold, { t: [0, 1.86, 0.08] });
  A(B(1.7, 0.12, 0.18), C.cream, { t: [0, 1.64, 0.08] });
});

const W = writer();
const only = process.argv[3]?.split(',');
for (const [id, { m }] of Object.entries(P)) {
  if (only && !only.includes(id)) continue;
  let g = m;
  if (id === 'balloon') {
    const pr = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pr.push([t * 15, Math.max(0.02, i === 0 ? 1.3 : 7.2 * Math.pow(Math.sin(Math.min(1, t * 0.78 + 0.13) * Math.PI), 0.8))]);
    }
    g = new Mesh();
    // eight slices, one of them always different
    for (let k = 0; k < 16; k++)
      for (let i = 0; i < 14; i++) {
        const c =
          i > 9
            ? C.dough
            : i % 5 === 3 && (k + i) % 4 === 1
              ? C.red
              : k % 4 < 2
                ? C.cheese
                : [C.rust, C.spruce, C.cream, C.night][(k >> 2) % 4];
        g.add(
          lathe([pr[i], pr[i + 1]], 2, 80, Math.PI / 8, (k * Math.PI) / 8).paint(c, 0.85, 0),
          xf({ t: [0, 3.4, 0], r: [0, 0, HP] }),
        );
      }
    g.smooth(80);
  }
  const big = [
    'church',
    'stage',
    'arch',
    'lodge',
    'silos',
    'gus',
    'nightcap',
    'headframe',
    'barn',
    'turbine',
    'bigtable',
    'watertower',
    'lastslice',
    'depot',
    'gstation',
  ].includes(id);
  bakeAO([g], [], {
    rays: big ? 26 : 30,
    dist: big ? 5 : 1.2,
    floor: !['wheelring', 'gondola', 'balloon', 'basket', 'rotor', 'cabin', 'closearm'].includes(id),
  });
  const T = g.i.length / 3;
  const g0 = T > 9000 ? simplifyMesh(g, 0.7, 0.002) : g;
  W.put(`${id}_0`, g0, 'prop');
  const g1 = T > 500 ? (id === 'arch' ? simplifyMesh(g, 0.4, 0.006) : simplifyMesh(g, 0.18, 0.03)) : g;
  W.put(`${id}_1`, g1, 'prop');
  console.log(id.padEnd(12), g0.i.length / 3, g1.i.length / 3);
}
fs.mkdirSync(path.join(src, 'assets'), { recursive: true });
const size = await W.save(process.argv[4] || path.join(src, 'assets/props.glb'));
console.log(`props.glb ${(size / 1024).toFixed(0)} KB`);
