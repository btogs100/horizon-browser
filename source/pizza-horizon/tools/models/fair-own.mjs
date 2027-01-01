// What makes the Timber County Fair the Timber County Fair: the brick-oven stage, a wooden coaster, a corn dog of 46 meters, livestock,
// pumpkins nobody can lift, tractors, pies and quilts.
import {
  put,
  B,
  C,
  HP,
  PI,
  TAU,
  Mesh,
  cyl,
  sphere,
  tube,
  extrude,
  xf,
  lerp,
  circle,
  spline,
  post,
  ring,
  rev,
  bulb,
  lights,
  sheet,
  iron,
  ironRoof,
  truss,
  awning,
  gable,
  parasol,
  letters,
  person,
  sub,
  wheel,
} from './shapes.mjs';
import { ringPath, hoop, stageWings, band, spots, marketStall, foodTruck } from './fair-common.mjs';
import { LOOK } from './fair-look.mjs';
const { FUN } = LOOK,
  QUILT = [C.red, C.cream, C.navy, C.gold, C.aqua, C.orange, C.plum];

/** A whole pizza lying flat: radius r, underside at y = 0. */
const pizza = (A, r, n = 22, t = null, seed = 1) => {
  const at = (q) => (t ? { ...q, t: [q.t[0] + t[0], q.t[1] + t[1], q.t[2] + t[2]] } : q);
  A(cyl(r * 0.97, r * 0.06, n), C.batter, at({ t: [0, r * 0.03, 0] }));
  A(tube(ringPath(r * 0.95, 0, n), r * 0.075, 6, true), C.crust, at({ t: [0, r * 0.07, 0] }));
  A(cyl(r * 0.9, r * 0.03, n), C.cheese, at({ t: [0, r * 0.075, 0] }), 0.5);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + seed,
      q = r * (0.2 + ((i * 7) % 9) * 0.065);
    A(cyl(r * 0.13, r * 0.03, 9), C.sauce, at({ t: [Math.sin(a) * q, r * 0.1, Math.cos(a) * q] }), 0.45);
  }
  for (let i = 0; i < 6; i++)
    A(
      B(r * 0.12, r * 0.02, r * 0.05),
      i % 2 ? C.leaf : '#3c3a34',
      at({ t: [Math.sin(i * 1.9 + seed) * r * 0.6, r * 0.1, Math.cos(i * 1.9 + seed) * r * 0.6], r: [0, i, 0] }),
    );
};
/** A pie with a lattice lid. */
const pie = (A, t, r = 0.18, k = 0) => {
  A(
    rev(
      [
        [r * 0.72, 0],
        [r, r * 0.42],
        [r * 1.06, r * 0.46],
        [r * 0.9, r * 0.5],
        [0, r * 0.52],
      ],
      12,
    ),
    C.steel,
    { t },
    0.35,
    0.6,
  );
  A(cyl(r * 0.92, r * 0.1, 12), ['#8a2f1f', '#c98a2f', '#4a2f5a', C.batter][k % 4], { t: [t[0], t[1] + r * 0.52, t[2]] }, 0.5);
  for (let i = -1; i <= 1; i++)
    for (const q of [0, HP])
      A(B(r * 1.7, r * 0.05, r * 0.14), C.batter, {
        t: [t[0] + (q ? i * r * 0.5 : 0), t[1] + r * 0.6, t[2] + (q ? 0 : i * r * 0.5)],
        r: [0, q, 0],
      });
};
const pumpkin = (A, r, t, col = C.orange, squash = 0.74) => {
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    A(
      sphere(r * 0.62, 7, 6),
      i % 2 ? col : '#c9652a',
      {
        t: [t[0] + Math.sin(a) * r * 0.42, t[1] + r * squash * 0.96, t[2] + Math.cos(a) * r * 0.42],
        s: [0.9, squash * 1.55, 0.9],
      },
      0.7,
    );
  }
  A(cyl(r * 0.1, r * 0.34, 6, r * 0.07), C.bottle, { t: [t[0], t[1] + r * squash * 1.98, t[2]], r: [0.2, 0, 0.15] });
};

// ---- animals --------------------------------------------------------------------------------------------------------
/** Four legs: x = half the distance between them, z = [front, back]; run > 0 stretches them into a gallop. */
const legs = (A, col, hoof, x, z, h, r, run = 0) => {
  z.forEach((q, i) => {
    for (const s of [1, -1]) {
      const f = run * (i ? -1 : 1) * (s > 0 ? 1 : 0.35);
      A(
        tube(
          [
            [s * x, h * 1.1, q],
            [s * x, h * 0.52, q + f * 0.5 + (i ? -0.04 : 0.02)],
            [s * x, h * 0.1 + Math.abs(f) * 0.3, q + f * 1.15],
          ],
          [r * 1.5, r, r * 0.72],
          6,
        ),
        col,
      );
      A(cyl(r * 0.95, h * 0.12, 6, r * 0.8), hoof, { t: [s * x, h * 0.06 + Math.abs(f) * 0.28, q + f * 1.18 + 0.02] });
    }
  });
};
const horse = (A, col, mane, run = 0) => {
  A(sphere(0.34, 11, 8), col, { t: [0, 1.22, 0], s: [0.88, 1, 2.1] });
  legs(A, col, C.ink, 0.17, [0.5, -0.52], 1.02, 0.07, run);
  A(
    tube(
      [
        [0, 1.32, 0.5],
        [0, 1.68, 0.84],
        [0, 1.86, 1.0],
      ],
      [0.24, 0.17, 0.13],
      8,
    ),
    col,
  );
  A(sphere(0.14, 8, 6), col, { t: [0, 1.88, 1.16], s: [0.85, 0.9, 1.9], r: [0.5, 0, 0] });
  for (const s of [1, -1]) {
    A(cyl(0.04, 0.14, 4, 0.01), col, { t: [s * 0.07, 2.06, 0.98] });
    A(sphere(0.02, 5, 3), C.ink, { t: [s * 0.11, 1.93, 1.14] });
  }
  for (let i = 0; i < 6; i++) A(B(0.05, 0.2, 0.12), mane, { t: [0, 1.5 + i * 0.1, 0.5 + i * 0.085], r: [0.7, 0, 0] });
  A(
    tube(
      [
        [0, 1.4, -0.68],
        [0, 1.2, -0.9 - run * 0.25],
        [0, 0.72 + run * 0.4, -0.94 - run * 0.5],
      ],
      [0.05, 0.08, 0.03],
      5,
    ),
    mane,
  );
};
const cow = (A, col, spot, o = {}) => {
  A(B(0.72, 0.8, 1.7, 0.22), col, { t: [0, 1.1, 0] });
  if (spot)
    for (const [x, y, z, s] of [
      [0.36, 1.2, 0.35, 0.28],
      [0.36, 1.0, -0.45, 0.32],
      [-0.36, 1.15, -0.1, 0.34],
      [-0.36, 1.25, 0.55, 0.2],
      [0, 1.5, -0.2, 0.3],
    ])
      A(sphere(s, 8, 5), spot, { t: [x, y, z], s: y > 1.4 ? [1, 0.16, 1.2] : [0.1, 0.9, 1.1] });
  legs(A, col, C.ink, 0.25, [0.62, -0.66], 0.78, 0.08);
  A(B(0.36, 0.4, 0.54, 0.1), col, { t: [0, 1.42, 1.14], r: [0.25, 0, 0] });
  A(B(0.34, 0.24, 0.2, 0.08), o.nose || C.galah, { t: [0, 1.28, 1.42] });
  for (const s of [1, -1]) {
    A(sphere(0.1, 6, 4), col, { t: [s * 0.27, 1.54, 1.0], s: [1.4, 0.6, 0.6] });
    A(
      tube(
        [
          [s * 0.12, 1.62, 1.02],
          [s * 0.26, 1.74, 1.02],
          [s * 0.26, 1.86, 1.06],
        ],
        [0.035, 0.03, 0.01],
        4,
      ),
      C.cream,
    );
    A(sphere(0.03, 5, 3), C.ink, { t: [s * 0.17, 1.48, 1.3] });
  }
  A(sphere(0.16, 7, 5), o.nose || C.galah, { t: [0, 0.7, -0.4], s: [1, 0.8, 1.1] });
  A(
    tube(
      [
        [0, 1.45, -0.86],
        [0.05, 1.0, -0.96],
        [0, 0.62, -0.92],
      ],
      [0.03, 0.02, 0.05],
      4,
    ),
    col,
  );
};
put('horse', ({ A }) => horse(A, '#8a5232', '#2f221a'));
put('horse2', ({ A }) => horse(A, '#d8c4a0', '#f4ead6'));
put('cow', ({ A }) => cow(A, C.white, C.ink));
put('cow2', ({ A }) => cow(A, '#a4512e', null, { nose: C.cream }));
put('pig', ({ A }) => {
  A(sphere(0.36, 11, 8), '#e2a394', { t: [0, 0.56, 0], s: [0.9, 0.92, 1.65] });
  legs(A, '#e2a394', '#8a5a50', 0.18, [0.32, -0.34], 0.36, 0.06);
  A(sphere(0.25, 9, 7), '#e2a394', { t: [0, 0.66, 0.6] });
  A(cyl(0.1, 0.12, 9, 0.09, 'z'), '#cf8878', { t: [0, 0.62, 0.86] });
  for (const s of [1, -1]) {
    A(
      sheet([
        [s * 0.08, 0.86, 0.6],
        [s * 0.24, 0.84, 0.62],
        [s * 0.2, 0.68, 0.76],
      ]),
      '#cf8878',
    );
    A(sphere(0.025, 5, 3), C.ink, { t: [s * 0.12, 0.74, 0.8] });
  }
  A(
    tube(
      [
        [0, 0.66, -0.56],
        [0.06, 0.74, -0.64],
        [-0.02, 0.78, -0.66],
      ],
      0.02,
      4,
    ),
    '#cf8878',
  );
});
put('sheep', ({ A, R }) => {
  for (let i = 0; i < 13; i++)
    A(
      sphere(0.24, 6, 4),
      i % 3 ? '#efe9da' : '#e2dac6',
      { t: [(R() - 0.5) * 0.34, 0.74 + (R() - 0.4) * 0.28, -0.44 + (i / 12) * 0.9] },
      1,
    );
  legs(A, '#3a332e', C.ink, 0.15, [0.3, -0.32], 0.5, 0.045);
  A(sphere(0.15, 8, 6), '#3a332e', { t: [0, 0.94, 0.68], s: [0.8, 0.9, 1.4], r: [0.4, 0, 0] });
  for (const s of [1, -1]) A(sphere(0.07, 5, 3), '#3a332e', { t: [s * 0.17, 0.98, 0.58], s: [1.5, 0.5, 0.6] });
});
put('goat', ({ A }) => {
  A(sphere(0.25, 10, 7), '#cdb594', { t: [0, 0.78, 0], s: [0.85, 1, 1.75] });
  legs(A, '#8a6a4a', C.ink, 0.13, [0.28, -0.3], 0.6, 0.045);
  A(
    tube(
      [
        [0, 0.9, 0.34],
        [0, 1.16, 0.5],
      ],
      [0.13, 0.09],
      7,
    ),
    '#cdb594',
  );
  A(sphere(0.11, 8, 6), '#cdb594', { t: [0, 1.22, 0.6], s: [0.85, 0.9, 1.6], r: [0.5, 0, 0] });
  for (const s of [1, -1]) {
    A(
      tube(
        [
          [s * 0.05, 1.32, 0.5],
          [s * 0.1, 1.5, 0.4],
          [s * 0.12, 1.52, 0.28],
        ],
        [0.03, 0.025, 0.01],
        5,
      ),
      '#6b5a48',
    );
    A(sphere(0.06, 5, 3), '#8a6a4a', { t: [s * 0.13, 1.22, 0.5], s: [1.4, 0.5, 0.7] });
  }
  A(cyl(0.03, 0.14, 4, 0.005), '#8a6a4a', { t: [0, 1.06, 0.72], r: [PI, 0, 0] });
});
put('hen', ({ A }) => {
  A(sphere(0.16, 8, 6), C.white, { t: [0, 0.3, 0], s: [0.85, 0.95, 1.3] });
  A(sphere(0.085, 7, 5), C.white, { t: [0, 0.5, 0.15] });
  A(cyl(0.03, 0.09, 4, 0.005, 'z'), C.gold, { t: [0, 0.49, 0.26] });
  A(B(0.02, 0.08, 0.1), C.red, { t: [0, 0.59, 0.15] });
  A(
    sheet([
      [0, 0.34, -0.14],
      [0.03, 0.6, -0.3],
      [0, 0.5, -0.36],
      [-0.03, 0.3, -0.24],
    ]),
    C.white,
  );
  for (const s of [1, -1]) A(post([s * 0.05, 0.18, 0], [s * 0.05, 0, 0.02], 0.012, 3), C.gold);
});
/** Barrel racers: two moments of a gallop, shown in turn. */
[0.34, -0.3].forEach((run, i) =>
  put('rider' + (i + 1), ({ A, T }) => {
    horse(A, '#8a5232', '#2f221a', run);
    A(B(0.5, 0.06, 0.6, 0.02), C.red, { t: [0, 1.55, 0] });
    person(A, [0, 1.6, -0.05], 0, i ? 'sit' : 'up', { shirt: C.cream });
    T(cyl(0.3, 0.03, 12), '#ffffff', { t: [0, 2.4, -0.05] });
    T(cyl(0.13, 0.14, 9, 0.11), '#ffffff', { t: [0, 2.47, -0.05] });
  }),
);

// ---- stages ---------------------------------------------------------------------------------------------------------
/** The main stage is an oven. The band is the topping. Front +z. */
put('ovenstage', (H) => {
  const { A, G, K, S, R } = H;
  A(B(38, 1.5, 15), C.navy, { t: [0, 0.75, 0] });
  A(B(38.3, 0.22, 15.3), C.pale, { t: [0, 1.55, 0] });
  lights(
    K,
    [
      [-19, 1.2, 7.72],
      [19, 1.2, 7.72],
    ],
    0.55,
    0.1,
    FUN,
  );
  // dome of bricks: courses that step in, every other brick a little darker
  const R0 = 15.2,
    R1 = 11.6,
    cy = 1.6,
    rows = 15;
  for (let j = 0; j < rows; j++) {
    const a0 = (j / rows) * PI,
      a1 = ((j + 1) / rows) * PI - 0.012;
    for (let k = 0; k < 3; k++) {
      const z0 = 3.6 - k * 3.1 - (j % 2) * 0.1,
        p = (a, r, z) => [-Math.cos(a) * r, cy + Math.sin(a) * r, z],
        c = ['#a4523a', '#b4603f', '#96482f', '#ac5a40'][Math.floor(R() * 4)],
        q = [p(a0, R1, z0), p(a1, R1, z0), p(a1, R0, z0), p(a0, R0, z0)];
      if (!k) A(sheet(q), c, null, 0.9);
      A(
        sheet([p(a0, R0, z0), p(a1, R0, z0), p(a1, R0 - k * 0.3 - 0.3, z0 - 3.05), p(a0, R0 - k * 0.3 - 0.3, z0 - 3.05)]),
        c,
        null,
        0.9,
      );
      A(sheet([p(a0, R1, z0), p(a1, R1, z0), p(a1, R1, z0 - 3.05), p(a0, R1, z0 - 3.05)]), '#5a2c20', null, 0.9);
    }
  }
  // keystones around the mouth
  for (let j = 0; j < 17; j++) {
    const a = ((j + 0.5) / 17) * PI;
    A(B(2.0, 1.7, 0.9, 0.12), j % 2 ? '#d8c6a4' : '#c4ae88', {
      t: [-Math.cos(a) * 12.4, cy + Math.sin(a) * 12.4, 3.9],
      r: [0, 0, HP - a + HP],
    });
  }
  const back = [];
  for (let i = 0; i <= 24; i++) back.push([-Math.cos((i / 24) * PI) * 11.6, cy + Math.sin((i / 24) * PI) * 11.6]);
  A(extrude(back, -5.9, -5.6), '#3a1f18');
  S(B(16.6, 5.4, 0.2), '#ffffff', { t: [0, 6.2, -5.3] });
  A(B(17.2, 6.0, 0.16), C.ink, { t: [0, 6.2, -5.42] });
  // the fire, left and right of the picture wall
  for (const s of [1, -1])
    for (let i = 0; i < 7; i++)
      G(cyl(0.7 - (i % 3) * 0.14, 2.4 + (i % 4) * 0.8, 6, 0.02), ['#c8540e', '#c98a18', '#b03a0a'][i % 3], {
        t: [s * (9.0 + (i % 4) * 0.55), cy + 1.3 + (i % 4) * 0.3, -4.8 + (i % 2) * 0.5],
      });
  for (let i = 0; i < 9; i++)
    A(cyl(0.3, 2.6, 7, 0.28, 'x'), C.dark, { t: [(i % 2 ? 1 : -1) * 9.8, cy + 0.3 + (i % 3) * 0.4, -4.6 + (i >> 2) * 0.5] });
  lights(
    K,
    Array.from({ length: 31 }, (_, i) => [-Math.cos((i / 30) * PI) * 13.9, cy + Math.sin((i / 30) * PI) * 13.9, 4.15]),
    0.72,
    0.13,
    FUN,
  );
  // chimney
  A(B(3.4, 5.4, 3.2), '#a4523a', { t: [0, 18.6, -2.4] });
  A(B(4.0, 0.7, 3.8, 0.1), '#d8c6a4', { t: [0, 21.4, -2.4] });
  A(B(15.2, 2.1, 0.5, 0.15), C.navy, { t: [0, 17.9, 4.2] });
  letters(G, 'THE BRICK OVEN', 1.26, '#ffcf6b', [0, 17.9, 4.5], 0.12);
  lights(
    K,
    [
      [-7.5, 18.9, 4.5],
      [7.5, 18.9, 4.5],
      [7.5, 16.9, 4.5],
      [-7.5, 16.9, 4.5],
    ],
    0.6,
    0.1,
    FUN,
    true,
  );
  // two peels lean against the oven, dinner included
  for (const s of [1, -1])
    sub(
      H,
      (h, a) => {
        a(B(0.5, 11, 0.3, 0.1), C.pale, { t: [0, 5.5, 0] });
        a(
          extrude(
            [
              [-2.5, 11],
              [2.5, 11],
              [2.8, 15],
              [2, 16.6],
              [0, 17.2],
              [-2, 16.6],
              [-2.8, 15],
            ],
            -0.15,
            0.15,
          ),
          C.pale,
        );
        sub(h, (_, b) => pizza(b, 2.2, 22, null, s), { t: [0, 14, 0.2], r: [HP, 0, 0] });
      },
      { t: [s * 15.6, 1.5, -2.2], r: [-0.1, 0, -s * 0.2] },
    );
  spots(H, -9, 9, 10, 11.9, 3.6, ['#ffd257', '#ff8a5a', '#bfe3ff']);
  stageWings(H, 18.2, { front: C.bottle });
  band(H);
  for (let i = 0; i < 5; i++) A(B(2, 0.3, 0.4), C.navy, { t: [-17.6, 0.15 + i * 0.3, 9.4 - i * 0.4] });
});
/** Second stage: a barn with the doors taken off, and everything that has strings. Front +z. */
put('barnstage', (H) => {
  const { A, G, K } = H;
  A(B(18, 1.1, 9), C.wood, { t: [0, 0.55, 0] });
  for (let i = 0; i < 9; i++) A(B(1.94, 0.06, 9), i % 2 ? C.pale : '#b8966a', { t: [-8 + i * 2, 1.13, 0] });
  lights(
    K,
    [
      [-9, 0.85, 4.6],
      [9, 0.85, 4.6],
    ],
    0.5,
    0.09,
    FUN,
  );
  const wall = C.red,
    z = -3.9;
  A(
    extrude(
      [
        [-8.4, 1],
        [8.4, 1],
        [8.4, 7.4],
        [6.2, 10.2],
        [0, 12.4],
        [-6.2, 10.2],
        [-8.4, 7.4],
      ],
      z - 0.2,
      z,
    ),
    wall,
  );
  for (const s of [1, -1]) {
    A(B(0.3, 6.4, 7.6), wall, { t: [s * 8.4, 4.3, -0.1] });
    for (let i = 0; i < 3; i++) A(post([s * 8.58, 1.2, -3.6 + i * 2.5], [s * 8.58, 7.2, -1.2 + i * 2.5], 0.12, 4), C.cream);
  }
  // the gable over the opening
  A(
    extrude(
      [
        [-8.4, 7.4],
        [8.4, 7.4],
        [6.2, 10.2],
        [0, 12.4],
        [-6.2, 10.2],
      ],
      3.6,
      3.9,
    ),
    wall,
  );
  for (const [a, b] of [
    [
      [-8.9, 7.0],
      [-6.3, 10.5],
    ],
    [
      [-6.3, 10.5],
      [0, 12.9],
    ],
    [
      [0, 12.9],
      [6.3, 10.5],
    ],
    [
      [6.3, 10.5],
      [8.9, 7.0],
    ],
  ]) {
    A(
      sheet([
        [a[0], a[1], -4.8],
        [b[0], b[1], -4.8],
        [b[0], b[1], 5.0],
        [a[0], a[1], 5.0],
      ]),
      '#4a4f52',
      null,
      0.5,
      0.3,
    );
    A(post([a[0], a[1], 4.0], [b[0], b[1], 4.0], 0.16, 4), C.cream);
    lights(
      K,
      [
        [a[0], a[1] - 0.2, 4.3],
        [b[0], b[1] - 0.2, 4.3],
      ],
      0.55,
      0.09,
      FUN,
    );
  }
  A(post([-8.4, 7.4, 4.0], [8.4, 7.4, 4.0], 0.16, 4), C.cream);
  A(B(9.2, 1.7, 0.3, 0.1), C.cream, { t: [0, 9.0, 4.15] });
  letters(A, 'THE HAYLOFT', 0.98, C.red, [0, 9.0, 4.34], 0.07);
  for (let i = 0; i < 9; i++)
    A(B(1.2, 0.5, 0.6, 0.05), i % 2 ? C.hay : '#cda94e', {
      t: [-7.2 + (i % 5) * 0.9, 1.4 + (i > 4 ? 0.52 : 0), -3.2 + (i % 2) * 0.1],
    });
  for (let i = 0; i < 6; i++)
    A(B(1.2, 0.5, 0.6, 0.05), i % 2 ? C.hay : '#cda94e', { t: [5 + (i % 3) * 1.25, 1.4 + (i > 2 ? 0.52 : 0), -3.1] });
  const y = 1.16;
  const play = (x, q, col, pose = 'play') => person(A, [x, y, q], 0, pose, { s: 1.1, shirt: col });
  play(-4.2, 1.6, C.blue);
  play(-1.4, 2.3, C.cream, 'wave');
  play(1.5, 1.7, C.orange);
  play(4.4, 0.8, C.bottle);
  // banjo, fiddle, guitar, and a bass that is taller than its player
  A(cyl(0.3, 0.1, 14, 0.3, 'z'), C.white, { t: [-4.1, y + 1.0, 1.86] });
  A(B(0.8, 0.06, 0.05), C.dark, { t: [-4.7, y + 1.24, 1.88], r: [0, 0, -0.4] });
  A(B(0.38, 0.46, 0.1, 0.05), '#a8642c', { t: [1.58, y + 1.0, 1.96], r: [0, 0, 0.5] }, 0.35);
  A(B(0.9, 0.07, 0.05), C.dark, { t: [0.95, y + 1.26, 1.98], r: [0, 0, -0.42] });
  A(sphere(0.5, 12, 8), '#8a4a22', { t: [4.5, y + 0.6, 1.4], s: [0.85, 1.15, 0.34] }, 0.35);
  A(sphere(0.36, 12, 8), '#8a4a22', { t: [4.5, y + 1.2, 1.4], s: [0.85, 1.1, 0.34] }, 0.35);
  A(B(0.07, 1.3, 0.07), C.dark, { t: [4.5, y + 2.0, 1.44] });
  for (const x of [-4.2, -1.4, 1.5]) A(cyl(0.022, 1.5, 5), C.iron, { t: [x, y + 0.75, 3.0] });
  for (const s of [1, -1]) for (let k = 0; k < 2; k++) A(B(1.7, 1.4, 1.2, 0.05), C.iron, { t: [s * 9.9, 0.7 + k * 1.42, 2.6] });
});
/** Way in: three logs and the name of the party. Spans 18 m. */
put('fairgate', (H) => {
  const { A, G, K } = H;
  for (const s of [1, -1]) {
    for (const z of [0.5, -0.5]) A(cyl(0.42, 9.6, 10, 0.36), C.wood, { t: [s * 9.0, 4.8, z] });
    A(B(2.6, 1.2, 2.6, 0.1), '#8d8a84', { t: [s * 9.0, 0.6, 0] });
    pumpkin(A, 0.9, [s * 9.0, 1.2, 1.1]);
    A(post([s * 9, 6.4, 0], [s * 6.4, 8.8, 0], 0.18), C.wood);
    lights(
      K,
      [
        [s * 9.0, 1.6, 0.95],
        [s * 9.0, 9.2, 0.9],
      ],
      0.6,
      0.1,
      FUN,
    );
  }
  for (const y of [8.9, 6.6]) A(cyl(0.38, 22, 10, 0.34, 'x'), C.wood, { t: [0, y, 0] });
  A(B(15.6, 1.7, 0.4, 0.08), C.navy, { t: [0, 7.75, 0] });
  for (const s of [1, -1]) {
    letters(G, 'TIMBER COUNTY FAIR', 0.98, '#ffcf6b', [0, 7.75, s * 0.24], 0.08, [0, s > 0 ? 0 : PI, 0]);
    lights(
      K,
      [
        [-10, 9.36, s * 0.3],
        [10, 9.36, s * 0.3],
      ],
      0.5,
      0.1,
      FUN,
    );
  }
  for (const z of [0.25, -0.25]) sub(H, (_, a) => pizza(a, 1.9, 22), { t: [0, 11.0, z], r: [z > 0 ? HP : -HP, 0, 0] });
});

// ---- rides ----------------------------------------------------------------------------------------------------------
/** A pizza box with a view, under a pizza. Hangs from its pivot. */
put('cab', (H) => {
  const { A, T, G } = H;
  for (const s of [1, -1])
    A(
      tube(
        [
          [0, 0, 0],
          [s * 0.6, -0.16, 0],
          [s * 1.16, -0.9, 0],
          [s * 1.16, -2.4, 0],
        ],
        0.05,
        5,
      ),
      C.steel,
      null,
      0.4,
      0.5,
    );
  sub(H, (_, a) => pizza(a, 1.5, 18), { t: [0, -0.62, 0], r: [0.06, 0, 0] });
  A(B(2.4, 0.1, 1.9), C.cream, { t: [0, -3.1, 0] });
  for (const z of [0.95, -0.95]) A(B(2.4, 0.66, 0.08), C.cream, { t: [0, -2.76, z] });
  for (const x of [1.2, -1.2]) A(B(0.08, 0.66, 1.9), C.cream, { t: [x, -2.76, 0] });
  for (const z of [1.0, -1.0]) T(B(2.42, 0.22, 0.05), '#ffffff', { t: [0, -2.72, z] });
  for (const x of [1.25, -1.25]) T(B(0.05, 0.22, 2.0), '#ffffff', { t: [x, -2.72, 0] });
  person(A, [-0.44, -2.86, -0.1], 0, 'sit');
  person(A, [0.44, -2.86, -0.1], 0, 'up');
  G(bulb(0.11), '#ffe2a6', { t: [0, -0.74, 0] });
});
/** Drop tower with the largest snack of the county on top. */
put('droptower', ({ A, G, K }) => {
  A(cyl(6.4, 0.8, 24, 6.0), C.navy, { t: [0, 0.4, 0] });
  lights(K, ringPath(6.3, 0.72, 40), 0.7, 0.1, FUN, true);
  truss(A, [0, 0.6, 0], [0, 43, 0], 2.3, C.cream, { n: 24, r: 0.13 });
  for (const [x, z] of [
    [1.3, 1.3],
    [-1.3, 1.3],
    [1.3, -1.3],
    [-1.3, -1.3],
  ])
    lights(
      K,
      [
        [x, 2, z],
        [x, 42.4, z],
      ],
      1.15,
      0.12,
      ['#ffb45c', '#fff3d0', '#ff8a5a'],
    );
  A(cyl(0.7, 4, 10, 0.7), C.pale, { t: [0, 44.6, 0] });
  A(
    rev(
      [
        [0.8, 44.6],
        [2.2, 45.8],
        [2.5, 48.5],
        [2.45, 54],
        [2.1, 56.6],
        [1.2, 58],
        [0, 58.4],
      ],
      22,
    ),
    C.batter,
    null,
    0.75,
  );
  for (let i = 0; i < 46; i++)
    A(sphere(0.3, 5, 3), i % 2 ? C.crust : '#e2ac62', {
      t: [Math.sin(i * 2.4) * 2.42, 46.6 + (i % 23) * 0.46, Math.cos(i * 2.4) * 2.42],
      s: [1, 0.7, 1],
    });
  // mustard, applied by somebody on a ladder
  const R0 = (y) => lerp(y < 48.5 ? 2.2 : 2.5, y < 48.5 ? 2.5 : 2.4, y < 48.5 ? (y - 45.8) / 2.7 : (y - 48.5) / 6);
  A(
    tube(
      Array.from({ length: 64 }, (_, i) => {
        const y = 46.4 + i * 0.145,
          a = 0.66 * Math.sin(i * 0.62);
        return [Math.sin(a) * (R0(y) + 0.12), y, Math.cos(a) * (R0(y) + 0.12)];
      }),
      0.26,
      6,
    ),
    C.yellow,
    null,
    0.3,
  );
  A(B(10.6, 1.9, 0.3), C.red, { t: [0, 4.0, 5.6], r: [-0.08, 0, 0] });
  letters(G, 'THE CORN DOG', 1.02, '#ffe28a', [0, 4.0, 5.82], 0.08, [-0.08, 0, 0]);
  for (const s of [1, -1]) A(cyl(0.12, 4, 6), C.steel, { t: [s * 4.8, 2, 5.5] });
});
/** Sixteen seats on a checkered napkin. Origin at seat height. */
put('dropcar', ({ A, G }) => {
  A(
    rev(
      [
        [1.9, -0.3],
        [2.5, -0.2],
        [2.5, 0.1],
        [1.9, 0.1],
      ],
      16,
    ),
    C.iron,
  );
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 32; i++) {
      const p = (k, r, y) => [Math.sin((k / 32) * TAU) * r, y, Math.cos((k / 32) * TAU) * r],
        r0 = 2.0 + j * 0.16,
        r1 = 2.0 + (j + 1) * 0.16;
      A(
        sheet([p(i, r0, 0.2 + j * 0.8), p(i + 1, r0, 0.2 + j * 0.8), p(i + 1, r1, 1.0 + j * 0.8), p(i, r1, 1.0 + j * 0.8)]),
        (i + j) % 2 ? C.red : C.cream,
        null,
        0.9,
      );
    }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      s = Math.sin(a),
      c = Math.cos(a);
    A(B(0.72, 0.12, 0.7), C.red, { t: [s * 2.85, 0, c * 2.85], r: [0, a, 0] });
    A(B(0.72, 1.2, 0.12), C.red, { t: [s * 2.56, 0.6, c * 2.56], r: [0, a, 0] });
    person(A, [s * 2.78, 0.08, c * 2.78], a, i % 3 ? 'up' : 'sit');
    if (i % 2) G(bulb(0.1), '#ffd257', { t: [s * 2.55, -0.1, c * 2.55] });
  }
});
/** The top of the swing ride: the big wheel of a ski lift that leads nowhere. Origin where the chairs hang. */
put('swingtop', ({ A, K, G }) => {
  for (const [r, y, w] of [
    [9.3, 0.1, 0.2],
    [9.3, 0.7, 0.14],
    [7.2, 0.1, 0.12],
    [3.2, 0.3, 0.16],
  ])
    hoop(A, r, y, w, C.bottle, 44, 7, 0.5, 0.3);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      p = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    A(tube([p(0.8, 0.9), p(9.3, 0.4)], 0.1, 5), i % 2 ? C.bottle : C.cream, null, 0.5, 0.2);
    lights(K, [p(1.6, 1.0), p(9.0, 0.56)], 0.95, 0.1, FUN);
  }
  A(cyl(1.5, 1.6, 14, 1.3), C.red, { t: [0, 0.7, 0] });
  // motor house with its own little roof and snow that nobody has cleared
  A(B(3.6, 1.8, 2.6, 0.1), C.cream, { t: [0, 2.3, 0] });
  for (const s of [1, -1]) A(B(4.3, 0.14, 1.9), C.red, { t: [0, 3.55, s * 0.78], r: [s * 0.5, 0, 0] });
  for (const s of [1, -1]) A(B(4.1, 0.2, 1.5, 0.08), C.white, { t: [0, 3.72, s * 0.74], r: [s * 0.5, 0, 0] });
  for (const s of [1, -1]) G(B(0.7, 0.7, 0.06), '#ffe2a6', { t: [s * 0.9, 2.3, 1.32] });
  for (let i = 0; i < 9; i++)
    A(
      cyl(0.09, 1.1 + (i % 3) * 0.3, 5, 0.01),
      '#d8ecf6',
      { t: [Math.sin(i * 0.7) * 1.4, -0.2, Math.cos(i * 0.7) * 1.4], r: [PI, 0, 0] },
      0.2,
    );
});
/** One chair of a ski lift with two people who have noticed something. The pivot is at the top. */
put('swingseat', ({ A, T }) => {
  A(
    tube(
      [
        [0, 0, 0],
        [0, -2.2, -0.1],
        [0, -4.4, -0.42],
        [0, -5.2, -0.42],
      ],
      0.05,
      5,
    ),
    C.steel,
    null,
    0.35,
    0.6,
  );
  T(B(1.7, 0.12, 0.6, 0.04), '#ffffff', { t: [0, -6.0, 0.06] });
  T(B(1.7, 0.7, 0.1, 0.04), '#ffffff', { t: [0, -5.6, -0.26], r: [-0.1, 0, 0] });
  A(
    tube(
      [
        [-0.82, -6.0, -0.2],
        [-0.82, -5.2, -0.42],
        [0.82, -5.2, -0.42],
        [0.82, -6.0, -0.2],
      ],
      0.045,
      5,
    ),
    C.steel,
    null,
    0.35,
    0.6,
  );
  for (const s of [1, -1]) person(A, [s * 0.4, -5.95, 0], 0, s > 0 ? 'up' : 'sit');
});
/** White water without the water. Length along x, hangs from its pivot, 9 m below. */
put('boat', ({ A, T }) => {
  for (const s of [1, -1])
    for (const z of [1.2, -1.2])
      A(
        tube(
          [
            [0, 0, z * 1.6],
            [s * 3.4, -7.7, z],
          ],
          0.1,
          5,
        ),
        C.steel,
        null,
        0.35,
        0.6,
      );
  const o = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU,
      x = Math.cos(a) * 5.2,
      k = Math.pow(Math.abs(Math.cos(a)), 3);
    o.push([x, -8.1 + k * 0.9, Math.sin(a) * 1.75 * (1 - k * 0.12)]);
  }
  T(tube(o, 0.52, 9, true), '#ffffff', null);
  A(
    tube(
      o.map(([x, y, z]) => [x * 1.02, y + 0.34, z * 1.08]),
      0.1,
      5,
      true,
    ),
    C.yellow,
  );
  A(extrude(circle(0, 0, 4.9, 20, 1.5), -0.06, 0.06), C.iron, { t: [0, -8.5, 0], r: [HP, 0, 0] });
  for (const x of [-2.2, 0, 2.2]) A(cyl(0.3, 3, 9, 0.3, 'z'), C.yellow, { t: [x, -8.0, 0] }, 0.5);
  for (let i = 0; i < 5; i++) {
    const x = -3.3 + i * 1.65;
    for (const z of [1.0, -1.0]) {
      person(A, [x, -7.9, z], HP, i % 2 ? 'up' : 'sit', { shirt: [C.orange, C.red][i % 2] });
      if (i % 2 === 0) {
        A(post([x + 0.3, -7.2, z], [x + 0.9, -8.6, z * 2.2], 0.035, 4), C.pale);
        A(B(0.3, 0.5, 0.05, 0.02), C.yellow, { t: [x + 0.95, -8.75, z * 2.28], r: [0, 0.4, 0.3] });
      }
    }
  }
});
/** Pie tin with a crust and three people who should not be in it. */
put('cup', ({ A, T }) => {
  A(cyl(1.5, 0.14, 18, 1.5), C.iron, { t: [0, 0.07, 0] });
  A(
    rev(
      [
        [1.05, 0.14],
        [1.42, 1.0],
        [1.56, 1.06],
        [1.5, 1.12],
        [1.34, 1.1],
        [1.0, 0.5],
        [0, 0.45],
      ],
      20,
    ),
    C.steel,
    null,
    0.35,
    0.65,
  );
  T(
    rev(
      [
        [1.19, 0.5],
        [1.325, 0.8],
      ],
      20,
    ),
    '#ffffff',
  );
  for (let i = 0; i < 16; i++)
    A(sphere(0.2, 6, 4), i % 2 ? C.batter : '#e5b067', {
      t: [Math.sin((i / 16) * TAU) * 1.45, 1.16, Math.cos((i / 16) * TAU) * 1.45],
      s: [1, 0.7, 1],
    });
  A(cyl(0.3, 0.9, 10, 0.3), C.steel, { t: [0, 0.9, 0] }, 0.3, 0.7);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    person(A, [Math.sin(a) * 0.74, 0.6, Math.cos(a) * 0.74], a + PI, i ? 'sit' : 'up');
  }
});
/** Bumper tractor. */
put('bumper', ({ A, T, G }) => {
  A(B(1.3, 0.24, 2.3, 0.1), C.iron, { t: [0, 0.22, 0] });
  T(B(0.62, 0.52, 1.15, 0.1), '#ffffff', { t: [0, 0.68, 0.5] });
  A(B(0.5, 0.4, 0.06), C.iron, { t: [0, 0.68, 1.1] });
  for (const s of [1, -1]) {
    A(cyl(0.5, 0.24, 14, 0.5, 'x'), '#201f20', { t: [s * 0.58, 0.5, -0.5] }, 0.95);
    A(cyl(0.26, 0.26, 9, 0.26, 'x'), C.yellow, { t: [s * 0.58, 0.5, -0.5] });
    A(cyl(0.25, 0.16, 10, 0.25, 'x'), '#201f20', { t: [s * 0.5, 0.26, 0.86] }, 0.95);
    T(B(0.3, 0.07, 0.9, 0.03), '#ffffff', { t: [s * 0.56, 1.03, -0.5] });
    G(sphere(0.07, 6, 4), '#fff0c8', { t: [s * 0.2, 0.82, 1.1] });
  }
  A(cyl(0.05, 0.7, 6), C.iron, { t: [0.16, 1.2, 0.7] });
  person(A, [0, 0.72, -0.42], 0, 'sit');
  A(cyl(0.03, 4.6, 5), C.steel, { t: [0, 3.1, -0.95] });
});
/** Merry-go-round: an elk, a bear, and a trout that got away. */
['elk', 'bear', 'trout'].forEach((kind, i) =>
  put('beast' + (i + 1), ({ A, T }) => {
    A(cyl(0.045, 4.4, 6), C.gold, { t: [0, 2.6, 0] }, 0.3, 0.7);
    if (kind === 'elk') {
      A(sphere(0.3, 10, 7), '#9a6a42', { t: [0, 0.94, 0], s: [0.85, 0.95, 1.9] });
      legs(A, '#6b4a30', C.ink, 0.15, [0.36, -0.4], 0.78, 0.055, 0.14);
      A(
        tube(
          [
            [0, 1.0, 0.36],
            [0, 1.44, 0.62],
          ],
          [0.22, 0.13],
          8,
        ),
        '#6b4a30',
      );
      A(sphere(0.12, 8, 6), '#9a6a42', { t: [0, 1.52, 0.76], s: [0.85, 0.9, 1.7], r: [0.3, 0, 0] });
      for (const s of [1, -1]) {
        A(
          tube(
            spline(
              [
                [s * 0.06, 1.62, 0.66],
                [s * 0.3, 1.9, 0.56],
                [s * 0.4, 2.3, 0.5],
                [s * 0.28, 2.62, 0.56],
              ],
              7,
            ),
            0.03,
            4,
          ),
          C.cream,
        );
        for (const [x, y] of [
          [0.3, 1.9],
          [0.38, 2.14],
          [0.38, 2.36],
        ])
          A(post([s * x, y, 0.54], [s * (x + 0.18), y + 0.18, 0.66], 0.02, 3), C.cream);
      }
    } else if (kind === 'bear') {
      A(sphere(0.38, 11, 8), '#5a3a26', { t: [0, 0.86, 0], s: [0.95, 0.95, 1.65] });
      legs(A, '#5a3a26', C.ink, 0.22, [0.36, -0.38], 0.56, 0.1, 0.12);
      A(sphere(0.26, 10, 8), '#5a3a26', { t: [0, 1.2, 0.66] });
      A(sphere(0.13, 8, 5), C.pale, { t: [0, 1.14, 0.9] });
      A(sphere(0.05, 6, 4), C.ink, { t: [0, 1.18, 1.02] });
      for (const s of [1, -1]) A(sphere(0.09, 6, 4), '#5a3a26', { t: [s * 0.19, 1.42, 0.62] });
    } else {
      const P = spline(
        [
          [0, 1.5, 1.0],
          [0, 1.28, 0.5],
          [0, 0.92, 0],
          [0, 0.86, -0.5],
          [0, 1.14, -0.9],
        ],
        10,
      );
      A(tube(P, [0.08, 0.24, 0.32, 0.36, 0.36, 0.33, 0.27, 0.2, 0.13, 0.08, 0.05], 9), '#7fa08a', null, 0.35);
      A(
        tube(
          P.map(([x, y, z]) => [x, y - 0.1, z]),
          [0.05, 0.2, 0.27, 0.31, 0.31, 0.28, 0.22, 0.15, 0.09, 0.05, 0.03],
          8,
        ),
        '#e8b0a0',
        null,
        0.35,
      );
      A(
        sheet([
          [0, 1.1, -0.84],
          [0, 1.62, -1.12],
          [0, 1.28, -1.02],
          [0, 0.94, -1.26],
        ]),
        '#5f8070',
      );
      A(
        sheet([
          [0, 1.24, 0.1],
          [0, 1.52, -0.1],
          [0, 1.18, -0.34],
        ]),
        '#5f8070',
      );
      for (const s of [1, -1]) {
        A(sphere(0.045, 6, 4), C.ink, { t: [s * 0.18, 1.48, 0.84] });
        A(
          sheet([
            [s * 0.28, 1.02, 0.4],
            [s * 0.62, 0.86, 0.14],
            [s * 0.3, 0.88, 0.16],
          ]),
          '#5f8070',
        );
      }
    }
    T(B(0.44, 0.05, 0.5, 0.02), '#ffffff', { t: [0, kind === 'trout' ? 1.24 : 1.24, -0.05] });
    person(A, [0, 1.27, -0.08], 0, i % 2 ? 'up' : 'sit', { s: 0.86 });
  }),
);
/** The log train. The first log has met an ax. */
const logBody = (A, l) => {
  A(cyl(0.78, l, 12, 0.78, 'z'), '#7a5636', { t: [0, 0.72, 0] }, 1);
  for (let i = 0; i < 9; i++)
    A(B(0.07, 0.05, l * (0.5 + (i % 3) * 0.15)), '#5f4028', {
      t: [Math.cos(i * 0.7 - 0.6) * 0.78, 0.72 + Math.sin(i * 0.7 - 0.6) * 0.78, (i % 2 ? 0.1 : -0.1) * l],
      r: [0, 0, i * 0.7],
    });
  for (const s of [1, -1]) A(cyl(0.7, 0.03, 12, 0.7, 'z'), '#d8b27a', { t: [0, 0.72, (s * l) / 2] });
  A(B(1.1, 0.14, l * 0.86), C.ink, { t: [0, 1.36, 0] });
  for (const s of [1, -1]) for (const z of [0.7, -0.7]) A(cyl(0.16, 0.12, 8, 0.16, 'x'), C.iron, { t: [s * 0.62, 0.16, z] });
};
put('loghead', ({ A, G }) => {
  logBody(A, 2.3);
  for (const s of [1, -1]) {
    A(sphere(0.2, 8, 6), C.white, { t: [s * 0.3, 1.0, 1.16], s: [1, 1, 0.5] });
    G(sphere(0.1, 7, 5), '#ffd257', { t: [s * 0.3, 1.0, 1.27] });
  }
  A(
    tube(
      [
        [-0.3, 0.5, 1.18],
        [0, 0.4, 1.2],
        [0.3, 0.5, 1.18],
      ],
      0.05,
      4,
    ),
    C.dark,
  );
  A(post([0, 1.3, 0.2], [0.15, 2.5, -0.9], 0.06, 5), C.pale);
  A(
    extrude(
      [
        [0, 0],
        [0.5, 0.15],
        [0.55, -0.35],
        [0, -0.16],
      ],
      -0.05,
      0.05,
    ),
    C.steel,
    { t: [0, 1.38, 0.34], r: [0, HP, 0] },
    0.3,
    0.7,
  );
});
put('logcar', ({ A }) => {
  logBody(A, 2.25);
  for (const z of [0.42, -0.6]) {
    A(B(1.1, 0.6, 0.12, 0.05), C.red, { t: [0, 1.6, z - 0.28] });
    for (const x of [0.3, -0.3]) person(A, [x, 1.36, z - 0.1], 0, 'up');
  }
});
put('logtail', ({ A }) => {
  logBody(A, 1.9);
  for (let i = 0; i < 5; i++)
    A(post([0, 1.3, -0.5], [Math.sin(i * 1.3) * 0.5, 2.0 + (i % 2) * 0.3, -0.9 + Math.cos(i * 1.3) * 0.3], 0.03, 3), C.dark);
  for (let i = 0; i < 9; i++)
    A(sphere(0.2, 5, 3), i % 2 ? C.gold : C.orange, {
      t: [Math.sin(i * 1.3) * 0.5, 2.0 + (i % 3) * 0.2, -0.9 + Math.cos(i * 1.3) * 0.4],
    });
});
/** Somebody dug for silver and found a business idea. Front +z. */
put('ghostmine', (H) => {
  const { A, G, K, R } = H;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI,
      r = 2.4 + R() * 2.2,
      x = -Math.cos(a) * (7.5 + R() * 1.4),
      z = -3 - Math.sin(a) * 5.2 - R();
    A(
      sphere(r, 7, 5),
      ['#7d6a58', '#8d7862', '#6f5c4c', '#95826c'][i % 4],
      { t: [x, r * 0.3 + R() * 1.0, z], s: [1.1, 1.1 + R() * 0.5, 1], r: [0, R() * 3, 0] },
      1,
    );
  }
  for (let i = 0; i < 12; i++)
    A(
      sphere(2.6 + R(), 7, 5),
      ['#7d6a58', '#8d7862', '#a08a70'][i % 3],
      { t: [-6.6 + (i % 6) * 2.6, 6.4 + (i > 5 ? 2.2 : 0) + R() * 0.7, -4.2 - (i % 2) * 1.5], s: [1.2, 1.1, 1] },
      1,
    );
  A(B(7, 6.2, 0.4), '#17140f', { t: [0, 3.1, -1.3] });
  for (const s of [1, -1]) {
    A(cyl(0.34, 6.4, 8, 0.3), C.wood, { t: [s * 3.3, 3.2, 0.2], r: [0, 0, s * 0.05] });
    A(cyl(0.22, 2.6, 7, 0.2), C.wood, { t: [s * 2.6, 5.6, 0.2], r: [0, 0, s * 0.8] });
    G(B(0.3, 0.4, 0.3, 0.05), '#9be0a8', { t: [s * 3.3, 4.6, 0.75] });
  }
  A(cyl(0.36, 8.6, 9, 0.34, 'x'), C.wood, { t: [0, 6.5, 0.2] });
  A(B(7.8, 1.7, 0.24, 0.04), C.dark, { t: [0, 8.2, 0.5], r: [-0.06, 0, 0.03] });
  letters(G, 'GHOST MINE', 1.02, '#9be0a8', [0, 8.2, 0.68], 0.08, [-0.06, 0, 0.03]);
  // eyes
  for (const [x, y] of [
    [-1.8, 3.6],
    [1.2, 2.4],
    [0.1, 4.6],
  ])
    for (const s of [0.18, -0.18]) G(sphere(0.1, 6, 4), '#ffd257', { t: [x + s, y, -1.04] });
  for (const q of [0.55, -0.55])
    A(
      tube(
        [
          [q, 0.16, -1],
          [q, 0.16, 4],
          [q + 2.4, 0.16, 7],
        ],
        0.06,
        4,
      ),
      C.steel,
      null,
      0.4,
      0.6,
    );
  for (let i = 0; i < 8; i++)
    A(B(1.7, 0.1, 0.24), C.dark, { t: [i > 5 ? (i - 5) * 0.9 : 0, 0.06, -0.6 + i * 0.95], r: [0, i > 5 ? 0.6 : 0, 0] });
  A(
    extrude(
      [
        [-0.9, 0],
        [0.9, 0],
        [1.2, 1.1],
        [-1.2, 1.1],
      ],
      -0.8,
      0.8,
    ),
    C.rust,
    { t: [0, 0.46, 2.6], r: [0, HP, 0] },
    0.6,
    0.3,
  );
  person(A, [0, 0.9, 2.9], 0, 'up');
  person(A, [0, 0.9, 2.2], 0, 'sit');
  lights(
    K,
    [
      [-3.8, 7.2, 0.6],
      [3.8, 7.2, 0.6],
    ],
    0.5,
    0.09,
    ['#9be0a8', '#ffd257'],
  );
});

// ---- rodeo, livestock, tractors --------------------------------------------------------------------------------------
/** Three chutes with people on top of them. Front +z, 12 m wide. */
put('chute', ({ A, G, T }) => {
  for (let i = 0; i < 4; i++) for (const z of [0, -3]) A(cyl(0.13, 2.6, 7), C.dark, { t: [-6 + i * 4, 1.3, z] });
  for (let i = 0; i < 3; i++) {
    const x = -4 + i * 4;
    for (let k = 0; k < 5; k++) A(B(3.6, 0.16, 0.08), [C.red, C.cream][k % 2], { t: [x, 0.4 + k * 0.42, 0.08] });
    letters(A, String(i + 1), 0.8, C.navy, [x, 1.3, 0.16], 0.04);
    A(B(3.8, 0.12, 1.2), C.pale, { t: [x, 2.2, -3.4] });
  }
  for (let k = 0; k < 4; k++) for (const x of [-6, -2, 2, 6]) A(B(0.08, 0.14, 3), C.pale, { t: [x, 0.5 + k * 0.5, -1.5] });
  A(B(12.6, 1.5, 0.2), C.navy, { t: [0, 4.3, -0.1] });
  letters(G, 'RODEO', 1.05, '#ffcf6b', [0, 4.3, 0.04], 0.07);
  for (const s of [1, -1]) A(cyl(0.16, 5.2, 7), C.dark, { t: [s * 6.2, 2.6, -0.2] });
  for (let i = 0; i < 6; i++) person(A, [-5 + i * 2, 2.28, -3.3], 0, i % 2 ? 'wave' : 'stand');
});
put('oildrum', ({ A }) => {
  for (let i = 0; i < 4; i++) A(cyl(0.34, 0.235, 14, 0.34), i % 2 ? C.cream : C.red, { t: [0, 0.12 + i * 0.235, 0] }, 0.5);
});
/** The bull that never gets tired: pit and machine. */
put('bullpit', ({ A, K, G }) => {
  A(tube(ringPath(4.6, 0.5, 26), 0.56, 9, true), C.blue, null, 0.5);
  A(tube(ringPath(4.6, 1.2, 26), 0.34, 8, true), C.yellow, null, 0.5);
  A(cyl(4.4, 0.34, 26), C.aqua, { t: [0, 0.17, 0] }, 0.5);
  A(cyl(0.5, 1.2, 12, 0.36), C.iron, { t: [0, 0.8, 0] });
  for (const s of [1, -1]) A(cyl(0.13, 4.2, 7), C.dark, { t: [s * 3.4, 2.1, -5.2] });
  A(B(7.6, 1.4, 0.2), C.red, { t: [0, 4.1, -5.2] });
  letters(G, 'EIGHT SECONDS', 0.68, '#ffe28a', [0, 4.1, -5.08], 0.06);
  lights(K, ringPath(4.6, 1.6, 30), 0.62, 0.09, FUN, true);
});
/** Turns, tips and bucks around its middle. */
put('bull', ({ A }) => {
  A(sphere(0.4, 11, 8), '#6b4630', { t: [0, 0.35, 0], s: [0.95, 0.95, 1.7] }, 0.6);
  A(sphere(0.26, 9, 7), '#6b4630', { t: [0, 0.6, 0.7] }, 0.6);
  for (const s of [1, -1])
    A(
      tube(
        [
          [s * 0.14, 0.76, 0.7],
          [s * 0.5, 0.86, 0.74],
          [s * 0.6, 1.1, 0.82],
        ],
        [0.07, 0.05, 0.01],
        5,
      ),
      C.cream,
    );
  A(B(0.5, 0.06, 0.6, 0.02), C.red, { t: [0, 0.72, -0.05] });
  person(A, [0, 0.76, -0.1], 0, 'up', { shirt: C.blue });
  A(cyl(0.28, 0.03, 12), C.pale, { t: [0, 1.58, -0.1] });
  A(cyl(0.12, 0.14, 9, 0.1), C.pale, { t: [0, 1.65, -0.1] });
});
/** Livestock hall without walls: 24 x 11 m, two rows of pens under one roof. The animals are single props. */
put('stockbarn', ({ A, G }) => {
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) A(B(0.24, 4.2, 0.24), C.cream, { t: [-12 + i * 4, 2.1, s * 5.3] });
  for (let i = 0; i < 7; i++) A(B(0.2, 6.3, 0.2), C.cream, { t: [-12 + i * 4, 3.1, 0] });
  for (const s of [1, -1]) A(iron(25.4, 6.3, 40, 0.07), C.red, { t: [0, 5.28, s * 2.95], r: [s * 0.36, 0, 0] }, 0.5, 0.25);
  A(B(25.4, 0.3, 0.8, 0.05), C.cream, { t: [0, 6.5, 0] });
  for (const s of [1, -1]) {
    for (const y of [0.45, 0.85, 1.25]) A(B(24, 0.09, 0.06), C.pale, { t: [0, y, s * 5.1] });
    for (const y of [0.45, 0.85, 1.25]) A(B(24, 0.09, 0.06), C.pale, { t: [0, y, s * 1.3] });
    for (let i = 0; i < 7; i++)
      for (const y of [0.45, 0.85, 1.25]) A(B(0.06, 0.09, 3.8), C.pale, { t: [-12 + i * 4, y, s * 3.2] });
    A(B(24, 0.05, 3.7), C.hay, { t: [0, 0.03, s * 3.2] }, 1);
  }
  A(
    extrude(
      [
        [-5.6, 4.1],
        [5.6, 4.1],
        [0, 6.5],
      ],
      -0.08,
      0.08,
    ),
    C.red,
    { t: [12.4, 0, 0], r: [0, HP, 0] },
  );
  A(
    extrude(
      [
        [-5.6, 4.1],
        [5.6, 4.1],
        [0, 6.5],
      ],
      -0.08,
      0.08,
    ),
    C.red,
    { t: [-12.4, 0, 0], r: [0, HP, 0] },
  );
  for (const s of [1, -1]) letters(A, 'LIVESTOCK', 0.78, C.cream, [s * 12.52, 4.9, 0], 0.05, [0, s * HP, 0]);
  for (let i = 0; i < 5; i++) G(bulb(0.16), '#ffe2a6', { t: [-9.6 + i * 4.8, 4.0, 0] });
});
/** One pumpkin, one pallet, one forklift driver with a day off. */
put('giantpumpkin', ({ A, T, R }) => {
  A(B(2.6, 0.18, 2.4), C.pale, { t: [0, 0.1, 0] });
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    A(
      sphere(0.86, 8, 6),
      i % 2 ? C.orange : '#cf6b2c',
      { t: [Math.sin(a) * 0.62 + 0.1, 0.96, Math.cos(a) * 0.5], s: [0.85, 0.98 - R() * 0.1, 0.9] },
      0.6,
    );
  }
  A(
    tube(
      [
        [0.1, 1.7, 0],
        [0.2, 2.1, 0.06],
        [0.44, 2.24, 0.1],
      ],
      [0.16, 0.1, 0.08],
      6,
    ),
    C.bottle,
  );
  T(B(0.9, 0.5, 0.04), '#ffffff', { t: [-0.8, 0.5, 1.34], r: [-0.14, 0, 0] });
  letters(A, '1904 LB', 0.17, C.ink, [-0.8, 0.5, 1.38], 0.02, [-0.14, 0, 0]);
});
/** The scale on which neighbors stop being friends. */
put('weighoff', (H) => {
  const { A, T, G, K } = H;
  A(B(12, 0.7, 6), C.wood, { t: [0, 0.35, 0] });
  A(B(4.4, 0.3, 4), C.steel, { t: [0, 0.85, 0.2] }, 0.35, 0.6);
  pumpkin(A, 2.1, [0, 1.0, 0.2], C.orange, 0.62);
  for (const s of [1, -1]) A(cyl(0.16, 6.2, 8), C.dark, { t: [s * 5.4, 3.4, -2.6] });
  A(B(11.4, 1.6, 0.24), C.navy, { t: [0, 5.9, -2.6] });
  letters(G, 'PUMPKIN WEIGH OFF', 0.72, '#ffcf6b', [0, 5.9, -2.44], 0.06);
  lights(
    K,
    [
      [-5.7, 6.8, -2.44],
      [5.7, 6.8, -2.44],
    ],
    0.5,
    0.09,
    FUN,
  );
  A(cyl(1.3, 0.3, 24, 1.3, 'z'), C.white, { t: [3.6, 3.4, -2.3] });
  A(cyl(1.42, 0.2, 24, 1.42, 'z'), C.red, { t: [3.6, 3.4, -2.4] });
  A(B(0.1, 1.0, 0.06), C.red, { t: [3.9, 3.7, -2.12], r: [0, 0, -0.7] });
  for (const [x, z] of [
    [-4.2, 1.2],
    [-3.4, 0.2],
    [4.4, 0.8],
  ])
    person(A, [x, 0.7, z], 0, 'wave');
  T(
    sheet([
      [-5.4, 0.7, 3.02],
      [5.4, 0.7, 3.02],
      [5.4, 0.1, 3.04],
      [-5.4, 0.1, 3.04],
    ]),
    '#ffffff',
  );
});
/** Two meters of maize, taller than the people in it. A dark thicket in the middle keeps anybody from looking through. */
put(
  'corn',
  ({ A, R }) => {
    const C4 = ['#7c9440', '#8b9e48', '#6c883a', '#a3a44e'];
    for (const [w, h, d, c] of [
      [2.04, 1.5, 0.62, '#55702c'],
      [2.04, 2.1, 0.34, '#617c33'],
    ])
      A(B(w, h, d), c, { t: [0, h / 2, 0] }, 1);
    for (let i = 0; i < 12; i++) {
      const x = -0.94 + (i >> 1) * 0.37 + (i % 2) * 0.12,
        z = (i % 2 ? 0.34 : -0.34) + (R() - 0.5) * 0.12,
        h = 2.3 + R() * 0.5,
        c = C4[i % 4];
      A(post([x, 0, z], [x + 0.03, h, z * 0.8], 0.03, 3), c);
      for (let k = 0; k < 4; k++) {
        const a = (i % 2 ? 0 : PI) + (R() - 0.5) * 2.4,
          y = 0.45 + k * 0.5,
          s = Math.sin(a),
          q = Math.cos(a),
          l = 0.5 + R() * 0.2;
        A(
          sheet([
            [x, y, z],
            [x + s * 0.3 - q * 0.07, y + 0.36, z + q * 0.26 + s * 0.07],
            [x + s * l, y + 0.05, z + q * l],
            [x + s * 0.3 + q * 0.07, y + 0.3, z + q * 0.26 - s * 0.07],
          ]),
          C4[(i + k) % 4],
          null,
          0.95,
        );
      }
      A(
        sheet([
          [x - 0.1, h - 0.14, z * 0.8],
          [x, h + 0.34, z * 0.8],
          [x + 0.1, h - 0.14, z * 0.8],
        ]),
        '#d8bd6a',
        null,
        1,
      );
      if (i % 3 === 0) A(cyl(0.06, 0.26, 5, 0.03), C.yellow, { t: [x + 0.06, 1.2, z + (i % 2 ? 0.1 : -0.1)], r: [0.3, 0, -0.3] });
    }
  },
  { mid: 130, low: 30 },
);
/** Straw bales up to the sky, or at least up to the third kid. */
put('hayhill', ({ A, R }) => {
  for (let j = 0; j < 5; j++) {
    const n = 6 - j;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        if (j < 4 && a > 0 && b > 0 && a < n - 1 && b < n - 1) continue;
        A(
          B(1.72, 0.84, 0.86),
          ['#dcbb62', '#cda94e', '#e4c878'][(a + b + j) % 3],
          { t: [(a - (n - 1) / 2) * 1.76, 0.43 + j * 0.86, (b - (n - 1) / 2) * 1.76], r: [0, (a + b) % 2 ? HP : 0, 0] },
          1,
        );
        if ((a + b) % 2)
          A(
            B(1.72, 0.84, 0.86),
            '#d4b058',
            { t: [(a - (n - 1) / 2) * 1.76, 0.43 + j * 0.86, (b - (n - 1) / 2) * 1.76 + 0.02], r: [0, 0, 0], s: [0.5, 0.98, 1] },
            1,
          );
      }
  }
  for (const [x, y, z, p] of [
    [0, 4.3, 0, 'up'],
    [2.2, 2.6, 2.4, 'sit'],
    [-3.0, 1.74, 3.2, 'up'],
    [3.4, 1.74, -1, 'sit'],
    [-1.2, 3.46, 1.5, 'sit'],
  ])
    person(A, [x, y, z], R() * 2 - 1, p, { s: 0.74 });
});
/** A tractor older than its driver. */
put('tractor', ({ A, T, G }) => {
  T(B(0.9, 0.86, 2.1, 0.12), '#ffffff', { t: [0, 1.36, 0.95] });
  A(B(0.72, 0.72, 0.08), C.iron, { t: [0, 1.34, 2.02] });
  for (const s of [1, -1]) {
    wheel(A, 0.92, 0.46, [s * 0.94, 0.92, -0.7], C.yellow, 16);
    wheel(A, 0.46, 0.24, [s * 0.62, 0.46, 1.56], C.yellow, 12);
    T(
      extrude(
        [
          [-0.8, 0],
          [0.7, 0],
          [0.5, 0.34],
          [-0.5, 0.34],
        ],
        -0.24,
        0.24,
      ),
      '#ffffff',
      { t: [s * 0.94, 1.78, -0.7], r: [0, HP, 0] },
    );
    G(sphere(0.1, 7, 5), '#fff0c8', { t: [s * 0.34, 1.6, 2.02] });
  }
  A(B(0.5, 0.4, 1.3), C.iron, { t: [0, 0.9, -0.3] });
  A(cyl(0.05, 1.2, 7), C.iron, { t: [0.28, 2.3, 1.3] });
  A(B(0.56, 0.1, 0.5, 0.04), C.iron, { t: [0, 1.66, -0.86] });
  A(
    tube(
      circle(0, 0, 0.26, 12).map(([x, y]) => [x, 2.02 + y * 0.6, 0.0 - y * 0.8]),
      0.03,
      4,
      true,
    ),
    C.iron,
  );
  A(post([0, 1.7, 0.2], [0, 2.02, 0], 0.03, 4), C.iron);
});
/** Combine: parked, washed, admired. */
put('combine', ({ A, T, G }) => {
  T(B(2.7, 2.2, 5, 0.16), '#ffffff', { t: [0, 2.3, -0.6] });
  A(B(1.9, 1.7, 1.5, 0.1), '#22303a', { t: [0, 2.9, 2.4] }, 0.15);
  T(B(2.1, 0.16, 1.8, 0.05), '#ffffff', { t: [0, 3.82, 2.4] });
  for (const s of [1, -1]) {
    A(cyl(1.0, 0.8, 16, 1.0, 'x'), '#1b1a1c', { t: [s * 1.5, 1.0, 1.3] }, 0.95);
    A(cyl(0.5, 0.82, 10, 0.5, 'x'), C.yellow, { t: [s * 1.5, 1.0, 1.3] });
    A(cyl(0.6, 0.5, 13, 0.6, 'x'), '#1b1a1c', { t: [s * 1.2, 0.6, -2.4] }, 0.95);
    G(B(0.3, 0.16, 0.06), '#fff0c8', { t: [s * 0.8, 3.66, 3.32] });
  }
  A(B(7.4, 0.7, 0.5), C.red, { t: [0, 0.7, 4.4] });
  A(cyl(0.16, 7.2, 8, 0.16, 'x'), C.steel, { t: [0, 1.5, 5.0] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    A(B(7.2, 0.08, 0.12), C.yellow, { t: [0, 1.5 + Math.sin(a) * 0.72, 5.0 + Math.cos(a) * 0.72] });
  }
  for (const x of [-3.5, 0, 3.5])
    for (let i = 0; i < 5; i++)
      A(post([x, 1.5, 5], [x, 1.5 + Math.sin((i / 5) * TAU) * 0.72, 5 + Math.cos((i / 5) * TAU) * 0.72], 0.03, 3), C.yellow);
  A(
    tube(
      [
        [1.2, 3.4, -1.6],
        [2.0, 4.4, -1.6],
        [4.6, 4.6, -1.6],
      ],
      0.2,
      7,
    ),
    C.steel,
    null,
    0.4,
    0.4,
  );
});
/** A monster truck. It moves, so it is careful with nothing. */
put('monster', ({ A, T, G }) => {
  for (const s of [1, -1])
    for (const z of [1.5, -1.5]) {
      A(cyl(0.84, 0.66, 16, 0.84, 'x'), '#1b1a1c', { t: [s * 1.24, 0.84, z] }, 0.95);
      A(cyl(0.4, 0.7, 9, 0.4, 'x'), C.yellow, { t: [s * 1.24, 0.84, z] }, 0.4, 0.3);
      for (let i = 0; i < 8; i++)
        A(B(0.68, 0.1, 0.12), '#2a292b', {
          t: [s * 1.24, 0.84 + Math.sin(i * 0.785) * 0.84, z + Math.cos(i * 0.785) * 0.84],
          r: [-i * 0.785, 0, 0],
        });
      A(post([s * 0.5, 1.7, z * 0.8], [s * 1.0, 0.86, z], 0.07, 5), C.red);
    }
  A(B(1.2, 0.24, 4.0), C.iron, { t: [0, 1.5, 0] });
  T(
    extrude(
      [
        [-2.5, 1.9],
        [2.5, 1.9],
        [2.5, 2.56],
        [0.5, 2.6],
        [0.3, 3.2],
        [-0.5, 3.3],
        [-1.1, 2.66],
        [-2.4, 2.5],
      ],
      -0.98,
      0.98,
      [],
      30,
    ),
    '#ffffff',
    { r: [0, HP, 0] },
  );
  A(
    extrude(
      [
        [-0.94, 2.66],
        [0.4, 2.66],
        [0.24, 3.12],
        [-0.48, 3.2],
      ],
      -1.0,
      1.0,
      [],
      30,
    ),
    '#1d272d',
    { r: [0, HP, 0] },
    0.15,
  );
  for (const s of [1, -1]) {
    A(B(0.04, 0.3, 2.2), C.yellow, { t: [s * 0.995, 2.2, 0.4], r: [0.1, 0, 0] });
    G(B(0.3, 0.16, 0.05), '#fff0c8', { t: [s * 0.66, 2.2, 2.5] });
  }
  for (let i = 0; i < 4; i++) G(sphere(0.1, 6, 4), '#fff0c8', { t: [-0.5 + i * 0.33, 3.42, 0.1] });
});
/** White rails, 2.5 m. */
put('rail', ({ A }) => {
  A(B(0.16, 1.6, 0.16), C.cream, { t: [-1.25, 0.8, 0] });
  for (const y of [0.5, 0.95, 1.4]) A(B(2.5, 0.16, 0.06), C.cream, { t: [0, y, 0] });
});
/** What a monster truck has for lunch: four sedans that had it coming. 9 m along x. */
put('flatcars', ({ A }) => {
  ['#8fa0a8', '#b89a5a', '#7a3f34', '#5f7a68'].forEach((c, i) => {
    const x = -3.3 + i * 2.2;
    A(B(1.7, 0.56, 4.3, 0.14), c, { t: [x, 0.5, 0] }, 0.6);
    A(B(1.5, 0.3, 1.9, 0.12), '#1d272d', { t: [x, 0.86, -0.2], r: [0, 0, 0.06 * (i % 2 ? 1 : -1)] }, 0.3);
    A(B(1.44, 0.08, 1.7, 0.03), c, { t: [x, 1.02, -0.2], r: [0.03, 0, 0.08 * (i % 2 ? -1 : 1)] }, 0.6);
    for (const s of [1, -1])
      for (const z of [1.3, -1.3]) A(cyl(0.3, 0.2, 10, 0.3, 'x'), '#1b1a1c', { t: [x + s * 0.78, 0.28, z] }, 0.95);
  });
});

// ---- food and market -------------------------------------------------------------------------------------------------
/** Brick oven on a trailer with two people and a fire. Front +z. */
put(
  'oven',
  ({ A, T, G }) => {
    A(B(4.4, 0.3, 3.0), C.iron, { t: [0, 0.45, 0] });
    for (const s of [1, -1]) A(cyl(0.34, 0.24, 11, 0.34, 'x'), '#1b1a1c', { t: [s * 2.2, 0.34, 0] }, 0.95);
    A(sphere(1.36, 16, 7, HP, PI), C.brick, { t: [-0.9, 0.6, -0.2], r: [0, 0, HP], s: [1.14, 1, 1.05] }, 0.95);
    for (let i = 0; i < 20; i++)
      A(B(0.3, 0.16, 0.06), i % 2 ? '#b4603f' : '#8a4230', {
        t: [-0.9 + Math.sin(i * 2.4) * 1.3, 0.9 + (i % 5) * 0.2, -0.2 + Math.cos(i * 2.4) * 1.3],
        r: [0, i * 2.4, 0],
      });
    A(
      extrude(
        [
          [-0.52, 0],
          [0.52, 0],
          [0.52, 0.34],
          [0.3, 0.62],
          [-0.3, 0.62],
          [-0.52, 0.34],
        ],
        -0.1,
        0.1,
      ),
      '#2a1a14',
      { t: [-0.9, 0.74, 1.12] },
    );
    for (let i = 0; i < 4; i++) G(cyl(0.12, 0.42, 5, 0.01), ['#c8540e', '#c98a18'][i % 2], { t: [-1.2 + i * 0.2, 0.98, 1.16] });
    A(cyl(0.18, 1.5, 8, 0.16), C.iron, { t: [-0.9, 2.5, -0.6] });
    A(B(1.9, 0.08, 1.0), C.pale, { t: [1.2, 1.0, 0.9] });
    for (let i = 0; i < 3; i++) pizza(A, 0.26, 10, [0.6 + i * 0.6, 1.05, 0.9], i);
    person(A, [0.5, 0.6, 0], 0, 'stand', { shirt: C.white });
    person(A, [1.6, 0.6, 0.1], 0, 'wave', { shirt: C.red });
    awning(
      A,
      T,
      4.8,
      [
        [-1.7, 3.3],
        [0, 3.7],
        [2.2, 2.7],
      ],
      C.cream,
      '#ffffff',
      9,
      0,
      0.24,
    );
    for (const s of [1, -1])
      for (const z of [-1.5, 1.9]) A(cyl(0.05, z > 0 ? 2.8 : 3.3, 5), C.steel, { t: [s * 2.25, z > 0 ? 1.4 : 1.65, z] });
  },
  { mid: 620 },
);
foodTruck('truckslice', C.red, (H, A) => {
  sub(
    H,
    (_, a) => {
      a(
        extrude(
          [
            [0, 0],
            [1.3, 2.7],
            [-1.3, 2.7],
          ],
          -0.12,
          0.12,
        ),
        C.cheese,
        null,
        0.5,
      );
      a(
        tube(
          [
            [-1.36, 2.7, 0],
            [0, 2.94, 0],
            [1.36, 2.7, 0],
          ],
          0.26,
          8,
        ),
        C.crust,
      );
      for (const [x, y] of [
        [0, 1.3],
        [-0.5, 2.1],
        [0.46, 2.0],
        [0.1, 2.4],
      ])
        a(cyl(0.24, 0.06, 11, 0.24, 'z'), C.sauce, { t: [x, y, 0.12] }, 0.4);
      for (const [x, l] of [
        [-0.2, 0.5],
        [0.24, 0.8],
      ])
        a(
          tube(
            [
              [x, 0.5, 0.05],
              [x, 0.3 - l, 0.1],
            ],
            [0.09, 0.05],
            6,
          ),
          C.cheese,
          null,
          0.4,
        );
    },
    { t: [-0.5, 3.1, 0], r: [0, 0, 0.16] },
  );
});
foodTruck('truckdog', C.navy, (H) => {
  for (const [x, a] of [
    [-1.3, 0.25],
    [0.3, -0.2],
  ])
    sub(
      H,
      (_, q) => {
        q(cyl(0.07, 1.1, 6), C.pale, { t: [0, 0.3, 0] });
        q(
          rev(
            [
              [0.16, 0.7],
              [0.36, 1.0],
              [0.38, 2.2],
              [0.22, 2.6],
              [0, 2.7],
            ],
            12,
          ),
          C.batter,
        );
        q(
          tube(
            spline(
              Array.from({ length: 7 }, (_, i) => [i % 2 ? 0.16 : -0.16, 1.0 + i * 0.24, 0.37]),
              18,
            ),
            0.05,
            5,
          ),
          C.yellow,
          null,
          0.3,
        );
      },
      { t: [x, 2.8, 0], r: [0, 0, a] },
    );
});
foodTruck('trucklemon', C.yellow, (H, A) => {
  A(sphere(0.9, 14, 9), '#f3d23c', { t: [-0.6, 3.9, 0], s: [1.3, 1, 1] }, 0.5);
  for (const s of [1, -1])
    A(cyl(0.24, 0.3, 8, 0.06, 'x'), '#f3d23c', { t: [-0.6 + s * 1.24, 3.9, 0], r: [0, 0, s > 0 ? -HP * 0 : PI] });
  A(
    sheet([
      [0.5, 4.3, 0],
      [1.1, 4.9, 0.1],
      [1.5, 4.7, 0],
      [1.0, 4.4, -0.1],
    ]),
    C.leaf,
  );
});
marketStall('pies', ({ A }) => {
  for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) pie(A, [-1.6 + i * 0.53, 0.93 + j * 0.26, 1.34 - j * 0.46], 0.2, i + j);
  A(B(3.7, 0.24, 0.4), C.wood, { t: [0, 1.04, 0.84] });
  for (let i = 0; i < 4; i++)
    A(cyl(0.13, 0.02, 10, 0.13, 'z'), [C.blue, C.red, C.gold, C.blue][i], { t: [-1.3 + i * 0.86, 1.8, -1.44] });
  person(A, [-0.5, 0, 0.1], 0, 'stand');
  person(A, [0.9, 0, 0], 0, 'wave');
});
marketStall('honey', ({ A }) => {
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 9; i++) {
      const x = -1.65 + i * 0.41,
        z = 1.3 - j * 0.4,
        y = 0.92 + j * 0.2;
      A(cyl(0.11, 0.24, 9), ['#d98a1e', '#b85a24', '#8a2f2a', '#e8b23a'][(i + j) % 4], { t: [x, y + 0.12, z] }, 0.15);
      A(cyl(0.12, 0.05, 9), C.cream, { t: [x, y + 0.27, z] });
    }
  A(
    rev(
      [
        [0.5, 0],
        [0.62, 0.3],
        [0.6, 0.62],
        [0.42, 0.9],
        [0.2, 1.06],
        [0, 1.1],
      ],
      12,
    ),
    C.gold,
    { t: [1.3, 0, 2.3] },
  );
  for (const y of [0.24, 0.5, 0.74])
    A(
      tube(
        ringPath(0.62 - Math.abs(y - 0.4) * 0.3, y, 12).map(([a, b, c]) => [a + 1.3, b, c + 2.3]),
        0.06,
        4,
        true,
      ),
      C.crust,
    );
  person(A, [0.2, 0, 0], 0, 'stand');
});
const quilt = (A, x0, y0, z, w, h, k) => {
  const n = 6,
    q = w / n,
    m = Math.round(h / q);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = [x0 + i * q, y0 - j * q, z],
        b = [x0 + (i + 1) * q, y0 - j * q, z],
        c = [x0 + (i + 1) * q, y0 - (j + 1) * q, z],
        d = [x0 + i * q, y0 - (j + 1) * q, z],
        p = (Math.abs(i - 2.5) + Math.abs(j - (m - 1) / 2) + k) | 0;
      (i + j) % 2
        ? (A(sheet([a, b, c]), QUILT[p % 7], null, 0.95), A(sheet([a, c, d]), QUILT[(p + 2) % 7], null, 0.95))
        : (A(sheet([a, b, d]), QUILT[p % 7], null, 0.95), A(sheet([b, c, d]), QUILT[(p + 3) % 7], null, 0.95));
    }
};
marketStall('quilts', ({ A }) => {
  quilt(A, -1.8, 2.2, 1.5, 1.5, 1.25, 0);
  quilt(A, 0.3, 2.2, 1.5, 1.5, 1.25, 3);
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 3; k++)
      A(B(0.6, 0.14, 0.5, 0.04), QUILT[(i * 2 + k) % 7], { t: [-1.45 + i * 0.72, 0.99 + k * 0.14, 1.0] }, 0.95);
  person(A, [0, 0, 0], 0, 'stand');
});
/** Four quilts on a line, each of them somebody's winter. 10 m along x. */
put(
  'quiltrack',
  ({ A }) => {
    for (const x of [-5, 0, 5]) A(cyl(0.07, 2.8, 6), C.wood, { t: [x, 1.4, 0] });
    A(post([-5, 2.7, 0], [5, 2.7, 0], 0.03, 4), C.wood);
    for (let i = 0; i < 4; i++) quilt(A, -4.8 + i * 2.46, 2.66, 0.02, 2.2, 2.2, i * 2 + 1);
  },
  { mid: 260, low: 90 },
);
marketStall('hats', ({ A }) => {
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const t = [-1.5 + i * 0.75, j ? 1.1 + j * 0.44 : 0.94, j ? -1.3 : 1.1],
        c = [C.pale, '#6b4a30', C.ink, C.cream, '#a4512e'][(i + j) % 5];
      A(cyl(0.27, 0.025, 13), c, { t, s: [0.86, 1, 1.1] });
      A(cyl(0.13, 0.16, 9, 0.1), c, { t: [t[0], t[1] + 0.09, t[2]], s: [0.95, 1, 1.1] });
      A(cyl(0.134, 0.03, 9), C.red, { t: [t[0], t[1] + 0.03, t[2]], s: [0.95, 1, 1.1] });
    }
  for (let i = 0; i < 4; i++) {
    const x = -1.4 + i * 0.5,
      c = [C.red, '#6b4a30', C.navy, '#a4512e'][i];
    for (const s of [0.1, -0.1]) {
      A(cyl(0.08, 0.4, 7, 0.1), c, { t: [x + s, 0.26, 1.9] });
      A(B(0.12, 0.1, 0.32, 0.04), c, { t: [x + s, 0.07, 1.98] });
    }
  }
  person(A, [0.8, 0, 0], 0, 'wave');
});
marketStall('apples', ({ A }) => {
  for (let i = 0; i < 6; i++) {
    A(cyl(0.26, 0.3, 9, 0.3), C.wood, { t: [-1.5 + i * 0.6, 1.06, 1.14] });
    for (let k = 0; k < 6; k++)
      A(
        sphere(0.1, 6, 4),
        [C.red, '#8fae3c', C.gold][i % 3],
        { t: [-1.5 + i * 0.6 + Math.sin(k * 1.05) * 0.16, 1.26 + (k % 2) * 0.05, 1.14 + Math.cos(k * 1.05) * 0.16] },
        0.5,
      );
  }
  for (const s of [1, -1]) {
    A(cyl(0.4, 0.9, 12, 0.4), C.wood, { t: [s * 1.3, 0.45, 2.1] });
    for (const y of [0.2, 0.7]) A(cyl(0.42, 0.06, 12), C.iron, { t: [s * 1.3, y, 2.1] });
  }
  person(A, [-0.2, 0, 0], 0, 'stand');
});
/** A pot of chili for two hundred people and the cook who will not tell. */
put('chili', ({ A, T, G }) => {
  for (const s of [1, -1]) for (const z of [1.5, -1.5]) A(cyl(0.045, 2.5, 5), C.steel, { t: [s * 1.7, 1.25, z] });
  for (let i = 0; i < 4; i++) {
    const c = [
        [-1.9, -1.7],
        [1.9, -1.7],
        [1.9, 1.7],
        [-1.9, 1.7],
      ],
      a = c[i],
      b = c[(i + 1) % 4];
    T(
      sheet([
        [a[0], 2.5, a[1]],
        [b[0], 2.5, b[1]],
        [0, 3.4, 0],
      ]),
      '#ffffff',
    );
    A(
      sheet([
        [a[0], 2.5, a[1]],
        [b[0], 2.5, b[1]],
        [b[0], 2.24, b[1]],
        [a[0], 2.24, a[1]],
      ]),
      C.cream,
    );
  }
  A(
    rev(
      [
        [0.5, 0.3],
        [0.84, 0.5],
        [0.9, 0.9],
        [0.84, 1.16],
        [0.92, 1.22],
        [0.78, 1.22],
        [0.76, 1.1],
        [0, 1.1],
      ],
      18,
    ),
    C.iron,
    { t: [0, 0, 0.5] },
    0.5,
    0.4,
  );
  A(cyl(0.77, 0.03, 18), C.sauce, { t: [0, 1.13, 0.5] }, 0.3);
  for (let i = 0; i < 7; i++)
    A(sphere(0.09, 5, 3), [C.red, '#6b2a1a', C.leaf][i % 3], {
      t: [Math.sin(i * 2.4) * 0.46, 1.15, 0.5 + Math.cos(i * 2.4) * 0.46],
    });
  for (let i = 0; i < 6; i++)
    G(cyl(0.12, 0.4, 5, 0.01), ['#c8540e', '#c98a18'][i % 2], {
      t: [Math.sin(i * 1.05) * 0.5, 0.2, 0.5 + Math.cos(i * 1.05) * 0.5],
    });
  A(post([0.2, 1.1, 0.5], [0.5, 2.0, -0.2], 0.03, 4), C.pale);
  person(A, [0.5, 0, -0.5], 0, 'wave', { shirt: C.white });
  A(B(1.2, 0.06, 0.6), C.pale, { t: [-1.0, 0.8, 1.5] });
  for (let i = 0; i < 4; i++) A(cyl(0.1, 0.1, 8, 0.07), C.cream, { t: [-1.35 + i * 0.24, 0.88, 1.5], r: [PI, 0, 0] });
});
/** A cow of pure butter in a cooled box. Do not lean on it. */
put('buttercow', (H) => {
  const { A, G } = H;
  A(B(4.4, 0.8, 3.4), C.navy, { t: [0, 0.4, 0] });
  for (const x of [-2.1, 2.1]) for (const z of [-1.6, 1.6]) A(B(0.12, 2.9, 0.12), C.steel, { t: [x, 2.2, z] }, 0.3, 0.7);
  A(B(4.5, 0.3, 3.5, 0.06), C.navy, { t: [0, 3.75, 0] });
  sub(H, (_, a) => cow((g, c, t, r) => a(g, '#f5dc7a', t, 0.45), C.white, null), { t: [0, 0.8, -0.3], r: [0, HP, 0], s: 1.05 });
  letters(G, '100% BUTTER', 0.42, '#ffe28a', [0, 0.42, 1.73], 0.04);
  G(B(3.4, 0.08, 0.3), '#e8f4ff', { t: [0, 3.56, 0] });
});

// ---- lumberjacks, campers, trees -------------------------------------------------------------------------------------
/** Pool for people who run on logs. The logs are single props. */
put('logpool', ({ A, G }) => {
  A(B(13, 0.9, 7), C.wood, { t: [0, 0.45, 0] });
  A(B(12.4, 0.06, 6.4), '#4f8fa8', { t: [0, 0.92, 0] }, 0.1);
  for (let i = 0; i < 14; i++)
    for (const s of [1, -1]) A(cyl(0.26, 1.1, 7), i % 2 ? C.wood : C.pale, { t: [-6.2 + i * 0.95, 0.5, s * 3.5] });
  for (const s of [1, -1]) A(cyl(0.16, 5.4, 7), C.dark, { t: [s * 5.6, 2.7, -3.9] });
  A(B(11.8, 1.5, 0.2), C.bottle, { t: [0, 5.0, -3.9] });
  letters(G, 'LUMBERJACK SHOW', 0.78, '#ffcf6b', [0, 5.0, -3.76], 0.06);
});
/** One log and the two people who would like it for themselves. Turns about x. */
put('rollinglog', ({ A }) => {
  A(cyl(0.42, 4.6, 12, 0.4, 'x'), '#8a6240', null, 1);
  for (const s of [1, -1]) A(cyl(0.38, 0.03, 12, 0.38, 'x'), '#d8b27a', { t: [s * 2.31, 0, 0] });
  for (let i = 0; i < 6; i++)
    A(B(3.6, 0.05, 0.1), i % 2 ? C.red : '#5f4028', {
      t: [0, Math.cos(i * 1.05) * 0.41, Math.sin(i * 1.05) * 0.41],
      r: [i * 1.05, 0, 0],
    });
});
/** Two spars of 15 m with bells on top. */
put('spars', ({ A, K }) => {
  for (const s of [1, -1]) {
    A(cyl(0.34, 15, 10, 0.24), C.wood, { t: [s * 2.4, 7.5, 0] }, 1);
    for (let i = 0; i < 7; i++) A(cyl(0.35 - i * 0.012, 0.12, 10), i % 2 ? C.cream : C.red, { t: [s * 2.4, 2 + i * 2, 0] });
    A(
      rev(
        [
          [0.3, 15.1],
          [0.24, 15.4],
          [0.1, 15.6],
          [0, 15.62],
        ],
        10,
      ),
      C.gold,
      { t: [s * 2.4, 0, 0] },
      0.3,
      0.7,
    );
  }
  for (const x of [-7, 7]) A(post([x > 0 ? 2.4 : -2.4, 14, 0], [x, 0, 2], 0.02, 3), C.cream);
  for (let i = 0; i < 5; i++) A(cyl(1.6, 0.16, 12, 1.5), C.hay, { t: [i % 2 ? 2.4 : -2.4, 0.08, 0], s: [1 + i * 0.02, 1, 1] });
});
put('climber', ({ A }) => {
  person(A, [0, 0, 0.44], PI, 'up', { shirt: C.red });
  A(
    tube(
      [
        [-0.2, 0.5, 0.4],
        [0, 0.5, -0.34],
        [0.2, 0.5, 0.4],
      ],
      0.03,
      4,
    ),
    C.pale,
  );
});
/** Chopping against the clock. */
put('woodchop', ({ A }) => {
  A(B(10, 0.5, 4.6), C.wood, { t: [0, 0.25, 0] });
  for (let i = 0; i < 4; i++) {
    const x = -3.6 + i * 2.4;
    A(cyl(0.2, 1.4, 11, 0.2), '#c9a36a', { t: [x, 1.2, 0.6] });
    A(cyl(0.09, 0.2, 9, 0.2), '#e8cf9a', { t: [x, 1.4, 0.6], r: [0, 0, 0.2] });
    person(A, [x - 0.1, 0.5, -0.35], 0.1, 'wave', { shirt: [C.red, C.bottle][i % 2] });
    A(post([x + 0.2, 2.0, -0.2], [x + 0.36, 2.9, 0.1], 0.03, 4), C.pale);
    A(B(0.08, 0.2, 0.34), C.steel, { t: [x + 0.36, 2.9, 0.2] }, 0.3, 0.7);
  }
  for (let i = 0; i < 12; i++) A(B(0.2, 0.06, 0.12), '#e8cf9a', { t: [-4 + i * 0.7, 0.53, 1.3 + (i % 3) * 0.3], r: [0, i, 0] });
});
/** House on wheels, 9 m. Nose at +z. */
put('rv', ({ A, T, G }) => {
  A(B(2.5, 2.5, 8.2, 0.16), C.cream, { t: [0, 1.95, -0.4] }, 0.5);
  A(B(2.3, 1.1, 1.2, 0.3), C.cream, { t: [0, 1.3, 4.0] }, 0.5);
  A(B(2.1, 1.0, 0.1), '#22303a', { t: [0, 2.44, 3.74], r: [-0.14, 0, 0] }, 0.15);
  T(B(2.54, 0.34, 8.24), '#ffffff', { t: [0, 1.5, -0.4] });
  T(B(2.54, 0.12, 8.24), '#ffffff', { t: [0, 1.16, -0.4] });
  for (const s of [1, -1]) {
    for (const z of [3.2, -2.6]) A(cyl(0.44, 0.3, 12, 0.44, 'x'), '#1b1a1c', { t: [s * 1.08, 0.44, z] }, 0.95);
    for (const z of [2.0, 0, -2.4]) A(B(0.04, 0.6, 1.2), '#2c3d48', { t: [s * 1.27, 2.4, z] }, 0.2);
    G(B(0.3, 0.16, 0.05), '#fff0c8', { t: [s * 0.8, 1.1, 4.62] });
  }
  A(B(1.0, 0.3, 1.0, 0.06), C.white, { t: [0, 3.34, -1.6] });
  for (let i = 0; i < 6; i++)
    T(
      sheet([
        [1.26, 3.0, -3.0 + i * 0.7],
        [1.26, 3.0, -2.3 + i * 0.7],
        [3.4, 2.5, -2.3 + i * 0.7],
        [3.4, 2.5, -3.0 + i * 0.7],
      ]),
      i % 2 ? '#ffffff' : '#e8e0d0',
    );
  for (const z of [-3, 1.2]) A(cyl(0.03, 2.5, 4), C.steel, { t: [3.3, 1.25, z] });
  for (const z of [-1.8, -0.6]) A(B(0.5, 0.5, 0.5, 0.06), C.bottle, { t: [2.4, 0.3, z] });
});
/** Horse trailer behind a pickup's place. Nose at +z. */
put('horsebox', ({ A, T }) => {
  T(B(2.1, 2.1, 5, 0.12), '#ffffff', { t: [0, 1.6, 0] });
  A(B(2.14, 0.24, 5.04), C.steel, { t: [0, 0.72, 0] }, 0.35, 0.6);
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) A(B(0.04, 0.44, 1.1), '#22303a', { t: [s * 1.07, 2.1, -1.6 + i * 1.6] }, 0.3);
    for (const z of [0.5, -0.5]) A(cyl(0.36, 0.24, 11, 0.36, 'x'), '#1b1a1c', { t: [s * 1.0, 0.36, z] }, 0.95);
  }
  A(post([0, 0.6, 2.5], [0, 0.5, 4.0], 0.08, 5), C.steel);
  A(cyl(0.06, 0.6, 6), C.steel, { t: [0, 0.3, 3.6] });
});
/** A quaking aspen in October. */
put(
  'aspen',
  ({ A, R }) => {
    A(
      tube(
        [
          [0, 0, 0],
          [0.1, 3, 0.05],
          [-0.05, 6.4, 0],
        ],
        [0.17, 0.13, 0.05],
        6,
      ),
      '#e9e4d6',
    );
    for (let i = 0; i < 6; i++) A(B(0.1, 0.05, 0.3), C.ink, { t: [0.02, 0.8 + i * 0.6, 0], r: [0, i, 0] });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        y = 3.0 + i * 0.52,
        r = 1.15 - Math.abs(i - 3.4) * 0.1;
      A(
        sphere(r, 6, 5),
        ['#e9b02e', '#f0c440', '#d9972a', '#eebb36'][i % 4],
        { t: [Math.sin(a) * (1.1 - i * 0.08), y, Math.cos(a) * (1.1 - i * 0.08)], s: [1, 0.85, 1], r: [R(), R(), 0] },
        1,
      );
    }
  },
  { mid: 200, low: 60, err1: 0.08 },
);
/** An olive of 26 meters. The pimento is real in the sense that it is red. */
put(
  'blimp',
  ({ A, G, K }) => {
    const prof = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      prof.push([Math.max(0.02, 5.0 * Math.pow(Math.sin(Math.min(1, f * 1.02) * PI), 0.5)), -12 + f * 24]);
    }
    A(rev(prof, 24, 60), '#8a9a3c', { r: [0, 0, -HP], s: [1, 0.92, 1] }, 0.35);
    A(sphere(1.9, 14, 9), '#c8321f', { t: [11.4, 0, 0], s: [0.7, 0.92, 1] }, 0.4);
    A(
      tube(
        circle(0, 0, 2.0, 20).map(([z, y]) => [11.3, y * 0.92, z]),
        0.35,
        7,
        true,
      ),
      '#6f8030',
      null,
      0.4,
    );
    const R0 = (x) => 5.0 * Math.pow(Math.sin(((x + 12) / 24) * PI), 0.5);
    for (const s of [1, -1]) {
      [...'PIZZA .1'].forEach((ch, i) => {
        const x = (i - 3.5) * 2.0;
        if (ch !== ' ') letters(A, ch, 2.3, C.cream, [s * x, 0.2, s * (R0(s * x) + 0.03)], 0.1, [0, s > 0 ? 0 : PI, 0]);
      });
      for (const q of [1, -1])
        A(
          extrude(
            [
              [0, 0],
              [3.4, 0],
              [1.4, 3.0],
              [-0.6, 3.0],
            ],
            -0.1,
            0.1,
          ),
          C.red,
          { t: [-11.4, q * 1.4, s * 1.0], r: [q * s * 0.75 + (q < 0 ? PI : 0), 0, 0] },
        );
    }
    A(B(4.4, 1.2, 1.4, 0.3), C.cream, { t: [0.4, -5.1, 0] });
    for (let i = 0; i < 4; i++) G(B(0.7, 0.44, 1.44), '#ffe2a6', { t: [-1.1 + i * 1.0, -5.0, 0] });
    lights(
      K,
      [
        [-9, -3.0, 0],
        [9, -3.0, 0],
      ],
      0.9,
      0.14,
      FUN,
    );
  },
  { mid: 900, low: 220 },
);
