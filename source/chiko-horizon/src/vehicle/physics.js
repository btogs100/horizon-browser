// Arcade-leaning vehicle dynamics: rigid body, four sprung wheels, combined-slip tires, engine + gearbox, assists, damage.
// Pure JS. Body frame: +z forward, +y up, +x to the driver's left. Runs at a fixed 120 Hz.
import { clamp, sat, lerp, smooth, damp, approach } from '../core/math.js';
import { SURFACES, SURF } from '../world/world.js';

export const DT = 1 / 120;
const ICE = SURF.ice;
const GRAV = 11.2,
  RHO = 1.2;
const CURVES = {
  // torque shape over rpm / redline
  na: [
    [0, 0.45],
    [0.2, 0.68],
    [0.45, 0.88],
    [0.7, 1],
    [0.88, 0.96],
    [1, 0.8],
    [1.05, 0],
  ],
  turbo: [
    [0, 0.35],
    [0.2, 0.6],
    [0.38, 1],
    [0.7, 0.98],
    [0.88, 0.86],
    [1, 0.7],
    [1.05, 0],
  ],
  muscle: [
    [0, 0.62],
    [0.2, 0.9],
    [0.4, 1],
    [0.65, 0.97],
    [0.85, 0.82],
    [1, 0.62],
    [1.05, 0],
  ],
  diesel: [
    [0, 0.6],
    [0.25, 0.95],
    [0.45, 1],
    [0.7, 0.86],
    [0.9, 0.66],
    [1, 0.45],
    [1.05, 0],
  ],
  ev: [
    [0, 1],
    [0.34, 1],
    [0.5, 0.74],
    [0.75, 0.5],
    [1, 0.36],
    [1.05, 0],
  ],
};
const curve = (c, x) => {
  for (let i = 1; i < c.length; i++)
    if (x <= c[i][0]) {
      const a = c[i - 1],
        b = c[i];
      return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
    }
  return 0;
};

/** Some cars only need one small part, and then there is nothing left to improve. Returns that part once it is fitted. */
export const maxedBy = (car, upgrades) => (car.maxedBy && upgrades?.[car.maxedBy.part] > 0 ? car.maxedBy : null);

/** Turns a car's data sheet (plus upgrades and tuning) into the numbers the simulation runs on. */
export function deriveSpec(car, mods = {}) {
  const part = maxedBy(car, mods.upgrades),
    s = part ? { ...car.phys, ...part.phys } : car.phys,
    u = { engine: 0, tires: 0, suspension: 0, aero: 0, weight: 0, brakes: 0, ...(part ? {} : mods.upgrades) },
    t = { ...DEFAULT_TUNE, ...(mods.tune || {}) };
  const o = { ...s, id: car.id, maxed: !!part };
  o.mass = s.mass * (1 - 0.035 * u.weight);
  o.power = s.power * (1 + 0.13 * u.engine + (u.engine === 3 ? 0.05 : 0));
  o.tireStage = u.tires;
  o.grip = s.grip * (1 + 0.055 * u.tires) * (1 + 0.012 * u.suspension);
  o.offroad = clamp((s.offroad ?? 0.3) + (t.tireType === 'rally' ? 0.3 : 0), 0, 1);
  if (t.tireType === 'rally') o.grip *= 0.955;
  if (t.tireType === 'snow') o.grip *= 0.94;
  /** How well the tires bite into snow and ice: 0 = summer tires, 1 = studded winter tires. */
  o.winter = Math.max(s.winter ?? 0, t.tireType === 'snow' ? 1 : t.tireType === 'rally' ? 0.4 : 0);
  o.freqF = s.freq * lerp(0.82, 1.24, t.stiffF) * (1 + 0.05 * u.suspension);
  o.freqR = s.freq * 1.05 * lerp(0.82, 1.24, t.stiffR) * (1 + 0.05 * u.suspension);
  o.zeta = (s.zeta ?? 0.46) + 0.04 * u.suspension;
  o.ride = lerp(-0.045, 0.06, t.ride);
  o.cgH = s.cgH + o.ride * 0.8;
  o.arb = s.arb * (1 + 0.12 * u.suspension);
  const wing = 0.55 + 0.9 * t.aero;
  o.clF = (s.clF + 0.16 * u.aero) * wing * lerp(1.15, 0.85, t.aeroBalance);
  o.clR = (s.clR + 0.2 * u.aero) * wing * lerp(0.85, 1.15, t.aeroBalance);
  o.cda = s.cda * (1 - 0.02 * u.aero) + 0.075 * (o.clF + o.clR) * 0.5;
  o.brakeG = s.brake * (1 + 0.08 * u.brakes);
  o.brakeBias = lerp(0.52, 0.72, t.brakeBias);
  o.diff = t.diff;
  o.pressure = t.pressure;
  o.grip *= 1 - 0.05 * Math.abs(t.pressure - 0.5) * 2;
  o.split = s.drive === 'RWD' ? 0 : s.drive === 'FWD' ? 1 : lerp(0.25, 0.55, t.split ?? 0.4);
  const eff = 0.87,
    P = o.power * 1000 * eff;
  let v = 40;
  for (let i = 0; i < 40; i++) v = Math.cbrt((P - 0.016 * o.mass * GRAV * v) / (0.5 * RHO * o.cda));
  o.vmax = v;
  const c = CURVES[s.curve];
  let best = 0;
  for (let x = 0.2; x <= 1; x += 0.01) best = Math.max(best, curve(c, x) * x);
  const wr = (s.redline * Math.PI) / 30;
  if (s.vtop) v = Math.min(v, s.vtop);
  o.tmax = (o.power * 1000) / (best * wr);
  o.curveData = c;
  const n = s.gears,
    top = (wr * s.radius) / (v * lerp(1.16, 0.96, t.gearing));
  const first = (wr * s.radius) / (s.v1 ?? clamp(v * 0.2, 11, 19));
  o.ratios = [];
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 1 : i / (n - 1);
    o.ratios.push(n === 1 ? top : first * Math.pow(top / first, Math.pow(k, 0.86)));
  }
  o.rating = rate(o);
  return o;
}
export const DEFAULT_TUNE = {
  stiffF: 0.5,
  stiffR: 0.5,
  ride: 0.43,
  aero: 0.5,
  aeroBalance: 0.5,
  brakeBias: 0.5,
  diff: 0.5,
  pressure: 0.5,
  gearing: 0.5,
  split: 0.4,
  tireType: 'road',
};

/** One number for matchmaking ("Heat"), 100-999. Based on power to weight, grip, downforce, top speed and traction. */
export function rate(o) {
  const pw = o.power / (o.mass / 1000);
  const accel = Math.pow(pw, 0.62) * (o.drive === 'AWD' ? 1.06 : 1);
  const grip = o.grip * (1 + 0.05 * (o.clF + o.clR));
  const r = 100 + (accel - 8) * 10.2 + (grip - 0.95) * 640 + (o.vmax - 42) * 3.1 + (o.brakeG - 1) * 70;
  return Math.round(clamp(158 + (r - 100) * 0.845, 100, 999));
}
export const HEAT = [
  { id: 'breezy', name: 'Breezy', max: 399 },
  { id: 'toasty', name: 'Toasty', max: 519 },
  { id: 'stinker', name: 'Stinker', max: 639 },
  { id: 'scorcher', name: 'Scorcher', max: 759 },
  { id: 'fireban', name: 'Fire ban', max: 999 },
];
export const heatOf = (r) => HEAT.find((h) => r <= h.max) || HEAT[4];

const ASSIST = { steer: 1, tcs: 1, abs: 1, esc: 0.6, drift: 0.6, auto: true };
let uid = 1;

export class Vehicle {
  constructor(spec, ground, assists = {}) {
    this.uid = uid++;
    this.ground = ground;
    this.assists = { ...ASSIST, ...assists };
    this.setSpec(spec);
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.q = [0, 0, 0, 1];
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.wx = 0;
    this.wy = 0;
    this.wz = 0;
    this.R = new Float64Array(9);
    this.steer = 0;
    this.steerIn = 0;
    this.throttle = 0;
    this.brake = 0;
    this.hand = 0;
    this.gear = 1;
    this.rpm = 900;
    this.shiftT = 0;
    this.boost = 0;
    this.clutch = 0;
    this.revving = 0;
    this.damage = { body: 0, engine: 0, steering: 0, suspension: 0, front: 0, rear: 0, left: 0, right: 0 };
    this.speed = 0;
    this.fwd = 0;
    this.beta = 0;
    this.air = 0;
    this.flip = 0;
    this.accelLong = 0;
    this.accelLat = 0;
    this.onHit = null;
    this.wetness = 0;
    this.wind = [0, 0];
    this.ghost = false;
    this.locked = false;
    this.slide = 0;
    this.inWater = 0;
    this.pull = 0;
    this.catchup = 1;
    this.drifting = 0;
    this._fast = 0;
    this._pathRate = 0;
  }
  setSpec(spec) {
    this.spec = spec;
    const s = spec;
    const hw = s.track / 2,
      a = s.wheelbase * (1 - s.weightF),
      b = s.wheelbase * s.weightF;
    const m = s.mass;
    this.Ix = (m * (1.35 ** 2 + s.len ** 2 * 0.92)) / 12;
    this.Iy = ((m * (s.width ** 2 + s.len ** 2)) / 12) * 0.98;
    this.Iz = ((m * (s.width ** 2 + 1.35 ** 2)) / 12) * 1.35;
    this.hw = s.width / 2;
    this.hl = s.len / 2;
    this.zOff = ((b - a) / 2) * 0; // body center vs center of mass
    const old = this.wheels;
    this.wheels = [];
    for (let i = 0; i < 4; i++) {
      const front = i < 2,
        left = i % 2 === 0;
      const load = (m * GRAV * (front ? s.weightF : 1 - s.weightF)) / 2,
        mc = load / GRAV;
      const f = front ? s.freqF : s.freqR;
      const k = mc * (2 * Math.PI * f) ** 2;
      const c = 2 * s.zeta * Math.sqrt(k * mc);
      const sagg = load / k;
      const rest = 0.34 + s.ride;
      this.wheels.push({
        i,
        front,
        left,
        px: left ? hw : -hw,
        pz: front ? a : -b,
        k,
        c,
        load0: load,
        sag: sagg,
        rest,
        travel: s.travel,
        x: sagg,
        xd: 0,
        fz: load,
        on: true,
        spin: old ? old[i].spin : 0,
        omega: 0,
        slipV: 0,
        ang: old ? old[i].ang : 0,
        steer: 0,
        surf: 0,
        slip: 0,
        alpha: 0,
        skid: 0,
        gx: 0,
        gy: 0,
        gz: 0,
        water: 0,
        r: s.radius,
      });
    }
    // mount height so that the car settles with its center of mass at cgH
    this.mount = s.radius + (0.34 + s.ride) - s.cgH;
    for (const w of this.wheels) w.mountY = this.mount - w.sag * 1;
    this.setMatrix && this.R && this.setMatrix();
  }
  place(x, z, yaw, y = null) {
    const h = this.ground.height(x, z, y);
    this.x = x;
    this.z = z;
    this.y = h + this.spec.cgH + 0.02;
    this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0;
    const g = this.ground.sample(x, z, y ?? h + 0.5);
    const c = Math.cos(yaw / 2),
      s = Math.sin(yaw / 2);
    this.q = [0, s, 0, c]; // then lean onto the slope
    const ax = g.nz,
      az = -g.nx,
      l = Math.hypot(ax, az);
    if (l > 1e-4) {
      const a = Math.asin(Math.min(1, l)) / 2,
        k = Math.sin(a) / l;
      this.q = qmul([ax * k, 0, az * k, Math.cos(a)], this.q);
    }
    this.gear = 1;
    this.rpm = 900;
    this.steer = 0;
    this.flip = 0;
    this.air = 0;
    this.setMatrix();
    for (const w of this.wheels) {
      w.x = w.sag;
      w.slipV = w.omega = w.ang = 0;
    }
    this.speed = this.fwd = this.beta = 0;
    return this;
  }
  setMatrix() {
    const [x, y, z, w] = this.q,
      R = this.R;
    R[0] = 1 - 2 * (y * y + z * z);
    R[1] = 2 * (x * y - z * w);
    R[2] = 2 * (x * z + y * w);
    R[3] = 2 * (x * y + z * w);
    R[4] = 1 - 2 * (x * x + z * z);
    R[5] = 2 * (y * z - x * w);
    R[6] = 2 * (x * z - y * w);
    R[7] = 2 * (y * z + x * w);
    R[8] = 1 - 2 * (x * x + y * y);
  }
  get yaw() {
    return Math.atan2(this.R[2], this.R[8]);
  }
  world(lx, ly, lz, o = [0, 0, 0]) {
    const R = this.R;
    o[0] = this.x + R[0] * lx + R[1] * ly + R[2] * lz;
    o[1] = this.y + R[3] * lx + R[4] * ly + R[5] * lz;
    o[2] = this.z + R[6] * lx + R[7] * ly + R[8] * lz;
    return o;
  }

  /** input: { steer -1..1 (left +), throttle 0..1, brake 0..1, hand 0..1, reverse?, gearUp?, gearDown?, analog? } */
  step(dt, input) {
    const s = this.spec,
      A = this.assists,
      R = this.R,
      soft = this.damageFx ?? 1, // rivals limp less than they look
      hurtE = this.damage.engine * soft,
      hurtS = this.damage.steering * soft,
      hurtK = this.damage.suspension * soft,
      dmg = this.damage,
      G = this.ground;
    const up = [R[1], R[4], R[7]],
      fw = [R[2], R[5], R[8]],
      lf = [R[0], R[3], R[6]];
    const vF = this.vx * fw[0] + this.vy * fw[1] + this.vz * fw[2],
      vL = this.vx * lf[0] + this.vy * lf[1] + this.vz * lf[2];
    const spd = Math.sqrt(this.vx * this.vx + this.vy * this.vy + this.vz * this.vz);
    this.speed = spd;
    this.fwd = vF;
    const av = Math.abs(vF);
    // --- pedals: brake doubles as reverse when stopped
    let thr = this.locked ? 0 : input.throttle || 0,
      brk = this.locked ? 1 : input.brake || 0;
    const hand = this.locked ? 1 : input.hand || 0;
    if (A.auto) {
      if (this.gear === -1) {
        const t = thr;
        thr = brk;
        brk = t;
        if (vF > -0.6 && input.throttle > 0.1 && thr < 0.1) this.gear = 1;
      } else if (vF < 0.7 && brk > 0.1 && thr < 0.05 && !this.locked) {
        this._revT = (this._revT || 0) + dt;
        if (this._revT > 0.12) {
          this.gear = -1;
          this._revT = 0;
        }
      } else this._revT = 0;
    }
    // --- steering: input asks for front slip up to the tire's peak, so full lock never throws the grip away
    const wb = s.wheelbase,
      wF = this.wheels[0];
    const surfF = SURFACES[wF.surf];
    const loose = surfF.loose ? 1 : (wF.snow || 0) * 0.8;
    const front = s.slipFront ?? s.slipPeak ?? 0.112, // how far the front wheels turn before they bite best
      peak = lerp(front, Math.max(front, 0.22), loose);
    const yawRate = this.wx * up[0] + this.wy * up[1] + this.wz * up[2];
    const betaF = av > 2 ? Math.atan2(vL + yawRate * wF.pz, Math.max(av, 2)) * Math.sign(vF || 1) : 0;
    const geo = s.lock * (1 - 0.35 * sat(av / 40));
    const blend = smooth(5, 15, av);
    let target;
    const inp = clamp(input.steer || 0, -1, 1);
    const assist = vF > 0 ? A.steer : 0;
    const gripAng = peak * (1.12 + 0.25 * loose) + (wb * GRAV * s.grip * 0.9) / Math.max(25, vF * vF);
    const raw = geo * lerp(1, 0.42, smooth(12, 62, av));
    const wide = lerp(1, 1.35, sat(Math.abs(this.beta) * 2.4 - 0.2) * A.drift);
    target = lerp(
      inp * geo,
      lerp(inp * raw, clamp(betaF, -0.62, 0.62) * 0.94 + inp * Math.min(gripAng * wide, geo), assist),
      blend,
    );
    target = clamp(target + this.pull * hurtS, -s.lock * 1.12, s.lock * 1.12) * (1 - 0.18 * hurtS);
    // wheels that turn further take a little longer at speed, so that a short tap on a key stays a small correction
    const keys = 4.6 * (s.slipFront ? lerp(1, 0.7, smooth(30, 80, av)) : 1);
    const rate = (input.analog ? 7.5 : keys) * lerp(1, 0.62, sat(av / 70)) + 7 * sat(Math.abs(betaF) * 3) * assist;
    this.steer = approach(this.steer, target, rate * dt);
    this.steerIn = inp;
    // --- engine + gearbox
    const ev = s.curve === 'ev',
      red = s.redline,
      wr = Math.PI / 30;
    let drvO = 0,
      drvN = 0,
      spin = 0;
    for (const w of this.wheels) {
      const share = w.front ? s.split : 1 - s.split;
      if (share > 0) {
        drvO += w.omega * share;
        drvN += share;
        spin = Math.max(spin, Math.abs(w.slipV));
      }
    }
    drvO /= drvN || 1;
    const ratio = this.gear > 0 ? s.ratios[this.gear - 1] : this.gear === -1 ? -s.ratios[0] * 1.05 : 0;
    let tr = Math.abs(drvO * ratio) / wr;
    const idle = ev ? 0 : (s.idle ?? 850);
    if (this.shiftT > 0) this.shiftT -= dt;
    const launch = idle + (red * 0.5 - idle) * thr;
    const free = this.gear === 0 || this.locked;
    if (free) {
      this.revving = approach(
        this.revving,
        (input.throttle || 0) > 0.05 ? red * (0.35 + 0.63 * input.throttle) : idle,
        red * (input.throttle > 0.05 ? 1.9 : 1.1) * dt,
      );
      tr = this.revving;
    } else this.revving = this.rpm;
    const want = free
      ? tr
      : Math.max(
          tr,
          ev
            ? 0
            : this.gear === 1 || this.gear === -1
              ? launch * (1 - smooth(red * 0.35, red * 0.62, tr)) + tr * smooth(red * 0.35, red * 0.62, tr)
              : idle,
        );
    this.rpm = damp(this.rpm, Math.min(want, red * 1.03), this.shiftT > 0 ? 14 : 26, dt);
    if (s.curve === 'turbo' || s.curve === 'diesel')
      this.boost = damp(this.boost, thr * smooth(0.22, 0.5, this.rpm / red), thr > 0.1 ? 3.4 : 7, dt);
    else this.boost = damp(this.boost, thr, 9, dt);
    let torque = 0;
    const x = this.rpm / red;
    if (!free && this.shiftT <= 0) {
      if (tr < red * 1.01)
        torque =
          curve(s.curveData, x) *
          s.tmax *
          thr *
          (1 - 0.38 * hurtE) *
          (s.curve === 'turbo' ? 0.72 + 0.28 * this.boost : 1) *
          this.catchup;
      if (thr < 0.03 && av > 1) torque -= s.tmax * 0.1 * sat(x * 1.2);
    }
    if (A.auto && !free && this.gear > 0 && this.shiftT <= 0) {
      const n = s.ratios.length;
      const grounded = this.air < 0.2;
      if (tr > red * (0.9 + 0.075 * thr) && this.gear < n && grounded && spin < 6) this._shift(1);
      else if (
        this.gear > 1 &&
        (tr * s.ratios[this.gear - 2]) / s.ratios[this.gear - 1] < red * lerp(0.52, 0.84, Math.max(thr, brk * 0.9)) &&
        av > 1
      )
        this._shift(-1);
    }
    if (!A.auto) {
      if (input.gearUp && this.gear < s.ratios.length) this._shift(1);
      if (input.gearDown && this.gear > -1) this._shift(-1);
    }
    const axleT = torque * ratio * 0.87;
    const vmaxCut = s.limiter && av > s.limiter ? 0 : 1;
    // --- wheels
    let fx = 0,
      fy = 0,
      fz = 0,
      tx = 0,
      ty = 0,
      tz = 0,
      on = 0,
      skid = 0,
      loaded = 0;
    const m = s.mass;
    const addF = (Fx, Fy, Fz, rx, ry, rz) => {
      fx += Fx;
      fy += Fy;
      fz += Fz;
      tx += ry * Fz - rz * Fy;
      ty += rz * Fx - rx * Fz;
      tz += rx * Fy - ry * Fx;
    };
    const dvx = this.vx,
      dvy = this.vy,
      dvz = this.vz;
    const q = this.wheels;
    let wet = this.wetness;
    // Nobody gets stranded on a snowy slope: below 50 km/h the driven wheels always find enough grip to climb a road or a trail.
    const slope = fw[1] * Math.sign(ratio || 1),
      climb = thr > 0.05 && av < 14 && slope > 0.05 ? sat((14 - av) / 6) * sat((0.44 - slope) / 0.08) : 0,
      driven = s.split < 0.05 ? 0.54 : s.split > 0.95 ? 0.46 : 1;
    for (const w of q) {
      const lx = w.px,
        ly = w.mountY,
        lz = w.pz;
      const rx = R[0] * lx + R[1] * ly + R[2] * lz,
        ry = R[3] * lx + R[4] * ly + R[5] * lz,
        rz = R[6] * lx + R[7] * ly + R[8] * lz;
      const hx = this.x + rx,
        hy = this.y + ry,
        hz = this.z + rz;
      const g = G.sample(hx, hz, hy);
      const cosU = Math.max(0.2, up[0] * g.nx + up[1] * g.ny + up[2] * g.nz);
      let bump = 0;
      const S = SURFACES[g.s];
      if (S.rough > 0.003 && spd > 1) {
        const p = hx * 1.9 + hz * 1.3;
        bump = (Math.sin(p) + Math.sin(p * 0.43 + hz * 2.1)) * 0.5 * S.rough * sat(spd / 9);
      }
      const t = ((hy - g.h - bump) * g.ny) / cosU;
      let cmp = w.rest + w.r - t;
      w.gx = hx - up[0] * t;
      w.gy = hy - up[1] * t;
      w.gz = hz - up[2] * t;
      w.surf = g.s;
      w.water = g.water;
      w.snow = g.snow;
      const vcx = dvx + this.wy * rz - this.wz * ry,
        vcy = dvy + this.wz * rx - this.wx * rz,
        vcz = dvz + this.wx * ry - this.wy * rx;
      if (cmp <= 0) {
        w.on = false;
        w.x = Math.max(0, damp(w.x, 0, 14, dt));
        w.fz = 0;
        w.skid = 0;
        w.slip = 0;
        w.steer = w.front ? this.steer : 0;
        w.omega = damp(
          w.omega,
          thr > 0.1 && (w.front ? s.split : 1 - s.split) > 0 ? Math.sign(ratio || 1) * 60 : w.omega * 0.98,
          3,
          dt,
        );
        w.ang += w.omega * dt;
        continue;
      }
      on++;
      w.on = true;
      const vn = vcx * up[0] + vcy * up[1] + vcz * up[2];
      const over = Math.max(0, cmp - w.travel);
      const pair = q[w.i ^ 1];
      const roll = (cmp - (pair.on ? pair.x : 0)) * s.arb * w.k;
      let F =
        w.k * Math.min(cmp, w.travel + 0.02) + over * w.k * 6 - vn * w.c * (vn > 0 ? 1.15 : 0.85) * (over > 0 ? 2 : 1) + roll;
      F = clamp(F, 0, w.load0 * 5.5) * (1 - 0.1 * hurtK);
      w.x = cmp;
      w.fz = F;
      if (F > 0) loaded++;
      addF(up[0] * F, up[1] * F, up[2] * F, rx, ry, rz);
      // tire frame on the ground plane
      const ack = w.front ? this.steer * (1 + (this.steer > 0 === w.left ? 0.06 : -0.06)) : 0;
      w.steer = ack;
      const c = Math.cos(ack),
        sn = Math.sin(ack);
      let dx = fw[0] * c + lf[0] * sn,
        dy = fw[1] * c + lf[1] * sn,
        dz = fw[2] * c + lf[2] * sn;
      let dn = dx * g.nx + dy * g.ny + dz * g.nz;
      dx -= g.nx * dn;
      dy -= g.ny * dn;
      dz -= g.nz * dn;
      const dl = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx *= dl;
      dy *= dl;
      dz *= dl;
      const sx = g.ny * dz - g.nz * dy,
        sy = g.nz * dx - g.nx * dz,
        sz = g.nx * dy - g.ny * dx; // side = n x forward -> left
      const cx = w.gx - this.x,
        cy = w.gy - this.y,
        cz = w.gz - this.z;
      const px = dvx + this.wy * cz - this.wz * cy,
        py = dvy + this.wz * cx - this.wx * cz,
        pz = dvz + this.wx * cy - this.wy * cx;
      const vl = px * dx + py * dy + pz * dz,
        vs = px * sx + py * sy + pz * sz;
      const looseGrip = S.winter
        ? lerp(1, g.s === ICE ? 1.62 : 1.42, s.winter || 0)
        : (S.loose ? lerp(0.86, 1.2, s.offroad) : lerp(1.0, 0.985, s.offroad)) *
          (g.snow > 0 ? lerp(1, lerp(0.56, 0.84, s.winter || 0), g.snow) : 1);
      let mu =
        s.grip *
        (w.front ? 0.975 : 1.05) *
        S.grip *
        looseGrip *
        lerp(1, S.wet, wet) *
        (1 - 0.14 * hurtK) *
        clamp(1.05 - 0.1 * (F / w.load0 - 0.5), 0.72, 1.08);
      if (w.water > 0.05) mu *= 0.72;
      if (climb > 0) mu = Math.max(mu, lerp(mu, (slope + S.drag + 0.13) / driven, climb));
      const Fm = mu * F;
      const share = w.front ? s.split * 0.5 : (1 - s.split) * 0.5;
      let drive = (axleT * share * vmaxCut) / w.r;
      if (A.tcs > 0 && drive * Math.sign(ratio || 1) > 0) {
        const lim =
          Fm *
          (1 - (s.turnFirst ?? 0) * sat(Math.abs(inp) * 1.5) * (1 - sat(Math.abs(this.beta) * 3))) *
          lerp(
            1.6,
            w.front
              ? 0.9
              : lerp(
                  lerp(0.93, 0.64, sat((Math.abs(inp) - 0.2) * 1.5) * (1 - Math.min(1, A.drift * 1.3))),
                  1.12,
                  A.drift * sat(Math.abs(this.beta) * 4),
                ),
            A.tcs,
          );
        if (Math.abs(drive) > lim) drive = Math.sign(drive) * lim;
      }
      const bias = w.front ? s.brakeBias : 1 - s.brakeBias;
      let brake = brk * s.brakeG * m * GRAV * bias * 0.5;
      if (A.abs > 0) brake = Math.min(brake, Fm * lerp(1.5, 0.97, A.abs));
      let lock = 0;
      if (hand > 0.05 && !w.front) {
        brake = Math.max(brake, Fm * 0.72 * hand);
        lock = hand;
      }
      const roll2 = S.drag * F + (w.water > 0.05 ? Math.min(w.water, 0.8) * 900 * sat(av / 6) + w.water * av * 60 : 0);
      let resist = brake + roll2;
      const mc = F / GRAV;
      const stopF = ((Math.abs(vl) * mc) / dt) * 0.6;
      if (resist > stopF) resist = stopF;
      let long = drive - Math.sign(vl) * resist;
      const lx0 = Math.abs(long) / (Fm + 1e-3);
      const hold = Math.abs(vl) < 0.6 && thr < 0.02 && drive === 0 ? 1 : 0;
      let latK = 1;
      if (lx0 > 1) {
        long = Math.sign(long) * Fm * 0.94;
        latK = w.front ? 0.62 : lerp(0.52, 0.66, A.drift);
      } else latK = Math.sqrt(1 - 0.8 * lx0 * lx0);
      if (lock) latK *= lerp(1, 0.42, lock);
      if (!w.front && this.drifting > 0.05 && !lock)
        latK *=
          1 -
          (((s.split > 0.2 ? 0.34 : 0.46) * A.drift) / 0.6) * 0.8 * this.drifting * Math.max(thr, 0.25) * (1 - this._fast * 0.75);
      const pk0 = w.front ? front : (s.slipPeak ?? 0.112),
        pk = lerp(pk0, Math.max(pk0, 0.22), S.loose ? 1 : g.snow * 0.8);
      const alpha = Math.atan2(vs, Math.abs(vl) + 0.9);
      w.alpha = alpha;
      const a = alpha / pk;
      const shape =
        Math.abs(a) < 1
          ? 1.5 * a - 0.5 * a * a * a
          : Math.sign(a) * lerp(1, S.loose ? 0.95 : 0.885, sat((Math.abs(a) - 1) / 2.6));
      let lat = -shape * Fm * latK;
      const latStop = ((Math.abs(vs) * mc) / dt) * 0.55;
      if (Math.abs(lat) > latStop) lat = Math.sign(lat) * latStop;
      // wheel spin state, for sound, smoke and rpm
      const over2 = Math.abs(drive) - Fm * 0.98;
      if (over2 > 0 && !lock) w.slipV = Math.min(w.slipV + (over2 / 30) * dt * 6, 22) * 1;
      else w.slipV = damp(w.slipV, 0, 6, dt);
      const locked = brk > 0.1 && A.abs < 0.5 && brake > Fm * 1.02;
      w.omega = lock > 0.5 || (locked && av > 2) ? damp(w.omega, 0, 18, dt) : (vl + Math.sign(ratio || 1) * w.slipV) / w.r;
      w.ang += w.omega * dt;
      const slipL = Math.abs(w.omega * w.r - vl);
      w.slip = Math.sqrt(vs * vs + slipL * slipL * 0.6);
      w.skid = sat((Math.abs(a) - 1.05) * 0.9) * sat(Math.abs(vs) / 3.5) + sat(slipL / 7) * sat(slipL / (av * 0.12 + 2));
      w.skid = sat(w.skid);
      skid = Math.max(skid, w.skid);
      // apply above the contact patch: less body roll than reality, which keeps the car planted
      const kR = s.antiRoll ?? 0.55,
        kP = 0.45;
      const Lx = sx * lat,
        Ly = sy * lat,
        Lz = sz * lat;
      addF(Lx, Ly, Lz, cx + up[0] * s.cgH * kR, cy + up[1] * s.cgH * kR, cz + up[2] * s.cgH * kR);
      addF(dx * long, dy * long, dz * long, cx + up[0] * s.cgH * kP, cy + up[1] * s.cgH * kP, cz + up[2] * s.cgH * kP);
      if (hold) {
        /* parked cars must not creep */ this.vx *= 1 - 4 * dt;
        this.vz *= 1 - 4 * dt;
      }
    }
    this.contacts = on;
    this.slide = skid;
    // --- aero, gravity, water
    const rvx = this.vx - this.wind[0],
      rvz = this.vz - this.wind[1],
      ra = Math.sqrt(rvx * rvx + this.vy * this.vy + rvz * rvz);
    const D = 0.5 * RHO * s.cda * (1 + 0.35 * dmg.body) * ra;
    fx -= D * rvx;
    fy -= D * this.vy;
    fz -= D * rvz;
    const dyn = 0.5 * RHO * vF * Math.abs(vF);
    if (on > 0) {
      const most = s.pressMax ? s.pressMax * m * GRAV * 0.5 : Infinity, // wings that give way before the springs do
        df = Math.min(dyn * s.clF, most),
        dr = Math.min(dyn * s.clR, most);
      addF(-up[0] * df, -up[1] * df, -up[2] * df, fw[0] * q[0].pz, fw[1] * q[0].pz, fw[2] * q[0].pz);
      addF(-up[0] * dr, -up[1] * dr, -up[2] * dr, fw[0] * q[2].pz, fw[1] * q[2].pz, fw[2] * q[2].pz);
    }
    fy -= m * GRAV;
    this.inWater = Math.max(q[0].water, q[1].water, q[2].water, q[3].water);
    // --- yaw help: stability control and drift assist
    this.beta = spd > 3 && vF > 0 ? Math.atan2(vL, vF) : 0;
    if (on >= 2 && spd > 4) {
      const grip = on / 4;
      let M = 0;
      const ab = Math.abs(this.beta);
      const drifting =
        hand > 0.1 || (this.drifting > 0.3 ? ab > 0.13 && thr > 0.25 : ab > (loose ? 0.26 : 0.24) && thr > 0.55 && spd < 40);
      this.drifting = damp(this.drifting || 0, drifting ? 1 : 0, drifting ? 7 : 3.5, dt);
      this._fast = smooth(28, 48, spd);
      const E = A.esc * (1 - this.drifting * Math.min(1, A.drift * 1.5) * (1 - this._fast * 0.6));
      if (E > 0) {
        const lim = lerp(0.13, 0.085, this._fast);
        if (ab > lim) M += E * m * 6.4 * (this.beta - Math.sign(this.beta) * lim) * Math.min(spd, 60) * 0.34;
        M -= E * m * (1.1 + 2.2 * this._fast) * (yawRate - this._pathRate) * sat(ab * 4);
      }
      if (A.drift > 0 && this.drifting > 0.05) {
        // hold a slide near the angle the driver asks for
        const want = clamp(-inp * 0.5 + Math.sign(this.beta) * 0.3, -0.85, 0.85);
        const e = this.beta - want;
        M += A.drift * this.drifting * m * (3.4 * e * Math.min(spd, 32) * 0.16 - 2.1 * (yawRate - this._pathRate));
        if (thr > 0.2) {
          const push = A.drift * this.drifting * m * 1.15 * thr * sat(Math.abs(this.beta) * 1.6);
          fx += (this.vx / spd) * push;
          fz += (this.vz / spd) * push;
        }
        if (Math.abs(this.beta) > 1.05)
          M += A.drift * m * 3.2 * (this.beta - Math.sign(this.beta) * 1.05) * Math.min(spd, 30) * 0.3;
      }
      M *= grip;
      tx += up[0] * M;
      ty += up[1] * M;
      tz += up[2] * M;
      if (E > 0.3 && Math.abs(this.beta) > 0.2) {
        fx -= this.vx * m * 0.12 * E;
        fz -= this.vz * m * 0.12 * E;
      }
    } else this.drifting = damp(this.drifting || 0, 0, 5, dt);
    // --- body against the ground (rolls, nose dives)
    const hx = this.hw * 0.92,
      hz = this.hl * 0.95,
      lowY = -s.cgH + 0.16,
      topY = s.height - s.cgH - 0.05;
    let scrape = 0;
    if (on < 4 || up[1] < 0.9)
      for (let k = 0; k < 8; k++) {
        const lx = k & 1 ? hx : -hx,
          ly = k & 2 ? topY : lowY,
          lz = (k & 4 ? hz : -hz) * (k & 2 ? 0.55 : 1),
          lx2 = k & 2 ? lx * 0.72 : lx;
        const rx = R[0] * lx2 + R[1] * ly + R[2] * lz,
          ry = R[3] * lx2 + R[4] * ly + R[5] * lz,
          rz = R[6] * lx2 + R[7] * ly + R[8] * lz;
        const g = G.sample(this.x + rx, this.z + rz, this.y + ry + 0.4);
        const pen = (g.h - this.y - ry) * g.ny;
        if (pen <= 0) continue;
        const px = this.vx + this.wy * rz - this.wz * ry,
          py = this.vy + this.wz * rx - this.wx * rz,
          pz = this.vz + this.wx * ry - this.wy * rx;
        const vn = px * g.nx + py * g.ny + pz * g.nz;
        let N = m * (Math.min(pen, 0.4) * 130 - vn * 9);
        if (N < 0) N = 0;
        N = Math.min(N, m * 90);
        const tx0 = px - g.nx * vn,
          ty0 = py - g.ny * vn,
          tz0 = pz - g.nz * vn,
          tl = Math.sqrt(tx0 * tx0 + ty0 * ty0 + tz0 * tz0) || 1;
        const Fr = Math.min(N * 0.42, (tl * m) / dt / 10);
        addF(g.nx * N - (tx0 / tl) * Fr, g.ny * N - (ty0 / tl) * Fr, g.nz * N - (tz0 / tl) * Fr, rx, ry, rz);
        scrape = Math.max(scrape, Math.min(1, tl / 12));
        if (vn < -6) this._hurt(-vn * 0.5, lx2, lz, 'ground');
      }
    this.scrape = scrape;
    // --- integrate
    const oax = this.vx,
      oaz = this.vz;
    this.vx += (fx / m) * dt;
    this.vy += (fy / m) * dt;
    this.vz += (fz / m) * dt;
    const Tx = lf[0] * tx + lf[1] * ty + lf[2] * tz,
      Ty = up[0] * tx + up[1] * ty + up[2] * tz,
      Tz = fw[0] * tx + fw[1] * ty + fw[2] * tz;
    const ax = Tx / this.Ix,
      ay = Ty / this.Iy,
      az = Tz / this.Iz;
    this.wx += (lf[0] * ax + up[0] * ay + fw[0] * az) * dt;
    this.wy += (lf[1] * ax + up[1] * ay + fw[1] * az) * dt;
    this.wz += (lf[2] * ax + up[2] * ay + fw[2] * az) * dt;
    const dr = on ? 0.35 : 0.55;
    const k = 1 - dr * dt;
    this.wx *= k;
    this.wy *= k;
    this.wz *= k;
    const wl = Math.hypot(this.wx, this.wy, this.wz);
    if (wl > 9) {
      const c = 9 / wl;
      this.wx *= c;
      this.wy *= c;
      this.wz *= c;
    }
    if (!on || (s.steady && !loaded)) {
      // a wheel that only brushes the ground does not hold the car up
      this.air += dt;
      const lean = (input.steer || 0) * 0.5;
      this.wy += lean * dt;
      // Settle level while flying. With the driving aids on, a jump off a slanted road edge does not end on the roof.
      const pitch = fw[1] - clamp(this.vy / Math.max(12, spd), -0.4, 0.3) * 0.7,
        rollA = lf[1] + (up[1] < 0 ? Math.sign(lf[1] || 1) * 0.6 : 0),
        aid = 0.3 + 0.7 * A.esc,
        kp = (2.4 + 5 * aid) * dt,
        kr = (2.6 + 11 * aid) * dt,
        kd = 1 - (0.9 + 3 * aid) * dt;
      this.wx = (this.wx + lf[0] * pitch * kp - fw[0] * rollA * kr) * kd;
      this.wz = (this.wz + lf[2] * pitch * kp - fw[2] * rollA * kr) * kd;
      // and the nose keeps pointing where the car is going, unless it takes off sideways on purpose
      if (this.drifting < 0.3) this.wy = (this.wy + this.beta * 9 * aid * dt) * (1 - 2.4 * aid * dt);
    } else this.air = on >= 2 ? 0 : this.air;
    this._pathRate = spd > 4 ? clamp(((this.vz * oax - this.vx * oaz) / (spd * spd) / dt) * -1, -3, 3) : 0;
    this.accelLong = damp(this.accelLong, ((this.vx - oax) * fw[0] + (this.vz - oaz) * fw[2]) / dt, 9, dt);
    this.accelLat = damp(this.accelLat, ((this.vx - oax) * lf[0] + (this.vz - oaz) * lf[2]) / dt, 9, dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    const Q = this.q,
      h = dt * 0.5,
      [qx, qy, qz, qw] = Q;
    Q[0] += h * (this.wx * qw + this.wy * qz - this.wz * qy);
    Q[1] += h * (this.wy * qw + this.wz * qx - this.wx * qz);
    Q[2] += h * (this.wz * qw + this.wx * qy - this.wy * qx);
    Q[3] += h * (-this.wx * qx - this.wy * qy - this.wz * qz);
    const ql = 1 / Math.hypot(Q[0], Q[1], Q[2], Q[3]);
    Q[0] *= ql;
    Q[1] *= ql;
    Q[2] *= ql;
    Q[3] *= ql;
    this.setMatrix();
    // never sink through the ground, whatever happened above
    const gh = G.height(this.x, this.z, this.y);
    if (this.y < gh + s.cgH * 0.45) {
      this.y = gh + s.cgH * 0.45;
      if (this.vy < 0) this.vy *= -0.1;
    }
    this.flip = up[1] < 0.35 && spd < 4 ? this.flip + dt : 0;
    const lim = G.limit;
    if (lim) {
      if (Math.abs(this.x) > lim) {
        this.x = clamp(this.x, -lim, lim);
        this.vx *= -0.2;
      }
      if (Math.abs(this.z) > lim) {
        this.z = clamp(this.z, -lim, lim);
        this.vz *= -0.2;
      }
    }
  }
  _shift(d) {
    const n = this.spec.ratios.length;
    let g = this.gear + d;
    if (this.assists.auto) g = clamp(g, 1, n);
    else {
      if (g === 0 && d < 0 && this.gear === 1) g = this.fwd < 2 ? -1 : 1;
      if (g === 0 && d > 0) g = 1;
      g = clamp(g, -1, n);
    }
    if (g === this.gear) return;
    this.gear = g;
    this.shiftT = this.spec.curve === 'ev' ? 0.02 : (this.spec.shift ?? 0.16);
    this.shifted = d;
  }
  /** Impulse at a world-space contact in the ground plane. n points away from the obstacle. invM is the other body's inverse mass. */
  impulse(cx, cz, nx, nz, other = null, e = 0.18, mu = 0.22) {
    const rx = cx - this.x,
      rz = cz - this.z;
    const im = 1 / this.spec.mass,
      ii = 1 / this.Iy;
    let vx = this.vx + this.wy * rz,
      vz = this.vz - this.wy * rx,
      im2 = 0,
      ii2 = 0,
      ox = 0,
      oz = 0;
    if (other) {
      ox = cx - other.x;
      oz = cz - other.z;
      im2 = 1 / other.spec.mass;
      ii2 = 1 / other.Iy;
      vx -= other.vx + other.wy * oz;
      vz -= other.vz - other.wy * ox;
    }
    const vn = vx * nx + vz * nz;
    if (vn > 0) return 0;
    const rn = rz * nx - rx * nz,
      on = oz * nx - ox * nz;
    const j = (-(1 + e) * vn) / (im + rn * rn * ii + im2 + on * on * ii2);
    const txx = vx - nx * vn,
      tzz = vz - nz * vn,
      tl = Math.hypot(txx, tzz);
    let jx = nx * j,
      jz = nz * j;
    if (tl > 0.01) {
      const jt = Math.min(mu * j, tl / (im + im2) / 3);
      jx -= (txx / tl) * jt;
      jz -= (tzz / tl) * jt;
    }
    this.vx += jx * im;
    this.vz += jz * im;
    this.wy += (rz * jx - rx * jz) * ii * 0.8;
    if (other) {
      other.vx -= jx * im2;
      other.vz -= jz * im2;
      other.wy -= (oz * jx - ox * jz) * ii2 * 0.8;
      const dv2 = j * im2;
      if (dv2 > 0.8) other._hurt(dv2, ox * other.R[0] + oz * other.R[6], ox * other.R[2] + oz * other.R[8], 'car', cx, cz);
    }
    const dv = j * im;
    if (dv > 0.6)
      this._hurt(dv, rx * this.R[0] + rz * this.R[6], rx * this.R[2] + rz * this.R[8], other ? 'car' : 'wall', cx, cz);
    return dv;
  }
  _hurt(dv, lx, lz, kind, cx, cz) {
    const d = this.damage,
      k = (this.damageScale ?? 1) * Math.max(0, dv - 2.2) * 0.022;
    if (this.onHit) this.onHit({ dv, lx, lz, kind, x: cx, z: cz });
    if (k <= 0) return;
    const front = lz > this.hl * 0.45,
      rear = lz < -this.hl * 0.45;
    d.body = sat(d.body + k);
    if (front) {
      d.front = sat(d.front + k * 1.6);
      d.engine = sat(d.engine + k * 0.75);
      d.steering = sat(d.steering + k * 0.45);
    }
    if (rear) d.rear = sat(d.rear + k * 1.6);
    if (lx > this.hw * 0.4) d.left = sat(d.left + k * 1.4);
    if (lx < -this.hw * 0.4) d.right = sat(d.right + k * 1.4);
    if (!front && !rear) {
      d.suspension = sat(d.suspension + k * 0.8);
      d.steering = sat(d.steering + k * 0.35);
    }
    if (!this.pull) this.pull = (lx > 0 ? 1 : -1) * 0.05;
  }
  repair() {
    for (const k in this.damage) this.damage[k] = 0;
    this.pull = 0;
  }
}
export function qmul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}
