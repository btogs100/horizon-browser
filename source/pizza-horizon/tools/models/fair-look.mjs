// The look of the Timber County Fair: colors, names over the doors, and the small things that differ from festival to festival.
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
  entry: 'timber-county',
  /** Models that this festival has no use for. */
  skip: ['container', 'genset', 'tempfence', 'caravan'],
  C: {
    cream: '#f1e6cc',
    red: '#b8402c',
    sauce: '#a8321f',
    gold: '#e3a53a',
    galah: '#d98a5a',
    pink: '#c65b4a',
    navy: '#28493f',
    blue: '#3f6a8a',
    aqua: '#5f87a0',
    sky: '#9bbccb',
    bottle: '#2f5a4f',
    leaf: '#5f8040',
    mint: '#b5cdbb',
    orange: '#d9732e',
    yellow: '#ecc14e',
    plum: '#6b4250',
    batter: '#d79a4e',
    crust: '#b5762f',
    cheese: '#f0c35a',
    brick: '#a4523a',
    hay: '#dcbb62',
    wood: '#8b6242',
  },
  FUN: ['#ffd257', '#ff8a5a', '#bfe3ff', '#fff3d0'],
  bulbs: ['#ffe2a6', '#ffc46e', '#fff0cf', '#ffb45c'],
  shirts: ['#b8402c', '#3f6a8a', '#e3a53a', '#f1e6cc', '#2f5a4f', '#8a4a2a', '#5f87a0', '#d9732e', '#6b4250', '#c9c2b0'],
  band: ['#b8402c', '#f1e6cc', '#3f6a8a', '#e3a53a', '#2f5a4f'],
  NAME: {
    boat: 'CLASS FIVE',
    bumpers: 'BUMPER TRACTORS',
    coaster: 'THE SPLINTER',
    slide: 'AVALANCHE',
    striker: 'RING IT',
    prizes: 'PRIZES',
    bar: 'ROOT BEER',
    tickets: 'TICKETS',
    swing: 'CHAIRLIFT TO NOWHERE',
    cups: 'PIE PANS',
  },
  bumperText: 0.94,
  stationRoof: '#8a4a2a',
  slide: ['#f7f9fb', '#9fd0ea'],
  carousel: '#8a4a2a',
  swingFloor: '#2f5a4f',
  swingText: 0.52,
  cupFloor: '#8a4a2a',
  cupFloor2: '#f1e6cc',
  cupText: 0.86,
  air: /^(wheelring|cab|swing(top|seat)|boat$|dropcar|log(head|car|tail)|blimp|beast\d|sackrider|lampline|climber|rollinglog)/,
  /** The middle of the big wheel: the bolt that holds the blade. */
  hub: ({ A, G }, z) => {
    A(cyl(3.1, 0.24, 30, 3.1, 'z'), '#c0c6ca', { t: [0, 0, z] }, 0.3, 0.7);
    A(cyl(2.2, 0.2, 6, 2.2, 'z'), '#8f979b', { t: [0, 0, z * 1.1] }, 0.3, 0.7);
    G(cyl(0.9, 0.2, 16, 0.9, 'z'), '#ffd257', { t: [0, 0, z * 1.18] });
  },
  /** What the mallet has to hit: a tomato. */
  target: (A) => {
    A(sphere(0.25, 10, 7), '#c8321f', { t: [0, 0.68, 0.7], s: [1, 0.82, 1] }, 0.35);
    for (let i = 0; i < 5; i++)
      A(box(0.05, 0.02, 0.16), '#4f7a3a', {
        t: [Math.sin(i * 1.26) * 0.08, 0.88, 0.7 + Math.cos(i * 1.26) * 0.08],
        r: [0, i * 1.26, 0],
      });
  },
  /** In the middle of the pie pans: the pie that all others look up to. */
  cupMiddle: ({ A }) => {
    A(
      rev(
        [
          [0.5, 0.5],
          [0.45, 1.7],
          [1.9, 1.9],
          [1.9, 2.0],
          [0, 2.0],
        ],
        20,
      ),
      '#c0c6ca',
      null,
      0.3,
      0.7,
    );
    A(
      rev(
        [
          [1.3, 2.0],
          [1.85, 2.9],
          [2.0, 2.95],
          [1.9, 3.2],
          [1.2, 3.5],
          [0, 3.6],
        ],
        22,
      ),
      '#d79a4e',
    );
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 2 * PI;
      A(sphere(0.24, 6, 4), '#e5b067', { t: [Math.sin(a) * 1.88, 3.06, Math.cos(a) * 1.88] });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI;
      A(box(0.12, 0.06, 0.8, 0.02), '#8a2f1f', {
        t: [Math.sin(a) * 1.0, 3.46, Math.cos(a) * 1.0],
        r: [0.3 * Math.cos(a), a, -0.3 * Math.sin(a)],
      });
    }
    A(
      tube(
        circle(0, 0, 0.3, 10).map(([x, z]) => [x, 3.66, z]),
        0.16,
        6,
        true,
      ),
      '#fbf8f0',
    );
    A(sphere(0.26, 9, 6), '#c8321f', { t: [0, 3.95, 0] }, 0.3);
  },
};
