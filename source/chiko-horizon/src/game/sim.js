// Runs every simulated car at a fixed 120 Hz, resolves contacts, and hands smoothed poses to the renderer.
import { Vehicle, DT } from '../vehicle/physics.js';
import { SURFACES, SURF } from '../world/world.js';
import { boxBox, boxCircle } from '../world/colliders.js';
import { KIND } from '../render/fx.js';
import { clamp, sat, lerp } from '../core/math.js';

/** Plants a car can flatten, and how much speed each one costs. */
const CRUSH = {
  spinifex: 0.004,
  saltbush: 0.018,
  everlasting: 0,
  drygrass: 0,
  reed: 0.006,
  grasstree: 0.03,
  termite: 0.07,
  bale: 0.05,
};
const LEAF = {
  spinifex: [0.62, 0.58, 0.28],
  saltbush: [0.5, 0.56, 0.5],
  everlasting: [0.9, 0.62, 0.7],
  drygrass: [0.75, 0.62, 0.32],
  reed: [0.5, 0.46, 0.26],
  grasstree: [0.28, 0.38, 0.16],
  termite: [0.62, 0.26, 0.12],
  bale: [0.72, 0.56, 0.24],
};
/** What flies up when a car drives through a field. */
const PETALS = {
  cane: [0.35, 0.5, 0.14],
  wheat: [0.76, 0.55, 0.2],
  canola: [0.92, 0.78, 0.06],
  vine: [0.2, 0.32, 0.07],
  stubble: [0.76, 0.6, 0.3],
};
let ids = 1;

export class Sim {
  constructor({ ground, solids, plants, props, view, fx }) {
    Object.assign(this, { ground, solids, plants, props, view, fx });
    this.cars = [];
    this.acc = 0;
    this.alpha = 0;
    this.loose = [];
    this.wetness = 0;
    this.wind = [0, 0];
    this.on = {};
    this.box = [{}, {}];
    this.t = 0;
    this.others = [];
    /** Boxes that move by themselves and stop for nobody: the emu's feet and the road train. */
    this.movers = [];
  }
  /** spec comes from deriveSpec(). look = CarView description. Returns the car record used across the game. */
  add(spec, look, { x = 0, z = 0, yaw = 0, y = null, kind = 'rival', assists = {}, cg } = {}) {
    const veh = new Vehicle(spec, this.ground, assists);
    veh.place(x, z, yaw, y);
    const h = this.view.add(look);
    const c = {
      id: ids++,
      veh,
      view: h,
      kind,
      input: { steer: 0, throttle: 0, brake: 0, hand: 0 },
      driver: null,
      cg: cg ?? spec.cgH,
      ghost: 0,
      prev: null,
      list: [],
      trees: [],
      qx: 1e9,
      qz: 1e9,
      tx: 1e9,
      tz: 1e9,
      em: [0, 0, 0, 0],
      dirt: look.dirt || 0,
      spin: [0, 0, 0, 0],
      roll: 0,
      pitch: 0,
      rx: x,
      ry: 0,
      rz: z,
      scrapeT: 0,
      hitT: 0,
    };
    veh.onHit = (e) => this._hit(c, e);
    this._save(c);
    this.cars.push(c);
    this._pose(c, 1);
    return c;
  }
  remove(c) {
    this.view.remove(c.view);
    this.cars = this.cars.filter((o) => o !== c);
  }
  /** Swaps the spec after tuning without moving the car. */
  respec(c, spec, cg) {
    const v = c.veh;
    v.setSpec(spec);
    c.cg = cg ?? spec.cgH;
    const h = this.ground.height(v.x, v.z, v.y);
    if (v.y < h + spec.cgH) v.y = h + spec.cgH + 0.02;
    v.setMatrix();
    this._save(c);
  }
  place(c, x, z, yaw, y = null, ghost = 2.2) {
    c.veh.place(x, z, yaw, y);
    c.ghost = ghost;
    c.qx = c.tx = 1e9;
    this._save(c);
  }
  _save(c) {
    const v = c.veh;
    c.prev = c.prev || new Float64Array(7);
    c.prev[0] = v.x;
    c.prev[1] = v.y;
    c.prev[2] = v.z;
    c.prev[3] = v.q[0];
    c.prev[4] = v.q[1];
    c.prev[5] = v.q[2];
    c.prev[6] = v.q[3];
  }
  /** Outline of a car on the ground plane, for the contact tests. */
  outline(v, o) {
    const zc = v.mid ?? (v.spec.wheelbase ? (v.spec.wheelbase * (1 - 2 * v.spec.weightF)) / 2 : 0);
    const R = v.R,
      l = Math.hypot(R[2], R[8]) || 1,
      fx = R[2] / l,
      fz = R[8] / l;
    o.x = v.x + fx * zc;
    o.z = v.z + fz * zc;
    o.hx = v.hl;
    o.hz = v.hw;
    o.c = fx;
    o.s = fz;
    return o;
  }
  step(dt) {
    this.t += dt;
    this.acc = Math.min(this.acc + dt, 0.1);
    let n = 0;
    while (this.acc >= DT) {
      this.acc -= DT;
      n++;
      for (const c of this.cars) {
        this._save(c);
        const v = c.veh;
        v.wetness = this.wetness;
        v.wind[0] = this.wind[0];
        v.wind[1] = this.wind[1];
        if (c.ghost > 0) c.ghost -= DT;
        v.step(DT, c.input);
        c.input.gearUp = c.input.gearDown = false;
        this._solids(c);
      }
      this._pairs();
      if (this.traffic) this.traffic.contacts(this, DT);
    }
    this.alpha = this.acc / DT;
    for (const c of this.cars) {
      this._pose(c, this.alpha, dt);
      this._effects(c, dt);
      this._field(c, dt);
    }
    this._loose(dt);
    return n;
  }
  _solids(c) {
    const v = c.veh;
    if (Math.abs(v.x - c.qx) + Math.abs(v.z - c.qz) > 3) {
      c.qx = v.x;
      c.qz = v.z;
      c.list = this.solids.near(v.x, v.z, v.hl + 5).slice();
    }
    const A = this.outline(v, this.box[0]);
    for (const o of c.list) {
      if (o.off || v.y - 0.45 > o.y1 || v.y + 0.7 < o.y0) continue;
      const h = o.r ? boxCircle(A, o.x, o.z, o.r) : boxBox(A, o);
      if (!h) continue;
      if (o.knock) {
        this._knock(c, o, h);
        continue;
      }
      const p = Math.min(h.pen, 0.5);
      v.x += h.nx * p * 0.9;
      v.z += h.nz * p * 0.9;
      const dv = v.impulse(h.x, h.z, h.nx, h.nz, null, o.rail ? 0.08 : 0.16, o.rail ? 0.07 : 0.2);
      const tv = Math.abs(v.vx * -h.nz + v.vz * h.nx);
      if (tv > 4 && dv > 0.02) {
        c.scrapeT = 0.12;
        c.scrape = sat(tv / 25);
        c.sx = h.x;
        c.sz = h.z;
        c.snx = h.nx;
        c.snz = h.nz;
      }
      A.x = v.x + (A.x - v.x);
      this.outline(v, A);
    }
    for (const b of this.movers) {
      if (b.off || Math.abs(b.x - v.x) + Math.abs(b.z - v.z) > b.hx + 11 || v.y - 0.45 > b.y1 || v.y + 0.7 < b.y0) continue;
      const h = boxBox(A, b);
      if (!h) continue;
      // solved as if it stood still, then carried along with it
      const p = Math.min(h.pen, 0.6);
      v.x += h.nx * p;
      v.z += h.nz * p;
      v.vx -= b.vx;
      v.vz -= b.vz;
      v.impulse(h.x, h.z, h.nx, h.nz, null, 0.24, 0.16);
      v.vx += b.vx;
      v.vz += b.vz;
      this.outline(v, A);
    }
    if (!this.plants || c.kind === 'far') return;
    if (Math.abs(v.x - c.tx) + Math.abs(v.z - c.tz) > 4) {
      c.tx = v.x;
      c.tz = v.z;
      this.plants.around(v.x, v.z, v.hl + 7, c.trees);
    }
    for (const t of c.trees) {
      if (t.dead) continue;
      const dx = t.x - v.x,
        dz = t.z - v.z;
      if (dx * dx + dz * dz > 22) continue;
      if (v.y - 0.5 > t.y + 3 * t.s || v.y + 1 < t.y) continue;
      const r = t.r || 0.5 * t.s;
      const h = boxCircle(A, t.x, t.z, r);
      if (!h) continue;
      const k = CRUSH[t.id];
      if (k !== undefined) {
        t.dead = true;
        const sp = v.speed;
        v.vx *= 1 - k;
        v.vz *= 1 - k;
        if (sp > 2.5) {
          this._leaves(t, v);
          if ((t.id !== 'everlasting' && t.id !== 'drygrass') || sp > 9) this.plants.crush(t.c, t.i);
          this.on.crush && this.on.crush(c, t);
        }
        continue;
      }
      const p = Math.min(h.pen, 0.4);
      v.x += h.nx * p;
      v.z += h.nz * p;
      v.impulse(h.x, h.z, h.nx, h.nz, null, 0.12, 0.25);
      this.outline(v, A);
    }
  }
  _pairs() {
    const L = this.cars;
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          b = L[j];
        if (a.ghost > 0 || b.ghost > 0 || a.nocontact || b.nocontact || (a.remote && b.remote)) continue;
        this.pair(a.veh, b.veh);
      }
  }
  /** Contact between two cars (or a car and a traffic body). Returns the speed change of the first. */
  pair(p, q) {
    const dx = p.x - q.x,
      dz = p.z - q.z,
      r = p.hl + q.hl + 0.5;
    if (dx * dx + dz * dz > r * r || Math.abs(p.y - q.y) > 1.9) return 0;
    const A = this.outline(p, this.box[0]),
      B = this.outline(q, this.box[1]);
    const h = boxBox(A, B);
    if (!h) return 0;
    const ma = p.spec.mass,
      mb = q.spec.mass,
      k = Math.min(h.pen, 0.4) * 0.85;
    const wa = mb / (ma + mb);
    p.x += h.nx * k * wa;
    p.z += h.nz * k * wa;
    q.x -= h.nx * k * (1 - wa);
    q.z -= h.nz * k * (1 - wa);
    return p.impulse(h.x, h.z, h.nx, h.nz, q, 0.16, 0.12);
  }
  _knock(c, o, h) {
    const v = c.veh,
      sp = v.speed;
    o.off = true;
    this.solids.remove(o);
    const p = o.prop;
    const k = o.knock / v.spec.mass;
    v.vx *= 1 - k * 0.8;
    v.vz *= 1 - k * 0.8;
    const m = 1 / (1 + o.knock * 0.012);
    p.dyn = true;
    this.props.moving.add(p);
    this.loose.push({
      o,
      p,
      home: [p.x, p.y, p.z, p.yaw, p.pitch, p.roll],
      vx: v.vx * 1.05 * m - h.nx * 1.5,
      vz: v.vz * 1.05 * m - h.nz * 1.5,
      vy: 1.5 + sp * 0.16 * m,
      wx: (Math.random() - 0.5) * sp * 0.6 + sp * 0.22,
      wy: (Math.random() - 0.5) * sp * 0.4,
      wz: (Math.random() - 0.5) * sp * 0.4,
      t: 0,
    });
    this.on.knock && this.on.knock(c, o);
  }
  _loose(dt) {
    const cam = this.cam;
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const l = this.loose[i],
        p = l.p;
      l.t += dt;
      if (!l.rest) {
        l.vy -= 13 * dt;
        p.x += l.vx * dt;
        p.y += l.vy * dt;
        p.z += l.vz * dt;
        p.pitch += l.wx * dt;
        p.yaw += l.wy * dt;
        p.roll += l.wz * dt;
        const g = this.ground.height(p.x, p.z, p.y + 0.5) + 0.12;
        if (p.y < g) {
          p.y = g;
          if (l.vy < -1.2) {
            l.vy *= -0.34;
            l.wx *= 0.6;
            l.wz *= 0.6;
          } else l.vy = 0;
          const f = Math.exp(-dt * 3.4);
          l.vx *= f;
          l.vz *= f;
          l.wx *= f;
          l.wy *= f;
          l.wz *= f;
          if (Math.hypot(l.vx, l.vz) < 0.25) {
            l.rest = true;
          }
        }
      }
      if (
        l.t > 14 &&
        cam &&
        Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 120 &&
        Math.hypot(l.home[0] - cam.position.x, l.home[2] - cam.position.z) > 120
      ) {
        [p.x, p.y, p.z, p.yaw, p.pitch, p.roll] = l.home;
        p.dyn = false;
        this.props.moving.delete(p);
        this.props.touch();
        l.o.off = false;
        const o = l.o;
        this.solids._add(o, Math.hypot(o.hx, o.hz));
        this.loose.splice(i, 1);
      }
    }
  }
  /** Driving through a crop: petals and stalks in the air, and a little drag. */
  _field(c, dt) {
    const F = this.ground.fields,
      v = c.veh;
    if (!F || c.kind === 'far') return;
    c.fieldT = (c.fieldT || 0) - dt;
    if (c.fieldT <= 0) {
      c.fieldT = 0.12;
      const crop = v.air ? null : F.crop(v.x, v.z);
      c.crop = crop && PETALS[crop.id] && Math.abs(v.y - this.ground.height(v.x, v.z, v.y)) < 1.6 ? crop.id : null;
    }
    if (!c.crop) return;
    const k = Math.exp(-dt * (c.crop === 'vine' || c.crop === 'cane' ? 0.3 : c.crop === 'stubble' ? 0.03 : 0.12));
    v.vx *= k;
    v.vz *= k;
    const P = this.fx?.part,
      [r, g, b] = PETALS[c.crop];
    if (!P || v.speed < 5) return;
    c.petals = (c.petals || 0) + dt * Math.min(70, v.speed * 1.7) * (c === this.cars[0] ? 1 : 0.45);
    for (; c.petals > 1; c.petals--) {
      const p = v.world((Math.random() - 0.5) * v.hw * 2, 0, v.hl * (0.2 + Math.random() * 0.8)),
        l = 0.65 + Math.random() * 0.7;
      P.emit(
        KIND.leaf,
        p[0],
        p[1] - 0.1,
        p[2],
        v.vx * 0.35 + (Math.random() - 0.5) * 5,
        1.6 + Math.random() * 3.4,
        v.vz * 0.35 + (Math.random() - 0.5) * 5,
        0.8 + Math.random() * 0.9,
        0.085,
        0.06,
        r * l,
        g * l,
        b * l,
        1,
        1.4,
      );
    }
  }
  _leaves(t, v) {
    const P = this.fx?.part;
    if (!P) return;
    const [r, g, b] = LEAF[t.id];
    const n = Math.min(16, 5 + v.speed * 0.35);
    for (let i = 0; i < n; i++)
      P.emit(
        KIND.leaf,
        t.x + (Math.random() - 0.5) * t.s,
        t.y + 0.3 + Math.random() * 0.9 * t.s,
        t.z + (Math.random() - 0.5) * t.s,
        v.vx * 0.45 + (Math.random() - 0.5) * 4,
        2 + Math.random() * 3,
        v.vz * 0.45 + (Math.random() - 0.5) * 4,
        1 + Math.random(),
        0.1,
        0.07,
        r * (0.7 + Math.random() * 0.6),
        g * (0.7 + Math.random() * 0.6),
        b,
        1,
        1.4,
      );
  }
  _hit(c, e) {
    c.hitT = 0.3;
    if (e.dv > 1.2 && this.fx) {
      const v = c.veh,
        P = this.fx.part;
      const p = v.world(clamp(e.lx, -v.hw, v.hw), -0.05, clamp(e.lz, -v.hl, v.hl));
      const n = Math.min(22, e.dv * 2.6);
      for (let i = 0; i < n; i++)
        P.emit(
          KIND.spark,
          p[0],
          p[1],
          p[2],
          v.vx * 0.5 + (Math.random() - 0.5) * 9,
          1 + Math.random() * 5,
          v.vz * 0.5 + (Math.random() - 0.5) * 9,
          0.25 + Math.random() * 0.45,
          0.025,
          0.01,
          1,
          0.62,
          0.22,
          1,
          0.6,
        );
      if (e.dv > 4)
        for (let i = 0; i < 5; i++)
          P.emit(
            KIND.clod,
            p[0],
            p[1],
            p[2],
            v.vx * 0.4 + (Math.random() - 0.5) * 7,
            2 + Math.random() * 4,
            v.vz * 0.4 + (Math.random() - 0.5) * 7,
            1.1,
            0.07,
            0.06,
            0.1,
            0.1,
            0.1,
            1,
            0.3,
          );
    }
    this.on.hit && this.on.hit(c, e);
  }
  _pose(c, a, dt = 0) {
    const v = c.veh,
      h = c.view,
      p = c.prev;
    const x = lerp(p[0], v.x, a),
      y = lerp(p[1], v.y, a),
      z = lerp(p[2], v.z, a);
    const s = p[3] * v.q[0] + p[4] * v.q[1] + p[5] * v.q[2] + p[6] * v.q[3] < 0 ? -1 : 1;
    let q0 = lerp(p[3], v.q[0] * s, a),
      q1 = lerp(p[4], v.q[1] * s, a),
      q2 = lerp(p[5], v.q[2] * s, a),
      q3 = lerp(p[6], v.q[3] * s, a);
    const l = 1 / Math.hypot(q0, q1, q2, q3);
    q0 *= l;
    q1 *= l;
    q2 *= l;
    q3 *= l;
    const R = h.R;
    R[0] = 1 - 2 * (q1 * q1 + q2 * q2);
    R[1] = 2 * (q0 * q1 - q2 * q3);
    R[2] = 2 * (q0 * q2 + q1 * q3);
    R[3] = 2 * (q0 * q1 + q2 * q3);
    R[4] = 1 - 2 * (q0 * q0 + q2 * q2);
    R[5] = 2 * (q1 * q2 - q0 * q3);
    R[6] = 2 * (q0 * q2 - q1 * q3);
    R[7] = 2 * (q1 * q2 + q0 * q3);
    R[8] = 1 - 2 * (q0 * q0 + q1 * q1);
    h.x = c.rx = x;
    h.y = c.ry = y;
    h.z = c.rz = z;
    h.cg = c.cg;
    h.zo = (v.spec.wheelbase * (1 - 2 * v.spec.weightF)) / 2;
    const k = 1 - Math.exp(-dt * 9),
      soft = clamp(1.55 - v.spec.freqF * 0.42, 0.45, 1.1);
    c.roll += (clamp(v.accelLat * 0.0052 * soft, -0.085, 0.085) - c.roll) * k;
    c.pitch += (clamp(-v.accelLong * 0.0034 * soft, -0.05, 0.05) - c.pitch) * k;
    h.roll = v.contacts > 1 ? c.roll : 0;
    h.pitch = v.contacts > 1 ? c.pitch : 0;
    const small = h.M.meta.wheel.rF ? v.spec.radius - h.M.meta.wheel.rF : 0; // front wheels that are smaller than the ones that drive
    for (let i = 0; i < 4; i++) {
      const w = v.wheels[i],
        o = h.wheels[i];
      o.y = w.mountY - (w.rest - w.x) - (i < 2 ? small : 0);
      o.steer = w.steer;
      o.pz = w.pz - h.zo;
      c.spin[i] += clamp(w.omega, -34, 34) * dt;
      o.ang = c.spin[i];
    }
    h.steerVis = v.steerIn * 0.45 + v.wheels[0].steer * 0.5;
    h.dirt = c.dirt;
    const d = v.damage;
    h.dents[0] = d.front;
    h.dents[1] = d.rear;
    h.dents[2] = d.left;
    h.dents[3] = d.right;
    h.brake = (v.brake_ ?? 0) || (c.input.brake > 0.05 && v.gear > 0) || c.input.hand > 0.3 ? 1 : 0;
    h.reverse = v.gear === -1 ? 1 : 0;
  }
  _effects(c, dt) {
    const fx = this.fx,
      v = c.veh,
      h = c.view;
    if (!fx || dt <= 0) return;
    const near = h.dist < 160;
    const S0 = SURFACES[v.wheels[2].surf];
    const g = v.wheels[2].on ? this.ground.sample(v.x, v.z, v.y) : null;
    if (g && h.dist < 260) {
      const f = v.R;
      const mx = v.x + f[2] * h.zo,
        mz = v.z + f[8] * h.zo;
      fx.blobs.push(
        mx,
        g.h + (v.wheels[0].gy - g.h) * 0,
        mz,
        f[2],
        f[8],
        v.hw * 0.96,
        v.hl * 0.97,
        g.nx,
        g.ny,
        g.nz,
        0.62 * sat(1.6 - v.air * 4),
      );
    }
    const wet = this.wetness,
      rain = this.rain || 0;
    if (S0.loose && !S0.winter && v.speed > 4) c.dirt = sat(c.dirt + dt * 0.0045 * sat(v.speed / 20) * (1 + wet));
    if (rain > 0.3 || v.inWater > 0.2) c.dirt = Math.max(0, c.dirt - dt * (v.inWater > 0.2 ? 0.25 : 0.012));
    if (!near) return;
    const P = fx.part,
      hero = c.kind === 'player' ? 1 : 0.55;
    for (let i = 0; i < 4; i++) {
      const w = v.wheels[i];
      const S = SURFACES[w.surf];
      const key = c.id * 4 + i;
      if (!w.on) {
        fx.skids.track(key, 0, 0, 0, 0, 0, 0, 0);
        continue;
      }
      const sp = v.speed;
      const sn = S.winter ? 1 : w.snow || 0;
      const mk =
        w.surf === SURF.ice
          ? w.skid * 0.3
          : S.loose || sn > 0.35
            ? sp > 2 && (w.surf !== SURF.grass || sn > 0.35)
              ? 0.28 + w.skid * 0.5
              : w.skid * 0.4
            : Math.max(0, w.skid - 0.22) * 1.25;
      const rx = v.R[2],
        rz = v.R[8],
        l = Math.hypot(v.vx, v.vz) || 1;
      fx.skids.track(
        key,
        w.gx,
        w.gy,
        w.gz,
        sp > 1 ? v.vx / l : rx,
        sp > 1 ? v.vz / l : rz,
        0.2 + v.spec.radius * 0.08,
        mk * (w.water > 0.03 ? 0 : 1),
        sn > 0.35 ? 2 : S.loose ? 1 : 0,
      );
      let rate = 0;
      const powder = sn > 0.3 && !S.winter;
      if (powder && sp > 5) rate = (sn * sat(sp / 28) * 13 + w.skid * 20 * sn) * hero * (i > 1 ? 1 : 0.35);
      else if (S.dust > 0.2 && sp > 4 && (wet < 0.45 || S.winter))
        rate = (S.dust * sat(sp / 26) * 15 + w.skid * 22 * S.dust) * hero * (i > 1 ? 1 : 0.35);
      else if (!S.loose && w.skid > 0.3 && wet < 0.5) rate = (w.skid - 0.2) * 34 * hero * (0.4 + sat(sp / 12));
      if (rate > 0) {
        c.em[i] += rate * dt;
        while (c.em[i] > 1) {
          c.em[i] -= 1;
          const j = () => Math.random() - 0.5;
          if (S.dust > 0.2 || powder) {
            const k = 0.75 + Math.random() * 0.4,
              C = powder ? SURFACES[SURF.snow].color : S.color;
            P.emit(
              KIND.smoke,
              w.gx + j() * 0.3,
              w.gy + 0.12,
              w.gz + j() * 0.3,
              v.vx * 0.22 + j() * 1.6,
              0.5 + Math.random() * 0.9,
              v.vz * 0.22 + j() * 1.6,
              1 + Math.random() * 1.3,
              0.28,
              1.7 + sp * 0.03,
              C[0] * k,
              C[1] * k,
              C[2] * k,
              0.4,
              1.1,
            );
          } else
            P.emit(
              KIND.smoke,
              w.gx + j() * 0.2,
              w.gy + 0.1,
              w.gz + j() * 0.2,
              v.vx * 0.3 + j() * 1.2,
              0.5 + Math.random() * 0.8,
              v.vz * 0.3 + j() * 1.2,
              0.9 + Math.random() * 1.1,
              0.22,
              1.5,
              0.72,
              0.72,
              0.74,
              0.34,
              1.3,
            );
        }
      }
      if (S.loose && w.skid > 0.45 && Math.random() < dt * 26 * hero)
        P.emit(
          KIND.clod,
          w.gx,
          w.gy + 0.08,
          w.gz,
          -v.vx * 0.1 + (Math.random() - 0.5) * 4,
          2 + Math.random() * 3,
          -v.vz * 0.1 + (Math.random() - 0.5) * 4,
          0.8,
          0.045,
          0.04,
          S.color[0] * 0.45,
          S.color[1] * 0.45,
          S.color[2] * 0.45,
          1,
          0.4,
        );
      const wtr = w.water > 0.04;
      if ((wtr && sp > 2) || (wet > 0.35 && !S.loose && sp > 11 && i > 1)) {
        const r = (wtr ? 60 * sat(sp / 14) : 22 * sat((sp - 8) / 25)) * hero;
        c.em[i] += r * dt;
        while (c.em[i] > 1) {
          c.em[i] -= 1;
          const j = () => Math.random() - 0.5;
          if (wtr)
            P.emit(
              KIND.spray,
              w.gx,
              w.gy + w.water,
              w.gz,
              v.vx * 0.35 + j() * 5,
              2 + Math.random() * (2 + sp * 0.18),
              v.vz * 0.35 + j() * 5,
              0.5 + Math.random() * 0.4,
              0.05,
              0.12,
              0.75,
              0.82,
              0.86,
              0.6,
              0.6,
            );
          else
            P.emit(
              KIND.smoke,
              w.gx + j() * 0.3,
              w.gy + 0.15,
              w.gz + j() * 0.3,
              v.vx * 0.5 + j() * 1.5,
              0.8 + Math.random(),
              v.vz * 0.5 + j() * 1.5,
              0.7 + Math.random() * 0.5,
              0.25,
              1.7,
              0.62,
              0.66,
              0.7,
              0.16,
              1.4,
            );
        }
      }
    }
    if (c.scrapeT > 0) {
      c.scrapeT -= dt;
      const n = c.scrape * 60 * dt * hero;
      for (let i = 0; i < n + (Math.random() < n % 1 ? 1 : 0); i++)
        P.emit(
          KIND.spark,
          c.sx + c.snx * 0.05,
          v.y - 0.1 + Math.random() * 0.3,
          c.sz + c.snz * 0.05,
          v.vx * 0.7 + c.snx * 3 * Math.random(),
          Math.random() * 3,
          v.vz * 0.7 + c.snz * 3 * Math.random(),
          0.2 + Math.random() * 0.4,
          0.02,
          0.01,
          1,
          0.6,
          0.2,
          1,
          0.5,
        );
    }
    if (v.scrape > 0.15 && Math.random() < dt * 40)
      P.emit(
        KIND.spark,
        v.x,
        v.y - 0.3,
        v.z,
        v.vx * 0.6,
        1 + Math.random() * 2,
        v.vz * 0.6,
        0.4,
        0.02,
        0.01,
        1,
        0.6,
        0.2,
        1,
        0.5,
      );
    if (v.damage.engine > 0.55 && Math.random() < dt * 14 * v.damage.engine) {
      const p = v.world(0, 0.3, v.hl * 0.7);
      P.emit(KIND.smoke, p[0], p[1], p[2], v.vx * 0.4, 1.2, v.vz * 0.4, 1.6, 0.2, 1.3, 0.25, 0.25, 0.26, 0.4, 1);
    }
    if (
      v.shifted &&
      v.rpm > v.spec.redline * 0.72 &&
      v.shifted > 0 &&
      (v.spec.curve === 'turbo' || v.spec.curve === 'muscle' || v.spec.tireStage > 1)
    ) {
      for (const s of [0.42, -0.42]) {
        const p = v.world(s * v.hw, -v.spec.cgH + 0.3, -v.hl - 0.05);
        for (let i = 0; i < 3; i++)
          P.emit(
            KIND.flame,
            p[0],
            p[1],
            p[2],
            v.vx - v.R[2] * 3,
            v.vy,
            v.vz - v.R[8] * 3,
            0.09 + Math.random() * 0.07,
            0.13,
            0.05,
            1,
            0.45,
            0.12,
            0.8,
            1,
          );
      }
      this.on.pop && this.on.pop(c);
    }
    v.shiftedSeen = v.shifted;
    v.shifted = 0;
  }
}
