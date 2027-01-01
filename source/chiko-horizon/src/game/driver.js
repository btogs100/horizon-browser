// Racing line, speed profile and the driver that follows them. Used by rivals, the autopilot and the headless tests.
import { clamp, sat, lerp, wrapPi, smooth } from '../core/math.js';
import { RouteTracker } from '../world/roads.js';
import { SURF } from '../world/world.js';

/** Bends a center-line toward the fastest path that still fits between the road edges. */
export function racingLine(pts, closed, margin = 1.6, iters = 260) {
  const n = pts.length,
    X = new Float64Array(n),
    Z = new Float64Array(n),
    nx = new Float64Array(n),
    nz = new Float64Array(n),
    off = new Float64Array(n),
    lim = new Float64Array(n);
  const m = closed ? n - 1 : n;
  const ix = closed ? (i) => ((i % m) + m) % m : (i) => clamp(i, 0, n - 1);
  for (let i = 0; i < n; i++) {
    const a = pts[ix(i - 1)],
      b = pts[ix(i + 1)];
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz) || 1;
    nx[i] = -dz / l;
    nz[i] = dx / l;
    X[i] = pts[i].x;
    Z[i] = pts[i].z;
    // keep clear of lamp posts and corners of houses in town, and of the drop beside a mountain track
    lim[i] = Math.max(0.2, pts[i].half - margin - (pts[i].town ? 0.75 : 0) - (pts[i].cut || 0));
  }
  for (let it = 0; it < iters; it++) {
    const k = it < iters * 0.3 ? 5 : it < iters * 0.65 ? 3 : 1;
    for (let i = 0; i < m; i++) {
      if (!closed && (i < k || i >= n - k)) continue;
      const a = ix(i - k),
        b = ix(i + k);
      const mx = (X[a] + X[b]) * 0.5 - X[i],
        mz = (Z[a] + Z[b]) * 0.5 - Z[i];
      const mid = -(pts[i].side || 0);
      off[i] = clamp(off[i] + (mx * nx[i] + mz * nz[i]) * 0.55, mid - lim[i], mid + lim[i]);
      X[i] = pts[i].x + nx[i] * off[i];
      Z[i] = pts[i].z + nz[i] * off[i];
    }
  }
  if (closed) {
    X[n - 1] = X[0];
    Z[n - 1] = Z[0];
    off[n - 1] = off[0];
  }
  const line = [];
  for (let i = 0; i < n; i++)
    line.push({
      x: X[i],
      y: pts[i].y,
      z: Z[i],
      half: pts[i].half,
      off: off[i],
      surf: pts[i].surf,
      cut: pts[i].cut,
      side: pts[i].side || 0,
      town: pts[i].town,
    });
  return line;
}

/** Highest sensible speed at each point for a given car and grip level. */
export function speedProfile(line, closed, spec, grip = (p) => 1, skill = 1) {
  const n = line.length,
    v = new Float32Array(n),
    mus = new Float32Array(n),
    kaps = new Float32Array(n),
    m = closed ? n - 1 : n;
  const ix = closed ? (i) => ((i % m) + m) % m : (i) => clamp(i, 0, n - 1);
  const g = 9.81 * 1.08;
  for (let i = 0; i < n; i++) {
    const k = 2,
      a = line[ix(i - k)],
      b = line[i],
      c = line[ix(i + k)];
    const A = Math.hypot(b.x - a.x, b.z - a.z),
      B = Math.hypot(c.x - b.x, c.z - b.z),
      C = Math.hypot(c.x - a.x, c.z - a.z);
    const ar = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) * 0.5;
    const kap = ar > 1e-6 ? (4 * ar) / (A * B * C) : 1e-6;
    let mu = spec.grip * grip(b) * skill * 0.87;
    mus[i] = mu * g;
    kaps[i] = kap;
    const a3 = line[ix(i - 3)],
      c3 = line[ix(i + 3)];
    const crest = clamp(
      (2 * b.y - a3.y - c3.y) / (Math.hypot(b.x - a3.x, b.z - a3.z) * Math.hypot(c3.x - b.x, c3.z - b.z) + 0.1),
      -0.002,
      0.02,
    );
    const down = (0.5 * 1.2 * (spec.clF + spec.clR)) / spec.mass;
    const den = kap + mu * (crest * 1.1 - down);
    let vv = den > 1e-5 ? Math.sqrt((mu * g) / den) : 140;
    vv *= 1 - (b.town ? 0.2 : 0.13) * smooth(0.03, 0.09, kap); // hairpins are sharper than their samples
    v[i] = Math.min(vv, spec.vmax * 1.02);
  }
  const brakeA = (i) => Math.min(spec.brakeG * 11.2, spec.grip * grip(line[i]) * 11.2) * (line[i].town ? 0.62 : 0.72) * skill;
  const far = (a, b) => Math.hypot(b.x - a.x, b.z - a.z),
    air = new Uint8Array(n);
  // slow down early enough for whatever comes next
  const slowDown = () => {
    for (let pass = 0; pass < (closed ? 2 : 1); pass++)
      for (let i = m - 1; i >= 0; i--) {
        const j = ix(i + 1);
        if (j === i) continue;
        const ds = far(line[i], line[j]);
        const grade = (line[j].y - line[i].y) / Math.max(ds, 0.1);
        const use = Math.min(1, (v[j] * v[j] * kaps[i]) / mus[i]);
        const a = air[i] ? 0.2 : Math.max(1.5, brakeA(i) * Math.sqrt(1 - use * use * 0.92) + grade * 11);
        v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * a * ds));
      }
  };
  slowDown();
  // Over a crest the car may take off. In the air it neither brakes nor turns, so there is no jumping into a bend.
  for (let k = 0; k < 14; k++) {
    let again = false;
    air.fill(0);
    for (let i = 1; i < m - 1; i++) {
      const p = line[i],
        q = line[ix(i - 1)],
        up = (p.y - q.y) / Math.max(far(q, p), 0.1);
      let d = 0,
        turn = 0,
        miss = 0,
        end = i;
      for (let c = i + 1; c < i + 14 && (closed || c < n); c++) {
        const w = line[ix(c)],
          ds = far(line[ix(c - 1)], w);
        d += ds;
        if (p.y + up * d - (g * d * d) / (2 * v[i] * v[i]) - w.y < 0.3) break;
        turn += kaps[ix(c)] * ds;
        miss += turn * ds;
        end = c;
      }
      if (end === i) continue;
      for (let c = i; c <= end; c++) air[ix(c)] = 1;
      if (miss > 1.6) {
        v[i] *= 0.95;
        again = true;
      }
    }
    slowDown();
    if (!again && k > 1) break;
  }
  if (closed) v[n - 1] = v[0];
  return v;
}

const SURF_GRIP = [1, 0.88, 0.76];
export const AI_ASSISTS = { steer: 1, tcs: 1, abs: 1, esc: 1, drift: 0, auto: true };

export class Driver {
  /** route: {pts, closed}. opts: skill 0.75..1.05, wet, offroad (use loose-surface grip everywhere) */
  constructor(veh, route, opts = {}) {
    this.v = veh;
    this.route = route;
    this.skill = opts.skill ?? 0.95;
    this.opts = opts;
    this.line = opts.line || racingLine(route.pts, route.closed, 1.15 + veh.spec.width / 2);
    this.trk = new RouteTracker(this.line, route.closed);
    this.setGrip(opts.wet || 0);
    this.hint = null;
    this.lane = opts.lane || 0;
    this.want = 0;
    this.gap = null;
    this.nose = 0;
    this.crawl = 0;
    this.stuck = 0;
    this.input = { steer: 0, throttle: 0, brake: 0, hand: 0, analog: true };
    this.wob = opts.wob ?? Math.random() * 10;
    this.t = 0;
    this.pace = 1;
    this.reverseT = 0;
    this.s = 0;
  }
  setGrip(wet) {
    const o = this.v.spec.offroad,
      wetK = lerp(1, 0.8, wet);
    const G = this.opts.ground,
      win = this.v.spec.winter || 0;
    if (G)
      for (const p of this.line) {
        // what the course is covered with today
        const s = G.sample(p.x, p.z, p.y + 0.5, false);
        p.sn = s.s === SURF.snow ? 1 : s.snow;
        p.ice = s.s === SURF.ice ? 1 : 0;
      }
    this.gripAt = (p) =>
      p.ice
        ? 0.32 * lerp(1, 1.62, win)
        : p.sn > 0.9 && this.opts.offroad
          ? 0.47 * lerp(1, 1.42, win)
          : (p.surf === 2 || this.opts.offroad
              ? (this.opts.offroad ? 0.66 : 0.74) * lerp(0.86, 1.2, o)
              : SURF_GRIP[p.surf ?? 0]) *
            wetK *
            (p.sn ? lerp(1, lerp(0.54, 0.82, win), p.sn) : 1);
    this.prof = speedProfile(this.line, this.route.closed, this.v.spec, this.gripAt, this.skill);
    const L = this.line,
      n = L.length,
      m = this.route.closed ? n - 1 : n,
      ix = this.route.closed ? (i) => ((i % m) + m) % m : (i) => clamp(i, 0, n - 1);
    const k = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = L[ix(i - 2)],
        b = L[i],
        c = L[ix(i + 2)];
      const h0 = Math.atan2(b.x - a.x, b.z - a.z),
        h1 = Math.atan2(c.x - b.x, c.z - b.z);
      k[i] = wrapPi(h1 - h0) / Math.max(1, (Math.hypot(b.x - a.x, b.z - a.z) + Math.hypot(c.x - b.x, c.z - b.z)) / 2);
    }
    this.kap = k;
  }
  _kappa(s) {
    const p = this.trk.at(s);
    const i = p.i,
      j = Math.min(i + 1, this.kap.length - 1);
    const t = clamp(
      ((((s % this.trk.len) + this.trk.len) % this.trk.len) - this.trk.s[i]) / Math.max(0.1, this.trk.s[j] - this.trk.s[i]),
      0,
      1,
    );
    return lerp(this.kap[i], this.kap[j], t);
  }
  /**
   * Things in the road that a racing car cannot follow: traffic, wrecks, a pile-up. Weighs every line across the road and takes the
   * freest one, with a liking for the line already chosen, so that nobody dithers between two sides.
   * `want` is where the car would like to be, `at` where it is and `mid` the middle of the road, all measured from the course.
   */
  _gap(still, want, at, room, mid, dt) {
    const v = this.v,
      B = [];
    for (let i = 0; i < still.length; i += 3) {
      const o = still[i],
        a = still[i + 1],
        clos = still[i + 2],
        p = this.trk.at(this.s + a),
        along = Math.min(1, Math.abs(o.R[2] * p.tx + o.R[8] * p.tz)),
        cross = Math.sqrt(1 - along * along);
      const c = this.line[p.i].off + (o.z - p.z) * p.tx - (o.x - p.x) * p.tz;
      if (Math.abs(c) > p.half + 4) continue;
      B.push({
        c,
        a: a - o.hl * along - o.hw * cross - v.hl,
        w: o.hw * along + o.hl * cross + v.hw,
        k: clamp(1.7 - (a / clos) * 0.45, 0.3, 1),
        clos,
      });
    }
    let best = 1e9,
      to = want;
    for (let i = -8; i <= 8; i++) {
      const l = mid + (room * i) / 8;
      let cost = Math.abs(l - want) * 0.14 + Math.abs(l - at) * 0.1 + (this.gap == null ? 0 : Math.abs(l - this.gap) * 0.5);
      for (const b of B) {
        const over = b.w + 0.55 - Math.abs(l - b.c);
        if (over > 0) cost += (1.2 + over * 4) * b.k;
      }
      if (cost < best) {
        best = cost;
        to = l;
      }
    }
    this.gap = to;
    // no faster than it takes to move over
    let vt = 1e9;
    for (const b of B) {
      if (Math.abs(at - b.c) > b.w + 0.2 || b.a > b.clos * 4) continue;
      if (b.a < 0.7 && v.speed < 7) this.nose += 2 * dt; // pushing it along: back off first
      const over = Math.abs(to - at),
        free = Math.abs(to - b.c) > b.w;
      vt = Math.min(vt, Math.max(free ? 4 : 2, v.fwd - b.clos + Math.max(0, b.a - 1) / (0.35 + over / 2.6)));
    }
    return { to, v: vt };
  }
  update(dt, others = []) {
    const v = this.v,
      I = this.input;
    this.t += dt;
    const loc = this.trk.locate(v.x, v.z, this.hint, this.hint == null ? 0 : 16);
    this.hint = loc.i;
    this.loc = loc;
    this.s = loc.s;
    const spd = Math.max(v.speed, 1);
    // traffic and rivals ahead: pick a side
    let avoid = 0,
      slow = 1e9;
    const still = this._still || (this._still = []);
    still.length = 0;
    for (const o of others) {
      if (o === v) continue;
      const dx = o.x - v.x,
        dz = o.z - v.z;
      const ahead = dx * v.R[2] + dz * v.R[8],
        side = dx * v.R[0] + dz * v.R[6];
      const osp = o.fwd !== undefined ? o.vx * v.R[2] + o.vz * v.R[8] : 0;
      const clos = v.fwd - osp;
      const reach = 7 + clamp(clos, 0, 40) * 1.5;
      if ((o.everyday || osp < 4) && clos > -1 && ahead > -v.hl - o.hl && ahead < 16 + clos * 2 && Math.abs(side) < 16) {
        still.push(o, Math.max(0, ahead), Math.max(1, clos));
        continue;
      }
      if (ahead > -1 && ahead < reach && Math.abs(side) < (o.hw || 1) + v.hw + 1.1) {
        avoid += (side >= 0 ? 1 : -1) * (1 - ahead / (reach + 1)) * 3.4;
        if (ahead < 7 + clos * 0.75 && Math.abs(side) < (o.hw || 1) + v.hw * 0.8 && clos > 0)
          slow = Math.min(slow, Math.max(osp + ahead * 0.5 - 2, 3));
      }
    }
    this.want = lerp(this.want, clamp(avoid, -4, 4), 1 - Math.exp(-dt * (avoid ? 4 : 1.2))); // +x is left, so a car on the left pushes us right
    // steering: ask for the lateral acceleration that follows the line's curvature and closes the error
    const Ls = 2 + spd * 0.13,
      tp = this.trk.at(loc.s + Ls),
      base = this.line[tp.i];
    let lat = this.lane * 0.6 + this.want + Math.sin(this.t * 0.35 + this.wob) * 0.35 * (1.06 - this.skill) * 6;
    const room = Math.max(0.3, tp.half - v.hw - 0.4 - (base.cut || 0));
    lat = clamp(base.off + lat, -room - base.side, room - base.side);
    if (still.length) {
      const g = this._gap(still, lat, loc.lat + base.off, room, -base.side, dt);
      lat = g.to;
      slow = Math.min(slow, g.v);
    } else this.gap = null;
    lat -= base.off;
    const yaw = v.yaw,
      vdir = v.speed > 5 ? Math.atan2(v.vx, v.vz) : yaw;
    const pdir = Math.atan2(tp.tx, tp.tz);
    const kap = this._kappa(loc.s + Ls);
    const herr = wrapPi(pdir - vdir - (kap + this._kappa(loc.s)) * 0.5 * Ls);
    const e = loc.lat - lat; // e > 0: too far right
    const kp = lerp(2.6, 1.5, sat(spd / 60)),
      kv = lerp(2.6, 2.1, sat(spd / 60));
    let err = herr,
      st;
    const want = spd * spd * kap + clamp(e * kp, -7, 7) + kv * spd * Math.sin(clamp(herr, -1.2, 1.2)) * 0.95;
    const sp = v.spec,
      grip = this.gripAt(base) * sp.grip * (11 + (0.6 * (sp.clF + sp.clR) * spd * spd) / sp.mass);
    const loose = base.surf === 2 || this.opts.offroad || base.ice ? 1 : (base.sn || 0) * 0.8;
    const pk = lerp(sp.slipPeak ?? 0.112, 0.22, loose),
      kin = pk / (pk * (1.12 + 0.25 * loose) + (sp.wheelbase * 11.2 * sp.grip * 0.9) / Math.max(25, spd * spd));
    const r = clamp(want / grip, -1.25, 1.25);
    st = Math.sign(r) * (Math.abs(r) < 0.985 ? 2 * Math.sin(Math.asin(Math.min(1, Math.abs(r))) / 3) * kin : 1); // inverse of the tire curve
    const slowK = Math.abs(herr) > 0.8 ? 1 : 1 - smooth(10, 17, spd);
    if (slowK > 0) {
      // look less far ahead in tight corners, or the car cuts across the pavement
      const g = this.trk.at(loc.s + (5.5 + spd * 0.42) * (1 - 0.4 * smooth(0.03, 0.1, Math.abs(kap))) + Math.abs(e) * 0.6);
      const gx = g.x - g.tz * lat,
        gz = g.z + g.tx * lat;
      const ddx = gx - v.x,
        ddz = gz - v.z;
      err = wrapPi(Math.atan2(ddx, ddz) - yaw);
      const k = (2 * Math.sin(clamp(err, -1.5, 1.5))) / Math.max(3, Math.hypot(ddx, ddz));
      const yr = v.wx * v.R[1] + v.wy * v.R[4] + v.wz * v.R[7];
      const s1 = clamp((Math.atan(k * v.spec.wheelbase * 1.25) / v.spec.lock) * (1 + spd * 0.05) + (k * spd - yr) * 0.12, -1, 1);
      st = lerp(st, Math.abs(err) > 1.4 ? Math.sign(err) : s1, slowK);
    }
    I.steer = clamp(st, -1, 1);
    // speed
    const ahead = tp.i;
    let vt = this.prof[ahead] * this.pace;
    if (Math.abs(loc.lat) > tp.half + 2) vt = Math.min(vt, 17);
    vt = Math.min(vt, slow);
    if (Math.abs(e) > 1.3 && Math.abs(st) > 0.95) vt *= 0.9;
    if (Math.abs(err) > 0.7) vt = Math.min(vt, 9);
    if (this.stopAt != null) vt = Math.min(vt, Math.sqrt(Math.max(0, this.stopAt - loc.s) * 11));
    const ev = vt - v.fwd;
    I.throttle = clamp(ev * 0.55 + 0.12, 0, 1) * clamp(1.3 - Math.abs(v.beta) * 2.4, 0.12, 1);
    I.brake = ev < -1.2 ? clamp(-ev * 0.2, 0, 1) : 0;
    if (this.stopAt != null && this.stopAt - loc.s < 6) {
      I.brake = v.speed > 0.8 ? 1 : 0;
      I.throttle = 0;
      this.stuck = 0;
    }
    if (I.brake > 0) I.throttle = 0;
    I.hand = this.stopAt != null && v.speed < 1.2 ? 1 : 0;
    // stuck handling: back out for a moment, then ask to be put back on the road
    if (v.speed < 1.6 && !v.locked && !(this.stopAt - loc.s < 20)) this.stuck += dt;
    else this.stuck = Math.max(0, this.stuck - dt * 2);
    this.nose = Math.max(0, this.nose - dt);
    if (this.stuck > 1.8 && this.reverseT <= 0) this.reverseT = 1.5;
    else if (this.nose > 0.7 && this.reverseT <= 0) {
      this.reverseT = 1.1;
      this.nose = 0;
    }
    if (this.reverseT > 0) {
      this.reverseT -= dt;
      I.throttle = 0;
      I.brake = 1;
      I.steer = -I.steer;
      if (this.reverseT <= 0) this.stuck = 0.6;
      this.backs = (this.backs || 0) + dt;
    } else if (this.stuck === 0) this.backs = 0;
    // far from the course: do not wander about in the scenery
    this.lost = loc.d > base.half + 11 && !(this.stopAt != null) ? (this.lost || 0) + dt : 0;
    // scraping along something without getting anywhere
    this.crawl = v.speed < 4 && !v.locked && !(this.stopAt - loc.s < 40) ? this.crawl + dt : Math.max(0, this.crawl - dt * 3);
    this.needsReset = this.lost > 2.2 || v.flip > 1.5 || (this.backs || 0) > 2.6 || this.crawl > 6.5 || v.inWater > 1.4;
    return I;
  }
}
