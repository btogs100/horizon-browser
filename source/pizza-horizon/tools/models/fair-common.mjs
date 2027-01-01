// Models every festival ground needs: rides without their cars, booths, food trucks, tables, lamps, fences, tents, parked cars, trucks.
// Names, colors and a few details come from fair-look.mjs; what makes this festival special is in fair-own.mjs. Front +z, meters.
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
  parasol,
  letters,
  person,
} from './shapes.mjs';
import { LOOK } from './fair-look.mjs';
const { NAME, FUN } = LOOK;

/** Block letters as high as they can be on a board of a given width. */
const fit = (text, h, w) => Math.min(h, (w * 7) / (text.length * 6 - 1));
export const ringPath = (r, y, n = 32, ry = r) => circle(0, 0, r, n, ry).map(([x, z]) => [x, y, z]);
export const hoop = (A, r, y, th, col, n = 32, seg = 6, rough, metal) =>
  A(tube(ringPath(r, y, n), th, seg, true), col, null, rough, metal);
export const WHEEL = { R: 22, hub: 25.4 };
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
put('wheelring', (H) => {
  const { A, K } = H;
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
  for (const z of [2.1, -2.1]) LOOK.hub(H, z);
});
/** One chair of the swing ride with its chains; the pivot is at the top. */
put('swingseat', ({ A, T }) => {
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
/** Frame of the swinging boat. */
put('boatframe', ({ A, G, K }) => {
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
  letters(G, NAME.boat, fit(NAME.boat, 0.9, 6.5), '#ffffff', [0, 12.3, 4.1], 0.08);
});
/** Bumper car hall. The floor is empty; the cars are single props. */
put('bumperhall', ({ A, G, K, T }) => {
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
  letters(G, NAME.bumpers, fit(NAME.bumpers, LOOK.bumperText || 1.16, 12.0), '#ffd257', [0, 7.4, 9.2], 0.08);
  for (let i = 0; i < 7; i++) G(B(1.6, 0.12, 0.3), '#fff0c8', { t: [-12 + i * 4, 5.9, 0] });
});
put('bumper', ({ A, T, G }) => {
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
/** Merry-go-round: floor, middle and roof. The animals are single props. */
put('carobase', ({ A, G, K, T }) => {
  A(cyl(7.6, 0.6, 32, 7.5), LOOK.carousel, { t: [0, 0.3, 0] });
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
/** Station of the coaster; the track runs along z through the middle at 1.1 m. */
put('station', ({ A, G, K, T }) => {
  for (const s of [1, -1]) {
    A(B(3, 1.2, 14), C.wood, { t: [s * 2.6, 0.6, 0] });
    for (const z of [-6.4, 0, 6.4]) A(cyl(0.16, 5.4, 7), C.dark, { t: [s * 3.9, 2.7, z] });
  }
  ironRoof(A, 14.6, 9, 5.4, 1.7, LOOK.stationRoof, [0, 0, 0], 0.4, 16, HP);
  A(B(0.3, 1.7, 12.4), '#5b4a2a', { t: [5.1, 6.9, 0] });
  letters(G, NAME.coaster, fit(NAME.coaster, 0.96, 11.6), '#ffd257', [5.3, 6.9, 0], 0.08, [0, HP, 0]);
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
put('slide', ({ A, G, K, T }) => {
  const L = 22,
    H0 = 12.4,
    y = (f) => H0 * (1 - f) * 0.97 + Math.sin(f * TAU * 2.6) * 0.62 * Math.min(1, f * 5) * (1 - f * 0.5) + 0.35,
    N = 26;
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
    (k === 1 ? T : A)(m.smooth(40), k === 1 ? '#ffffff' : [LOOK.slide[0], '', LOOK.slide[1]][k], null, 0.35);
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
  letters(G, NAME.slide, fit(NAME.slide, 0.8, 6.7), '#ffd257', [0, H0 + 5.2, -L / 2 + 0.4], 0.08);
});
/** Somebody on a sack, arms up. */
put('sackrider', ({ A, T }) => {
  T(B(0.8, 0.06, 1.3, 0.02), '#ffffff', { t: [0, 0.05, 0.1] });
  person(A, [0, 0.08, -0.1], 0, 'up');
});
export const toys = (A, R, x0, x1, y, z, n) => {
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
export const booth = (A, T, K, w, d, h) => {
  A(B(w, 0.14, d), C.wood, { t: [0, 0.07, 0] });
  A(B(w, h, 0.1), C.cream, { t: [0, h / 2, -d / 2] });
  for (const s of [1, -1]) A(B(0.1, h, d), C.cream, { t: [(s * w) / 2, h / 2, 0] });
  T(B(w, 1.0, 0.12), '#ffffff', { t: [0, 0.55, d / 2] });
  T(B(w + 0.04, h - 0.1, 0.04), '#ded6c8', { t: [0, h / 2, -d / 2 - 0.07] });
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
  LOOK.target(A);
  A(B(2.2, 0.7, 0.12), C.navy, { t: [0, 7.1, -0.55] });
  letters(G, NAME.striker, fit(NAME.striker, 0.42, 2.04), '#ffd257', [0, 7.1, -0.46], 0.04);
  A(post([1.0, 0.3, 0.9], [1.5, 1.5, 0.2], 0.05), C.pale);
  A(cyl(0.17, 0.44, 9, 0.17, 'z'), C.wood, { t: [1.52, 1.55, 0.2] });
});
/** Prizes: bags full of things nobody needs. */
put('prizes', ({ A, T, G, K, R }) => {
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
  letters(G, NAME.prizes, fit(NAME.prizes, 0.78, 6.2), '#fff3d0', [0, 5.0, 1.74], 0.06);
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
export const foodTruck = (id, col, fn) =>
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
put('grill', ({ A, T, G, R }) => {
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
  letters(G, NAME.bar, fit(NAME.bar, 0.58, 4.6), '#ffd257', [0, 3.95, 2.13], 0.05);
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
put('bins', ({ A }) => {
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
  letters(G, NAME.tickets, fit(NAME.tickets, 0.3, 1.74), '#fff3d0', [0, 2.78, 2.07], 0.03);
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
    G(cyl(0.14, 0.8, 5, 0.01), i % 2 ? '#c8540e' : '#c98a18', {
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
export const parkedCar = (id, prof, w, cab, extra, panes = []) =>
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

/** Mast of the swing ride. */
put('swingpole', ({ A, G, K }) => {
  A(cyl(8.6, 0.6, 32, 8.4), LOOK.swingFloor, { t: [0, 0.3, 0] });
  lights(K, ringPath(8.55, 0.52, 48), 0.75, 0.1, FUN, true);
  A(cyl(0.62, 13.4, 14, 0.5), C.white, { t: [0, 7.2, 0] }, 0.35, 0.3);
  for (let i = 0; i < 7; i++) A(cyl(0.645 - i * 0.012, 0.3, 14), i % 2 ? C.gold : C.red, { t: [0, 1.8 + i * 1.6, 0] }, 0.35, 0.3);
  A(cyl(1.7, 1.2, 16, 1.2), C.red, { t: [0, 1.1, 0] });
  A(B(9.4, 1.7, 0.28), C.navy, { t: [0, 3.5, 8.7], r: [-0.06, 0, 0] });
  letters(G, NAME.swing, fit(NAME.swing, LOOK.swingText || 0.9, 8.9), '#ffd257', [0, 3.52, 8.9], 0.08, [-0.06, 0, 0]);
  for (const s of [1, -1]) A(cyl(0.11, 3.2, 6), C.steel, { t: [s * 4.2, 1.6, 8.6] });
});
/** Turning floor of the cup ride; `cupmid` in fair-own.mjs is what stands in the middle. */
put('cupbase', (H) => {
  const { A, G, K } = H;
  A(cyl(8.6, 0.5, 36, 8.5), LOOK.cupFloor, { t: [0, 0.25, 0] });
  lights(K, ringPath(8.55, 0.42, 48), 0.72, 0.1, FUN, true);
  A(cyl(7.9, 0.06, 36), LOOK.cupFloor2, { t: [0, 0.5, 0] });
  LOOK.cupMiddle(H);
  for (const s of [1, -1]) A(cyl(0.12, 4.4, 6), C.wood, { t: [s * 4, 2.2, 8.6] });
  A(B(8.8, 1.3, 0.24), C.dark, { t: [0, 4.2, 8.6] });
  letters(G, NAME.cups, fit(NAME.cups, LOOK.cupText || 0.76, 8.3), '#ffd257', [0, 4.2, 8.76], 0.07);
});
/** Lamps in a row over an open floor, without poles: hang them between things. */
put('lampline', ({ A, G }) => {
  const y = (f) => 5.4 - Math.sin(f * PI) * 0.9;
  A(
    tube(
      Array.from({ length: 9 }, (_, i) => [lerp(-6, 6, i / 8), y(i / 8), 0]),
      0.016,
      3,
    ),
    C.iron,
  );
  for (let i = 0; i < 15; i++)
    G(bulb(0.11), LOOK.bulbs[i % LOOK.bulbs.length], { t: [lerp(-5.8, 5.8, i / 14), y(i / 14) - 0.14, 0] });
});

// ---- pieces the big stages and the markets are made of ---------------------------------------------------------------
/** Left and right of a main stage: towers with a tall picture wall, a hanging line of speakers and a stack on the floor. */
export const stageWings = ({ A, S }, x0 = 17.2, { h = 15.6, w = 7.4, front = '#34343c' } = {}) => {
  const m = x0 + w / 2;
  for (const s of [1, -1]) {
    for (const x of [x0, x0 + w]) for (const z of [5.6, 1.4]) truss(A, [s * x, 0, z], [s * x, h, z], 0.6, '#8f979b', { r: 0.05 });
    for (const z of [5.6, 1.4])
      truss(A, [s * (x0 - 0.3), h + 0.2, z], [s * (x0 + w + 0.4), h + 0.2, z], 0.7, '#8f979b', { r: 0.05 });
    S(B(w - 1, 9.2, 0.2), '#ffffff', { t: [s * m, h - 6.4, 5.9] });
    A(B(w - 0.6, 9.6, 0.3), C.ink, { t: [s * m, h - 6.4, 5.72] });
    A(B(w + 0.2, 3.4, 4), front, { t: [s * m, 1.7, 3.4] });
    for (let k = 0; k < 9; k++)
      A(B(1.5, 0.62, 1.0, 0.04), C.iron, { t: [s * (x0 - 1), h - 2 - k * 0.68, 7.6 - k * k * 0.018], r: [k * 0.05, 0, 0] });
  }
};
/** Five musicians with guitars, a keyboard and drums, on a floor at height y. */
export const band = ({ A }, y = 1.66, z = 0) => {
  const shirts = LOOK.band || ['#c7352a', '#f7f4ec', '#2f6fae', '#e8a62c', '#4f7a3a'];
  person(A, [-4.4, y, 3.4 + z], 0.2, 'play', { s: 1.12, shirt: shirts[0] });
  person(A, [0, y, 4.6 + z], 0, 'wave', { s: 1.12, shirt: shirts[1] });
  person(A, [4.6, y, 3.2 + z], -0.2, 'play', { s: 1.12, shirt: shirts[2] });
  person(A, [8.4, y, 1.4 + z], -0.4, 'stand', { s: 1.12, shirt: shirts[3] });
  person(A, [0, y + 1.1, -2.6 + z], 0, 'wave', { s: 1.12, shirt: shirts[4] });
  for (const [x, q, col] of [
    [-4.4, 3.4, C.red],
    [4.6, 3.2, C.gold],
  ]) {
    A(B(0.42, 0.5, 0.1, 0.04), col, { t: [x + 0.08, y + 1.02, q + 0.24 + z], r: [0, 0, 0.5] }, 0.3);
    A(B(1.0, 0.08, 0.06), C.dark, { t: [x - 0.55, y + 1.3, q + 0.26 + z], r: [0, 0, -0.42] });
  }
  for (const x of [-4.4, 0, 4.6]) {
    A(cyl(0.025, 1.5, 5), C.iron, { t: [x, y + 0.75, 5.5 + z] });
    A(sphere(0.08, 6, 4), C.steel, { t: [x, y + 1.6, 5.42 + z] });
  }
  A(B(5, 1.0, 3.6), '#4a4a54', { t: [0, y + 0.5, -2.4 + z] });
  A(cyl(0.66, 0.6, 16, 0.66, 'z'), C.aqua, { t: [0, y + 1.7, -1.5 + z] });
  A(cyl(0.6, 0.62, 16, 0.6, 'z'), C.white, { t: [0, y + 1.7, -1.5 + z] });
  for (const [x, q, h] of [
    [-0.9, -1.7, 1.0],
    [0.9, -1.7, 1.0],
    [-1.3, -2.6, 0.8],
    [1.3, -2.5, 0.8],
  ])
    A(cyl(0.34, 0.4, 12), C.aqua, { t: [x, y + 1.1 + h, q + z] });
  for (const x of [-1.7, 1.7]) A(cyl(0.5, 0.03, 14), C.gold, { t: [x, y + 2.7, -1.9 + z], r: [0.2, 0, 0.1] }, 0.25, 0.8);
  for (const x of [-7.6, -6.0, 6.2]) A(B(1.3, 1.3, 0.8, 0.05), C.iron, { t: [x, y + 0.65, 0.2 + z] });
  A(B(2.0, 0.16, 0.7), C.ink, { t: [8.4, y + 1.0, 2.0 + z] });
  A(B(1.8, 0.06, 0.4), C.white, { t: [8.4, y + 1.1, 2.1 + z] });
};
/** Moving lights in a row. */
export const spots = ({ A, G }, x0, x1, n, y, z, cols = ['#8fd0ff', '#ff8fb0', '#ffd257']) => {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, i / (n - 1));
    A(B(0.5, 0.4, 0.4), C.iron, { t: [x, y, z] });
    G(cyl(0.2, 0.16, 8, 0.24, 'z'), cols[i % cols.length], { t: [x, y - 0.25, z + 0.2], r: [0.7, 0, 0] });
  }
};
/** A market stall: four poles, a tarp that takes the color of the single stall, a counter in front. fn adds the goods. */
export const marketStall = (id, fn, { counter = true, side = true } = {}) =>
  put(id, (H) => {
    const { A, T, G } = H;
    for (const s of [1, -1]) {
      A(cyl(0.045, 2.75, 5), C.wood, { t: [s * 1.95, 1.37, -1.5] });
      A(cyl(0.045, 2.35, 5), C.wood, { t: [s * 1.95, 1.17, 1.5] });
    }
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n,
        x = (f) => lerp(-2.15, 2.15, f),
        sag = (f) => Math.sin(f * PI) * 0.2;
      T(
        sheet([
          [x(a), 2.8 - sag(a), -1.75],
          [x(b), 2.8 - sag(b), -1.75],
          [x(b), 2.36 - sag(b), 1.95],
          [x(a), 2.36 - sag(a), 1.95],
        ]),
        i % 2 ? '#ffffff' : '#e9e4da',
      );
      T(
        sheet([
          [x(a), 2.36 - sag(a), 1.95],
          [x(b), 2.36 - sag(b), 1.95],
          [x((a + b) / 2), 2.02 - sag(a), 1.99],
        ]),
        '#ffffff',
      );
    }
    if (side) {
      A(
        sheet([
          [-1.95, 0, -1.55],
          [1.95, 0, -1.55],
          [1.95, 2.7, -1.55],
          [-1.95, 2.7, -1.55],
        ]),
        C.cream,
      );
      T(
        sheet([
          [-1.95, 0, -1.6],
          [1.95, 0, -1.6],
          [1.95, 2.7, -1.6],
          [-1.95, 2.7, -1.6],
        ]),
        '#ded6c8',
      );
    }
    if (counter) {
      A(B(3.7, 0.86, 0.8), C.pale, { t: [0, 0.43, 1.1] });
      A(B(3.9, 0.06, 0.95), C.wood, { t: [0, 0.89, 1.1] });
    }
    G(bulb(0.1), C.lamp, { t: [0, 2.2, 0.5] });
    fn(H, H.A);
  });
