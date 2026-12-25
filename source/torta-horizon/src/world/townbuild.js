// Builds streets of houses, pavements and street furniture for one town. Pure JS, runs in the world worker.
import { rng, clamp, lerp, hashString } from '../core/math.js';
import { layoutTown, SIDEWALK, CURB } from './towns.js';

// Surface codes shared with render/townmat.js. 0-15 address painted facade tiles.
export const M = {
  DOOR: 0,
  SHOP: 1,
  SHUTTER: 2,
  GRILLE: 3,
  BALCONY: 4,
  WINDOW: 5,
  ARCHWIN: 6,
  WALL: 7,
  RESORT: 8,
  STRIP: 9,
  GARAGE: 10,
  STONE: 11,
  TILES: 12,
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
};
export const PAL = [
  '#f4ead2',
  '#e9b44c',
  '#d9643a',
  '#b8392e',
  '#2f8f83',
  '#3f7cac',
  '#8fb0a3',
  '#e7a6a1',
  '#f0d9a0',
  '#7a4e7e',
  '#c98a5a',
  '#9db55b',
  '#ffffff',
  '#d8cbb0',
  '#5a4334',
  '#2b2422',
  '#8c8a84',
  '#3a3f45',
  '#c9a227',
  '#1d5c63',
  '#efe3c6',
  '#a3472f',
  '#4c6b3c',
  '#d9d2c4',
  '#ffcf7a',
  '#ff9f5a',
  '#76d6ff',
  '#f05d8a',
  '#6b4a2b',
  '#b9b2a4',
  '#22313a',
  '#e4d2b0',
];
const PALETTES = {
  port: [0, 1, 4, 5, 6, 8, 7, 2, 11],
  colonial: [1, 2, 3, 4, 5, 7, 8, 0, 9, 10],
  desert: [31, 10, 2, 8, 13, 20, 1],
  mountain: [0, 20, 13, 8, 10, 6],
  jungle: [6, 11, 0, 4, 8, 13],
  resort: [12, 20, 0, 13, 23],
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
  const tints = PALETTES[town.palette] || PALETTES.colonial;

  /** One house. (u,v) is the left end of its street front, (du,dv) runs along the front, (nu,nv) points at the street. */
  const house = (u, v, du, dv, nu, nv, w, dep, floors, o = {}) => {
    const tint = R.pick(tints);
    let band = R.pick([14, 3, 19, 21, 13, 17]);
    if (band === tint) band = 14;
    const seed = R.int(0, 254),
      nm = Math.max(1, Math.round(w / MOD)),
      mw = w / nm;
    const h = floors * FH,
      y0 = Y + CURB;
    const A = [u, v],
      B0 = [u + du * w, v + dv * w],
      C = [B0[0] - nu * dep, B0[1] - nv * dep],
      D = [u - nu * dep, v - nv * dep];
    const P = (a, d) => [u + du * a + nu * d, v + dv * a + nv * d];
    const trim = R.pick([12, 0, 20, 13]);
    const kind = o.kind || town.kind;
    const F = (a0, a1, f, m, extra = 255) => {
      const p = P(a0, 0),
        q = P(a1, 0);
      wall(near, p[0], p[1], q[0], q[1], y0 + f * FH, y0 + (f + 1) * FH, 0, 1, 0, 1, m, tint, extra, seed);
    };
    const shopI = R() < (o.shop ?? 0.4) ? R.int(0, nm - 1) : -1;
    let doorI = R.int(0, nm - 1);
    if (doorI === shopI) doorI = (doorI + 1) % nm;
    const big = kind === 'resort' && floors > 3;
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < nm; k++) {
        let m;
        const bd = f === 0 ? band : 255;
        if (big) m = f === 0 ? (k % 2 ? M.STRIP : M.SHOP) : M.RESORT;
        else if (f === 0)
          m =
            k === shopI
              ? R() < 0.3
                ? M.SHUTTER
                : M.SHOP
              : k === doorI
                ? M.DOOR
                : R() < 0.1 && nm > 2
                  ? M.GARAGE
                  : R() < 0.16
                    ? M.WALL
                    : M.GRILLE;
        else m = R() < 0.42 ? M.BALCONY : R() < 0.75 ? M.WINDOW : R() < 0.6 ? M.ARCHWIN : M.WALL;
        F(k * mw, (k + 1) * mw, f, m, bd);
        const cx = (k + 0.5) * mw,
          y = y0 + f * FH;
        if (m === M.BALCONY) {
          const s = mw * 0.36;
          const a = P(cx - s, 0),
            b = P(cx + s, 0),
            c = P(cx + s, 0.72),
            d = P(cx - s, 0.72);
          quad3(
            near,
            [
              [a[0], y + 0.32, a[1]],
              [d[0], y + 0.32, d[1]],
              [c[0], y + 0.32, c[1]],
              [b[0], y + 0.32, b[1]],
            ],
            M.FLAT,
            trim,
            255,
            0,
          );
          quad3(
            near,
            [
              [d[0], y + 0.18, d[1]],
              [d[0], y + 0.32, d[1]],
              [c[0], y + 0.32, c[1]],
              [c[0], y + 0.18, c[1]],
            ]
              .map((x) => x)
              .reverse(),
            M.FLAT,
            trim,
            255,
            0,
          );
          quad3(
            near,
            [
              [d[0], y + 0.32, d[1]],
              [c[0], y + 0.32, c[1]],
              [c[0], y + 1.28, c[1]],
              [d[0], y + 1.28, d[1]],
            ],
            M.FLAGS,
            15,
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
          quad3(
            near,
            [
              [a[0], y + 0.32, a[1]],
              [d[0], y + 0.32, d[1]],
              [d[0], y + 1.28, d[1]],
              [a[0], y + 1.28, a[1]],
            ],
            M.FLAGS,
            15,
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
          quad3(
            near,
            [
              [b[0], y + 0.32, b[1]],
              [c[0], y + 0.32, c[1]],
              [c[0], y + 1.28, c[1]],
              [b[0], y + 1.28, b[1]],
            ],
            M.FLAGS,
            15,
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
          if (R() < 0.5) {
            const g = P(cx + R.range(-s, s) * 0.6, 0.5);
            quad3(
              near,
              [
                [g[0] - du * 0.5, y + 0.6, g[1] - dv * 0.5],
                [g[0] + du * 0.5, y + 0.6, g[1] + dv * 0.5],
                [g[0] + du * 0.5, y + 1.5, g[1] + dv * 0.5],
                [g[0] - du * 0.5, y + 1.5, g[1] - dv * 0.5],
              ],
              M.LEAF,
              R() < 0.5 ? 27 : 22,
              255,
              seed,
              undefined,
              true,
            );
          }
        }
        if (m === M.RESORT && f > 0) {
          const a = P(k * mw + 0.12, 0),
            b = P((k + 1) * mw - 0.12, 0),
            c = P((k + 1) * mw - 0.12, 1.35),
            d = P(k * mw + 0.12, 1.35);
          quad3(
            near,
            [
              [a[0], y + 0.05, a[1]],
              [d[0], y + 0.05, d[1]],
              [c[0], y + 0.05, c[1]],
              [b[0], y + 0.05, b[1]],
            ],
            M.FLAT,
            23,
            255,
            0,
          );
          quad3(
            near,
            [
              [d[0], y - 0.12, d[1]],
              [c[0], y - 0.12, c[1]],
              [c[0], y + 1.05, c[1]],
              [d[0], y + 1.05, d[1]],
            ],
            M.FLAT,
            12,
            255,
            0,
            undefined,
            true,
          );
        }
        if (m === M.SHOP && !big && R() < 0.8) {
          const a = P(k * mw + 0.1, 0.02),
            b = P((k + 1) * mw - 0.1, 0.02),
            c = P((k + 1) * mw - 0.1, 1.5),
            d = P(k * mw + 0.1, 1.5);
          const col = R.pick([3, 2, 4, 5, 18, 22]);
          quad3(
            near,
            [
              [a[0], y + 2.95, a[1]],
              [b[0], y + 2.95, b[1]],
              [c[0], y + 2.45, c[1]],
              [d[0], y + 2.45, d[1]],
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
          quad3(
            near,
            [
              [d[0], y + 2.2, d[1]],
              [c[0], y + 2.2, c[1]],
              [c[0], y + 2.45, c[1]],
              [d[0], y + 2.45, d[1]],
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
        if (f === 0 && k === shopI && R() < 0.75) {
          const a = P(k * mw + 0.15, 0.07),
            b = P((k + 1) * mw - 0.15, 0.07);
          quad3(
            near,
            [
              [a[0], y + 2.98, a[1]],
              [b[0], y + 2.98, b[1]],
              [b[0], y + 3.48, b[1]],
              [a[0], y + 3.48, a[1]],
            ],
            M.SIGN,
            0,
            255,
            R.int(0, 15),
          );
        }
      }
    // sides, back, roof
    const ns = Math.max(1, Math.round(dep / MOD));
    wall(near, B0[0], B0[1], C[0], C[1], y0, y0 + h, 0, ns, 0, floors, M.WALL, tint, 255, seed);
    wall(near, C[0], C[1], D[0], D[1], y0, y0 + h, 0, nm, 0, floors, big ? M.STRIP : M.WINDOW, tint, 255, seed);
    wall(near, C[0], C[1], D[0], D[1], y0 - 0.4, y0, 0, nm, 0, 0.1, M.FLAT, tint, 255, seed);
    wall(near, D[0], D[1], A[0], A[1], y0, y0 + h, 0, ns, 0, floors, M.WALL, tint, 255, seed);
    for (const X of [far]) {
      wall(
        X,
        A[0],
        A[1],
        B0[0],
        B0[1],
        y0,
        y0 + h,
        0,
        nm,
        0,
        floors,
        big ? M.RESORT : floors > 1 ? M.WINDOW : M.GRILLE,
        tint,
        255,
        seed,
      );
      wall(X, B0[0], B0[1], C[0], C[1], y0, y0 + h, 0, ns, 0, floors, M.WALL, tint, 255, seed);
      wall(X, C[0], C[1], D[0], D[1], y0, y0 + h, 0, nm, 0, floors, M.WINDOW, tint, 255, seed);
      wall(X, D[0], D[1], A[0], A[1], y0, y0 + h, 0, ns, 0, floors, M.WALL, tint, 255, seed);
    }
    const top = y0 + h;
    if (town.tiled || o.tiled || kind === 'jungle' || (kind !== 'resort' && R() < 0.14)) {
      const m = kind === 'jungle' && R() < 0.6 ? M.CORR : M.TILES,
        col = m === M.CORR ? R.pick([16, 19, 21]) : 12;
      const rh = dep * 0.26,
        e = 0.55;
      const p = [
        P(-0.25, e),
        P(w + 0.25, e),
        P(w + 0.25, -dep / 2),
        P(-0.25, -dep / 2),
        P(w + 0.25, -dep - e * 0.6),
        P(-0.25, -dep - e * 0.6),
      ];
      for (const X of [near, far]) {
        quad3(
          X,
          [
            [p[0][0], top - 0.1, p[0][1]],
            [p[1][0], top - 0.1, p[1][1]],
            [p[2][0], top + rh, p[2][1]],
            [p[3][0], top + rh, p[3][1]],
          ],
          m,
          col,
          255,
          2,
          [
            [0, 0],
            [w / 2.2, 0],
            [w / 2.2, dep / 4],
            [0, dep / 4],
          ],
          true,
        );
        quad3(
          X,
          [
            [p[4][0], top - 0.1, p[4][1]],
            [p[5][0], top - 0.1, p[5][1]],
            [p[3][0], top + rh, p[3][1]],
            [p[2][0], top + rh, p[2][1]],
          ],
          m,
          col,
          255,
          2,
          [
            [0, 0],
            [w / 2.2, 0],
            [w / 2.2, dep / 4],
            [0, dep / 4],
          ],
          true,
        );
      }
      for (const s of [0, w]) {
        const a = P(s, 0),
          b = P(s, -dep / 2),
          c = P(s, -dep);
        const X = near;
        const q = [
          [a[0], top, a[1]],
          [b[0], top + rh - 0.12, b[1]],
          [c[0], top, c[1]],
          [c[0], top, c[1]],
        ];
        quad3(
          X,
          s ? q : q.slice().reverse(),
          M.WALL,
          tint,
          255,
          seed,
          [
            [0, 0],
            [0.5, 0.5],
            [1, 0],
            [1, 0],
          ],
          true,
        );
      }
    } else {
      const ph = R.range(0.35, 0.95),
        t = 0.22;
      const X = near;
      const inn = [P(t, -t), P(w - t, -t), P(w - t, -dep + t), P(t, -dep + t)];
      quad3(X, inn.map((q) => [q[0], top + 0.05, q[1]]).reverse(), M.ROOF, R.pick([13, 29, 10, 16]), 255, seed, [
        [0, 0],
        [w / 3, 0],
        [w / 3, dep / 3],
        [0, dep / 3],
      ]);
      const ring = [A, B0, C, D];
      for (let k = 0; k < 4; k++) {
        const a = ring[k],
          b = ring[(k + 1) % 4],
          c = inn[k],
          d = inn[(k + 1) % 4];
        wall(X, a[0], a[1], b[0], b[1], top, top + ph, 0, 1, 0, 0.1, M.FLAT, tint, 255, seed);
        wall(X, d[0], d[1], c[0], c[1], top, top + ph, 0, 1, 0, 0.1, M.FLAT, tint, 255, seed);
        quad3(
          X,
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
      quad3(far, [A, B0, C, D].map((q) => [q[0], top + 0.4, q[1]]).reverse(), M.ROOF, 13, 255, seed, [
        [0, 0],
        [w / 3, 0],
        [w / 3, dep / 3],
        [0, dep / 3],
      ]);
      for (const [yy, hh, dd] of [[top - 0.12, 0.2, 0.18], ...(floors > 1 && !big ? [[y0 + FH - 0.06, 0.13, 0.1]] : [])]) {
        const a = P(-0.02, dd),
          b = P(w + 0.02, dd),
          c = P(w + 0.02, 0),
          d = P(-0.02, 0);
        wall(X, a[0], a[1], b[0], b[1], yy, yy + hh, 0, 1, 0, 0.1, M.FLAT, trim, 255, 0);
        quad3(
          X,
          [
            [a[0], yy + hh, a[1]],
            [b[0], yy + hh, b[1]],
            [c[0], yy + hh, c[1]],
            [d[0], yy + hh, d[1]],
          ],
          M.FLAT,
          trim,
          255,
          0,
        );
        quad3(
          X,
          [
            [d[0], yy, d[1]],
            [c[0], yy, c[1]],
            [b[0], yy, b[1]],
            [a[0], yy, a[1]],
          ],
          M.FLAT,
          trim,
          255,
          0,
        );
      }
      if (R() < 0.6) {
        const q = P(R.range(1.5, w - 1.5), -R.range(2, dep - 2));
        if (R() < 0.6) {
          pillar(X, q[0], q[1], 0.62, top + 0.35, top + 1.75, M.FLAT, R() < 0.5 ? 15 : 19, 8, 0.55);
          for (const [a, b] of [
            [-0.4, -0.4],
            [0.4, 0.4],
            [-0.4, 0.4],
            [0.4, -0.4],
          ])
            pillar(X, q[0] + a, q[1] + b, 0.05, top, top + 0.4, M.METAL, 16, 3);
        } else box(X, q[0] - 1.3, q[1] - 1.3, q[0] + 1.3, q[1] + 1.3, top, top + 2.4, M.WALL, tint, 255, seed);
      }
    }
    obb(
      Math.min(A[0], B0[0], C[0], D[0]),
      Math.min(A[1], B0[1], C[1], D[1]),
      Math.max(A[0], B0[0], C[0], D[0]),
      Math.max(A[1], B0[1], C[1], D[1]),
      y0 - 1,
      y0 + h + 1,
    );
  };
  const lamp = (u, v, nu, nv, tall = false) => {
    focus(u, v);
    const h = tall ? 7.2 : 4.4,
      y = Y + CURB;
    pillar(near, u, v, 0.075, y, y + h, M.METAL, 17, 6, 0.05);
    pillar(near, u, v, 0.15, y, y + 0.5, M.METAL, 17, 6, 0.09);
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
        17,
        255,
        0,
        undefined,
        true,
      );
      box(near, a[0] - 0.22, a[1] - 0.22, a[0] + 0.22, a[1] + 0.22, y + h + 0.16, y + h + 0.26, M.GLOW, 24, 255, 0, true);
    } else {
      pillar(near, u, v, 0.1, y + h, y + h + 0.42, M.GLOW, 24, 6, 0.2);
      pillar(near, u, v, 0.26, y + h + 0.42, y + h + 0.62, M.METAL, 17, 6, 0.02);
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
  const stall = (u, v, a, col) => {
    focus(u, v);
    const c = Math.cos(a),
      s = Math.sin(a),
      P = (x, z) => [u + x * c - z * s, v + x * s + z * c],
      y = Y + CURB;
    for (const [x, z] of [
      [-1.4, -1],
      [1.4, -1],
      [1.4, 1],
      [-1.4, 1],
    ]) {
      const q = P(x, z);
      pillar(near, q[0], q[1], 0.035, y, y + 2.4, M.METAL, 16, 4);
    }
    const t = [P(-1.6, -1.2), P(1.6, -1.2), P(1.6, 1.2), P(-1.6, 1.2), P(0, 0)];
    for (let k = 0; k < 4; k++) {
      const m = t[k],
        n = t[(k + 1) % 4];
      quad3(
        near,
        [
          [n[0], y + 2.3, n[1]],
          [m[0], y + 2.3, m[1]],
          [t[4][0], y + 3.05, t[4][1]],
          [t[4][0], y + 3.05, t[4][1]],
        ],
        M.CORR,
        col,
        254,
        1,
        [
          [0, 0],
          [4, 0],
          [2, 1],
          [2, 1],
        ],
        true,
      );
    }
    const q = [P(-1.3, -0.6), P(1.3, -0.6), P(1.3, 0.6), P(-1.3, 0.6)];
    quad3(near, q.map((p) => [p[0], y + 0.9, p[1]]).reverse(), M.SIGN, 0, 254, R.int(0, 3), [
      [0, 0],
      [2, 0],
      [2, 1],
      [0, 1],
    ]);
    for (let k = 0; k < 4; k++) {
      const m = q[k],
        n = q[(k + 1) % 4];
      quad3(
        near,
        [
          [n[0], y, n[1]],
          [m[0], y, m[1]],
          [m[0], y + 0.9, m[1]],
          [n[0], y + 0.9, n[1]],
        ],
        M.PLANK,
        col,
        255,
        0,
      );
    }
    const [x, z] = W(u, v);
    spots.stalls.push([x, z]);
  };

  for (const b of L.blocks) {
    const { u0, v0, u1, v1 } = b,
      y = Y + CURB;
    const S = SIDEWALK; // raised paving
    const nu = Math.max(1, Math.round((u1 - u0) / 32)),
      nv = Math.max(1, Math.round((v1 - v0) / 32));
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = lerp(u0, u1, i / nu),
          c = lerp(u0, u1, (i + 1) / nu),
          d = lerp(v0, v1, j / nv),
          e = lerp(v0, v1, (j + 1) / nv);
        focus((a + c) / 2, (d + e) / 2);
        if (b.kind === 'block' && town.kind !== 'resort') {
          const q = SIDEWALK + 1.2,
            X0 = u0 + q,
            X1 = u1 - q,
            Z0 = v0 + q,
            Z1 = v1 - q;
          const cut = (x0, z0, x1, z1) => {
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
                  M.PAVE,
                  13,
                  255,
                  0,
                );
          };
          cut(u0, v0, u1, Z0);
          cut(u0, Z1, u1, v1);
          cut(u0, Z0, X0, Z1);
          cut(X1, Z0, u1, Z1);
        } else
          for (const X of [near, far])
            flat(
              X,
              [
                [a, d],
                [c, d],
                [c, e],
                [a, e],
              ],
              y,
              M.PAVE,
              13,
              255,
              0,
            );
      }
    focus((u0 + u1) / 2, (v0 + v1) / 2);
    const K = [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ];
    for (let k = 0; k < 4; k++) {
      const p = K[k],
        q = K[(k + 1) % 4];
      wall(near, p[0], p[1], q[0], q[1], Y - 0.3, y, 0, 1, 0, 0.1, M.FLAT, 29, 255, 0);
    }
    paths.push(K.map(([u, v], k) => W(u + (k === 0 || k === 3 ? 1.3 : -1.3), v + (k < 2 ? 1.3 : -1.3))));
    for (let k = 0; k < 4; k++) {
      const p = K[k],
        q = K[(k + 1) % 4],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        du = (q[0] - p[0]) / l,
        dv = (q[1] - p[1]) / l;
      for (let a = 9; a < l - 6; a += town.kind === 'resort' ? 26 : 30) {
        const inU = -dv,
          inV = du;
        lamp(
          p[0] + du * a + inU * 0.45,
          p[1] + dv * a + inV * 0.45,
          -inU,
          -inV,
          town.kind === 'resort' || (town.kind === 'port' && k % 2 === 0),
        );
      }
    }
    if (b.kind === 'plaza') {
      const cu = (u0 + u1) / 2,
        cv = (v0 + v1) / 2;
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 4; i++) {
          const a = (k / 4) * 6.2832 + 0.785,
            r = 13 + i * 6.5;
          const u = cu + Math.cos(a) * r,
            v = cv + Math.sin(a) * r;
          if (Math.abs(u - cu) < (u1 - u0) / 2 - 4 && Math.abs(v - cv) < (v1 - v0) / 2 - 4) {
            spots.trees.push([...W(u + 2.5, v - 1), town.kind === 'port' ? 'palm' : 'jacaranda']);
            bench(u, v, a);
          }
        }
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          r = Math.min(u1 - u0, v1 - v0) * 0.36;
        stall(cu + Math.cos(a) * r, cv + Math.sin(a) * r, a, R.pick([3, 4, 5, 18, 2, 27]));
      }
      spots.plaza = [...W(cu, cv), y];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832;
        lamp(cu + Math.cos(a) * 9, cv + Math.sin(a) * 9, Math.cos(a), Math.sin(a));
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        focus(cu, cv);
        const p = [cu, cv],
          q = [cu + Math.cos(a) * 24, cv + Math.sin(a) * 24];
        quad3(
          near,
          [
            [p[0], y + 6.2, p[1]],
            [q[0], y + 4.4, q[1]],
            [q[0], y + 5.0, q[1]],
            [p[0], y + 6.8, p[1]],
          ],
          M.FLAGS,
          0,
          255,
          0,
          [
            [0, 0],
            [14, 0],
            [14, 1],
            [0, 1],
          ],
          true,
        );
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
        spots.trees.push([...W(lerp(u0, u1, a), lerp(v0, v1, c)), 'palm']);
      continue;
    }
    const depth = town.kind === 'resort' ? 15 : clamp((Math.min(u1 - u0, v1 - v0) - S * 2) * 0.28, 7, 11.5);
    const fl = town.floors;
    const iu0 = u0 + S,
      iu1 = u1 - S,
      iv0 = v0 + S,
      iv1 = v1 - S;
    if (town.kind === 'resort') {
      const w = Math.min(38, iu1 - iu0 - 14);
      const f = R.int(fl[0], fl[1]);
      focus((iu0 + iu1) / 2, iv0 + 20);
      house(lerp(iu0, iu1, 0.5) - w / 2, iv0 + 7, 1, 0, 0, -1, w, 15, f, { kind: 'resort', shop: 0.9 });
      house(lerp(iu0, iu1, 0.5) + w / 2, iv0 + 22.4, -1, 0, 0, 1, w, 0.3, f, { kind: 'resort', shop: 0 });
      const pv = iv1 - 24;
      focus((iu0 + iu1) / 2, pv);
      flat(
        near,
        [
          [iu0 + 16, pv - 6],
          [iu1 - 16, pv - 6],
          [iu1 - 16, pv + 8],
          [iu0 + 16, pv + 8],
        ],
        y + 0.05,
        M.POOL,
        26,
        255,
        0,
      );
      for (let i = 0; i < 10; i++) spots.trees.push([...W(lerp(iu0 + 4, iu1 - 4, i / 9), iv1 - 4 - (i % 2) * 5), 'palm']);
      for (let i = 0; i < 6; i++) spots.trees.push([...W(lerp(iu0 + 4, iu1 - 4, i / 5), iv0 + 2.4), 'palm']);
      continue;
    }
    const side = (pu, pv, du, dv, nu2, nv2, len) => {
      let a = 0;
      while (len - a > 5.5) {
        let w = R.int(2, 4) * MOD;
        if (len - a - w < 5.5) w = len - a;
        w = Math.min(w, 17);
        const u = pu + du * a,
          v = pv + dv * a;
        focus(u + (du * w) / 2, v + (dv * w) / 2);
        if (R() < 0.055 && a > 1) {
          spots.trees.push([
            ...W(u + (du * w) / 2 - nu2 * 4, v + (dv * w) / 2 - nv2 * 4),
            R.pick(['jacaranda', 'palm', 'mesquite']),
          ]);
        } else house(u, v, du, dv, nu2, nv2, w - 0.02, depth * R.range(0.9, 1), R.int(fl[0], fl[1]));
        a += w;
      }
    };
    side(iu0, iv0, 1, 0, 0, -1, iu1 - iu0);
    side(iu1, iv1, -1, 0, 0, 1, iu1 - iu0);
    side(iu1, iv0 + depth + 0.3, 0, 1, 1, 0, iv1 - iv0 - depth * 2 - 0.6);
    side(iu0, iv1 - depth - 0.3, 0, -1, -1, 0, iv1 - iv0 - depth * 2 - 0.6);
    const cu = (iu0 + iu1) / 2,
      cv = (iv0 + iv1) / 2,
      ru = (iu1 - iu0) / 2 - depth - 5,
      rv = (iv1 - iv0) / 2 - depth - 5;
    if (ru > 4 && rv > 4)
      for (let i = 0; i < 5; i++)
        spots.trees.push([
          ...W(cu + R.range(-ru, ru), cv + R.range(-rv, rv)),
          R.pick(['jacaranda', 'mesquite', 'palm', 'banana']),
        ]);
  }
  // bunting over the streets, power poles, parked cars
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
    if (R() < (town.kind === 'colonial' ? 0.6 : 0.34))
      for (let s = 14; s < l - 12; s += R.range(9, 15)) {
        const u = A[0] + du * s,
          v = A[1] + dv * s;
        focus(u, v);
        const y0 = Y + 5.6 + R() * 0.7;
        const seg = 4;
        for (let i = 0; i < seg; i++) {
          const t0 = i / seg,
            t1 = (i + 1) / seg,
            sag = (t) => -Math.sin(t * Math.PI) * 0.7;
          const pt = (t) => [u + nu * lerp(-hw, hw, t), v + nv * lerp(-hw, hw, t)];
          const c = pt(t0),
            d = pt(t1);
          quad3(
            near,
            [
              [c[0], y0 + sag(t0) - 0.42, c[1]],
              [d[0], y0 + sag(t1) - 0.42, d[1]],
              [d[0], y0 + sag(t1), d[1]],
              [c[0], y0 + sag(t0), c[1]],
            ],
            M.FLAGS,
            0,
            255,
            0,
            [
              [t0 * 16, 0],
              [t1 * 16, 0],
              [t1 * 16, 1],
              [t0 * 16, 1],
            ],
            true,
          );
        }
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
        const mid = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
        for (const [m, n, y0, y1] of [
          [c, mid, 8.05, 7.3],
          [mid, d, 7.3, 8.05],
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
