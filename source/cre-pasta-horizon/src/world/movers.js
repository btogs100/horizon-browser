// The things on the map that move by themselves: the cable car over the border, a speedboat in the bay, and a cheese with plans of its own.
import * as THREE from 'three';
import { enhance } from '../render/shared.js';
import { KIND } from '../render/fx.js';
import { clamp, lerp, splineXZ, wrapPi } from '../core/math.js';

const D = Math.PI / 180;
/** How fast a machine gets up to speed, m/s2. */
const PULL = 3.4;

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

/**
 * Something you can race: a boat (`water`: a list of [x, z]) or a wheel that rolls along a road (`route`: node ids, `lane`: meters to the
 * right of the middle). Between races the boat commutes between its two ends, and the wheel waits on its stand.
 */
export class Machine {
  constructor(places, def, G, roads) {
    Object.assign(this, { id: def.id, name: def.name, def, places, G });
    let pts;
    if (def.water) pts = splineXZ(def.water, 9).map(([x, z]) => [x, 0, z]);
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
    this.p = places.props.add(def.prop, { dyn: true });
    this.s = 0;
    this.v = 0;
    this.dir = 1;
    this.wait = 20;
    this.roll = 0;
    this.race = null;
    this.t = 0;
    this.at = {};
    this.box = { x: 0, z: 0, hx: def.size[0], hz: def.size[1], c: 1, s: 0, y0: 0, y1: 0, vx: 0, vz: 0, off: true };
    if (def.stand) {
      const [x, z, yaw] = def.stand;
      this.home = { x, z, y: G.height(x, z), yaw: yaw * D };
      places.put('cheesestand', x, z, yaw, 1);
    }
    this.place(0);
  }
  /** At the start line, ready to go. */
  ready() {
    this.s = 0;
    this.v = 0;
    this.dir = 1;
    this.race = { speed: 0 };
    this.place(0);
  }
  /** Off it goes, so that it needs about `time` seconds for the whole way. */
  express(time) {
    let v = this.L / time;
    for (let i = 0; i < 8; i++) v = this.L / Math.max(10, time - v / (2 * PULL));
    this.race = { speed: v };
  }
  release() {
    this.race = null;
    this.wait = 14;
    if (this.home) this.s = this.v = 0;
  }
  /** Meters it still has to go. */
  left() {
    return Math.max(0, this.L - this.s);
  }
  place(dt) {
    const { p, def, at } = this,
      a = this.track.at(this.s, at);
    if (this.home && !this.race) {
      p.x = this.home.x;
      p.y = this.home.y + 3.5;
      p.z = this.home.z;
      p.yaw = this.home.yaw;
      p.pitch = 0;
      this.box.off = true;
    } else {
      const yaw = Math.atan2(a.tx * this.dir, a.tz * this.dir);
      p.x = a.x;
      p.z = a.z;
      // boats need a moment to come about
      p.yaw = def.water && dt ? p.yaw + wrapPi(yaw - p.yaw) * (1 - Math.exp(-dt * (0.5 + this.v * 0.14))) : yaw;
      if (def.water) {
        const k = clamp(this.v / 24, 0, 1);
        p.y = 0.12 + Math.sin(this.t * 1.7) * 0.07 + k * 0.42 + Math.abs(Math.sin(this.t * 5.1)) * k * 0.22;
        p.pitch = -k * 0.09 + Math.sin(this.t * 5.1) * k * 0.035;
        p.roll = Math.sin(this.t * 1.1) * 0.04;
      } else {
        this.roll += (this.v * dt) / 3.3;
        p.y = a.y + 3.34;
        p.pitch = this.roll % (Math.PI * 2);
        p.roll = 0;
      }
      const o = this.box;
      o.off = !this.race || this.race.speed <= 0;
      o.x = p.x;
      o.z = p.z;
      o.c = a.tx;
      o.s = a.tz;
      o.y0 = p.y - 3.4;
      o.y1 = p.y + 3;
      o.vx = a.tx * this.v * this.dir;
      o.vz = a.tz * this.v * this.dir;
    }
  }
  update(dt, cam, fx) {
    if (dt <= 0) return;
    this.t += dt;
    const { def, p } = this;
    let to = 0;
    if (this.race) to = this.left() > 1 ? this.race.speed : 0;
    else if (def.water) {
      if (this.wait > 0) this.wait -= dt;
      else {
        const room = this.dir > 0 ? this.L - this.s : this.s;
        to = Math.min(def.cruise, Math.sqrt(2 * 0.7 * Math.max(0, room)) + 0.3);
        if (room < 0.8) {
          this.dir = -this.dir;
          this.wait = 18;
        }
      }
    }
    this.v = to > this.v ? Math.min(to, this.v + PULL * dt) : Math.max(to, this.v - 5 * dt);
    this.s = clamp(this.s + this.v * dt * this.dir, 0, this.L);
    this.place(dt);
    const d = Math.hypot(p.x - cam.x, p.z - cam.z);
    this.dist = d;
    if (!fx || d > 900 || this.v < 2) return;
    const sx = Math.sin(p.yaw),
      sz = Math.cos(p.yaw);
    this.puff = (this.puff || 0) + dt * Math.min(46, this.v * 1.6);
    while (this.puff > 1) {
      this.puff--;
      const q = Math.random() < 0.5 ? 1 : -1;
      if (def.water)
        // spray from the bow and a white wake
        fx.part.emit(
          KIND.smoke,
          p.x + sx * (Math.random() * 5 - 4.6) + sz * q * 1.1,
          0.15,
          p.z + sz * (Math.random() * 5 - 4.6) - sx * q * 1.1,
          sz * q * (1.4 + this.v * 0.08) + sx * this.v * 0.12,
          0.7 + this.v * 0.075 * Math.random(),
          -sx * q * (1.4 + this.v * 0.08) + sz * this.v * 0.12,
          0.8 + Math.random() * 0.8,
          0.3,
          1.7,
          0.95,
          0.98,
          1,
          0.5,
          0.9,
        );
      else
        // crumbs and dust
        fx.part.emit(
          KIND.smoke,
          p.x - sx * 2 + sz * q,
          p.y - 3.1,
          p.z - sz * 2 - sx * q,
          -sx * 2 + sz * q * 1.5,
          1 + Math.random() * 1.4,
          -sz * 2 - sx * q * 1.5,
          0.9 + Math.random() * 0.7,
          0.35,
          2,
          0.9,
          0.78,
          0.5,
          0.36,
          0.8,
        );
    }
  }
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
