// What makes the festival around the long table what it is: an opera house of canvas and gold paint, a crepe pan for two hundred people, a
// pot with a fork that never stops turning, macaroni on rails, a velodrome, hedges, cheese, bread, and lasagne hung out to dry.
import {
  P,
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
  truss,
  awning,
  parasol,
  letters,
  person,
  sub,
  wheel,
  xf,
} from './shapes.mjs';
import { ringPath, hoop, stageWings, band, spots, marketStall, foodTruck } from './fair-common.mjs';
import { LOOK } from './fair-look.mjs';
import { fromProps } from './from-props.mjs';
const { FUN } = LOOK,
  MACARON = ['#e6a6ae', '#b7d3ae', '#f2cf3c', '#c9b3e0', '#c9774a', '#fbf4e2'],
  LAMPION = ['#ff6a52', '#ffd257', '#7fa8ff', '#fff0cf', '#7fcf8a'],
  CURTAIN = ['#b52b25', '#8d1f1c'];

/** Halfway between a color and white. */
const pale = (hex, f = 0.5) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(lerp(parseInt(hex.slice(i, i + 2), 16), 250, f))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/** Gingham, w by d meters in squares of about s, flat at the origin. */
const gingham = (A, w, d, col, t = null, s = 0.4) => {
  const nx = Math.max(2, Math.round(w / s)),
    nz = Math.max(2, Math.round(d / s)),
    M = [new Mesh(), new Mesh(), new Mesh()],
    p = (i, j) => [(i / nx - 0.5) * w, 0, (j / nz - 0.5) * d];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) M[(i % 2) + (j % 2)].add(sheet([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]), null);
  [C.white, pale(col), col].forEach((c, k) => A(M[k], c, t, 0.9));
};
/** A crepe lying flat at the origin, brown where the pan was hottest. Both sides if `two`. */
const crepe = (A, r, n = 22, seed = 1, two = false) => {
  A(cyl(r, r * 0.03, n), C.batter, null, 0.75);
  A(tube(ringPath(r * 0.985, 0, n), r * 0.02, 4, true), '#b97d38', null, 0.75);
  for (const s of two ? [1, -1] : [1])
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4 + seed * s,
        q = r * 0.92 * Math.sqrt((i + 0.5) / 15);
      A(
        cyl(r * (0.05 + ((i * 7) % 5) * 0.016), r * 0.012, 7),
        i % 3 ? '#cf9a54' : '#b97d38',
        { t: [Math.sin(a) * q, s * r * 0.016, Math.cos(a) * q], s: [1.4, 1, 0.9], r: [0, a, 0] },
        0.75,
      );
    }
};
/** Folded in four, 90 degrees wide, tip down: for roofs and signs. */
const folded = (A, r) => {
  const arc = Array.from({ length: 11 }, (_, i) => [
    Math.cos(PI * 0.25 + (i / 10) * HP) * r,
    Math.sin(PI * 0.25 + (i / 10) * HP) * r,
  ]);
  for (let k = 0; k < 4; k++)
    A(
      extrude([[0, 0], ...arc.map(([x, y]) => [x * (1 - k * 0.03), y * (1 - k * 0.045)])], -0.05, 0.05),
      k % 2 ? C.batter : '#dba95c',
      { t: [0, 0, -0.17 + k * 0.11] },
    );
};
const tomato = (A, r, t) => {
  A(sphere(r, 12, 8), C.red, { t, s: [1, 0.84, 1] }, 0.3);
  for (let i = 0; i < 5; i++)
    A(
      sheet([
        [t[0], t[1] + r * 0.84, t[2]],
        [t[0] + Math.sin(i * 1.257 - 0.2) * r * 0.4, t[1] + r * 0.82, t[2] + Math.cos(i * 1.257 - 0.2) * r * 0.4],
        [t[0] + Math.sin(i * 1.257) * r * 0.72, t[1] + r * 0.68, t[2] + Math.cos(i * 1.257) * r * 0.72],
        [t[0] + Math.sin(i * 1.257 + 0.2) * r * 0.4, t[1] + r * 0.82, t[2] + Math.cos(i * 1.257 + 0.2) * r * 0.4],
      ]),
      C.leaf,
    );
  A(cyl(r * 0.07, r * 0.24, 5), C.leaf, { t: [t[0], t[1] + r * 0.92, t[2]] });
};
/** Fork standing on its tines at the origin, h meters high. */
const fork = (A, h, col = '#c3c8cc') => {
  const k = h / 12;
  for (let i = 0; i < 4; i++)
    A(
      tube(
        [
          [(i - 1.5) * 0.52 * k, 0, 0],
          [(i - 1.5) * 0.52 * k, 2.5 * k, 0.1 * k],
        ],
        [0.05 * k, 0.13 * k],
        6,
      ),
      col,
      null,
      0.3,
      0.75,
    );
  A(
    extrude(
      [
        [-0.98 * k, 2.4 * k],
        [0.98 * k, 2.4 * k],
        [0.9 * k, 3.2 * k],
        [0.3 * k, 4.1 * k],
        [-0.3 * k, 4.1 * k],
        [-0.9 * k, 3.2 * k],
      ],
      -0.03 * k,
      0.17 * k,
    ),
    col,
    null,
    0.3,
    0.75,
  );
  A(
    tube(
      [
        [0, 4.0 * k, 0.07 * k],
        [0, 8 * k, 0],
        [0, 12 * k, 0.1 * k],
      ],
      [0.2 * k, 0.17 * k, 0.3 * k],
      8,
    ),
    col,
    null,
    0.3,
    0.75,
  );
  A(sphere(0.34 * k, 9, 6), col, { t: [0, 12 * k, 0.1 * k], s: [1, 1.5, 0.5] }, 0.3, 0.75);
};
const whisk = (A, h, col = '#c3c8cc') => {
  const k = h / 12;
  A(cyl(0.36 * k, 4.6 * k, 9, 0.3 * k), C.wood, { t: [0, 2.3 * k, 0] });
  A(cyl(0.42 * k, 0.5 * k, 9, 0.36 * k), col, { t: [0, 4.7 * k, 0] }, 0.3, 0.75);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI;
    A(
      tube(
        spline(
          [
            [0.2, 4.9],
            [1.3, 7.4],
            [1.55, 9.6],
            [0.8, 11.6],
            [0, 12],
            [-0.8, 11.6],
            [-1.55, 9.6],
            [-1.3, 7.4],
            [-0.2, 4.9],
          ],
          18,
        ).map(([x, y]) => [x * k * Math.cos(a), y * k, x * k * Math.sin(a)]),
        0.06 * k,
        4,
      ),
      col,
      null,
      0.3,
      0.75,
    );
  }
};
/** An accordion in front of somebody who stands at [x, y, z]. */
const accordion = (A, x, y, z, col = C.red) => {
  for (const s of [1, -1])
    A(B(0.13, 0.42, 0.26, 0.03), s > 0 ? col : C.ink, { t: [x + s * 0.27, y + 1.12, z + 0.32], r: [0, 0, s * 0.16] }, 0.3);
  for (let i = 0; i < 6; i++)
    A(B(0.05, 0.38, 0.22), i % 2 ? C.cream : col, { t: [x - 0.17 + i * 0.068, y + 1.14 - Math.abs(i - 2.5) * 0.012, z + 0.32] });
};

// ---- the stands from the roadside, and the table itself ------------------------------------------------------------
const road = await fromProps(new URL(`../../src/series/${LOOK.entry}/assets/props.glb`, import.meta.url).pathname, [
  'crepestand',
  'pastashack',
  'longtable',
]);
/** A few boxes for the far side of the festival, and for the table a few more up close. */
const simple = (fn) => {
  const m = new Mesh();
  fn((g, c, t, rough = 0.85, metal = 0) => m.add(g.paint(c, rough, metal), t ? xf(t) : null));
  return m;
};
const table = (near) =>
  simple((A) => {
    for (const s of [1, -1]) {
      const c = s > 0 ? C.red : C.blue;
      if (near) gingham(A, 1.12, 6, c, { t: [s * 0.56, 0.83, 0] }, 0.56);
      else A(B(1.12, 0.05, 6), pale(c, 0.45), { t: [s * 0.56, 0.82, 0] });
      A(
        sheet([
          [s * 1.13, 0.84, -3],
          [s * 1.13, 0.84, 3],
          [s * 1.14, 0.34, 3],
          [s * 1.14, 0.34, -3],
        ]),
        pale(c, 0.4),
      );
      A(B(0.36, 0.06, 5.8), C.pale, { t: [s * 1.55, 0.47, 0] });
      if (!near) continue;
      for (const z of [-2.4, 0, 2.4]) A(B(0.3, 0.45, 0.08), C.wood, { t: [s * 1.55, 0.22, z] });
      for (let i = 0; i < 6; i++) {
        A(cyl(0.17, 0.03, 8), C.white, { t: [s * 0.8, 0.85, -2.5 + i] }, 0.3);
        if ((i + (s > 0 ? 1 : 0)) % 2) A(cyl(0.13, 0.07, 7, 0.06), s < 0 ? C.batter : C.noodle, { t: [s * 0.8, 0.89, -2.5 + i] });
      }
      for (let i = 0; i < 3; i++)
        A(cyl(0.05, 0.44, 5, 0.03), s < 0 ? '#2f7d4f' : C.plum, { t: [s * 0.36, 1.05, -2 + i * 2] }, 0.25);
    }
  });
P.feast = { m: road.longtable, o: { mesh1: table(true), mesh2: table(false) } };
P.crepestand = {
  m: road.crepestand,
  o: {
    mid: 620,
    mesh2: simple((A) => {
      A(B(3.8, 1.0, 1.8), C.blue, { t: [0, 0.95, 0] });
      for (const x of [-1.35, 1.35]) A(cyl(0.44, 0.06, 7, 0.44, 'z'), C.yellow, { t: [x, 0.44, 1.1] });
      A(
        sheet([
          [-2.15, 2.95, -1.15],
          [2.15, 2.95, -1.15],
          [2.15, 3.3, 0],
          [-2.15, 3.3, 0],
        ]),
        pale(C.blue, 0.5),
      );
      A(
        sheet([
          [-2.15, 3.3, 0],
          [2.15, 3.3, 0],
          [2.15, 2.7, 1.5],
          [-2.15, 2.7, 1.5],
        ]),
        pale(C.blue, 0.5),
      );
      for (const x of [-1.85, 1.85]) A(B(0.09, 1.7, 1.7), C.white, { t: [x, 2.2, 0], s: [1, 1, 0.05] });
      A(B(3.0, 0.62, 0.1), C.navy, { t: [0, 3.42, 1.0] });
      A(
        extrude(
          [
            [0, 0],
            [1.24, 1.24],
            [0.7, 1.6],
            [0, 1.75],
            [-0.7, 1.6],
            [-1.24, 1.24],
          ],
          -0.2,
          0.2,
        ),
        C.batter,
        { t: [0, 3.62, -0.2] },
      );
      A(B(1.3, 0.34, 0.34), C.red, { t: [0, 5.34, 0] });
    }),
  },
};
P.pastashack = {
  m: road.pastashack,
  o: {
    mid: 760,
    mesh2: simple((A) => {
      A(B(4.2, 2.8, 2.7), '#a56f38', { t: [0, 1.4, -0.2] });
      A(B(3.7, 1.15, 0.06), '#3a2a1c', { t: [0, 1.95, 1.14] });
      for (const s of [1, -1])
        A(
          sheet([
            [-2.5, 3.98, -0.2],
            [2.5, 3.98, -0.2],
            [2.5, 2.76, s * 1.95 - 0.2],
            [-2.5, 2.76, s * 1.95 - 0.2],
          ]),
          C.terra,
        );
      A(
        extrude(
          [
            [-1.8, 2.8],
            [1.8, 2.8],
            [0, 3.98],
          ],
          -2.1,
          2.1,
        ),
        '#a56f38',
        { t: [0, 0, -0.2], r: [0, HP, 0] },
      );
      A(
        sheet([
          [-2.2, 2.72, 1.0],
          [2.2, 2.72, 1.0],
          [2.2, 2.2, 1.98],
          [-2.2, 2.2, 1.98],
        ]),
        pale(C.red, 0.5),
      );
      A(B(2.7, 0.64, 0.1), '#2f7d4f', { t: [0, 3.12, 1.42] });
      A(cyl(0.72, 0.95, 7, 0.3), C.noodle, { t: [0.62, 4.3, -0.14] });
      A(sphere(0.38, 5, 3), '#7a4326', { t: [0.5, 4.86, 0.1], s: [1.5, 0.8, 1] });
      A(post([0.7, 4.7, -0.15], [1.25, 7.1, -0.4], 0.07, 3), C.steel);
    }),
  },
};

// ---- stages ---------------------------------------------------------------------------------------------------------
/** The main stage: an opera house with the fourth wall missing. Front +z. */
put('operastage', (H) => {
  const { A, G, K, S } = H;
  A(B(38, 1.5, 15), C.cream, { t: [0, 0.75, 0] });
  A(B(38.4, 0.22, 15.4), C.gold, { t: [0, 1.56, 0] }, 0.4, 0.4);
  for (let i = 0; i < 14; i++) A(B(2.2, 0.8, 0.08), C.plum, { t: [-17.5 + i * 2.69, 0.78, 7.52] });
  A(B(37.4, 0.06, 14.4), '#9a6c44', { t: [0, 1.68, 0] });
  lights(
    K,
    [
      [-19, 1.34, 7.78],
      [19, 1.34, 7.78],
    ],
    0.56,
    0.1,
    FUN,
  );
  // shells along the edge, each with its lamp
  for (let i = 0; i < 13; i++) {
    A(sphere(0.42, 9, 5), C.gold, { t: [-12 + i * 2, 1.74, 7.2], s: [1, 0.95, 0.34] }, 0.35, 0.5);
    G(bulb(0.14), '#ffe2a6', { t: [-12 + i * 2, 1.86, 6.94] });
  }
  for (const s of [1, -1]) {
    // the house: three boxes on top of each other, all of them taken
    A(B(5.0, 13.8, 6.4), C.cream, { t: [s * 15.7, 8.5, 1.2] });
    for (let k = 0; k < 3; k++) {
      const y = 2.9 + k * 4.15;
      A(B(3.5, 2.3, 0.4), C.sauce, { t: [s * 15.7, y + 1.4, 4.3] });
      A(cyl(1.75, 0.4, 18, 1.75, 'z'), C.sauce, { t: [s * 15.7, y + 2.5, 4.3], s: [1, 0.55, 1] });
      for (const q of [1, -1]) A(B(0.42, 2.5, 0.3, 0.08), C.red, { t: [s * 15.7 + q * 1.62, y + 1.5, 4.62] });
      A(B(4.5, 0.28, 1.5, 0.06), C.gold, { t: [s * 15.7, y, 5.1] }, 0.4, 0.4);
      A(B(4.5, 0.86, 0.16), C.white, { t: [s * 15.7, y + 0.56, 5.8] });
      A(B(4.7, 0.13, 0.26), C.gold, { t: [s * 15.7, y + 1.03, 5.8] }, 0.4, 0.4);
      for (let i = 0; i < 5; i++)
        A(sphere(0.2, 7, 4), C.gold, { t: [s * 15.7 - 1.7 + i * 0.85, y + 0.55, 5.9], s: [1, 1, 0.4] }, 0.35, 0.5);
      for (let i = 0; i < 3; i++) person(A, [s * 15.7 - 1.1 + i * 1.1, y + 0.14, 5.1], -s * 0.3, (i + k) % 2 ? 'wave' : 'stand');
      for (const q of [1, -1]) G(sphere(0.17, 7, 5), '#ffe2a6', { t: [s * 15.7 + q * 2.2, y + 1.3, 5.9] });
    }
    for (const x of [13.35, 18.05]) {
      A(cyl(0.36, 13.2, 12, 0.3), C.white, { t: [s * x, 8.4, 4.66] });
      A(B(1.0, 0.5, 1.0, 0.08), C.gold, { t: [s * x, 15.2, 4.66] }, 0.4, 0.4);
      A(B(1.0, 0.6, 1.0, 0.08), C.gold, { t: [s * x, 1.95, 4.66] }, 0.4, 0.4);
    }
    // on the roof, where other houses keep their muses
    A(cyl(0.9, 0.7, 12, 0.7), C.gold, { t: [s * 15.7, 18.6, 2.6] }, 0.4, 0.4);
    tomato(A, 1.5, [s * 15.7, 20.2, 2.6]);
    // velvet, gathered a third of the way up
    const L = [
        [15.3, 3.0],
        [13.4, 5.4],
        [11.0, 8.3],
        [8.6, 10.5],
        [6.7, 11.5],
        [5.0, 11.0],
        [3.2, 9.9],
        [1.72, 9.0],
      ],
      M = [new Mesh(), new Mesh()],
      n = 9;
    for (let k = 0; k < n * 2; k++)
      for (let j = 0; j < L.length - 1; j++) {
        const p = (q, [y, inner]) => [s * lerp(13.3, inner, q / (n * 2)), y, 3.4 + (q % 2 ? 0.42 : 0)];
        M[k % 2].add(sheet([p(k, L[j]), p(k, L[j + 1]), p(k + 1, L[j + 1]), p(k + 1, L[j])]), null);
      }
    M.forEach((m, k) => A(m, CURTAIN[k], null, 0.95));
    A(B(2.2, 0.36, 1.1, 0.14), C.gold, { t: [s * 12.3, 6.7, 3.6], r: [0, 0, s * 0.2] }, 0.4, 0.4);
  }
  // swags across the top, with a fringe
  const M = [new Mesh(), new Mesh()];
  for (let i = 0; i < 5; i++) {
    const xa = -13.3 + i * 5.32,
      p = (f, d, j) => [xa + f * 5.32, 15.5 - Math.sin(f * PI) * d, 4.0 + j * 0.07 + Math.sin(f * PI) * 0.2];
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 10; k++) {
        const d0 = 0.1 + j * 0.58,
          d1 = d0 + 0.6;
        M[j % 2].add(sheet([p(k / 10, d0, j), p(k / 10, d1, j), p((k + 1) / 10, d1, j), p((k + 1) / 10, d0, j)]), null);
      }
    A(
      tube(
        Array.from({ length: 11 }, (_, k) => p(k / 10, 3.0, 5)),
        0.11,
        5,
      ),
      C.gold,
      null,
      0.4,
      0.4,
    );
    if (i) A(cyl(0.3, 1.5, 9, 0.12), C.gold, { t: [xa, 14.4, 4.3] }, 0.4, 0.4);
  }
  M.forEach((m, k) => A(m, CURTAIN[k], null, 0.95));
  // the beam with the name on it
  A(B(38.2, 2.4, 7.0), C.cream, { t: [0, 16.7, 1.2] });
  A(B(39.0, 0.36, 7.8, 0.08), C.gold, { t: [0, 15.55, 1.2] }, 0.4, 0.4);
  A(B(39.4, 0.5, 8.2, 0.1), C.cream, { t: [0, 18.1, 1.2] });
  A(B(18.4, 1.9, 0.3, 0.08), C.navy, { t: [0, 16.8, 4.9] });
  letters(G, 'TEATRO AL DENTE', 1.28, '#ffd98a', [0, 16.8, 5.1], 0.1);
  lights(
    K,
    [
      [-9.1, 17.66, 5.1],
      [9.1, 17.66, 5.1],
      [9.1, 15.94, 5.1],
      [-9.1, 15.94, 5.1],
    ],
    0.6,
    0.1,
    FUN,
    true,
  );
  const arc = Array.from({ length: 15 }, (_, i) => [-Math.cos((i / 14) * PI) * 9.6, 18.3 + Math.sin((i / 14) * PI) * 3.4]);
  A(extrude(arc, 2.4, 4.0), C.cream);
  A(
    tube(
      arc.map(([x, y]) => [x, y, 4.0]),
      0.24,
      6,
    ),
    C.gold,
    null,
    0.4,
    0.4,
  );
  lights(
    K,
    arc.map(([x, y]) => [x * 0.96, y - 0.3, 4.2]),
    0.66,
    0.1,
    FUN,
  );
  A(cyl(2.2, 0.4, 30, 2.2, 'z'), C.navy, { t: [0, 20.7, 4.1] });
  A(
    tube(
      circle(0, 0, 2.2, 30).map(([x, y]) => [x, 20.7 + y, 4.3]),
      0.18,
      5,
      true,
    ),
    C.gold,
    null,
    0.4,
    0.4,
  );
  sub(H, (_, a) => fork(a, 3.6, '#f6e3b0'), { t: [1.15, 19.3, 4.42], r: [0, 0, 0.68] });
  sub(H, (_, a) => whisk(a, 3.6, '#f6e3b0'), { t: [-1.15, 19.3, 4.42], r: [0, 0, -0.68] });
  // behind the curtain
  A(B(27, 14, 0.4), '#3a1a1c', { t: [0, 8.5, -6.7] });
  A(B(27, 0.4, 9.4), '#4a2022', { t: [0, 15.5, -2.2] });
  for (const s of [1, -1]) A(B(0.4, 14, 5.2), '#4a2022', { t: [s * 13.3, 8.5, -4.3] });
  A(B(36.6, 14, 0.3), C.stone, { t: [0, 8.5, -7.1] });
  A(B(18.8, 9.6, 0.2), C.gold, { t: [0, 7.7, -6.4] }, 0.4, 0.4);
  S(B(18.0, 8.8, 0.2), '#ffffff', { t: [0, 7.7, -6.3] });
  // chandelier
  for (const [r, y] of [
    [2.5, 12.2],
    [1.5, 13.2],
  ]) {
    hoop(A, r, y, 0.08, C.gold, 24, 5, 0.35, 0.5);
    for (let i = 0; i < r * 7; i++)
      G(bulb(0.15), '#ffe9c0', { t: [Math.sin((i / (r * 7)) * TAU) * r, y + 0.24, Math.cos((i / (r * 7)) * TAU) * r] });
    for (let i = 0; i < 4; i++) A(post([Math.sin(i * HP) * r, y, Math.cos(i * HP) * r], [0, 15.3, 0], 0.03, 3), C.gold);
  }
  spots(H, -9, 9, 8, 14.9, 2.6, ['#ffd98a', '#ff8a70', '#9fc4ff']);
  stageWings(H, 19.7, { front: C.sauce });
  band(H);
  for (let i = 0; i < 5; i++) A(B(2, 0.3, 0.4), C.pale, { t: [-17.6, 0.15 + i * 0.3, 9.4 - i * 0.4] });
});
/** Second stage: a bandstand by a river that is painted on the back wall. Front +z. */
put('guinguette', (H) => {
  const { A, G, K } = H;
  A(B(15.4, 0.9, 7.4), C.bottle, { t: [0, 0.45, 0] });
  for (let i = 0; i < 9; i++) A(B(1.69, 0.06, 7.3), i % 2 ? C.pale : '#b8966a', { t: [-6.8 + i * 1.7, 0.93, 0] });
  lights(
    K,
    [
      [-7.7, 0.72, 3.75],
      [7.7, 0.72, 3.75],
    ],
    0.46,
    0.09,
    FUN,
  );
  for (const x of [-7.3, -2.5, 2.5, 7.3])
    for (const z of [3.3, -3.3]) if (z < 0 || Math.abs(x) > 3) A(cyl(0.11, 4.6, 8), C.white, { t: [x, 3.2, z] });
  // the river, with two sails and the sun going down
  for (const [y0, y1, c] of [
    [1.0, 2.2, '#5f9fae'],
    [2.2, 2.6, '#7c9a5a'],
    [2.6, 5.3, '#f0d9b0'],
  ])
    A(B(14.6, y1 - y0, 0.1), c, { t: [0, (y0 + y1) / 2, -3.36] });
  A(cyl(0.7, 0.04, 18, 0.7, 'z'), '#e9953f', { t: [3.6, 2.9, -3.3] });
  for (const [x, c] of [
    [-4.2, C.white],
    [-1.4, C.red],
    [5.6, C.white],
  ]) {
    A(
      sheet([
        [x, 2.0, -3.28],
        [x + 0.9, 2.0, -3.28],
        [x, 3.4, -3.28],
      ]),
      c,
    );
    A(
      sheet([
        [x - 0.12, 2.0, -3.28],
        [x - 0.7, 2.0, -3.28],
        [x - 0.12, 3.1, -3.28],
      ]),
      c,
    );
    A(
      extrude(
        [
          [x - 0.8, 1.9],
          [x + 1.0, 1.9],
          [x + 0.7, 1.6],
          [x - 0.5, 1.6],
        ],
        -3.3,
        -3.24,
      ),
      C.dark,
    );
  }
  awning(
    A,
    A,
    15.8,
    [
      [-4.1, 5.3],
      [-0.4, 6.7],
      [4.3, 5.1],
    ],
    C.cream,
    C.bottle,
    17,
    0,
    0.46,
  );
  for (let i = 0; i < 27; i++) {
    const x = -7.6 + i * 0.585;
    A(
      sphere(0.24, 6, 4),
      i % 3 ? C.leaf : ['#e6a6ae', C.red, C.yellow][(i / 3) % 3],
      { t: [x, 4.74 - Math.abs(Math.sin(i * 0.47)) * 0.34, 4.36] },
      0.95,
    );
  }
  for (let i = 0; i < 12; i++)
    G(sphere(0.26, 8, 6), LAMPION[i % 5], { t: [-6.6 + i * 1.2, 4.2 - (i % 2) * 0.3, 2.6], s: [1, 0.86, 1] });
  A(B(9.8, 1.4, 0.24, 0.08), C.navy, { t: [0, 7.1, 3.6] });
  letters(G, 'LA GUINGUETTE', 0.84, '#ffd98a', [0, 7.1, 3.76], 0.07);
  lights(
    K,
    [
      [-4.7, 7.86, 3.72],
      [4.7, 7.86, 3.72],
    ],
    0.44,
    0.08,
    FUN,
  );
  const y = 0.96;
  person(A, [-4.4, y, 1.2], 0.1, 'play', { s: 1.1, shirt: C.cream });
  accordion(A, -4.4, y + 0.1, 1.2, C.red);
  person(A, [-1.5, y, 2.1], 0, 'wave', { s: 1.1, shirt: C.blue });
  person(A, [1.4, y, 1.3], 0, 'play', { s: 1.1, shirt: C.bottle });
  accordion(A, 1.4, y + 0.1, 1.3, C.navy);
  person(A, [4.3, y, 0.7], -0.1, 'play', { s: 1.1, shirt: C.cream });
  A(sphere(0.5, 12, 8), '#8a4a22', { t: [4.4, y + 0.6, 1.3], s: [0.85, 1.15, 0.34] }, 0.35);
  A(sphere(0.36, 12, 8), '#8a4a22', { t: [4.4, y + 1.2, 1.3], s: [0.85, 1.1, 0.34] }, 0.35);
  A(B(0.07, 1.3, 0.07), C.dark, { t: [4.4, y + 2.0, 1.34] });
  for (const x of [-4.4, -1.5, 1.4]) A(cyl(0.022, 1.5, 5), C.iron, { t: [x, y + 0.75, 2.9] });
  for (const s of [1, -1]) for (let k = 0; k < 2; k++) A(B(1.5, 1.3, 1.1, 0.05), C.iron, { t: [s * 8.7, 0.65 + k * 1.32, 2.2] });
});
/** A stage one meter high: striped booth, chef, lobster. Front +z. */
put('puppets', ({ A, G, K }) => {
  const w = 3.4;
  for (let i = 0; i < 9; i++) A(B(w / 9, 2.0, 0.1), i % 2 ? C.white : C.red, { t: [-w / 2 + ((i + 0.5) * w) / 9, 1.0, 1.0] });
  for (const s of [1, -1])
    for (let i = 0; i < 5; i++) A(B(0.1, 4.4, 0.4), i % 2 ? C.white : C.red, { t: [(s * w) / 2, 2.2, 0.8 - i * 0.4] });
  A(B(w, 4.4, 0.1), C.red, { t: [0, 2.2, -1.0] });
  A(B(w - 0.2, 1.6, 0.06), C.navy, { t: [0, 2.8, 0.2] });
  for (const s of [1, -1]) A(B(0.5, 1.6, 0.2, 0.05), C.plum, { t: [s * 1.36, 2.8, 0.94] });
  A(B(w + 0.3, 0.12, 0.5), C.gold, { t: [0, 2.04, 1.1] });
  A(B(w + 0.4, 0.7, 0.2, 0.05), C.navy, { t: [0, 3.86, 1.06] });
  letters(G, 'MARIONNETTES', 0.32, '#ffd98a', [0, 3.86, 1.18], 0.04);
  awning(
    A,
    A,
    w + 0.4,
    [
      [-1.2, 4.5],
      [0, 5.2],
      [1.4, 4.52],
    ],
    C.white,
    C.red,
    9,
    0,
    0.2,
  );
  lights(
    K,
    [
      [-1.7, 2.16, 1.36],
      [1.7, 2.16, 1.36],
    ],
    0.24,
    0.05,
    FUN,
  );
  // the chef has lost control of the menu
  A(cyl(0.16, 0.44, 8, 0.2), C.white, { t: [-0.6, 2.34, 0.8] });
  A(sphere(0.19, 9, 7), C.skin, { t: [-0.6, 2.72, 0.8] });
  A(cyl(0.17, 0.3, 9, 0.22), C.white, { t: [-0.6, 3.0, 0.8] });
  A(sphere(0.24, 9, 7), C.red, { t: [0.55, 2.5, 0.8], s: [0.8, 1.4, 0.7] }, 0.4);
  for (const s of [1, -1]) {
    A(
      tube(
        [
          [0.55 + s * 0.16, 2.6, 0.8],
          [0.55 + s * 0.44, 2.8, 0.86],
          [0.55 + s * 0.36, 3.1, 0.9],
        ],
        [0.06, 0.05, 0.1],
        5,
      ),
      C.red,
      null,
      0.4,
    );
    A(sphere(0.05, 5, 4), C.ink, { t: [0.55 + s * 0.09, 2.84, 0.94] });
  }
});

// ---- rides ----------------------------------------------------------------------------------------------------------
/** A macaron with a view. Hangs from its pivot. */
put('cab', ({ A, T, G }) => {
  for (const s of [1, -1])
    A(
      tube(
        [
          [0, 0, 0],
          [s * 0.7, -0.24, 0],
          [s * 1.3, -0.9, 0],
          [s * 1.3, -2.5, 0],
        ],
        0.05,
        5,
      ),
      C.gold,
      null,
      0.35,
      0.5,
    );
  const shell = (y, up) =>
    rev(
      [
        [0.3 * (up ? 1 : 1), y],
        [1.38, y],
        [1.52, y + 0.16],
        [1.5, y + 0.36],
        [1.24, y + 0.62],
        [0.7, y + 0.78],
        [0, y + 0.82],
      ],
      20,
    );
  T(shell(-1.0, true), '#ffffff');
  A(tube(ringPath(1.5, -0.98, 20), 0.1, 5, true), pale(C.batter, 0.4));
  A(cyl(1.32, 0.2, 20), C.cream, { t: [0, -1.08, 0] });
  T(shell(0, true), '#ffffff', { t: [0, -2.72, 0], r: [PI, 0, 0] });
  A(tube(ringPath(1.5, -2.7, 20), 0.1, 5, true), pale(C.batter, 0.4));
  A(tube(ringPath(1.44, -2.34, 20), 0.045, 4, true), C.gold, null, 0.35, 0.5);
  for (let i = 0; i < 8; i++)
    A(
      post(
        [Math.sin(i * 0.785) * 1.44, -2.7, Math.cos(i * 0.785) * 1.44],
        [Math.sin(i * 0.785) * 1.44, -2.34, Math.cos(i * 0.785) * 1.44],
        0.03,
        3,
      ),
      C.gold,
    );
  person(A, [-0.46, -2.7, 0], 0, 'sit');
  person(A, [0.46, -2.7, 0], 0, 'up');
  G(bulb(0.12), '#ffe2a6', { t: [0, -1.3, 0] });
});
/** The Italian answer: a raviolo, crimped by hand. */
put('cab2', ({ A, T, G }) => {
  for (const s of [1, -1])
    A(
      tube(
        [
          [0, 0, 0],
          [s * 0.7, -0.24, 0],
          [s * 1.36, -0.9, 0],
          [s * 1.36, -2.5, 0],
        ],
        0.05,
        5,
      ),
      C.gold,
      null,
      0.35,
      0.5,
    );
  const edge = [];
  for (const [ax, az, bx, bz] of [
    [-1, -1, 1, -1],
    [1, -1, 1, 1],
    [1, 1, -1, 1],
    [-1, 1, -1, -1],
  ])
    for (let i = 0; i < 9; i++) {
      const f = i / 9,
        k = i % 2 ? 1.62 : 1.42;
      edge.push([lerp(ax, bx, f) * k, lerp(az, bz, f) * k]);
    }
  A(extrude(edge, -0.05, 0.05), C.noodle, { t: [0, -1.1, 0], r: [HP, 0, 0] }, 0.6);
  A(sphere(1.12, 14, 8), '#f6dd90', { t: [0, -1.06, 0], s: [1.06, 0.62, 1.06] }, 0.55);
  for (const s of [1, -1])
    A(sphere(0.36, 7, 4), C.leaf, { t: [s * 0.24, -0.38, 0], r: [0, s * 0.5, s * 0.2], s: [1, 0.14, 0.6] });
  A(extrude(edge, -0.05, 0.05), C.noodle, { t: [0, -2.66, 0], r: [HP, 0, 0] }, 0.6);
  A(sphere(1.12, 14, 8), '#f6dd90', { t: [0, -2.7, 0], s: [1.06, 0.5, 1.06] }, 0.55);
  T(
    tube(
      circle(0, 0, 1.3, 4, 1.3).map(([x, z]) => [x * 1.3, -2.3, z * 1.3]),
      0.06,
      4,
      true,
    ),
    '#ffffff',
    { r: [0, PI / 4, 0], t: [0, 0, 0] },
  );
  for (const [x, z] of [
    [1.18, 1.18],
    [-1.18, 1.18],
    [1.18, -1.18],
    [-1.18, -1.18],
  ])
    T(post([x, -2.64, z], [x, -2.3, z], 0.05, 4), '#ffffff');
  person(A, [-0.46, -2.34, 0], 0, 'up');
  person(A, [0.46, -2.34, 0], 0, 'sit');
  G(bulb(0.12), '#ffe2a6', { t: [0, -1.6, 0] });
});
/** Drop tower: a pepper mill of 52 meters. What it grinds is courage. */
put('droptower', ({ A, G, K }) => {
  A(cyl(6.4, 0.8, 26, 6.0), C.wood, { t: [0, 0.4, 0] });
  lights(K, ringPath(6.3, 0.72, 40), 0.7, 0.1, FUN, true);
  for (let i = 0; i < 20; i++)
    A(
      sphere(0.26, 7, 5),
      i % 4 ? '#2c2422' : C.sauce,
      { t: [Math.sin(i * 2.4) * (3.6 + (i % 5) * 0.4), 0.98, Math.cos(i * 2.4) * (3.6 + (i % 5) * 0.4)] },
      0.95,
    );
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
      ['#ffb45c', '#fff3d0', '#ff8a70'],
    );
  A(
    rev(
      [
        [1.5, 42.8],
        [2.6, 43.4],
        [2.8, 44.6],
        [2.2, 46.0],
        [1.7, 47.4],
        [1.8, 48.6],
        [2.4, 49.6],
        [2.5, 50.6],
        [1.9, 51.6],
        [0.9, 52.1],
        [0, 52.2],
      ],
      22,
    ),
    '#8a4f2c',
    null,
    0.35,
  );
  for (const [r, y] of [
    [2.82, 44.3],
    [1.8, 47.6],
    [2.52, 50.3],
  ])
    hoop(A, r, y, 0.1, C.gold, 24, 5, 0.3, 0.6);
  A(cyl(0.26, 1.1, 9), C.steel, { t: [0, 52.6, 0] }, 0.3, 0.75);
  A(
    tube(
      [
        [0, 53.0, 0],
        [1.6, 53.3, 0.3],
        [3.6, 53.2, 0.5],
      ],
      0.17,
      7,
    ),
    C.steel,
    null,
    0.3,
    0.75,
  );
  A(sphere(0.52, 10, 7), C.red, { t: [3.6, 53.9, 0.5] }, 0.3);
  A(B(10.6, 1.9, 0.3), C.red, { t: [0, 4.0, 5.6], r: [-0.08, 0, 0] });
  letters(G, 'MACINAPEPE', 1.14, '#ffe28a', [0, 4.0, 5.82], 0.08, [-0.08, 0, 0]);
  for (const s of [1, -1]) A(cyl(0.12, 4, 6), C.steel, { t: [s * 4.8, 2, 5.5] });
});
/** Sixteen seats with a pepper corn between every two of them. Origin at seat height. */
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
        [1.9, 1.3],
        [2.4, 1.36],
        [2.44, 1.6],
        [1.9, 1.7],
      ],
      16,
    ),
    C.gold,
    null,
    0.35,
    0.5,
  );
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      b = a + PI / 16,
      s = Math.sin(a),
      c = Math.cos(a);
    A(B(0.72, 0.12, 0.7), '#8a4f2c', { t: [s * 2.85, 0, c * 2.85], r: [0, a, 0] });
    A(B(0.72, 1.3, 0.12), '#8a4f2c', { t: [s * 2.5, 0.66, c * 2.5], r: [0, a, 0] });
    person(A, [s * 2.78, 0.08, c * 2.78], a, i % 3 ? 'up' : 'sit');
    A(sphere(0.3, 7, 5), i % 3 ? '#2c2422' : C.sauce, { t: [Math.sin(b) * 2.4, 1.92, Math.cos(b) * 2.4] }, 0.95);
    if (i % 2) G(bulb(0.1), '#ffd257', { t: [s * 2.55, -0.1, c * 2.55] });
  }
});
/** The top of the swing ride: one beach umbrella for everybody. Origin where the chairs hang. */
put('swingtop', ({ A, K }) => {
  const n = 24,
    col = [C.red, C.cream, C.blue, C.cream],
    M = col.map(() => new Mesh()),
    p = (i, r, y) => [Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r];
  for (let i = 0; i < n; i++) {
    const m = M[(i >> 1) % 4];
    m.add(sheet([p(i, 9.9, 0.7), p(i + 1, 9.9, 0.7), p(i + 1, 5.4, 2.6), p(i, 5.4, 2.6)]), null);
    m.add(sheet([p(i, 5.4, 2.6), p(i + 1, 5.4, 2.6), p(i, 0, 3.7)]), null);
    m.add(sheet([p(i, 9.9, 0.7), p(i + 0.2, 9.95, -0.1), p(i + 0.8, 9.95, -0.1), p(i + 1, 9.9, 0.7)]), null);
  }
  M.forEach((m, i) => A(m, col[i], null, 0.95));
  for (const [r, y] of [
    [9.3, 0.1],
    [7.2, 0.1],
  ])
    hoop(A, r, y, 0.13, C.gold, 44, 6, 0.4, 0.4);
  for (let i = 0; i < 12; i++) A(tube([p(i * 2, 0.6, 0.9), p(i * 2, 9.7, 0.6)], 0.08, 4), C.wood);
  A(cyl(1.3, 1.4, 14, 1.0), C.red, { t: [0, 0.7, 0] });
  A(
    rev(
      [
        [0.3, 3.6],
        [0.5, 3.9],
        [0.3, 4.3],
        [0, 4.9],
      ],
      10,
    ),
    C.gold,
    null,
    0.35,
    0.5,
  );
  lights(K, ringPath(9.98, 0.72, 48), 0.66, 0.11, FUN, true);
  lights(K, ringPath(5.5, 2.5, 36), 0.7, 0.09, FUN, true);
});
/** A deck chair on two ropes. The pivot is at the top. */
put('swingseat', ({ A, T }) => {
  for (const s of [1, -1]) {
    A(
      tube(
        [
          [0, 0, 0],
          [s * 0.4, -5.0, -0.1],
        ],
        0.024,
        3,
      ),
      C.pale,
    );
    A(post([s * 0.4, -5.0, -0.56], [s * 0.4, -6.1, 0.5], 0.04, 4), C.wood);
    A(post([s * 0.4, -5.1, 0.24], [s * 0.4, -6.1, -0.3], 0.04, 4), C.wood);
  }
  T(
    sheet([
      [-0.38, -5.05, -0.54],
      [0.38, -5.05, -0.54],
      [0.38, -5.9, -0.1],
      [-0.38, -5.9, -0.1],
    ]),
    '#ffffff',
  );
  T(
    sheet([
      [-0.38, -5.9, -0.1],
      [0.38, -5.9, -0.1],
      [0.38, -5.92, 0.42],
      [-0.38, -5.92, 0.42],
    ]),
    '#ffffff',
  );
  A(
    sheet([
      [-0.14, -5.03, -0.52],
      [0.14, -5.03, -0.52],
      [0.14, -5.88, -0.08],
      [-0.14, -5.88, -0.08],
    ]),
    C.cream,
  );
  person(A, [0, -5.84, 0.02], 0, 'up');
});
/** Baked this morning, eleven meters long. Length along x, hangs from its pivot. */
put('boat', ({ A, T }) => {
  for (const s of [1, -1])
    for (const z of [1.2, -1.2])
      A(
        tube(
          [
            [0, 0, z * 1.6],
            [s * 3.3, -7.6, z * 0.8],
          ],
          0.1,
          5,
        ),
        C.gold,
        null,
        0.35,
        0.5,
      );
  const P = Array.from({ length: 19 }, (_, i) => {
      const x = -5.7 + i * (11.4 / 18);
      return [x, -8.35 + Math.pow(Math.abs(x) / 5.7, 2.4) * 0.8, 0];
    }),
    R = P.map(([x]) => Math.max(0.1, 1.06 * Math.sqrt(1 - Math.pow(Math.abs(x) / 5.78, 3))));
  A(tube(P, R, 16), '#c8873a', null, 0.75);
  A(
    tube(
      P.map(([x, y, z]) => [x * 0.94, y - 0.1, z]),
      R.map((r) => r * 0.98),
      12,
    ),
    '#e3b56c',
    null,
    0.85,
  );
  // the baker's cuts
  for (let i = 0; i < 7; i++)
    for (const s of [1, -1]) {
      const x = -4.5 + i * 1.5;
      if (Math.abs(x) < 1.3) continue;
      A(sphere(0.6, 8, 4), '#f0d9a6', {
        t: [x, -7.98 + Math.pow(Math.abs(x) / 5.7, 2.4) * 0.8, s * 0.78],
        r: [s * 0.7, 0, 0.5],
        s: [1.1, 0.34, 0.24],
      });
    }
  T(cyl(1.13, 2.3, 18, 1.13, 'x'), '#ffffff', { t: [0, -8.33, 0] });
  for (const x of [-0.95, 0.95]) A(cyl(1.15, 0.16, 18, 1.15, 'x'), C.navy, { t: [x, -8.33, 0] });
  A(B(8.2, 0.2, 1.5, 0.06), C.dark, { t: [0, -7.34, 0] });
  for (const z of [0.8, -0.8])
    A(
      tube(
        [
          [-4.1, -7.0, z],
          [-4.1, -6.7, z],
          [4.1, -6.7, z],
          [4.1, -7.0, z],
        ],
        0.045,
        4,
      ),
      C.gold,
      null,
      0.35,
      0.5,
    );
  for (let i = 0; i < 8; i++) {
    const x = -3.5 + i;
    for (const z of [0.36, -0.36]) person(A, [x, -7.24, z], x < 0 ? HP : -HP, (i + (z > 0 ? 1 : 0)) % 3 ? 'up' : 'sit');
  }
});
/** Espresso for three. They are in it. */
put('cup', ({ A, T }) => {
  A(
    rev(
      [
        [0.9, 0.02],
        [1.5, 0.1],
        [1.74, 0.24],
        [1.7, 0.28],
        [1.1, 0.16],
        [0, 0.16],
      ],
      22,
    ),
    C.white,
    null,
    0.3,
  );
  A(
    rev(
      [
        [0.76, 0.16],
        [1.1, 0.4],
        [1.34, 0.96],
        [1.38, 1.2],
        [1.3, 1.2],
        [1.2, 0.9],
        [0.9, 0.52],
        [0, 0.5],
      ],
      22,
    ),
    C.white,
    null,
    0.3,
  );
  T(
    rev(
      [
        [1.19, 0.56],
        [1.33, 0.9],
        [1.345, 0.9],
        [1.205, 0.55],
      ],
      22,
    ),
    '#ffffff',
  );
  A(tube(ringPath(1.34, 1.2, 22), 0.05, 5, true), C.gold, null, 0.35, 0.5);
  A(
    tube(
      [
        [1.3, 1.05, 0],
        [1.75, 1.06, 0],
        [1.84, 0.78, 0],
        [1.5, 0.52, 0],
        [1.12, 0.52, 0],
      ],
      0.09,
      6,
    ),
    C.white,
    null,
    0.3,
  );
  A(cyl(0.3, 0.9, 10, 0.3), C.gold, { t: [0, 0.9, 0] }, 0.35, 0.5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    person(A, [Math.sin(a) * 0.72, 0.6, Math.cos(a) * 0.72], a + PI, i ? 'sit' : 'up');
  }
});
/** Bumper car: a tomato that gives way. */
put('bumper', ({ A, T, G }) => {
  A(
    tube(
      ringPath(1.0, 0.26, 18).map(([x, y, z]) => [x * 0.74, y, z * 1.12]),
      0.16,
      6,
      true,
    ),
    C.iron,
  );
  T(
    rev(
      [
        [0.5, 0.2],
        [0.94, 0.34],
        [1.06, 0.6],
        [0.94, 0.9],
        [0.8, 0.98],
        [0.66, 0.9],
        [0, 0.6],
      ],
      16,
    ),
    '#ffffff',
    { s: [0.72, 1, 1.1] },
  );
  for (let i = 0; i < 5; i++)
    A(sphere(0.3, 6, 4), C.leaf, {
      t: [Math.sin(i * 1.257) * 0.24, 1.22, -0.86 + Math.cos(i * 1.257) * 0.2],
      r: [0, i * 1.257, 0],
      s: [0.3, 0.16, 1],
    });
  A(cyl(0.05, 4.2, 5), C.leaf, { t: [0, 3.2, -0.88] });
  A(B(0.7, 0.5, 0.12, 0.04), C.cream, { t: [0, 1.0, -0.56], r: [-0.12, 0, 0] });
  person(A, [0, 0.66, -0.3], 0, 'sit');
  for (const s of [1, -1]) G(bulb(0.1), '#fff0c8', { t: [s * 0.3, 0.74, 1.04] });
});
/** Merry-go-round: a rooster, a snail, and the hare that lost to it. */
['rooster', 'snail', 'hare'].forEach((kind, i) =>
  put('beast' + (i + 1), ({ A, T }) => {
    A(cyl(0.045, 4.4, 6), C.gold, { t: [0, 2.6, 0] }, 0.3, 0.6);
    let y = 1.24;
    if (kind === 'rooster') {
      A(sphere(0.38, 11, 8), '#c9642e', { t: [0, 0.92, -0.02], s: [0.85, 1, 1.5] });
      A(
        tube(
          [
            [0, 1.0, 0.36],
            [0, 1.4, 0.6],
            [0, 1.66, 0.66],
          ],
          [0.3, 0.19, 0.14],
          8,
        ),
        '#e0a04a',
      );
      A(sphere(0.15, 8, 6), '#e0a04a', { t: [0, 1.7, 0.68] });
      A(cyl(0.05, 0.2, 5, 0.008, 'z'), C.yellow, { t: [0, 1.68, 0.88] });
      for (const [z, h] of [
        [0.58, 0.16],
        [0.68, 0.22],
        [0.78, 0.16],
      ])
        A(sphere(0.1, 6, 4), C.red, { t: [0, 1.84 + h * 0.3, z], s: [0.35, h * 9, 0.7] });
      A(sphere(0.08, 6, 4), C.red, { t: [0, 1.5, 0.84], s: [0.5, 1.5, 0.6] });
      for (let k = 0; k < 7; k++) {
        const a = (k - 3) * 0.16,
          h = 1.0 + (k % 3) * 0.16;
        A(
          tube(
            [
              [a * 0.4, 1.0, -0.5],
              [a, 1.2 + h * 0.5, -0.86],
              [a * 1.5, 1.2 + h * 0.6, -1.14],
              [a * 1.7, 0.9 + h * 0.3, -1.4],
            ],
            [0.07, 0.07, 0.05, 0.015],
            4,
          ),
          [C.bottle, C.navy, C.red, C.gold][k % 4],
          null,
          0.4,
        );
      }
      for (const s of [1, -1]) {
        A(sphere(0.3, 8, 5), C.bottle, { t: [s * 0.3, 0.98, -0.1], s: [0.24, 0.8, 1.4] }, 0.4);
        A(post([s * 0.14, 0.6, 0.06], [s * 0.16, 0.14, 0.1], 0.04, 4), C.yellow);
        for (const q of [-0.5, 0, 0.5]) A(post([s * 0.16, 0.14, 0.1], [s * 0.16 + q * 0.14, 0.08, 0.28], 0.025, 3), C.yellow);
        A(sphere(0.03, 5, 3), C.ink, { t: [s * 0.12, 1.74, 0.76] });
      }
    } else if (kind === 'snail') {
      A(
        tube(
          [
            [0, 0.34, -1.1],
            [0, 0.34, -0.3],
            [0, 0.4, 0.5],
            [0, 0.72, 0.84],
            [0, 1.16, 0.94],
          ],
          [0.06, 0.24, 0.27, 0.22, 0.16],
          9,
        ),
        '#d9b98a',
        null,
        0.5,
      );
      A(cyl(0.66, 0.46, 20, 0.66, 'x'), '#b8763a', { t: [0, 0.92, -0.26] }, 0.4);
      for (const s of [1, -1]) {
        const sp = Array.from({ length: 24 }, (_, k) => {
          const a = k * 0.55,
            r = 0.62 * (1 - k / 25);
          return [s * (0.24 + k * 0.004), 0.92 + Math.sin(a) * r, -0.26 + Math.cos(a) * r];
        });
        A(
          tube(
            sp,
            Array.from({ length: 24 }, (_, k) => 0.085 * (1 - k / 34)),
            5,
          ),
          C.cream,
          null,
          0.4,
        );
        A(
          tube(
            [
              [s * 0.07, 1.24, 0.96],
              [s * 0.16, 1.5, 1.04],
            ],
            0.03,
            4,
          ),
          '#d9b98a',
        );
        A(sphere(0.06, 6, 4), C.ink, { t: [s * 0.16, 1.54, 1.04] });
      }
      y = 1.56;
    } else {
      A(sphere(0.32, 10, 7), '#b08a62', { t: [0, 0.9, 0], s: [0.85, 0.95, 1.7] });
      A(sphere(0.2, 9, 7), '#b08a62', { t: [0, 1.26, 0.66], s: [0.85, 1, 1.2] });
      for (const s of [1, -1]) {
        A(sphere(0.1, 7, 5), '#b08a62', { t: [s * 0.11, 1.74, 0.5], s: [0.55, 4.0, 0.35], r: [-0.34, 0, -s * 0.1] });
        A(sphere(0.06, 6, 4), '#e6a6ae', { t: [s * 0.11, 1.74, 0.54], s: [0.5, 5.0, 0.3], r: [-0.34, 0, -s * 0.1] });
        A(
          tube(
            [
              [s * 0.15, 0.8, 0.4],
              [s * 0.16, 0.56, 0.8],
              [s * 0.16, 0.5, 1.1],
            ],
            [0.1, 0.06, 0.05],
            6,
          ),
          '#b08a62',
        );
        A(
          tube(
            [
              [s * 0.19, 0.84, -0.4],
              [s * 0.22, 0.5, -0.7],
              [s * 0.2, 0.36, -1.14],
            ],
            [0.18, 0.09, 0.05],
            6,
          ),
          '#b08a62',
        );
        A(sphere(0.03, 5, 3), C.ink, { t: [s * 0.15, 1.32, 0.78] });
      }
      A(sphere(0.12, 7, 5), C.white, { t: [0, 1.02, -0.6] });
      A(sphere(0.035, 5, 3), C.pink, { t: [0, 1.26, 0.9] });
    }
    T(B(0.44, 0.05, 0.5, 0.02), '#ffffff', { t: [0, y - 0.03, -0.1] });
    person(A, [0, y, -0.13], 0, i % 2 ? 'up' : 'sit', { s: 0.86 });
  }),
);
/** The macaroni train: ridged, hollow, and faster than they look. */
const macaroni = (A, l) => {
  A(cyl(0.84, l, 18, 0.84, 'z'), C.noodle, { t: [0, 0.76, 0] }, 0.55);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    A(B(0.1, 0.07, l * 0.99), '#dcb24e', { t: [Math.cos(a) * 0.85, 0.76 + Math.sin(a) * 0.85, 0], r: [0, 0, a] }, 0.55);
  }
  for (const s of [1, -1]) {
    A(cyl(0.85, 0.05, 18, 0.85, 'z'), '#f9e8ae', { t: [0, 0.76, (s * l) / 2] }, 0.55);
    A(cyl(0.58, 0.06, 16, 0.58, 'z'), '#8a5c16', { t: [0, 0.76, s * (l / 2 + 0.01)] });
  }
  A(B(1.16, 0.14, l * 0.84), '#8a5c16', { t: [0, 1.46, 0] });
  for (const s of [1, -1]) for (const z of [0.7, -0.7]) A(cyl(0.16, 0.12, 8, 0.16, 'x'), C.iron, { t: [s * 0.62, 0.14, z] });
};
/** The first one has been chosen. */
put('macahead', (H) => {
  const { A, G } = H;
  macaroni(A, 2.3);
  for (const s of [1, -1]) {
    A(cyl(0.17, 0.12, 10, 0.17, 'z'), C.gold, { t: [s * 0.44, 1.2, 1.2] }, 0.35, 0.5);
    G(sphere(0.14, 7, 5), '#ffe2a6', { t: [s * 0.44, 1.2, 1.26], s: [1, 1, 0.5] });
  }
  const drip = [[-0.92, 1.0]];
  for (let i = 0; i <= 24; i++)
    drip.push([
      -0.9 + i * 0.075,
      0.98 - Math.max(0, Math.sin(i * 0.9)) * (0.2 + (i % 5) * 0.07) + Math.cos((i / 24 - 0.5) * 2.4) * 0.24,
    ]);
  drip.push([0.92, 1.0], [0.66, 1.36], [0.34, 1.58], [0, 1.64], [-0.34, 1.58], [-0.66, 1.36]);
  A(extrude(drip, 1.13, 1.24), C.red, null, 0.3);
  A(sphere(0.86, 14, 6), C.red, { t: [0, 1.34, 0.72], s: [1, 0.28, 0.62] }, 0.3);
  tomato(A, 0.34, [0, 1.74, 0.72]);
  sub(H, (_, a) => fork(a, 3.4), { t: [0, 1.0, 0.1], r: [-0.62, 0, 0] });
});
put('macacar', ({ A }) => {
  macaroni(A, 2.3);
  for (const z of [0.42, -0.6]) {
    A(B(1.16, 0.6, 0.12, 0.05), C.red, { t: [0, 1.72, z - 0.28] });
    for (const x of [0.3, -0.3]) person(A, [x, 1.48, z - 0.1], 0, 'up');
  }
});
put('macatail', ({ A }) => {
  macaroni(A, 2.0);
  for (let i = 0; i < 3; i++)
    A(sphere(0.4, 8, 4), C.leaf, {
      t: [(i - 1) * 0.4, 1.8 + (i % 2) * 0.24, -0.7],
      r: [-0.5, (i - 1) * 0.6, 0],
      s: [0.8, 0.14, 1.4],
    });
  for (let i = 0; i < 9; i++)
    A(B(0.16, 0.05, 0.1), C.cheese, {
      t: [Math.sin(i * 2.3) * 0.5, 1.56 + (i % 2) * 0.04, 0.1 + Math.cos(i * 2.3) * 0.5],
      r: [0, i, 0.3],
    });
});
/** House of mirrors, and of the other thing that goes by the same name. Front +z. */
put('icepalace', (H) => {
  const { A, G, K } = H;
  A(B(17, 7.0, 9), C.sky, { t: [0, 3.5, -1.2] });
  A(B(17.6, 0.5, 9.8, 0.1), C.white, { t: [0, 7.1, -1.2] });
  const n = 14,
    at = (i) => [-7.0 + i, i % 2 ? 4.3 : 3.5];
  for (let i = 0; i < n; i++) {
    const [x0, z0] = at(i),
      [x1, z1] = at(i + 1);
    A(
      tube(
        [
          [x0, 0.3, z0],
          [x0, 6.6, z0],
        ],
        0.06,
        4,
      ),
      C.gold,
      null,
      0.35,
      0.5,
    );
    if (i === 6 || i === 7) continue;
    A(
      sheet([
        [x0, 0.4, z0],
        [x1, 0.4, z1],
        [x1, 6.5, z1],
        [x0, 6.5, z0],
      ]),
      '#dfeaf2',
      null,
      0.06,
      1,
    );
  }
  A(B(2.0, 4.0, 0.2), C.navy, { t: [0, 2.0, 3.42] });
  A(cyl(1.0, 0.2, 18, 1.0, 'z'), C.navy, { t: [0, 4.0, 3.42] });
  A(
    tube(
      [
        [-1.05, 0, 3.6],
        [-1.05, 4.0, 3.6],
        ...Array.from({ length: 9 }, (_, i) => [-Math.cos((i / 8) * PI) * 1.05, 4.0 + Math.sin((i / 8) * PI) * 1.05, 3.6]),
        [1.05, 0, 3.6],
      ],
      0.1,
      5,
    ),
    C.gold,
    null,
    0.35,
    0.5,
  );
  for (const [x, k] of [
    [-8.6, 0],
    [8.6, 1],
  ])
    sub(
      H,
      (_, a) => {
        a(
          rev(
            [
              [0.3, 0],
              [1.3, 5.4],
              [1.38, 5.5],
              [1.38, 5.8],
              [0, 5.8],
            ],
            18,
          ),
          '#d9a25a',
          null,
          0.8,
        );
        for (let i = 0; i < 9; i++)
          for (const s of [1, -1])
            a(
              tube(
                [0, 0.5, 1].map((f) => [
                  Math.sin((i / 9) * TAU + s * f * 1.1) * lerp(0.33, 1.34, f),
                  f * 5.4,
                  Math.cos((i / 9) * TAU + s * f * 1.1) * lerp(0.33, 1.34, f),
                ]),
                0.035,
                3,
              ),
              '#b57f3a',
            );
        [
          ['#e6a6ae', '#b7d3ae', '#fbf4e2'],
          ['#fbf4e2', '#7a4a2e', '#e6a6ae'],
        ][k].forEach((c, i) => {
          a(sphere(1.42 - i * 0.2, 13, 8), c, { t: [0, 6.5 + i * 1.5, 0] }, 0.7);
          for (let q = 0; q < 7; q++)
            a(
              sphere(0.38, 6, 3),
              c,
              { t: [Math.sin(q * 0.9) * (1.2 - i * 0.18), 5.9 + i * 1.55, Math.cos(q * 0.9) * (1.2 - i * 0.18)] },
              0.7,
            );
        });
        a(sphere(0.34, 9, 6), C.red, { t: [0, 10.7, 0] }, 0.25);
        a(
          tube(
            [
              [0, 10.9, 0],
              [0.16, 11.5, 0],
              [0.5, 11.8, 0],
            ],
            0.04,
            4,
          ),
          C.leaf,
        );
      },
      { t: [x, 0, 3.4] },
    );
  A(B(13.2, 1.6, 0.3, 0.1), C.navy, { t: [0, 8.1, 3.7] });
  letters(G, 'PALAIS DES GLACES', 0.86, '#dff0ff', [0, 8.1, 3.9], 0.08);
  lights(
    K,
    [
      [-6.5, 9.0, 3.86],
      [6.5, 9.0, 3.86],
      [6.5, 7.2, 3.86],
      [-6.5, 7.2, 3.86],
    ],
    0.5,
    0.09,
    ['#9fc4ff', '#ffffff', '#ffb8c4'],
    true,
  );
});

// ---- the two biggest dishes -----------------------------------------------------------------------------------------
/** Fire and frame for a pan of nine meters. */
put('panstand', ({ A, G, K }) => {
  A(cyl(5.2, 0.6, 28, 5.0), C.iron, { t: [0, 0.3, 0] });
  for (let i = 0; i < 26; i++)
    G(cyl(0.3, 1.0 + (i % 3) * 0.3, 5, 0.01), ['#3f6fd0', '#c98a18', '#c8540e'][i % 3], {
      t: [Math.sin(i * 2.4) * (1.4 + (i % 4) * 0.8), 1.0, Math.cos(i * 2.4) * (1.4 + (i % 4) * 0.8)],
    });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * HP;
    A(
      tube(
        [
          [Math.sin(a) * 5.0, 0, Math.cos(a) * 5.0],
          [Math.sin(a) * 4.9, 2.0, Math.cos(a) * 4.9],
        ],
        0.22,
        6,
      ),
      C.iron,
    );
  }
  for (const s of [1, -1]) A(cyl(0.2, 9.4, 8), C.navy, { t: [s * 7.0, 4.7, -6.2] });
  A(B(14.4, 1.9, 0.3, 0.08), C.navy, { t: [0, 8.9, -6.2] });
  for (const s of [1, -1]) letters(G, 'LA GRANDE POÊLE', 1.0, '#ffd98a', [0, 8.8, -6.2 + s * 0.2], 0.08, [0, s > 0 ? 0 : PI, 0]);
  lights(
    K,
    [
      [-7.2, 10.0, -6.0],
      [7.2, 10.0, -6.0],
    ],
    0.5,
    0.1,
    FUN,
  );
  lights(K, ringPath(5.1, 0.66, 30), 0.7, 0.1, FUN, true);
});
/** The pan. Tips around its middle; the handle points to the right. */
put('bigpan', ({ A }) => {
  A(
    rev(
      [
        [3.9, -0.3],
        [4.5, 0.1],
        [4.74, 0.62],
        [4.6, 0.64],
        [4.32, 0.16],
        [0, 0.02],
      ],
      32,
    ),
    '#34343a',
    null,
    0.45,
    0.5,
  );
  A(cyl(4.2, 0.05, 32), '#2a2a2f', { t: [0, 0.05, 0] }, 0.25, 0.5);
  A(
    tube(
      [
        [4.5, 0.4, 0],
        [5.8, 0.9, 0],
        [10.6, 1.9, 0],
      ],
      [0.34, 0.26, 0.3],
      8,
    ),
    '#34343a',
    null,
    0.45,
    0.5,
  );
  A(
    tube(
      [
        [7.6, 1.26, 0],
        [10.4, 1.86, 0],
      ],
      0.38,
      8,
    ),
    C.wood,
  );
  A(
    tube(
      circle(0, 0, 0.36, 10).map(([x, z]) => [11.0 + x, 1.98, z]),
      0.1,
      5,
      true,
    ),
    '#34343a',
  );
});
put('bigcrepe', ({ A }) => {
  crepe(A, 4.0, 30, 1, true);
  A(B(0.7, 0.24, 0.5, 0.06), C.yellow, { t: [0.3, 0.24, 0.2], r: [0, 0.5, 0] }, 0.4);
});
/** A pot for the whole village, and the gallows for its fork. Front +z. */
put('giantpot', ({ A, G, K }) => {
  A(cyl(5.0, 0.6, 28, 4.8), C.stone, { t: [0, 0.3, 0] });
  for (let i = 0; i < 22; i++)
    G(cyl(0.3, 0.9 + (i % 3) * 0.3, 5, 0.01), ['#3f6fd0', '#c98a18', '#c8540e'][i % 3], {
      t: [Math.sin(i * 0.286) * 3.5, 1.0, Math.cos(i * 0.286) * 3.5],
    });
  A(
    rev(
      [
        [3.5, 1.2],
        [3.8, 1.4],
        [3.9, 2.0],
        [3.9, 5.6],
        [4.15, 5.7],
        [4.15, 5.95],
        [3.6, 5.95],
        [3.6, 5.3],
        [0, 5.3],
      ],
      32,
    ),
    C.red,
    null,
    0.3,
  );
  for (const y of [2.3, 5.0]) hoop(A, 3.94, y, 0.09, C.cream, 34, 5);
  A(cyl(3.58, 0.05, 30), '#e9dca8', { t: [0, 5.34, 0] }, 0.12);
  // those who did not want to wait inside
  for (let i = 0; i < 26; i++) {
    const a = i * 0.83,
      o = 3.2 + (i % 3) * 0.3;
    A(
      tube(
        spline(
          [
            [Math.sin(a) * 1.4, 5.5, Math.cos(a) * 1.4],
            [Math.sin(a + 0.3) * o, 6.1, Math.cos(a + 0.3) * o],
            [Math.sin(a + 0.4) * 4.3, 5.9, Math.cos(a + 0.4) * 4.3],
            [Math.sin(a + 0.45) * 4.36, 5.2 - (i % 5) * 0.5, Math.cos(a + 0.45) * 4.36],
          ],
          8,
        ),
        0.085,
        4,
      ),
      i % 2 ? C.noodle : '#e9c765',
      null,
      0.5,
    );
  }
  for (let i = 0; i < 16; i++)
    A(
      tube(
        circle(Math.sin(i * 2.4) * 1.9, Math.cos(i * 2.4) * 1.9, 0.9 + (i % 3) * 0.3, 10).map(([x, z]) => [
          x,
          5.42 + (i % 4) * 0.05,
          z,
        ]),
        0.085,
        4,
        true,
      ),
      i % 2 ? C.noodle : '#e9c765',
      null,
      0.5,
    );
  for (const s of [1, -1]) {
    A(
      tube(
        [
          [s * 3.9, 4.6, -0.9],
          [s * 4.9, 4.7, -0.9],
          [s * 4.9, 4.7, 0.9],
          [s * 3.9, 4.6, 0.9],
        ],
        0.2,
        7,
      ),
      C.dark,
    );
    truss(A, [s * 7.4, 0, 0], [s * 7.4, 17.4, 0], 0.9, C.cream, { r: 0.08 });
    lights(
      K,
      [
        [s * 7.4, 1.5, 0.66],
        [s * 7.4, 17, 0.66],
      ],
      0.9,
      0.11,
      FUN,
    );
    A(B(2.2, 0.8, 2.2, 0.1), C.stone, { t: [s * 7.4, 0.4, 0] });
  }
  truss(A, [-8.2, 17.8, 0], [8.2, 17.8, 0], 1.0, C.cream, { r: 0.08 });
  A(tube(ringPath(0.66, 17.0, 16), 0.13, 5, true), C.gold, null, 0.35, 0.5);
  A(cyl(0.9, 1.0, 12, 0.9), C.red, { t: [0, 18.9, 0] });
  A(B(13.4, 1.8, 0.3, 0.08), C.bottle, { t: [0, 15.4, 0.9] });
  letters(G, 'LA GRANDE FORCHETTA', 0.78, '#ffd98a', [0, 15.4, 1.1], 0.07);
  letters(G, 'LA GRANDE FORCHETTA', 0.78, '#ffd98a', [0, 15.4, 0.7], 0.07, [0, PI, 0]);
});
/** Fork with a mouthful, turning about its handle. Origin at the tips of the tines. */
put(
  'bigfork',
  ({ A }) => {
    fork(A, 13.4);
    for (let i = 0; i < 17; i++) {
      const r = 1.55 - Math.abs(i - 8) * 0.1,
        q = (i % 3) * 0.5;
      A(
        tube(
          circle(0, 0, r, 16).map(([x, z]) => [x, 0.7 + i * 0.13 + Math.sin(Math.atan2(z, x) + i) * 0.22, z]),
          0.13,
          5,
          true,
        ),
        i % 2 ? C.noodle : '#e9c765',
        { r: [q * 0.1, i, 0] },
        0.5,
      );
    }
    for (let i = 0; i < 5; i++)
      A(
        tube(
          spline(
            [
              [Math.sin(i * 1.257) * 1.3, 0.9, Math.cos(i * 1.257) * 1.3],
              [Math.sin(i * 1.257 + 0.4) * 1.5, -0.4, Math.cos(i * 1.257 + 0.4) * 1.5],
              [Math.sin(i * 1.257 + 0.7) * 1.1, -2.2 - (i % 2) * 0.7, Math.cos(i * 1.257 + 0.7) * 1.1],
            ],
            7,
          ),
          0.1,
          4,
        ),
        C.noodle,
        null,
        0.5,
      );
    for (let i = 0; i < 4; i++)
      A(
        sphere(0.5, 9, 6),
        '#7a4326',
        { t: [Math.sin(i * 1.57 + 0.4) * 1.3, 1.0 + (i % 2) * 0.9, Math.cos(i * 1.57 + 0.4) * 1.3] },
        0.95,
      );
    for (let i = 0; i < 9; i++)
      A(
        sphere(0.34, 7, 4),
        C.red,
        { t: [Math.sin(i * 2.4) * 1.45, 0.8 + (i % 5) * 0.4, Math.cos(i * 2.4) * 1.45], s: [1.4, 0.8, 0.6], r: [0, i * 2.4, 0] },
        0.35,
      );
  },
  { max: 9000 },
);
/** A wedding cake made of macarons, for no wedding in particular. */
put(
  'macarontower',
  ({ A, K }) => {
    A(cyl(2.2, 1.0, 20, 2.0), C.white, { t: [0, 0.5, 0] });
    hoop(A, 2.2, 0.9, 0.08, C.gold, 24, 5, 0.35, 0.5);
    A(
      rev(
        [
          [1.9, 1.0],
          [0.2, 7.6],
          [0, 7.7],
        ],
        16,
      ),
      C.cream,
    );
    for (let j = 0; j < 8; j++) {
      const r = lerp(1.95, 0.56, j / 7),
        n = Math.round(r * 5.2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + j * 0.4,
          c = MACARON[(j + (i % 2) * 2) % 6],
          t = [Math.sin(a) * r, 1.45 + j * 0.8, Math.cos(a) * r];
        for (const s of [1, -1])
          A(
            cyl(0.48, 0.22, 9, s > 0 ? 0.38 : 0.48, 'z'),
            c,
            { t: [t[0] + Math.sin(a) * s * 0.16, t[1], t[2] + Math.cos(a) * s * 0.16], r: [0, a, 0] },
            0.7,
          );
        A(cyl(0.41, 0.14, 8, 0.41, 'z'), C.white, { t, r: [0, a, 0] });
      }
    }
    A(sphere(0.5, 9, 6), C.red, { t: [0, 8.1, 0], s: [1, 1.2, 1] }, 0.3);
    lights(K, ringPath(2.24, 0.3, 20), 0.5, 0.08, FUN, true);
  },
  { max: 7000, err1: 0.1 },
);

// ---- velodrome ------------------------------------------------------------------------------------------------------
/** The track: two straights of 18 m, two bends with a radius of 8 (inside) and 13 (outside). Wood, a blue band, three lines. */
const TRACK = { half: 9, r0: 8, r1: 13 };
const lap = (f) => {
  // f 0..1 around the oval: [x, z, outward x, outward z, how much of a bend]
  const { half } = TRACK,
    L = [half * 2, PI * 10.5, half * 2, PI * 10.5],
    sum = L.reduce((a, b) => a + b);
  let s = (((f % 1) + 1) % 1) * sum;
  for (let k = 0; k < 4; k++) {
    if (s <= L[k]) {
      const q = s / L[k];
      if (k === 0) return [lerp(-half, half, q), 0, 0, 1, 1 - Math.sin(q * PI)];
      if (k === 1) return [half, 0, Math.sin(q * PI), Math.cos(q * PI), 1];
      if (k === 2) return [lerp(half, -half, q), 0, 0, -1, 1 - Math.sin(q * PI)];
      return [-half, 0, -Math.sin(q * PI), -Math.cos(q * PI), 1];
    }
    s -= L[k];
  }
  return [-half, 0, 0, 1, 1];
};
put(
  'velotrack',
  (H) => {
    const { A, T, G, K } = H,
      N = 72,
      rise = (b) => 1.0 + 2.1 * b * b * (3 - 2 * b),
      p = (i, r, dy = 0) => {
        const [x, z, ox, oz, b] = lap(i / N),
          f = (r - TRACK.r0) / (TRACK.r1 - TRACK.r0);
        return [x + ox * r, 0.18 + rise(b) * f * (0.7 + 0.3 * f) + dy, z + oz * r];
      },
      strips = [
        [8, 8.5, '#7fb0cf'],
        [8.5, 9.1, '#d9b685'],
        [9.1, 9.2, '#2b2a30'],
        [9.2, 9.9, '#cfa873'],
        [9.9, 10.0, '#c8352b'],
        [10.0, 11.5, '#d9b685'],
        [11.5, 11.6, '#2a4fa3'],
        [11.6, 13, '#cfa873'],
      ];
    for (const [a, b, c] of strips) {
      const m = new Mesh();
      for (let i = 0; i < N; i++) m.add(sheet([p(i, a), p(i, b), p(i + 1, b), p(i + 1, a)]), null);
      A(m, c, null, 0.5);
    }
    const skirt = [new Mesh(), new Mesh()],
      wall = [new Mesh(), new Mesh()],
      rail = [];
    for (let i = 0; i < N; i++) {
      const a = p(i, 13.02),
        b = p(i + 1, 13.02);
      skirt[i % 2].add(sheet([[a[0], 0, a[2]], [b[0], 0, b[2]], b, a]), null);
      wall[(i >> 2) % 2].add(sheet([a, b, [b[0], b[1] + 0.95, b[2]], [a[0], a[1] + 0.95, a[2]]]), null);
      rail.push([a[0], a[1] + 1.0, a[2]]);
    }
    A(skirt[0], C.wood);
    A(skirt[1], '#8f6746');
    A(wall[0], C.cream);
    T(wall[1], '#ffffff');
    A(tube(rail, 0.07, 4, true), C.steel, null, 0.35, 0.5);
    // the infield: a lawn, a podium, and somebody who counts the laps
    const oval = (k) =>
      Array.from({ length: 13 }, (_, i) => [k * (9 + Math.sin((i / 12) * PI) * 7.95), k * -Math.cos((i / 12) * PI) * 7.95]);
    A(extrude([...oval(1), ...oval(-1)].reverse(), -0.02, 0.02), '#6f8f45', { t: [0, 0.16, 0], r: [HP, 0, 0] }, 1);
    for (const [x, h] of [
      [-1.3, 0.6],
      [0, 0.9],
      [1.3, 0.4],
    ]) {
      A(B(1.2, h, 1.2), [C.blue, C.red, C.bottle][((h * 10) % 3) | 0], { t: [x, 0.16 + h / 2, -2.4] });
      person(A, [x, 0.16 + h, -2.4], 0, 'wave');
    }
    for (const s of [1, -1]) A(cyl(0.12, 5.0, 7), C.iron, { t: [s * 4.4, 2.6, -4.6] });
    A(B(9.6, 1.5, 0.24, 0.06), C.navy, { t: [0, 5.2, -4.6] });
    for (const s of [1, -1])
      letters(G, 'LE PETIT VÉLODROME', 0.58, '#ffd98a', [0, 5.06, -4.6 + s * 0.16], 0.05, [0, s > 0 ? 0 : PI, 0]);
    lights(
      K,
      [
        [-4.7, 6.04, -4.5],
        [4.7, 6.04, -4.5],
      ],
      0.4,
      0.08,
      FUN,
    );
    for (const s of [1, -1]) person(A, [s * 9, 0.18, 1.5 * s], s * 2, 'stand');
    A(cyl(0.3, 0.5, 10, 0.1), C.gold, { t: [7.6, 1.5, 1.2] }, 0.35, 0.5);
    A(cyl(0.04, 1.3, 5), C.dark, { t: [7.6, 0.8, 1.2] });
  },
  { mid: 2600, low: 700 },
);
/** Somebody in a hurry: two moments of the same leg. */
[0.5, -0.5].forEach((ph, i) =>
  put('cyclist' + (i + 1), ({ A, T }) => {
    for (const z of [0.5, -0.5]) {
      A(
        tube(
          circle(0, 0, 0.33, 14).map(([a, b]) => [0, 0.34 + a, z + b]),
          0.026,
          4,
          true,
        ),
        C.ink,
      );
      A(post([0, 0.02, z], [0, 0.66, z], 0.01, 3), C.steel);
    }
    for (const [a, b] of [
      [
        [0, 0.34, -0.5],
        [0, 0.34, -0.06],
      ],
      [
        [0, 0.34, -0.06],
        [0, 0.82, -0.2],
      ],
      [
        [0, 0.34, -0.5],
        [0, 0.82, -0.2],
      ],
      [
        [0, 0.8, -0.18],
        [0, 0.78, 0.36],
      ],
      [
        [0, 0.36, -0.04],
        [0, 0.72, 0.36],
      ],
      [
        [0, 0.84, 0.35],
        [0, 0.34, 0.5],
      ],
    ])
      T(post(a, b, 0.024, 4), '#ffffff');
    A(B(0.13, 0.05, 0.24, 0.02), C.ink, { t: [0, 0.88, -0.22] });
    A(post([-0.2, 0.86, 0.42], [0.2, 0.86, 0.42], 0.018, 4), C.ink);
    T(
      tube(
        [
          [0, 0.94, -0.22],
          [0, 1.2, 0.02],
          [0, 1.28, 0.2],
        ],
        [0.15, 0.19, 0.15],
        7,
      ),
      '#ffffff',
    );
    A(sphere(0.12, 8, 6), C.skin, { t: [0, 1.36, 0.36] });
    T(sphere(0.14, 8, 5), '#ffffff', { t: [0, 1.42, 0.33], s: [0.95, 0.75, 1.3] });
    for (const s of [1, -1]) {
      A(
        tube(
          [
            [s * 0.15, 1.24, 0.16],
            [s * 0.2, 1.0, 0.24],
            [s * 0.18, 0.88, 0.42],
          ],
          [0.05, 0.045, 0.04],
          5,
        ),
        C.skin,
      );
      const q = s * ph,
        foot = [s * 0.1, 0.34 + q * 0.3, 0.02 + q * 0.06];
      A(
        tube([[s * 0.09, 0.92, -0.2], [s * 0.1, 0.78 + q * 0.22, 0.12], foot], [0.08, 0.06, 0.04], 5),
        s * ph > 0 ? C.skin : '#b87d58',
      );
      A(B(0.08, 0.06, 0.22, 0.02), C.white, { t: [foot[0], foot[1] - 0.03, foot[2] + 0.05] });
    }
  }),
);

// ---- games of two countries -----------------------------------------------------------------------------------------
/** The same game twice. Nobody here would ever say so. Lane of 13 m along z. */
const court = (id, name, col, balls, steel) =>
  put(id, ({ A, G }) => {
    A(B(4.2, 0.05, 13.2), '#d8c39a', { t: [0, 0.03, 0] }, 1);
    for (const s of [1, -1]) {
      A(B(0.16, 0.24, 13.4), C.wood, { t: [s * 2.1, 0.12, 0] });
      A(B(4.3, 0.24, 0.16), C.wood, { t: [0, 0.12, s * 6.7] });
    }
    balls.forEach((c, i) =>
      A(
        sphere(0.11, 9, 6),
        c,
        { t: [Math.sin(i * 2.2) * 0.9, 0.16, -4.2 + Math.cos(i * 1.7) * 1.1] },
        steel ? 0.22 : 0.45,
        steel ? 0.85 : 0,
      ),
    );
    A(sphere(0.06, 7, 5), C.orange, { t: [0.1, 0.11, -4.3] });
    for (const s of [1, -1]) A(cyl(0.07, 2.7, 6), C.dark, { t: [s * 1.3, 1.35, -7.2] });
    A(B(3.0, 0.9, 0.12, 0.04), col, { t: [0, 2.4, -7.2] });
    letters(G, name, 0.4, '#ffe28a', [0, name.includes('É') ? 2.34 : 2.4, -7.12], 0.04);
    A(B(1.4, 0.7, 0.06), C.ink, { t: [0, 1.5, -7.2] });
    for (const x of [-0.34, 0.34]) letters(A, x < 0 ? '12' : '11', 0.34, C.white, [x, 1.5, -7.15], 0.02);
  });
court('courtfr', 'PÉTANQUE', C.blue, ['#c3c8cc', '#aab0b4', '#c3c8cc', '#aab0b4', '#c3c8cc', '#aab0b4'], true);
court('courtit', 'BOCCE', C.bottle, [C.red, C.red, C.red, C.bottle, C.bottle, C.bottle], false);
/** Grapes, and the people who are about to change that. The people are single props. */
put('grapevat', ({ A, G, R }) => {
  A(cyl(2.7, 1.0, 22, 2.8), C.wood, { t: [0, 0.5, 0] });
  for (const y of [0.22, 0.8]) hoop(A, 2.79, y, 0.05, C.iron, 24, 4, 0.4, 0.5);
  for (let i = 0; i < 64; i++) {
    const a = i * 2.4,
      r = 2.5 * Math.sqrt((i + 0.5) / 64);
    A(
      sphere(0.25, 5, 3),
      ['#5a2f5f', '#6d3a6a', '#4a2850', '#7c4a78'][Math.floor(R() * 4)],
      { t: [Math.sin(a) * r, 0.98 + R() * 0.07, Math.cos(a) * r] },
      0.4,
    );
  }
  A(cyl(0.16, 0.7, 8, 0.16, 'z'), C.wood, { t: [0, 0.2, 2.9] });
  A(cyl(0.5, 0.5, 12, 0.56), C.wood, { t: [0, 0.25, 3.7] });
  A(cyl(0.48, 0.04, 12), '#6d2a4f', { t: [0, 0.46, 3.7] }, 0.15);
  for (const s of [1, -1]) A(cyl(0.1, 4.6, 7), C.dark, { t: [s * 2.9, 2.3, -2.2] });
  A(B(6.6, 1.1, 0.16, 0.05), C.plum, { t: [0, 4.3, -2.2] });
  letters(G, 'PIGIATURA', 0.66, '#ffd98a', [0, 4.3, -2.08], 0.05);
});
put('stomper', ({ A }) => {
  person(A, [0, 0, 0], 0, 'wave', { s: 1.05 });
  for (const s of [1, -1]) A(B(0.17, 0.4, 0.19, 0.03), '#6d2a4f', { t: [s * 0.105, 0.2, 0] });
});
/** Open-air cinema: the picture is 22 m wide. Front +z. */
put('bigscreen', ({ A, S, G, K }) => {
  for (const s of [1, -1]) {
    truss(A, [s * 11.6, 0, 0], [s * 11.6, 14.6, 0], 1.0, C.cream, { r: 0.08 });
    A(post([s * 11.6, 9, -0.4], [s * 11.6, 0, -6], 0.14, 5), C.steel);
    A(B(2.4, 0.7, 2.4, 0.08), C.stone, { t: [s * 11.6, 0.35, 0] });
  }
  truss(A, [-12.2, 14.9, 0], [12.2, 14.9, 0], 1.0, C.cream, { r: 0.08 });
  S(B(22, 9.6, 0.2), '#ffffff', { t: [0, 8.8, 0.3] });
  A(B(22.8, 10.4, 0.3), C.ink, { t: [0, 8.8, 0.08] });
  A(B(20, 1.8, 0.4, 0.1), C.sauce, { t: [0, 16.4, 0.3] });
  letters(G, 'CINEMA SOTTO LE STELLE', 1.0, '#ffe28a', [0, 16.4, 0.56], 0.08);
  lights(
    K,
    [
      [-9.9, 17.24, 0.54],
      [9.9, 17.24, 0.54],
      [9.9, 15.56, 0.54],
      [-9.9, 15.56, 0.54],
    ],
    0.62,
    0.11,
    FUN,
    true,
  );
  A(B(14, 1.2, 0.3), C.plum, { t: [0, 2.6, 0.5] });
});

// ---- garden ---------------------------------------------------------------------------------------------------------
const GREEN = ['#47662f', '#557638', '#3d5a2a'];
/** Two meters of hedge, cut this morning. */
put(
  'hedge',
  ({ A, R }) => {
    A(B(2.04, 1.9, 0.72, 0.06), GREEN[0], { t: [0, 0.95, 0] }, 1);
    for (let i = 0; i < 11; i++)
      A(
        sphere(0.3, 5, 3),
        GREEN[1 + (i % 2)],
        { t: [(R() - 0.5) * 1.8, 0.3 + R() * 1.5, (i % 2 ? 1 : -1) * 0.22], s: [1, 1, 0.66] },
        1,
      );
    for (let i = 0; i < 5; i++)
      A(sphere(0.3, 5, 3), GREEN[1], { t: [-0.85 + i * 0.42, 1.82, (R() - 0.5) * 0.3], s: [1, 0.5, 1] }, 1);
  },
  { mid: 60, low: 16 },
);
/** Low box hedge for patterns on the ground, 2 m. */
put(
  'boxhedge',
  ({ A }) => {
    A(B(2.02, 0.56, 0.5, 0.08), GREEN[1], { t: [0, 0.28, 0] }, 1);
  },
  { mid: 44, low: 24 },
);
const planter = (A, w = 1.1) => {
  A(B(w, 0.9, w, 0.04), C.white, { t: [0, 0.5, 0] });
  for (const x of [1, -1])
    for (const z of [1, -1]) A(sphere(0.1, 6, 4), C.gold, { t: [(x * w) / 2.1, 1.0, (z * w) / 2.1] }, 0.35, 0.5);
};
/** Spiral. */
put('topspiral', ({ A }) => {
  planter(A);
  A(cyl(0.07, 3.4, 6), C.wood, { t: [0, 2.4, 0] });
  const P = Array.from({ length: 34 }, (_, i) => {
    const a = i * 0.62,
      r = 0.62 * (1 - i / 36);
    return [Math.sin(a) * r * 0.5, 1.2 + i * 0.086, Math.cos(a) * r * 0.5];
  });
  A(
    tube(
      P,
      P.map((_, i) => 0.42 * (1 - i / 42)),
      7,
    ),
    GREEN[1],
    null,
    1,
  );
  A(sphere(0.2, 7, 5), GREEN[1], { t: [0, 4.24, 0] }, 1);
});
/** Three balls on one stem. */
put('topball', ({ A }) => {
  planter(A);
  A(cyl(0.07, 3.0, 6), C.wood, { t: [0, 2.2, 0] });
  for (const [y, r] of [
    [1.6, 0.72],
    [2.7, 0.52],
    [3.5, 0.36],
  ])
    A(sphere(r, 11, 8), GREEN[1], { t: [0, y, 0] }, 1);
});
/** The masterpiece of the head gardener: a snail of five meters. It took as long as you think. */
put('topsnail', ({ A }) => {
  A(
    tube(
      [
        [0, 0.5, -3.4],
        [0, 0.6, -1],
        [0, 0.8, 1.6],
        [0, 1.8, 2.8],
        [0, 3.2, 3.1],
      ],
      [0.3, 0.9, 1.0, 0.8, 0.6],
      11,
    ),
    GREEN[0],
    null,
    1,
  );
  A(cyl(2.3, 1.7, 26, 2.3, 'x'), GREEN[1], { t: [0, 2.9, -0.8] }, 1);
  for (const s of [1, -1]) {
    const sp = Array.from({ length: 30 }, (_, k) => {
      const a = k * 0.5,
        r = 2.1 * (1 - k / 31);
      return [s * (0.9 + k * 0.01), 2.9 + Math.sin(a) * r, -0.8 + Math.cos(a) * r];
    });
    A(
      tube(
        sp,
        sp.map((_, k) => 0.27 * (1 - k / 44)),
        6,
      ),
      '#6f9148',
      null,
      1,
    );
    for (let k = 0; k < 30; k += 2)
      A(sphere(0.15, 5, 3), ['#e6a6ae', '#fbf4e2', '#c8352b'][(k / 2) % 3], { t: [sp[k][0] + s * 0.24, sp[k][1], sp[k][2]] });
    A(
      tube(
        [
          [s * 0.24, 3.5, 3.2],
          [s * 0.6, 4.5, 3.5],
        ],
        0.11,
        5,
      ),
      GREEN[0],
      null,
      1,
    );
    A(sphere(0.24, 7, 5), GREEN[1], { t: [s * 0.6, 4.6, 3.5] }, 1);
  }
  for (let i = 0; i < 20; i++)
    A(sphere(0.24, 5, 3), i % 2 ? '#8f7cc0' : '#fbf4e2', { t: [(i % 2 ? 1.3 : -1.3) + Math.sin(i) * 0.14, 0.2, -3.2 + i * 0.3] });
});
/** Three meters of lavender. */
put(
  'lavender',
  ({ A, R }) => {
    A(sphere(0.5, 9, 5), '#7f8a62', { t: [0, 0.16, 0], s: [3.0, 0.74, 0.86] }, 1);
    for (let i = 0; i < 34; i++) {
      const x = (R() - 0.5) * 2.8,
        z = (R() - 0.5) * 0.8,
        h = 0.42 + R() * 0.22;
      A(
        cyl(0.085, 0.36, 4, 0.02),
        ['#8f7cc0', '#7a66ad', '#a594d2'][i % 3],
        { t: [x, h + 0.14, z], r: [z * 0.6, 0, -x * 0.12] },
        1,
      );
    }
  },
  { mid: 60, low: 20 },
);
/** Three meters of vineyard. */
put(
  'vine',
  ({ A, R }) => {
    for (const x of [-1.5, 0, 1.5]) A(cyl(0.05, 1.7, 5), C.wood, { t: [x, 0.85, 0] });
    for (const y of [0.9, 1.5]) A(post([-1.5, y, 0], [1.5, y, 0], 0.012, 3), C.steel);
    for (let i = 0; i < 15; i++)
      A(
        sphere(0.32, 5, 3),
        ['#6f8f3c', '#86a24a', '#a3a04a', '#5f7d34'][i % 4],
        { t: [-1.4 + (i / 14) * 2.8, 1.0 + R() * 0.56, (R() - 0.5) * 0.3], s: [1, 0.8, 0.8] },
        1,
      );
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 4; k++)
        A(sphere(0.06, 4, 3), '#5a2f5f', { t: [-1.2 + i * 0.48 + (k % 2) * 0.07, 0.86 - k * 0.06, i % 2 ? 0.2 : -0.2] }, 0.5);
  },
  { mid: 90, low: 28 },
);
/** A lemon tree in a clay pot. */
put('lemonpot', ({ A, R }) => {
  A(
    rev(
      [
        [0.34, 0],
        [0.5, 0.62],
        [0.56, 0.64],
        [0.56, 0.76],
        [0.46, 0.76],
        [0, 0.7],
      ],
      14,
    ),
    C.terra,
  );
  A(cyl(0.05, 1.0, 6), C.wood, { t: [0, 1.2, 0] });
  for (let i = 0; i < 9; i++)
    A(sphere(0.42, 6, 4), GREEN[i % 3], { t: [(R() - 0.5) * 0.66, 2.0 + (R() - 0.5) * 0.6, (R() - 0.5) * 0.66] }, 1);
  for (let i = 0; i < 9; i++)
    A(
      sphere(0.09, 6, 4),
      C.yellow,
      { t: [Math.sin(i * 2.4) * 0.66, 1.7 + (i % 4) * 0.22, Math.cos(i * 2.4) * 0.66], s: [1, 1.25, 1] },
      0.4,
    );
});
/** Cypress: the exclamation mark of the south. */
put(
  'cypress',
  ({ A, R }) => {
    A(cyl(0.16, 0.8, 6), C.wood, { t: [0, 0.4, 0] });
    A(
      rev(
        [
          [0.5, 0.5],
          [0.95, 1.6],
          [0.98, 3.4],
          [0.78, 5.6],
          [0.42, 7.6],
          [0.1, 8.9],
          [0, 9.0],
        ],
        10,
      ),
      '#33502c',
      null,
      1,
    );
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        y = 1.0 + i * 0.32,
        r = y < 3.4 ? 0.86 : lerp(0.86, 0.2, (y - 3.4) / 5);
      A(sphere(0.34, 5, 3), i % 2 ? '#3d5e34' : '#2c4626', { t: [Math.sin(a) * r, y, Math.cos(a) * r], s: [0.8, 1.9, 0.8] }, 1);
    }
  },
  { mid: 110, low: 30 },
);

// ---- streets --------------------------------------------------------------------------------------------------------
/** Cast iron, three globes, flowers in the color of the single lamp. */
put(
  'lamppost',
  ({ A, T, G }) => {
    A(
      rev(
        [
          [0.36, 0],
          [0.36, 0.18],
          [0.24, 0.34],
          [0.2, 0.9],
          [0.13, 1.0],
          [0.09, 1.2],
          [0.075, 3.5],
          [0.13, 3.6],
          [0.07, 3.74],
          [0.06, 4.3],
        ],
        9,
      ),
      C.bottle,
    );
    for (const s of [1, -1])
      A(
        tube(
          [
            [0, 3.6, 0],
            [s * 0.4, 3.5, 0],
            [s * 0.76, 3.74, 0],
            [s * 0.76, 3.94, 0],
          ],
          0.036,
          4,
        ),
        C.bottle,
      );
    for (const [x, y] of [
      [0.76, 4.14],
      [-0.76, 4.14],
      [0, 4.5],
    ]) {
      G(sphere(0.2, 9, 7), '#ffe9c0', { t: [x, y, 0] });
      A(cyl(0.07, 0.08, 7, 0.13), C.gold, { t: [x, y - 0.2, 0] }, 0.35, 0.5);
    }
    for (let i = 0; i < 7; i++)
      A(sphere(0.15, 5, 3), C.leaf, { t: [Math.sin(i * 0.9) * 0.26, 2.5, Math.cos(i * 0.9) * 0.26] }, 1);
    for (let i = 0; i < 9; i++)
      T(sphere(0.12, 5, 3), '#ffffff', { t: [Math.sin(i * 0.7) * 0.3, 2.62 + (i % 2) * 0.1, Math.cos(i * 0.7) * 0.3] });
  },
  { mid: 200 },
);
/** Paper lanterns between two poles, 17 m. */
put('lampions', ({ A, G }) => {
  const y = (f) => 6.1 - Math.sin(f * PI) * 1.2;
  for (const s of [1, -1]) {
    A(cyl(0.07, 6.3, 6), C.bottle, { t: [s * 8.5, 3.15, 0] });
    A(cyl(0.3, 0.24, 9, 0.2), C.bottle, { t: [s * 8.5, 0.12, 0] });
  }
  A(
    tube(
      Array.from({ length: 11 }, (_, i) => [lerp(-8.5, 8.5, i / 10), y(i / 10), 0]),
      0.018,
      3,
    ),
    C.iron,
  );
  for (let i = 0; i < 13; i++) {
    const f = (i + 0.5) / 13,
      t = [lerp(-8.5, 8.5, f), y(f) - 0.36, 0];
    G(sphere(0.27, 7, 5), LAMPION[(i * 3) % 5], { t, s: [1, 0.86, 1] });
    A(cyl(0.1, 0.06, 5), C.ink, { t: [t[0], t[1] + 0.24, 0] });
  }
});
/** Way into a part of the festival. French: iron that wanted to be a plant. Spans 11 m. */
const ironArch = (id, name) =>
  put(id, (H) => {
    const { A, G, K } = H;
    for (const s of [1, -1]) {
      for (const x of [5.0, 6.0])
        A(
          tube(
            [
              [s * x, 0, 0],
              [s * x, 4.6, 0],
              [s * (x - 0.2), 5.6, 0],
            ],
            0.1,
            6,
          ),
          C.bottle,
        );
      for (let k = 0; k < 4; k++)
        A(
          tube(
            spline(
              [
                [s * 5.0, 0.5 + k * 1.1, 0],
                [s * 5.7, 0.9 + k * 1.1, 0],
                [s * 5.3, 1.3 + k * 1.1, 0],
                [s * 6.0, 1.6 + k * 1.1, 0],
              ],
              8,
            ),
            0.05,
            4,
          ),
          C.bottle,
        );
      A(B(1.7, 0.5, 0.9, 0.08), C.stone, { t: [s * 5.5, 0.25, 0] });
      const curl = Array.from({ length: 16 }, (_, k) => [
        s * (6.9 + Math.cos(k * 0.5) * 0.7 * (1 - k / 18)),
        5.5 + Math.sin(k * 0.5) * 0.7 * (1 - k / 18),
        0,
      ]);
      A(tube([[s * 6.0, 4.4, 0], ...curl], 0.07, 4), C.bottle);
      G(sphere(0.34, 9, 7), '#ffe9c0', { t: [s * 6.9, 5.5, 0] });
      for (let k = 0; k < 7; k++)
        A(
          sphere(0.24, 5, 3),
          k % 2 ? C.leaf : ['#e6a6ae', C.red][k % 4 ? 0 : 1],
          { t: [s * (5.1 + (k % 2) * 0.9), 0.9 + k * 0.56, 0.1] },
          1,
        );
    }
    const arc = (h, x) =>
      Array.from({ length: 15 }, (_, i) => [-Math.cos((i / 14) * PI) * x, 5.3 + Math.sin((i / 14) * PI) * h, 0]);
    A(tube(arc(2.5, 5.8), 0.13, 6), C.bottle);
    A(tube(arc(1.1, 4.9), 0.1, 6), C.bottle);
    for (let i = 2; i < 13; i++) A(post(arc(2.5, 5.8)[i], arc(1.1, 4.9)[i], 0.05, 4), C.bottle);
    lights(K, arc(2.66, 5.9), 0.56, 0.1, FUN);
    A(B(Math.max(4.6, name.length * 0.66 + 0.8), 1.24, 0.24, 0.1), C.navy, { t: [0, 6.5, 0] });
    for (const s of [1, -1]) letters(G, name, 0.7, '#ffd98a', [0, 6.44, s * 0.16], 0.06, [0, s > 0 ? 0 : PI, 0]);
  });
/** Italian: brick, a tiled top, and two pots of basil. Spans 11 m. */
const brickArch = (id, name) =>
  put(id, (H) => {
    const { A, G, K } = H;
    for (const s of [1, -1]) {
      A(B(1.3, 5.4, 1.1, 0.04), '#b56a48', { t: [s * 5.5, 2.7, 0] });
      for (let k = 0; k < 5; k++) A(B(1.38, 0.24, 1.18), k % 2 ? '#c98058' : C.cream, { t: [s * 5.5, 0.6 + k * 1.05, 0] });
      A(B(1.7, 0.4, 1.5, 0.06), C.cream, { t: [s * 5.5, 5.5, 0] });
      A(cyl(0.34, 0.5, 11, 0.42), C.terra, { t: [s * 6.6, 0.25, 0.3] });
      for (let k = 0; k < 6; k++)
        A(
          sphere(0.24, 5, 3),
          k % 2 ? '#4f8a3c' : C.leaf,
          { t: [s * 6.6 + Math.sin(k) * 0.2, 0.7 + (k % 3) * 0.16, 0.3 + Math.cos(k) * 0.2] },
          1,
        );
      G(B(0.3, 0.44, 0.3, 0.06), '#ffe2a6', { t: [s * 5.5, 4.0, 0.74] });
    }
    for (let i = 0; i < 13; i++) {
      const a = ((i + 0.5) / 13) * PI;
      A(B(1.3, 0.72, 1.0), i % 2 ? '#b56a48' : '#c98058', {
        t: [-Math.cos(a) * 5.1, 5.2 + Math.sin(a) * 1.9, 0],
        r: [0, 0, HP - Math.atan2(Math.sin(a) * 5.1, Math.cos(a) * 1.9) + HP],
      });
    }
    A(B(Math.max(4.8, name.length * 0.66 + 0.8), 1.24, 0.3, 0.06), C.bottle, { t: [0, 6.9, 0.5] });
    A(B(Math.max(4.8, name.length * 0.66 + 0.8), 1.24, 0.3, 0.06), C.bottle, { t: [0, 6.9, -0.5] });
    for (const s of [1, -1]) {
      letters(G, name, 0.7, '#ffd98a', [0, 6.84, s * 0.68], 0.06, [0, s > 0 ? 0 : PI, 0]);
      lights(
        K,
        [
          [-5.6, 5.86, s * 0.78],
          [-2.8, 7.66, s * 0.7],
          [2.8, 7.66, s * 0.7],
          [5.6, 5.86, s * 0.78],
        ],
        0.46,
        0.09,
        FUN,
      );
    }
    for (let i = 0; i < 9; i++) A(cyl(0.22, 1.5, 6, 0.26, 'z'), i % 2 ? C.terra : '#d07a50', { t: [-2.1 + i * 0.52, 7.9, 0] });
  });
ironArch('archmarche', 'LE MARCHÉ');
ironArch('archmanege', 'LES MANÈGES');
ironArch('archjardin', 'LE JARDIN');
brickArch('archmercato', 'IL MERCATO');
brickArch('archteatro', 'IL TEATRO');
brickArch('archcinema', 'IL CINEMA');
/** Lasagne on the line, tagliatelle next to it. 10 m along x. */
put(
  'pastaline',
  ({ A }) => {
    for (const x of [-5, 0, 5]) {
      A(cyl(0.07, 2.9, 6), C.wood, { t: [x, 1.45, 0] });
      A(post([x - 0.5, 2.7, 0], [x + 0.5, 2.7, 0], 0.05, 4), C.wood);
    }
    A(post([-5, 2.74, 0], [5, 2.74, 0], 0.02, 3), C.pale);
    for (let i = 0; i < 16; i++) {
      const x = -4.6 + i * 0.6 + (i > 7 ? 0.2 : 0),
        c = i % 3 ? C.noodle : ['#e9c765', '#a9c27a', '#e39a6a'][((i / 3) % 3) | 0],
        l = 1.5 + (i % 4) * 0.14;
      if (i % 5 === 2)
        for (let k = 0; k < 6; k++)
          A(
            tube(
              [
                [x - 0.2 + k * 0.08, 2.74, 0],
                [x - 0.2 + k * 0.085, 2.74 - l * 0.5, 0.05],
                [x - 0.2 + k * 0.08, 2.74 - l, 0],
              ],
              0.022,
              3,
            ),
            c,
            null,
            0.6,
          );
      else {
        const m = new Mesh();
        for (let k = 0; k < 5; k++)
          m.add(
            sheet([
              [x - 0.24, 2.74 - (k * l) / 5, Math.sin(k * 1.4) * 0.05],
              [x + 0.24, 2.74 - (k * l) / 5, Math.sin(k * 1.4 + 1) * 0.05],
              [x + 0.24, 2.74 - ((k + 1) * l) / 5, Math.sin((k + 1) * 1.4 + 1) * 0.05],
              [x - 0.24, 2.74 - ((k + 1) * l) / 5, Math.sin((k + 1) * 1.4) * 0.05],
            ]),
            null,
          );
        A(m, c, null, 0.6);
      }
      for (const s of [0.16, -0.16]) A(B(0.04, 0.13, 0.06), C.red, { t: [x + s, 2.76, 0] });
    }
  },
  { mid: 240, low: 70 },
);
/** Café table, four chairs, and an umbrella in the color of the single table. */
put(
  'cafe',
  ({ A, T }) => {
    A(cyl(0.42, 0.04, 16), C.white, { t: [0, 0.76, 0] }, 0.3);
    A(cyl(0.04, 0.76, 6), C.iron, { t: [0, 0.38, 0] });
    A(cyl(0.26, 0.04, 10, 0.2), C.iron, { t: [0, 0.03, 0] });
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * HP,
        s = Math.sin(a),
        c = Math.cos(a),
        at = (r, x, y) => [s * r + c * x, y, c * r - s * x];
      A(cyl(0.2, 0.05, 10), C.pale, { t: at(0.86, 0, 0.46) });
      for (const x of [0.15, -0.15])
        for (const r of [0.72, 1.02])
          A(post(at(r, x, 0), at(r === 0.72 ? 0.74 : 1.02, x * 0.9, r === 0.72 ? 0.46 : 0.94), 0.016, 3), C.dark);
      A(tube([at(1.02, 0.14, 0.9), at(1.06, 0, 0.98), at(1.02, -0.14, 0.9)], 0.02, 3), C.dark);
      A(cyl(0.055, 0.1, 7, 0.07), i % 2 ? C.white : C.red, { t: [s * 0.24, 0.84, c * 0.24] });
    }
    A(cyl(0.03, 2.1, 6), C.wood, { t: [0, 1.7, 0] });
    parasol(A, T, 1.5, 2.3, 0.5, C.cream, '#ffffff', 8, [0, 0, 0], 0.16);
  },
  { mid: 300 },
);
/** Scooter: any color, one mirror. */
put('scooter', ({ A, T, G }) => {
  for (const z of [0.62, -0.56]) {
    A(cyl(0.24, 0.11, 12, 0.24, 'x'), '#1c1b1d', { t: [0, 0.24, z] }, 0.95);
    A(cyl(0.11, 0.12, 8, 0.11, 'x'), C.steel, { t: [0, 0.24, z] }, 0.35, 0.6);
  }
  T(
    extrude(
      [
        [-0.84, 0.34],
        [-0.2, 0.3],
        [0.3, 0.3],
        [0.44, 0.42],
        [0.5, 0.9],
        [0.44, 0.92],
        [0.34, 0.46],
        [0.2, 0.38],
        [-0.14, 0.4],
        [-0.22, 0.66],
        [-0.8, 0.72],
        [-0.9, 0.56],
      ],
      -0.15,
      0.15,
    ),
    '#ffffff',
    { r: [0, -HP, 0], s: [1, 1, 1] },
  );
  T(sphere(0.25, 9, 6), '#ffffff', { t: [0, 0.34, 0.62], s: [0.5, 0.66, 1.1] });
  A(B(0.24, 0.1, 0.6, 0.04), C.dark, { t: [0, 0.78, -0.5] });
  A(post([0, 0.36, 0.6], [0, 1.0, 0.42], 0.03, 5), C.steel);
  A(post([-0.28, 1.02, 0.36], [0.28, 1.02, 0.36], 0.022, 4), C.ink);
  G(sphere(0.09, 8, 5), '#fff0c8', { t: [0, 0.98, 0.52], s: [1, 1, 0.6] });
  A(post([-0.26, 1.02, 0.36], [-0.3, 1.24, 0.34], 0.01, 3), C.steel);
  A(cyl(0.06, 0.02, 8, 0.06, 'z'), C.steel, { t: [-0.3, 1.28, 0.34] }, 0.1, 0.9);
  A(post([0.1, 0.3, 0], [0.22, 0.02, 0.06], 0.016, 3), C.steel);
});
/** Three wheels, one box of sorbet, one umbrella. */
put('tripor', ({ A, T }) => {
  T(B(1.2, 0.72, 0.9, 0.06), '#ffffff', { t: [0, 0.72, 0.62] });
  A(B(1.26, 0.08, 0.96, 0.03), C.cream, { t: [0, 1.1, 0.62] });
  for (let i = 0; i < 3; i++) A(cyl(0.13, 0.08, 10), C.steel, { t: [-0.36 + i * 0.36, 1.17, 0.62] }, 0.3, 0.7);
  for (const s of [1, -1]) {
    A(
      tube(
        circle(0, 0, 0.36, 16).map(([a, b]) => [s * 0.68, 0.38 + a, 0.62 + b]),
        0.035,
        4,
        true,
      ),
      '#1c1b1d',
    );
    for (let k = 0; k < 4; k++)
      A(
        post(
          [s * 0.68, 0.38 + Math.sin(k * 0.785) * 0.34, 0.62 + Math.cos(k * 0.785) * 0.34],
          [s * 0.68, 0.38 - Math.sin(k * 0.785) * 0.34, 0.62 - Math.cos(k * 0.785) * 0.34],
          0.01,
          3,
        ),
        C.steel,
      );
  }
  A(
    tube(
      circle(0, 0, 0.36, 16).map(([a, b]) => [0, 0.38 + a, -0.94 + b]),
      0.035,
      4,
      true,
    ),
    '#1c1b1d',
  );
  for (const [a, b] of [
    [
      [0, 0.5, 0.2],
      [0, 0.42, -0.5],
    ],
    [
      [0, 0.42, -0.5],
      [0, 0.38, -0.94],
    ],
    [
      [0, 0.42, -0.5],
      [0, 0.96, -0.6],
    ],
    [
      [0, 0.96, -0.6],
      [0, 0.38, -0.94],
    ],
  ])
    A(post(a, b, 0.03, 4), C.navy);
  A(B(0.2, 0.07, 0.28, 0.03), C.dark, { t: [0, 1.0, -0.62] });
  person(A, [0, 0.98, -0.56], 0, 'sit', { shirt: C.white });
  A(cyl(0.03, 1.6, 5), C.steel, { t: [0.46, 1.9, 0.3] });
  parasol(A, T, 1.15, 2.5, 0.4, C.cream, '#ffffff', 8, [0.46, 0, 0.3], 0.14);
});
/** Red velvet for ten, six meters. */
put(
  'pew',
  ({ A, T }) => {
    T(B(6.0, 0.12, 0.44, 0.04), '#ffffff', { t: [0, 0.46, 0] });
    T(B(6.0, 0.56, 0.1, 0.03), '#ffffff', { t: [0, 0.82, -0.26], r: [-0.14, 0, 0] });
    A(B(6.1, 0.07, 0.14), C.gold, { t: [0, 1.12, -0.31] }, 0.4, 0.4);
    for (const x of [-2.9, -1, 1, 2.9]) A(B(0.08, 0.46, 0.42), C.dark, { t: [x, 0.22, 0] });
  },
  { mid: 60, low: 36 },
);
/** A cloth on the grass, a basket, and half a loaf. */
put(
  'blanket',
  ({ A, T }) => {
    const M = [new Mesh(), new Mesh()];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        M[(i + j) % 2].add(
          sheet([
            [i * 0.55 - 1.1, 0.07, j * 0.55 - 1.1],
            [i * 0.55 - 1.1, 0.07, j * 0.55 - 0.55],
            [i * 0.55 - 0.55, 0.07, j * 0.55 - 0.55],
            [i * 0.55 - 0.55, 0.07, j * 0.55 - 1.1],
          ]),
          null,
        );
    T(M[0], '#ffffff');
    A(M[1], C.white);
    A(B(0.5, 0.26, 0.34, 0.04), '#b08a52', { t: [0.3, 0.2, 0.2], r: [0, 0.4, 0] });
    A(
      tube(
        [
          [0.1, 0.3, 0.12],
          [0.3, 0.56, 0.2],
          [0.5, 0.3, 0.28],
        ],
        0.025,
        4,
      ),
      C.wood,
    );
    A(
      tube(
        [
          [-0.5, 0.13, -0.3],
          [-0.2, 0.15, -0.1],
          [0.06, 0.13, -0.1],
        ],
        [0.03, 0.08, 0.06],
        5,
      ),
      '#c8873a',
    );
    A(cyl(0.05, 0.3, 7), C.bottle, { t: [-0.3, 0.22, 0.4] }, 0.2);
  },
  { mid: 60, low: 24 },
);
/** Three barrels in a row: the edge of the arena, 2.4 m. */
put(
  'casks',
  ({ A, T }) => {
    for (let i = 0; i < 3; i++) {
      const x = -0.8 + i * 0.8;
      A(
        rev(
          [
            [0.3, 0],
            [0.38, 0.3],
            [0.4, 0.5],
            [0.38, 0.7],
            [0.3, 1.0],
            [0, 0.98],
          ],
          11,
        ),
        i % 2 ? C.wood : '#8f6746',
        { t: [x, 0, 0] },
      );
      for (const y of [0.18, 0.82]) A(cyl(0.365, 0.06, 11), C.iron, { t: [x, y, 0] }, 0.4, 0.5);
    }
    T(B(2.3, 0.07, 0.3, 0.02), '#ffffff', { t: [0, 1.04, 0] });
  },
  { mid: 130, low: 30 },
);

// ---- food and markets -----------------------------------------------------------------------------------------------
foodTruck('truckcrepe', C.navy, (H, A) => {
  sub(
    H,
    (_, a) => {
      folded(a, 2.3);
      for (const x of [-0.5, 0.1, 0.66]) {
        a(sphere(0.24, 9, 7), C.red, { t: [x, 2.2, 0.06], s: [1, 1.2, 1] }, 0.35);
        a(cyl(0.16, 0.06, 6, 0.02), C.leaf, { t: [x, 2.48, 0.06] });
      }
      for (const [x, y] of [
        [-0.5, 1.4],
        [0.3, 1.6],
        [0, 0.9],
      ])
        a(cyl(0.16, 0.05, 9, 0.16, 'z'), '#5a2f1c', { t: [x, y, 0.24] });
    },
    { t: [-0.5, 2.86, 0], r: [0, 0, 0.08] },
  );
  A(B(1.9, 0.5, 0.06), C.cream, { t: [2.0, 2.5, 1.17] });
});
foodTruck('trucktomato', C.red, (H, A) => {
  A(cyl(1.0, 1.9, 20, 1.0), C.white, { t: [-0.6, 3.9, 0] });
  for (const y of [2.98, 4.82]) A(cyl(1.05, 0.12, 20), C.steel, { t: [-0.6, y, 0] }, 0.3, 0.7);
  A(cyl(1.02, 0.5, 20), C.bottle, { t: [-0.6, 3.3, 0] });
  for (const a of [0, 1.05, -1.05, 3.14])
    tomato((g, c, t, r) => A(g, c, t, r), 0.42, [-0.6 + Math.sin(a) * 0.72, 4.06, Math.cos(a) * 0.72]);
  A(cyl(1.0, 0.05, 20), C.steel, { t: [-0.1, 5.5, 0], r: [0, 0, -1.0] }, 0.3, 0.7);
});
foodTruck('truckbaguette', '#e9dcc0', (H, A) => {
  A(
    tube(
      [
        [-2.9, 3.3, 0],
        [-2.4, 3.3, 0],
        [0.9, 3.3, 0],
        [1.6, 3.34, 0],
      ],
      [0.12, 0.44, 0.46, 0.14],
      11,
    ),
    '#c8873a',
  );
  A(B(3.6, 0.1, 1.06, 0.04), '#7fa04a', { t: [-0.7, 3.5, 0] });
  A(B(3.4, 0.1, 1.0, 0.03), C.galah, { t: [-0.7, 3.6, 0] });
  A(B(3.3, 0.08, 1.04, 0.03), C.cheese, { t: [-0.7, 3.7, 0], r: [0, 0.05, 0] });
  A(
    tube(
      [
        [-2.9, 3.84, 0],
        [-2.4, 3.9, 0],
        [0.9, 3.9, 0],
        [1.6, 3.86, 0],
      ],
      [0.12, 0.44, 0.46, 0.14],
      11,
    ),
    '#d29a4c',
  );
  for (let i = 0; i < 5; i++)
    A(sphere(0.34, 7, 4), '#f0d9a6', { t: [-2.0 + i * 0.66, 4.3, 0.06], r: [0, 0.6, 0], s: [1, 0.3, 0.4] });
});
marketStall('cheeses', ({ A }) => {
  for (let i = 0; i < 4; i++) {
    const x = -1.4 + i * 0.94;
    A(cyl(0.3, 0.2, 14), [C.rind, C.cheese, '#e9d9b0', C.rind][i], { t: [x, 1.02, 1.0] });
    if (i % 2) A(cyl(0.27, 0.18, 14), i > 1 ? '#f3ead2' : C.cheese, { t: [x, 1.21, 1.0] });
    A(
      extrude(
        [
          [0, 0],
          [0.34, 0.1],
          [0.34, -0.1],
        ],
        0,
        0.18,
      ),
      C.cheese,
      { t: [x + 0.34, 1.1, 1.34], r: [HP, 0, 0.4] },
    );
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++) A(cyl(0.34, 0.24, 14), i % 2 ? C.rind : '#b5813a', { t: [-1.3 + i * 0.86, 0.5 + j * 0.9, -1.2] });
  for (const y of [0.34, 1.24]) A(B(3.7, 0.05, 0.7), C.wood, { t: [0, y, -1.2] });
  for (let i = 0; i < 5; i++) A(B(0.16, 0.12, 0.02), C.white, { t: [-1.5 + i * 0.75, 1.02, 1.5], r: [-0.3, 0, 0] });
  person(A, [-0.5, 0, 0.1], 0, 'stand', { shirt: C.white });
  person(A, [1.0, 0, 0], 0, 'wave');
});
marketStall('breads', ({ A }) => {
  for (let i = 0; i < 3; i++) {
    A(cyl(0.24, 0.6, 9, 0.3), '#b08a52', { t: [-1.5 + i * 0.7, 1.2, 0.96] });
    for (let k = 0; k < 6; k++)
      A(cyl(0.05, 0.9, 6, 0.045), k % 2 ? '#c8873a' : '#d9a055', {
        t: [-1.5 + i * 0.7 + Math.sin(k) * 0.14, 1.6, 0.96 + Math.cos(k) * 0.14],
        r: [Math.cos(k) * 0.16, 0, -Math.sin(k) * 0.16],
      });
  }
  for (let i = 0; i < 5; i++)
    A(sphere(0.23, 9, 6), i % 2 ? '#b8762f' : '#cf9448', {
      t: [0.6 + (i % 3) * 0.48, 1.04 + (i > 2 ? 0.24 : 0), i > 2 ? 0.98 : 1.14],
      s: [1.1, 0.62, 1],
    });
  for (let i = 0; i < 6; i++)
    A(
      tube(
        [
          [-1.5 + i * 0.3, 0.98, 1.44],
          [-1.42 + i * 0.3, 1.03, 1.34],
          [-1.3 + i * 0.3, 0.98, 1.44],
        ],
        [0.03, 0.07, 0.03],
        5,
      ),
      '#d29a4c',
    );
  for (let j = 0; j < 3; j++) {
    A(B(3.6, 0.04, 0.4), C.wood, { t: [0, 0.9 + j * 0.5, -1.3] });
    for (let i = 0; i < 6; i++)
      A(sphere(0.2, 7, 5), i % 2 ? '#b8762f' : '#d9a055', { t: [-1.5 + i * 0.6, 1.04 + j * 0.5, -1.3], s: [1.2, 0.6, 0.9] });
  }
  person(A, [0.2, 0, 0], 0, 'stand', { shirt: C.white });
});
marketStall('flowers', ({ A, T }) => {
  const cols = ['#e6a6ae', C.red, C.yellow, C.lilac, C.white, '#dc7a33'];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const x = -1.55 + i * 0.62,
        z = j ? 1.9 : 1.1,
        y = j ? 0 : 0.92;
      A(cyl(0.16, 0.34, 8, 0.2), C.steel, { t: [x, y + 0.17, z] }, 0.4, 0.5);
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9;
        (k === 6 ? T : A)(
          sphere(0.1, 5, 4),
          k === 6 ? '#ffffff' : cols[(i + j * 2) % 6],
          { t: [x + Math.sin(a) * 0.17, y + 0.56 + (k % 2) * 0.09, z + Math.cos(a) * 0.17] },
          0.95,
        );
      }
      A(cyl(0.12, 0.2, 6, 0.2), C.leaf, { t: [x, y + 0.42, z] });
    }
  person(A, [0.4, 0, 0], 0, 'wave');
});
marketStall('tomatoes', ({ A, R }) => {
  for (let i = 0; i < 4; i++) {
    const x = -1.42 + i * 0.95;
    A(B(0.84, 0.22, 0.74), C.wood, { t: [x, 1.02, 1.12] });
    for (let k = 0; k < 12; k++)
      A(
        sphere(0.115, 6, 4),
        i === 2 ? '#e0a02c' : i === 3 ? '#5f8a3c' : C.red,
        {
          t: [x - 0.3 + (k % 4) * 0.2, 1.17 + (k % 3) * 0.02, 0.9 + Math.floor(k / 4) * 0.22],
          s: i === 1 ? [0.8, 0.8, 1.5] : [1, 0.86, 1],
        },
        0.3,
      );
  }
  for (let i = 0; i < 9; i++) A(sphere(0.15, 5, 3), '#4f8a3c', { t: [-1.6 + i * 0.4, 2.0 + R() * 0.16, 1.5], s: [1, 1.4, 1] }, 1);
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 4; k++)
      A(sphere(0.07, 5, 3), '#f1ead8', { t: [1.2 + (i % 2) * 0.16 - 2.9 * (i > 2 ? 1 : 0), 2.0 - k * 0.12 - i * 0.04, -1.34] });
  person(A, [-0.4, 0, 0], 0, 'stand');
  person(A, [0.9, 0, 0.1], 0, 'wave');
});
marketStall('lemons', ({ A }) => {
  for (let i = 0; i < 5; i++) {
    const x = -1.5 + i * 0.75;
    A(cyl(0.28, 0.24, 10, 0.34), '#b08a52', { t: [x, 1.04, 1.1] });
    for (let k = 0; k < 7; k++)
      A(
        sphere(0.1, 6, 4),
        i % 2 ? '#e88a2c' : C.yellow,
        {
          t: [
            x + Math.sin(k * 0.9) * 0.19 * (k < 6 ? 1 : 0),
            1.2 + (k === 6 ? 0.1 : 0),
            1.1 + Math.cos(k * 0.9) * 0.19 * (k < 6 ? 1 : 0),
          ],
          s: [1, 0.9, 1.25],
        },
        0.45,
      );
  }
  for (let i = 0; i < 7; i++) {
    A(cyl(0.07, 0.4, 7), '#f0d23c', { t: [-1.5 + i * 0.5, 1.55, -1.3] }, 0.15);
    A(cyl(0.03, 0.14, 6), C.cream, { t: [-1.5 + i * 0.5, 1.8, -1.3] });
  }
  A(B(3.6, 0.05, 0.4), C.wood, { t: [0, 1.33, -1.3] });
  for (let i = 0; i < 8; i++)
    A(sphere(0.13, 5, 3), i % 2 ? C.leaf : C.yellow, { t: [-1.7 + i * 0.48, 2.08 - Math.sin((i / 7) * PI) * 0.16, 1.9] });
  person(A, [0.3, 0, 0], 0, 'stand');
});
marketStall('oils', ({ A }) => {
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 9; i++) {
      const x = -1.6 + i * 0.4,
        t = [x, 1.14 + j * 0.24, 1.3 - j * 0.42];
      if (i % 3 === 1) A(B(0.22, 0.42, 0.14, 0.02), [C.bottle, C.gold][j], { t }, 0.35, 0.3);
      else {
        A(cyl(0.075, 0.34, 8), ['#8a9a2c', '#a8a83c', '#6d2a3a'][(i + j) % 3], { t }, 0.12);
        A(cyl(0.028, 0.16, 6), '#8a9a2c', { t: [t[0], t[1] + 0.24, t[2]] }, 0.12);
        A(cyl(0.036, 0.05, 6), C.dark, { t: [t[0], t[1] + 0.34, t[2]] });
      }
    }
  A(B(3.7, 0.24, 0.4), C.wood, { t: [0, 1.04, 0.86] });
  A(
    rev(
      [
        [0.3, 0],
        [0.6, 0.5],
        [0.62, 0.9],
        [0.4, 1.3],
        [0.26, 1.4],
        [0.34, 1.5],
        [0, 1.5],
      ],
      14,
    ),
    C.terra,
    { t: [1.5, 0, 2.3] },
  );
  for (let i = 0; i < 9; i++)
    A(sphere(0.09, 5, 3), '#6f7a34', { t: [-1.3 + Math.sin(i) * 0.2, 0.6 + (i % 2) * 0.06, 2.2 + Math.cos(i) * 0.2] });
  A(cyl(0.34, 0.56, 10), C.wood, { t: [-1.3, 0.28, 2.2] });
  person(A, [0, 0, 0], 0, 'stand');
});
marketStall('macarons', ({ A }) => {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3 - j; k++) {
        const t = [-1.44 + i * 0.96 + (k - (2 - j) / 2) * 0.27, 1.02 + j * 0.18, 1.1];
        A(cyl(0.14, 0.06, 9, 0.12), MACARON[(i + j) % 6], { t: [t[0], t[1] + 0.05, t[2]] });
        A(cyl(0.12, 0.06, 9, 0.14), MACARON[(i + j) % 6], { t: [t[0], t[1] - 0.05, t[2]] });
        A(cyl(0.12, 0.05, 8), C.white, { t });
      }
  for (let i = 0; i < 6; i++) A(B(0.3, 0.2, 0.3, 0.02), MACARON[i % 6], { t: [-1.5 + i * 0.6, 1.36, -1.3] });
  for (let i = 0; i < 6; i++) A(B(0.31, 0.03, 0.06), C.gold, { t: [-1.5 + i * 0.6, 1.47, -1.3] });
  A(B(3.6, 0.05, 0.4), C.white, { t: [0, 1.24, -1.3] });
  person(A, [-0.4, 0, 0], 0, 'stand', { shirt: '#e6a6ae' });
  person(A, [0.8, 0, 0], 0, 'wave', { shirt: C.white });
});
marketStall('freshpasta', ({ A }) => {
  for (let i = 0; i < 3; i++) {
    A(post([-1.7 + i * 1.2, 1.9, 1.5], [-0.7 + i * 1.2, 1.9, 1.5], 0.03, 4), C.wood);
    for (let k = 0; k < 9; k++)
      A(
        tube(
          [
            [-1.66 + i * 1.2 + k * 0.11, 1.92, 1.5],
            [-1.66 + i * 1.2 + k * 0.112, 1.5, 1.54],
            [-1.66 + i * 1.2 + k * 0.11, 1.16 + (k % 3) * 0.05, 1.5],
          ],
          0.02,
          3,
        ),
        [C.noodle, '#a9c27a', '#e39a6a'][i],
        null,
        0.6,
      );
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.42 + i * 0.95;
    A(B(0.84, 0.1, 0.6), C.wood, { t: [x, 0.97, 1.1] });
    for (let k = 0; k < 8; k++)
      A(
        i % 2 ? B(0.15, 0.06, 0.15, 0.02) : cyl(0.05, 0.16, 6, 0.05, 'x'),
        k % 3 ? C.noodle : '#f8e6a8',
        { t: [x - 0.3 + (k % 4) * 0.2, 1.05, 0.96 + Math.floor(k / 4) * 0.24], r: [0, k, 0] },
        0.6,
      );
  }
  person(A, [0, 0, 0], 0, 'stand', { shirt: C.white });
  person(A, [1.1, 0, 0.1], 0, 'wave', { shirt: C.white });
});

// ---- in the air -----------------------------------------------------------------------------------------------------
/** Farfalle means butterflies. This one took it seriously. Length along x. */
put(
  'blimp',
  (H) => {
    const { A, G } = H,
      M = [new Mesh(), new Mesh()],
      n = 16,
      m = 10,
      // half a bow tie: u 0..1 from the pinch to the edge, v -1..1 across
      at = (s, u, v, side) => {
        const w = lerp(1.5, 6.4, Math.pow(u, 0.8)),
          x = s * (0.3 + u * 10.4 + (u > 0.98 ? 0 : 0)),
          bulge = Math.sin(Math.min(1, u * 1.1) * PI * 0.94) * 2.4 + 0.5,
          fold = Math.cos(v * PI * 1.5) * lerp(0.9, 0.25, u);
        return [x, v * w + 0, side * (bulge * (1 - v * v * 0.86) * 0.8) + fold * (1 - u * 0.4)];
      };
    for (const s of [1, -1])
      for (const side of [1, -1])
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const u0 = i / n,
              u1 = (i + 1) / n,
              v0 = (j / m) * 2 - 1,
              v1 = ((j + 1) / m) * 2 - 1,
              q = [at(s, u0, v0, side), at(s, u1, v0, side), at(s, u1, v1, side), at(s, u0, v1, side)];
            M[(i >> 2) % 2].add(sheet(q), null);
          }
    A(M[0].smooth ? M[0] : M[0], C.noodle, null, 0.55);
    A(M[1], '#eecb66', null, 0.55);
    for (const s of [1, -1]) {
      // the edge that a little wheel has cut
      for (let j = 0; j < 20; j++) {
        const v0 = (j / 20) * 2 - 1,
          v1 = ((j + 1) / 20) * 2 - 1,
          a = at(s, 1, v0, 0),
          b = at(s, 1, v1, 0);
        A(sheet([a, [s * 11.5, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b]), C.noodle, null, 0.55);
      }
    }
    A(sphere(1.5, 12, 8), '#e9c35a', { s: [1, 1.25, 1.3] }, 0.55);
    A(
      tube(
        [
          [-3.4, -5.2, 0],
          [3.4, -5.2, 0],
        ],
        [0.9, 0.9],
        10,
      ),
      C.red,
    );
    for (let i = 0; i < 5; i++) for (const z of [0.86, -0.86]) G(B(0.7, 0.5, 0.06), '#ffe2a6', { t: [-2.2 + i * 1.1, -5.1, z] });
    for (const s of [1, -1]) for (const z of [0.5, -0.5]) A(post([s * 2.6, -4.5, z], [s * 2.2, -2.2, z], 0.07, 4), C.dark);
    // what it has to say
    for (const s of [1, -1]) {
      A(B(14, 2.1, 0.12), C.navy, { t: [0, -7.6, s * 0.1] });
      letters(G, 'BUON APPÉTIT', 1.3, '#ffd98a', [0, -7.75, s * 0.2], 0.06, [0, s > 0 ? 0 : PI, 0]);
    }
    for (const x of [-6.6, 6.6]) A(post([x, -6.6, 0], [x * 0.5, -5.2, 0], 0.03, 3), C.dark);
  },
  { max: 6000 },
);
