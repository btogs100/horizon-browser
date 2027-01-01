// What makes Festival Mediodía the Festival Mediodía: the sun stage, paper animals, the iguana, the chili, the ring, the market.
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
  truss,
  parasol,
  letters,
  person,
  sub,
} from './shapes.mjs';
import { ringPath, hoop, stageWings, band, spots, marketStall, foodTruck, booth, toys } from './fair-common.mjs';
import { LOOK } from './fair-look.mjs';
const { FUN } = LOOK,
  PAPER = [C.pink, C.gold, C.aqua, C.orange, C.cream, C.plum, C.leaf];

/** A flower head of `n` petals that looks along +z. */
const bloom = (A, t, r, c1, c2, n = 8, rot = [0, 0, 0]) => {
  const m = new Mesh();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = PI / n;
    const p = (q, k, z) => [Math.cos(q) * r * k, Math.sin(q) * r * k, z];
    m.add(sheet([p(a, 0.2, 0.06 * r), p(a - b * 0.9, 0.7, 0.02), p(a, 1, 0.1 * r), p(a + b * 0.9, 0.7, 0.02)]), null);
  }
  A(m, c1, { t, r: rot }, 0.9);
  A(sphere(r * 0.3, 7, 4), c2, { t, r: rot, s: [1, 1, 0.55] }, 0.9);
};
/** A loaf: two halves of bread and what is in between. Length along x. */
const torta = (A, l, w, { top = true } = {}) => {
  const bun = (y, k, h) => A(sphere(1, 16, 9), k, { t: [0, y, 0], s: [l / 2, h, w / 2] }, 0.7);
  bun(0.16 * w, C.batter, 0.2 * w);
  A(B(l * 0.9, 0.1 * w, w * 0.92, 0.04 * w), '#8a4a2a', { t: [0, 0.3 * w, 0] }, 0.6);
  const m = new Mesh(),
    n = 30;
  for (let i = 0; i < n; i++) {
    const q = (i) => {
      const a = (i / n) * TAU,
        k = i % 2 ? 1.06 : 0.98;
      return [Math.cos(a) * (l / 2) * k, 0.4 * w + (i % 2 ? 0.05 : -0.03) * w, Math.sin(a) * (w / 2) * k];
    };
    m.add(sheet([[0, 0.42 * w, 0], q(i), q((i + 1) % n)]), null);
  }
  A(m, '#8fc04a', null, 0.9);
  for (let i = 0; i < 4; i++)
    A(cyl(w * 0.24, 0.05 * w, 12), C.red, { t: [lerp(-l * 0.33, l * 0.33, i / 3), 0.46 * w, (i % 2 ? 0.2 : -0.2) * w] }, 0.35);
  A(B(l * 0.8, 0.05 * w, w * 0.8, 0.02 * w), C.yellow, { t: [0, 0.5 * w, 0], r: [0, 0.05, 0.02] }, 0.6);
  if (!top) return;
  A(sphere(1, 18, 10), C.batter, { t: [0, 0.62 * w, 0], s: [l / 2, 0.36 * w, w / 2] }, 0.7);
  for (const z of [-0.15, 0.15])
    A(
      tube(
        spline(
          [
            [-l * 0.38, 0.84 * w, z * w],
            [0, 0.985 * w, z * w * 0.9],
            [l * 0.38, 0.84 * w, z * w],
          ],
          10,
        ),
        0.025 * w,
        4,
      ),
      C.crust,
      null,
      0.8,
    );
};
/** Paper animals that nobody has ever seen: origin on the floor, head at +z, about 2 m tall. kind: 'cat' with wings, 'hare' with antlers, 'dillo' with a tail of feathers. */
const critter = (H, kind, { body = null, c = [C.gold, C.aqua, C.pink], detail = 1 } = {}) => {
  const { A, T } = H,
    skin = (g, t) => (body ? A(g, body, t, 0.85) : T(g, '#ffffff', t)),
    dots = (list, r = 0.05) =>
      list.forEach(([x, y, z, k = 0], i) => A(sphere(r, 6, 4), c[(i + k) % 3], { t: [x, y, z], s: [1, 1, 1] }, 0.85)),
    leg = (x, z, lean = 0) => {
      skin(
        tube(
          [
            [x, 1.1, z],
            [x * 1.15, 0.6, z + lean],
            [x * 1.1, 0.08, z + lean * 0.4],
          ],
          [0.17, 0.11, 0.09],
          7,
        ),
      );
      A(sphere(0.13, 7, 4), c[0], { t: [x * 1.1, 0.07, z + lean * 0.4 + 0.05], s: [0.9, 0.6, 1.3] });
      for (const y of [0.34, 0.5])
        A(
          tube(
            ringPath(0.105, 0, 8).map(([a, , b]) => [a + x * 1.12, y, b + z + lean * 0.7]),
            0.022,
            4,
            true,
          ),
          c[1],
        );
    },
    face = (y, z, s = 1) => {
      for (const q of [1, -1]) {
        A(sphere(0.085 * s, 8, 6), C.white, { t: [q * 0.14 * s, y + 0.06 * s, z + 0.2 * s] });
        A(sphere(0.045 * s, 6, 4), C.ink, { t: [q * 0.155 * s, y + 0.06 * s, z + 0.27 * s] });
      }
    };
  if (kind === 'cat') {
    skin(sphere(0.42, 12, 8), { t: [0, 1.2, 0], s: [0.95, 0.92, 1.75] });
    for (const x of [0.24, -0.24])
      for (const [z, l] of [
        [0.5, 0.1],
        [-0.5, -0.08],
      ])
        leg(x, z, l);
    skin(sphere(0.33, 12, 9), { t: [0, 1.74, 0.82], s: [1, 0.92, 0.95] });
    skin(
      tube(
        [
          [0, 1.3, 0.5],
          [0, 1.6, 0.75],
        ],
        [0.26, 0.2],
        8,
      ),
    );
    for (const s of [1, -1]) {
      A(cyl(0.13, 0.3, 4, 0.01), c[2], { t: [s * 0.2, 2.06, 0.8], r: [0, 0, -s * 0.3] });
      A(
        tube(
          [
            [s * 0.1, 1.62, 1.1],
            [s * 0.42, 1.68, 1.12],
          ],
          0.012,
          3,
        ),
        C.white,
      );
      // wings: five long feathers each
      for (let i = 0; i < 5; i++) {
        const a = 0.25 + i * 0.3,
          l = 1.35 - i * 0.13;
        A(
          sheet([
            [s * 0.3, 1.45, -0.05 - i * 0.07],
            [s * (0.3 + Math.cos(a) * l * 0.6), 1.5 + Math.sin(a) * l * 0.66, 0.1 - i * 0.14],
            [s * (0.3 + Math.cos(a) * l), 1.5 + Math.sin(a) * l, -0.1 - i * 0.16],
            [s * (0.3 + Math.cos(a) * l * 0.72), 1.42 + Math.sin(a) * l * 0.52, -0.2 - i * 0.14],
          ]),
          c[i % 3],
          null,
          0.9,
        );
      }
    }
    face(1.76, 0.92);
    A(sphere(0.06, 6, 4), C.pink, { t: [0, 1.7, 1.14] });
    const tail = spline(
      [
        [0, 1.25, -0.7],
        [0, 1.1, -1.15],
        [0.1, 1.6, -1.45],
        [0.25, 2.1, -1.2],
        [0.1, 2.3, -0.95],
      ],
      12,
    );
    skin(tube(tail, [0.11, 0.1, 0.1, 0.09, 0.09, 0.08, 0.08, 0.07, 0.07, 0.06, 0.06, 0.05, 0.03], 6));
    for (let i = 2; i < 11; i += 2) A(sphere(0.1, 6, 4), c[i % 3], { t: tail[i], s: [1, 0.6, 1] });
    if (detail)
      dots(
        [
          [0.36, 1.3, 0.35],
          [0.4, 1.2, 0],
          [0.37, 1.34, -0.35],
          [-0.36, 1.3, 0.35, 1],
          [-0.4, 1.2, 0, 1],
          [-0.37, 1.34, -0.35, 1],
          [0.2, 1.56, -0.1],
          [-0.2, 1.56, 0.2],
          [0, 1.6, -0.45, 2],
        ],
        0.075,
      );
  } else if (kind === 'hare') {
    skin(sphere(0.44, 12, 8), { t: [0, 1.15, -0.1], s: [0.9, 1, 1.45] });
    for (const x of [0.24, -0.24]) leg(x, 0.42, 0.12);
    for (const s of [1, -1]) {
      // strong hind legs
      skin(sphere(0.3, 9, 6), { t: [s * 0.3, 0.9, -0.5], s: [0.6, 1.15, 1] });
      skin(
        tube(
          [
            [s * 0.36, 0.7, -0.66],
            [s * 0.38, 0.3, -0.85],
            [s * 0.38, 0.08, -0.4],
          ],
          [0.14, 0.1, 0.08],
          6,
        ),
      );
      // ears and antlers
      skin(
        tube(
          spline(
            [
              [s * 0.1, 1.95, 0.55],
              [s * 0.2, 2.45, 0.4],
              [s * 0.3, 2.75, 0.15],
            ],
            6,
          ),
          [0.07, 0.1, 0.12, 0.11, 0.09, 0.05, 0.02],
          6,
        ),
      );
      A(
        tube(
          spline(
            [
              [s * 0.16, 1.96, 0.66],
              [s * 0.45, 2.3, 0.7],
              [s * 0.42, 2.72, 0.66],
              [s * 0.6, 3.0, 0.6],
            ],
            8,
          ),
          0.035,
          5,
        ),
        c[0],
      );
      for (const [a, b, d] of [
        [0.47, 2.36, 0.72],
        [0.43, 2.66, 0.66],
      ])
        A(post([s * a, b, d], [s * (a + 0.28), b + 0.16, d + 0.06], 0.026, 4), c[0]);
    }
    skin(
      tube(
        [
          [0, 1.3, 0.35],
          [0, 1.7, 0.6],
        ],
        [0.28, 0.2],
        8,
      ),
    );
    skin(sphere(0.29, 12, 9), { t: [0, 1.82, 0.7], s: [0.9, 0.95, 1.15] });
    face(1.86, 0.78, 0.95);
    A(sphere(0.05, 6, 4), C.pink, { t: [0, 1.8, 1.03] });
    // a fish would like its tail back
    for (let i = 0; i < 7; i++) {
      const a = -1.1 + i * 0.37;
      A(
        sheet([
          [0, 1.05, -0.68],
          [0.04, 1.05 + Math.sin(a) * 0.5, -0.7 - Math.cos(a) * 0.5],
          [0, 1.05 + Math.sin(a) * 1.0, -0.7 - Math.cos(a) * 1.0],
          [-0.04, 1.05 + Math.sin(a + 0.3) * 0.55, -0.7 - Math.cos(a + 0.3) * 0.55],
        ]),
        c[i % 3],
        null,
        0.9,
      );
    }
    if (detail)
      for (let i = 0; i < 5; i++)
        A(
          tube(
            circle(0, 0, 0.43 - Math.abs(i - 2) * 0.045, 12, 0.46 - Math.abs(i - 2) * 0.05).map(([x, y]) => [
              x * 0.92,
              y + 1.15,
              -0.5 + i * 0.2,
            ]),
            0.022,
            4,
            true,
          ),
          c[i % 3],
        );
  } else {
    // armadillo in a party dress
    for (let i = 0; i < 6; i++)
      A(
        sphere(0.5 - Math.abs(i - 2.5) * 0.045, 12, 6),
        [c[0], body || C.cream, c[1]][i % 3],
        { t: [0, 0.98, 0.5 - i * 0.22], s: [0.98, 1.06, 0.42] },
        0.8,
      );
    for (const x of [0.25, -0.25])
      for (const [z, l] of [
        [0.42, 0.1],
        [-0.5, -0.06],
      ])
        leg(x, z, l);
    skin(sphere(0.27, 11, 8), { t: [0, 1.28, 0.98], s: [0.9, 0.9, 1.1] });
    skin(
      tube(
        [
          [0, 1.24, 1.15],
          [0, 1.12, 1.42],
          [0, 1.1, 1.58],
        ],
        [0.16, 0.1, 0.06],
        7,
      ),
    );
    A(sphere(0.06, 6, 4), C.pink, { t: [0, 1.1, 1.62] });
    face(1.32, 0.98, 0.9);
    for (const s of [1, -1]) skin(sphere(0.13, 7, 5), { t: [s * 0.2, 1.6, 0.86], s: [0.5, 1.25, 0.6], r: [0, 0, -s * 0.3] });
    for (let i = 0; i < 7; i++) {
      const s = (i - 3) * 0.16;
      A(
        tube(
          spline(
            [
              [s * 0.3, 1.1, -0.72],
              [s * 1.2, 1.75, -1.1],
              [s * 2.2, 2.05 - Math.abs(s) * 0.8, -1.6],
              [s * 2.8, 1.5 - Math.abs(s), -1.95],
            ],
            8,
          ),
          [0.05, 0.08, 0.1, 0.11, 0.11, 0.1, 0.08, 0.05, 0.01],
          5,
        ),
        c[i % 3],
        null,
        0.9,
      );
    }
    if (detail)
      for (let i = 0; i < 8; i++)
        bloom(A, [Math.sin(i * 0.8) * 0.5, 1.02 + Math.cos(i * 0.8) * 0.52, 0.28 - (i % 3) * 0.44], 0.11, c[2], C.yellow, 6, [
          0,
          i < 4 ? HP : -HP,
          0,
        ]);
  }
};

// ---- stages ---------------------------------------------------------------------------------------------------------
/** The main stage: half a sun of paper and lamps behind the band. Front +z. */
put('sunstage', (H) => {
  const { A, G, K, S } = H;
  A(B(38, 1.5, 15), C.navy, { t: [0, 0.75, 0] });
  A(B(38.3, 0.22, 15.3), C.gold, { t: [0, 1.55, 0] }, 0.6);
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
  for (let i = 0; i < 19; i++) bloom(A, [-18 + i * 2, 0.75, 7.58], 0.62, [C.orange, C.pink, C.gold][i % 3], C.cream, 8);
  // rays: long ones and short ones, painted on both sides
  const cy = 3.2,
    ray = (a, r0, r1, w, c, z) => {
      const p = (q, r) => [Math.cos(q) * r, cy + Math.sin(q) * r, z];
      A(sheet([p(a - w, r0), p(a, r1), p(a + w, r0)]), c, null, 0.9);
    };
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * PI;
    ray(a, 11.4, i % 2 ? 17.2 : 19.6, 0.088, i % 2 ? C.pink : C.red, -5.9);
    if (i % 2 === 0) ray(a, 11.4, 16.0, 0.05, C.gold, -5.8);
    lights(
      K,
      [
        [Math.cos(a) * 12, cy + Math.sin(a) * 12, -5.7],
        [Math.cos(a) * (i % 2 ? 16.4 : 18.8), cy + Math.sin(a) * (i % 2 ? 16.4 : 18.8), -5.7],
      ],
      0.95,
      0.12,
      ['#ffd257', '#ff6f8f'],
    );
    if (i % 4 === 0 && i && i < 16)
      truss(
        A,
        [Math.cos(a) * 11, cy + Math.sin(a) * 11, -6.3],
        [Math.cos(a) * 18.5, cy + Math.sin(a) * 18.5, -6.3],
        0.5,
        C.steel,
        { r: 0.05 },
      );
  }
  const arc = (r, z, n = 40) =>
    Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * PI) * r, cy + Math.sin((i / n) * PI) * r, z]);
  const disk = (r, z, c) => {
    const m = new Mesh(),
      P = arc(r, z, 28);
    for (let i = 0; i < 28; i++) m.add(sheet([[0, cy, z], P[i], P[i + 1]]), null);
    A(m, c, null, 0.9);
  };
  disk(11.7, -5.75, C.orange);
  disk(10.7, -5.6, C.gold);
  A(tube(arc(11.6, -5.3), 0.32, 7), C.red, null, 0.5);
  A(tube(arc(10.6, -5.2), 0.14, 6), C.cream, null, 0.5);
  lights(K, arc(11.6, -4.95), 0.62, 0.13, FUN);
  // the face of the sun, half asleep: it is noon after all
  for (const s of [1, -1]) {
    A(
      tube(
        spline(
          [
            [s * 2.0, cy + 7.1, -5.3],
            [s * 3.3, cy + 6.5, -5.3],
            [s * 4.6, cy + 7.1, -5.3],
          ],
          10,
        ),
        0.16,
        5,
      ),
      C.clay,
    );
    for (let i = 0; i < 4; i++)
      A(post([s * (2.3 + i * 0.66), cy + 6.75, -5.3], [s * (2.2 + i * 0.75), cy + 6.25, -5.25], 0.06, 4), C.clay);
    A(cyl(0.9, 0.12, 18, 0.9, 'z'), C.pink, { t: [s * 5.2, cy + 5.4, -5.45] });
  }
  A(
    tube(
      spline(
        [
          [-1.5, cy + 5.5, -5.3],
          [0, cy + 4.9, -5.3],
          [1.5, cy + 5.5, -5.3],
        ],
        12,
      ),
      0.18,
      5,
    ),
    C.red,
  );
  S(B(17.6, 5.2, 0.2), '#ffffff', { t: [0, 5.1, -5.0] });
  A(B(18.2, 5.8, 0.16), C.ink, { t: [0, 5.1, -5.12] });
  // roof over the band: paper in three rows
  truss(A, [-16.4, 13.0, 4.6], [16.4, 13.0, 4.6], 0.8, C.steel, { r: 0.06 });
  for (const s of [1, -1]) {
    truss(A, [s * 15.6, 1.6, 4.6], [s * 15.6, 13.0, 4.6], 0.7, C.steel, { r: 0.06 });
    truss(A, [s * 11.8, cy + 9.0, -5.4], [s * 15.6, 13.0, 4.6], 0.5, C.steel, { r: 0.05 });
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 22; i++) {
      const x = -15.3 + i * 1.457,
        y = 12.5 - j * 0.02,
        z = 4.2 - j * 2.6;
      A(
        sheet([
          [x - 0.62, y, z],
          [x + 0.62, y, z],
          [x + 0.62, y - 1.1, z + 0.05],
          [x + 0.3, y - 1.34, z + 0.05],
          [x, y - 1.1, z + 0.05],
          [x - 0.3, y - 1.34, z + 0.05],
          [x - 0.62, y - 1.1, z + 0.05],
        ]),
        PAPER[(i + j * 2) % 6],
        null,
        0.95,
      );
    }
  A(B(15.5, 2.2, 0.4, 0.15), C.red, { t: [0, 14.5, 4.9] });
  letters(G, 'MEDIODÍA', 1.5, '#ffe28a', [0, 14.4, 5.15], 0.12);
  lights(
    K,
    [
      [-7.6, 15.5, 5.15],
      [7.6, 15.5, 5.15],
      [7.6, 13.5, 5.15],
      [-7.6, 13.5, 5.15],
    ],
    0.6,
    0.1,
    FUN,
    true,
  );
  spots(H, -12, 12, 12, 12.6, 5.1);
  stageWings(H, 17.4, { front: C.plum });
  band(H);
  for (let i = 0; i < 5; i++) A(B(2, 0.3, 0.4), C.navy, { t: [-17.6, 0.15 + i * 0.3, 9.4 - i * 0.4] });
});
/** Brass: a wagon with a paper roof, two tubas, three trumpets and a very large drum. Front +z. */
put('brassstage', (H) => {
  const { A, T, G, K } = H;
  A(B(17, 1.2, 8), C.plum, { t: [0, 0.6, 0] });
  A(B(17.3, 0.16, 8.3), C.gold, { t: [0, 1.26, 0] }, 0.6);
  lights(
    K,
    [
      [-8.5, 0.9, 4.1],
      [8.5, 0.9, 4.1],
    ],
    0.5,
    0.09,
    FUN,
  );
  A(B(17, 6.4, 0.3), C.cream, { t: [0, 4.4, -3.8] });
  for (let i = 0; i < 7; i++)
    bloom(A, [-7.2 + i * 2.4, 4.9 + (i % 2) * 0.9, -3.6], 1.0, [C.pink, C.aqua, C.orange][i % 3], C.yellow, 9);
  for (const x of [-8.2, 8.2]) for (const z of [3.7, -3.7]) A(cyl(0.16, 7.6, 8), C.red, { t: [x, 4.9, z] });
  const M = [new Mesh(), new Mesh()];
  for (let i = 0; i < 12; i++) {
    const x = (k) => -9 + k * 1.5;
    M[i % 2].add(
      sheet([
        [x(i), 7.9, 4.6],
        [x(i + 1), 7.9, 4.6],
        [x(i + 1), 9.6, 0],
        [x(i), 9.6, 0],
      ]),
      null,
    );
    M[i % 2].add(
      sheet([
        [x(i), 7.9, -4.4],
        [x(i), 9.6, 0],
        [x(i + 1), 9.6, 0],
        [x(i + 1), 7.9, -4.4],
      ]),
      null,
    );
    A(
      sheet([
        [x(i) + 0.1, 7.9, 4.62],
        [x(i + 1) - 0.1, 7.9, 4.62],
        [x(i + 1) - 0.1, 6.9, 4.66],
        [x(i) + 0.75, 6.6, 4.66],
        [x(i) + 0.1, 6.9, 4.66],
      ]),
      PAPER[i % 6],
      null,
      0.95,
    );
  }
  A(M[0], C.cream);
  T(M[1], '#ffffff');
  A(B(8.6, 1.5, 0.3), C.red, { t: [0, 10.2, 1.4] });
  letters(G, 'LA BANDA', 1.05, '#ffe28a', [0, 10.2, 1.6], 0.08);
  const y = 1.34,
    gold = (g, t) => A(g, '#e2b33c', t, 0.25, 0.8),
    suit = { s: 1.12, shirt: C.red };
  for (const [x, z] of [
    [-6.2, 1.2],
    [6.2, 1.2],
  ]) {
    person(A, [x, y, z], 0, 'play', suit);
    gold(cyl(0.62, 0.5, 16, 0.16, 'z'), { t: [x + 0.1, y + 2.5, z + 0.5] });
    gold(
      tube(
        spline(
          [
            [x + 0.1, y + 2.4, z + 0.2],
            [x - 0.55, y + 2.0, z],
            [x - 0.5, y + 1.1, z + 0.1],
            [x + 0.4, y + 0.95, z + 0.2],
            [x + 0.5, y + 1.6, z + 0.1],
          ],
          12,
        ),
        0.1,
        7,
      ),
    );
  }
  for (const x of [-3.6, -1.9, -0.2]) {
    person(A, [x, y, 1.9], 0, 'up', { ...suit, shirt: C.red });
    person(A, [x, y, 1.9], 0, 'stand', suit);
    gold(cyl(0.16, 0.24, 10, 0.04, 'z'), { t: [x, y + 1.66, 2.98] });
    gold(
      tube(
        [
          [x, y + 1.66, 2.3],
          [x, y + 1.66, 2.9],
        ],
        0.03,
        5,
      ),
    );
  }
  person(A, [2.0, y, 0.8], 0, 'wave', suit);
  A(cyl(0.95, 0.7, 20, 0.95, 'z'), C.aqua, { t: [3.9, y + 1.2, 0.4] });
  for (const s of [1, -1]) A(cyl(0.9, 0.02, 20, 0.9, 'z'), C.white, { t: [3.9, y + 1.2, 0.4 + s * 0.36] });
  person(A, [3.9, y, -0.5], 0, 'up', suit);
  for (let i = 0; i < 4; i++) person(A, [-4.8 + i * 2.4, y + 0.5, -1.9], 0, i % 2 ? 'play' : 'stand', suit);
  A(B(11, 0.5, 1.6), C.navy, { t: [-1.2, y + 0.25, -2.0] });
  for (const x of [-10.2, 10.2]) for (let k = 0; k < 3; k++) A(B(1.9, 1.5, 1.4, 0.05), C.iron, { t: [x, 0.78 + k * 1.52, 1.4] });
});
/** Wrestling ring with two heroes in the middle of a discussion. 9 x 9 m. */
put('ring', (H) => {
  const { A, G, K } = H,
    r = 3.6;
  A(B(8.4, 1.1, 8.4), C.navy, { t: [0, 0.55, 0] });
  A(B(8.6, 0.14, 8.6), C.cream, { t: [0, 1.16, 0] });
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    A(B(8.3, 0.9, 0.1), [C.red, C.aqua][i % 2], { t: [Math.sin(a) * 4.24, 0.58, Math.cos(a) * 4.24], r: [0, a, 0] });
    letters(A, 'LUCHA', 0.62, C.yellow, [Math.sin(a) * 4.31, 0.58, Math.cos(a) * 4.31], 0.04, [0, a, 0]);
  }
  const star = [];
  for (let i = 0; i < 20; i++)
    star.push([Math.cos((i / 20) * TAU) * (i % 2 ? 1.5 : 2.7), 1.245, Math.sin((i / 20) * TAU) * (i % 2 ? 1.5 : 2.7)]);
  for (let i = 0; i < 20; i++) A(sheet([[0, 1.245, 0], star[i], star[(i + 1) % 20]]), i % 4 < 2 ? C.pink : C.gold, null, 0.95);
  const P = [
    [r, r],
    [-r, r],
    [-r, -r],
    [r, -r],
  ];
  P.forEach(([x, z], i) => {
    A(cyl(0.11, 1.7, 8), [C.red, C.white][i % 2], { t: [x * 1.06, 2.0, z * 1.06] });
    const q = P[(i + 1) % 4];
    for (const [y, c] of [
      [1.75, C.red],
      [2.2, C.white],
      [2.65, C.aqua],
    ])
      A(
        tube(
          [
            [x, y, z],
            [q[0], y, q[1]],
          ],
          0.035,
          4,
        ),
        c,
      );
    truss(A, [x * 1.5, 0, z * 1.5], [x * 1.5, 7.4, z * 1.5], 0.45, C.steel, { r: 0.045 });
    truss(A, [x * 1.5, 7.4, z * 1.5], [q[0] * 1.5, 7.4, q[1] * 1.5], 0.45, C.steel, { r: 0.045 });
    for (let k = 1; k < 5; k++)
      G(cyl(0.26, 0.2, 8, 0.16), '#fff4d8', { t: [lerp(x, q[0], k / 5) * 1.5, 7.0, lerp(z, q[1], k / 5) * 1.5] });
    lights(
      K,
      [
        [x * 1.5, 0.6, z * 1.58],
        [x * 1.5, 7.2, z * 1.58],
      ],
      0.6,
      0.09,
      FUN,
    );
  });
  // masks of our own: one with a comb of flames, one with the ears of something
  const hero = (t, yaw, pose, skin, suit, mask, trim, kind) =>
    sub(
      H,
      (h, a) => {
        person(a, [0, 0, 0], 0, pose, { shirt: skin, skin, hair: mask, s: 1.25 });
        const y = (pose === 'up' || pose === 'sit' ? 0 : 1.075) + 0.875;
        a(sphere(0.19, 10, 7), mask, { t: [0, y, 0.01], s: [0.95, 1.12, 1.02] }, 0.5);
        for (const s of [1, -1]) {
          a(sphere(0.055, 6, 4), C.white, { t: [s * 0.075, y + 0.04, 0.17], s: [1.3, 0.9, 0.5] });
          a(sphere(0.026, 5, 3), C.ink, { t: [s * 0.075, y + 0.04, 0.2] });
          if (kind) a(cyl(0.06, 0.2, 5, 0.01), trim, { t: [s * 0.14, y + 0.24, 0], r: [0, 0, -s * 0.5] });
        }
        if (!kind)
          for (let i = 0; i < 5; i++)
            a(cyl(0.045, 0.2, 5, 0.005), trim, { t: [0, y + 0.24 - Math.abs(i - 2) * 0.03, 0.12 - i * 0.07] });
        a(B(0.47, 0.16, 0.3, 0.04), suit, { t: [0, y - 0.84, 0] });
        a(B(0.5, 0.09, 0.32), trim, { t: [0, y - 0.72, 0] }, 0.3, 0.5);
      },
      { t, r: [0, yaw, 0] },
    );
  hero([-0.9, 1.22, 0.2], HP, 'wave', '#b9805a', C.red, C.red, C.gold, 0);
  hero([0.9, 1.22, -0.1], -HP, 'wave', '#8a5637', C.aqua, C.aqua, C.pink, 1);
  person(A, [0, 1.22, -2.3], 0, 'stand', { shirt: C.white });
});
/** Firework tower: 17 m of poles and paper, with pegs for the wheels. */
put(
  'castillo',
  ({ A, K }) => {
    for (const [x, z] of [
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ])
      A(post([x * 1.5, 0, z * 1.5], [x * 0.5, 17, z * 0.5], 0.09), C.pale);
    for (let i = 0; i < 9; i++) {
      const y = 1.2 + i * 1.9,
        w = lerp(1.0, 0.38, i / 8);
      for (const s of [1, -1]) {
        A(post([w, y, s * w], [-w, y + 1.5, s * w], 0.045, 4), C.wood);
        A(post([s * w, y, w], [s * w, y + 1.5, -w], 0.045, 4), C.wood);
      }
    }
    for (const [y, l] of [
      [4.6, 3.3],
      [8.6, 2.9],
      [12.4, 2.4],
    ]) {
      A(post([-l, y, 0.9], [l, y, 0.9], 0.07), C.wood);
      for (let i = 0; i < 9; i++)
        A(
          sheet([
            [-l + (i * l * 2) / 9, y - 0.06, 0.9],
            [-l + ((i + 1) * l * 2) / 9, y - 0.06, 0.9],
            [-l + ((i + 0.5) * l * 2) / 9, y - 0.7, 0.92],
          ]),
          PAPER[i % 6],
        );
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      A(post([0, 15, 0], [Math.sin(a) * 9, 0, Math.cos(a) * 9], 0.022, 3), C.cream);
    }
    lights(
      K,
      [
        [0.5, 2, 1.1],
        [0.3, 15.6, 0.5],
      ],
      0.8,
      0.09,
      FUN,
    );
    // crown
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      A(
        sheet([
          [Math.sin(a) * 0.4, 16.6, Math.cos(a) * 0.4],
          [Math.sin(a + 0.3) * 1.3, 18.1, Math.cos(a + 0.3) * 1.3],
          [Math.sin(a + 0.6) * 0.4, 16.6, Math.cos(a + 0.6) * 0.4],
        ]),
        PAPER[i % 6],
      );
    }
  },
  { mid: 900, low: 220 },
);
/** A wheel of reeds with rockets on its rim; turns about z. */
put('pinwheel', ({ A }) => {
  A(
    tube(
      circle(0, 0, 1.5, 22).map(([x, y]) => [x, y, 0]),
      0.04,
      4,
      true,
    ),
    C.wood,
  );
  A(
    tube(
      circle(0, 0, 0.8, 16).map(([x, y]) => [x, y, 0]),
      0.03,
      4,
      true,
    ),
    C.wood,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    A(post([0, 0, 0], [Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0], 0.035, 4), C.pale);
    A(cyl(0.09, 0.55, 7), PAPER[i % 6], { t: [Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0.08], r: [0, 0, a] });
    A(
      sheet([
        [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.06],
        [Math.cos(a + 0.3) * 1.25, Math.sin(a + 0.3) * 1.25, 0.05],
        [Math.cos(a + 0.62) * 0.75, Math.sin(a + 0.62) * 0.75, 0.05],
      ]),
      PAPER[(i + 2) % 6],
      null,
      0.95,
    );
  }
  A(sphere(0.2, 8, 5), C.gold, { t: [0, 0, 0.1] });
});
/** A star of paper as big as a car, full of candy. Hangs from its rope: origin at the knot. */
put('starpinata', ({ A }) => {
  A(cyl(0.05, 2.6, 5), C.cream, { t: [0, -1.3, 0] });
  A(sphere(1.5, 18, 12), C.pink, { t: [0, -4.2, 0] }, 0.95);
  for (let i = -3; i <= 3; i++) {
    const r = Math.sqrt(1.56 ** 2 - (i * 0.42) ** 2);
    A(
      tube(
        circle(0, 0, r, 22).map(([x, z]) => [x, -4.2 + i * 0.42, z]),
        0.06,
        4,
        true,
      ),
      [C.gold, C.aqua, C.orange][Math.abs(i) % 3],
      null,
      0.95,
    );
  }
  const dirs = [
    [1, 0.25, 0],
    [-1, 0.25, 0],
    [0.5, 0.95, 0],
    [-0.5, 0.95, 0],
    [0.72, -0.75, 0],
    [-0.72, -0.75, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  dirs.forEach((d, i) => {
    const l = Math.hypot(...d),
      n = d.map((x) => x / l),
      at = (r) => [n[0] * r, -4.2 + n[1] * r, n[2] * r];
    for (let k = 0; k < 4; k++)
      A(
        tube([at(1.4 + k * 0.5), at(1.9 + k * 0.5)], [0.66 - k * 0.16, 0.5 - k * 0.16], 9),
        [C.gold, C.red, C.aqua, C.cream, C.orange][(i + k) % 5],
        null,
        0.95,
      );
    const e = at(3.35);
    for (let k = 0; k < 5; k++)
      A(
        post(
          e,
          [e[0] + Math.sin(k * 1.3 + i) * 0.3 + n[0] * 0.2, e[1] - 1.5, e[2] + Math.cos(k * 1.3 + i) * 0.3 + n[2] * 0.2],
          0.022,
          3,
        ),
        PAPER[(i + k) % 6],
      );
  });
});
/** What the star hangs from: two masts and a beam, dressed up. */
put('gantry', ({ A, K }) => {
  for (const s of [1, -1]) {
    truss(A, [s * 6.4, 0, 0], [s * 6.4, 11.4, 0], 0.7, C.cream, { r: 0.07 });
    A(B(2.4, 0.6, 2.4), C.navy, { t: [s * 6.4, 0.3, 0] });
    lights(
      K,
      [
        [s * 6.4, 1, 0.5],
        [s * 6.4, 11, 0.5],
      ],
      0.7,
      0.1,
      FUN,
    );
  }
  truss(A, [-7.4, 11.4, 0], [7.4, 11.4, 0], 0.8, C.cream, { r: 0.07 });
  lights(
    K,
    [
      [-7.2, 11.9, 0.5],
      [7.2, 11.9, 0.5],
    ],
    0.6,
    0.1,
    FUN,
  );
  for (let i = 0; i < 12; i++)
    A(
      sheet([
        [-7 + i * 1.18, 11.0, 0.45],
        [-5.9 + i * 1.18, 11.0, 0.45],
        [-5.9 + i * 1.18, 10.0, 0.5],
        [-6.45 + i * 1.18, 9.7, 0.5],
        [-7 + i * 1.18, 10.0, 0.5],
      ]),
      PAPER[i % 6],
      null,
      0.95,
    );
});

// ---- rides ----------------------------------------------------------------------------------------------------------
/** A torta to sit in: the filling is you. Hangs from its pivot. */
put('cab', (H) => {
  const { A, T, G } = H;
  for (const s of [1, -1])
    A(
      tube(
        [
          [0, 0, 0],
          [s * 0.5, -0.2, 0],
          [s * 1.18, -1.2, 0],
          [s * 1.2, -2.5, 0],
        ],
        0.05,
        5,
      ),
      C.steel,
      null,
      0.4,
      0.5,
    );
  A(sphere(1, 14, 6, HP, PI), C.batter, { t: [0, -0.78, 0], r: [0, 0, HP], s: [0.62, 1.34, 1.12] }, 0.7);
  A(cyl(1.3, 0.08, 14), C.crust, { t: [0, -0.8, 0], s: [1, 1, 0.84] });
  for (const z of [0.3, -0.3])
    A(
      tube(
        spline(
          [
            [-0.9, -0.42, z],
            [0, -0.17, z],
            [0.9, -0.42, z],
          ],
          8,
        ),
        0.035,
        4,
      ),
      C.crust,
    );
  A(
    rev(
      [
        [0.4, -3.3],
        [1.06, -3.12],
        [1.3, -2.75],
        [1.26, -2.5],
        [1.1, -2.5],
        [1.05, -2.8],
        [0, -2.9],
      ],
      14,
    ),
    C.batter,
    { s: [1, 1, 0.86] },
    0.7,
  );
  const m = new Mesh();
  for (let i = 0; i < 18; i++) {
    const q = (i, k) => [Math.cos((i / 18) * TAU) * k, -2.46 + (i % 2 ? 0.09 : -0.07), Math.sin((i / 18) * TAU) * k * 0.86];
    m.add(sheet([q(i, 1.06), q(i + 1, 1.06), q(i + 1, 1.44), q(i, 1.44)]), null);
  }
  A(m, '#8fc04a');
  T(
    rev(
      [
        [1.235, -2.98],
        [1.325, -2.7],
      ],
      14,
    ),
    '#ffffff',
    { s: [1, 1, 0.86] },
  );
  person(A, [-0.4, -2.72, -0.1], 0, 'sit');
  person(A, [0.4, -2.72, -0.1], 0, 'up');
  G(bulb(0.11), '#ffe2a6', { t: [0, -0.92, 0] });
});
/** Drop tower. Ask anybody: it is not spicy. */
put('droptower', ({ A, G, K }) => {
  A(cyl(6.4, 0.8, 24, 6.0), C.navy, { t: [0, 0.4, 0] });
  lights(K, ringPath(6.3, 0.72, 40), 0.7, 0.1, FUN, true);
  truss(A, [0, 0.6, 0], [0, 45, 0], 2.3, C.cream, { n: 25, r: 0.13 });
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
        [x, 44.4, z],
      ],
      1.15,
      0.12,
      ['#ff6a4a', '#fff3d0', '#ffd257'],
    );
  A(cyl(2.9, 0.7, 16, 2.6), C.bottle, { t: [0, 45.3, 0] });
  // the chili
  const P = spline(
    [
      [0, 45.4, 0],
      [0.1, 47.5, 0],
      [0.5, 50.5, 0],
      [1.6, 53.6, 0],
      [3.4, 55.8, 0],
      [5.2, 56.6, 0],
    ],
    20,
  );
  A(
    tube(
      P,
      P.map(
        (_, i) =>
          [
            1.5, 1.95, 2.1, 2.1, 2.05, 2.0, 1.92, 1.84, 1.76, 1.66, 1.56, 1.45, 1.33, 1.2, 1.06, 0.92, 0.77, 0.62, 0.46, 0.3,
            0.06,
          ][i],
      ),
      14,
    ),
    C.red,
    null,
    0.25,
  );
  A(
    rev(
      [
        [2.1, 45.3],
        [1.95, 46.2],
        [1.2, 46.8],
      ],
      14,
    ),
    C.leaf,
    null,
    0.5,
  );
  A(B(7.4, 1.9, 0.3), C.red, { t: [0, 4.0, 5.6], r: [-0.08, 0, 0] });
  letters(G, 'NO PICA', 1.1, '#ffe28a', [0, 4.0, 5.82], 0.08, [-0.08, 0, 0]);
  for (const s of [1, -1]) A(cyl(0.12, 4, 6), C.steel, { t: [s * 3.3, 2, 5.5] });
});
/** Sixteen seats around the mast, in a collar of flames. Origin at seat height. */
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
  A(
    rev(
      [
        [1.95, 0.1],
        [2.1, 2.2],
        [1.95, 2.3],
      ],
      16,
    ),
    C.orange,
    null,
    0.5,
  );
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      s = Math.sin(a),
      c = Math.cos(a);
    A(B(0.72, 0.12, 0.7), C.red, { t: [s * 2.75, 0, c * 2.75], r: [0, a, 0] });
    A(B(0.72, 1.2, 0.12), C.red, { t: [s * 2.42, 0.6, c * 2.42], r: [0, a, 0] });
    person(A, [s * 2.66, 0.08, c * 2.66], a, i % 3 ? 'up' : 'sit');
    A(
      cyl(0.34, i % 2 ? 1.9 : 1.3, 5, 0.01),
      i % 2 ? C.gold : C.orange,
      { t: [s * 2.1, 2.3 + (i % 2 ? 0.9 : 0.6), c * 2.1], r: [c * 0.16, 0, -s * 0.16] },
      0.6,
    );
    if (i % 2) G(bulb(0.1), '#ffd257', { t: [s * 2.5, -0.1, c * 2.5] });
  }
});
/** Roof of the swing ride: one enormous marigold. Origin where the chains hang. */
put('swingtop', ({ A, K, G }) => {
  const petals = (n, r0, r1, y0, y1, c, w) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        p = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r],
        b = (PI / n) * w;
      A(
        sheet([
          p(a, r0, y0),
          p(a - b, lerp(r0, r1, 0.62), lerp(y0, y1, 0.5) + 0.1),
          p(a - b * 0.5, r1 * 0.97, y1),
          p(a, r1, y1 + 0.1),
          p(a + b * 0.5, r1 * 0.97, y1),
          p(a + b, lerp(r0, r1, 0.62), lerp(y0, y1, 0.5) + 0.1),
        ]),
        c[i % c.length],
        null,
        0.85,
      );
    }
  };
  petals(16, 1.2, 10.4, 2.0, 0.25, [C.orange, '#f59a2e'], 1.25);
  petals(14, 0.9, 7.4, 2.7, 1.5, [C.gold, C.yellow], 1.25);
  petals(10, 0.5, 4.2, 3.2, 2.6, [C.orange, C.gold], 1.25);
  A(sphere(1.5, 14, 7, HP, PI), C.clay, { t: [0, 3.0, 0], r: [0, 0, HP] }, 0.95);
  A(cyl(1.2, 1.6, 14, 0.9), C.cream, { t: [0, 0.2, 0] });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    A(
      tube(
        [
          [Math.sin(a) * 0.8, -0.5, Math.cos(a) * 0.8],
          [Math.sin(a) * 9.5, 0.02, Math.cos(a) * 9.5],
        ],
        0.06,
        4,
      ),
      C.cream,
      null,
      0.4,
    );
    lights(
      K,
      [
        [Math.sin(a) * 1.6, -0.5, Math.cos(a) * 1.6],
        [Math.sin(a) * 9.2, -0.06, Math.cos(a) * 9.2],
      ],
      0.95,
      0.1,
      FUN,
    );
  }
  hoop(A, 9.5, 0.02, 0.09, C.red, 40);
  hoop(A, 7.2, -0.1, 0.06, C.red, 32);
  G(cyl(0.9, 0.1, 14), '#ffd257', { t: [0, -0.64, 0] });
});
/** A flat flower boat on a swing. Length along x, hangs from its pivot, 9 m below. */
put('boat', ({ A, T }) => {
  for (const s of [1, -1])
    for (const z of [1.25, -1.25])
      A(
        tube(
          [
            [0, 0, z * 1.6],
            [s * 3.4, -7.5, z],
          ],
          0.1,
          5,
        ),
        C.steel,
        null,
        0.35,
        0.6,
      );
  const side = [
    [-5.6, -7.7],
    [-4.6, -8.9],
    [4.6, -8.9],
    [5.6, -7.7],
    [4.9, -7.9],
    [-4.9, -7.9],
  ];
  T(extrude(side, -1.5, 1.5), '#ffffff', null);
  A(
    extrude(
      [
        [-5.0, -8.35],
        [5.0, -8.35],
        [5.15, -8.15],
        [-5.15, -8.15],
      ],
      -1.53,
      1.53,
    ),
    C.yellow,
  );
  for (const s of [1, -1])
    for (let i = 0; i < 9; i++)
      bloom(A, [-4.2 + i * 1.05, -8.15, s * 1.56], 0.3, PAPER[i % 3], C.cream, 7, [0, s > 0 ? 0 : PI, 0]);
  // arch of flowers at each end
  for (const x of [-4.3, 4.3]) {
    const P = Array.from({ length: 13 }, (_, i) => [x, -7.9 + Math.sin((i / 12) * PI) * 3.0, Math.cos((i / 12) * PI) * 1.4]);
    A(tube(P, 0.07, 5), C.leaf);
    P.forEach((p, i) => A(sphere(0.25, 6, 4), [C.orange, C.pink, C.gold, C.cream][i % 4], { t: p }, 0.95));
  }
  for (let i = 0; i < 5; i++) {
    const x = -3.2 + i * 1.6;
    A(B(0.5, 0.12, 2.6), C.wood, { t: [x, -7.9, 0] });
    for (const z of [0.7, -0.7]) person(A, [x, -7.84, z], i > 2 ? -HP : HP, i % 2 ? 'up' : 'sit');
  }
});
/** Clay mug with two handles and three people. */
put('cup', ({ A, T }) => {
  A(cyl(1.55, 0.14, 18, 1.55), C.cream, { t: [0, 0.07, 0] });
  A(
    rev(
      [
        [0.95, 0.14],
        [1.32, 0.45],
        [1.42, 0.9],
        [1.3, 1.35],
        [1.38, 1.5],
        [1.25, 1.5],
        [1.18, 1.3],
        [1.2, 0.5],
        [0, 0.45],
      ],
      18,
    ),
    C.clay,
    null,
    0.55,
  );
  T(
    rev(
      [
        [1.385, 0.66],
        [1.435, 0.9],
        [1.4, 1.12],
      ],
      18,
    ),
    '#ffffff',
  );
  for (let i = 0; i < 7; i++)
    bloom(A, [Math.sin((i / 7) * TAU) * 1.44, 0.9, Math.cos((i / 7) * TAU) * 1.44], 0.19, C.cream, C.yellow, 6, [
      0,
      (i / 7) * TAU,
      0,
    ]);
  for (const s of [1, -1])
    A(
      tube(
        spline(
          [
            [s * 1.3, 1.3, 0],
            [s * 1.85, 1.25, 0],
            [s * 1.8, 0.7, 0],
            [s * 1.38, 0.6, 0],
          ],
          8,
        ),
        0.11,
        6,
      ),
      C.clay,
      null,
      0.55,
    );
  A(cyl(0.3, 0.9, 10, 0.3), C.gold, { t: [0, 0.9, 0] }, 0.35, 0.5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    person(A, [Math.sin(a) * 0.76, 0.6, Math.cos(a) * 0.76], a + PI, i ? 'sit' : 'up');
  }
});
/** Bumper car: a round tub in a rubber ring. */
put('bumper', ({ A, T, G }) => {
  A(
    tube(
      circle(0, 0, 0.86, 20, 1.12).map(([x, z]) => [x, 0.26, z]),
      0.17,
      7,
      true,
    ),
    C.iron,
    null,
    0.9,
  );
  T(
    rev(
      [
        [0.8, 0.14],
        [0.86, 0.36],
        [0.72, 0.78],
        [0.6, 0.8],
      ],
      16,
    ),
    '#ffffff',
    { s: [1, 1, 1.28] },
  );
  A(cyl(0.6, 0.06, 14), C.ink, { t: [0, 0.5, 0], s: [1, 1, 1.28] });
  T(sphere(0.34, 9, 6), '#ffffff', { t: [0, 0.72, 0.78], s: [1.3, 0.6, 1] });
  A(B(0.72, 0.56, 0.12, 0.04), C.cream, { t: [0, 0.98, -0.56], r: [-0.12, 0, 0] });
  for (const s of [1, -1]) G(sphere(0.1, 7, 5), '#fff0c8', { t: [s * 0.3, 0.68, 1.08] });
  A(
    tube(
      [
        [0, 0.7, 0.52],
        [0, 1.0, 0.3],
      ],
      0.03,
      4,
    ),
    C.steel,
  );
  person(A, [0, 0.56, -0.24], 0, 'sit');
  A(cyl(0.03, 4.8, 5), C.steel, { t: [0, 3.0, -0.86] });
});
/** Three riders' worth of animals for the merry-go-round. The pole goes through the middle. */
['cat', 'hare', 'dillo'].forEach((kind, i) =>
  put('beast' + (i + 1), (H) => {
    H.A(cyl(0.045, 4.4, 6), C.gold, { t: [0, 2.6, 0] }, 0.3, 0.7);
    sub(
      H,
      (h) =>
        critter(h, kind, {
          c: [
            [C.gold, C.aqua, C.pink],
            [C.orange, C.plum, C.yellow],
            [C.pink, C.aqua, C.gold],
          ][i],
          detail: 0,
        }),
      { t: [0, 0, 0], s: 0.66 },
    );
    person(H.A, [0, kind === 'dillo' ? 1.02 : 1.0, -0.1], 0, i % 2 ? 'up' : 'sit', { s: 0.8 });
  }),
);
/** The iguana: head, body, tail. */
const scale = (A, n, z0, z1, y, h) => {
  for (let i = 0; i < n; i++)
    A(cyl(0.16, h, 4, 0.01), i % 2 ? C.orange : C.gold, {
      t: [0, y + h / 2, lerp(z0, z1, n > 1 ? i / (n - 1) : 0.5)],
      s: [0.4, 1, 1],
    });
};
put('ighead', ({ A, G }) => {
  A(B(1.5, 0.55, 2.3, 0.2), C.leaf, { t: [0, 0.6, 0] }, 0.6);
  A(sphere(0.8, 14, 9), C.leaf, { t: [0, 1.15, 1.5], s: [0.95, 0.72, 1.35] }, 0.6);
  A(sphere(0.7, 12, 7), '#a9c95a', { t: [0, 0.82, 1.6], s: [0.9, 0.5, 1.35] }, 0.6);
  A(sphere(0.42, 10, 7), '#d9dc8a', { t: [0, 0.5, 1.2], s: [0.35, 1.3, 1] });
  for (const s of [1, -1]) {
    A(sphere(0.25, 9, 6), C.gold, { t: [s * 0.55, 1.55, 1.75] });
    G(sphere(0.13, 7, 5), '#ff5a46', { t: [s * 0.66, 1.6, 1.9] });
    A(sphere(0.3, 8, 5), '#a9c95a', { t: [s * 0.72, 0.95, 1.1], s: [0.3, 1, 1] });
  }
  A(
    tube(
      [
        [0, 0.78, 2.5],
        [0, 0.74, 3.1],
        [0.1, 0.9, 3.5],
      ],
      [0.06, 0.05, 0.03],
      4,
    ),
    C.pink,
  );
  scale(A, 6, 1.5, -0.9, 1.3, 0.62);
  scale(A, 3, 0.4, -0.9, 0.85, 0.62);
});
put('igcar', ({ A }) => {
  A(B(1.5, 0.55, 2.25, 0.18), C.leaf, { t: [0, 0.6, 0] }, 0.6);
  for (let i = 0; i < 3; i++) A(B(1.54, 0.34, 0.3, 0.08), '#a9c95a', { t: [0, 0.66, -0.8 + i * 0.8] }, 0.6);
  A(B(1.3, 0.1, 2.0), C.ink, { t: [0, 0.87, 0] });
  for (const z of [0.42, -0.6]) {
    A(B(1.3, 0.7, 0.14, 0.05), C.orange, { t: [0, 1.15, z - 0.28] });
    A(cyl(0.14, 0.5, 4, 0.01), C.gold, { t: [0, 1.7, z - 0.28], s: [0.4, 1, 1] });
    for (const x of [0.34, -0.34]) person(A, [x, 0.86, z - 0.1], 0, 'up');
  }
  for (const s of [1, -1])
    A(
      tube(
        [
          [s * 0.7, 0.6, 0.2],
          [s * 1.1, 0.5, 0.5],
          [s * 1.15, 0.15, 0.8],
        ],
        [0.14, 0.1, 0.06],
        5,
      ),
      C.leaf,
    );
});
put('igtail', ({ A }) => {
  A(
    tube(
      [
        [0, 0.7, 1.1],
        [0, 0.72, 0],
        [0, 0.8, -1.2],
        [0.1, 1.2, -2.4],
        [0, 1.9, -3.2],
        [0.1, 2.9, -3.5],
      ],
      [0.62, 0.55, 0.38, 0.24, 0.12, 0.03],
      9,
    ),
    C.leaf,
    null,
    0.6,
  );
  for (const [z, r] of [
    [0.5, 0.62],
    [-0.4, 0.5],
    [-1.2, 0.39],
  ])
    A(cyl(r, 0.22, 10, r, 'z'), '#a9c95a', { t: [0, 0.74, z] }, 0.6);
  scale(A, 5, 0.9, -1.2, 1.15, 0.5);
});

// ---- paper animals on wagons -----------------------------------------------------------------------------------------
[
  ['float1', 'cat', C.pink, [C.gold, C.aqua, C.orange]],
  ['float2', 'hare', C.aqua, [C.orange, C.pink, C.yellow]],
  ['float3', 'dillo', C.orange, [C.plum, C.gold, C.pink]],
].forEach(([id, kind, body, c]) =>
  put(
    id,
    (H) => {
      const { A, T, K, R } = H;
      T(B(3.4, 1.1, 7.6, 0.1), '#ffffff', { t: [0, 0.8, 0] });
      A(B(3.6, 0.16, 7.8), C.gold, { t: [0, 1.4, 0] });
      lights(
        K,
        [
          [-1.8, 1.4, 3.92],
          [1.8, 1.4, 3.92],
          [1.8, 1.4, -3.92],
          [-1.8, 1.4, -3.92],
        ],
        0.5,
        0.09,
        FUN,
        true,
      );
      for (let i = 0; i < 15; i++)
        bloom(A, [(i % 2 ? 1 : -1) * 1.73, 0.8, -3.3 + (i >> 1) * 1.0], 0.44, PAPER[i % 6], C.cream, 8, [0, i % 2 ? HP : -HP, 0]);
      for (let i = 0; i < 3; i++) bloom(A, [-1 + i, 0.8, 3.86], 0.42, PAPER[i], C.cream, 8);
      for (const s of [1, -1]) for (const z of [-2.4, 2.4]) A(cyl(0.36, 0.3, 11, 0.36, 'x'), C.iron, { t: [s * 1.4, 0.36, z] });
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        A(
          sphere(0.3, 6, 4),
          i % 3 ? C.leaf : [C.orange, C.gold][i % 2],
          { t: [Math.sin(a) * 1.4, 1.6, Math.cos(a) * 3.4], s: [1, 0.8 + R() * 0.5, 1] },
          0.95,
        );
      }
      sub(H, (h) => critter(h, kind, { body, c }), { t: [0, 1.45, 0.1], s: 2.15 });
    },
    { max: 5200, mid: 1100, low: 260 },
  ),
);

// ---- food ------------------------------------------------------------------------------------------------------------
foodTruck('trucktorta', C.red, (H) => sub(H, (h, a) => torta(a, 3.6, 1.9), { t: [-0.4, 2.95, 0], r: [0, 0.2, 0.05] }));
foodTruck('trucktaco', C.aqua, (H, A) => {
  const shell = new Mesh();
  for (let i = 0; i < 14; i++) {
    const p = (k, z) => {
      const a = (k / 14) * PI;
      return [Math.cos(a) * 1.7 - 0.4, 2.95 + Math.sin(a) * 1.5, z * (0.2 + Math.sin(a) * 0.5)];
    };
    for (const s of [1, -1]) shell.add(sheet([p(i, 0.2 * s), p(i + 1, 0.2 * s), p(i + 1, s * 0.95), p(i, s * 0.95)]), null);
    shell.add(sheet([[-0.4, 2.95, 0.62], p(i, 1), p(i + 1, 1)]), null);
    shell.add(sheet([[-0.4, 2.95, -0.62], p(i, -1), p(i + 1, -1)]), null);
  }
  A(shell, '#eec26a', null, 0.8);
  for (let i = 0; i < 11; i++) {
    const a = 0.25 + (i / 10) * 2.65;
    A(sphere(0.27, 7, 4), ['#8fc04a', C.red, '#8a4a2a', C.white][i % 4], {
      t: [Math.cos(a) * 1.55 - 0.4, 2.95 + Math.sin(a) * 1.42, (i % 3) * 0.16 - 0.16],
      s: [1, 0.8, 1],
    });
  }
});
foodTruck('truckpaleta', C.pink, (H, A) => {
  const bar = (x, c, c2, a) =>
    sub(
      H,
      (h, q) => {
        q(
          extrude(
            [
              [-0.62, 0],
              [0.62, 0],
              [0.62, 1.6],
              [0.44, 2.1],
              [0, 2.3],
              [-0.44, 2.1],
              [-0.62, 1.6],
            ],
            -0.24,
            0.24,
          ),
          c,
          null,
          0.3,
        );
        q(
          extrude(
            [
              [-0.625, 0],
              [0.625, 0],
              [0.625, 0.7],
              [-0.625, 0.9],
            ],
            -0.245,
            0.245,
          ),
          c2,
          null,
          0.3,
        );
        q(B(0.24, 1.0, 0.1), C.pale, { t: [0, -0.4, 0] });
        for (let i = 0; i < 5; i++)
          q(sphere(0.13, 6, 4), C.cream, { t: [-0.3 + (i % 3) * 0.3, 1.1 + (i % 2) * 0.55, 0.24], s: [1, 1, 0.4] });
      },
      { t: [x, 3.4, 0], r: [0, 0, a] },
    );
  bar(-1.3, C.red, C.gold, 0.2);
  bar(0.5, C.leaf, C.cream, -0.16);
});
foodTruck('truckelote', C.bottle, (H, A) => {
  const cob = (x, a) =>
    sub(
      H,
      (h, q) => {
        q(
          rev(
            [
              [0.36, 0],
              [0.46, 0.5],
              [0.44, 1.5],
              [0.3, 2.1],
              [0, 2.3],
            ],
            12,
          ),
          C.yellow,
          null,
          0.7,
        );
        for (let i = 0; i < 20; i++)
          q(sphere(0.09, 5, 3), i % 4 ? '#ffe07a' : C.white, {
            t: [Math.sin(i * 2.4) * 0.45, 0.35 + i * 0.075, Math.cos(i * 2.4) * 0.45],
          });
        for (let i = 0; i < 4; i++)
          q(
            sheet([
              [0, -0.1, 0],
              [Math.sin(i * 1.57) * 0.55, 0.5, Math.cos(i * 1.57) * 0.55],
              [Math.sin(i * 1.57 + 0.3) * 0.95, 1.3, Math.cos(i * 1.57 + 0.3) * 0.95],
              [Math.sin(i * 1.57 + 0.6) * 0.55, 0.5, Math.cos(i * 1.57 + 0.6) * 0.55],
            ]),
            C.leaf,
          );
        q(cyl(0.07, 0.9, 6), C.pale, { t: [0, -0.4, 0] });
      },
      { t: [x, 3.2, 0], r: [0.1, 0, a] },
    );
  cob(-1.4, 0.3);
  cob(0.4, -0.25);
});
/** Glass jars as big as a child, one for every color of fruit. */
marketStall('aguas', ({ A, G }) => {
  ['#e0457a', '#f2b134', '#8fb339', '#f3ead2', '#d8412f'].forEach((c, i) => {
    const x = -1.5 + i * 0.75;
    A(
      rev(
        [
          [0.26, 0.92],
          [0.32, 1.1],
          [0.32, 1.5],
          [0.22, 1.62],
        ],
        12,
      ),
      c,
      { t: [x, 0, 1.1] },
      0.15,
    );
    A(
      rev(
        [
          [0.24, 1.62],
          [0.3, 1.72],
          [0.3, 1.76],
          [0, 1.78],
        ],
        12,
      ),
      C.white,
      { t: [x, 0, 1.1] },
      0.2,
    );
  });
  person(A, [-0.6, 0, 0.2], 0, 'stand');
  person(A, [0.8, 0, 0.1], 0, 'wave');
});
marketStall('churros', ({ A }) => {
  A(cyl(0.62, 0.3, 16, 0.7), C.steel, { t: [-0.9, 1.0, 1.1] }, 0.3, 0.7);
  A(cyl(0.6, 0.04, 16), '#a06a2a', { t: [-0.9, 1.16, 1.1] }, 0.2);
  const s = [];
  for (let i = 0; i < 26; i++)
    s.push([Math.cos(i * 0.62) * (0.1 + i * 0.017) - 0.9, 1.2, Math.sin(i * 0.62) * (0.1 + i * 0.017) + 1.1]);
  A(tube(s, 0.05, 4), C.batter);
  for (let i = 0; i < 12; i++)
    A(cyl(0.045, 0.62, 5), i % 2 ? C.batter : C.crust, {
      t: [0.3 + (i % 6) * 0.2, 1.1 + (i > 5 ? 0.1 : 0), 1.1],
      r: [HP * 0.8, 0.2 * (i % 3), 0],
    });
  for (let i = 0; i < 3; i++) A(cyl(0.16, 0.34, 9, 0.2), [C.pink, C.cream, C.pink][i], { t: [1.2 + i * 0.26, 1.06, 0.84] });
  person(A, [-0.4, 0, 0.1], 0, 'stand', { shirt: C.white });
});
marketStall('fruit', ({ A, R }) => {
  const kinds = [
    [C.red, 0.13],
    [C.orange, 0.14],
    ['#8fb339', 0.15],
    [C.yellow, 0.12],
    ['#7a3f8f', 0.1],
    ['#4f8f3c', 0.2],
  ];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const [c, r] = kinds[(i + j * 2) % 6],
        x = -1.6 + i * 0.64,
        z = 1.4 - j * 0.62,
        y = 0.94 + j * 0.2;
      A(B(0.58, 0.14, 0.54), C.wood, { t: [x, y, z], r: [0.25, 0, 0] });
      for (let k = 0; k < 6; k++)
        A(sphere(r, 6, 4), c, { t: [x - 0.18 + (k % 3) * 0.18, y + 0.14 + (k > 2 ? 0.06 : 0), z + (k > 2 ? -0.13 : 0.1)] }, 0.6);
    }
  for (let i = 0; i < 4; i++) A(sphere(0.3, 9, 6), C.bottle, { t: [-1.5 + i * 0.75, 0.3, 1.85], s: [1.25, 1, 1] }, 0.4);
  person(A, [0.3, 0, 0.1], 0, 'stand');
});
marketStall('pots', ({ A }) => {
  const pot = (x, y, z, s, c, k) => {
    A(
      rev(
        [
          [0.14, 0],
          [0.26, 0.12],
          [0.3, 0.28],
          [0.18, 0.42],
          [0.22, 0.5],
          [0.16, 0.5],
          [0, 0.4],
        ],
        11,
      ),
      c,
      { t: [x, y, z], s },
      0.5,
    );
    A(
      rev(
        [
          [0.302, 0.22],
          [0.305, 0.3],
        ],
        11,
      ),
      k,
      { t: [x, y, z], s },
      0.5,
    );
  };
  for (let i = 0; i < 7; i++)
    pot(
      -1.6 + i * 0.54,
      0.92,
      1.0 + (i % 2) * 0.24,
      0.86 + (i % 3) * 0.14,
      [C.clay, C.aqua, C.cream, C.clay][i % 4],
      [C.cream, C.yellow, C.blue, C.gold][i % 4],
    );
  for (let i = 0; i < 5; i++)
    pot(
      -1.7 + i * 0.85,
      0,
      2.05 + (i % 2) * 0.3,
      1.5 + (i % 2) * 0.3,
      [C.clay, C.navy, C.clay][i % 3],
      [C.gold, C.pink, C.cream][i % 3],
    );
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++)
      A(
        cyl(0.24, 0.05, 13, 0.24, 'z'),
        [C.blue, C.aqua, C.gold, C.pink][(i + j) % 4],
        { t: [-1.5 + i * 0.6, 1.5 + j * 0.56, -1.46] },
        0.3,
      );
  person(A, [1.2, 0, 0], 0, 'sit');
});
marketStall('cloth', ({ A, T }) => {
  for (let i = 0; i < 6; i++) {
    const x = -1.6 + i * 0.64;
    for (let k = 0; k < 7; k++)
      A(
        sheet([
          [x - 0.27, 2.25 - k * 0.2, 1.5],
          [x + 0.27, 2.25 - k * 0.2, 1.5],
          [x + 0.27, 2.05 - k * 0.2, 1.52],
          [x - 0.27, 2.05 - k * 0.2, 1.52],
        ]),
        PAPER[(i * 3 + k * (1 + (i % 2))) % 7],
        null,
        0.95,
      );
  }
  A(post([-1.95, 2.28, 1.48], [1.95, 2.28, 1.48], 0.03, 4), C.wood);
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 4; k++)
      A(B(0.6, 0.12, 0.5, 0.03), PAPER[(i + k * 2) % 7], { t: [-1.45 + i * 0.72, 0.98 + k * 0.12, 1.0] }, 0.95);
  for (let i = 0; i < 9; i++)
    A(
      sheet([
        [-1.9 + i * 0.42, 2.5, -1.5],
        [-1.5 + i * 0.42, 2.5, -1.5],
        [-1.5 + i * 0.42, 0.9, -1.48],
        [-1.9 + i * 0.42, 0.9, -1.48],
      ]),
      PAPER[(i * 2) % 7],
      null,
      0.95,
    );
  person(A, [0.4, 0, 0], 0, 'wave');
});
marketStall(
  'flowers',
  ({ A, R }) => {
    for (let i = 0; i < 8; i++) {
      const x = -1.75 + i * 0.5,
        z = 1.9 - (i % 2) * 0.5,
        c = [C.orange, C.gold, C.pink, C.white, C.red][i % 5];
      A(cyl(0.2, 0.42, 9, 0.24), C.zinc, { t: [x, 0.22 + (i % 2) * 0.5, z] }, 0.4, 0.5);
      for (let k = 0; k < 7; k++)
        A(
          sphere(0.12, 6, 4),
          c,
          { t: [x + Math.sin(k * 2.4) * 0.17, 0.64 + (i % 2) * 0.5 + (k % 3) * 0.1, z + Math.cos(k * 2.4) * 0.17] },
          0.95,
        );
    }
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 7; k++)
        A(sphere(0.13, 6, 4), k % 2 ? C.orange : C.gold, { t: [-1.5 + i * 0.75, 0.98 + (k % 2) * 0.12, 0.84 + k * 0.1] }, 0.95);
    for (let i = 0; i < 4; i++)
      A(
        tube(
          circle(0, 0, 0.3, 12).map(([x, y]) => [-1.3 + i * 0.87 + x, 1.75 + y, -1.44]),
          0.09,
          5,
          true,
        ),
        [C.orange, C.pink, C.gold, C.white][i],
        null,
        0.95,
      );
    person(A, [-0.2, 0, 0.1], 0, 'stand');
  },
  { counter: false },
);
/** Masks for everybody who would like to be somebody else. */
marketStall('masks', ({ A }) => {
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 6; i++) {
      const x = -1.55 + i * 0.62,
        y = 0.95 + j * 0.56,
        c = PAPER[(i * 2 + j) % 7];
      A(sphere(0.2, 9, 6), c, { t: [x, y, -1.44], s: [0.9, 1.15, 0.5] }, 0.5);
      for (const s of [1, -1]) {
        A(sphere(0.045, 5, 3), C.white, { t: [x + s * 0.07, y + 0.05, -1.35] });
        if (j % 2) A(cyl(0.05, 0.18, 4, 0.01), PAPER[(i + 3) % 7], { t: [x + s * 0.13, y + 0.24, -1.44], r: [0, 0, -s * 0.4] });
      }
    }
  for (let i = 0; i < 5; i++)
    A(sphere(0.17, 8, 5), PAPER[(i * 3) % 7], { t: [-1.4 + i * 0.7, 1.08, 1.1], s: [0.9, 1.15, 0.8] }, 0.5);
  person(A, [0.6, 0, 0], 0, 'wave', { shirt: C.gold });
});
/** Small stars for small birthdays. */
marketStall('pinatas', ({ A }) => {
  const star = (x, y, z, r, k) => {
    A(sphere(r, 8, 5), PAPER[k % 6], { t: [x, y, z] }, 0.95);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      A(
        tube(
          [
            [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, z],
            [x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2, z],
          ],
          [r * 0.4, 0.01],
          5,
        ),
        PAPER[(k + i) % 6],
        null,
        0.95,
      );
    }
    A(post([x, y + r, z], [x, 2.5, z], 0.008, 3), C.cream);
  };
  for (let i = 0; i < 5; i++) star(-1.6 + i * 0.8, 1.85 - (i % 2) * 0.35, 1.35, 0.19, i);
  for (let i = 0; i < 4; i++) star(-1.3 + i * 0.87, 1.7, -0.9, 0.24, i + 2);
  for (let i = 0; i < 8; i++) A(sphere(0.07, 5, 3), PAPER[i % 6], { t: [-1.4 + i * 0.4, 1.0, 1.1 + (i % 2) * 0.2] });
  person(A, [0.2, 0, 0.1], 0, 'stand');
});
/** Six meters of the longest torta in the world, on its table. Put many in a row. Length along z. */
put('longtorta', ({ A, T }) => {
  A(B(1.5, 0.07, 6), C.pale, { t: [0, 0.8, 0] });
  T(B(1.56, 0.34, 6.02), '#ffffff', { t: [0, 0.64, 0] });
  for (const z of [-2.4, 2.4]) for (const s of [1, -1]) A(B(0.08, 0.8, 0.08), C.wood, { t: [s * 0.6, 0.4, z] });
  const half = (y, h, c, r) =>
    A(
      extrude(
        circle(0, 0, 0.5, 14).map(([a, b]) => [a, Math.max(b, -0.12) * h]),
        -3,
        3,
        [],
        40,
      ),
      c,
      { t: [0, y, 0] },
      r,
    );
  half(0.9, 0.5, C.batter, 0.7);
  A(B(1.08, 0.08, 6), '#8fc04a', { t: [0, 1.12, 0] });
  for (let i = 0; i < 12; i++)
    A(cyl(0.3, 0.05, 9), i % 2 ? C.red : C.yellow, { t: [(i % 2 ? 1 : -1) * 0.16, 1.18, -2.75 + i * 0.5] }, 0.4);
  half(1.26, 0.72, C.batter, 0.7);
  for (let i = 0; i < 6; i++)
    A(
      tube(
        [
          [-0.34, 1.52, -2.6 + i],
          [0, 1.64, -2.4 + i],
          [0.34, 1.52, -2.2 + i],
        ],
        0.022,
        4,
      ),
      C.crust,
    );
});

// ---- green things and paper -------------------------------------------------------------------------------------------
/** Cut paper over a street, 17 m from mast to mast. */
put(
  'picado',
  ({ A, T }) => {
    const y = (f) => 6.3 - Math.sin(f * PI) * 0.9;
    for (const s of [1, -1]) A(cyl(0.08, 6.4, 5, 0.06), C.red, { t: [s * 8.5, 3.2, 0] });
    A(
      tube(
        Array.from({ length: 11 }, (_, i) => [lerp(-8.5, 8.5, i / 10), y(i / 10), 0]),
        0.015,
        3,
      ),
      C.cream,
    );
    for (let i = 0; i < 15; i++) {
      const x = -7.9 + i * 1.13,
        q = y((x + 8.5) / 17) - 0.02,
        c = PAPER[i % 6],
        w = 0.48,
        h = 0.95;
      // a frame, a flower in the middle, teeth at the bottom
      const P = (a, b) => [x + a * w, q - b * h, 0.03 * Math.sin(b * 3 + i)];
      for (const p of [
        [P(-1, 0), P(1, 0), P(1, 0.22), P(-1, 0.22)],
        [P(-1, 0.22), P(-0.62, 0.22), P(-0.62, 0.78), P(-1, 0.78)],
        [P(0.62, 0.22), P(1, 0.22), P(1, 0.78), P(0.62, 0.78)],
        [
          P(-1, 0.78),
          P(1, 0.78),
          P(1, 0.92),
          P(0.66, 1.08),
          P(0.33, 0.92),
          P(0, 1.08),
          P(-0.33, 0.92),
          P(-0.66, 1.08),
          P(-1, 0.92),
        ],
        [P(0, 0.26), P(0.42, 0.5), P(0, 0.74), P(-0.42, 0.5)],
      ])
        (i % 5 === 4 ? T : A)(sheet(p), i % 5 === 4 ? '#ffffff' : c, null, 0.95);
    }
  },
  { mid: 300, low: 60 },
);
/** The same without masts, 12 m, for hanging between roofs. */
put(
  'picadoline',
  ({ A }) => {
    const y = (f) => 5.6 - Math.sin(f * PI) * 0.5;
    A(
      tube(
        Array.from({ length: 9 }, (_, i) => [lerp(-6, 6, i / 8), y(i / 8), 0]),
        0.018,
        3,
      ),
      C.cream,
    );
    for (let i = 0; i < 10; i++) {
      const x = -5.3 + i * 1.18,
        q = y((x + 6) / 12) - 0.02,
        P = (a, b) => [x + a * 0.5, q - b * 1.0, 0.03 * Math.sin(b * 3 + i)];
      for (const p of [
        [P(-1, 0), P(1, 0), P(1, 0.22), P(-1, 0.22)],
        [P(-1, 0.22), P(-0.62, 0.22), P(-0.62, 0.78), P(-1, 0.78)],
        [P(0.62, 0.22), P(1, 0.22), P(1, 0.78), P(0.62, 0.78)],
        [
          P(-1, 0.78),
          P(1, 0.78),
          P(1, 0.92),
          P(0.66, 1.08),
          P(0.33, 0.92),
          P(0, 1.08),
          P(-0.33, 0.92),
          P(-0.66, 1.08),
          P(-1, 0.92),
        ],
        [P(0, 0.26), P(0.42, 0.5), P(0, 0.74), P(-0.42, 0.5)],
      ])
        A(sheet(p), PAPER[(i * 5 + 1) % 6], null, 0.95);
    }
  },
  { mid: 200, low: 40 },
);
/** An arch of marigolds over a lane, 9 m wide. */
put(
  'flowerarch',
  ({ A, R }) => {
    const P = Array.from({ length: 21 }, (_, i) => [
      Math.cos((i / 20) * PI) * 4.7,
      i && i < 20 ? 0.6 + Math.sin((i / 20) * PI) * 5.6 : 0,
      0,
    ]);
    A(tube(P, 0.16, 6), C.leaf);
    for (let i = 0; i < 74; i++) {
      const f = (i / 73) * 20,
        k = Math.min(19, Math.floor(f)),
        p = P[k].map((v, a) => lerp(v, P[k + 1][a], f - k)),
        a = R() * TAU;
      A(
        sphere(0.34, 6, 4),
        [C.orange, C.gold, C.orange, C.pink, C.leaf][i % 5],
        { t: [p[0] + Math.cos(a) * 0.24, Math.max(0.25, p[1] + Math.sin(a) * 0.24), Math.sin(a * 2) * 0.28], s: [1, 0.9, 1] },
        0.95,
      );
    }
  },
  { mid: 420, low: 110 },
);
/** Agave in a painted tub. */
put('agave', ({ A, T }) => {
  T(cyl(0.5, 0.62, 10, 0.62), '#ffffff', { t: [0, 0.31, 0] });
  A(cyl(0.6, 0.06, 10), C.dark, { t: [0, 0.6, 0] });
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      e = 0.35 + (i / 17) * 1.0,
      l = 1.25 - (i / 17) * 0.25,
      c = Math.cos(e),
      s = Math.sin(e),
      w = 0.11;
    const at = (r, k, o) => [
      Math.sin(a) * r * c + Math.cos(a) * o,
      0.62 + r * s - r * r * 0.1 * (1 - k),
      Math.cos(a) * r * c - Math.sin(a) * o,
    ];
    A(
      sheet([at(0.05, 0, -w), at(l * 0.5, 0.5, -w), at(l, 1, 0), at(l * 0.5, 0.5, w), at(0.05, 0, w)]),
      i % 2 ? '#5f9a86' : '#4f8a78',
      null,
      0.7,
    );
  }
});
/** Organ pipe cactus, three meters. */
put('organ', ({ A }) => {
  ring(7, 0.42, (a, x, z, i) => {
    const h = 1.7 + ((i * 7) % 5) * 0.4;
    A(
      rev(
        [
          [0.17, 0],
          [0.2, h * 0.7],
          [0.13, h - 0.06],
          [0, h],
        ],
        7,
        60,
      ),
      i % 2 ? '#4f8a58' : '#5b9660',
      { t: [i === 6 ? 0 : x, 0, i === 6 ? 0 : z] },
      0.8,
    );
  });
  A(cyl(0.85, 0.16, 10, 0.95), C.clay, { t: [0, 0.08, 0] });
});
/** Kite of paper and reeds, 3 m across, with a tail. */
put('kite', ({ A, T }) => {
  const P = circle(0, 0, 1.6, 6).map(([x, y]) => [x, y, 0]);
  for (let i = 0; i < 6; i++)
    (i % 2 ? T : A)(
      sheet([[0, 0, 0.12], P[i], P[(i + 1) % 6]]),
      i % 2 ? '#ffffff' : [C.cream, C.gold, C.pink][i >> 1],
      null,
      0.95,
    );
  for (let i = 0; i < 3; i++) A(post(P[i], P[i + 3], 0.02, 3), C.wood);
  const t = Array.from({ length: 12 }, (_, i) => [Math.sin(i * 0.8) * 0.3, -1.5 - i * 0.55, 0]);
  A(tube(t, 0.02, 3), C.cream);
  for (let i = 1; i < 12; i += 1)
    A(
      sheet([
        [t[i][0] - 0.22, t[i][1], 0],
        [t[i][0], t[i][1] + 0.16, 0],
        [t[i][0] + 0.22, t[i][1], 0],
        [t[i][0], t[i][1] - 0.16, 0],
      ]),
      PAPER[i % 6],
    );
});
/** A bread roll of 26 meters, on a rope. Everybody would like to know who baked it. */
put(
  'blimp',
  ({ A, G, K }) => {
    const prof = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18,
        x = -13 + f * 26;
      prof.push([Math.max(0.02, 4.3 * Math.pow(Math.sin(f * PI), 0.55) * (1 - 0.12 * Math.cos(f * TAU))), x]);
    }
    const m = rev(prof, 22, 60);
    A(m, C.batter, { r: [0, 0, -HP], s: [1, 0.86, 1] }, 0.7);
    A(
      tube(
        spline(
          [
            [-9.5, 2.9, 0],
            [-4, 3.95, 0.3],
            [0, 4.05, -0.2],
            [4, 3.95, 0.3],
            [9.5, 2.9, 0],
          ],
          20,
        ),
        [0.1, 0.5, 0.75, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.85, 0.65, 0.4, 0.1],
        8,
      ),
      '#f0c888',
      { s: [1, 0.96, 1] },
      0.9,
    );
    const R0 = (x) => 4.3 * Math.pow(Math.sin(((x + 13) / 26) * PI), 0.55) * (1 - 0.12 * Math.cos(((x + 13) / 26) * TAU));
    for (const s of [1, -1]) {
      [...'TORTA .5'].forEach((ch, i) => {
        const x = (i - 3.5) * 2.0;
        if (ch !== ' ') letters(A, ch, 2.2, C.red, [s * x, 0.2, s * (R0(s * x) + 0.03)], 0.1, [0, s > 0 ? 0 : PI, 0]);
      });
      for (const q of [1, -1])
        A(
          extrude(
            [
              [0, 0],
              [3.4, 0],
              [1.4, 2.8],
              [-0.6, 2.8],
            ],
            -0.1,
            0.1,
          ),
          q > 0 ? C.red : C.aqua,
          { t: [-12.4, q * 1.2, s * 0.9], r: [q * s * 0.75 + (q < 0 ? PI : 0), 0, 0] },
        );
    }
    A(B(4.4, 1.2, 1.4, 0.3), C.cream, { t: [0.4, -4.4, 0] });
    for (let i = 0; i < 4; i++) G(B(0.7, 0.44, 1.44), '#ffe2a6', { t: [-1.1 + i * 1.0, -4.3, 0] });
    lights(
      K,
      [
        [-9, -2.8, 0],
        [9, -2.8, 0],
      ],
      0.9,
      0.14,
      FUN,
    );
  },
  { mid: 900, low: 220 },
);
