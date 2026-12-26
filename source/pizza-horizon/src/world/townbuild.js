// Builds streets of houses, sidewalks and street furniture for one town. Pure JS, runs in the world worker.
import { rng, clamp, lerp, hashString } from '../core/math.js';
import { layoutTown, SIDEWALK, CURB } from './towns.js';

// Surface codes shared with render/townmat.js. 0-15 address painted facade tiles.
export const M = {
  DOOR: 0,
  SHOP: 1,
  DINER: 2,
  SASH: 3,
  TALL: 4,
  WIDE: 5,
  ARCHWIN: 6,
  WALL: 7,
  CHALET: 8,
  DOCK: 9,
  GARAGE: 10,
  GHOST: 11,
  SHINGLE: 12,
  ROOF: 13,
  CORR: 14,
  PLANK: 15,
  FLAT: 16,
  PAVE: 17,
  GLOW: 18,
  FLAGS: 19,
  METAL: 20,
  POOL: 21,
  SIGN: 22,
  LEAF: 23,
  NEON: 24,
};
/** What a wall is made of. Added to the surface code in steps of 32. */
export const WALLS = { stucco: 0, brick: 1, clapboard: 2, log: 3, stone: 4, metal: 5, batten: 6, shingle: 7 };
export const PAL = [
  '#efe6d2', // 0 cream
  '#d9a441', // 1 mustard
  '#c4623a', // 2 rust
  '#9c3527', // 3 barn red
  '#2f6f69', // 4 spruce teal
  '#466f96', // 5 slate blue
  '#8fae9f', // 6 sage
  '#c98f86', // 7 dusty rose
  '#e6cf9a', // 8 straw
  '#6b4a72', // 9 plum
  '#a8643f', // 10 sandstone
  '#7f9455', // 11 meadow
  '#f7f4ec', // 12 white trim
  '#cfc7b6', // 13 concrete
  '#5a4334', // 14 dark wood
  '#26221f', // 15 iron
  '#8a8a86', // 16 galvanized
  '#3a3f45', // 17 charcoal
  '#b98a3e', // 18 oak
  '#2c4f45', // 19 pine green
  '#ddd2b8', // 20 linen
  '#8a4030', // 21 old brick
  '#4f6b45', // 22 leaf
  '#b9b4a8', // 23 pale stone
  '#ffd08a', // 24 lamp
  '#ff9a55', // 25 warm bulb
  '#5fd0e0', // 26 pool
  '#ef6a4c', // 27 poppy
  '#7a5636', // 28 cedar
  '#a9a294', // 29 curb
  '#33454f', // 30 night blue
  '#d8b48a', // 31 adobe
  '#a34d38', // 32 brick
  '#b8674a', // 33 light brick
  '#74382c', // 34 dark brick
  '#9b7a54', // 35 honey log
  '#ff5a5f', // 36 neon red
  '#4fe3c1', // 37 neon mint
  '#ffc94a', // 38 neon amber
  '#6f665c', // 39 weathered wood
];
/** The look of each kind of town: which building styles stand near the middle and at the edge, and in which colors. */
const KINDS = {
  prairie: {
    core: [
      ['falsefront', 5],
      ['brick', 4],
      ['stoneblock', 1],
    ],
    edge: [
      ['cottage', 8],
      ['barnhouse', 2],
    ],
    tints: { clapboard: [0, 8, 6, 7, 5, 1, 3, 12, 20], brick: [32, 21, 33], stone: [23, 13] },
    roofs: [17, 34, 39, 19],
    trees: ['cottonwood', 'cottonwood', 'oakbrush'],
    street: 'pennants',
  },
  city: {
    core: [
      ['brick', 6],
      ['warehouse', 4],
      ['stoneblock', 1],
    ],
    edge: [
      ['brick', 5],
      ['warehouse', 6],
      ['falsefront', 1],
    ],
    tints: { clapboard: [0, 5, 6, 20], brick: [32, 21, 33, 34, 32, 10, 0], stone: [23, 13, 20] },
    roofs: [17, 13, 16],
    trees: ['cottonwood', 'aspen'],
    street: 'bulbs',
  },
  canyon: {
    core: [
      ['stoneblock', 4],
      ['falsefront', 3],
      ['motel', 3],
    ],
    edge: [
      ['motel', 3],
      ['stuccohouse', 5],
      ['barnhouse', 1],
    ],
    tints: { clapboard: [31, 8, 10, 4, 0], brick: [33, 10], stone: [10, 31, 33], stucco: [31, 10, 0, 8, 2, 20] },
    roofs: [21, 39, 16, 2],
    trees: ['juniper', 'juniper', 'yucca', 'cottonwood'],
    street: 'bulbs',
  },
  mining: {
    core: [
      ['falsefront', 7],
      ['brick', 2],
      ['victorian', 3],
    ],
    edge: [
      ['victorian', 6],
      ['falsefront', 2],
      ['cabin', 1],
    ],
    tints: { clapboard: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 0, 27], brick: [21, 34, 32], stone: [23] },
    roofs: [16, 39, 21, 17],
    trees: ['aspen', 'spruce', 'aspen'],
    street: 'bulbs',
  },
  ski: {
    core: [
      ['chalet', 9],
      ['stoneblock', 1],
    ],
    edge: [
      ['chalet', 8],
      ['cabin', 2],
    ],
    tints: { clapboard: [28, 14, 18], brick: [21], stone: [23, 13], batten: [28, 14, 18, 39] },
    roofs: [17, 39, 14, 19],
    trees: ['spruce', 'aspen', 'spruce'],
    street: 'bulbs',
  },
  hamlet: {
    core: [
      ['cabin', 6],
      ['falsefront', 2],
    ],
    edge: [
      ['cabin', 8],
      ['cottage', 2],
    ],
    tints: { clapboard: [0, 3, 19, 8], brick: [21], stone: [23], log: [35, 28, 18] },
    roofs: [19, 21, 16, 39],
    trees: ['aspen', 'aspen', 'spruce'],
    street: null,
  },
};
const MOD = 3.2,
  FH = 3.5;

class Buf {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.q = [];
    this.i = [];
    this.c = 0;
  }
  v(x, y, z, nx, ny, nz, u, v, a, b, c, d) {
    this.p.push(x, y, z);
    this.n.push(nx * 127, ny * 127, nz * 127, 0);
    this.u.push(u, v);
    this.q.push(a, b, c, d);
    return this.c++;
  }
  done() {
    const o = {
      p: new Float32Array(this.p),
      n: new Int8Array(this.n),
      u: new Float32Array(this.u),
      q: new Uint8Array(this.q),
      i: new Uint32Array(this.i),
    };
    return o;
  }
}

export function buildTown(town, region) {
  const L = layoutTown(town),
    R = rng(hashString(town.id) + 11);
  const tiles = new Map(),
    T = 128,
    half = region.size / 2;
  const Y = town.padY,
    cs = Math.cos(town.rot),
    sn = Math.sin(town.rot);
  const lamps = [],
    colliders = [],
    paths = [],
    spots = { trees: [], parked: [], stalls: [] };
  const tile = (x, z) => {
    const k = Math.floor((x + half) / T) + ',' + Math.floor((z + half) / T);
    if (!tiles.has(k)) tiles.set(k, { near: new Buf(), far: new Buf(), k });
    return tiles.get(k);
  };
  let near, far;
  const W = (u, v) => [town.x + u * cs - v * sn, town.z + u * sn + v * cs],
    N = (nu, nv) => [nu * cs - nv * sn, nu * sn + nv * cs];
  const focus = (u, v) => {
    const [x, z] = W(u, v);
    const t = tile(x, z);
    near = t.near;
    far = t.far;
  };
  /** Vertical wall from (u0,v0) to (u1,v1), seen from its left-hand side when walking from 0 to 1. */
  const wall = (B, u0, v0, u1, v1, y0, y1, s0, s1, t0, t1, a, b, c, d) => {
    const [x0, z0] = W(u0, v0),
      [x1, z1] = W(u1, v1);
    const l = Math.hypot(u1 - u0, v1 - v0) || 1;
    const [nx, nz] = N((-(v1 - v0) / l) * -1, ((u1 - u0) / l) * -1);
    const q = [
      B.v(x0, y0, z0, nx, 0, nz, s0, t0, a, b, c, d),
      B.v(x1, y0, z1, nx, 0, nz, s1, t0, a, b, c, d),
      B.v(x1, y1, z1, nx, 0, nz, s1, t1, a, b, c, d),
      B.v(x0, y1, z0, nx, 0, nz, s0, t1, a, b, c, d),
    ];
    B.i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  };
  const flat = (B, pts, y, a, b, c, d, up = 1, su = 1) => {
    const q = pts.map(([u, v]) => {
      const [x, z] = W(u, v);
      return B.v(x, Array.isArray(y) ? y[0] : y, z, 0, up, 0, u * su, v * su, a, b, c, d);
    });
    up > 0 ? B.i.push(q[0], q[2], q[1], q[0], q[3], q[2]) : B.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  const quad3 = (
    B,
    P,
    a,
    b,
    c,
    d,
    uv = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    two = false,
  ) => {
    const w = P.map(([u, y, v]) => {
      const [x, z] = W(u, v);
      return [x, y, z];
    });
    const e = [w[1][0] - w[0][0], w[1][1] - w[0][1], w[1][2] - w[0][2]],
      f = [w[3][0] - w[0][0], w[3][1] - w[0][1], w[3][2] - w[0][2]];
    const g = [w[2][0] - w[0][0], w[2][1] - w[0][1], w[2][2] - w[0][2]];
    const X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const n1 = X3(e, g),
      n2 = X3(g, f);
    let n = [n1[0] + n2[0], n1[1] + n2[1], n1[2] + n2[2]];
    const l = Math.hypot(...n) || 1;
    n = n.map((x) => x / l);
    const q = w.map((p, k) => B.v(p[0], p[1], p[2], n[0], n[1], n[2], uv[k][0], uv[k][1], a, b, c, d));
    B.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    if (two) B.i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  };
  const box = (B, u0, v0, u1, v1, y0, y1, a, b, c = 255, d = 0, bottom = false) => {
    wall(B, u0, v0, u1, v0, y0, y1, 0, u1 - u0, 0, y1 - y0, a, b, c, d);
    wall(B, u1, v0, u1, v1, y0, y1, 0, v1 - v0, 0, y1 - y0, a, b, c, d);
    wall(B, u1, v1, u0, v1, y0, y1, 0, u1 - u0, 0, y1 - y0, a, b, c, d);
    wall(B, u0, v1, u0, v0, y0, y1, 0, v1 - v0, 0, y1 - y0, a, b, c, d);
    flat(
      B,
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      y1,
      a,
      b,
      c,
      d,
    );
    if (bottom)
      flat(
        B,
        [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        ],
        y0,
        a,
        b,
        c,
        d,
        -1,
      );
  };
  const obb = (u0, v0, u1, v1, y0, y1) => {
    const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
    colliders.push([x, z, Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, town.rot, y0, y1]);
  };
  const pillar = (B, u, v, r, y0, y1, a, b, seg = 6, r2 = r) => {
    for (let k = 0; k < seg; k++) {
      const p = (k / seg) * 6.2832,
        q = ((k + 1) / seg) * 6.2832;
      quad3(
        B,
        [
          [u + Math.cos(q) * r, y0, v + Math.sin(q) * r],
          [u + Math.cos(p) * r, y0, v + Math.sin(p) * r],
          [u + Math.cos(p) * r2, y1, v + Math.sin(p) * r2],
          [u + Math.cos(q) * r2, y1, v + Math.sin(q) * r2],
        ],
        a,
        b,
        255,
        0,
      );
    }
  };
  const K = KINDS[town.kind] || KINDS.prairie;
  const pickStyle = (list) => R.weighted(list, (q) => q[1])[0];
  const mat = (m, wall) => m + 32 * (WALLS[wall] || 0);

  /**
   * One building. (u,v) is the left end of its street front, (du,dv) runs along the front, (nu,nv) points at the street.
   * `style` decides walls, windows, roof and everything that is nailed to the outside.
   */
  const house = (u, v, du, dv, nu, nv, w, dep, floors, style) => {
    const seed = R.int(0, 254),
      nm = Math.max(1, Math.round(w / MOD)),
      mw = w / nm;
    const P = (a, d) => [u + du * a + nu * d, v + dv * a + nv * d];
    const wallOf = {
      falsefront: () => R.pick(['clapboard', 'clapboard', 'batten']),
      brick: () => 'brick',
      warehouse: () => (R() < 0.82 ? 'brick' : 'metal'),
      stoneblock: () => 'stone',
      cottage: () => (R() < 0.7 ? 'clapboard' : 'shingle'),
      barnhouse: () => 'batten',
      victorian: () => (R() < 0.75 ? 'clapboard' : 'shingle'),
      cabin: () => 'log',
      chalet: () => 'batten',
      motel: () => (R() < 0.7 ? 'stucco' : 'stone'),
      stuccohouse: () => 'stucco',
    }[style]();
    const T = K.tints;
    const tint =
      style === 'barnhouse'
        ? R.pick([3, 3, 12, 39])
        : R.pick(
            wallOf === 'brick'
              ? T.brick
              : wallOf === 'stone'
                ? T.stone
                : wallOf === 'log'
                  ? T.log || [35, 28, 14]
                  : wallOf === 'stucco'
                    ? T.stucco || T.clapboard
                    : wallOf === 'metal'
                      ? [16, 13, 5, 19]
                      : (wallOf === 'batten' && T.batten) || T.clapboard,
          );
    const trim =
      style === 'chalet' || style === 'cabin' ? R.pick([14, 28, 19, 3]) : tint === 12 || tint === 0 ? R.pick([19, 3, 5, 17]) : 12;
    const roofTint = R.pick(K.roofs);
    const h = floors * FH,
      y0 = Y + CURB,
      top = y0 + h;
    const A = P(0, 0),
      B0 = P(w, 0),
      C = P(w, -dep),
      D = P(0, -dep);
    const stoneBase = style === 'chalet';
    const code = (m, f) => mat(m, stoneBase && f === 0 ? 'stone' : wallOf);
    const tintAt = (f) => (stoneBase && f === 0 ? 23 : tint);
    const F = (a0, a1, f, m) => {
      const p = P(a0, 0),
        q = P(a1, 0);
      wall(near, p[0], p[1], q[0], q[1], y0 + f * FH, y0 + (f + 1) * FH, 0, 1, 0, 1, code(m, f), tintAt(f), 255, seed);
    };
    const commercial = ['falsefront', 'brick', 'warehouse', 'stoneblock'].includes(style);
    const shopI =
      commercial && style !== 'warehouse' ? R.int(0, nm - 1) : style === 'chalet' && R() < 0.75 ? R.int(0, nm - 1) : -1;
    let doorI = R.int(0, nm - 1);
    if (doorI === shopI) doorI = (doorI + 1) % nm;
    const upper =
      { brick: R.pick([M.TALL, M.ARCHWIN, M.SASH]), warehouse: M.WIDE, stoneblock: M.TALL, victorian: M.TALL, chalet: M.CHALET }[
        style
      ] ?? M.SASH;
    const flatQ = (pts, m, t, e = 255, d = 0, uv = undefined, two = false, X = near) =>
      quad3(
        X,
        pts.map(([a, y, dd]) => {
          const q = P(a, dd);
          return [q[0], y, q[1]];
        }),
        m,
        t,
        e,
        d,
        uv,
        two,
      );
    /** A box in house space: a0..a1 along the front, d0..d1 out from the wall, y0..y1 up. */
    const bar = (a0, a1, d0, d1, ya, yb, m, t, X = near, w0 = 0) => {
      const uv = [
        [0, 0],
        [(a1 - a0) / 2, 0],
        [(a1 - a0) / 2, (yb - ya) / 2],
        [0, (yb - ya) / 2],
      ];
      flatQ(
        [
          [a0, ya, d1],
          [a1, ya, d1],
          [a1, yb, d1],
          [a0, yb, d1],
        ],
        m,
        t,
        255,
        w0,
        uv,
        false,
        X,
      );
      flatQ(
        [
          [a0, yb, d1],
          [a1, yb, d1],
          [a1, yb, d0],
          [a0, yb, d0],
        ],
        m,
        t,
        255,
        w0,
        uv,
        false,
        X,
      );
      flatQ(
        [
          [a0, ya, d0],
          [a1, ya, d0],
          [a1, ya, d1],
          [a0, ya, d1],
        ],
        m,
        t,
        255,
        w0,
        uv,
        false,
        X,
      );
      flatQ(
        [
          [a0, ya, d0],
          [a0, ya, d1],
          [a0, yb, d1],
          [a0, yb, d0],
        ],
        m,
        t,
        255,
        w0,
        uv,
        false,
        X,
      );
      flatQ(
        [
          [a1, ya, d1],
          [a1, ya, d0],
          [a1, yb, d0],
          [a1, yb, d1],
        ],
        m,
        t,
        255,
        w0,
        uv,
        false,
        X,
      );
    };
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < nm; k++) {
        let m;
        if (f === 0) {
          if (style === 'motel') m = k % 2 ? M.SASH : M.DOOR;
          else if (style === 'warehouse') m = k === doorI ? M.DOOR : R() < 0.4 ? M.DOCK : M.WIDE;
          else if (k === shopI) m = R() < 0.24 ? M.DINER : M.SHOP;
          else if (k === doorI) m = M.DOOR;
          else if (commercial) m = R() < 0.55 ? M.SHOP : M.TALL;
          else if (style === 'barnhouse') m = R() < 0.5 ? M.GARAGE : M.SASH;
          else m = R() < 0.1 && nm > 2 ? M.GARAGE : upper === M.CHALET ? M.SASH : upper;
        } else m = style === 'motel' ? (k % 2 ? M.SASH : M.DOOR) : R() < 0.07 ? M.WALL : upper;
        F(k * mw, (k + 1) * mw, f, m);
        const y = y0 + f * FH,
          a0 = k * mw,
          a1 = (k + 1) * mw;
        // striped or plain awnings over shop windows
        if ((m === M.SHOP || m === M.DINER) && style !== 'falsefront' && R() < 0.8) {
          const col = R.pick([3, 4, 5, 18, 19, 2]);
          flatQ(
            [
              [a0 + 0.1, y + 2.95, 0.02],
              [a1 - 0.1, y + 2.95, 0.02],
              [a1 - 0.1, y + 2.42, 1.35],
              [a0 + 0.1, y + 2.42, 1.35],
            ].reverse(),
            M.CORR,
            col,
            254,
            1,
            [
              [0, 0],
              [3, 0],
              [3, 1],
              [0, 1],
            ],
            true,
          );
          flatQ(
            [
              [a0 + 0.1, y + 2.2, 1.35],
              [a1 - 0.1, y + 2.2, 1.35],
              [a1 - 0.1, y + 2.42, 1.35],
              [a0 + 0.1, y + 2.42, 1.35],
            ],
            M.CORR,
            col,
            254,
            1,
            [
              [0, 0],
              [3, 0],
              [3, 0.3],
              [0, 0.3],
            ],
            true,
          );
        }
        if (f === 0 && (m === M.SHOP || m === M.DINER) && R() < 0.85 && style !== 'falsefront')
          flatQ(
            [
              [a0 + 0.15, y + 2.98, 0.07],
              [a1 - 0.15, y + 2.98, 0.07],
              [a1 - 0.15, y + 3.46, 0.07],
              [a0 + 0.15, y + 3.46, 0.07],
            ],
            M.SIGN,
            0,
            255,
            R.int(0, 15),
          );
        // wooden balconies on chalets
        if (m === M.CHALET && f > 0) {
          bar(a0, a1, 0, 1.25, y - 0.14, y + 0.04, M.PLANK, 28);
          flatQ(
            [
              [a0, y + 0.04, 1.22],
              [a1, y + 0.04, 1.22],
              [a1, y + 1.02, 1.22],
              [a0, y + 1.02, 1.22],
            ],
            M.FLAGS,
            28,
            255,
            1,
            [
              [0, 0],
              [2, 0],
              [2, 1],
              [0, 1],
            ],
            true,
          );
          if (k === 0 || k === nm - 1) {
            const e = k ? a1 : a0;
            flatQ(
              [
                [e, y + 0.04, 0],
                [e, y + 0.04, 1.22],
                [e, y + 1.02, 1.22],
                [e, y + 1.02, 0],
              ],
              M.FLAGS,
              28,
              255,
              1,
              [
                [0, 0],
                [0.8, 0],
                [0.8, 1],
                [0, 1],
              ],
              true,
            );
          }
          if (R() < 0.4)
            flatQ(
              [
                [a0 + 0.4, y + 0.72, 1.28],
                [a1 - 0.4, y + 0.72, 1.28],
                [a1 - 0.4, y + 1.12, 1.28],
                [a0 + 0.4, y + 1.12, 1.28],
              ],
              M.LEAF,
              R.pick([27, 22, 1]),
              255,
              seed,
              undefined,
              true,
            );
        }
        // iron fire escapes on tall brick fronts
        if (f > 0 && k === (seed >> 2) % nm && (style === 'brick' || style === 'warehouse') && floors > 2 && seed % 3 === 0) {
          bar(a0 + 0.2, a1 - 0.2, 0, 1.1, y + 0.1, y + 0.16, M.METAL, 15);
          flatQ(
            [
              [a0 + 0.2, y + 0.16, 1.08],
              [a1 - 0.2, y + 0.16, 1.08],
              [a1 - 0.2, y + 1.1, 1.08],
              [a0 + 0.2, y + 1.1, 1.08],
            ],
            M.FLAGS,
            15,
            255,
            3,
            [
              [0, 0],
              [2, 0],
              [2, 1],
              [0, 1],
            ],
            true,
          );
          flatQ(
            [
              [a0 + 0.3, y + 0.16, 0.85],
              [a0 + 0.75, y + 0.16, 0.85],
              [a1 - 0.5, y - FH + 0.2, 0.6],
              [a1 - 0.95, y - FH + 0.2, 0.6],
            ],
            M.METAL,
            15,
            255,
            0,
            undefined,
            true,
          );
        }
      }
    // sides and back
    const ns = Math.max(1, Math.round(dep / MOD));
    const ghost = (style === 'brick' || style === 'warehouse') && floors > 1 && ns > 1 && R() < 0.5;
    for (const X of [near, far]) {
      if (X === far)
        for (let f = 0; f < floors; f++)
          wall(
            X,
            A[0],
            A[1],
            B0[0],
            B0[1],
            y0 + f * FH,
            y0 + (f + 1) * FH,
            0,
            nm,
            0,
            1,
            code(f ? upper : commercial ? M.SHOP : M.SASH, f),
            tintAt(f),
            255,
            seed,
          );
      for (const [p, q, n, m] of [
        [B0, C, ns, M.WALL],
        [C, D, nm, style === 'warehouse' ? M.WIDE : M.SASH],
        [D, A, ns, ghost ? M.GHOST : M.WALL],
      ]) {
        if (m === M.GHOST) {
          wall(X, p[0], p[1], q[0], q[1], y0, top, 0, 1, 0, 1, mat(M.GHOST, wallOf), tint, 255, seed);
          continue;
        }
        for (let f = 0; f < floors; f++)
          wall(X, p[0], p[1], q[0], q[1], y0 + f * FH, y0 + (f + 1) * FH, 0, n, 0, 1, code(m, f), tintAt(f), 255, seed);
      }
      wall(X, C[0], C[1], D[0], D[1], y0 - 0.4, y0, 0, nm, 0, 0.1, M.FLAT, 13, 255, seed);
    }
    /** Gable roof. `front` turns the triangle toward the street. */
    const gable = (rise, over, front, m, col) => {
      const uvR = (l, k) => [
        [0, 0],
        [l / 3, 0],
        [l / 3, k / 3],
        [0, k / 3],
      ];
      for (const X of [near, far]) {
        if (front) {
          const half = w / 2,
            k = Math.hypot(half + over, rise);
          for (const s of [0, 1]) {
            const e = s ? w + over : -over,
              ye = top - (rise * over) / half;
            const q = [
              [e, ye, over],
              [half, top + rise, over],
              [half, top + rise, -dep - over * 0.6],
              [e, ye, -dep - over * 0.6],
            ];
            flatQ(s ? q.slice().reverse() : q, m, col, 255, 2, uvR(k, dep), true, X);
            if (X === near) {
              const t = 0.24;
              flatQ(
                [
                  [e, ye - t, over + 0.02],
                  [half, top + rise - t, over + 0.02],
                  [half, top + rise, over + 0.02],
                  [e, ye, over + 0.02],
                ],
                M.FLAT,
                trim,
                255,
                0,
                undefined,
                true,
              );
            }
          }
          for (const d of [0, -dep]) {
            const q = [
              [0, top, d],
              [w, top, d],
              [half, top + rise - 0.03, d],
              [half, top + rise - 0.03, d],
            ];
            flatQ(
              d ? q.slice().reverse() : q,
              mat(M.WALL, wallOf),
              tint,
              255,
              seed,
              [
                [0, 0],
                [nm, 0],
                [nm / 2, rise / FH],
                [nm / 2, rise / FH],
              ],
              true,
              X,
            );
          }
          if (X === near && rise > 2.4)
            flatQ(
              [
                [half - 0.55, top + rise * 0.18, 0.05],
                [half + 0.55, top + rise * 0.18, 0.05],
                [half + 0.55, top + rise * 0.18 + 1.35, 0.05],
                [half - 0.55, top + rise * 0.18 + 1.35, 0.05],
              ],
              mat(M.TALL, wallOf),
              tint,
              255,
              seed,
              [
                [0.27, 0.2],
                [0.73, 0.2],
                [0.73, 0.9],
                [0.27, 0.9],
              ],
            );
        } else {
          const half = dep / 2,
            k = Math.hypot(half + over, rise),
            ye = top - (rise * over) / half;
          flatQ(
            [
              [-over * 0.7, ye, over],
              [w + over * 0.7, ye, over],
              [w + over * 0.7, top + rise, -half],
              [-over * 0.7, top + rise, -half],
            ],
            m,
            col,
            255,
            2,
            uvR(w, k),
            true,
            X,
          );
          flatQ(
            [
              [w + over * 0.7, ye, -dep - over],
              [-over * 0.7, ye, -dep - over],
              [-over * 0.7, top + rise, -half],
              [w + over * 0.7, top + rise, -half],
            ],
            m,
            col,
            255,
            2,
            uvR(w, k),
            true,
            X,
          );
          if (X === near) {
            bar(-over * 0.7, w + over * 0.7, over - 0.04, over + 0.02, ye - 0.2, ye + 0.02, M.FLAT, trim);
          }
          for (const e of [0, w]) {
            const q = [
              [e, top, 0],
              [e, top + rise - 0.03, -half],
              [e, top, -dep],
              [e, top, -dep],
            ];
            flatQ(
              e ? q : q.slice().reverse(),
              mat(M.WALL, wallOf),
              tint,
              255,
              seed,
              [
                [0, 0],
                [ns / 2, rise / FH],
                [ns, 0],
                [ns, 0],
              ],
              true,
              X,
            );
          }
        }
      }
    };
    /** Flat roof behind a parapet of height `ph`, with a cornice of `steps` ledges. */
    const parapet = (ph, steps) => {
      const t = 0.26,
        inn = [P(t, -t), P(w - t, -t), P(w - t, -dep + t), P(t, -dep + t)],
        ring = [A, B0, C, D];
      const uv = [
        [0, 0],
        [w / 3, 0],
        [w / 3, dep / 3],
        [0, dep / 3],
      ];
      quad3(near, inn.map((q) => [q[0], top + 0.05, q[1]]).reverse(), M.ROOF, R.pick([13, 16, 29]), 255, seed, uv);
      quad3(far, ring.map((q) => [q[0], top + ph * 0.8, q[1]]).reverse(), M.ROOF, 13, 255, seed, uv);
      for (let k = 0; k < 4; k++) {
        const a = ring[k],
          b = ring[(k + 1) % 4],
          c = inn[k],
          d = inn[(k + 1) % 4];
        wall(near, a[0], a[1], b[0], b[1], top, top + ph, 0, k % 2 ? ns : nm, 0, ph / FH, mat(M.WALL, wallOf), tint, 255, seed);
        wall(near, d[0], d[1], c[0], c[1], top, top + ph, 0, 1, 0, 0.1, M.FLAT, tint, 255, seed);
        quad3(
          near,
          [
            [a[0], top + ph, a[1]],
            [c[0], top + ph, c[1]],
            [d[0], top + ph, d[1]],
            [b[0], top + ph, b[1]],
          ],
          M.FLAT,
          13,
          255,
          0,
        );
      }
      for (let k = 0; k < steps; k++)
        bar(
          -0.05 - k * 0.05,
          w + 0.05 + k * 0.05,
          0,
          0.12 + k * 0.13,
          top + ph - 0.62 + k * 0.2,
          top + ph - 0.42 + k * 0.2,
          M.FLAT,
          k % 2 ? 13 : trim,
        );
      if (floors > 1) bar(-0.02, w + 0.02, 0, 0.12, y0 + FH - 0.08, y0 + FH + 0.1, M.FLAT, trim);
      if (R() < 0.7 && w > 6) {
        // things on the roof: vents, or a water tank on legs
        const q = P(R.range(1.8, w - 1.8), -R.range(2.4, dep - 2));
        if (R() < 0.35 && floors > 2) {
          pillar(near, q[0], q[1], 1.15, top + 2.0, top + 4.4, M.PLANK, 39, 9);
          pillar(near, q[0], q[1], 1.3, top + 4.4, top + 5.3, M.METAL, 17, 9, 0.05);
          for (const [a, b] of [
            [-0.8, -0.8],
            [0.8, 0.8],
            [-0.8, 0.8],
            [0.8, -0.8],
          ])
            pillar(near, q[0] + a, q[1] + b, 0.08, top, top + 2.1, M.METAL, 15, 4);
        } else box(near, q[0] - 1, q[1] - 0.8, q[0] + 1, q[1] + 0.8, top, top + 1.3, M.METAL, 16);
      }
    };
    /** A roofed boardwalk along the front. */
    const porch = (d, hh, col, planks = true) => {
      flatQ(
        [
          [0, y0 + hh + 0.4, 0],
          [w, y0 + hh + 0.4, 0],
          [w, y0 + hh, d],
          [0, y0 + hh, d],
        ].reverse(),
        M.CORR,
        col,
        255,
        2,
        [
          [0, 0],
          [w / 2, 0],
          [w / 2, 1],
          [0, 1],
        ],
        true,
      );
      bar(0, w, d - 0.08, d, y0 + hh - 0.22, y0 + hh, M.PLANK, 28);
      const n = Math.max(2, Math.round(w / 3.4) + 1);
      for (let i = 0; i < n; i++) {
        const q = P(clamp((w * i) / (n - 1), 0.12, w - 0.12), d - 0.1);
        pillar(near, q[0], q[1], 0.075, y0, y0 + hh - 0.1, M.PLANK, trim === 12 ? 12 : 28, 5);
      }
      if (planks)
        flatQ(
          [
            [0, y0 + 0.02, 0],
            [0, y0 + 0.02, d],
            [w, y0 + 0.02, d],
            [w, y0 + 0.02, 0],
          ],
          M.PLANK,
          39,
          255,
          0,
          [
            [0, 0],
            [0, d / 1.6],
            [w / 1.6, d / 1.6],
            [w / 1.6, 0],
          ],
        );
    };
    const chimney = (a, d, m, t, up) => {
      const q = P(a, -d);
      box(near, q[0] - 0.45, q[1] - 0.45, q[0] + 0.45, q[1] + 0.45, y0, top + up, mat(M.WALL, m), t);
      box(near, q[0] - 0.56, q[1] - 0.56, q[0] + 0.56, q[1] + 0.56, top + up, top + up + 0.18, M.FLAT, 13);
    };
    if (style === 'falsefront') {
      // the tall flat face that makes a small shop look like a big one
      const up = R.range(1.3, 2.3),
        cut = R.int(0, 2),
        ledge = R.pick([12, 3, 19, 1, 4]);
      gable(Math.min(up - 0.25, w * 0.2), 0, true, M.CORR, 16);
      const face = (a0, a1, yb, yt) => {
        flatQ(
          [
            [a0, yb, 0.03],
            [a1, yb, 0.03],
            [a1, yt, 0.03],
            [a0, yt, 0.03],
          ],
          mat(M.WALL, wallOf),
          tint,
          255,
          seed,
          [
            [a0 / mw, 0],
            [a1 / mw, 0],
            [a1 / mw, (yt - yb) / FH],
            [a0 / mw, (yt - yb) / FH],
          ],
          true,
        );
        flatQ(
          [
            [a0, yb, 0.0],
            [a1, yb, 0.0],
            [a1, yt, 0.0],
            [a0, yt, 0.0],
          ],
          M.FLAT,
          13,
          255,
          0,
          undefined,
          true,
          far,
        );
        bar(a0 - 0.12, a1 + 0.12, -0.12, 0.34, yt, yt + 0.24, M.FLAT, ledge);
        bar(a0 - 0.02, a1 + 0.02, 0, 0.18, yt - 0.3, yt, M.FLAT, trim);
      };
      if (cut === 0 || w < 6) face(0, w, top, top + up);
      else {
        face(0, w, top, top + up * 0.55);
        face(w * 0.22, w * 0.78, top + up * 0.55, top + up * 1.25);
      }
      const s = R.int(0, 15),
        hh = Math.min(up * 0.62, 1.05),
        sw = Math.min(w * 0.42, hh * 2.6);
      flatQ(
        [
          [w / 2 - sw, top + up * 0.5 - hh * 0.5, 0.07],
          [w / 2 + sw, top + up * 0.5 - hh * 0.5, 0.07],
          [w / 2 + sw, top + up * 0.5 + hh * 0.5, 0.07],
          [w / 2 - sw, top + up * 0.5 + hh * 0.5, 0.07],
        ],
        M.SIGN,
        0,
        255,
        s,
      );
      porch(Math.min(SIDEWALK - 0.3, 2.3), 2.95, R.pick([16, 21, 39]));
    } else if (style === 'brick' || style === 'warehouse') {
      parapet(R.range(0.7, 1.4), style === 'brick' ? 3 : 1);
      if (floors > 1) for (const e of [0, w]) bar(e ? w - 0.42 : 0, e ? w : 0.42, 0, 0.1, y0, top + 0.1, mat(M.WALL, wallOf), 34);
    } else if (style === 'stoneblock') {
      parapet(R.range(0.6, 1.1), 1);
      if (town.kind === 'canyon')
        for (let a = 0.7; a < w - 0.4; a += 1.15) bar(a, a + 0.2, 0, 0.55, top - 0.35, top - 0.15, M.PLANK, 14);
    } else if (style === 'motel') {
      parapet(0.5, 1);
      bar(-0.1, w + 0.1, 0, 2.2, y0 + FH - 0.35, y0 + FH - 0.15, M.FLAT, R.pick([12, 4, 2]));
      if (floors > 1) {
        bar(0, w, 0, 2.1, y0 + FH - 0.02, y0 + FH + 0.06, M.PAVE, 13);
        flatQ(
          [
            [0, y0 + FH + 0.06, 2.08],
            [w, y0 + FH + 0.06, 2.08],
            [w, y0 + FH + 1.05, 2.08],
            [0, y0 + FH + 1.05, 2.08],
          ],
          M.FLAGS,
          15,
          255,
          3,
          [
            [0, 0],
            [nm, 0],
            [nm, 1],
            [0, 1],
          ],
          true,
        );
        bar(-0.1, w + 0.1, 0, 2.2, top - 0.2, top, M.FLAT, 12);
      }
      for (let i = 0; i <= nm; i += 2) {
        const q = P(clamp(i * mw, 0.1, w - 0.1), 2.05);
        pillar(near, q[0], q[1], 0.06, y0, top - 0.1, M.METAL, 12, 5);
      }
      // a neon line along the edge of the roof
      bar(0, w, 2.2, 2.25, y0 + FH - 0.3, y0 + FH - 0.22, M.NEON, R.pick([36, 37, 38]));
    } else if (style === 'chalet') {
      gable(w * 0.26, 1.35, true, M.SHINGLE, roofTint);
      if (R() < 0.8) chimney(w * R.pick([0.24, 0.76]), dep * 0.45, 'stone', 23, w * 0.26 + 0.7);
      // crossed beams under the gable
      const half = w / 2,
        r = w * 0.26;
      bar(half - 0.09, half + 0.09, 1.1, 1.28, top + r * 0.2, top + r - 0.1, M.PLANK, 14);
      bar(half - w * 0.2, half + w * 0.2, 1.1, 1.28, top + r * 0.32, top + r * 0.32 + 0.18, M.PLANK, 14);
    } else if (style === 'cabin') {
      gable(dep * 0.27, 0.9, R() < 0.45, R() < 0.5 ? M.CORR : M.SHINGLE, roofTint);
      chimney(R() < 0.5 ? 0.35 : w - 0.35, dep * 0.4, 'stone', 23, dep * 0.27 + 0.5);
      porch(1.9, 2.6, roofTint);
    } else if (style === 'victorian') {
      const front = w < 9 || R() < 0.6;
      gable(front ? w * 0.42 : dep * 0.34, 0.45, front, R() < 0.5 ? M.CORR : M.SHINGLE, roofTint);
      porch(1.7, 2.75, roofTint);
      if (floors > 1) bar(0, w, 0, 0.14, y0 + FH - 0.1, y0 + FH + 0.12, M.FLAT, trim);
      if (R() < 0.6) chimney(w * R.pick([0.2, 0.8]), dep * 0.5, 'brick', 21, 2.6);
    } else if (style === 'stuccohouse') {
      if (R() < 0.6) parapet(0.55, 0);
      else gable(dep * 0.18, 0.5, false, M.CORR, roofTint);
      if (R() < 0.6) porch(1.8, 2.6, roofTint, false);
    } else {
      // cottages and barn houses
      const front = R() < 0.45;
      gable(
        (front ? w : dep) * (style === 'barnhouse' ? 0.36 : 0.3),
        0.5,
        front,
        style === 'barnhouse' ? M.CORR : M.SHINGLE,
        roofTint,
      );
      if (style === 'cottage') {
        porch(1.8, 2.6, roofTint);
        if (R() < 0.7) chimney(w * R.pick([0.15, 0.85]), dep * 0.5, 'brick', 32, dep * 0.3 + 0.4);
      }
    }
    obb(
      Math.min(A[0], B0[0], C[0], D[0]),
      Math.min(A[1], B0[1], C[1], D[1]),
      Math.max(A[0], B0[0], C[0], D[0]),
      Math.max(A[1], B0[1], C[1], D[1]),
      y0 - 1,
      top + 1,
    );
  };
  const lamp = (u, v, nu, nv, tall = false) => {
    focus(u, v);
    const h = tall ? 7.2 : 4.1,
      y = Y + CURB,
      wood = town.kind === 'hamlet' || town.kind === 'ski' || town.kind === 'mining';
    pillar(near, u, v, wood ? 0.1 : 0.075, y, y + h, wood ? M.PLANK : M.METAL, wood ? 14 : 19, 6, wood ? 0.09 : 0.05);
    pillar(near, u, v, 0.15, y, y + 0.5, M.METAL, 15, 6, 0.09);
    if (tall) {
      const a = [u + nu * 1.7, v + nv * 1.7];
      quad3(
        near,
        [
          [u, y + h, v],
          [a[0], y + h + 0.25, a[1]],
          [a[0], y + h + 0.33, a[1]],
          [u, y + h + 0.12, v],
        ],
        M.METAL,
        15,
        255,
        0,
        undefined,
        true,
      );
      box(near, a[0] - 0.22, a[1] - 0.22, a[0] + 0.22, a[1] + 0.22, y + h + 0.16, y + h + 0.26, M.GLOW, 24, 255, 0, true);
    } else if (wood) {
      const a = [u + nu * 0.62, v + nv * 0.62];
      quad3(
        near,
        [
          [u, y + h - 0.2, v],
          [a[0], y + h - 0.2, a[1]],
          [a[0], y + h - 0.1, a[1]],
          [u, y + h - 0.1, v],
        ],
        M.PLANK,
        14,
        255,
        0,
        undefined,
        true,
      );
      box(near, a[0] - 0.13, a[1] - 0.13, a[0] + 0.13, a[1] + 0.13, y + h - 0.75, y + h - 0.35, M.GLOW, 24, 255, 0, true);
      pillar(near, a[0], a[1], 0.22, y + h - 0.35, y + h - 0.2, M.METAL, 15, 5, 0.04);
    } else {
      pillar(near, u, v, 0.16, y + h, y + h + 0.2, M.GLOW, 24, 8, 0.21);
      pillar(near, u, v, 0.21, y + h + 0.2, y + h + 0.42, M.GLOW, 24, 8, 0.1);
      pillar(near, u, v, 0.12, y + h + 0.42, y + h + 0.54, M.METAL, 19, 6, 0.02);
    }
    const [x, z] = W(u + nu * (tall ? 1.7 : 0.6), v + nv * (tall ? 1.7 : 0.6));
    lamps.push([x, z, tall ? 1.2 : 0.85]);
    const [px, pz] = W(u, v);
    colliders.push([px, pz, 0.16, 0.16, 0, y, y + h, 1]);
  };
  const bench = (u, v, a) => {
    focus(u, v);
    const c = Math.cos(a),
      s = Math.sin(a);
    const P = (x, z) => [u + x * c - z * s, v + x * s + z * c];
    const y = Y + CURB;
    for (const [x0, z0, x1, z1, y0, y1] of [
      [-0.9, -0.22, 0.9, 0.22, 0.42, 0.48],
      [-0.9, -0.27, 0.9, -0.22, 0.48, 0.9],
    ]) {
      const q = [P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)];
      quad3(near, q.map((p) => [p[0], y + y1, p[1]]).reverse(), M.PLANK, 28, 255, 0);
      for (let k = 0; k < 4; k++) {
        const m = q[k],
          n = q[(k + 1) % 4];
        quad3(
          near,
          [
            [n[0], y + y0, n[1]],
            [m[0], y + y0, m[1]],
            [m[0], y + y1, m[1]],
            [n[0], y + y1, n[1]],
          ],
          M.PLANK,
          28,
          255,
          0,
          undefined,
          true,
        );
      }
    }
    for (const x of [-0.75, 0.75]) {
      const q = P(x, 0);
      pillar(near, q[0], q[1], 0.06, y, y + 0.42, M.METAL, 17, 4);
    }
  };
  /** A flower tub, a stack of hay, a crate of pumpkins: small things on the sidewalk. */
  const tub = (u, v) => {
    focus(u, v);
    const y = Y + CURB;
    pillar(near, u, v, 0.42, y, y + 0.5, M.PLANK, 28, 8, 0.48);
    for (const a of [0, 1.57])
      quad3(
        near,
        [
          [u - Math.cos(a) * 0.6, y + 0.4, v - Math.sin(a) * 0.6],
          [u + Math.cos(a) * 0.6, y + 0.4, v + Math.sin(a) * 0.6],
          [u + Math.cos(a) * 0.6, y + 1.15, v + Math.sin(a) * 0.6],
          [u - Math.cos(a) * 0.6, y + 1.15, v - Math.sin(a) * 0.6],
        ],
        M.LEAF,
        R.pick([1, 2, 27, 22]),
        255,
        R.int(0, 254),
        undefined,
        true,
      );
  };
  /** Lights, pennants or nothing between two points high above the ground. */
  const garland = (p, q, y0, sag, kind) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      seg = Math.max(3, Math.round(l / 3.2));
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg,
        t1 = (i + 1) / seg,
        s = (t) => -Math.sin(t * Math.PI) * sag;
      const c = [lerp(p[0], q[0], t0), lerp(p[1], q[1], t0)],
        d = [lerp(p[0], q[0], t1), lerp(p[1], q[1], t1)];
      quad3(
        near,
        [
          [c[0], y0 + s(t0) - 0.4, c[1]],
          [d[0], y0 + s(t1) - 0.4, d[1]],
          [d[0], y0 + s(t1), d[1]],
          [c[0], y0 + s(t0), c[1]],
        ],
        M.FLAGS,
        24,
        255,
        kind === 'pennants' ? 2 : 0,
        [
          [(t0 * l) / 0.62, 0],
          [(t1 * l) / 0.62, 0],
          [(t1 * l) / 0.62, 1],
          [(t0 * l) / 0.62, 1],
        ],
        true,
      );
    }
  };

  const cx = (town.plaza ? town.plaza[0] : 1) + 0,
    cy = (town.plaza ? town.plaza[1] : 1) + 0;
  for (const b of L.blocks) {
    const { u0, v0, u1, v1 } = b,
      y = Y + CURB;
    const S = SIDEWALK;
    // near the plaza a town is dense; farther out the houses have yards
    const ring = Math.max(Math.abs(b.i - cx), Math.abs(b.j - cy));
    const core = town.kind === 'city' ? true : town.kind === 'hamlet' ? false : ring <= 1;
    const yard = !core && b.kind === 'block';
    // paving: all of it in the middle of town, only the sidewalk around yards
    const nu = Math.max(1, Math.round((u1 - u0) / 32)),
      nv = Math.max(1, Math.round((v1 - v0) / 32));
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = lerp(u0, u1, i / nu),
          c = lerp(u0, u1, (i + 1) / nu),
          d = lerp(v0, v1, j / nv),
          e = lerp(v0, v1, (j + 1) / nv);
        focus((a + c) / 2, (d + e) / 2);
        const piece = (x0, z0, x1, z1, m, t) => {
          const p0 = Math.max(a, x0),
            p1 = Math.min(c, x1),
            q0 = Math.max(d, z0),
            q1 = Math.min(e, z1);
          if (p1 > p0 && q1 > q0)
            for (const X of [near, far])
              flat(
                X,
                [
                  [p0, q0],
                  [p1, q0],
                  [p1, q1],
                  [p0, q1],
                ],
                y,
                m,
                t,
                255,
                0,
              );
        };
        const q = b.kind === 'block' ? SIDEWALK + (core ? 1.2 : 0) : 1e3;
        const X0 = u0 + q,
          X1 = u1 - q,
          Z0 = v0 + q,
          Z1 = v1 - q;
        if (q > 100) piece(u0, v0, u1, v1, M.PAVE, 13);
        else {
          piece(u0, v0, u1, Z0, M.PAVE, 13);
          piece(u0, Z1, u1, v1, M.PAVE, 13);
          piece(u0, Z0, X0, Z1, M.PAVE, 13);
          piece(X1, Z0, u1, Z1, M.PAVE, 13);
          if (yard) piece(X0, Z0, X1, Z1, M.PAVE, 22); // grass
        }
      }
    focus((u0 + u1) / 2, (v0 + v1) / 2);
    const Kn = [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ];
    for (let k = 0; k < 4; k++) {
      const p = Kn[k],
        q = Kn[(k + 1) % 4];
      wall(near, p[0], p[1], q[0], q[1], Y - 0.3, y, 0, 1, 0, 0.1, M.FLAT, 29, 255, 0);
    }
    paths.push(Kn.map(([u, v], k) => W(u + (k === 0 || k === 3 ? 1.3 : -1.3), v + (k < 2 ? 1.3 : -1.3))));
    for (let k = 0; k < 4; k++) {
      const p = Kn[k],
        q = Kn[(k + 1) % 4],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        du = (q[0] - p[0]) / l,
        dv = (q[1] - p[1]) / l;
      for (let a = 9; a < l - 6; a += yard ? 40 : 30) {
        const inU = -dv,
          inV = du;
        lamp(p[0] + du * a + inU * 0.45, p[1] + dv * a + inV * 0.45, -inU, -inV, town.kind === 'city' && k % 2 === 0);
        if (core && R() < 0.5) tub(p[0] + du * (a + 5) + inU * 0.6, p[1] + dv * (a + 5) + inV * 0.6);
        // street trees in the city and the ski town
        if (core && (town.kind === 'city' || town.kind === 'ski') && a + 14 < l - 6 && R() < 0.7)
          spots.trees.push([...W(p[0] + du * (a + 14) + inU * 0.75, p[1] + dv * (a + 14) + inV * 0.75), 'aspen']);
      }
    }
    if (b.kind === 'plaza') {
      const cu = (u0 + u1) / 2,
        cv = (v0 + v1) / 2,
        rr = Math.min(u1 - u0, v1 - v0);
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 4; i++) {
          const a = (k / 4) * 6.2832 + 0.785,
            r = 13 + i * 6.5;
          const u = cu + Math.cos(a) * r,
            v = cv + Math.sin(a) * r;
          if (Math.abs(u - cu) < (u1 - u0) / 2 - 4 && Math.abs(v - cv) < (v1 - v0) / 2 - 4) {
            spots.trees.push([...W(u + 2.5, v - 1), R.pick(K.trees)]);
            bench(u, v, a);
          }
        }
      spots.plaza = [...W(cu, cv), y, town.rot, rr];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832;
        lamp(cu + Math.cos(a) * 11, cv + Math.sin(a) * 11, Math.cos(a), Math.sin(a));
      }
      focus(cu, cv);
      if (K.street)
        for (let i = 0; i < 8; i++) {
          const a = i * 0.7854,
            q = [cu + Math.cos(a) * rr * 0.42, cv + Math.sin(a) * rr * 0.42];
          garland([cu, cv], q, y + 5.4, 0.9, K.street);
        }
      continue;
    }
    if (b.kind === 'church') {
      spots.church = [...W((u0 + u1) / 2, (v0 + v1) / 2), y, town.rot, Math.min(u1 - u0, v1 - v0)];
      for (const [a, c] of [
        [0.14, 0.14],
        [0.86, 0.14],
        [0.14, 0.86],
        [0.86, 0.86],
      ])
        spots.trees.push([...W(lerp(u0, u1, a), lerp(v0, v1, c)), R.pick(K.trees)]);
      continue;
    }
    const depth = clamp((Math.min(u1 - u0, v1 - v0) - S * 2) * 0.28, 7, town.kind === 'city' ? 14 : 11);
    const fl = town.floors;
    const iu0 = u0 + S,
      iu1 = u1 - S,
      iv0 = v0 + S,
      iv1 = v1 - S;
    const side = (pu, pv, du, dv, nu2, nv2, len) => {
      if (yard) {
        // detached houses, set back behind a lawn
        const n = Math.max(1, Math.floor(len / (town.kind === 'hamlet' ? 21 : 17)));
        for (let i = 0; i < n; i++) {
          const style = pickStyle(K.edge),
            w = R.int(2, 3) * MOD + (style === 'motel' ? MOD * 2 : 0),
            slot = len / n,
            dp = Math.min(depth, 9.5),
            back = R.range(1.6, 3.2),
            a = i * slot + Math.max(0, (slot - w) * R.range(0.3, 0.7));
          if (w > slot + 0.5) continue;
          const u = pu + du * a - nu2 * back,
            v = pv + dv * a - nv2 * back;
          focus(u + (du * w) / 2, v + (dv * w) / 2);
          house(u, v, du, dv, nu2, nv2, w, dp, style === 'motel' ? 1 : R.int(fl[0], Math.min(2, fl[1])), style);
          if (R() < 0.6)
            spots.trees.push([
              ...W(
                pu + du * (a + w + 1.6) - nu2 * (back + R.range(-0.5, 6)),
                pv + dv * (a + w + 1.6) - nv2 * (back + R.range(-0.5, 6)),
              ),
              R.pick(K.trees),
            ]);
        }
        return;
      }
      let a = 0;
      while (len - a > 5.5) {
        const style = pickStyle(K.core);
        let w = R.int(2, style === 'warehouse' ? 6 : style === 'chalet' ? 4 : 3) * MOD + (style === 'motel' ? MOD * 2 : 0);
        if (style === 'chalet') w = Math.max(w, MOD * 3);
        if (len - a - w < 5.5) w = len - a;
        w = Math.min(w, 21);
        const u = pu + du * a,
          v = pv + dv * a;
        focus(u + (du * w) / 2, v + (dv * w) / 2);
        if (R() < 0.05 && a > 1) {
          spots.trees.push([...W(u + (du * w) / 2 - nu2 * 4, v + (dv * w) / 2 - nv2 * 4), R.pick(K.trees)]);
        } else {
          const f = style === 'motel' ? R.int(1, 2) : R.int(fl[0], fl[1]);
          house(u, v, du, dv, nu2, nv2, w - (style === 'chalet' ? 1.1 : 0.02), depth * R.range(0.9, 1), f, style);
        }
        a += w;
      }
    };
    side(iu0, iv0, 1, 0, 0, -1, iu1 - iu0);
    side(iu1, iv1, -1, 0, 0, 1, iu1 - iu0);
    side(iu1, iv0 + depth + (yard ? 6 : 0.3), 0, 1, 1, 0, iv1 - iv0 - depth * 2 - (yard ? 12 : 0.6));
    side(iu0, iv1 - depth - (yard ? 6 : 0.3), 0, -1, -1, 0, iv1 - iv0 - depth * 2 - (yard ? 12 : 0.6));
    const cu = (iu0 + iu1) / 2,
      cv = (iv0 + iv1) / 2,
      ru = (iu1 - iu0) / 2 - depth - 5,
      rv = (iv1 - iv0) / 2 - depth - 5;
    if (ru > 4 && rv > 4)
      for (let i = 0; i < (yard ? 7 : 4); i++)
        spots.trees.push([...W(cu + R.range(-ru, ru), cv + R.range(-rv, rv)), R.pick(K.trees)]);
  }
  // lights over the streets, power poles, parked cars
  for (const [a, b, cls] of L.links) {
    const p = L.nodes[a],
      q = L.nodes[b];
    if (!p || !q || p.gate || q.gate) continue;
    const k = (n) => {
      const m = /\.(\d+)_(\d+)$/.exec(n);
      return [town.cols[+m[1]], town.rows[+m[2]]];
    };
    const A = k(a),
      B = k(b),
      l = Math.hypot(B[0] - A[0], B[1] - A[1]),
      du = (B[0] - A[0]) / l,
      dv = (B[1] - A[1]) / l,
      nu = -dv,
      nv = du,
      hw = 4.5 + SIDEWALK;
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
      pc = town.plaza ? [(town.cols[cx] + town.cols[cx + 1]) / 2, (town.rows[cy] + town.rows[cy + 1]) / 2] : [0, 0];
    const close = Math.hypot(mid[0] - pc[0], mid[1] - pc[1]) < 190;
    if (K.street && close && R() < 0.62)
      for (let s = 14; s < l - 12; s += R.range(9, 14)) {
        const u = A[0] + du * s,
          v = A[1] + dv * s,
          o = R.range(-3, 3);
        focus(u, v);
        garland([u - nu * hw, v - nv * hw], [u + nu * hw + du * o, v + nv * hw + dv * o], Y + 5.7 + R() * 0.6, 0.7, K.street);
      }
    if (cls !== 'cobble' && R() < 0.8) {
      const u = A[0] + du * 11 + nu * (4.5 + 0.7),
        v = A[1] + dv * 11 + nv * (4.5 + 0.7);
      focus(u, v);
      pillar(near, u, v, 0.14, Y, Y + 8.6, M.PLANK, 28, 5, 0.1);
      box(
        near,
        u - 1.1 * Math.abs(nu) - 0.06,
        v - 1.1 * Math.abs(nv) - 0.06,
        u + 1.1 * Math.abs(nu) + 0.06,
        v + 1.1 * Math.abs(nv) + 0.06,
        Y + 7.9,
        Y + 8.05,
        M.PLANK,
        28,
        255,
        0,
      );
      for (const o of [-1, 0, 1]) {
        const s2 = Math.min(l - 11, 62);
        const c = [u + nu * o, v + nv * o],
          d = [c[0] + du * s2, c[1] + dv * s2];
        const half = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
        for (const [m, n, y0, y1] of [
          [c, half, 8.05, 7.3],
          [half, d, 7.3, 8.05],
        ])
          quad3(
            near,
            [
              [m[0], Y + y0, m[1]],
              [n[0], Y + y1, n[1]],
              [n[0], Y + y1 + 0.035, n[1]],
              [m[0], Y + y0 + 0.035, m[1]],
            ],
            M.FLAT,
            15,
            255,
            0,
            undefined,
            true,
          );
      }
      const [px, pz] = W(u, v);
      colliders.push([px, pz, 0.2, 0.2, 0, Y, Y + 8, 1]);
    }
    for (let s = 16; s < l - 16; s += 7)
      if (R() < 0.13) {
        const sd = R() < 0.5 ? 1 : -1;
        const [x, z] = W(A[0] + du * s + nu * sd * 3.45, A[1] + dv * s + nv * sd * 3.45);
        const [hx, hz] = N(du * -sd, dv * -sd);
        spots.parked.push([x, z, Math.atan2(hx, hz)]);
      }
  }
  const out = [];
  for (const t of tiles.values()) {
    if (!t.near.c && !t.far.c) continue;
    const [i, j] = t.k.split(',').map(Number);
    out.push({ x: -half + (i + 0.5) * T, z: -half + (j + 0.5) * T, near: t.near.done(), far: t.far.done() });
  }
  const buffers = out.flatMap((t) =>
    [t.near, t.far].flatMap((b) => [b.p.buffer, b.n.buffer, b.u.buffer, b.q.buffer, b.i.buffer]),
  );
  return { id: town.id, tiles: out, lamps, colliders, paths, spots, y: Y, buffers };
}
