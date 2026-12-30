// Small effects that sell speed: smoke, dust, sparks, spray, confetti, skid marks, lamp flares, contact shadows and rain.
import * as THREE from 'three';
import { U, SKY_GLSL, NOISE_GLSL } from './shared.js';

const QUAD = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
const inst = (n, attrs) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(QUAD, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [k, s] of Object.entries(attrs))
    g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = n;
  return g;
};
export const KIND = { smoke: 0, spark: 1, spray: 2, clod: 3, confetti: 4, flame: 5, leaf: 6 };

/** Fire-and-forget particles. The GPU moves them; JavaScript only writes each one once, when it is born. */
export class Particles {
  constructor(scene, n) {
    this.n = n;
    this.i = 0;
    this.lo = n;
    this.hi = -1;
    this.g = inst(n, { iA: 4, iV: 4, iC: 4, iK: 4 });
    for (let i = 0; i < n; i++) this.g.attributes.iA.array[i * 4 + 3] = -1e3;
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...U },
      vertexShader: `attribute vec4 iA, iV, iC, iK; varying vec2 vU; varying vec4 vC; varying float vK, vT, vS; varying vec3 vP; uniform float uTime, uNight; uniform vec4 uWind, uWorld; uniform sampler2D uNightMap; uniform vec3 uSunCol, uAmbS;
      void main() { float age = uTime - iA.w, t = age / max(iV.w, .01); vT = t; vK = iK.z; vS = fract(iA.w * 7.31 + iA.x); vU = position.xy; if (t < 0.0 || t >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float k = max(iK.w, .01); vec3 p = iA.xyz + iV.xyz * (1.0 - exp(-k * age)) / k; float gr = vK < .5 ? -.35 : vK < 1.5 ? 7.0 : vK < 2.5 ? 6.0 : vK < 3.5 ? 9.0 : vK < 4.5 ? 1.7 : vK < 5.5 ? -.6 : 1.4; p.y -= gr * age * age * .5; if (vK < .5 || vK > 3.5) p.xz += uWind.xy * uWind.z * age * (vK < .5 ? 2.0 : 3.0); if (vK > 3.5 && vK < 4.5 || vK > 5.5) p.x += sin(age * 5.0 + vS * 20.0) * .4;
        float s = mix(iK.x, iK.y, vK < .5 ? sqrt(t) : t); vec4 mv = viewMatrix * vec4(p, 1.0); if (vK > .5 && vK < 2.5) { vec3 v = mat3(viewMatrix) * (iV.xyz * exp(-k * age) - vec3(0.0, gr * age, 0.0)); vec2 d = length(v.xy) > .01 ? normalize(v.xy) : vec2(0.0, 1.0); float st = vK < 1.5 ? .055 : .035; mv.xy += d * position.y * (s + length(v.xy) * st) + vec2(-d.y, d.x) * position.x * s; } else { float a = vS * 6.28 + age * (vK < .5 ? .5 : 6.0) * (vS - .5) * 2.0; vec2 q = position.xy; if (vK > 2.5 && vK < 4.5 || vK > 5.5) q.x *= abs(cos(age * 7.0 + vS * 9.0)) * .8 + .2; mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * q * s; }
        vC = iC; vec3 nl = texture2D(uNightMap, (p.xz - uWorld.x) / uWorld.y).rgb; if (vK < .5 || vK > 1.5 && vK < 4.5 || vK > 5.5) vC.rgb *= (uSunCol * .42 + uAmbS * .9 + nl * nl * 22.0 * uNight) * .32; vP = p; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vK, vT, vS; varying vec3 vP; uniform sampler2D uNoise; ${SKY_GLSL}
      void main() { float a; vec3 c = vC.rgb; float r = length(vU); if (vK < .5) { if (r > 1.0) discard; float n = texture2D(uNoise, vU * .23 + vS * 3.0).r; a = vC.a * (1.0 - r * r) * smoothstep(.12, .75, n + .42 - r * .35) * min(vT * 8.0, 1.0) * pow(1.0 - vT, 1.4); } else if (vK < 1.5) { a = vC.a * (1.0 - r) * (1.0 - vT); c *= 7.0; } else if (vK < 2.5) { a = vC.a * (1.0 - r) * (1.0 - vT); } else if (vK < 3.5) { if (max(abs(vU.x), abs(vU.y)) > .8) discard; a = vC.a * step(vT, .9); } else if (vK < 4.5) { a = 1.0 - smoothstep(.85, 1.0, vT); } else if (vK < 5.5) { a = vC.a * (1.0 - r) * (1.0 - vT); if (r > 1.0) discard; c *= 5.0; } else { if (abs(vU.y) * 1.8 + vU.x * vU.x > .9) discard; a = 1.0 - smoothstep(.8, 1.0, vT); }
        if (a < .004) discard; vec4 f = airFog(vP); c = mix(c, f.rgb, f.a); float e = vK > .5 && vK < 1.5 || vK > 4.5 && vK < 5.5 ? .15 : 1.0; gl_FragColor = vec4(c * a, a * e); }`,
    });
    this.me = new THREE.Mesh(this.g, this.mat);
    this.me.frustumCulled = false;
    this.me.renderOrder = 950;
    scene.add(this.me);
  }
  /** kind, position, velocity, life (s), start and end size (m), color, alpha, drag */
  emit(k, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a = 1, drag = 1.2) {
    const i = this.i;
    this.i = (i + 1) % this.n;
    const A = this.g.attributes,
      j = i * 4;
    let q = A.iA.array;
    q[j] = x;
    q[j + 1] = y;
    q[j + 2] = z;
    q[j + 3] = U.uTime.value;
    q = A.iV.array;
    q[j] = vx;
    q[j + 1] = vy;
    q[j + 2] = vz;
    q[j + 3] = life;
    q = A.iC.array;
    q[j] = r;
    q[j + 1] = g;
    q[j + 2] = b;
    q[j + 3] = a;
    q = A.iK.array;
    q[j] = s0;
    q[j + 1] = s1;
    q[j + 2] = k;
    q[j + 3] = drag;
    if (i < this.lo) this.lo = i;
    if (i > this.hi) this.hi = i;
  }
  flush() {
    if (this.hi < 0) return;
    for (const k of ['iA', 'iV', 'iC', 'iK']) {
      const a = this.g.attributes[k];
      a.clearUpdateRanges();
      a.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4);
      a.needsUpdate = true;
    }
    this.lo = this.n;
    this.hi = -1;
  }
}

/** Glow sprites for lamps. Filled from scratch every frame. */
export class Flares {
  constructor(scene, n = 420) {
    this.n = n;
    this.c = 0;
    this.g = inst(n, { iP: 4, iC: 4, iD: 3 });
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U },
      vertexShader:
        'attribute vec4 iP, iC; attribute vec3 iD; varying vec2 v; varying vec3 c; uniform vec3 uCam; uniform vec4 uFog; void main() { v = position.xy; vec3 t = uCam - iP.xyz; float d = length(t); t /= d; float f = dot(iD, iD) < .01 ? 1.0 : smoothstep(-.05, .9, dot(iD, t)); float k = iC.a * f * exp(-d * uFog.x * 1.2); c = iC.rgb * k; vec4 m = viewMatrix * vec4(iP.xyz + t * min(1.1, d * .35), 1.0); float s = iP.w * (1.0 + d * .022) * (.5 + .5 * f) * smoothstep(0.0, 26.0, d + 11.0); m.xy += position.xy * s; gl_Position = k < .01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * m; }',
      fragmentShader:
        'varying vec2 v; varying vec3 c; void main() { float r = length(v); if (r > 1.0) discard; float g = pow(1.0 - r, 3.6) * .42 + pow(max(1.0 - r * 3.6, 0.0), 2.0) * 2.2; gl_FragColor = vec4(c * g, 1.0); }',
    });
    this.me = new THREE.Mesh(this.g, this.mat);
    this.me.frustumCulled = false;
    this.me.renderOrder = 960;
    scene.add(this.me);
  }
  push(x, y, z, r, g, b, s, k, dx = 0, dy = 0, dz = 0) {
    if (this.c >= this.n) return;
    const i = this.c++,
      A = this.g.attributes;
    A.iP.array.set([x, y, z, s], i * 4);
    A.iC.array.set([r, g, b, k], i * 4);
    A.iD.array.set([dx, dy, dz], i * 3);
  }
  flush() {
    this.g.instanceCount = this.c;
    this.me.visible = this.c > 0;
    if (this.c)
      for (const [k, s] of [
        ['iP', 4],
        ['iC', 4],
        ['iD', 3],
      ]) {
        const a = this.g.attributes[k];
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.c * s);
        a.needsUpdate = true;
      }
    this.c = 0;
  }
}

/** Soft dark patches that seat cars on the ground, also where shadow maps are too coarse. */
export class Blobs {
  constructor(scene, n = 90) {
    this.n = n;
    this.c = 0;
    this.g = inst(n, { iP: 4, iA: 4, iN: 4 });
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -6,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.ZeroFactor,
      vertexShader:
        'attribute vec4 iP, iA, iN; varying vec2 v; varying float k; varying vec2 h; void main() { h = iA.xy; v = position.xy * (iA.xy + .45); k = iP.w; vec3 f = vec3(iA.z, 0.0, iA.w), n = iN.xyz; f = normalize(f - n * dot(f, n)); vec3 r = cross(n, f); vec3 p = iP.xyz + r * v.x + f * v.y + n * .035; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader:
        'varying vec2 v; varying float k; varying vec2 h; void main() { vec2 q = abs(v) - (h - .32); float d = length(max(q, 0.0)); float a = k * (1.0 - smoothstep(0.0, .72, d)); gl_FragColor = vec4(vec3(1.0 - a), 1.0); }',
    });
    this.me = new THREE.Mesh(this.g, m);
    this.me.frustumCulled = false;
    this.me.renderOrder = 22;
    scene.add(this.me);
  }
  push(x, y, z, fx, fz, hw, hl, nx, ny, nz, k) {
    if (this.c >= this.n) return;
    const i = this.c++ * 4,
      A = this.g.attributes;
    A.iP.array.set([x, y, z, k], i);
    A.iA.array.set([hw, hl, fx, fz], i);
    A.iN.array.set([nx, ny, nz, 0], i);
  }
  flush() {
    this.g.instanceCount = this.c;
    this.me.visible = this.c > 0;
    if (this.c)
      for (const k of ['iP', 'iA', 'iN']) {
        const a = this.g.attributes[k];
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.c * 4);
        a.needsUpdate = true;
      }
    this.c = 0;
  }
}

/** Rubber on asphalt and ruts in dirt: a ring buffer of short ribbons. */
export class Skids {
  constructor(scene, n = 1500) {
    this.n = n;
    this.i = 0;
    this.dirty = [n, -1];
    const g = (this.g = new THREE.BufferGeometry());
    this.p = new Float32Array(n * 12);
    this.a = new Float32Array(n * 16);
    const I = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++)
      I.set(
        [0, 1, 2, 1, 3, 2].map((k) => k + i * 4),
        i * 6,
      );
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aI', new THREE.BufferAttribute(this.a, 4).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -5,
      uniforms: { ...U },
      vertexShader:
        'attribute vec4 aI; varying vec4 v; varying vec3 w; uniform float uTime; void main() { v = aI; v.w = max(0.0, 1.0 - (uTime - aI.w) / 45.0); w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec4 v; varying vec3 w; ${NOISE_GLSL} void main() { float e = 1.0 - pow(abs(v.y * 2.0 - 1.0), 3.0); float n = vnoise(w.xz * 31.0) * .5 + .5; float a = v.x * v.w * e * n; if (a < .01) discard; vec3 c = v.z < .5 ? vec3(.012, .011, .012) : v.z < 1.5 ? vec3(.10, .065, .038) : vec3(.06, .08, .12); gl_FragColor = vec4(c, a * (v.z < .5 ? .8 : v.z < 1.5 ? .5 : .36)); }`,
    });
    this.me = new THREE.Mesh(g, m);
    this.me.frustumCulled = false;
    this.me.renderOrder = 21;
    this.me.matrixAutoUpdate = false;
    scene.add(this.me);
    this.last = new Map();
  }
  /** Call for each wheel each frame; `k` is how hard it is sliding (0..1), `soft` marks loose ground. */
  track(id, x, y, z, dx, dz, w, k, soft) {
    const L = this.last.get(id);
    if (k < 0.08) {
      if (L) this.last.delete(id);
      return;
    }
    const px = -dz * w * 0.5,
      pz = dx * w * 0.5;
    const cur = { x, y, z, px, pz, k };
    if (!L) {
      this.last.set(id, cur);
      return;
    }
    const d = Math.hypot(x - L.x, z - L.z);
    if (d < 0.34) return;
    if (d > 5) {
      this.last.set(id, cur);
      return;
    }
    const i = this.i;
    this.i = (i + 1) % this.n;
    const o = i * 12,
      P = this.p,
      A = this.a,
      up = 0.012;
    P.set(
      [L.x + L.px, L.y + up, L.z + L.pz, L.x - L.px, L.y + up, L.z - L.pz, x + px, y + up, z + pz, x - px, y + up, z - pz],
      o,
    );
    const t = U.uTime.value,
      s = +soft;
    A.set([L.k, 0, s, t, L.k, 1, s, t, k, 0, s, t, k, 1, s, t], i * 16);
    this.dirty[0] = Math.min(this.dirty[0], i);
    this.dirty[1] = Math.max(this.dirty[1], i);
    this.last.set(id, cur);
  }
  flush() {
    const [a, b] = this.dirty;
    if (b < 0) return;
    for (const [k, s] of [
      ['position', 12],
      ['aI', 16],
    ]) {
      const q = this.g.attributes[k];
      q.clearUpdateRanges();
      q.addUpdateRange(a * s, (b - a + 1) * s);
      q.needsUpdate = true;
    }
    this.dirty = [this.n, -1];
  }
}

/** Rain streaks, blowing dust or snowflakes in a box that travels with the camera. */
export class Weather {
  constructor(scene, n) {
    this.g = inst(n, { iR: 4 });
    const a = this.g.attributes.iR.array;
    for (let i = 0; i < a.length; i++) a[i] = Math.random();
    this.v = new THREE.Vector3();
    this.pos = null;
    this.uni = { ...U, uVel: { value: new THREE.Vector3() }, uDust2: { value: 0 }, uAmt: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: this.uni,
      vertexShader:
        'attribute vec4 iR; uniform vec3 uCam, uVel; uniform vec4 uWind; uniform float uTime, uDust2, uAmt; varying vec2 v; varying float k; void main() { v = position.xy; if (iR.w > uAmt) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 B = vec3(26.0, 15.0, 26.0); bool flake = uDust2 > 1.5; vec3 fall = flake ? vec3(uWind.x * uWind.z * 9.0, -2.1 - iR.w * 1.3, uWind.y * uWind.z * 9.0) : uDust2 > .5 ? vec3(uWind.x * 17.0, -.4, uWind.y * 17.0) : vec3(uWind.x * uWind.z * 7.0, -23.0 - iR.w * 5.0, uWind.y * uWind.z * 7.0); vec3 p = iR.xyz * B + fall * uTime; if (flake) p.xz += vec2(sin(uTime * 1.3 + iR.w * 40.0), cos(uTime * 1.1 + iR.x * 30.0)) * .55; else if (uDust2 > .5) p.y += sin(uTime * 2.0 + iR.w * 30.0) * .5; p = mod(p - uCam, B) - B * .5 + uCam; vec3 rel = fall - uVel; vec3 d = normalize(rel); float len = flake ? .028 + clamp(length(rel) * .0085, 0.0, .42) : uDust2 > .5 ? .22 : clamp(length(rel) * .017, .3, 1.3); vec4 mv = viewMatrix * vec4(p, 1.0); vec3 dv = mat3(viewMatrix) * d; vec2 s = normalize(vec2(-dv.y, dv.x) + 1e-5); mv.xyz += dv * position.y * len; float w = flake ? .024 + iR.z * .016 : uDust2 > .5 ? .03 : .0075 + .0006 * -mv.z; mv.xy += s * position.x * w; k = smoothstep(.6, 2.2, -mv.z) * (1.0 - smoothstep(9.0, 13.0, -mv.z)); gl_Position = projectionMatrix * mv; }',
      fragmentShader:
        'varying vec2 v; varying float k; uniform vec3 uAmbS, uDust, uSunCol; uniform float uDust2; void main() { float a = (1.0 - abs(v.x)) * (1.0 - v.y * v.y) * k; if (uDust2 > 1.5) { a = smoothstep(1.0, .35, length(v)) * k; gl_FragColor = vec4(uAmbS * .62 + uSunCol * .07 + .05, a * .92); return; } vec3 c = uDust2 > .5 ? uDust * (uAmbS * .5 + uSunCol * .12) : uAmbS * .5 + .03; gl_FragColor = vec4(c, a * (uDust2 > .5 ? .34 : .5)); }',
    });
    this.me = new THREE.Mesh(this.g, m);
    this.me.frustumCulled = false;
    this.me.renderOrder = 955;
    this.me.visible = false;
    scene.add(this.me);
  }
  update(dt, cam, rain, dust, flakes = 0) {
    const amt = Math.max(rain, dust, flakes);
    this.me.visible = amt > 0.04;
    if (!this.me.visible) return;
    const p = cam.position;
    if (this.pos && dt > 0) {
      const k = 1 - Math.exp(-dt * 8);
      this.v.x += ((p.x - this.pos.x) / dt - this.v.x) * k;
      this.v.y += ((p.y - this.pos.y) / dt - this.v.y) * k;
      this.v.z += ((p.z - this.pos.z) / dt - this.v.z) * k;
      if (this.v.length() > 160) this.v.set(0, 0, 0);
    }
    this.pos = p.clone();
    this.uni.uVel.value.copy(this.v);
    this.uni.uDust2.value = flakes >= rain && flakes >= dust ? 2 : dust > rain ? 1 : 0;
    this.uni.uAmt.value = Math.min(1, amt);
  }
}

export class Fx {
  constructor(engine) {
    const s = engine.scene,
      q = engine.q;
    this.e = engine;
    this.part = new Particles(s, q.particles);
    this.flares = new Flares(s);
    this.blobs = new Blobs(s);
    this.skids = new Skids(s, q.particles * 3);
    this.weather = new Weather(s, q.particles < 300 ? 700 : 1700);
    engine.systems.push(this);
  }
  update(dt, cam) {
    this.weather.update(
      dt,
      cam,
      this.indoors ? 0 : U.uRain.value,
      this.indoors ? 0 : U.uFog.value.z,
      this.indoors ? 0 : U.uFlakes.value,
    );
    this.part.flush();
    this.flares.flush();
    this.blobs.flush();
    this.skids.flush();
  }
}
