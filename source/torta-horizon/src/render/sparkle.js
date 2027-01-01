// Fireworks, spark wheels, paper lanterns and searchlights over the festival. All of it is drawn by the graphics card alone: the program
// only says where and when.
import * as THREE from 'three';
import { U } from './shared.js';
const N = 190;

/** Bursts of sparks. `add(x, y, z, color, kind)` starts one. */
export class Fireworks {
  constructor(scene, max = 9) {
    const g = new THREE.InstancedBufferGeometry(),
      dir = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      // evenly over a sphere, a little uneven in speed
      const y = 1 - (2 * (i + 0.5)) / N,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996;
      dir.set([Math.cos(a) * r, y, Math.sin(a) * r, 0.86 + ((i * 7919) % 97) / 340], i * 4);
    }
    // each spark is a point: use one vertex per spark and one instance per burst
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('d', new THREE.BufferAttribute(dir, 4));
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(max * 4).fill(-99), 4).setUsage(THREE.DynamicDrawUsage);
    this.C = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('a', this.A);
    g.setAttribute('c', this.C);
    g.instanceCount = max;
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uTime: U.uTime, uH: { value: 720 } },
        vertexShader: `attribute vec4 d, a, c; uniform float uTime, uH; varying vec4 vC; void main() { float t = uTime - a.w, L = 2.9; vC = vec4(0.0); if (t < 0.0 || t > L) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
          float k = 1.7, sp = 46.0 * c.w * d.w, tr = t; vec3 dir = d.xyz; if (c.w > 1.2) dir.y = dir.y * .5 + .35; vec3 p = a.xyz + dir * sp * (1.0 - exp(-k * tr)) / k; p.y -= tr * tr * 2.3; float f = 1.0 - t / L; vC = vec4(c.rgb * (f * f * 2.6 + step(.9, fract(t * 9.0 + d.w * 31.0)) * f * 3.0), 1.0); vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp(uH * .75 / -q.z, 1.2, 9.0) * (.7 + f); }`,
        fragmentShader:
          'varying vec4 vC; void main() { float r = length(gl_PointCoord - .5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vC.rgb * (1.0 - r) * (1.0 - r * .5), 1.0); }',
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 40;
    m.visible = false;
    scene.add(m);
    this.m = m;
    this.i = 0;
    this.max = max;
    this.until = 0;
  }
  add(x, y, z, color, size = 1, delay = 0) {
    const i = this.i++ % this.max,
      c = new THREE.Color(color);
    this.A.array.set([x, y, z, U.uTime.value + delay], i * 4);
    this.C.array.set([c.r, c.g, c.b, size], i * 4);
    this.A.needsUpdate = this.C.needsUpdate = true;
    this.until = Math.max(this.until, U.uTime.value + delay + 3);
    this.m.visible = true;
  }
  update(h) {
    if (!this.m.visible) return;
    this.m.material.uniforms.uH.value = h;
    if (U.uTime.value > this.until) this.m.visible = false;
  }
}

/** Beams of light that sweep the sky after dark: [x, y, z, r, g, b, lean, speed]. */
export class Beams {
  constructor(scene, list, length = 130) {
    const g = new THREE.InstancedBufferGeometry();
    // two crossed blades, 0 at the lamp and 1 at the far end
    const p = [],
      idx = [];
    for (let k = 0; k < 2; k++) {
      const o = p.length / 3;
      for (const [w, h] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ])
        p.push(k ? 0 : w, h, k ? w : 0);
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => [l[0], l[1], l[2], l[6]])), 4));
    g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => [l[3], l[4], l[5], l[7]])), 4));
    g.instanceCount = list.length;
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uTime: U.uTime, uNight: U.uNight, uL: { value: length } },
        vertexShader:
          'attribute vec4 a, c; uniform float uTime, uL; varying vec2 v; varying vec3 k; void main() { float t = uTime * c.w + a.x * .37 + a.z * .21, q = a.w * (.55 + .45 * sin(t * .7)), w = t * .9; vec3 d = normalize(vec3(sin(w) * sin(q), cos(q), cos(w) * sin(q))), s = normalize(cross(d, vec3(0.0, 0.0, 1.0))), u = cross(s, d); float r = .35 + position.y * uL * .045; vec3 p = a.xyz + d * position.y * uL + (s * position.x + u * position.z) * r; v = vec2(position.x + position.z, position.y); k = c.rgb; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
        fragmentShader:
          'uniform float uNight; varying vec2 v; varying vec3 k; void main() { float a = max(0.0, 1.0 - v.x * v.x) * pow(max(0.0, 1.0 - v.y), 1.6); gl_FragColor = vec4(k * a * a * .5 * uNight, 1.0); }',
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 38;
    scene.add(m);
    this.m = m;
  }
  update() {
    this.m.visible = U.uNight.value > 0.12;
  }
}

/** Wheels that throw sparks after dark: list of [x, y, z, yaw, radius, turns a second, color]. */
export class Sparks {
  constructor(scene, list, n = 150) {
    const A = [],
      C = [],
      K = [];
    for (const [x, y, z, yaw, r, w, color] of list) {
      const c = new THREE.Color(color);
      for (let i = 0; i < n; i++) {
        A.push(x, y, z, yaw);
        C.push(c.r, c.g, c.b, r);
        K.push(i / n, w, Math.random(), Math.random());
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((A.length / 4) * 3), 3));
    g.setAttribute('a', new THREE.Float32BufferAttribute(A, 4));
    g.setAttribute('c', new THREE.Float32BufferAttribute(C, 4));
    g.setAttribute('k', new THREE.Float32BufferAttribute(K, 4));
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uTime: U.uTime, uNight: U.uNight, uH: { value: 720 } },
        vertexShader: `attribute vec4 a, c, k; uniform float uTime, uH, uNight; varying vec3 vC; void main() { float L = .55 + k.z * .7, q = uTime / L + k.x * 7.0 + k.w, t = fract(q) * L, b = uTime - t; float on = smoothstep(.0, .1, sin(b * .21 + a.x * .7) + .35) * smoothstep(.25, .6, uNight);
          float s = sign(k.y), an = b * k.y * 6.2832 + floor(k.x * 4.0) * 1.5708, r = c.w; vec2 o = vec2(cos(an), sin(an)) * r, d = vec2(-sin(an), cos(an)) * s * -1.0 + vec2(cos(an), sin(an)) * .35; float v = 5.0 + k.w * 6.0; vec2 p = o + d * v * (1.0 - exp(-t * 1.7)) / 1.7; p.y -= t * t * 3.2;
          vec3 w = a.xyz + vec3(p.x * cos(a.w), p.y, -p.x * sin(a.w)) + vec3(sin(a.w), 0.0, cos(a.w)) * (k.z - .5) * t * 2.0; float f = 1.0 - t / L; vC = c.rgb * f * f * 2.2 * on; vec4 e = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = on < .01 ? 0.0 : clamp(uH * .11 / -e.z, 1.0, 6.0) * (.6 + f * .8); }`,
        fragmentShader:
          'varying vec3 vC; void main() { float r = length(gl_PointCoord - .5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vC * (1.0 - r), 1.0); }',
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 39;
    scene.add(m);
    this.m = m;
    [this.x, , this.z] = list[0];
  }
  update(h, eye) {
    this.m.visible = U.uNight.value > 0.25 && Math.hypot(eye.x - this.x, eye.z - this.z) < 900;
    this.m.material.uniforms.uH.value = h;
  }
}

/** Paper lanterns that rise after dark and drift away with the wind. `at` = [x, y, z], `spread` = meters around it. */
export class Lanterns {
  constructor(scene, at, spread, colors, n = 130) {
    const K = [],
      C = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832,
        r = Math.sqrt(Math.random()) * spread,
        c = new THREE.Color(colors[i % colors.length]);
      K.push(at[0] + Math.cos(a) * r, at[1], at[2] + Math.sin(a) * r, Math.random());
      C.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('k', new THREE.Float32BufferAttribute(K, 4));
    g.setAttribute('c', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uTime: U.uTime, uNight: U.uNight, uH: { value: 720 } },
        vertexShader:
          'attribute vec4 k; attribute vec3 c; uniform float uTime, uH, uNight; varying vec3 vC; void main() { float q = uTime / 95.0 + k.w, t = fract(q), s = k.w * 40.0; vec3 p = k.xyz + vec3(sin(uTime * .23 + s) * 3.0 * t + t * t * 90.0, 2.0 + t * 150.0, cos(uTime * .19 + s * 1.3) * 3.0 * t - t * t * 46.0); float f = smoothstep(0.0, .02, t) * smoothstep(1.0, .72, t); vC = c * f * (.82 + .18 * sin(uTime * 7.0 + s)) * smoothstep(.3, .7, uNight) * 1.5; vec4 e = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = clamp(uH * 1.35 / -e.z, 1.4, 40.0); }',
        // a bag of light: round at the top, narrower at the flame
        fragmentShader:
          'varying vec3 vC; void main() { vec2 p = (gl_PointCoord - .5) * 2.0; float w = mix(.74, .5, smoothstep(-.6, .9, p.y)); float a = smoothstep(w, w - .12, abs(p.x)) * smoothstep(.95, .84, abs(p.y)); if (a < .01) discard; gl_FragColor = vec4(vC * (.55 + .9 * smoothstep(-.7, .9, p.y)) * a, a); }',
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 37;
    scene.add(m);
    this.m = m;
  }
  update(h) {
    this.m.visible = U.uNight.value > 0.3;
    this.m.material.uniforms.uH.value = h;
  }
}
