// Builds streets of houses, sidewalks and street furniture for one town: beach towers, lace terraces, country pubs, houses on stilts and
// houses underground. Pure JS, runs in the world worker.
import { rng, clamp, lerp, hashString } from '../core/math.js';
import { layoutTown, SIDEWALK, CURB } from './towns.js';

// Surface codes shared with render/townmat.js. 0-15 address painted facade tiles.
export const M = {
  DOOR: 0,
  SHOP: 1,
  CAFE: 2,
  SASH: 3,
  LACE: 4,
  BLIND: 5,
  ARCHWIN: 6,
  WALL: 7,
  BALCONY: 8,
  GLASS: 9,
  GARAGE: 10,
  LOUVER: 11,
  IRON: 12,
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
export const WALLS = { stucco: 0, brick: 1, ashlar: 2, boards: 3, stone: 4, worn: 5, batten: 6, tin: 7 };
export const PAL = [
  '#f3ead2', // 0 cream
  '#e2b45a', // 1 ochre
  '#c9744a', // 2 terracotta
  '#a14a34', // 3 brick red
  '#e8a9a4', // 4 galah
  '#f0b184', // 5 apricot
  '#a9b99a', // 6 gum green
  '#f5df9a', // 7 pale yellow
  '#e6cf9c', // 8 sand
  '#b9a5c8', // 9 lilac
  '#d2b27c', // 10 sandstone
  '#b9dccb', // 11 mint
  '#f9f7f0', // 12 white
  '#cfc8b8', // 13 concrete
  '#5a4030', // 14 dark wood
  '#26242a', // 15 iron
  '#a7b0b2', // 16 zinc
  '#474d5a', // 17 slate
  '#b98a3e', // 18 brass
  '#2d5a45', // 19 bottle green
  '#ece3cc', // 20 linen
  '#a4512f', // 21 dark tile
  '#4f6b45', // 22 leaf
  '#e6d3a6', // 23 limestone
  '#ffd08a', // 24 lamp
  '#ff9a55', // 25 warm bulb
  '#5fd0e0', // 26 pool
  '#e2453f', // 27 geranium
  '#8a6240', // 28 hardwood
  '#b5ad9c', // 29 curb
  '#3f6f9a', // 30 blue
  '#a9d3e4', // 31 pale blue
  '#c8683f', // 32 tile
  '#b0533c', // 33 painted iron red
  '#7e8f86', // 34 painted iron green
  '#9b7a54', // 35 honey
  '#b8342c', // 36 red cloth
  '#2f5f86', // 37 navy cloth
  '#f3b92e', // 38 wattle
  '#8a7f70', // 39 weathered wood
  '#b4552f', // 40 red earth
  '#c94f9a', // 41 bougainvillea
  '#2f7d4f', // 42 green cloth
  '#8d7cc0', // 43 jacaranda
  '#d9ded8', // 44 pale concrete
  '#c98a6a', // 45 dug earth
  '#e78fa8', // 46 pink cloth
  '#6f8f95', // 47 blue gray
];
/** Colors of doors, window frames and shop fronts. A house keeps the number of its color in the upper half of its seed: 0-7 inland, 8-15 by the sea. */
export const SHUTTERS = [
  '#2d5a45',
  '#7c2f2a',
  '#ece3cc',
  '#4a5a66',
  '#8a5a34',
  '#26406b',
  '#a3672f',
  '#5f7a5c',
  '#3fa7a5',
  '#f3c931',
  '#e78fa8',
  '#2f6fae',
  '#f7f4ec',
  '#e8702a',
  '#6fb3cf',
  '#4f9a7a',
];
/** The look of each kind of town: which houses stand near the middle and at the edge, in which colors, and what hangs over the street. */
const KINDS = {
  // towers with a view of other towers
  beachcity: {
    land: 'sea',
    core: [
      ['tower', 9],
      ['flats', 3],
    ],
    edge: [
      ['flats', 5],
      ['shack', 5],
    ],
    trees: ['palm', 'palm', 'norfolk', 'pandanus'],
    lane: 'palm',
    street: 'bulbs',
  },
  // iron lace on every balcony, coffee behind every door
  lace: {
    land: 'inland',
    core: [
      ['terrace', 8],
      ['shoprow', 3],
      ['warehouse', 2],
    ],
    edge: [
      ['bungalow', 6],
      ['terrace', 4],
    ],
    trees: ['jacaranda', 'gum', 'fig'],
    lane: 'jacaranda',
    dense: true,
    street: 'bulbs',
  },
  limestone: {
    land: 'sea',
    core: [
      ['limestone', 8],
      ['pub', 1.6],
      ['shoprow', 2],
    ],
    edge: [
      ['limestone', 6],
      ['bungalow', 3],
    ],
    trees: ['norfolk', 'norfolk', 'banksia', 'gum'],
    lane: 'norfolk',
    street: 'bunting',
  },
  country: {
    land: 'inland',
    core: [
      ['shoprow', 8],
      ['pub', 2.4],
    ],
    edge: [
      ['weatherboard', 6],
      ['bungalow', 3],
    ],
    trees: ['gum', 'gum', 'jacaranda', 'wattle'],
    lane: 'jacaranda',
    street: 'bunting',
  },
  // pearl money and corrugated iron
  tin: {
    land: 'sea',
    core: [
      ['tinhouse', 6],
      ['shoprow', 4],
      ['pub', 1],
    ],
    edge: [['tinhouse', 10]],
    trees: ['boab', 'palm', 'palm', 'ghostgum'],
    lane: 'palm',
    street: 'bulbs',
  },
  // the floor starts where the flood stops
  stilts: {
    land: 'sea',
    core: [
      ['stilt', 5],
      ['shoprow', 5],
      ['pub', 1],
    ],
    edge: [['stilt', 10]],
    trees: ['palm', 'pandanus', 'fig', 'palm'],
    lane: 'palm',
    street: 'bunting',
  },
  outback: {
    land: 'inland',
    core: [
      ['homestead', 5],
      ['shoprow', 4],
      ['pub', 3],
    ],
    edge: [['homestead', 10]],
    trees: ['ghostgum', 'mulga', 'mulga'],
    street: 'bunting',
  },
  // most of the town is under the lawn
  dugout: {
    land: 'inland',
    core: [
      ['dugout', 7],
      ['shoprow', 3],
    ],
    edge: [['dugout', 10]],
    trees: ['mulga', 'mulga'],
    street: 'bulbs',
  },
};
/**
 * How each style builds. `wall` and `tint` = materials and colors to pick from, `win` = windows of the upper floors with weights,
 * `ground` = what the street level is made of, `roof` = kind and colors of the roof, `porch` = a veranda along the street:
 * { out, floors, lace, rail }, `lift` = meters of stilts under the house, `low` = never more floors than this.
 */
const STYLES = {
  tower: {
    wall: ['stucco'],
    tint: [12, 12, 44, 31, 5, 20, 11, 4],
    win: [
      [M.BALCONY, 8],
      [M.GLASS, 3],
    ],
    ground: 'lobby',
    roof: 'crown',
    towers: true,
  },
  flats: {
    wall: ['stucco', 'brick'],
    tint: [12, 11, 4, 5, 7, 31],
    win: [
      [M.BALCONY, 6],
      [M.BLIND, 4],
    ],
    ground: 'garage',
    roof: 'flat',
    low: 4,
  },
  shack: {
    wall: ['batten', 'boards'],
    tint: [11, 31, 12, 7, 4, 6],
    win: [
      [M.LOUVER, 5],
      [M.BLIND, 4],
    ],
    ground: 'home',
    roof: 'hip',
    iron: [16, 33, 34, 12],
    porch: { out: 1.9, rail: 0 },
    low: 1,
  },
  terrace: {
    wall: ['stucco', 'brick', 'stucco'],
    tint: [0, 20, 10, 3, 47, 4, 6],
    win: [[M.LACE, 1]],
    ground: 'home',
    roof: 'pediment',
    iron: [16, 16, 33],
    porch: { out: 1.8, floors: 2, lace: true, rail: 3 },
    narrow: true,
  },
  warehouse: {
    wall: ['brick', 'stone'],
    tint: [3, 2, 47],
    win: [[M.ARCHWIN, 1]],
    ground: 'mixed',
    roof: 'gable',
    iron: [16],
  },
  shoprow: {
    wall: ['stucco', 'brick', 'boards'],
    tint: [0, 7, 4, 3, 11, 20, 1],
    win: [
      [M.SASH, 6],
      [M.BLIND, 2],
    ],
    ground: 'shops',
    roof: 'stepped',
    iron: [16],
    porch: { out: 2.3, rail: 0, shop: true },
    low: 2,
  },
  bungalow: {
    wall: ['brick', 'brick', 'stucco'],
    tint: [3, 2, 10, 0],
    win: [
      [M.SASH, 6],
      [M.BLIND, 4],
    ],
    ground: 'home',
    roof: 'tiles',
    porch: { out: 1.7, rail: 0 },
    low: 1,
    green: 0.4,
  },
  limestone: {
    wall: ['ashlar', 'stone', 'ashlar'],
    tint: [23, 23, 8, 10],
    win: [
      [M.SASH, 6],
      [M.ARCHWIN, 3],
    ],
    ground: 'mixed',
    roof: 'hip',
    iron: [16, 16, 33, 34],
    porch: { out: 2.0, floors: 1, rail: 3, chance: 0.6 },
    low: 2,
  },
  pub: {
    wall: ['brick', 'stucco', 'ashlar'],
    tint: [3, 0, 10, 1],
    win: [
      [M.LACE, 6],
      [M.SASH, 3],
    ],
    ground: 'pub',
    roof: 'hip',
    iron: [33, 16, 34],
    porch: { out: 2.4, floors: 2, lace: true, rail: 3 },
    more: 1,
    low: 2,
    wide: true,
  },
  weatherboard: {
    wall: ['boards'],
    tint: [12, 20, 31, 6, 7, 4],
    win: [[M.SASH, 1]],
    ground: 'home',
    roof: 'gable',
    iron: [33, 16, 34],
    porch: { out: 1.9, rail: 1 },
    low: 1,
    green: 0.3,
  },
  tinhouse: {
    wall: ['tin'],
    tint: [12, 16, 20, 34],
    win: [
      [M.LOUVER, 6],
      [M.BLIND, 3],
    ],
    ground: 'home',
    roof: 'hip',
    iron: [33, 33, 16, 34],
    porch: { out: 2.2, rail: 1 },
    low: 1,
  },
  stilt: {
    wall: ['boards'],
    tint: [12, 20, 31, 11, 7, 4],
    win: [
      [M.SASH, 5],
      [M.LOUVER, 4],
    ],
    ground: 'home',
    roof: 'hip',
    iron: [16, 33, 34, 16],
    porch: { out: 2.0, rail: 1, lace: true },
    lift: 2.4,
    low: 1,
  },
  homestead: {
    wall: ['tin', 'stone', 'boards'],
    tint: [16, 10, 20, 40],
    win: [[M.SASH, 1]],
    ground: 'home',
    roof: 'hip',
    iron: [16, 33],
    porch: { out: 2.4, rail: 0 },
    low: 1,
  },
  dugout: {
    wall: ['stone', 'stucco'],
    tint: [45, 40, 8],
    win: [[M.LOUVER, 1]],
    ground: 'home',
    roof: 'mound',
    porch: { out: 1.8, rail: 0, chance: 0.7 },
    iron: [16],
    low: 1,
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
  // the festival is a town without houses: world/fair.js fills its blocks
  if (town.kind === 'fair')
    return {
      id: town.id,
      tiles: [],
      lamps: [],
      colliders: [],
      paths: [],
      spots: { trees: [], parked: [], stalls: [] },
      y: town.padY,
      buffers: [],
    };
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
    out = null,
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
    // roofs and awnings are lit from above, whichever way their corners run
    let turn = two && n[1] < 0 ? -1 : 1;
    if (two && out && Math.abs(n[1]) < 0.3 * l) {
      const [ox, oz] = N(out[0], out[1]);
      turn = n[0] * ox + n[2] * oz < 0 ? -1 : 1;
    }
    n = n.map((x) => (x * turn) / l);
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
  /** The look of the town at a point, which changes in the middle of a town that belongs to two countries. */
  const kindAt = (u, v) => {
    return KINDS[town.kind] || KINDS.country;
  };
  const pickStyle = (list) => R.weighted(list, (q) => q[1])[0];
  const mat = (m, wall) => m + 32 * (WALLS[wall] || 0);

  /**
   * One building. (u,v) is the left end of its street front, (du,dv) runs along the front, (nu,nv) points at the street.
   * `style` decides walls, windows, roof and everything that is nailed to the outside, `land` the color of the shutters.
   */
  const house = (u, v, du, dv, nu, nv, w, dep, floors, style, land, yardless = true) => {
    const Z = STYLES[style],
      seed = (R.int(0, 7) + (land === 'sea' ? 8 : 0)) * 16 + R.int(0, 14),
      nm = Math.max(1, Math.round(w / MOD)),
      mw = w / nm;
    const P = (a, d) => [u + du * a + nu * d, v + dv * a + nv * d];
    floors = Math.min(Z.low || 99, floors + (Z.more || 0));
    if (Z.towers) floors = Math.max(floors, R.int(7, 12));
    const wallOf = R.pick(Z.wall),
      tint = R.pick(Z.tint),
      foot = wallOf,
      footTint = tint,
      trim = tint === 0 || tint === 20 || tint === 12 ? 13 : R.pick([0, 20, 12]),
      roofTint = Z.iron ? R.pick(Z.iron) : 32;
    const h = floors * FH,
      y0 = Y + CURB + (Z.lift || 0),
      top = y0 + h;
    const A = P(0, 0),
      B0 = P(w, 0),
      C = P(w, -dep),
      D = P(0, -dep);
    const code = (m, f) => mat(m, f === 0 ? foot : wallOf),
      tintAt = (f) => (f === 0 ? footTint : tint),
      // some plastered houses have a darker band at the foot of the wall
      band = wallOf === 'stucco' && seed % 3 === 0 ? 13 : 255;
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
        [nu, nv],
      );
    /** Lettering between a0 and a1, readable from the street (house fronts run from right to left). */
    const sign = (a0, a1, ya, yb, d, k) =>
      flatQ(
        [
          [a1, ya, d],
          [a0, ya, d],
          [a0, yb, d],
          [a1, yb, d],
        ],
        M.SIGN,
        0,
        255,
        k,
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
      else if (G === 'mixed') m = k === doorI ? M.DOOR : R() < 0.44 ? M.SHOP : R() < 0.3 ? M.CAFE : M.SASH;
      else if (G === 'lobby') m = k === doorI ? M.DOOR : R() < 0.5 ? M.GLASS : R() < 0.5 ? M.CAFE : M.SHOP;
      else if (G === 'garage') m = k === doorI ? M.DOOR : R() < 0.5 ? M.GARAGE : M.BLIND;
      else if (G === 'pub') m = k === doorI ? M.DOOR : R() < 0.5 ? M.CAFE : M.SASH;
      else m = k === doorI ? M.DOOR : pickStyle(Z.win) === M.LACE ? M.SASH : pickStyle(Z.win);
      ground.push(m);
    }
    const cloth = R.pick([36, 37, 42, 38, 46, 19]);
    const main = Z.win[0][0];
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < nm; k++) {
        const y = y0 + f * FH,
          a0 = k * mw,
          a1 = (k + 1) * mw;
        let m = f ? pickStyle(Z.win) : ground[k];
        // a tower keeps one kind of window in every column
        if (Z.towers && f) m = (seed + k * 3) % 5 < 3 ? main : M.GLASS;
        F(a0, a1, f, m);
        if (!f) {
          if ((m === M.SHOP || m === M.CAFE) && !Z.porch && R() < 0.82) awning(a0 + 0.1, a1 - 0.1, y, cloth);
          if (m === M.SHOP || (m === M.CAFE && R() < 0.7)) sign(a0 + 0.2, a1 - 0.2, y + 3.0, y + 3.44, 0.07, R.int(0, 15));
          continue;
        }
        if (Z.towers && m === M.BALCONY && f > 1 && (seed + k) % 2)
          bar(a0 + 0.12, a1 - 0.12, 0, 1.0, y - 0.1, y + 0.08, M.FLAT, 12);
      }
    if (Z.towers) {
      // fins that run all the way up, and a deck over the shops
      const fin = R.pick([12, 44, tint, 31]);
      for (let k = 0; k <= nm; k += Math.max(1, nm - 1 - (seed % 2)))
        bar(k * mw - 0.16, k * mw + 0.16, 0, 1.12, y0 + FH, top + 0.6, M.FLAT, fin);
      bar(-0.05, w + 0.05, 0, 1.6, y0 + FH - 0.2, y0 + FH + 0.12, M.FLAT, 12);
    }
    if (Z.lift) {
      // stumps, shade and a flight of stairs
      const g = Y + CURB;
      for (const d of [-0.3, -dep / 2, -dep + 0.3])
        for (let k = 0; k <= nm; k++) {
          const q = P(clamp(k * mw, 0.2, w - 0.2), d);
          pillar(near, q[0], q[1], 0.12, g, y0, M.PLANK, 39, 4);
        }
      bar(-0.05, w + 0.05, -dep, 0.05, y0 - 0.22, y0, M.PLANK, 39);
      const a = clamp(doorI * mw + mw / 2, 1, w - 1),
        n = 9;
      for (let k = 0; k < n; k++)
        bar(
          a - 0.6,
          a + 0.6,
          2.0 + k * 0.27,
          2.3 + k * 0.27,
          y0 - 0.2 - (k * Z.lift) / n,
          y0 - 0.08 - (k * Z.lift) / n,
          M.PLANK,
          28,
        );
    }
    const V = Z.porch && (!Z.porch.chance || R() < Z.porch.chance) ? Z.porch : null;
    if (V) {
      // a veranda: posts, an iron roof that bends down, lace under the edge, rails above
      const out = Z.lift ? V.out : Math.min(V.out, yardless ? 2.3 : V.out),
        lv = Math.min(V.floors || 1, floors),
        ptint = R.pick([12, 12, 20, 19]);
      for (let f = 0; f < lv; f++) {
        const fy = y0 + f * FH,
          lastF = f === lv - 1,
          hi = fy + (lastF ? 3.1 : FH - 0.14);
        if (f || Z.lift) bar(-0.04, w + 0.04, 0, out, fy - 0.14, fy + 0.04, M.PLANK, 28);
        for (let k = 0; k <= nm; k++) {
          if (V.shop && nm > 2 && k % 2 && k < nm) continue;
          const q = P(clamp(k * mw, 0.08, w - 0.08), out - 0.1);
          pillar(near, q[0], q[1], 0.055, f || Z.lift ? fy : Y + CURB, hi - (lastF ? 0.52 : 0), M.METAL, ptint, 5);
        }
        const eave = lastF ? hi - 0.62 : hi;
        if (V.lace)
          flatQ(
            [
              [0, eave - 0.52, out - 0.1],
              [w, eave - 0.52, out - 0.1],
              [w, eave, out - 0.1],
              [0, eave, out - 0.1],
            ],
            M.FLAGS,
            ptint,
            255,
            6,
            tileUV(w / 0.9, 1),
            true,
          );
        if (f || Z.lift) {
          const rail = V.rail || 3,
            n = Math.max(1, Math.round(w / 1.6));
          flatQ(
            [
              [0, fy + 0.02, out - 0.1],
              [w, fy + 0.02, out - 0.1],
              [w, fy + 1.0, out - 0.1],
              [0, fy + 1.0, out - 0.1],
            ],
            M.FLAGS,
            rail === 1 ? ptint : 15,
            255,
            rail,
            tileUV(n, 1),
            true,
          );
          for (const e of [0.05, w - 0.05])
            flatQ(
              [
                [e, fy + 0.02, 0],
                [e, fy + 0.02, out - 0.1],
                [e, fy + 1.0, out - 0.1],
                [e, fy + 1.0, 0],
              ],
              M.FLAGS,
              rail === 1 ? ptint : 15,
              255,
              rail,
              tileUV(Math.max(0.5, out / 1.6), 1),
              true,
            );
        }
        if (lastF) {
          const m1 = out * 0.55;
          for (const X of [near, far]) {
            flatQ(
              [
                [-0.1, hi - 0.62, out],
                [w + 0.1, hi - 0.62, out],
                [w + 0.1, hi - 0.16, m1],
                [-0.1, hi - 0.16, m1],
              ],
              M.IRON,
              Z.iron ? roofTint : 16,
              255,
              2,
              tileUV(w / 2.4, 0.5),
              true,
              X,
            );
            flatQ(
              [
                [-0.1, hi - 0.16, m1],
                [w + 0.1, hi - 0.16, m1],
                [w + 0.1, hi + 0.1, 0.02],
                [-0.1, hi + 0.1, 0.02],
              ],
              M.IRON,
              Z.iron ? roofTint : 16,
              255,
              2,
              tileUV(w / 2.4, 0.5),
              true,
              X,
            );
          }
          // the shop has its name on the edge of the roof
          if (V.shop) sign(w * 0.2, w * 0.8, hi - 0.62, hi + 0.06, out + 0.03, R.int(0, 15));
        }
      }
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
      blind = Z.towers ? M.BLIND : M.WALL;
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
            code(f ? main : ground[0], f),
            tintAt(f),
            255,
            seed,
          );
      for (const [p, q, n, m] of [
        [B0, C, ns, blind],
        [C, D, nm, main],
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
    const small = Math.min(w, dep);
    if (Z.roof === 'crown') {
      // a tower ends in a smaller box, a mast and a red light
      parapet(1.1, 1, 44);
      const q0 = P(w * 0.24, -dep * 0.24),
        q1 = P(w * 0.76, -dep * 0.76),
        up = 3 + (seed % 4);
      for (const X of [near, far])
        box(
          X,
          Math.min(q0[0], q1[0]),
          Math.min(q0[1], q1[1]),
          Math.max(q0[0], q1[0]),
          Math.max(q0[1], q1[1]),
          top,
          top + up,
          seed % 3 ? M.FLAT : mat(M.GLASS, 'stucco'),
          seed % 3 ? 44 : 12,
          255,
          seed,
        );
      const m = P(w / 2, -dep / 2);
      if (floors > 9) {
        pillar(near, m[0], m[1], 0.12, top + up, top + up + 6, M.METAL, 12, 5, 0.04);
        box(near, m[0] - 0.18, m[1] - 0.18, m[0] + 0.18, m[1] + 0.18, top + up + 6, top + up + 6.3, M.NEON, 27);
      }
      if (floors > 5 && seed % 2)
        // the name of the building, lit, on the edge of the roof
        sign(w * 0.2, w * 0.8, top + 1.1, top + 1.1 + w * 0.15, 0.1, seed % 16);
    } else if (Z.roof === 'flat') {
      parapet(0.7, 1, 13);
      if (R() < 0.6) {
        const q = P(w * 0.7, -dep * 0.6);
        pillar(near, q[0], q[1], 0.9, top, top + 1.5, M.METAL, 16, 8);
      }
    } else if (Z.roof === 'pediment') {
      // a high front wall hides the iron roof behind it; urns and a small gable on top
      gable(dep * 0.16, 0.05, false, M.IRON, roofTint);
      const ph = 1.5;
      bar(0, w, -0.24, 0.02, top, top + ph, M.FLAT, tint);
      bar(-0.08, w + 0.08, 0, 0.26, top + ph - 0.12, top + ph + 0.1, M.FLAT, trim);
      bar(-0.05, w + 0.05, 0, 0.16, top - 0.1, top + 0.08, M.FLAT, trim);
      flatQ(
        [
          [w * 0.28, top + ph + 0.1, 0.06],
          [w * 0.72, top + ph + 0.1, 0.06],
          [w * 0.5, top + ph + 1.0, 0.06],
          [w * 0.5, top + ph + 1.0, 0.06],
        ],
        M.FLAT,
        tint,
        255,
        0,
        undefined,
        true,
      );
      for (const a of [0.2, w - 0.2]) {
        const q = P(a, 0.05);
        pillar(near, q[0], q[1], 0.1, top + ph + 0.1, top + ph + 0.62, M.FLAT, trim, 6, 0.2);
      }
      for (const e of [0.03, w - 0.03]) chimney(e < 1 ? 0.45 : w - 0.45, dep * 0.45, 'brick', 3, dep * 0.16 + 1.1, 2);
    } else if (Z.roof === 'stepped') {
      // the shop front is taller than the shop
      gable(dep * 0.13, 0.1, false, M.IRON, roofTint);
      const ph = R.range(1.0, 1.9);
      bar(0, w, -0.2, 0.02, top, top + ph * 0.6, plain, tint);
      bar(w * 0.18, w * 0.82, -0.2, 0.03, top + ph * 0.6, top + ph, plain, tint);
      bar(w * 0.18 - 0.05, w * 0.82 + 0.05, -0.24, 0.1, top + ph, top + ph + 0.12, M.FLAT, trim);
      for (const [a, b] of [
        [-0.03, w * 0.18],
        [w * 0.82, w + 0.03],
      ])
        bar(a, b, -0.24, 0.1, top + ph * 0.6, top + ph * 0.6 + 0.1, M.FLAT, trim);
      sign(w * 0.22, w * 0.78, top - 0.3, top - 0.3 + w * 0.13, 0.05, R.int(0, 15));
    } else if (Z.roof === 'mound') {
      // earth on three sides and on top; a pipe for the air
      const o = 3.0,
        ye = Y + 0.02,
        E = [
          [-o, ye, -0.1],
          [w + o, ye, -0.1],
          [w + o, ye, -dep - o],
          [-o, ye, -dep - o],
        ],
        I = [
          [0.4, top + 0.7, -0.4],
          [w - 0.4, top + 0.7, -0.4],
          [w - 0.8, top + 1.5, -dep * 0.6],
          [0.8, top + 1.5, -dep * 0.6],
        ];
      for (const X of [near, far]) {
        flatQ([[0, top, 0.1], [w, top, 0.1], I[1], I[0]], M.ROOF, 45, 255, seed, tileUV(w / 3, 0.5), true, X);
        flatQ([I[0], I[1], I[2], I[3]], M.ROOF, 45, 255, seed, tileUV(w / 3, dep / 3), true, X);
        for (const [a, b, c, d] of [
          [E[1], E[2], I[2], I[1]],
          [E[2], E[3], I[3], I[2]],
          [E[3], E[0], I[0], I[3]],
        ])
          flatQ([a, b, c, d], M.ROOF, 45, 255, seed, tileUV(dep / 3, 2), true, X);
        flatQ([[-o, ye, -0.1], [0, ye, 0], [0, top, 0], I[0]], M.ROOF, 45, 255, seed, tileUV(1, 1), true, X);
        flatQ([[w, ye, 0], [w + o, ye, -0.1], I[1], [w, top, 0]], M.ROOF, 45, 255, seed, tileUV(1, 1), true, X);
      }
      const q = P(w * 0.6, -dep * 0.5);
      pillar(near, q[0], q[1], 0.2, top + 1, top + 2.6, M.METAL, 16, 6);
    } else if (Z.roof === 'gable') {
      gable(small * 0.22, 0.6, R() < 0.5, M.IRON, roofTint);
      if (R() < 0.6) chimney(w * R.pick([0.2, 0.8]), dep * 0.45, 'brick', 3, small * 0.22 + 0.7, 1);
    } else {
      const tiled = Z.roof === 'tiles',
        up = small * (tiled ? 0.24 : 0.27),
        r0 = small / 2;
      hip(up, 0.7, tiled ? M.TILES : M.IRON, tiled ? 32 : roofTint);
      if (R() < 0.38 && w > 7) {
        // somebody did the sums: panels on the roof
        const at = (a, k) => [a, top + up * k + 0.09, -r0 * k],
          a0 = w / 2 - Math.min(2.7, w * 0.22),
          a1 = w / 2 + Math.min(2.7, w * 0.22);
        flatQ([at(a0, 0.22), at(a1, 0.22), at(a1, 0.7), at(a0, 0.7)], mat(M.GLASS, 'stucco'), 30, 255, seed, tileUV(1, 1), true);
      }
      if (R() < 0.55) chimney(w * R.pick([0.25, 0.75]), dep * 0.4, 'brick', 3, small * 0.2 + 0.9, 1);
    }
    if (!yardless && Z.iron && !Z.lift && R() < 0.5) {
      // rain water, in case there is rain
      const q = P(w + 1.5, -dep * 0.6);
      pillar(near, q[0], q[1], 1.15, Y, Y + 2.3, M.IRON, R.pick([16, 34, 20]), 10);
      pillar(near, q[0], q[1], 1.18, Y + 2.3, Y + 2.6, M.IRON, 16, 10, 0.1);
      const [tx, tz] = W(q[0], q[1]);
      colliders.push([tx, tz, 1.1, 1.1, 0, Y, Y + 2.4, 0]);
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
      wood = town.kind === 'outback' || town.kind === 'dugout';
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
  /** A rotary clothesline. Every back yard has one. */
  const clothesline = (u, v) => {
    focus(u, v);
    pillar(near, u, v, 0.05, Y, Y + 2.2, M.METAL, 16, 5);
    const a0 = R() * 1.5,
      r = 1.7;
    for (let k = 0; k < 4; k++) {
      const a = a0 + (k * Math.PI) / 2,
        b = a + Math.PI / 2,
        p = [u + Math.cos(a) * r, v + Math.sin(a) * r],
        q = [u + Math.cos(b) * r, v + Math.sin(b) * r];
      quad3(
        near,
        [
          [u, Y + 1.95, v],
          [p[0], Y + 2.1, p[1]],
          [p[0], Y + 2.16, p[1]],
          [u, Y + 2.03, v],
        ],
        M.METAL,
        16,
        255,
        0,
        undefined,
        true,
      );
      quad3(
        near,
        [
          [p[0], Y + 1.05, p[1]],
          [q[0], Y + 1.05, q[1]],
          [q[0], Y + 2.12, q[1]],
          [p[0], Y + 2.12, p[1]],
        ],
        M.FLAGS,
        12,
        255,
        4,
        [
          [k * 5, 0],
          [k * 5 + 4, 0],
          [k * 5 + 4, 1],
          [k * 5, 1],
        ],
        true,
      );
    }
  };
  /** Power poles along one side of a street, with three wires that sag. */
  const poles = (A, B) => {
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]),
      n = Math.max(1, Math.round(l / 38)),
      du = (B[0] - A[0]) / l,
      dv = (B[1] - A[1]) / l;
    for (let k = 0; k <= n; k++) {
      const u = lerp(A[0], B[0], k / n),
        v = lerp(A[1], B[1], k / n),
        y = Y + CURB;
      focus(u, v);
      pillar(near, u, v, 0.13, y - 0.3, y + 8.8, M.PLANK, 39, 6, 0.09);
      quad3(
        near,
        [
          [u + dv * 1.0, y + 8.1, v - du * 1.0],
          [u - dv * 1.0, y + 8.1, v + du * 1.0],
          [u - dv * 1.0, y + 8.26, v + du * 1.0],
          [u + dv * 1.0, y + 8.26, v - du * 1.0],
        ],
        M.PLANK,
        39,
        255,
        0,
        undefined,
        true,
      );
      const [px, pz] = W(u, v);
      colliders.push([px, pz, 0.16, 0.16, 0, y, y + 8, 1]);
      if (k === n) break;
      const u1 = lerp(A[0], B[0], (k + 1) / n),
        v1 = lerp(A[1], B[1], (k + 1) / n);
      for (const o of [-0.9, 0.05, 0.9])
        for (let i = 0; i < 4; i++) {
          const h = (t) => y + 8.32 - Math.sin(t * Math.PI) * 0.8,
            t0 = i / 4,
            t1 = (i + 1) / 4;
          quad3(
            near,
            [
              [lerp(u, u1, t0) + dv * o, h(t0), lerp(v, v1, t0) - du * o],
              [lerp(u, u1, t1) + dv * o, h(t1), lerp(v, v1, t1) - du * o],
              [lerp(u, u1, t1) + dv * o, h(t1) + 0.035, lerp(v, v1, t1) - du * o],
              [lerp(u, u1, t0) + dv * o, h(t0) + 0.035, lerp(v, v1, t0) - du * o],
            ],
            M.FLAT,
            15,
            255,
            0,
            undefined,
            true,
          );
        }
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
        kind === 'bunting' ? 42 : 24,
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
    const lawn = town.kind !== 'outback' && town.kind !== 'dugout';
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
        if (q > 100) {
          // squares are parks: a paved edge, paths that cross, grass (or the desert) in between
          const S1 = SIDEWALK + 1.2,
            cu = (u0 + u1) / 2,
            cv = (v0 + v1) / 2,
            rp = b.kind === 'plaza' ? 15 : 11,
            pw = 2.4,
            g = lawn ? 22 : 13;
          piece(u0, v0, u1, v0 + S1, M.PAVE, 13);
          piece(u0, v1 - S1, u1, v1, M.PAVE, 13);
          piece(u0, v0 + S1, u0 + S1, v1 - S1, M.PAVE, 13);
          piece(u1 - S1, v0 + S1, u1, v1 - S1, M.PAVE, 13);
          piece(cu - rp, cv - rp, cu + rp, cv + rp, M.PAVE, 13);
          piece(cu - pw, v0 + S1, cu + pw, cv - rp, M.PAVE, 13);
          piece(cu - pw, cv + rp, cu + pw, v1 - S1, M.PAVE, 13);
          piece(u0 + S1, cv - pw, cu - rp, cv + pw, M.PAVE, 13);
          piece(cu + rp, cv - pw, u1 - S1, cv + pw, M.PAVE, 13);
          if (lawn)
            for (const [a, c] of [
              [0, 0],
              [1, 0],
              [0, 1],
              [1, 1],
            ]) {
              const x0 = a ? cu + pw : u0 + S1,
                x1 = a ? u1 - S1 : cu - pw,
                z0 = c ? cv + pw : v0 + S1,
                z1 = c ? v1 - S1 : cv - pw;
              // an L around the middle
              piece(x0, c ? cv + rp : z0, x1, c ? z1 : cv - rp, M.PAVE, g);
              piece(a ? cu + rp : x0, c ? z0 : cv - rp, a ? x1 : cu - rp, c ? cv + rp : z1, M.PAVE, g);
            }
        } else {
          piece(u0, v0, u1, Z0, M.PAVE, 13);
          piece(u0, Z1, u1, v1, M.PAVE, 13);
          piece(u0, Z0, X0, Z1, M.PAVE, 13);
          piece(X1, Z0, u1, Z1, M.PAVE, 13);
          if (lawn) piece(X0, Z0, X1, Z1, M.PAVE, 22); // grass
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
        lamp(p[0] + du * a + inU * 0.45, p[1] + dv * a + inV * 0.45, -inU, -inV, town.kind === 'beachcity' && k % 2 === 0);
        if (core && R() < 0.5) tub(p[0] + du * (a + 5) + inU * 0.6, p[1] + dv * (a + 5) + inV * 0.6);
        // street trees
        if (core && K.lane && a + 14 < l - 6 && R() < 0.55)
          spots.trees.push([...W(p[0] + du * (a + 14) + inU * 0.75, p[1] + dv * (a + 14) + inV * 0.75), K.lane]);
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
            else parasol(u, v, here.land === 'sea' ? 37 : 36);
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
        if (st) garland([cu, cv], q, y + 5.4, 0.9, st);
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
    const depth = clamp((Math.min(u1 - u0, v1 - v0) - S * 2) * 0.28, 7, K.dense ? 12 : town.kind === 'beachcity' ? 17 : 10.5);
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
            back = R.range(3.0, 4.6) + (STYLES[style].lift ? 2 : 0),
            a = i * slot + Math.max(0, (slot - w) * R.range(0.3, 0.7));
          if (w > slot + 0.5) continue;
          const u = pu + du * a - nu2 * back,
            v = pv + dv * a - nv2 * back;
          focus(u + (du * w) / 2, v + (dv * w) / 2);
          house(u, v, du, dv, nu2, nv2, w, dp, R.int(Math.min(2, fl[0]), Math.min(2, fl[1])), style, K.land, false);
          if (R() < 0.42) {
            const q = [w * R.range(0.25, 0.75), dp + R.range(3.4, 5)];
            clothesline(u + du * q[0] - nu2 * q[1], v + dv * q[0] - nv2 * q[1]);
          }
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
        const Z = STYLES[style];
        let w = (Z.towers ? R.int(5, 7) : Z.wide ? R.int(4, 6) : Z.narrow ? 2 : R.int(2, 4)) * MOD,
          gap = Z.towers ? 5 : Z.narrow || style === 'shoprow' || style === 'warehouse' ? 0.02 : 1.6;
        if (len - a - w < 6.5) w = len - a;
        w = Math.min(w, Z.narrow ? 9.7 : 24);
        const u = pu + du * a,
          v = pv + dv * a;
        focus(u + (du * w) / 2, v + (dv * w) / 2);
        if (R() < 0.05 && a > 1) {
          spots.trees.push([...W(u + (du * w) / 2 - nu2 * 4, v + (dv * w) / 2 - nv2 * 4), R.pick(K.trees)]);
        } else {
          // verandas stand on the sidewalk, houses on stilts need room for their stairs
          const back = Z.lift ? 4.4 : Z.roof === 'mound' ? 3.2 : 0;
          house(
            u - nu2 * back,
            v - nv2 * back,
            du,
            dv,
            nu2,
            nv2,
            Math.max(MOD, w - gap),
            depth * R.range(0.9, 1) - back * 0.4,
            R.int(fl[0], fl[1]),
            style,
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
        garland([u - nu * hw, v - nv * hw], [u + nu * hw + du * o, v + nv * hw + dv * o], Y + 5.9 + R() * 0.6, 0.7, K.street);
      }
    if (town.kind !== 'beachcity' && !(close && K.dense) && R() < 0.72) {
      const o = (R() < 0.5 ? 1 : -1) * (4.5 + 0.95);
      poles([A[0] + du * 8 + nu * o, A[1] + dv * 8 + nv * o], [A[0] + du * (l - 8) + nu * o, A[1] + dv * (l - 8) + nv * o]);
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
