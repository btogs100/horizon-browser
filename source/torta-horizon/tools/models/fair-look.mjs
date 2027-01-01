// The look of Festival Mediodía: colors, names over the doors, and the small things that differ from festival to festival.
import { cyl, sphere, tube, circle, lathe, Mesh, xf } from './kit.mjs';
const PI = Math.PI,
  HP = PI / 2;
export const LOOK = {
  entry: 'costa-sombra',
  /** Models that this festival has no use for. */
  skip: ['truckice', 'container', 'marquee', 'pen'],
  C: {
    cream: '#fbf1d8',
    red: '#d8412f',
    sauce: '#b3261c',
    gold: '#f2b134',
    galah: '#f05d8a',
    pink: '#e0457a',
    navy: '#14605c',
    blue: '#2b6fb3',
    aqua: '#1b9a92',
    sky: '#62bcd6',
    bottle: '#2f6b3a',
    leaf: '#4f8f3c',
    mint: '#a9dcc6',
    orange: '#ef7d2b',
    yellow: '#f8cf3a',
    plum: '#7a3f8f',
    batter: '#dba04a',
    crust: '#b8742c',
    clay: '#b4562e',
    wood: '#94653f',
  },
  FUN: ['#ffd257', '#ff6f8f', '#7ff0dc', '#fff3d0'],
  bulbs: ['#ffe2a6', '#ff9fb4', '#9ff0df', '#ffd257'],
  shirts: ['#f05d8a', '#1b9a92', '#f2b134', '#fbf1d8', '#d8412f', '#2b6fb3', '#8fb339', '#ef7d2b', '#7a3f8f', '#fbf1d8'],
  band: ['#d8412f', '#fbf1d8', '#1b9a92', '#f2b134', '#f05d8a'],
  NAME: {
    boat: 'LA CHALUPA',
    bumpers: 'CHOCONES',
    coaster: 'LA IGUANA',
    slide: 'RESBALADILLA',
    striker: 'PÉGALE',
    prizes: 'PREMIOS',
    bar: 'AGUAS FRESCAS',
    tickets: 'BOLETOS',
    swing: 'FLOR DEL AIRE',
    cups: 'LAS TAZAS',
  },
  stationRoof: '#b4562e',
  slide: ['#f05d8a', '#1b9a92'],
  carousel: '#7a3f8f',
  swingFloor: '#1b9a92',
  swingText: 0.8,
  cupFloor: '#7a3f8f',
  cupFloor2: '#f2b134',
  cupText: 0.8,
  air: /^(wheelring|cab|swing(top|seat)|boat$|dropcar|ig(head|car|tail)|blimp|kite|pinwheel|starpinata|beast\d|sackrider|lampline)/,
  /** The middle of the big wheel: a marigold. */
  hub: ({ A, G }, z) => {
    for (const [n, r, l, c] of [
      [14, 2.5, 1.5, '#ef7d2b'],
      [12, 1.7, 1.2, '#f2b134'],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI;
        A(sphere(0.5, 7, 4), c, {
          t: [Math.cos(a) * r, Math.sin(a) * r, z * (1.05 + (2.5 - r) * 0.08)],
          r: [0, 0, a],
          s: [l, 0.9, 0.3],
        });
      }
    G(sphere(0.95, 12, 8), '#ffd257', { t: [0, 0, z * 1.16], s: [1, 1, 0.4] });
  },
  /** What the mallet has to hit: a very surprised avocado. */
  target: (A) => {
    A(sphere(0.24, 9, 6), '#4f7a3a', { t: [0, 0.66, 0.7], s: [0.85, 0.7, 1.2] });
    A(sphere(0.13, 8, 5), '#94653f', { t: [0, 0.76, 0.78], s: [1, 0.6, 1] });
    for (const s of [1, -1]) A(sphere(0.06, 6, 4), '#ffffff', { t: [s * 0.1, 0.84, 0.55] });
  },
  /** In the middle of the cups: a clay pot as tall as two people. */
  cupMiddle: ({ A, G }) => {
    const rev = (p, n) =>
      new Mesh().add(
        lathe(
          p.map(([r, y]) => [y, Math.max(1e-4, r)]),
          n,
          35,
        ),
        xf({ r: [0, 0, HP] }),
      );
    A(
      rev(
        [
          [1.0, 0.5],
          [1.75, 1.3],
          [1.9, 2.1],
          [1.5, 2.9],
          [1.15, 3.2],
          [1.4, 3.5],
          [1.25, 3.55],
          [1.0, 3.2],
          [0, 3.1],
        ],
        22,
      ),
      '#b4562e',
      null,
      0.6,
    );
    for (const y of [1.45, 2.55])
      A(
        tube(
          circle(0, 0, y < 2 ? 1.82 : 1.72, 24).map(([x, z]) => [x, y, z]),
          0.05,
          4,
          true,
        ),
        '#fbf1d8',
      );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      A(sphere(0.24, 7, 5), ['#f8cf3a', '#fbf1d8'][i % 2], {
        t: [Math.sin(a) * 1.86, 2.0, Math.cos(a) * 1.86],
        r: [0, a, 0],
        s: [1, 1, 0.3],
      });
    }
    for (const s of [1, -1])
      A(
        tube(
          [
            [s * 1.5, 2.9, 0],
            [s * 2.3, 2.7, 0],
            [s * 2.2, 1.9, 0],
            [s * 1.84, 1.7, 0],
          ],
          0.15,
          6,
        ),
        '#b4562e',
      );
    G(cyl(1.02, 0.05, 18), '#ff9d3c', { t: [0, 3.18, 0] });
  },
};
