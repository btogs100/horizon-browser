// Draws every car in the world with instancing: one batch per model, detail level and part.
// Paint finish, livery, dirt, dents and lamp states travel as per-instance attributes, so cars never need their own material.
import * as THREE from 'three';
import { enhance, U } from './shared.js';
import { paintLivery, teamLivery, TEAM, finishIndex } from '../game/liveries.js';

const V_PARS = /* glsl */ `
attribute vec4 aP1, aP2, aS, aD, aB; attribute vec2 aRM;
varying vec2 vRM; varying vec3 vO, vON; flat varying vec4 vP1, vP2, vS, vB; varying float vDm;
vec4 dents(vec3 p) { float f = smoothstep(aB.z - 1.0, aB.z + .05, p.z) * aD.x, r = smoothstep(-aB.w + 1.0, -aB.w - .05, p.z) * aD.y, l = smoothstep(aB.x * .4, aB.x, p.x) * aD.z, g = smoothstep(aB.x * .4, aB.x, -p.x) * aD.w; float t = f + r + l + g; if (t < .004) return vec4(0.0);
  vec3 h = sin(vec3(p.x * 9.1 + p.y * 7.3 + aS.w, p.y * 11.7 + p.z * 5.1, p.z * 8.3 + p.x * 6.7)); vec3 n = h * .6 + .4 * sin(p.yzx * 23.0 + h * 2.0); vec3 m = f * vec3(n.x * .05, n.y * .07 + .03, -.15 - .13 * n.z) + r * vec3(n.x * .05, n.y * .06 + .03, .13 + .12 * n.z) + l * vec3(-.06 - .06 * n.x, n.y * .04, n.z * .04) + g * vec3(.06 + .06 * n.x, n.y * .04, n.z * .04); return vec4(m * smoothstep(.12, .4, p.y), t); }
`;
const F_PARS = /* glsl */ `
varying vec2 vRM; varying vec3 vO, vON; flat varying vec4 vP1, vP2, vS, vB; varying float vDm; uniform sampler2D uNoise; uniform float uGlassA; uniform vec3 uCab;
float pAO, cRough, cMetal, cCoat;
float ch21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void grime(inout vec3 c) { float dirt = vS.w; if (dirt > .01) { float n = texture2D(uNoise, vO.zy * vec2(.33, .5) + vO.x * .21).r; float low = 1.0 - smoothstep(.1, 1.1, vO.y); float k = clamp(dirt * (low * 1.35 + .22) * (.35 + n * 1.1), 0.0, .92); c = mix(c, uDust * .55, k); cRough = mix(cRough, .92, k); cMetal *= 1.0 - k; cCoat *= 1.0 - k; } }
`;
const PAINT = /* glsl */ `
pAO = vColor.a; float fin = floor(vP1.w + .5); vec3 base = vP1.rgb; cCoat = fin == 2.0 ? 0.0 : 1.0; cRough = fin < .5 ? .3 : fin < 1.5 ? .34 : fin < 2.5 ? .62 : fin < 3.5 ? .3 : .07; cMetal = fin < .5 ? 0.0 : fin < 1.5 ? .55 : fin < 2.5 ? .05 : fin < 3.5 ? .4 : 1.0;
if (vP2.w > -.5) {
  vec3 an = abs(normalize(vON)); vec3 dx = dFdx(vO), dy = dFdy(vO); float L = vB.z + vB.w; vec2 uv, gx, gy;
  if (an.y > .64 && vO.y > vB.y * .32) { uv = vec2((vB.z - vO.z) / L, .5 + clamp((vO.x + vB.x) / (2.0 * vB.x), .002, .998) * .3125); gx = vec2(-dx.z / L, dx.x / (2.0 * vB.x) * .3125); gy = vec2(-dy.z / L, dy.x / (2.0 * vB.x) * .3125); }
  else if (an.z > an.x * 1.25) { float s = vON.z > 0.0 ? 1.0 : -1.0; uv = vec2((s > 0.0 ? 0.0 : .5) + clamp((s * vO.x + vB.x) / (2.0 * vB.x), .004, .996) * .5, .8125 + clamp(1.0 - vO.y / vB.y, .004, .996) * .1875); gx = vec2(s * dx.x / (4.0 * vB.x), -dx.y / vB.y * .1875); gy = vec2(s * dy.x / (4.0 * vB.x), -dy.y / vB.y * .1875); }
  else { bool lf = vON.x > 0.0; float q = (vB.z - vO.z) / L; uv = vec2(lf ? q : 1.0 - q, (lf ? 0.0 : .25) + clamp(1.0 - vO.y / vB.y, .004, .996) * .25); gx = vec2((lf ? -dx.z : dx.z) / L, -dx.y / vB.y * .25); gy = vec2((lf ? -dy.z : dy.z) / L, -dy.y / vB.y * .25); }
  vec4 t = textureGrad(uLiv, vec3(uv, vP2.w), gx, gy); vec3 b = t.rgb + sqrt(base) * (1.0 - t.a); base = b * b; if (fin > 3.5) cMetal = 1.0 - t.a * .8; }
if (fin > 2.5 && fin < 3.5) { float nv = abs(dot(normalize(vNormal), normalize(vViewPosition))); base = mix(base.brg * .8 + .12, base, smoothstep(.25, .85, nv)); }
diffuseColor.rgb = base * vColor.rgb * vColor.rgb; if (vDm > .02) { float s = texture2D(uNoise, vO.zy * 1.7 + vO.x).b; float k = smoothstep(1.02 - vDm * .55, 1.1 - vDm * .55, s + .12) * .85; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .19, .18), k); cRough = mix(cRough, .6, k); cCoat *= 1.0 - k; } grime(diffuseColor.rgb); if (!gl_FrontFacing || (vO.z < uCab.x && vO.z > uCab.y && abs(vO.x) < uCab.z)) { diffuseColor.rgb = gl_FrontFacing ? base * .5 + .02 : base * .14 + .03; pAO = max(pAO, .6); cRough = .8; cMetal = 0.0; cCoat = 0.0; }`;
const TRIM = /* glsl */ `pAO = vColor.a; cCoat = 0.0; vec3 tc = vColor.rgb * vColor.rgb; cRough = clamp(vRM.x, .03, 1.0); cMetal = clamp(vRM.y, 0.0, 1.0); if (cMetal > .4) tc *= vP2.rgb; diffuseColor.rgb = tc; if (vDm > .02) diffuseColor.rgb *= 1.0 - vDm * .3; grime(diffuseColor.rgb); if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.025, .023, .022); cRough = .9; cMetal = 0.0; } else if (vO.z < uCab.x && vO.z > uCab.y && abs(vO.x) < uCab.z) cRough = max(cRough, .7);`;
const LAMPS = /* glsl */ `pAO = 1.0; cCoat = 0.0; cRough = .12; cMetal = 0.0; int lt = int(vRM.x * 8.0); vec3 lc = vColor.rgb * vColor.rgb; float hd = vS.x, bk = vS.y, fl = vS.z; float rv = step(3.5, fl); float ind = fl - rv * 4.0; float bl = step(.5, fract(uTime * 1.45)) * (ind > 2.5 ? 1.0 : ind > 1.5 ? step(vO.x, 0.0) : ind > .5 ? step(0.0, vO.x) : 0.0); float glow = lt == 0 ? .12 + hd * 7.0 : lt == 1 ? .10 + hd * 1.7 : lt == 2 ? .08 + hd * .5 + bk * 7.0 : lt == 3 ? .1 + rv * 3.5 : lt == 4 ? .1 + bl * 6.0 : .25 + step(.01, vP2.r) * 2.4; glow *= 1.0 - clamp(vDm * 1.4, 0.0, .96); diffuseColor.rgb = lc * .5; vec3 lampE = lc * glow;`;

const GLASS = /* glsl */ `pAO = 1.0; cCoat = 0.0; cRough = .04; cMetal = 0.0; { float nv = abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a = clamp(uGlassA * (.82 + pow(1.0 - nv, 3.0) * .6), 0.0, 1.0); if (vDm > .25) { float c_ = texture2D(uNoise, vO.zy * 2.3 + vO.x).a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6), step(.62, fract(c_ * 7.0)) * clamp(vDm - .25, 0.0, .5)); } }`;
const PERSON = /* glsl */ `pAO = vColor.a; cCoat = 0.0; int sl = int(vRM.y * 8.0); cRough = sl == 3 ? .25 : sl == 4 ? .2 : .85; cMetal = 0.0; diffuseColor.rgb = sl == 1 ? vP2.rgb : sl == 2 ? vP2.rgb * .35 : sl == 3 ? mix(vec3(.82, .80, .74), vP2.rgb, .25) : sl == 4 ? vec3(.02) : vec3(.88, .45, .03);`;
const PARTS = ['paint', 'trim', 'glass', 'lamps'];
const canvas = (n) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return c;
};

/** A stack of painted wraps living in one array texture. */
class Wraps {
  constructor(size, layers) {
    this.size = size;
    this.n = layers;
    this.data = new Uint8Array(size * size * 4 * layers);
    this.tex = new THREE.DataArrayTexture(this.data, size, size, layers);
    const t = this.tex;
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    this.c = canvas(size);
    this.g = this.c.getContext('2d', { willReadFrequently: true });
  }
  paint(layer, dims, design) {
    const s = this.size;
    paintLivery(this.g, s, dims, design);
    const src = this.g.getImageData(0, 0, s, s).data,
      o = layer * s * s * 4,
      D = this.data;
    for (let i = 0; i < src.length; i += 4) {
      const a = src[i + 3];
      D[o + i] = (src[i] * a) / 255;
      D[o + i + 1] = (src[i + 1] * a) / 255;
      D[o + i + 2] = (src[i + 2] * a) / 255;
      D[o + i + 3] = a;
    }
    if (this.sent) this.tex.addLayerUpdate(layer);
    this.sent = true;
    this.tex.needsUpdate = true;
  }
}

/** Geometry, materials and wraps shared by every CarView. */
export class CarAssets {
  constructor(models, people, q) {
    this.q = q;
    this.models = new Map();
    this.wheels = new Map();
    this.uGlass = { value: 0.5 };
    // From the driver's seat the player's own windows turn nearly clear, and bodywork in the cabin turns dull, like the painted metal dashboards of old small cars.
    // uCab: the stretch of the car that counts as cabin, [front, rear, half width].
    this.uGlassOwn = { value: 0.5 };
    this.uCab = { value: new THREE.Vector3(0, 0, -1) };
    this.uCabOwn = { value: new THREE.Vector3(0, 0, -1) };
    for (const [name, m] of models) {
      m.geo.setAttribute('aRM', m.geo.attributes.uv);
      const w = /^wheel_(.+)_(\d)$/.exec(name);
      if (w) {
        if (!this.wheels.has(w[1])) this.wheels.set(w[1], []);
        this.wheels.get(w[1])[+w[2]] = m.geo;
        continue;
      }
      const [, id, l, part] = /^(.+)_(\d)_(\w+)$/.exec(name);
      if (!this.models.has(id)) this.models.set(id, { id, lod: [{}, {}, {}] });
      const M = this.models.get(id);
      M.lod[+l][part] = m.geo;
      if (part === 'paint' && l === '0') {
        M.meta = m.data;
        const b = m.geo.boundingBox,
          bt = M.lod[0].trim?.boundingBox || b;
        M.bounds = [
          Math.max(b.max.x, -b.min.x),
          M.meta.top || Math.max(b.max.y, 0.8), // liveries stretch up to here; a design can leave out what sticks up
          Math.max(b.max.z, bt.max.z),
          Math.max(-b.min.z, -bt.min.z),
        ];
      }
    }
    for (const M of this.models.values()) {
      M.lamps = this._lamps(M.lod[0].lamps);
      // the whole height, with roofs that are not painted and with whatever travels on top
      M.tall = Math.max(M.bounds[1], ...Object.values(M.lod[0]).map((g) => g.boundingBox.max.y));
    }
    this.driver = people.get('driver_0').geo;
    this.swheel = people.get('swheel_0').geo;
    for (const g of [this.driver, this.swheel]) g.setAttribute('aRM', g.attributes.uv);
    const n = q.impostor > 128 ? 512 : 256;
    this.team = new Wraps(n, TEAM.length);
    TEAM.forEach((_, i) => this.team.paint(i, { L: 4.35, H: 1.3, W: 0.9 }, teamLivery(i)));
    this.own = new Wraps(q.impostor > 128 ? 1024 : 512, 2);
    this.mats = { fleet: this._set(false, this.team), hero: this._set(q.impostor > 128, this.own, true) };
  }
  /** Paints the car of another player. Their layers and materials are made when the first of them shows up. */
  mate(layer, id, design) {
    if (!this.guests) {
      this.guests = new Wraps(this.team.size, 8);
      this.mats.mate = this._set(false, this.guests);
    }
    this.guests.paint(layer, this.dims(id), design);
  }
  _lamps(g) {
    const acc = {};
    if (!g) return acc;
    const p = g.attributes.position,
      u = g.attributes.uv;
    const K = ['head', 'tail', 'brake', 'reverse', 'amber', 'drl'];
    for (let i = 0; i < p.count; i++) {
      const t = K[Math.floor(u.getX(i) * 8)];
      if (!t) continue;
      const s = p.getX(i) >= 0 ? 0 : 1;
      const a = (acc[t] ||= [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ])[s];
      a[0] += p.getX(i);
      a[1] += p.getY(i);
      a[2] += p.getZ(i);
      a[3]++;
    }
    for (const k in acc) acc[k] = acc[k].filter((a) => a[3]).map((a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]]);
    return acc;
  }
  /** One material per part. `clear` adds a physical clear coat, used for the player's car on Medium and up. */
  _set(clear, wrap, own = false) {
    return Object.fromEntries(
      ['paint', 'trim', 'glass', 'lamps', 'wheel', 'person'].map((k) => [k, this._mat(k, clear && k === 'paint', wrap, own)]),
    );
  }
  /** `own`: for the car the player sits in, whose pillars and roof are also seen from inside. */
  _mat(kind, phys, wrap, own) {
    const base =
      kind === 'glass'
        ? { color: '#0b1215', transparent: true, side: THREE.DoubleSide, depthWrite: false }
        : {
            vertexColors: true,
            side: kind === 'paint' || (own && kind === 'trim') ? THREE.DoubleSide : THREE.FrontSide,
            shadowSide: kind === 'paint' ? null : THREE.BackSide,
          };
    const m = phys
      ? new THREE.MeshPhysicalMaterial({ ...base, clearcoat: 1, clearcoatRoughness: 0.035 })
      : new THREE.MeshStandardMaterial(base);
    const body = kind !== 'wheel' && kind !== 'person';
    const col = { paint: PAINT, trim: TRIM, wheel: TRIM, lamps: LAMPS, glass: GLASS, person: PERSON }[kind];
    return enhance(m, {
      uniforms: {
        uLiv: { value: wrap.tex },
        uGlassA: own ? this.uGlassOwn : this.uGlass,
        uCab: own ? this.uCabOwn : this.uCab,
      },
      vPars: V_PARS,
      vNormal: `${body ? 'vec4 dm_ = dents(position); if (dm_.w > .004) objectNormal = normalize(objectNormal + sin(position.yzx * 19.0) * dm_.w * .3);' : 'vec4 dm_ = vec4(0.0);'} vON = normal;`,
      vTransform: 'transformed += dm_.xyz; vDm = dm_.w; vRM = aRM; vO = position; vP1 = aP1; vP2 = aP2; vS = aS; vB = aB;',
      // Panel gaps, badges and lamps lie a few millimeters above the paint. Pull them toward the eye so that paint never eats into them,
      // or away from it where the eye is on the inner side.
      vProject:
        kind === 'trim' || kind === 'lamps'
          ? `#include <project_vertex>\n gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1.0 - (dot(transformedNormal, mvPosition.xyz) < 0.0 ? ${kind === 'lamps' ? '.011' : '.008'} : -.004) / max(.4, length(mvPosition.xyz))), 1.0);`
          : '',
      fPars: `precision highp sampler2DArray; uniform sampler2DArray uLiv; ${F_PARS}`,
      fColor: col,
      fRough: 'float roughnessFactor = cRough;',
      fMetal: 'float metalnessFactor = cMetal;',
      fEmissive: kind === 'lamps' ? 'totalEmissiveRadiance += lampE;' : '',
      ambient: false,
      key: `car-${kind}-${phys ? 'p' : 's'}`,
      onShader: (s) => {
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <aomap_fragment>',
            'reflectedLight.indirectDiffuse *= pAO; reflectedLight.indirectSpecular *= smoothstep(.05, .75, pAO); reflectedLight.directDiffuse *= mix(.6, 1.0, pAO);',
          )
          .replace(
            '#include <lights_physical_fragment>',
            `#include <lights_physical_fragment>${phys ? '\nmaterial.clearcoat *= cCoat;' : ''}`,
          );
      },
    });
  }
  get(set, part) {
    return this.mats[set][part];
  }
  dims(id) {
    const b = this.models.get(id).bounds;
    return { L: b[2] + b[3], H: b[1], W: b[0] };
  }
}

const M4 = new THREE.Matrix4(),
  WHITE = new THREE.Color(1, 1, 1),
  sph = new THREE.Sphere(),
  fr = new THREE.Frustum(),
  pv = new THREE.Matrix4();
const mul3 = (A, B, o) => {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return o;
};

export class CarView {
  constructor(engine, assets, scene = engine.scene, always = false) {
    this.e = engine;
    this.a = assets;
    this.scene = scene;
    this.cars = new Set();
    this.batches = new Map();
    this.always = always;
    this.hideInside = null;
    this.flares = null;
    this.T = new Float64Array(9);
    this.T2 = new Float64Array(9);
    this.RX = new Float64Array(9);
    if (!always) engine.systems.push(this);
  }
  /**
   * desc: { model, paint, finish, wrap (layer or -1), hero, set ('mate' for the cars of other players), rim, suit }. Returns a handle whose fields the caller updates:
   * x, y, z (center of mass), R (row-major 3x3), wheels [{px, y, pz, steer, ang}], head, brake, blink (0-3), reverse, dirt, dents [f, r, l, r], roll, pitch.
   */
  add(desc) {
    const M = this.a.models.get(desc.model);
    if (!M) throw new Error('unknown car model ' + desc.model);
    const w = M.meta.wheel;
    const h = {
      M,
      x: 0,
      y: 0,
      z: 0,
      R: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      cg: 0,
      zo: 0,
      wheels: [
        [w.x, w.zf],
        [-w.x, w.zf],
        [w.x, w.zr],
        [-w.x, w.zr],
      ].map(([px, pz]) => ({ px, y: null, pz, steer: 0, ang: 0 })),
      head: 0,
      brake: 0,
      blink: 0,
      reverse: 0,
      drl: 1,
      dirt: 0,
      dents: [0, 0, 0, 0],
      roll: 0,
      pitch: 0,
      visible: true,
      driver: true,
      seed: Math.random() * 6,
      dist: 0,
      lod: 0,
      ...desc,
      col: new THREE.Color(),
      rimC: new THREE.Color(1, 1, 1),
      suitC: new THREE.Color(),
    };
    this.restyle(h, desc);
    this.cars.add(h);
    return h;
  }
  restyle(h, d) {
    Object.assign(h, d);
    if (d.model) h.M = this.a.models.get(d.model);
    h.col.set(h.paint || '#cccccc');
    h.fin = finishIndex(h.finish);
    h.wrap = h.wrap ?? -1;
    h.rimC.set(h.rim || '#ffffff');
    h.suitC.set(h.suit || '#d8412f');
    if (d.model) {
      const w = h.M.meta.wheel;
      [
        [w.x, w.zf],
        [-w.x, w.zf],
        [w.x, w.zr],
        [-w.x, w.zr],
      ].forEach(([px, pz], i) => {
        h.wheels[i].px = px;
        h.wheels[i].pz = pz;
      });
    }
  }
  remove(h) {
    this.cars.delete(h);
  }
  /** Pose of the painted shell in the world, with the extra roll and dive that only the eye sees. Stored on h.body. */
  body(h) {
    const R = h.R;
    let V = R;
    if (h.roll || h.pitch) {
      const cr = Math.cos(h.roll),
        sr = Math.sin(h.roll),
        cp = Math.cos(h.pitch),
        sp = Math.sin(h.pitch),
        X = this.RX;
      X[0] = cr;
      X[1] = -sr;
      X[2] = 0;
      X[3] = sr * cp;
      X[4] = cr * cp;
      X[5] = -sp;
      X[6] = sr * sp;
      X[7] = cr * sp;
      X[8] = cp;
      V = mul3(R, X, this.T);
    }
    const k = 0.32,
      a = k - h.cg,
      z = h.zo;
    h.body = h.body || new THREE.Matrix4();
    return h.body.set(
      V[0],
      V[1],
      V[2],
      h.x + R[1] * a + R[2] * z - V[1] * k,
      V[3],
      V[4],
      V[5],
      h.y + R[4] * a + R[5] * z - V[4] * k,
      V[6],
      V[7],
      V[8],
      h.z + R[7] * a + R[8] * z - V[7] * k,
      0,
      0,
      0,
      1,
    );
  }
  _batch(key, geo, mat, n, shadow, order) {
    let b = this.batches.get(key);
    if (b && b.cap >= n && b.geo === geo) return b;
    if (b) {
      this.scene.remove(b.me);
      b.me.dispose();
      b.me.geometry.dispose();
    }
    const cap = Math.max(b ? Math.ceil(n * 1.5) : 2, n);
    const g = new THREE.BufferGeometry();
    for (const k in geo.attributes) if (k !== 'uv') g.setAttribute(k, geo.attributes[k]);
    g.setIndex(geo.index);
    const at = {};
    for (const k of ['aP1', 'aP2', 'aS', 'aD', 'aB']) {
      at[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, at[k]);
    }
    const me = new THREE.InstancedMesh(g, mat, cap);
    me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    me.frustumCulled = false;
    me.castShadow = shadow;
    me.receiveShadow = true;
    me.renderOrder = order;
    me.count = 0;
    this.scene.add(me);
    b = { me, at, cap, geo, n: 0, key };
    this.batches.set(key, b);
    return b;
  }
  _push(key, geo, mat, m, h, shadow, order, tint) {
    if (!geo) return;
    let b = this.batches.get(key);
    if (!b || b.n >= b.cap || b.geo !== geo) {
      const old = b;
      const keep = old ? old.n : 0;
      const om =
        old && keep
          ? [
              old.me.instanceMatrix.array.slice(0, keep * 16),
              ...['aP1', 'aP2', 'aS', 'aD', 'aB'].map((k) => old.at[k].array.slice(0, keep * 4)),
            ]
          : null;
      b = this._batch(key, geo, mat, keep + 1, shadow, order);
      b.n = keep;
      if (om && old.geo === geo) {
        b.me.instanceMatrix.array.set(om[0]);
        ['aP1', 'aP2', 'aS', 'aD', 'aB'].forEach((k, i) => b.at[k].array.set(om[i + 1]));
      } else b.n = 0;
    }
    const i = b.n++;
    b.me.instanceMatrix.array.set(m.elements, i * 16);
    const q = i * 4,
      A = b.at;
    const c = h.col,
      r = tint || h.rimC,
      B = h.M.bounds;
    const P1 = A.aP1.array,
      P2 = A.aP2.array,
      S = A.aS.array,
      D = A.aD.array,
      X = A.aB.array;
    P1[q] = c.r;
    P1[q + 1] = c.g;
    P1[q + 2] = c.b;
    P1[q + 3] = h.fin;
    P2[q] = r.r;
    P2[q + 1] = r.g;
    P2[q + 2] = r.b;
    P2[q + 3] = h.wrap;
    S[q] = h.head;
    S[q + 1] = h.brake;
    S[q + 2] = h.blink + (h.reverse ? 4 : 0);
    S[q + 3] = h.dirt;
    D[q] = h.dents[0];
    D[q + 1] = h.dents[1];
    D[q + 2] = h.dents[2];
    D[q + 3] = h.dents[3];
    X[q] = B[0];
    X[q + 1] = B[1];
    X[q + 2] = B[2];
    X[q + 3] = B[3];
  }
  /** True when the camera is inside this car, which would otherwise fill the picture with its interior. */
  _around(h, dx, dy, dz) {
    const R = h.R,
      B = h.M.bounds,
      x = -(dx * R[0] + dy * R[3] + dz * R[6]),
      y = -(dx * R[1] + dy * R[4] + dz * R[7]) + h.cg,
      z = -(dx * R[2] + dy * R[5] + dz * R[8]) - h.zo;
    return Math.abs(x) < B[0] + 0.15 && y > 0 && y < h.M.tall + 0.15 && z < B[2] + 0.1 && z > -B[3] - 0.1;
  }
  update(dt, cam) {
    const p = cam.position,
      q = this.e.q;
    for (const b of this.batches.values()) b.n = 0;
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    fr.setFromProjectionMatrix(pv);
    const l0 = q.plantNear * 0.36,
      l1 = q.plantNear * 1.3,
      far = q.plantNear * 7 + 320;
    const fl = this.flares;
    const night = U.uNight.value;
    const beams = [];
    this.a.uGlassOwn.value = this.hideInside ? 0.13 : this.a.uGlass.value;
    this.a.uCabOwn.value.fromArray(this.hideInside?.M.meta.cab || [0, 0, -1]);
    for (const h of this.cars) {
      if (!h.visible) continue;
      const dx = h.x - p.x,
        dy = h.y - p.y,
        dz = h.z - p.z;
      const d = (h.dist = Math.sqrt(dx * dx + dy * dy + dz * dz));
      if (d > far) continue;
      const B = h.M.bounds;
      if (h.head > 0.1) beams.push(h);
      sph.center.set(h.x, h.y, h.z);
      sph.radius = Math.max(3.2, B[2] + 1);
      if (!fr.intersectsSphere(sph) && (d > 45 || !q.shadow)) continue;
      if (!h.hero && d < B[2] + 1 && !this.always && this._around(h, dx, dy, dz)) continue;
      const lod = h.hero ? 0 : d < l0 ? 0 : d < l1 ? 1 : 2;
      h.lod = lod;
      const set = h.hero ? 'hero' : h.set || 'fleet',
        R = h.R,
        id = h.M.id,
        G = h.M.lod[lod];
      this.body(h);
      M4.copy(h.body);
      const near = d < (h.hero ? 1e9 : l0 * 1.6);
      for (const part of PARTS)
        if (G[part])
          this._push(
            `${id}|${lod}|${part}|${set}`,
            G[part],
            this.a.get(set, part),
            M4,
            h,
            part !== 'lamps' && part !== 'glass',
            part === 'glass' ? 60 : 4,
          );
      const W = h.M.meta.wheel,
        wg = this.a.wheels.get(h.wheelType || W.type);
      for (let i = 0; i < 4; i++) {
        const w = h.wheels[i],
          r = i < 2 && W.rF ? W.rF : W.r;
        const lx = w.px,
          ly = w.y ?? r - h.cg,
          lz = w.pz + h.zo;
        const s = Math.sin(w.steer),
          c = Math.cos(w.steer),
          sa = Math.sin(w.ang),
          ca = Math.cos(w.ang),
          f = i % 2 ? -1 : 1; // wheel basis: x out, then spin about x, then steer about y
        const a0 = c * f,
          a6 = -s * f;
        const b0 = s * sa,
          b3 = ca,
          b6 = c * sa;
        const c0 = s * ca * f,
          c3 = -sa * f,
          c6 = c * ca * f;
        const col = (x, y, z) => [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z];
        const u = col(a0 * r, 0, a6 * r),
          v = col(b0 * r, b3 * r, b6 * r),
          n = col(c0 * r, c3 * r, c6 * r),
          t = col(lx, ly, lz);
        M4.set(u[0], v[0], n[0], h.x + t[0], u[1], v[1], n[1], h.y + t[1], u[2], v[2], n[2], h.z + t[2], 0, 0, 0, 1);
        const wl = lod === 0 && (h.hero || d < l0 * 0.55) ? 0 : 1;
        this._push(`wheel|${h.wheelType || W.type}|${wl}|${set}`, wg[wl], this.a.get(set, 'wheel'), M4, h, d < 60, 4);
      }
      const dr = h.M.meta.driver;
      if (dr && near && lod === 0) {
        const put = (geo, key, mat, x, y, z, rx, rz, tint) => {
          const cx = Math.cos(rx),
            sx = Math.sin(rx),
            cz = Math.cos(rz),
            sz = Math.sin(rz);
          M4.set(cz, -sz, 0, x, cx * sz, cx * cz, -sx, y, sx * sz, sx * cz, cx, z, 0, 0, 0, 1).premultiply(h.body);
          this._push(`${key}|${set}`, geo, this.a.get(set, mat), M4, h, false, 4, tint);
        };
        if (h.driver && this.hideInside !== h) put(this.a.driver, 'driver', 'person', dr.x, dr.y, dr.z, 0, 0, h.suitC);
        if (dr.wheel)
          put(
            this.a.swheel,
            'swheel',
            'wheel',
            dr.wheel[0],
            dr.wheel[1],
            dr.wheel[2],
            0.42,
            -(h.steerVis ?? h.wheels[0].steer) * 3.2,
            WHITE,
          );
      }
      if (fl && d < 900) this._flares(h, fl, night);
    }
    for (const b of this.batches.values()) {
      b.me.count = b.n;
      b.me.visible = b.n > 0;
      if (b.n) {
        b.me.instanceMatrix.clearUpdateRanges();
        b.me.instanceMatrix.addUpdateRange(0, b.n * 16);
        b.me.instanceMatrix.needsUpdate = true;
        for (const k in b.at) {
          b.at[k].clearUpdateRanges();
          b.at[k].addUpdateRange(0, b.n * 4);
          b.at[k].needsUpdate = true;
        }
      }
    }
    if (this.always) return;
    beams.sort((a, b) => a.dist - (a.hero ? 60 : 0) - (b.dist - (b.hero ? 60 : 0)));
    for (let i = 0; i < 4; i++) {
      const h = beams[i],
        P = U.uHP.value[i],
        D = U.uHD.value[i];
      if (!h || h.dist > 220) {
        P.w = 0;
        continue;
      }
      const R = h.R,
        z = h.M.bounds[2] - 0.3 + h.zo,
        y = 0.62 - h.cg;
      P.set(
        h.x + R[1] * y + R[2] * z,
        h.y + R[4] * y + R[5] * z,
        h.z + R[7] * y + R[8] * z,
        h.head * (0.3 + 0.7 * night) * (h.beam ?? 1) * (h.hero ? 19 : 5.5), // everyone else has dipped their lights
      );
      D.set(R[2] - R[1] * 0.045, R[5] - R[4] * 0.045, R[8] - R[7] * 0.045).normalize();
    }
  }
  _flares(h, fl, night) {
    const L = h.M.lamps,
      e = h.body.elements;
    const put = (p, r, g, b, s, dir, k) => {
      if (k < 0.02) return;
      const x = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12],
        y = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13],
        z = e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14];
      fl.push(x, y, z, r, g, b, s, k, e[8] * dir, e[9] * dir, e[10] * dir);
    };
    const n = 0.18 + 0.82 * night;
    if (h.head > 0.1) {
      for (const p of L.head || []) put(p, 1, 0.93, 0.8, 0.95, 1, h.head * n * (1 - h.dents[0] * 0.8));
      for (const p of L.tail || []) put(p, 1, 0.08, 0.05, 0.42, -1, 0.5 * n * (1 - h.dents[1] * 0.8));
    }
    if (h.brake > 0.1) for (const p of L.brake || L.tail || []) put(p, 1, 0.07, 0.04, 0.62, -1, (0.35 + 0.5 * night) * h.brake);
  }
}
