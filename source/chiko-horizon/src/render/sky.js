// Sky dome, sun + moon light, day/night palette and weather blending. All colors come from the entry's palette file.
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js';
import { U, SKY_GLSL, NOISE_GLSL } from './shared.js';
import { clamp, lerp, smooth, damp } from '../core/math.js';
import { OFF } from '../world/snow.js';

const SKY_FS = /* glsl */ `
varying vec3 vDir; uniform sampler2D uNoise; uniform vec4 uCloud; uniform vec3 uCloudL, uCloudD, uMoonDir; uniform float uStars, uDisc, uDetail; ${SKY_GLSL} ${NOISE_GLSL}
float cl(vec2 p) { float a = texture2D(uNoise, p).g; a = a * .72 + texture2D(uNoise, p * 2.7 + .31).g * .28; return a; }
void main() {
  vec3 d = normalize(vDir); vec3 c = skyBase(vec3(d.x, max(d.y, 0.0), d.z)); float mu = dot(d, uSunDir);
  if (uStars > 0.01 && d.y > 0.0) { vec3 q = d * 210.0; vec3 a = abs(d); vec2 s = a.x > a.y && a.x > a.z ? d.yz / a.x : a.y > a.z ? d.xz / a.y : d.xy / a.z; vec2 g = s * 130.0; vec2 id = floor(g) + (a.x > a.y && a.x > a.z ? 31.0 : a.y > a.z ? 77.0 : 13.0); vec3 h = h32(id); float st = smoothstep(.08 + h.z * .07, 0.0, length(fract(g) - .2 - h.xy * .6)) * step(.86, h.z); float tw = .75 + .25 * sin(uTime * (2.0 + h.x * 4.0) + h.y * 40.0); c += vec3(.9, .95, 1.1) * st * tw * uStars * (0.35 + h.x) * smoothstep(0.0, .2, d.y); float band = exp(-pow(dot(d, normalize(vec3(.5, .45, -.74))) * 3.4, 2.0)); vec2 dome = d.xz / (d.y + .8); c += vec3(.10, .11, .17) * band * uStars * texture2D(uNoise, dome * .55).g * .55; float m = dot(d, uMoonDir); c += vec3(1.0, .97, .88) * (smoothstep(.99955, .99972, m) * 2.6 * (.75 + .5 * texture2D(uNoise, dome * 8.0).r) + pow(max(m, 0.0), 420.0) * .22) * uStars; }
  float disc = smoothstep(.99962, .99984, mu); float clouds = 0.0;
  if (d.y > 0.005 && uCloud.x > 0.01) {
    vec2 p = d.xz / (d.y + .16) * uCloud.z + uCloud.w; vec2 drift = uWind.xy * uTime * .0011; float n = cl(p * .5 + drift); float cov = 1.0 - uCloud.x; float e = smoothstep(cov, cov + uCloud.y, n);
    if (e > 0.001) { vec2 toS = normalize(uSunDir.xz + 1e-4) * .02; float n2 = cl(p * .5 + drift + toS), n3 = uDetail > .5 ? cl(p * .5 + drift + toS * 2.6) : n2; float sh = clamp((n - n2) * 5.0 + (n - n3) * 2.2 + .46, 0.0, 1.0); float thick = smoothstep(cov, 1.0, n); vec3 cc = mix(uCloudD, uCloudL, sh * (1.0 - thick * .45)); cc += uGlow * pow(max(mu, 0.0), 10.0) * (1.0 - thick) * 1.3; float fade = smoothstep(.0, .14, d.y); clouds = e * fade * .94; c = mix(c, mix(skyBase(d), cc, .55 + .45 * fade), clouds); }
    float ci = smoothstep(.55, .95, texture2D(uNoise, d.xz / (d.y + .3) * vec2(.12, .34) + drift * .4).r) * .2 * smoothstep(.05, .4, d.y) * (1.0 - uCloud.x); c = mix(c, uCloudL * 1.02, ci);
  }
  c += uSunCol * disc * uDisc * (1.0 - clouds) * 1.6; float low = uFog.w * exp(-max(d.y, 0.0) * 5.0); c = mix(c, skyBase(vec3(d.x, .05, d.z)), clamp(low, 0.0, 1.0)); if (d.y < 0.0) c = mix(c, uAmbG * .5, smoothstep(0.0, -.25, d.y)); c += (h21(gl_FragCoord.xy + fract(uTime)) - .5) / 420.0;
  gl_FragColor = vec4(c, 1.0);
}`;

const col = (h) => new THREE.Color(h);
export class Sky {
  constructor(scene, renderer, palette, noise) {
    this.p = palette;
    this.keys = palette.sky
      .map((k) => ({
        el: k.el,
        zen: col(k.zen),
        hor: col(k.hor),
        glow: col(k.glow).multiplyScalar(k.glowI ?? 1),
        sun: col(k.sun),
        sunI: k.sunI,
        ambS: col(k.ambS).multiplyScalar(k.ambI),
        ambG: col(k.ambG).multiplyScalar(k.ambI),
        exp: k.exp,
        fog: k.fog,
        cl: col(k.cl).multiplyScalar(k.clI ?? 1),
        cd: col(k.cd).multiplyScalar(k.clI ?? 1),
      }))
      .sort((a, b) => a.el - b.el);
    this.cur = {
      zen: col(0),
      hor: col(0),
      glow: col(0),
      sun: col(0),
      ambS: col(0),
      ambG: col(0),
      cl: col(0),
      cd: col(0),
      sunI: 1,
      exp: 1,
      fog: 1,
    };
    const g = new THREE.SphereGeometry(1, 40, 24);
    this.uni = {
      ...U,
      uNoise: { value: noise },
      uCloud: { value: new THREE.Vector4(0.4, 0.35, 0.9, 0) },
      uCloudL: { value: col('#fff') },
      uCloudD: { value: col('#889') },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
      uStars: { value: 0 },
      uDisc: { value: 40 },
      uDetail: { value: 1 },
    };
    U.uNoise.value = noise;
    const mk = (uniforms) =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader:
          'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 50.0, 1.0); gl_Position = p.xyww; }',
        fragmentShader: SKY_FS,
        side: THREE.BackSide,
        depthWrite: false,
        depthFunc: THREE.LessEqualDepth,
        toneMapped: false,
      });
    this.mat = mk(this.uni);
    this.dome = new THREE.Mesh(g, this.mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 900;
    scene.add(this.dome);
    this.light = new SunLight('#fff', 5);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(2048, 2048);
    this.light.shadow.camera.far = 240;
    this.light.shadow.camera.near = 1;
    this.light.shadow.bias = -0.0002;
    this.light.shadow.normalBias = 0.06;
    this.light.shadow.radius = 2.2;
    scene.add(this.light);
    // reflections: a tiny scene holding only the sky, filtered into an environment map now and then
    this.pm = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    const ed = new THREE.Mesh(g, mk({ ...this.uni, uDisc: { value: 0 }, uDetail: { value: 0 } }));
    ed.frustumCulled = false;
    this.envScene.add(ed);
    this.envT = -99;
    this.env = null;
    this.scene = scene;
    this.hour = 9;
    this.weather = 'clear';
    const w = palette.weather.clear;
    this.w = { ...w };
    this.wt = w;
    this.sunDir = new THREE.Vector3();
    this.flash = 0;
    this.wind = [0, 0];
    this.gust = 0;
    this.exposure = 1;
    /** Where the snow line should be (world meters), where it is now, and how much has freshly fallen. */
    this.snowTo = OFF;
    this.snowLine = OFF;
    this.fresh = 0;
  }
  /** Moves the snow line: at once, or slowly at `rate` meters per second. */
  setSnowLine(y, instant = true, rate = 2) {
    this.snowTo = y;
    this.snowRate = rate;
    if (instant) this.snowLine = y;
  }
  setWeather(id, instant) {
    if (!this.p.weather[id]) return;
    this.weather = id;
    this.wt = this.p.weather[id];
    if (instant) {
      this.w = { ...this.wt };
      U.uWet.value = this.wt.rain > 0.2 ? 1 : 0;
      this.fresh = (this.wt.snow || 0) > 0.2 ? 0.5 : 0;
    }
  }
  update(dt, hour, cam, t) {
    this.hour = hour;
    // summer: the sun is up from `day[0]` to `day[1]`, and the night is short
    const [rise, set] = this.p.day || [6, 18],
      up = hour >= rise && hour <= set,
      a = up ? ((hour - rise) / (set - rise)) * Math.PI : Math.PI + (((hour - set + 24) % 24) / (24 - set + rise)) * Math.PI,
      el = Math.sin(a) * 1.16;
    const ce = Math.cos(el);
    this.sunDir.set(Math.cos(a) * ce, Math.sin(el), Math.sin(a > Math.PI ? a - Math.PI : a) * 0.62 * ce + 0.12).normalize();
    const deg = Math.asin(this.sunDir.y) * 57.2958;
    for (const k in this.w) if (typeof this.wt[k] === 'number') this.w[k] = damp(this.w[k], this.wt[k], 0.09, dt);
    const W = this.w;
    let i = 0;
    const K = this.keys;
    while (i < K.length - 2 && deg > K[i + 1].el) i++;
    const A = K[i],
      B = K[i + 1],
      f = clamp((deg - A.el) / (B.el - A.el), 0, 1),
      C = this.cur;
    for (const k of ['zen', 'hor', 'glow', 'sun', 'ambS', 'ambG', 'cl', 'cd']) C[k].copy(A[k]).lerp(B[k], f);
    for (const k of ['sunI', 'exp', 'fog']) C[k] = lerp(A[k], B[k], f);
    const night = smooth(2, -7, deg);
    U.uNight.value = night;
    const gray = W.gray;
    const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
    const mute = (c, k, m = 1) => {
      const l = lum(c);
      c.r = lerp(c.r, l * 0.98, k) * m;
      c.g = lerp(c.g, l, k) * m;
      c.b = lerp(c.b, l * 1.04, k) * m;
    };
    mute(C.zen, gray, 1 - gray * 0.1);
    C.zen.lerp(C.hor, gray * 0.62);
    mute(C.hor, gray * 0.8, 1 - gray * 0.22);
    mute(C.ambS, gray * 0.7, 1 + gray * 0.06);
    C.glow.multiplyScalar(1 - gray * 0.85);
    mute(C.cl, gray * 0.8, 1 - gray * 0.45);
    mute(C.cd, gray * 0.8, 1 - gray * 0.35);
    // one directional light plays the sun by day and the moon by night
    const day = smooth(-5, -1.5, deg),
      moon = smooth(-6.5, -11, deg);
    const m = this.uni.uMoonDir.value.set(-this.sunDir.x * 0.8, Math.max(0.35, -this.sunDir.y), -0.35).normalize();
    const L = day > 0 ? this.sunDir : m;
    if (day > 0 && L.y < 0.035) {
      this._ld ||= new THREE.Vector3();
      this._ld.copy(L);
      this._ld.y = 0.035;
      this._ld.normalize();
    }
    const D = day > 0 && L.y < 0.035 ? this._ld : L;
    U.uLightDir.value.copy(D);
    this.light.position.copy(D).multiplyScalar(100);
    this.light.color.copy(C.sun);
    this.light.intensity = C.sunI * (day > 0 ? day : moon) * W.sun;
    this.flash = Math.max(0, this.flash - dt * 3.5);
    U.uSunDir.value.copy(this.sunDir.y > -0.12 ? this.sunDir : m);
    U.uSunCol.value.copy(C.sun).multiplyScalar(C.sunI * W.sun * (day > 0 ? day : moon));
    U.uZen.value.copy(C.zen);
    U.uHor.value.copy(C.hor);
    U.uGlow.value.copy(C.glow);
    U.uAmbS.value.copy(C.ambS).multiplyScalar(1 + this.flash * 9);
    U.uAmbG.value.copy(C.ambG);
    if (this.flash > 0) {
      U.uHor.value.addScalar(this.flash * 0.7);
    }
    U.uDust.value.set(this.p.dust || '#b58a5c');
    U.uFog.value.set(0.000145 * C.fog * W.fog, 0.0021, W.dust, W.low);
    // the same cloud rains on the plains and snows on the peaks
    if (this.snowLine < this.snowTo) this.snowLine = Math.min(this.snowTo, this.snowLine + this.snowRate * dt);
    else if (this.snowLine > this.snowTo) this.snowLine = Math.max(this.snowTo, this.snowLine - this.snowRate * dt);
    const cold = smooth(this.snowLine - 150, this.snowLine - 40, cam.position.y);
    const snowing = Math.max(W.snow || 0, W.rain * cold);
    U.uRain.value = W.rain * (1 - cold);
    U.uFlakes.value = snowing;
    this.fresh = clamp(this.fresh + ((W.snow || 0) > 0.25 ? W.snow * 0.0085 : -0.006) * dt, 0, 0.94);
    U.uSnow.value.set(this.snowLine, this.fresh, snowing, 0);
    U.uTime.value = t;
    U.uCam.value.copy(cam.position);
    U.uWet.value = clamp(U.uWet.value + (U.uRain.value > 0.25 ? U.uRain.value * 0.05 : -0.012) * dt, 0, 1);
    this.gust = lerp(this.gust, Math.sin(t * 0.37) * Math.sin(t * 0.83 + 2) * 0.5 + 0.5, 1 - Math.exp(-dt));
    const wd = (this.p.windDir ?? 0.5) + Math.sin(t * 0.05) * 0.25,
      ws = W.wind * (0.7 + this.gust * 0.6);
    this.wind[0] = Math.cos(wd) * ws;
    this.wind[1] = Math.sin(wd) * ws;
    U.uWind.value.set(Math.cos(wd), Math.sin(wd), clamp(ws / 14, 0.08, 1.3), t);
    this.uni.uCloud.value.set(W.cover, W.soft, 0.4, 3.7);
    this.uni.uCloudL.value.copy(C.cl).addScalar(this.flash * 2);
    this.uni.uCloudD.value.copy(C.cd);
    this.uni.uStars.value = night * (1 - W.cover * 0.6) * (1 - gray);
    this.uni.uDisc.value = 30 * W.sun;
    this.exposure = C.exp * lerp(1, 1.12, gray);
    if (W.rain > 0.75 && Math.random() < dt * (W.storm ?? 0.05)) {
      this.flash = 1;
      this.onThunder && this.onThunder();
    }
  }
  refreshEnv(t, force) {
    if (!force && t - this.envT < 7) return;
    this.envT = t;
    const old = this.env;
    this.env = this.pm.fromScene(this.envScene, 0, 0.1, 100);
    this.scene.environment = this.env.texture;
    if (old) old.dispose();
  }
}
