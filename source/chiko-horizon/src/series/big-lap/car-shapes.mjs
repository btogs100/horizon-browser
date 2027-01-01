// Small helpers for the car sheets: door seams, lamps and outlines drawn on the body.
/** The seam of a door: front and rear edge, lower edge, height at both ends. */
export const doors = (f, r, lo, hiF, hiR, k = 0.03) => ({
  v: 'side',
  p: [
    [f - k, hiF],
    [f, (lo + hiF) / 2],
    [f - 0.03, lo],
    [r + 0.02, lo],
    [r - k, (lo + hiR) / 2],
    [r + k, hiR],
  ],
  r: 0.05,
});
export const led = (line, t = 'drl', w = 0.016, c) => ({ line, t, w, c });
/** Points of a circle, for round lamps drawn on a curved panel. */
export const dot = (x, y, r, n = 16) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28319) * r, y + Math.sin((i / n) * 6.28319) * r]);
/** The part of a side panel's outline that runs around a wheel arch, from back to front or the other way. */
export const around = (zc, y, R, floor, n = 9) => {
  const a = Math.asin(Math.min(1, Math.max(-1, (floor - y) / R)));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = Math.PI - a + (i / n) * (2 * a - Math.PI);
    return [zc + Math.cos(t) * R, y + Math.sin(t) * R];
  });
};
export const rect = (x0, x1, y0, y1) => [
  [x1, y1],
  [x0, y1],
  [x0, y0],
  [x1, y0],
];
export const CHROME = '#e6e8ea';

// ---- body generators ---------------------------------------------------------------------------------------------
// A car is described by a handful of proportions; the generator turns them into the curves the builder reads.
// Anything it returns can be overridden or added to by the sheet of the car itself.
const mix = (a, b, t) => a + (b - a) * t;
/** Piecewise linear lookup in a [z, y] list sorted by z. */
export const look = (k, z) => {
  if (z <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++)
    if (z <= k[i][0]) return mix(k[i - 1][1], k[i][1], (z - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};
/** Where a roof line crosses height y, searched from the front (1) or from the back (-1). */
const crossAt = (roof, y, dir) => {
  const k = dir > 0 ? roof.slice().reverse() : roof;
  for (let i = 1; i < k.length; i++) {
    const [z0, y0] = k[i - 1],
      [z1, y1] = k[i];
    if ((y0 <= y && y1 >= y) || (y0 >= y && y1 <= y)) return mix(z0, z1, (y - y0) / (y1 - y0 || 1e-6));
  }
  return k[k.length - 1][0];
};
/**
 * Side windows that follow a roof line. `posts` are the z positions of the pillars between them (front to back),
 * `lo` the lower edge, `top` the distance to the roof, `f`/`b` how far the glass stays away from the front and rear pillar.
 */
export const glassline = (roof, { lo, top = 0.1, posts = [], f = 0.1, b = 0.1, r = 0.05, kick = 0, end = null }) => {
  const zf = crossAt(roof, lo + 0.03, 1) - f,
    zb = end ?? crossAt(roof, lo + 0.03, -1) + b,
    hi = Math.max(...roof.map((p) => p[1])) - top;
  const zt = Math.min(zf - 0.02, crossAt(roof, hi + top * 0.55, 1) - f * 0.7),
    zu = Math.max(zb + 0.02, crossAt(roof, hi + top * 0.55, -1) + b * 0.7);
  const up = (z) => Math.min(hi, look(roof, z) - top);
  const e = [zf, ...posts, zb],
    out = [];
  for (let i = 0; i < e.length - 1; i++) {
    const a = i ? e[i] - 0.035 : e[i],
      c = i < e.length - 2 ? e[i + 1] + 0.035 : e[i + 1];
    const p = [];
    if (i === 0) p.push([a, lo], [zt, up(zt)]);
    else p.push([a, lo], [a, up(a)]);
    if (i === e.length - 2) p.push([zu, up(zu)], [c, lo + kick]);
    else p.push([c, up(c)], [c, lo]);
    out.push({ p: p.filter((q, k) => !k || Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) > 0.02), r });
  }
  return out;
};
/**
 * Hood, cabin and tail. Positions are meters from the middle of the wheelbase, heights from the ground.
 * L: [zF, zR]; W half width; hood [nose, middle, cowl]; tail [foot of the rear window, end]; cowl/back: z of the glass feet;
 * roof: [z front edge, z rear edge, height, drop at the front, drop at the back].
 */
export const threeBox = (o) => {
  const {
    L: [zF, zR],
    W,
    hood,
    tail,
    cowl,
    back,
    roof: [rf, rb, rh, df = 0.03, dr = 0.04],
  } = o;
  const tf = o.taper?.[0] ?? 0.72,
    tr = o.taper?.[1] ?? 0.8,
    waist = o.waist ?? 0.985,
    drop = o.drop ?? 0.06,
    sl = o.sill ?? 0.21;
  const deck = [
    [zR, tail[1]],
    [mix(zR, back, 0.3), mix(tail[1], tail[0], 0.55)],
    [back, tail[0]],
    [cowl, hood[2]],
    [mix(cowl, zF, 0.55), hood[1]],
    [mix(cowl, zF, 0.86), mix(hood[1], hood[0], 0.6)],
    [zF, hood[0]],
  ];
  const roof = [
    [back, look(deck, back) + 0.005],
    [mix(back, rb, 0.5), mix(tail[0], rh - dr, o.rearFull ?? 0.62)],
    [rb, rh - dr],
    [mix(rb, rf, 0.45), rh],
    [rf, rh - df],
    [mix(rf, cowl, 0.42), mix(rh - df, hood[2], o.frontFull ?? 0.34)],
    [cowl, hood[2] + 0.005],
  ];
  const wR = o.roofW ?? W * 0.7,
    wB = o.houseW ?? W * 0.87,
    lo = o.glass ?? Math.max(hood[2], tail[0]) + 0.05;
  const h = {
    z0: cowl,
    z1: back,
    roof,
    base: [
      [back, wB * (o.rearIn ?? 0.82)],
      [mix(back, cowl, 0.38), wB * 0.985],
      [mix(back, cowl, 0.8), wB],
      [cowl, wB * 0.88],
    ],
    top: [
      [back, wR * 0.86],
      [rb, wR * 0.97],
      [rf, wR],
      [cowl, wR * 1.02],
    ],
    edge: o.edge ?? 0.08,
    crown: 0.024,
    ws: { z0: cowl - 0.06, z1: rf - 0.05, w0: wB * 0.82, w1: wR * 0.86, r: 0.06 },
    rw: { z0: rb + 0.02, z1: back + 0.08, w0: wR * 0.8, w1: wB * (o.rearIn ?? 0.82) * 0.86, r: 0.07 },
    windows: glassline(roof, { lo, posts: o.posts || [], ...(o.win || {}) }),
  };
  if (o.fast) h.rw = { z0: rb - 0.02, z1: back + 0.1, w0: wR * 0.78, w1: wB * 0.62, r: 0.08 };
  const ax = o.wb / 2;
  return {
    wb: o.wb,
    r: o.r,
    tw: o.tw,
    track: o.track ?? W * 2 - o.tw - 0.08,
    zF,
    zR,
    cap: o.cap ?? [0.11, 0.06],
    tuck: o.tuck ?? 0.93,
    bulge: o.bulge ?? 0.58,
    shoulder: o.shoulder ?? [0.975, 0.9, 0.62],
    lip: o.lip ?? 0.008,
    ...(o.flare ? { flare: o.flare } : {}),
    ...(o.gap ? { gap: o.gap } : {}),
    ...(o.crease ? { crease: o.crease } : {}),
    ...(o.hard ? { hard: o.hard } : {}),
    plan: [
      [zR, W * tr],
      [mix(zR, -ax, 0.35), W * mix(tr, 1, 0.78)],
      [-ax, W * 0.995],
      [0, W * waist],
      [ax, W * 0.99],
      [mix(ax, zF, 0.62), W * mix(tf, 1, 0.68)],
      [zF, W * tf],
    ],
    deck,
    // fenders: [front, rear] heights for low cars, whose wheels stand taller than the hood between them
    belt: o.fender
      ? [
          [zR, tail[1] - drop],
          [-ax - 0.42, mix(tail[1], o.fender[1], 0.72)],
          [-ax, o.fender[1]],
          [-ax + 0.5, mix(look(deck, -ax + 0.5) - drop, o.fender[1], 0.3)],
          [0, look(deck, 0) - drop - 0.02],
          [ax - 0.52, mix(look(deck, ax - 0.52) - drop, o.fender[0], 0.35)],
          [ax, o.fender[0]],
          [ax + 0.4, mix(look(deck, ax + 0.4), o.fender[0], 0.55)],
          [zF, hood[0] - drop - 0.03],
        ]
      : deck.map(([z, y]) => [z, y - drop - (z === zF ? 0.03 : 0)]),
    sill: [
      [zR, sl + (o.kick?.[1] ?? 0.1)],
      [-ax - o.r - 0.1, sl + 0.02],
      [-ax + o.r, sl],
      [ax - o.r, sl],
      [zF, sl + (o.kick?.[0] ?? 0.05)],
    ],
    nose: o.nose ?? [
      [sl, -0.05],
      [mix(sl, hood[0], 0.5), 0],
      [hood[0], -0.05],
    ],
    tail: o.rearLean ?? [
      [sl, 0.05],
      [mix(sl, tail[1], 0.55), 0],
      [tail[1], 0.03],
    ],
    house: h,
    cabin: {
      z0: back + (o.trunk ?? 0.55),
      z1: cowl - 0.12,
      w: wB * 0.86,
      sx: -W * 0.42,
      sz: o.seat?.[0] ?? mix(back, cowl, 0.5) - 0.1,
      sy: o.seat?.[1] ?? rh - 1.07,
      dash: cowl - 0.42,
      dashY: hood[2] - 0.02,
      floor: sl + 0.05,
      col: o.trim ?? '#2f2a28',
      rearSeat: o.rearSeat ?? 0,
    },
    mirror: { z: cowl - 0.34, y: lo - 0.01, s: 0.95 },
    plateR: mix(sl, tail[1], 0.42),
  };
};
/** Seams for one or two doors per side: [front, rear] pairs, height at the belt taken from the sheet. */
export const seams = (o, list, lo = 0.3) => list.map(([a, b]) => doors(a, b, lo, look(o.belt, a) + 0.03, look(o.belt, b) + 0.03));
/** Hood and trunk seams seen from above. */
export const lids = (o, hoodTo, w = 0.6, trunkFrom = null) => [
  {
    v: 'top',
    p: [
      [w, hoodTo[0]],
      [w * 0.94, hoodTo[1] - 0.12],
      [w * 0.7, hoodTo[1]],
      [0, hoodTo[1] + 0.02],
    ],
    r: 0.1,
  },
  ...(trunkFrom
    ? [
        {
          v: 'top',
          p: [
            [w * 0.92, trunkFrom[0]],
            [w * 0.86, trunkFrom[1] + 0.06],
            [0, trunkFrom[1]],
          ],
          r: 0.08,
        },
      ]
    : []),
];
/** A pickup: cab in the middle, open box behind it. bed: [z front, z rear, depth]. */
export const pickup = (o) => {
  const {
    L: [zF, zR],
    W,
    hood,
    rail,
    cowl,
    back,
    roof: [rf, rb, rh],
    bed,
  } = o;
  const s = threeBox({ ...o, tail: [rail, rail], back, roof: [rf, rb, rh, 0.05, 0.02], kick: o.kick ?? [0.08, 0.1] });
  const wB = o.houseW ?? W * 0.9,
    wR = o.roofW ?? W * 0.76;
  const roof = [
    [back, rail + 0.09],
    [back + 0.05, rh - 0.1],
    [rb, rh - 0.01],
    [mix(rb, rf, 0.5), rh],
    [rf, rh - 0.06],
    [cowl, hood[2] + 0.005],
  ];
  const lo = o.glass ?? hood[2] + 0.05;
  return {
    ...s,
    plan: [
      [zR, W * 0.965],
      [zR + 0.1, W * 0.99],
      [0, W],
      [o.wb / 2, W * 0.995],
      [mix(o.wb / 2, zF, 0.7), W * 0.93],
      [zF, W * (o.taper?.[0] ?? 0.8)],
    ],
    deck: [
      [zR, rail],
      [back + 0.02, rail],
      [cowl, hood[2]],
      [mix(cowl, zF, 0.6), hood[1]],
      [mix(cowl, zF, 0.9), mix(hood[1], hood[0], 0.55)],
      [zF, hood[0]],
    ],
    belt: [
      [zR, rail - 0.035],
      [cowl, hood[2] - 0.06],
      [mix(cowl, zF, 0.6), hood[1] - 0.09],
      [zF, hood[0] - 0.08],
    ],
    cap: o.cap ?? [0.07, 0.015],
    shoulder: o.shoulder ?? [0.985, 0.94, 0.7],
    tail: [[0.4, 0]],
    house: {
      ...s.house,
      z1: back,
      roof,
      base: [
        [back, wB * 0.985],
        [mix(back, cowl, 0.75), wB],
        [cowl, wB * 0.91],
      ],
      top: [
        [back, wR],
        [rf, wR],
        [cowl, wR * 1.05],
      ],
      ws: { z0: cowl - 0.06, z1: rf - 0.04, w0: wB * 0.88, w1: wR * 0.88, r: 0.06 },
      rw: undefined,
      windows: glassline(roof, { lo, posts: o.posts || [], end: back + 0.14, top: 0.13, f: 0.12, ...(o.win || {}) }),
    },
    cabin: {
      ...s.cabin,
      z0: back + 0.08,
      w: wB * 0.92,
      sz: o.seat?.[0] ?? mix(back, cowl, 0.42),
      sy: o.seat?.[1] ?? rh - 1.12,
      floor: (o.sill ?? 0.4) + 0.08,
    },
    bed: { z0: bed[1], z1: bed[0], w: W * (o.bedW ?? 0.84), depth: bed[2] },
    plateR: rail - 0.34,
  };
};
/** One tall box: vans and step vans. */
export const vanBody = (o) => {
  const {
      L: [zF, zR],
      W,
      waist,
      rh,
      cowl,
      rf,
    } = o,
    sl = o.sill ?? 0.3;
  const roof = [
    [zR + 0.02, rh - 0.09],
    [zR + 0.16, rh - 0.01],
    [mix(zR, rf, 0.5), rh],
    [rf - 0.2, rh - 0.01],
    [rf, rh - 0.08],
    [mix(rf, cowl, 0.5), mix(rh - 0.08, waist, 0.42)],
    [cowl, waist + 0.005],
  ];
  const wB = W * 0.93,
    wR = o.roofW ?? W * 0.86;
  return {
    step: 1.7,
    wb: o.wb,
    r: o.r,
    tw: o.tw,
    track: o.track ?? W * 2 - o.tw - 0.06,
    zF,
    zR,
    cap: o.cap ?? [0.1, 0.03],
    tuck: 0.95,
    bulge: 0.6,
    shoulder: [0.985, 0.95, 0.7],
    lip: 0.012,
    plan: [
      [zR, W * 0.94],
      [zR + 0.12, W * 0.98],
      [cowl - 0.6, W],
      [mix(cowl, zF, 0.4), W * 0.95],
      [zF, W * (o.taper ?? 0.78)],
    ],
    deck: [
      [zR, waist + 0.02],
      [cowl - 0.2, waist + 0.02],
      [mix(cowl, zF, 0.5), o.hood?.[1] ?? waist - 0.08],
      [zF, o.hood?.[0] ?? waist - 0.26],
    ],
    belt: [
      [zR, waist - 0.02],
      [cowl - 0.2, waist - 0.02],
      [mix(cowl, zF, 0.5), (o.hood?.[1] ?? waist - 0.08) - 0.06],
      [zF, (o.hood?.[0] ?? waist - 0.26) - 0.07],
    ],
    sill: [
      [zR, sl + 0.08],
      [zR + 0.3, sl],
      [zF - 0.4, sl],
      [zF, sl + 0.05],
    ],
    nose: [
      [sl, -0.03],
      [waist * 0.55, 0.02],
      [waist, -0.06],
    ],
    house: {
      z0: cowl,
      z1: zR + 0.02,
      roof,
      base: [
        [zR + 0.02, wB],
        [cowl - 0.5, wB],
        [cowl, wB * 0.86],
      ],
      top: [
        [zR + 0.02, wR],
        [rf, wR * 0.99],
        [cowl, wR * 0.9],
      ],
      edge: 0.1,
      crown: 0.03,
      ws: { z0: cowl - 0.05, z1: rf - 0.02, w0: wB * 0.8, w1: wR * 0.86, r: 0.08 },
      windows: o.windows || glassline(roof, { lo: waist + 0.08, posts: [], end: o.doorEnd ?? cowl - 1.05, top: 0.2, f: 0.16 }),
    },
    cabin: {
      z0: cowl - 1.7,
      z1: cowl - 0.14,
      w: wB * 0.88,
      sx: -W * 0.46,
      sz: cowl - 0.95,
      sy: o.seatY ?? waist - 0.42,
      floor: sl + 0.1,
      dash: cowl - 0.36,
      dashY: waist + 0.02,
      col: '#4a3a2c',
    },
    mirror: { z: cowl - 0.42, y: waist + 0.12, black: 1, s: 1.1 },
    plateR: 0.55,
  };
};
/** Lamp shorthand: [x0, x1, y0, y1] boxes with a slant. */
export const quadLamp = (x0, x1, y0, y1, lean = 0, tip = 0) => [
  [x1, y1 + tip],
  [x0, y1],
  [x0 + lean, y0],
  [x1 + lean * 0.4, y0 + tip],
];
export const DARK = '#24262a',
  BLK = '#101114';
/** Round lamps in the nose. */
export const lampPair = (x, y, r = 0.088, o = {}) => ({ x, y, r, t: 'head', sink: 0.05, ...o });
/** Round lamps in the tail. */
export const tailPair = (x, y, r = 0.05, o = {}) => ({ x, y, r, v: 'rear', t: 'tail', sink: 0, ...o });
export const amber = (x, y, r = 0.034, o = {}) => ({ x, y, r, t: 'amber', c: '#ff9a2a', sink: 0.02, ...o });
/** A raised strip in body color. */
export const rib = (v, x0, x1, y, h = 0.034, o = {}) => ({
  v,
  p: rect(x0, x1, y, y + h),
  r: h * 0.45,
  paint: 1,
  off: 0.012,
  lip: 0.014,
  ...o,
});
/** A straight strip of trim: chrome unless told otherwise. */
export const strip = (v, a, b, w = 0.016, o = {}) => ({ v, p: [a, b], w, c: CHROME, k: 'chrome', ...o });

/** A painted line. */
export const line = (v, p, w = 0.03, c = BLK, o = {}) => ({ v, p, w, c, off: 0.006, ...o });
/** A thin, tall aerial with a bobble on it. dir: which side it stands on, or 0 for both. */
export const aerial = (x, y, z, h = 1.5, lean = 0.1, c = '#e9ece9') => ({
  p: [
    [x, y, z],
    [x, y + h * 0.5, z - lean * 0.3],
    [x, y + h, z - lean],
  ],
  r: 0.008,
  c,
  n: 5,
});
/** Tubes in front of the nose: a hoop over the grille, two wings around the lamps and a beam. */
export const bullbar = (z, w, y0, y1, c = '#c9ccd0', k = 'metal', o = {}) => [
  {
    p: [
      [w * 0.5, y0, z],
      [w * 0.5, y1 - 0.08, z + 0.04],
      [w * 0.42, y1, z + 0.03],
      [0, y1 + 0.02, z + 0.04],
    ],
    r: o.r ?? 0.032,
    c,
    k,
    n: 14,
  },
  {
    p: [
      [w * 0.5, (y0 + y1) / 2 + 0.04, z + 0.02],
      [w * 0.9, (y0 + y1) / 2 + 0.02, z - 0.05],
      [w * 1.0, (y0 + y1) / 2 - 0.05, z - 0.16],
      [w * 0.98, y0 + 0.04, z - 0.2],
    ],
    r: (o.r ?? 0.032) * 0.85,
    c,
    k,
    n: 14,
  },
  {
    p: [
      [w * 0.5, (y0 + y1) / 2, z + 0.03],
      [0, (y0 + y1) / 2, z + 0.05],
    ],
    r: (o.r ?? 0.032) * 0.8,
    c,
    k,
    n: 4,
  },
];
/** Repeatable "random" numbers for freckles, spots and gravel. */
export const chance = (seed) => {
  let a = seed;
  return (lo = 0, hi = 1) => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return lo + (a / 4294967296) * (hi - lo);
  };
};
