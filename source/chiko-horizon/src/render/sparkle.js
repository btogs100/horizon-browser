// Fireworks and searchlights over the fair. Both are drawn by the graphics card alone: the program only says where and when.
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
