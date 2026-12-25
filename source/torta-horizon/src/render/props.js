// Landmarks, festival gear and roadside props: instanced, with two detail levels and night glow.
import * as THREE from 'three';
import { enhance } from './shared.js';

/** Collision shapes and draw distance per prop. box = half sizes (x, z), h = height, r = pole radius, knock = kg (can be sent flying). */
export const PROP_INFO = {
  church: {
    boxes: [
      [0, 2, 8.6, 17],
      [8.4, -15.4, 3.1, 3.1],
      [-8.4, -15.4, 3.1, 3.1],
    ],
    h: 18,
    far: 2600,
  },
  temple: { boxes: [[0, 0, 22, 22]], h: 22, far: 3600 },
  lighthouse: { r: 5.6, boxes: [[-9, 0, 4.5, 3.5]], h: 26, far: 4200 },
  dish: { r: 3.4, h: 10, far: 3400 },
  bigtorta: { r: 9, h: 3, far: 1800 },
  stand: { boxes: [[0, 0.2, 1.9, 0.9]], h: 2.6, far: 420 },
  board: { h: 2.4, far: 320, soft: 1 },
  gate: {
    boxes: [
      [8.6, 0, 0.75, 0.75],
      [-8.6, 0, 0.75, 0.75],
    ],
    h: 7,
    far: 1100,
  },
  stage: { boxes: [[0, 0, 13.4, 7]], h: 16, far: 1600 },
  wheelbase: { boxes: [[0, 0, 10, 4.6]], h: 17, far: 1900 },
  wheelring: { far: 1900 },
  gondola: { far: 1100 },
  balloon: { far: 3200 },
  basket: { far: 1200 },
  tent: { r: 4.6, h: 4, far: 800 },
  kiosk: { r: 5.4, h: 8, far: 900 },
  fountain: { r: 3.6, h: 4, far: 700 },
  cone: { far: 170, knock: 4, hx: 0.21, h: 0.7 },
  chevron: { far: 320, knock: 16, hx: 0.9, h: 1.4 },
  flag: { r: 0.06, h: 6, far: 520 },
  papel: {
    boxes: [
      [12.4, 0, 0.12, 0.12],
      [-12.4, 0, 0.12, 0.12],
    ],
    h: 7,
    far: 620,
  },
  boat: { boxes: [[0, 0.2, 1.15, 3.3]], h: 1.5, far: 520 },
  hut: { r: 2.1, h: 4, far: 620 },
  umbrella: { far: 380, knock: 9, hx: 0.8, h: 2.3 },
  bale: { far: 340, knock: 90, hx: 0.6, h: 1.2 },
  barrier: { boxes: [[0, 0, 1.2, 0.27]], h: 0.9, far: 380 },
  sign: {
    boxes: [
      [1.5, 0, 0.1, 0.1],
      [-1.5, 0, 0.1, 0.1],
    ],
    h: 4.2,
    far: 460,
  },
  wreck: { boxes: [[-1, 1, 4.6, 16]], h: 9, far: 1900 },
  arch: { boxes: [], h: 20, far: 3200 },
  pole: { r: 0.13, h: 7.5, far: 420 },
};
const tmp = new THREE.Matrix4(),
  q = new THREE.Quaternion(),
  e = new THREE.Euler(0, 0, 0, 'YXZ'),
  P = new THREE.Vector3(),
  S = new THREE.Vector3();

export class Props {
  /** @param models result of loadModels(props.glb) */
  constructor(engine, models) {
    this.e = engine;
    this.scene = engine.scene;
    this.all = new Set();
    this.moving = new Set();
    this.types = new Map();
    this.dirty = true;
    this.lx = 1e9;
    this.lz = 1e9;
    const near = engine.q.buildNear;
    this.mat = enhance(new THREE.MeshLambertMaterial({ vertexColors: true }), {
      vPars: 'attribute vec2 aRM; varying vec2 vRM;',
      vTransform: 'vRM = aRM;',
      fPars: 'varying vec2 vRM; uniform sampler2D uNoise; float pAO;',
      fColor:
        'pAO = vColor.a; diffuseColor.rgb *= vColor.rgb * vColor.rgb; if (vRM.x > .96) { float g1 = texture2D(uNoise, vWPos.xz * .043 + vWPos.y * vec2(.021, .034)).g, g2 = texture2D(uNoise, vWPos.zy * .19 + vWPos.x * vec2(.13, .05)).r; diffuseColor.rgb *= .62 + g1 * .42 + g2 * .34; } diffuseColor.rgb *= mix(1.0, .76, uWet); if (vRM.y < -.4) totalGlow = 1.0;',
      fEmissive: 'if (vRM.y < -.4) totalEmissiveRadiance += diffuseColor.rgb * (.25 + uNight * 5.5);',
      ao: 'pAO',
      key: 'prop',
      onShader: (s) => {
        s.fragmentShader = s.fragmentShader.replace('float pAO;', 'float pAO, totalGlow;');
      },
    });
    for (const [name, m] of models) {
      const i = name.lastIndexOf('_'),
        id = name.slice(0, i),
        l = +name.slice(i + 1);
      const g = m.geo;
      g.setAttribute('aRM', g.attributes.uv);
      if (!this.types.has(id))
        this.types.set(id, { id, geo: [], size: 1, batch: [], list: new Set(), info: PROP_INFO[id] || { far: 400 } });
      const t = this.types.get(id);
      t.geo[l] = g;
      if (!l) t.size = g.boundingSphere.radius;
    }
    for (const t of this.types.values()) t.near = Math.max(28, Math.min(near * 1.3, t.size * 14));
    engine.systems.push(this);
  }
  /** Adds one object. `dyn` objects refresh their matrix every frame. */
  add(type, o) {
    const t = this.types.get(type);
    if (!t) throw new Error('unknown prop ' + type);
    const p = { type, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, s: 1, tint: null, dyn: false, hidden: false, ...o, t };
    t.list.add(p);
    this.all.add(p);
    if (p.dyn) this.moving.add(p);
    this.dirty = true;
    return p;
  }
  remove(p) {
    p.t.list.delete(p);
    this.all.delete(p);
    this.moving.delete(p);
    this.dirty = true;
  }
  touch() {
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
      me.setColorAt(0, new THREE.Color(1, 1, 1));
      me.frustumCulled = false;
      me.castShadow = l === 0;
      me.receiveShadow = true;
      me.renderOrder = 9;
      this.scene.add(me);
      b = t.batch[l] = { me, cap };
    }
    return b;
  }
  update(dt, cam) {
    const p = cam.position;
    const moved = Math.hypot(p.x - this.lx, p.z - this.lz) > 9;
    if (!moved && !this.dirty && !this.moving.size) return;
    const full = moved || this.dirty;
    if (full) {
      this.lx = p.x;
      this.lz = p.z;
    }
    this.dirty = false;
    for (const t of this.types.values()) {
      let any = full;
      if (!any)
        for (const o of t.list)
          if (o.dyn) {
            any = true;
            break;
          }
      if (!any) continue;
      const L = [[], []];
      const far = t.info.far * (this.e.q.plantFar / 2200),
        n2 = t.near * t.near,
        f2 = far * far;
      for (const o of t.list) {
        if (o.hidden) continue;
        const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2 + (o.y - p.y) ** 2 * 0.3;
        if (d > f2 * o.s * o.s) continue;
        L[d < n2 * o.s * o.s ? 0 : 1].push(o);
      }
      for (let l = 0; l < 2; l++) {
        const a = L[l];
        if (!a.length) {
          if (t.batch[l]) t.batch[l].me.visible = false;
          continue;
        }
        const b = this._batch(t, l, a.length);
        b.me.visible = true;
        b.me.count = a.length;
        for (let i = 0; i < a.length; i++) {
          const o = a[i];
          if (o.m) tmp.copy(o.m);
          else {
            e.set(o.pitch, o.yaw, o.roll);
            q.setFromEuler(e);
            tmp.compose(P.set(o.x, o.y, o.z), q, S.setScalar(o.s));
          }
          b.me.setMatrixAt(i, tmp);
          b.me.setColorAt(i, o.tint || WHITE);
        }
        b.me.instanceMatrix.needsUpdate = true;
        b.me.instanceColor.needsUpdate = true;
      }
    }
  }
}
const WHITE = new THREE.Color(1, 1, 1);
