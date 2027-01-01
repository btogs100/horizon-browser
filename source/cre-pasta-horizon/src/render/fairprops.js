// Everything that stands, hangs or turns on the festival ground: instanced, three detail levels, drawn only where the camera looks.
// Lamps, running lights and picture walls are painted by the shader.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { infoOf } from '../world/fair-info.js';

const tmp = new THREE.Matrix4(),
  q = new THREE.Quaternion(),
  e = new THREE.Euler(0, 0, 0, 'YXZ'),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  WHITE = new THREE.Color(1, 1, 1);

/** The pictures on the big screens: four loops of color that follow the beat, eight seconds each. */
const SCREEN = (c) => /* glsl */ `
vec3 screenPal(float t) { t = fract(t) * 5.0; vec3 a = ${c[0]}, b = ${c[1]}, c = ${c[2]}, d = ${c[3]}, g = ${c[4]}; return t < 1.0 ? mix(a, b, smoothstep(.4, .6, t)) : t < 2.0 ? mix(b, g, smoothstep(.4, .6, t - 1.0)) : t < 3.0 ? mix(g, c, smoothstep(.4, .6, t - 2.0)) : t < 4.0 ? mix(c, d, smoothstep(.4, .6, t - 3.0)) : mix(d, a, smoothstep(.4, .6, t - 4.0)); }
vec3 screenAt(vec3 w) {
  vec2 p = vec2(w.x - w.z, w.y); float T = uTime, slot = floor(T / 8.0), k = mod(slot, 4.0), beat = pow(1.0 - fract(T * 2.0), 2.5); vec2 g = fract(p / 9.0) - .5; float r = length(g), v;
  vec3 c;
  if (k < 1.0) c = screenPal(r * 1.6 - T * .35);
  else if (k < 2.0) { v = fract((p.x * .6 + p.y) * .16 - T * .4); c = v < .5 ? screenPal(slot * .37) : screenPal(slot * .37 + .4); }
  else if (k < 3.0) { float a = atan(g.y, g.x); v = step(.0, sin(a * 8.0 + T * 1.6)); c = mix(screenPal(slot * .23), screenPal(slot * .23 + .3), v) * (1.0 - smoothstep(.1, .13 + beat * .04, .14 - r) * .0); c = mix(c, vec3(1.0, .9, .6), 1.0 - smoothstep(.1 + beat * .05, .12 + beat * .05, r)); }
  else { float i = floor(p.x / .7), h = .2 + .75 * abs(sin(i * 1.7 + T * (2.0 + fract(sin(i * 12.9) * 43.7) * 3.0))) * (.6 + .4 * beat); v = step(fract(w.y / 7.0), h); c = mix(vec3(.02, .02, .05), screenPal(i * .06 + slot * .2), v * step(.14, fract(p.x / .7))); }
  return c * (.72 + .28 * step(.12, fract(w.y * 5.0))) * (.85 + .3 * beat);
}`;

const vec = (c) => `vec3(${c.map((x) => x.toFixed(3)).join(', ')})`;
export class FairProps {
  /** @param models result of loadModels(fair.glb) @param colors five colors for the picture walls, each [r, g, b] */
  constructor(engine, models, colors) {
    this.e = engine;
    this.scene = engine.scene;
    this.all = new Set();
    this.moving = new Set();
    this.types = new Map();
    this.dirty = true;
    this.lx = 1e9;
    this.lz = 1e9;
    this.look = new THREE.Vector3();
    this.dir = new THREE.Vector3();
    this.fov = 0;
    this.pv = new THREE.Matrix4();
    this.fr = new THREE.Frustum();
    const near = engine.q.buildNear;
    this.mat = enhance(new THREE.MeshLambertMaterial({ vertexColors: true }), {
      vPars: 'attribute vec2 aRM; varying vec2 vRM;',
      vTransform: 'vRM = vec2(aRM.x, aRM.y * 2.0 - 1.0);',
      fPars: `varying vec2 vRM; uniform sampler2D uNoise; float pAO, totalGlow;${SCREEN(colors.map(vec))}`,
      fColor:
        'pAO = vColor.a; totalGlow = 0.0; diffuseColor.rgb *= vColor.rgb * vColor.rgb; if (vRM.x > .96) { float g1 = texture2D(uNoise, vWPos.xz * .043 + vWPos.y * vec2(.021, .034)).g, g2 = texture2D(uNoise, vWPos.zy * .19 + vWPos.x * vec2(.13, .05)).r; diffuseColor.rgb *= .62 + g1 * .42 + g2 * .34; } diffuseColor.rgb *= mix(1.0, .76, uWet); if (vRM.y < -.4) { totalGlow = 1.0; if (vRM.y > -.9) { if (vRM.y > -.7) { diffuseColor.rgb = screenAt(vWPos); totalGlow = 2.0; } else totalGlow = .3 + 1.15 * step(.42, fract(dot(floor(vWPos * 1.6), vec3(.31, .37, .43)) - uTime * 1.4)); } }',
      fEmissive:
        'if (totalGlow > 1.5) totalEmissiveRadiance += diffuseColor.rgb * (.5 + uNight * 1.5); else if (totalGlow > 0.0) totalEmissiveRadiance += diffuseColor.rgb * (.25 + uNight * 5.5) * totalGlow;',
      ao: 'pAO',
      key: 'fairprop',
      onShader: (s) => {
        // the tint of an object only reaches the parts that ask for it
        s.vertexShader = s.vertexShader.replace(
          '#include <color_vertex>',
          `vColor = color;
          #ifdef USE_INSTANCING_COLOR
            if (aRM.y > .32 && aRM.y < .46) vColor.rgb *= instanceColor.rgb;
          #endif`,
        );
      },
    });
    for (const [name, m] of models) {
      const i = name.lastIndexOf('_'),
        id = name.slice(0, i),
        l = +name.slice(i + 1),
        g = m.geo;
      g.setAttribute('aRM', g.attributes.uv);
      if (!this.types.has(id)) this.types.set(id, { id, geo: [], size: 1, mid: 0, batch: [], list: new Set(), info: infoOf(id) });
      const t = this.types.get(id);
      t.geo[l] = g;
      if (!l) {
        t.size = g.boundingSphere.radius;
        t.mid = g.boundingSphere.center.y;
        t.reach = Math.hypot(g.boundingSphere.center.x, g.boundingSphere.center.z) + t.size;
      }
    }
    for (const t of this.types.values()) {
      t.near = Math.max(20, Math.min(near * 1.3, t.size * 13) * (engine.q.propLod || 1));
      t.far1 = t.geo[2] ? t.near * 3.4 + 40 : 1e9;
    }
    engine.systems.push(this);
  }
  /** Adds one object. `dyn` objects refresh their matrix every frame. */
  add(type, o) {
    const t = this.types.get(type);
    if (!t) throw new Error('unknown prop ' + type);
    const p = {
      type,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      s: 1,
      tint: null,
      dyn: false,
      hidden: false,
      mx: null,
      ...o,
      t,
      home: this,
    };
    t.list.add(p);
    this.all.add(p);
    if (p.dyn) this.moving.add(p);
    this.dirty = true;
    return p;
  }
  /** The same object with another model, as in a flip book. */
  swap(p, type) {
    const t = this.types.get(type);
    p.t.list.delete(p);
    p.t.stale = true;
    p.t = t;
    p.type = type;
    t.list.add(p);
    t.stale = true;
  }
  remove(p) {
    p.t.list.delete(p);
    this.all.delete(p);
    this.moving.delete(p);
    this.dirty = true;
  }
  /** Something about a standing object has changed. */
  touch(p) {
    if (p) p.mx = null;
    else for (const o of this.all) o.mx = null;
    this.dirty = true;
  }
  _batch(t, l, n) {
    let b = t.batch[l];
    if (!b || b.cap < n) {
      if (b) {
        this.scene.remove(b.me);
        b.me.dispose();
      }
      const cap = Math.max(4, Math.ceil(n * 1.4));
      const me = new THREE.InstancedMesh(t.geo[l] || t.geo[0], this.mat, cap);
      me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      me.setColorAt(0, WHITE);
      me.instanceColor.setUsage(THREE.DynamicDrawUsage);
      me.frustumCulled = false;
      me.castShadow = l === 0;
      me.receiveShadow = true;
      me.renderOrder = 9;
      this.scene.add(me);
      b = t.batch[l] = { me, cap };
    }
    return b;
  }
  _matrix(o) {
    if (o.m) return o.m.elements;
    e.set(o.pitch, o.yaw, o.roll);
    q.setFromEuler(e);
    tmp.compose(P.set(o.x, o.y, o.z), q, S.setScalar(o.s));
    return tmp.elements;
  }
  update(dt, cam) {
    const p = cam.position,
      moved = Math.hypot(p.x - this.lx, p.z - this.lz) > 7;
    cam.getWorldDirection(this.dir);
    // the view is taken a little wider than it is, so that small turns need no work
    const turned = this.dir.dot(this.look) < 0.9975 || Math.abs(cam.fov - this.fov) > 3;
    if (!moved && !turned && !this.dirty && !this.moving.size) return;
    const full = moved || turned || this.dirty;
    if (full) {
      this.lx = p.x;
      this.lz = p.z;
      this.look.copy(this.dir);
      this.fov = cam.fov;
      cam.updateMatrixWorld();
      this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      this.fr.setFromProjectionMatrix(this.pv);
    }
    this.dirty = false;
    const F = this.fr.planes,
      k = this.e.q.plantFar / 2200;
    /** Close things always count: their shadows may fall into the picture. */
    const seen = (x, y, z, r, d2) => {
      if (d2 < 3600) return true;
      const w = r + 6 + Math.sqrt(d2) * 0.075;
      for (let i = 0; i < 4; i++) {
        const f = F[i];
        if (f.normal.x * x + f.normal.y * y + f.normal.z * z + f.constant < -w) return false;
      }
      return true;
    };
    for (const t of this.types.values()) {
      if (!t.list.size && !t.stale) continue;
      let any = full || t.stale;
      t.stale = false;
      if (!any)
        for (const o of t.list)
          if (o.dyn) {
            any = true;
            break;
          }
      if (!any) continue;
      const L = (t.lod ||= [[], [], []]);
      L[0].length = L[1].length = L[2].length = 0;
      const far = t.info.far * k,
        n2 = t.near * t.near,
        m2 = t.far1 * t.far1,
        f2 = far * far;
      for (const o of t.list) {
        if (o.hidden) continue;
        const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2 + (o.y - p.y) ** 2 * 0.3,
          s2 = o.s * o.s;
        if (d > f2 * s2 || !seen(o.x, o.y + t.mid * o.s, o.z, t.reach * o.s, d)) continue;
        L[d < n2 * s2 ? 0 : d < m2 * s2 ? 1 : 2].push(o);
      }
      for (let l = 0; l < 3; l++) {
        const a = L[l];
        if (!a.length) {
          if (t.batch[l]) t.batch[l].me.visible = false;
          continue;
        }
        const b = this._batch(t, l, a.length),
          M = b.me.instanceMatrix,
          C = b.me.instanceColor;
        b.me.visible = true;
        b.me.count = a.length;
        for (let i = 0; i < a.length; i++) {
          const o = a[i];
          if (o.dyn) M.array.set(this._matrix(o), i * 16);
          else M.array.set((o.mx ||= Float32Array.from(this._matrix(o))), i * 16);
          const c = o.tint || WHITE;
          C.array[i * 3] = c.r;
          C.array[i * 3 + 1] = c.g;
          C.array[i * 3 + 2] = c.b;
        }
        M.clearUpdateRanges();
        M.addUpdateRange(0, a.length * 16);
        M.needsUpdate = true;
        C.clearUpdateRanges();
        C.addUpdateRange(0, a.length * 3);
        C.needsUpdate = true;
      }
    }
  }
}
