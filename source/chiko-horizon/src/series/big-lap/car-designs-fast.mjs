// Blueprint sheets, part two: the fast ones that still have to be taxed.
import {
  threeBox,
  pickup,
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
  line,
  chance,
  look,
} from './car-shapes.mjs';

const CREAM = '#f7f2e4',
  SAUCE = '#c8352b',
  GRAY = '#8d9196',
  GOLD = '#e0a03c';

// ---- Larrikin Hoon: leaves a signature on every road, and has painted one on itself so that nobody has to ask
const hn = threeBox({
  L: [2.42, -2.42],
  W: 0.95,
  wb: 2.84,
  r: 0.335,
  tw: 0.26,
  hood: [0.72, 0.86, 0.92],
  tail: [0.99, 0.88],
  cowl: 0.7,
  back: -1.6,
  roof: [0.16, -0.64, 1.32, 0.03, 0.05],
  posts: [],
  win: { f: 0.12, b: 0.34, top: 0.1, r: 0.05 },
  glass: 1.025,
  taper: [0.88, 0.86],
  waist: 0.96,
  sill: 0.2,
  trunk: 0.7,
  seat: [-0.3, 0.27],
  hard: 40,
  edge: 0.1,
  roofW: 0.62,
  crease: 0.016,
  fast: 1,
  trim: '#1f1f22',
  flare: [0.01, 0.03],
  rearFull: 0.62,
  frontFull: 0.36,
  kick: [0.08, 0.12],
});
const treads = [];
for (let i = 0; i < 24; i++) {
  // the tread of a tire, printed along the side: it climbs, wobbles and disappears over the rear wing
  const t = i / 23,
    z = 0.86 - t * 2.95,
    y = 0.44 + 0.09 * Math.sin(t * 4.2) + Math.max(0, t - 0.45) * 0.62;
  for (const k of [0, 1])
    treads.push({
      v: 'side',
      p: [
        [z, y + k * 0.075],
        [z - 0.07, y + 0.012 + k * 0.075],
        [z - 0.095, y + 0.066 + k * 0.075],
        [z - 0.025, y + 0.054 + k * 0.075],
      ],
      r: 0,
      c: BLK,
      off: 0.005,
    });
}
const hoon = {
  ...hn,
  nose: [
    [0.2, -0.1],
    [0.45, 0.02],
    [0.72, -0.06],
  ],
  tail: [
    [0.2, 0.14],
    [0.55, 0],
    [0.88, 0.06],
  ],
  lines: [
    ...seams(hn, [[0.52, -0.62]], 0.28),
    ...lids(hn, [0.76, 2.24], 0.7, [-1.66, -2.28]),
    line(
      'side',
      [
        [2.2, 0.8],
        [-2.3, 0.84],
      ],
      0.014,
      BLK,
    ),
  ],
  panels: [
    ...treads.filter((q) => ![1.42, -1.42].some((a) => Math.hypot(q.p[0][0] - a, q.p[2][1] - 0.335) < 0.46)),
    {
      v: 'top',
      p: [
        [0.42, 0.8],
        [0.36, 1.9],
        [0.2, 2.1],
        [-0.2, 2.1],
        [-0.36, 1.9],
        [-0.42, 0.8],
      ],
      one: 1,
      r: 0.05,
      c: '#17181a',
      k: 'satin',
    },
    { v: 'front', p: rect(-0.78, 0.78, 0.5, 0.68), one: 1, r: 0.05, frame: 0.012, bars: { n: 4, c: GRAY, w: 0.01 } },
    { v: 'rear', p: rect(-0.8, 0.8, 0.56, 0.76), one: 1, r: 0.03, c: '#17181a' },
  ],
  rounds: [lampPair(0.64, 0.59, 0.082, { sink: 0.02 }), lampPair(0.45, 0.59, 0.07, { sink: 0.02 })],
  lampsV: [0.68, 0.5, 0.32].map((x) => ({
    v: 'rear',
    p: rect(x - 0.075, x + 0.075, 0.59, 0.73),
    r: 0.02,
    t: 'tail',
    house: 0,
    c: '#ff2a1a',
  })),
  // the engine looks out through a hole in the hood
  boxes: [
    { s: [0.4, 0.12, 0.6], t: [0, 0.94, 1.3], paint: 1, b: 0.04, one: 1 },
    { s: [0.34, 0.07, 0.04], t: [0, 0.945, 1.6], c: BLK, one: 1 },
    ...[0, 1, 2, 3, 4].map((i) => ({
      s: [0.92 - i * 0.03, 0.018, 0.15],
      t: [0, 1.285 - i * 0.055, -0.76 - i * 0.17],
      r: [0.1, 0, 0],
      c: '#17181a',
      k: 'satin',
      one: 1,
      b: 0.006,
    })),
  ],
  bumper: [
    { w: 0.82, y: 0.38, h: 0.07, out: 0.04 },
    { v: 'rear', w: 0.82, y: 0.4, h: 0.07, out: 0.04 },
  ],
  wing: { w: 0.78, c: 0.22, y: 1.06, z: -2.24, sx: 0.62, a: 0.06, c2: 1 },
  splitter: { w: 0.66, y: 0.17, out: 0.05 },
  mirror: { z: 0.4, y: 0.98, s: 0.86 },
  handles: [[-0.46, 0.84]],
  oldTrim: 1,
  exhaust: [
    { x: 0.5, y: 0.24, r: 0.036 },
    { x: 0.4, y: 0.24, r: 0.036 },
  ],
  plateR: 0.47,
  wheel: 'five',
};

// ---- Drongo Piston Broke: every panel has a story, and the tape holds the book together
const pb = threeBox({
  L: [2.16, -2.26],
  W: 0.88,
  wb: 2.64,
  r: 0.32,
  tw: 0.22,
  hood: [0.7, 0.85, 0.92],
  tail: [0.97, 0.92],
  cowl: 0.96,
  back: -2.16,
  roof: [0.44, -1.76, 1.45, 0.03, 0.03],
  posts: [-0.26, -1.08],
  win: { f: 0.1, b: 0.14, top: 0.11, r: 0.035 },
  glass: 0.98,
  taper: [0.82, 0.9],
  sill: 0.24,
  flare: [0.025, 0.025],
  trunk: 0.7,
  seat: [-0.02, 0.36],
  hard: 38,
  edge: 0.08,
  roofW: 0.64,
  trim: '#2f3f5a',
  rearFull: 0.6,
  frontFull: 0.36,
});
const tape = (v, a, b, w = 0.075, o = {}) => line(v, [a, b], w, '#c3c8cb', { off: 0.014, k: 'satin', one: 1, ...o });
const pistonbroke = {
  ...pb,
  lines: [
    ...seams(
      pb,
      [
        [0.82, -0.26],
        [-0.32, -1.02],
      ],
      0.3,
    ),
    ...lids(pb, [1.0, 2.0], 0.62),
    tape('side', [1.02, 0.72], [0.74, 0.46]),
    tape('side', [1.02, 0.46], [0.74, 0.72]),
    tape('side', [-0.3, 0.6], [-0.92, 0.74], 0.07, { one: -1 }),
    tape('side', [-0.42, 0.78], [-0.72, 0.5], 0.07, { one: -1 }),
    tape('rear', [-0.7, 0.74], [-0.2, 0.86]),
    tape('front', [0.44, 0.69], [0.66, 0.53], 0.06),
    tape('front', [0.44, 0.53], [0.66, 0.69], 0.06),
  ],
  panels: [
    // one door from a yellow car, one hood that never saw the paint shop
    {
      v: 'side',
      p: [
        [0.78, 0.86],
        [0.8, 0.6],
        [0.76, 0.34],
        [-0.2, 0.34],
        [-0.26, 0.6],
        [-0.22, 0.88],
      ],
      one: 1,
      r: 0.03,
      c: '#e2b23a',
      k: 'gloss',
      off: 0.004,
    },
    {
      v: 'top',
      p: [
        [0.6, 1.02],
        [0.54, 1.96],
        [-0.54, 1.96],
        [-0.6, 1.02],
      ],
      one: 1,
      r: 0.04,
      c: '#9da3a5',
      k: 'satin',
      off: 0.004,
    },
    { v: 'front', p: rect(-0.36, 0.36, 0.55, 0.68), one: 1, r: 0.03, bars: { n: 2, c: GRAY, w: 0.014 } },
    { v: 'front', p: rect(-0.5, 0.5, 0.3, 0.42), one: 1, r: 0.03, bars: { n: 3, c: DARK } },
  ],
  lampsV: [
    {
      v: 'front',
      p: quadLamp(0.42, 0.74, 0.53, 0.69, -0.02, 0.01),
      r: 0.03,
      e: [
        { p: quadLamp(0.45, 0.65, 0.55, 0.67, -0.02, 0.01), t: 'head' },
        { p: quadLamp(0.67, 0.725, 0.55, 0.675, 0, 0.01), t: 'amber', c: '#ffb14a', r: 0.01 },
      ],
    },
    {
      v: 'rear',
      p: rect(0.62, 0.8, 0.56, 0.86),
      r: 0.02,
      t: 'tail',
      e: [
        { p: rect(0.635, 0.785, 0.7, 0.845), t: 'tail', c: '#ff2a1a' },
        { p: rect(0.635, 0.785, 0.575, 0.68), t: 'amber', c: '#ffb14a' },
      ],
    },
  ],
  rounds: [0.17, 0.43].map((x) => ({ x, y: 0.7, r: 0.09, t: 'head', at: [x, 0.7, 2.36], pod: 0.07, sink: 0 })),
  bars: [
    {
      p: [
        [0.6, 0.5, 2.2],
        [0.56, 0.6, 2.28],
        [0, 0.6, 2.3],
      ],
      r: 0.018,
      c: DARK,
      n: 8,
    },
  ],
  boxes: [
    { s: [0.5, 0.09, 0.34], t: [0, 0.94, 1.34], c: '#9da3a5', k: 'satin', b: 0.03, one: 1 },
    { s: [0.42, 0.05, 0.03], t: [0, 0.945, 1.52], c: BLK, one: 1 },
    { s: [0.36, 0.08, 0.3], t: [0, 1.49, 0.1], c: DARK, b: 0.03, one: 1 },
  ],
  duck: { w: 0.6, z: -2.12, h: 0.02, o: 0.02 },
  bumper: [{ v: 'rear', w: 0.8, y: 0.42, h: 0.12, out: 0.05, c: DARK, k: 'trim' }],
  mudflaps: 1,
  mirror: { z: 0.66, y: 1.0, s: 0.95, black: 1 },
  handles: [
    [-0.12, 0.84],
    [-0.88, 0.84],
  ],
  exhaust: [{ x: 0.5, y: 0.26, r: 0.05, one: 1 }],
  plateR: 0.62,
  wheel: 'gravel',
};

// ---- Dinkum Big Smoko: the tea break as a performance figure
const bs = pickup({
  L: [2.44, -2.66],
  W: 0.97,
  wb: 3.02,
  r: 0.345,
  tw: 0.27,
  hood: [0.68, 0.87, 0.95],
  rail: 1.0,
  cowl: 1.04,
  back: -0.6,
  roof: [0.4, -0.36, 1.41],
  bed: [-0.76, -2.58, 0.05],
  sill: 0.18,
  trim: '#1f2024',
  taper: [0.8, 0.92],
  roofW: 0.66,
  houseW: 0.82,
  edge: 0.1,
  hard: 42,
  flare: [0.02, 0.03],
  tuck: 0.92,
});
const wisp = (pts, w, c, off) => line('side', pts, w, c, { r: 0.5, off, k: 'gloss' });
const bigsmoko = {
  ...bs,
  nose: [
    [0.18, -0.02],
    [0.4, 0.04],
    [0.68, -0.1],
  ],
  lines: [
    ...seams(bs, [[0.86, -0.42]], 0.28),
    ...lids(bs, [1.12, 2.24], 0.74),
    // steam from a very large mug
    wisp(
      [
        [-0.5, 0.42],
        [-1.0, 0.66],
        [-1.7, 0.86],
        [-2.6, 0.84],
      ],
      0.09,
      '#d9dcdf',
      0.006,
    ),
    wisp(
      [
        [-0.4, 0.36],
        [-1.0, 0.54],
        [-1.9, 0.72],
        [-2.6, 0.7],
      ],
      0.06,
      '#aeb4b8',
      0.008,
    ),
    wisp(
      [
        [0.3, 0.32],
        [-0.7, 0.36],
        [-1.9, 0.56],
        [-2.6, 0.55],
      ],
      0.04,
      '#e8702a',
      0.01,
    ),
    line(
      'rear',
      [
        [-0.7, 0.9],
        [0.7, 0.9],
      ],
      0.02,
      '#e8702a',
      { one: 1, k: 'gloss' },
    ),
  ],
  panels: [
    {
      v: 'front',
      p: [
        [0.66, 0.56],
        [-0.66, 0.56],
        [-0.56, 0.42],
        [0.56, 0.42],
      ],
      one: 1,
      r: 0.03,
      bars: { n: 3, c: '#4a4d52', w: 0.012 },
    },
    {
      v: 'front',
      p: [
        [0.72, 0.36],
        [-0.72, 0.36],
        [-0.6, 0.2],
        [0.6, 0.2],
      ],
      one: 1,
      r: 0.04,
      bars: { n: 2, c: DARK },
    },
    {
      v: 'top',
      p: [
        [0.4, 1.6],
        [0.16, 1.68],
        [0.18, 1.86],
        [0.38, 1.8],
      ],
      r: 0.03,
      bars: { n: 2, c: DARK },
    },
  ],
  lampsV: [
    {
      v: 'front',
      p: [
        [0.84, 0.66],
        [0.52, 0.6],
        [0.5, 0.53],
        [0.83, 0.56],
      ],
      r: 0.02,
      e: [
        { o: dot(0.61, 0.58, 0.032), t: 'head' },
        { o: dot(0.72, 0.6, 0.034), t: 'head' },
        led(
          [
            [0.54, 0.545],
            [0.81, 0.572],
          ],
          'drl',
          0.012,
        ),
      ],
    },
    {
      v: 'rear',
      p: rect(0.78, 0.92, 0.62, 0.94),
      r: 0.02,
      t: 'tail',
      e: [
        { p: rect(0.79, 0.91, 0.74, 0.93), t: 'tail', c: '#ff2a1a', r: 0.01 },
        { p: rect(0.79, 0.91, 0.635, 0.72), t: 'amber', c: '#ffb14a', r: 0.01 },
      ],
    },
  ],
  // sails that run from the roof to the tray, a hard lid, a lip
  plates: [
    {
      p: [
        [-0.56, 1.37],
        [-0.8, 1.27],
        [-1.62, 1.02],
        [-0.62, 1.0],
      ],
      r: 0.03,
      x: 0.72,
      w: 0.05,
      paint: 1,
    },
  ],
  boxes: [
    { s: [1.56, 0.045, 1.86], t: [0, 1.0, -1.66], c: '#1b1c1f', k: 'satin', b: 0.02, one: 1 },
    ...[-1.2, -1.66, -2.12].map((z) => ({ s: [1.5, 0.012, 0.03], t: [0, 1.028, z], c: '#33363a', one: 1 })),
  ],
  duck: { w: 0.8, z: -2.56, h: 0.07, o: 0.05 },
  splitter: { w: 0.74, y: 0.13, out: 0.06 },
  skirt: { h: 0.07, out: 0.03 },
  diffuser: { n: 4, w: 0.34, y: 0.17, h: 0.14 },
  mirror: { z: 0.72, y: 1.02, s: 0.95 },
  handles: [[-0.3, 0.86]],
  exhaust: [
    { x: 0.52, y: 0.25, r: 0.05 },
    { x: 0.39, y: 0.25, r: 0.05 },
  ],
  plateR: 0.5,
  wheel: 'steam',
};

// ---- Galah Gravel Rash: a small hatch with big elbows and no skin on any of them
const gr = threeBox({
  L: [2.04, -1.88],
  W: 0.92,
  wb: 2.58,
  r: 0.325,
  tw: 0.24,
  hood: [0.64, 0.82, 0.9],
  tail: [1.0, 0.95],
  cowl: 0.9,
  back: -1.7,
  roof: [0.4, -1.04, 1.42, 0.03, 0.05],
  posts: [-0.36, -1.02],
  win: { f: 0.1, b: 0.16, top: 0.1, r: 0.04 },
  glass: 0.98,
  taper: [0.8, 0.88],
  flare: [0.05, 0.06],
  sill: 0.23,
  trunk: 0.7,
  seat: [-0.04, 0.34],
  hard: 40,
  edge: 0.09,
  roofW: 0.62,
  trim: '#1f2024',
  rearFull: 0.62,
  frontFull: 0.36,
});
const G1 = chance(77),
  rash = [];
for (let i = 0; i < 78; i++) {
  // stone chips: thick at the bottom, thin toward the door handles
  const z = G1(-1.72, 1.86),
    y = 0.28 + G1() ** 1.7 * 0.36,
    r0 = G1(0.008, 0.024);
  if ([1.29, -1.29].some((a) => Math.hypot(z - a, y - 0.325) < 0.44)) continue;
  rash.push({
    v: 'side',
    p: dot(z, y, r0, 6).map(([a, b], k) => [a + (k % 2) * r0 * 0.5, b]),
    r: 0,
    c: ['#d8564a', '#b5352b', '#8d9196', '#e8897e'][i % 4],
    off: 0.005,
  });
}
const gravelrash = {
  ...gr,
  lipW: 0.05,
  lip: 0.02,
  lipCol: BLK,
  lines: [
    ...seams(gr, [[0.76, -0.36]], 0.3),
    ...lids(gr, [0.96, 1.86], 0.64),
    line(
      'side',
      [
        [0.86, 0.755],
        [0.4, 0.78],
        [-1.8, 0.86],
      ],
      0.07,
      SAUCE,
      { r: 0.5 },
    ),
    line(
      'side',
      [
        [0.86, 0.69],
        [0.4, 0.71],
        [-1.8, 0.79],
      ],
      0.02,
      '#f3c931',
      { r: 0.5 },
    ),
  ],
  panels: [
    ...rash,
    {
      v: 'front',
      p: [
        [0.5, 0.42],
        [-0.5, 0.42],
        [-0.44, 0.22],
        [0.44, 0.22],
      ],
      one: 1,
      r: 0.03,
      bars: { n: 4, c: '#4a4d52', w: 0.01 },
    },
    { v: 'front', p: dot(0.62, 0.33, 0.07, 18), r: 0, c: '#1b1c1e' },
    { v: 'top', p: rect(0.14, 0.42, 1.3, 1.5), r: 0.03, bars: { n: 4, c: DARK } },
    {
      v: 'side',
      p: [
        [0.86, 0.66],
        [0.72, 0.68],
        [0.7, 0.5],
        [0.84, 0.48],
      ],
      r: 0.02,
      bars: { n: 3, c: GRAY, w: 0.01 },
    },
  ],
  lampsV: [
    {
      v: 'front',
      p: quadLamp(0.42, 0.78, 0.5, 0.63, -0.03, 0.02),
      r: 0.03,
      e: [
        { o: dot(0.52, 0.565, 0.048), t: 'head' },
        { o: dot(0.65, 0.58, 0.044), t: 'head' },
      ],
    },
    {
      v: 'rear',
      p: [
        [0.8, 0.9],
        [0.56, 0.88],
        [0.56, 0.74],
        [0.8, 0.72],
      ],
      r: 0.03,
      t: 'tail',
      e: [
        { o: dot(0.64, 0.81, 0.055), t: 'tail', c: '#ff2a1a' },
        { o: dot(0.75, 0.81, 0.036), t: 'amber', c: '#ffb14a' },
      ],
    },
  ],
  rounds: [{ x: 0.62, y: 0.33, r: 0.06, t: 'head', sink: -0.01 }],
  boxes: [
    { s: [0.4, 0.09, 0.3], t: [0, 0.93, 1.2], paint: 1, b: 0.03, one: 1 },
    { s: [0.34, 0.05, 0.03], t: [0, 0.935, 1.36], c: BLK, one: 1 },
    { s: [0.32, 0.07, 0.26], t: [0, 1.46, 0.04], paint: 1, b: 0.025, one: 1 },
  ],
  wing: { w: 0.66, c: 0.27, y: 1.45, z: -1.44, sx: 0.5, a: 0.08, paint: 1 },
  splitter: { w: 0.66, y: 0.16, out: 0.05 },
  mudflaps: 1,
  mirror: { z: 0.62, y: 1.0, s: 0.94, black: 1 },
  handles: [[-0.22, 0.86]],
  exhaust: [{ x: 0.5, y: 0.25, r: 0.05, one: 1 }],
  plateR: 0.6,
  wheel: 'gravel',
};

// ---- Dinkum Fair Go: half and half, exactly, with a coin on the hood for hard decisions
const fg = threeBox({
  L: [2.36, -2.42],
  W: 0.94,
  wb: 2.82,
  r: 0.33,
  tw: 0.24,
  hood: [0.62, 0.84, 0.92],
  tail: [1.0, 0.93],
  cowl: 0.98,
  back: -1.62,
  roof: [0.34, -0.86, 1.41, 0.03, 0.05],
  posts: [-0.3],
  win: { f: 0.1, b: 0.24, top: 0.1, r: 0.06 },
  glass: 1.035,
  taper: [0.72, 0.76],
  shoulder: [0.96, 0.85, 0.56],
  sill: 0.18,
  trunk: 0.6,
  seat: [-0.02, 0.33],
  rearSeat: 1,
  hard: 48,
  edge: 0.12,
  roofW: 0.62,
  trim: '#6f747a',
  tuck: 0.9,
  rearFull: 0.64,
  frontFull: 0.36,
  flare: [0.012, 0.02],
});
const halfLine = [
    [2.3, 0.5],
    [1.0, 0.56],
    [-0.6, 0.6],
    [-2.36, 0.62],
  ],
  half = [];
for (let i = 0; i < 26; i++) {
  // the lower half, in strips that stop at the wheels
  const a = 2.24 - i * 0.176,
    b = a - 0.18,
    m = (a + b) / 2;
  const over = (z) => {
    const q = [1.41, -1.41].reduce((k, c) => Math.min(k, Math.abs(z - c)), 9);
    return q < 0.4 ? 0.33 + Math.sqrt(0.4 * 0.4 - q * q) + 0.006 : 0;
  };
  const lo = (z) => Math.max(look(fg.sill, z) + 0.02, over(z)),
    hi = (z) => look(halfLine.slice().reverse(), z);
  if (hi(m) - lo(m) > 0.03)
    half.push({
      v: 'side',
      p: [
        [a, hi(a)],
        [b, hi(b)],
        [b, Math.min(lo(b), hi(b) - 0.01)],
        [a, Math.min(lo(a), hi(a) - 0.01)],
      ],
      r: 0,
      c: '#b9bec2',
      k: 'gloss',
      off: 0.004,
      step: 0.05,
    });
}
const fairgo = {
  ...fg,
  lines: [
    ...seams(
      fg,
      [
        [0.84, -0.3],
        [-0.36, -1.12],
      ],
      0.28,
    ),
    ...lids(fg, [1.02, 2.14], 0.64, [-1.7, -2.26]),
    line('side', halfLine, 0.018, GOLD, { k: 'metal' }),
  ],
  panels: [
    ...half,
    { v: 'top', p: dot(0, 1.7, 0.19, 34), one: 1, r: 0, c: '#b0713a', k: 'metal', off: 0.01, lip: 0.008 },
    { v: 'top', p: dot(0, 1.7, 0.15, 30), one: 1, r: 0, c: '#c98a4a', k: 'metal', off: 0.014 },
    // three toes in the middle of the coin
    ...[-0.5, 0, 0.5].map((a) => ({
      v: 'top',
      p: [
        [Math.sin(a) * 0.02 - 0.014, 1.66],
        [Math.sin(a) * 0.12, 1.67 + Math.cos(a) * 0.11],
        [Math.sin(a) * 0.02 + 0.014, 1.66],
      ],
      one: 1,
      r: 0,
      c: '#5a3318',
      off: 0.02,
    })),
    {
      v: 'front',
      p: [
        [0.34, 0.5],
        [-0.34, 0.5],
        [-0.3, 0.42],
        [0.3, 0.42],
      ],
      one: 1,
      r: 0.03,
      bars: { n: 1, c: CHROME, k: 'chrome', w: 0.014 },
    },
    {
      v: 'front',
      p: [
        [0.6, 0.32],
        [-0.6, 0.32],
        [-0.5, 0.2],
        [0.5, 0.2],
      ],
      one: 1,
      r: 0.04,
      bars: { n: 2, c: DARK },
    },
  ],
  lampsV: [
    {
      v: 'front',
      p: [
        [0.72, 0.55],
        [0.42, 0.52],
        [0.42, 0.42],
        [0.71, 0.45],
      ],
      r: 0.04,
      e: [
        {
          p: [
            [0.6, 0.53],
            [0.45, 0.51],
            [0.45, 0.435],
            [0.6, 0.45],
          ],
          t: 'head',
          r: 0.03,
        },
        {
          p: [
            [0.7, 0.54],
            [0.63, 0.533],
            [0.63, 0.455],
            [0.7, 0.465],
          ],
          t: 'amber',
          c: '#ffb14a',
          r: 0.02,
        },
      ],
    },
    {
      v: 'rear',
      p: [
        [0.72, 0.8],
        [0.3, 0.78],
        [0.3, 0.64],
        [0.72, 0.64],
      ],
      r: 0.04,
      t: 'tail',
      e: [
        {
          p: [
            [0.7, 0.785],
            [0.48, 0.775],
            [0.48, 0.655],
            [0.7, 0.655],
          ],
          t: 'tail',
          c: '#ff2a1a',
          r: 0.03,
        },
        { p: rect(0.32, 0.46, 0.655, 0.77), t: 'amber', c: '#ffb14a', r: 0.02 },
      ],
    },
  ],
  rounds: [{ x: 0.58, y: 0.27, r: 0.05, t: 'head', sink: 0 }],
  duck: { w: 0.62, z: -2.3, h: 0.08, o: 0.08 },
  skirt: { h: 0.07, out: 0.025, c: '#b9bec2' },
  splitter: { w: 0.62, y: 0.14, out: 0.04 },
  mirror: { z: 0.68, y: 1.0, s: 0.92 },
  handles: [
    [-0.16, 0.86],
    [-0.98, 0.87],
  ],
  exhaust: [{ x: 0.5, y: 0.23, r: 0.042 }],
  plateR: 0.5,
  wheel: 'coin',
};

// ---- Larrikin Shazza: lashes, hips, a spotted scarf and an opinion
const sh = threeBox({
  L: [2.22, -2.1],
  W: 0.94,
  wb: 2.5,
  r: 0.325,
  tw: 0.29,
  hood: [0.54, 0.72, 0.84],
  tail: [0.98, 0.92],
  cowl: 0.6,
  back: -1.66,
  roof: [0.04, -0.7, 1.22, 0.02, 0.04],
  posts: [],
  win: { f: 0.12, b: 0.36, top: 0.09, r: 0.05 },
  glass: 1.01,
  taper: [0.8, 0.88],
  flare: [0.075, 0.095],
  sill: 0.18,
  trunk: 0.7,
  seat: [-0.36, 0.2],
  hard: 40,
  edge: 0.09,
  roofW: 0.58,
  fast: 1,
  trim: '#d9b26a',
  rearFull: 0.6,
  frontFull: 0.34,
  crease: 0.01,
});
const G2 = chance(41),
  spots = [];
for (let i = 0; i < 30; i++) {
  const z = 0.72 - (i % 15) * 0.108 + G2(-0.03, 0.03),
    y = 0.5 + (i > 14 ? 0.12 : 0) + G2(-0.02, 0.03),
    q = G2(0.024, 0.036);
  if (z < -0.8) continue;
  spots.push(
    { v: 'side', p: dot(z, y, q, 7).map(([a, b], k) => [a + (k % 3) * 0.008, b]), r: 0, c: '#2a1c18', off: 0.012 },
    { v: 'side', p: dot(z + 0.003, y, q * 0.52, 6), r: 0, c: '#b0702c', off: 0.016 },
  );
}
const shazza = {
  ...sh,
  lipW: 0.03,
  lip: 0.02,
  lipCol: '#17181a',
  lines: [
    ...seams(sh, [[0.48, -0.7]], 0.27),
    ...lids(sh, [0.66, 2.04], 0.62, [-1.72, -2.0]),
    line(
      'side',
      [
        [1.96, 0.42],
        [-1.98, 0.42],
      ],
      0.016,
      GOLD,
      { k: 'metal' },
    ),
    line(
      'side',
      [
        [1.96, 0.7],
        [-1.98, 0.74],
      ],
      0.016,
      GOLD,
      { k: 'metal' },
    ),
  ],
  panels: [
    {
      v: 'side',
      p: [
        [0.84, 0.685],
        [-0.86, 0.71],
        [-0.86, 0.44],
        [0.84, 0.44],
      ],
      r: 0.04,
      c: '#e2b56a',
      k: 'satin',
      off: 0.006,
    },
    ...spots,
    {
      v: 'front',
      p: [
        [0.6, 0.36],
        [-0.6, 0.36],
        [-0.5, 0.2],
        [0.5, 0.2],
      ],
      one: 1,
      r: 0.05,
      bars: { n: 3, c: DARK },
    },
    // lipstick
    {
      v: 'front',
      p: [
        [0.3, 0.47],
        [0.08, 0.485],
        [0, 0.475],
        [-0.08, 0.485],
        [-0.3, 0.47],
        [-0.1, 0.43],
        [0.1, 0.43],
      ],
      one: 1,
      r: 0.012,
      c: '#e0244a',
      k: 'gloss',
      off: 0.012,
    },
    { v: 'rear', p: rect(-0.72, 0.72, 0.62, 0.8), one: 1, r: 0.03, c: '#17181a' },
  ],
  popups: [{ x: 0.52, z: 1.9, w: 0.32, h: 0.17, d: 0.28, n: 2 }],
  // lashes, curled
  bars: [0.4, 0.46, 0.52, 0.58, 0.64].map((x, i) => ({
    p: [
      [x, 0.78, 1.93],
      [x + (i - 2) * 0.012, 0.83, 1.99],
      [x + (i - 2) * 0.03, 0.9, 2.0],
    ],
    r: 0.009,
    c: '#17181a',
    n: 8,
  })),
  lampsV: [{ v: 'rear', p: rect(0.34, 0.7, 0.65, 0.77), r: 0.03, t: 'tail', house: 0, c: '#ff2a1a' }],
  wing: { w: 0.8, c: 0.34, y: 1.16, z: -1.94, sx: 0.6, a: 0.12, paint: 1 },
  splitter: { w: 0.7, y: 0.13, out: 0.06 },
  skirt: { h: 0.08, out: 0.05 },
  mirror: { z: 0.3, y: 0.94, s: 0.86, black: 1 },
  handles: [[-0.54, 0.79]],
  exhaust: [{ x: 0.36, y: 0.24, r: 0.05 }],
  plateR: 0.48,
  wheel: 'bling',
};

// ---- Dinkum Thousand: a touring car with the mountain painted on its side, all of it, including the way down
const th = threeBox({
  L: [2.42, -2.42],
  W: 0.97,
  wb: 2.82,
  r: 0.34,
  tw: 0.3,
  hood: [0.56, 0.78, 0.88],
  tail: [0.98, 0.92],
  cowl: 0.92,
  back: -1.56,
  roof: [0.28, -0.86, 1.34, 0.03, 0.05],
  posts: [-0.36],
  win: { f: 0.1, b: 0.24, top: 0.1, r: 0.05 },
  glass: 1.02,
  taper: [0.78, 0.8],
  sill: 0.1,
  flare: [0.045, 0.055],
  trunk: 0.6,
  seat: [-0.16, 0.22],
  hard: 44,
  edge: 0.11,
  roofW: 0.6,
  trim: '#1f2024',
  rearFull: 0.62,
  frontFull: 0.36,
  tuck: 0.94,
});
const ridge = [
  [0.86, 0.4],
  [0.5, 0.56],
  [0.26, 0.5],
  [-0.1, 0.8],
  [-0.3, 0.7],
  [-0.52, 0.76],
  [-0.88, 0.42],
];
const digits = {
  1: [
    [0.04, 0],
    [0.04, 1],
  ],
  0: [
    [0, 0],
    [0, 1],
    [0.5, 1],
    [0.5, 0],
    [0, 0],
  ],
};
const number = (v, z, y, h, one, dir = 1) => {
  // a tall white field with black figures
  const out = [],
    w = h * 0.42;
  [1, 0, 0, 0].forEach((n, i) =>
    out.push(
      line(
        v,
        digits[n].map(([a, b]) => [z - dir * (i * w * 1.35 - w * 2.2 + a * w * 1.6), y + (b - 0.5) * h]),
        h * 0.16,
        BLK,
        { one, off: 0.02 },
      ),
    ),
  );
  return out;
};
const thousand = {
  ...th,
  lines: [
    ...seams(
      th,
      [
        [0.76, -0.34],
        [-0.4, -1.06],
      ],
      0.2,
    ),
    ...lids(th, [0.96, 2.12], 0.66, [-1.64, -2.3]),
    line('side', ridge, 0.024, CREAM, { off: 0.012, k: 'gloss' }),
    ...number('side', 0.02, 0.33, 0.17, 1),
    ...number('side', 0.02, 0.33, 0.17, -1, -1),
    line(
      'top',
      [
        [0.28, 0.96],
        [0.24, 2.1],
      ],
      0.09,
      CREAM,
    ),
    line(
      'htop',
      [
        [0.28, 0.26],
        [0.27, -0.86],
      ],
      0.09,
      CREAM,
    ),
  ],
  panels: [
    { v: 'side', p: [...ridge, [-0.88, 0.2], [0.86, 0.2]], r: 0, c: '#e2a13a', k: 'gloss', off: 0.006, step: 0.06 },
    { v: 'side', p: rect(-0.42, 0.42, 0.215, 0.445), r: 0.02, c: '#fbfaf4', k: 'gloss', off: 0.014 },
    {
      v: 'front',
      p: [
        [0.62, 0.42],
        [-0.62, 0.42],
        [-0.56, 0.18],
        [0.56, 0.18],
      ],
      one: 1,
      r: 0.04,
      bars: { n: 5, c: DARK },
    },
    { v: 'top', p: rect(0.08, 0.2, 1.5, 1.76), r: 0.02, bars: { n: 3, c: DARK } },
    {
      v: 'hside',
      p: [
        [0.42, 1.0],
        [0.2, 1.16],
        [-0.26, 1.18],
        [-0.26, 1.0],
      ],
      r: 0.03,
      c: '#2a2c30',
      k: 'cloth',
      one: -1,
      off: 0.014,
      bars: { n: 4, c: '#17181a', w: 0.016 },
    },
  ],
  lampsV: [
    {
      v: 'front',
      p: [
        [0.78, 0.56],
        [0.44, 0.5],
        [0.44, 0.43],
        [0.77, 0.47],
      ],
      r: 0.02,
      e: [
        { o: dot(0.54, 0.482, 0.034), t: 'head' },
        { o: dot(0.66, 0.503, 0.036), t: 'head' },
      ],
    },
    { v: 'rear', p: rect(0.42, 0.78, 0.68, 0.8), r: 0.03, t: 'tail', house: 0, c: '#ff2a1a' },
  ],
  rounds: [{ x: 0.26, y: 0.3, r: 0.07, t: 'head', sink: 0.0 }],
  wing: { w: 0.88, c: 0.36, y: 1.3, z: -2.3, sx: 0.56, a: 0.14 },
  splitter: { w: 0.86, y: 0.07, out: 0.14, t: 0.03 },
  skirt: { h: 0.09, out: 0.05 },
  diffuser: { n: 7, w: 0.6, y: 0.12, h: 0.2 },
  bars: [
    {
      p: [
        [0.4, 0.26, 2.5],
        [0.4, 0.3, 2.62],
        [0.4, 0.24, 2.6],
      ],
      r: 0.014,
      c: '#e0244a',
      k: 'cloth',
      one: 1,
      n: 8,
    },
    {
      p: [
        [-0.99, 0.17, -0.5],
        [-1.06, 0.17, -0.62],
        [-1.09, 0.17, -0.72],
      ],
      r: 0.05,
      c: '#8d9196',
      k: 'metal',
      one: 1,
      n: 6,
    },
    {
      p: [
        [0.3, 1.36, -0.2],
        [0.3, 1.62, -0.26],
      ],
      r: 0.006,
      c: BLK,
      one: 1,
      n: 3,
    },
  ],
  mirror: { z: 0.62, y: 0.96, s: 0.84, black: 1 },
  plate: 0,
  wheel: 'slick',
};

// ---- Numbat Silent Treatment: the mouth is zipped shut. The stripes are on the side you see when it has left
const st = threeBox({
  L: [2.32, -2.36],
  W: 0.95,
  wb: 2.9,
  r: 0.345,
  tw: 0.25,
  hood: [0.6, 0.8, 0.92],
  tail: [1.02, 0.96],
  cowl: 1.2,
  back: -1.94,
  roof: [0.3, -0.6, 1.43, 0.03, 0.02],
  posts: [-0.3],
  win: { f: 0.12, b: 0.4, top: 0.1, r: 0.07 },
  glass: 1.06,
  taper: [0.7, 0.72],
  sill: 0.18,
  trunk: 0.9,
  seat: [0.1, 0.33],
  rearSeat: 1,
  hard: 50,
  edge: 0.12,
  roofW: 0.6,
  fast: 1,
  trim: '#e6ddca',
  shoulder: [0.95, 0.82, 0.54],
  tuck: 0.9,
  rearFull: 0.66,
  frontFull: 0.4,
  flare: [0.012, 0.016],
});
const zip = [];
for (let i = 0; i < 25; i++) {
  const x = -0.6 + i * 0.05;
  zip.push({
    v: 'front',
    p: rect(x - 0.012, x + 0.012, 0.415 + (i % 2) * 0.018, 0.455 + (i % 2) * 0.018),
    one: 1,
    r: 0,
    c: '#dfe3e6',
    k: 'metal',
    off: 0.014,
  });
}
const bandsOf = [-0.95, -1.12, -1.9, -2.02, -2.14];
const silent = {
  ...st,
  house: { ...st.house, roofMat: '#1c1f24' },
  nose: [
    [0.18, -0.04],
    [0.4, 0.05],
    [0.6, -0.12],
  ],
  lines: [
    ...seams(
      st,
      [
        [0.96, -0.3],
        [-0.36, -1.12],
      ],
      0.27,
    ),
    {
      v: 'top',
      p: [
        [0.6, 1.3],
        [0.44, 2.06],
        [0, 2.12],
      ],
      r: 0.1,
    },
    ...bandsOf.map((z, i) =>
      line(
        'side',
        [
          [z + 0.02, 0.92 + (i > 1 ? 0.03 : 0)],
          [z - 0.05, 0.68],
          [z + 0.03, 0.42],
        ],
        0.05 - i * 0.003,
        CREAM,
        { r: 0.2 },
      ),
    ),
    line(
      'side',
      [
        [1.9, 0.62],
        [0.9, 0.66],
        [-0.8, 0.64],
      ],
      0.028,
      '#3a2620',
      { r: 0.4 },
    ),
  ],
  panels: [
    { v: 'front', p: rect(-0.63, 0.63, 0.405, 0.48), one: 1, r: 0.02, c: '#17181a' },
    ...zip,
    { v: 'rear', p: rect(-0.5, 0.5, 0.3, 0.42), one: 1, r: 0.03 },
  ],
  boxes: [
    { s: [0.05, 0.075, 0.02], t: [0.62, 0.43, 2.27], c: '#dfe3e6', k: 'metal', one: 1, b: 0.01 },
    { s: [0.03, 0.09, 0.012], t: [0.62, 0.36, 2.285], c: '#dfe3e6', k: 'metal', one: 1, b: 0.004 },
  ],
  lampsV: [
    {
      v: 'front',
      p: [
        [0.7, 0.62],
        [0.44, 0.575],
        [0.44, 0.54],
        [0.7, 0.57],
      ],
      r: 0.012,
      e: [
        led(
          [
            [0.46, 0.562],
            [0.69, 0.6],
          ],
          'drl',
          0.014,
        ),
        { o: dot(0.52, 0.556, 0.012), t: 'head' },
        { o: dot(0.6, 0.575, 0.014), t: 'head' },
      ],
    },
    {
      v: 'rear',
      p: rect(-0.68, 0.68, 0.76, 0.8),
      one: 1,
      r: 0.012,
      t: 'tail',
      e: [
        led(
          [
            [0.66, 0.78],
            [-0.66, 0.78],
          ],
          'tail',
          0.02,
          '#ff2a1a',
        ),
      ],
    },
  ],
  duck: { w: 0.6, z: -2.24, h: 0.05, o: 0.06 },
  diffuser: { n: 5, w: 0.4, y: 0.17, h: 0.12 },
  mirror: { z: 0.86, y: 1.0, s: 0.84, black: 1 },
  plateR: 0.54,
  wheel: 'hush',
};

// ---- Larrikin Boomer: ears up, chest out, one kick per customer
const bm = threeBox({
  L: [2.48, -2.46],
  W: 0.98,
  wb: 2.94,
  r: 0.36,
  tw: 0.3,
  hood: [0.7, 0.9, 0.98],
  tail: [1.05, 0.98],
  cowl: 0.94,
  back: -1.64,
  roof: [0.28, -0.92, 1.43, 0.03, 0.05],
  posts: [-0.34],
  win: { f: 0.1, b: 0.22, top: 0.1, r: 0.04 },
  glass: 1.085,
  taper: [0.84, 0.86],
  sill: 0.17,
  flare: [0.035, 0.045],
  trunk: 0.6,
  seat: [-0.06, 0.32],
  rearSeat: 1,
  hard: 36,
  edge: 0.09,
  roofW: 0.62,
  trim: '#3a2620',
  crease: 0.02,
  rearFull: 0.6,
  frontFull: 0.34,
  waist: 0.965,
});
const boomer = {
  ...bm,
  nose: [
    [0.16, -0.04],
    [0.42, 0.05],
    [0.7, -0.08],
  ],
  tail: [
    [0.17, 0.16],
    [0.6, 0],
    [0.98, 0.08],
  ],
  lines: [
    ...seams(
      bm,
      [
        [0.82, -0.34],
        [-0.4, -1.14],
      ],
      0.27,
    ),
    ...lids(bm, [1.0, 2.3], 0.72, [-1.72, -2.3]),
    // three claws, one signature
    ...[0, 0.13, 0.26].map((o) =>
      line(
        'side',
        [
          [-1.92 - o * 0.7, 0.96],
          [-2.1 - o * 0.5, 0.62],
        ],
        0.03,
        BLK,
        { off: 0.007 },
      ),
    ),
    line(
      'side',
      [
        [1.9, 0.44],
        [0.6, 0.4],
        [-0.9, 0.44],
      ],
      0.04,
      BLK,
    ),
  ],
  panels: [
    {
      v: 'front',
      p: [
        [0.7, 0.58],
        [0.3, 0.52],
        [-0.3, 0.52],
        [-0.7, 0.58],
        [-0.62, 0.38],
        [0.62, 0.38],
      ],
      one: 1,
      r: 0.03,
      bars: { n: 4, c: '#4a4d52', w: 0.012 },
    },
    {
      v: 'front',
      p: [
        [0.76, 0.34],
        [-0.76, 0.34],
        [-0.64, 0.18],
        [0.64, 0.18],
      ],
      one: 1,
      r: 0.04,
      bars: { n: 2, c: DARK },
    },
    // the ears: two long vents that lie back along the hood
    ...[1].map(() => ({
      v: 'top',
      p: [
        [0.46, 1.9],
        [0.36, 1.94],
        [0.3, 1.62],
        [0.4, 1.22],
        [0.5, 1.6],
      ],
      r: 0.03,
      c: '#17181a',
      bars: { n: 3, c: '#3a3c40' },
    })),
    {
      v: 'side',
      p: [
        [0.92, 0.72],
        [0.74, 0.74],
        [0.78, 0.5],
        [0.92, 0.48],
      ],
      r: 0.02,
    },
  ],
  lampsV: [
    {
      v: 'front',
      p: [
        [0.86, 0.72],
        [0.46, 0.62],
        [0.5, 0.57],
        [0.85, 0.63],
      ],
      r: 0.012,
      e: [
        { o: dot(0.6, 0.617, 0.024), t: 'head' },
        { o: dot(0.7, 0.638, 0.026), t: 'head' },
        led(
          [
            [0.48, 0.628],
            [0.85, 0.712],
          ],
          'drl',
          0.012,
          '#ffd9a0',
        ),
      ],
    },
    {
      v: 'rear',
      p: [
        [0.84, 0.86],
        [0.4, 0.82],
        [0.44, 0.74],
        [0.84, 0.74],
      ],
      r: 0.015,
      t: 'tail',
      e: [
        {
          p: [
            [0.82, 0.845],
            [0.44, 0.808],
            [0.47, 0.755],
            [0.82, 0.755],
          ],
          t: 'tail',
          c: '#ff2a1a',
          r: 0.01,
        },
      ],
    },
  ],
  // the blower does not fit under anything
  boxes: [
    { s: [0.36, 0.16, 0.56], t: [0, 1.0, 1.42], c: '#c9ccd0', k: 'metal', b: 0.02, one: 1 },
    ...[-0.12, -0.04, 0.04, 0.12].map((x) => ({ s: [0.02, 0.03, 0.5], t: [x, 1.085, 1.42], c: '#8d9196', k: 'metal', one: 1 })),
    { s: [0.4, 0.13, 0.34], t: [0, 1.17, 1.38], c: '#17181a', k: 'gloss', b: 0.03, one: 1 },
    ...[-0.11, 0.11].map((x) => ({ s: [0.17, 0.07, 0.02], t: [x, 1.18, 1.56], c: '#c8352b', one: 1, b: 0.01 })),
  ],
  wing: { w: 0.76, c: 0.26, y: 1.2, z: -2.28, sx: 0.58, a: 0.08, paint: 1 },
  splitter: { w: 0.78, y: 0.11, out: 0.08 },
  skirt: { h: 0.08, out: 0.04 },
  diffuser: { n: 5, w: 0.44, y: 0.16, h: 0.16 },
  mirror: { z: 0.64, y: 1.04, s: 0.95, black: 1 },
  handles: [
    [-0.18, 0.9],
    [-1.02, 0.91],
  ],
  exhaust: [
    { x: 0.6, y: 0.25, r: 0.055 },
    { x: 0.46, y: 0.25, r: 0.055 },
  ],
  plateF: 0.3,
  plateR: 0.52,
  wheel: 'claw',
};

void tailPair;
export const wheels = {
  five: {
    type: 'spoke',
    n: 5,
    rim: 0.7,
    wide: 0.42,
    col: '#d9dcdf',
    metal: 0.85,
    rough: 0.25,
    w0: 0.12,
    w1: 0.13,
    x0: 0.02,
    lipCol: '#eef0f2',
    white: [0.79, 0.81],
    whiteCol: '#c8352b',
  },
  gravel: { type: 'spoke', n: 8, rim: 0.7, wide: 0.34, col: '#fbfaf4', metal: 0, rough: 0.4, w0: 0.07, w1: 0.09 },
  steam: {
    type: 'spoke',
    n: 7,
    rim: 0.78,
    wide: 0.38,
    col: '#33363a',
    metal: 0.6,
    rough: 0.35,
    w0: 0.05,
    w1: 0.12,
    lipCol: '#e8702a',
    cal: '#e8702a',
  },
  coin: { type: 'aero', n: 7, rim: 0.74, wide: 0.35, col: '#c9ccd0', metal: 0.8, rough: 0.3, cap: '#b0713a' },
  bling: {
    type: 'spoke',
    n: 12,
    rim: 0.74,
    wide: 0.42,
    col: '#d9b04a',
    metal: 0.8,
    rough: 0.28,
    w0: 0.03,
    w1: 0.05,
    x0: 0.03,
    lipCol: '#f0d48a',
  },
  slick: {
    type: 'spoke',
    n: 10,
    rim: 0.7,
    wide: 0.42,
    col: '#26282c',
    metal: 0.5,
    rough: 0.4,
    w0: 0.04,
    w1: 0.08,
    slick: 1,
    cap: '#c8352b',
    white: [0.8, 0.86],
    whiteCol: '#f3c931',
  },
  hush: { type: 'aero', n: 6, rim: 0.78, wide: 0.34, col: '#2a2d33', metal: 0.4, rough: 0.35, cap: '#e6ddca' },
  claw: {
    type: 'spoke',
    n: 5,
    rim: 0.78,
    wide: 0.4,
    col: '#1c1d20',
    metal: 0.6,
    rough: 0.3,
    w0: 0.05,
    w1: 0.06,
    twin: 0.13,
    cal: '#c8352b',
  },
};
export default { hoon, pistonbroke, bigsmoko, gravelrash, fairgo, shazza, thousand, silent, boomer };
