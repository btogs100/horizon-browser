// "Flavor": style points for driving with a little seasoning. Chains grow while you keep going and are banked when you calm down.
import { clamp, sat } from '../core/math.js';
export const SKILLS = {
  drift: 'Drift',
  air: 'Air time',
  near: 'Close shave',
  speed: 'Flat out',
  smash: 'Demolition',
  slip: 'Slipstream',
  hand: 'Handbrake turn',
};
export class Skills {
  constructor() {
    this.reset();
    this.on = {};
    this.near = new Map();
    this.t = 0;
  }
  reset() {
    this.score = 0;
    this.mult = 1;
    this.kinds = new Set();
    this.idle = 0;
    this.label = '';
    this.cur = 0;
    this.drift = 0;
    this.airT = 0;
    this.fast = 0;
    this.slip = 0;
    this.active = false;
  }
  add(kind, pts, label) {
    if (pts <= 0) return;
    this.score += pts;
    this.kinds.add(kind);
    this.mult = Math.min(6, 1 + (this.kinds.size - 1) * 0.5 + Math.min(2, this.score / 2500));
    this.idle = 0;
    this.label = label || SKILLS[kind];
    this.active = true;
    this.flash = 1;
  }
  /** v = the player's vehicle, others = traffic and rival bodies */
  update(dt, v, others) {
    this.t += dt;
    const sp = v.speed,
      ab = Math.abs(v.beta);
    let busy = false;
    if (v.contacts > 2 && sp > 8 && ab > 0.22 && ab < 1.5) {
      this.drift += dt;
      const k = sat((ab - 0.2) * 2) * sp * dt * 5;
      if (this.drift > 0.45) {
        this.add('drift', k);
        this.stats && (this.stats.drift += sp * dt);
      }
      busy = true;
    } else this.drift = 0;
    if (v.air > 0.35 && sp > 8) {
      this.airT = v.air;
      busy = true;
    } else if (this.airT > 0) {
      if (v.contacts > 2) {
        this.add('air', this.airT * 260);
        if (this.stats) this.stats.air = Math.max(this.stats.air, this.airT);
        this.airT = 0;
      }
    }
    if (sp > 58) {
      this.fast += dt;
      if (this.fast > 1.5) this.add('speed', dt * 90);
      busy = true;
    } else this.fast = 0;
    let slip = false;
    for (const o of others) {
      if (o === v) continue;
      const dx = o.x - v.x,
        dz = o.z - v.z,
        d2 = dx * dx + dz * dz;
      if (d2 > 900) {
        this.near.delete(o);
        continue;
      }
      const f = dx * v.R[2] + dz * v.R[8],
        s = Math.abs(dx * v.R[0] + dz * v.R[6]);
      if (f > 4 && f < 24 && s < 1.4 && sp > 25 && (o.fwd ?? 0) > 15) slip = true;
      const gap = s - (o.hw || 1) - v.hw;
      const st = this.near.get(o);
      if (Math.abs(f) < 3 && gap > 0.05 && gap < 1.25) {
        const rel = Math.hypot((o.vx || 0) - v.vx, (o.vz || 0) - v.vz);
        if (rel > 11 && !st) this.near.set(o, { t: this.t, rel, gap });
      } else if (st && this.t - st.t > 0.35 && !st.done) {
        st.done = true;
        this.add('near', clamp(st.rel * 7, 60, 380));
        if (this.stats) this.stats.near++;
        this.on.near && this.on.near();
      } else if (st && st.done && this.t - st.t > 3) this.near.delete(o);
    }
    if (slip) {
      this.slip += dt;
      if (this.slip > 1) {
        this.add('slip', dt * 60);
        busy = true;
      }
    } else this.slip = 0;
    this.slipping = slip;
    if (this.flash > 0) this.flash -= dt * 4;
    if (this.active) {
      this.idle = busy ? 0 : this.idle + dt;
      if (this.idle > 2.6) this.bank();
    }
  }
  /** A real crash loses the chain; brushing something only ends it. */
  crash(dv) {
    if (!this.active) return;
    if (dv > 5) {
      this.on.lost && this.on.lost(Math.round(this.score * this.mult));
      this.reset();
    }
  }
  hold() {
    this.near.clear();
    if (this.active) this.bank();
  }
  bank() {
    const p = Math.round(this.score * this.mult);
    this.reset();
    if (p >= 60) this.on.bank && this.on.bank(p);
    return p;
  }
}
