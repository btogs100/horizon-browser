// Builds streets of houses, sidewalks and street furniture for one town: French, Italian, or half and half. Pure JS, runs in the world worker.
import { rng, clamp, lerp, hashString } from '../core/math.js';
import { layoutTown, SIDEWALK, CURB } from './towns.js';
import { borderOf } from './border.js';

// Surface codes shared with render/townmat.js. 0-15 address painted facade tiles.
export const M = {
  DOOR: 0,
  SHOP: 1,
  CAFE: 2,
  SHUT: 3,
  FRENCH: 4,
  CLOSED: 5,
  ARCHWIN: 6,
  WALL: 7,
  LOGGIA: 8,
  CHALET: 9,
  GATE: 10,
  SLIT: 11,
  SLATE: 12,
  ROOF: 13,
  TILES: 14,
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
export const WALLS = { stucco: 0, brick: 1, ashlar: 2, log: 3, stone: 4, worn: 5, batten: 6, marble: 7 };
export const PAL = [
  '#f3e6c8', // 0 cream
  '#e0a94a', // 1 ochre
  '#cf6f45', // 2 terracotta
  '#a8402f', // 3 brick red
  '#e7a294', // 4 rose
  '#ee9a72', // 5 salmon
  '#a9b78f', // 6 sage
  '#f4d98a', // 7 pale yellow
  '#ecd3a0', // 8 straw
  '#b9a5c8', // 9 lilac
  '#cfa873', // 10 sandstone
  '#b7d3bd', // 11 mint
  '#f9f6ee', // 12 white
  '#cfc8b8', // 13 limestone
  '#5a4030', // 14 dark wood
  '#26242a', // 15 iron
  '#93989c', // 16 zinc
  '#474d5a', // 17 slate
  '#b98a3e', // 18 oak
  '#2e5a45', // 19 bottle green
  '#e5d8bb', // 20 linen
  '#a4512f', // 21 dark tile
  '#4f6b45', // 22 leaf
  '#c4b697', // 23 pale stone
  '#ffd08a', // 24 lamp
  '#ff9a55', // 25 warm bulb
  '#5fd0e0', // 26 pool
  '#e2453f', // 27 geranium
  '#80593a', // 28 cedar
  '#b5ad9c', // 29 curb
  '#3f62a8', // 30 blue
  '#a9c4da', // 31 pale blue
  '#c8683f', // 32 tile
  '#d98a58', // 33 light tile
  '#8f5a3c', // 34 mossy tile
  '#9b7a54', // 35 honey
  '#b8342c', // 36 red cloth
  '#27407e', // 37 navy cloth
  '#ffc94a', // 38 amber
  '#7a7064', // 39 weathered wood
  '#b96f3c', // 40 burnt clay
  '#d13f86', // 41 bougainvillea
  '#2f7d4f', // 42 basil
  '#8d7cc0', // 43 lavender
];
/** Colors of shutters, doors and shop fronts. A house keeps the number of its color in the upper half of its seed: 0-7 France, 8-15 Italy. */
export const SHUTTERS = [
  '#8296b4',
  '#4f73b3',
  '#9fb29a',
  '#8d7cc0',
  '#e9e4d4',
  '#7c2f3a',
  '#5f8f95',
  '#b9a27a',
  '#2e5a45',
  '#35694c',
  '#274d3b',
  '#6b452c',
  '#8a5a34',
  '#4a6b52',
  '#7a3a2a',
  '#3f5d6b',
];
/** The look of each kind of town: which houses stand near the middle and at the edge, in which colors, and what hangs over the street. */
const KINDS = {
  riviera: {
    land: 'fr',
    core: [
      ['boulevard', 8],
      ['pastel', 3],
    ],
    edge: [
      ['pastel', 6],
      ['boulevard', 3],
    ],
    trees: ['palm', 'plane', 'plane'],
    lane: 'plane',
    dense: true,
    street: 'fr',
  },
  provence: {
    land: 'fr',
    core: [['village', 10]],
    edge: [
      ['mas', 8],
      ['village', 2],
    ],
    trees: ['plane', 'plane', 'cypress'],
    lane: 'plane',
    street: 'fr',
  },
  alpage: {
    land: 'fr',
    core: [['alpine', 10]],
    edge: [['alpine', 10]],
    trees: ['fir', 'larch', 'larch'],
    street: 'fr',
  },
  borgo: {
    land: 'it',
    core: [
      ['borgo', 8],
      ['palazzo', 3],
      ['tower', 1.5],
    ],
    edge: [
      ['casa', 6],
      ['borgo', 4],
    ],
    trees: ['cypress', 'cypress', 'olive', 'stonepine'],
    street: 'it',
  },
  porto: {
    land: 'it',
    core: [['porto', 10]],
    edge: [
      ['porto', 8],
      ['casa', 1],
    ],
    trees: ['lemon', 'lemon', 'stonepine'],
    street: 'washing',
    dense: true,
  },
  lago: {
    land: 'it',
    core: [
      ['pastel', 5],
      ['palazzo', 4],
      ['villa', 2],
    ],
    edge: [
      ['villa', 6],
      ['casa', 4],
    ],
    trees: ['cypress', 'lemon', 'plane'],
    lane: 'oleander',
    street: 'it',
  },
  // one town, two countries: the houses west of the border are French, the ones east of it Italian
  split: {
    fr: {
      land: 'fr',
      core: [
        ['village', 6],
        ['boulevard', 3],
      ],
      edge: [
        ['mas', 5],
        ['village', 4],
      ],
      trees: ['plane', 'plane', 'cypress'],
      street: 'fr',
    },
    it: {
      land: 'it',
      core: [
        ['borgo', 4],
        ['palazzo', 3],
        ['porto', 3],
      ],
      edge: [
        ['casa', 6],
        ['borgo', 3],
      ],
      trees: ['cypress', 'lemon', 'olive'],
      street: 'it',
    },
  },
};
/**
 * How each style builds. `wall` and `tint` = materials and colors to pick from, `win` = windows of the upper floors with weights,
 * `ground` = what the street level is made of, `more` = floors on top of what the town asks for.
 */
const STYLES = {
  boulevard: {
    wall: ['ashlar'],
    tint: [20, 13, 0, 8, 20],
    win: [
      [M.FRENCH, 8],
      [M.CLOSED, 1],
    ],
    ground: 'shops',
    roof: 'mansard',
    more: 1,
    belts: true,
    galleries: true,
  },
  pastel: {
    wall: ['stucco', 'stucco', 'worn'],
    tint: [0, 7, 8, 5, 4, 20, 11, 31],
    win: [
      [M.SHUT, 6],
      [M.FRENCH, 4],
      [M.CLOSED, 2],
    ],
    ground: 'mixed',
    roof: 'tiles',
    belts: true,
    balconies: 0.3,
  },
  village: {
    wall: ['stucco', 'worn', 'stone'],
    tint: [1, 0, 8, 7, 5, 10, 20],
    win: [
      [M.SHUT, 8],
      [M.CLOSED, 2],
    ],
    ground: 'mixed',
    roof: 'tiles',
    green: 0.4,
  },
  mas: {
    wall: ['stone', 'stucco', 'stone'],
    tint: [23, 10, 8, 0],
    win: [
      [M.SHUT, 8],
      [M.CLOSED, 2],
    ],
    ground: 'farm',
    roof: 'tiles',
    green: 0.6,
  },
  alpine: {
    wall: ['batten'],
    tint: [14, 28, 39, 14],
    base: 'stone',
    win: [[M.CHALET, 1]],
    ground: 'lodge',
    roof: 'alpine',
  },
  borgo: {
    wall: ['stone', 'brick', 'stone', 'worn'],
    tint: [10, 40, 23, 8, 10],
    win: [
      [M.ARCHWIN, 4],
      [M.SHUT, 3],
      [M.SLIT, 3],
      [M.CLOSED, 2],
    ],
    ground: 'mixed',
    roof: 'tiles',
    green: 0.2,
  },
  palazzo: {
    wall: ['stucco', 'brick', 'marble', 'stucco'],
    tint: [1, 40, 8, 5, 0],
    win: [
      [M.ARCHWIN, 8],
      [M.SHUT, 2],
    ],
    ground: 'arcade',
    roof: 'hip',
    belts: true,
  },
  tower: { wall: ['stone', 'brick'], tint: [10, 23, 40], win: [[M.SLIT, 1]], ground: 'keep', roof: 'keep' },
  casa: {
    wall: ['stucco', 'worn', 'stone'],
    tint: [1, 40, 5, 8, 2],
    win: [
      [M.SHUT, 8],
      [M.CLOSED, 2],
    ],
    ground: 'farm',
    roof: 'hip',
    green: 0.4,
  },
  porto: {
    wall: ['stucco', 'stucco', 'worn'],
    tint: [5, 4, 7, 1, 2, 0, 11, 9, 31, 8],
    win: [
      [M.SHUT, 6],
      [M.FRENCH, 3],
      [M.CLOSED, 2],
    ],
    ground: 'mixed',
    roof: 'terrace',
    balconies: 0.34,
    washing: 0.16,
  },
  villa: {
    wall: ['stucco'],
    tint: [0, 7, 5, 4, 20, 11],
    win: [
      [M.FRENCH, 6],
      [M.ARCHWIN, 4],
    ],
    ground: 'arcade',
    roof: 'hip',
    belts: true,
    balconies: 0.3,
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
  const border = borderOf(region);
  /** The look of the town at a point, which changes in the middle of a town that belongs to two countries. */
  const kindAt = (u, v) => {
    const k = KINDS[town.kind] || KINDS.provence;
    return k.land ? k : k[border ? border.side(...W(u, v)) : 'fr'];
  };
  const pickStyle = (list) => R.weighted(list, (q) => q[1])[0];
  const mat = (m, wall) => m + 32 * (WALLS[wall] || 0);

  /**
   * One building. (u,v) is the left end of its street front, (du,dv) runs along the front, (nu,nv) points at the street.
   * `style` decides walls, windows, roof and everything that is nailed to the outside, `land` the color of the shutters.
   */
  const house = (u, v, du, dv, nu, nv, w, dep, floors, style, land) => {
    const Z = STYLES[style],
      seed = (R.int(0, 7) + (land === 'it' ? 8 : 0)) * 16 + R.int(0, 14),
      nm = Math.max(1, Math.round(w / MOD)),
      mw = w / nm;
    const P = (a, d) => [u + du * a + nu * d, v + dv * a + nv * d];
    floors += Z.more || 0;
    if (style === 'tower') floors += R.int(3, 5);
    const wallOf = R.pick(Z.wall),
      tint = R.pick(Z.tint),
      foot = Z.base || wallOf,
      footTint = Z.base ? 23 : tint,
      trim = tint === 0 || tint === 20 || tint === 12 ? 13 : R.pick([0, 20, 12]),
      roofTint = R.pick([12, 12, 8, 33]);
    const h = floors * FH,
      y0 = Y + CURB,
      top = y0 + h;
    const A = P(0, 0),
      B0 = P(w, 0),
      C = P(w, -dep),
      D = P(0, -dep);
    const code = (m, f) => mat(m, f === 0 ? foot : wallOf),
      tintAt = (f) => (f === 0 ? footTint : tint),
      // some plastered houses have a darker band at the foot of the wall
      band = wallOf !== 'stone' && wallOf !== 'ashlar' && !Z.base && seed % 3 === 0 ? 13 : 255;
    const F = (a0, a1, f, m) => {
      const p = P(a0, 0),
        q = P(a1, 0);
      wall(
        near,
        p[0],
        p[1],
        q[0],
        q[1],
        y0 + f * FH,
        y0 + (f + 1) * FH,
        0,
        1,
        0,
        1,
        code(m, f),
        tintAt(f),
        f || m === M.SHOP || m === M.CAFE ? 255 : band,
        seed,
      );
    };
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
    const tileUV = (l, k) => [
      [0, 0],
      [l, 0],
      [l, k],
      [0, k],
    ];
    /** A box in house space: a0..a1 along the front, d0..d1 out from the wall, y0..y1 up. */
    const bar = (a0, a1, d0, d1, ya, yb, m, t, X = near, w0 = 0) => {
      const uv = tileUV((a1 - a0) / 2, (yb - ya) / 2);
      for (const q of [
        [
          [a0, ya, d1],
          [a1, ya, d1],
          [a1, yb, d1],
          [a0, yb, d1],
        ],
        [
          [a0, yb, d1],
          [a1, yb, d1],
          [a1, yb, d0],
          [a0, yb, d0],
        ],
        [
          [a0, ya, d0],
          [a1, ya, d0],
          [a1, ya, d1],
          [a0, ya, d1],
        ],
        [
          [a0, ya, d0],
          [a0, ya, d1],
          [a0, yb, d1],
          [a0, yb, d0],
        ],
        [
          [a1, ya, d1],
          [a1, ya, d0],
          [a1, yb, d0],
          [a1, yb, d1],
        ],
      ])
        flatQ(q, m, t, 255, w0, uv, false, X);
    };
    /** Slab with a railing: 3 = iron bars, 1 = crossed wood, 5 = stone balusters. */
    const balcony = (a0, a1, y, out, rail = 3, t = 15) => {
      bar(a0, a1, 0, out, y - 0.16, y + 0.02, rail === 1 ? M.PLANK : M.FLAT, rail === 1 ? 28 : 13);
      const hh = 1.0,
        n = Math.max(1, Math.round((a1 - a0) / 1.6));
      flatQ(
        [
          [a0, y + 0.02, out - 0.04],
          [a1, y + 0.02, out - 0.04],
          [a1, y + hh, out - 0.04],
          [a0, y + hh, out - 0.04],
        ],
        M.FLAGS,
        t,
        255,
        rail,
        tileUV(n, 1),
        true,
      );
      for (const e of [a0 + 0.03, a1 - 0.03])
        flatQ(
          [
            [e, y + 0.02, 0],
            [e, y + 0.02, out - 0.04],
            [e, y + hh, out - 0.04],
            [e, y + hh, 0],
          ],
          M.FLAGS,
          t,
          255,
          rail,
          tileUV(Math.max(0.5, out / 1.6), 1),
          true,
        );
    };
    /** Flowers in a box, or something that climbs up the wall. */
    const leaves = (a0, a1, ya, yb, d, t) =>
      flatQ(
        [
          [a0, ya, d],
          [a1, ya, d],
          [a1, yb, d],
          [a0, yb, d],
        ],
        M.LEAF,
        t,
        255,
        seed,
        undefined,
        true,
      );
    const awning = (a0, a1, y, t, out = 1.45) => {
      flatQ(
        [
          [a0, y + 2.42, out],
          [a1, y + 2.42, out],
          [a1, y + 2.98, 0.02],
          [a0, y + 2.98, 0.02],
        ],
        M.FLAT,
        t,
        254,
        1,
        tileUV((a1 - a0) * 1.25, 1),
        true,
      );
      flatQ(
        [
          [a0, y + 2.18, out],
          [a1, y + 2.18, out],
          [a1, y + 2.42, out],
          [a0, y + 2.42, out],
        ],
        M.FLAT,
        t,
        254,
        1,
        tileUV((a1 - a0) * 1.25, 0.3),
        true,
      );
    };
    // street level
    const G = Z.ground,
      ground = [],
      doorI = R.int(0, nm - 1);
    for (let k = 0; k < nm; k++) {
      let m;
      if (G === 'shops') m = k === doorI && nm > 2 ? M.DOOR : R() < 0.3 ? M.CAFE : M.SHOP;
      else if (G === 'mixed') m = k === doorI ? M.DOOR : R() < 0.4 ? M.SHOP : R() < 0.24 ? M.CAFE : R() < 0.5 ? M.SHUT : M.SLIT;
      else if (G === 'farm') m = k === doorI ? M.DOOR : R() < 0.22 ? M.GATE : M.SHUT;
      else if (G === 'lodge') m = k === doorI ? M.DOOR : R() < 0.3 ? M.SHOP : R() < 0.3 ? M.GATE : M.SLIT;
      else if (G === 'arcade') m = k === doorI && nm > 3 ? M.DOOR : M.LOGGIA;
      else m = k === doorI ? M.DOOR : M.WALL;
      ground.push(m);
    }
    const cloth = land === 'fr' ? R.pick([37, 30, 37, 19, 12]) : R.pick([36, 42, 36, 1, 2]);
    const main = Z.win[0][0];
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < nm; k++) {
        const y = y0 + f * FH,
          a0 = k * mw,
          a1 = (k + 1) * mw;
        let m = f ? pickStyle(Z.win) : ground[k];
        if (style === 'tower' && f && (f + k) % 2) m = M.WALL;
        F(a0, a1, f, m);
        if (!f) {
          if ((m === M.SHOP || m === M.CAFE) && R() < 0.82) awning(a0 + 0.1, a1 - 0.1, y, cloth);
          if (m === M.SHOP || (m === M.CAFE && R() < 0.7))
            flatQ(
              [
                [a0 + 0.2, y + 3.0, 0.07],
                [a1 - 0.2, y + 3.0, 0.07],
                [a1 - 0.2, y + 3.44, 0.07],
                [a0 + 0.2, y + 3.44, 0.07],
              ],
              M.SIGN,
              0,
              255,
              land === 'fr' ? R.int(0, 7) : R.int(8, 15),
            );
          continue;
        }
        if (style === 'alpine') {
          balcony(a0, a1, y, 1.2, 1, 28);
          leaves(a0 + 0.3, a1 - 0.3, y + 0.75, y + 1.2, 1.24, R.pick([27, 27, 12]));
        } else if (Z.balconies && (m === M.FRENCH || m === M.ARCHWIN) && R() < Z.balconies * 2) {
          balcony(a0 + 0.45, a1 - 0.45, y, 0.95, style === 'villa' ? 5 : 3, style === 'villa' ? 12 : 15);
          if (R() < 0.6) leaves(a0 + 0.5, a1 - 0.5, y + 0.55, y + 1.12, 0.98, R.pick([27, 41, 27, 12]));
        } else if (m === M.SHUT && R() < 0.34)
          leaves(a0 + mw * 0.32, a1 - mw * 0.32, y + 0.42, y + 0.92, 0.16, R.pick([27, 27, 41, 43]));
        // washing on a line under the window
        if (Z.washing && f > 0 && R() < Z.washing)
          flatQ(
            [
              [a0 + 0.2, y - 0.62, 0.5],
              [a1 - 0.2, y - 0.62, 0.5],
              [a1 - 0.2, y + 0.42, 0.5],
              [a0 + 0.2, y + 0.42, 0.5],
            ],
            M.FLAGS,
            12,
            255,
            4,
            tileUV(4, 1),
            true,
          );
      }
    // long iron galleries on the second and the top floor of the boulevard houses
    if (Z.galleries) {
      balcony(0.2, w - 0.2, y0 + 2 * FH, 0.8);
      if (floors > 4) balcony(0.2, w - 0.2, y0 + (floors - 1) * FH, 0.7);
    }
    if (Z.belts)
      for (let f = 1; f <= floors; f += f === 1 || f === floors - 1 ? 1 : 2)
        bar(-0.03, w + 0.03, 0, 0.14, y0 + f * FH - 0.14, y0 + f * FH + 0.06, M.FLAT, trim);
    if (Z.green && R() < Z.green) {
      const a = R.range(0, Math.max(0.1, w - 2.4)),
        t = R.pick([41, 41, 43, 22]);
      leaves(a, a + R.range(1.4, 2.4), y0, y0 + R.range(2.6, Math.min(h, 5.6)), 0.1, t);
      leaves(a + 0.3, a + 1.6, y0 + 1.2, y0 + 3.2, 0.24, t);
    }
    // sides and back
    const ns = Math.max(1, Math.round(dep / MOD)),
      blind = style === 'tower' ? M.SLIT : M.WALL;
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
            code(f ? (style === 'tower' && f % 2 ? M.WALL : main) : ground[0], f),
            tintAt(f),
            255,
            seed,
          );
      for (const [p, q, n, m] of [
        [B0, C, ns, blind],
        [C, D, nm, style === 'tower' ? M.WALL : main],
        [D, A, ns, blind],
      ])
        for (let f = 0; f < floors; f++)
          wall(
            X,
            p[0],
            p[1],
            q[0],
            q[1],
            y0 + f * FH,
            y0 + (f + 1) * FH,
            0,
            n,
            0,
            1,
            code(f ? m : M.WALL, f),
            tintAt(f),
            255,
            seed,
          );
      wall(X, C[0], C[1], D[0], D[1], y0 - 0.4, y0, 0, nm, 0, 0.1, M.FLAT, 13, 255, seed);
    }
    const plain = mat(M.WALL, wallOf);
    /** Gable roof. `front` turns the triangle toward the street. */
    const gable = (rise, over, front, m, col) => {
      const uvR = (l, k) => tileUV(l / 2.4, k / 2.4);
      for (const X of [near, far]) {
        if (front) {
          const half = w / 2,
            k = Math.hypot(half + over, rise);
          for (const s of [0, 1]) {
            const e = s ? w + over : -over,
              ye = top - (rise * over) / half;
            const q = [
              [e, ye, over],
              [e, ye, -dep - over * 0.6],
              [half, top + rise, -dep - over * 0.6],
              [half, top + rise, over],
            ];
            flatQ(s ? q : [q[1], q[0], q[3], q[2]], m, col, 255, 2, uvR(dep, k), true, X);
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
                14,
                255,
                0,
                undefined,
                true,
              );
            }
          }
          for (const d of [0, -dep])
            flatQ(
              [
                [0, top, d],
                [w, top, d],
                [half, top + rise - 0.03, d],
                [half, top + rise - 0.03, d],
              ],
              plain,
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
        } else {
          const half = dep / 2,
            k = Math.hypot(half + over, rise),
            ye = top - (rise * over) / half,
            e = over * 0.35;
          for (const q of [
            [
              [-e, ye, over],
              [w + e, ye, over],
              [w + e, top + rise, -half],
              [-e, top + rise, -half],
            ],
            [
              [w + e, ye, -dep - over],
              [-e, ye, -dep - over],
              [-e, top + rise, -half],
              [w + e, top + rise, -half],
            ],
          ])
            flatQ(q, m, col, 255, 2, uvR(w, k), true, X);
          for (const x of [0, w])
            flatQ(
              [
                [x, top, 0],
                [x, top + rise - 0.03, -half],
                [x, top, -dep],
                [x, top, -dep],
              ],
              plain,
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
          if (X === near) {
            // two rows of round tiles under the eaves
            bar(-0.04, w + 0.04, 0, over * 0.5, ye - 0.14, ye + 0.04, M.FLAT, 33);
            bar(-0.02, w + 0.02, 0, over * 0.28, ye - 0.3, ye - 0.14, M.FLAT, trim);
          }
        }
      }
    };
    /** Roof that slopes to all four sides. `cut` = how much of the ridge is left. */
    const hip = (rise, over, m, col, lift = 0) => {
      const t0 = top + lift,
        half = dep / 2,
        r0 = Math.min(w / 2, half),
        ye = t0 - (rise * over) / r0;
      const E = [
          [-over, ye, over],
          [w + over, ye, over],
          [w + over, ye, -dep - over],
          [-over, ye, -dep - over],
        ],
        T1 = [r0, t0 + rise, -half],
        T2 = [w - r0, t0 + rise, -half];
      const k = Math.hypot(r0 + over, rise) / 2.4;
      for (const X of [near, far]) {
        const L1 = (w + over * 2) / 2.4,
          L2 = (dep + over * 2) / 2.4,
          i = (r0 + over) / 2.4;
        flatQ(
          [E[0], E[1], T2, T1],
          m,
          col,
          255,
          2,
          [
            [0, 0],
            [L1, 0],
            [L1 - i, k],
            [i, k],
          ],
          true,
          X,
        );
        flatQ(
          [E[2], E[3], T1, T2],
          m,
          col,
          255,
          2,
          [
            [0, 0],
            [L1, 0],
            [L1 - i, k],
            [i, k],
          ],
          true,
          X,
        );
        flatQ(
          [E[1], E[2], T2, T2],
          m,
          col,
          255,
          2,
          [
            [0, 0],
            [L2, 0],
            [L2 / 2, k],
            [L2 / 2, k],
          ],
          true,
          X,
        );
        flatQ(
          [E[3], E[0], T1, T1],
          m,
          col,
          255,
          2,
          [
            [0, 0],
            [L2, 0],
            [L2 / 2, k],
            [L2 / 2, k],
          ],
          true,
          X,
        );
      }
      if (over > 0.3) bar(-over + 0.1, w + over - 0.1, 0, over - 0.05, ye - 0.16, ye, M.PLANK, 14);
    };
    /** Flat roof behind a parapet of height `ph`, with a cornice of `steps` ledges. */
    const parapet = (ph, steps, floor = 13) => {
      const t = 0.26,
        inn = [P(t, -t), P(w - t, -t), P(w - t, -dep + t), P(t, -dep + t)],
        ring = [A, B0, C, D],
        uv = tileUV(w / 3, dep / 3);
      quad3(near, inn.map((q) => [q[0], top + 0.05, q[1]]).reverse(), M.ROOF, floor, 255, seed, uv);
      quad3(far, ring.map((q) => [q[0], top + ph * 0.8, q[1]]).reverse(), M.ROOF, floor, 255, seed, uv);
      for (let k = 0; k < 4; k++) {
        const a = ring[k],
          b = ring[(k + 1) % 4],
          c = inn[k],
          d = inn[(k + 1) % 4];
        wall(near, a[0], a[1], b[0], b[1], top, top + ph, 0, k % 2 ? ns : nm, 0, ph / FH, plain, tint, 255, seed);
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
          trim,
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
          top - 0.1 + k * 0.2,
          top + 0.1 + k * 0.2,
          M.FLAT,
          k % 2 ? 13 : trim,
        );
    };
    const chimney = (a, d, m, t, up, pots = 0) => {
      const q = P(a, -d);
      box(near, q[0] - 0.42, q[1] - 0.42, q[0] + 0.42, q[1] + 0.42, top - 0.5, top + up, mat(M.WALL, m), t);
      box(near, q[0] - 0.52, q[1] - 0.52, q[0] + 0.52, q[1] + 0.52, top + up, top + up + 0.14, M.FLAT, 13);
      for (let i = 0; i < pots; i++)
        pillar(near, q[0] - 0.26 + i * 0.26, q[1], 0.1, top + up + 0.14, top + up + 0.62, M.FLAT, 32, 5, 0.08);
    };
    const T0 = M.TILES;
    if (Z.roof === 'mansard') {
      // a steep slate skirt with dormers, and a nearly flat zinc roof on top
      const rise = 3.3,
        lean = 1.15,
        E = [
          [0, top, 0],
          [w, top, 0],
          [w, top, -dep],
          [0, top, -dep],
        ],
        I = [
          [lean * 0.4, top + rise, -lean],
          [w - lean * 0.4, top + rise, -lean],
          [w - lean * 0.4, top + rise, -dep + lean],
          [lean * 0.4, top + rise, -dep + lean],
        ],
        flatTop = seed % 2 ? 17 : 16;
      bar(-0.12, w + 0.12, 0, 0.42, top - 0.22, top + 0.1, M.FLAT, trim);
      for (const X of [near, far]) {
        for (let k = 0; k < 4; k++) {
          const j = (k + 1) % 4,
            l = (k % 2 ? dep : w) / 2.4;
          flatQ([E[k], E[j], I[j], I[k]], M.SLATE, 17, 255, 2, tileUV(l, 1.5), true, X);
        }
        flatQ([I[0], I[1], I[2], I[3]], M.ROOF, flatTop, 255, seed, tileUV(w / 3, dep / 3), true, X);
      }
      bar(lean * 0.4 - 0.05, w - lean * 0.4 + 0.05, -lean - 0.05, -lean + 0.12, top + rise - 0.08, top + rise + 0.1, M.METAL, 16);
      for (let k = 0; k < nm; k++) {
        if (nm > 3 && k % 2 && seed % 3) continue;
        const c = (k + 0.5) * mw,
          y = top + 0.35;
        flatQ(
          [
            [c - 0.72, y, 0.02],
            [c + 0.72, y, 0.02],
            [c + 0.72, y + 2.1, 0.02],
            [c - 0.72, y + 2.1, 0.02],
          ],
          mat(M.FRENCH, wallOf),
          tint,
          255,
          seed,
          [
            [0.25, 0.02],
            [0.75, 0.02],
            [0.75, 0.9],
            [0.25, 0.9],
          ],
        );
        for (const s of [-1, 1])
          flatQ(
            [
              [c + s * 0.72, y, 0.02],
              [c + s * 0.72, y, -1.0],
              [c + s * 0.72, y + 2.1, -1.0],
              [c + s * 0.72, y + 2.1, 0.02],
            ],
            M.METAL,
            16,
            255,
            0,
            undefined,
            true,
          );
        for (const s of [-1, 1])
          flatQ(
            [
              [c + s * 0.86, y + 2.02, 0.16],
              [c, y + 2.52, 0.16],
              [c, y + 2.52, -1.1],
              [c + s * 0.86, y + 2.02, -1.1],
            ],
            M.METAL,
            16,
            255,
            0,
            undefined,
            true,
          );
        flatQ(
          [
            [c - 0.72, y + 2.08, 0.03],
            [c + 0.72, y + 2.08, 0.03],
            [c, y + 2.5, 0.03],
            [c, y + 2.5, 0.03],
          ],
          M.FLAT,
          trim,
        );
      }
      chimney(0.5, dep * 0.4, 'brick', 40, rise + 1.0, 3);
      chimney(w - 0.5, dep * 0.6, 'brick', 40, rise + 1.0, 3);
    } else if (Z.roof === 'alpine') {
      gable(w * 0.3, 1.3, true, M.SLATE, R.pick([17, 39, 16]));
      if (R() < 0.8) chimney(w * R.pick([0.24, 0.76]), dep * 0.45, 'stone', 23, w * 0.3 + 0.7);
      const half = w / 2,
        r = w * 0.3;
      bar(half - 0.09, half + 0.09, 1.05, 1.23, top + r * 0.2, top + r - 0.1, M.PLANK, 14);
      bar(half - w * 0.2, half + w * 0.2, 1.05, 1.23, top + r * 0.32, top + r * 0.32 + 0.18, M.PLANK, 14);
    } else if (Z.roof === 'hip') {
      hip(Math.min(w, dep) * 0.2, 0.75, T0, roofTint);
      if (style === 'casa' && w > 9 && R() < 0.5) {
        // a little tower for the pigeons
        const q = P(w / 2, -dep / 2),
          r = 1.5,
          up = Math.min(w, dep) * 0.2 + 1.6;
        box(near, q[0] - r, q[1] - r, q[0] + r, q[1] + r, top, top + up, mat(M.SLIT, wallOf), tint, 255, seed);
        for (let k = 0; k < 4; k++) {
          const e = [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ],
            m = e[k],
            n = e[(k + 1) % 4];
          quad3(
            near,
            [
              [q[0] + n[0] * 1.85, top + up - 0.1, q[1] + n[1] * 1.85],
              [q[0] + m[0] * 1.85, top + up - 0.1, q[1] + m[1] * 1.85],
              [q[0], top + up + 0.95, q[1]],
              [q[0], top + up + 0.95, q[1]],
            ],
            T0,
            roofTint,
            255,
            2,
            tileUV(1.5, 0.9),
            true,
          );
        }
      } else if (R() < 0.6) chimney(w * R.pick([0.25, 0.75]), dep * 0.4, 'stucco', tint, 1.9);
    } else if (Z.roof === 'keep') {
      // a family tower: battlements, and sometimes a small tree on top
      parapet(1.0, 1);
      for (let a = 0.1; a < w - 0.6; a += 1.45) {
        bar(a, a + 0.75, -0.3, 0.02, top + 1.0, top + 1.75, plain, tint);
        bar(a, a + 0.75, -dep - 0.02, -dep + 0.3, top + 1.0, top + 1.75, plain, tint);
      }
    } else if (Z.roof === 'terrace' && R() < 0.62) {
      parapet(1.0, 1, R.pick([32, 33, 13]));
      if (w > 6 && R() < 0.75) {
        // shade on the roof: a pergola with vines, or a line with washing
        const a0 = 0.8,
          a1 = Math.min(w - 0.8, a0 + 4.4),
          y = top + 2.6;
        for (const [a, d] of [
          [a0, -1.2],
          [a1, -1.2],
          [a0, -4.2],
          [a1, -4.2],
        ]) {
          const q = P(a, d);
          pillar(near, q[0], q[1], 0.07, top, y, M.PLANK, 12, 4);
        }
        if (R() < 0.6)
          for (const [k, t] of [
            [0, 22],
            [0.12, R.pick([41, 22])],
          ])
            flatQ(
              [
                [a0 - 0.3, y + k, -0.9],
                [a1 + 0.3, y + k, -0.9],
                [a1 + 0.3, y + k, -4.5],
                [a0 - 0.3, y + k, -4.5],
              ],
              M.LEAF,
              t,
              255,
              (seed + k * 100) % 250,
              tileUV(1.6, 1.3),
              true,
            );
        else
          for (const d of [-1.2, -4.2])
            flatQ(
              [
                [a0, y - 1.3, d],
                [a1, y - 1.3, d],
                [a1, y - 0.2, d],
                [a0, y - 0.2, d],
              ],
              M.FLAGS,
              12,
              255,
              4,
              tileUV(5, 1),
              true,
            );
      }
      if (R() < 0.5) {
        const q = P(w * 0.75, -dep * 0.7);
        box(near, q[0] - 1.3, q[1] - 1.1, q[0] + 1.3, q[1] + 1.1, top, top + 2.3, plain, tint, 255, seed);
      }
    } else {
      // low tiled roofs with the ridge along the street
      gable(dep * 0.17, 0.55, w < 7.5 && R() < 0.2, T0, roofTint);
      if (R() < 0.6)
        chimney(w * R.pick([0.15, 0.85]), dep * R.range(0.35, 0.6), 'stucco', tint, dep * 0.17 + 0.8, R() < 0.5 ? 1 : 0);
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
      wood = town.kind === 'alpage';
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
  /** A flower tub on the sidewalk. */
  const tub = (u, v) => {
    focus(u, v);
    const y = Y + CURB;
    pillar(near, u, v, 0.36, y, y + 0.52, M.FLAT, 32, 8, 0.48);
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
        R.pick([27, 41, 43, 27, 22]),
        255,
        R.int(0, 254),
        undefined,
        true,
      );
  };
  /** A round table under a parasol. */
  const parasol = (u, v, t) => {
    focus(u, v);
    const y = Y + CURB;
    pillar(near, u, v, 0.03, y, y + 2.5, M.METAL, 12, 4);
    pillar(near, u, v, 0.45, y + 0.72, y + 0.76, M.FLAT, 12, 8);
    pillar(near, u, v, 0.03, y + 0.755, y + 0.76, M.FLAT, 12, 8, 0.45);
    for (let k = 0; k < 8; k++) {
      const p = (k / 8) * 6.2832,
        q = ((k + 1) / 8) * 6.2832;
      quad3(
        near,
        [
          [u + Math.cos(q) * 1.35, y + 2.15, v + Math.sin(q) * 1.35],
          [u + Math.cos(p) * 1.35, y + 2.15, v + Math.sin(p) * 1.35],
          [u, y + 2.62, v],
          [u, y + 2.62, v],
        ],
        M.FLAT,
        k % 2 ? t : 12,
        255,
        0,
        undefined,
        true,
      );
    }
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + u,
        c = [u + Math.cos(a) * 0.95, v + Math.sin(a) * 0.95];
      box(near, c[0] - 0.2, c[1] - 0.2, c[0] + 0.2, c[1] + 0.2, y + 0.42, y + 0.47, M.PLANK, t, 255, 0, true);
      const d = [Math.cos(a) * 0.2, Math.sin(a) * 0.2];
      quad3(
        near,
        [
          [c[0] + d[0] - d[1], y + 0.42, c[1] + d[1] + d[0]],
          [c[0] + d[0] + d[1], y + 0.42, c[1] + d[1] - d[0]],
          [c[0] + d[0] * 1.2 + d[1], y + 0.92, c[1] + d[1] * 1.2 - d[0]],
          [c[0] + d[0] * 1.2 - d[1], y + 0.92, c[1] + d[1] * 1.2 + d[0]],
        ],
        M.PLANK,
        t,
        255,
        0,
        undefined,
        true,
      );
      for (const e of [-1, 1]) pillar(near, c[0] + d[1] * e * 0.85, c[1] - d[0] * e * 0.85, 0.02, y, y + 0.42, M.METAL, 15, 3);
    }
    const [px, pz] = W(u, v);
    colliders.push([px, pz, 0.5, 0.5, 0, y, y + 1.1, 1]);
  };
  /** Pennants in the colors of the country, washing, or lights between two points high above the ground. */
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
          [c[0], y0 + s(t0) - (kind === 'washing' ? 0.95 : 0.4), c[1]],
          [d[0], y0 + s(t1) - (kind === 'washing' ? 0.95 : 0.4), d[1]],
          [d[0], y0 + s(t1), d[1]],
          [c[0], y0 + s(t0), c[1]],
        ],
        M.FLAGS,
        kind === 'it' ? 42 : kind === 'fr' ? 30 : 24,
        255,
        kind === 'washing' ? 4 : kind === 'bulbs' ? 0 : 2,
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
    const K = kindAt((u0 + u1) / 2, (v0 + v1) / 2);
    const core = K.dense || ring <= 1;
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
        lamp(p[0] + du * a + inU * 0.45, p[1] + dv * a + inV * 0.45, -inU, -inV, town.kind === 'riviera' && k % 2 === 0);
        if (core && R() < 0.5) tub(p[0] + du * (a + 5) + inU * 0.6, p[1] + dv * (a + 5) + inV * 0.6);
        // street trees
        if (core && K.lane && a + 14 < l - 6 && R() < (K.lane === 'plane' ? 0.42 : 0.6))
          spots.trees.push([
            ...W(p[0] + du * (a + 14) + inU * 0.75, p[1] + dv * (a + 14) + inV * 0.75),
            town.kind === 'riviera' && k % 2 ? 'palm' : K.lane,
          ]);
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
            const here = kindAt(u, v);
            spots.trees.push([...W(u + 2.5, v - 1), here.trees[i % 2]]);
            if (i % 2) bench(u, v, a);
            else parasol(u, v, here.land === 'fr' ? 30 : 36);
          }
        }
      spots.plaza = [...W(cu, cv), y, town.rot, rr];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832;
        lamp(cu + Math.cos(a) * 11, cv + Math.sin(a) * 11, Math.cos(a), Math.sin(a));
      }
      focus(cu, cv);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.7854,
          q = [cu + Math.cos(a) * rr * 0.42, cv + Math.sin(a) * rr * 0.42],
          st = kindAt(...q).street;
        if (st) garland([cu, cv], q, y + 5.4, 0.9, st === 'washing' ? 'it' : st);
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
    const depth = clamp((Math.min(u1 - u0, v1 - v0) - S * 2) * 0.28, 7, K.dense ? 14 : 11);
    const fl = town.floors;
    const iu0 = u0 + S,
      iu1 = u1 - S,
      iv0 = v0 + S,
      iv1 = v1 - S;
    const side = (pu, pv, du, dv, nu2, nv2, len) => {
      if (yard) {
        // detached houses, set back behind a lawn
        const n = Math.max(1, Math.floor(len / 18));
        for (let i = 0; i < n; i++) {
          const style = pickStyle(K.edge),
            w = R.int(3, 4) * MOD,
            slot = len / n,
            dp = Math.min(depth, 9.5),
            back = R.range(1.6, 3.2),
            a = i * slot + Math.max(0, (slot - w) * R.range(0.3, 0.7));
          if (w > slot + 0.5) continue;
          const u = pu + du * a - nu2 * back,
            v = pv + dv * a - nv2 * back;
          focus(u + (du * w) / 2, v + (dv * w) / 2);
          house(u, v, du, dv, nu2, nv2, w, dp, R.int(Math.min(2, fl[0]), Math.min(2, fl[1])), style, K.land);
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
        let w = R.int(2, style === 'boulevard' || style === 'palazzo' ? 5 : 3) * MOD;
        if (style === 'alpine') w = MOD * R.int(3, 4);
        if (style === 'tower') w = MOD * 2;
        if (len - a - w < 5.5) w = len - a;
        w = Math.min(w, 21);
        const u = pu + du * a,
          v = pv + dv * a;
        focus(u + (du * w) / 2, v + (dv * w) / 2);
        if (R() < 0.05 && a > 1) {
          spots.trees.push([...W(u + (du * w) / 2 - nu2 * 4, v + (dv * w) / 2 - nv2 * 4), R.pick(K.trees)]);
        } else {
          const thin = style === 'tower' && w < MOD * 2.6;
          house(
            u,
            v,
            du,
            dv,
            nu2,
            nv2,
            w - (style === 'alpine' ? 1.1 : 0.02),
            thin ? w : depth * R.range(0.9, 1),
            R.int(fl[0], fl[1]),
            style === 'tower' && !thin ? 'borgo' : style,
            K.land,
          );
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
  // pennants and washing over the streets, parked cars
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
    const K = kindAt(...mid);
    if (K.street && close && R() < 0.62)
      for (let s = 14; s < l - 12; s += R.range(9, 14)) {
        const u = A[0] + du * s,
          v = A[1] + dv * s,
          o = R.range(-3, 3);
        focus(u, v);
        garland(
          [u - nu * hw, v - nv * hw],
          [u + nu * hw + du * o, v + nv * hw + dv * o],
          Y + (K.street === 'washing' ? 7.4 : 5.7) + R() * 0.6,
          0.7,
          K.street,
        );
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
