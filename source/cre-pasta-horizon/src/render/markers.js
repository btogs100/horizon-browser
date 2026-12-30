// Things that guide the driver: checkpoint gates, the painted route on the road, and signs that float over events.
import * as THREE from 'three';
import { U, SKY_GLSL } from './shared.js';
import { drawIcon } from '../ui/icons.js';
import { clamp, sat } from '../core/math.js';

const GATE_FS = `varying vec2 v; varying vec3 w; uniform vec3 uC, uC2; uniform float uK, uFin, uW; ${SKY_GLSL} void main() { float x = (v.x - .5) * uW, y = v.y; float edge = smoothstep(.55, .0, min(v.x, 1.0 - v.x) * uW); float a = 0.0; vec3 c = uC; a += edge * (1.0 - y * .75) * .95; if (uFin > .5) { vec2 q = floor(vec2(x * 1.1, y * 6.2)); float ch = mod(q.x + q.y, 2.0); float band = step(.68, y); c = mix(uC, mix(vec3(.02), vec3(1.0), ch), band); a += band * .82; } else { float t = fract(abs(x) * .32 - uTime * .9 + abs(y - .5) * .9); float ch = smoothstep(.0, .06, t) * (1.0 - smoothstep(.30, .36, t)); a += ch * smoothstep(1.0, .1, y) * smoothstep(.0, .35, abs(y - .02)) * .24 * step(1.2, abs(x)); } a += exp(-y * 9.0) * .5; a *= uK; if (a < .01) discard; float d = distance(w, uCam); a *= smoothstep(2.0, 9.0, d); vec4 f = airFog(w); gl_FragColor = vec4(mix(c * (1.4 + uNight * .6), f.rgb, f.a * .6), clamp(a, 0.0, .92)); }`;

export class Markers {
  constructor(engine, colors) {
    this.e = engine;
    this.col = { next: new THREE.Color(colors.next), far: new THREE.Color(colors.far), fin: new THREE.Color(colors.finish) };
    const g = new THREE.PlaneGeometry(1, 1);
    this.gates = [0, 1].map(() => {
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            ...U,
            uC: { value: new THREE.Color() },
            uC2: { value: new THREE.Color() },
            uK: { value: 1 },
            uFin: { value: 0 },
            uW: { value: 12 },
          },
          vertexShader:
            'varying vec2 v; varying vec3 w; void main() { v = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
          fragmentShader: GATE_FS,
        }),
      );
      m.renderOrder = 940;
      m.frustumCulled = false;
      m.visible = false;
      engine.scene.add(m);
      return m;
    });
    this._ribbon();
    this._pins();
    this.t = 0;
    this.pins = [];
    this.dirty = true;
    engine.systems.push(this);
  }
  /** Shows the next gate and, fainter, the one after it. Pass null to hide both. */
  setGates(a, b) {
    [a, b].forEach((q, i) => {
      const m = this.gates[i];
      if (!q) {
        m.visible = false;
        return;
      }
      m.visible = true;
      const w = q.half * 2 + 5,
        h = q.finish ? 7.5 : 5.2;
      m.position.set(q.x, q.y + h / 2 - 0.3, q.z);
      m.scale.set(w, h, 1);
      m.rotation.y = Math.atan2(q.tx, q.tz);
      const u = m.material.uniforms;
      u.uW.value = w;
      u.uFin.value = q.finish || q.line ? 1 : 0;
      u.uC.value.copy(q.finish ? this.col.fin : i ? this.col.far : this.col.next);
      u.uK.value = i ? 0.45 : 1;
    });
  }
  _ribbon() {
    const N = (this.rn = 74);
    const g = (this.rg = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(N * 8), 4).setUsage(THREE.DynamicDrawUsage));
    const I = [];
    for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(I);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -10,
      uniforms: { ...U, uMode: { value: 0 }, uCB: { value: 0 } },
      vertexShader:
        'attribute vec4 a; varying vec4 v; varying vec3 w; void main() { v = a; w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec4 v; varying vec3 w; uniform float uTime, uMode, uCB, uNight; void main() { float x = abs(v.x); float s = v.y; float t = fract(s * .16 + x * .5); float ch = smoothstep(.0, .08, t) * (1.0 - smoothstep(.42, .5, t)) * step(x, .96); vec3 go = uCB > .5 ? vec3(.10, .40, .95) : vec3(.10, .62, .28), slow = uCB > .5 ? vec3(1.0, .62, .02) : vec3(.95, .55, .03), stop = uCB > .5 ? vec3(.92, .22, .02) : vec3(.90, .06, .03); vec3 c = uMode < .5 ? vec3(.95, .55, .05) : v.z < .5 ? mix(go, slow, v.z * 2.0) : mix(slow, stop, v.z * 2.0 - 1.0); float a = ch * v.w * .78; if (a < .01) discard; gl_FragColor = vec4(c * (1.0 + uNight * .5), a); }',
    });
    this.rm = new THREE.Mesh(g, m);
    this.rm.frustumCulled = false;
    this.rm.renderOrder = 23;
    this.rm.visible = false;
    this.rm.matrixAutoUpdate = false;
    this.e.scene.add(this.rm);
  }
  /**
   * Paints arrows on the road. at(s) returns the course point s meters along; brake(s) returns 0 (go) .. 1 (brake hard) or null for a plain route.
   */
  setRibbon(at, from, { step = 2.6, width = 0.9, brake = null, onlyBrake = false, cb = 0 } = {}) {
    if (!at) {
      this.rm.visible = false;
      return;
    }
    const P = this.rg.attributes.position.array,
      A = this.rg.attributes.a.array,
      N = this.rn;
    this.rm.visible = true;
    this.rm.material.uniforms.uMode.value = brake ? 1 : 0;
    this.rm.material.uniforms.uCB.value = cb;
    const s0 = Math.ceil(from / step) * step;
    for (let i = 0; i < N; i++) {
      const s = s0 + i * step,
        p = at(s);
      const nx = -p.tz * width,
        nz = p.tx * width;
      const o = p.off || 0;
      const cx = p.x - p.tz * o,
        cz = p.z + p.tx * o;
      const y = p.y + 0.05;
      const f = sat((i * step) / 7) * sat((N - 1 - i) / 14);
      const b = brake ? brake(s) : 0;
      const k = onlyBrake ? f * sat((b - 0.22) * 3.2) : f;
      P[i * 6] = cx - nx;
      P[i * 6 + 1] = y + (p.bk || 0) * -width;
      P[i * 6 + 2] = cz - nz;
      P[i * 6 + 3] = cx + nx;
      P[i * 6 + 4] = y + (p.bk || 0) * width;
      P[i * 6 + 5] = cz + nz;
      const q = i * 8;
      A[q] = -1;
      A[q + 1] = s;
      A[q + 2] = b;
      A[q + 3] = k;
      A[q + 4] = 1;
      A[q + 5] = s;
      A[q + 6] = b;
      A[q + 7] = k;
    }
    this.rg.attributes.position.needsUpdate = true;
    this.rg.attributes.a.needsUpdate = true;
  }
  /** Enamel plates on toothpicks, the way a snack says what it is. The rim shows the country, a yellow plate wants attention. */
  _pins() {
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 1024;
    this.ctx = c.getContext('2d');
    this.names = [
      'circuit',
      'sprint',
      'street',
      'cross',
      'clock',
      'climb',
      'boat',
      'cheese',
      'chef',
      'table',
      'crepe',
      'pasta',
      'fair',
      'shed',
      'eye',
      'pin',
      'flag',
      'trophy',
      'star',
      'convoy',
    ];
    this.names.forEach((n, i) => drawIcon(this.ctx, n, (i % 5) * 256 + 128, Math.floor(i / 5) * 256 + 128, 192));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.premultiplyAlpha = true;
    t.anisotropy = 4;
    const N = 64;
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.pA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.pB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    geo.setAttribute('iA', this.pA);
    geo.setAttribute('iB', this.pB);
    geo.instanceCount = 0;
    // both parts hang on the same point: `up` is the middle of the plate, `r` its radius
    const head = `attribute vec4 iA, iB; varying vec2 v; varying vec4 b; varying float d, k; uniform vec3 uCam; uniform float uTime; void main() { v = position.xy; b = iB; k = iA.w; d = distance(uCam, iA.xyz); float r = (1.25 + d * .021) * iB.z, up = 5.4 + d * .03 + sin(uTime * 1.6 + iA.x) * .12;`;
    const mk = (pick) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { ...U, tM: { value: t } },
        vertexShader: pick
          ? `${head} vec3 t = normalize(vec3(uCam.xz - iA.xz, 1e-4)); vec3 q = iA.xyz + vec3(t.y, 0.0, -t.x) * position.x * (.09 + d * .0016) + vec3(0.0, (position.y * .5 + .5) * up, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`
          : `${head} vec4 m = viewMatrix * vec4(iA.xyz + vec3(0.0, up, 0.0), 1.0); m.xy += position.xy * r; gl_Position = projectionMatrix * m; }`,
        fragmentShader: pick
          ? `varying vec2 v; varying vec4 b; varying float d, k; void main() { float w = mix(.2, 1.0, smoothstep(-1.0, -.72, v.y)), x = v.x / w, e = fwidth(x) + .02; float a = (1.0 - smoothstep(1.0 - e, 1.0, abs(x))) * b.w * smoothstep(3.0, 10.0, d); if (a < .02) discard; vec3 c = mix(vec3(.95, .74, .42), vec3(.50, .29, .11), smoothstep(-.7, 1.0, x)); gl_FragColor = vec4(c, a); }`
          : `varying vec2 v; varying vec4 b; varying float d, k; uniform sampler2D tM; void main() {
              float q = length(v), e = fwidth(q) + .004;
              float a = 1.0 - smoothstep(.98 - e, .98, q);
              if (a * b.w < .02) discard;
              vec3 ink = vec3(.017, .014, .042), rim = k < -.5 ? vec3(.022, .078, .37) : k > .5 ? vec3(.58, .036, .024) : vec3(.88, .62, .04);
              vec3 c = b.y > .5 ? vec3(.90, .63, .045) : vec3(.97, .97, .94);
              c = mix(c, rim, smoothstep(.76 - e, .76, q));
              c = mix(c, b.y > .5 ? ink : vec3(.97), smoothstep(.72 - e, .72, q) * (1.0 - smoothstep(.76 - e, .76, q)));
              c = mix(c, ink, smoothstep(.93 - e, .93, q));
              vec2 g = vec2(mod(b.x, 5.0), 3.0 - floor(b.x / 5.0));
              vec4 x = texture2D(tM, (g + clamp(v / .96, -1.0, 1.0) * .5 + .5) * vec2(.2, .25), -1.2);
              c = c * (1.0 - x.a) + x.rgb;
              c += .10 * smoothstep(.5, 1.0, v.y - v.x * .5) * (1.0 - smoothstep(.6, .95, q));
              gl_FragColor = vec4(c * 1.04, a * b.w * smoothstep(3.0, 10.0, d));
            }`,
      });
    this.pin = new THREE.Mesh(geo, mk(false));
    this.pick = new THREE.Mesh(geo, mk(true));
    for (const [m, o] of [
      [this.pick, 941],
      [this.pin, 942],
    ]) {
      m.frustumCulled = false;
      m.renderOrder = o;
      this.e.scene.add(m);
    }
    this.max = N;
  }
  /** pins: [{ x, y, z, icon, hot, size, far, side }], `side` -1 west, 1 east, 0 neither */
  setPins(list) {
    this.pins = list;
    this.dirty = true;
  }
  update(dt, cam) {
    this.t += dt;
    const p = cam.position;
    if ((this.tick = (this.tick || 0) + 1) % 8 && !this.dirty) return;
    this.dirty = false;
    const near = this.pins
      .map((q) => ({ q, d: Math.hypot(q.x - p.x, q.z - p.z) }))
      .filter((o) => o.d < (o.q.far || 700))
      .sort((a, b) => b.d - a.d)
      .slice(-this.max);
    near.forEach(({ q, d }, i) => {
      const f = q.far || 700;
      this.pA.setXYZW(i, q.x, q.y, q.z, q.side || 0);
      this.pB.setXYZW(
        i,
        Math.max(0, this.names.indexOf(q.icon)),
        q.hot ? 1 : 0,
        q.size || 1,
        clamp((f - d) / (f * 0.25), 0, 1) * clamp((d - 17) / 14, 0, 1),
      );
    });
    this.pin.geometry.instanceCount = near.length;
    this.pin.visible = this.pick.visible = near.length > 0 && !this.hidden;
    this.pA.needsUpdate = this.pB.needsUpdate = true;
  }
}
