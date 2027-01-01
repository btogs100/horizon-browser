// The look of the festival around the long table: colors, names over the doors, and the small things that differ from festival to
// festival. France and Italy share the ground, so the names take turns too.
import { box, cyl, sphere, tube, circle, lathe, Mesh, xf } from './kit.mjs';
const PI = Math.PI,
  HP = PI / 2,
  rev = (p, n) =>
    new Mesh().add(
      lathe(
        p.map(([r, y]) => [y, Math.max(1e-4, r)]),
        n,
        35,
      ),
      xf({ r: [0, 0, HP] }),
    );
export const LOOK = {
  entry: 'noodle-line',
  /** Models that this festival has no use for. */
  skip: ['grill', 'eating', 'tempfence', 'container', 'genset', 'marquee', 'pen'],
  C: {
    cream: '#fbf4e2',
    red: '#c8352b',
    sauce: '#a3281d',
    gold: '#e7b23c',
    galah: '#e6a6ae',
    pink: '#cf5a74',
    navy: '#24407f',
    blue: '#2a4fa3',
    aqua: '#5f9fae',
    sky: '#a9c4da',
    bottle: '#2e5a45',
    leaf: '#5b7a3a',
    mint: '#b7d3ae',
    orange: '#dc7a33',
    yellow: '#f2cf3c',
    plum: '#7c2f3a',
    lilac: '#8f7cc0',
    batter: '#e8bd74',
    crust: '#b8762f',
    noodle: '#f3d67c',
    cheese: '#f0c75a',
    rind: '#c98f3a',
    copper: '#c9774a',
    terra: '#c0653f',
    stone: '#cbbf9f',
    wood: '#80593a',
    dark: '#4d3626',
    pale: '#c2a072',
  },
  FUN: ['#ffd257', '#9fc4ff', '#ff8a70', '#fff3d0'],
  bulbs: ['#ffe2a6', '#fff0cf', '#ffcf7a', '#ffe2a6'],
  shirts: ['#c8352b', '#fbf4e2', '#2a4fa3', '#2f7d4f', '#e7b23c', '#fbf4e2', '#8f7cc0', '#5f9fae', '#7c2f3a', '#dc7a33'],
  band: ['#2a4fa3', '#fbf4e2', '#c8352b', '#2f7d4f', '#e7b23c'],
  NAME: {
    boat: 'LA BAGUETTE',
    bumpers: 'AUTOSCONTRI',
    coaster: 'FUSILLO',
    slide: 'LA RACLETTE',
    striker: 'BRAVO!',
    prizes: 'LES LOTS',
    bar: 'LIMONADE',
    tickets: 'BILLETS',
    swing: "L'OMBRELLONE",
    cups: 'ESPRESSO DOPPIO',
  },
  stationRoof: '#c0653f',
  slide: ['#f0c75a', '#f8e3a0'],
  carousel: '#24407f',
  swingFloor: '#e6cf9a',
  cupFloor: '#5a3a26',
  cupFloor2: '#dcbf92',
  air: /^(wheelring|cab2?$|swing(top|seat)|boat$|dropcar|maca(head|car|tail)|blimp|beast\d|sackrider|lampline|bigcrepe|bigpan|bigfork|stomper|cyclist\d)/,
  /** The middle of the big wheel: a dinner plate with a flower on it. */
  hub: ({ A, G }, z) => {
    A(cyl(3.3, 0.18, 36, 3.3, 'z'), '#fbf8f0', { t: [0, 0, z] }, 0.35);
    A(
      tube(
        circle(0, 0, 3.05, 36).map(([x, y]) => [x, y, z * 1.06]),
        0.16,
        5,
        true,
      ),
      '#24407f',
      null,
      0.35,
    );
    A(
      tube(
        circle(0, 0, 2.1, 30).map(([x, y]) => [x, y, z * 1.06]),
        0.07,
        4,
        true,
      ),
      '#e7b23c',
      null,
      0.35,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI;
      A(sphere(0.3, 7, 4), i % 2 ? '#2f7d4f' : '#c8352b', {
        t: [Math.cos(a) * 2.58, Math.sin(a) * 2.58, z * 1.05],
        r: [0, 0, a],
        s: [1.1, 0.55, 0.3],
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      A(sphere(0.42, 7, 4), '#2a4fa3', {
        t: [Math.cos(a) * 1.15, Math.sin(a) * 1.15, z * 1.07],
        r: [0, 0, a],
        s: [1.35, 0.7, 0.3],
      });
    }
    G(sphere(0.66, 12, 8), '#ffd257', { t: [0, 0, z * 1.14], s: [1, 1, 0.4] });
  },
  /** What the mallet has to hit: a head of garlic. */
  target: (A) => {
    A(sphere(0.25, 10, 7), '#f6efe0', { t: [0, 0.66, 0.7], s: [1, 0.86, 1] }, 0.5);
    for (let i = 0; i < 6; i++)
      A(sphere(0.12, 6, 4), i % 2 ? '#efe2d2' : '#e3cfd6', {
        t: [Math.sin(i * 1.05) * 0.17, 0.64, 0.7 + Math.cos(i * 1.05) * 0.17],
        s: [0.8, 1.5, 0.8],
      });
    A(cyl(0.07, 0.22, 7, 0.03), '#d8c6a0', { t: [0, 0.94, 0.7] });
  },
  /** In the middle of the espresso cups: a copper coffee pot that has been on since breakfast. */
  cupMiddle: ({ A, G }) => {
    A(
      rev(
        [
          [1.7, 0.5],
          [1.75, 1.3],
          [1.36, 2.1],
          [1.2, 2.3],
          [1.3, 2.5],
          [1.5, 3.5],
          [1.5, 3.6],
          [1.2, 3.95],
          [0.5, 4.3],
          [0, 4.36],
        ],
        24,
      ),
      '#c9774a',
      null,
      0.28,
      0.75,
    );
    for (const [r, y] of [
      [1.78, 1.28],
      [1.24, 2.3],
      [1.54, 3.55],
    ])
      A(
        tube(
          circle(0, 0, r, 26).map(([x, z]) => [x, y, z]),
          0.07,
          5,
          true,
        ),
        '#e7b23c',
        null,
        0.3,
        0.7,
      );
    A(sphere(0.24, 9, 6), '#2b2a30', { t: [0, 4.56, 0] }, 0.3);
    // spout and handle
    A(
      tube(
        [
          [1.15, 2.7, 0],
          [1.9, 3.2, 0],
          [2.35, 4.0, 0],
        ],
        [0.34, 0.26, 0.16],
        8,
      ),
      '#c9774a',
      null,
      0.28,
      0.75,
    );
    A(
      tube(
        [
          [-1.4, 3.4, 0],
          [-2.3, 3.5, 0],
          [-2.5, 2.7, 0],
          [-1.9, 1.9, 0],
          [-1.55, 1.7, 0],
        ],
        0.17,
        7,
      ),
      '#4d3626',
    );
    for (let i = 0; i < 12; i++)
      G(cyl(0.16, 0.5, 5, 0.01), ['#3f6fd0', '#7fb0ff'][i % 2], {
        t: [Math.sin(i * 0.524) * 1.86, 0.7, Math.cos(i * 0.524) * 1.86],
      });
    for (let i = 0; i < 9; i++)
      A(box(0.34, 0.1, 0.24, 0.04), '#3a2417', { t: [Math.sin(i * 0.7) * 2.7, 0.58, Math.cos(i * 0.7) * 2.7], r: [0, i, 0] });
  },
};
