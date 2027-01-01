// The things on the map that move by themselves: a cable car, a blimp on the run, a fourteen-meter emu and a road train.
import * as THREE from 'three';
import { enhance } from '../render/shared.js';
import { KIND } from '../render/fx.js';
import { clamp, lerp, splineXZ, wrapPi } from '../core/math.js';

const D = Math.PI / 180;
/** How fast a machine gets up to speed, m/s2. */
const PULL = 3.4;
/** Colors of the trailers of the road train. */
const TRAILERS = ['#f4f1e8', '#d9a21b', '#3f8f8a'].map((c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace));

/** A fixed line through the world, addressed by running distance. */
class Track {
  /** @param pts [[x, y, z], ...] */
  constructor(pts) {
    let s = 0;
    this.P = pts.map((p, i) => {
      if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]);
      return [...p, s];
    });
    this.len = s;
  }
  at(s, o = {}) {
    const P = this.P;
    s = clamp(s, 0, this.len - 0.01);
    let lo = 0,
      hi = P.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      P[m][3] <= s ? (lo = m) : (hi = m);
    }
    const a = P[lo],
      b = P[hi],
      l = b[3] - a[3] || 1,
      t = (s - a[3]) / l;
    o.x = lerp(a[0], b[0], t);
    o.y = lerp(a[1], b[1], t);
    o.z = lerp(a[2], b[2], t);
    o.tx = (b[0] - a[0]) / l;
    o.tz = (b[2] - a[2]) / l;
    o.up = (b[1] - a[1]) / l;
    return o;
  }
}

/** Length of the upper and the lower half of the leg of the Big Emu. */
const THIGH = 4.4,
  SHIN = 5.25;
/**
 * Something you can race. kind 'blimp' flies along `air` ([x, z, meters above the ground], ...), 'emu' runs across country along `land`
 * ([x, z], ...), 'train' drives along a road (`route`: node ids, `lane`: meters to the right of the middle) and pulls trailers.
 * Between races the blimp floats over the fair, the emu stands where its course begins, and the train waits at its `stand`.
 */
export class Machine {
  constructor(places, def, G, roads) {
    Object.assign(this, { id: def.id, name: def.name, kind: def.kind, def, places, G });
    let pts;
    if (def.air) {
      const c = splineXZ(
        def.air.map(([x, z]) => [x, z]),
        14,
      );
      // height above the ground, blended between the points of the course and smoothed so that hills do not toss it around
      let k = 0;
      const h = c.map(([x, z]) => {
        while (k < def.air.length - 2 && Math.hypot(x - def.air[k + 1][0], z - def.air[k + 1][1]) < 40) k++;
        let best = 1e9,
          v = 60;
        for (const [ax, az, ah] of def.air) {
          const d = Math.hypot(x - ax, z - az);
          if (d < best) {
            best = d;
            v = ah;
          }
        }
        return Math.max(0, G.height(x, z)) + v;
      });
      for (let r = 0; r < 160; r++) for (let i = 1; i < h.length - 1; i++) h[i] = (h[i - 1] + h[i] * 2 + h[i + 1]) / 4;
      pts = c.map(([x, z], i) => [x, h[i], z]);
    } else if (def.land) pts = splineXZ(def.land, 6).map(([x, z]) => [x, G.height(x, z), z]);
    else {
      pts = [];
      for (let k = 0; k < def.route.length - 1; k++) {
        const l = roads.nodes.get(def.route[k]).links.find((q) => (q.end ? q.e.a : q.e.b) === def.route[k + 1]);
        if (!l) throw new Error(`machine ${def.id}: no road from ${def.route[k]} to ${def.route[k + 1]}`);
        const e = l.e;
        for (let i = 0; i < e.n; i++) {
          const j = l.end ? e.n - 1 - i : i,
            sd = l.end ? -1 : 1;
          // roads end in junctions, where both sides would jump: leave the last few meters out and let the line run straight across
          if ((k && i < 3) || (k < def.route.length - 2 && i > e.n - 4)) continue;
          pts.push([e.x[j] - e.tz[j] * def.lane * sd, e.y[j], e.z[j] + e.tx[j] * def.lane * sd]);
        }
      }
    }
    this.track = new Track(pts);
    this.L = this.track.len;
    const add = (type, o = {}) => places.props.add(type, { dyn: true, ...o });
    if (def.kind === 'blimp') this.p = places.fair.blimp.p;
    else this.p = add(def.prop);
    if (def.kind === 'emu') this.legs = [1, -1].map((sd) => ({ sd, thigh: add('megathigh'), shin: add('megashin') }));
    if (def.kind === 'train')
      this.cars = Array.from({ length: def.trailers }, (_, i) => add('rtrailer', { tint: TRAILERS[i % 3] }));
    this.s = this.v = this.walk = this.t = 0;
    this.race = null;
    this.at = {};
    this.boxes = [this.p, ...(this.cars || [])].map((_, i) => ({
      x: 0,
      z: 0,
      hx: i ? 1.4 : def.size[0],
      hz: i ? 6 : def.size[1],
      c: 1,
      s: 0,
      y0: 0,
      y1: 0,
      vx: 0,
      vz: 0,
      off: true,
    }));
    if (def.stand) this.home = { x: def.stand[0], z: def.stand[1], yaw: def.stand[2] * D };
    this.place(0);
  }
  /** At the start line, ready to go. */
  ready() {
    this.s = def0(this);
    this.v = 0;
    this.race = { speed: 0 };
    if (this.kind === 'blimp') this.places.fair.blimp.taken = true;
    this.place(0);
  }
  /** Off it goes, so that it needs about `time` seconds for the whole way. */
  express(time) {
    const L = this.L - this.s;
    let v = L / time;
    for (let i = 0; i < 8; i++) v = L / Math.max(10, time - v / (2 * PULL));
    this.race = { speed: v };
  }
  release() {
    this.race = null;
    this.s = this.v = 0;
    if (this.kind === 'blimp') this.places.fair.blimp.taken = false;
    this.place(0);
  }
  /** Meters it still has to go. */
  left() {
    return Math.max(0, this.L - this.s);
  }
  _box(i, x, y, z, yaw, h, off) {
    const o = this.boxes[i],
      c = Math.cos(yaw),
      n = Math.sin(yaw);
    o.off = off;
    o.x = x;
    o.z = z;
    // (c, s) is the direction of the local x axis
    o.c = c;
    o.s = -n;
    o.y0 = y - 0.5;
    o.y1 = y + h;
    o.vx = n * this.v;
    o.vz = c * this.v;
  }
  place(dt) {
    const { p, at, kind, G } = this,
      still = !this.race || this.race.speed <= 0;
    if (kind === 'blimp') {
      // between races the fair takes care of it
      if (!this.race) return;
      const a = this.track.at(this.s, at),
        yaw = Math.atan2(a.tx, a.tz);
      p.x = a.x;
      p.z = a.z;
      p.y = a.y + Math.sin(this.t * 0.7) * 1.2;
      p.yaw = dt ? p.yaw + wrapPi(yaw - p.yaw) * (1 - Math.exp(-dt * 1.2)) : yaw;
      p.pitch = -a.up * 0.7 + Math.sin(this.t * 0.9) * 0.02;
      p.roll = Math.sin(this.t * 0.6) * 0.05;
      return;
    }
    if (kind === 'emu') {
      const a = this.track.at(this.s, at),
        yaw = Math.atan2(a.tx, a.tz),
        run = clamp(this.v / 9, 0, 1),
        stride = lerp(3, 9.5, clamp(this.v / 26, 0, 1)),
        ph = (this.walk / stride) * Math.PI,
        c = Math.cos(yaw),
        n = Math.sin(yaw),
        hip = 9.0 - run * 0.5 + Math.abs(Math.sin(ph)) * 0.7 * run;
      p.x = a.x;
      p.z = a.z;
      p.y = a.y + hip;
      p.yaw = yaw;
      p.pitch = run * 0.12 + Math.sin(ph * 2) * 0.05 * run + (still ? Math.sin(this.t * 0.4) * 0.06 : 0);
      p.roll = Math.sin(ph) * 0.05 * run;
      for (const l of this.legs) {
        const q = ph + (l.sd > 0 ? 0 : Math.PI),
          // where the foot is, seen from the hip: forward and up
          f = Math.cos(q) * stride * 0.42 * run + 0.2,
          up = Math.max(0, Math.sin(q)) * 3.0 * run,
          y = -hip + up + 0.25,
          d = clamp(Math.hypot(f, y), 1, THIGH + SHIN - 0.02),
          to = Math.atan2(f, -y),
          A = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)),
          // knees of an emu bend backward
          a1 = to - A,
          kx = Math.sin(a1) * THIGH,
          ky = -Math.cos(a1) * THIGH,
          a2 = Math.atan2(f - kx, ky - y),
          sx = l.sd * 1.5;
        l.thigh.x = p.x + sx * c;
        l.thigh.z = p.z - sx * n;
        l.thigh.y = p.y;
        l.thigh.yaw = yaw;
        l.thigh.pitch = -a1;
        l.shin.x = l.thigh.x + kx * n;
        l.shin.z = l.thigh.z + kx * c;
        l.shin.y = p.y + ky;
        l.shin.yaw = yaw;
        l.shin.pitch = -a2;
        // the moment a foot comes down
        const down = Math.sin(q) <= 0;
        if (down && !l.down && run > 0.3) this.step = { x: l.shin.x, y: a.y, z: l.shin.z };
        l.down = down;
      }
      this._box(0, p.x, a.y, p.z, yaw, 9, still);
      return;
    }
    // the road train: every wagon follows the same line, a little behind the one in front
    const run = this.race || !this.home,
      set = (q, i, s, l) => {
        if (run) {
          const a = this.track.at(s + l, {}),
            b = this.track.at(s - l, at);
          q.x = (a.x + b.x) / 2;
          q.y = (a.y + b.y) / 2;
          q.z = (a.z + b.z) / 2;
          q.yaw = Math.atan2(a.x - b.x, a.z - b.z);
          q.pitch = -Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z));
        } else {
          const { x, z, yaw } = this.home,
            o = s - def0(this);
          q.x = x + Math.sin(yaw) * o;
          q.z = z + Math.cos(yaw) * o;
          q.y = G.height(q.x, q.z);
          q.yaw = yaw;
          q.pitch = 0;
        }
        this._box(i, q.x, q.y, q.z, q.yaw, 4, false);
      };
    const s = Math.max(this.s, def0(this));
    set(p, 0, s, 3);
    this.cars.forEach((q, i) => set(q, i + 1, s - 10.6 - i * 13.2, 4.6));
  }
  update(dt, cam, fx) {
    if (dt <= 0) return;
    this.t += dt;
    const { def, p } = this,
      to = this.race && this.left() > 1 ? this.race.speed : 0;
    this.v = to > this.v ? Math.min(to, this.v + PULL * dt) : Math.max(to, this.v - 5 * dt);
    this.s = clamp(this.s + this.v * dt, 0, this.L);
    this.walk += this.v * dt;
    const d = Math.hypot(p.x - cam.x, p.z - cam.z);
    this.dist = d;
    if (this.v > 0 || d < 700) this.place(dt);
    if (this.step) {
      if (fx && d < 700)
        for (let i = 0; i < 9; i++) {
          const a = Math.random() * 6.283,
            v = 2 + Math.random() * 4;
          fx.part.emit(
            KIND.smoke,
            this.step.x,
            this.step.y + 0.3,
            this.step.z,
            Math.cos(a) * v,
            1 + Math.random() * 2,
            Math.sin(a) * v,
            1.2 + Math.random(),
            0.7,
            3.4,
            0.72,
            0.42,
            0.24,
            0.42,
            1.4,
          );
        }
      this.onStep?.(this.step, d);
      this.step = null;
    }
    if (!fx || d > 900 || this.v < 2 || def.kind !== 'train') return;
    // dust from forty tires, smoke from two pipes
    const sx = Math.sin(p.yaw),
      sz = Math.cos(p.yaw);
    this.puff = (this.puff || 0) + dt * Math.min(40, this.v * 1.4);
    while (this.puff > 1) {
      this.puff--;
      const q = Math.random() < 0.5 ? 1 : -1;
      if (Math.random() < 0.3)
        fx.part.emit(
          KIND.smoke,
          p.x + sz * q * 1.24 - sx * 1.2,
          p.y + 4.7,
          p.z - sx * q * 1.24 - sz * 1.2,
          -sx * 2,
          2.4,
          -sz * 2,
          1.4,
          0.3,
          1.8,
          0.16,
          0.15,
          0.15,
          0.4,
          0.8,
        );
      else {
        const c = this.cars[Math.floor(Math.random() * this.cars.length)];
        fx.part.emit(
          KIND.smoke,
          c.x + Math.cos(c.yaw) * q * 1.2 - Math.sin(c.yaw) * 5,
          c.y + 0.3,
          c.z - Math.sin(c.yaw) * q * 1.2 - Math.cos(c.yaw) * 5,
          Math.cos(c.yaw) * q * 1.6,
          0.7 + Math.random(),
          -Math.sin(c.yaw) * q * 1.6,
          1 + Math.random(),
          0.5,
          2.8,
          0.7,
          0.5,
          0.36,
          0.3,
          0.8,
        );
      }
    }
  }
}
/** Where a machine starts on its course: the train needs room for its trailers behind it. */
function def0(m) {
  return m.kind === 'train' ? 10.6 + m.def.trailers * 13.2 : 0;
}

/** Cable car: two ropes over pylons, cabins going one way on one side and back on the other. */
export class Lift {
  constructor(places, lift, G, engine) {
    this.lift = lift;
    this.places = places;
    const [ax, az] = lift.from,
      [bx, bz] = lift.to,
      L = Math.hypot(bx - ax, bz - az),
      ux = (bx - ax) / L,
      uz = (bz - az) / L;
    Object.assign(this, { ax, az, ux, uz, L });
    const yaw = Math.atan2(ux, uz);
    places.put('gstation', ax, az, yaw / D);
    places.put('gstation', bx, bz, yaw / D + 180);
    const S = [
      [7.8, G.height(ax, az) + 6.2],
      [L - 7.8, G.height(bx, bz) + 6.2],
    ];
    const ground = (d) => G.height(ax + ux * d, az + uz * d);
    const n = Math.round(L / 120);
    const mid = [];
    for (let i = 1; i < n; i++) {
      // each pylon looks for the highest ground near its place
      let d = (i / n) * L,
        best = -1e9,
        pick = d;
      for (let k = -30; k <= 30; k += 10) {
        const y = ground(d + k) - Math.abs(k) * 0.12;
        if (y > best) {
          best = y;
          pick = d + k;
        }
      }
      mid.push([pick, ground(pick) + 17]);
      places.put('pylon', ax + ux * pick, az + uz * pick, yaw / D);
    }
    this.sup = [S[0], ...mid, S[1]];
    // lift the rope clear of the ground between the supports by raising nothing: pylons stand on the high spots already
    const pts = [];
    for (let i = 0; i < this.sup.length - 1; i++) {
      const [d0] = this.sup[i],
        [d1] = this.sup[i + 1],
        m = 12;
      for (let k = i ? 1 : 0; k <= m; k++) pts.push(lerp(d0, d1, k / m));
    }
    const pos = [],
      idx = [];
    for (const s of [2.9, -2.9])
      for (const [w, h] of [
        [0.045, 0],
        [0, 0.045],
      ]) {
        const o = pos.length / 3;
        pts.forEach((d, i) => {
          const y = this.y(d),
            x = ax + ux * d + uz * s,
            z = az + uz * d - ux * s;
          pos.push(x + uz * w, y + h, z - ux * w, x - uz * w, y - h, z + ux * w);
          if (i) idx.push(o + i * 2 - 2, o + i * 2 - 1, o + i * 2, o + i * 2, o + i * 2 - 1, o + i * 2 + 1);
        });
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.rope = new THREE.Mesh(
      g,
      enhance(new THREE.MeshLambertMaterial({ color: '#2b2f33', side: THREE.DoubleSide }), { key: 'rope' }),
    );
    this.rope.renderOrder = 9;
    engine.scene.add(this.rope);
    this.cabins = Array.from({ length: Math.floor((2 * L) / lift.gap) }, (_, i) => ({
      p: places.props.add('cabin', { dyn: true }),
      k: i,
    }));
    this.t = 0;
  }
  /** Height of the rope `d` meters from the lower station. */
  y(d) {
    const S = this.sup;
    let i = 0;
    while (i < S.length - 2 && d > S[i + 1][0]) i++;
    const [d0, y0] = S[i],
      [d1, y1] = S[i + 1],
      t = clamp((d - d0) / (d1 - d0), 0, 1);
    return lerp(y0, y1, t) - 4 * t * (1 - t) * (d1 - d0) * 0.022;
  }
  update(dt, cam) {
    this.t += this.lift.speed * dt;
    const { L, ax, az, ux, uz } = this;
    if (Math.hypot((ax + this.lift.to[0]) / 2 - cam.x, (az + this.lift.to[1]) / 2 - cam.z) > 2900) return;
    for (const c of this.cabins) {
      const s = (((this.t + c.k * this.lift.gap) % (2 * L)) + 2 * L) % (2 * L),
        up = s < L,
        d = up ? s : 2 * L - s,
        o = up ? 2.9 : -2.9,
        p = c.p;
      p.x = ax + ux * d + uz * o;
      p.z = az + uz * d - ux * o;
      p.y = this.y(d);
      p.yaw = Math.atan2(ux, uz) + (up ? 0 : Math.PI);
      p.pitch = Math.sin(this.t * 0.9 + c.k) * 0.025;
      p.roll = Math.sin(this.t * 0.7 + c.k * 2) * 0.03;
    }
  }
}
