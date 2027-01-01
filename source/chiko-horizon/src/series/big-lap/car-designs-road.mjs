// Blueprint sheets, part four: the traffic. Nobody can buy these, everybody has been stuck behind one of them.
import {
  threeBox,
  vanBody,
  seams,
  lids,
  quadLamp,
  led,
  dot,
  rect,
  CHROME,
  DARK,
  BLK,
  lampPair,
  tailPair,
  amber,
  strip,
  line,
  bullbar,
} from './car-shapes.mjs';

const CREAM = '#f7f2e4',
  SAUCE = '#c8352b',
  GUM = '#2d5a45',
  GRAY = '#8d9196';

// ---- Numbat Nap: a small modern hatch that parks itself wherever there is shade
const np = threeBox({
  L: [1.86, -1.76],
  W: 0.86,
  wb: 2.52,
  r: 0.32,
  tw: 0.2,
  hood: [0.74, 0.9, 0.98],
  tail: [1.02, 0.96],
  cowl: 1.06,
  back: -1.66,
  roof: [0.44, -1.1, 1.5, 0.03, 0.05],
  posts: [-0.24, -1.0],
  win: { f: 0.1, b: 0.16, top: 0.12, r: 0.06 },
  glass: 1.05,
  taper: [0.74, 0.82],
  sill: 0.24,
  trunk: 0.6,
  seat: [0.02, 0.42],
  rearSeat: 1,
  hard: 48,
  edge: 0.12,
  roofW: 0.58,
  trim: '#4a4d55',
  tuck: 0.91,
  flare: [0.012, 0.014],
});
const nap = {
  ...np,
  lines: [
    ...seams(
      np,
      [
        [0.86, -0.24],
        [-0.3, -1.0],
      ],
      0.32,
    ),
    ...lids(np, [1.12, 1.74], 0.56),
    line(
      'side',
      [
        [1.4, 0.36],
        [-1.4, 0.36],
      ],
      0.06,
      '#2a2c30',
    ),
  ],
  panels: [{ v: 'front', p: rect(-0.5, 0.5, 0.38, 0.5), one: 1, r: 0.05, bars: { n: 2, c: DARK } }],
  lampsV: [
    {
      v: 'front',
      p: quadLamp(0.4, 0.68, 0.62, 0.74, -0.04, 0.03),
      r: 0.04,
      e: [
        { o: dot(0.55, 0.69, 0.045), t: 'head' },
        led(
          [
            [0.42, 0.635],
            [0.64, 0.65],
          ],
          'drl',
          0.012,
        ),
      ],
    },
    {
      v: 'rear',
      p: [
        [0.72, 0.98],
        [0.52, 0.94],
        [0.54, 0.72],
        [0.74, 0.72],
      ],
      r: 0.04,
      t: 'tail',
      house: 0,
    },
  ],
  mirror: { z: 0.74, y: 1.06, s: 0.95 },
  handles: [
    [-0.1, 0.88],
    [-0.86, 0.9],
  ],
  plateF: 0.56,
  plateR: 0.62,
  wheel: 'light',
};

// ---- Galah Postie: brings the parcel, or a card that says you were out
const po = vanBody({
  L: [1.62, -2.2],
  W: 0.88,
  wb: 2.5,
  r: 0.31,
  tw: 0.18,
  waist: 1.08,
  rh: 1.92,
  cowl: 1.36,
  rf: 0.94,
  sill: 0.28,
  hood: [0.84, 1.0],
  taper: 0.78,
  seatY: 0.6,
  windows: [
    {
      p: [
        [1.14, 1.18],
        [0.88, 1.64],
        [0.36, 1.66],
        [0.36, 1.18],
      ],
      r: 0.07,
    },
  ],
});
const postie = {
  ...po,
  lines: [
    {
      v: 'side',
      p: [
        [1.02, 1.06],
        [1.04, 0.66],
        [0.28, 0.66],
        [0.28, 1.06],
      ],
      r: 0.05,
    },
    line(
      'side',
      [
        [1.3, 0.86],
        [-2.16, 0.86],
      ],
      0.16,
      SAUCE,
      { k: 'gloss' },
    ),
    line(
      'side',
      [
        [1.3, 0.74],
        [-2.16, 0.74],
      ],
      0.03,
      '#f3c931',
      { k: 'gloss' },
    ),
  ],
  panels: [
    // an envelope
    { v: 'hside', p: rect(-1.7, -0.5, 1.24, 1.64), r: 0.03, c: '#fbfaf4', off: 0.012 },
    { v: 'front', p: rect(-0.36, 0.36, 0.56, 0.66), one: 1, r: 0.03, bars: { n: 2, c: GRAY, w: 0.012 } },
    { v: 'rear', p: rect(-0.6, 0.6, 0.5, 1.02), one: 1, r: 0.04, paint: 1, off: 0.008, lip: 0.01 },
  ],
  lampsV: [
    {
      v: 'front',
      p: rect(0.44, 0.68, 0.54, 0.7),
      r: 0.03,
      e: [
        { p: rect(0.46, 0.6, 0.555, 0.685), t: 'head' },
        { p: rect(0.615, 0.67, 0.555, 0.685), t: 'amber', c: '#ffb14a' },
      ],
    },
    { v: 'rear', p: rect(0.68, 0.81, 0.56, 0.94), r: 0.02, t: 'tail', house: 0 },
  ],
  bumper: [
    { w: 0.7, y: 0.38, h: 0.12, out: 0.05, c: DARK, k: 'trim' },
    { v: 'rear', w: 0.78, y: 0.38, h: 0.12, out: 0.05, c: DARK, k: 'trim' },
  ],
  mirror: { z: 0.94, y: 1.2, black: 1, s: 1 },
  handles: [[0.38, 0.96]],
  plateR: 0.6,
  wheel: 'coach',
};
postie.lines.push(
  line(
    'hside',
    [
      [-0.52, 1.62],
      [-1.1, 1.4],
      [-1.68, 1.62],
    ],
    0.03,
    SAUCE,
    { off: 0.02 },
  ),
);

// ---- a campervan that has been sold from one traveler to the next since 1983
const cp = vanBody({
  L: [1.9, -2.5],
  W: 0.95,
  wb: 2.7,
  r: 0.33,
  tw: 0.2,
  waist: 1.14,
  rh: 2.14,
  cowl: 1.66,
  rf: 1.3,
  sill: 0.32,
  hood: [0.92, 1.06],
  taper: 0.8,
  seatY: 0.7,
  windows: [
    {
      p: [
        [1.44, 1.24],
        [1.2, 1.8],
        [0.66, 1.82],
        [0.66, 1.24],
      ],
      r: 0.08,
    },
    { p: rect(-0.7, 0.4, 1.28, 1.78), r: 0.08 },
    { p: rect(-2.1, -1.0, 1.28, 1.78), r: 0.08 },
  ],
});
const daisy = (z, y, k, c) => [
  ...Array.from({ length: 6 }, (_, i) => ({
    v: 'side',
    p: dot(z + Math.cos(i * 1.047) * k, y + Math.sin(i * 1.047) * k, k * 0.52, 10),
    r: 0,
    c,
    off: 0.01,
  })),
  { v: 'side', p: dot(z, y, k * 0.5, 10), r: 0, c: '#f3c931', off: 0.014 },
];
const camper = {
  ...cp,
  house: { ...cp.house, roofMat: CREAM },
  lines: [
    {
      v: 'side',
      p: [
        [1.32, 1.12],
        [1.34, 0.72],
        [0.58, 0.72],
        [0.58, 1.12],
      ],
      r: 0.05,
    },
    line(
      'side',
      [
        [1.6, 1.06],
        [-2.46, 1.06],
      ],
      0.09,
      CREAM,
    ),
  ],
  panels: [
    ...daisy(0.1, 0.74, 0.12, '#e78fa8'),
    ...daisy(-0.56, 0.88, 0.08, '#fbfaf4'),
    ...daisy(-0.44, 0.56, 0.07, '#8fd0c0'),
    ...daisy(-2.1, 0.82, 0.1, '#fbfaf4'),
    { v: 'front', p: rect(-0.44, 0.44, 0.62, 0.74), one: 1, r: 0.03, bars: { n: 2, c: GRAY, w: 0.012 } },
  ],
  rounds: [
    lampPair(0.58, 0.7, 0.09, { sink: 0.02 }),
    amber(0.58, 0.54, 0.034),
    tailPair(0.76, 0.72, 0.045),
    tailPair(0.76, 0.6, 0.034, { t: 'amber', c: '#ff9a2a' }),
  ],
  // the roof opens. It does not close
  boxes: [{ s: [1.36, 0.16, 2.2], t: [0, 2.2, -0.6], c: '#e6d6b0', k: 'cloth', b: 0.05, one: 1 }],
  boards: [
    { x: 0.36, z: -0.6, l: 2.3, c: '#8fd0c0', c2: '#e8702a', y: 2.36 },
    { x: -0.3, z: -0.7, l: 2.1, c: '#f3c931', c2: '#2f6fae', y: 2.36 },
  ],
  bumper: [
    { w: 0.78, y: 0.42, h: 0.1, out: 0.05, c: CREAM, k: 'trim' },
    { v: 'rear', w: 0.84, y: 0.42, h: 0.1, out: 0.05, c: CREAM, k: 'trim' },
  ],
  mirror: { z: 1.26, y: 1.26, black: 1, s: 1 },
  handles: [[0.68, 1.0]],
  plateR: 0.6,
  wheel: 'coach',
};

// ---- the coach: once around the island, with a stop at every Big Thing
const coach = {
  step: 2.6,
  wb: 5.4,
  r: 0.48,
  tw: 0.28,
  track: 2.02,
  zF: 4.6,
  zR: -5.0,
  cap: [0.16, 0.08],
  tuck: 0.97,
  bulge: 0.55,
  shoulder: [0.99, 0.97, 0.8],
  lip: 0.016,
  gap: 0.09,
  plan: [
    [-5.0, 1.12],
    [-4.6, 1.2],
    [3.8, 1.2],
    [4.4, 1.12],
    [4.6, 0.98],
  ],
  deck: [
    [-5.0, 1.56],
    [4.1, 1.56],
    [4.45, 1.46],
    [4.6, 1.3],
  ],
  belt: [
    [-5.0, 1.5],
    [4.0, 1.5],
    [4.45, 1.36],
    [4.6, 1.18],
  ],
  sill: [
    [-5.0, 0.52],
    [-4.0, 0.42],
    [3.8, 0.42],
    [4.6, 0.5],
  ],
  house: {
    z0: 4.46,
    z1: -4.92,
    roof: [
      [-4.92, 3.02],
      [-4.6, 3.18],
      [3.4, 3.2],
      [3.9, 3.08],
      [4.46, 1.5],
    ],
    base: [
      [-4.92, 1.14],
      [3.8, 1.16],
      [4.46, 0.96],
    ],
    top: [
      [-4.92, 1.04],
      [3.7, 1.04],
      [4.46, 0.92],
    ],
    edge: 0.18,
    crown: 0.05,
    roofMat: CREAM,
    back: 0,
    ws: { z0: 4.42, z1: 3.94, w0: 0.88, w1: 0.9, r: 0.1 },
    windows: Array.from({ length: 6 }, (_, i) => ({ p: rect(-4.6 + i * 1.34, -3.36 + i * 1.34, 1.76, 2.74), r: 0.07 })),
  },
  cabin: { z0: 1.8, z1: 4.1, w: 1.0, sx: -0.6, sz: 3.0, sy: 1.02, floor: 0.9, dash: 3.8, dashY: 1.56, col: '#4a5a66' },
  lines: [
    line(
      'side',
      [
        [4.2, 1.28],
        [-4.9, 1.28],
      ],
      0.09,
      '#f3c931',
      { k: 'gloss' },
    ),
    line(
      'side',
      [
        [4.2, 1.16],
        [-4.9, 1.16],
      ],
      0.09,
      '#e8822a',
      { k: 'gloss' },
    ),
    line(
      'side',
      [
        [4.2, 1.04],
        [-4.9, 1.04],
      ],
      0.09,
      SAUCE,
      { k: 'gloss' },
    ),
    line(
      'side',
      [
        [3.6, 0.8],
        [-4.8, 0.8],
      ],
      0.016,
      BLK,
    ),
  ],
  panels: [
    { v: 'front', p: rect(-0.5, 0.5, 0.74, 0.92), one: 1, r: 0.04, bars: { n: 3, c: GRAY, w: 0.014 } },
    { v: 'side', p: rect(3.0, 3.7, 0.6, 1.5), one: 1, r: 0.04, c: '#26303a', k: 'gloss', off: 0.012 },
  ],
  lampsV: [
    {
      v: 'front',
      p: rect(0.58, 0.9, 0.72, 0.92),
      r: 0.04,
      e: [
        { o: dot(0.68, 0.82, 0.065), t: 'head' },
        { o: dot(0.82, 0.82, 0.05), t: 'head' },
      ],
    },
    { v: 'rear', p: rect(0.86, 1.02, 0.7, 1.2), r: 0.03, t: 'tail', house: 0 },
  ],
  boxes: [{ s: [1.7, 0.3, 1.8], t: [0, 3.3, -1.6], c: '#dfe3e2', k: 'trim', b: 0.06, one: 1 }],
  bumper: [
    { w: 0.96, y: 0.52, h: 0.2, out: 0.06, t: 0.09, c: DARK, k: 'trim' },
    { v: 'rear', w: 1.04, y: 0.54, h: 0.2, out: 0.05, t: 0.09, c: DARK, k: 'trim' },
  ],
  mirror: { z: 3.96, y: 2.0, s: 1.8, black: 1 },
  plateR: 0.86,
  wheel: 'coach',
};

// ---- the hauler: the front end of a road train
const hauler = {
  step: 2,
  wb: 3.8,
  r: 0.5,
  tw: 0.3,
  track: 2.0,
  zF: 2.7,
  zR: -3.0,
  cap: [0.08, 0.02],
  tuck: 0.98,
  bulge: 0.55,
  shoulder: [0.99, 0.95, 0.76],
  lip: 0.016,
  gap: 0.1,
  hard: 38,
  plan: [
    [-3.0, 0.7],
    [-1.0, 0.86],
    [-0.7, 1.1],
    [0.6, 1.1],
    [1.4, 1.0],
    [2.7, 0.9],
  ],
  deck: [
    [-3.0, 1.0],
    [-0.96, 1.02],
    [-0.9, 1.66],
    [0.5, 1.68],
    [1.4, 1.64],
    [2.4, 1.56],
    [2.7, 1.42],
  ],
  belt: [
    [-3.0, 0.96],
    [-0.96, 0.98],
    [-0.9, 1.58],
    [0.5, 1.6],
    [1.4, 1.54],
    [2.4, 1.42],
    [2.7, 1.26],
  ],
  sill: [
    [-3.0, 0.7],
    [-1.4, 0.56],
    [1.0, 0.46],
    [2.7, 0.5],
  ],
  nose: [
    [0.4, 0],
    [1.4, 0],
  ],
  house: {
    z0: 0.6,
    z1: -0.84,
    roof: [
      [-0.84, 3.16],
      [-0.6, 3.3],
      [-0.24, 3.24],
      [0.1, 2.76],
      [0.24, 2.6],
      [0.6, 1.69],
    ],
    base: [
      [-0.84, 1.02],
      [0.6, 0.98],
    ],
    top: [
      [-0.84, 0.94],
      [0.6, 0.9],
    ],
    edge: 0.12,
    back: 0,
    ws: { z0: 0.56, z1: 0.3, w0: 0.88, w1: 0.82 },
    windows: [
      {
        p: [
          [0.38, 1.8],
          [0.2, 2.44],
          [-0.5, 2.46],
          [-0.5, 1.8],
        ],
        r: 0.06,
      },
    ],
  },
  cabin: { z0: -0.8, z1: 0.48, w: 0.92, sx: -0.48, sz: -0.3, sy: 1.14, floor: 0.8, dash: 0.24, dashY: 1.68, col: '#4a4038' },
  lines: [
    {
      v: 'side',
      p: [
        [0.54, 1.56],
        [0.56, 0.62],
        [-0.66, 0.62],
        [-0.66, 1.6],
      ],
      r: 0.05,
    },
    line(
      'side',
      [
        [2.5, 1.2],
        [-0.86, 1.36],
      ],
      0.09,
      CREAM,
    ),
    {
      v: 'top',
      p: [
        [0.76, 0.7],
        [0.76, 2.5],
      ],
    },
  ],
  panels: [
    {
      v: 'front',
      p: rect(-0.6, 0.6, 0.78, 1.28),
      one: 1,
      r: 0.04,
      frame: 0.03,
      bars: { n: 12, dir: 'v', c: CHROME, k: 'chrome', w: 0.022 },
    },
  ],
  lampsV: [{ v: 'front', p: rect(0.66, 0.86, 0.8, 0.98), r: 0.03, e: [{ o: dot(0.76, 0.89, 0.066), t: 'head' }] }],
  bars: [...bullbar(2.86, 1.06, 0.4, 1.36, '#e6e8ea', 'chrome', { r: 0.055 })],
  cyls: [
    { r: 0.09, h: 2.2, t: [1.04, 2.3, -0.98], c: CHROME, k: 0.1, m: 1 },
    { r: 0.34, h: 1.2, t: [0.86, 0.72, -0.3], ax: 'z', c: '#c9ccd0', k: 0.2, m: 1 },
    { r: 0.44, h: 0.1, t: [0, 1.1, -1.9], c: '#2a2c30', k: 0.5, m: 0.6, one: 1, n: 24 },
  ],
  boxes: [{ s: [1.7, 0.03, 0.34], t: [0, 2.68, 0.38], r: [0.2, 0, 0], c: '#17181a', one: 1, b: 0.01 }],
  spares: [],
  lightBar: [{ x: 0.7, n: 5, y: 3.34, z: -0.2 }],
  mirror: { z: 0.3, y: 2.0, s: 1.7, black: 1 },
  mudflaps: 1,
  plateR: null,
  wheel: 'coach',
};

// ---- things on a hook. zF is where the drawbar starts; the wheels stand under the middle
const trailer = (o) => ({
  step: 2.6,
  tw: 0.26,
  track: 2.0,
  cap: [0.02, 0.02],
  tuck: 0.99,
  bulge: 0.5,
  shoulder: [0.995, 0.99, 0.95],
  lip: 0.01,
  gap: 0.08,
  hard: 30,
  plateR: null,
  ...o,
});
/** A stock crate, two decks, bars on all sides, and an opinion from every deck. */
const crate = trailer({
  wb: 5.6,
  r: 0.48,
  zF: 5.2,
  zR: -5.2,
  plan: [
    [-5.2, 1.14],
    [5.2, 1.14],
  ],
  deck: [
    [-5.2, 1.3],
    [5.2, 1.3],
  ],
  belt: [
    [-5.2, 1.28],
    [5.2, 1.28],
  ],
  sill: [
    [-5.2, 0.98],
    [5.2, 0.98],
  ],
  open: { none: 1 },
  tail3: [
    { s: [2.26, 0.06, 10.36], t: [0, 2.24, 0], c: '#8a7a5a' },
    { s: [2.3, 0.08, 10.4], t: [0, 3.36, 0], c: '#9aa0a2', k: 0.4, m: 0.6 },
    ...[1.5, 1.72, 1.94, 2.4, 2.62, 2.84, 3.06].flatMap((y) =>
      [1.13, -1.13].map((x) => ({ s: [0.03, 0.1, 10.36], t: [x, y, 0], c: '#aeb4b6', k: 0.4, m: 0.6 })),
    ),
    ...Array.from({ length: 9 }, (_, i) =>
      [1.14, -1.14].map((x) => ({ s: [0.06, 2.1, 0.08], t: [x, 2.34, -5.16 + i * 1.29], c: '#c9ced0', k: 0.4, m: 0.6 })),
    ).flat(),
    ...[1.5, 1.72, 1.94, 2.4, 2.62, 2.84, 3.06].flatMap((y) =>
      [5.18, -5.18].map((z) => ({ s: [2.26, 0.1, 0.03], t: [0, y, z], c: '#aeb4b6', k: 0.4, m: 0.6 })),
    ),
    // the passengers
    ...Array.from({ length: 13 }, (_, i) => ({
      s: [0.5, 0.62, 0.9],
      t: [(i % 3) * 0.62 - 0.62, i % 2 ? 1.72 : 2.66, -4.5 + i * 0.74],
      c: ['#6b3f22', '#e9dcc0', '#3a2620', '#a8653a'][i % 4],
      k: 0.95,
      b: 0.14,
    })),
    { s: [0.3, 0.14, 1.2], t: [0, 1.0, 5.7], c: '#2a2c30' },
    { s: [0.9, 0.4, 1.2], t: [0, 0.8, 0], c: '#2a2c30' },
  ],
  lampsV: [{ v: 'rear', p: rect(0.7, 1.04, 1.06, 1.2), r: 0.02, t: 'tail', house: 0 }],
  mudflaps: 1,
  wheel: 'coach',
});
/** A tanker full of brown sauce. */
const sauce = trailer({
  wb: 5.6,
  r: 0.48,
  zF: 5.0,
  zR: -5.0,
  plan: [
    [-5.0, 0.9],
    [5.0, 0.9],
  ],
  deck: [
    [-5.0, 1.2],
    [5.0, 1.2],
  ],
  belt: [
    [-5.0, 1.18],
    [5.0, 1.18],
  ],
  sill: [
    [-5.0, 0.98],
    [5.0, 0.98],
  ],
  open: { none: 1 },
  cyls: [
    { r: 1.08, h: 9.6, t: [0, 2.24, 0], ax: 'z', c: '#e6e8ea', k: 0.16, m: 0.95, one: 1, n: 30 },
    ...[-4.8, -2.4, 0, 2.4, 4.8].map((z) => ({
      r: 1.1,
      h: 0.1,
      t: [0, 2.24, z],
      ax: 'z',
      c: SAUCE,
      k: 0.3,
      m: 0,
      one: 1,
      n: 30,
    })),
    ...[-3, 0, 3].map((z) => ({ r: 0.28, h: 0.2, t: [0, 3.36, z], c: '#8d9196', k: 0.3, m: 0.9, one: 1 })),
  ],
  tail3: [
    { s: [0.7, 0.03, 9.0], t: [0, 3.34, 0], c: '#8d9196', m: 0.6 },
    { s: [0.3, 0.14, 1.2], t: [0, 1.0, 5.5], c: '#2a2c30' },
    { s: [2.0, 0.3, 0.1], t: [0, 0.8, -5.0], c: '#f3f4f1' },
  ],
  lampsV: [{ v: 'rear', p: rect(0.54, 0.84, 1.02, 1.14), r: 0.02, t: 'tail', house: 0 }],
  mudflaps: 1,
  wheel: 'coach',
});
/** A caravan with a striped side and two people's whole retirement in it. */
const cv = vanBody({
  L: [2.5, -2.5],
  W: 1.08,
  wb: 1.0,
  r: 0.32,
  tw: 0.2,
  waist: 1.2,
  rh: 2.5,
  cowl: 2.4,
  rf: 2.0,
  sill: 0.42,
  hood: [1.0, 1.14],
  taper: 0.95,
  track: 1.94,
  windows: [
    { p: rect(0.5, 1.7, 1.42, 2.02), r: 0.08 },
    { p: rect(-2.0, -1.0, 1.42, 2.02), r: 0.08 },
  ],
});
const caravan = {
  ...cv,
  wb: 0.72,
  cabin: undefined,
  house: { ...cv.house, ws: { z0: 2.32, z1: 2.04, w0: 0.7, w1: 0.72, r: 0.08 }, back: 1, wiper: 0 },
  lines: [
    line(
      'side',
      [
        [2.3, 0.94],
        [-2.46, 0.94],
      ],
      0.09,
      '#e8822a',
      { k: 'gloss' },
    ),
    line(
      'side',
      [
        [2.3, 0.82],
        [-2.46, 0.82],
      ],
      0.05,
      '#8a5a34',
      { k: 'gloss' },
    ),
    line(
      'side',
      [
        [0.4, 1.18],
        [0.4, 0.5],
        [-0.24, 0.5],
        [-0.24, 1.18],
      ],
      0.014,
      BLK,
      { one: 1 },
    ),
  ],
  panels: [{ v: 'hside', p: rect(-0.24, 0.4, 1.24, 2.1), one: 1, r: 0.04, paint: 1, off: 0.012, lip: 0.012 }],
  boxes: [
    { s: [0.1, 0.08, 1.3], t: [0, 0.5, 3.0], c: DARK, one: 1 },
    { s: [0.62, 0.42, 0.4], t: [0, 0.76, 2.86], c: '#dfe3e2', b: 0.03, one: 1 },
    { s: [0.5, 0.16, 0.6], t: [0, 2.56, -0.5], c: '#dfe3e2', b: 0.05, one: 1 },
    { s: [0.12, 0.09, 4.0], t: [1.05, 2.3, -0.1], c: '#8a5a34', one: 1, b: 0.04 },
  ],
  cyls: [{ r: 0.15, h: 0.5, t: [0.18, 0.78, 3.24], c: '#c9ccd0', k: 0.4, m: 0.4 }],
  lampsV: [{ v: 'rear', p: rect(0.8, 0.98, 0.6, 0.84), r: 0.02, t: 'tail', house: 0 }],
  mirror: undefined,
  plateR: 0.6,
  wheel: 'steelie',
};
/** A tinny on a trailer: the weekend, already loaded. */
const tinny = trailer({
  wb: 0.02,
  r: 0.28,
  tw: 0.16,
  track: 1.6,
  zF: 1.9,
  zR: -1.9,
  plan: [
    [-1.9, 0.5],
    [1.9, 0.12],
  ],
  deck: [
    [-1.9, 0.5],
    [1.9, 0.5],
  ],
  belt: [
    [-1.9, 0.49],
    [1.9, 0.49],
  ],
  sill: [
    [-1.9, 0.42],
    [1.9, 0.42],
  ],
  open: { none: 1 },
  boxes: [
    { s: [0.08, 0.08, 1.4], t: [0, 0.46, 2.4], c: '#c9ccd0', k: 'metal', one: 1 },
    { s: [1.3, 0.06, 0.24], t: [0, 0.86, -0.5], c: '#8a5a33', one: 1 },
    { s: [1.1, 0.06, 0.24], t: [0, 0.86, 0.5], c: '#8a5a33', one: 1 },
    { s: [0.24, 0.46, 0.26], t: [0, 0.84, -2.0], c: '#26282c', k: 'gloss', b: 0.05, one: 1 },
  ],
  bars: [
    {
      p: [
        [0.72, 0.92, -1.9],
        [0.76, 0.96, 0],
        [0.54, 1.02, 1.2],
        [0, 1.12, 2.04],
      ],
      r: 0.03,
      c: '#dfe3e2',
      k: 'metal',
      n: 20,
    },
    ...[0.8, 0.68, 0.58].map((y, i) => ({
      p: [
        [0.68 - i * 0.12, y, -1.9],
        [0.7 - i * 0.12, y, 0],
        [0.48 - i * 0.12, y + 0.06, 1.1],
        [0, y + 0.18, 1.94],
      ],
      r: 0.075,
      c: '#b9c0c4',
      k: 'metal',
      n: 18,
    })),
  ],
  lampsV: [{ v: 'rear', p: rect(0.3, 0.46, 0.43, 0.49), r: 0.01, t: 'tail', house: 0 }],
  wheel: 'steelie',
});

void GUM;
void CHROME;
void strip;
export const wheels = {
  light: { type: 'spoke', n: 7, rim: 0.74, wide: 0.33, col: '#c9ccd0', metal: 0.6, rough: 0.3, w0: 0.055, w1: 0.1 },
  coach: { type: 'steel', rim: 0.64, wide: 0.28, col: '#dfe3e2', metal: 0.5, rough: 0.35, cap: '#c9ccd0', disc: 0 },
};
export default { nap, postie, camper, coach, hauler, crate, sauce, caravan, tinny };
