// The Big Fry-Up. The festival is a small town without houses: dirt streets on a grid, and every block between them is packed with
// something else. This file decides what stands where. u runs east, v runs south, both in meters from the middle of the fair.
import * as THREE from 'three';
import { rng, lerp, clamp } from '../core/math.js';
import { layoutTown, toWorld } from './towns.js';
import { infoOf } from './prop-info.js';
import { Wheel, DropTower, Hoist, Tinny, Billy, Dodgems, Carousel, Slide, Coaster } from './rides.js';
import { Fireworks, Beams } from '../render/sparkle.js';
import { fairground, FLOOR } from '../render/fairground.js';

const D = Math.PI / 180;
const dye = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
/** Colors for awnings, tents, flags and cars. */
const CLOTH = ['#d9537c', '#e8a62c', '#3fa7a5', '#c7352a', '#5f8060', '#7fb9d6', '#e8702a', '#6d4a86', '#f3c931'].map(dye),
  FLAG = ['#e78fa8', '#f3c931', '#3fa7a5', '#c7352a', '#2d5a45', '#e8702a'].map(dye),
  TENT = ['#5f8060', '#7fb9d6', '#e8702a', '#c7352a', '#d9a21b', '#3fa7a5', '#8d8f90', '#6d4a86', '#dcc79a'].map(dye),
  PAINT = [
    '#f4f1e8',
    '#b23a2c',
    '#2f5f8a',
    '#d9a21b',
    '#4f6f55',
    '#8c9196',
    '#e8702a',
    '#2b2a30',
    '#7fb9d6',
    '#c9b48a',
    '#6b2f2a',
    '#3f8f8a',
  ].map(dye),
  BOX = ['#b0563a', '#2f5f86', '#d9a21b', '#3f7a5f', '#8d8f90', '#c7352a'].map(dye),
  SHADE = ['#3f7a5f', '#2f5f86', '#26406b'].map(dye),
  LOO = ['#3f8fb5', '#4f9a6a', '#d9a21b'].map(dye);
/** Room each thing needs along the street and away from it. */
const SIZE = {
  chikostand: [5.0, 3.6],
  stall: [4.4, 3.6],
  game: [5.2, 3.6],
  clowns: [5.8, 3.6],
  showbags: [10, 6],
  truckpie: [8.6, 3.4],
  trucksnag: [8.6, 3.4],
  truckprawn: [8.6, 3.4],
  truckcoffee: [8.6, 3.4],
  truckice: [8.6, 3.4],
  sizzle: [3.6, 3.6],
  bar: [10, 5],
  duckpond: [6.8, 6.6],
  striker: [3.2, 3.0],
  ticketbooth: [3.8, 3.8],
  eating: [3.4, 3.4],
  wheelies: [1.9, 1.2],
  loo: [1.3, 1.3],
  belltent: [5.6, 5.6],
  caravan: [6.6, 4.6],
  marquee: [11.6, 11.6],
  gazebo: [3.6, 3.6],
};
const FOOD = [
    ['chikostand', 5],
    ['stall', 3],
    ['truckpie', 1.5],
    ['trucksnag', 1.5],
    ['truckprawn', 1.3],
    ['truckcoffee', 1.5],
    ['truckice', 1.5],
    ['sizzle', 1.6],
    ['bar', 0.9],
  ],
  GAMES = [
    ['game', 6],
    ['clowns', 2.4],
    ['duckpond', 1.6],
    ['striker', 1.8],
    ['showbags', 1.3],
    ['chikostand', 1.4],
    ['truckice', 0.8],
    ['ticketbooth', 0.8],
  ],
  MARKET = [
    ['stall', 6],
    ['sizzle', 1.4],
    ['chikostand', 1.6],
    ['truckcoffee', 1],
    ['gazebo', 1.2],
    ['showbags', 0.6],
  ];
/** Which way the front looks: yaw in the directions of the fair. */
const N = 180,
  S = 0,
  E = 90,
  W = -90;

/** Paint of the parts of a ride that stand still. */
const RIDE_TINT = {
  carobase: '#d8506a',
  dodgemhall: '#2f7fa3',
  wheelbase: '#e8702a',
  droptower: '#6a4a9c',
  hoistpole: '#4f9a7a',
  tinnyframe: '#c8452f',
  billybase: '#3f6f9a',
};
export class Fair {
  /** The street grid of the fairground: the town of the kind `fair`. */
  static ground(region) {
    return region.towns.find((t) => t.kind === 'fair');
  }
  /** @param P Places */
  constructor(P, F, lights) {
    const engine = P.e,
      T = Fair.ground(engine.entry.region);
    Object.assign(this, {
      P,
      F,
      T,
      e: engine,
      R: rng(4711),
      rides: [],
      crowds: [],
      walks: [],
      cars: [],
      floors: [],
      t: 0,
      lights,
    });
    this.y = T.padY;
    this.rot = -T.rot / D;
    /** Street rectangles, to keep things off the road. */
    this.streets = layoutTown(T)
      .links.filter((l) => !/\.(n|s|e|w)$/.test(l[1]))
      .map(([a, b]) => {
        const at = (id) => id.split('.')[1].split('_').map(Number),
          [i, j] = at(a),
          [k, l] = at(b);
        return [T.cols[i], T.rows[j], T.cols[k], T.rows[l]];
      });
    this.block = {};
    for (const b of layoutTown(T).blocks) this.block[b.i + '_' + b.j] = b;
    this.stage();
    this.paddock();
    this.funpark();
    this.alley();
    this.food();
    this.shed();
    this.backstage();
    this.utes();
    this.plaza();
    this.camp();
    this.market();
    this.balloons();
    this.overhead();
    this.outskirts();
    this.sky();
    // hundreds of stalls share the night: each lamp gives a little less than it would alone
    for (const l of lights) if (Math.hypot(l[0] - T.x, l[1] - T.z) < 300) l[6] *= 0.5;
    engine.scene.add((this.ground = fairground(this.floors, T, this.y)));
    for (const r of this.rides)
      r.onScream = (x, y, z, eye) => this.onScream?.(x, y, z, Math.hypot(x - eye.x, y - eye.y, z - eye.z));
  }
  /** From the directions of the fair to the world. */
  w(u, v) {
    return toWorld(this.T, u, v);
  }
  pick(list) {
    return list[Math.floor(this.R() * list.length)];
  }
  put(type, u, v, yaw = 0, s = 1, o = {}) {
    const [x, z] = this.w(u, v);
    return this.P.put(type, x, z, yaw + this.rot, s, { y: this.y, fest: 1, ...o });
  }
  /** On a street, or close to one? */
  road(u, v, m = 0) {
    const h = 3.7 + m;
    return this.streets.some(
      ([a, b, c, d]) => u > Math.min(a, c) - h && u < Math.max(a, c) + h && v > Math.min(b, d) - h && v < Math.max(b, d) + h,
    );
  }
  /** People who stay where they are. `at(i)` gives [u, v, yaw, act, height] or nothing. */
  folk(n, at) {
    const L = [];
    for (let i = 0; i < n; i++) {
      const p = at(i);
      if (!p) continue;
      const [x, z] = this.w(p[0], p[1]);
      L.push({ x, z, y: this.y + (p[4] || 0), yaw: (p[2] + this.rot) * D, act: p[3] || 0 });
    }
    // neighbors come and go together, so keep every group in one corner of the fair
    for (let i = 0; i < L.length; i += 90) this.crowds.push(L.slice(i, i + 90));
  }
  /** A small knot of friends. */
  knot(u, v, n = 4, r = 1.1) {
    this.folk(n, (i) => {
      const a = (i / n) * 6.283 + this.R() * 0.7,
        q = r * this.R.range(0.7, 1.15);
      return [
        u + Math.sin(a) * q,
        v + Math.cos(a) * q,
        a / D + 180 + this.R.range(-30, 30),
        this.R() < 0.2 ? 5 - 4 * (this.R() < 0.7) : 0,
      ];
    });
  }
  walk(...pts) {
    this.walks.push(pts.map(([u, v]) => this.w(u, v)));
  }
  /**
   * A row of stalls along a line from (u0,v0) to (u1,v1); everything looks at `yaw`. The line is where the counters are.
   * Gaps are too small for a car and filled with bins, flags and people in line.
   */
  row(list, u0, v0, u1, v1, yaw, { queue = 1, gap = 1.1 } = {}) {
    const L = Math.hypot(u1 - u0, v1 - v0),
      du = (u1 - u0) / L,
      dv = (v1 - v0) / L,
      // straight ahead of the counters
      fu = Math.sin(yaw * D),
      fv = Math.cos(yaw * D),
      R = this.R;
    let s = 0.4,
      before = '';
    for (let guard = 0; guard < 200; guard++) {
      const left = L - s,
        can = list.filter(([k]) => SIZE[k][0] <= left && k !== before);
      if (!can.length) break;
      const type = R.weighted(can, (q) => q[1])[0],
        [w, d] = SIZE[type],
        c = s + w / 2,
        u = u0 + du * c - fu * (d / 2),
        v = v0 + dv * c - fv * (d / 2);
      before = type;
      this.put(type, u, v, yaw, 1, { tint: this.pick(type === 'gazebo' ? TENT : CLOTH) });
      // people in line, one behind the other, more or less
      const n = type === 'loo' ? 1 : Math.round(R.range(0.6, 3.6) * queue),
        o = R.range(-0.7, 0.7);
      if (n)
        this.folk(n, (i) => [
          u + fu * (d / 2 + 0.9 + i * 0.85) + du * (o + R.range(-0.2, 0.2)),
          v + fv * (d / 2 + 0.9 + i * 0.85) + dv * (o + R.range(-0.2, 0.2)),
          yaw + 180 + R.range(-20, 20),
          R() < 0.12 ? 1 : 0,
        ]);
      s += w;
      const q = [u0 + du * (s + gap / 2), v0 + dv * (s + gap / 2)];
      if (left > w + gap + 3) {
        if (R() < 0.45) this.put('wheelies', q[0] - fu * 0.8, q[1] - fv * 0.8, yaw);
        else if (R() < 0.6)
          this.put('feather', q[0] - fu * 0.4, q[1] - fv * 0.4, yaw + R.range(-30, 30), 1, { tint: this.pick(FLAG) });
      }
      s += gap;
    }
  }
  /** Rows of stalls along the edges of a block that lie on a street. edges: { n: list, s: list, w: list, e: list }. */
  front(b, edges, { off = 2, corner = 4.4, ...o } = {}) {
    const { u0, u1, v0, v1 } = b;
    if (edges.n) this.row(edges.n, u0 + corner, v0 + off, u1 - corner, v0 + off, N, o);
    if (edges.s) this.row(edges.s, u0 + corner, v1 - off, u1 - corner, v1 - off, S, o);
    if (edges.w) this.row(edges.w, u0 + off, v0 + corner, u0 + off, v1 - corner, W, o);
    if (edges.e) this.row(edges.e, u1 - off, v0 + corner, u1 - off, v1 - corner, E, o);
    this.walk([u0 + 1, v0 + 1], [u1 - 1, v0 + 1], [u1 - 1, v1 - 1], [u0 + 1, v1 - 1]);
  }
  /** A straight run of fence panels. */
  fence(type, u0, v0, u1, v1, step, o = {}) {
    const L = Math.hypot(u1 - u0, v1 - v0),
      n = Math.max(1, Math.round(L / step)),
      yaw = -Math.atan2(v1 - v0, u1 - u0) / D;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      this.put(type, lerp(u0, u1, f), lerp(v0, v1, f), yaw, 1, typeof o === 'function' ? o(i) : o);
    }
  }
  /** Tables on a grid, some of them taken. */
  tables(type, u0, v0, u1, v1, du, dv, busy = 0.7, ok = () => true) {
    const R = this.R;
    for (let v = v0; v <= v1; v += dv)
      for (let u = u0; u <= u1; u += du) {
        const a = u + R.range(-0.4, 0.4),
          b = v + R.range(-0.4, 0.4);
        if (!ok(a, b)) continue;
        const yaw = type === 'eating' ? R.range(-25, 25) : 0;
        this.put(type, a, b, yaw, 1, { tint: this.pick(CLOTH) });
        if (R() > busy) continue;
        if (type === 'eating') {
          const c = Math.cos(yaw * D),
            s = Math.sin(yaw * D);
          this.folk(R.int(2, 5), (i) => {
            const p = -0.55 + (i % 3) * 0.55,
              q = i < 3 ? 0.78 : -0.78;
            return [a + p * c + q * s, b - p * s + q * c, yaw + (i < 3 ? 180 : 0), R() < 0.2 ? 5 : 4, -0.11];
          });
        } else
          this.folk(R.int(4, 9), (i) => [
            a + (i % 2 ? 0.85 : -0.85),
            b - 2.3 + (i >> 1) * 1.1 + R.range(-0.1, 0.1),
            i % 2 ? -90 : 90,
            R() < 0.2 ? 5 : 4,
            -0.11,
          ]);
      }
  }
  /** Spots around a point, for tents, tables and people. */
  scatter(n, u0, v0, u1, v1, gap, fn, ok = () => true) {
    const got = [],
      R = this.R;
    for (let k = 0; k < n * 14 && got.length < n; k++) {
      const u = R.range(u0, u1),
        v = R.range(v0, v1);
      if (!ok(u, v) || got.some(([a, b]) => Math.hypot(a - u, b - v) < gap)) continue;
      got.push([u, v]);
      fn(u, v, got.length - 1);
    }
  }

  // ---- the blocks ---------------------------------------------------------------------------------------------------
  /** Something solid within r meters? */
  taken(u, v, r) {
    const [x, z] = this.w(u, v);
    return this.P.solids.near(x, z, r).some((o) => Math.hypot(o.x - x, o.z - z) < (o.r || Math.hypot(o.hx, o.hz)) + r);
  }
  floor(kind, u0, v0, u1, v1, soft = 2.4, at = null) {
    this.floors.push({ kind: FLOOR[kind], u0, v0, u1, v1, soft, at });
  }
  /** The middle: main stage in the north, a sea of people, a food court around a merry-go-round in the south. */
  stage() {
    const b = this.block['2_1'],
      { u0, u1, v0, v1 } = b,
      R = this.R,
      c = 34;
    this.floor('dust', u0 + 1, v0 + 2, u1 - 1, -2, 3);
    this.floor('chips', u0 + 1.4, 0, u1 - 1.4, v1 - 1.4, 1.6);
    const s = this.put('piewarmer', 0, v0 + 9.6, S);
    this.stageAt = [s.x, this.y, s.z];
    this.fence('barrier', -25, v0 + 20.4, 25, v0 + 20.4, 2.5);
    // the crowd, tight in front and loose at the back
    this.folk(860, (i) => {
      const f = Math.pow(i / 860, 0.84),
        v = v0 + 21.6 + f * 44 + R.range(-0.4, 0.4),
        u = R.range(-26, 26);
      if (Math.abs(u) < 4.4 && v > -20.6 && v < -12.6) return null;
      if (Math.hypot(Math.abs(u) - 18.6, v + 26) < 2.9) return null;
      return [u, v, 180 + Math.atan2(u, 70) / D + R.range(-12, 12), R() < 0.64 - f * 0.4 ? 2 : R() < 0.4 ? 1 : R() < 0.1 ? 3 : 0];
    });
    this.put('mixer', 0, -16.6, S, 1, { tint: dye('#26406b') });
    for (const k of [1, -1]) {
      this.put('speakers', k * 18.6, -26, S);
      this.put('lightmast', k * 24.6, -7, 180 + k * 30);
      for (let i = 0; i < 4; i++)
        this.put('flag', k * 26.6, v0 + 26 + i * 11, 30, 1.2, { tint: FLAG[(i + (k > 0 ? 3 : 0)) % 6] });
    }
    // a merry-go-round among the tables
    this.ride(Carousel, 'carobase', 0, c, S, CLOTH);
    this.tables('eating', -25, 2, 25, 66, 4.7, 4.9, 0.8, (u, v) => Math.hypot(u, v - c) > 11.6);
    for (let i = 0; i < 26; i++) {
      const a = R.range(0, 6.283);
      this.folk(1, () => [Math.sin(a) * 9.3, c + Math.cos(a) * 9.3, a / D + 180, R() < 0.35 ? 1 : 0]);
    }
    for (const v of [6, 17, 51, 62]) this.put('festoon', 0, v, S, 1.0);
    for (const k of [1, -1]) for (const v of [11, 34, 57]) this.put('festoon', k * 18.6, v, S, 0.86);
    this.front(b, { s: FOOD, w: FOOD, e: FOOD }, { queue: 1.1 });
    this.fence('tempfence', u0 + 6, v0 + 1, u1 - 6, v0 + 1, 3.5, () => ({ tint: this.pick(SHADE) }));
    this.walk([-26, 1], [26, 1], [26, 66], [-26, 66]);
    this.walk([-10.4, c - 10.4], [10.4, c - 10.4], [10.4, c + 10.4], [-10.4, c + 10.4]);
    this.lights.push(
      ...[
        [-15, v0 + 34, [1, 0.35, 0.55]],
        [15, v0 + 34, [0.4, 0.6, 1]],
        [0, v0 + 44, [1, 0.62, 0.25]],
        [-10, -12, [0.6, 0.35, 1]],
        [12, -10, [1, 0.5, 0.3]],
      ].map(([u, v, k]) => [...this.w(u, v), 24, ...k, 0.75]),
    );
  }
  /** Sets a ride on its base. */
  ride(K, base, u, v, yaw, ...a) {
    this.put(base, u, v, yaw, 1, { tint: RIDE_TINT[base] || '#e2453f' });
    const [x, z] = this.w(u, v),
      r = new K(this.P.props, x, this.y, z, (yaw + this.rot) * D, ...a);
    this.rides.push(r);
    return r;
  }
  /** North: a dirt arena you can drive into, between grandstands. */
  paddock() {
    const b = this.block['1_0'],
      R = this.R,
      { u0, u1, v0, v1 } = b,
      m = (u0 + u1) / 2,
      c = v0 + 31,
      seats = (u, v, yaw) => {
        const cs = Math.cos(yaw * D),
          sn = Math.sin(yaw * D);
        this.put('grandstand', u, v, yaw, 1, { tint: this.pick(CLOTH) });
        this.folk(46, () => {
          const r = R.int(0, 5),
            a = R.range(-5.6, 5.6),
            q = 2.2 - r * 0.85;
          return [
            u + a * cs + q * sn,
            v - a * sn + q * cs,
            yaw + R.range(-14, 14),
            R() < 0.25 ? 5 : R() < 0.4 ? 2 : 4,
            R.range(0, 0) + r * 0.5,
          ];
        });
      };
    this.floor('dust', u0 + 10, v0 + 8, u1 - 8, v1 - 14, 2);
    for (let u = u0 + 20; u < u1 - 12; u += 12.6) seats(u, v0 + 5, S);
    for (let u = u0 + 20; u < u1 - 12; u += 12.6) if (Math.abs(u - m) > 14) seats(u, v1 - 12.4, N);
    for (let v = v0 + 16; v < v1 - 20; v += 12.6) seats(u1 - 5, v, W);
    this.put('screen', u0 + 7, c, E, 1.25);
    for (const [u, v] of [
      [u0 + 6, v0 + 9],
      [u0 + 6, v1 - 18],
      [u1 - 4, v0 + 4],
    ])
      this.put('lightmast', u, v, Math.atan2(m - u, c - v) / D);
    // tire walls, open toward the street in the middle of the south side
    for (let u = u0 + 14; u < u1 - 11; u += 2.5) {
      this.put('tires', u, v0 + 9.6, 0);
      if (Math.abs(u - m) > 8.4) this.put('tires', u, v1 - 17, 0);
    }
    for (let v = v0 + 12; v < v1 - 18; v += 2.5) {
      this.put('tires', u1 - 9.8, v, 90);
      this.put('tires', u0 + 13, v, 90);
    }
    // something to go around: tires in two rings and bales in between
    for (const k of [1, -1])
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283;
        this.put('tires', m + k * 33 + Math.sin(a) * 3.6, c + Math.cos(a) * 3.6, a / D);
      }
    for (let i = 0; i < 5; i++) this.put('bale', m - 14 + i * 7, c + (i % 2 ? 3 : -3), i * 40);
    for (const k of [1, -1]) {
      this.put('flag', m + k * 8.6, v1 - 9, 30, 1.2, { tint: FLAG[0] });
      this.put('flag', m + k * 8.6, v1 - 3, 30, 1.2, { tint: FLAG[1] });
      this.row(k > 0 ? GAMES : FOOD, k > 0 ? m + 10.4 : u0 + 4, v1 - 2.2, k > 0 ? u1 - 4 : m - 10.4, v1 - 2.2, S, { queue: 1 });
    }
    this.put('bunting', m, v1 - 6, S, 1, { tint: FLAG[2] });
    for (let u = u0 + 4, i = 0; u < u1; u += 8, i++) this.put('flag', u, v0 + 1.2, 30, 1.1, { tint: FLAG[i % 6] });
    this.walk([u0 + 1, v1 - 1], [m - 9, v1 - 1], [m - 9, v1 - 0.6], [u0 + 1, v1 - 0.6]);
    this.walk([m + 9, v1 - 1], [u1 - 1, v1 - 1], [u1 - 1, v1 - 0.6], [m + 9, v1 - 0.6]);
    this.arena = [...this.w(m, c), 44];
  }
  /** Northeast: everything that spins, drops, swings or screams. */
  funpark() {
    const b = this.block['3_0'],
      { u0, u1, v0, v1 } = b,
      { props } = this.P,
      R = this.R,
      y = this.y;
    this.floor('chips', u0 + 1.2, v0 + 1.2, u1 - 1.2, v1 - 1.2, 1.8);
    this.ride(Wheel, 'wheelbase', 112, -132, S, CLOTH);
    this.ride(DropTower, 'droptower', 70, -112, S);
    this.ride(Hoist, 'hoistpole', 156, -112, S, CLOTH);
    this.ride(Tinny, 'tinnyframe', 68, -84, S);
    this.ride(Billy, 'billybase', 100, -96, S, CLOTH);
    this.ride(Dodgems, 'dodgemhall', 136, -27, S, CLOTH);
    this.ride(Carousel, 'carobase', 76, -34, S, [CLOTH[5], CLOTH[8], CLOTH[0]]);
    const sl = this.put('slippery', 104, -48, S, 1, { tint: CLOTH[1] });
    this.rides.push(new Slide(props, sl.x, y, sl.z, sl.yaw, CLOTH));
    this.put('dunnyride', 146, -68, S);
    this.lights.push([...this.w(146, -56), 18, 0.5, 1, 0.45, 0.6]);
    // the track: chain hill in the east, a dive to the west, back over the street and through the markets
    const pts = [
      [181, 2.0, -62], // station
      [181, 2.1, -80],
      [181, 6, -94],
      [180.4, 15, -110],
      [178, 24.5, -126],
      [171, 28.5, -138],
      [158, 25.5, -143.4],
      [142, 11, -144.6],
      [128, 6.2, -144.4],
      [112, 12.4, -144],
      [96, 15.4, -144],
      [80, 10, -143.6],
      [64, 6, -140],
      [54, 10, -130],
      [50.6, 13, -116],
      [50.2, 8, -101],
      [50, 5, -88],
      [50, 9.5, -72],
      [50.2, 11.4, -58],
      [51, 7.5, -44],
      [54, 5.4, -31],
      [60, 9.6, -19],
      [72, 12, -12.6],
      [90, 10.4, -11.6],
      [110, 9.4, -11.4],
      [128, 11.2, -11.6],
      [142, 11, -7],
      [150, 11.2, 4],
      [152, 10, 16],
      [159, 8.2, 25],
      [170, 9, 26.4],
      [179, 10.6, 18],
      [181.6, 10.8, 5],
      [181.4, 9.8, -9],
      [181.2, 5.6, -26],
      [181, 2.6, -42],
    ].map(([u, h, v]) => {
      const [x, z] = this.w(u, v);
      return [x, y + h, z];
    });
    const st = this.put('snakestation', 181, -64, S);
    st.y = y - 0.55;
    st.mx = null;
    const back = (x, z) => {
      const c = Math.cos(this.T.rot),
        s = Math.sin(this.T.rot),
        a = x - this.T.x,
        d = z - this.T.z;
      return [a * c + d * s, -a * s + d * c];
    };
    this.coaster = new Coaster({
      props,
      mat: props.mat,
      scene: this.e.scene,
      pts,
      lift: [1, 5],
      station: 0,
      ground: () => y,
      keep: (x, z) => {
        const [u, v] = back(x, z);
        return !this.road(u, v, 1.4) && !this.taken(u, v, 0.7);
      },
    });
    for (const [x, z] of this.coaster.feet) this.P.solids.circle(x, z, 0.3, y, y + 12);
    this.rides.push(this.coaster);
    // people looking up, waiting in line and working out who goes with whom
    for (const [u, v, n] of [
      [70, -102, 12],
      [112, -122, 16],
      [156, -98, 12],
      [68, -75, 10],
      [100, -84.6, 12],
      [136, -14.6, 12],
      [76, -23, 14],
      [104, -33, 12],
      [146, -56, 14],
      [173, -64, 14],
    ]) {
      this.folk(n, () => {
        const a = R.range(-1.4, 1.4),
          d = R.range(1, 5);
        return [u + Math.sin(a) * d * 1.6, v + Math.cos(a) * d * 0.6, 180 + R.range(-50, 50), R() < 0.25 ? 1 : 0];
      });
      if (!this.taken(u + 6.8, v + 1.2, 1.6)) this.put('ticketbooth', u + 6.8, v + 1.2, S, 1, { tint: this.pick(CLOTH) });
    }
    this.front(b, { s: GAMES, w: GAMES }, { queue: 1 });
    // what fits in between
    const inside = [u0 + 14, v0 + 8, u1 - 11, v1 - 9];
    this.scatter(
      34,
      ...inside,
      8,
      (u, v, i) => {
        const t = ['chikostand', 'truckice', 'stall', 'duckpond', 'striker', 'eating', 'game', 'stall', 'clowns', 'game'][i % 10];
        this.put(t, u, v, R.pick([0, 90, -90, 180]), 1, { tint: this.pick(CLOTH) });
      },
      (u, v) => !this.taken(u, v, 3.5),
    );
    this.scatter(
      120,
      ...inside,
      3.6,
      (u, v, i) => {
        if (i % 6 === 0) this.put('festoon', u, v, R.pick([0, 90]), 0.7);
        else if (i % 6 === 2) this.put('eating', u, v, R.range(0, 90), 1, { tint: this.pick(CLOTH) });
        else if (i % 6 === 1) this.put('flag', u, v, 30, 1.15, { tint: FLAG[i % 5] });
        else this.knot(u, v, R.int(3, 6));
      },
      (u, v) => !this.taken(u, v, 1.3),
    );
    this.walk([58, -93], [170, -93], [170, -44], [58, -44]);
    this.walk([86, -120], [126, -120], [126, -14], [86, -14]);
  }
  /** West of the stage: sideshow alley, stalls back to back, with a lane of lamps down the middle. */
  alley() {
    const b = this.block['1_1'],
      { u0, u1, v0, v1 } = b,
      m = (u0 + u1) / 2,
      a = v0 + 11,
      z = v1 - 11;
    this.floor('straw', u0 + 1.4, v0 + 1.4, u1 - 1.4, v1 - 1.4, 1.6);
    this.front(b, { n: GAMES, s: GAMES, w: GAMES, e: GAMES }, { queue: 1.1 });
    this.row(GAMES, m - 4.6, z, m - 4.6, a, E, { queue: 0.7 });
    this.row(GAMES, m + 4.6, a, m + 4.6, z, W, { queue: 0.7 });
    this.row(GAMES, m - 13, a, m - 13, z, W, { queue: 0.7 });
    this.row(GAMES, m + 13, z, m + 13, a, E, { queue: 0.7 });
    for (let v = a + 2; v < z; v += 8) {
      this.put('festoon', m, v, S, 0.54);
      for (const k of [1, -1]) this.put('festoon', m + k * 20, v + 4, S, 0.72, {});
    }
    this.walk([m - 1.4, a - 1], [m + 1.4, a - 1], [m + 1.4, z + 1], [m - 1.4, z + 1]);
    this.walk([m - 17, a - 2], [m + 17, a - 2], [m + 17, z + 2], [m - 17, z + 2]);
    this.walk([m - 22, a - 3], [m + 22, a - 3], [m + 22, z + 3], [m - 22, z + 3]);
    for (let v = a + 6; v < z; v += 11) for (const k of [0, 19, -19]) this.knot(m + k, v, 4, 0.9);
  }
  /** The food court proper: long tables under strings of lamps. */
  food() {
    const b = this.block['1_2'],
      R = this.R,
      { u0, u1, v0, v1 } = b,
      m = (u0 + u1) / 2,
      c = (v0 + v1) / 2;
    this.floor('planks', u0 + 7.6, v0 + 7.6, u1 - 7.6, v1 - 7.6, 0.2);
    this.front(b, { n: FOOD, s: FOOD, w: FOOD, e: FOOD }, { queue: 1.2 });
    this.tables(
      'longtable',
      m - 22,
      v0 + 12.6,
      m + 22,
      v1 - 12,
      3.7,
      6.5,
      0.88,
      (u, v) => Math.hypot(u - m, (v - c) * 1.2) > 8.6,
    );
    this.put('bar', m, c - 2.4, N, 1, { tint: CLOTH[1] });
    this.put('bar', m, c + 2.4, S, 1, { tint: CLOTH[3] });
    this.folk(26, (i) => [m + R.range(-5, 5), c + (i % 2 ? 1 : -1) * R.range(4.9, 6.4), i % 2 ? 180 : 0, R() < 0.35 ? 1 : 0]);
    for (let v = v0 + 12; v < v1 - 8; v += 9.4) for (const k of [-15, 0, 15]) this.put('festoon', m + k, v, S, 0.86);
    this.put('waysign', u0 + 9, v0 + 9, 20);
    this.walk([u0 + 9, v0 + 9], [u1 - 9, v0 + 9], [u1 - 9, v1 - 9], [u0 + 9, v1 - 9]);
  }
  /** West: a woolshed for guitars, a cooler for everything with a plug, a beer garden in between. */
  shed() {
    const b = this.block['0_1'],
      R = this.R,
      { u0, u1, v0, v1 } = b,
      c = (u0 + u1) / 2 - 2,
      m = (v0 + v1) / 2,
      crowd = (v, sd, n) =>
        this.folk(n, (i) => {
          const f = Math.pow(i / n, 0.85),
            q = 1.4 + f * 22,
            u = c + R.range(-1, 1) * (12 + f * 9);
          return [u, v + sd * q, (sd > 0 ? 180 : 0) + R.range(-16, 16), R() < 0.55 - f * 0.3 ? 2 : R() < 0.35 ? 1 : 0];
        });
    this.floor('dust', u0 + 2, v0 + 2, u1 - 7, m - 12, 2.4);
    this.floor('stripes', u0 + 6, m + 14, u1 - 9, v1 - 14, 1.6);
    this.floor('lawn', u0 + 2, m - 13, u1 - 7, m + 13, 1.4);
    this.put('shedstage', c, v0 + 9, S);
    this.fence('barrier', c - 13, v0 + 16.4, c + 13, v0 + 16.4, 2.5);
    crowd(v0 + 17.4, 1, 220);
    this.put('eskystage', c, v1 - 9, N);
    this.fence('barrier', c - 13, v1 - 16.4, c + 13, v1 - 16.4, 2.5);
    crowd(v1 - 17.4, -1, 240);
    for (const [v, a] of [
      [v0 + 30, S],
      [v1 - 30, N],
    ])
      for (const k of [1, -1]) this.put('speakers', c + k * 19, v, a, 0.7);
    this.row(FOOD, u0 + 6, m - 8.6, u1 - 10, m - 8.6, N, { queue: 0.6 });
    this.row(FOOD, u1 - 10, m + 8.6, u0 + 6, m + 8.6, S, { queue: 0.6 });
    this.tables('eating', u0 + 7, m - 2.4, u1 - 11, m + 2.6, 4.7, 4.8, 0.75);
    this.front(b, { e: FOOD, n: MARKET, s: FOOD }, { queue: 1 });
    this.fence('tempfence', u0 + 1.2, v0 + 4, u0 + 1.2, v1 - 4, 3.5, () => ({ tint: this.pick(SHADE) }));
    for (let v = v0 + 24; v < v1 - 20; v += 11) this.put('festoon', c + (Math.round(v) % 2 ? 12 : -12), v, S, 1);
    this.lights.push(
      ...[
        [c, v0 + 24, [1, 0.6, 0.3]],
        [c, v1 - 24, [0.35, 0.65, 1]],
        [c - 10, v1 - 32, [1, 0.35, 0.7]],
      ].map(([u, v, k]) => [...this.w(u, v), 22, ...k, 0.7]),
    );
  }
  /** Northwest: where it all comes from. Trucks, boxes, cables. */
  backstage() {
    const b = this.block['0_0'],
      R = this.R,
      { u0, u1, v0, v1 } = b;
    for (let i = 0; i < 9; i++) this.put('semi', u0 + 8 + i * 4.6, v0 + 12.4, i % 2 ? 0 : 180, 1, { tint: this.pick(PAINT) });
    for (let i = 0; i < 12; i++)
      this.put('pvan', u1 - 19 + (i % 6) * 2.8, v0 + 6 + Math.floor(i / 6) * 7, 0, 1, { tint: this.pick(PAINT) });
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        if (R() < 0.1) continue;
        const u = u0 + 6 + i * 6.3,
          v = v0 + 27 + j * 5.2;
        this.put('container', u, v, 0, 1, { tint: this.pick(BOX) });
        if (R() < 0.45)
          this.put('container', u + R.range(-0.4, 0.4), v, 0, 1, { y: this.y + 2.6, ghost: 1, tint: this.pick(BOX) });
      }
    for (let i = 0; i < 6; i++) this.put('genset', u1 - 9, v0 + 25 + i * 4.4, 90);
    for (let i = 0; i < 16; i++)
      this.put('loo', u1 - 15.4 + (i % 8) * 1.4, v0 + 20.6 + Math.floor(i / 8) * 1.6, i < 8 ? 180 : 0, 1, { tint: LOO[0] });
    for (let i = 0; i < 7; i++) this.put('caravan', u0 + 6 + i * 8.4, v1 - 14, 0, 1, { tint: this.pick(CLOTH) });
    for (const [u, v] of [
      [u0 + 4, v0 + 24],
      [u1 - 4, v0 + 24],
      [u1 - 4, v1 - 14],
    ])
      this.put('lightmast', u, v, R.range(0, 360));
    this.front(b, { s: FOOD }, { queue: 0.9 });
    for (const [a, c, d, e] of [
      [u0 + 2, v0 + 1.4, u1 - 2, v0 + 1.4],
      [u1 - 1.4, v0 + 4, u1 - 1.4, v1 - 6],
      [u0 + 1.4, v0 + 4, u0 + 1.4, v1 - 6],
    ])
      this.fence('tempfence', a, c, d, e, 3.5, () => ({ tint: this.pick(SHADE) }));
  }
  /** Southwest: the ute muster. Rows and rows of them, flags up. */
  utes() {
    const b = this.block['0_3'],
      R = this.R,
      { u0, u1, v0, v1 } = b,
      m = (u0 + u1) / 2,
      kinds = ['pute', 'pute', 'pute', 'pute', 'p4wd', 'pwagon', 'pvan'];
    this.floor('straw', u0 + 1, v0 + 1, u1 - 1, v1 - 1, 5);
    for (let v = v0 + 4, row = 0; v < v1 - 4; v += row % 2 ? 11.4 : 5.4, row++)
      for (let u = u0 + 5; u < u1 - 10; u += 2.9) {
        // a cross lane in the middle, and a few that have left early
        if (Math.abs(u - m) < 4.4 || R() < 0.06) continue;
        this.put(R.pick(kinds), u + R.range(-0.12, 0.12), v + R.range(-0.2, 0.2), row % 2 ? 0 : 180, 1, {
          tint: this.pick(PAINT),
        });
        if (row % 2 && R() < 0.1) this.knot(u, v + 5.6, 4, 1.0);
      }
    for (let u = u0 + 4, i = 0; u < u1; u += 9, i++) this.put('flag', u, v0 + 0.9, 30, 1.2, { tint: FLAG[i % 6] });
    for (const u of [u0 + 24, m, u1 - 24]) this.put('lightmast', u, v1 - 2.4, 180);
    this.row([...MARKET, ['bar', 1]], u1 - 2, v0 + 5, u1 - 2, v1 - 5, E, { queue: 1 });
    this.walk([u0 + 4, v0 + 13], [u1 - 9, v0 + 13], [u1 - 9, v0 + 17], [u0 + 4, v0 + 17]);
    this.walk([m - 2, v0 + 4], [m + 2, v0 + 4], [m + 2, v1 - 4], [m - 2, v1 - 4]);
  }
  /** South: the way in. The roll on its pedestal, a painted sun around it, show cars in a ring. */
  plaza() {
    const b = this.block['2_3'],
      { u0, u1, v0, v1 } = b,
      c = v0 + 29,
      R = this.R;
    this.floor('sun', -24, c - 24, 24, c + 24, 0.4, [0, c]);
    this.put('bigroll', 0, c, S);
    this.rollAt = this.w(0, c);
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * 6.283;
      this.put('flag', Math.sin(a) * 9.6, c + Math.cos(a) * 9.6, 30, 1.15, { tint: FLAG[i % 6] });
    }
    // show cars on the points of the sun, noses in; the south and the north stay open
    const spots = [38, 62, 86, 110, 134, -38, -62, -86, -110, -134];
    this.F.cars?.slice(0, spots.length).forEach(([id, team = -1], i) => {
      const a = spots[i] * D,
        [x, z] = this.w(Math.sin(a) * 21.4, c + Math.cos(a) * 21.4);
      this.cars.push([x, z, spots[i] + 180 + 24 + this.rot, id, team]);
      this.put('barrier', Math.sin(a) * 25.4, c + Math.cos(a) * 25.4, spots[i]);
      if (i % 2) this.knot(Math.sin(a + 0.21) * 23, c + Math.cos(a + 0.21) * 23, 3);
      this.put('feather', Math.sin(a + 0.2) * 24.6, c + Math.cos(a + 0.2) * 24.6, spots[i], 1.05, { tint: FLAG[i % 6] });
    });
    for (const k of [1, -1]) {
      // rows with their backs to the streets left and right, and rows that look at those streets
      this.row(
        k > 0 ? FOOD : GAMES,
        k * (u1 - 9.4),
        k > 0 ? v0 + 6 : v1 - 4,
        k * (u1 - 9.4),
        k > 0 ? v1 - 4 : v0 + 6,
        k > 0 ? W : E,
        { queue: 0.8 },
      );
      this.row(
        k > 0 ? GAMES : FOOD,
        k * (u1 - 2),
        k > 0 ? v1 - 4 : v0 + 5,
        k * (u1 - 2),
        k > 0 ? v0 + 5 : v1 - 4,
        k > 0 ? E : W,
        { queue: 0.8 },
      );
      this.row(MARKET, k > 0 ? 11 : -(u1 - 8), v0 + 2, k > 0 ? u1 - 8 : -11, v0 + 2, N, { queue: 1 });
      this.put('ticketbooth', k * 11.4, v0 + 9, N, 1.15, { tint: CLOTH[k > 0 ? 0 : 2] });
      this.put('screen', k * 19, v1 - 4, k * -14, 0.95);
      this.put('waysign', k * 9, v0 + 5, 40);
      this.walk([k * 9, v0 + 6], [k * 12, v0 + 6], [k * 12, v0 + 9.6], [k * 9, v0 + 9.6]);
    }
    // nothing at the south end: the first thing to see is the roll
    for (const v of [v0 + 4, v0 + 10]) this.put('festoon', 0, v, S, 1);
    for (const [u, v] of [
      [-7, c + 13],
      [9, c - 14],
      [14, c + 9],
      [-15, c - 7],
    ])
      this.knot(u, v, 4);
    this.walk(
      ...Array.from({ length: 12 }, (_, i) => [Math.sin((i / 12) * 6.283) * 11.4, c + Math.cos((i / 12) * 6.283) * 11.4]),
    );
    this.walk(...Array.from({ length: 12 }, (_, i) => [Math.sin((i / 12) * 6.283) * 24, c + Math.cos((i / 12) * 6.283) * 22.6]));
  }
  /** Southeast: tents, swags, caravans and the smell of breakfast. */
  camp() {
    const b = this.block['3_2'],
      R = this.R,
      { u0, u1, v0, v1 } = b,
      fires = [];
    this.floor('lawn', u0 + 7, v0 + 7, u1 - 1.4, v1 - 1.4, 4);
    this.front({ ...b, v1: v0 + 84 }, { w: FOOD, n: MARKET }, { queue: 0.9 });
    // campfires first, then everybody finds a place around them
    this.scatter(13, u0 + 13, v0 + 14, u1 - 8, v1 - 9, 17, (u, v) => {
      fires.push([u, v]);
      this.put('campfire', u, v, R.range(0, 360));
      this.folk(R.int(5, 9), (i) => {
        const a = 0.4 + i * 0.75 + R.range(-0.2, 0.2);
        return [u + Math.sin(a) * 2.6, v + Math.cos(a) * 2.6, a / D + 180, R() < 0.3 ? 1 : 0];
      });
    });
    const clear = (u, v) => fires.every(([a, c]) => Math.hypot(a - u, c - v) > 4.8);
    let k = 0;
    this.scatter(
      30,
      u0 + 11,
      v0 + 11,
      u1 - 6,
      v1 - 6,
      7.6,
      (u, v) => {
        const t = ['caravan', 'belltent', 'p4wd', 'gazebo', 'caravan', 'pwagon'][k++ % 6];
        this.put(t, u, v, R.pick([0, 90, 180, 270]) + R.range(-12, 12), 1, {
          tint: this.pick(t[0] === 'p' ? PAINT : t === 'belltent' ? TENT : CLOTH),
        });
        if (t === 'gazebo') this.knot(u, v, 4, 0.9);
      },
      clear,
    );
    this.scatter(
      150,
      u0 + 9,
      v0 + 9,
      u1 - 3.4,
      v1 - 3.4,
      3.3,
      (u, v, i) => {
        const f = fires.reduce((a, c) => (Math.hypot(c[0] - u, c[1] - v) < Math.hypot(a[0] - u, a[1] - v) ? c : a), [1e3, 1e3]);
        // doors look at the nearest fire
        this.put(i % 7 === 6 ? 'swag' : 'tent', u, v, Math.atan2(f[0] - u, f[1] - v) / D + R.range(-20, 20), R.range(0.86, 1.1), {
          tint: this.pick(TENT),
        });
      },
      (u, v) => clear(u, v) && !this.taken(u, v, 1.5),
    );
    for (let i = 0; i < 14; i++) this.put('loo', u1 - 1.6, v0 + 20 + i * 1.5, 90, 1, { tint: LOO[1 + (i % 2)] });
    for (let i = 0; i < 10; i++) this.put('loo', u0 + 2, v1 - 30 + i * 1.5, -90, 1, { tint: LOO[0] });
    this.put('watertank', u1 - 4, v1 - 5, 0);
    for (const [u, v] of [
      [u0 + 3, v1 - 3],
      [u1 - 3, v0 + 46],
      [u1 - 3, v0 + 104],
    ])
      this.put('lightmast', u, v, 225);
    for (let v = v0 + 88, i = 0; v < v1 - 32; v += 7, i++) this.put('flag', u0 + 1.4, v, 30, 1.1, { tint: FLAG[i % 6] });
    for (let v = v0 + 46, i = 0; v < v1 - 8; v += 9, i++) this.put('flag', u1 - 1.2, v, 30, 1.1, { tint: FLAG[(i + 2) % 6] });
    for (let i = 0; i < 9; i++) this.put('festoon', u0 + 20 + (i % 3) * 16, v0 + 20 + Math.floor(i / 3) * 38, 90 * (i % 2), 0.8);
    this.walk([u0 + 9, v0 + 9], [u1 - 5, v0 + 9], [u1 - 5, v1 - 5], [u0 + 9, v1 - 5]);
    this.walk([u0 + 26, v0 + 26], [u0 + 42, v0 + 26], [u0 + 42, v1 - 26], [u0 + 26, v1 - 26]);
  }
  /** East: markets, wood chips and animals, with a snake overhead. */
  market() {
    const b = this.block['4_2'],
      R = this.R,
      { u0, u1, v0, v1 } = b;
    this.floor('straw', u0 + 1.4, v0 + 1.4, u1 - 1.4, v1 - 1.4, 1.8);
    this.front(b, { n: MARKET, w: MARKET, s: MARKET }, { queue: 1 });
    for (const [u, v] of [
      [u0 + 14, v0 + 15],
      [u0 + 26.4, v0 + 15],
      [u0 + 14, v0 + 53],
      [u0 + 26.4, v0 + 53],
    ]) {
      this.put('marquee', u, v, 0, 1, { tint: this.pick(CLOTH) });
      this.folk(9, (i) => [u + R.range(-2.4, 2.4), v + (i % 2 ? 1 : -1) * R.range(4.2, 6), i % 2 ? 180 : 0, R() < 0.2 ? 1 : 0]);
    }
    this.put('woodchop', u0 + 20, v0 + 27, S);
    this.folk(44, () => [
      u0 + 20 + R.range(-8, 8),
      v0 + 27 + R.range(4, 12),
      180 + R.range(-15, 15),
      R() < 0.4 ? 2 : R() < 0.3 ? 1 : 0,
    ]);
    /** Pens with something to pet: [x, z, kind]. The animals belong to the wildlife. */
    this.pens = [];
    for (const [u, v, kind] of [
      [u0 + 42, v0 + 36, 'sheep'],
      [u0 + 54, v0 + 38, 'cow'],
      [u0 + 42, v0 + 49, 'camel'],
      [u0 + 54.4, v0 + 51, 'emu'],
      [u0 + 43, v0 + 12, 'roo'],
    ]) {
      const p = this.put('pen', u, v, R.range(0, 90));
      this.pens.push([p.x, p.z, kind]);
      this.folk(9, () => {
        const a = R.range(-3, 3);
        return [u + Math.sin(a) * 5.7, v + Math.cos(a) * 5.7, a / D + 180, R() < 0.3 ? 1 : 0];
      });
    }
    this.put('windmill', u1 - 6, v1 - 8, 200);
    this.put('waysign', u0 + 33.6, v0 + 28, 60);
    this.scatter(
      12,
      u0 + 34,
      v0 + 8,
      u1 - 5,
      v1 - 8,
      5,
      (u, v, i) =>
        i % 3 ? this.put('eating', u, v, R.range(0, 90), 1, { tint: this.pick(CLOTH) }) : this.put('bale', u, v, i * 33),
      (u, v) => !this.taken(u, v, 1.8),
    );
    for (const v of [v0 + 22, v0 + 40]) this.put('bunting', u0 + 20, v, S, 1.1, { tint: this.pick(FLAG) });
    this.fence('tempfence', u1 - 1.4, v0 + 12, u1 - 1.4, v1 - 4, 3.5, () => ({ tint: this.pick(SHADE) }));
    this.walk([u0 + 7.6, v0 + 8], [u0 + 33, v0 + 8], [u0 + 33, v1 - 8], [u0 + 7.6, v1 - 8]);
    this.walk([u0 + 36, v0 + 43], [u1 - 4, v0 + 44], [u1 - 4, v1 - 9], [u0 + 36, v1 - 9]);
  }
  /** Southeast corner: balloons on the ground, balloons in the air, picnic in between. */
  balloons() {
    const b = this.block['4_3'],
      R = this.R,
      { u0, u1, v0, v1 } = b,
      P = this.P;
    this.floor('lawn', u0 + 1.4, v0 + 1.4, u1 - 1.4, v1 - 1.4, 2.4);
    const ground = [
      [u0 + 19, v0 + 22, 0.85],
      [u0 + 50, v0 + 20, 0.95],
      [u0 + 34, v0 + 47, 0.9],
    ];
    ground.forEach(([u, v, s], i) => {
      const [x, z] = this.w(u, v),
        y = this.y;
      for (const type of [i % 2 ? 'balloon2' : 'balloon', 'basket']) P.props.add(type, { x, y, z, yaw: i, s });
      P.solids.circle(x, z, 1.2, y, y + 3);
      this.folk(14, (k) => {
        const a = (k / 14) * 6.283;
        return [u + Math.sin(a) * 4.2, v + Math.cos(a) * 4.2, a / D + 180, R() < 0.4 ? 1 : 0];
      });
      this.lights.push([x, z, 14, 1, 0.7, 0.35, 0.8]);
    });
    this.front(b, { n: FOOD, w: MARKET }, { queue: 0.8 });
    this.scatter(
      26,
      u0 + 9,
      v0 + 9,
      u1 - 4,
      v1 - 4,
      5,
      (u, v, i) => (i % 2 ? this.put('eating', u, v, R.range(0, 90), 1, { tint: this.pick(CLOTH) }) : this.knot(u, v, 4)),
      (u, v) => ground.every(([a, c]) => Math.hypot(a - u, c - v) > 6.4) && !this.taken(u, v, 1.4),
    );
    this.fence('tempfence', u1 - 1.4, v0 + 4, u1 - 1.4, v1 - 4, 3.5, () => ({ tint: this.pick(SHADE) }));
    for (let i = 0; i < 9; i++) this.put('flag', u0 + 6 + i * 7.4, v1 - 2, 30, 1.15, { tint: FLAG[i % 6] });
    this.walk([u0 + 8, v0 + 9], [u1 - 5, v0 + 9], [u1 - 5, v1 - 5], [u0 + 8, v1 - 5]);
  }
  /** Strings of lamps and bunting over every street, cars along the outside, and the four gates. */
  overhead() {
    let k = 0;
    for (const [a, b, c, d] of this.streets) {
      const L = Math.hypot(c - a, d - b),
        n = Math.max(1, Math.round((L - 12) / 11)),
        yaw = Math.abs(c - a) > 1 ? 90 : 0;
      for (let i = 0; i < n; i++) {
        const f = (6 + ((L - 12) * (i + 0.5)) / n) / L;
        // poles stand 4.6 m from the middle, just off the road
        this.put(k++ % 3 === 2 ? 'bunting' : 'festoon', lerp(a, c, f), lerp(b, d, f), yaw, 0.55, { tint: this.pick(FLAG) });
      }
    }
    // late arrivals park nose to the ring road
    const { cols, rows } = this.T,
      R = this.R,
      [w, e, n, s] = [cols[0], cols.at(-1), rows[0], rows.at(-1)],
      G = layoutTown(this.T).gates,
      free = (u, v) =>
        Object.values(G).every((g) => Math.hypot(...[this.w(u, v)[0] - g.x, this.w(u, v)[1] - g.z]) > 0) && !this.gateway(u, v);
    const kinds = ['pute', 'pwagon', 'p4wd', 'pvan', 'pute'];
    for (let v = n + 6; v < s - 4; v += 3.1)
      for (const [u, yaw] of [
        [w - 7.6, 90],
        [e + 7.6, -90],
      ])
        if (R() < 0.8 && free(u, v)) this.put(R.pick(kinds), u, v, yaw + R.range(-4, 4), 1, { tint: this.pick(PAINT) });
    for (let u = w + 4; u < e - 4; u += 3.1)
      if (R() < 0.8 && Math.abs(u) > 31 && free(u, s + 7.6))
        this.put(R.pick(kinds), u, s + 7.6, 180 + R.range(-4, 4), 1, { tint: this.pick(PAINT) });
    for (let u = w + 6, i = 0; u < e; u += 7.4, i++)
      if (free(u, n - 6)) this.put('flag', u, n - 6, 30, 1.2, { tint: FLAG[i % 6] });
    for (const g of Object.values(G)) {
      // halfway out on each of the four roads in
      const x = g.x - Math.sin(g.h) * 30,
        z = g.z - Math.cos(g.h) * 30;
      this.P.put('gate', x, z, g.h / D, 0.86, { y: this.y, fest: 1 });
      for (const q of [1, -1])
        for (let i = 0; i < 3; i++) {
          const o = 6 + i * 7;
          this.P.put(
            'flag',
            x + Math.cos(g.h) * q * 6 + Math.sin(g.h) * o,
            z - Math.sin(g.h) * q * 6 + Math.cos(g.h) * o,
            30,
            1.15,
            { y: this.y, tint: FLAG[(i * 2 + (q > 0 ? 1 : 0)) % 6] },
          );
        }
    }
  }
  /** Outside the ring: fields full of cars, tents, caravans, trucks and hay, and lamps along the four roads in. */
  outskirts() {
    const R = this.R,
      roads = this.e.roads,
      /** Flat ground that is not a road and not too close to one. */
      open = (u, v, m = 5) => {
        if (Math.hypot(u, v) > 322) return false;
        const [x, z] = this.w(u, v),
          q = roads.query(x, z, null, {});
        return !q.e || q.d - q.e.half > m;
      },
      kinds = ['pute', 'pute', 'pwagon', 'pwagon', 'p4wd', 'p4wd', 'pvan'];
    /** Double rows of cars, noses to the lanes. `turn` = the rows run north and south. */
    const lot = (u0, v0, u1, v1, turn, full) => {
      const [a0, a1, b0, b1] = turn ? [v0, v1, u0, u1] : [u0, u1, v0, v1];
      for (let b = b0, row = 0; b <= b1; b += row % 2 ? 11.6 : 5.3, row++) {
        const fill = full * R.range(0.84, 1.06);
        for (let a = a0; a <= a1; a += 2.9) {
          const [u, v] = turn ? [b, a] : [a, b];
          // lanes across, and gaps where somebody has gone home
          if (Math.abs(((a - a0) % 49) - 45) < 3.8 || R() > fill || !open(u, v, 6)) continue;
          const yaw = turn ? (row % 2 ? E : W) : row % 2 ? S : N;
          this.put(R.pick(kinds), u + R.range(-0.14, 0.14), v + R.range(-0.14, 0.14), yaw + R.range(-3, 3), 1, {
            tint: this.pick(PAINT),
          });
        }
      }
    };
    lot(-314, -54, -226, 92, true, 0.9);
    lot(-306, -190, -226, -62, true, 0.86);
    lot(70, 186, 196, 276, false, 0.88);
    for (const [u, v, a] of [
      [-320, 34, 90],
      [-270, 98, 180],
      [-268, -196, 0],
      [-222, -120, -90],
      [130, 182, 0],
      [204, 232, -90],
      [-92, 176, 0],
      [-196, 236, 90],
      [216, 88, 90],
      [218, -84, 90],
      [104, -168, 180],
      [-4, -236, 90],
    ])
      if (open(u, v, 3)) this.put('lightmast', u, v, a);
    /** Campfires with people around them, tents with their doors to the fire, and bigger things in between. */
    const camp = (u0, v0, u1, v1, fires, big, tents) => {
      const F = [],
        clear = (u, v) => F.every(([a, c]) => Math.hypot(a - u, c - v) > 4.8) && open(u, v, 7);
      this.scatter(
        fires,
        u0,
        v0,
        u1,
        v1,
        19,
        (u, v) => {
          F.push([u, v]);
          this.put('campfire', u, v, R.range(0, 360));
          this.folk(R.int(4, 8), (i) => {
            const a = 0.4 + i * 0.8 + R.range(-0.2, 0.2);
            return [u + Math.sin(a) * 2.6, v + Math.cos(a) * 2.6, a / D + 180, R() < 0.3 ? 1 : 0];
          });
        },
        (u, v) => open(u, v, 9),
      );
      this.scatter(
        big,
        u0,
        v0,
        u1,
        v1,
        8.2,
        (u, v, i) => {
          const t = ['caravan', 'p4wd', 'belltent', 'pute', 'gazebo', 'caravan', 'pwagon'][i % 7];
          this.put(t, u, v, R.pick([0, 90, 180, 270]) + R.range(-14, 14), 1, {
            tint: this.pick(t[0] === 'p' ? PAINT : t === 'belltent' ? TENT : CLOTH),
          });
        },
        clear,
      );
      this.scatter(
        tents,
        u0,
        v0,
        u1,
        v1,
        3.7,
        (u, v, i) => {
          const f = F.reduce((a, c) => (Math.hypot(c[0] - u, c[1] - v) < Math.hypot(a[0] - u, a[1] - v) ? c : a), [1e3, 1e3]);
          this.put(
            i % 8 === 7 ? 'swag' : 'tent',
            u,
            v,
            Math.atan2(f[0] - u, f[1] - v) / D + R.range(-20, 20),
            R.range(0.86, 1.12),
            {
              tint: this.pick(TENT),
            },
          );
        },
        (u, v) => clear(u, v) && !this.taken(u, v, 1.6),
      );
    };
    camp(-186, 180, 4, 296, 11, 30, 150);
    camp(222, 30, 314, 146, 6, 16, 84);
    // gray nomads: one caravan, one car and one awning each, in rows as straight as a ruler
    for (let v = -140; v < -26; v += 15.4)
      for (let u = 224; u < 316; u += 11.6) {
        if (!open(u, v, 7) || R() < 0.07) continue;
        this.put('caravan', u, v, R.range(-3, 3), 1, { tint: this.pick(CLOTH) });
        this.put(R.pick(['p4wd', 'pwagon', 'p4wd']), u + R.range(-1, 1), v - 5.2, 90 + R.range(-4, 4), 1, {
          tint: this.pick(PAINT),
        });
        if (R() < 0.4) this.knot(u + 1, v + 4, 3, 0.9);
      }
    // the truck show, washed and lined up
    for (const [v, yaw] of [
      [-190, S],
      [-226, N],
    ])
      for (let u = 48; u < 186; u += 6.2) if (open(u, v, 12)) this.put('semi', u, v, yaw, 1, { tint: this.pick(PAINT) });
    for (let u = 42; u < 190; u += 12.4) {
      this.put('feather', u, -172, 0, 1.2, { tint: this.pick(FLAG) });
      if (R() < 0.7) this.knot(u + 5, -208 + R.range(-3, 3), 4);
    }
    this.maze(-44, -228);
    // the four roads in: lamps over the road, flags beside it
    for (const k of ['n', 'e', 's', 'w']) {
      const id = 'fair.' + k,
        e = roads.edges.find((q) => (q.a === id || q.b === id) && !q.town);
      for (let d = 8, i = 0; d < Math.min(e.len - 20, 156); d += 10.5, i++) {
        const a = roads.at(e, e.b === id ? e.len - d : d, {}),
          yaw = Math.atan2(a.tx, a.tz) / D,
          side = e.half + 3.4;
        if (i % 2 === 0) this.P.put(i % 4 ? 'bunting' : 'festoon', a.x, a.z, yaw, 0.84, { tint: this.pick(FLAG) });
        else
          for (const q of [1, -1])
            this.P.put('flag', a.x - a.tz * side * q, a.z + a.tx * side * q, 30, 1.2, { tint: FLAG[(i + (q > 0 ? 1 : 0)) % 6] });
      }
    }
    for (const [u, v, yaw] of [
      [-219, -58, E],
      [-219, -96, E],
      [56, 184, S],
      [214, -16, W],
      [214, 20, W],
    ])
      if (open(u, v, 2)) this.put('ticketbooth', u, v, yaw, 1, { tint: this.pick(CLOTH) });
    this.walk([-222, -50], [-222, 88], [-226, 88], [-226, -50]);
    this.walk([-240, 20], [-312, 20], [-312, 24], [-240, 24]);
    this.walk([-222, -100], [-222, -186], [-226, -186], [-226, -100]);
    this.walk([72, 182], [192, 182], [192, 184], [72, 184]);
    this.walk([-180, 172], [-4, 172], [-4, 176], [-180, 176]);
    this.walk([218, -136], [218, -28], [220, -28], [220, -136]);
    this.walk([218, 34], [218, 140], [220, 140], [220, 34]);
    this.walk([46, -169], [184, -169], [184, -171], [46, -171]);
  }
  /** A maze of hay bales. It is not hard, and the walls are soft. */
  maze(cu, cv) {
    const R = this.R,
      W0 = 7,
      H0 = 5,
      C = 10.4,
      wall = new Set(),
      seen = new Set(['3_4']),
      stack = [[3, 4]],
      u0 = cu - (W0 * C) / 2,
      v0 = cv - (H0 * C) / 2;
    for (let j = 0; j <= H0; j++) for (let i = 0; i < W0; i++) wall.add(`h${i}_${j}`);
    for (let j = 0; j < H0; j++) for (let i = 0; i <= W0; i++) wall.add(`v${i}_${j}`);
    while (stack.length) {
      const [i, j] = stack.at(-1),
        next = [
          [i + 1, j, `v${i + 1}_${j}`],
          [i - 1, j, `v${i}_${j}`],
          [i, j + 1, `h${i}_${j + 1}`],
          [i, j - 1, `h${i}_${j}`],
        ].filter(([a, b]) => a >= 0 && b >= 0 && a < W0 && b < H0 && !seen.has(a + '_' + b));
      if (!next.length) {
        stack.pop();
        continue;
      }
      const [a, b, w] = R.pick(next);
      wall.delete(w);
      seen.add(a + '_' + b);
      stack.push([a, b]);
    }
    // in from the south, out to the north, and a stall in the middle that sells maps
    wall.delete(`h3_${H0}`);
    wall.delete('h1_0');
    for (const w of wall) {
      const [i, j] = w.slice(1).split('_').map(Number);
      for (let k = 0; k < 7; k++) {
        const f = (k / 7) * C + 0.7;
        this.put('bale', u0 + i * C + (w[0] === 'h' ? f : 0), v0 + j * C + (w[0] === 'h' ? 0 : f), (k % 4) * 90 + R.range(-6, 6));
      }
    }
    this.put('stall', u0 + 4.5 * C, v0 + 2.5 * C, S, 1, { tint: CLOTH[1] });
    for (const k of [1, -1]) {
      this.put('flag', u0 + 3.5 * C + k * 6, v0 + H0 * C + 2, 30, 1.2, { tint: FLAG[1] });
      this.put('flag', u0 + 1.5 * C + k * 6, v0 - 2, 30, 1.2, { tint: FLAG[3] });
    }
    this.put('waysign', u0 + 3.5 * C + 7.4, v0 + H0 * C + 4, 20);
    this.knot(u0 + 3.5 * C - 8, v0 + H0 * C + 5, 5, 1.3);
    this.mazeAt = [...this.w(u0 + 4.5 * C, v0 + 2.5 * C + 4), 6];
  }
  /** On one of the four roads that lead into the fair? */
  gateway(u, v) {
    const { cols, rows, gates } = this.T;
    return Object.values(gates).some(([axis, k, at]) =>
      axis === 'row'
        ? Math.abs(u - cols[at]) < 13 && (k ? v > rows.at(-1) : v < rows[0])
        : Math.abs(v - rows[at]) < 13 && (k ? u > cols.at(-1) : u < cols[0]),
    );
  }
  /** Balloons, the blimp on its rope, searchlights and fireworks. */
  sky() {
    const { props, spin } = this.P,
      y = this.y;
    [
      [-270, -60, 62, 0],
      [-150, 260, 84, 1],
      [90, 270, 66, 0],
      [290, 110, 92, 1],
      [270, -210, 108, 0],
      [-120, -250, 88, 1],
      [40, -260, 128, 0],
      [-310, 170, 120, 1],
    ].forEach(([u, v, h, k], i) => {
      const [x, z] = this.w(u, v);
      for (const type of [k ? 'balloon2' : 'balloon', 'basket'])
        spin.push({ kind: 'float', p: props.add(type, { x, y: y + h, z, dyn: true, s: 1.05 }), x, y: y + h, z, k: i });
    });
    const [bx, bz] = this.w(-46, 40);
    this.blimp = { p: props.add('blimp', { x: bx, y: y + 62, z: bz, yaw: 0.6, dyn: true, s: 0.8 }), x: bx, y: y + 62, z: bz };
    this.beams = new Beams(
      this.e.scene,
      [
        [-24, 17, -57, 0.5, 0.75, 1, 0.75, 0.5],
        [24, 17, -57, 1, 0.5, 0.75, 0.75, -0.46],
        [-17, 17, -57, 1, 0.8, 0.4, 0.6, 0.62],
        [17, 17, -57, 0.45, 1, 0.85, 0.6, -0.58],
        [-160, 10, 66, 0.4, 0.8, 1, 0.8, 0.7],
        [-150, 10, 66, 1, 0.4, 0.9, 0.8, -0.64],
        [70, 48, -112, 0.7, 1, 0.6, 1.1, 0.4],
        [0, 1, 117, 1, 0.8, 0.5, 0.35, 0.3],
      ].map(([u, h, v, ...r]) => {
        const [x, z] = this.w(u, v);
        return [x, y + h, z, ...r];
      }),
    );
    this.works = new Fireworks(this.e.scene);
    this.nextWork = 20;
  }
  update(dt, eye, night) {
    this.t += dt;
    const d = Math.hypot(eye.x - this.T.x, eye.z - this.T.z);
    if (dt > 0 && d < 4600) for (const r of this.rides) r.update(dt, eye);
    const b = this.blimp,
      t = this.t * 0.07;
    if (b && d < 6000 && !b.taken) {
      b.p.x = b.x + Math.sin(t) * 9;
      b.p.z = b.z + Math.cos(t * 0.8) * 7;
      b.p.y = b.y + Math.sin(t * 2.3) * 1.6;
      b.p.yaw = 0.6 + Math.sin(t * 0.6) * 0.5;
      b.p.pitch = Math.sin(t * 1.7) * 0.03;
    }
    this.beams.update();
    this.works.update(this.e.renderer.domElement.height);
    if (dt > 0 && night > 0.5 && d < 2600) {
      this.nextWork -= dt;
      if (this.nextWork < 0) this.show();
    }
  }
  /** A volley over the stage. `n` bursts, half a second apart. */
  show(n = 5) {
    const R = Math.random,
      cols = ['#ff6f8f', '#ffd257', '#7fe0ff', '#9be08a', '#ffb45c', '#e6a0ff', '#fff3d0'];
    for (let i = 0; i < n; i++) {
      const [x, z] = this.w(-30 + R() * 60, -90 - R() * 30),
        c = cols[Math.floor(R() * cols.length)],
        at = i * 0.55 + R() * 0.3;
      this.works.add(x, this.y + 70 + R() * 40, z, c, 0.75 + R() * 0.6, at);
      this.onBurst?.(x, this.y + 80, z, at);
    }
    this.nextWork = 26 + R() * 30;
  }
}
