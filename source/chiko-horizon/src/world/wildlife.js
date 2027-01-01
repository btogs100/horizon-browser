// Kangaroos, emus, sheep, cows, camels, crocodiles and birds. Herds only exist while somebody is near. Nobody can be hit: whoever is in
// the way of a car jumps aside, runs off a little and comes back when it is quiet.
import { rng, clamp, wrapPi } from '../core/math.js';
import { freeSpot } from './spots.js';

/** still = standing, run = pictures of the run in turn, v = speed, hop = height of a leap, beat = pictures a second, near = flight distance */
const BEASTS = {
  roo: { still: 'roo', run: ['roohop', 'roo'], v: 11, hop: 0.75, beat: 4.6, near: 30, s: [0.85, 1.25], gap: 4 },
  emu: { still: 'emu', run: ['emurun', 'emurun2'], v: 11.5, hop: 0.12, beat: 6, near: 32, s: [0.9, 1.15], gap: 3.4 },
  sheep: { still: 'sheep', run: ['sheep'], v: 6.4, hop: 0.2, beat: 5, near: 24, s: [0.85, 1.1], gap: 2.2 },
  cow: { still: 'cow', run: ['cow'], v: 5.2, hop: 0.12, beat: 4, near: 16, s: [0.95, 1.2], gap: 4.6 },
  camel: { still: 'camel', run: ['camel'], v: 7, hop: 0.16, beat: 3.4, near: 20, s: [0.95, 1.15], gap: 5 },
  croc: { still: 'croc', run: ['croc'], v: 5, hop: 0, beat: 1, near: 18, s: [0.8, 1.2], gap: 5 },
  pelican: { still: 'pelican', run: ['pelican'], v: 4.4, hop: 0.3, beat: 5, near: 18, s: [0.95, 1.2], gap: 2.4 },
  galah: { still: 'galahdn', run: ['galahup', 'galahdn'], fly: true, v: 13, beat: 13, near: 38, s: [1.0, 1.25], gap: 1.6 },
  cocky: { still: 'cockydn', run: ['cockyup', 'cockydn'], fly: true, v: 12, beat: 11, near: 38, s: [1.2, 1.5], gap: 1.7 },
};
const SEE = 340;

export class Wildlife {
  /** @param herds [[kind, x, z, animals], ...] from tools/bake-places.mjs. @param pens [[x, z, kind], ...] at the fair */
  constructor(places, herds, pens = []) {
    const E = places.e,
      R = rng(E.entry.region.seed + 31);
    Object.assign(this, { places, props: places.props, G: E.ground, t: 0 });
    this.herds = herds.map(([kind, x, z, n]) => ({ kind, x, z, n, seed: R() * 1e6, list: null }));
    // the petting zoo at the fair
    for (const [x, z, kind] of pens)
      this.herds.push({ kind, x, z, n: kind === 'camel' || kind === 'cow' ? 2 : 4, seed: R() * 1e6, list: null, pen: 2.6 });
    this.signs();
    E.systems.push(this);
  }
  /** Yellow diamonds a little before the places where animals like to cross. */
  signs() {
    const R = this.places.e.roads,
      side = this.places.e.entry.region.drive === 'left' ? -1 : 1;
    const SIGN = { roo: 'signroo', emu: 'signemu', camel: 'signcamel', cow: 'signwombat', sheep: 'signwombat' };
    for (const h of this.herds) {
      if (!SIGN[h.kind] || h.pen) continue;
      const q = R.query(h.x, h.z, null, {});
      let best = q.e ? { e: q.e, s: q.e.s[q.i], d: q.d } : null;
      if (!best)
        for (const e of R.edges) {
          if (e.town || e.cls === 'runway') continue;
          for (let i = 0; i < e.n; i += 6) {
            const d = Math.hypot(e.x[i] - h.x, e.z[i] - h.z);
            if (d < 100 && (!best || d < best.d)) best = { e, s: e.s[i], d };
          }
        }
      if (!best || best.e.town) continue;
      for (const dir of [1, -1]) {
        const s = best.s - dir * 70;
        if (s < 20 || s > best.e.len - 20) continue;
        const p = R.at(best.e, s, {}),
          o = best.e.half + 2.1,
          x = p.x - p.tz * o * dir * side,
          z = p.z + p.tx * o * dir * side;
        if (best.e.br[p.i] || !freeSpot(this.places, x, z, 1.4) || this.places.onTrack(x, z)) continue;
        const y = this.G.height(x, z, p.y);
        if (Math.abs(y - p.y) > 1.6) continue;
        this.places.put(SIGN[h.kind], x, z, (Math.atan2(-p.tx * dir, -p.tz * dir) * 180) / Math.PI, 1, { y });
      }
    }
  }
  wake(h) {
    const K = BEASTS[h.kind],
      R = rng(h.seed);
    h.list = [];
    for (let i = 0; i < h.n; i++) {
      const a = i * 2.4 + R(),
        r = h.pen ? h.pen * Math.sqrt((i + 0.4) / h.n) : K.gap * Math.sqrt(i + 0.5) * R.range(0.8, 1.2),
        x = h.x + Math.sin(a) * r,
        z = h.z + Math.cos(a) * r,
        s = R.range(...K.s);
      const y = this.G.height(x, z);
      if (!h.pen && !K.still.startsWith('croc') && this.G.waterAt(x, z) > y - 0.1) continue;
      const p = this.props.add(K.still, { x, y, z, yaw: R() * 6.283, s, dyn: true });
      h.list.push({
        p,
        K,
        hx: x,
        hz: z,
        x,
        z,
        y,
        yaw: p.yaw,
        want: p.yaw,
        v: 0,
        ph: R() * 6,
        calm: R() * 5,
        state: 'still',
        alt: 0,
        up: 0,
        type: K.still,
      });
    }
  }
  sleep(h) {
    for (const a of h.list) this.props.remove(a.p);
    h.list = null;
  }
  /** Tells whoever listens that a flock has taken off. */
  update(dt, cam) {
    if (dt <= 0) return;
    this.t += dt;
    const eye = cam.position,
      T = this.threats || [];
    for (const h of this.herds) {
      const d = Math.hypot(h.x - eye.x, h.z - eye.z);
      if (!h.list) {
        if (d < SEE) this.wake(h);
        else continue;
      } else if (d > SEE + 90) {
        this.sleep(h);
        continue;
      }
      let scared = false;
      for (const a of h.list) {
        const K = a.K;
        if (!h.pen)
          for (const c of T) {
            const dx = a.x - c.x,
              dz = a.z - c.z,
              q = dx * dx + dz * dz,
              v = Math.hypot(c.vx, c.vz);
            if (q > K.near * K.near * (0.3 + Math.min(1.6, v * 0.05))) continue;
            if (v < 2 && q > 36) continue;
            // away from the car and out of its way
            const l = Math.sqrt(q) || 1,
              side = v > 1 ? (dx * c.vz - dz * c.vx >= 0 ? 1 : -1) : 0,
              ux = dx / l + (v > 1 ? (c.vz / v) * side * 1.4 : 0),
              uz = dz / l - (v > 1 ? (c.vx / v) * side * 1.4 : 0);
            a.want = Math.atan2(ux, uz) + Math.sin(a.ph * 7) * 0.3;
            const near = q < 40 && v > 3;
            if (a.state === 'still' || near) {
              scared ||= a.state === 'still';
              a.state = 'run';
              a.calm = 2.4 + (a.ph % 2);
              if (near) {
                // too close for good manners: one big leap to the side
                a.x += (c.vz / v) * side * dt * 16;
                a.z -= (c.vx / v) * side * dt * 16;
                a.up = Math.max(a.up, 0.6);
              }
            }
          }
        this.move(a, h, dt);
      }
      if (scared && this.t - (h.said || -9) > 7) {
        h.said = this.t;
        // the whole herd has noticed
        for (const a of h.list)
          if (a.state === 'still') {
            a.state = 'run';
            a.calm = 1.6 + (a.ph % 2);
            a.want = h.list[0].want + Math.sin(a.ph * 5) * 0.5;
          }
        this.onSpook?.(h.kind, h.x, eye.y, h.z, d);
      }
    }
  }
  move(a, h, dt) {
    const K = a.K,
      p = a.p,
      G = this.G;
    a.ph += dt;
    a.up = Math.max(0, a.up - dt * 1.6);
    if (a.state === 'run') {
      a.calm -= dt;
      a.v += (K.v - a.v) * Math.min(1, dt * 4);
      if (a.calm < 0) a.state = 'back';
    } else if (a.state === 'back') {
      const dx = a.hx - a.x,
        dz = a.hz - a.z,
        l = Math.hypot(dx, dz);
      a.want = Math.atan2(dx, dz);
      const v = K.fly ? K.v * 0.8 : l > 30 ? K.v * 0.5 : K.v * 0.22;
      a.v += (v - a.v) * Math.min(1, dt * 1.6);
      if (l < 1.2 + a.v * 0.12) {
        a.state = 'still';
        a.calm = 3 + (a.ph % 6);
      }
    } else {
      a.v *= Math.exp(-dt * 6);
      a.calm -= dt;
      if (a.calm < 0) {
        a.calm = 3 + Math.random() * 9;
        a.want = a.yaw + (Math.random() - 0.5) * 2.4;
        // a step to the greener side
        if (!h.pen && !K.fly && Math.random() < 0.4) a.v = 1.2;
      }
    }
    const turn = a.state === 'still' ? 1.2 : K.fly ? 2.4 : 5;
    a.yaw += wrapPi(a.want - a.yaw) * Math.min(1, dt * turn);
    if (a.v > 0.02) {
      const nx = a.x + Math.sin(a.yaw) * a.v * dt,
        nz = a.z + Math.cos(a.yaw) * a.v * dt,
        y = G.height(nx, nz, a.y + 2);
      // no swimming, except for those who live there, and no cliffs
      const dry = K.fly || K.still === 'croc' || K.still === 'pelican' || G.waterAt(nx, nz) < y - 0.05;
      if (dry && (K.fly || Math.abs(y - a.y) < Math.max(0.5, a.v * dt * 1.8))) {
        a.x = nx;
        a.z = nz;
        a.y = K.still === 'croc' ? Math.max(y, G.waterAt(nx, nz) - 0.22) : y;
      } else a.want += 1.4;
    }
    const going = a.state !== 'still' && a.v > 1.4;
    let type = K.still,
      lift = 0;
    if (K.fly) {
      const high = a.state === 'run' ? 9 : a.state === 'back' ? clamp(Math.hypot(a.hx - a.x, a.hz - a.z) * 0.4, 0, 10) : 0;
      a.alt += (high + Math.sin(a.ph * 3) * (high > 1 ? 0.7 : 0) - a.alt) * Math.min(1, dt * 1.5);
      if (a.alt < 0.03) a.alt = 0;
      lift = a.alt + 0.14;
      if (a.alt > 0.25) type = K.run[Math.floor(a.ph * K.beat) % K.run.length];
    } else if (going || a.up > 0) {
      const w = a.ph * K.beat;
      type = K.run[Math.floor(w) % K.run.length];
      lift = Math.abs(Math.sin(w * Math.PI * 0.5)) * K.hop * clamp(a.v / K.v + a.up, 0, 1.3) + a.up * 0.8;
    }
    if (type !== a.type) this.props.swap(p, (a.type = type));
    p.x = a.x;
    p.z = a.z;
    p.y = a.y + lift;
    p.yaw = a.yaw;
    p.pitch =
      K.fly && a.alt > 0.25
        ? -0.12
        : a.state === 'still' && !K.fly && K.still !== 'croc'
          ? Math.max(0, Math.sin(a.ph * 0.5 + a.hx)) * 0.07
          : 0;
  }
}
