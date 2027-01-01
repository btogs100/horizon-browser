// Tools to fill a festival ground: rows of stalls, crowds, tables, tents, parking lots, rides. What stands where is decided in fair.js.
// u and v are meters in the directions of the festival, seen from its middle; yaw 0 looks along +v, 90 along +u.
import * as THREE from 'three';
import { rng, lerp } from '../core/math.js';
import { infoOf } from './fair-info.js';
import { Coaster, Gadget } from './rides.js';
import { Fireworks, Beams } from '../render/sparkle.js';
import { fairground, FLOOR } from '../render/fairground.js';
import { KIND } from '../render/fx.js';

/** Colors of the grounds on the map. */
const PLAN = {
  chips: '222,150,78',
  lawn: '126,178,86',
  planks: '190,132,84',
  straw: '240,204,104',
  dust: '238,212,168',
  stripes: '236,172,70',
  cobble: '196,182,164',
  gravel: '226,214,188',
  check: '240,226,200',
  tiles: '230,140,100',
  blooms: '246,164,44',
  asphalt: '120,116,118',
  flower: '236,84,124',
  quilt: '196,72,52',
  plate: '70,110,196',
  ginghamb: '112,142,204',
  ginghamr: '222,116,98',
};
export const D = Math.PI / 180;
/** A color as it looks on screen: the prop shader squares what it gets. */
export const dye = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
/** Which way a front looks. */
export const N = 180,
  S = 0,
  E = 90,
  W = -90;
/** Room each thing needs along the street and away from it. */
const SIZE = {
  stall: [4.4, 3.6],
  game: [5.2, 3.6],
  prizes: [10, 6],
  grill: [3.6, 3.6],
  bar: [10, 5],
  duckpond: [6.8, 6.6],
  striker: [3.2, 3.0],
  ticketbooth: [3.8, 3.8],
  eating: [3.4, 3.4],
  bins: [1.9, 1.2],
  loo: [1.3, 1.3],
  belltent: [5.6, 5.6],
  caravan: [6.6, 4.6],
  marquee: [11.6, 11.6],
  gazebo: [3.6, 3.6],
};

export class FairKit {
  /**
   * @param P Places @param props FairProps @param lights list that collects lamps on the ground
   * @param look { at: [x, z, turn in degrees], r: radius of the flat ground, cloth, flag, tent, paint, box, shade, loo: lists of colors,
   *   size: { model: [width, depth] }, paints: { model: color }, floor: [[r, g, b], [r, g, b]], seed }
   */
  constructor(P, props, lights, look) {
    const list = (a) => a.map(dye);
    Object.assign(this, {
      P,
      props,
      lights,
      look,
      e: P.e,
      R: rng(look.seed || 4711),
      T: { x: look.at[0], z: look.at[1], rot: -look.at[2] * D },
      rot: look.at[2],
      cloth: list(look.cloth),
      flag: list(look.flag),
      tent: list(look.tent),
      paint: list(look.paint),
      box: list(look.box),
      shade: list(look.shade),
      loo: list(look.loo),
      size: { ...SIZE, ...look.size },
      rides: [],
      crowds: [],
      walks: [],
      cars: [],
      floors: [],
      plans: [],
      lanes: [],
      vents: [],
      strings: [],
      t: 0,
    });
    this.y = P.e.ground.height(this.T.x, this.T.z, null);
    this.e.fair = this;
    this.first = lights.length;
  }
  /** After everything has been set down. */
  finish() {
    // strings over the lanes, but no mast in the middle of another lane
    for (const [type, u, v, yaw, size] of this.strings) {
      const c = Math.cos(yaw * D) * 8.5 * size,
        n = Math.sin(yaw * D) * 8.5 * size;
      if (this.road(u + c, v - n, -0.4) || this.road(u - c, v + n, -0.4)) continue;
      this.put(type, u, v, yaw, size, { tint: this.pick(this.flag) });
    }
    // hundreds of stalls share the night: each lamp gives a little less than it would alone
    for (let i = this.first; i < this.lights.length; i++) this.lights[i][6] *= this.look.lamps ?? 0.5;
    this.e.scene.add((this.ground = fairground(this.floors, this.T, this.y, this.look.floor)));
    for (const r of this.rides)
      r.onScream = (x, y, z, eye) => this.onScream?.(x, y, z, Math.hypot(x - eye.x, y - eye.y, z - eye.z));
  }
  /** The ground plan for the map: [u, v, width, depth, color]. */
  plan() {
    return this.plans.map(([k, u0, v0, u1, v1]) => [u0, v0, u1 - u0, v1 - v0, `rgba(${PLAN[k]},.92)`]);
  }
  /** From the directions of the festival to the world, and back. */
  w(u, v) {
    const c = Math.cos(this.T.rot),
      s = Math.sin(this.T.rot);
    return [this.T.x + u * c - v * s, this.T.z + u * s + v * c];
  }
  back(x, z) {
    const c = Math.cos(this.T.rot),
      s = Math.sin(this.T.rot),
      a = x - this.T.x,
      d = z - this.T.z;
    return [a * c + d * s, -a * s + d * c];
  }
  pick(list) {
    return list[Math.floor(this.R() * list.length)];
  }
  /** Sets a model down, with its lamps, its steam and something to bump into. */
  put(type, u, v, yaw = 0, s = 1, o = {}) {
    const [x, z] = this.w(u, v);
    return this.set(type, x, z, yaw + this.rot, s, o);
  }
  /** The same with a place in the world. */
  set(type, x, z, yaw = 0, s = 1, o = {}) {
    const I = infoOf(type),
      y = (o.y ?? this.e.ground.height(x, z, null)) - (I.sink || 0) * s,
      paint = this.look.paints?.[type],
      p = this.props.add(type, { tint: paint ? dye(paint) : null, ...o, x, y, z, yaw: yaw * D, s });
    if (!o.ghost) this._solid(p, I);
    const c = Math.cos(p.yaw),
      n = Math.sin(p.yaw);
    for (const g of I.glow || [])
      this.lights.push([x + (g[0] * c + g[1] * n) * s, z + (-g[0] * n + g[1] * c) * s, g[2] * s, g[3], g[4], g[5], g[6]]);
    for (const [a, h, b, rate, size] of I.vents || [])
      this.vents.push({ x: x + (a * c + b * n) * s, y: y + h * s, z: z + (-a * n + b * c) * s, rate, size: size * s });
    return p;
  }
  /** A model of the game's other props. */
  old(type, u, v, yaw = 0, s = 1, o = {}) {
    const [x, z] = this.w(u, v);
    return this.P.put(type, x, z, yaw + this.rot, s, { fest: 1, ...o });
  }
  _solid(p, I) {
    const s = p.s,
      C = this.P.solids,
      c = Math.cos(p.yaw),
      n = Math.sin(p.yaw),
      y0 = p.y - 1,
      y1 = p.y + (I.h || 1) * s;
    p.solids = [];
    if (I.knock) {
      p.solids.push(C.box(p.x, p.z, I.hx * s, (I.hz ?? 0.24) * s, -p.yaw, y0, y1, { knock: I.knock, prop: p }));
      return;
    }
    if (I.r) p.solids.push(C.circle(p.x, p.z, I.r * s, y0, y1, { prop: p }));
    for (const [bx, bz, r] of I.circles || [])
      p.solids.push(C.circle(p.x + (bx * c + bz * n) * s, p.z + (-bx * n + bz * c) * s, r * s, y0, y1, { prop: p }));
    for (const [bx, bz, hx, hz] of I.boxes || [])
      p.solids.push(
        C.box(p.x + (bx * c + bz * n) * s, p.z + (-bx * n + bz * c) * s, hx * s, hz * s, -p.yaw, y0, y1, { prop: p }),
      );
  }
  lamp(u, v, r, [cr, cg, cb], k = 0.75) {
    this.lights.push([...this.w(u, v), r, cr, cg, cb, k]);
  }
  /** On a lane or a real road, or close to one? */
  road(u, v, m = 0) {
    for (const [a, b, c, d, h] of this.lanes)
      if (u > Math.min(a, c) - h - m && u < Math.max(a, c) + h + m && v > Math.min(b, d) - h - m && v < Math.max(b, d) + h + m)
        return true;
    const [x, z] = this.w(u, v),
      q = this.e.roads.query(x, z, null, {});
    return !!q.e && q.d < q.e.half + m;
  }
  /** Flat ground that is not a road and not too close to one. */
  open(u, v, m = 5) {
    const [x, z] = this.w(u, v),
      F = this.look.flat;
    if (Math.hypot(x - F[0], z - F[1]) > F[2] - 4) return false;
    return !this.road(u, v, m);
  }
  /** Something solid within r meters? */
  taken(u, v, r) {
    const [x, z] = this.w(u, v);
    return this.P.solids
      .near(x, z, r)
      .some((o) => o.hx < 60 && Math.hypot(o.x - x, o.z - z) < (o.r || Math.hypot(o.hx, o.hz)) + r);
  }
  floor(kind, u0, v0, u1, v1, soft = 2.4, at = null) {
    this.floors.push({ kind: FLOOR[kind], u0, v0, u1, v1, soft, at });
    this.plans.push([kind, u0, v0, u1, v1]);
  }
  /** A street: its floor, a place in the list of lanes, and lamps or bunting overhead. */
  lane(
    u0,
    v0,
    u1,
    v1,
    { half = 4, kind = null, over = ['festoon', 'festoon', 'bunting'], step = 11, size = 0.55, soft = 1 } = {},
  ) {
    this.lanes.push([u0, v0, u1, v1, half]);
    if (kind)
      this.floor(kind, Math.min(u0, u1) - half, Math.min(v0, v1) - half, Math.max(u0, u1) + half, Math.max(v0, v1) + half, soft);
    const L = Math.hypot(u1 - u0, v1 - v0),
      n = Math.max(1, Math.round((L - 4) / step)),
      yaw = Math.abs(u1 - u0) > Math.abs(v1 - v0) ? 90 : 0;
    for (let i = 0; over && i < n; i++) {
      const f = (2 + ((L - 4) * (i + 0.5)) / n) / L;
      this.strings.push([over[i % over.length], lerp(u0, u1, f), lerp(v0, v1, f), yaw, size]);
    }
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
    // neighbors come and go together, so keep every group in one corner of the festival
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
        this.R() < 0.2 ? 1 + (this.R() > 0.7) : 0,
      ];
    });
  }
  /** People all around something, looking at it. */
  around(u, v, r, n, cheer = 0.3, arc = 6.283, from = 0) {
    const R = this.R;
    this.folk(n, () => {
      const a = from + R.range(0, arc),
        q = r + R.range(0, 1.6);
      return [u + Math.sin(a) * q, v + Math.cos(a) * q, a / D + 180 + R.range(-14, 14), R() < cheer ? 1 + (R() < 0.5) : 0];
    });
  }
  /** An audience: `n` people in a field `w` wide and `d` deep, tight in front and loose at the back, who look at `yaw`. */
  audience(u, v, yaw, w, d, n, { wide = 0, ok = () => true } = {}) {
    const R = this.R,
      c = Math.cos(yaw * D),
      s = Math.sin(yaw * D);
    this.folk(n, (i) => {
      const f = Math.pow(i / n, 1.45),
        b = f * d + R.range(-0.4, 0.4),
        a = R.range(-0.5, 0.5) * (w + wide * f),
        // the people look at `yaw`, so the back rows are on the other side
        p = u + a * c - b * s,
        q = v - a * s - b * c;
      if (!ok(p, q, a, b)) return null;
      return [p, q, yaw + R.range(-13, 13) - (a / (b + 24)) * 30, R() < 0.62 - f * 0.4 ? 2 : R() < 0.4 ? 1 : R() < 0.1 ? 3 : 0];
    });
  }
  walk(...pts) {
    this.walks.push(pts.map(([u, v]) => this.w(u, v)));
  }
  /**
   * A row of stalls along a line from (u0,v0) to (u1,v1); everything looks at `yaw`. The line is where the counters are.
   * Gaps are too small for a car and filled with bins, flags and people in line.
   */
  row(list, u0, v0, u1, v1, yaw, { queue = 1, gap = 1.1, old = {} } = {}) {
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
        can = list.filter(([k]) => this.size[k][0] <= left && (k !== before || list.length < 2));
      if (!can.length) break;
      const type = R.weighted(can, (q) => q[1])[0],
        [w, d] = this.size[type],
        c = s + w / 2,
        u = u0 + du * c - fu * (d / 2),
        v = v0 + dv * c - fv * (d / 2);
      before = type;
      if (this.look.old?.[type] || old[type]) this.old(this.look.old?.[type] || old[type], u, v, yaw);
      else this.put(type, u, v, yaw, 1, { tint: this.pick(type === 'gazebo' ? this.tent : this.cloth) });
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
        if (R() < 0.45) this.put('bins', q[0] - fu * 0.8, q[1] - fv * 0.8, yaw);
        else if (R() < 0.6)
          this.put('feather', q[0] - fu * 0.4, q[1] - fv * 0.4, yaw + R.range(-30, 30), 1, { tint: this.pick(this.flag) });
      }
      s += gap;
    }
  }
  /** Four stalls back to back, with lamps around them: something to look at from every side. */
  island(u, v, list, { yaw = 0, queue = 1, lamps = true } = {}) {
    const R = this.R,
      c = Math.cos(yaw * D),
      s = Math.sin(yaw * D),
      at = (a, b) => [u + a * c + b * s, v - a * s + b * c];
    for (const [a, b, q] of [
      [-2.4, 1.9, 0],
      [2.4, -1.9, 180],
      [2.4, 1.9, 0],
      [-2.4, -1.9, 180],
    ]) {
      const [p, r] = at(a, b),
        t = R.weighted(list, (k) => k[1])[0],
        o = this.look.old?.[t];
      if (o) this.old(o, p, r, yaw + q);
      else this.put(t, p, r, yaw + q, 1, { tint: this.pick(this.cloth) });
      const n = Math.round(R.range(0.4, 3.2) * queue);
      if (n)
        this.folk(n, (i) => {
          const [x, y] = at(a + R.range(-0.5, 0.5), b + Math.sign(b) * (2.7 + i * 0.85));
          return [x, y, yaw + q + 180 + R.range(-20, 20), R() < 0.15 ? 1 : 0];
        });
    }
    if (lamps)
      for (const k of [1, -1]) {
        const [p, r] = at(k * 5.6, 0);
        this.put('flag', p, r, 30, 1.2, { tint: this.pick(this.flag) });
        const [x, y] = at(0, k * 6.4);
        this.put('festoon', x, y, yaw, 0.62);
      }
  }
  /** Rows of stalls along the edges of a block, counters to the outside. edges: { n: list, s: list, w: list, e: list }. */
  front([u0, v0, u1, v1], edges, { off = 0.6, corner = 4.4, ...o } = {}) {
    if (edges.n) this.row(edges.n, u0 + corner, v0 + off, u1 - corner, v0 + off, N, o);
    if (edges.s) this.row(edges.s, u0 + corner, v1 - off, u1 - corner, v1 - off, S, o);
    if (edges.w) this.row(edges.w, u0 + off, v0 + corner, u0 + off, v1 - corner, W, o);
    if (edges.e) this.row(edges.e, u1 - off, v0 + corner, u1 - off, v1 - corner, E, o);
    this.walk([u0 - 1, v0 - 1], [u1 + 1, v0 - 1], [u1 + 1, v1 + 1], [u0 - 1, v1 + 1]);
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
  /** Fence with cloth, in the colors of the festival. */
  screen(u0, v0, u1, v1) {
    this.fence('tempfence', u0, v0, u1, v1, 3.5, () => ({ tint: this.pick(this.shade) }));
  }
  /** Flags in a line. */
  flags(u0, v0, u1, v1, step = 8, size = 1.15) {
    const L = Math.hypot(u1 - u0, v1 - v0),
      n = Math.max(1, Math.round(L / step));
    for (let i = 0; i <= n; i++) {
      const u = lerp(u0, u1, i / n),
        v = lerp(v0, v1, i / n);
      if (!this.road(u, v, 1.2)) this.put('flag', u, v, 30, size, { tint: this.flag[i % this.flag.length] });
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
        const yaw = type === 'longtable' ? 0 : R.range(-25, 25);
        this.put(type, a, b, yaw, 1, { tint: this.pick(this.cloth) });
        if (R() > busy) continue;
        if (type !== 'longtable') this.diners(a, b, yaw, R.int(2, 5), type);
        else
          this.folk(R.int(4, 9), (i) => [
            a + (i % 2 ? 0.85 : -0.85),
            b - 2.3 + (i >> 1) * 1.1 + R.range(-0.1, 0.1),
            i % 2 ? -90 : 90,
            R() < 0.2 ? 5 : 4,
            -0.11,
          ]);
      }
  }
  /** Guests at one table: two benches, or chairs around a small round one. */
  diners(a, b, yaw, n, type = 'eating') {
    const c = Math.cos(yaw * D),
      s = Math.sin(yaw * D),
      R = this.R;
    this.folk(n, (i) => {
      if (type !== 'eating') {
        const q = (yaw + 45 + (i % 4) * 90) * D;
        return [a + Math.sin(q) * 0.86, b + Math.cos(q) * 0.86, q / D + 180, R() < 0.25 ? 5 : 4, -0.11];
      }
      const p = -0.55 + (i % 3) * 0.55,
        q = i < 3 ? 0.78 : -0.78;
      return [a + p * c + q * s, b - p * s + q * c, yaw + (i < 3 ? 180 : 0), R() < 0.2 ? 5 : 4, -0.11];
    });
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
  /** Sets a ride on its base. */
  ride(K, base, u, v, yaw, tints, opt = {}) {
    const b = this.put(base, u, v, yaw),
      r = new K(this.props, b.x, this.y, b.z, b.yaw, tints || this.cloth, opt);
    r.base = b;
    this.rides.push(r);
    return r;
  }
  /** Something of its own that moves, see Gadget. */
  gadget(types, u, v, yaw, fn, far, h = 0) {
    const [x, z] = this.w(u, v),
      g = new Gadget(this.props, x, this.y + h, z, (yaw + this.rot) * D, types, fn, far);
    this.rides.push(g);
    return g;
  }
  /** People in front of a ride: looking up, waiting in line and working out who goes with whom. */
  waiting(u, v, n, booth = true) {
    const R = this.R;
    this.folk(n, () => {
      const a = R.range(-1.4, 1.4),
        d = R.range(1, 5);
      return [u + Math.sin(a) * d * 1.6, v + Math.cos(a) * d * 0.6, 180 + R.range(-50, 50), R() < 0.25 ? 1 : 0];
    });
    if (booth && !this.taken(u + 6.8, v + 1.2, 1.6))
      this.put('ticketbooth', u + 6.8, v + 1.2, S, 1, { tint: this.pick(this.cloth) });
  }
  /** The roller coaster: pts = [u, height, v] in the directions of the festival. `o` goes to Coaster. */
  rollercoaster(pts, station, stationAt, o) {
    const y = this.y,
      st = this.put(station, ...stationAt);
    st.y = y - 0.55;
    st.mx = null;
    const c = (this.coaster = new Coaster({
      props: this.props,
      mat: this.props.mat,
      scene: this.e.scene,
      pts: pts.map(([u, h, v]) => {
        const [x, z] = this.w(u, v);
        return [x, y + h, z];
      }),
      station: 0,
      ground: () => y,
      keep: (x, z) => {
        const [u, v] = this.back(x, z);
        return !this.road(u, v, 1.0) && !this.taken(u, v, o.wood ? 0.3 : 0.7);
      },
      ...o,
    }));
    for (const [x, z] of c.feet || []) this.P.solids.circle(x, z, 0.3, y, y + 12);
    this.rides.push(c);
    return c;
  }
  /** A grandstand full of people. */
  seats(u, v, yaw, n = 46) {
    const R = this.R,
      c = Math.cos(yaw * D),
      s = Math.sin(yaw * D);
    this.put('grandstand', u, v, yaw, 1, { tint: this.pick(this.cloth) });
    this.folk(n, () => {
      const r = R.int(0, 5),
        a = R.range(-5.6, 5.6),
        q = 2.2 - r * 0.85;
      return [u + a * c + q * s, v - a * s + q * c, yaw + R.range(-14, 14), R() < 0.25 ? 5 : R() < 0.4 ? 2 : 4, r * 0.5];
    });
  }
  /**
   * A dirt arena to drive into: tire walls with one way in, grandstands behind them, something to go around in the middle.
   * @param o { gate: side of the way in ('n', 's', 'w', 'e'), seats: sides with grandstands, floor, rings: number of tire rings }
   */
  arena(u0, v0, u1, v1, { gate = 'n', seats = ['n', 's'], floor = 'dust', wall = 'tires', step = 2.5, middle = true } = {}) {
    const R = this.R,
      m = (u0 + u1) / 2,
      c = (v0 + v1) / 2,
      /** How far the wall stands from the edge: behind it there may be seats. */
      off = (k) => (seats.includes(k) ? 7.6 : 1.6),
      a = [u0 + off('w'), v0 + off('n'), u1 - off('e'), v1 - off('s')];
    this.floor(floor, a[0] - 1, a[1] - 1, a[2] + 1, a[3] + 1, 1.2);
    for (const [k, p, q, r, t] of [
      ['n', a[0], a[1], a[2], a[1]],
      ['s', a[0], a[3], a[2], a[3]],
      ['w', a[0], a[1], a[0], a[3]],
      ['e', a[2], a[1], a[2], a[3]],
    ]) {
      const along = k === 'n' || k === 's',
        L = along ? r - p : t - q,
        n = Math.round(L / step);
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n,
          u = lerp(p, r, f),
          v = lerp(q, t, f);
        if (k === gate && Math.abs(along ? u - m : v - c) < 8.6) continue;
        this.put(wall, u, v, along ? 0 : 90, 1, { tint: this.pick(this.cloth) });
      }
      if (!seats.includes(k)) continue;
      const g = Math.floor((L - 2) / 12.6);
      for (let i = 0; i < g; i++) {
        const o = (i - (g - 1) / 2) * 12.6;
        if (k === gate && Math.abs(o) < 14.6) continue;
        if (along) this.seats(m + o, k === 'n' ? v0 + 3.2 : v1 - 3.2, k === 'n' ? S : N);
        else this.seats(k === 'w' ? u0 + 3.2 : u1 - 3.2, c + o, k === 'w' ? E : W);
      }
    }
    for (const [u, v] of [
      [u0 + 3, v0 + 3],
      [u1 - 3, v0 + 3],
      [u0 + 3, v1 - 3],
      [u1 - 3, v1 - 3],
    ])
      this.put('lightmast', u, v, Math.atan2(m - u, c - v) / D);
    if (middle) {
      const w = (a[2] - a[0]) / 2,
        d = (a[3] - a[1]) / 2;
      for (const k of [1, -1])
        for (let i = 0; i < 6; i++) {
          const q = (i / 6) * 6.283,
            [x, y] = w > d ? [m + k * w * 0.52, c] : [m, c + k * d * 0.52];
          this.put('tires', x + Math.sin(q) * 3.6, y + Math.cos(q) * 3.6, q / D);
        }
      for (let i = 0; i < 5; i++)
        w > d
          ? this.put('bale', m - 12 + i * 6, c + (i % 2 ? 2.6 : -2.6), R.range(0, 180))
          : this.put('bale', m + (i % 2 ? 2.6 : -2.6), c - 12 + i * 6, R.range(0, 180));
    }
    this.arenaAt = [...this.w(m, c), Math.min(u1 - u0, v1 - v0) / 2];
  }
  /** Double rows of cars, noses to the lanes. `turn` = the rows run along v. */
  lot(u0, v0, u1, v1, turn, full, kinds, m = 6) {
    const R = this.R,
      [a0, a1, b0, b1] = turn ? [v0, v1, u0, u1] : [u0, u1, v0, v1];
    for (let b = b0, row = 0; b <= b1; b += row % 2 ? 11.6 : 5.3, row++) {
      const fill = full * R.range(0.84, 1.06);
      for (let a = a0; a <= a1; a += 2.9) {
        const [u, v] = turn ? [b, a] : [a, b];
        // lanes across, and gaps where somebody has gone home
        if (Math.abs(((a - a0) % 49) - 45) < 3.8 || R() > fill || !this.open(u, v, m)) continue;
        const yaw = turn ? (row % 2 ? E : W) : row % 2 ? S : N;
        this.put(R.pick(kinds), u + R.range(-0.14, 0.14), v + R.range(-0.14, 0.14), yaw + R.range(-3, 3), 1, {
          tint: this.pick(this.paint),
        });
      }
    }
  }
  /** Campfires with people around them, tents with their doors to the fire, and bigger things in between. */
  camp(u0, v0, u1, v1, fires, big, tents, kinds = ['caravan', 'p4wd', 'belltent', 'pute', 'gazebo', 'caravan', 'pwagon'], m = 7) {
    const R = this.R,
      F = [],
      clear = (u, v) => F.every(([a, c]) => Math.hypot(a - u, c - v) > 4.8) && this.open(u, v, m);
    this.scatter(
      fires,
      u0,
      v0,
      u1,
      v1,
      17,
      (u, v) => {
        F.push([u, v]);
        this.put('campfire', u, v, R.range(0, 360));
        this.folk(R.int(4, 9), (i) => {
          const a = 0.4 + i * 0.8 + R.range(-0.2, 0.2);
          return [u + Math.sin(a) * 2.6, v + Math.cos(a) * 2.6, a / D + 180, R() < 0.3 ? 1 : 0];
        });
      },
      (u, v) => this.open(u, v, m + 2) && !this.taken(u, v, 3),
    );
    this.scatter(
      big,
      u0,
      v0,
      u1,
      v1,
      8,
      (u, v, i) => {
        const t = kinds[i % kinds.length];
        this.put(t, u, v, R.pick([0, 90, 180, 270]) + R.range(-14, 14), 1, {
          tint: this.pick(t[0] === 'p' ? this.paint : t === 'belltent' ? this.tent : this.cloth),
        });
        if (t === 'gazebo') this.knot(u, v, 4, 0.9);
      },
      (u, v) => clear(u, v) && !this.taken(u, v, 2.6),
    );
    this.scatter(
      tents,
      u0,
      v0,
      u1,
      v1,
      3.6,
      (u, v) => {
        const f = F.reduce((a, c) => (Math.hypot(c[0] - u, c[1] - v) < Math.hypot(a[0] - u, a[1] - v) ? c : a), [1e3, 1e3]);
        // doors look at the nearest fire
        this.put('tent', u, v, Math.atan2(f[0] - u, f[1] - v) / D + R.range(-20, 20), R.range(0.86, 1.12), {
          tint: this.pick(this.tent),
        });
      },
      (u, v) => clear(u, v) && !this.taken(u, v, 1.6),
    );
  }
  /** A maze: fn(u, v, yaw) sets one meter and a half of wall, `gap` meters apart. In from +v, out to -v. */
  maze(cu, cv, W0, H0, C, gap, fn) {
    const R = this.R,
      start = [W0 >> 1, H0 - 1],
      wall = new Set(),
      seen = new Set([start.join('_')]),
      stack = [start],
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
    wall.delete(`h${start[0]}_${H0}`);
    wall.delete('h1_0');
    const n = Math.round(C / gap);
    for (const w of wall) {
      const [i, j] = w.slice(1).split('_').map(Number);
      for (let k = 0; k < n; k++) {
        const f = ((k + 0.5) / n) * C;
        fn(u0 + i * C + (w[0] === 'h' ? f : 0), v0 + j * C + (w[0] === 'h' ? 0 : f), w[0] === 'h' ? 0 : 90);
      }
    }
    return {
      u0,
      v0,
      in: [u0 + (start[0] + 0.5) * C, v0 + H0 * C],
      out: [u0 + 1.5 * C, v0],
      at: (i, j) => [u0 + (i + 0.5) * C, v0 + (j + 0.5) * C],
    };
  }
  /** Balloons from the game's own workshop, on the ground with people around them or in the air. */
  balloon(u, v, h, s = 1.05) {
    const [x, z] = this.w(u, v),
      y = this.y + h,
      P = this.P,
      k = P.spin.length;
    if (h > 0) {
      for (const type of ['balloon', 'basket'])
        P.spin.push({ kind: 'float', p: P.props.add(type, { x, y, z, dyn: true, s }), x, y, z, k });
      return;
    }
    for (const type of ['balloon', 'basket']) P.props.add(type, { x, y, z, yaw: u, s });
    P.solids.circle(x, z, 1.2, y, y + 3);
    this.around(u, v, 4.2, 14, 0.4);
    this.lamp(u, v, 14, [1, 0.7, 0.35], 0.8);
  }
  /** Searchlights [u, height, v, r, g, b, lean, speed], fireworks over [u, v], and something large on a rope. */
  sky({ beams, works, blimp }) {
    this.beams = new Beams(
      this.e.scene,
      beams.map(([u, h, v, ...r]) => {
        const [x, z] = this.w(u, v);
        return [x, this.y + h, z, ...r];
      }),
    );
    this.works = new Fireworks(this.e.scene);
    this.worksAt = works;
    this.nextWork = 20;
    if (blimp) {
      const [x, z] = this.w(blimp[1], blimp[3]),
        y = this.y + blimp[2];
      this.blimp = { p: this.props.add(blimp[0], { x, y, z, yaw: 0.6, dyn: true, s: blimp[4] || 0.8 }), x, y, z };
    }
  }
  update(dt, eye, night, fx) {
    this.t += dt;
    const d = Math.hypot(eye.x - this.T.x, eye.z - this.T.z);
    if (dt > 0 && d < 4600) for (const r of this.rides) r.update(dt, eye);
    const b = this.blimp,
      t = this.t * 0.07;
    if (b && d < 6000) {
      b.p.x = b.x + Math.sin(t) * 9;
      b.p.z = b.z + Math.cos(t * 0.8) * 7;
      b.p.y = b.y + Math.sin(t * 2.3) * 1.6;
      b.p.yaw = 0.6 + Math.sin(t * 0.6) * 0.5;
      b.p.pitch = Math.sin(t * 1.7) * 0.03;
    }
    const h = this.e.renderer.domElement.height;
    this.beams?.update();
    this.works?.update(h);
    this.sparks?.update(h, eye);
    this.lanterns?.update(h);
    if (dt > 0 && night > 0.5 && d < 2600 && this.works) {
      this.nextWork -= dt;
      if (this.nextWork < 0) this.show();
    }
    if (fx && dt > 0 && d < 800) this.steam(dt, eye, fx);
  }
  /** Steam and smoke from every pot within sight. */
  steam(dt, eye, fx) {
    const wind = this.e.sky?.wind || [0, 0],
      R = Math.random;
    for (const v of this.vents) {
      const d2 = (v.x - eye.x) ** 2 + (v.z - eye.z) ** 2,
        far = v.size > 1.2 ? 420 : 110;
      if (d2 > far * far) continue;
      v.acc = (v.acc || 0) + dt * v.rate;
      while (v.acc > 1) {
        v.acc--;
        const g = 0.82 + R() * 0.12,
          side = () => (R() - 0.5) * 0.5;
        fx.part.emit(
          KIND.smoke,
          v.x,
          v.y,
          v.z,
          wind[0] * 0.35 + side(),
          1.5 + R() * 0.8,
          wind[1] * 0.35 + side(),
          3 + R() * 2,
          v.size * 0.35,
          v.size * 2.2,
          g,
          g,
          g,
          0.24,
          0.5,
        );
      }
    }
  }
  /** A volley over the stage. `n` bursts, half a second apart. */
  show(n = 5) {
    const R = Math.random,
      cols = this.look.works || ['#ff6f8f', '#ffd257', '#7fe0ff', '#9be08a', '#ffb45c', '#e6a0ff', '#fff3d0'];
    for (let i = 0; i < n; i++) {
      const [x, z] = this.w(this.worksAt[0] + (R() - 0.5) * 60, this.worksAt[1] + (R() - 0.5) * 30),
        c = cols[Math.floor(R() * cols.length)],
        at = i * 0.55 + R() * 0.3;
      this.works.add(x, this.y + 70 + R() * 40, z, c, 0.75 + R() * 0.6, at);
      this.onBurst?.(x, this.y + 80, z, at);
    }
    this.nextWork = 26 + R() * 30;
  }
}
