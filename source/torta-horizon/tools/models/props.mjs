// Landmarks, festival gear and roadside props -> props.glb. Usage: node tools/models/props.mjs <entry-folder>
import path from 'node:path';
import fs from 'node:fs';
import { Mesh, box, cyl, lathe, sphere, tube, extrude, xf, v3, lerp, rgb, circle } from './kit.mjs';
import { torta } from './extras.mjs';
import { bakeAO, simplifyMesh, writer } from './build.mjs';
import { rng } from '../../src/core/math.js';
const entry = process.argv[2] || 'costa-sombra';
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

put('church', (A, glow, m, R) => {
  const w1 = '#e8d3a6',
    st = '#b89a72',
    tr = '#f6ead0',
    dk = '#4a2c18';
  A(B(17, 11.5, 34), w1, { t: [0, 5.75, 2] });
  A(B(17.6, 0.6, 34.6), tr, { t: [0, 11.6, 2] });
  for (const s of [1, -1]) {
    A(B(6.2, 17, 6.2), w1, { t: [s * 8.4, 8.5, -15.4] });
    for (const y of [5.5, 11, 16.8]) A(B(6.7, 0.42, 6.7), tr, { t: [s * 8.4, y, -15.4] });
    for (const [dx, dz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      A(B(1.25, 4.6, 1.25), w1, { t: [s * 8.4 + dx * 2.2, 19.4, -15.4 + dz * 2.2] });
    A(B(6.4, 0.5, 6.4), tr, { t: [s * 8.4, 21.9, -15.4] });
    A(cyl(0.95, 1.4, 12, 0.6), '#b0823a', { t: [s * 8.4, 19.3, -15.4] }, 0.35, 0.8);
    A(
      lathe(
        [
          [0, 2.9],
          [1.2, 2.7],
          [2.4, 1.9],
          [3.1, 0.9],
          [3.5, 0.28],
          [4.5, 0.2],
          [4.6, 1e-3],
        ],
        16,
        50,
      ),
      '#1f7a74',
      { t: [s * 8.4, 22.1, -15.4], r: [0, 0, Math.PI / 2] },
      0.4,
    );
    A(B(0.12, 1.5, 0.12), dk, { t: [s * 8.4, 27.2, -15.4] });
    A(B(0.8, 0.12, 0.12), dk, { t: [s * 8.4, 27.4, -15.4] });
  }
  const g = extrude(
    [
      [-7, 0],
      [7, 0],
      [7, 13],
      [5, 14.2],
      [4.4, 16.2],
      [2.2, 17],
      [0, 18.6],
      [-2.2, 17],
      [-4.4, 16.2],
      [-5, 14.2],
      [-7, 13],
    ],
    -0.6,
    0.6,
  );
  A(g, tr, { t: [0, 0, -15.6] });
  const arch = (w, h, d) => {
    const o = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      o.push([(Math.cos(a) * w) / 2, h - w / 2 + (Math.sin(a) * w) / 2]);
    }
    o.push([-w / 2, 0], [w / 2, 0]);
    return extrude(o, -d / 2, d / 2);
  };
  A(arch(5.4, 7.6, 0.5), st, { t: [0, 0, -16.35] });
  A(arch(4.2, 6.7, 0.5), dk, { t: [0, 0, -16.5] }, 0.6);
  for (const s of [1, -1]) {
    for (const x of [3.2, 4.4]) {
      A(cyl(0.32, 7.2, 10), st, { t: [s * x, 3.9, -16.6] });
      A(B(0.9, 0.4, 0.9), st, { t: [s * x, 7.6, -16.6] });
      A(B(0.9, 0.5, 0.9), st, { t: [s * x, 0.25, -16.6] });
    }
  }
  A(B(11, 0.5, 1.1), st, { t: [0, 8.1, -16.6] });
  A(arch(2.4, 3.4, 0.4), st, { t: [0, 9.4, -16.3] });
  glow(arch(1.9, 2.9, 0.2), '#ffc66b', { t: [0, 9.6, -16.48] });
  glow(cyl(1.25, 0.2, 20, 1.25, 'z'), '#ffd98c', { t: [0, 14.4, -16.3] });
  A(
    tube(
      circle(0, 14.4, 1.4, 24).map((p) => [p[0], p[1], -16.35]),
      0.16,
      6,
      true,
    ),
    st,
  );
  A(cyl(7, 3.4, 20), w1, { t: [0, 13, 9] });
  A(cyl(7.4, 0.5, 20), tr, { t: [0, 14.8, 9] });
  A(sphere(6.8, 24, 12, Math.PI / 2, Math.PI), '#d9643a', { t: [0, 14.8, 9], r: [0, 0, Math.PI / 2] }, 0.45);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    glow(B(0.9, 1.8, 0.2), '#ffc66b', { t: [Math.sin(a) * 7, 13, 9 + Math.cos(a) * 7], r: [0, a, 0] });
  }
  A(cyl(1, 2, 10, 0.8), tr, { t: [0, 22.2, 9] });
  A(B(0.15, 1.8, 0.15), dk, { t: [0, 23.9, 9] });
  A(B(1, 0.15, 0.15), dk, { t: [0, 24.2, 9] });
  for (const s of [1, -1])
    for (let i = 0; i < 5; i++) {
      A(B(1.1, 9, 1.4), w1, { t: [s * 8.9, 4.5, -8 + i * 6.4] });
      glow(B(0.15, 3.2, 1.3), '#e8a050', { t: [s * 8.55, 7.2, -4.8 + i * 6.4] });
    }
  for (let i = 0; i < 4; i++) A(B(16 - i * 1.2, 0.18, 4.4 - i * 0.7), '#cdbf9f', { t: [0, 0.09 + i * 0.18, -18.2] });
});
put('temple', (A, glow, m, R) => {
  const cs = ['#a79a80', '#958a72', '#b3a689'];
  let y = 0;
  for (let k = 0; k < 7; k++) {
    const w = 44 - k * 5.6,
      h = 3.1;
    A(B(w, h, w, 0.25), cs[k % 3], { t: [0, y + h / 2, 0] });
    for (let i = 0; i < 26; i++) {
      const s = R.int(0, 3),
        q = R.range(-w / 2, w / 2) * 0.96;
      const p = [
        [q, w / 2],
        [q, -w / 2],
        [w / 2, q],
        [-w / 2, q],
      ][s];
      A(B(R.range(1.2, 2.8), R.range(0.8, 1.4), R.range(0.5, 1.1), 0.12), cs[R.int(0, 2)], {
        t: [p[0], y + R.range(0.5, h - 0.4), p[1]],
        r: [0, R.range(-0.08, 0.08), 0],
      });
      if (R() < 0.42)
        A(B(R.range(1.5, 4), 0.25, R.range(1, 2.2), 0.1), '#56683a', { t: [p[0] * 0.98, y + h + 0.05, p[1] * 0.98] });
    }
    y += h;
  }
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 38; i++) {
      const t = i / 38,
        a = (r * Math.PI) / 2;
      const z = lerp(26, 8.3, t);
      A(B(7, 0.58, 0.9), i % 2 ? cs[0] : cs[1], { t: [Math.sin(a) * z, 0.28 + t * 21.5, Math.cos(a) * z], r: [0, a, 0] });
    }
  for (let r = 0; r < 4; r++)
    for (const s of [1, -1]) {
      const a = (r * Math.PI) / 2;
      const q = [Math.sin(a) * 26 + Math.cos(a) * s * 4.4, 1.1, Math.cos(a) * 26 - Math.sin(a) * s * 4.4];
      A(B(1.6, 2.2, 2.6, 0.3), cs[2], { t: q, r: [0, a, 0] });
      A(sphere(0.9, 10, 8), cs[0], { t: [q[0], 2.7, q[2]] });
    }
  A(B(8.4, 4.6, 8.4, 0.2), cs[2], { t: [0, y + 2.3, 0] });
  for (let r = 0; r < 4; r++) {
    const a = (r * Math.PI) / 2;
    A(B(2.2, 3, 0.6), '#1d1710', { t: [Math.sin(a) * 4, y + 1.6, Math.cos(a) * 4], r: [0, a, 0] });
  }
  A(B(9.4, 0.9, 9.4, 0.2), cs[0], { t: [0, y + 5, 0] });
  for (let i = 0; i < 9; i++) A(B(0.6, R.range(1.2, 2.6), 1.2, 0.1), cs[1], { t: [-3.6 + i * 0.9, y + 6.4, 0] });
  glow(cyl(0.55, 0.3, 10, 0.8), '#ff9a3c', { t: [0, y + 5.6, 3.4] });
});
put('lighthouse', (A, glow) => {
  A(cyl(6, 1.6, 20, 5.6), '#cfc4a8', { t: [0, 0.8, 0] });
  for (let i = 0; i < 6; i++)
    A(cyl(lerp(3.6, 2.1, i / 6), 3.7, 24, lerp(3.6, 2.1, (i + 1) / 6)), i % 2 ? '#d8412f' : '#f4ecd8', {
      t: [0, 3.4 + i * 3.7, 0],
    });
  A(cyl(3.2, 0.4, 24), '#3a3f45', { t: [0, 23.9, 0] });
  A(
    tube(
      circle(0, 0, 3.1, 24).map((p) => [p[0], 25, p[1]]),
      0.06,
      5,
      true,
    ),
    '#22252a',
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    A(cyl(0.04, 1.1, 5), '#22252a', { t: [Math.cos(a) * 3.1, 24.5, Math.sin(a) * 3.1] });
  }
  glow(cyl(1.5, 2.4, 14), '#fff2c4', { t: [0, 25.3, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    A(cyl(0.07, 2.5, 5), '#22252a', { t: [Math.cos(a) * 1.62, 25.3, Math.sin(a) * 1.62] });
  }
  A(cyl(2.1, 1.5, 20, 0.15), '#d8412f', { t: [0, 27.2, 0] });
  A(B(1.5, 2.5, 0.3), '#1b7f79', { t: [0, 2.8, 3.62] });
  A(B(9, 4, 7, 0.1), '#f4ecd8', { t: [-9, 2, 0] });
  A(
    extrude(
      [
        [-4, 0],
        [4, 0],
        [0, 2.2],
      ],
      -5,
      5,
    ),
    '#b8492f',
    { t: [-9, 4, 0], r: [0, Math.PI / 2, 0] },
  );
  glow(B(0.1, 1.2, 1.2), '#ffc66b', { t: [-9, 2.4, 3.55], r: [0, Math.PI / 2, 0] });
});
put('dish', (A, glow) => {
  A(cyl(3.4, 3.2, 18, 2.8), '#d8d4c8', { t: [0, 1.6, 0] });
  A(cyl(1.4, 6, 12), '#c8c4b8', { t: [0, 6, 0] });
  A(B(5, 2.6, 2.6, 0.2), '#e6e2d6', { t: [0, 9.6, 0] });
  const pr = [];
  for (let i = 0; i <= 10; i++) {
    const r = (i / 10) * 9.5;
    pr.push([(r * r) / 22, Math.max(0.01, r)]);
  }
  for (let i = 10; i >= 0; i--) {
    const r = (i / 10) * 9.5;
    pr.push([(r * r) / 22 - 0.25, Math.max(0.01, r)]);
  }
  const d = lathe(pr, 30, 60);
  const tilt = xf({ t: [0, 11.4, 0], r: [0, 0, 0] });
  const o = new Mesh();
  o.add(d.paint('#f1eee4', 0.5, 0));
  const M = {
    pt: (p) => {
      const x = p[2],
        y = p[0],
        z = -p[1];
      const c = Math.cos(0.7),
        s = Math.sin(0.7);
      return tilt.pt([x, y * c - z * s, y * s + z * c]);
    },
    dir: (n) => {
      const x = n[2],
        y = n[0],
        z = -n[1];
      const c = Math.cos(0.7),
        s = Math.sin(0.7);
      return [x, y * c - z * s, y * s + z * c];
    },
    flip: true,
  };
  const q = new Mesh().add(o, M);
  A(q, '#f1eee4', null, 0.5);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    const b = M.pt([3.6, Math.cos(a) * 8.5, Math.sin(a) * 8.5]),
      e = M.pt([6.4, 0, 0]);
    A(tube([b, e], 0.1, 5), '#9a968a');
  }
  const e = M.pt([6.4, 0, 0]);
  A(sphere(0.55, 10, 8), '#d8412f', { t: e });
  glow(sphere(0.2, 6, 4), '#ff3a2a', { t: [e[0], e[1] + 0.7, e[2]] });
});
put('bigtorta', (A, glow, m) => {
  m.add(torta(13, 34), xf({ t: [0, 4.2, 0], r: [0, Math.PI / 2, 0] }));
  for (const x of [-4, 0, 4]) A(cyl(0.45, 4.2, 12, 0.6), '#8a8478', { t: [x, 2.1, 0] });
  A(cyl(9, 0.5, 28), '#cdbf9f', { t: [0, 0.25, 0] });
  A(B(7.4, 1.5, 0.4, 0.05), '#b8392e', { t: [0, 1.5, 3.6] });
  A(B(6.9, 1.05, 0.44, 0), '#f7ecd3', { t: [0, 1.5, 3.62] });
  A(cyl(0.12, 6.5, 8), '#c9a227', { t: [0, 8.6, 0] }, 0.3, 0.8);
  A(sphere(0.55, 12, 8), '#5b7a2e', { t: [0, 11.7, 0] });
});
put('stand', (A, glow, m) => {
  A(B(3.6, 1.05, 1.5, 0.03), '#c23a2b', { t: [0, 0.55, 0.3] });
  A(B(3.8, 0.08, 1.75, 0.02), '#e9c27a', { t: [0, 1.11, 0.3] });
  A(B(3.3, 0.5, 0.05), '#f7ecd3', { t: [0, 0.6, 1.07] });
  for (const [x, z] of [
    [-1.75, 1],
    [1.75, 1],
    [-1.75, -1.1],
    [1.75, -1.1],
  ])
    A(cyl(0.045, 2.7, 7), '#e6e8ea', { t: [x, 1.35, z] }, 0.3, 0.8);
  for (let i = 0; i < 8; i++) {
    const x = -1.75 + i * 0.5;
    const o = new Mesh(),
      rows = [
        [-1.5, 2.55],
        [-0.2, 3.05],
        [1.2, 2.6],
        [1.42, 2.36],
      ].map(([z, y]) => [o.vert([x - 0.25, y, z], [0, 1, 0]), o.vert([x + 0.25, y, z], [0, 1, 0])]);
    for (let k = 0; k < 3; k++) {
      o.quad(rows[k][0], rows[k + 1][0], rows[k + 1][1], rows[k][1]);
      o.i.push(rows[k][0], rows[k + 1][1], rows[k + 1][0], rows[k][0], rows[k][1], rows[k + 1][1]);
    }
    A(o.smooth(50), i % 2 ? '#f2b134' : '#1b7f79', null, 0.9);
  }
  A(B(2.9, 0.62, 0.07, 0.02), '#2a1a14', { t: [0, 3.35, 0.6] });
  glow(B(2.7, 0.46, 0.09), '#ffcf7a', { t: [0, 3.35, 0.61] });
  m.add(torta(1.5), xf({ t: [0, 3.72, 0.55], r: [0, Math.PI / 2, 0] }));
  A(B(0.9, 0.32, 0.8, 0.04), '#3a3f45', { t: [-0.9, 1.3, 0.2] }, 0.4, 0.7);
  for (let i = 0; i < 4; i++) m.add(torta(0.34), xf({ t: [0.2 + i * 0.36, 1.17, 0.5], r: [0, 0.3, 0] }));
  for (const [x, c] of [
    [-1.5, '#d8412f'],
    [-1.36, '#8fb339'],
    [1.5, '#f2b134'],
  ])
    A(cyl(0.045, 0.24, 8, 0.03), c, { t: [x, 1.27, 0.75] }, 0.4);
  for (const x of [-2.6, 2.6]) {
    A(cyl(0.38, 0.05, 14), '#d8412f', { t: [x, 0.74, 1.9] });
    A(cyl(0.04, 0.72, 7), '#e6e8ea', { t: [x, 0.37, 1.9] });
    for (const a of [0.6, 3.4])
      A(cyl(0.19, 0.42, 9, 0.16), '#f7ecd3', { t: [x + Math.cos(a) * 0.72, 0.21, 1.9 + Math.sin(a) * 0.72] });
  }
});
put('board', (A, glow, m) => {
  for (const x of [-1.05, 1.05]) A(B(0.12, 2.3, 0.12, 0.01), '#7a5532', { t: [x, 1.15, 0] });
  A(B(2.7, 1.25, 0.09, 0.02), '#1b7f79', { t: [0, 1.75, 0] });
  A(B(2.52, 1.07, 0.11, 0.01), '#f7ecd3', { t: [0, 1.75, 0] });
  A(B(2.52, 0.2, 0.12, 0), '#d8412f', { t: [0, 2.18, 0] });
  m.add(torta(1.2), xf({ t: [0, 1.44, 0], r: [0, Math.PI / 2, 0], s: [1, 1, 0.55] }));
});
put('gate', (A, glow) => {
  for (const s of [1, -1]) {
    A(B(0.9, 7.4, 0.9, 0.05), '#c23a2b', { t: [s * 8.6, 3.7, 0] });
    A(B(1.5, 0.6, 1.5, 0.05), '#f2b134', { t: [s * 8.6, 0.3, 0] });
    A(B(1.2, 0.35, 1.2, 0.04), '#f7ecd3', { t: [s * 8.6, 7.3, 0] });
    for (let i = 0; i < 5; i++) A(B(0.95, 0.5, 0.95), '#f7ecd3', { t: [s * 8.6, 1.6 + i * 1.2, 0] });
  }
  A(B(17.2, 1.7, 0.55, 0.05), '#1b7f79', { t: [0, 6.2, 0] });
  A(B(16.6, 1.2, 0.6, 0.02), '#f7ecd3', { t: [0, 6.2, 0] });
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 2; j++)
      A(B(0.6, 0.3, 0.62), (i + j) % 2 ? '#2a1a14' : '#fffaf0', { t: [-3.9 + i * 0.6, 6.05 + j * 0.3, 0] });
  for (let i = 0; i < 22; i++) glow(sphere(0.11, 6, 5), i % 2 ? '#ffcf7a' : '#ff7a4a', { t: [-8.2 + i * 0.78, 5.25, 0.2] });
});
put('stage', (A, glow, m, R) => {
  A(B(26, 1.5, 13, 0.05), '#2a2430', { t: [0, 0.75, 0] });
  A(B(26.4, 0.25, 13.4), '#f2b134', { t: [0, 1.55, 0] });
  const truss = (a, b, r = 0.32) => {
    for (const [dx, dy] of [
      [r, r],
      [-r, r],
      [r, -r],
      [-r, -r],
    ])
      A(
        tube(
          [
            [a[0] + dx, a[1], a[2] + dy],
            [b[0] + dx, b[1], b[2] + dy],
          ],
          0.05,
          5,
        ),
        '#8f9499',
        null,
        0.3,
        0.9,
      );
    const n = Math.round(v3.len(v3.sub(b, a)) / 0.8);
    for (let i = 0; i < n; i++) {
      const p = v3.lerp(a, b, i / n),
        q = v3.lerp(a, b, (i + 1) / n),
        s = i % 2 ? 1 : -1;
      A(
        tube(
          [
            [p[0] + r * s, p[1], p[2] + r],
            [q[0] - r * s, q[1], q[2] + r],
          ],
          0.03,
          4,
        ),
        '#8f9499',
        null,
        0.3,
        0.9,
      );
    }
  };
  for (const x of [-12.4, 12.4]) for (const z of [-5.6, 5.8]) truss([x, 1.5, z], [x, 13, z]);
  const arc = [];
  for (let i = 0; i <= 10; i++) arc.push([-13.4 + i * 2.68, 13 + Math.sin((i / 10) * Math.PI) * 3.6]);
  for (let i = 0; i < 10; i++) {
    const o = new Mesh();
    const [a, b] = [arc[i], arc[i + 1]];
    const q = [
      o.vert([a[0], a[1], -7], [0, 1, 0]),
      o.vert([b[0], b[1], -7], [0, 1, 0]),
      o.vert([b[0], b[1], 7.6], [0, 1, 0]),
      o.vert([a[0], a[1], 7.6], [0, 1, 0]),
    ];
    o.i.push(q[0], q[2], q[1], q[0], q[3], q[2], q[0], q[1], q[2], q[0], q[2], q[3]);
    A(o.smooth(40), i % 2 ? '#d8412f' : '#f2b134', null, 0.8);
  }
  A(B(23, 9, 0.3), '#1d1526', { t: [0, 6.4, -5.9] });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.283;
    const o = extrude(
      [
        [0, 1.6],
        [0.42, 3.9],
        [0, 4.3],
        [-0.42, 3.9],
      ],
      0,
      0.1,
    );
    glow(new Mesh().add(o, xf({ r: [0, 0, a] })), ['#ff7a4a', '#ffcf7a', '#f05d8a', '#52d6c4'][i % 4], { t: [0, 6.6, -5.7] });
  }
  glow(cyl(1.4, 0.2, 24, 1.4, 'z'), '#ffcf7a', { t: [0, 6.6, -5.65] });
  for (const s of [1, -1])
    for (let j = 0; j < 5; j++)
      A(B(1.7, 1.05, 1.5, 0.05), '#15131a', { t: [s * 10.6, 2.2 + j * 1.1, 5.2 + j * 0.12], r: [0.02 * j, 0, 0] });
  for (let i = 0; i < 9; i++)
    glow(cyl(0.28, 0.4, 10, 0.2), ['#ff9f5a', '#f05d8a', '#52d6c4'][i % 3], { t: [-9 + i * 2.25, 12.6, 5.6], r: [0.5, 0, 0] });
  A(B(4.4, 1.2, 1.3, 0.05), '#7a4e7e', { t: [0, 2.25, -1] });
});
put('wheelbase', (A) => {
  for (const s of [1, -1])
    for (const x of [1, -1])
      A(
        tube(
          [
            [x * 8, 0, s * 2.6],
            [0, 17, s * 1.5],
          ],
          0.34,
          8,
        ),
        '#f7ecd3',
        null,
        0.4,
      );
  A(cyl(0.7, 4.6, 14, 0.7, 'z'), '#d8412f', { t: [0, 17, 0] });
  A(B(20, 0.5, 9, 0.05), '#cdbf9f', { t: [0, 0.25, 0] });
  A(B(2.4, 2.6, 2, 0.05), '#1b7f79', { t: [7.4, 1.6, 4.4] });
});
put('wheelring', (A, glow) => {
  for (const z of [1.1, -1.1]) {
    A(
      tube(
        circle(0, 0, 14.5, 48).map((p) => [p[0], p[1], z]),
        0.16,
        6,
        true,
      ),
      '#d8412f',
      null,
      0.4,
    );
    A(
      tube(
        circle(0, 0, 9, 36).map((p) => [p[0], p[1], z]),
        0.1,
        5,
        true,
      ),
      '#f2b134',
      null,
      0.4,
    );
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      A(
        tube(
          [
            [0, 0, z],
            [Math.cos(a) * 14.5, Math.sin(a) * 14.5, z],
          ],
          0.06,
          5,
        ),
        '#f7ecd3',
      );
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 6.283;
    glow(sphere(0.2, 6, 5), ['#ffcf7a', '#ff7a4a', '#52d6c4', '#f05d8a'][i % 4], {
      t: [Math.cos(a) * 14.7, Math.sin(a) * 14.7, 1.2],
    });
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    A(cyl(0.07, 2.2, 6, 0.07, 'z'), '#8f9499', { t: [Math.cos(a) * 14.5, Math.sin(a) * 14.5, 0] });
  }
});
put('gondola', (A, glow) => {
  A(
    lathe(
      [
        [0, 1e-3],
        [0, 0.7],
        [0.35, 1.0],
        [0.95, 1.05],
      ],
      14,
      60,
    ),
    '#f2b134',
    { t: [0, -2.4, 0], r: [0, 0, Math.PI / 2] },
  );
  A(cyl(0.05, 1.6, 6), '#e6e8ea', { t: [0, -0.8, 0] });
  A(cyl(1.15, 0.5, 14, 0.1), '#d8412f', { t: [0, 0.1, 0] });
});
put(
  'balloon',
  (A, glow) => {
    const pr = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pr.push([t * 15, Math.max(0.02, i === 0 ? 1.3 : 7.2 * Math.pow(Math.sin(Math.min(1, t * 0.78 + 0.13) * Math.PI), 0.8))]);
    }
    const seg = 16;
    const L = lathe(pr, seg, 80);
    const cols = ['#d8412f', '#f2b134', '#1b7f79', '#f7ecd3'].map(rgb);
    for (let k = 0; k < L.count; k++) {
      const a = Math.atan2(L.p[k * 3 + 1], L.p[k * 3 + 2]);
      const c = cols[((Math.floor((a / 6.2832) * seg + 100.01) % 4) + 4) % 4];
      L.c.splice(k * 3, 3, ...c);
      L.u[k * 2] = 0.85;
      L.u[k * 2 + 1] = 0;
    }
    const o = new Mesh().add(L, xf({ t: [0, 3.4, 0], r: [0, 0, Math.PI / 2] }));
    A.raw = o;
    return o;
  },
  { raw: 1 },
);
put('basket', (A, glow) => {
  A(B(1.5, 1.1, 1.5, 0.08), '#9a6b3d', { t: [0, 0.55, 0] }, 0.95);
  A(B(1.6, 0.12, 1.6, 0.05), '#5a3a20', { t: [0, 1.1, 0] });
  for (const [x, z] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    A(
      tube(
        [
          [x * 0.7, 1.1, z * 0.7],
          [x * 0.95, 3.5, z * 0.95],
        ],
        0.025,
        4,
      ),
      '#3a2a1c',
    );
  glow(cyl(0.2, 0.5, 8, 0.05), '#ffb347', { t: [0, 2.3, 0] });
});
put('tent', (A, glow) => {
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * 6.2832,
      a1 = ((i + 1) / 8) * 6.2832,
      o = new Mesh();
    const p = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    const q = [
      [5, 2.8],
      [2.6, 4.0],
      [0.05, 6.2],
    ].map(([r, y]) => [o.vert(p(a0, r, y), [0, 1, 0]), o.vert(p(a1, r, y), [0, 1, 0])]);
    for (let k = 0; k < 2; k++)
      o.i.push(
        q[k][0],
        q[k + 1][0],
        q[k][1],
        q[k][1],
        q[k + 1][0],
        q[k + 1][1],
        q[k][0],
        q[k][1],
        q[k + 1][0],
        q[k][1],
        q[k + 1][1],
        q[k + 1][0],
      );
    const e = [
      o.vert(p(a0, 5, 2.8), [0, 0, 0]),
      o.vert(p(a1, 5, 2.8), [0, 0, 0]),
      o.vert(p(a1, 5.05, 2.2), [0, 0, 0]),
      o.vert(p(a0, 5.05, 2.2), [0, 0, 0]),
    ];
    o.i.push(e[0], e[1], e[2], e[0], e[2], e[3], e[0], e[2], e[1], e[0], e[3], e[2]);
    A(o.smooth(35), i % 2 ? '#f7ecd3' : ['#d8412f', '#1b7f79', '#f2b134'][0], null, 0.9);
    A(cyl(0.06, 2.8, 6), '#e6e8ea', { t: [Math.cos(a0) * 4.9, 1.4, Math.sin(a0) * 4.9] });
  }
  A(cyl(0.05, 1.2, 5), '#2a1a14', { t: [0, 6.7, 0] });
  A(B(3.4, 1, 0.9, 0.03), '#9a6b3d', { t: [0, 0.5, 1.2] });
});
put('kiosk', (A, glow) => {
  A(cyl(5.4, 1.1, 8, 5.4), '#cdbf9f', { t: [0, 0.55, 0], r: [0, Math.PI / 8, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832 + Math.PI / 8;
    A(cyl(0.13, 3.9, 8), '#1d5c63', { t: [Math.cos(a) * 4.6, 3, Math.sin(a) * 4.6] }, 0.4, 0.4);
    const b = ((i + 1) / 8) * 6.2832 + Math.PI / 8;
    for (const y of [1.45, 1.95])
      A(
        tube(
          [
            [Math.cos(a) * 4.6, y, Math.sin(a) * 4.6],
            [Math.cos(b) * 4.6, y, Math.sin(b) * 4.6],
          ],
          0.04,
          5,
        ),
        '#1d5c63',
      );
    A(
      tube(
        [
          [Math.cos(a) * 4.6, 4.8, Math.sin(a) * 4.6],
          [Math.cos(b) * 4.6, 4.8, Math.sin(b) * 4.6],
        ],
        0.1,
        5,
      ),
      '#f7ecd3',
    );
  }
  A(cyl(5.4, 1.7, 8, 1.1), '#b8392e', { t: [0, 5.8, 0], r: [0, Math.PI / 8, 0] }, 0.5);
  A(cyl(1.0, 0.9, 8, 0.9), '#f7ecd3', { t: [0, 7, 0] });
  A(cyl(1.3, 1, 8, 0.05), '#b8392e', { t: [0, 7.9, 0] });
  glow(sphere(0.35, 8, 6), '#ffcf7a', { t: [0, 4.4, 0] });
  for (let i = 0; i < 3; i++) A(B(2, 0.27, 0.5), '#cdbf9f', { t: [0, 0.95 - i * 0.3, 5.5 + i * 0.45] });
});
put('fountain', (A) => {
  A(cyl(3.6, 0.7, 16), '#b7a88a', { t: [0, 0.35, 0] });
  A(cyl(3.2, 0.1, 16), '#3f9aa0', { t: [0, 0.68, 0] }, 0.15);
  A(cyl(0.4, 2, 10, 0.3), '#b7a88a', { t: [0, 1.6, 0] });
  A(cyl(0.5, 0.35, 14, 1.5), '#b7a88a', { t: [0, 2.5, 0] });
  A(cyl(1.4, 0.06, 14), '#3f9aa0', { t: [0, 2.68, 0] }, 0.15);
  A(cyl(0.2, 1, 8, 0.12), '#b7a88a', { t: [0, 3.1, 0] });
  A(sphere(0.3, 10, 7), '#b7a88a', { t: [0, 3.7, 0] });
});
put('cone', (A) => {
  A(cyl(0.17, 0.62, 10, 0.03), '#ff6a1f', { t: [0, 0.35, 0] });
  A(B(0.42, 0.05, 0.42, 0.01), '#2a1a14', { t: [0, 0.025, 0] });
  A(cyl(0.128, 0.12, 10, 0.1), '#fffaf0', { t: [0, 0.4, 0] });
});
put('chevron', (A) => {
  A(B(1.9, 0.95, 0.07, 0.02), '#2a1a14', { t: [0, 1.0, 0] });
  for (let i = 0; i < 3; i++)
    A(
      extrude(
        [
          [-0.22, 0.4],
          [0.02, 0.4],
          [0.26, 0],
          [0.02, -0.4],
          [-0.22, -0.4],
          [0.02, 0],
        ],
        -0.05,
        0.05,
      ),
      '#f2b134',
      { t: [-0.55 + i * 0.52, 1.0, 0] },
    );
  for (const x of [-0.75, 0.75]) A(B(0.08, 0.6, 0.08), '#7a5532', { t: [x, 0.3, 0] });
});
put('flag', (A) => {
  A(cyl(0.05, 6, 6, 0.03), '#e6e8ea', { t: [0, 3, 0] });
  const o = new Mesh(),
    rows = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    rows.push([
      o.vert([0.05 + t * 1.1, 5.9 - t * 0.12, Math.sin(t * 4) * 0.12], [0, 0, 1]),
      o.vert([0.05 + t * (1.1 - 0.2), 2.4 + t * 0.7, Math.sin(t * 4 + 0.6) * 0.14], [0, 0, 1]),
    ]);
  }
  for (let i = 0; i < 6; i++)
    o.i.push(
      rows[i][0],
      rows[i + 1][0],
      rows[i][1],
      rows[i][1],
      rows[i + 1][0],
      rows[i + 1][1],
      rows[i][0],
      rows[i][1],
      rows[i + 1][0],
      rows[i][1],
      rows[i + 1][1],
      rows[i + 1][0],
    );
  A(o.smooth(60), '#ffffff', null, 0.9);
});
// Paper bunting on two poles, wide enough to drive under. The string runs along x.
put('papel', (A, glow) => {
  const W = 12.4,
    H = 7,
    cols = ['#d8412f', '#f2b134', '#1b7f79', '#f05d8a', '#8fb339', '#f7ecd3', '#5b3472'];
  for (const sd of [1, -1]) {
    A(cyl(0.07, H + 0.3, 6, 0.05), '#f7ecd3', { t: [sd * W, (H + 0.3) / 2, 0] });
    A(cyl(0.16, 0.5, 6, 0.13), '#5a4a42', { t: [sd * W, 0.25, 0] });
    glow(sphere(0.14, 6, 4), '#ffcf7a', { t: [sd * W, H + 0.42, 0] });
  }
  const line = (y0, sag, n, each) => {
    const at = (t) => [lerp(-W, W, t), y0 - sag * 4 * t * (1 - t), 0];
    const o = new Mesh();
    for (let i = 0; i < 10; i++) {
      const a = at(i / 10),
        b = at((i + 1) / 10);
      const v = [
        [a[0], a[1], 0],
        [b[0], b[1], 0],
        [b[0], b[1] - 0.035, 0],
        [a[0], a[1] - 0.035, 0],
      ].map((q) => o.vert(q, [0, 0, 1]));
      o.i.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]);
    }
    A(o, '#4a3a34', null, 0.9);
    for (let i = 0; i < n; i++) each(at((i + 0.5) / n), i);
  };
  line(H, 1.15, 27, ([x, y], i) => {
    const o = new Mesh(),
      w = 0.36,
      h = 0.66;
    const v = [
      [x - w, y - 0.02, 0],
      [x + w, y - 0.02, 0],
      [x + w, y - h, 0],
      [x, y - h - 0.2, 0],
      [x - w, y - h, 0],
    ].map((q) => o.vert(q, [0, 0, 1]));
    for (const [a, b, c] of [
      [0, 1, 2],
      [0, 2, 4],
      [4, 2, 3],
    ])
      o.i.push(v[a], v[b], v[c], v[a], v[c], v[b]);
    A(o, cols[i % cols.length], null, 0.95);
  });
  line(H - 0.35, 1.9, 13, ([x, y]) => glow(sphere(0.085, 4, 3), '#ffcf7a', { t: [x, y - 0.1, 0] }));
});
put('boat', (A) => {
  const o = new Mesh(),
    rows = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12,
      z = lerp(-3, 3.6, t),
      w = 1.15 * Math.pow(Math.sin(Math.min(1, (1 - t) * 0.9 + 0.1) * Math.PI * 0.5 + 0.0), 0.6) * (t < 0.1 ? 0.85 : 1),
      k = 0.35 + t * t * 0.55;
    rows.push(
      [
        [w, 0.75 + k * 0.4, z],
        [w * 0.85, 0.2, z],
        [0, -0.15 + t * t * 0.5, z],
        [-w * 0.85, 0.2, z],
        [-w, 0.75 + k * 0.4, z],
      ].map((p) => o.vert(p, [0, 1, 0])),
    );
  }
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 4; j++) {
      o.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
      o.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
    }
  A(o.smooth(60), '#f4ecd8', null, 0.5);
  for (const z of [-1.8, -0.2, 1.4]) A(B(2, 0.08, 0.4), '#9a6b3d', { t: [0, 0.62, z] });
  A(
    tube(
      [
        [1.18, 0.95, -3],
        [1.2, 0.95, 0],
        [0.9, 1.15, 2.4],
        [0, 1.35, 3.6],
        [-0.9, 1.15, 2.4],
        [-1.2, 0.95, 0],
        [-1.18, 0.95, -3],
      ],
      0.07,
      6,
    ),
    '#d8412f',
  );
  A(B(0.4, 0.9, 0.4, 0.05), '#2a2c30', { t: [0, 0.8, -3.15] });
});
put('hut', (A) => {
  A(cyl(2.4, 0.15, 9), '#c9b48a', { t: [0, 0.08, 0] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.28;
    A(cyl(0.08, 2.6, 6), '#7a5532', { t: [Math.cos(a) * 2, 1.3, Math.sin(a) * 2] });
  }
  for (let k = 0; k < 4; k++)
    A(cyl(3.0 - k * 0.7, 0.75, 11, 1.95 - k * 0.62), k % 2 ? '#a88a55' : '#bda067', { t: [0, 2.7 + k * 0.52, 0] }, 1);
});
put('umbrella', (A) => {
  A(cyl(0.035, 2.3, 6), '#efe7d2', { t: [0, 1.15, 0] });
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * 6.2832,
      a1 = ((i + 1) / 8) * 6.2832,
      o = new Mesh();
    const q = [
      o.vert([0, 2.45, 0], [0, 1, 0]),
      o.vert([Math.cos(a0) * 1.35, 1.95, Math.sin(a0) * 1.35], [0, 1, 0]),
      o.vert([Math.cos(a1) * 1.35, 1.95, Math.sin(a1) * 1.35], [0, 1, 0]),
    ];
    o.i.push(q[0], q[2], q[1], q[0], q[1], q[2]);
    A(o.smooth(30), i % 2 ? '#fffaf0' : '#1b7f79', null, 0.9);
  }
  A(B(0.6, 0.08, 1.7, 0.02), '#fffaf0', { t: [1.1, 0.35, 0] });
  A(B(0.6, 0.08, 0.7, 0.02), '#fffaf0', { t: [1.1, 0.55, -1.05], r: [0.6, 0, 0] });
});
put('bale', (A) => {
  A(cyl(0.62, 1.2, 14, 0.62, 'x'), '#c9a04e', { t: [0, 0.62, 0] }, 1);
});
put('barrier', (A) => {
  A(B(2.4, 0.78, 0.5, 0.07), '#f7ecd3', { t: [0, 0.4, 0] }, 0.6);
  for (const x of [-0.6, 0.6]) A(B(0.6, 0.62, 0.53, 0.02), '#d8412f', { t: [x, 0.42, 0] }, 0.6);
});
put('sign', (A) => {
  for (const x of [-1.5, 1.5]) A(cyl(0.07, 4.2, 7), '#8f9499', { t: [x, 2.1, 0] }, 0.4, 0.7);
  A(B(4.4, 1.7, 0.08, 0.02), '#e8e2d0', { t: [0, 3.6, 0] });
  A(B(4.24, 1.54, 0.1, 0.01), '#1b6a5e', { t: [0, 3.6, 0] });
});
put('wreck', (A, glow, m, R) => {
  const o = new Mesh(),
    rows = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16,
      z = lerp(-16, 18, t),
      w = 5 * Math.pow(Math.sin((Math.min(1, (1 - t) * 0.92 + 0.08) * Math.PI) / 2), 0.55);
    rows.push(
      [
        [w, 7 + t * t * 3, z],
        [w * 0.92, 3, z],
        [w * 0.4, 0, z],
        [0, -0.6 + t * t * 2, z],
        [-w * 0.4, 0, z],
        [-w * 0.92, 3, z],
        [-w, 7 + t * t * 3, z],
      ].map((p) => o.vert(p, [0, 1, 0])),
    );
  }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 6; j++) {
      if ((i === 5 || i === 6) && j === 0) continue;
      o.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
      o.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
    }
  const lean = { r: [0.06, 0, 0.34], t: [0, 0.4, 0] };
  A(o.smooth(50), '#8a4a2c', lean, 0.95);
  A(B(7, 0.3, 26), '#5f3a26', { r: [0.06, 0, 0.34], t: [-1.6, 6, -1] });
  A(B(6, 4.5, 6, 0.1), '#a3937a', { r: [0.06, 0, 0.34], t: [-3.4, 8.6, -9] });
  A(cyl(0.9, 5, 12), '#7a3524', { r: [0.06, 0, 0.34], t: [-4.6, 13, -8] });
  A(cyl(0.18, 12, 7, 0.08), '#5f3a26', { r: [0.06, 0, 0.42], t: [-3, 11.5, 6] });
});
put('arch', (A, glow, m) => {
  // a bent tube of rock with ledges; both feet go well below the water
  const o = new Mesh(),
    N = 56,
    S = 26,
    rows = [];
  const w = (x, y, z) =>
    Math.sin(x * 1.3 + Math.sin(y * 0.9 + 1) * 1.4) *
    Math.sin(y * 1.1 + Math.sin(z * 1.2) * 1.3) *
    Math.sin(z * 0.9 + x * 0.35 + 2);
  const bump = (p) =>
    1 +
    0.3 * w(p[0] * 0.13, p[1] * 0.16, p[2] * 0.15) +
    0.16 * w(p[0] * 0.37 + 4, p[1] * 0.41, p[2] * 0.36) +
    0.07 * w(p[0] * 1.1, p[1] * 0.9 + 7, p[2] * 1.0);
  for (let i = 0; i <= N; i++) {
    const a = lerp(-0.34, Math.PI + 0.34, i / N),
      r = 17.5,
      c = [Math.cos(a) * r * 1.16, Math.sin(a) * r * 1.02 - 3.5, Math.sin(i * 0.4) * 1.4],
      th = lerp(9.4, 4.6, Math.max(0, Math.sin(a)) ** 0.8);
    const row = [];
    for (let j = 0; j < S; j++) {
      const b = (j / S) * 6.2832,
        d = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b) * 1.1];
      const k = th * bump([c[0] + d[0] * th, c[1] + d[1] * th, c[2] + d[2] * th]);
      const y = c[1] + d[1] * k,
        ledge = 0.5 * Math.sin(y * 0.95 + Math.sin(c[0] * 0.2) * 0.8);
      row.push(o.vert([c[0] + d[0] * (k + ledge), y, c[2] + d[2] * (k + ledge)], [0, 1, 0]));
    }
    rows.push(row);
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < S; j++) {
      const k = (j + 1) % S;
      o.quad(rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]);
    }
  o.smooth(52);
  A(o, '#cdb089', null, 1);
  for (let k = 0; k < m.count; k++) {
    const y = m.p[k * 3 + 1],
      b = 0.8 + 0.14 * Math.sin(y * 0.95 + Math.sin(m.p[k * 3] * 0.2) * 0.8) + 0.06 * Math.sin(y * 3.1),
      wet = y < 1.6 ? 0.45 : 1;
    for (let q = 0; q < 3; q++) m.c[k * 3 + q] *= b * wet;
    // scrub on the flat top
    if (y > 15 && m.n[k * 3 + 1] > 0.62) m.c.splice(k * 3, 3, 0.17, 0.2, 0.08);
  }
});
put('pole', (A) => {
  A(cyl(0.11, 7.5, 7, 0.08), '#7a5532', { t: [0, 3.75, 0] });
  A(B(1.8, 0.1, 0.1), '#7a5532', { t: [0, 7.1, 0] });
});

const W = writer();
for (const [id, { m }] of Object.entries(P)) {
  let g = m;
  if (id === 'balloon') {
    const pr = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pr.push([t * 15, Math.max(0.02, i === 0 ? 1.3 : 7.2 * Math.pow(Math.sin(Math.min(1, t * 0.78 + 0.13) * Math.PI), 0.8))]);
    }
    g = new Mesh();
    const cols = ['#d8412f', '#f2b134', '#1b7f79', '#f7ecd3'];
    for (let k = 0; k < 16; k++)
      g.add(
        lathe(pr, 2, 80, Math.PI / 8, (k * Math.PI) / 8).paint(cols[k % 4], 0.85, 0),
        xf({ t: [0, 3.4, 0], r: [0, 0, Math.PI / 2] }),
      );
  }
  // stone and plaster get the grain in the game's prop shader, which looks for a roughness of 1
  if (['temple', 'arch', 'church', 'lighthouse', 'kiosk', 'fountain'].includes(id))
    for (let k = 0; k < g.count; k++) if (g.u[k * 2 + 1] === 0 && Math.abs(g.u[k * 2] - 0.8) < 0.02) g.u[k * 2] = 1;
  const big = ['church', 'temple', 'stage', 'arch', 'wreck', 'lighthouse', 'dish', 'bigtorta'].includes(id);
  bakeAO([g], [], {
    rays: big ? 28 : 32,
    dist: big ? 6 : 1.2,
    floor: !['wheelring', 'gondola', 'balloon', 'basket'].includes(id),
  });
  const T = g.i.length / 3;
  const g0 = T > 9000 ? simplifyMesh(g, 0.7, 0.002) : g;
  W.put(`${id}_0`, g0, 'prop');
  const g1 = T > 500 ? (id === 'arch' ? simplifyMesh(g, 0.4, 0.006) : simplifyMesh(g, 0.18, 0.03)) : g;
  W.put(`${id}_1`, g1, 'prop');
  console.log(id.padEnd(12), g0.i.length / 3, g1.i.length / 3);
}
fs.mkdirSync(path.join(src, 'assets'), { recursive: true });
const size = await W.save(path.join(src, 'assets/props.glb'));
console.log(`props.glb ${(size / 1024).toFixed(0)} KB`);
