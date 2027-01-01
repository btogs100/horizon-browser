// The festival ground: stages, rides, sideshows, food, camp and everything that stands between them.
import {
  put,
  P,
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
  dome,
  bulb,
  lights,
  sheet,
  iron,
  ironRoof,
  truss,
  awning,
  parasol,
  letters,
  textW,
  person,
  roll,
  paperBag,
  wheel,
  plate,
  scaleY,
} from './shapes.mjs';

const ringPath = (r, y, n = 32, ry = r) => circle(0, 0, r, n, ry).map(([x, z]) => [x, y, z]);
const hoop = (A, r, y, th, col, n = 32, seg = 6, rough, metal) =>
  A(tube(ringPath(r, y, n), th, seg, true), col, null, rough, metal);
const FUN = ['#ffd257', '#ff6f8f', '#7fe0ff', '#fff3d0'];

// ---- the big things in the middle -----------------------------------------------------------------------------------
/** The roll itself: fifteen meters of golden batter in a striped paper bag. */
put('bigroll', ({ A, G, K }) => {
  A(
    rev(
      [
        [6.2, 0],
        [6.2, 0.5],
        [5.9, 0.56],
        [0, 0.56],
      ],
      32,
    ),
    '#7a5a3e',
  );
  A(
    rev(
      [
        [5.0, 0.5],
        [5.0, 1.0],
        [4.8, 1.06],
        [0, 1.06],
      ],
      32,
    ),
    C.cream,
  );
  lights(K, ringPath(6.22, 0.42, 48), 0.62, 0.09, FUN, true);
  paperBag(A, 5.0, 4.4, 7.4, [0, 1.06, 0], C.white, C.red, 9, 1.12);
  A(B(4.8, 0.1, 4.2), '#e9dfc4', { t: [0, 6.4, 0] });
  // folded serviette in front of the bag, held down by a sauce sachet
  roll(A, 12.6, 1.66, [0.25, 9.0, 0], [0, 0, 1.49], { bite: 1, seg: 30, spots: 90, seed: 'big' });
  for (const s of [1, -1]) {
    A(cyl(0.5, 1.5, 12, 0.42), C.sauce, { t: [s * 4.0, 1.8, 2.4] }, 0.35);
    A(cyl(0.42, 0.5, 12, 0.1), C.sauce, { t: [s * 4.0, 2.8, 2.4] }, 0.35);
    A(cyl(0.09, 0.5, 8, 0.05), C.white, { t: [s * 4.0, 3.2, 2.4] });
    A(B(0.7, 0.6, 0.05), C.white, { t: [s * 4.0, 1.8, 2.86] });
  }
  ring(8, 5.45, (a, x, z) => {
    A(cyl(0.16, 0.26, 8), C.iron, { t: [x, 0.66, z] });
    G(cyl(0.12, 0.04, 8), '#ffe2a6', { t: [x, 0.8, z] });
  });
});
/** Main stage: a pie warmer the size of a house. The glass front is up and the lamps are on. Front +z. */
put('piewarmer', ({ A, G, K, S, R }) => {
  A(B(38, 1.5, 15), '#34343c', { t: [0, 0.75, 0] });
  A(B(38.3, 0.22, 15.3), C.steel, { t: [0, 1.55, 0] }, 0.3, 0.7);
  lights(
    K,
    [
      [-19, 1.2, 7.72],
      [19, 1.2, 7.72],
    ],
    0.55,
    0.1,
    ['#ffb347', '#fff0c0'],
  );
  // cabinet: steel sides with rounded shoulders, a back, a lid
  const side = [
    [-6.6, 0],
    [6.4, 0],
    [6.4, 4.6],
    [6.0, 8.4],
    [4.6, 11.9],
    [2.6, 14.4],
    [-6.6, 15.2],
  ];
  for (const s of [1, -1]) {
    A(extrude(side, -0.35, 0.35), '#d3d8da', { t: [s * 14.4, 1.6, 0], r: [0, -HP, 0] }, 0.28, 0.55);
    A(
      extrude(
        side.map(([x, y]) => [x * 1.02, y * 1.015]),
        -0.12,
        0.12,
      ),
      C.red,
      { t: [s * 14.85, 1.6, 0], r: [0, -HP, 0] },
      0.4,
    );
    A(B(0.2, 9, 0.5), '#8f979b', { t: [s * 13.9, 6.2, 5.9] }, 0.3, 0.7);
  }
  A(B(28.6, 15, 0.4), '#3b3f45', { t: [0, 9.1, -6.5] });
  A(B(29.6, 0.7, 9.4), '#d3d8da', { t: [0, 16.75, -2.2] }, 0.28, 0.55);
  A(B(30.4, 1.0, 9.8, 0.3), C.red, { t: [0, 17.5, -2.2] }, 0.4);
  // vents on the lid, where the steam comes out
  for (let i = 0; i < 6; i++) A(B(2.6, 0.3, 0.5), '#8f979b', { t: [-9 + i * 3.6, 18.1, -3.4] }, 0.3, 0.7);
  // glass front, folded up over the lid: only the frame can be seen
  const fr = spline(
    [
      [0, 16.4, 2.4],
      [0, 19.2, 4.6],
      [0, 20.4, 7.6],
    ],
    8,
  );
  for (const x of [-14.3, 0, 14.3])
    A(
      tube(
        fr.map((p) => [x, p[1], p[2]]),
        0.16,
        5,
      ),
      C.steel,
      null,
      0.25,
      0.8,
    );
  A(cyl(0.2, 28.6, 6, 0.2, 'x'), C.steel, { t: [0, 20.4, 7.6] }, 0.25, 0.8);
  A(cyl(0.16, 28.6, 6, 0.16, 'x'), C.steel, { t: [0, 18.6, 4.0] }, 0.25, 0.8);
  // the picture wall behind the band
  S(B(24, 6.6, 0.2), '#ffffff', { t: [0, 6.6, -6.1] });
  A(B(24.6, 7.2, 0.16), C.ink, { t: [0, 6.6, -6.22] });
  // top shelf: pies and rolls that have been in there since Tuesday, under heat lamps
  A(B(27.6, 0.18, 7), '#aab1b5', { t: [0, 11.0, -2.8] }, 0.3, 0.7);
  for (let i = 0; i < 9; i++) {
    const x = -12 + i * 3,
      z = -1.4;
    if (i % 3 === 1) roll(A, 2.4, 0.42, [x, 11.55, z], [0, 0.5, 0], { bite: 0, seg: 10, spots: 8, seed: 'p' + i });
    else {
      A(
        rev(
          [
            [0.8, 0],
            [1.12, 0.62],
            [1.2, 0.7],
            [1.05, 0.78],
            [0.5, 0.92],
            [0, 0.95],
          ],
          16,
        ),
        C.batter,
        { t: [x, 11.1, z] },
      );
      A(
        rev(
          [
            [1.0, 0.76],
            [0.6, 0.92],
            [0, 0.97],
          ],
          16,
        ),
        '#e0a850',
        { t: [x, 11.12, z] },
      );
      if (i % 2) A(sphere(0.36, 10, 6), C.sauce, { t: [x, 12.02, z], s: [1, 0.35, 1] }, 0.3);
    }
    A(cyl(0.05, 1.2, 5), C.iron, { t: [x, 15.6, z + 0.4] });
    A(cyl(0.55, 0.5, 10, 0.16), C.iron, { t: [x, 14.8, z + 0.4] });
    G(cyl(0.42, 0.12, 10), '#ff9d3c', { t: [x, 14.5, z + 0.4] });
  }
  // the sign, and a dial that is stuck on "hot"
  A(B(20.6, 2.5, 0.5, 0.2), C.ink, { t: [0, 19.4, -1.6] });
  letters(G, 'THE PIE WARMER', 1.66, '#ffcf6b', [0, 19.4, -1.3], 0.12);
  lights(
    K,
    [
      [-10.2, 20.62, -1.3],
      [10.2, 20.62, -1.3],
      [10.2, 18.18, -1.3],
      [-10.2, 18.18, -1.3],
    ],
    0.6,
    0.1,
    FUN,
    true,
  );
  A(cyl(1.3, 0.3, 20, 1.3, 'z'), C.ink, { t: [14.4, 6.2, 7.0] });
  A(B(0.24, 1.0, 0.2), C.white, { t: [14.7, 6.55, 7.2], r: [0, 0, -0.7] });
  // wings: two towers with a hanging line of speakers and a tall screen each
  for (const s of [1, -1]) {
    for (const [x, z] of [
      [17.2, 5.6],
      [24.6, 5.6],
      [17.2, 1.4],
      [24.6, 1.4],
    ])
      truss(A, [s * x, 0, z], [s * x, 15.6, z], 0.6, '#8f979b', { r: 0.05 });
    truss(A, [s * 16.9, 15.8, 5.6], [s * 25.0, 15.8, 5.6], 0.7, '#8f979b', { r: 0.05 });
    truss(A, [s * 16.9, 15.8, 1.4], [s * 25.0, 15.8, 1.4], 0.7, '#8f979b', { r: 0.05 });
    S(B(6.4, 9.2, 0.2), '#ffffff', { t: [s * 20.9, 9.2, 5.9] });
    A(B(6.8, 9.6, 0.3), C.ink, { t: [s * 20.9, 9.2, 5.72] });
    A(B(7.6, 3.4, 4), '#34343c', { t: [s * 20.9, 1.7, 3.4] });
    for (let k = 0; k < 9; k++) {
      const a = k * 0.05;
      A(B(1.5, 0.62, 1.0, 0.04), C.iron, { t: [s * 16.2, 13.6 - k * 0.68, 7.6 - k * k * 0.018], r: [a, 0, 0] });
    }
    for (let k = 0; k < 4; k++)
      A(B(1.7, 1.5, 1.3, 0.05), C.iron, { t: [s * (9.6 + (k % 2) * 1.8), 0.76 + Math.floor(k / 2) * 0, 8.5] });
  }
  // moving lights along the front edge of the shelf
  for (let i = 0; i < 12; i++) {
    A(B(0.5, 0.4, 0.4), C.iron, { t: [-12.1 + i * 2.2, 10.7, 0.8] });
    G(cyl(0.2, 0.16, 8, 0.24, 'z'), ['#8fd0ff', '#ff8fb0', '#ffd257'][i % 3], {
      t: [-12.1 + i * 2.2, 10.45, 1.0],
      r: [0.7, 0, 0],
    });
  }
  // the band
  const y = 1.66;
  person(A, [-4.4, y, 3.4], 0.2, 'play', { s: 1.12, shirt: '#c7352a' });
  person(A, [0, y, 4.6], 0, 'wave', { s: 1.12, shirt: '#f7f4ec' });
  person(A, [4.6, y, 3.2], -0.2, 'play', { s: 1.12, shirt: '#2f6fae' });
  person(A, [8.4, y, 1.4], -0.4, 'stand', { s: 1.12, shirt: '#e8a62c' });
  person(A, [0, y + 1.1, -2.6], 0, 'wave', { s: 1.12, shirt: '#4f7a3a' });
  for (const [x, z, col] of [
    [-4.4, 3.4, '#c7352a'],
    [4.6, 3.2, '#e8a62c'],
  ]) {
    A(B(0.42, 0.5, 0.1, 0.04), col, { t: [x + 0.08, y + 1.02, z + 0.24], r: [0, 0, 0.5] }, 0.3);
    A(B(1.0, 0.08, 0.06), C.dark, { t: [x - 0.55, y + 1.3, z + 0.26], r: [0, 0, -0.42] });
  }
  for (const x of [-4.4, 0, 4.6]) {
    A(cyl(0.025, 1.5, 5), C.iron, { t: [x, y + 0.75, 5.5] });
    A(sphere(0.08, 6, 4), C.steel, { t: [x, y + 1.6, 5.42] });
  }
  A(B(5, 1.0, 3.6), '#4a4a54', { t: [0, y + 0.5, -2.4] });
  A(cyl(0.66, 0.6, 16, 0.66, 'z'), C.aqua, { t: [0, y + 1.7, -1.5] });
  A(cyl(0.6, 0.62, 16, 0.6, 'z'), C.white, { t: [0, y + 1.7, -1.5] });
  for (const [x, z, h] of [
    [-0.9, -1.7, 1.0],
    [0.9, -1.7, 1.0],
    [-1.3, -2.6, 0.8],
    [1.3, -2.5, 0.8],
  ])
    A(cyl(0.34, 0.4, 12), C.aqua, { t: [x, y + 1.1 + h, z] });
  for (const x of [-1.7, 1.7]) A(cyl(0.5, 0.03, 14), C.gold, { t: [x, y + 2.7, -1.9], r: [0.2, 0, 0.1] }, 0.25, 0.8);
  for (const x of [-7.6, -6.0, 6.2]) A(B(1.3, 1.3, 0.8, 0.05), C.iron, { t: [x, y + 0.65, 0.2] });
  A(B(2.0, 0.16, 0.7), C.ink, { t: [8.4, y + 1.0, 2.0] });
  A(B(1.8, 0.06, 0.4), C.white, { t: [8.4, y + 1.1, 2.1] });
  // stairs at the side
  for (let i = 0; i < 5; i++) A(B(2, 0.3, 0.4), '#4a4a54', { t: [-17.6, 0.15 + i * 0.3, 9.4 - i * 0.4] });
});
/** Second stage: a woolshed of corrugated iron with the band on the tray of an old ute. Front +z. */
put('shedstage', ({ A, G, K, R }) => {
  A(B(20, 0.9, 11), C.wood, { t: [0, 0.45, 0] });
  every(9, (i, f) => A(B(0.06, 0.94, 11.04), C.dark, { t: [lerp(-9, 9, f), 0.46, 0] }));
  const post_ = (x, z, h) => A(cyl(0.2, h, 7, 0.17), C.dark, { t: [x, h / 2, z] });
  for (const x of [-9.6, 9.6]) for (const z of [-5.2, 0, 5.2]) post_(x, z, 7.2);
  for (const s of [1, -1])
    A(iron(11, 6.4, 14, 0.1), s > 0 ? '#a0aaac' : '#93715c', { t: [s * 9.85, 4.1, 0], r: [0, HP, HP] }, 0.5, 0.3);
  for (let i = 0; i < 5; i++)
    A(
      iron(4, 6.6, 6, 0.1),
      ['#a0aaac', '#8f4d2e', '#9aa6a6', '#a96b45', '#a0aaac'][i],
      { t: [-8 + i * 4, 4.2, -5.4], r: [HP, 0, 0] },
      0.5,
      0.3,
    );
  ironRoof(A, 20.4, 12, 7.2, 2.6, '#9aa5a8', [0, 0, 0], 0.7, 26);
  // sign on the front of the roof
  A(B(13, 2.2, 0.24), '#6b3a24', { t: [0, 8.7, 5.9], r: [-0.12, 0, 0] });
  letters(G, 'THE SHED', 1.5, '#ffd257', [0, 8.72, 6.08], 0.1, [-0.12, 0, 0]);
  lights(
    K,
    [
      [-9.6, 7.0, 5.7],
      [-5, 6.6, 5.8],
      [0, 6.9, 5.8],
      [5, 6.6, 5.8],
      [9.6, 7.0, 5.7],
    ],
    0.62,
    0.1,
    [C.lamp],
  );
  // the ute that is the stage
  const y = 0.92;
  A(B(2.5, 0.9, 6.6, 0.12), '#4f86a8', { t: [0, y + 1.0, -0.4], r: [0, HP, 0] }, 0.4);
  A(B(2.3, 1.1, 1.9, 0.2), '#4f86a8', { t: [-2.0, y + 1.8, -0.4] }, 0.4);
  A(B(2.34, 0.6, 1.3), '#243036', { t: [-2.0, y + 1.96, -0.4] }, 0.2);
  for (const x of [-2.5, 2.1]) for (const z of [0.8, -1.6]) A(cyl(0.46, 0.34, 14, 0.46, 'z'), '#1c1b1d', { t: [x, y + 0.46, z] });
  person(A, [1.5, y + 1.5, -0.4], 0, 'wave', { s: 1.1, shirt: '#c7352a' });
  person(A, [-5.4, y, 2.4], 0.3, 'play', { s: 1.1, shirt: '#2b2a30' });
  person(A, [5.4, y, 2.2], -0.3, 'play', { s: 1.1, shirt: '#4f7a3a' });
  person(A, [0.4, y, 3.2], 0, 'wave', { s: 1.1, shirt: '#f7f4ec' });
  for (const [x, z] of [
    [-5.4, 2.4],
    [5.4, 2.2],
  ]) {
    A(B(0.42, 0.5, 0.1, 0.04), C.batter, { t: [x + 0.08, y + 1.0, z + 0.24], r: [0, 0, 0.5] }, 0.3);
    A(B(1.0, 0.08, 0.06), C.dark, { t: [x - 0.55, y + 1.26, z + 0.26], r: [0, 0, -0.42] });
  }
  A(cyl(0.5, 0.5, 14, 0.5, 'z'), C.red, { t: [1.5, y + 2.0, 0.6] });
  for (const x of [0.8, 2.2]) A(cyl(0.3, 0.36, 10), C.red, { t: [x, y + 2.5, 0.3] });
  A(cyl(0.42, 0.03, 12), C.gold, { t: [2.7, y + 3.0, 0.1] }, 0.25, 0.8);
  for (const x of [-8.2, 8.2]) for (let k = 0; k < 3; k++) A(B(1.7, 1.2, 1.2, 0.05), C.iron, { t: [x, y + 0.6 + k * 1.24, 3.6] });
  for (const [x, z] of [
    [-7.6, -2.6],
    [-6.6, -3.2],
    [7.2, -3],
    [6.2, -3.4],
  ])
    A(cyl(0.38, 1.0, 12, 0.38), C.steel, { t: [x, y + 0.5, z] }, 0.3, 0.7);
  // wool bales as amplifiers' furniture
  for (const [x, z, q] of [
    [-7.4, 0.4, 0.2],
    [7.4, 0.2, -0.2],
  ])
    A(B(1.3, 1.2, 1.3, 0.14), '#e9e2cf', { t: [x, y + 0.6, z], r: [0, q, 0] });
  for (let i = 0; i < 5; i++)
    G(cyl(0.18, 0.14, 8, 0.24), ['#ffb45c', '#ff8f7a', '#9fd6ff'][i % 3], { t: [-7 + i * 3.5, 6.7, 4.6], r: [0.6, 0, 0] });
});
/** Dance stage: a giant cooler with its lid open, a DJ standing on ice. Front +z. */
put('eskystage', ({ A, G, K, S }) => {
  A(B(22, 1.0, 11), '#24303c', { t: [0, 0.5, 0] });
  // tub: back and sides, the front is only a low wall
  const w = 18,
    h = 8.2;
  A(B(w, h, 0.9, 0.35), C.blue, { t: [0, 1 + h / 2, -4.6] }, 0.35);
  for (const s of [1, -1]) A(B(0.9, h, 9.4, 0.35), C.blue, { t: [s * (w / 2 - 0.2), 1 + h / 2, -0.1] }, 0.35);
  A(B(w + 0.4, 0.7, 1.2, 0.2), C.white, { t: [0, 1 + h, -4.6] }, 0.4);
  for (const s of [1, -1]) A(B(1.2, 0.7, 9.8, 0.2), C.white, { t: [s * (w / 2 - 0.2), 1 + h, -0.1] }, 0.4);
  // lid, leaning back
  A(B(w + 0.6, 1.0, 9.8, 0.35), C.white, { t: [0, h + 5.2, -7.0], r: [-1.25, 0, 0] }, 0.4);
  A(B(w - 1, 0.5, 8.4, 0.2), '#dbe9ee', { t: [0, h + 5.4, -6.4], r: [-1.25, 0, 0] }, 0.4);
  // handle
  for (const s of [1, -1])
    A(
      tube(
        [
          [s * 9.4, 4.4, -2.4],
          [s * 10.6, 4.2, -1.6],
          [s * 10.6, 4.2, 1.6],
          [s * 9.4, 4.4, 2.4],
        ],
        0.26,
        6,
      ),
      C.white,
      null,
      0.4,
    );
  S(B(14.4, 4.4, 0.2), '#ffffff', { t: [0, 5.4, -4.0] });
  letters(G, 'THE ESKY', 1.9, '#7fe0ff', [0, 13.3, -5.95], 0.14, [0.32, 0, 0]);
  // ice, lit from inside, in several sizes
  let k = 0;
  for (const [x, y, z, s] of [
    [-6.6, 2.0, -2.0, 1.9],
    [-4.6, 1.8, -2.8, 1.5],
    [-6.9, 3.6, -2.6, 1.3],
    [6.4, 2.0, -2.2, 2.0],
    [4.5, 1.7, -2.6, 1.4],
    [6.8, 3.7, -2.4, 1.4],
    [-7.0, 1.7, 1.2, 1.4],
    [7.0, 1.7, 1.0, 1.4],
    [-2.9, 1.6, 2.6, 1.2],
    [2.9, 1.6, 2.6, 1.2],
    [-1.5, 1.7, 2.2, 1.4],
    [0, 1.65, 2.5, 1.3],
    [1.5, 1.7, 2.2, 1.4],
  ])
    G(B(s, s, s, 0.16), k++ % 2 ? '#bff0ff' : '#8fdcf6', { t: [x, y, z], r: [0.12 * (k % 3), k * 0.7, 0.1 * (k % 2)] });
  // cans standing between the cubes, with nothing printed on them
  for (const [x, z, c] of [
    [-3.4, -1.4, C.gold],
    [3.4, -1.2, C.red],
    [-5.0, 0.4, '#4f7a3a'],
    [5.2, 0.4, C.gold],
  ]) {
    A(cyl(0.62, 2.2, 14, 0.62), c, { t: [x, 2.1, z] }, 0.25, 0.6);
    A(cyl(0.6, 0.1, 14, 0.5), C.steel, { t: [x, 3.25, z] }, 0.25, 0.8);
  }
  A(B(4.2, 1.2, 1.0, 0.1), C.ink, { t: [0, 2.9, 0.9] });
  lights(
    K,
    [
      [-2, 2.6, 1.44],
      [2, 2.6, 1.44],
    ],
    0.35,
    0.09,
    ['#7fe0ff', '#ff6f8f'],
  );
  person(A, [0, 2.2, -0.2], 0, 'wave', { s: 1.15, shirt: '#f3c931' });
  for (const s of [1, -1]) for (let j = 0; j < 4; j++) A(B(2.0, 1.5, 1.4, 0.06), C.iron, { t: [s * 10.8, 0.76 + j * 1.52, 3.8] });
  for (const s of [1, -1])
    for (let j = 0; j < 4; j++) G(cyl(0.5, 0.06, 12, 0.5, 'z'), '#4a5a78', { t: [s * 10.8, 0.76 + j * 1.52, 4.52] });
});

// ---- rides ----------------------------------------------------------------------------------------------------------
const WHEEL = { R: 22, hub: 25.4 };
put('wheelbase', ({ A, G, K }) => {
  const h = WHEEL.hub;
  A(B(20, 0.7, 12), '#3a4a5c', { t: [0, 0.35, 0] });
  lights(
    K,
    [
      [-10, 0.55, 6.05],
      [10, 0.55, 6.05],
    ],
    0.6,
    0.1,
    FUN,
  );
  for (const z of [3.1, -3.1]) {
    for (const s of [1, -1]) truss(A, [s * 9.2, 0.6, z * 1.5], [s * 0.5, h, z], 0.9, C.white, { r: 0.09 });
    A(cyl(0.9, 0.5, 16, 0.9, 'z'), C.red, { t: [0, h, z * 1.08] });
    G(cyl(0.55, 0.2, 14, 0.55, 'z'), '#ffd257', { t: [0, h, z * 1.18] });
    for (const s of [1, -1])
      lights(
        K,
        [
          [s * 9.0, 1.2, z * 1.58],
          [s * 0.9, h - 0.8, z * 1.14],
        ],
        1.0,
        0.12,
        ['#ffd257', '#ff6f8f'],
      );
  }
  A(cyl(0.45, 6.8, 12, 0.45, 'z'), C.steel, { t: [0, h, 0] }, 0.3, 0.8);
  // platform with ticket hut and steps
  A(B(9, 0.9, 5), '#7a5a3e', { t: [0, 1.0, 2.2] });
  for (let i = 0; i < 4; i++) A(B(4, 0.26, 0.4), '#7a5a3e', { t: [0, 0.2 + i * 0.3, 6.6 - i * 0.4] });
  for (const s of [1, -1])
    A(
      tube(
        [
          [s * 4.4, 2.5, 4.6],
          [s * 2.1, 2.5, 4.6],
        ],
        0.05,
        5,
      ),
      C.steel,
    );
  A(B(2.2, 2.6, 2.2, 0.06), C.red, { t: [8.2, 2.0, 5.4] });
  awning(
    A,
    A,
    2.8,
    [
      [4.0, 4.1],
      [7.1, 3.3],
    ],
    C.white,
    C.red,
    7,
    8.2,
    0.2,
  );
});
/** Drawn around its middle, turning about z. */
put('wheelring', ({ A, G, K }) => {
  const { R } = WHEEL,
    N = 20;
  for (const z of [1.7, -1.7]) {
    const c = (r) => circle(0, 0, r, 80).map(([x, y]) => [x, y, z]);
    A(tube(c(R), 0.13, 5, true), C.white, null, 0.4, 0.3);
    A(tube(c(R - 1.7), 0.1, 5, true), C.red, null, 0.4, 0.3);
    A(tube(c(R * 0.5), 0.09, 5, true), C.white, null, 0.4, 0.3);
    lights(K, c(R + 0.1), 0.86, 0.13, FUN, true);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU,
        p = [Math.cos(a), Math.sin(a)];
      A(
        tube(
          [
            [p[0] * 0.6, p[1] * 0.6, z * 0.9],
            [p[0] * R, p[1] * R, z],
          ],
          0.07,
          4,
        ),
        i % 2 ? C.white : C.gold,
        null,
        0.4,
        0.3,
      );
      if (i % 2 === 0)
        lights(
          K,
          [
            [p[0] * 3, p[1] * 3, z * 1.05],
            [p[0] * (R - 2.4), p[1] * (R - 2.4), z * 1.05],
          ],
          1.35,
          0.1,
          ['#ffe7b0', '#7fe0ff'],
        );
    }
  }
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    A(cyl(0.08, 3.6, 5, 0.08, 'z'), C.steel, { t: [Math.cos(a) * R, Math.sin(a) * R, 0] }, 0.4, 0.5);
  }
  // a smiling fried egg in the middle
  A(cyl(2.7, 0.2, 24, 2.7, 'z'), C.white, { t: [0, 0, 2.1] });
  A(sphere(1.35, 16, 10), C.yellow, { t: [0, 0, 2.2], s: [1, 1, 0.5] }, 0.35);
  A(cyl(2.7, 0.2, 24, 2.7, 'z'), C.white, { t: [0, 0, -2.1] });
  A(sphere(1.35, 16, 10), C.yellow, { t: [0, 0, -2.2], s: [1, 1, 0.5] }, 0.35);
});
/** A cup of chips to sit in; hangs from its pivot. */
put('chipcab', ({ A, T, G }) => {
  A(
    tube(
      [
        [-1.05, -1.55, 0],
        [-0.95, -0.4, 0],
        [0, 0, 0],
        [0.95, -0.4, 0],
        [1.05, -1.55, 0],
      ],
      0.06,
      5,
    ),
    C.steel,
    null,
    0.4,
    0.5,
  );
  const M = [new Mesh(), new Mesh()];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      b = ((i + 1) / 12) * TAU,
      p = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r];
    M[i % 2].add(sheet([p(a, 0.8, -3.1), p(b, 0.8, -3.1), p(b, 1.18, -1.8), p(a, 1.18, -1.8)]), null);
  }
  A(M[0], C.white, null, 0.7);
  T(M[1], '#ffffff');
  A(cyl(0.8, 0.1, 12), C.dark, { t: [0, -3.08, 0] });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72;
    if (Math.abs(Math.cos(a)) > 0.84) continue;
    A(B(0.17, 1.25, 0.17), i % 2 ? C.gold : '#f0c255', {
      t: [Math.sin(a) * 0.82, -1.62, Math.cos(a) * 0.82],
      r: [Math.cos(a) * 0.2, a, -Math.sin(a) * 0.22],
    });
  }
  person(A, [-0.36, -2.55, -0.1], 0, 'sit');
  person(A, [0.36, -2.55, -0.1], 0, 'up');
  G(bulb(0.1), '#ffe2a6', { t: [0, -0.14, 0] });
});
/** Drop tower. The mast stands still, the beast that hugs it does not. */
put('droptower', ({ A, G, K }) => {
  A(cyl(6.4, 0.8, 24, 6.0), '#3a4a5c', { t: [0, 0.4, 0] });
  lights(K, ringPath(6.3, 0.72, 40), 0.7, 0.1, FUN, true);
  truss(A, [0, 0.6, 0], [0, 47, 0], 2.3, '#e8e2d2', { n: 26, r: 0.13 });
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
        [x, 46.4, z],
      ],
      1.15,
      0.12,
      ['#8fe08a', '#fff3d0', '#ffd257'],
    );
  // a crown of gum leaves
  A(cyl(2.6, 0.8, 16, 2.9), C.bottle, { t: [0, 47.3, 0] });
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = 1.2 + (i % 4) * 0.5;
    A(sphere(1.1, 7, 5), i % 2 ? C.leaf : C.gum, { t: [Math.sin(a) * r, 48.2 + (i % 5) * 0.5, Math.cos(a) * r], s: [1, 0.8, 1] });
  }
  G(bulb(0.4), '#ff5a46', { t: [0, 51.4, 0] });
  A(B(10, 1.9, 0.3), C.bottle, { t: [0, 4.0, 5.6], r: [-0.08, 0, 0] });
  letters(G, 'THE DROP BEAR', 0.98, '#ffd257', [0, 4.0, 5.82], 0.08, [-0.08, 0, 0]);
  for (const s of [1, -1]) A(cyl(0.12, 4, 6), C.steel, { t: [s * 4.6, 2, 5.5] });
});
/** The ride car: four rows of seats and a large grey animal that is only pretending to sleep. Origin at seat height. */
put('dropbear', ({ A, G }) => {
  const fur = '#8d9298',
    fur2 = '#e6e3da';
  for (const [w, d] of [
    [5.4, 0.3],
    [0.3, 5.4],
  ])
    for (const s of [1, -1]) A(B(w, 0.5, d, 0.06), C.red, { t: [d < 1 ? 0 : s * 2.55, 0.3, d < 1 ? s * 2.55 : 0] });
  let k = 0;
  for (let q = 0; q < 4; q++) {
    const a = (q * PI) / 2;
    if (q === 2) continue;
    for (let i = 0; i < 4; i++) {
      const o = -1.8 + i * 1.2,
        x = Math.sin(a) * 2.9 + Math.cos(a) * o,
        z = Math.cos(a) * 2.9 - Math.sin(a) * o;
      A(B(0.9, 1.5, 0.3, 0.1), k % 2 ? C.gold : C.bottle, {
        t: [x - Math.sin(a) * 0.2, 0.9, z - Math.cos(a) * 0.2],
        r: [0, a, 0],
      });
      A(B(0.9, 0.3, 0.8, 0.1), k % 2 ? C.gold : C.bottle, {
        t: [x + Math.sin(a) * 0.2, 0.2, z + Math.cos(a) * 0.2],
        r: [0, a, 0],
      });
      person(A, [x + Math.sin(a) * 0.1, 0.34, z + Math.cos(a) * 0.1], a, 'up');
      k++;
    }
  }
  // the bear, on the back, looking over the edge
  A(sphere(2.5, 18, 12), fur, { t: [0, 2.4, -3.2], s: [1, 1.25, 0.8] }, 0.95);
  A(sphere(1.7, 14, 9), fur2, { t: [0, 1.9, -4.5], s: [0.9, 1.1, 0.55] }, 0.95);
  A(sphere(2.05, 18, 12), fur, { t: [0, 6.2, -3.4], s: [1.12, 0.95, 0.95] }, 0.95);
  for (const s of [1, -1]) {
    A(sphere(1.05, 12, 8), fur, { t: [s * 2.15, 7.5, -3.2], s: [1, 1, 0.55] }, 0.95);
    A(sphere(0.72, 10, 7), fur2, { t: [s * 2.2, 7.5, -3.55], s: [1, 1, 0.5] }, 0.95);
    G(sphere(0.26, 9, 6), '#ff4a34', { t: [s * 0.82, 6.6, -5.12] });
    // arms around the mast
    A(
      tube(
        spline(
          [
            [s * 2.2, 3.9, -3.0],
            [s * 2.9, 4.1, -1.2],
            [s * 2.3, 4.2, 0.7],
            [s * 1.2, 4.2, 1.7],
          ],
          8,
        ),
        [0.85, 0.8, 0.76, 0.74, 0.72, 0.7, 0.68, 0.62, 0.55].slice(0, 9),
        8,
      ),
      fur,
      null,
      0.95,
    );
    A(
      tube(
        spline(
          [
            [s * 1.6, 0.9, -3.4],
            [s * 2.6, 0.6, -2.2],
            [s * 2.2, 0.9, -1.2],
          ],
          6,
        ),
        0.75,
        7,
      ),
      fur,
      null,
      0.95,
    );
    for (let i = 0; i < 4; i++)
      A(cyl(0.1, 0.55, 6, 0.02), C.ink, { t: [s * (0.55 + i * 0.05), 3.95 + i * 0.24, 2.1], r: [HP, 0, s * 0.5] });
  }
  A(sphere(0.62, 12, 8), C.ink, { t: [0, 6.05, -5.35], s: [0.8, 1.15, 0.7] }, 0.35);
  A(B(1.3, 0.12, 0.2), '#5b2a26', { t: [0, 5.15, -5.0] });
  for (const s of [1, -1]) A(cyl(0.15, 0.5, 6, 0.02), C.white, { t: [s * 0.45, 4.95, -5.12], r: [PI, 0, 0] });
});
/** Swing ride: a rotary clothesline for giants. */
put('hoistpole', ({ A, G, K }) => {
  A(cyl(8.2, 0.6, 32, 8.0), '#6d8f5a', { t: [0, 0.3, 0] });
  lights(K, ringPath(8.15, 0.52, 48), 0.75, 0.1, FUN, true);
  A(cyl(0.55, 13.4, 14, 0.45), C.zinc, { t: [0, 7.2, 0] }, 0.35, 0.6);
  A(cyl(0.75, 2.6, 14, 0.75), C.zinc, { t: [0, 5.6, 0] }, 0.35, 0.6);
  A(cyl(0.6, 0.8, 12, 0.6, 'x'), C.iron, { t: [0.9, 5.2, 0] });
  A(
    tube(
      [
        [1.3, 5.2, 0],
        [1.6, 5.2, 0],
        [1.6, 3.9, 0.7],
        [2.1, 3.9, 0.7],
      ],
      0.11,
      6,
    ),
    C.iron,
  );
  A(cyl(1.5, 1.0, 16, 1.2), C.red, { t: [0, 1.1, 0] });
  A(B(8, 1.7, 0.28), C.navy, { t: [0, 3.4, 8.2], r: [-0.06, 0, 0] });
  letters(G, 'SPIN CYCLE', 0.96, '#ffd257', [0, 3.42, 8.4], 0.08, [-0.06, 0, 0]);
  for (const s of [1, -1]) A(cyl(0.11, 3.2, 6), C.steel, { t: [s * 3.6, 1.6, 8.1] });
});
/** The turning top with the washing. Origin where it sits on the pole. */
put('hoisttop', ({ A, G, K, R }) => {
  const R1 = 9.4;
  A(cyl(0.8, 1.1, 14, 0.8), C.zinc, { t: [0, 0.2, 0] }, 0.35, 0.6);
  A(sphere(0.6, 12, 8), C.red, { t: [0, 1.0, 0] });
  const arm = [];
  for (let q = 0; q < 4; q++) {
    const a = (q * PI) / 2 + PI / 4,
      e = [Math.sin(a) * R1, 1.5, Math.cos(a) * R1];
    arm.push(e);
    A(tube([[Math.sin(a) * 0.5, 0.1, Math.cos(a) * 0.5], e], 0.15, 6), C.zinc, null, 0.35, 0.6);
    A(
      tube(
        [
          [0, -1.8, 0],
          [e[0] * 0.55, 0.86, e[2] * 0.55],
        ],
        0.09,
        5,
      ),
      C.zinc,
      null,
      0.35,
      0.6,
    );
    lights(
      K,
      [
        [Math.sin(a) * 1, 0.36, Math.cos(a) * 1],
        [e[0], e[1] + 0.2, e[2]],
      ],
      0.7,
      0.1,
      FUN,
    );
  }
  for (const f of [1, 0.78, 0.56, 0.34])
    for (let q = 0; q < 4; q++) {
      const a = arm[q],
        b = arm[(q + 1) % 4],
        y = lerp(0.12, 1.5, f);
      A(
        tube(
          [
            [a[0] * f, y, a[2] * f],
            [b[0] * f, y, b[2] * f],
          ],
          0.03,
          3,
        ),
        C.white,
      );
    }
  // washing on the outer line: shirts, towels, one very large pair of undies
  const hang = (q, f, k, i) => {
    const a = arm[q],
      b = arm[(q + 1) % 4],
      y = lerp(0.12, 1.5, k),
      x = lerp(a[0], b[0], f) * k,
      z = lerp(a[2], b[2], f) * k,
      ry = Math.atan2(b[0] - a[0], b[2] - a[2]) - HP;
    const add = (pts, col) =>
      A(sheet(pts.map(([u, v]) => [u, v, 0.02 * Math.sin(u * 5)])), col, { t: [x, y, z], r: [0, ry, 0] }, 0.95);
    if (i % 4 === 0) {
      add(
        [
          [-0.9, 0],
          [-1.05, -0.5],
          [-0.35, -1.05],
          [0.35, -1.05],
          [1.05, -0.5],
          [0.9, 0],
        ],
        C.white,
      );
      add(
        [
          [-0.9, 0.01],
          [-0.9, -0.16],
          [0.9, -0.16],
          [0.9, 0.01],
        ],
        C.galah,
      );
    } else if (i % 4 === 1)
      add(
        [
          [-0.55, 0],
          [-0.55, -1.7],
          [0.55, -1.7],
          [0.55, 0],
        ],
        ['#7fb9d6', '#e8a62c', '#d9537c'][q % 3],
      );
    else if (i % 4 === 2) {
      const c = ['#c7352a', '#4f7a3a', '#2f6fae'][(q + i) % 3];
      add(
        [
          [-0.5, 0],
          [-0.5, -1.3],
          [0.5, -1.3],
          [0.5, 0],
        ],
        c,
      );
      add(
        [
          [-0.5, 0],
          [-1.0, -0.5],
          [-0.8, -0.75],
          [-0.5, -0.45],
        ],
        c,
      );
      add(
        [
          [0.5, 0],
          [0.5, -0.45],
          [0.8, -0.75],
          [1.0, -0.5],
        ],
        c,
      );
    } else
      for (const s of [0.16, -0.16])
        add(
          [
            [s - 0.12, 0],
            [s - 0.12, -0.8],
            [s + 0.3, -0.8],
            [s + 0.3, -0.6],
            [s + 0.12, -0.55],
            [s + 0.12, 0],
          ],
          C.cream,
        );
  };
  let i = 0;
  for (let q = 0; q < 4; q++) for (const f of [0.2, 0.5, 0.8]) hang(q, f, 0.7, i++);
});
/** One chair of the swing ride with its chains; the pivot is at the top. */
put('hoistseat', ({ A, T }) => {
  for (const s of [1, -1])
    A(
      tube(
        [
          [0, 0, 0],
          [s * 0.36, -5.1, 0.02],
        ],
        0.022,
        3,
      ),
      C.steel,
    );
  T(B(0.78, 0.1, 0.6, 0.03), '#ffffff', { t: [0, -6.0, 0.06] });
  T(B(0.78, 0.8, 0.1, 0.03), '#ffffff', { t: [0, -5.6, -0.24] });
  for (const s of [1, -1]) A(B(0.05, 0.9, 0.5), C.steel, { t: [s * 0.4, -5.55, 0.02] });
  person(A, [0, -5.95, 0], 0, 'up');
});
/** Swinging boat: an aluminum dinghy that has seen worse. */
put('tinnyframe', ({ A, G, K }) => {
  A(B(13, 0.6, 9), '#2f5f86', { t: [0, 0.3, 0] });
  lights(
    K,
    [
      [-6.4, 0.5, 4.55],
      [6.4, 0.5, 4.55],
    ],
    0.6,
    0.1,
    FUN,
  );
  for (const z of [3.6, -3.6]) {
    for (const s of [1, -1]) truss(A, [s * 5.6, 0.5, z], [s * 0.25, 11, z], 0.7, C.white, { r: 0.08 });
    for (const s of [1, -1])
      lights(
        K,
        [
          [s * 5.4, 1, z + Math.sign(z) * 0.5],
          [s * 0.5, 10.6, z + Math.sign(z) * 0.5],
        ],
        0.8,
        0.1,
        ['#7fe0ff', '#fff3d0'],
      );
  }
  A(cyl(0.28, 8.2, 10, 0.28, 'z'), C.steel, { t: [0, 11, 0] }, 0.3, 0.7);
  A(B(7, 1.5, 0.26), C.aqua, { t: [0, 12.3, 3.9] });
  letters(G, 'THE TINNY', 0.9, '#ffffff', [0, 12.3, 4.1], 0.08);
});
put('tinny', ({ A, T, R }) => {
  // hangs from its pivot, keel 9.4 m below; length along x
  for (const s of [1, -1])
    for (const z of [1.2, -1.2])
      A(
        tube(
          [
            [0, 0, z * 1.6],
            [s * 3.2, -7.6, z],
          ],
          0.1,
          5,
        ),
        C.steel,
        null,
        0.35,
        0.6,
      );
  const rows = [];
  const m = new Mesh(),
    N = 12;
  for (let i = 0; i <= N; i++) {
    const f = i / N,
      x = lerp(-5, 5.4, f),
      w = 1.7 * Math.pow(Math.sin(Math.min(1, 1.08 - f * 0.98) * HP), 0.7),
      k = -9.3 + Math.pow(Math.max(0, f - 0.55) / 0.45, 2) * 1.3,
      top = -7.7 + Math.pow(Math.abs(f - 0.4), 2) * 1.7;
    rows.push(
      [
        [x, top, w],
        [x, lerp(k, top, 0.35), w * 0.86],
        [x, k, 0],
        [x, lerp(k, top, 0.35), -w * 0.86],
        [x, top, -w],
      ].map((p) => m.vert(p, [0, 0, 0])),
    );
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 4; j++) {
      m.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
      m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
    }
  A(m.smooth(30), C.steel, null, 0.3, 0.6);
  for (const s of [1, -1])
    A(
      tube(
        rows.map((r, i) => {
          const f = i / N,
            w = 1.7 * Math.pow(Math.sin(Math.min(1, 1.08 - f * 0.98) * HP), 0.7);
          return [lerp(-5, 5.4, f), -7.7 + Math.pow(Math.abs(f - 0.4), 2) * 1.7, s * w];
        }),
        0.1,
        5,
      ),
      C.red,
      null,
      0.4,
    );
  for (let i = 0; i < 5; i++) {
    const x = -3.4 + i * 1.6;
    A(B(0.5, 0.12, 2.6), C.wood, { t: [x, -8.3, 0] });
    for (const z of [0.7, -0.7]) person(A, [x, -8.24, z], i > 2 ? -HP : HP, i % 2 ? 'up' : 'sit');
  }
  A(B(0.7, 1.1, 0.6, 0.12), C.iron, { t: [-5.4, -7.6, 0] });
  A(B(0.3, 1.3, 0.2), C.iron, { t: [-5.5, -8.7, 0] });
  A(
    tube(
      [
        [3.6, -8, 0.6],
        [5.2, -5.4, 1.2],
      ],
      0.03,
      3,
    ),
    C.dark,
  );
});
/** Billy-can cups around a campfire. */
put('billybase', ({ A, G, K }) => {
  A(cyl(8.6, 0.5, 36, 8.5), '#7a4a32', { t: [0, 0.25, 0] });
  lights(K, ringPath(8.55, 0.42, 48), 0.72, 0.1, FUN, true);
  for (let i = 0; i < 6; i++)
    A(cyl(0.24, 2.6, 7, 0.2), C.dark, {
      t: [Math.sin(i) * 0.5, 1.0, Math.cos(i) * 0.5],
      r: [0.9 * Math.cos(i), i, 0.9 * Math.sin(i)],
    });
  for (let i = 0; i < 7; i++)
    G(cyl(0.34, 1.9, 6, 0.02), i % 2 ? '#ff9d3c' : '#ffd257', {
      t: [Math.sin(i * 2.4) * 0.5, 1.5 + (i % 3) * 0.3, Math.cos(i * 2.4) * 0.5],
    });
  ring(10, 1.6, (a, x, z) => A(sphere(0.4, 6, 4), C.grey, { t: [x, 0.6, z] }));
  for (const s of [1, -1]) A(cyl(0.12, 4.4, 6), C.wood, { t: [s * 4, 2.2, 8.6] });
  A(B(8.6, 1.3, 0.24), C.dark, { t: [0, 4.2, 8.6] });
  letters(G, 'BILLY TEACUPS', 0.76, '#ffd257', [0, 4.2, 8.76], 0.07);
});
put('billycup', ({ A, T }) => {
  A(cyl(1.5, 0.2, 18, 1.5), C.iron, { t: [0, 0.1, 0] });
  A(
    rev(
      [
        [1.25, 0.2],
        [1.32, 0.3],
        [1.32, 1.3],
        [1.38, 1.36],
        [1.24, 1.36],
        [1.22, 0.5],
        [0, 0.45],
      ],
      20,
    ),
    C.zinc,
    null,
    0.35,
    0.6,
  );
  T(
    rev(
      [
        [1.335, 0.55],
        [1.335, 1.05],
      ],
      20,
    ),
    '#ffffff',
  );
  A(
    tube(
      spline(
        [
          [-1.32, 1.2, 0],
          [-1.0, 2.3, 0],
          [0, 2.75, 0],
          [1.0, 2.3, 0],
          [1.32, 1.2, 0],
        ],
        12,
      ),
      0.05,
      5,
    ),
    C.iron,
  );
  A(cyl(0.3, 0.9, 10, 0.3), C.steel, { t: [0, 0.9, 0] }, 0.3, 0.7);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    person(A, [Math.sin(a) * 0.8, 0.62, Math.cos(a) * 0.8], a + PI, i ? 'sit' : 'up');
  }
});
/** Dodgem hall. The floor is empty; the utes are single props. */
put('dodgemhall', ({ A, G, K, T }) => {
  const w = 27,
    d = 17;
  A(B(w + 2, 0.5, d + 2), '#3d4654', { t: [0, 0.25, 0] });
  A(B(w - 1, 0.06, d - 1), '#6e7780', { t: [0, 0.53, 0] }, 0.35, 0.5);
  for (const s of [1, -1]) {
    A(B(w, 0.45, 0.4, 0.1), C.red, { t: [0, 0.75, (s * d) / 2] });
    A(B(0.4, 0.45, d, 0.1), C.red, { t: [(s * w) / 2, 0.75, 0] });
  }
  for (const x of [-13.6, -4.5, 4.5, 13.6]) for (const s of [1, -1]) A(cyl(0.18, 5.4, 8), C.white, { t: [x, 3.1, s * 8.6] });
  // roof: a shallow tent with a net under it
  const M = [new Mesh(), new Mesh()];
  for (let i = 0; i < 12; i++) {
    const x0 = -14 + (i * 28) / 12,
      x1 = x0 + 28 / 12;
    for (const s of [1, -1])
      M[i % 2].add(
        sheet([
          [x0, 5.8, s * 9],
          [x1, 5.8, s * 9],
          [x1, 8.0, 0],
          [x0, 8.0, 0],
        ]),
        null,
      );
  }
  A(M[0], C.white);
  T(M[1], C.white);
  for (const s of [1, -1])
    A(
      sheet([
        [s * 14, 5.8, -9],
        [s * 14, 5.8, 9],
        [s * 14, 8.0, 0],
      ]),
      C.white,
    );
  for (const s of [1, -1])
    lights(
      K,
      [
        [-14, 5.7, s * 9.05],
        [14, 5.7, s * 9.05],
      ],
      0.6,
      0.1,
      FUN,
    );
  A(B(12.6, 1.8, 0.3), C.navy, { t: [0, 7.4, 9.0] });
  letters(G, 'UTE DODGEMS', 1.16, '#ffd257', [0, 7.4, 9.2], 0.08);
  for (let i = 0; i < 7; i++) G(B(1.6, 0.12, 0.3), '#fff0c8', { t: [-12 + i * 4, 5.9, 0] });
});
put('dodgem', ({ A, T, G }) => {
  A(B(1.36, 0.3, 2.3, 0.14), C.iron, { t: [0, 0.2, 0] });
  T(B(1.2, 0.42, 2.1, 0.12), '#ffffff', { t: [0, 0.52, 0] });
  T(B(1.1, 0.24, 0.6, 0.1), '#ffffff', { t: [0, 0.76, 0.72] });
  A(B(1.0, 0.2, 0.8), C.dark, { t: [0, 0.74, -0.62] });
  A(
    sheet([
      [-0.5, 0.9, 0.42],
      [0.5, 0.9, 0.42],
      [0.44, 1.24, 0.3],
      [-0.44, 1.24, 0.3],
    ]),
    '#b8d6de',
    null,
    0.2,
  );
  person(A, [0, 0.62, -0.1], 0, 'sit');
  A(cyl(0.03, 4.8, 5), C.steel, { t: [0, 3.0, -0.95] });
  for (const s of [1, -1]) G(bulb(0.09), '#fff0c8', { t: [s * 0.44, 0.6, 1.08] });
});
/** Merry-go-round: floor, middle and roof. Emus and friends are single props. */
put('carobase', ({ A, G, K, T }) => {
  A(cyl(7.6, 0.6, 32, 7.5), '#5a3e52', { t: [0, 0.3, 0] });
  A(cyl(7.0, 0.1, 32, 7.0), C.pale, { t: [0, 0.63, 0] });
  A(cyl(1.7, 5.4, 12, 1.7), C.cream, { t: [0, 3.2, 0] });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    A(B(0.7, 2.4, 0.06), i % 2 ? '#bfe3ee' : C.galah, { t: [Math.sin(a) * 1.68, 3.4, Math.cos(a) * 1.68], r: [0, a, 0] }, 0.2);
  }
  const M = [new Mesh(), new Mesh()],
    n = 20;
  for (let i = 0; i < n; i++) {
    const p = (q, r, y) => [Math.sin((q / n) * TAU) * r, y, Math.cos((q / n) * TAU) * r];
    M[i % 2].add(sheet([p(i, 7.7, 5.9), p(i + 1, 7.7, 5.9), p(i + 1, 1.0, 8.5), p(i, 1.0, 8.5)]), null);
    M[(i + 1) % 2].add(sheet([p(i, 7.8, 5.0), p(i + 1, 7.8, 5.0), p(i + 1, 7.7, 5.95), p(i, 7.7, 5.95)]), null);
  }
  A(M[0], C.white);
  T(M[1], C.white);
  A(cyl(1.0, 1.1, 12, 0.3), C.gold, { t: [0, 9.0, 0] }, 0.35, 0.6);
  A(sphere(0.5, 10, 7), C.gold, { t: [0, 9.9, 0] }, 0.3, 0.7);
  lights(K, ringPath(7.86, 5.05, 48), 0.62, 0.1, FUN, true);
  lights(K, ringPath(7.86, 5.9, 48), 0.62, 0.1, FUN, true);
});
const beast = (A, T, o) => {
  // body along +z, pole through the middle; origin at the floor under the pole when it hangs lowest
  A(cyl(0.045, 4.4, 6), C.gold, { t: [0, 2.6, 0] }, 0.3, 0.7);
  o(A, T);
};
put('caroemu', ({ A, T }) =>
  beast(A, T, () => {
    A(sphere(0.55, 10, 7), '#6d5645', { t: [0, 1.5, -0.1], s: [0.75, 0.8, 1.15] });
    A(sphere(0.4, 8, 5), '#574436', { t: [0, 1.55, -0.62], s: [0.7, 0.75, 0.9] });
    A(
      tube(
        spline(
          [
            [0, 1.7, 0.4],
            [0, 2.1, 0.6],
            [0, 2.7, 0.62],
          ],
          6,
        ),
        [0.17, 0.14, 0.11, 0.1, 0.09, 0.09, 0.09],
        6,
      ),
      '#4d6d86',
    );
    A(sphere(0.15, 8, 6), '#4a3a30', { t: [0, 2.78, 0.66] });
    A(cyl(0.05, 0.24, 6, 0.01, 'z'), '#c9a14a', { t: [0, 2.76, 0.86] });
    for (const s of [1, -1])
      A(
        tube(
          [
            [s * 0.2, 1.2, 0],
            [s * 0.24, 0.8, 0.16],
            [s * 0.24, 0.35, -0.06],
            [s * 0.24, 0.32, 0.2],
          ],
          0.045,
          5,
        ),
        '#3c3029',
      );
    T(B(0.62, 0.1, 0.6, 0.04), '#ffffff', { t: [0, 1.96, -0.1] });
    person(A, [0, 1.98, -0.12], 0, 'sit');
  }),
);
put('caroroo', ({ A, T }) =>
  beast(A, T, () => {
    A(sphere(0.5, 10, 7), '#b07a4a', { t: [0, 1.25, -0.15], s: [0.8, 1.1, 0.95] });
    A(sphere(0.32, 9, 6), '#b07a4a', { t: [0, 1.75, 0.22], s: [0.85, 1.25, 0.85] });
    A(sphere(0.2, 9, 6), '#b98654', { t: [0, 2.3, 0.4], s: [0.85, 0.95, 1.35] });
    for (const s of [1, -1]) {
      A(sphere(0.09, 6, 4), '#c99a70', { t: [s * 0.13, 2.62, 0.28], s: [0.7, 2.2, 0.5] });
      A(
        tube(
          [
            [s * 0.3, 1.2, 0],
            [s * 0.34, 0.8, 0.34],
            [s * 0.32, 0.38, -0.1],
            [s * 0.32, 0.34, 0.42],
          ],
          [0.16, 0.12, 0.06, 0.05],
          6,
        ),
        '#a87146',
      );
      A(
        tube(
          [
            [s * 0.24, 1.72, 0.34],
            [s * 0.24, 1.45, 0.6],
          ],
          0.055,
          5,
        ),
        '#a87146',
      );
    }
    A(
      tube(
        spline(
          [
            [0, 0.95, -0.5],
            [0, 0.6, -1.0],
            [0, 0.55, -1.6],
          ],
          6,
        ),
        [0.17, 0.15, 0.12, 0.1, 0.08, 0.06, 0.03],
        6,
      ),
      '#a87146',
    );
    T(B(0.6, 0.12, 0.5, 0.04), '#ffffff', { t: [0, 1.62, -0.28] });
    person(A, [0, 1.62, -0.34], 0, 'up');
  }),
);
put('carowom', ({ A, T }) =>
  beast(A, T, () => {
    A(sphere(0.62, 11, 8), '#6b5748', { t: [0, 1.05, -0.1], s: [0.86, 0.8, 1.3] });
    A(sphere(0.4, 10, 7), '#74604f', { t: [0, 1.2, 0.72], s: [1, 0.85, 0.85] });
    A(sphere(0.12, 7, 5), C.ink, { t: [0, 1.16, 1.06], s: [1.4, 0.9, 0.7] });
    for (const s of [1, -1]) {
      A(sphere(0.11, 6, 4), '#6b5748', { t: [s * 0.24, 1.55, 0.62], s: [0.8, 1.2, 0.5] });
      for (const z of [0.45, -0.6]) A(cyl(0.13, 0.46, 7), '#584739', { t: [s * 0.32, 0.5, z] });
    }
    T(B(0.8, 0.1, 0.62, 0.04), '#ffffff', { t: [0, 1.5, -0.12] });
    person(A, [0, 1.52, -0.15], 0, 'sit');
  }),
);
/** Coaster train: a snake that seats twelve. */
put('snakehead', ({ A, G }) => {
  A(sphere(0.95, 14, 9), '#7a5a2e', { t: [0, 1.0, 1.5], s: [1.05, 0.62, 1.5] }, 0.5);
  A(sphere(0.8, 12, 7), '#e3c58a', { t: [0, 0.75, 1.6], s: [1.0, 0.45, 1.4] }, 0.5);
  for (const s of [1, -1]) {
    A(sphere(0.24, 8, 6), C.white, { t: [s * 0.62, 1.42, 1.9] });
    G(sphere(0.13, 7, 5), '#ff5a46', { t: [s * 0.72, 1.46, 2.06] });
    A(cyl(0.05, 0.36, 5, 0.01), C.white, { t: [s * 0.3, 0.42, 2.8], r: [PI, 0, 0] });
  }
  A(
    tube(
      [
        [0, 0.72, 2.8],
        [0, 0.66, 3.4],
        [0.2, 0.6, 3.8],
      ],
      0.05,
      4,
    ),
    C.red,
  );
  A(
    tube(
      [
        [0, 0.66, 3.4],
        [-0.2, 0.6, 3.8],
      ],
      0.05,
      4,
    ),
    C.red,
  );
  A(B(1.3, 0.5, 2.3, 0.16), '#7a5a2e', { t: [0, 0.6, 0] }, 0.5);
});
put('snakecar', ({ A, T }) => {
  A(B(1.5, 0.55, 2.25, 0.18), '#7a5a2e', { t: [0, 0.6, 0] }, 0.5);
  for (let i = 0; i < 3; i++) A(B(1.54, 0.4, 0.26, 0.08), '#c79a4c', { t: [0, 0.72, -0.8 + i * 0.8] }, 0.5);
  A(B(1.3, 0.1, 2.0), C.ink, { t: [0, 0.87, 0] });
  for (const z of [0.42, -0.6]) {
    A(B(1.3, 0.7, 0.14, 0.05), C.ink, { t: [0, 1.15, z - 0.28] });
    for (const x of [0.34, -0.34]) person(A, [x, 0.86, z - 0.1], 0, 'up');
  }
  for (const s of [1, -1]) for (const z of [0.8, -0.8]) A(cyl(0.16, 0.12, 8, 0.16, 'x'), C.iron, { t: [s * 0.62, 0.2, z] });
});
put('snaketail', ({ A }) => {
  A(
    tube(
      [
        [0, 0.7, 1.1],
        [0, 0.72, 0],
        [0, 0.8, -1.2],
        [0.1, 1.2, -2.2],
        [0, 1.9, -2.7],
      ],
      [0.62, 0.55, 0.36, 0.2, 0.05],
      9,
    ),
    '#7a5a2e',
    null,
    0.5,
  );
  for (const [z, r] of [
    [0.5, 0.62],
    [-0.4, 0.5],
    [-1.2, 0.37],
  ])
    A(cyl(r, 0.22, 10, r, 'z'), '#c79a4c', { t: [0, 0.74, z] }, 0.5);
});
/** Station of the coaster; the track runs along z through the middle at 1.1 m. */
put('snakestation', ({ A, G, K, T }) => {
  for (const s of [1, -1]) {
    A(B(3, 1.2, 14), C.wood, { t: [s * 2.6, 0.6, 0] });
    for (const z of [-6.4, 0, 6.4]) A(cyl(0.16, 5.4, 7), C.dark, { t: [s * 3.9, 2.7, z] });
  }
  ironRoof(A, 14.6, 9, 5.4, 1.7, '#b0563a', [0, 0, 0], 0.4, 16, HP);
  A(B(0.3, 1.7, 12.4), '#5b4a2a', { t: [5.1, 6.9, 0] });
  letters(G, 'THE BROWN SNAKE', 0.96, '#ffd257', [5.3, 6.9, 0], 0.08, [0, HP, 0]);
  lights(
    K,
    [
      [5.3, 5.95, -6.4],
      [5.3, 5.95, 6.4],
    ],
    0.6,
    0.1,
    FUN,
  );
});
/** Giant slide with three lanes. Comes down toward +z. */
put('slippery', ({ A, G, K, T }) => {
  const L = 22,
    H0 = 12.4,
    y = (f) => H0 * (1 - f) * 0.97 + Math.sin(f * TAU * 2.6) * 0.62 * Math.min(1, f * 5) * (1 - f * 0.5) + 0.35,
    N = 26;
  const col = ['#ffffff', '#f3c931', '#ffffff'];
  for (let k = 0; k < 3; k++) {
    const m = new Mesh();
    for (let i = 0; i < N; i++) {
      const f0 = i / N,
        f1 = (i + 1) / N,
        x0 = -3 + k * 2;
      m.add(
        sheet([
          [x0, y(f0), -L / 2 + f0 * L],
          [x0, y(f1), -L / 2 + f1 * L],
          [x0 + 2, y(f1), -L / 2 + f1 * L],
          [x0 + 2, y(f0), -L / 2 + f0 * L],
        ]),
        null,
      );
    }
    (k === 1 ? T : A)(m.smooth(40), k === 1 ? '#ffffff' : ['#d9537c', '', '#3fa7a5'][k], null, 0.35);
  }
  for (let k = 0; k <= 3; k++) {
    const pts = Array.from({ length: N + 1 }, (_, i) => [-3 + k * 2, y(i / N) + 0.16, -L / 2 + (i / N) * L]);
    A(tube(pts, 0.14, 5), C.white, null, 0.4);
    if (k % 3 === 0)
      lights(
        K,
        pts.map((p) => [p[0] * 1.05, p[1] + 0.12, p[2]]),
        0.9,
        0.1,
        FUN,
      );
  }
  for (const f of [0.0, 0.25, 0.5, 0.72])
    for (const s of [1, -1])
      truss(A, [s * 2.9, 0, -L / 2 + f * L], [s * 2.9, y(f) - 0.2, -L / 2 + f * L], 0.5, C.steel, { r: 0.05 });
  // tower with stairs at the back
  A(B(7, 0.3, 3), C.wood, { t: [0, H0, -L / 2 - 1.5] });
  for (const [x, z] of [
    [-3.3, -L / 2 - 2.8],
    [3.3, -L / 2 - 2.8],
  ])
    truss(A, [x, 0, z], [x, H0 + 3.4, z], 0.5, C.steel, { r: 0.05 });
  for (const s of [1, -1]) A(cyl(0.12, 3.4, 6), C.steel, { t: [s * 3.3, H0 + 1.7, -L / 2] });
  awning(
    A,
    T,
    7.4,
    [
      [-L / 2 - 3.1, H0 + 3.2],
      [-L / 2 - 1.4, H0 + 4.4],
      [-L / 2 + 0.3, H0 + 3.2],
    ],
    C.white,
    '#ffffff',
    8,
  );
  for (let i = 0; i < 24; i++) A(B(2, 0.12, 0.4), C.steel, { t: [4.6, 0.3 + (i * H0) / 24, -L / 2 + 9 - i * 0.46] }, 0.4, 0.5);
  A(
    tube(
      [
        [5.6, 1.2, -L / 2 + 9],
        [5.6, H0 + 1, -L / 2 - 2],
      ],
      0.05,
      4,
    ),
    C.white,
  );
  A(B(7.2, 1.5, 0.26), C.navy, { t: [0, H0 + 5.2, -L / 2 + 0.2] });
  letters(G, 'SLIPPERY DIP', 0.8, '#ffd257', [0, H0 + 5.2, -L / 2 + 0.4], 0.08);
});
/** Somebody on a sack, arms up. */
put('sackrider', ({ A, T }) => {
  T(B(0.8, 0.06, 1.3, 0.02), '#ffffff', { t: [0, 0.05, 0.1] });
  person(A, [0, 0.08, -0.1], 0, 'up');
});
/** Ghost ride inside an outhouse of the size of a house. Front +z. */
put('dunnyride', ({ A, G, K }) => {
  const wall = '#6f7c62';
  A(B(19, 0.5, 13), '#3a3a40', { t: [0, 0.25, 0.8] });
  for (let i = 0; i < 9; i++) A(B(2.05, 9.4, 0.4), i % 2 ? wall : '#7d8b6e', { t: [-8.4 + i * 2.1, 5.2, 0] });
  A(B(19, 9.4, 9), '#5d6954', { t: [0, 5.2, -4.8] });
  A(iron(20.4, 11.6, 18, 0.14), '#93715c', { t: [0, 10.6, -3.9], r: [0.14, 0, 0] }, 0.5, 0.3);
  // the big door with its moon, hanging a little open
  A(B(5, 8.2, 0.3), '#8a6240', { t: [0, 4.6, 0.36] });
  for (let i = 0; i < 4; i++) A(B(0.07, 8.0, 0.34), C.dark, { t: [-1.5 + i, 4.6, 0.38] });
  const moon = [];
  for (let i = 0; i <= 14; i++) moon.push([Math.cos(HP + (i / 14) * PI) * 0.9, Math.sin(HP + (i / 14) * PI) * 0.9]);
  for (let i = 0; i <= 14; i++) moon.push([Math.cos(HP + PI - (i / 14) * PI) * 0.42, Math.sin(HP + PI - (i / 14) * PI) * 0.9]);
  G(extrude(moon, 0, 0.1), '#ffe28a', { t: [0.2, 7.2, 0.52] });
  // way in and way out
  for (const s of [1, -1]) {
    A(B(3.2, 3.6, 0.2), '#17161a', { t: [s * 6.2, 2.3, 0.22] });
    A(
      tube(
        [
          [s * 6.2 - 1.7, 0.5, 0.36],
          [s * 6.2 - 1.7, 4.2, 0.36],
          [s * 6.2 + 1.7, 4.2, 0.36],
          [s * 6.2 + 1.7, 0.5, 0.36],
        ],
        0.16,
        5,
      ),
      C.mustard,
    );
    for (const q of [0.4, -0.4])
      A(
        tube(
          [
            [s * 6.2 + q, 0.62, 0.2],
            [s * 6.2 + q, 0.62, 5.0],
            [0, 0.62, 6.2 + q * s],
          ],
          0.06,
          4,
        ),
        C.steel,
      );
  }
  A(B(1.4, 0.9, 2.1, 0.2), C.plum, { t: [-3.0, 1.2, 5.6], r: [0, 1.1, 0] });
  person(A, [-3.1, 1.3, 5.6], 1.1, 'up');
  person(A, [-2.7, 1.3, 6.1], 1.1, 'sit');
  // the owner
  A(sphere(1.6, 14, 10), C.ink, { t: [6.2, 12.1, 0.4], s: [1, 0.95, 1.2] }, 0.3);
  A(sphere(0.85, 12, 8), C.ink, { t: [6.2, 11.7, 2.4] }, 0.3);
  A(B(0.5, 0.1, 1.9), C.red, { t: [6.2, 13.55, 0.2], r: [0.05, 0, 0] });
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++)
      A(
        tube(
          [
            [6.2 + s * 0.6, 11.9, 1.6 - i * 0.7],
            [6.2 + s * 2.1, 13.6, 2.3 - i * 1.2],
            [6.2 + s * (3.3 + (i % 2) * 0.4), 10.6, 2.9 - i * 1.7],
          ],
          0.12,
          5,
        ),
        C.ink,
        null,
        0.3,
      );
    G(bulb(0.16), '#ff4a34', { t: [6.2 + s * 0.3, 11.95, 3.1] });
  }
  A(B(12.6, 1.8, 0.3), '#241f2c', { t: [-3.2, 12.0, 1.7], r: [0, 0, 0.03] });
  for (const x of [-8.4, 1.6]) A(cyl(0.12, 2.2, 6), C.dark, { t: [x, 11.2, 1.5] });
  letters(G, 'HAUNTED DUNNY', 1.06, '#9be08a', [-3.2, 12.0, 1.92], 0.08, [0, 0, 0.03]);
  lights(
    K,
    [
      [-9.4, 10.95, 1.8],
      [3.0, 11.2, 1.8],
    ],
    0.6,
    0.1,
    ['#9be08a', '#c79bff'],
  );
});

// ---- sideshow alley -------------------------------------------------------------------------------------------------
const toys = (A, R, x0, x1, y, z, n) => {
  // rows of soft toys: round animals in loud colors
  const cols = ['#e78fa8', '#7fb9d6', '#f3c931', '#8fc07a', '#b48bd0', '#e8702a', '#f7f4ec', '#8d9298'];
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5),
      c = cols[Math.floor(R() * cols.length)];
    A(sphere(0.19, 6, 4), c, { t: [x, y + 0.18, z], s: [1, 1.1, 0.8] }, 0.95);
    A(sphere(0.15, 6, 4), c, { t: [x, y + 0.48, z + 0.03] }, 0.95);
    for (const s of [1, -1]) A(bulb(0.075), c, { t: [x + s * 0.11, y + 0.62, z] }, 0.95);
  }
};
const booth = (A, T, K, w, d, h) => {
  A(B(w, 0.14, d), C.wood, { t: [0, 0.07, 0] });
  A(B(w, h, 0.1), C.cream, { t: [0, h / 2, -d / 2] });
  for (const s of [1, -1]) A(B(0.1, h, d), C.cream, { t: [(s * w) / 2, h / 2, 0] });
  T(B(w, 1.0, 0.12), '#ffffff', { t: [0, 0.55, d / 2] });
  A(B(w + 0.2, 0.08, 0.5, 0.02), C.pale, { t: [0, 1.08, d / 2] });
  awning(
    A,
    T,
    w + 0.6,
    [
      [-d / 2 - 0.1, h + 0.55],
      [0, h + 0.95],
      [d / 2 + 0.9, h - 0.25],
    ],
    C.white,
    '#ffffff',
    9,
    0,
    0.26,
  );
  lights(
    K,
    [
      [-w / 2 - 0.2, h - 0.2, d / 2 + 0.94],
      [w / 2 + 0.2, h - 0.2, d / 2 + 0.94],
    ],
    0.42,
    0.075,
    FUN,
  );
};
/** Five clown heads that turn from side to side and have been laughing since 1958. */
put('clowns', ({ A, T, K, G, R }) => {
  booth(A, T, K, 5, 2.6, 3.1);
  toys(A, R, -2.1, 2.1, 2.05, -1.1, 8);
  A(B(4.6, 0.05, 0.4), C.wood, { t: [0, 2.0, -1.1] });
  A(B(4.6, 0.7, 0.7), C.navy, { t: [0, 0.5, 0.1] });
  for (let i = 0; i < 5; i++) {
    const x = -1.9 + i * 0.95,
      t = [0.3, -0.25, 0.1, -0.35, 0.2][i],
      f = (g, c, p, s = 1, rough = 0.5) =>
        A(
          g,
          c,
          {
            t: [x + p[0] * Math.cos(t) + p[2] * Math.sin(t), 1.35 + p[1], 0.1 - p[0] * Math.sin(t) + p[2] * Math.cos(t)],
            r: [0, t, 0],
            s,
          },
          rough,
        );
    A(cyl(0.12, 0.4, 7), C.white, { t: [x, 1.0, 0.1] });
    f(sphere(0.27, 12, 9), C.white, [0, 0, 0], [1, 1.12, 1]);
    f(sphere(0.12, 9, 6), '#5b1c1c', [0, -0.12, 0.2], [1.15, 1.3, 0.7]);
    f(
      tube(
        circle(0, 0, 0.14, 12, 0.16).map(([a, b]) => [a, b, 0]),
        0.032,
        5,
        true,
      ),
      C.red,
      [0, -0.12, 0.26],
    );
    f(sphere(0.055, 7, 5), C.red, [0, 0.05, 0.29]);
    for (const s of [1, -1]) {
      f(bulb(0.035), C.ink, [s * 0.1, 0.12, 0.25]);
      f(sphere(0.1, 7, 5), ['#e8702a', '#3fa7a5', '#d9537c', '#f3c931', '#6d4a86'][i], [s * 0.27, 0.1, -0.02]);
    }
    f(cyl(0.17, 0.36, 9, 0.01), ['#2f6fae', '#d9537c', '#f3c931', '#c7352a', '#4f7a3a'][i], [0, 0.42, -0.02]);
  }
  A(B(4.2, 0.66, 0.1), C.red, { t: [0, 3.9, 1.5] });
  letters(G, 'OPEN WIDE', 0.42, '#fff3d0', [0, 3.9, 1.58], 0.04);
});
/** A game with prizes. The tint decides whose it is. */
put('game', ({ A, T, K, R }) => {
  booth(A, T, K, 4.4, 2.6, 2.9);
  for (const y of [1.0, 1.72, 2.44]) {
    A(B(4.1, 0.05, 0.42), C.wood, { t: [0, y, -1.02] });
    toys(A, R, -1.85, 1.85, y, -1.02, 8);
  }
  for (let i = 0; i < 3; i++)
    for (let k = 0; k <= i; k++)
      for (const s of [-1.1, 1.1]) A(cyl(0.09, 0.2, 7), C.steel, { t: [s + (k - i / 2) * 0.2, 1.62 - i * 0.2, -0.2] }, 0.3, 0.7);
  A(B(3.6, 0.06, 0.4), C.wood, { t: [0, 1.1, -0.2] });
  toys(A, R, -1.9, 1.9, 2.45, 1.0, 5);
  person(A, [0.3, 0.14, 0.5], 0, 'wave', { shirt: C.red });
});
put('duckpond', ({ A, T, K, G }) => {
  A(
    rev(
      [
        [2.6, 0],
        [2.6, 0.8],
        [2.3, 0.86],
        [2.3, 0.66],
        [0, 0.66],
      ],
      20,
    ),
    C.white,
  );
  T(
    rev(
      [
        [2.62, 0.2],
        [2.62, 0.62],
      ],
      20,
    ),
    '#ffffff',
  );
  A(cyl(2.28, 0.03, 20), '#4fb2cf', { t: [0, 0.74, 0] }, 0.12);
  ring(9, 1.6, (a, x, z, i) => {
    const r = i % 2 ? 1 : 0.62;
    A(sphere(0.17, 7, 5), C.yellow, { t: [x * r, 0.86, z * r], s: [0.9, 0.75, 1.25], r: [0, a, 0] });
    A(sphere(0.1, 6, 4), C.yellow, { t: [x * r + Math.sin(a) * 0.14, 1.05, z * r + Math.cos(a) * 0.14] });
    A(bulb(0.05), C.orange, { t: [x * r + Math.sin(a) * 0.25, 1.04, z * r + Math.cos(a) * 0.25] });
  });
  ring(6, 2.5, (a, x, z) => A(cyl(0.06, 3.1, 6), C.white, { t: [x, 1.55, z] }));
  parasol(A, T, 3.2, 3.1, 1.2, C.white, '#ffffff', 12, [0, 0, 0], 0.4);
  lights(K, ringPath(3.24, 2.75, 24), 0.5, 0.075, FUN, true);
});
/** Swing the mallet, ring the bell. */
put('striker', ({ A, T, G, K }) => {
  A(B(2.6, 0.3, 2.6), C.wood, { t: [0, 0.15, 0] });
  A(B(1.0, 8.6, 0.3, 0.05), C.cream, { t: [0, 4.5, -0.8] });
  T(B(0.5, 8.0, 0.32), '#ffffff', { t: [0, 4.4, -0.78] });
  lights(
    K,
    [
      [-0.58, 0.8, -0.66],
      [-0.58, 8.6, -0.66],
    ],
    0.42,
    0.08,
    ['#ff6f8f', '#ffd257'],
  );
  lights(
    K,
    [
      [0.58, 0.8, -0.66],
      [0.58, 8.6, -0.66],
    ],
    0.42,
    0.08,
    ['#ffd257', '#ff6f8f'],
  );
  A(sphere(0.46, 12, 8), C.gold, { t: [0, 9.1, -0.7], s: [1, 0.8, 1] }, 0.25, 0.8);
  A(cyl(0.34, 0.24, 12), C.red, { t: [0, 0.42, 0.7] });
  // the target is a mosquito
  A(sphere(0.2, 8, 6), C.ink, { t: [0, 0.68, 0.7], s: [0.7, 0.7, 1.4] });
  for (const s of [1, -1])
    A(
      sheet([
        [0, 0.78, 0.7],
        [s * 0.5, 0.95, 0.45],
        [s * 0.45, 0.92, 0.75],
      ]),
      '#dfe8ea',
    );
  A(B(2.2, 0.7, 0.12), C.navy, { t: [0, 7.1, -0.55] });
  letters(G, 'SWAT IT', 0.42, '#ffd257', [0, 7.1, -0.46], 0.04);
  A(post([1.0, 0.3, 0.9], [1.5, 1.5, 0.2], 0.05), C.pale);
  A(cyl(0.17, 0.44, 9, 0.17, 'z'), C.wood, { t: [1.52, 1.55, 0.2] });
});
/** Showbags: bags full of things nobody needs. */
put('showbags', ({ A, T, G, K, R }) => {
  A(B(9, 0.16, 5), C.wood, { t: [0, 0.08, 0] });
  A(B(9, 3.6, 0.12), C.navy, { t: [0, 1.9, -2.4] });
  for (const s of [1, -1]) A(B(0.12, 3.6, 4.8), C.navy, { t: [s * 4.45, 1.9, 0] });
  const cols = ['#d9537c', '#f3c931', '#3fa7a5', '#e8702a', '#8fc07a', '#6d4a86', '#7fb9d6', '#c7352a'];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 11; i++) {
      const c = cols[(i + j * 3) % 8],
        x = -4 + i * 0.8;
      A(B(0.56, 0.72, 0.14), c, { t: [x, 0.95 + j * 1.0, -2.2] });
      A(
        tube(
          [
            [x - 0.14, 1.31 + j * 1.0, -2.14],
            [x, 1.56 + j * 1.0, -2.14],
            [x + 0.14, 1.31 + j * 1.0, -2.14],
          ],
          0.02,
          3,
        ),
        c,
      );
      A(cyl(0.15, 0.02, 10, 0.15, 'z'), C.white, { t: [x, 0.95 + j * 1.0, -2.12] });
    }
  T(B(8.8, 1.0, 0.14), '#ffffff', { t: [0, 0.62, 2.0] });
  A(B(9, 0.08, 0.7), C.pale, { t: [0, 1.15, 2.0] });
  for (let i = 0; i < 7; i++)
    A(B(0.5, 0.62, 0.3), cols[(i * 3) % 8], { t: [-3.6 + i * 1.2, 1.5, 2.0], r: [0, (i % 3) * 0.2, 0] });
  awning(
    A,
    T,
    9.8,
    [
      [-2.6, 4.0],
      [0, 4.6],
      [3.3, 3.3],
    ],
    C.white,
    '#ffffff',
    14,
    0,
    0.3,
  );
  A(B(6.6, 1.2, 0.2), C.red, { t: [0, 5.0, 1.6] });
  letters(G, 'SHOWBAGS', 0.78, '#fff3d0', [0, 5.0, 1.74], 0.06);
  lights(
    K,
    [
      [-4.9, 3.24, 3.34],
      [4.9, 3.24, 3.34],
    ],
    0.5,
    0.08,
    FUN,
  );
  person(A, [-1.6, 0.16, 1.1], 0, 'stand', { shirt: C.yellow });
  person(A, [2, 0.16, 1.1], 0, 'wave', { shirt: C.pink });
});

// ---- food -----------------------------------------------------------------------------------------------------------
/** The stand this whole game is about. Fryer on the left, bain-marie on the right, one roll as big as a surfboard on the roof. */
put('chikostand', ({ A, T, G, R }) => {
  A(B(4.6, 0.16, 3.0), '#8a8276', { t: [0, 0.08, -0.1] });
  A(iron(4.4, 2.5, 13, 0.06), C.zinc, { t: [0, 1.42, -1.42], r: [HP, 0, 0] }, 0.5, 0.3);
  for (const s of [1, -1])
    A(iron(2.5, 2.5, 8, 0.06), s > 0 ? C.zinc : '#93715c', { t: [s * 2.18, 1.42, -0.2], r: [0, HP, HP] }, 0.5, 0.3);
  A(B(4.3, 1.0, 0.12), C.mint, { t: [0, 0.66, 1.02] });
  for (let i = 0; i < 9; i++) if (i % 2) A(B(0.48, 1.0, 0.14), C.white, { t: [-1.92 + i * 0.48, 0.66, 1.02] });
  A(B(4.7, 0.09, 0.8, 0.02), C.steel, { t: [0, 1.2, 1.12] }, 0.3, 0.6);
  for (const s of [1, -1]) A(B(0.12, 2.7, 0.12), C.white, { t: [s * 2.14, 1.4, 1.0] });
  // roof, sloping back, and a striped blind in front
  A(iron(5.0, 3.6, 14, 0.07), '#a9563a', { t: [0, 2.98, -0.25], r: [0.1, 0, 0] }, 0.5, 0.3);
  awning(
    A,
    T,
    4.9,
    [
      [1.45, 2.94],
      [2.35, 2.42],
    ],
    C.white,
    '#ffffff',
    11,
    0,
    0.18,
  );
  // menu lightbox
  G(B(4.4, 0.66, 0.1), '#ffe9b8', { t: [0, 2.52, 0.92] });
  A(B(4.5, 0.05, 0.16), C.red, { t: [0, 2.87, 0.94] });
  A(B(4.5, 0.05, 0.16), C.red, { t: [0, 2.17, 0.94] });
  letters(A, 'CHIKO ROLLS', 0.36, C.sauce, [0, 2.52, 0.99], 0.03);
  // glass warmer with today's rolls under a lamp
  A(B(1.5, 0.06, 0.6), C.steel, { t: [1.15, 1.28, 1.0] }, 0.3, 0.6);
  for (const s of [0.42, 1.88]) for (const z of [0.72, 1.28]) A(B(0.04, 0.56, 0.04), C.steel, { t: [s, 1.56, z] }, 0.3, 0.6);
  A(B(1.52, 0.06, 0.62), C.steel, { t: [1.15, 1.86, 1.0] }, 0.3, 0.6);
  G(B(1.3, 0.04, 0.4), '#ffb45c', { t: [1.15, 1.81, 1.0] });
  for (let i = 0; i < 5; i++)
    A(
      cyl(0.085, 0.46, 9, 0.085, 'z'),
      i % 2 ? C.batter : C.crust,
      { t: [0.62 + i * 0.26, 1.4, 1.0], r: [0, 0.1 * (i % 3), 0] },
      0.6,
    );
  // fryer with two baskets
  A(B(1.3, 0.5, 0.7, 0.03), C.steel, { t: [-1.2, 1.4, 0.9] }, 0.3, 0.6);
  A(B(1.1, 0.02, 0.5), '#c98f2c', { t: [-1.2, 1.63, 0.9] }, 0.15);
  for (const x of [-1.5, -0.9]) {
    A(B(0.44, 0.2, 0.4), '#7c8387', { t: [x, 1.72, 0.92] }, 0.4, 0.6);
    A(post([x, 1.8, 1.1], [x, 1.98, 1.62], 0.025), C.iron);
  }
  // sauce bottles
  for (const [x, c] of [
    [-0.3, C.sauce],
    [-0.12, '#5b2f1c'],
    [0.06, C.mustard],
  ]) {
    A(cyl(0.055, 0.24, 8), c, { t: [x, 1.37, 1.28] }, 0.35);
    A(cyl(0.05, 0.1, 8, 0.012), C.white, { t: [x, 1.54, 1.28] });
  }
  person(A, [-0.2, 0.16, 0.2], 0, 'stand', { shirt: C.white });
  // the roof ornament
  for (const x of [-1.1, 1.1]) A(cyl(0.09, 0.6, 6), C.steel, { t: [x, 3.3, -0.2] });
  roll(A, 3.7, 0.5, [0, 3.98, -0.2], [0.2, 0, 0.1], { bite: 1, seg: 12, spots: 14 });
  G(bulb(0.1), C.lamp, { t: [-2.2, 2.3, 1.5] });
  G(bulb(0.1), C.lamp, { t: [2.2, 2.3, 1.5] });
  // fly strips in the side door, and a sandwich board
  for (let i = 0; i < 5; i++) A(B(0.02, 1.9, 0.1), ['#e78fa8', '#f3c931', '#7fb9d6'][i % 3], { t: [2.24, 1.2, -0.9 + i * 0.13] });
  A(B(0.8, 1.15, 0.05), C.iron, { t: [-2.9, 0.62, 1.2], r: [-0.16, 0.3, 0] });
  for (let i = 0; i < 4; i++)
    A(B(0.5 - (i % 2) * 0.14, 0.05, 0.06), C.white, {
      t: [-2.9 + 0.01 * i, 0.95 - i * 0.18, 1.22 + i * 0.03],
      r: [-0.16, 0.3, 0],
    });
});
/** Market tent for food, drinks or hats. */
put('stall', ({ A, T, G, R }) => {
  for (const s of [1, -1]) for (const z of [1.5, -1.5]) A(cyl(0.05, 2.5, 6), C.white, { t: [s * 1.9, 1.25, z] });
  const p = 2.1,
    M = [new Mesh(), new Mesh()],
    q = [
      [-p, -1.7],
      [p, -1.7],
      [p, 1.7],
      [-p, 1.7],
    ];
  for (let i = 0; i < 4; i++) {
    const a = q[i],
      b = q[(i + 1) % 4];
    M[0].add(
      sheet([
        [a[0], 2.5, a[1]],
        [b[0], 2.5, b[1]],
        [0, 3.6, 0],
      ]),
      null,
    );
    M[1].add(
      sheet([
        [a[0], 2.5, a[1]],
        [b[0], 2.5, b[1]],
        [b[0] * 1.01, 2.18, b[1] * 1.01],
        [a[0] * 1.01, 2.18, a[1] * 1.01],
      ]),
      null,
    );
  }
  T(M[0], '#ffffff');
  A(M[1], C.white, null, 0.9);
  T(
    sheet([
      [-1.9, 0, -1.55],
      [1.9, 0, -1.55],
      [1.9, 2.4, -1.55],
      [-1.9, 2.4, -1.55],
    ]),
    '#ffffff',
  );
  A(B(3.6, 0.9, 0.7), C.cream, { t: [0, 0.45, 1.2] });
  A(B(3.8, 0.07, 0.86), C.pale, { t: [0, 0.94, 1.2] });
  const cols = ['#c7352a', '#e8a62c', '#7a9a4a', '#e8702a', '#8a5a34', '#f4e7c6'];
  for (let i = 0; i < 6; i++) {
    A(B(0.5, 0.16, 0.42), C.wood, { t: [-1.5 + i * 0.6, 1.05, 1.2] });
    A(sphere(0.2, 6, 3, HP, PI), cols[i], { t: [-1.5 + i * 0.6, 1.08, 1.2], r: [0, 0, HP], s: [1, 1, 1] });
  }
  G(bulb(0.1), C.lamp, { t: [0, 2.3, 0.6] });
  person(A, [0.4, 0, 0.3], 0, 'stand');
});
const foodTruck = (id, col, fn) =>
  put(id, (H, A) => {
    const { T, G, K } = H;
    A(B(6.2, 2.3, 2.3, 0.14), col, { t: [-0.3, 1.75, 0] }, 0.45);
    A(B(1.5, 1.7, 2.2, 0.3), col, { t: [3.4, 1.4, 0] }, 0.45);
    A(B(0.7, 0.8, 2.0, 0.1), '#22303a', { t: [3.9, 1.8, 0] }, 0.15);
    A(B(6.24, 0.34, 2.34), C.white, { t: [-0.3, 0.98, 0] });
    for (const x of [-2.2, 3.1]) for (const s of [1, -1]) A(cyl(0.42, 0.3, 12, 0.42, 'z'), '#1c1b1d', { t: [x, 0.42, s * 1.0] });
    G(B(3.6, 1.1, 0.06), '#ffdf9e', { t: [-0.4, 2.0, 1.14] });
    A(B(3.9, 0.08, 0.6), C.steel, { t: [-0.4, 1.38, 1.4] }, 0.3, 0.6);
    awning(
      A,
      T,
      4.0,
      [
        [1.14, 2.8],
        [2.35, 2.42],
      ],
      C.white,
      '#ffffff',
      9,
      -0.4,
      0.16,
    );
    person(A, [-0.9, 0.9, 0.86], 0, 'stand');
    person(A, [0.4, 0.9, 0.86], 0, 'stand', { shirt: C.white });
    lights(
      K,
      [
        [-3.3, 2.94, 1.18],
        [2.7, 2.94, 1.18],
      ],
      0.44,
      0.07,
      [C.lamp],
    );
    fn(H, A);
  });
foodTruck('truckpie', '#c7352a', (H, A) => {
  A(
    rev(
      [
        [0.95, 0],
        [1.4, 0.72],
        [1.5, 0.82],
        [1.32, 0.92],
        [0.6, 1.12],
        [0, 1.16],
      ],
      18,
    ),
    C.batter,
    { t: [-0.6, 2.9, 0] },
  );
  A(
    rev(
      [
        [1.24, 0.9],
        [0.7, 1.12],
        [0, 1.18],
      ],
      18,
    ),
    '#e0a850',
    { t: [-0.6, 2.92, 0] },
  );
  A(sphere(0.6, 12, 7), C.sauce, { t: [-0.6, 4.05, 0], s: [1, 0.3, 1] }, 0.3);
});
foodTruck('trucksnag', '#3f6e8f', (H, A) => {
  A(B(3.6, 0.3, 1.5, 0.12), '#f1e0b8', { t: [-0.5, 3.05, 0], r: [0, 0.2, 0] }, 0.95);
  A(
    tube(
      spline(
        [
          [-2.6, 3.6, 0.3],
          [-0.5, 3.42, 0],
          [1.6, 3.6, -0.3],
        ],
        10,
      ),
      0.34,
      10,
    ),
    '#8a4426',
    null,
    0.5,
  );
  A(
    tube(
      spline(
        [
          [-1.8, 3.86, 0.3],
          [-1.2, 3.84, -0.1],
          [-0.6, 3.8, 0.2],
          [0, 3.8, -0.15],
          [0.7, 3.86, 0.1],
        ],
        14,
      ),
      0.09,
      5,
    ),
    C.sauce,
    null,
    0.3,
  );
});
foodTruck('truckprawn', '#3fa7a5', (H, A) => {
  A(
    tube(
      spline(
        [
          [-2.0, 3.2, 0],
          [-1.8, 4.6, 0],
          [-0.4, 5.1, 0],
          [0.7, 4.4, 0],
          [0.9, 3.4, 0],
        ],
        14,
      ),
      [0.12, 0.3, 0.42, 0.52, 0.56, 0.58, 0.58, 0.56, 0.54, 0.5, 0.46, 0.44, 0.42, 0.4, 0.34].slice(0, 15),
      9,
    ),
    '#ee8a5c',
    null,
    0.5,
  );
  for (let i = 0; i < 5; i++)
    A(
      tube(
        [
          [-1.3 + i * 0.5, 4.5, 0.3],
          [-1.2 + i * 0.5, 3.7, 0.5],
        ],
        0.05,
        4,
      ),
      '#d86a40',
    );
  A(
    tube(
      [
        [0.9, 3.6, 0.1],
        [1.9, 4.6, 0.4],
        [2.4, 5.6, 0.2],
      ],
      0.04,
      4,
    ),
    '#d86a40',
  );
  A(
    tube(
      [
        [0.9, 3.6, -0.1],
        [2.1, 4.3, -0.4],
        [2.8, 5.0, -0.3],
      ],
      0.04,
      4,
    ),
    '#d86a40',
  );
  A(bulb(0.12), C.ink, { t: [1.1, 3.9, 0.36] });
});
foodTruck('truckcoffee', '#5b4636', (H, A) => {
  A(
    rev(
      [
        [0.62, 0],
        [0.92, 1.5],
        [0.96, 1.52],
        [0.8, 1.52],
        [0.7, 1.3],
        [0, 1.28],
      ],
      18,
    ),
    C.white,
    { t: [-0.6, 2.9, 0] },
  );
  A(cyl(0.8, 0.04, 18), '#8a5a34', { t: [-0.6, 4.2, 0] }, 0.3);
  A(sphere(0.3, 8, 5), '#f3e6d0', { t: [-0.5, 4.23, 0], s: [1, 0.12, 0.7] });
  A(
    tube(
      circle(0, 0, 0.36, 12).map(([x, y]) => [x, y, 0]),
      0.1,
      6,
      true,
    ),
    C.white,
    { t: [0.45, 3.7, 0] },
  );
});
/** Soft-serve van with a cone that is taller than the van. */
foodTruck('truckice', '#f4d7de', (H, A) => {
  A(cyl(0.1, 1.5, 14, 0.62), '#d9a860', { t: [-1.6, 3.6, 0] });
  for (let i = 0; i < 4; i++)
    A(
      rev(
        [
          [0.66 - i * 0.15, 0],
          [0.74 - i * 0.16, 0.18],
          [0.6 - i * 0.15, 0.4],
          [0, 0.4],
        ],
        14,
      ),
      C.white,
      { t: [-1.6, 4.3 + i * 0.34, 0] },
    );
  A(cyl(0.16, 0.5, 8, 0.02), C.white, { t: [-1.6, 5.8, 0], r: [0, 0, 0.3] });
  A(B(0.16, 1.1, 0.16), '#6b4030', { t: [-1.2, 5.3, 0.2], r: [0.2, 0, -0.6] });
});
/** Community sausage sizzle: a gazebo, a hot plate, a queue. */
put('sizzle', ({ A, T, G, R }) => {
  for (const s of [1, -1]) for (const z of [1.45, -1.45]) A(cyl(0.045, 2.3, 5), C.steel, { t: [s * 1.45, 1.15, z] });
  const p = 1.6;
  for (let i = 0; i < 4; i++) {
    const c = [
        [-p, -p],
        [p, -p],
        [p, p],
        [-p, p],
      ],
      a = c[i],
      b = c[(i + 1) % 4];
    T(
      sheet([
        [a[0], 2.3, a[1]],
        [b[0], 2.3, b[1]],
        [0, 3.1, 0],
      ]),
      '#ffffff',
    );
    A(
      sheet([
        [a[0], 2.3, a[1]],
        [b[0], 2.3, b[1]],
        [b[0], 2.08, b[1]],
        [a[0], 2.08, a[1]],
      ]),
      C.white,
    );
  }
  A(B(2.2, 0.08, 0.8), C.iron, { t: [0, 0.9, 0.5] });
  for (const s of [1, -1]) A(B(0.08, 0.9, 0.7), C.steel, { t: [s * 1.0, 0.45, 0.5] });
  for (let i = 0; i < 9; i++)
    A(cyl(0.05, 0.4, 6, 0.05, 'z'), i % 3 ? '#8a4426' : '#a5603a', { t: [-0.8 + i * 0.2, 0.99, 0.5], r: [0, 0.1 * (i % 3), 0] });
  A(B(1.6, 0.05, 0.7), C.white, { t: [0, 0.78, 1.5] });
  for (const s of [1, -1]) A(B(0.05, 0.78, 0.6), C.steel, { t: [s * 0.74, 0.39, 1.5] });
  for (let i = 0; i < 3; i++) A(B(0.4, 0.22, 0.22, 0.04), '#e8cf9a', { t: [-0.5 + i * 0.45, 0.92, 1.45] });
  A(cyl(0.05, 0.24, 7), C.sauce, { t: [0.72, 0.92, 1.6] }, 0.35);
  person(A, [-0.4, 0, 0], 0, 'stand', { shirt: C.red });
  person(A, [0.6, 0, -0.1], 0, 'stand');
  A(cyl(0.16, 0.56, 9), C.zinc, { t: [1.25, 0.28, 0.1] }, 0.4, 0.5);
});
/** A bar as long as the queue in front of it. */
put('bar', ({ A, T, G, K }) => {
  A(B(9, 0.14, 4), C.wood, { t: [0, 0.07, -0.3] });
  A(B(8.6, 1.08, 0.6), '#7a5a3e', { t: [0, 0.6, 1.4] });
  for (let i = 0; i < 10; i++) A(B(0.05, 1.1, 0.64), C.dark, { t: [-4 + i * 0.89, 0.6, 1.4] });
  A(B(9, 0.1, 0.9, 0.03), C.pale, { t: [0, 1.18, 1.4] }, 0.4);
  A(iron(9, 2.8, 20, 0.07), C.zinc, { t: [0, 1.5, -2.2], r: [HP, 0, 0] }, 0.5, 0.3);
  for (const x of [-4.4, 0, 4.4]) for (const z of [1.7, -2.1]) A(cyl(0.09, 3.2, 6), C.dark, { t: [x, 1.6, z] });
  A(iron(9.8, 5.2, 22, 0.08), '#a9563a', { t: [0, 3.36, -0.3], r: [-0.1, 0, 0] }, 0.5, 0.3);
  for (let i = 0; i < 6; i++) {
    A(cyl(0.05, 0.4, 6), C.gold, { t: [-2.5 + i, 1.42, 1.4] }, 0.3, 0.8);
    T(B(0.1, 0.24, 0.06, 0.02), '#ffffff', { t: [-2.5 + i, 1.72, 1.4] });
  }
  for (let i = 0; i < 7; i++) A(cyl(0.3, 0.7, 10), C.steel, { t: [-3.6 + i * 1.2, 0.5, -1.6] }, 0.3, 0.7);
  A(B(5, 0.9, 0.2), C.bottle, { t: [0, 3.95, 2.0] });
  letters(G, 'COLD ONES', 0.58, '#ffd257', [0, 3.95, 2.13], 0.05);
  lights(
    K,
    [
      [-4.8, 3.0, 2.2],
      [4.8, 3.0, 2.2],
    ],
    0.5,
    0.08,
    [C.lamp],
  );
  for (const x of [-2.6, 0.2, 2.8]) person(A, [x, 0.14, 0.5], 0, 'stand');
});
/** Table for six with a parasol. */
put('eating', ({ A, T }) => {
  A(B(1.8, 0.07, 0.86), C.pale, { t: [0, 0.76, 0] });
  for (const s of [1, -1]) {
    A(B(1.8, 0.06, 0.3), C.pale, { t: [0, 0.45, s * 0.78] });
    for (const x of [-0.7, 0.7]) A(B(0.08, 0.46, 0.08), C.wood, { t: [x, 0.23, s * 0.78] });
    for (const x of [-0.7, 0.7]) A(post([x, 0, s * 0.42], [x, 0.74, s * 0.12], 0.04, 4), C.wood);
  }
  A(cyl(0.035, 2.4, 5), C.white, { t: [0, 1.4, 0] });
  parasol(A, T, 1.6, 2.2, 0.5, C.white, '#ffffff', 8);
  for (const [x, z, c] of [
    [-0.5, 0.2, C.batter],
    [0.3, -0.2, C.red],
    [0.6, 0.2, C.white],
  ])
    A(cyl(0.08, 0.14, 6), c, { t: [x, 0.86, z] });
});
put('longtable', ({ A, T }) => {
  A(B(0.95, 0.06, 5.8), C.pale, { t: [0, 0.75, 0] });
  T(B(0.5, 0.02, 5.7), '#ffffff', { t: [0, 0.79, 0] });
  for (const s of [1, -1]) {
    A(B(0.32, 0.05, 5.8), C.pale, { t: [s * 0.85, 0.45, 0] });
    for (const z of [-2.4, 0, 2.4]) {
      A(B(0.06, 0.44, 0.24), C.steel, { t: [s * 0.85, 0.22, z] });
      A(B(0.06, 0.74, 0.06), C.steel, { t: [s * 0.36, 0.37, z] });
    }
  }
  for (let i = 0; i < 9; i++)
    A(cyl(0.07, 0.13, 6), [C.batter, C.white, C.sauce, C.yellow][i % 4], { t: [(i % 2 ? 1 : -1) * 0.2, 0.86, -2.4 + i * 0.6] });
});
put('wheelies', ({ A }) => {
  // a pair of wheelie bins, one yellow lid, one red
  for (const [x, c] of [
    [-0.42, C.yellow],
    [0.42, C.red],
  ]) {
    A(cyl(0.34, 0.92, 4, 0.42), '#3f5a48', { t: [x, 0.52, 0], r: [0, PI / 4, 0] });
    A(B(0.66, 0.08, 0.74, 0.03), c, { t: [x, 1.02, 0.02] }, 0.5);
    A(cyl(0.11, 0.6, 8, 0.11, 'x'), C.iron, { t: [x, 0.11, -0.28] });
  }
});

// ---- strings, masts, fences, signs ----------------------------------------------------------------------------------
/** Lamps over a street, 17 m from mast to mast. */
put('festoon', ({ A, G }) => {
  const y = (f) => 6.4 - Math.sin(f * PI) * 1.25;
  for (const s of [1, -1]) A(cyl(0.09, 6.5, 6, 0.07), C.dark, { t: [s * 8.5, 3.25, 0] });
  A(
    tube(
      Array.from({ length: 13 }, (_, i) => [lerp(-8.5, 8.5, i / 12), y(i / 12), 0]),
      0.018,
      3,
    ),
    C.iron,
  );
  for (let i = 1; i < 26; i++)
    G(bulb(0.1), ['#ffe2a6', '#ffc46e', '#fff0cf'][i % 3], { t: [lerp(-8.5, 8.5, i / 26), y(i / 26) - 0.12, 0] });
});
put('bunting', ({ A, T }) => {
  const y = (f) => 6.0 - Math.sin(f * PI) * 1.1;
  for (const s of [1, -1]) A(cyl(0.07, 6.1, 5, 0.05), C.white, { t: [s * 8.5, 3.05, 0] });
  A(
    tube(
      Array.from({ length: 11 }, (_, i) => [lerp(-8.5, 8.5, i / 10), y(i / 10), 0]),
      0.015,
      3,
    ),
    C.white,
  );
  for (let i = 1; i < 30; i++) {
    const x = lerp(-8.5, 8.5, i / 30),
      q = y(i / 30);
    (i % 2 ? T : A)(
      sheet([
        [x - 0.2, q, 0],
        [x + 0.2, q, 0],
        [x, q - 0.46, 0.02],
      ]),
      i % 2 ? '#ffffff' : C.white,
    );
  }
});
put('flag', ({ A, T }) => {
  A(cyl(0.05, 6.4, 6, 0.035), C.white, { t: [0, 3.2, 0] }, 0.4, 0.4);
  A(sphere(0.08, 6, 4), C.gold, { t: [0, 6.45, 0] }, 0.3, 0.7);
  const m = new Mesh();
  for (let i = 0; i < 6; i++) {
    const x0 = (i / 6) * 1.7,
      x1 = ((i + 1) / 6) * 1.7,
      w = (x) => Math.sin(x * 3.4) * 0.1 * Math.min(1, x);
    m.add(
      sheet([
        [x0, 6.3 - x0 * 0.05, w(x0)],
        [x1, 6.3 - x1 * 0.05, w(x1)],
        [x1, 5.25 - x1 * 0.05, w(x1)],
        [x0, 5.25 - x0 * 0.05, w(x0)],
      ]),
      null,
    );
  }
  T(m.smooth(60), '#ffffff');
});
put('feather', ({ A, T }) => {
  A(
    tube(
      spline(
        [
          [0, 0, 0],
          [0, 2.4, 0],
          [0.12, 3.8, 0],
          [0.7, 4.3, 0],
        ],
        10,
      ),
      0.028,
      4,
    ),
    C.iron,
  );
  T(
    sheet([
      [0.02, 0.8, 0],
      [0.86, 0.9, 0.03],
      [0.9, 3.6, 0.05],
      [0.7, 4.25, 0.02],
      [0.12, 3.8, 0],
    ]),
    '#ffffff',
  );
  A(
    sheet([
      [0.1, 1.5, 0.03],
      [0.8, 1.6, 0.06],
      [0.8, 2.0, 0.06],
      [0.1, 1.9, 0.03],
    ]),
    C.white,
  );
  A(cyl(0.3, 0.1, 10, 0.26), C.iron, { t: [0, 0.05, 0] });
});
/** Generator light tower. */
put('lightmast', ({ A, G }) => {
  A(B(1.5, 1.1, 2.4, 0.1), C.mustard, { t: [0, 0.9, 0] }, 0.5);
  for (const s of [1, -1]) A(cyl(0.3, 0.2, 10, 0.3, 'x'), '#1c1b1d', { t: [s * 0.8, 0.3, 0] });
  A(cyl(0.12, 8.2, 7, 0.08), C.steel, { t: [0, 5.2, -0.6] }, 0.4, 0.5);
  A(B(2.4, 0.12, 0.12), C.steel, { t: [0, 9.2, -0.6] });
  for (const x of [-0.95, -0.32, 0.32, 0.95]) {
    A(B(0.5, 0.42, 0.24), C.iron, { t: [x, 9.4, -0.5], r: [0.5, 0, 0] });
    G(B(0.42, 0.34, 0.06), '#f4f7ff', { t: [x, 9.34, -0.37], r: [0.5, 0, 0] });
  }
});
/** Delay tower with speakers and a camera platform. */
put('speakers', ({ A, S }) => {
  for (const [x, z] of [
    [-1.6, -1.6],
    [1.6, -1.6],
    [1.6, 1.6],
    [-1.6, 1.6],
  ])
    truss(A, [x, 0, z], [x, 10.4, z], 0.4, C.steel, { r: 0.045 });
  A(B(3.8, 0.2, 3.8), '#34343c', { t: [0, 10.4, 0] });
  A(B(3.8, 0.16, 3.8), '#34343c', { t: [0, 3.0, 0] });
  for (let k = 0; k < 6; k++)
    A(B(1.7, 0.6, 1.0, 0.04), C.iron, { t: [0, 9.6 - k * 0.66, 1.9 - k * k * 0.02], r: [k * 0.04, 0, 0] });
  A(
    sheet([
      [-1.8, 0.3, 1.82],
      [1.8, 0.3, 1.82],
      [1.8, 2.8, 1.82],
      [-1.8, 2.8, 1.82],
    ]),
    C.navy,
  );
});
/** A picture wall on a trailer. */
put('screen', ({ A, S }) => {
  A(B(3, 1.0, 2.6), '#34343c', { t: [0, 0.6, -0.4] });
  A(cyl(0.3, 3.4, 8), C.steel, { t: [0, 2.6, -0.4] }, 0.4, 0.5);
  A(B(8.4, 5.0, 0.5), C.ink, { t: [0, 6.2, -0.3] });
  S(B(8.0, 4.6, 0.1), '#ffffff', { t: [0, 6.2, 0.0] });
  for (const s of [1, -1]) A(post([s * 2.4, 0, 1.4], [s * 0.8, 1.2, 0], 0.08), C.steel);
});
/** Front-of-house: the tent of the people who do the mixing. */
put('mixer', ({ A, T, G }) => {
  A(B(7, 0.7, 5.4), '#34343c', { t: [0, 0.35, 0] });
  for (const s of [1, -1]) for (const z of [2.4, -2.4]) A(cyl(0.08, 4.4, 6), C.steel, { t: [s * 3.2, 2.2, z] });
  T(
    sheet([
      [-3.5, 4.2, 2.7],
      [3.5, 4.2, 2.7],
      [3.5, 5.0, 0],
      [-3.5, 5.0, 0],
    ]),
    '#ffffff',
  );
  T(
    sheet([
      [-3.5, 4.2, -2.7],
      [-3.5, 5.0, 0],
      [3.5, 5.0, 0],
      [3.5, 4.2, -2.7],
    ]),
    '#ffffff',
  );
  A(B(5.6, 0.12, 1.4), C.ink, { t: [0, 1.7, -0.6], r: [0.16, 0, 0] });
  G(B(4.8, 0.03, 0.9), '#6fb7d8', { t: [0, 1.79, -0.6], r: [0.16, 0, 0] });
  A(B(5.6, 1.0, 1.0), '#2b2a30', { t: [0, 1.2, -0.6] });
  for (const x of [-1.4, 1.2]) person(A, [x, 0.7, 0.6], PI, 'stand', { shirt: C.ink });
});
put('barrier', ({ A }) => {
  // crowd barrier, 2.5 m
  A(
    tube(
      [
        [-1.2, 0.12, 0],
        [-1.2, 1.06, 0],
        [1.2, 1.06, 0],
        [1.2, 0.12, 0],
        [-1.2, 0.12, 0],
      ],
      0.028,
      4,
    ),
    C.steel,
    null,
    0.4,
    0.6,
  );
  for (let i = 1; i < 11; i++) A(B(0.02, 0.92, 0.02), C.steel, { t: [-1.2 + i * 0.22, 0.58, 0] }, 0.4, 0.6);
  for (const x of [-0.9, 0.9]) A(B(0.05, 0.05, 0.6), C.steel, { t: [x, 0.04, 0] }, 0.4, 0.6);
});
/** Building-site fence with shade cloth, 3.5 m. */
put('tempfence', ({ A, T }) => {
  A(
    tube(
      [
        [-1.72, 0.1, 0],
        [-1.72, 2.0, 0],
        [1.72, 2.0, 0],
        [1.72, 0.1, 0],
      ],
      0.03,
      4,
    ),
    C.steel,
    null,
    0.4,
    0.6,
  );
  T(
    sheet([
      [-1.7, 0.2, 0],
      [1.7, 0.2, 0],
      [1.7, 1.94, 0],
      [-1.7, 1.94, 0],
    ]),
    '#ffffff',
  );
  for (const x of [-1.72, 1.72]) A(B(0.3, 0.14, 0.7, 0.03), C.orange, { t: [x, 0.07, 0] });
});
put('loo', ({ A, T }) => {
  T(B(1.1, 2.1, 1.1, 0.06), '#ffffff', { t: [0, 1.12, 0] });
  A(B(1.18, 0.16, 1.18, 0.05), C.white, { t: [0, 2.24, 0] });
  A(B(0.84, 1.8, 0.04), C.white, { t: [0, 1.08, 0.56] });
  A(B(0.12, 0.05, 0.06), C.red, { t: [0.3, 1.1, 0.6] });
  A(cyl(0.05, 0.5, 5), C.white, { t: [-0.4, 2.5, -0.4] });
});
put('ticketbooth', ({ A, T, G, K }) => {
  A(cyl(1.35, 2.7, 8, 1.35), C.white, { t: [0, 1.35, 0], r: [0, PI / 8, 0] });
  ring(8, 1.27, (a, x, z, i) => i % 2 && T(B(0.98, 2.7, 0.06), '#ffffff', { t: [x, 1.35, z], r: [0, a, 0] }), 0);
  G(B(0.8, 0.8, 0.1), '#ffe2a6', { t: [0, 1.6, 1.26] });
  A(B(1.0, 0.08, 0.4), C.pale, { t: [0, 1.14, 1.34] });
  parasol(A, T, 1.9, 2.75, 1.0, C.white, '#ffffff', 8, [0, 0, 0], 0.3);
  A(B(1.9, 0.5, 0.1), C.red, { t: [0, 2.78, 2.0] });
  letters(G, 'TICKETS', 0.3, '#fff3d0', [0, 2.78, 2.07], 0.03);
  lights(K, ringPath(1.92, 2.42, 16), 0.42, 0.06, FUN, true);
});
/** Which way to the food? All of them. */
put('waysign', ({ A, R }) => {
  A(cyl(0.11, 4.4, 7, 0.09), C.wood, { t: [0, 2.2, 0] });
  const cols = [C.yellow, C.galah, C.aqua, C.white, C.orange, C.sky];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.15 + 0.3,
      y = 4.1 - i * 0.42,
      m = extrude(
        [
          [0.05, -0.15],
          [1.35, -0.15],
          [1.62, 0],
          [1.35, 0.15],
          [0.05, 0.15],
        ],
        -0.03,
        0.03,
      );
    A(m, cols[i], { t: [0, y, 0], r: [0, a, 0] });
    for (const z of [0.05, -0.05])
      A(B(0.8, 0.07, 0.02), C.ink, {
        t: [Math.cos(a) * 0.7 + Math.sin(a) * z, y, -Math.sin(a) * 0.7 + Math.cos(a) * z],
        r: [0, a, 0],
      });
  }
});
/** Way in: two sauce bottles and the name of the party. Spans a street. */
put('gate', ({ A, G, K }) => {
  for (const [s, c] of [
    [1, C.sauce],
    [-1, '#6b3a1e'],
  ]) {
    const x = s * 8.6;
    A(
      rev(
        [
          [1.25, 0],
          [1.3, 0.2],
          [1.3, 6.2],
          [1.1, 7.2],
          [0.5, 8.1],
          [0.42, 8.6],
        ],
        22,
      ),
      c,
      { t: [x, 0, 0] },
      0.3,
    );
    A(
      rev(
        [
          [0.55, 8.5],
          [0.55, 9.2],
          [0.16, 10.8],
          [0.08, 11.2],
          [0, 11.2],
        ],
        18,
      ),
      C.white,
      { t: [x, 0, 0] },
      0.4,
    );
    A(
      rev(
        [
          [1.33, 1.7],
          [1.33, 4.9],
        ],
        22,
      ),
      C.cream,
      { t: [x, 0, 0] },
    );
    A(cyl(0.85, 0.06, 18, 0.85, 'z'), c, { t: [x, 3.3, 1.32] });
    A(cyl(0.85, 0.06, 18, 0.85, 'z'), c, { t: [x, 3.3, -1.32] });
    A(cyl(1.6, 0.4, 20, 1.5), C.dark, { t: [x, 0.2, 0] });
  }
  truss(A, [-7.4, 6.6, 0], [7.4, 6.6, 0], 0.7, C.steel, { r: 0.05 });
  truss(A, [-7.4, 8.7, 0], [7.4, 8.7, 0], 0.7, C.steel, { r: 0.05 });
  A(B(14.6, 2.3, 0.3, 0.05), C.navy, { t: [0, 7.65, 0] });
  for (const s of [1, -1]) {
    letters(G, 'THE BIG FRY-UP', 1.18, '#ffd257', [0, 7.65, s * 0.2], 0.08, [0, s > 0 ? 0 : PI, 0]);
    lights(
      K,
      [
        [-7.2, 8.92, s * 0.22],
        [7.2, 8.92, s * 0.22],
      ],
      0.5,
      0.1,
      FUN,
    );
    lights(
      K,
      [
        [-7.2, 6.4, s * 0.22],
        [7.2, 6.4, s * 0.22],
      ],
      0.5,
      0.1,
      FUN,
    );
  }
  roll(A, 5.4, 0.72, [0, 9.8, 0], [0.1, 0, 0.06], { bite: 1, seg: 16, spots: 34 });
});

// ---- camp -----------------------------------------------------------------------------------------------------------
put('tent', ({ A, T }) => {
  const m = new Mesh(),
    N = 10,
    M = 4,
    rows = [];
  for (let j = 0; j <= M; j++) {
    const e = (j / M) * HP,
      row = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      row.push(m.vert([Math.sin(a) * Math.cos(e) * 1.45, Math.sin(e) * 1.35, Math.cos(a) * Math.cos(e) * 1.75], [0, 0, 0]));
    }
    rows.push(row);
  }
  for (let j = 0; j < M; j++)
    for (let i = 0; i < N; i++) m.quad(rows[j][i], rows[j][(i + 1) % N], rows[j + 1][(i + 1) % N], rows[j + 1][i]);
  T(m.smooth(60), '#ffffff');
  A(
    sheet([
      [-0.5, 0.02, 1.76],
      [0.5, 0.02, 1.76],
      [0.36, 0.85, 1.42],
      [0, 1.02, 1.24],
      [-0.36, 0.85, 1.42],
    ]),
    '#3a4450',
  );
  T(
    sheet([
      [-0.8, 0.9, 1.5],
      [0.8, 0.9, 1.5],
      [0.7, 1.0, 2.6],
      [-0.7, 1.0, 2.6],
    ]),
    '#ffffff',
  );
  for (const s of [1, -1]) A(post([s * 0.7, 0, 2.6], [s * 0.7, 1.0, 2.6], 0.02, 3), C.steel);
});
put('swag', ({ A, T }) => {
  T(B(0.95, 0.22, 2.1, 0.1), '#ffffff', { t: [0, 0.13, 0] });
  A(B(0.9, 0.12, 1.3, 0.05), ['#b0563a'][0], { t: [0, 0.27, -0.3] });
  A(B(0.6, 0.14, 0.36, 0.06), C.white, { t: [0, 0.3, 0.78] });
});
put('belltent', ({ A, T, G }) => {
  T(
    rev(
      [
        [2.5, 0],
        [2.5, 0.7],
        [0.08, 3.1],
        [0, 3.1],
      ],
      14,
      25,
    ),
    '#ffffff',
  );
  A(
    sheet([
      [-0.6, 0, 2.54],
      [0.6, 0, 2.54],
      [0.55, 0.72, 2.54],
      [0.1, 1.9, 1.36],
      [-0.1, 1.9, 1.36],
      [-0.55, 0.72, 2.54],
    ]),
    '#4a4038',
  );
  A(cyl(0.06, 3.6, 6), C.wood, { t: [0, 1.8, 0] });
  G(bulb(0.14), C.lamp, { t: [0.9, 1.5, 2.3] });
  ring(8, 3.4, (a, x, z) => A(post([x, 0, z], [x * 0.72, 0.72, z * 0.72], 0.012, 3), C.cream), 0.3);
});
put('caravan', ({ A, T, G }) => {
  const o = [
    [-2.5, 0.5],
    [2.2, 0.5],
    [2.6, 1.2],
    [2.4, 2.1],
    [1.8, 2.55],
    [-1.9, 2.6],
    [-2.5, 2.2],
    [-2.7, 1.3],
  ];
  A(extrude(o, -1.05, 1.05, [], 40), C.white, { t: [0, 0, 0] }, 0.5);
  T(
    extrude(
      [
        [-2.68, 1.0],
        [2.5, 1.0],
        [2.6, 1.35],
        [-2.7, 1.35],
      ],
      -1.07,
      1.07,
    ),
    '#ffffff',
  );
  for (const s of [1, -1]) {
    A(B(1.3, 0.6, 0.04), '#2c3d48', { t: [-0.9, 1.9, s * 1.07] }, 0.2);
    A(cyl(0.34, 0.24, 11, 0.34, 'z'), '#1c1b1d', { t: [-0.3, 0.36, s * 0.95] });
  }
  A(B(0.8, 1.7, 0.05), C.cream, { t: [1.0, 1.45, 1.07] });
  A(post([2.5, 0.6, 0], [3.7, 0.5, 0], 0.06, 4), C.steel);
  // annex: a striped awning on two poles
  awning(
    A,
    T,
    3.4,
    [
      [1.06, 2.45],
      [3.2, 2.1],
    ],
    C.white,
    '#ffffff',
    9,
    -0.2,
    0.14,
  );
  for (const x of [-1.8, 1.4]) A(cyl(0.03, 2.1, 4), C.steel, { t: [x, 1.05, 3.1] });
  G(bulb(0.1), C.lamp, { t: [0.4, 2.2, 1.3] });
});
put('campfire', ({ A, G }) => {
  ring(9, 0.75, (a, x, z) => A(sphere(0.2, 6, 4), C.grey, { t: [x, 0.08, z], s: [1.1, 0.8, 1] }));
  for (let i = 0; i < 5; i++)
    A(cyl(0.07, 0.9, 6), C.dark, {
      t: [Math.sin(i * 1.3) * 0.16, 0.24, Math.cos(i * 1.3) * 0.16],
      r: [1.0 * Math.cos(i * 1.3), 0, 1.0 * Math.sin(i * 1.3)],
    });
  for (let i = 0; i < 4; i++)
    G(cyl(0.14, 0.8, 5, 0.01), i % 2 ? '#ff9d3c' : '#ffd257', {
      t: [Math.sin(i * 1.7) * 0.16, 0.45 + (i % 2) * 0.15, Math.cos(i * 1.7) * 0.16],
    });
  ring(
    5,
    2.0,
    (a, x, z, i) => {
      if (i === 2) {
        A(cyl(0.24, 1.9, 8, 0.22, 'x'), C.wood, { t: [x, 0.24, z], r: [0, a, 0] });
        return;
      }
      const c = [C.red, C.blue, C.bottle, C.orange, C.navy][i];
      A(B(0.56, 0.05, 0.5), c, { t: [x, 0.44, z], r: [0, a, 0] });
      A(B(0.56, 0.6, 0.05), c, { t: [x * 1.14, 0.76, z * 1.14], r: [0.14, a, 0] });
      for (const s of [1, -1])
        A(
          post(
            [x + Math.cos(a) * s * 0.26, 0, z - Math.sin(a) * s * 0.26],
            [x + Math.cos(a) * s * 0.26, 0.66, z - Math.sin(a) * s * 0.26],
            0.018,
            3,
          ),
          C.steel,
        );
    },
    0.4,
  );
  // billy on a stick
  A(post([-0.9, 0, 0], [-0.8, 1.1, 0], 0.03, 4), C.dark);
  A(post([-0.85, 1.05, 0], [0.1, 1.0, 0], 0.025, 4), C.dark);
  A(cyl(0.12, 0.2, 9), C.iron, { t: [0.05, 0.78, 0] });
});
put('gazebo', ({ A, T, G }) => {
  for (const s of [1, -1]) for (const z of [1.45, -1.45]) A(cyl(0.035, 2.3, 4), C.steel, { t: [s * 1.45, 1.15, z] });
  const p = 1.6,
    c = [
      [-p, -p],
      [p, -p],
      [p, p],
      [-p, p],
    ];
  for (let i = 0; i < 4; i++) {
    const a = c[i],
      b = c[(i + 1) % 4];
    T(
      sheet([
        [a[0], 2.3, a[1]],
        [b[0], 2.3, b[1]],
        [0, 3.1, 0],
      ]),
      '#ffffff',
    );
    T(
      sheet([
        [a[0], 2.3, a[1]],
        [b[0], 2.3, b[1]],
        [b[0], 2.08, b[1]],
        [a[0], 2.08, a[1]],
      ]),
      '#ffffff',
    );
  }
  A(B(1.8, 0.05, 0.7), C.white, { t: [0, 0.72, -0.8] });
  A(B(0.7, 0.42, 0.44, 0.04), C.blue, { t: [-0.4, 0.21, 0.4] });
  A(B(0.72, 0.1, 0.46, 0.03), C.white, { t: [-0.4, 0.46, 0.4] });
  A(B(0.5, 0.05, 0.5), C.bottle, { t: [0.7, 0.42, 0.5] });
  A(B(0.5, 0.55, 0.05), C.bottle, { t: [0.7, 0.7, 0.26] });
});

// ---- cars and machines that never move ------------------------------------------------------------------------------
const parkedCar = (id, prof, w, cab, extra, panes = []) =>
  put(id, (H, A) => {
    const { T, G } = H;
    T(extrude(prof, -w / 2, w / 2, [], 30), '#ffffff', { r: [0, HP, 0] });
    A(extrude(cab, -w / 2 - 0.012, w / 2 + 0.012, [], 30), '#1d272d', { r: [0, HP, 0] }, 0.15, 0.1);
    // windshield and rear window, a finger's width above the paint: [x0, y0, x1, y1] in side view
    for (const [x0, y0, x1, y1] of panes) {
      const l = Math.hypot(x1 - x0, y1 - y0),
        nx = (-(y1 - y0) / l) * 0.015,
        ny = ((x1 - x0) / l) * 0.015,
        q = (x, y, k) => [k * (w / 2 - 0.12), y + ny, -(x + nx)];
      A(sheet([q(x0, y0, -1), q(x0, y0, 1), q(x1, y1, 1), q(x1, y1, -1)]), '#1d272d', null, 0.15, 0.1);
    }
    const x0 = prof[0][0],
      x1 = prof[1][0],
      r = 0.36;
    for (const z of [lerp(x0, x1, 0.17), lerp(x0, x1, 0.82)])
      for (const s of [1, -1]) A(cyl(r, 0.24, 12, r, 'x'), '#1b1a1c', { t: [s * (w / 2 - 0.1), r, -z] }, 0.95);
    for (const z of [lerp(x0, x1, 0.17), lerp(x0, x1, 0.82)])
      for (const s of [1, -1]) A(cyl(r * 0.6, 0.26, 8, r * 0.6, 'x'), C.steel, { t: [s * (w / 2 - 0.1), r, -z] }, 0.4, 0.5);
    A(B(w + 0.04, 0.16, 0.12, 0.04), C.steel, { t: [0, 0.5, -x0 + 0.02] }, 0.35, 0.6);
    A(B(w + 0.04, 0.16, 0.12, 0.04), C.steel, { t: [0, 0.5, -x1 - 0.02] }, 0.35, 0.6);
    for (const s of [1, -1]) {
      A(B(0.34, 0.16, 0.05), '#f4efdc', { t: [s * (w / 2 - 0.28), 0.72, -x0 + 0.03] }, 0.2);
      A(B(0.3, 0.14, 0.05), '#9c1f18', { t: [s * (w / 2 - 0.26), 0.74, -x1 - 0.03] }, 0.3);
    }
    extra?.(H, A);
  });
/** Profile in side view: x from the nose (negative) to the tail, y up. The nose looks at +z. */
parkedCar(
  'pute',
  [
    [-2.4, 0.42],
    [2.4, 0.42],
    [2.42, 0.98],
    [0.35, 1.0],
    [0.28, 1.36],
    [-0.05, 1.5],
    [-0.55, 1.5],
    [-1.15, 1.02],
    [-2.3, 0.88],
  ],
  1.78,
  [
    [-1.0, 1.02],
    [0.24, 1.02],
    [0.22, 1.32],
    [-0.04, 1.42],
    [-0.52, 1.42],
  ],
  (H, A) => {
    A(B(1.5, 0.08, 1.9), '#2a2a2c', { t: [0, 0.96, -1.4] });
    A(
      tube(
        [
          [-0.8, 1.0, -0.42],
          [-0.72, 1.62, -0.46],
          [0.72, 1.62, -0.46],
          [0.8, 1.0, -0.42],
        ],
        0.045,
        4,
      ),
      C.steel,
      null,
      0.3,
      0.7,
    );
    for (const x of [-0.45, 0, 0.45]) H.G(cyl(0.1, 0.08, 7, 0.1, 'z'), '#fff0c8', { t: [x, 1.74, -0.42] });
    A(
      tube(
        [
          [-0.5, 1.6, -0.4],
          [-0.9, 3.4, -0.7],
        ],
        0.015,
        3,
      ),
      C.iron,
    );
    H.T(
      sheet([
        [-0.84, 3.1, -0.66],
        [-0.86, 3.4, -0.7],
        [-1.3, 3.3, -1.0],
        [-1.26, 3.0, -0.96],
      ]),
      '#ffffff',
    );
  },
  [
    [-1.09, 1.07, -0.6, 1.46],
    [-0.02, 1.47, 0.26, 1.35],
  ],
);
parkedCar(
  'pwagon',
  [
    [-2.4, 0.42],
    [2.4, 0.42],
    [2.44, 0.95],
    [2.1, 1.46],
    [-0.5, 1.5],
    [-1.15, 1.02],
    [-2.3, 0.88],
  ],
  1.76,
  [
    [-1.0, 1.02],
    [2.2, 1.0],
    [1.98, 1.4],
    [-0.46, 1.42],
  ],
  (H, A) => {
    for (const z of [0.2, -1.4]) A(B(1.5, 0.05, 0.08), C.steel, { t: [0, 1.58, z] });
    A(B(0.5, 0.09, 2.5, 0.04), C.white, { t: [0.35, 1.66, -0.6] });
    A(B(0.46, 0.09, 2.3, 0.04), C.orange, { t: [-0.3, 1.66, -0.6] });
  },
  [
    [-1.09, 1.07, -0.55, 1.47],
    [2.13, 1.42, 2.4, 1.02],
  ],
);
parkedCar(
  'p4wd',
  [
    [-2.2, 0.62],
    [2.3, 0.62],
    [2.34, 1.25],
    [2.2, 1.98],
    [-0.35, 2.02],
    [-0.75, 1.36],
    [-2.15, 1.25],
  ],
  1.88,
  [
    [-0.7, 1.34],
    [2.24, 1.32],
    [2.12, 1.88],
    [-0.32, 1.92],
  ],
  (H, A) => {
    A(B(1.6, 0.1, 2.3), C.iron, { t: [0, 2.14, -0.9] });
    A(B(1.1, 0.3, 0.8, 0.06), C.bottle, { t: [0.1, 2.34, -1.0] });
    A(
      tube(
        [
          [-0.8, 0.6, 2.36],
          [-0.7, 1.26, 2.36],
          [0.7, 1.26, 2.36],
          [0.8, 0.6, 2.36],
        ],
        0.05,
        4,
      ),
      C.iron,
    );
    A(
      tube(
        [
          [0.86, 1.3, 1.0],
          [0.9, 2.2, 0.7],
        ],
        0.05,
        5,
      ),
      C.iron,
    );
    A(cyl(0.38, 0.22, 11, 0.38, 'z'), '#1b1a1c', { t: [0.3, 1.2, -2.46] });
  },
  [[-0.72, 1.42, -0.38, 1.97]],
);
parkedCar(
  'pvan',
  [
    [-2.3, 0.42],
    [2.3, 0.42],
    [2.34, 1.6],
    [2.2, 1.96],
    [-1.5, 1.98],
    [-2.1, 1.3],
    [-2.34, 1.0],
  ],
  1.82,
  [
    [-1.98, 1.28],
    [2.2, 1.28],
    [2.1, 1.76],
    [-1.42, 1.8],
  ],
  (H, A) => {
    A(B(1.84, 0.34, 3.6), C.white, { t: [0, 0.8, -0.2] });
    A(B(1.2, 0.12, 2.2, 0.05), C.white, { t: [0, 2.06, -0.4] });
  },
  [[-2.05, 1.36, -1.55, 1.93]],
);
put('container', ({ A, T }) => {
  T(B(6, 2.5, 2.4), '#ffffff', { t: [0, 1.3, 0] });
  for (let i = 0; i < 11; i++) for (const s of [1, -1]) T(B(0.26, 2.2, 0.08), '#e6e6e6', { t: [-2.7 + i * 0.54, 1.3, s * 1.22] });
  for (const x of [-2.96, 2.96]) for (const s of [1, -1]) A(B(0.14, 2.6, 0.14), '#5a5f63', { t: [x, 1.3, s * 1.16] });
  for (const z of [-0.6, 0.6]) A(cyl(0.04, 2.2, 5), C.steel, { t: [3.04, 1.3, z] });
});
/** A road train that has brought half of the festival. Nose at +z, 20 m long. */
put('semi', ({ A, T, G }) => {
  T(B(2.4, 1.5, 2.2, 0.16), '#ffffff', { t: [0, 1.9, 7.6] }, 0.4);
  T(B(2.4, 2.2, 1.9, 0.14), '#ffffff', { t: [0, 2.4, 5.8] }, 0.4);
  A(B(2.2, 0.8, 0.1), '#22303a', { t: [0, 2.96, 6.78] }, 0.15);
  A(B(1.7, 1.3, 0.14), C.steel, { t: [0, 1.7, 8.74] }, 0.3, 0.7);
  A(
    tube(
      [
        [-1.15, 0.7, 9.1],
        [-1.05, 2.1, 9.0],
        [1.05, 2.1, 9.0],
        [1.15, 0.7, 9.1],
      ],
      0.08,
      5,
    ),
    C.steel,
    null,
    0.3,
    0.8,
  );
  for (const s of [1, -1]) {
    A(cyl(0.12, 2.8, 8), C.steel, { t: [s * 1.2, 3.0, 4.7] }, 0.25, 0.8);
    for (const z of [7.4, 4.6, 3.4, -4.6, -5.8, -7.0])
      A(cyl(0.52, 0.44, 12, 0.52, 'x'), '#1b1a1c', { t: [s * 1.0, 0.52, z] }, 0.95);
  }
  A(B(2.2, 0.3, 16.6), C.iron, { t: [0, 1.05, -1.0] });
  T(B(2.5, 2.7, 12.6, 0.05), '#ffffff', { t: [0, 2.6, -2.4] });
  for (let i = 0; i < 8; i++) A(B(2.54, 0.1, 0.12), '#5a5f63', { t: [0, 3.9, -8.4 + i * 1.7] });
});
put('genset', ({ A }) => {
  A(B(1.6, 1.5, 3, 0.08), C.white, { t: [0, 0.95, 0] });
  A(B(1.64, 0.5, 1.0), C.iron, { t: [0, 1.0, 0.8] });
  A(cyl(0.08, 0.6, 6), C.iron, { t: [0.4, 1.95, -0.9] });
  A(cyl(0.5, 0.5, 12, 0.5, 'x'), C.wood, { t: [2.0, 0.5, 0.3] });
  A(
    tube(
      spline(
        [
          [2.0, 0.1, 0.8],
          [2.6, 0.05, 2.0],
          [1.4, 0.05, 3.0],
        ],
        8,
      ),
      0.05,
      4,
    ),
    C.iron,
  );
});

// ---- the paddock, the markets, the animals ---------------------------------------------------------------------------
/** Grandstand: six rows, 12 m wide. The people come from the crowd system. Looks at +z. */
put('grandstand', ({ A, T, K }) => {
  for (let i = 0; i < 6; i++) {
    A(B(12, 0.12, 0.85), C.pale, { t: [0, 0.5 + i * 0.5, 2.2 - i * 0.85] });
    A(B(12, 0.5, 0.06), C.steel, { t: [0, 0.26 + i * 0.5, 2.6 - i * 0.85] }, 0.5, 0.3);
  }
  for (const x of [-5.8, -2, 2, 5.8]) {
    A(post([x, 0, -2.4], [x, 7.0, -2.4], 0.1), C.steel);
    A(post([x, 7.0, -2.4], [x, 6.4, 2.6], 0.08), C.steel);
    A(post([x, 0, 2.4], [x, 3.0, -2.3], 0.08), C.steel);
  }
  awning(
    A,
    T,
    12.6,
    [
      [-2.8, 7.1],
      [3.0, 6.4],
    ],
    C.white,
    '#ffffff',
    12,
    0,
    0.34,
  );
  A(B(12, 1.0, 0.08), C.navy, { t: [0, 0.55, 2.72] });
});
put('tires', ({ A }) => {
  // three stacks, painted on top
  for (const [x, c] of [
    [-0.72, C.white],
    [0, C.red],
    [0.72, C.white],
  ])
    for (let i = 0; i < 3; i++)
      A(cyl(0.35, 0.235, 9, 0.35), i === 2 ? c : '#26252a', { t: [x, 0.12 + i * 0.25, 0], r: [0, i * 0.5, 0] }, 0.9);
  for (const x of [-0.72, 0, 0.72]) A(cyl(0.19, 0.02, 8), '#141316', { t: [x, 0.745, 0] }, 1);
});
put('bale', ({ A }) => {
  A(cyl(0.62, 1.2, 14, 0.62, 'x'), '#d9b45c', { t: [0, 0.62, 0] }, 1);
  for (const x of [-0.3, 0.3]) A(cyl(0.632, 0.05, 14, 0.632, 'x'), C.white, { t: [x, 0.62, 0] });
  for (const s of [1, -1]) A(cyl(0.34, 0.02, 12, 0.34, 'x'), '#c39c45', { t: [s * 0.605, 0.62, 0] });
});
/** Peaked marquee, 10 by 10 m. */
put('marquee', ({ A, T, G }) => {
  const n = 16,
    r = 5.6,
    M = [new Mesh(), new Mesh()];
  const p = (i, k, y) => {
    const a = (i / n) * TAU,
      q = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))),
      s = lerp(1, 0.92 / q, k > 0.8 ? 1 : 0.3);
    return [Math.sin(a) * r * k * s, y, Math.cos(a) * r * k * s];
  };
  for (let i = 0; i < n; i++) {
    const o = M[(i >> 1) % 2];
    o.add(sheet([p(i, 1, 2.6), p(i + 1, 1, 2.6), p(i + 1, 0.45, 4.2), p(i, 0.45, 4.2)]), null);
    o.add(sheet([p(i, 0.45, 4.2), p(i + 1, 0.45, 4.2), [0, 6.6, 0]]), null);
    o.add(sheet([p(i, 1, 2.6), p(i + 1, 1, 2.6), p(i + 1, 1.01, 2.1), p(i, 1.01, 2.1)]), null);
  }
  A(M[0], C.white, null, 0.9);
  T(M[1], '#ffffff');
  for (const [x, z] of [
    [-5, -5],
    [5, -5],
    [5, 5],
    [-5, 5],
    [0, 5.1],
    [0, -5.1],
    [5.1, 0],
    [-5.1, 0],
  ])
    A(cyl(0.06, 2.6, 5), C.white, { t: [x, 1.3, z] });
  A(cyl(0.05, 1.2, 5), C.white, { t: [0, 7.0, 0] });
  T(
    sheet([
      [0, 7.6, 0],
      [0, 7.1, 0],
      [0.9, 7.3, 0.1],
    ]),
    '#ffffff',
  );
  for (let i = 0; i < 4; i++) {
    A(B(2.4, 0.8, 1.0), C.cream, {
      t: [Math.sin((i * PI) / 2) * 3.2, 0.4, Math.cos((i * PI) / 2) * 3.2],
      r: [0, (i * PI) / 2, 0],
    });
    for (let k = 0; k < 4; k++)
      A(sphere(0.2, 6, 4), [C.red, C.gold, C.leaf, C.plum][(k + i) % 4], {
        t: [
          Math.sin((i * PI) / 2) * 3.2 + (i % 2 ? 0 : k * 0.5 - 0.75),
          0.92,
          Math.cos((i * PI) / 2) * 3.2 + (i % 2 ? k * 0.5 - 0.75 : 0),
        ],
      });
  }
  G(bulb(0.2), C.lamp, { t: [0, 3.4, 0] });
});
/** Round pen of timber rails, 9 m across, with straw. */
put('pen', ({ A }) => {
  A(cyl(4.4, 0.05, 24), '#d9b45c', { t: [0, 0.03, 0] }, 1);
  const n = 14;
  ring(n, 4.6, (a, x, z, i) => {
    A(cyl(0.08, 1.3, 5), C.wood, { t: [x, 0.65, z] });
    const b = ((i + 1) / n) * TAU;
    for (const y of [0.45, 0.8, 1.15]) A(post([x, y, z], [Math.sin(b) * 4.6, y, Math.cos(b) * 4.6], 0.035, 4), C.pale);
  });
  A(B(1.6, 0.4, 0.5), C.zinc, { t: [1.6, 0.2, -2.6], r: [0, 0.4, 0] }, 0.4, 0.5);
});
/** Woodchop: two logs, two people with axes, one clock. */
put('woodchop', ({ A, T, G }) => {
  A(B(10, 0.5, 4.6), C.wood, { t: [0, 0.25, 0] });
  for (let i = 0; i < 4; i++) {
    const x = -3.6 + i * 2.4;
    A(cyl(0.2, 1.4, 11, 0.2), '#c9a36a', { t: [x, 1.2, 0.6] });
    A(cyl(0.09, 0.2, 9, 0.2), '#e8cf9a', { t: [x, 1.4, 0.6], r: [0, 0, 0.2] });
    person(A, [x - 0.1, 0.5, -0.35], 0.1, 'wave', { shirt: C.white });
    A(post([x + 0.2, 2.0, -0.2], [x + 0.36, 2.9, 0.1], 0.03, 4), C.pale);
    A(B(0.08, 0.2, 0.34), C.steel, { t: [x + 0.36, 2.9, 0.2] }, 0.3, 0.7);
  }
  A(B(10, 1.4, 0.14), C.bottle, { t: [0, 3.4, -2.1] });
  letters(A, 'WOODCHOP', 0.9, C.yellow, [0, 3.4, -2.0], 0.05);
  for (const s of [1, -1]) A(cyl(0.12, 4.0, 6), C.dark, { t: [s * 4.7, 2.0, -2.1] });
  for (let i = 0; i < 12; i++) A(B(0.2, 0.06, 0.12), '#e8cf9a', { t: [-4 + i * 0.7, 0.53, 1.3 + (i % 3) * 0.3], r: [0, i, 0] });
});
/** Farm windmill; the wheel is a single part. */
put('windmill', ({ A }) => {
  for (const [x, z] of [
    [-1.2, -1.2],
    [1.2, -1.2],
    [1.2, 1.2],
    [-1.2, 1.2],
  ])
    A(post([x, 0, z], [x * 0.16, 9.4, z * 0.16], 0.07, 5), C.zinc, null, 0.5, 0.4);
  for (let i = 1; i < 5; i++) {
    const k = 1 - (i / 5) * 0.84,
      y = i * 1.88,
      c = [
        [-1.2, -1.2],
        [1.2, -1.2],
        [1.2, 1.2],
        [-1.2, 1.2],
      ].map(([x, z]) => [x * k, y, z * k]);
    A(tube(c, 0.035, 4, true), C.zinc, null, 0.5, 0.4);
  }
  A(B(0.5, 0.5, 1.2, 0.1), C.zinc, { t: [0, 9.6, 0] }, 0.5, 0.4);
  A(
    sheet([
      [0, 9.7, -0.6],
      [0, 9.6, -1.6],
      [0, 10.4, -3.0],
      [0, 8.9, -3.0],
    ]),
    C.red,
  );
  A(cyl(1.7, 1.5, 18), C.zinc, { t: [3.4, 0.75, 0.6] }, 0.5, 0.4);
  A(cyl(1.6, 0.04, 18), '#54889a', { t: [3.4, 1.5, 0.6] }, 0.1);
});
put('windfan', ({ A }) => {
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    A(
      sheet([
        [Math.cos(a - 0.05) * 0.5, Math.sin(a - 0.05) * 0.5, 0],
        [Math.cos(a - 0.1) * 1.9, Math.sin(a - 0.1) * 1.9, 0.1],
        [Math.cos(a + 0.1) * 1.9, Math.sin(a + 0.1) * 1.9, -0.1],
        [Math.cos(a + 0.05) * 0.5, Math.sin(a + 0.05) * 0.5, 0],
      ]),
      i % 6 ? C.zinc : C.red,
      null,
      0.5,
      0.4,
    );
  }
  A(cyl(0.16, 0.3, 8, 0.16, 'z'), C.iron);
  A(
    tube(
      circle(0, 0, 1.2, 18).map(([x, y]) => [x, y, 0]),
      0.03,
      4,
      true,
    ),
    C.zinc,
  );
});
put('watertank', ({ A }) => {
  A(
    rev(
      [
        [1.9, 0],
        [1.9, 0.02],
        [1.94, 0.3],
        [1.88, 0.6],
        [1.94, 0.9],
        [1.88, 1.2],
        [1.94, 1.5],
        [1.88, 1.8],
        [1.94, 2.1],
        [1.9, 2.4],
        [0.3, 2.95],
        [0, 2.95],
      ],
      22,
      50,
    ),
    C.zinc,
    null,
    0.5,
    0.4,
  );
  A(
    tube(
      [
        [1.9, 0.5, 0.3],
        [2.3, 0.5, 0.3],
        [2.3, 0.3, 0.3],
      ],
      0.05,
      5,
    ),
    C.gold,
  );
});

// ---- in the air -----------------------------------------------------------------------------------------------------
const gore = (pr, n, col, t) => {
  const g = new Mesh();
  for (let k = 0; k < n; k++)
    for (let i = 0; i < pr.length - 1; i++)
      g.add(lathe([pr[i], pr[i + 1]], 2, 80, TAU / n, (k * TAU) / n).paint(col(k, i), 0.85, 0), xf(t));
  return g.smooth(80);
};
const envelope = (h, r) =>
  Array.from({ length: 15 }, (_, i) => [
    (i / 14) * h,
    Math.max(0.02, i === 0 ? r * 0.18 : r * Math.pow(Math.sin(Math.min(1, (i / 14) * 0.78 + 0.13) * PI), 0.8)),
  ]);
put('balloon', ({ m }) => {
  const cols = ['#e78fa8', '#f7f4ec', '#f3c931', '#e8702a', '#c7352a', '#e8a62c'];
  m.add(gore(envelope(15, 7.2), 16, (k, i) => cols[(k + (i > 6 ? i : 0)) % 6], { t: [0, 3.4, 0], r: [0, 0, HP] }));
});
put('balloon2', ({ m }) => {
  const cols = ['#2d5a45', '#f3c931', '#2d5a45', '#4f7a3a'];
  m.add(
    gore(envelope(15, 7.2), 16, (k, i) => (i === 7 || i === 8 ? '#f7f4ec' : cols[(k + (i % 2)) % 4]), {
      t: [0, 3.4, 0],
      r: [0, 0, HP],
    }),
  );
});
put('basket', ({ A, G }) => {
  A(B(1.5, 1.1, 1.5, 0.08), '#a5713c', { t: [0, 0.55, 0] }, 1);
  A(B(1.64, 0.12, 1.64, 0.05), C.dark, { t: [0, 1.12, 0] });
  for (const [x, z] of [
    [-0.7, -0.7],
    [0.7, -0.7],
    [0.7, 0.7],
    [-0.7, 0.7],
  ])
    A(post([x, 1.1, z], [x * 1.5, 3.5, z * 1.5], 0.02, 3), C.dark);
  G(cyl(0.12, 0.7, 7, 0.02), '#ffc46e', { t: [0, 2.5, 0] });
  person(A, [0.3, 0.1, 0.2], 0.4, 'wave');
  person(A, [-0.3, 0.1, -0.2], -0.8, 'stand');
});
/** The roll with fins. Hangs over the festival on a rope and dreams of the coast. Length along z, nose at +z. */
put('blimp', ({ A, G, K, S }) => {
  roll(A, 30, 5.2, [0, 0, 0], [0, -HP, 0], { bite: 0, seg: 30, spots: 110, seed: 'blimp' });
  for (const [x, y] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const m = new Mesh();
    for (const s of [1, -1])
      m.add(
        sheet([
          [x * 4.6 + (y ? s * 0.12 : 0), y * 4.6 + (x ? s * 0.12 : 0), -9],
          [x * 9.4, y * 9.4, -13.5],
          [x * 9.4, y * 9.4, -17],
          [x * 4.6 + (y ? s * 0.12 : 0), y * 4.6 + (x ? s * 0.12 : 0), -15.6],
        ]),
        null,
      );
    A(m, y > 0 ? C.red : C.white);
  }
  A(B(2.2, 1.7, 6.4, 0.5), C.white, { t: [0, -6.1, 2] });
  A(B(2.24, 0.6, 5.0), '#22303a', { t: [0, -5.9, 2.4] }, 0.15);
  for (const s of [1, -1]) {
    A(cyl(0.5, 1.4, 10, 0.4, 'z'), C.iron, { t: [s * 2.0, -6.4, -0.4] });
    S(B(0.1, 4.4, 15), '#ffffff', { t: [s * 5.24, 0, 0] });
  }
  G(bulb(0.3), '#ff5a46', { t: [0, -7.1, 4.6] });
});
