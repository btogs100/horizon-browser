// HDR frame -> bloom -> speed blur, grading and tone mapping -> screen. Also applies the photo-mode filters.
import * as THREE from 'three';
import { blit, passMat, NOISE_GLSL } from './shared.js';

export const FILTERS = {
  none: { name: 'Clean' },
  golden: { name: 'Golden hour', tint: [1.09, 1.02, 0.82], sat: 1.2, con: 1.04, lift: [0.02, 0.012, 0], vig: 0.45 },
  redearth: { name: 'Red earth', tint: [1.14, 0.96, 0.86], sat: 1.32, con: 1.12, lift: [0.014, 0.002, 0], vig: 0.55 },
  buster: { name: 'Southerly', tint: [0.92, 1.01, 1.1], sat: 0.9, con: 1.08, lift: [0.0, 0.012, 0.03], vig: 0.35 },
  postcard: {
    name: 'Old postcard',
    tint: [1.06, 1.0, 0.84],
    sat: 0.62,
    con: 0.88,
    lift: [0.07, 0.05, 0.03],
    vig: 0.75,
    grain: 0.09,
    border: 1,
  },
  paper: { name: 'Fish and chip paper', tint: [1.0, 1.0, 1.03], sat: 0.0, con: 1.22, lift: [0, 0, 0], vig: 0.7, grain: 0.06 },
  neon: { name: 'Motel neon', tint: [1.04, 0.9, 1.12], sat: 1.4, con: 1.1, lift: [0.025, 0.0, 0.045], vig: 0.8 },
  coffee: {
    name: 'Weak tea',
    tint: [1.12, 0.97, 0.76],
    sat: 0.55,
    con: 1.02,
    lift: [0.035, 0.018, 0.0],
    vig: 0.6,
    grain: 0.04,
  },
};

const FINAL = /* glsl */ `
varying vec2 vUv; uniform sampler2D tD, tB, tZ; uniform vec2 uPx; uniform float uExp, uBloom, uSpeed, uVig, uSat, uCon, uGrain, uT, uFx, uBorder, uDofF, uDofA, uAsp, uFade, uCB; uniform vec3 uTint, uLift; uniform vec2 uCtr; ${NOISE_GLSL}
vec3 aces(vec3 v) { v = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * v; vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); } vec3 S(vec2 u) { vec3 c = min(texture2D(tD, u).rgb, vec3(40.)); return c.r + c.g + c.b < 200. ? max(c, vec3(0.)) : vec3(.2); }
float lz(vec2 u) { float z = texture2D(tZ, u).r * 2. - 1.; return 2. * .3 * 9000. / (9000.3 - z * 8999.7); }
void main() {
  vec2 u = vUv; vec3 c;
  if (uDofA > .001) { float z = lz(u); float coc = clamp(abs(z - uDofF) / max(z, .5) * uDofA, 0., 1.) * 14.; vec3 s = S(u); float w = 1.; if (coc > .4) for (int i = 1; i < 40; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) / 40.) * coc; vec2 o = vec2(cos(a), sin(a)) * r * uPx * 1.6; float z2 = lz(u + o); float c2 = clamp(abs(z2 - uDofF) / max(z2, .5) * uDofA, 0., 1.) * 14.; float k = z2 < z - .5 ? step(r, c2) : 1.; vec3 q = S(u + o); s += q * k; w += k; } c = s / w; }
  else if (uSpeed > .003) { vec2 d = (u - uCtr) * vec2(uAsp, 1.); float r = length(d); float k = uSpeed * smoothstep(.22, 1.05, r); c = S(u); if (k > .002) { float j = h21(gl_FragCoord.xy + uT * 60.); for (int i = 1; i < 7; i++) c += S(u - (u - uCtr) * k * (float(i) - j) / 6.); c /= 7.; } }
  else if (uFx > .5) { vec3 m = S(u); float lm = lum(m / (1. + m)), a = lum(S(u + vec2(-1, -1) * uPx * .5) / (1. + S(u + vec2(-1, -1) * uPx * .5))), b = lum(S(u + vec2(1, -1) * uPx * .5) / (1. + S(u + vec2(1, -1) * uPx * .5))), e = lum(S(u + vec2(-1, 1) * uPx * .5) / (1. + S(u + vec2(-1, 1) * uPx * .5))), f = lum(S(u + vec2(1, 1) * uPx * .5) / (1. + S(u + vec2(1, 1) * uPx * .5))); float mn = min(lm, min(min(a, b), min(e, f))), mx = max(lm, max(max(a, b), max(e, f))); if (mx - mn > max(.03, mx * .1)) { vec2 dr = vec2(-((a + b) - (e + f)), (a + e) - (b + f)); float q = 1. / (min(abs(dr.x), abs(dr.y)) + max((a + b + e + f) * .03, .008)); dr = clamp(dr * q, -6., 6.) * uPx; vec3 A = .5 * (S(u + dr * -.1667) + S(u + dr * .1667)); vec3 B = A * .5 + .25 * (S(u + dr * -.5) + S(u + dr * .5)); float lb = lum(B / (1. + B)); c = lb < mn || lb > mx ? A : B; } else c = m; }
  else c = S(u);
  if (uBloom > .001) c += texture2D(tB, u).rgb * uBloom; vec2 q = (u - .5) * vec2(mix(1., uAsp, .5), 1.); c *= 1. - uVig * smoothstep(.25, .95, length(q)) * .62; c = aces(c * uExp); c = pow(c, vec3(1. / 2.2)); c = c * uTint + uLift * (1. - c); float l = lum(c); c = mix(vec3(l), c, uSat); c = (c - .5) * uCon + .5;
  if (uCB > .5) { vec3 lms = mat3(.31399, .15537, .01775, .63951, .75789, .10944, .04649, .08670, .87256) * c; vec3 sim = uCB < 1.5 ? vec3(1.05118 * lms.y - .05116 * lms.z, lms.y, lms.z) : uCB < 2.5 ? vec3(lms.x, .9513 * lms.x + .04866 * lms.z, lms.z) : vec3(lms.x, lms.y, -.86744 * lms.x + 1.86727 * lms.y); vec3 r = mat3(5.47221, -1.12524, .02980, -4.64189, 2.29317, -.19318, .16963, -.16789, 1.16364) * sim; vec3 er = c - r; c += (uCB < 2.5 ? vec3(0., er.r * .7 + er.g, er.r * .7 + er.b) : vec3(er.r + er.b * .7, er.g + er.b * .7, 0.)) * .8; }
  c += (h21(gl_FragCoord.xy * 1.3 + fract(uT) * 91.) - .5) * (uGrain + .006); if (uBorder > .5) { vec2 b = min(u, 1. - u) * vec2(uAsp, 1.); float e = min(b.x, b.y); c = mix(vec3(.94, .90, .80), c, smoothstep(.028, .030, e)); } gl_FragColor = vec4(clamp(c * uFade, 0., 1.), 1.);
}`;

export class Post {
  constructor(renderer, q) {
    this.r = renderer;
    this.q = q;
    this.scale = 1;
    this.exposure = 1;
    this.speed = 0;
    this.fade = 1;
    this.cb = 0;
    this.filter = 'none';
    this.dof = { f: 8, a: 0 };
    this.zt = null;
    const u = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
    this.fin = passMat(
      FINAL,
      u({
        tD: null,
        tB: null,
        tZ: null,
        uPx: new THREE.Vector2(),
        uExp: 1,
        uBloom: 0,
        uSpeed: 0,
        uVig: 0.3,
        uSat: 1.04,
        uCon: 1.02,
        uGrain: 0,
        uT: 0,
        uFx: 0,
        uBorder: 0,
        uDofF: 8,
        uDofA: 0,
        uAsp: 1.77,
        uFade: 1,
        uCB: 0,
        uTint: new THREE.Vector3(1, 1, 1),
        uLift: new THREE.Vector3(),
        uCtr: new THREE.Vector2(0.5, 0.54),
      }),
    );
    this.pre = passMat(
      'varying vec2 vUv; uniform sampler2D t; uniform vec2 p; uniform float th; void main() { vec3 a = texture2D(t, vUv + p * vec2(-1, -1)).rgb, b = texture2D(t, vUv + p * vec2(1, -1)).rgb, c = texture2D(t, vUv + p * vec2(-1, 1)).rgb, d = texture2D(t, vUv + p).rgb; vec4 w = 1. / (1. + vec4(max(a.r, max(a.g, a.b)), max(b.r, max(b.g, b.b)), max(c.r, max(c.g, c.b)), max(d.r, max(d.g, d.b)))); vec3 s = (a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.)); s = min(max(s, vec3(0.)), vec3(24.)); if (!(s.r + s.g + s.b < 100.)) s = vec3(0.); float l = max(s.r, max(s.g, s.b)); gl_FragColor = vec4(s * smoothstep(th, th * 2.6, l), 1.); }',
      u({ t: null, p: new THREE.Vector2(), th: 1.5 }),
    );
    this.dn = passMat(
      'varying vec2 vUv; uniform sampler2D t; uniform vec2 p; void main() { vec3 s = texture2D(t, vUv).rgb * 4.; s += texture2D(t, vUv + p * vec2(-1, -1)).rgb + texture2D(t, vUv + p * vec2(1, -1)).rgb + texture2D(t, vUv + p * vec2(-1, 1)).rgb + texture2D(t, vUv + p).rgb; gl_FragColor = vec4(s / 8., 1.); }',
      u({ t: null, p: new THREE.Vector2() }),
    );
    this.up = passMat(
      'varying vec2 vUv; uniform sampler2D t; uniform vec2 p; void main() { vec3 s = texture2D(t, vUv + vec2(-2, 0) * p).rgb + texture2D(t, vUv + vec2(2, 0) * p).rgb + texture2D(t, vUv + vec2(0, 2) * p).rgb + texture2D(t, vUv + vec2(0, -2) * p).rgb; s += 2. * (texture2D(t, vUv + p * vec2(-1, 1)).rgb + texture2D(t, vUv + p).rgb + texture2D(t, vUv + p * vec2(1, -1)).rgb + texture2D(t, vUv - p).rgb); gl_FragColor = vec4(s / 12., .72); }',
      u({ t: null, p: new THREE.Vector2() }),
      { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, transparent: true },
    );
    this.setSize(16, 16);
  }
  setSize(w, h) {
    this.w = w;
    this.h = h;
    this._alloc();
  }
  _alloc() {
    const w = Math.max(8, Math.round(this.w * this.scale)),
      h = Math.max(8, Math.round(this.h * this.scale));
    if (this.rt && this.rt.width === w && this.rt.height === h && this.rt.samples === this.q.msaa && !!this.zt === !!this.wantZ)
      return;
    this.rt?.dispose();
    this.zt?.dispose();
    this.zt = this.wantZ ? new THREE.DepthTexture(w, h, THREE.UnsignedIntType) : null;
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: this.q.msaa,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      ...(this.zt ? { depthTexture: this.zt } : {}),
    });
    (this.mips || []).forEach((m) => m.dispose());
    this.mips = [];
    if (this.q.bloom) {
      let a = w >> 1,
        b = h >> 1;
      for (let i = 0; i < 6 && a > 6 && b > 6; i++) {
        this.mips.push(
          new THREE.WebGLRenderTarget(a, b, {
            type: THREE.HalfFloatType,
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            depthBuffer: false,
          }),
        );
        a >>= 1;
        b >>= 1;
      }
    }
  }
  setScale(s) {
    if (Math.abs(s - this.scale) < 0.02) return;
    this.scale = s;
    this._alloc();
  }
  depth(on) {
    if (!!this.wantZ === on) return;
    this.wantZ = on;
    this._alloc();
  }
  render(scene, cam, t) {
    const r = this.r;
    r.setRenderTarget(this.rt);
    r.render(scene, cam);
    const M = this.mips;
    if (M.length) {
      const ac = r.autoClear;
      this.pre.uniforms.t.value = this.rt.texture;
      this.pre.uniforms.p.value.set(1 / this.rt.width, 1 / this.rt.height);
      this.pre.uniforms.th.value = 1.15 / this.exposure;
      blit(r, this.pre, M[0]);
      for (let i = 1; i < M.length; i++) {
        this.dn.uniforms.t.value = M[i - 1].texture;
        this.dn.uniforms.p.value.set(1 / M[i - 1].width, 1 / M[i - 1].height);
        blit(r, this.dn, M[i]);
      }
      r.autoClear = false;
      for (let i = M.length - 1; i > 0; i--) {
        this.up.uniforms.t.value = M[i].texture;
        this.up.uniforms.p.value.set(0.5 / M[i].width, 0.5 / M[i].height);
        blit(r, this.up, M[i - 1]);
      }
      r.autoClear = ac;
    }
    const u = this.fin.uniforms,
      F = FILTERS[this.filter] || FILTERS.none;
    u.tD.value = this.rt.texture;
    u.tB.value = M[0]?.texture || null;
    u.tZ.value = this.zt;
    u.uPx.value.set(1 / this.rt.width, 1 / this.rt.height);
    u.uExp.value = this.exposure * 0.94 * (this.boost ?? 1);
    u.uBloom.value = M.length ? 0.055 : 0;
    u.uSpeed.value = this.q.blur ? this.speed : 0;
    u.uT.value = t % 100;
    u.uFx.value = this.q.msaa ? 0 : 1;
    u.uAsp.value = this.w / this.h;
    u.uFade.value = this.fade;
    u.uCB.value = this.cb;
    u.uDofF.value = this.dof.f;
    u.uDofA.value = this.zt ? this.dof.a : 0;
    u.uVig.value = F.vig ?? 0.28;
    u.uSat.value = (F.sat ?? 1) * 1.05;
    u.uCon.value = (F.con ?? 1) * 1.03;
    u.uGrain.value = F.grain ?? 0;
    u.uBorder.value = F.border ?? 0;
    u.uTint.value.set(...(F.tint || [1, 1, 1]));
    u.uLift.value.set(...(F.lift || [0, 0, 0]));
    r.setRenderTarget(null);
    blit(r, this.fin, null);
  }
}
