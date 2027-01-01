// Cars that are driven on other computers. Each one is a real car in the local simulation, steered by the pedals and the wheel of its driver
// as last reported, and drawn gently to where the report says it must be by now. That way it rolls over bumps, slides, smokes and
// can be touched like any other car, although only about fifteen reports a second arrive, and all of them late.
import { boxBox } from '../world/colliders.js';
import { qmul } from '../vehicle/physics.js';
import { clamp } from '../core/math.js';
import { F } from './codec.js';

const REACH = 0.55, // a report is carried forward this many seconds at most
  STALE = 1.4, // after that long without news the car is parked and cannot be touched
  NEAR = 620, // cars closer than this are simulated, farther than FAR they are not
  FAR = 760;
const P = { x: 0, y: 0, z: 0, q: [0, 0, 0, 1], vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 };

/** Where a car should be `age` seconds after its report. */
export function project(s, age) {
  const a = clamp(age, 0, REACH),
    go = age > REACH * 2 ? 0 : 1,
    h = (s.wy * a) / 2,
    c = Math.cos(h),
    n = Math.sin(h);
  // the path bends the way the car turns: over the whole time it points, on average, half the turn further
  P.x = s.x + (s.vx * c + s.vz * n) * a;
  P.y = s.y + s.vy * a;
  P.z = s.z + (s.vz * c - s.vx * n) * a;
  const c2 = Math.cos(h * 2),
    n2 = Math.sin(h * 2);
  P.vx = (s.vx * c2 + s.vz * n2) * go;
  P.vy = s.vy * go;
  P.vz = (s.vz * c2 - s.vx * n2) * go;
  P.wx = s.wx * go;
  P.wy = s.wy * go;
  P.wz = s.wz * go;
  const b = Math.min(a, 0.15) / 2, // lean and dive swing back, so they are not carried as far as the turn
    l = Math.hypot(s.wx * b, h, s.wz * b),
    k = l > 1e-6 ? Math.sin(l) / l : 0;
  P.q = l > 1e-6 ? qmul([s.wx * b * k, h * k, s.wz * b * k, Math.cos(l)], s.q) : [...s.q];
  return P;
}
/** Moves the simulated car c toward its report. Returns true when it had to be put somewhere else at once. */
export function pull(c, s, age, dt) {
  const v = c.veh,
    p = project(s, age),
    I = c.input,
    dead = age > STALE,
    still = Math.hypot(p.vx, p.vz) < 0.4 && s.throttle < 0.02;
  I.steer = dead ? 0 : s.steer;
  I.throttle = dead ? 0 : s.throttle;
  I.brake = dead ? 0 : s.brake;
  I.hand = s.flags & F.hand ? 1 : 0;
  I.analog = true;
  v.locked = dead || still;
  const D = v.damage;
  [D.front, D.rear, D.left, D.right] = s.dents;
  D.body = Math.max(...s.dents);
  const ex = p.x - v.x,
    ey = p.y - v.y,
    ez = p.z - v.z,
    jump = s.flags & F.jump;
  if (c.jump !== jump || ex * ex + ey * ey + ez * ez > 60) {
    c.jump = jump;
    v.x = p.x;
    v.y = p.y;
    v.z = p.z;
    v.vx = p.vx;
    v.vy = p.vy;
    v.vz = p.vz;
    v.wx = p.wx;
    v.wy = p.wy;
    v.wz = p.wz;
    v.q = [...p.q];
    v.setMatrix();
    return true;
  }
  const k = 1 - Math.exp(-dt * 6.5),
    kv = 1 - Math.exp(-dt * 9),
    ky = v.contacts > 1 && Math.abs(ey) < 0.3 ? k * 0.2 : k; // on its wheels, the ground knows best
  v.x += ex * k;
  v.y += ey * ky;
  v.z += ez * k;
  v.vx += (p.vx - v.vx) * kv;
  v.vy += (p.vy - v.vy) * (ky < k ? kv * 0.2 : kv);
  v.vz += (p.vz - v.vz) * kv;
  v.wx += (p.wx - v.wx) * kv;
  v.wy += (p.wy - v.wy) * kv;
  v.wz += (p.wz - v.wz) * kv;
  const q = v.q,
    g = q[0] * p.q[0] + q[1] * p.q[1] + q[2] * p.q[2] + q[3] * p.q[3] < 0 ? -1 : 1;
  for (let i = 0; i < 4; i++) q[i] += (p.q[i] * g - q[i]) * k;
  const l = 1 / Math.hypot(...q);
  for (let i = 0; i < 4; i++) q[i] *= l;
  v.setMatrix();
  return false;
}

export class RemoteCars {
  /** world: needs sim (see game/sim.js) and player. */
  constructor(world) {
    this.w = world;
    this.L = new Map();
  }
  car(key) {
    return this.L.get(key)?.c || null;
  }
  /**
   * Says that a car is out there this frame. o: { car: report, age: seconds, rev: changes when the car or its paint does, solid, pin: simulate it
   * however far away it is, make(): { spec, look, cg, aids, sound } }. Returns the simulation record, or null for a car that is too far away.
   */
  show(key, o, dt) {
    const S = this.w.sim,
      me = this.w.player?.veh;
    let r = this.L.get(key);
    if (r && r.rev !== o.rev) {
      this.drop(key);
      r = null;
    }
    const p = project(o.car, o.age),
      d = me ? Math.hypot(p.x - me.x, p.z - me.z) : 1e9;
    if (!o.pin && d > (r ? FAR : NEAR)) {
      if (r) this.drop(key);
      return null;
    }
    if (!r) {
      const m = o.make();
      const c = S.add(m.spec, m.look, { x: p.x, z: p.z, y: p.y, yaw: 0, kind: 'mate', assists: m.aids, cg: m.cg });
      c.remote = true;
      c.sound = m.sound;
      c.veh.damageScale = 0; // dents come with the reports
      this.L.set(key, (r = { c, rev: o.rev }));
    }
    const c = r.c;
    r.seen = true;
    if (pull(c, o.car, o.age, dt)) {
      S._save(c);
      c.ghost = 1;
      c.qx = c.tx = 1e9;
    }
    const solid = o.solid && o.age < STALE;
    if (solid && c.nocontact !== false) c.ghost = Math.max(c.ghost, 0.2);
    c.nocontact = !solid;
    // nobody gets to appear inside our car: contact starts once the two are apart
    if (c.ghost > 0 && c.ghost < 0.15 && me && d < 8 && boxBox(S.outline(c.veh, {}), S.outline(me, {}))) c.ghost = 0.3;
    c.view.head = o.car.flags & F.lights ? 1 : 0;
    return c;
  }
  drop(key) {
    const r = this.L.get(key);
    if (!r) return;
    this.L.delete(key);
    this.w.sim.remove(r.c);
    this.gone?.(key);
  }
  /** Takes away every car that was not shown since the last call. */
  sweep() {
    for (const [key, r] of this.L) {
      if (!r.seen) this.drop(key);
      r.seen = false;
    }
  }
  clear() {
    for (const key of [...this.L.keys()]) this.drop(key);
  }
}
