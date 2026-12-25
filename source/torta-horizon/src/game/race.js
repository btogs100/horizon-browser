// Runs one event from grid to finish: rivals, checkpoints, laps, clock, standings.
import { Driver, AI_ASSISTS } from './driver.js';
import { buildCourse, gridSlot, TYPES } from './courses.js';
import { deriveSpec, rate } from '../vehicle/physics.js';
import { DIFFICULTY, medalTimes } from './economy.js';
import { TEAM, teamLivery } from './liveries.js';
import { rng, clamp } from '../core/math.js';

const UP = ['tires', 'engine', 'suspension', 'brakes', 'aero', 'weight'];
/** Gives a car the upgrades (and, as a last step, a little more or less power) that bring it to a target rating. */
export function matchSpec(car, target) {
  const up = {};
  let s = deriveSpec(car, { upgrades: up });
  for (let st = 1; st <= 3 && s.rating < target - 6; st++)
    for (const k of UP) {
      if (s.rating >= target - 6) break;
      const t = { ...up, [k]: st };
      const n = deriveSpec(car, { upgrades: t });
      if (n.rating > target + 10) continue;
      up[k] = st;
      s = n;
    }
  let lo = 0.3,
    hi = 1.6;
  const at = (f) => deriveSpec({ ...car, phys: { ...car.phys, power: car.phys.power * f } }, { upgrades: up });
  if (Math.abs(s.rating - target) > 5) {
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      if (at(m).rating < target) lo = m;
      else hi = m;
    }
    s = at((lo + hi) / 2);
  }
  return { spec: s, up };
}
/** Cars that make sense for a course, nearest rating first, without filling the grid with one model. */
export function pickRivals(entry, course, target, n, seed) {
  const R = rng(seed);
  const ok = (c) => (course.off ? c.phys.offroad >= 0.55 : c.kind !== 'Delivery van' || target < 330) && !c.rare;
  const list = entry.cars
    .filter(ok)
    .map((c) => ({ c, d: Math.abs(rate(deriveSpec(c)) - target + 25) + R() * 70 }))
    .sort((a, b) => a.d - b.d);
  // up to seven different cars; from the fifth on only those that can be brought to the player's level
  const pool = list.slice(0, 7).filter((q, i) => i < 4 || Math.abs(matchSpec(q.c, target).spec.rating - target) < 50);
  const names = R.shuffle(entry.people.rivals);
  const teams = R.shuffle(TEAM.map((_, i) => i));
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = pool[i % pool.length].c;
    out.push({ car: c, name: names[i % names.length], team: teams[i % teams.length], target: target + R.range(-20, 16) });
  }
  return out;
}

export class Race {
  /**
   * opts: { difficulty, seed, rivals, on, slot, convoy }. convoy is there when several players race together:
   * { grid: drivers in the order of the call, one of them { me: true }, the others { key, name, color, race(): progress or null },
   *   rivals, target, drives: whether this computer drives the rivals, sync(): seconds to the start or null, car(key): simulation record,
   *   stand(key, make, slot): puts a car on the grid that somebody else drives, rival(k): progress of a rival driven elsewhere }
   */
  constructor(world, ev, opts = {}) {
    this.w = world;
    this.ev = ev;
    this.o = opts;
    this.c = opts.course || buildCourse(ev, world.engine.roads, world.engine.trails);
    this.state = 'load';
    this.t = 0;
    this.count = 0;
    this.runners = [];
    this.on = opts.on || {};
    this.diff = DIFFICULTY.find((d) => d.id === opts.difficulty) || DIFFICULTY[1];
    this.extra = [];
    this.solid = [];
    this.clock = ev.type === 'clock';
    this.traffic = opts.convoy ? 0 : ev.type === 'sprint' && !this.c.off ? 0.35 : this.clock ? 0.55 : 0; // traffic is not shared
    this.wrong = 0;
    this.missed = 0;
    this.medals = medalTimes(ev);
  }
  /** Puts everybody on the grid. The caller has already moved the camera and streamed the area. */
  setup(player) {
    const w = this.w,
      C = this.c,
      T = this.o.convoy,
      n = this.clock ? 0 : (T?.rivals ?? this.o.rivals ?? TYPES[this.ev.type].grid),
      seed = this.o.seed ?? Math.random() * 1e9;
    // who stands where, from the front: alone, the player starts last but one; a convoy starts behind the rivals, in random order
    const row = pickRivals(w.entry, C, T?.target ?? player.veh.spec.rating, n, seed);
    if (T) row.push(...rng(seed).shuffle(T.grid));
    else row.splice(Math.min(n, Math.max(0, n - 1)), 0, { me: true });
    let k = 0;
    this._reserve();
    this._dress();
    for (const [i, r] of row.entries()) {
      const s = gridSlot(C, i);
      if (r.me) {
        w.sim.place(player, s.x, s.z, s.yaw, s.y, 0);
        player.veh.locked = true;
        player.veh.repair();
        this.me = this._runner(player, 'You', true);
        continue;
      }
      if (r.key) {
        const q = this._runner(T.stand(r.key, null, s), r.name);
        Object.assign(q, { key: r.key, color: r.color, far: r.race });
        continue;
      }
      const { spec } = matchSpec(r.car, r.target);
      const t = teamLivery(r.team),
        look = { model: r.car.model, paint: t.paint, finish: t.finish, wrap: r.team, suit: r.name.suit };
      if (T && !T.drives) {
        const j = k++;
        const q = this._runner(
          T.stand('rival' + j, () => ({ spec, look, cg: r.car.phys.cgH, aids: AI_ASSISTS, sound: r.car }), s),
          r.name.name,
        );
        Object.assign(q, { key: 'rival' + j, far: () => T.rival(j) });
        continue;
      }
      const c = w.sim.add(spec, look, {
        x: s.x,
        z: s.z,
        yaw: s.yaw,
        y: s.y,
        kind: 'rival',
        assists: AI_ASSISTS,
        cg: r.car.phys.cgH,
      });
      c.veh.locked = true;
      c.veh.damageScale = 0.35;
      c.veh.damageFx = 0.3;
      k++;
      const skill = this.diff.skill + (k % 4) * 0.012 - 0.018 - (C.off ? 0.02 : 0);
      c.driver = new Driver(
        c.veh,
        { pts: C.pts, closed: C.closed },
        { skill, offroad: C.off, wet: w.sim.wetness, lane: (i % 2 ? 1 : -1) * 0.8 },
      );
      const q = this._runner(c, r.name.name);
      q.own = true;
      q.skill = skill;
      q.roster = r.car;
      q.style = r.name.style;
      q.team = r.team;
    }
    this.order = [...this.runners];
    if (this.clock) {
      const g = C.gates;
      this.share = g.map((q, i) => (q.d - (i ? g[i - 1].d : 0)) / g.at(-1).d);
      this.bank = this.medals[2] * this.share[0] + 7;
    }
    this.state = 'grid';
    this.count = 4.2;
    this.last = 4;
  }
  _runner(car, name, me = false) {
    const l = this.c.trk.locate(car.veh.x, car.veh.z, null);
    const r = {
      car,
      name,
      me,
      hint: l.i,
      s: l.s,
      dist: this._rel(l.s),
      gate: 0,
      lap: 1,
      done: false,
      time: 0,
      laps: [],
      lapT: 0,
      veh: car.veh,
      model: car.view.M.id,
    };
    if (this.c.closed && r.dist > this.c.len / 2) r.dist -= this.c.len;
    this.runners.push(r);
    return r;
  }
  _rel(s) {
    const L = this.c.len;
    let d = s - this.c.s0;
    if (this.c.closed) d = ((d % L) + L) % L;
    return d;
  }
  /** Keeps parked cars and traffic off the course. */
  _reserve() {
    const T = this.w.traffic,
      P = this.c.pts;
    T.density = this.traffic;
    const g = new Set();
    for (const p of P)
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) g.add((Math.floor(p.x / 12) + a) * 4096 + Math.floor(p.z / 12) + b);
    const near = (x, z) => g.has(Math.floor(x / 12) * 4096 + Math.floor(z / 12));
    this.near = near;
    this.allSpots = T.parkedSpots;
    T.parkedSpots = T.parkedSpots.filter(([x, z]) => !near(x, z));
    for (const c of T.parked.values()) T.view.remove(c.h);
    T.parked.clear();
    T.clear();
    const s = this.c.start;
    T.block = this.traffic ? (x, z) => Math.hypot(x - s.x, z - s.z) < 170 : near;
  }
  /** Start arch, flags at the gates, barriers across side streets and a crowd at the line. */
  _dress() {
    const w = this.w,
      C = this.c,
      G = w.engine.ground,
      P = w.places;
    const put = (type, x, z, yaw, s = 1, o = {}) => {
      const p = P.put(type, x, z, yaw, s, { y: G.height(x, z, o.yh ?? null), ...o });
      this.extra.push(p);
      return p;
    };
    const deg = 57.29578;
    const line = (a, type) =>
      put(type, a.x, a.z, Math.atan2(a.tx, a.tz) * deg, clamp((a.half + 1.6) / 8.2, 0.72, 1.3), { yh: a.y });
    line(C.trk.at(C.s0 + 1), 'gate');
    const f = C.gates.at(-1);
    if (!C.closed) line(C.trk.at(C.s0 + f.d), 'gate');
    const R = rng(99),
      crowd = [];
    for (const [s, n] of [[C.s0 - 14, 46], ...(C.closed ? [] : [[C.s0 + f.d + 4, 40]])])
      for (let i = 0; i < n; i++) {
        const a = C.trk.at(s + R.range(-34, 26)),
          sd = i % 2 ? 1 : -1,
          o = a.half + 3.4 + R() * 3.2;
        const x = a.x - a.tz * o * sd,
          z = a.z + a.tx * o * sd;
        const q = G.roads.query(x, z, a.y, {});
        if (q.e && q.d < q.e.half + 1.5) continue;
        const y = G.height(x, z, a.y);
        if (Math.abs(y - a.y) > 3) continue;
        if (
          w.solids
            .near(x, z, 1)
            .some(
              (b) =>
                !b.r &&
                Math.abs((x - b.x) * b.c + (z - b.z) * b.s) < b.hx + 0.5 &&
                Math.abs(-(x - b.x) * b.s + (z - b.z) * b.c) < b.hz + 0.5,
            )
        )
          continue;
        crowd.push({ x, z, y, yaw: Math.atan2(a.x - x, a.z - z) + R.range(-0.4, 0.4), act: R() < 0.6 ? 2 : 1 });
      }
    if (crowd.length) this.crowd = w.people.addCrowd(crowd);
    if (this.ev.route && !this.traffic && !this.clock) {
      const seen = new Set();
      for (const n of w.engine.roads.nodes.values()) {
        if (!this.near(n.x, n.z) || seen.has(n.id) || (n.legs || []).length < 3) continue;
        seen.add(n.id);
        for (const l of n.legs) {
          const r = l.r + 5,
            x = n.x + l.dx * r,
            z = n.z + l.dz * r;
          const loc = C.trk.locate(n.x + l.dx * (r + 9), n.z + l.dz * (r + 9), null);
          if (loc.d < l.half + 3) continue;
          const cnt = Math.ceil((l.half * 2) / 2.7);
          for (let i = 0; i < cnt; i++) {
            const o = (i - (cnt - 1) / 2) * 2.7;
            put('barrier', x - l.dz * o, z + l.dx * o, Math.atan2(l.dx, l.dz) * deg, 1, { yh: n.y });
          }
        }
      }
    }
    this.w.engine.ground.height(0, 0);
  }
  get gate() {
    return this.c.gates[this.me.gate];
  }
  update(dt) {
    const C = this.c,
      w = this.w,
      T = this.o.convoy,
      left = T?.sync(); // seconds to the shared start, below zero once the race runs
    if (this.state === 'grid') {
      this.count = !T ? this.count - dt : left == null ? 9 : left + 1;
      const k = Math.ceil(this.count - 1);
      if (k !== this.last) {
        this.last = k;
        if (k > 0 && k < 4) this.on.count && this.on.count(k);
      }
      if (this.count <= 1) {
        this.state = 'run';
        for (const r of this.runners) if (!r.far) r.veh.locked = false;
        this.on.go && this.on.go();
      }
    } else if (this.state === 'run' || this.state === 'done') this.t = T ? -left : this.t + dt;
    const run = this.state === 'run';
    const O = this._others || (this._others = []);
    O.length = 0;
    for (const c of w.sim.cars) O.push(c.veh);
    for (const c of w.traffic.cars) O.push(c.b);
    for (const r of this.runners) {
      if (r.far) {
        this._elsewhere(r);
        continue;
      }
      const v = r.veh;
      if (r.car.driver) {
        const d = r.car.driver;
        Object.assign(r.car.input, d.update(dt, O));
        if (d.needsReset) {
          const a = C.trk.at(d.s + 4);
          w.sim.place(r.car, a.x, a.z, Math.atan2(a.tx, a.tz), a.y);
          d.stuck = 0;
          d.backs = 0;
          d.reverseT = 0;
          d.hint = null;
        }
      }
      const l = C.trk.locate(v.x, v.z, r.hint, r.me ? 24 : 16);
      r.hint = l.i;
      r.loc = l;
      const p = this._rel(l.s);
      if (C.closed) {
        let ds = p - this._rel(r.s);
        if (ds > C.len / 2) ds -= C.len;
        if (ds < -C.len / 2) ds += C.len;
        r.dist += ds;
      } else r.dist = l.s - C.s0;
      r.s = l.s;
      if (!run && !r.car.driver) continue;
      if (r.done) {
        if (r.car.driver) {
          r.car.driver.pace = 0.72;
          if (!C.closed) r.car.driver.stopAt = C.trk.len - 5; // no driving off the end of the road
        }
        continue;
      }
      r.lapT += dt;
      const g = C.gates[r.gate];
      if (!g) continue;
      const a = (v.x - g.x) * g.tx + (v.z - g.z) * g.tz,
        s = Math.abs((v.x - g.x) * -g.tz + (v.z - g.z) * g.tx);
      const reach = g.half + (r.me ? (C.off ? 15 : 9) : 60);
      if (r.a != null && r.a < 0 && a >= 0 && a < 30 && s < reach && Math.abs(v.y - g.y) < 14) this._pass(r, g);
      else if (!r.me && r.dist > g.d + 30)
        this._pass(r, g); // put back on the road beyond a gate
      else if (r.me && r.dist > g.d + 45 && this.missed <= 0) {
        this.missed = 4;
        this.on.miss && this.on.miss();
      }
      r.a = r.gate < C.gates.length && C.gates[r.gate] === g ? a : null;
    }
    if (this.missed > 0) this.missed -= dt;
    if (this.settle && this.t > this.settle) {
      this.settle = 0;
      this.on.finish && this.on.finish(this.result());
    }
    this.order.sort((a, b) =>
      a.done && b.done ? a.time - b.time : a.done ? -1 : b.done ? 1 : !!a.out - !!b.out || b.gate - a.gate || b.dist - a.dist,
    );
    this.order.forEach((r, i) => {
      r.pos = i + 1;
    });
    const me = this.me,
      v = me.veh;
    if (run) {
      const q = me.loc;
      const fw = v.vx * q.tx + v.vz * q.tz;
      if (fw < -4 && q.d < 40) this.wrong += dt;
      else this.wrong = Math.max(0, this.wrong - dt * 3);
      if (this.clock) {
        this.bank -= dt;
        if (this.bank <= 0) {
          this.bank = 0;
          this.failed = true;
          this._finish(me);
        }
      } // rivals ease off or push a little, so that a race stays a race
      const band = this.diff.id === 'paseo' ? 0.07 : this.diff.id === 'normal' ? 0.045 : this.diff.id === 'serio' ? 0.02 : 0;
      const people = this.runners.filter((r) => !r.own && !r.out && !String(r.key).startsWith('rival')),
        mid = people.reduce((a, r) => a + r.dist, 0) / people.length;
      for (const r of this.runners)
        if (r.own && !r.done) {
          const gap = r.dist - mid;
          r.car.driver.pace = 1 - clamp(gap / 260, -1, 1) * band;
          r.veh.catchup = 1 - clamp(gap / 300, -1, 1) * band * 0.8;
        }
    }
  }
  /** Somebody whose race is counted on another computer. */
  _elsewhere(r) {
    const p = r.far(),
      c = this.o.convoy.car(r.key);
    if (c) {
      r.car = c;
      r.veh = c.veh;
    }
    if (!p) {
      r.out = !r.done; // left before the finish
      return;
    }
    r.out = false;
    r.gate = p.gate;
    r.dist = p.dist;
    if (p.time && !r.done) {
      r.done = true;
      r.time = p.time;
    }
  }
  _pass(r, g) {
    r.gate++;
    if (r.me) this.missed = 0;
    if (g.line) {
      r.laps.push(r.lapT);
      if (r.me) this.on.lap && this.on.lap(r.lapT, r.lap);
      r.lapT = 0;
      r.lap++;
    }
    if (r.me && this.clock && !g.finish) {
      const add = this.medals[2] * this.share[r.gate];
      this.bank += add;
      this.on.gate && this.on.gate(r.gate, add);
    } else if (r.me && !g.finish) this.on.gate && this.on.gate(r.gate, 0);
    if (g.finish) this._finish(r);
  }
  _finish(r) {
    r.done = true;
    r.time = Math.round(this.t * 1000) / 1000; // the same number on every computer of a convoy
    if (!r.me) return;
    this.state = 'done';
    const C = this.c;
    r.car.driver = new Driver(r.veh, { pts: C.pts, closed: C.closed }, { skill: 0.7, offroad: C.off });
    r.car.driver.pace = 0.6;
    // in a convoy, wait a moment: somebody who was a little faster may still be on the wire
    if (this.o.convoy) this.settle = this.t + 0.5;
    else this.on.finish && this.on.finish(this.result());
  }
  /** Final order; rivals still on the road get an estimated time. */
  result() {
    const me = this.me;
    const list = this.order
      .map((r) => {
        let t = r.time;
        if (!r.done) {
          const left = Math.max(0, this.c.gates.at(-1).d - r.dist);
          t = this.t + left / Math.max(8, r.dist / Math.max(1, this.t));
        }
        const best = r.laps.length ? Math.min(...r.laps) : null;
        return { name: r.name, me: r.me, t, model: r.model, best, done: r.done, out: !!r.out, color: r.color };
      })
      .sort((a, b) => a.out - b.out || a.t - b.t);
    const place = list.findIndex((q) => q.me) + 1;
    const medal = this.clock ? (this.failed ? 0 : [3, 2, 1].find((_, i) => me.time <= this.medals[i]) || 0) : 0;
    return {
      list,
      place,
      time: me.time,
      best: me.laps.length ? Math.min(...me.laps) : null,
      medal,
      failed: !!this.failed,
      damage: me.veh.damage.body,
      field: list.length,
    };
  }
  /** Where the player goes back to after getting lost: on the route, never past the next gate. */
  recover() {
    const C = this.c,
      m = this.me;
    const g = C.gates[m.gate],
      prev = m.gate ? C.gates[m.gate - 1].d : 0;
    let d = clamp(m.dist, prev, (g ? g.d : C.total) - 12);
    if (m.loc?.d > 45) d = prev + 3;
    const a = C.trk.at(C.s0 + d);
    m.hint = null;
    m.a = null;
    const p = { x: a.x, y: a.y, z: a.z, yaw: Math.atan2(a.tx, a.tz) };
    const l = C.trk.locate(a.x, a.z, null);
    if (C.closed || true) {
      m.hint = l.i;
      m.s = l.s;
      if (C.closed) m.dist = d;
    }
    return p;
  }
  end() {
    const w = this.w;
    for (const r of this.runners) if (r.own) w.sim.remove(r.car);
    this.me.car.driver = null;
    this.me.veh.locked = false;
    for (const p of this.extra) {
      for (const s of p.solids || []) w.solids.remove(s);
      w.props.remove(p);
    }
    if (this.crowd) w.people.removeCrowd(this.crowd);
    const T = w.traffic;
    T.density = 1;
    T.block = null;
    if (this.allSpots) T.parkedSpots = this.allSpots;
    for (const c of T.parked.values()) T.view.remove(c.h);
    T.parked.clear();
    this.state = 'over';
    for (const c of w.sim.cars) c.qx = 1e9;
  }
}
