// The things in the county that move by themselves: the steam train, the gondola, wind turbines, crossing lights, road gates.
import * as THREE from 'three';
import { enhance } from '../render/shared.js';
import { KIND } from '../render/fx.js';
import { clamp, damp, lerp } from '../core/math.js';

const D = Math.PI / 180;
/** Half lengths in front of and behind each vehicle's own origin. */
const LEN = { loco: [5.3, 3.7], tender: [2.8, 2.8], coach: [5.9, 5.9], hopper: [4.3, 4.3], caboose: [4.1, 4.1] };
const HALF = { loco: 1.3, tender: 1.5, coach: 1.45, hopper: 1.45, caboose: 1.5 };
const TALL = { loco: 4.7, tender: 3, coach: 4, hopper: 3.2, caboose: 4.3 };

/** A line of track joined up from several links of the road graph, addressed by one running distance. */
class Track {
  constructor(roads, line) {
    const P = [];
    this.nodes = {};
    let s = 0;
    for (let k = 0; k < line.length - 1; k++) {
      const n = roads.nodes.get(line[k]),
        l =
          n.links.find((q) => q.e.cls === 'rail' && (q.end ? q.e.a : q.e.b) === line[k + 1]) ||
          n.links.find((q) => q.e.cls === 'rail'),
        e = l.e;
      this.nodes[line[k]] = s;
      (this.parts ||= []).push({ id: e.id, s0: s, len: e.len, back: l.end });
      for (let i = k ? 1 : 0; i < e.n; i++) {
        const j = l.end ? e.n - 1 - i : i;
        if (P.length) {
          const p = P[P.length - 1];
          s += Math.hypot(e.x[j] - p[0], e.z[j] - p[2]);
        }
        P.push([e.x[j], e.y[j], e.z[j], s]);
      }
    }
    this.nodes[line[line.length - 1]] = s;
    this.P = P;
    this.len = s;
  }
  /** Running distance of a point given as link id and distance along that link. */
  from(id, d) {
    const p = this.parts.find((q) => q.id === id);
    return p ? p.s0 + (p.back ? p.len - d : d) : 0;
  }
  at(s, o) {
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
      t = (s - a[3]) / (b[3] - a[3] || 1);
    o.x = lerp(a[0], b[0], t);
    o.y = lerp(a[1], b[1], t);
    o.z = lerp(a[2], b[2], t);
    return o;
  }
  /** Running distance closest to a point on the map. */
  nearest(x, z) {
    let b = 1e9,
      s = 0;
    for (const p of this.P) {
      const d = (p[0] - x) ** 2 + (p[2] - z) ** 2;
      if (d < b) {
        b = d;
        s = p[3];
      }
    }
    return { s, d: Math.sqrt(b) };
  }
}

export class Train {
  constructor(places, rail, roads, stations) {
    this.rail = rail;
    this.places = places;
    this.track = new Track(roads, rail.line);
    this.cars = [];
    let off = 0;
    for (const type of rail.train) {
      const [f, b] = LEN[type];
      off += f;
      const p = places.props.add(type, { dyn: true });
      this.cars.push({
        type,
        off,
        p,
        box: { x: 0, z: 0, hx: (f + b) / 2 - 0.1, hz: HALF[type], c: 1, s: 0, y0: 0, y1: 0, vx: 0, vz: 0, train: 1 },
        mid: (f - b) / 2,
      });
      off += b + 0.55;
    }
    this.total = off;
    /** Where the engine's nose is, which way it points along the track, and which way the train rolls. */
    this.head = this.track.nodes[rail.line[1]] + 40;
    this.facing = 1;
    this.dir = 1;
    this.v = 0;
    this.wait = 6;
    this.stops = stations.filter(Boolean).map(([, , , id, d], i) => ({ s: this.track.from(id, d), name: rail.stops[i].name }));
    this.boxes = this.cars.map((c) => c.box);
    this.crossings = [];
    this.puff = 0;
    this.chuff = 0;
    this.race = null;
    this.a = {};
    this.b = {};
    this.place();
  }
  /** Puts the train at a stop, nose first, ready to leave in the given direction. */
  station(node, dir = 1) {
    const s = this.track.nodes[node];
    this.facing = this.dir = dir;
    this.head = clamp(s + dir * 34, 8, this.track.len - 8);
    this.v = 0;
    this.wait = 1e9;
    this.place();
  }
  /** Runs without stopping at `speed` until its nose reaches the end point. */
  express(speed, to) {
    this.race = { speed, to: this.track.nodes[to], done: false };
    this.wait = 0;
    this.whistle();
  }
  release() {
    if (!this.race) return;
    this.race = null;
    this.wait = 8;
  }
  whistle() {
    this.on?.whistle?.(this.cars[0].p.x, this.cars[0].p.z);
    this.steam = 1.6;
  }
  place() {
    const { a, b, facing, head } = this;
    for (const c of this.cars) {
      const [f, r] = LEN[c.type],
        s = head - facing * c.off,
        k = Math.min(f, r) * 0.72;
      this.track.at(s + k * facing, a);
      this.track.at(s - k * facing, b);
      const p = c.p,
        dx = a.x - b.x,
        dz = a.z - b.z,
        l = Math.hypot(dx, dz) || 1;
      p.x = (a.x + b.x) / 2;
      p.y = (a.y + b.y) / 2 + 0.24;
      p.z = (a.z + b.z) / 2;
      p.yaw = Math.atan2(dx, dz);
      p.pitch = -Math.atan2(a.y - b.y, l);
      const o = c.box,
        fx = dx / l,
        fz = dz / l;
      o.x = p.x + fx * c.mid;
      o.z = p.z + fz * c.mid;
      o.c = fx;
      o.s = fz;
      o.y0 = p.y - 0.5;
      o.y1 = p.y + TALL[c.type];
      o.vx = fx * this.v * this.dir * facing;
      o.vz = fz * this.v * this.dir * facing;
    }
  }
  /** Meters between the nose and the end of an express run; negative once it has passed. */
  left() {
    return this.race ? (this.race.to - this.head) * this.dir : 0;
  }
  update(dt, cam, fx) {
    const T = this.track;
    if (dt <= 0) return;
    if (this.wait > 0 && !this.race) {
      this.wait -= dt;
      this.v = Math.max(0, this.v - 2.4 * dt);
      if (this.wait <= 0) this.whistle();
    } else {
      const tail = this.facing * this.total;
      // the leading end of the train and how far it may go
      const lead = this.dir === this.facing ? this.head : this.head - tail;
      const room = this.dir > 0 ? T.len - 5 - lead : lead - 5;
      let top = this.race ? this.race.speed : this.dir === this.facing ? this.rail.speed : 7;
      top = Math.min(top, Math.sqrt(Math.max(0, 2 * (this.race ? 3 : 0.9) * room)));
      if (this.race && this.left() < 0) top = Math.min(top, 12);
      if (!this.race)
        for (const s of this.stops) {
          const d = (s.s - (this.head - (this.facing * this.total) / 2)) * this.dir;
          if (d > -1 && d < 260 && this.last !== s) {
            top = Math.min(top, Math.sqrt(1.7 * Math.max(0, d)) + 0.4);
            if (d < 1.5) {
              this.last = s;
              this.wait = 14;
            }
          }
        }
      this.v = top > this.v ? Math.min(top, this.v + (this.race ? 3.4 : 0.8) * dt) : Math.max(top, this.v - 2.6 * dt);
      this.head += this.dir * this.v * dt;
      if (room < 1.5) {
        this.v = 0;
        this.wait = 20;
        this.dir = -this.dir;
        this.last = null;
      }
    }
    // the engine is turned around while nobody is looking; until then the train backs up
    if (this.dir !== this.facing && !this.race) {
      const p = this.cars[0].p,
        q = this.cars[this.cars.length - 1].p;
      if (Math.min(Math.hypot(p.x - cam.x, p.z - cam.z), Math.hypot(q.x - cam.x, q.z - cam.z)) > 700) {
        this.head -= this.facing * this.total;
        this.facing = -this.facing;
      }
    }
    this.place();
    const L = this.cars[0].p,
      d = Math.hypot(L.x - cam.x, L.z - cam.z);
    if (fx && d < 1500) {
      const fxx = Math.sin(L.yaw),
        fzz = Math.cos(L.yaw);
      this.puff += dt * (this.v > 0.5 ? 5 + this.v * 0.5 : 1.6);
      while (this.puff > 1) {
        this.puff--;
        const g = 0.32 + Math.random() * 0.25,
          sp = this.v * this.dir * this.facing;
        fx.part.emit(
          KIND.smoke,
          L.x + fxx * 3.6,
          L.y + 4.8,
          L.z + fzz * 3.6,
          fxx * sp * 0.25 + (Math.random() - 0.5),
          3.2 + Math.random() * 1.6,
          fzz * sp * 0.25 + (Math.random() - 0.5),
          2.6 + Math.random() * 1.6,
          0.7,
          4.6,
          g,
          g,
          g * 1.03,
          0.5,
          0.75,
        );
      }
      if (this.steam > 0) {
        this.steam -= dt;
        for (const s of [1, -1])
          fx.part.emit(
            KIND.smoke,
            L.x + fxx * 4.4 + fzz * s * 1.3,
            L.y + 0.9,
            L.z + fzz * 4.4 - fxx * s * 1.3,
            fzz * s * 5,
            0.6,
            -fxx * s * 5,
            1.1,
            0.3,
            2.2,
            0.9,
            0.92,
            0.95,
            0.4,
            1.4,
          );
      }
      fx.flares.push(L.x + fxx * 5.35, L.y + 3.3, L.z + fzz * 5.35, 1, 0.86, 0.6, 1.5, 0.9, fxx, 0, fzz);
    }
    this.dist = d;
  }
  /** Seconds until the train reaches a point on the line, or 0 while it is on it; far away gives a big number. */
  eta(s) {
    const back = this.head - this.facing * this.total,
      a = Math.min(this.head, back),
      b = Math.max(this.head, back);
    if (s > a - 9 && s < b + 9) return 0;
    if (this.v < 0.3) return 999;
    const d = this.dir > 0 ? s - b : a - s;
    return d < 0 ? 999 : d / this.v;
  }
}

/** Gondola: two ropes over pylons, cabins going up on one side and down on the other. */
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
    const gold = new THREE.Color('#f0b53a'),
      cols = ['#b8402c', '#2f5a4f', '#5f87a0', '#f1e6cc'].map((c) => new THREE.Color(c));
    this.cabins = Array.from({ length: Math.floor((2 * L) / lift.gap) }, (_, i) => ({
      p: places.props.add('cabin', { dyn: true, tint: i ? cols[i % cols.length] : gold }),
      k: i,
    }));
    this.t = 0;
    this.speed = lift.speed;
    this.race = null;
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
  /** Sends the golden cabin off from the lower station. */
  express(speed) {
    this.t = 0;
    this.race = { speed };
  }
  release() {
    this.race = null;
  }
  /** Meters the golden cabin still has to go. */
  left() {
    return Math.max(0, this.L - this.t);
  }
  update(dt, cam) {
    this.speed = damp(this.speed, this.race ? this.race.speed : this.lift.speed, 1.5, dt);
    this.t += this.speed * dt;
    const { L, ax, az, ux, uz } = this;
    if (Math.hypot((ax + this.lift.to[0]) / 2 - cam.x, (az + this.lift.to[1]) / 2 - cam.z) > 2600 && !this.race) return;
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

/** A barrier across a road that swings up when the way is open. */
export class Gate {
  constructor(places, g, roads, G) {
    Object.assign(this, g);
    const [a, b] = g.road,
      n = roads.nodes.get(a),
      l = n.links.find((q) => !q.e.town && (q.end ? q.e.a : q.e.b) === b);
    if (!l) throw new Error(`gate ${g.id}: no road from ${a} to ${b}`);
    const e = l.e,
      d = g.s < 0 ? e.len + g.s : g.s,
      s = l.end ? e.len - d : d,
      p = roads.at(e, s, {});
    this.edge = e;
    this.at = s;
    this.x = p.x;
    this.z = p.z;
    this.y = p.y;
    this.tx = p.tx;
    this.tz = p.tz;
    this.open = false;
    this.k = 0;
    const yaw = Math.atan2(p.tx, p.tz) / D,
      half = e.half + 1.25,
      scale = half / 5.7;
    this.arms = [1, -1].map((sd) => {
      const x = p.x + p.tz * half * sd,
        z = p.z - p.tx * half * sd,
        y = Math.max(G.height(x, z, p.y), p.y - 0.4);
      places.put('closepost', x, z, yaw + (sd > 0 ? 180 : 0), 1, { y });
      // the arm's own x axis points back across the road
      return places.props.add('closearm', { x, y: y + 1.05, z, yaw: (yaw + (sd > 0 ? 180 : 0)) * D, s: scale, dyn: true });
    });
    this.solid = places.solids.box(p.x, p.z, half, 0.35, -(yaw * D), p.y - 1, p.y + 1.6, { gate: this });
  }
  set(open, now = false) {
    this.open = open;
    this.solid.off = open;
    this.edge.shut = !open;
    if (now) this.k = open ? 1 : 0;
    this.pose();
  }
  pose() {
    const a = this.k * this.k * (3 - 2 * this.k) * 1.42;
    for (const p of this.arms) p.roll = a;
  }
  update(dt, cam, fx, t) {
    const to = this.open ? 1 : 0;
    if (this.k !== to) {
      this.k = to > this.k ? Math.min(1, this.k + dt * 0.5) : Math.max(0, this.k - dt * 0.7);
      this.pose();
    }
    const d = Math.hypot(this.x - cam.x, this.z - cam.z);
    if (!this.open && d < 700 && fx)
      this.arms.forEach((p, i) => {
        if ((Math.floor(t * 1.7) + i) % 2) fx.flares.push(p.x, p.y + 1.75, p.z, 1, 0.5, 0.12, 1.1, 1);
      });
  }
}
