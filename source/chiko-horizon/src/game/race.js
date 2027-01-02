// Runs one event from grid to finish: rivals, checkpoints, laps, clock, standings.
import { Driver, AI_ASSISTS, racingLine, speedProfile } from './driver.js';
import { buildCourse, gridSlot, estimate, wintry, TYPES } from './courses.js';
import { deriveSpec, rate } from '../vehicle/physics.js';
import { DIFFICULTY, medalTimes } from './economy.js';
import { TEAM, teamLivery } from './liveries.js';
import { rng, clamp } from '../core/math.js';

const UP = ['tires', 'engine', 'suspension', 'brakes', 'aero', 'weight'];
/**
 * Gives a car the upgrades that bring it to a target rating, and as a last step a little more or less power. Whatever is still missing
 * after that comes from race tires, so that an old ice cream van can keep up with a supercar when the story asks for it.
 */
export function matchSpec(car, target) {
  target = Math.min(target, 999); // the scale ends there, and nobody is allowed past it while looking for more
  const up = {};
  let s = deriveSpec(car, { upgrades: up });
  for (let st = 1; st <= 3 && s.rating < target - 6; st++)
    for (const k of UP) {
      if (s.rating >= target - 6) break;
      if (car.maxedBy?.part === k) continue; // rivals do not know about that
      const t = { ...up, [k]: st };
      const n = deriveSpec(car, { upgrades: t });
      if (n.rating > target + 10) continue;
      up[k] = st;
      s = n;
    }
  const P = car.phys,
    at = (f, g = 1) =>
      deriveSpec({ ...car, phys: { ...P, power: P.power * f, grip: P.grip * g, brake: P.brake * g } }, { upgrades: up });
  const search = (lo, hi, make) => {
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      if (make(m).rating < target) lo = m;
      else hi = m;
    }
    return make((lo + hi) / 2);
  };
  if (Math.abs(s.rating - target) > 5) s = search(0.3, 1.6, at);
  if (s.rating < target - 8) s = search(1, 1.45, (g) => at(1.6 + (g - 1) * 2, g));
  return { spec: s, up };
}
/** Cars that make sense for a course, nearest rating first, without filling the grid with one model. */
export function pickRivals(entry, course, target, n, seed) {
  const R = rng(seed);
  const ok = (c) => (course.off ? c.phys.offroad >= 0.55 : !c.calm || target < 330) && !c.rare;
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

const NOBODY = [];
/** Barriers across every side street along a course: [{ x, y, z, yaw }]. A street that leaves at a sharp angle is closed further out. */
export function closures(C, roads, near = () => true) {
  const out = [];
  for (const n of roads.nodes.values()) {
    if (!near(n.x, n.z) || (n.legs || []).length < 3) continue;
    for (const l of n.legs) {
      const beyond = C.trk.locate(n.x + l.dx * (l.r + 14), n.z + l.dz * (l.r + 14), null);
      if (beyond.d < l.half + 3) continue;
      const cnt = Math.ceil((l.half * 2) / 2.7);
      for (let r = l.r + 5; r < l.r + 24; r += 3) {
        const row = [];
        for (let i = 0; i < cnt; i++) {
          const o = (i - (cnt - 1) / 2) * 2.7;
          row.push({ x: n.x + l.dx * r - l.dz * o, y: n.y, z: n.z + l.dz * r + l.dx * o, yaw: Math.atan2(l.dx, l.dz) });
        }
        const clear = row.every((b) => {
          const q = C.trk.locate(b.x, b.z, null);
          return q.d > C.trk.at(q.s).half + 2.2;
        });
        if (!clear) continue;
        out.push(...row);
        break;
      }
    }
  }
  return out;
}

export class Race {
  /**
   * opts: { difficulty, seed, rivals, on, slot, convoy }. convoy is there when several players race together:
   * { grid: drivers in the order of the call, one of them { me: true }, the others { key, name, color, race(): progress or null },
   *   rivals, target, drives: whether this computer drives the rivals, sync(): seconds to the start or null, car(key): simulation record,
   *   stand(key, make, slot): puts a car on the grid that somebody else drives, rival(k): progress of a rival driven elsewhere }
   * cast: people with cars of their own who race here (a champion, or everybody in the last race).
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
    this.solo = !opts.convoy && !!TYPES[ev.type].solo;
    /** The blimp, the emu or the road train that a showdown is about. */
    this.machine = ev.machine && !opts.convoy ? world.places.machine(ev.machine) : null;
    this.traffic = opts.convoy
      ? 0
      : ((ev.type === 'sprint' && !ev.finale) || this.machine?.def.air) && !this.c.off
        ? 0.35
        : this.clock
          ? 0.55
          : 0; // traffic is not shared
    this.wrong = 0;
    this.missed = 0;
  }
  /** Puts everybody on the grid. The caller has already moved the camera and streamed the area. */
  setup(player) {
    const w = this.w,
      C = this.c,
      T = this.o.convoy,
      n =
        this.clock || this.solo
          ? 0
          : (T?.rivals ?? this.o.cast?.length ?? this.ev.rivals ?? this.o.rivals ?? TYPES[this.ev.type].grid),
      seed = this.o.seed ?? Math.random() * 1e9;
    // who stands where, from the front: alone, the player starts last but one; a convoy starts behind the rivals, in random order
    const target = T?.target ?? player.veh.spec.rating;
    const row = this.o.cast && !T ? this._cast(target) : pickRivals(w.entry, C, target, n, seed);
    if (T) row.push(...rng(seed).shuffle(T.grid));
    else row.splice(Math.min(n, Math.max(0, n - 1)), 0, { me: true });
    let k = 0;
    this.winter = wintry(C, w.engine.sky.snowLine, w.engine.sky.weather);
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
      const spec = this._match(r.car, r.target);
      const t = r.look || teamLivery(r.team),
        look = {
          model: r.car.model,
          paint: t.paint,
          finish: t.finish,
          wrap: r.look ? r.wrap : r.team,
          set: r.look ? 'mate' : 'fleet',
          suit: r.name.suit,
        };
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
        {
          skill: skill + (r.edge || 0),
          offroad: C.off,
          wet: w.sim.wetness,
          ground: w.engine.ground,
          lane: (i % 2 ? 1 : -1) * 0.8,
        },
      );
      const q = this._runner(c, r.name.name);
      q.own = true;
      q.skill = skill;
      q.roster = r.car;
      q.style = r.name.style;
      q.team = r.team;
    }
    if (this.solo) this._field(player, seed);
    this.order = [...this.runners];
    if (this.clock) {
      // every checkpoint gives as much time as the way to the next one takes, uphill and around hairpins too
      const spec = player.veh.spec,
        at = [];
      this.medals = medalTimes(this.ev, spec.rating);
      this.best(spec, at);
      this.share = C.gates.map((_, i) => (at[i] - (i ? at[i - 1] : 0)) / at.at(-1));
      this.bank = this.medals[2] * this.share[0] + 7;
    }
    this.state = 'grid';
    this.count = 4.2;
    this.last = 4;
  }
  /** A rival's car, brought to a rating and ready for the weather. */
  _match(car, target) {
    const { spec } = matchSpec(car, target);
    if (this.winter) {
      // everybody up here knows how to drive in winter
      spec.winter = 1;
      spec.grip *= 0.94;
    }
    return spec;
  }
  /** Champions bring their own cars, brought up to the player's level. */
  _cast(target) {
    return this.o.cast.map((p, i) => {
      const car = this.w.entry.cars.find((c) => c.id === p.car),
        L = { paint: p.paint, finish: p.finish || 'gloss' };
      this.w.assets.mate(i, car.model, { ...L, ...p.look });
      return { car, name: p, look: L, wrap: i, team: i, target: target + (p.boost ?? 8), edge: p.edge || 0 };
    });
  }
  /** What the player's car could do here at best, in seconds. */
  best(spec, at = null) {
    if (this._best) return this._best;
    const C = this.c,
      w = this.w,
      line = racingLine(C.pts, C.closed, 1.2 + spec.width / 2, 200),
      d = new Driver(
        { spec, hw: 0.9 },
        { pts: C.pts, closed: C.closed },
        { skill: 1, offroad: C.off, wet: w.sim.wetness, ground: w.engine.ground, line },
      );
    return (this._best = estimate(line, speedProfile(line, C.closed, spec, d.gripAt, 1), C, spec, at));
  }
  /** Opponents without a car on the road: posted times in a hill climb, or the thing to beat. */
  _field(player, seed) {
    // a car that is off the scale is measured against an ordinary one with the same Heat, as it is on a grid
    const own = player.veh.spec,
      spec = own.maxed ? this._match(pickRivals(this.w.entry, this.c, own.rating, 1, seed)[0].car, own.rating) : own,
      best = this.best(spec),
      R = rng(seed),
      k = 1.16 - (this.diff.skill - 0.8) * 0.75; // 1.16 on the easiest setting, 1.01 on the hardest
    this.par = best * k;
    if (this.machine) {
      if (this.traffic) this.par *= 1.05; // the blimp has the sky to itself, the player has other people
      this._paper(this.machine.name, this.par).machine = true;
      this.machine.ready();
      return;
    }
    const names = R.shuffle(this.w.entry.people.rivals);
    [0.985, 1.02, 1.05, 1.09, 1.14].forEach((f, i) => this._paper(names[i].name, this.par * f * (1 + R.range(-0.008, 0.008))));
  }
  _paper(name, time) {
    const r = {
      name,
      me: false,
      paper: time,
      car: null,
      veh: null,
      dist: 0,
      gate: 0,
      lap: 1,
      done: false,
      time: 0,
      laps: [],
      lapT: 0,
      s: 0,
    };
    this.runners.push(r);
    return r;
  }
  _onPaper(r) {
    if (this.state === 'grid') return;
    const C = this.c,
      M = r.machine ? this.machine : null;
    if (M && this.state === 'run' && !this.away) {
      this.away = true;
      M.express(r.paper);
    }
    const left = M && this.away ? M.left() : (1 - this.t / r.paper) * C.total,
      f = M ? clamp(1 - left / M.L, 0, 1) : clamp(this.t / r.paper, 0, 1);
    // a car starts slowly, so posted runs do too
    r.dist = C.total * (M ? f : f - 0.02 * Math.sin(Math.min(1, f * 6) * Math.PI));
    while (r.gate < C.gates.length - 1 && C.gates[r.gate].d < r.dist) r.gate++;
    if (!r.done && f >= 0.9995) {
      r.done = true;
      r.time = M ? Math.round(this.t * 1000) / 1000 : r.paper;
      r.gate = C.gates.length;
      if (M) this.on.beaten && this.on.beaten(r.name);
    }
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
    T.race = !!this.traffic;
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
    if (this.ev.route && !this.traffic && !this.clock)
      for (const b of closures(C, w.engine.roads, (x, z) => this.near(x, z)))
        put('barrier', b.x, b.z, b.yaw * deg, 1, { yh: b.y });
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
        for (const r of this.runners) if (!r.far && r.veh) r.veh.locked = false;
        this.on.go && this.on.go();
      }
    } else if (this.state === 'run' || this.state === 'done') this.t = T ? -left : this.t + dt;
    const run = this.state === 'run';
    const O = this._others || (this._others = []);
    O.length = 0;
    for (const c of w.sim.cars) O.push(c.veh);
    O.push(...w.traffic.bodies());
    for (const r of this.runners) {
      if (r.paper) {
        this._onPaper(r);
        continue;
      }
      if (r.far) {
        this._elsewhere(r);
        continue;
      }
      const v = r.veh;
      if (r.car.driver) {
        const d = r.car.driver;
        // A pile-up: whoever has been going nowhere for four seconds slips through, or the whole field would wait behind one wreck.
        if (run && !r.done && this.t > 5) r.jam = clamp((r.jam || 0) + (v.speed < 4 ? dt : v.speed > 9 ? -3 * dt : 0), 0, 5);
        const slip = r.jam > 4;
        if (slip) r.car.ghost = Math.max(r.car.ghost, 0.3);
        Object.assign(r.car.input, d.update(dt, slip ? NOBODY : O));
        if (d.needsReset && !r.done) {
          // a little further on, past whatever is in the way
          let a = C.trk.at(d.s + 4);
          for (let k = 1; k < 9 && O.some((o) => o !== v && Math.hypot(o.x - a.x, o.z - a.z) < 6); k++)
            a = C.trk.at(d.s + 4 + k * 5);
          w.sim.place(r.car, a.x, a.z, Math.atan2(a.tx, a.tz), a.y);
          d.stuck = 0;
          d.crawl = 0;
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
      const band = this.diff.band;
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
    r.car.driver = new Driver(
      r.veh,
      { pts: C.pts, closed: C.closed },
      { skill: 0.7, offroad: C.off, ground: this.w.engine.ground },
    );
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
        if (!r.done && r.paper && !r.machine) t = r.paper;
        else if (!r.done) {
          const left = Math.max(0, this.c.gates.at(-1).d - r.dist);
          t = this.t + left / Math.max(8, r.dist / Math.max(1, this.t));
        }
        const best = r.laps.length ? Math.min(...r.laps) : null;
        return {
          name: r.name,
          me: r.me,
          t,
          model: r.model,
          best,
          done: r.done,
          out: !!r.out,
          color: r.color,
          machine: r.machine,
        };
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
      medals: this.medals,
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
    m.hint = l.i;
    m.s = l.s;
    if (C.closed) m.dist = d;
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
    this.machine?.release();
    const T = w.traffic;
    T.density = 1;
    T.race = false;
    T.block = null;
    if (this.allSpots) T.parkedSpots = this.allSpots;
    for (const c of T.parked.values()) T.view.remove(c.h);
    T.parked.clear();
    this.state = 'over';
    for (const c of w.sim.cars) c.qx = 1e9;
  }
}
