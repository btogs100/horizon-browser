// Townsfolk and festival crowds. Thousands of vertices, no skeletons: the vertex shader swings the limbs.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { rng, clamp, wrapPi } from '../core/math.js';

const V_XF = /* glsl */ `{ int pt = int(uv.x * 8.0); float ph = iB.x, act = iB.z, sp = iB.y, sd = iB.w; vec3 p = position; float w = sin(ph), up = smoothstep(.5, 1.5, act); float a = 0.0; vec3 pv = vec3(0.0); float hop = act > 1.5 && act < 3.5 ? abs(sin(uTime * 7.0 + sd * 40.0)) * .16 * step(.35, fract(sd * 9.0)) : 0.0;
  bool sit = act > 3.5; if (sit && (pt == 2 || pt == 3)) { float t = max(0.0, .92 - p.y), k = min(t, .44); p = vec3(p.x, .92 - max(0.0, t - .44) + (t < .44 ? p.z : 0.0), k + (t < .44 ? 0.0 : p.z)); }
  else if (pt == 2 || pt == 3) { pv = vec3(0.0, .92, 0.0); a = w * .62 * sp * (pt == 2 ? 1.0 : -1.0); } else if (pt == 4 || pt == 5) { float s = pt == 4 ? 1.0 : -1.0; pv = vec3(s * .21, 1.38, 0.0); a = -w * .55 * sp * s; if (sit) { float bite = smoothstep(.45, .95, sin(uTime * 1.15 + sd * 60.0)) * step(.45, fract(sd * 5.0 + s * .31)); a = -1.22 - bite * (act > 4.5 ? 1.15 : .78); } else if (act > .5) { float wave = act > 1.5 ? sin(uTime * 9.0 + sd * 30.0 + s) * .35 : 0.0; a = mix(a, -2.75 + wave, up * (act > 2.5 ? 1.0 : step(.4, fract(sd * 5.0 + s * .31)))); } }
  vec3 n = objectNormal; if (a != 0.0) { float c = cos(a), s = sin(a); vec3 q = p - pv; p = pv + vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); } if (pt == 1) { float tn = sin(uTime * .45 + sd * 50.0) * (sit ? .75 : .3) * (1.0 - sp), ct = cos(tn), st = sin(tn); p.xz = vec2(p.x * ct + p.z * st, -p.x * st + p.z * ct); n.xz = vec2(n.x * ct + n.z * st, -n.x * st + n.z * ct); } if (sit) p.y -= .36; p.y += abs(cos(ph)) * .035 * sp + hop; float hgt = .92 + fract(sd * 13.0) * .16; p *= hgt; float cy = cos(iA.w), sy = sin(iA.w); transformed = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy) + iA.xyz; n = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy); vNormal = normalize(normalMatrix * n);
  int sl = int(uv.y * 8.0); float h = fract(sd * float(sl * 7 + 3) * 3.17); vec3 c = sl == 0 ? mix(vec3(.62, .36, .22), vec3(.24, .115, .06), h) : sl == 1 ? (h > .84 ? mix(vec3(.84, .84, .8), h > .92 ? vec3(.5, .04, .03) : vec3(.03, .07, .3), step(.55, fract(position.y * 15.0))) : palT(h / .84)) : sl == 2 ? mix(vec3(.035, .05, .10), vec3(.33, .25, .16), step(.6, h)) : sl == 3 ? (iB.w > .55 ? vec3(.62, .44, .21) : mix(vec3(.018, .012, .010), vec3(.10, .055, .03), h)) : sl == 4 ? vec3(.05, .035, .03) : palT(fract(h + .37)); vCo = c; }`;
export class People {
  constructor(engine, models) {
    this.e = engine;
    this.kinds = ['pedA', 'pedB', 'pedC', 'pedD', 'pedE'];
    const cap = engine.q.peds * 4 + 240;
    this.walkers = [];
    this.crowd = [];
    this.max = engine.q.peds;
    this.t = 0;
    this.threats = [];
    this.R = rng(9);
    this.mat = enhance(new THREE.MeshLambertMaterial({ vertexColors: true }), {
      vPars:
        'attribute vec4 iA, iB; uniform float uTime; varying vec3 vCo; vec3 palT(float h) { return h < .14 ? vec3(.58, .04, .03) : h < .26 ? vec3(.86, .60, .06) : h < .38 ? vec3(.03, .22, .07) : h < .54 ? vec3(.84, .83, .77) : h < .66 ? vec3(.34, .25, .58) : h < .78 ? vec3(.03, .09, .38) : h < .9 ? vec3(.26, .50, .62) : vec3(.62, .22, .10); }',
      vTransform: V_XF,
      fPars: 'varying vec3 vCo;',
      fColor: 'float pAO = vColor.a; diffuseColor.rgb = vCo * vColor.rgb * vColor.rgb;',
      ao: 'pAO',
      key: 'people',
    });
    this.b = this.kinds.map((k) =>
      [0, 1, 2].map((l) => {
        const src = models.get(`${k}_${l}`).geo;
        const g = new THREE.InstancedBufferGeometry();
        for (const a of ['position', 'normal', 'uv', 'color']) g.setAttribute(a, src.attributes[a]);
        g.setIndex(src.index);
        const A = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage),
          B = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('iA', A);
        g.setAttribute('iB', B);
        const m = new THREE.Mesh(g, this.mat);
        m.frustumCulled = false;
        m.receiveShadow = l < 2;
        m.renderOrder = 5;
        engine.scene.add(m);
        return { m, A, B, n: 0, cap };
      }),
    );
    this.paths = [];
    this.pv = new THREE.Matrix4();
    this.fr = new THREE.Frustum();
    engine.systems.push(this);
  }
  /** Pavement loops people stroll along: arrays of [x, z] corners. */
  addPaths(town, loops, y) {
    for (const l of loops) {
      const c = l.reduce((a, p) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]);
      let len = 0;
      const seg = l.map((p, i) => {
        const q = l[(i + 1) % l.length];
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        len += d;
        return d;
      });
      this.paths.push({ p: l, seg, len, y, c });
    }
  }
  /** Groups that stay where they are. act: 0 idle, 1 one arm up, 2 cheering, 3 arms up, 4 sitting and eating, 5 sitting and raising a glass. */
  addCrowd(list) {
    const g = { list: list.map((o) => ({ kind: Math.floor(this.R() * 5), seed: this.R(), act: 0, ph: 0, ...o })) };
    this.crowd.push(g);
    return g;
  }
  removeCrowd(g) {
    this.crowd = this.crowd.filter((q) => q !== g);
  }
  _spawn(cam) {
    const p = cam.position;
    const crowded = (this.busy?.(p.x, p.z) || 1) > 1,
      near = this.paths.filter((q) => Math.hypot(q.c[0] - p.x, q.c[1] - p.z) < (crowded ? 120 : 230));
    if (!near.length) return;
    const q = near[Math.floor(this.R() * near.length)];
    const s = this.R() * q.len;
    const w = {
      path: q,
      s,
      dir: this.R() < 0.5 ? 1 : -1,
      v: this.R.range(1.0, 1.7),
      kind: Math.floor(this.R() * 5),
      seed: this.R(),
      ph: this.R() * 6,
      act: 0,
      yaw: 0,
      x: 0,
      z: 0,
      y: q.y,
      off: this.R.range(-0.6, 0.6),
      jump: 0,
      jx: 0,
      jz: 0,
      pause: 0,
    };
    this._at(w);
    if (Math.hypot(w.x - p.x, w.z - p.z) < (crowded ? 24 : 45)) return;
    this.walkers.push(w);
  }
  _at(w) {
    const q = w.path;
    let s = ((w.s % q.len) + q.len) % q.len,
      i = 0;
    while (s > q.seg[i]) {
      s -= q.seg[i];
      i++;
    }
    const a = q.p[i],
      b = q.p[(i + 1) % q.p.length],
      t = s / q.seg[i],
      dx = (b[0] - a[0]) / q.seg[i],
      dz = (b[1] - a[1]) / q.seg[i];
    w.x = a[0] + (b[0] - a[0]) * t - dz * w.off;
    w.z = a[1] + (b[1] - a[1]) * t + dx * w.off;
    return Math.atan2(dx * w.dir, dz * w.dir);
  }
  update(dt, cam) {
    this.t += dt;
    const p = cam.position;
    const max = this.max * (this.busy?.(p.x, p.z) || 1);
    if (this.walkers.length < max && Math.random() < (max > this.max ? 0.9 : 0.35)) this._spawn(cam);
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const w = this.walkers[i];
      if (Math.hypot(w.x - p.x, w.z - p.z) > (max > this.max ? 170 : 270) || this.walkers.length > max) this.walkers.splice(i, 1);
    }
    for (const w of this.walkers) {
      // leap clear of fast cars, then carry on
      let scare = 0,
        sx = 0,
        sz = 0;
      for (const c of this.threats) {
        const dx = w.x + w.jx - c.x,
          dz = w.z + w.jz - c.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > 420) continue;
        const v = Math.hypot(c.vx, c.vz);
        if (v < 2.5) {
          if (d2 < 5) scare = Math.max(scare, 0.4);
          if (scare) {
            const l = Math.sqrt(d2) || 1;
            sx = dx / l;
            sz = dz / l;
          }
          continue;
        }
        const a = (dx * c.vx + dz * c.vz) / v;
        const s = (dx * c.vz - dz * c.vx) / v;
        const T = a / v;
        if (T > -0.12 && T < 1.15 && Math.abs(s) < 2.7) {
          scare = 1;
          const k = s >= 0 ? 1 : -1;
          sx = (c.vz / v) * k;
          sz = (-c.vx / v) * k;
        }
      }
      if (scare > 0 && w.jump <= 0.2) {
        w.jump = 1;
        w.vx = sx * (4.5 + scare * 3.2);
        w.vz = sz * (4.5 + scare * 3.2);
        w.vy = 2.6 * scare;
        w.air = 0.001;
        w.act = 3;
        w.yaw = Math.atan2(-sx, -sz);
        if (this.onScare) this.onScare(w);
      }
      if (w.jump > 0) {
        w.jx += w.vx * dt;
        w.jz += w.vz * dt;
        w.vx *= Math.exp(-dt * 2.6);
        w.vz *= Math.exp(-dt * 2.6);
        if (w.air > 0) {
          w.air += w.vy * dt;
          w.vy -= 9.5 * dt;
          if (w.air <= 0) w.air = 0;
        }
        w.jump -= dt * 0.42;
        w.ph += dt * 9;
        if (w.jump < 0.45) w.act = 0;
      } else {
        const back = Math.hypot(w.jx, w.jz);
        if (back > 0.05) {
          const k = Math.min(1, (1.5 * dt) / back);
          w.jx -= w.jx * k;
          w.jz -= w.jz * k;
          w.yaw += wrapPi(Math.atan2(-w.jx, -w.jz) - w.yaw) * Math.min(1, dt * 6);
          w.ph += dt * 6;
        } else {
          if (w.pause > 0) w.pause -= dt;
          else {
            w.s += w.v * w.dir * dt;
            w.ph += w.v * dt * 4.3;
            if (Math.random() < dt * 0.03) w.pause = 2 + Math.random() * 5;
          }
          const y = this._at(w);
          w.yaw += wrapPi(y - w.yaw) * Math.min(1, dt * 7);
        }
      }
    }
    for (const a of this.b) for (const l of a) l.n = 0;
    cam.updateMatrixWorld();
    this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const F = this.fr.planes,
      near = this.e.q.pedNear || 26;
    const put = (kind, x, y, z, yaw, ph, sp, act, seed) => {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d > 280) return;
      // behind the camera there is nobody
      if (d > 24) {
        let out = false;
        for (let i = 0; i < 4 && !out; i++) {
          const f = F[i];
          out = f.normal.x * x + f.normal.y * (y + 1) + f.normal.z * z + f.constant < -2;
        }
        if (out) return;
      }
      const b = this.b[kind][d < near ? 0 : d < near * 2.6 ? 1 : 2];
      if (b.n >= b.cap) return;
      const i = b.n++ * 4;
      b.A.array[i] = x;
      b.A.array[i + 1] = y;
      b.A.array[i + 2] = z;
      b.A.array[i + 3] = yaw;
      b.B.array[i] = ph;
      b.B.array[i + 1] = sp;
      b.B.array[i + 2] = act;
      b.B.array[i + 3] = seed;
    };
    for (const w of this.walkers)
      put(w.kind, w.x + w.jx, w.y + (w.air || 0), w.z + w.jz, w.yaw, w.ph, w.pause > 0 && w.jump <= 0 ? 0 : 1, w.act, w.seed);
    const share = clamp(this.max / 40, 0.3, 1);
    for (const g of this.crowd) {
      const f = g.list[0];
      if (!f || Math.hypot(f.x - p.x, f.z - p.z) > 380) continue;
      const n = Math.ceil(g.list.length * share);
      for (let i = 0; i < n; i++) {
        const o = g.list[i];
        put(o.kind, o.x, o.y, o.z, o.yaw, 0, 0, o.act, o.seed);
      }
    }
    for (const a of this.b)
      for (const l of a) {
        l.m.geometry.instanceCount = l.n;
        l.m.visible = l.n > 0;
        if (l.n)
          for (const q of [l.A, l.B]) {
            q.clearUpdateRanges();
            q.addUpdateRange(0, l.n * 4);
            q.needsUpdate = true;
          }
      }
  }
}
