// The Big Things of the island and everything else worth stopping for.
import {
  put,
  B,
  C,
  HP,
  PI,
  TAU,
  Mesh,
  box,
  cyl,
  lathe,
  sphere,
  tube,
  extrude,
  xf,
  lerp,
  circle,
  spline,
  post,
  ring,
  every,
  rev,
  bulb,
  lights,
  sheet,
  iron,
  ironRoof,
  truss,
  awning,
  parasol,
  letters,
  person,
  roll,
  plate,
  gable,
} from './shapes.mjs';

/** A plinth of poured concrete with a sign that explains nothing. */
const plinth = (A, w, d, h = 0.4) => A(B(w, h, d, 0.08), '#b9b2a2', { t: [0, h / 2, 0] });
const flat = (pts, y, n = [0, 1, 0]) =>
  sheet(
    pts.map(([x, z]) => [x, y, z]),
    n,
  );
/** Closed blob through rings: rows = [[z, y, halfWidth, halfHeight], ...] along z, n corners each. */
const loft = (rows, n = 14, deg = 60, flatBottom = 0) => {
  const m = new Mesh(),
    R = rows.map(([z, y, w, h]) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU,
          s = Math.sin(a);
        return m.vert([Math.cos(a) * w, y + (s < 0 ? s * (1 - flatBottom) : s) * h, z], [0, 0, 0]);
      }),
    );
  for (let j = 0; j < R.length - 1; j++)
    for (let i = 0; i < n; i++) m.quad(R[j][i], R[j + 1][i], R[j + 1][(i + 1) % n], R[j][(i + 1) % n]);
  for (const [r, z, y, s] of [
    [R[0], rows[0][0], rows[0][1], -1],
    [R.at(-1), rows.at(-1)[0], rows.at(-1)[1], 1],
  ]) {
    const c = m.vert([0, y, z], [0, 0, s]);
    for (let i = 0; i < n; i++) s < 0 ? m.tri(c, r[i], r[(i + 1) % n]) : m.tri(c, r[(i + 1) % n], r[i]);
  }
  return m.smooth(deg);
};

// ---- Big Things -----------------------------------------------------------------------------------------------------
/** A lighthouse in the shape of a squeeze bottle. The light comes out of the nozzle. */
put('saucelight', ({ A, G, K }) => {
  A(cyl(6.4, 0.9, 28, 6.0), '#b9b2a2', { t: [0, 0.45, 0] });
  A(
    rev(
      [
        [4.0, 0.8],
        [4.2, 1.6],
        [4.2, 13.2],
        [4.0, 14.6],
        [3.0, 16.2],
        [1.7, 17.4],
        [1.5, 18.2],
      ],
      30,
    ),
    C.sauce,
    null,
    0.35,
  );
  A(
    rev(
      [
        [4.24, 4.2],
        [4.24, 10.6],
      ],
      30,
    ),
    C.cream,
  );
  for (const y of [4.3, 10.5])
    A(
      rev(
        [
          [4.27, y - 0.12],
          [4.27, y + 0.12],
        ],
        30,
      ),
      C.gold,
    );
  // a tomato on the label, front and back
  for (const s of [1, -1]) {
    A(sphere(1.5, 16, 10), C.red, { t: [0, 7.5, s * 4.0], s: [1.1, 1, 0.3] }, 0.4);
    for (let i = 0; i < 5; i++)
      A(B(0.22, 0.9, 0.12), C.leaf, {
        t: [Math.sin(i * 1.257) * 0.35, 9.0 + Math.cos(i * 1.257) * 0.3, s * 4.35],
        r: [0, 0, -i * 1.257],
      });
  }
  // gallery
  A(cyl(2.7, 0.24, 24), C.white, { t: [0, 18.2, 0] });
  A(
    tube(
      circle(0, 0, 2.6, 24).map(([x, z]) => [x, 19.1, z]),
      0.05,
      4,
      true,
    ),
    C.white,
  );
  ring(12, 2.6, (a, x, z) => A(cyl(0.04, 0.9, 4), C.white, { t: [x, 18.7, z] }));
  G(cyl(1.2, 1.7, 16, 1.1), '#fff2c4', { t: [0, 19.2, 0] });
  A(
    rev(
      [
        [1.5, 20.0],
        [1.3, 21.2],
        [0.5, 24.2],
        [0.22, 25.0],
        [0, 25.0],
      ],
      20,
    ),
    C.white,
    null,
    0.4,
  );
  A(B(1.6, 2.8, 0.3), '#5b2a20', { t: [0, 2.2, 4.2] });
  for (const [a, y] of [
    [0.9, 5],
    [2.4, 8],
    [3.9, 11.6],
    [5.2, 6.4],
  ])
    G(B(0.7, 1.0, 0.12), '#ffe2a0', { t: [Math.sin(a) * 4.28, y, Math.cos(a) * 4.28], r: [0, a, 0] });
});
/** A sausage in bread. Fourteen tons, no onion. */
put('bigsnag', ({ A }) => {
  plinth(A, 19, 8);
  const slice = (z, y, rx) =>
    A(
      extrude(
        [
          [-8, 0],
          [8, 0],
          [8.4, 4.4],
          [7.4, 5.8],
          [5.4, 6.1],
          [-5.4, 6.1],
          [-7.4, 5.8],
          [-8.4, 4.4],
        ],
        -0.45,
        0.45,
        [],
        40,
      ),
      '#f0dcae',
      { t: [0, y, z], r: [rx, 0, 0] },
      0.95,
    );
  slice(2.3, 0.7, -0.62);
  slice(-2.3, 0.7, 0.62);
  A(B(16.4, 1.0, 4.4, 0.4), '#e9d09a', { t: [0, 0.9, 0] }, 0.95);
  A(
    tube(
      spline(
        [
          [-10, 3.4, 0.2],
          [-6, 2.7, 0],
          [0, 2.4, 0.1],
          [6, 2.7, 0],
          [10, 3.5, -0.2],
        ],
        20,
      ),
      [0.5, 1.3, ...Array(17).fill(1.5), 1.3, 0.5],
      16,
    ),
    '#8a4426',
    null,
    0.45,
  );
  for (let i = 0; i < 6; i++) A(B(0.3, 0.2, 2.1), '#5c2a18', { t: [-6.5 + i * 2.6, 3.95, 0], r: [0, 0.6, 0] });
  A(
    tube(
      spline(
        [
          [-7.6, 4.4, 0.6],
          [-5, 4.0, -0.7],
          [-2.4, 3.95, 0.7],
          [0.2, 3.95, -0.7],
          [2.8, 4.0, 0.7],
          [5.4, 4.1, -0.6],
          [7.6, 4.5, 0.4],
        ],
        34,
      ),
      0.34,
      7,
    ),
    C.sauce,
    null,
    0.3,
  );
});
/** It is watching you. */
put('bigmagpie', ({ A, G }) => {
  A(cyl(1.6, 5.4, 9, 1.4), '#7a6248', { t: [0, 2.7, 0] });
  A(cyl(1.75, 0.3, 9), '#6a5540', { t: [0, 5.4, 0] });
  const ink = '#1d1f26';
  A(
    loft(
      [
        [-5.4, 6.2, 0.5, 0.3],
        [-3.4, 7.2, 1.5, 1.3],
        [-1.2, 8.6, 2.4, 2.4],
        [0.8, 9.8, 2.4, 2.5],
        [2.2, 11.4, 1.9, 1.9],
        [3.0, 12.8, 1.5, 1.4],
      ],
      16,
    ),
    ink,
    null,
    0.5,
  );
  A(sphere(1.75, 18, 12), ink, { t: [0, 13.2, 2.9], s: [0.95, 0.95, 1.05] }, 0.5);
  A(sphere(1.5, 14, 9), C.white, { t: [0, 12.6, 1.5], s: [1.05, 1.1, 0.7] }, 0.6);
  A(
    loft(
      [
        [-6.2, 5.6, 0.9, 0.16],
        [-3.6, 6.8, 1.1, 0.24],
        [-1.8, 7.4, 0.8, 0.2],
      ],
      8,
    ),
    C.white,
  );
  for (const s of [1, -1]) {
    A(
      loft(
        [
          [-4.4, 7.4, 0.2, 0.6],
          [-2, 8.8, 0.5, 1.7],
          [0.4, 10.0, 0.6, 1.8],
          [1.6, 10.6, 0.3, 1.0],
        ],
        10,
      ),
      ink,
      { t: [s * 2.1, -0.4, 0] },
      0.5,
    );
    A(
      loft(
        [
          [-1.6, 9.6, 0.2, 0.3],
          [0.2, 10.6, 0.4, 0.8],
          [1.4, 11.2, 0.2, 0.4],
        ],
        8,
      ),
      C.white,
      { t: [s * 2.5, -0.2, 0] },
    );
    G(sphere(0.26, 9, 6), '#d8502a', { t: [s * 1.36, 13.7, 3.9] });
    A(cyl(0.2, 1.5, 7), ink, { t: [s * 0.8, 6.3, 0.2] });
    for (const a of [-0.5, 0, 0.5])
      A(
        tube(
          [
            [s * 0.8, 5.6, 0.2],
            [s * 0.8 + a, 5.62, 1.4],
          ],
          0.12,
          5,
        ),
        ink,
      );
  }
  A(cyl(0.55, 3.0, 9, 0.06, 'z'), '#c8d0d4', { t: [0, 13.1, 5.9] }, 0.35);
  // somebody left a bike helmet with cable ties here
  A(sphere(0.4, 10, 5, HP, PI), '#f3c931', { t: [2.4, 0.3, 2.0], r: [0, 0, HP] });
  for (let i = 0; i < 6; i++)
    A(cyl(0.02, 0.5, 3), C.white, {
      t: [2.4 + Math.sin(i) * 0.24, 0.8, 2.0 + Math.cos(i) * 0.24],
      r: [Math.cos(i) * 0.4, 0, -Math.sin(i) * 0.4],
    });
});
/** Asleep since the opening ceremony. */
put('bigwombat', ({ A }) => {
  A(cyl(11, 0.3, 30), '#8d7a4e', { t: [0, 0.15, 0] }, 1);
  const fur = '#6d5747';
  A(
    loft(
      [
        [-8.6, 1.9, 1.2, 1.2],
        [-7.4, 2.7, 3.2, 2.6],
        [-4.6, 3.6, 4.4, 3.7],
        [-1, 3.9, 4.8, 4.0],
        [2.6, 3.4, 4.3, 3.4],
        [4.6, 2.7, 3.4, 2.6],
      ],
      20,
      70,
      0.1,
    ),
    fur,
    null,
    0.95,
  );
  A(
    loft(
      [
        [3.6, 2.3, 2.4, 2.2],
        [5.4, 2.2, 3.0, 2.4],
        [7.6, 1.9, 2.5, 2.0],
        [9.2, 1.5, 1.6, 1.4],
        [9.8, 1.4, 0.9, 0.8],
      ],
      16,
      70,
      0.1,
    ),
    '#7a6352',
    null,
    0.95,
  );
  A(
    loft(
      [
        [9.3, 1.75, 1.0, 0.55],
        [9.95, 1.75, 0.9, 0.5],
        [10.15, 1.7, 0.4, 0.25],
      ],
      12,
    ),
    C.ink,
    null,
    0.35,
  );
  for (const s of [1, -1]) {
    A(sphere(0.85, 10, 7), fur, { t: [s * 1.7, 4.3, 5.4], s: [0.8, 1.1, 0.5], r: [0, 0, -s * 0.3] }, 0.95);
    A(sphere(0.5, 8, 6), '#c49a86', { t: [s * 1.72, 4.35, 5.72], s: [0.7, 1.0, 0.4], r: [0, 0, -s * 0.3] }, 0.95);
    // eyelids
    A(
      tube(
        spline(
          [
            [s * 1.35, 3.1, 8.0],
            [s * 1.75, 2.9, 7.85],
            [s * 2.1, 3.0, 7.5],
          ],
          6,
        ),
        0.08,
        5,
      ),
      C.ink,
    );
    A(
      loft(
        [
          [4.2, 0.7, 0.9, 0.6],
          [6.6, 0.6, 0.8, 0.55],
          [7.4, 0.5, 0.5, 0.4],
        ],
        10,
      ),
      '#5d4a3c',
      { t: [s * 3.6, 0, 0] },
      0.95,
    );
    A(
      loft(
        [
          [-6.6, 0.8, 1.1, 0.8],
          [-4.4, 0.7, 1.0, 0.7],
          [-3.6, 0.6, 0.6, 0.5],
        ],
        10,
      ),
      '#5d4a3c',
      { t: [s * 4.3, 0, 0] },
      0.95,
    );
    for (const q of [-0.4, 0, 0.4]) A(cyl(0.13, 0.7, 5, 0.03, 'z'), C.cream, { t: [s * 3.6 + q, 0.5, 7.7] });
  }
  // a tea towel as a blanket
  const m = [new Mesh(), new Mesh()];
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) {
      const p = (a, b) => {
        const x = -3 + a,
          z = -4.6 + b * 1.1;
        return [x, 3.95 + Math.sqrt(Math.max(0.05, 1 - (x / 5.0) ** 2)) * 3.95 - 3.72 + 3.75 - Math.abs(z + 1.6) * 0.12, z];
      };
      m[(i + j) % 2].add(sheet([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]), null);
    }
  A(m[0], C.white);
  A(m[1], '#5a86b5');
});
/** Park in its mouth. Everybody does. The front half is open, z from 0 to 13. */
put('bigcroc', ({ A, G }) => {
  const skin = '#5f7340',
    belly = '#c9bf8a';
  A(
    loft(
      [
        [-24, 1.2, 0.3, 0.3],
        [-19, 1.7, 1.2, 1.1],
        [-13, 2.4, 2.6, 2.0],
        [-7, 3.0, 4.2, 2.8],
        [-1, 3.3, 4.6, 3.1],
        [2.6, 3.2, 4.2, 2.9],
      ],
      16,
      60,
      0.15,
    ),
    skin,
    null,
    0.85,
  );
  // lower jaw lies on the ground like a ramp, tongue as a doormat
  A(
    extrude(
      [
        [-4.0, 0],
        [4.0, 0],
        [3.6, 6],
        [3.0, 11.5],
        [1.8, 13.4],
        [-1.8, 13.4],
        [-3.0, 11.5],
        [-3.6, 6],
      ],
      0,
      0.28,
    ),
    belly,
    { t: [0, 0.02, 2.2], r: [HP, 0, 0], s: [1, 1, -1] },
  );
  A(
    extrude(
      [
        [-2.6, 0],
        [2.6, 0],
        [2.5, 6],
        [1.8, 10],
        [0.6, 11.4],
        [-0.6, 11.4],
        [-1.8, 10],
        [-2.5, 6],
      ],
      0,
      0.08,
    ),
    '#d9707a',
    { t: [0, 0.3, 2.4], r: [HP, 0, 0], s: [1, 1, -1] },
  );
  A(B(7.4, 4.4, 0.4), '#8e3a40', { t: [0, 2.4, 2.2] });
  // upper jaw, wide open
  A(
    loft(
      [
        [0, 0, 4.0, 1.1],
        [4, 0.1, 3.7, 0.95],
        [8, 0.1, 3.1, 0.8],
        [11.6, 0.2, 2.5, 0.85],
        [13.2, 0.3, 1.9, 0.8],
        [13.9, 0.3, 0.9, 0.5],
      ],
      14,
      60,
      0.4,
    ),
    skin,
    { t: [0, 5.4, 1.6], r: [-0.44, 0, 0] },
    0.85,
  );
  for (const s of [1, -1]) {
    A(sphere(1.0, 12, 8), skin, { t: [s * 1.9, 7.4, 2.2] }, 0.85);
    G(sphere(0.55, 10, 7), '#f0c93a', { t: [s * 2.3, 7.7, 2.9] });
    A(B(0.12, 0.8, 0.1), C.ink, { t: [s * 2.42, 7.75, 3.42] });
    A(sphere(0.55, 9, 6), skin, { t: [s * 0.9, 12.05, 13.4] }, 0.85);
    // teeth, above and below
    for (let i = 0; i < 9; i++) {
      const f = i / 8,
        x = lerp(3.7, 1.9, f) * s;
      A(cyl(0.32, 1.0, 7, 0.03), C.white, { t: [x, 0.75, 3.6 + f * 11.4] }, 0.4);
      const z = 1.0 + f * 12.0;
      A(
        cyl(0.03, 1.0, 7, 0.32),
        C.white,
        { t: [x * 0.98, 5.4 + Math.sin(0.44) * z - 0.98, 1.6 + Math.cos(0.44) * z + 0.2] },
        0.4,
      );
    }
    // legs
    A(
      loft(
        [
          [-0.8, 0.9, 1.0, 0.9],
          [1.2, 0.7, 0.9, 0.6],
          [2.6, 0.4, 0.9, 0.4],
        ],
        9,
      ),
      skin,
      { t: [s * 5.0, 0, -1.4], r: [0, s * 0.5, 0] },
      0.85,
    );
    A(
      loft(
        [
          [-0.8, 0.9, 1.0, 0.9],
          [1.2, 0.7, 0.9, 0.6],
          [2.6, 0.4, 0.9, 0.4],
        ],
        9,
      ),
      skin,
      { t: [s * 3.4, 0, -9.2], r: [0, s * 0.7, 0] },
      0.85,
    );
  }
  // scutes down the back
  for (let i = 0; i < 17; i++)
    for (const s of i < 11 ? [1, -1] : [0]) {
      const z = 1.2 - i * 1.42,
        top = z > -7 ? 6.15 : z > -13 ? lerp(5.9, 4.5, (-7 - z) / 6) : lerp(4.5, 1.8, (-13 - z) / 10);
      A(cyl(0.42, 0.8, 4, 0.04), '#4c5d33', { t: [s * 1.1, top + 0.1, z] }, 0.85);
    }
  A(B(3.4, 0.9, 0.12), C.gold, { t: [0, 5.0, 2.5] });
  letters(A, 'SMILE', 0.6, C.ink, [0, 5.0, 2.6], 0.05);
});
/** Garden tap over the lake that nobody can turn off. The spout hangs at +z. */
put('bigtap', ({ A, G }) => {
  const brass = '#c99a3a',
    put_ = (g, t, c = brass) => A(g, c, t, 0.3, 0.75);
  A(B(5, 1.0, 5, 0.1), '#b9b2a2', { t: [0, 0.5, 0] });
  put_(cyl(0.9, 9.4, 16, 0.9), { t: [0, 5.4, 0] }, C.zinc);
  put_(cyl(1.25, 0.8, 8, 1.25), { t: [0, 3.0, 0] }, C.zinc);
  put_(cyl(1.4, 1.4, 8, 1.4), { t: [0, 10.2, 0] });
  put_(cyl(1.0, 3.4, 16, 1.0, 'z'), { t: [0, 10.4, 1.4] });
  put_(sphere(1.75, 16, 12), { t: [0, 10.4, 3.4] });
  put_(
    tube(
      spline(
        [
          [0, 10.4, 3.6],
          [0, 10.6, 5.6],
          [0, 10.0, 7.0],
          [0, 8.4, 7.4],
        ],
        14,
      ),
      0.95,
      14,
    ),
    null,
  );
  put_(cyl(1.2, 0.5, 16, 1.2), { t: [0, 8.3, 7.4] });
  put_(cyl(0.6, 2.2, 12, 0.6), { t: [0, 12.6, 3.4] });
  A(
    tube(
      circle(0, 0, 2.2, 8).map(([x, z]) => [x, 13.8, z + 3.4]),
      0.42,
      8,
      true,
    ),
    C.red,
    null,
    0.4,
  );
  for (const a of [0, HP]) A(B(4.2, 0.36, 0.6), C.red, { t: [0, 13.8, 3.4], r: [0, a, 0] }, 0.4);
  A(cyl(0.7, 0.5, 12), C.red, { t: [0, 14.0, 3.4] }, 0.4);
  // the drop
  A(
    rev(
      [
        [0, 0],
        [0.42, 0.35],
        [0.46, 0.7],
        [0.2, 1.3],
        [0, 1.6],
      ],
      12,
    ),
    '#8fd0e0',
    { t: [0, 5.6, 7.4] },
    0.08,
  );
});
/** One flip-flop. */
put('bigthong', ({ A }) => {
  const sole = [
    [-2.6, -7.6],
    [-1.2, -8.6],
    [1.0, -8.6],
    [2.4, -7.4],
    [2.7, -4],
    [2.4, 0],
    [3.4, 4],
    [3.6, 7.2],
    [2.6, 9.6],
    [0.4, 10.6],
    [-2.2, 9.8],
    [-3.6, 7.2],
    [-3.4, 3.6],
    [-2.7, 0],
  ];
  A(extrude(sole, 0, 0.5, [], 40), '#2f6fae', { t: [0, 0.9, 0], r: [HP - 0.05, 0, 0], s: [1, 1, -1] });
  A(extrude(sole, 0.5, 0.85, [], 40), C.white, { t: [0, 0.9, 0], r: [HP - 0.05, 0, 0], s: [1, 1, -1] });
  A(extrude(sole, 0.85, 1.35, [], 40), '#2f6fae', { t: [0, 0.9, 0], r: [HP - 0.05, 0, 0], s: [1, 1, -1] });
  for (const s of [1, -1])
    A(
      tube(
        spline(
          [
            [0.1 * s, 2.0, 6.4],
            [s * 1.3, 3.9, 4.4],
            [s * 2.6, 3.4, 1.0],
            [s * 2.55, 1.6, -1.8],
          ],
          16,
        ),
        [0.3, ...Array(15).fill(0.48), 0.4],
        9,
      ),
      '#e8a62c',
      null,
      0.6,
    );
  A(cyl(0.34, 1.5, 9), '#e8a62c', { t: [0, 2.0, 6.5] });
  for (const [x, z, r] of [
    [0.6, 7.6, 0.5],
    [-0.5, 8.0, 0.36],
    [1.4, -6, 0.9],
    [0.2, -5.2, 0.7],
  ])
    A(cyl(r, 0.04, 12), '#285f96', { t: [x, 2.27 + z * 0.05, z] });
  A(cyl(0.7, 1.6, 7, 0.5), '#7a6248', { t: [2.2, 0.4, 8] });
  A(cyl(0.7, 1.3, 7, 0.5), '#7a6248', { t: [-2.2, 0.3, 7] });
});
/** The spider on the toilet seat of a well-known kind of song. */
put('bigredback', ({ A, G }) => {
  gable(A, 5, 6.2, 5.4, 1.6, '#8a7a5e', '#93715c', [0, 0, 0], 0.5);
  for (let i = 0; i < 5; i++) A(B(0.07, 6.2, 5.46), '#6d5f48', { t: [-2 + i, 3.1, 0] });
  A(B(2.6, 5.0, 0.2), '#7d5a3e', { t: [0, 2.6, 2.75] });
  const moon = [];
  for (let i = 0; i <= 12; i++) moon.push([Math.cos(HP + (i / 12) * PI) * 0.5, Math.sin(HP + (i / 12) * PI) * 0.5]);
  for (let i = 0; i <= 12; i++) moon.push([Math.cos(HP + PI - (i / 12) * PI) * 0.22, Math.sin(HP + PI - (i / 12) * PI) * 0.5]);
  G(extrude(moon, 0, 0.08), '#ffe28a', { t: [0.1, 4.3, 2.86] });
  const ink = '#17171b';
  A(sphere(3.0, 20, 14), ink, { t: [0, 10.6, -0.8], s: [1, 0.95, 1.15] }, 0.25);
  A(sphere(1.4, 14, 10), ink, { t: [0, 9.6, 2.8] }, 0.25);
  A(
    loft(
      [
        [-3.4, 12.6, 0.3, 0.2],
        [-1.4, 13.38, 0.85, 0.2],
        [0.6, 13.2, 0.5, 0.2],
        [1.8, 12.4, 0.2, 0.2],
      ],
      8,
    ),
    C.red,
    null,
    0.35,
  );
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      const z0 = 3.2 - i * 1.0,
        f = [1.9, 0.8, -0.6, -1.9][i];
      A(
        tube(
          [
            [s * 0.9, 9.6, z0],
            [s * 4.2, 13.4 - Math.abs(i - 1.5) * 0.5, z0 + f * 1.1],
            [s * 6.6, 6.6, z0 + f * 2.3],
            [s * 7.6, 0.1, z0 + f * 2.9],
          ],
          [0.36, 0.3, 0.22, 0.08],
          7,
        ),
        ink,
        null,
        0.25,
      );
    }
    G(bulb(0.2), '#ff4a34', { t: [s * 0.45, 9.9, 4.1] });
    G(bulb(0.13), '#ff4a34', { t: [s * 0.9, 9.6, 3.9] });
    A(cyl(0.2, 0.9, 6, 0.04), ink, { t: [s * 0.35, 8.6, 3.9], r: [PI, 0, 0] }, 0.25);
  }
});
/** Raises its crest whenever a car goes by. At least it says so on the sign. */
put('bigcocky', ({ A, G }) => {
  A(cyl(0.7, 7, 9, 0.6, 'x'), '#8d8272', { t: [0, 4.6, 0] });
  for (const s of [1, -1]) A(cyl(0.6, 5.0, 8, 0.5), '#8d8272', { t: [s * 2.8, 2.4, 0], r: [0, 0, s * 0.12] });
  A(
    loft(
      [
        [-4.6, 3.6, 0.9, 0.2],
        [-3.0, 5.0, 1.4, 1.0],
        [-1.0, 7.0, 2.1, 2.1],
        [0.8, 8.6, 2.1, 2.3],
        [1.8, 10.4, 1.7, 1.7],
      ],
      16,
    ),
    C.white,
    null,
    0.8,
  );
  A(sphere(1.8, 16, 12), C.white, { t: [0, 11.4, 1.6] }, 0.8);
  for (const s of [1, -1]) {
    A(
      loft(
        [
          [-3.8, 5.0, 0.2, 0.5],
          [-1.6, 7.0, 0.4, 1.6],
          [0.4, 8.6, 0.4, 1.5],
        ],
        9,
      ),
      '#eee9da',
      { t: [s * 1.95, 0, 0] },
      0.8,
    );
    A(sphere(0.42, 10, 7), C.ink, { t: [s * 1.35, 11.7, 2.7] }, 0.2);
    A(sphere(0.6, 9, 6), '#f6e3a0', { t: [s * 1.3, 11.0, 2.4], s: [0.6, 0.6, 0.6] }, 0.9);
    for (const q of [-0.35, 0.1, 0.5])
      A(
        tube(
          [
            [s * 0.8 + q * 0.4, 5.4, 0.2],
            [s * 0.8 + q, 5.3, 1.0],
            [s * 0.8 + q, 4.7, 1.0],
          ],
          0.16,
          5,
        ),
        '#4a4a50',
      );
  }
  // a beak that opens tins
  A(
    tube(
      spline(
        [
          [0, 11.7, 3.0],
          [0, 11.6, 4.0],
          [0, 10.9, 4.35],
          [0, 10.2, 4.1],
        ],
        8,
      ),
      [0.75, 0.7, 0.62, 0.55, 0.46, 0.36, 0.26, 0.14, 0.05],
      9,
    ),
    '#3a3a40',
    null,
    0.35,
  );
  for (let i = 0; i < 6; i++) {
    const a = -0.35 + i * 0.32,
      l = 3.4 - Math.abs(i - 2) * 0.35;
    A(
      loft(
        [
          [0, 0, 0.42, 0.14],
          [l * 0.6, 0.12, 0.5, 0.14],
          [l, 0.6, 0.12, 0.08],
        ],
        7,
      ),
      C.yellow,
      { t: [0, 12.7 + Math.cos(a) * 0.2, 1.5 - i * 0.22], r: [-HP - 0.35 + a, 0, 0] },
      0.8,
    );
  }
});
/** A shop inside a pie: door at +z, sauce on top. */
put('pieshop', ({ A, G, K }) => {
  A(
    rev(
      [
        [7.2, 0],
        [7.8, 0.3],
        [9.0, 4.6],
        [9.4, 4.9],
        [9.6, 5.4],
        [9.2, 5.8],
        [8.4, 5.7],
      ],
      40,
    ),
    '#c98b3f',
    null,
    0.8,
  );
  ring(40, 9.35, (a, x, z) => A(sphere(0.5, 6, 4), '#d9a052', { t: [x, 5.5, z], s: [1, 0.8, 1] }));
  A(
    rev(
      [
        [8.9, 5.5],
        [7.4, 6.7],
        [4.8, 7.7],
        [2, 8.1],
        [0, 8.1],
      ],
      40,
    ),
    '#dca04c',
    null,
    0.8,
  );
  A(
    rev(
      [
        [3.4, 7.86],
        [3.6, 8.1],
        [3.0, 8.5],
        [1.4, 8.8],
        [0, 8.8],
      ],
      24,
      60,
    ),
    C.sauce,
    null,
    0.25,
  );
  for (const [a, l] of [
    [0.3, 6.4],
    [1.6, 5.4],
    [2.9, 6.8],
    [4.2, 5.0],
    [5.3, 6.2],
  ])
    A(
      tube(
        [
          [Math.sin(a) * 3, 8.1, Math.cos(a) * 3],
          [Math.sin(a) * l * 0.8, 7.5, Math.cos(a) * l * 0.8],
          [Math.sin(a) * l, 7.0, Math.cos(a) * l],
        ],
        [0.5, 0.42, 0.3],
        7,
      ),
      C.sauce,
      null,
      0.25,
    );
  for (let i = 0; i < 4; i++)
    A(B(2.0, 0.12, 0.3), '#8a5a28', {
      t: [Math.sin(i * HP + 0.7) * 5.6, 7.5, Math.cos(i * HP + 0.7) * 5.6],
      r: [0.3, i * HP + 0.7, 0],
    });
  // shop front, cut into the crust
  A(B(7.4, 3.7, 1.2), C.cream, { t: [0, 1.85, 8.1] });
  G(B(2.4, 1.8, 0.1), '#ffe2a6', { t: [-2.2, 1.9, 8.72] });
  G(B(2.4, 1.8, 0.1), '#ffe2a6', { t: [2.2, 1.9, 8.72] });
  A(B(1.4, 2.7, 0.12), C.sauce, { t: [0, 1.4, 8.72] });
  awning(
    A,
    A,
    7.8,
    [
      [8.6, 3.9],
      [10.2, 3.2],
    ],
    C.white,
    C.red,
    11,
    0,
    0.2,
  );
  A(B(6.4, 1.3, 0.24), C.sauce, { t: [0, 4.75, 10.1] });
  letters(G, 'PIES', 0.92, '#fff0c8', [0, 4.75, 10.26], 0.08);
  lights(
    K,
    [
      [-3.2, 5.45, 10.2],
      [3.2, 5.45, 10.2],
    ],
    0.5,
    0.08,
    [C.lamp],
  );
});
/** Giant tree with a hole for the road. Astride the road, which runs along z. */
put('drivetree', ({ A, R }) => {
  const bark = '#a98f74',
    m = new Mesh(),
    N = 26,
    rows = [];
  // the trunk is a ring that leaves out an arch in front and behind
  const rad = (y, a) => (6.6 - y * 0.055 + Math.exp(-y * 0.34) * 3.0) * (1 + 0.05 * Math.sin(a * 7 + y * 0.12));
  for (let j = 0; j <= 14; j++) {
    const y = j < 9 ? j * 0.95 : 7.6 + (j - 8) * (j - 8) * 1.25 + (j - 8) * 1.4;
    rows.push(
      Array.from({ length: N }, (_, i) => {
        const a = (i / N) * TAU,
          r = rad(y, a);
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      }),
    );
  }
  // the hole is a little wider than the tunnel. Corners of the bark inside it move to its rim, and what lies inside altogether goes
  const HOLE = { w: 5.25, y: 5.9, h: 1.95 },
    roof = (x) => HOLE.y + HOLE.h * Math.sqrt(Math.max(0, 1 - (x / HOLE.w) ** 2)),
    inside = (p) => Math.abs(p[0]) < HOLE.w - 1e-6 && p[1] < roof(p[0]) - 1e-6,
    hole = rows.map((r) => r.map(inside));
  const rim = ([x, y, z]) => {
    const out = HOLE.w - Math.abs(x),
      up = roof(x) - y;
    if (up < out) return [x, roof(x), z];
    const r = Math.hypot(x, z);
    return [Math.sign(x || 1) * HOLE.w, y, Math.sign(z) * Math.sqrt(Math.max(1, r * r - HOLE.w * HOLE.w))];
  };
  const v = rows.map((r, j) => r.map((p, i) => m.vert(hole[j][i] ? rim(p) : p, [0, 0, 0])));
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N;
      if (hole[j][i] && hole[j][k] && hole[j + 1][k] && hole[j + 1][i]) continue;
      m.quad(v[j][i], v[j][k], v[j + 1][k], v[j + 1][i]);
    }
  A(m.smooth(50), bark, null, 1);
  // inside of the tunnel
  const arch = [];
  for (let i = 0; i <= 12; i++) {
    const a = PI - (i / 12) * PI;
    arch.push([Math.cos(a) * 4.9, 5.9 + Math.sin(a) * 1.6]);
  }
  const prof = [[-4.9, 0], ...arch, [4.9, 0]],
    t = new Mesh();
  for (let i = 0; i < prof.length - 1; i++) {
    const [a, b] = [prof[i], prof[i + 1]];
    t.add(
      sheet([
        [a[0], a[1], -8.6 + a[1] * 0.18],
        [a[0], a[1], 8.6 - a[1] * 0.18],
        [b[0], b[1], 8.6 - b[1] * 0.18],
        [b[0], b[1], -8.6 + b[1] * 0.18],
      ]),
      null,
    );
  }
  A(t.smooth(50), '#5f4634', null, 1);
  // a lip of bark around both ends, from the edge of the tunnel back to the trunk
  const lip = new Mesh();
  for (const sd of [1, -1]) {
    const ring = prof.map(([x, y], i) => {
      const a = PI - ((i - 1) / 12) * PI,
        side = i < 2 || i > prof.length - 3,
        ox = x + (side ? Math.sign(x) : Math.cos(a)) * 0.8,
        oy = y + (side ? 0 : Math.sin(a) * 0.65),
        r = 6.5 - oy * 0.055 + Math.exp(-oy * 0.34) * 3.0;
      return [
        [x, y, sd * (8.6 - y * 0.18)],
        [ox, oy, sd * Math.sqrt(Math.max(4, r * r - ox * ox))],
      ];
    });
    for (let i = 0; i < ring.length - 1; i++) lip.add(sheet([ring[i][0], ring[i][1], ring[i + 1][1], ring[i + 1][0]]), null);
  }
  A(lip.smooth(50), bark, null, 1);
  // crown, high up
  const top = rows.at(-1)[0][1];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      l = 7 + (i % 4) * 2.4,
      y = top - 6 + i * 1.3;
    A(
      tube(
        [
          [Math.sin(a) * 3, y - 3, Math.cos(a) * 3],
          [Math.sin(a) * l * 0.7, y + 1.5, Math.cos(a) * l * 0.7],
          [Math.sin(a) * l, y + 4.6, Math.cos(a) * l],
        ],
        [1.3, 0.8, 0.4],
        7,
      ),
      bark,
      null,
      1,
    );
    for (let k = 0; k < 3; k++)
      A(
        sphere(3.4 - k * 0.5, 9, 6),
        k % 2 ? '#5c7a48' : '#4b6a3e',
        { t: [Math.sin(a) * l + R.range(-2, 2), y + 5 + k * 1.6, Math.cos(a) * l + R.range(-2, 2)], s: [1.1, 0.62, 1.1] },
        1,
      );
  }
  A(
    tube(
      [
        [0, top - 1, 0],
        [0.8, top + 5, 0.6],
        [0.4, top + 10, 0.2],
      ],
      [3.6, 2.0, 0.6],
      9,
    ),
    bark,
    null,
    1,
  );
  for (let k = 0; k < 6; k++)
    A(
      sphere(3.6, 9, 6),
      k % 2 ? '#5c7a48' : '#4b6a3e',
      { t: [Math.sin(k * 1.1) * 3, top + 9 + (k % 3) * 1.6, Math.cos(k * 1.1) * 3], s: [1.1, 0.62, 1.1] },
      1,
    );
  A(B(3.4, 0.9, 0.12), C.yellow, { t: [0, 7.9, 8.5] });
  letters(A, 'DUCK', 0.62, C.ink, [0, 7.9, 8.58], 0.04);
});
/** Fuel, pies, directions. Pumps in front at +z. */
put('roadhouse', ({ A, G, K, R }) => {
  A(B(26, 0.2, 20), '#7c7a76', { t: [0, 0.1, 4] });
  A(B(16, 3.4, 7), C.cream, { t: [0, 1.9, -3.4] });
  A(B(16.1, 0.8, 7.1), C.brick, { t: [0, 0.6, -3.4] });
  ironRoof(A, 16, 7, 3.6, 1.5, '#a9563a', [0, 0, -3.4], 1.2, 20);
  for (const x of [-6, -3.4, 3.4, 6]) G(B(1.8, 1.5, 0.1), '#ffe2a6', { t: [x, 2.1, 0.14] });
  A(B(1.5, 2.5, 0.12), C.bottle, { t: [0, 1.4, 0.16] });
  for (let i = 0; i < 6; i++) A(B(0.16, 2.3, 0.03), ['#e78fa8', '#f3c931', '#7fb9d6'][i % 3], { t: [-0.5 + i * 0.2, 1.4, 0.26] });
  awning(
    A,
    A,
    15.4,
    [
      [0.1, 3.5],
      [2.4, 2.9],
    ],
    C.white,
    C.bottle,
    16,
    0,
    0.2,
  );
  // canopy
  A(B(13, 0.6, 7.4, 0.1), C.white, { t: [0, 5.0, 8.4] });
  A(B(13.1, 0.24, 7.5), C.red, { t: [0, 5.0, 8.4] });
  for (const x of [-5, 5]) A(B(0.4, 4.8, 0.4), C.white, { t: [x, 2.4, 8.4] });
  for (const x of [-3, 0, 3]) G(B(1.6, 0.06, 0.5), '#fff4d8', { t: [x, 4.68, 8.4] });
  for (const x of [-2.6, 0, 2.6]) {
    A(B(1.0, 0.2, 1.8), '#b9b2a2', { t: [x, 0.3, 8.4] });
    A(B(0.7, 1.7, 0.5, 0.08), x ? C.red : C.gold, { t: [x, 1.2, 8.4] }, 0.4);
    G(B(0.5, 0.4, 0.04), '#e8f4ff', { t: [x, 1.6, 8.67] });
    A(
      tube(
        spline(
          [
            [x + 0.36, 1.4, 8.4],
            [x + 0.6, 0.6, 8.6],
            [x + 0.4, 1.0, 8.8],
          ],
          8,
        ),
        0.04,
        4,
      ),
      C.ink,
    );
  }
  A(B(9, 1.5, 0.24), C.bottle, { t: [0, 6.3, -0.6] });
  letters(G, 'WHICH WAY', 0.98, '#ffd257', [0, 6.3, -0.46], 0.08);
  // ice, gas bottles, a chair for thinking
  A(B(2.2, 1.6, 0.8), C.white, { t: [-7, 1.0, 1.0] });
  letters(A, 'ICE', 0.5, C.blue, [-7, 1.2, 1.42], 0.03);
  A(B(1.6, 1.4, 0.8), C.zinc, { t: [7.0, 0.9, 0.9] }, 0.4, 0.4);
});
/** Forty signs, forty opinions. */
put('whichpole', ({ A, R }) => {
  A(cyl(1.5, 0.5, 12, 1.2), '#b9b2a2', { t: [0, 0.25, 0] });
  A(cyl(0.3, 13.4, 9, 0.2), C.wood, { t: [0, 6.7, 0] });
  const cols = [C.yellow, C.white, C.galah, C.aqua, C.orange, C.sky, C.bottle, C.red, C.cream];
  for (let i = 0; i < 40; i++) {
    const a = i * 2.13,
      y = 2.4 + i * 0.268,
      l = R.range(1.6, 3.2),
      m = extrude(
        [
          [0.1, -0.19],
          [l, -0.19],
          [l + 0.36, 0],
          [l, 0.19],
          [0.1, 0.19],
        ],
        -0.04,
        0.04,
      );
    A(m, cols[i % 9], { t: [0, y, 0], r: [0, a, R.range(-0.06, 0.06)] });
    for (const z of [0.06, -0.06])
      A(B(l * 0.62, 0.08, 0.02), i % 9 === 6 || i % 9 === 7 ? C.white : C.ink, {
        t: [Math.cos(a) * l * 0.56 + Math.sin(a) * z, y, -Math.sin(a) * l * 0.56 + Math.cos(a) * z],
        r: [0, a, 0],
      });
  }
  A(B(0.5, 0.36, 0.5), C.red, { t: [0, 13.5, 0] });
});
/** Paddle steamer. Floats: origin at the water line, bow at +z. */
put('gravyboat', ({ A, G, K }) => {
  A(
    loft(
      [
        [-13, 0.3, 3.0, 1.2],
        [-8, 0.2, 3.8, 1.3],
        [4, 0.2, 3.8, 1.3],
        [10, 0.4, 2.6, 1.2],
        [14, 0.8, 0.4, 0.9],
      ],
      14,
      40,
      0.2,
    ),
    C.white,
    null,
    0.6,
  );
  A(B(7.8, 0.2, 23), C.wood, { t: [0, 1.4, -1] });
  const deck = (w, h, d, y, z, n) => {
    A(B(w, h, d), C.white, { t: [0, y + h / 2, z] }, 0.6);
    for (const s of [1, -1])
      for (let i = 0; i < n; i++)
        G(B(0.06, h * 0.46, (d / n) * 0.56), '#ffe2a6', { t: [(s * w) / 2, y + h * 0.56, z - d / 2 + (i + 0.5) * (d / n)] });
    A(B(w + 2.2, 0.16, d + 2), C.white, { t: [0, y + h + 0.1, z] });
    for (const s of [1, -1])
      for (let i = 0; i <= n; i++) A(cyl(0.06, h, 5), C.white, { t: [s * (w / 2 + 0.95), y + h / 2, z - d / 2 + (i * d) / n] });
    for (const s of [1, -1]) A(B(0.05, 0.6, d + 1.6), C.sauce, { t: [s * (w / 2 + 1.0), y + 0.6, z] });
  };
  deck(5.0, 2.5, 16, 1.5, -2, 8);
  deck(4.0, 2.2, 11, 4.3, -2, 6);
  A(B(2.6, 1.9, 2.6), C.white, { t: [0, 7.7, 2.2] });
  G(B(2.64, 0.7, 2.64), '#ffe2a6', { t: [0, 8.0, 2.2] });
  A(B(3.4, 0.14, 3.4), C.sauce, { t: [0, 8.7, 2.2] });
  for (const s of [1, -1]) {
    A(cyl(0.36, 4.6, 10, 0.36), C.ink, { t: [s * 1.1, 8.8, -4.4] });
    A(cyl(0.52, 0.5, 10, 0.4), C.gold, { t: [s * 1.1, 11.2, -4.4] }, 0.3, 0.7);
    // paddle boxes
    A(cyl(2.5, 1.3, 20, 2.5, 'x'), C.sauce, { t: [s * 4.4, 1.9, -3.2] });
    A(cyl(1.9, 1.36, 18, 1.9, 'x'), C.cream, { t: [s * 4.4, 1.9, -3.2] });
    A(cyl(0.4, 1.44, 10, 0.4, 'x'), C.gold, { t: [s * 4.4, 1.9, -3.2] });
  }
  for (const s of [1, -1]) letters(A, 'GRAVY BOAT', 0.62, C.sauce, [s * 2.56, 3.55, -2], 0.05, [0, s * HP, 0]);
  lights(
    K,
    [
      [0, 11.4, -4.4],
      [0, 3.4, 12.6],
    ],
    0.7,
    0.08,
    [C.lamp],
  );
  A(cyl(0.05, 4, 5), C.white, { t: [0, 3.0, 12.4] });
});
/** Sea stack in the shape of a dim sim, pleats and all. Origin at the water line. */
put(
  'dimsim',
  ({ A, R }) => {
    const m = new Mesh(),
      N = 40,
      pr = [
        [8.6, -14],
        [9.4, -4],
        [10.4, 3],
        [11.0, 9],
        [10.4, 14],
        [8.2, 18.4],
        [5.4, 20.6],
        [3.6, 21.0],
        [2.6, 20.4],
        [0, 19.8],
      ],
      rows = pr.map(([r, y], j) =>
        Array.from({ length: N }, (_, i) => {
          const a = (i / N) * TAU,
            k = j > 2 && j < 8 ? 1 + 0.055 * Math.cos(a * 14 + j * 0.5) * (j - 2) * 0.45 : 1 + 0.03 * Math.sin(a * 5 + j);
          return m.vert(
            [Math.sin(a) * r * k, y + (j > 0 && j < 6 ? Math.sin(a * 3 + j) * 0.6 : 0), Math.cos(a) * r * k],
            [0, 0, 0],
          );
        }),
      );
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < N; i++) m.quad(rows[j][i], rows[j][(i + 1) % N], rows[j + 1][(i + 1) % N], rows[j + 1][i]);
    A(m.smooth(45), '#d8b070', null, 1);
    // bands of harder stone
    for (const [y, r] of [
      [1.5, 10.2],
      [5.6, 10.75],
      [9.6, 11.05],
    ])
      A(
        rev(
          [
            [r - 0.4, y - 0.5],
            [r + 0.22, y],
            [r - 0.4, y + 0.5],
          ],
          30,
          60,
        ),
        '#b98a4c',
        null,
        1,
      );
    A(cyl(2.4, 0.3, 14), '#7a8f4a', { t: [0, 20.2, 0] }, 1);
  },
  { max: 4200 },
);
/** Pillars of golden stone, cut square by nobody in particular. */
put('chipstones', ({ A, R }) => {
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      q = Math.sqrt(i + 0.6) * 2.5,
      h = R.range(2.6, 9.6) * (1 - q * 0.03),
      w = R.range(0.9, 1.5);
    A(
      B(w, h + 1.4, w, 0.14),
      ['#e0b050', '#d49c3c', '#e8bd66', '#c98f34'][i % 4],
      { t: [Math.sin(a) * q, h / 2 - 0.7, Math.cos(a) * q], r: [R.range(-0.16, 0.16), R() * 3, R.range(-0.16, 0.16)] },
      1,
    );
    A(
      B(w * 0.98, 0.3, w * 0.98, 0.1),
      '#b5782a',
      { t: [Math.sin(a) * q + Math.sin(0) * h, h + 0.02, Math.cos(a) * q], r: [0, 0, 0], s: [0.01, 0.01, 0.01] },
      1,
    );
  }
  for (const [x, z, y, r] of [
    [5, 7, 0.7, 0.4],
    [-7.5, 3, 0.7, 1.9],
    [2, -9, 0.7, 1.2],
  ])
    A(B(1.2, 7.6, 1.2, 0.14), '#d9a648', { t: [x, y, z], r: [HP, r, 0] }, 1);
});
/** What is on top of the pavlova: fruit. */
put('pavfruit', ({ A, G, R }) => {
  const berry = (x, y, z, s, r) => {
    const m = rev(
      [
        [0, 0],
        [1.4, 0.9],
        [2.1, 2.2],
        [2.2, 3.2],
        [1.5, 4.1],
        [0, 4.3],
      ],
      16,
      60,
    );
    A(m, '#c4242c', { t: [x, y, z], s, r }, 0.3);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        h = 0.9 + (i % 9) * 0.34,
        q = h < 2.2 ? lerp(1.35, 2.12, (h - 0.9) / 1.3) : h < 3.2 ? 2.2 : 1.9;
      const g = new Mesh();
      g.add(bulb(0.12), xf({ t: [Math.sin(a) * q, h, Math.cos(a) * q] }));
      A(g, C.yellow, { t: [x, y, z], s, r });
    }
    for (let i = 0; i < 6; i++) {
      const g = new Mesh(),
        a = (i / 6) * TAU;
      g.add(
        sheet([
          [0, 4.35, 0],
          [Math.sin(a - 0.3) * 1.2, 4.4, Math.cos(a - 0.3) * 1.2],
          [Math.sin(a) * 2.1, 4.0, Math.cos(a) * 2.1],
          [Math.sin(a + 0.3) * 1.2, 4.4, Math.cos(a + 0.3) * 1.2],
        ]),
        null,
      );
      A(g, C.leaf, { t: [x, y, z], s, r });
    }
  };
  berry(0, 0.2, 0, 2.1, [0.2, 0, 0.12]);
  berry(8.6, 0, 3.4, 1.4, [0.9, 0.5, 0]);
  berry(-7.6, 0, 4.4, 1.2, [-0.8, 0.2, 0.5]);
  for (const [x, z, y, r] of [
    [-5.4, -6.4, 0.6, [0.5, 0, 0.3]],
    [6.8, -6.6, 0.8, [0.6, 0.8, 0]],
  ]) {
    A(cyl(4.0, 0.9, 26), '#8a6b3c', { t: [x, y + 1.6, z], r }, 0.9);
    const up = (g, c, h) => {
      const m = new Mesh();
      m.add(g, xf({ t: [0, h, 0] }));
      A(m, c, { t: [x, y + 1.6, z], r }, 0.4);
    };
    up(cyl(3.8, 0.08, 26), '#8fbf3a', 0.46);
    up(cyl(1.5, 0.1, 16), '#e9efc0', 0.48);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      up(new Mesh().add(sphere(0.2, 5, 3), xf({ t: [Math.sin(a) * 2.0, 0, Math.cos(a) * 2.0], s: [1, 0.5, 1] })), C.ink, 0.5);
    }
  }
  // passion fruit
  for (let i = 0; i < 16; i++)
    A(sphere(0.6, 7, 5), i % 3 ? '#e8a020' : C.ink, { t: [R.range(-11, 11), 0.2, R.range(-9, 11)], s: [1.3, 0.6, 1] }, 0.2);
  A(cyl(0.12, 9, 6), C.white, { t: [3.4, 4.5, 9.4] });
  A(
    sheet([
      [3.4, 8.9, 9.4],
      [3.4, 7.3, 9.4],
      [6.2, 7.6, 9.7],
      [6.2, 8.8, 9.7],
    ]),
    C.galah,
  );
});
/** Meat pie that floats upside down in pea soup. Origin at the water line. */
put('piefloater', ({ A, G }) => {
  A(
    rev(
      [
        [11.4, -2.4],
        [12.4, -0.4],
        [12.8, 0.8],
        [11.6, 1.5],
        [10.4, 1.7],
      ],
      36,
    ),
    '#c98b3f',
    null,
    0.8,
  );
  A(
    rev(
      [
        [10.6, 1.6],
        [10.4, 2.2],
        [8.2, 5.2],
        [7.6, 5.6],
        [0, 5.8],
      ],
      36,
      40,
    ),
    '#dca04c',
    null,
    0.8,
  );
  ring(36, 12.1, (a, x, z) => A(sphere(0.62, 6, 4), '#d9a052', { t: [x, 1.0, z], s: [1, 0.7, 1] }));
  A(
    rev(
      [
        [4.6, 5.6],
        [5.0, 6.0],
        [4.0, 6.6],
        [0, 6.9],
      ],
      26,
      60,
    ),
    C.sauce,
    null,
    0.25,
  );
  for (const a of [0.4, 2.0, 3.4, 5.0])
    A(
      tube(
        [
          [Math.sin(a) * 4.4, 5.9, Math.cos(a) * 4.4],
          [Math.sin(a) * 7.6, 5.5, Math.cos(a) * 7.6],
          [Math.sin(a) * 9.2, 3.8, Math.cos(a) * 9.2],
        ],
        [0.7, 0.6, 0.4],
        8,
      ),
      C.sauce,
      null,
      0.25,
    );
  A(cyl(0.12, 6, 6), C.white, { t: [0, 9.6, 0] });
  A(
    sheet([
      [0, 12.4, 0],
      [0, 10.8, 0],
      [2.8, 11.6, 0.2],
    ]),
    C.gold,
  );
  ring(14, 15, (a, x, z, i) =>
    A(sphere(0.9, 8, 5), '#7f9f45', { t: [x * (0.95 + (i % 3) * 0.1), 0.1, z * (0.95 + (i % 3) * 0.1)] }, 0.5),
  );
});
/** Salt shaker, tipped over long ago. */
put('saltshaker', ({ A, G }) => {
  const m = new Mesh();
  const add = (g, c, rough = 0.4, metal = 0, t = null) => {
    const w = new Mesh();
    w.add(g, t ? xf(t) : null);
    A(w, c, { t: [0, 0.4, 0], r: [0, 0, 0.2] }, rough, metal);
  };
  add(
    rev(
      [
        [3.4, 0],
        [3.6, 0.5],
        [3.0, 8.6],
        [2.8, 9.4],
      ],
      8,
      20,
    ),
    '#dfe9ea',
    0.12,
  );
  add(
    rev(
      [
        [2.5, 0.5],
        [2.4, 5.6],
        [0, 5.9],
      ],
      8,
      20,
    ),
    '#f4efdc',
    0.9,
  );
  add(
    rev(
      [
        [3.0, 9.2],
        [3.05, 10.0],
        [2.6, 11.4],
        [1.5, 12.4],
        [0, 12.7],
      ],
      22,
      50,
    ),
    C.gold,
    0.25,
    0.8,
  );
  for (let i = 0; i < 7; i++)
    add(cyl(0.18, 0.1, 7), C.ink, 0.8, 0, {
      t: [Math.sin(i * 1.05) * (i ? 0.9 : 0), i ? 12.45 : 12.7, Math.cos(i * 1.05) * (i ? 0.9 : 0)],
    });
  add(B(4.4, 2.2, 0.16), C.gold, 0.6, 0, { t: [0, 5, 3.25], r: [-0.05, 0, 0] });
  letters(A, 'SALT', 1.2, C.sauce, [0.0 - 1.0 * 0.99, 5.3, 3.36], 0.1, [-0.05, 0, 0.2]);
  A(cyl(5.4, 1.4, 18, 0.6), '#f4efdc', { t: [-6.4, 0.6, 1.4] }, 1);
  A(cyl(3.4, 0.9, 16, 0.4), '#f4efdc', { t: [-10.6, 0.3, -1.4] }, 1);
});
/** Slice of white bread with butter and sprinkles, stuck in the beach. */
put(
  'fairybread',
  ({ A, R }) => {
    const o = [
        [-4.6, 0],
        [4.6, 0],
        [4.9, 6.4],
        [4.2, 8.2],
        [2.6, 8.8],
        [-2.6, 8.8],
        [-4.2, 8.2],
        [-4.9, 6.4],
      ],
      r = [-0.16, 0, 0.05];
    A(extrude(o, -0.45, 0.45, [], 40), '#c98b3f', { t: [0, -0.4, 0], r }, 0.95);
    A(
      extrude(
        o.map(([x, y]) => [x * 0.93, 0.3 + y * 0.935]),
        0.4,
        0.52,
        [],
        40,
      ),
      '#f7efd8',
      { t: [0, -0.4, 0], r },
      0.95,
    );
    A(
      extrude(
        o.map(([x, y]) => [x * 0.88, 0.5 + y * 0.89]),
        0.5,
        0.58,
        [],
        40,
      ),
      '#f7dc8a',
      { t: [0, -0.4, 0], r },
      0.5,
    );
    const cols = ['#d9537c', '#2f6fae', '#f3c931', '#4f9a4a', '#e8702a', '#f7f4ec', '#c7352a', '#8a58a8'],
      m = cols.map(() => new Mesh());
    for (let i = 0; i < 260; i++) {
      const x = R.range(-4.0, 4.0),
        y = R.range(0.8, 8.0);
      if (y > 6.4 && Math.abs(x) > 3.4) continue;
      m[i % 8].add(bulb(0.17), xf({ t: [x, y, 0.62] }));
    }
    m.forEach((g, i) => A(g, cols[i], { t: [0, -0.4, 0], r }, 0.5));
  },
  { max: 5200 },
);
/** Two thousand kilos, says the sign. Nobody has a scale. */
put('nugget', ({ A, R }) => {
  A(cyl(3.4, 0.8, 10, 3.0), '#8d8272', { t: [0, 0.4, 0] });
  A(cyl(2.4, 1.0, 10, 2.1), '#a59a88', { t: [0, 1.3, 0] });
  const m = sphere(2.3, 12, 9);
  for (let k = 0; k < m.count; k++) {
    const [x, y, z] = [m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]],
      q = 1 + 0.16 * Math.sin(x * 2.1 + y * 1.3) + 0.13 * Math.cos(z * 2.7 - y * 1.9);
    m.p[k * 3] = x * q * 1.15;
    m.p[k * 3 + 1] = y * q * 0.92;
    m.p[k * 3 + 2] = z * q;
  }
  A(m.smooth(28), '#f0b52e', { t: [0, 3.7, 0], r: [0.2, 0.4, 0.1] }, 0.22, 0.85);
  // a pan, a shovel, a sieve
  A(
    rev(
      [
        [0, 0],
        [1.0, 0.05],
        [1.5, 0.4],
        [1.56, 0.4],
      ],
      18,
    ),
    C.iron,
    { t: [4.2, 0.3, 1.6], r: [0.4, 0, 0.3] },
    0.5,
    0.5,
  );
  A(post([-4, 0, 1.6], [-3.4, 3.0, 0.9], 0.07), C.wood);
  A(B(0.7, 0.9, 0.08), C.zinc, { t: [-4.05, 0.3, 1.7], r: [0.2, 0, 0.2] }, 0.4, 0.6);
});
/** Three silos with a picture across all of them: a dog on a ute at sunset. */
put(
  'silos',
  ({ A, G, R }) => {
    const S = [-7.4, 0, 7.4],
      n = 60,
      rows = 64,
      r = 3.6,
      h = 21;
    const sky = (y) =>
      y > 0.78 ? '#4b4a86' : y > 0.64 ? '#7a5a94' : y > 0.52 ? '#b8637e' : y > 0.42 ? '#e08a5a' : y > 0.34 ? '#efb45a' : null;
    // one color per brick of the mural: X runs over all three fronts, from -11 to 11
    const paint = (X, y) => {
      const f = y / h;
      if (Math.hypot(X - 5.6, (y - 9.4) * 0.95) < 2.7 && f > 0.3) return '#fbe3a0';
      // the dog: chest, back, head, ears
      const d = (cx, cy, a, b) => ((X - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1;
      if (
        d(-2.2, 9.2, 2.4, 1.5) ||
        d(-0.4, 10.6, 1.1, 1.8) ||
        d(0.3, 12.7, 1.35, 1.0) ||
        d(1.5, 12.4, 0.8, 0.5) ||
        d(-0.5, 14.0, 0.36, 1.0) ||
        d(0.5, 14.0, 0.34, 0.9) ||
        d(-5.0, 10.4, 0.5, 1.5)
      )
        return d(1.0, 11.9, 0.6, 0.3) ? '#d9707a' : d(-0.2, 10.0, 0.6, 1.1) ? '#e9c690' : '#7c3f20';
      if (y > 5.4 && y < 7.9 && X > -9 && X < 9) return X > 2.4 && X < 5.4 && y > 6.7 ? '#26323c' : '#3f7f8a';
      if (y > 7.9 && y < 10.2 && X > 2.2 && X < 6.0) return X > 2.8 && X < 5.4 && y < 9.6 ? '#f0c890' : '#3f7f8a';
      if (Math.hypot(X + 5.6, y - 5.2) < 1.5 || Math.hypot(X - 6.0, y - 5.2) < 1.5)
        return Math.hypot(X + 5.6, y - 5.2) < 0.7 || Math.hypot(X - 6.0, y - 5.2) < 0.7 ? '#c9c4b8' : '#1f1d22';
      return sky(f) || (y > 3.6 ? '#b4552f' : '#8f3f24');
    };
    // one strip per column; bricks of the same color are joined from top to bottom
    const parts = new Map();
    for (const cx of S)
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU,
          a1 = ((i + 1) / n) * TAU,
          am = (a0 + a1) / 2,
          front = Math.cos(am) > -0.05,
          col = (k) => (front ? paint(cx + Math.sin(am) * r, ((k + 0.5) / rows) * h) : '#c9c1ae');
        for (let j = 0; j < rows;) {
          const c = col(j);
          let k = j + 1;
          while (k < rows && col(k) === c) k++;
          if (!parts.has(c)) parts.set(c, new Mesh());
          const m = parts.get(c),
            p = (a, y) => m.vert([cx + Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a), 0, Math.cos(a)]);
          m.quad(p(a0, (j / rows) * h), p(a1, (j / rows) * h), p(a1, (k / rows) * h), p(a0, (k / rows) * h));
          j = k;
        }
      }
    for (const [c, m] of parts) A(m, c, null, 0.9);
    for (const x of S) {
      A(cyl(3.75, 0.5, 24, 3.6), '#b9b2a2', { t: [x, 0.25, 0] });
      A(
        rev(
          [
            [3.8, h - 0.1],
            [3.8, h + 0.3],
            [0.4, h + 1.8],
            [0, h + 1.8],
          ],
          24,
        ),
        C.zinc,
        null && {},
        0.5,
        0.4,
      );
      A(
        rev(
          [
            [3.8, h - 0.1],
            [3.8, h + 0.3],
            [0.4, h + 1.8],
            [0, h + 1.8],
          ],
          24,
        ),
        C.zinc,
        { t: [x, 0, 0] },
        0.5,
        0.4,
      );
    }
    A(B(16, 1.6, 1.8), C.zinc, { t: [0, h + 2.4, 0] }, 0.5, 0.4);
    A(B(2.6, h + 5, 2.6), '#c9c1ae', { t: [12.6, (h + 5) / 2, -0.6] });
    A(B(3.0, 0.4, 3.0), C.zinc, { t: [12.6, h + 5.2, -0.6] }, 0.5, 0.4);
  },
  { max: 6000 },
);
/** Hangar of the Woop Woop International airport. Door at +z. */
put('hangar', ({ A, G }) => {
  const n = 12,
    w = 9,
    prof = [];
  for (let i = 0; i <= n; i++) {
    const a = PI - (i / n) * PI;
    prof.push([Math.cos(a) * w, Math.sin(a) * 6.4 + 0.6]);
  }
  const m = new Mesh();
  for (let i = 0; i < n; i++)
    m.add(
      sheet([
        [prof[i][0], prof[i][1], -8],
        [prof[i][0], prof[i][1], 8],
        [prof[i + 1][0], prof[i + 1][1], 8],
        [prof[i + 1][0], prof[i + 1][1], -8],
      ]),
      null,
    );
  A(m.smooth(50), C.zinc, null, 0.5, 0.4);
  A(extrude([[-9, 0], ...prof, [9, 0]], -8.1, -7.9), '#93715c', null, 0.5, 0.3);
  A(
    extrude([[-9, 0], ...prof, [9, 0]], 7.7, 7.9, [
      [
        [-5.4, 0.02],
        [5.4, 0.02],
        [5.4, 4.6],
        [-5.4, 4.6],
      ].reverse(),
    ]),
    '#93715c',
    null,
    0.5,
    0.3,
  );
  A(B(12.6, 1.5, 0.2), C.white, { t: [0, 5.7, 8.05] });
  letters(A, 'DEPARTURES', 0.86, C.navy, [0, 5.7, 8.17], 0.05);
  G(B(3, 0.1, 0.5), '#fff4d8', { t: [0, 4.9, 7.4] });
  A(cyl(0.1, 7, 6), C.white, { t: [11, 3.5, 6] });
  A(
    tube(
      [
        [11, 6.8, 6],
        [12.2, 6.6, 6.3],
        [13.6, 6.0, 6.6],
      ],
      [0.5, 0.42, 0.26],
      9,
    ),
    C.orange,
  );
});
/** Crop duster that has been promoted to airliner. */
put('duster', ({ A }) => {
  A(
    loft(
      [
        [-4.6, 1.7, 0.2, 0.3],
        [-2.4, 1.6, 0.5, 0.6],
        [0.4, 1.5, 0.75, 0.85],
        [2.6, 1.45, 0.75, 0.8],
        [3.7, 1.4, 0.6, 0.65],
      ],
      12,
    ),
    C.yellow,
    null,
    0.45,
  );
  A(B(1.0, 0.7, 1.7, 0.2), '#22303a', { t: [0, 2.35, 0] }, 0.15);
  A(B(11.4, 0.16, 1.6, 0.06), C.yellow, { t: [0, 1.0, 1.2] }, 0.45);
  A(B(3.6, 0.1, 0.9, 0.04), C.yellow, { t: [0, 1.9, -4.3] }, 0.45);
  A(
    sheet([
      [0, 1.8, -3.8],
      [0, 1.8, -4.9],
      [0, 3.4, -5.1],
      [0, 3.2, -4.5],
    ]),
    C.bottle,
  );
  A(cyl(0.12, 0.7, 8, 0.12, 'z'), C.steel, { t: [0, 1.4, 3.95] });
  A(B(0.2, 2.7, 0.06), C.ink, { t: [0, 1.4, 4.2], r: [0, 0, 0.5] });
  for (const s of [1, -1]) {
    A(post([s * 0.5, 1.2, 1.6], [s * 1.4, 0.5, 1.9], 0.07), C.steel);
    A(cyl(0.42, 0.22, 11, 0.42, 'x'), '#1b1a1c', { t: [s * 1.45, 0.42, 1.9] });
  }
  A(cyl(0.18, 0.12, 8, 0.18, 'x'), '#1b1a1c', { t: [0, 0.18, -4.4] });
});
/** Ore loader of Rust Harbor with its boom over the water at +z. */
put('oreloader', ({ A, G }) => {
  for (const x of [-4, 4]) for (const z of [-5, 4]) truss(A, [x, 0, z], [x * 0.6, 12, z * 0.6], 0.9, '#b5673c', { r: 0.1 });
  truss(A, [0, 12.6, -14], [0, 15.4, 22], 2.2, '#b5673c', { r: 0.13, n: 18 });
  A(B(1.8, 0.4, 36), '#4b4646', { t: [0, 14.1, 4], r: [-0.078, 0, 0] });
  for (let i = 0; i < 9; i++) A(cyl(1.0, 1.3, 9, 0.2), '#a34a26', { t: [0, 14.0 + i * 0.27, -10 + i * 3.4] }, 1);
  A(cyl(0.9, 7, 10, 0.7), '#8c8a86', { t: [0, 11.4, 21] });
  A(B(4, 3, 4), '#c9c1ae', { t: [0, 11.6, -1] });
  G(B(4.04, 1.0, 4.04), '#ffe2a6', { t: [0, 12.2, -1] });
  A(cyl(10, 6.4, 20, 0.5), '#a34a26', { t: [-3, 3.0, -20] }, 1);
  A(cyl(7, 4.6, 18, 0.4), '#b5552c', { t: [9, 2.1, -15] }, 1);
});
/** The Tip: the northern end of the island, and also its dump. */
put('tipheap', ({ A, R }) => {
  A(cyl(8.6, 2.4, 18, 4.0), '#8a7a62', { t: [0, 0.6, 0] }, 1);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      q = Math.sqrt(i / 46) * 7.6,
      y = 2.9 - q * 0.32,
      t = { t: [Math.sin(a) * q, y, Math.cos(a) * q], r: [R.range(-0.6, 0.6), R() * 6, R.range(-0.6, 0.6)] };
    const k = i % 7;
    if (k === 0) A(B(0.9, 1.9, 0.9, 0.08), C.white, t);
    else if (k === 1) A(cyl(0.45, 0.3, 11), '#26252a', t);
    else if (k === 2) A(B(1.4, 0.8, 0.8, 0.1), ['#c7352a', '#3f7f8a', '#d9a21b'][i % 3], t);
    else if (k === 3) A(B(1.7, 0.7, 0.9, 0.2), '#7d6a86', t);
    else if (k === 4) A(cyl(0.4, 1.1, 9), C.bottle, t);
    else if (k === 5) A(B(0.9, 0.7, 0.8, 0.06), C.zinc, t, 0.4, 0.5);
    else A(sphere(0.7, 7, 5), C.ink, t);
  }
  A(B(5.4, 2.0, 0.2), C.bottle, { t: [0, 3.0, 8.8] });
  letters(A, 'THE TIP', 0.9, C.white, [0, 3.0, 8.94], 0.05);
  for (const s of [1, -1]) A(cyl(0.12, 3.4, 6), C.white, { t: [s * 2.4, 1.6, 8.7] });
});
/** House in an apple, on the island that the map forgot. */
put('bigapple', ({ A, G }) => {
  const m = rev(
    [
      [0.8, 0.3],
      [2.6, 0],
      [4.9, 1.6],
      [5.7, 4.4],
      [5.2, 7.4],
      [3.4, 9.0],
      [1.4, 8.8],
      [0.4, 8.0],
      [0, 7.8],
    ],
    28,
    70,
  );
  A(m, '#bf2f2c', null, 0.28);
  A(
    tube(
      spline(
        [
          [0, 7.8, 0],
          [0.2, 9.6, 0],
          [0.9, 11.0, 0.3],
        ],
        7,
      ),
      0.26,
      7,
    ),
    C.dark,
  );
  A(
    loft(
      [
        [0, 0, 0.1, 0.06],
        [1.6, 0.3, 1.1, 0.12],
        [3.4, 0.2, 0.9, 0.1],
        [4.4, -0.3, 0.05, 0.05],
      ],
      8,
    ),
    C.leaf,
    { t: [0.6, 10.2, 0.3], r: [0, 1.1, 0] },
  );
  A(
    extrude(
      [
        [-1, 0],
        [1, 0],
        [1, 2.0],
        [0.7, 2.7],
        [0, 3.0],
        [-0.7, 2.7],
        [-1, 2.0],
      ],
      0,
      0.4,
    ),
    C.cream,
    { t: [0, 0.3, 5.2] },
  );
  A(
    extrude(
      [
        [-0.7, 0],
        [0.7, 0],
        [0.7, 1.8],
        [0.4, 2.3],
        [0, 2.5],
        [-0.4, 2.3],
        [-0.7, 1.8],
      ],
      0.4,
      0.5,
    ),
    C.bottle,
    { t: [0, 0.3, 5.2] },
  );
  for (const [a, y] of [
    [0.8, 3.6],
    [-0.8, 3.6],
    [0.55, 6.2],
    [-0.55, 6.2],
    [2.4, 4],
    [-2.4, 4],
  ]) {
    const r = y > 5 ? 5.45 : 5.62;
    A(cyl(0.95, 0.3, 14, 0.95, 'z'), C.white, { t: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] });
    G(cyl(0.72, 0.36, 12, 0.72, 'z'), '#ffe2a6', { t: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] });
  }
  // the worm is the landlord
  A(
    tube(
      spline(
        [
          [4.8, 6.2, 2.0],
          [6.2, 6.6, 2.8],
          [7.0, 7.8, 3.0],
          [7.2, 8.8, 3.6],
        ],
        8,
      ),
      0.46,
      9,
    ),
    '#a9c95a',
    null,
    0.6,
  );
  A(sphere(0.62, 10, 7), '#a9c95a', { t: [7.25, 9.1, 3.9] }, 0.6);
  for (const s of [1, -1]) A(bulb(0.14), C.ink, { t: [7.25 + s * 0.28, 9.35, 4.4] });
  A(cyl(0.46, 0.6, 12, 0.46), C.ink, { t: [7.2, 9.9, 3.8], r: [-0.1, 0, 0] });
  A(cyl(0.74, 0.08, 14), C.ink, { t: [7.22, 9.62, 3.82], r: [-0.1, 0, 0] });
});
/** Opal in a shell of brown stone, cut open. */
put('bigopal', ({ A, G, R }) => {
  A(cyl(3.6, 0.7, 12, 3.2), '#b9b2a2', { t: [0, 0.35, 0] });
  A(sphere(3.0, 16, 11), '#8a5f40', { t: [0, 3.4, -0.4], s: [1.15, 0.95, 0.8] }, 1);
  const cols = ['#3fa7a5', '#2f6fae', '#59c08a', '#d9537c', '#7fe0c8', '#6d4a86', '#e8a62c', '#3f8fd0'];
  for (let i = 0; i < 70; i++) {
    const a = i * 2.4,
      q = Math.sqrt((i + 0.5) / 70),
      s = 0.52;
    G(cyl(s, 0.2, 6, s * 0.8, 'z'), cols[Math.floor(R() * 8)], {
      t: [Math.cos(a) * q * 2.8, 3.4 + Math.sin(a) * q * 2.2, 1.6 + (1 - q * q) * 0.7],
      r: [Math.sin(a) * q * -0.4, Math.cos(a) * q * 0.4, i],
    });
  }
});
/** Oyster with a pearl as big as a car. */
put('bigpearl', ({ A, G }) => {
  A(cyl(4.6, 0.6, 20, 4.4), '#b9b2a2', { t: [0, 0.3, 0] });
  const shell = (r, t) => {
    const m = new Mesh(),
      N = 20;
    const c = m.vert([0, 0, -3.6], [0, 1, 0]),
      e = Array.from({ length: N + 1 }, (_, i) => {
        const a = lerp(-1.25, 1.25, i / N),
          q = 7.0 * (1 + 0.05 * Math.sin(i * 2.1));
        return m.vert([Math.sin(a) * q * 0.72, 0.9 + (i % 2) * 0.28, -3.6 + Math.cos(a) * q], [0, 1, 0]);
      });
    for (let i = 0; i < N; i++) {
      m.tri(c, e[i], e[i + 1]);
      m.tri(c, e[i + 1], e[i]);
    }
    A(m.smooth(20), '#8d8a86', { t, r }, 0.7);
    A(
      sphere(3.4, 16, 5, HP, PI),
      '#f2e4e6',
      {
        t: [t[0], t[1] + (r[0] ? 0.4 : 0.9), t[2]],
        r: [r[0] ? PI + r[0] : 0, 0, 0].map((q, i) => (i === 2 ? HP : q)),
        s: [0.18, 1, 1],
      },
      0.15,
    );
  };
  shell([0, 0, 0], [0, 0.6, 0]);
  shell([-1.0, 0, 0], [0, 1.0, -2.2]);
  A(sphere(1.5, 20, 14), '#f7f1ee', { t: [0, 2.9, 0.2] }, 0.08, 0.1);
});
/** Damper: bread from the ashes, on three stones. */
put('bigdamper', ({ A, G }) => {
  ring(3, 2.0, (a, x, z) => A(sphere(1.2, 9, 6), C.grey, { t: [x, 0.6, z], s: [1, 0.8, 1] }, 1), 0.4);
  A(
    rev(
      [
        [2.4, 1.3],
        [3.2, 1.8],
        [3.4, 2.6],
        [2.6, 3.7],
        [1.2, 4.2],
        [0, 4.3],
      ],
      22,
      60,
    ),
    '#c08a4c',
    null,
    0.95,
  );
  for (const a of [0, HP]) A(B(4.6, 0.4, 0.34, 0.1), '#e9cf9c', { t: [0, 4.1, 0], r: [0, a + 0.3, 0], s: [1, 1, 1] });
  A(B(1.3, 0.7, 1.0, 0.1), '#f6dc7a', { t: [0.7, 4.6, 0.6], r: [0.1, 0.3, 0.1] }, 0.3);
  for (let i = 0; i < 6; i++)
    G(cyl(0.34, 1.2, 6, 0.02), i % 2 ? '#ff9d3c' : '#ffd257', { t: [Math.sin(i * 1.05) * 1.1, 0.7, Math.cos(i * 1.05) * 1.1] });
});
/** Pineapple ring in batter: the fritter that gave the cove its name. */
put('bigfritter', ({ A }) => {
  A(B(5, 0.8, 2.4, 0.1), '#b9b2a2', { t: [0, 0.4, 0] });
  A(
    tube(
      circle(0, 0, 2.5, 26).map(([x, y]) => [x, y + 4.4, 0]),
      1.25,
      12,
      true,
    ),
    '#d9993c',
    null,
    0.7,
  );
  for (let i = 0; i < 20; i++) {
    const a = i * 1.9;
    A(
      sphere(0.36, 6, 4),
      i % 2 ? '#b87428' : '#e8b45c',
      {
        t: [Math.cos(a) * (2.5 + Math.sin(i) * 0.9), 4.4 + Math.sin(a) * (2.5 + Math.sin(i) * 0.9), ((i % 3) - 1) * 1.05],
        s: [1, 1, 0.5],
      },
      0.6,
    );
  }
  A(cyl(1.35, 0.1, 18, 1.35, 'z'), C.yellow, { t: [0, 4.4, 0], s: [0.001, 0.001, 0.001] });
});
/** Iced lolly the height of a surf club, starting to melt. */
put('bigicy', ({ A }) => {
  A(cyl(2.6, 0.5, 16, 2.4), '#b9b2a2', { t: [0, 0.25, 0] });
  A(B(1.0, 3.6, 0.5, 0.2), C.pale, { t: [0, 2.0, 0] });
  const o = [
    [-2.0, 3.6],
    [2.0, 3.6],
    [2.05, 9],
    [1.7, 10.4],
    [0.9, 11.2],
    [-0.9, 11.2],
    [-1.7, 10.4],
    [-2.05, 9],
  ];
  A(extrude(o, -0.8, 0.8, [], 40), '#8fd36a', null, 0.25);
  for (const [y0, y1, c] of [
    [3.58, 6.2, '#e8486a'],
    [6.2, 8.6, '#f3c931'],
  ])
    A(B(4.16, y1 - y0, 1.66, 0.1), c, { t: [0, (y0 + y1) / 2, 0] }, 0.25);
  for (const x of [-0.9, 0.9]) A(B(0.34, 6.4, 0.1), '#f7f4ec', { t: [x, 7.2, 0.84] }, 0.3);
  for (const [x, l] of [
    [-1.5, 0.9],
    [-0.4, 0.5],
    [1.2, 1.2],
  ])
    A(cyl(0.05, l, 7, 0.22), '#e8486a', { t: [x, 3.6 - l / 2, 0.4] }, 0.2);
});
/** Street organ of a city that runs on coffee: one tram, retired. 14 m along x. */
put('tram', ({ A, G, K }) => {
  A(B(14.6, 0.3, 3.2), '#5b5a58', { t: [0, 0.1, 0] });
  for (const z of [0.7, -0.7]) A(B(16, 0.14, 0.12), C.steel, { t: [0, 0.3, z] }, 0.3, 0.8);
  A(B(13.4, 1.3, 2.5, 0.2), C.bottle, { t: [0, 1.4, 0] }, 0.45);
  A(B(13.2, 1.1, 2.4, 0.1), C.cream, { t: [0, 2.6, 0] }, 0.5);
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) G(B(1.1, 0.86, 0.06), '#ffe2a6', { t: [-5.4 + i * 1.35, 2.62, s * 1.22] });
  A(B(13.6, 0.3, 2.6, 0.12), C.bottle, { t: [0, 3.3, 0] }, 0.45);
  A(B(8, 0.3, 1.4, 0.1), C.cream, { t: [0, 3.55, 0] });
  for (const s of [1, -1]) G(cyl(0.2, 0.1, 10, 0.2, 'x'), '#fff4d8', { t: [s * 6.75, 1.6, 0] });
  A(
    tube(
      [
        [1.5, 3.7, 0],
        [3.4, 5.4, 0],
      ],
      0.04,
      4,
    ),
    C.iron,
  );
  A(B(4, 0.6, 0.1), C.white, { t: [0, 3.9, 1.0] });
  letters(A, 'FLAT WHITE', 0.42, C.bottle, [0, 3.9, 1.07], 0.03);
});

// ---- on the edge of the map -----------------------------------------------------------------------------------------
/** Lookout with a rail and a coin telescope. Looks at -z. */
put('lookout', ({ A }) => {
  A(B(7, 0.3, 5), C.wood, { t: [0, 0.4, 0] });
  for (const [x, z] of [
    [-3.3, -2.3],
    [0, -2.3],
    [3.3, -2.3],
    [-3.3, 0],
    [3.3, 0],
  ])
    A(B(0.14, 1.5, 0.14), C.dark, { t: [x, 0.9, z] });
  for (const y of [1.1, 1.5])
    A(
      tube(
        [
          [-3.3, y, 0.6],
          [-3.3, y, -2.3],
          [3.3, y, -2.3],
          [3.3, y, 0.6],
        ],
        0.05,
        4,
      ),
      C.pale,
    );
  A(cyl(0.12, 1.3, 7), C.bottle, { t: [1.4, 1.1, -1.7] });
  A(cyl(0.16, 0.7, 9, 0.12, 'z'), C.bottle, { t: [1.4, 1.85, -1.8], r: [0.1, 0, 0] });
  A(B(1.6, 0.9, 0.08), C.brick, { t: [-1.4, 1.3, -1.9], r: [0.5, 0, 0] });
  A(B(1.4, 0.7, 0.04), C.cream, { t: [-1.4, 1.36, -1.86], r: [0.5, 0, 0] });
  for (let i = 0; i < 2; i++) A(B(2, 0.16, 0.5), C.wood, { t: [0, 0.1 + i * 0.14, 3.1 - i * 0.4] });
});
/** Posts and wire, 12 m. */
put('dogfence', ({ A }) => {
  for (const x of [-6, -3, 0, 3]) A(cyl(0.06, 1.9, 5, 0.05), C.wood, { t: [x, 0.95, 0] });
  for (const y of [0.3, 0.7, 1.1, 1.5, 1.8])
    A(
      tube(
        [
          [-6, y, 0],
          [6, y, 0],
        ],
        0.012,
        3,
      ),
      C.zinc,
    );
  for (let i = 0; i < 11; i++) A(B(0.012, 1.5, 0.012), C.zinc, { t: [-5.5 + i * 1.1, 0.95, 0] });
});
/** Outhouse on wheels, ready to race. */
put(
  'racedunny',
  ({ A, T }) => {
    T(B(1.5, 2.4, 1.6), '#ffffff', { t: [0, 1.8, 0] });
    for (let i = 0; i < 4; i++) A(B(0.04, 2.4, 1.64), C.dark, { t: [-0.5 + i * 0.34, 1.8, 0] });
    A(iron(1.9, 2.1, 6, 0.06), C.zinc, { t: [0, 3.12, 0], r: [0.12, 0, 0] }, 0.5, 0.3);
    A(B(0.9, 2.0, 0.06), C.white, { t: [0, 1.7, 0.83] });
    A(cyl(0.18, 0.04, 10, 0.18, 'z'), C.yellow, { t: [0, 2.3, 0.87] });
    for (const s of [1, -1])
      for (const z of [0.7, -0.7]) A(cyl(0.38, 0.12, 12, 0.38, 'x'), '#26252a', { t: [s * 0.86, 0.38, z] });
    for (const s of [1, -1]) A(post([s * 0.5, 0.7, 0.8], [s * 0.5, 0.9, 2.6], 0.05), C.pale);
    person(A, [0, 0.9, 0.2], 0, 'up');
  },
  {},
);
/** Shed where the sheep get their haircut, and where cars get forgotten. `door` 9.6 */
put('shearshed', ({ A, G }) => {
  for (const x of [-4.4, 0, 4.4]) for (const z of [-3.6, 3.4]) A(cyl(0.2, 1.0, 6), C.dark, { t: [x, 0.4, z] });
  for (const s of [1, -1])
    A(iron(7.6, 3.6, 13, 0.08), s > 0 ? '#93715c' : C.zinc, { t: [s * 4.8, 2.6, -0.2], r: [0, HP, HP] }, 0.5, 0.3);
  A(iron(9.6, 3.6, 16, 0.08), C.zinc, { t: [0, 2.6, -4.0], r: [HP, 0, 0] }, 0.5, 0.3);
  for (const s of [1, -1]) A(iron(2.4, 3.6, 5, 0.08), '#93715c', { t: [s * 3.6, 2.6, 3.6], r: [HP, 0, 0] }, 0.5, 0.3);
  ironRoof(A, 9.8, 7.8, 4.4, 1.9, '#a9563a', [0, 0, -0.2], 0.6, 16);
  A(B(4.6, 0.2, 7), C.wood, { t: [0, 0.1, 0] });
  A(B(4.8, 0.7, 0.1), C.cream, { t: [0, 4.1, 3.7] });
  letters(A, 'WOOL', 0.44, C.ink, [0, 4.1, 3.77], 0.03);
  A(B(1.2, 1.0, 1.2, 0.12), '#e9e2cf', { t: [3.4, 0.7, 4.8] });
  G(bulb(0.14), C.lamp, { t: [0, 3.6, 4.1] });
});
put('boatshed', ({ A, G }) => {
  gable(A, 7, 3.2, 8, 1.8, '#6f9fb5', '#a9563a', [0, 0.3, -0.4], 0.5);
  A(B(4.4, 2.9, 0.1), '#2a2a2e', { t: [0, 1.75, 3.62] });
  for (const s of [1, -1]) A(B(2.2, 2.9, 0.12), C.white, { t: [s * 3.2, 1.75, 4.0], r: [0, s * 0.9, 0] });
  A(B(7.4, 0.3, 9), C.wood, { t: [0, 0.15, 0] });
  A(
    tube(
      circle(0, 0, 0.5, 14).map(([x, y]) => [x, y + 4.1, 3.7]),
      0.13,
      7,
      true,
    ),
    C.orange,
  );
  for (const s of [1, -1]) A(post([s * 3.0, 0.3, 4.4], [s * 3.3, 3.4, 3.8], 0.05), C.pale);
  G(bulb(0.14), C.lamp, { t: [0, 3.45, 3.9] });
});
/** House under a hill for people who dig. `door` 8.8 */
put('minehut', ({ A, G, R }) => {
  A(
    rev(
      [
        [6.4, 0],
        [5.8, 1.8],
        [4.0, 4.2],
        [1.6, 5.4],
        [0, 5.6],
      ],
      18,
      60,
    ),
    '#c08a5e',
    { t: [0, 0, -2.2], s: [1.1, 1, 0.9] },
    1,
  );
  A(B(6.2, 3.6, 0.6), C.cream, { t: [0, 1.8, 2.7] });
  A(B(4.0, 2.8, 0.2), '#2a2a2e', { t: [0, 1.4, 3.0] });
  ironRoof(A, 7.4, 2.4, 3.5, 0.6, C.zinc, [0, 0, 3.2], 0.3, 12);
  for (const s of [1, -1]) A(cyl(0.12, 3.4, 6), C.dark, { t: [s * 3.3, 1.7, 4.4] });
  A(cyl(0.34, 1.6, 9), C.zinc, { t: [1.6, 5.8, -2] }, 0.5, 0.4);
  A(cyl(3.0, 2.2, 14, 0.3), '#e8dcc4', { t: [7.4, 1.0, 1.6] }, 1);
  A(cyl(2.2, 1.6, 12, 0.3), '#d9b894', { t: [-7.2, 0.7, 2.8] }, 1);
  G(bulb(0.14), C.lamp, { t: [0, 3.1, 4.2] });
});
put('tarp', ({ A }) => {
  // a car under canvas: only the shape can be guessed
  A(
    loft(
      [
        [-2.5, 0.5, 0.85, 0.5],
        [-2.2, 0.62, 1.02, 0.62],
        [-1.0, 0.7, 1.08, 0.72],
        [-0.6, 0.78, 1.06, 0.98],
        [0.6, 0.78, 1.04, 0.98],
        [1.2, 0.66, 1.06, 0.68],
        [2.2, 0.56, 1.0, 0.56],
        [2.5, 0.46, 0.8, 0.46],
      ],
      14,
      35,
    ),
    '#6f7d5c',
    null,
    1,
  );
  A(
    tube(
      [
        [-1.12, 0.35, -1.2],
        [0, 1.72, -0.1],
        [1.12, 0.35, 1.2],
      ],
      0.03,
      4,
    ),
    C.pale,
  );
  A(
    tube(
      [
        [1.12, 0.35, -1.2],
        [0, 1.74, 0.1],
        [-1.12, 0.35, 1.2],
      ],
      0.03,
      4,
    ),
    C.pale,
  );
});

// ---- cable car up the pavlova ---------------------------------------------------------------------------------------
put('gstation', ({ A, G }) => {
  A(B(9, 0.5, 13), '#b9b2a2', { t: [0, 0.25, -1.2] });
  gable(A, 9.6, 5.4, 12, 2.4, C.white, C.galah, [0, 0.3, -1.6], 0.8);
  A(B(6.4, 4.4, 0.2), '#2a2a2e', { t: [0, 3.2, 4.42] });
  for (const s of [1, -1]) A(B(0.5, 5.8, 0.6), C.sauce, { t: [s * 3.4, 3.0, 4.6] });
  A(B(5.8, 1.0, 0.16), C.sauce, { t: [0, 6.2, 4.6] });
  letters(G, 'THE WHISK', 0.66, '#fff3d0', [0, 6.2, 4.72], 0.05);
  A(cyl(1.9, 0.3, 20), C.steel, { t: [0, 5.2, 3.4] }, 0.3, 0.7);
  for (const s of [1, -1]) for (const z of [-5, -1.6, 1.8]) G(B(0.1, 1.2, 1.4), '#ffe2a6', { t: [s * 4.82, 3.2, z] });
});
put('pylon', ({ A }) => {
  // a whisk, upside down
  A(cyl(1.5, 0.8, 12, 1.2), '#b9b2a2', { t: [0, 0.3, 0] });
  A(cyl(0.5, 15.6, 10, 0.34), C.white, { t: [0, 8.2, 0] }, 0.5, 0.2);
  A(B(6.8, 0.5, 0.6, 0.1), C.sauce, { t: [0, 16.4, 0] });
  for (const s of [1, -1]) {
    A(cyl(0.3, 0.5, 10, 0.3, 'x'), C.iron, { t: [s * 2.9, 16.8, 0.6] });
    A(cyl(0.3, 0.5, 10, 0.3, 'x'), C.iron, { t: [s * 2.9, 16.8, -0.6] });
  }
});
put('cabin', ({ A, G }) => {
  // an egg on a hook; origin on the rope
  A(
    tube(
      [
        [0, 0.1, 0],
        [0.2, -0.8, 0],
        [0, -1.3, 0],
      ],
      0.07,
      5,
    ),
    C.steel,
  );
  A(
    rev(
      [
        [0, -3.7],
        [0.9, -3.5],
        [1.35, -2.8],
        [1.25, -2.0],
        [0.8, -1.45],
        [0, -1.25],
      ],
      16,
      70,
    ),
    C.cream,
    null,
    0.35,
  );
  A(
    rev(
      [
        [1.38, -2.95],
        [1.37, -2.3],
      ],
      16,
    ),
    '#2a3a44',
    null,
    0.12,
  );
  G(bulb(0.1), '#ffe2a6', { t: [0, -1.18, 0.1] });
});
