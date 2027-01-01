// The rides of the festival. Every ride is a handful of props that move by a formula, so that a hundred parts cost next to nothing.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
const TAU = Math.PI * 2;

/** Something that turns, swings or drops around a fixed spot. */
export class Ride {
  constructor(props, x, y, z, yaw) {
    Object.assign(this, { props, x, y, z, yaw, c: Math.cos(yaw), n: Math.sin(yaw), t: 0, parts: [], far: 1500 });
  }
  part(type, o = {}) {
    const p = this.props.add(type, { dyn: true, yaw: this.yaw, x: this.x, y: this.y, z: this.z, ...o });
    this.parts.push(p);
    return p;
  }
  /** Puts a part at a spot given in the ride's own directions. */
  at(p, u, h, v) {
    p.x = this.x + u * this.c + v * this.n;
    p.y = this.y + h;
    p.z = this.z - u * this.n + v * this.c;
  }
  update(dt, eye) {
    this.t += dt;
    if (Math.hypot(this.x - eye.x, this.z - eye.z) > this.far) return;
    this.move(this.t, eye);
  }
}
/** Big wheel. `cab`: one model or several that take turns. */
export class Wheel extends Ride {
  constructor(props, x, y, z, yaw, tints, { ring = 'wheelring', cab = 'cab', n = 20, r = 22, hub = 25.4, speed = 0.1 } = {}) {
    super(props, x, y, z, yaw);
    Object.assign(this, { r, hub, speed, far: 4400 });
    const kinds = [cab].flat();
    this.ring = this.part(ring, { y: y + hub });
    this.cabs = Array.from({ length: n }, (_, i) => this.part(kinds[i % kinds.length], { tint: tints[i % tints.length] }));
  }
  move(t) {
    const a = t * this.speed,
      n = this.cabs.length;
    this.ring.roll = a;
    this.cabs.forEach((g, i) => {
      const k = a + (i / n) * TAU;
      this.at(g, Math.cos(k) * this.r, this.hub + Math.sin(k) * this.r, 0);
      g.roll = Math.sin(t * 0.7 + i) * 0.05;
    });
  }
}
/** A mast, and a car that holds on to it until it does not. */
export class DropTower extends Ride {
  constructor(props, x, y, z, yaw, _, { car = 'dropcar' } = {}) {
    super(props, x, y, z, yaw);
    this.far = 3000;
    this.car = this.part(car, { yaw: yaw });
    this.period = 34;
  }
  /** Height over the ground at a moment of the ride. */
  static h(t) {
    const TOP = 41;
    if (t < 6) return 1.3;
    if (t < 18) {
      const f = (t - 6) / 12;
      return lerp(1.3, TOP, f * f * (3 - 2 * f));
    }
    if (t < 21.5) return TOP + Math.sin((t - 18) * 9) * 0.05;
    const f = t - 21.5;
    if (f < 2.55) return TOP - 4.905 * f * f;
    // brakes
    const y = TOP - 4.905 * 2.55 * 2.55,
      g = 1 - Math.exp(-(f - 2.55) * 2.6);
    return lerp(y, 1.3, g);
  }
  move(t, eye) {
    const q = t % this.period,
      falling = q > 21.5 && q < 23.6;
    this.car.y = this.y + DropTower.h(q);
    this.car.yaw = this.yaw + (q > 6 && q < 21.5 ? Math.sin((q - 6) * 0.4) * 0.6 : 0);
    if (falling && !this.was) this.onScream?.(this.x, this.car.y, this.z, eye);
    this.was = falling;
  }
}
/** Swing ride. The chairs fly outward as it speeds up. */
export class Swing extends Ride {
  constructor(
    props,
    x,
    y,
    z,
    yaw,
    tints,
    {
      top = 'swingtop',
      seat = 'swingseat',
      rings = [
        [9.2, 16],
        [7.2, 12],
      ],
      h = 11.4,
      lift = 2.4,
      hang = 0,
    } = {},
  ) {
    super(props, x, y, z, yaw);
    Object.assign(this, { far: 1700, h, lift, hang, a: 0, w: 0, seats: [] });
    this.top = this.part(top);
    rings.forEach(([r, n], k) => {
      for (let i = 0; i < n; i++)
        this.seats.push({ p: this.part(seat, { tint: tints[(i + k) % tints.length] }), r, a: ((i + k / 2) / n) * TAU });
    });
  }
  update(dt, eye) {
    const q = (this.t + dt) % 46,
      want = q > 6 && q < 38 ? 0.95 : 0;
    this.w += clamp(want - this.w, -0.14 * dt, 0.14 * dt);
    this.a += this.w * dt;
    super.update(dt, eye);
  }
  move(t) {
    const lift = clamp(this.w / 0.95, 0, 1),
      h = this.h + lift * this.lift;
    this.top.y = this.y + h;
    this.top.yaw = this.yaw + this.a;
    for (const s of this.seats) {
      const a = this.a + s.a,
        out = Math.atan((this.w * this.w * (s.r + 2)) / 9.81) + Math.sin(t * 1.7 + s.a * 5) * 0.03 * lift;
      this.at(s.p, Math.sin(a) * s.r, h + this.hang, Math.cos(a) * s.r);
      s.p.yaw = this.yaw + a + Math.PI / 2;
      s.p.roll = -out;
    }
  }
}
/** Swinging boat. */
export class Boat extends Ride {
  constructor(props, x, y, z, yaw, _, { boat = 'boat', h = 11 } = {}) {
    super(props, x, y, z, yaw);
    this.far = 2000;
    this.boat = this.part(boat, { y: y + h });
  }
  move(t, eye) {
    const q = t % 50,
      amp = clamp((q - 4) / 14, 0, 1) * clamp((46 - q) / 10, 0, 1) * 1.12,
      a = Math.sin(t * 1.25) * amp;
    this.boat.roll = a;
    const high = Math.abs(a) > 1.0;
    if (high && !this.was) this.onScream?.(this.x, this.y + 6, this.z, eye);
    this.was = high;
  }
}
/** Cups on a turning floor, each with a mind of its own. */
export class Cups extends Ride {
  constructor(props, x, y, z, yaw, tints, { cup = 'cup', n = 8, r = 5.7 } = {}) {
    super(props, x, y, z, yaw);
    this.far = 1200;
    this.r = r;
    this.cups = Array.from({ length: n }, (_, i) => this.part(cup, { tint: tints[i % tints.length] }));
  }
  move(t) {
    this.cups.forEach((p, i) => {
      const a = t * 0.42 + (i / this.cups.length) * TAU;
      this.at(p, Math.sin(a) * this.r, 0.5, Math.cos(a) * this.r);
      p.yaw = Math.sin(t * 0.31 + i * 1.3) * 5 + t * (i % 2 ? 1.5 : -1.5);
    });
  }
}
/** Bumper cars. They wander on lazy curves and never look where they are going. */
export class Bumpers extends Ride {
  constructor(props, x, y, z, yaw, tints, { car = 'bumper' } = {}) {
    super(props, x, y, z, yaw);
    this.far = 760;
    this.cars = Array.from({ length: 13 }, (_, i) => ({
      p: this.part(car, { tint: tints[i % tints.length] }),
      f: [0.31 + (i % 5) * 0.037, 0.43 + (i % 4) * 0.051],
      o: [i * 1.7, i * 2.9],
    }));
  }
  move(t) {
    for (const c of this.cars) {
      const at = (q) => [
        Math.sin(q * c.f[0] + c.o[0]) * 11.4 + Math.sin(q * 1.1 + c.o[1]) * 0.7,
        Math.sin(q * c.f[1] + c.o[1]) * 6.3 + Math.cos(q * 0.9 + c.o[0]) * 0.7,
      ];
      const [u, v] = at(t),
        [u1, v1] = at(t + 0.25);
      this.at(c.p, u, 0.56, v);
      c.p.yaw = this.yaw + Math.atan2(u1 - u, v1 - v);
    }
  }
}
/** Merry-go-round. */
export class Carousel extends Ride {
  constructor(props, x, y, z, yaw, tints, { beasts = ['beast1', 'beast2', 'beast3'] } = {}) {
    super(props, x, y, z, yaw);
    this.far = 1000;
    this.beasts = [];
    for (const [r, n] of [
      [6.1, 12],
      [4.0, 8],
    ])
      for (let i = 0; i < n; i++)
        this.beasts.push({
          p: this.part(beasts[(i + (r > 5 ? 0 : 1)) % beasts.length], { tint: tints[i % tints.length] }),
          r,
          a: (i / n) * TAU,
          k: i * 2.1,
        });
  }
  move(t) {
    for (const b of this.beasts) {
      const a = t * 0.5 + b.a;
      this.at(b.p, Math.sin(a) * b.r, 0.62 + 0.32 + Math.sin(t * 1.9 + b.k) * 0.3, Math.cos(a) * b.r);
      b.p.yaw = this.yaw + a + Math.PI / 2;
    }
  }
}
/** People on sacks. Same curve as the model of the slide. */
export class Slide extends Ride {
  constructor(props, x, y, z, yaw, tints) {
    super(props, x, y, z, yaw);
    this.far = 760;
    this.riders = Array.from({ length: 7 }, (_, i) => ({
      p: this.part('sackrider', { tint: tints[i % tints.length] }),
      k: i * 1.37,
      lane: i % 3,
    }));
  }
  static y(f) {
    return 12.4 * (1 - f) * 0.97 + Math.sin(f * TAU * 2.6) * 0.62 * Math.min(1, f * 5) * (1 - f * 0.5) + 0.35;
  }
  move(t) {
    for (const r of this.riders) {
      const q = ((t + r.k * 3) % 9) / 4.4,
        f = clamp(q * q * 0.9 + q * 0.1, 0, 1);
      r.p.hidden = q > 1.25;
      this.at(r.p, -2 + r.lane * 2, Slide.y(f) + 0.05, -11 + f * 22);
      r.p.yaw = this.yaw;
      r.p.pitch = Math.atan2(Slide.y(f) - Slide.y(Math.min(1, f + 0.02)), 0.44);
    }
  }
}

const G = 9.81;
/** Roller coaster: a closed curve in the air, a chain up the first hill, and gravity for the rest. */
export class Coaster {
  /**
   * @param o { props, mat, scene, pts: closed list of [x, y, z] in world meters, lift: [first, last] point of the chain hill,
   *   station: index of the point where trains stop, ground: (x, z) => y, keep: (x, z) => false where no support may stand,
   *   train: models from front to back, step: meters from car to car, colors: { rail, spine, post }, wood: true for a timber trestle }
   */
  constructor(o) {
    Object.assign(this, { props: o.props, t: 0, far: 2600 });
    this.curve(o.pts);
    this.times(o);
    this.build(o);
    // two trains, half a lap apart
    this.trains = [0, 0.5].map((k) => ({
      k,
      cars: o.train.map((type, i) => ({
        p: o.props.add(type, { dyn: true, tint: o.tint || null }),
        back: i * (o.step || 2.62),
      })),
    }));
    this.x = o.pts[0][0];
    this.z = o.pts[0][2];
  }
  curve(pts) {
    const c = new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        true,
        'centripetal',
      ),
      L = c.getLength(),
      n = (this.n = Math.round(L / 1.25));
    c.arcLengthDivisions = n * 2;
    c.updateArcLengths();
    this.L = L;
    this.P = c.getSpacedPoints(n).slice(0, n);
    this.T = this.P.map((p, i) =>
      this.P[(i + 1) % n]
        .clone()
        .sub(this.P[(i + n - 1) % n])
        .normalize(),
    );
    // how far along the curve the given points are, as a share of the lap
    this.u = pts.map((p) => {
      let b = 0,
        d = 1e9;
      this.P.forEach((q, i) => {
        const e = (q.x - p[0]) ** 2 + (q.y - p[1]) ** 2 + (q.z - p[2]) ** 2;
        if (e < d) {
          d = e;
          b = i;
        }
      });
      return b;
    });
  }
  /** Speed at every step of the track, then the moment a train gets there. */
  times({ lift, station }) {
    const { n, P, u } = this,
      ds = this.L / n,
      v = new Float32Array(n),
      a = u[lift[0]],
      b = u[lift[1]],
      s0 = u[station];
    let e = 0;
    for (let k = 0; k < n; k++) {
      const i = (b + k) % n,
        onChain = (i - a + n) % n <= (b - a + n) % n,
        near = Math.min((i - s0 + n) % n, (s0 - i + n) % n) * ds;
      if (!k) e = P[i].y * G + 0.5 * 9;
      else e -= 0.32 * ds;
      let w = Math.sqrt(Math.max(9, 2 * (e - P[i].y * G)));
      if (onChain && k) w = 4.2;
      if (near < 46) {
        // brakes before the station, a gentle push after it
        const before = (s0 - i + n) % n < n / 2;
        w = Math.min(w, before ? Math.max(1.4, near * 0.38) : Math.max(1.4, near * 0.55));
      }
      v[i] = w;
    }
    // no jumps in speed
    for (let r = 0; r < 30; r++) for (let i = 0; i < n; i++) v[i] = (v[(i + n - 1) % n] + v[i] * 2 + v[(i + 1) % n]) / 4;
    this.v = v;
    this.when = new Float32Array(n + 1);
    for (let i = 0; i < n; i++) this.when[i + 1] = this.when[i] + ds / v[i];
    this.lap = this.when[n];
    // side lean from the curve of the track
    const bank = P.map((p, i) => {
      const t0 = this.T[(i + n - 3) % n],
        t1 = this.T[(i + 3) % n],
        k = (Math.atan2(t1.x, t1.z) - Math.atan2(t0.x, t0.z) + Math.PI * 3) % TAU;
      return clamp(((k - Math.PI) / (6 * ds)) * v[i] * v[i] * 0.085, -1.05, 1.05);
    });
    for (let r = 0; r < 14; r++)
      for (let i = 0; i < n; i++) bank[i] = (bank[(i + n - 1) % n] + bank[i] * 2 + bank[(i + 1) % n]) / 4;
    this.bank = bank;
  }
  /** Place on the track `s` meters along: fills a prop. */
  put(s, p) {
    const { n, P, T } = this,
      f = ((((s / this.L) * n) % n) + n) % n,
      i = Math.floor(f),
      j = (i + 1) % n,
      k = f - i,
      a = P[i],
      b = P[j],
      tx = lerp(T[i].x, T[j].x, k),
      ty = lerp(T[i].y, T[j].y, k),
      tz = lerp(T[i].z, T[j].z, k),
      l = Math.hypot(tx, ty, tz) || 1;
    p.x = lerp(a.x, b.x, k);
    p.y = lerp(a.y, b.y, k);
    p.z = lerp(a.z, b.z, k);
    p.yaw = Math.atan2(tx, tz);
    p.pitch = -Math.asin(clamp(ty / l, -1, 1));
    p.roll = -lerp(this.bank[i], this.bank[j], k);
  }
  /** Meters along the track at a moment of the lap. */
  s(t) {
    const W = this.when;
    t = ((t % this.lap) + this.lap) % this.lap;
    let lo = 0,
      hi = this.n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      W[m] <= t ? (lo = m) : (hi = m);
    }
    return ((lo + (t - W[lo]) / (W[hi] - W[lo])) / this.n) * this.L;
  }
  build({ mat, scene, ground, keep = () => true, colors = {}, wood = false }) {
    const pos = [],
      nor = [],
      col = [],
      uv = [],
      idx = [];
    const vert = (p, nn, c) => {
      pos.push(p[0], p[1], p[2]);
      nor.push(nn[0], nn[1], nn[2]);
      col.push(...c, 1);
      uv.push(0.4, 0.62);
      return pos.length / 3 - 1;
    };
    const RAIL = colors.rail || [0.86, 0.55, 0.2],
      SPINE = colors.spine || [0.62, 0.42, 0.22],
      POST = colors.post || [0.93, 0.92, 0.88],
      tubeOf = (path, r, seg, c, closed = false) => {
        const rows = path.map((p, i) => {
          const a = path[closed ? (i + path.length - 1) % path.length : Math.max(0, i - 1)],
            b = path[closed ? (i + 1) % path.length : Math.min(path.length - 1, i + 1)],
            t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
            up = Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0),
            s = new THREE.Vector3().crossVectors(up, t).normalize(),
            w = new THREE.Vector3().crossVectors(t, s);
          return Array.from({ length: seg }, (_, j) => {
            const q = (j / seg) * TAU,
              x = Math.cos(q),
              y = Math.sin(q),
              nn = [s.x * x + w.x * y, s.y * x + w.y * y, s.z * x + w.z * y];
            return vert([p[0] + nn[0] * r, p[1] + nn[1] * r, p[2] + nn[2] * r], nn, c);
          });
        });
        for (let i = 0; i < (closed ? rows.length : rows.length - 1); i++)
          for (let j = 0; j < seg; j++) {
            const a = rows[i],
              b = rows[(i + 1) % rows.length],
              k = (j + 1) % seg;
            idx.push(a[j], a[k], b[k], a[j], b[k], b[j]);
          }
      };
    const { n } = this,
      side = [],
      up = [];
    for (let i = 0; i < n; i++) {
      const t = this.T[i],
        s = new THREE.Vector3(t.z, 0, -t.x).normalize(),
        u = new THREE.Vector3().crossVectors(t, s),
        k = this.bank[i];
      side.push(s.clone().multiplyScalar(Math.cos(k)).addScaledVector(u, -Math.sin(k)));
      up.push(u.clone().multiplyScalar(Math.cos(k)).addScaledVector(s, Math.sin(k)));
    }
    this.side = side;
    const off = (i, a, b) => {
      const p = this.P[i];
      return [p.x + side[i].x * a + up[i].x * b, p.y + side[i].y * a + up[i].y * b, p.z + side[i].z * a + up[i].z * b];
    };
    const all = Array.from({ length: n }, (_, i) => i);
    for (const s of [0.62, -0.62])
      tubeOf(
        all.map((i) => off(i, s, 0)),
        0.085,
        5,
        RAIL,
        true,
      );
    tubeOf(
      all.map((i) => off(i, 0, -0.62)),
      0.2,
      6,
      SPINE,
      true,
    );
    for (let i = 0; i < n; i++) tubeOf([off(i, 0.62, 0), off(i, 0, -0.5), off(i, -0.62, 0)], 0.045, 3, SPINE);
    if (wood) this._trestle(off, tubeOf, POST, SPINE, ground, keep);
    // supports: one post under the spine, or a pair of legs where something stands in the way
    let last = wood ? 1e9 : -99;
    for (let i = 0; i < n; i++) {
      const p = off(i, 0, -0.7),
        g = ground(p[0], p[2]),
        h = p[1] - g;
      if (h < 1.4 || (i - last) * (this.L / n) < 7.5) continue;
      const foot = (a, b) => [a, ground(a, b), b],
        legs = [];
      if (keep(p[0], p[2])) {
        legs.push(foot(p[0], p[2]));
        if (h > 11)
          for (const s of [1, -1]) {
            const q = [p[0] + side[i].x * s * h * 0.2, p[2] + side[i].z * s * h * 0.2];
            if (keep(...q)) legs.push(foot(...q));
          }
      } else {
        const L = [1, -1].map((s) => [p[0] + side[i].x * s * 7.6, p[2] + side[i].z * s * 7.6]);
        if (!L.every((q) => keep(...q))) continue;
        legs.push(...L.map((q) => foot(...q)));
      }
      last = i;
      for (const l of legs) {
        tubeOf([l, [p[0], p[1], p[2]]], 0.19, 6, POST);
        this.feet = this.feet || [];
        this.feet.push([l[0], l[2]]);
      }
      if (legs.length > 1) {
        const y = 0.45,
          a = legs.at(-1),
          b = legs.at(-2),
          mix = (q) => [lerp(q[0], p[0], y), lerp(q[1], p[1], y), lerp(q[2], p[2], y)];
        tubeOf([mix(a), mix(b)], 0.1, 4, POST);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aRM', g.attributes.uv);
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    m.renderOrder = 9;
    scene.add(m);
    this.mesh = m;
  }
  /** Timber: a frame every few meters, beams from frame to frame, and crosses in between. */
  _trestle(off, tubeOf, POST, BEAM, ground, keep) {
    const { n } = this,
      every = Math.max(2, Math.round(3.9 / (this.L / n))),
      F = [];
    this.feet = this.feet || [];
    for (let i = 0; i < n; i += every) {
      const p = off(i, 0, -0.6),
        g = ground(p[0], p[2]),
        h = p[1] - g,
        s = this.side[i];
      if (h < 1.2) {
        F.push(null);
        continue;
      }
      const l = Math.hypot(s.x, s.z) || 1,
        sx = s.x / l,
        sz = s.z / l,
        leg = (q) => {
          const top = [p[0] + sx * q * 1.15, p[1], p[2] + sz * q * 1.15],
            w = 1.15 + h * 0.13,
            foot = [p[0] + sx * q * w, 0, p[2] + sz * q * w];
          foot[1] = ground(foot[0], foot[2]);
          return { top, foot, ok: keep(foot[0], foot[2]) };
        },
        L = [leg(1), leg(-1)];
      if (!L[0].ok || !L[1].ok) {
        F.push(null);
        continue;
      }
      const at = (q, y) => {
        const a = L[q],
          f = clamp((y - a.foot[1]) / (a.top[1] - a.foot[1]), 0, 1);
        return [lerp(a.foot[0], a.top[0], f), lerp(a.foot[1], a.top[1], f), lerp(a.foot[2], a.top[2], f)];
      };
      for (const a of L) {
        tubeOf([a.foot, a.top], 0.13, 4, POST);
        this.feet.push([a.foot[0], a.foot[2]]);
      }
      tubeOf([at(0, p[1]), at(1, p[1])], 0.12, 4, BEAM);
      const levels = [];
      for (let y = g + 3.6; y < p[1] - 1.2; y += 3.6) {
        levels.push(y);
        tubeOf([at(0, y), at(1, y)], 0.08, 4, POST);
      }
      if (h > 3) tubeOf([at(0, g + 0.3), at(1, Math.min(p[1], g + 3.6))], 0.06, 3, POST);
      F.push({ i, at, levels, h, g, top: p[1] });
    }
    F.forEach((a, k) => {
      const b = F[(k + 1) % F.length];
      if (!a || !b) return;
      for (const q of [0, 1]) {
        for (const y of a.levels) if (y < b.top - 0.6) tubeOf([a.at(q, y), b.at(q, y)], 0.07, 3, POST);
        const m = Math.min(a.top, b.top) - 0.4;
        for (let y = a.g + 0.2, j = k; y < m - 1; y += 3.6, j++) {
          const e = Math.min(y + 3.6, m);
          tubeOf(j % 2 ? [a.at(q, y), b.at(q, e)] : [b.at(q, y), a.at(q, e)], 0.055, 3, POST);
        }
      }
    });
  }
  update(dt, eye) {
    this.t += dt;
    if (Math.hypot(this.x - eye.x, this.z - eye.z) > this.far) return;
    for (const r of this.trains) {
      const s = this.s(this.t + r.k * this.lap);
      for (const c of r.cars) this.put(s - c.back, c.p);
      // the loudest place is just over the top
      const p = r.cars[0].p,
        down = p.pitch > 0.55;
      if (down && !r.was) this.onScream?.(p.x, p.y, p.z, eye);
      r.was = down;
    }
  }
}

/** Anything else that moves: a few props and a function that puts them in place. */
export class Gadget extends Ride {
  /** @param types [[model, options], ...] @param fn (gadget, t, eye) => void */
  constructor(props, x, y, z, yaw, types, fn, far = 1200) {
    super(props, x, y, z, yaw);
    this.p = types.map(([type, o]) => this.part(type, o));
    this.fn = fn;
    this.far = far;
  }
  move(t, eye) {
    this.fn(this, t, eye);
  }
}
