// The six driving cameras, plus the slow orbit used by menus.
import * as THREE from 'three';
import { clamp, damp, lerp, sat, wrapPi } from '../core/math.js';
import { viewpoints } from '../render/viewpoints.js';

export const CAMERAS = [
  { id: 'chase', name: 'Chase' },
  { id: 'far', name: 'Far chase' },
  { id: 'first', name: 'First person' },
  { id: 'dash', name: 'Dash' },
  { id: 'hood', name: 'Hood' },
  { id: 'bumper', name: 'Bumper' },
];
/** Any stored value as a valid camera. Older saves say 'cockpit' for first person. */
export const cameraId = (id) => (id === 'cockpit' ? 'first' : CAMERAS.some((c) => c.id === id) ? id : 'chase');
/** Cameras inside the car: the driver is hidden and the windshield is clear. */
export const inside = (id) => id === 'first' || id === 'dash';
const v = new THREE.Vector3(),
  t = new THREE.Vector3(),
  m = new THREE.Matrix4(),
  UP = new THREE.Vector3(0, 1, 0);

export class Cam {
  constructor(camera, ground, view) {
    this.c = camera;
    this.ground = ground;
    this.view = view;
    this.mode = 'chase';
    this.yaw = 0;
    this.dist = 6;
    this.h = 2;
    this.look = [0, 0];
    this.lookT = 0;
    this.shake = 0;
    this.fov = 62;
    this.base = 62;
    this.reduced = false;
    this.pos = new THREE.Vector3();
    this.first = true;
    this.back = false;
    this.t = 0;
    this.bump = 0;
    this.vy = 0;
    this.up = new THREE.Vector3(0, 1, 0);
    this.free = null;
    this.solids = null;
  }
  cut() {
    this.first = true;
  }
  /** Steps through the cameras, forward or back. Returns the name of the new one. */
  next(step = 1) {
    const n = CAMERAS.length,
      i = CAMERAS.findIndex((c) => c.id === this.mode);
    return this.set(CAMERAS[(i + step + n) % n].id);
  }
  set(id) {
    this.mode = cameraId(id);
    this.cut();
    return CAMERAS.find((c) => c.id === this.mode).name;
  }
  kick(k) {
    if (!this.reduced) this.shake = Math.min(1.2, this.shake + k);
  }
  /** car = simulation record (smoothed pose in rx, ry, rz and view.R) */
  update(dt, car, look = [0, 0], back = false) {
    const c = this.c,
      h = car.view,
      R = h.R,
      veh = car.veh,
      sp = veh.speed;
    this.t += dt;
    const M = h.M,
      B = M.bounds;
    const first = this.first;
    this.first = false;
    this.view.hideInside = inside(this.mode) ? h : null;
    const x = h.x,
      y = h.y,
      z = h.z;
    if (Math.abs(look[0]) + Math.abs(look[1]) > 0.02) {
      this.look[0] = clamp(damp(this.look[0], look[0], 10, dt), -1, 1);
      this.look[1] = damp(this.look[1], look[1], 10, dt);
      this.lookT = 0.7;
    } else {
      this.lookT -= dt;
      if (this.lookT <= 0) {
        this.look[0] = damp(this.look[0], 0, 6, dt);
        this.look[1] = damp(this.look[1], 0, 6, dt);
      }
    }
    const lx = this.look[0] * 2.6 + (back ? Math.PI : 0),
      ly = this.look[1];
    this.shake = Math.max(0, this.shake - dt * 2.4);
    const rough = this.reduced ? 0 : sat((sp - 25) / 60) * 0.35 * (veh.contacts ? 1 : 0) + (this.reduced ? 0 : this.shake);
    const sh = (f, a) => (Math.sin(this.t * f) + Math.sin(this.t * f * 1.73 + 1)) * 0.5 * a * rough;
    let fov = this.base;
    if (this.mode === 'chase' || this.mode === 'far') {
      const far = this.mode === 'far',
        len = B[2] + B[3];
      const D = (far ? 6.4 : 3.35) + len * 0.62,
        H = (far ? 2.05 : 1.08) + B[1] * 0.42;
      let want = Math.atan2(R[2], R[8]);
      if (sp > 6 && veh.fwd > 0) {
        const vd = Math.atan2(veh.vx, veh.vz);
        want += wrapPi(vd - want) * 0.55 * sat((sp - 6) / 14);
      }
      if (veh.fwd < -2 && veh.gear === -1) want += 0;
      this.yaw = first ? want : this.yaw + wrapPi(want - this.yaw) * (1 - Math.exp(-dt * lerp(5.2, 8.5, sat(sp / 50))));
      const pull = this.reduced ? 0 : clamp(veh.accelLong * 0.035, -0.45, 0.6);
      this.dist = first ? D : damp(this.dist, D + pull + sat(sp / 95) * 0.5, 4, dt);
      const ya = this.yaw + lx;
      const slope = clamp(R[5], -0.45, 0.45);
      this.slope = first ? slope : damp(this.slope ?? slope, slope, 3.2, dt);
      this.gy = first ? y : damp(this.gy ?? y, y, 22, dt);
      const cy = this.gy - h.cg;
      const d = this.dist * (1 - Math.max(0, ly) * 0.25);
      v.set(x - Math.sin(ya) * d, cy + H + ly * 2.2 - this.slope * d * 0.62 * Math.cos(lx), z - Math.cos(ya) * d);
      const g = this.ground.height(v.x, v.z, v.y) + 0.45;
      if (v.y < g) v.y = g;
      this._clear(x, cy + 1.1, z, v);
      t.set(
        x + Math.sin(this.yaw) * 1.1 * Math.cos(lx),
        cy + 0.75 + B[1] * 0.32 + this.slope * 0.8,
        z + Math.cos(this.yaw) * 1.1 * Math.cos(lx),
      );
      v.x += sh(31, 0.022);
      v.y += sh(37, 0.028);
      c.position.copy(v);
      m.lookAt(v, t, UP);
      c.quaternion.setFromRotationMatrix(m);
      fov += this.reduced ? 0 : sat((sp - 14) / 75) * 15;
      if (c.near !== 0.3) {
        c.near = 0.3;
      }
    } else {
      const cock = inside(this.mode),
        low = this.mode === 'bumper';
      const W = this.view.body(h).elements,
        p = viewpoints(M)[this.mode];
      v.set(
        W[0] * p[0] + W[4] * p[1] + W[8] * p[2] + W[12],
        W[1] * p[0] + W[5] * p[1] + W[9] * p[2] + W[13],
        W[2] * p[0] + W[6] * p[1] + W[10] * p[2] + W[14],
      );
      const g = this.reduced ? 0 : 1;
      this.gx = damp(first ? 0 : (this.gx ?? 0), clamp(veh.accelLat * 0.0028, -0.05, 0.05) * g, 5, dt);
      this.gz = damp(first ? 0 : (this.gz ?? 0), clamp(-veh.accelLong * 0.003, -0.05, 0.05) * g, 5, dt);
      if (cock) {
        v.x -= R[0] * this.gx;
        v.z -= R[6] * this.gx;
        v.x += R[2] * this.gz;
        v.z += R[8] * this.gz;
      }
      v.y += sh(41, cock ? 0.004 : 0.008);
      const ta = lx - veh.steerIn * (cock && g ? 0.07 : 0); // glance into the corner
      const s = Math.sin(ta),
        k = Math.cos(ta);
      const d = [R[2] * k + R[0] * s, R[5] * k + R[3] * s - ly * 0.5 - (cock ? 0.045 : low ? 0.005 : 0.03), R[8] * k + R[6] * s];
      c.position.copy(v);
      t.set(v.x + d[0], v.y + d[1], v.z + d[2]);
      this.up.set(R[1], R[4], R[7]).lerp(UP, 0.35).normalize();
      m.lookAt(v, t, this.up);
      c.quaternion.setFromRotationMatrix(m);
      fov += (cock ? 4 : 6) + (this.reduced ? 0 : sat((sp - 14) / 75) * 10);
      const n = cock ? 0.08 : 0.12;
      if (c.near !== n) c.near = n;
    }
    this.fov = first ? fov : damp(this.fov, fov, 5, dt);
    if (Math.abs(c.fov - this.fov) > 0.01 || first || c.near !== this._n) {
      c.fov = this.fov;
      this._n = c.near;
      c.updateProjectionMatrix();
    }
    this.pos.copy(c.position);
  }
  /** Keeps walls and houses from standing between the camera and the car. */
  _clear(x, y, z, p) {
    if (!this.solids) return;
    const dx = p.x - x,
      dz = p.z - z,
      l = Math.hypot(dx, dz);
    if (l < 0.1) return;
    let best = 1;
    for (const o of this.solids.near((x + p.x) / 2, (z + p.z) / 2, l / 2 + 1)) {
      if (o.rail || o.knock || o.off || o.r || o.hx < 0.8 || y > o.y1 || y < o.y0) continue;
      const ax = x - o.x,
        az = z - o.z;
      const u = ax * o.c + az * o.s,
        w = -ax * o.s + az * o.c,
        du = dx * o.c + dz * o.s,
        dw = -dx * o.s + dz * o.c;
      let t0 = 0,
        t1 = 1,
        hit = true;
      for (const [q, d, e] of [
        [u, du, o.hx + 0.25],
        [w, dw, o.hz + 0.25],
      ]) {
        if (Math.abs(d) < 1e-6) {
          if (Math.abs(q) > e) hit = false;
          continue;
        }
        let a = (-e - q) / d,
          b = (e - q) / d;
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a);
        t1 = Math.min(t1, b);
      }
      if (hit && t0 < t1 && t0 > 0.02) best = Math.min(best, t0);
    }
    if (best < 1) {
      const k = Math.max(0.18, best - 0.03);
      p.x = x + dx * k;
      p.z = z + dz * k;
      p.y = lerp(y + 0.5, p.y, k);
    }
  }
  /** Slow circle around a point: menus, results, garage. */
  orbit(dt, x, y, z, { r = 6, h = 1.6, a = 0, speed = 0.12, fov = 40, ty = 0.6, clear = true } = {}) {
    this.t += dt;
    const an = a + this.t * speed;
    const c = this.c;
    v.set(x + Math.sin(an) * r, y + h, z + Math.cos(an) * r);
    if (clear) {
      const g = this.ground.height(v.x, v.z, v.y) + 0.35;
      if (v.y < g) v.y = g;
    }
    c.position.copy(v);
    c.lookAt(x, y + ty, z);
    if (c.fov !== fov) {
      c.fov = fov;
      c.updateProjectionMatrix();
    }
    this.first = true;
  }
}
