// Everyday traffic: cars that follow lanes, queue politely, pull out around whoever is parked in the road, take turns at junctions,
// and spin away when something hits them. Some of them tow a caravan, and some are fifty meters long.
import { clamp, sat, lerp, wrapPi, damp, rng } from '../core/math.js';
import { boxBox } from '../world/colliders.js';
import { Vehicle } from '../vehicle/physics.js';

const SPEED = { highway: 25, road: 17, street: 9.5, cobble: 8.5 };
/** The slim body used for traffic. It speaks the same language as Vehicle, so contacts work the same way. */
class Body {
  constructor(mass, hw, hl) {
    this.spec = { mass, wheelbase: 0, weightF: 0.5 };
    this.mid = 0;
    this.hw = hw;
    this.hl = hl;
    this.Iy = (mass * (hw * hw + hl * hl) * 4) / 12;
    this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    this.x = this.y = this.z = this.vx = this.vy = this.vz = this.wy = 0;
    this.yaw = 0;
    this.hurt = 0;
    this.dents = [0, 0, 0, 0];
    /** Not a racing car: drivers go around it instead of following it. */
    this.everyday = true;
  }
  get speed() {
    return Math.hypot(this.vx, this.vz);
  }
  get fwd() {
    return this.vx * this.R[2] + this.vz * this.R[8];
  }
  _hurt(dv, lx, lz) {
    this.hurt = Math.max(this.hurt, dv);
    const k = Math.max(0, dv - 2) * 0.05,
      D = this.dents;
    if (lz > this.hl * 0.45) D[0] = sat(D[0] + k);
    if (lz < -this.hl * 0.45) D[1] = sat(D[1] + k);
    if (lx > this.hw * 0.4) D[2] = sat(D[2] + k);
    if (lx < -this.hw * 0.4) D[3] = sat(D[3] + k);
  }
}
Body.prototype.impulse = Vehicle.prototype.impulse;
/** How far a car reaches along a direction and across it, whichever way it points. */
const reach = (o, fx, fz) => {
  const l = Math.min(1, Math.abs(o.R[2] * fx + o.R[8] * fz) / (Math.hypot(o.R[2], o.R[8]) || 1)),
    q = Math.sqrt(1 - l * l);
  return [o.hl * l + o.hw * q, o.hw * l + o.hl * q];
};
const body = (o) => o.veh || o.b;

export class Traffic {
  constructor({ roads, ground, view, assets, roster, parked = [], count, fx }) {
    Object.assign(this, { roads, ground, view, assets, fx });
    this.max = count;
    this.density = 1;
    this.cars = [];
    /** Everything that hangs on a hook behind a car. */
    this.towed = [];
    /** 1 where people drive on the right, -1 where they drive on the left. */
    this.hand = 1;
    this.R = rng(Date.now() & 0xffff);
    this.t = 0;
    this.on = {};
    this.enabled = true;
    this.roster = roster;
    this.parkedSpots = parked;
    this.parked = new Map();
    this.block = null;
    this.tick = 0;
    this.edges = roads.edges.filter((e) => SPEED[e.cls] && e.len > 30);
  }
  /** A car that suits the place: `in` lists the parts of the island where it is common; everywhere else it is a rare sight. */
  _pick(x, z) {
    const here = this.parts?.at(x, z);
    return this.R.weighted(this.roster, (i) => (i.in && here && !i.in.includes(here) ? i.w * 0.1 : i.w));
  }
  /** The bodies of everything that drives or is towed. */
  bodies() {
    return [...this.cars.map((c) => c.b), ...this.towed.map((t) => t.b)];
  }
  _look(r) {
    return {
      model: r.model,
      paint: this.R.pick(r.paints),
      finish: 'gloss',
      wrap: -1,
      dirt: this.R.range(0, 0.35),
      driver: true,
      suit: this.R.pick(['#3f7cac', '#7a4e7e', '#8fb339', '#c98a5a', '#5a4334']),
      ...r.look,
    };
  }
  _make(r, x, y, z, yaw) {
    const M = this.assets.models.get(r.model),
      B = M.bounds,
      W = M.meta.wheel;
    const b = new Body(r.mass, Math.max(B[0], W ? W.x + W.w / 2 : 0), (B[2] + B[3]) / 2);
    b.x = x;
    b.y = y + 0.55;
    b.z = z;
    b.yaw = yaw;
    const h = this.view.add(this._look(r));
    h.cg = 0.55;
    const c = {
      b,
      h,
      r,
      M,
      wr: M.meta.wheel.r,
      spin: 0,
      phase: this.R() * 9,
      state: 'lane',
      e: null,
      dir: 1,
      s: 0,
      v: 0,
      turn: null,
      next: null,
      hold: 0,
      off: 0,
      pass: null,
      ignore: null,
      i: 0,
      blink: 0,
      up: [0, 1, 0],
      stuck: 0,
      honk: 0,
      k: this.R.range(0.86, 1.12) * (r.slow || 1),
    };
    return c;
  }
  /** Hangs trailers on the hook. r.tow: [model, meters from the middle of the one in front to its hook, meters from the hook to the middle of this one]. */
  _hitch(c) {
    let lead = c.b;
    for (const [model, hook, pin] of c.r.tow || []) {
      const id = Array.isArray(model) ? this.R.pick(model) : model,
        t = this._make({ model: id, mass: 9000, paints: c.r.loads || [c.h.paint] }, lead.x, lead.y - 0.55, lead.z, lead.yaw);
      Object.assign(t, { lead: c, by: lead, hook, pin, state: 'towed' });
      t.h.driver = false;
      const s = Math.sin(lead.yaw),
        k = Math.cos(lead.yaw);
      t.b.x = lead.x - s * (hook + pin);
      t.b.z = lead.z - k * (hook + pin);
      this.towed.push(t);
      (c.train ||= []).push(t);
      lead = t.b;
    }
  }
  /** Trailers go where their hooks are pulled, a little inside of every bend. */
  _haul(c, dt) {
    for (const t of c.train || []) {
      const a = t.by,
        b = t.b,
        hx = a.x - a.R[2] * t.hook,
        hz = a.z - a.R[8] * t.hook,
        dx = hx - b.x,
        dz = hz - b.z,
        l = Math.hypot(dx, dz) || 1,
        x = hx - (dx / l) * t.pin,
        z = hz - (dz / l) * t.pin;
      b.vx = dt > 0 ? clamp((x - b.x) / dt, -45, 45) : 0;
      b.vz = dt > 0 ? clamp((z - b.z) / dt, -45, 45) : 0;
      b.x = x;
      b.z = z;
      b.yaw = Math.atan2(dx, dz);
      t.v = c.v;
      t.h.brake = c.h.brake;
      t.blink = c.blink;
      this._sit(t, Math.max(dt, 1e-3), a.y - 0.55);
      this._show(t, dt);
    }
  }
  spawn(cam, far = false) {
    const p = cam.position;
    for (let k = 0; k < 14; k++) {
      const e = this.R.pick(this.edges);
      if (e.shut) continue;
      const s = this.R.range(e.trimA + 6, e.len - e.trimB - 6);
      if (s < 0) continue;
      const a = this.roads.at(e, s, {});
      const d = Math.hypot(a.x - p.x, a.z - p.z);
      if (d > 520 || d < (far ? 40 : 170)) continue;
      if (this.block && this.block(a.x, a.z)) continue;
      const dir = this.R() < 0.5 ? 1 : -1;
      const lane = this._lane(e);
      const x = a.x - a.tz * lane * dir,
        z = a.z + a.tx * lane * dir;
      if (this.bodies().some((b) => Math.hypot(b.x - x, b.z - z) < 13 + b.hl)) continue;
      if (!far && d < 330) {
        const dx = a.x - p.x,
          dz = a.z - p.z,
          f = cam.matrixWorld.elements;
        if ((dx * -f[8] + dz * -f[10]) / d > 0.35) continue;
      }
      const kind = this._pick(x, z);
      // long things need a long road
      if (kind.tow && (e.cls === 'street' || e.cls === 'cobble' || (dir > 0 ? s : e.len - s) < 60)) continue;
      const c = this._make(kind, x, a.y, z, Math.atan2(a.tx * dir, a.tz * dir));
      c.e = e;
      c.dir = dir;
      c.s = s;
      c.v = SPEED[e.cls] * 0.8;
      this._choose(c);
      this._basis(c.b, 0, 0);
      this._hitch(c);
      this.cars.push(c);
      return c;
    }
    return null;
  }
  /** Distance of the lane from the middle of the road, to the right of the way one is going (so it is negative where people keep left). */
  _lane(e) {
    return this.hand * e.half * (e.cls === 'highway' ? 0.55 : 0.48);
  }
  drop(c) {
    for (const t of c.train || []) {
      this.view.remove(t.h);
      this.towed.splice(this.towed.indexOf(t), 1);
    }
    this.view.remove(c.h);
    const i = this.cars.indexOf(c);
    if (i >= 0) this.cars.splice(i, 1);
  }
  clear(x, z, r) {
    for (const c of [...this.cars]) if (x === undefined || Math.hypot(c.b.x - x, c.b.z - z) < r) this.drop(c);
  }
  /** Picks the road after this one and shapes the curve through the junction. */
  _choose(c) {
    const e = c.e,
      n = this.roads.nodes.get(c.dir > 0 ? e.b : e.a);
    const opt = n.links.filter((l) => l.e !== e && SPEED[l.e.cls] && !l.e.shut);
    if (!opt.length) {
      c.next = null;
      return;
    }
    const pick = this.R.weighted(opt, (l) => (l.e.name && l.e.name === e.name ? 3 : 1));
    c.next = { e: pick.e, dir: pick.end ? -1 : 1 };
    const [p0, t0] = this._end(c.e, c.dir, 1),
      [p1, t1] = this._end(pick.e, c.next.dir, 0);
    const d = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) * 0.42;
    c.curve = [p0, [p0[0] + t0[0] * d, p0[1], p0[2] + t0[1] * d], [p1[0] - t1[0] * d, p1[1], p1[2] - t1[1] * d], p1];
    c.curveLen = Math.max(4, d * 2.6);
    c.bend = wrapPi(Math.atan2(t1[0], t1[1]) - Math.atan2(t0[0], t0[1]));
  }
  _end(e, dir, last) {
    const L = this._lane(e);
    const at = last ? (dir > 0 ? e.len - e.trimB : e.trimA) : dir > 0 ? e.trimA : e.len - e.trimB;
    const a = this.roads.at(e, at, {});
    return [
      [a.x - a.tz * L * dir, a.y, a.z + a.tx * L * dir],
      [a.tx * dir, a.tz * dir],
    ];
  }
  /** Called after each physics step with the simulated cars. */
  contacts(sim) {
    for (const s of sim.cars) {
      if (s.ghost > 0 || s.nocontact) continue;
      for (const c of this.cars) {
        const b = c.b;
        const dx = b.x - s.veh.x,
          dz = b.z - s.veh.z;
        if (dx * dx + dz * dz > 90) continue;
        b.hurt = 0;
        const dv = sim.pair(s.veh, b);
        if (dv || b.hurt) {
          if (c.state !== 'loose') {
            c.state = 'loose';
            c.calm = c.mess = 0;
          }
          if (b.hurt > 1.5) this.on.hit && this.on.hit(c, s, b.hurt);
        }
      }
      for (const t of this.towed) {
        // nobody moves a trailer full of cattle by driving into it
        const b = t.b,
          r = b.hl + 5;
        if (Math.abs(b.x - s.veh.x) > r || Math.abs(b.z - s.veh.z) > r) continue;
        b.hurt = 0;
        if (sim.pair(s.veh, b) && b.hurt > 1.5) this.on.hit && this.on.hit(t.lead, s, b.hurt);
        b.wy = 0;
      }
      for (const c of this.parked.values()) {
        const b = c.b;
        const dx = b.x - s.veh.x,
          dz = b.z - s.veh.z;
        if (dx * dx + dz * dz > 60) continue;
        if (sim.pair(s.veh, b) && c.state !== 'loose') {
          c.state = 'loose';
          c.calm = 0;
          c.alarm = 6;
          this.on.alarm && this.on.alarm(c);
        }
      }
    }
  }
  update(dt, cam, sim) {
    this.t += dt;
    const p = cam.position;
    const want = this.enabled ? Math.round(this.max * this.density) : 0;
    if (++this.tick % 12 === 0) {
      if (this.cars.length < want) this.spawn(cam);
      for (const c of [...this.cars]) {
        const d = Math.hypot(c.b.x - p.x, c.b.z - p.z);
        if (
          d > 620 ||
          (c.state === 'loose' && c.calm > 9 && d > 130) ||
          (c.stuck > 14 && d > 90) ||
          (this.cars.length > want && d > 200)
        )
          this.drop(c);
      }
      this._park(p);
    }
    for (const c of this.cars) {
      if (c.state === 'loose') {
        this._slide(c, dt, sim);
        if (sim) this._bump(c, sim);
        if (c.calm > 5 + c.k * 3) this._rejoin(c);
      } else this._drive(c, dt, sim);
      this._show(c, dt);
      if (c.train) this._haul(c, dt);
    }
    for (const c of this.parked.values()) {
      if (c.state === 'loose') {
        this._slide(c, dt, sim);
        this._show(c, dt);
        if (c.alarm > 0) {
          c.alarm -= dt;
          c.h.blink = c.alarm > 0 ? 3 : 0;
        }
      } else this._blob(c);
    }
  }
  /** A sliding car takes others with it. */
  _bump(c, sim) {
    for (const o of this.cars) {
      if (o === c || Math.abs(o.b.x - c.b.x) > 9 || Math.abs(o.b.z - c.b.z) > 9) continue;
      if (sim.pair(c.b, o.b) > 0.35 && o.state !== 'loose') {
        o.state = 'loose';
        o.calm = o.mess = 0;
      }
    }
  }
  /** Shaken but fine: the car finds its lane again and drives on. */
  _rejoin(c) {
    const b = c.b,
      q = this.roads.query(b.x, b.z, b.y, (this._r ||= {})),
      e = q.e;
    c.calm = 0;
    if (!e || !SPEED[e.cls] || q.d > e.half + 4) return;
    const s = e.s[q.i] + q.t * (e.s[q.i + 1] - e.s[q.i]);
    if (s < e.trimA + 2 || s > e.len - e.trimB - 2) return;
    const h = b.R[2] * e.tx[q.i] + b.R[8] * e.tz[q.i];
    if (Math.abs(h) < 0.35) return; // sideways across the road: better wait for the tow truck
    Object.assign(c, { e, s, dir: h > 0 ? 1 : -1, turn: null, v: 0, stuck: 0, pass: null, ignore: null, soft: 3, state: 'lane' });
    c.off = q.lat * c.dir - this._lane(e);
    c.h.blink = 0;
    b.wy = 0;
    this._choose(c);
  }
  /** Something stands in the lane. Looks for a gap on either side and plans a line through it. */
  _around(c, front, sim) {
    const e = c.e,
      b = c.b,
      L = this._lane(e),
      fx = b.R[2],
      fz = b.R[8];
    const all = [...this.cars, ...this.towed, ...(sim ? sim.cars : [])].filter((o) => o !== c && o.lead !== c);
    let lo = 1e9,
      hi = -1e9,
      end = 0;
    const spots = all
      .map((o) => {
        const v = body(o),
          a = (v.x - b.x) * fx + (v.z - b.z) * fz;
        if (a < -9 || a > 60) return null;
        const q = this.roads.at(e, c.s + a * c.dir, (this._q ||= {})),
          r = ((v.z - q.z) * q.tx - (v.x - q.x) * q.tz) * c.dir;
        if (Math.abs(r) > e.half + 3 || Math.abs(v.y - q.y) > 3.5) return null;
        const [al, ac] = reach(v, q.tx, q.tz);
        return { o, a, r, al, ac, still: v.speed < 0.7, on: (v.vx * q.tx + v.vz * q.tz) * c.dir };
      })
      .filter(Boolean)
      .sort((p, q) => p.a - q.a);
    for (const p of spots) {
      if (!p.still || p.a < 0 || (p.o !== front && p.a - p.al > end + 5)) continue;
      if (p.o.state === 'lane' && !p.o.pass) continue;
      lo = Math.min(lo, p.r - p.ac);
      hi = Math.max(hi, p.r + p.ac);
      end = Math.max(end, p.a + p.al);
    }
    const left = c.dir > 0 ? e.len - e.trimB - c.s : c.s - e.trimA;
    if (!end || left < end + 5) return;
    const gap = b.hw + 0.4,
      edge = e.half + 0.7 - b.hw;
    const free = (r) =>
      !spots.some((p) => {
        if (p.r - p.ac > r + b.hw + 0.25 || p.r + p.ac < r - b.hw - 0.25) return false; // not on that line
        if (p.still) return p.a > 0 && p.a - p.al < end + 7;
        return p.on < 0 || p.a < end; // somebody is coming, or still going past
      });
    const right = hi + gap,
      over = lo - gap;
    // first choice is the side without oncoming traffic
    const pick = this.hand > 0 ? [right, over] : [over, right],
      r = pick.find((q) => Math.abs(q) < edge && free(q)) ?? null;
    if (r !== null) c.pass = { off: r - L, s: c.s + (end + b.hl + 1.6) * c.dir };
  }
  _drive(c, dt, sim) {
    const b = c.b;
    let vt = (SPEED[c.e.cls] || 14) * c.k;
    if (this.tick % 24 === 0) c.sn = this.ground.roadSnowAt(b.x, b.z, b.y);
    const wet = 1 - 0.18 * (this.wet || 0) - 0.24 * (c.sn || 0);
    vt *= wet;
    let x, z, y, tx, tz;
    if (c.turn == null) {
      const left = c.dir > 0 ? c.e.len - c.e.trimB - c.s : c.s - c.e.trimA;
      const k = Math.abs(c.bend || 0);
      const vj = c.next ? lerp(16, 5.5, sat(k / 1.4)) : 0;
      vt = Math.min(vt, Math.sqrt(Math.max(0, vj * vj + 2 * 2.6 * Math.max(0, left - 1))));
      const cv = Math.abs(c.e.curv[Math.min(c.e.n - 1, Math.max(0, c.i + c.dir * 2))] || 0);
      if (cv > 0.004) vt = Math.min(vt, Math.sqrt(3.8 / cv));
      c.blink = left < 45 && k > 0.5 ? (c.bend > 0 ? 1 : 2) : 0;
    } else vt = Math.min(vt, lerp(15, 5.5, sat(Math.abs(c.bend) / 1.4)));
    // keep a gap to whoever is in front, human or not
    let gap = 1e9,
      front = null;
    const fx = b.R[2],
      fz = b.R[8],
      look = 9 + c.v * 1.9;
    const see = (who) => {
      const o = body(who),
        dx = o.x - b.x,
        dz = o.z - b.z;
      if (Math.abs(dx) > look + 6 || Math.abs(dz) > look + 6 || Math.abs(o.y - b.y) > 3 || who === c.ignore) return;
      const a = dx * fx + dz * fz;
      if (a < 0.5 || a > look + 4) return;
      // sideways distance from the line this car will follow
      let r, al, ac;
      const s = c.s + a * c.dir;
      if (c.turn == null && s > c.e.trimA && s < c.e.len - c.e.trimB) {
        const q = this.roads.at(c.e, s, (this._q ||= {}));
        r = ((o.z - q.z) * q.tx - (o.x - q.x) * q.tz) * c.dir - this._lane(c.e) - c.off;
        [al, ac] = reach(o, q.tx, q.tz);
      } else {
        r = dz * fx - dx * fz;
        [al, ac] = reach(o, fx, fz);
      }
      if (Math.abs(r) > b.hw + ac + 0.2) return;
      const g = a - al - b.hl;
      if (g < gap) {
        gap = g;
        front = who;
      }
    };
    for (const o of this.cars) if (o !== c) see(o);
    for (const o of this.towed) if (o.lead !== c) see(o);
    if (sim) for (const o of sim.cars) see(o);
    c.front = front;
    if (front) {
      const parked = (front.veh || front.state === 'loose') && body(front).speed < 1;
      const keep = c.pass ? 0.8 : parked ? 4.2 : 2.2;
      const room = Math.max(0, gap - keep);
      vt = Math.min(vt, Math.min(room * 1.3, 0.62 * room + 1.6));
      if (c.stuck > 2.4 + c.k && parked && !c.pass && c.turn == null && this.R() < dt * 3) this._around(c, front, sim);
      // two cars waiting for each other at a corner: one of them goes first
      if (c.stuck > 2 && front.front === c && !front.ignore && front.state === 'lane') c.ignore = front;
    } else if (c.ignore && Math.hypot(body(c.ignore).x - b.x, body(c.ignore).z - b.z) > 9) c.ignore = null;
    if (c.pass) {
      vt = Math.min(vt, 6);
      if (front) vt = Math.max(vt, gap > 0.8 ? 0.9 : 0);
      if ((c.s - c.pass.s) * c.dir > 0 || c.turn != null) c.pass = null;
      else c.blink = c.pass.off > c.off + 0.3 ? 2 : c.pass.off < c.off - 0.3 ? 1 : 0;
    }
    const slow = vt < c.v - 0.4;
    c.v = clamp(c.v + clamp(vt - c.v, -8.5 * dt, 2.6 * dt), 0, 40);
    c.h.brake = slow ? 1 : 0;
    if (c.v < 0.3 && gap < 7) {
      c.stuck += dt;
      if (c.stuck > 2.5 && this.R() < dt * 0.35) this.on.honk && this.on.honk(c);
    } else c.stuck = Math.max(0, c.stuck - dt);
    if (c.turn == null) {
      c.s += c.v * dt * c.dir;
      const end = c.dir > 0 ? c.e.len - c.e.trimB : c.e.trimA;
      if ((c.s - end) * c.dir >= 0) {
        if (!c.next) {
          c.dir *= -1;
          c.s = end;
          c.pass = null;
          this._choose(c);
        } else {
          c.turn = 0;
        }
      }
    }
    if (c.turn != null) {
      c.turn += (c.v * dt) / c.curveLen;
      if (c.turn >= 1) {
        c.e = c.next.e;
        c.dir = c.next.dir;
        c.s = c.dir > 0 ? c.e.trimA : c.e.len - c.e.trimB;
        c.turn = null;
        c.blink = 0;
        this._choose(c);
      }
    }
    if (c.turn != null) {
      const t = clamp(c.turn, 0, 1),
        m = 1 - t,
        [A, B, C, D] = c.curve;
      const f = (i) => m * m * m * A[i] + 3 * m * m * t * B[i] + 3 * m * t * t * C[i] + t * t * t * D[i],
        g = (i) => 3 * m * m * (B[i] - A[i]) + 6 * m * t * (C[i] - B[i]) + 3 * t * t * (D[i] - C[i]);
      x = f(0);
      y = f(1);
      z = f(2);
      tx = g(0);
      tz = g(2);
    } else {
      const a = this.roads.at(c.e, c.s, (this._a ||= {}));
      c.i = a.i;
      const L = this._lane(c.e) * c.dir;
      x = a.x - a.tz * L;
      z = a.z + a.tx * L;
      y = a.y;
      tx = a.tx * c.dir;
      tz = a.tz * c.dir;
    }
    const l = Math.hypot(tx, tz) || 1;
    tx /= l;
    tz /= l;
    const nx = b.x,
      nz = b.z;
    // `off` is the distance to the right of the lane. Moving over needs some rolling, like in a real car.
    // While a race comes through, people keep to the side of the road.
    const home = this.race && c.turn == null ? this.hand * Math.max(0, c.e.half - b.hw - 0.25 - Math.abs(this._lane(c.e))) : 0,
      aim = (c.pass ? c.pass.off : home) - c.off,
      side = clamp(aim * 1.6, -1, 1) * Math.min(1.9, 0.22 + c.v * 0.5);
    c.off = Math.abs(aim) < 0.01 ? c.off + aim : c.off + clamp(side * dt, -Math.abs(aim), Math.abs(aim));
    b.x = x - tz * c.off;
    b.z = z + tx * c.off;
    b.vx = (b.x - nx) / Math.max(dt, 1e-3);
    b.vz = (b.z - nz) / Math.max(dt, 1e-3);
    if (Math.hypot(b.vx, b.vz) > 60) {
      b.vx = tx * c.v;
      b.vz = tz * c.v;
    }
    const yaw = Math.atan2(tx, tz) - Math.atan2(side, Math.max(2.2, c.v)) * 0.85;
    const dy = wrapPi(yaw - b.yaw);
    b.wy = 0;
    c.steer = clamp((((dy / Math.max(dt, 1e-3)) * 0.5) / Math.max(2, c.v)) * 2.6, -0.5, 0.5);
    if (c.soft > 0) {
      c.soft -= dt;
      b.yaw += clamp(dy, -0.9 * dt, 0.9 * dt);
    } else b.yaw += dy * (1 - Math.exp(-dt * 12));
    this._sit(c, dt, y);
  }
  /** Rests the body on the road under its axles. */
  _sit(c, dt, yHint) {
    const b = c.b,
      s = Math.sin(b.yaw),
      k = Math.cos(b.yaw),
      w = c.M.meta.wheel;
    const G = this.ground;
    const hF = G.height(b.x + s * w.zf, b.z + k * w.zf, yHint),
      hR = G.height(b.x + s * w.zr, b.z + k * w.zr, yHint),
      hL = G.height(b.x + k * 0.8, b.z - s * 0.8, yHint),
      hQ = G.height(b.x - k * 0.8, b.z + s * 0.8, yHint);
    const fy = clamp((hF - hR) / (w.zf - w.zr), -0.7, 0.7),
      ly = clamp((hL - hQ) / 1.6, -0.5, 0.5);
    b.y = (hF + hR) / 2 + 0.55;
    c.fy = damp(c.fy ?? fy, fy, 12, dt);
    c.ly = damp(c.ly ?? ly, ly, 12, dt);
    this._basis(b, c.fy, c.ly);
  }
  _basis(b, fy, ly) {
    const s = Math.sin(b.yaw),
      k = Math.cos(b.yaw);
    let F = [s, fy, k];
    let l = Math.hypot(...F);
    F = F.map((v) => v / l);
    let L = [k, ly, -s];
    const d = L[0] * F[0] + L[1] * F[1] + L[2] * F[2];
    L = L.map((v, i) => v - F[i] * d);
    l = Math.hypot(...L);
    L = L.map((v) => v / l);
    const U = [F[1] * L[2] - F[2] * L[1], F[2] * L[0] - F[0] * L[2], F[0] * L[1] - F[1] * L[0]];
    const R = b.R;
    for (let i = 0; i < 3; i++) {
      R[i * 3] = L[i];
      R[i * 3 + 1] = U[i];
      R[i * 3 + 2] = F[i];
    }
  }
  /** After a hit the car slides freely, comes to rest and puts its hazard lights on. */
  _slide(c, dt, sim) {
    const b = c.b;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.yaw += b.wy * dt;
    const f = b.vx * b.R[2] + b.vz * b.R[8],
      s = b.vx * b.R[0] + b.vz * b.R[6];
    const kf = Math.exp(-dt * 0.9),
      ks = Math.exp(-dt * 3.2);
    const nf = Math.sign(f) * Math.max(0, Math.abs(f * kf) - 2.4 * dt),
      ns = Math.sign(s) * Math.max(0, Math.abs(s * ks) - 5 * dt);
    b.vx = b.R[2] * nf + b.R[0] * ns;
    b.vz = b.R[8] * nf + b.R[6] * ns;
    b.wy *= Math.exp(-dt * 2.4);
    if (sim) {
      const A = sim.outline(b, (this._bx ||= {}));
      for (const o of sim.solids.near(b.x, b.z, b.hl + 1)) {
        if (o.knock || o.off || b.y > o.y1 || b.y < o.y0) continue;
        const h = o.r ? null : boxBox(A, o);
        if (h) {
          b.x += h.nx * h.pen;
          b.z += h.nz * h.pen;
          const vn = b.vx * h.nx + b.vz * h.nz;
          if (vn < 0) {
            b.vx -= h.nx * vn * 1.2;
            b.vz -= h.nz * vn * 1.2;
            b.wy *= 0.7;
          }
        }
      }
    }
    c.v = nf;
    c.mess = (c.mess || 0) + dt;
    if (this.race && (c.calm > 0.5 || (c.mess > 2.5 && b.speed < 3))) this._aside(c, dt);
    this._sit(c, dt, b.y);
    c.h.blink = 3;
    c.h.brake = 1;
    if (Math.hypot(b.vx, b.vz) < 0.3) c.calm = (c.calm || 0) + dt;
    else c.calm = 0;
  }
  /** Hit during a race: turn along the road, roll to the nearer side and leave the rest to the others. */
  _aside(c, dt) {
    const b = c.b,
      q = this.roads.query(b.x, b.z, b.y, (this._r ||= {})),
      e = q.e;
    if (!e || q.d > e.half) return;
    const tx = e.tx[q.i],
      tz = e.tz[q.i],
      sd = q.lat < 0 ? -1 : 1,
      along = b.R[2] * tx + b.R[8] * tz < 0 ? -1 : 1,
      [, across] = reach(b, tx, tz),
      go = clamp(e.half + 0.2 - across - Math.abs(q.lat), 0, 2.2 * dt);
    b.x -= tz * sd * go;
    b.z += tx * sd * go;
    b.yaw += clamp(wrapPi(Math.atan2(tx * along, tz * along) - b.yaw), -1.1 * dt, 1.1 * dt);
    c.v = go / dt;
  }
  _show(c, dt) {
    const h = c.h,
      b = c.b;
    h.x = b.x;
    h.y = b.y;
    h.z = b.z;
    for (let i = 0; i < 9; i++) h.R[i] = b.R[i];
    c.spin += clamp(c.v / c.wr, -34, 34) * dt;
    for (let i = 0; i < 4; i++) {
      h.wheels[i].ang = c.spin;
      h.wheels[i].steer = i < 2 ? damp(h.wheels[i].steer, c.steer || 0, 8, dt) : 0;
    }
    if (c.state !== 'loose') h.blink = c.blink;
    h.dents = b.dents;
    h.head = this.lights ?? 0;
    this._blob(c);
  }
  _blob(c) {
    if (!this.fx || c.h.dist > 240) return;
    const b = c.b;
    this.fx.blobs.push(b.x, b.y - 0.55, b.z, b.R[2], b.R[8], b.hw * 0.95, b.hl * 0.96, b.R[1], b.R[4], b.R[7], 0.6);
  }
  /** Parked cars exist only while the player is near them. */
  _park(p) {
    if (!this.enabled) return;
    for (let i = 0; i < this.parkedSpots.length; i++) {
      const [x, z, yaw, own] = this.parkedSpots[i];
      const d = Math.hypot(x - p.x, z - p.z),
        has = this.parked.get(i);
      if (d < 210 && !has && this.parked.size < 46) {
        const R = rng(i * 77 + 5);
        const pool = this.roster.filter((q) => q.park !== false);
        const r = own || pool[Math.floor(R() * pool.length)];
        const y = this.ground.height(x, z);
        const c = this._make(r, x, y, z, yaw);
        c.state = 'parked';
        c.h.driver = false;
        c.h.drl = 0;
        this._sit(c, 1, y);
        this._show(c, 0);
        c.h.head = 0;
        this.parked.set(i, c);
      } else if (has && d > 270) {
        this.view.remove(has.h);
        this.parked.delete(i);
      }
    }
  }
}
