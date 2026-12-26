// Landmarks, festival gear and roadside props: instanced, with two detail levels and night glow.
import * as THREE from 'three';
import { enhance } from './shared.js';

/**
 * Collision shapes and draw distance per prop. box = [x, z, half width, half depth], circles = [x, z, radius], h = height,
 * r = pole radius, knock = kg (can be sent flying; hx and hz are its half sizes).
 */
export const PROP_INFO = {
  church: { boxes: [[0, 0.6, 5, 10.4]], h: 18, far: 2600 },
  stand: { boxes: [[0, 0.2, 2.6, 0.95]], h: 3, far: 460 },
  board: { h: 2.4, far: 340, soft: 1 },
  gate: {
    circles: [
      [8.6, 0, 0.75],
      [-8.6, 0, 0.75],
    ],
    h: 7.5,
    far: 1100,
  },
  stage: { boxes: [[0, 0, 13.2, 6.8]], h: 16, far: 1700 },
  wheelbase: { boxes: [[0, 0, 10, 4.8]], h: 17, far: 2400 },
  wheelring: { far: 2400 },
  gondola: { far: 1300 },
  balloon: { far: 3400 },
  basket: { far: 1300 },
  tent: { r: 4.1, h: 4, far: 800 },
  kiosk: { r: 5.5, h: 8, far: 900 },
  fountain: { r: 3.3, h: 1.4, far: 620 },
  cone: { far: 170, knock: 4, hx: 0.21, hz: 0.21, h: 0.7 },
  chevron: { far: 320, knock: 16, hx: 0.9, hz: 0.24, h: 1.4 },
  flag: { r: 0.06, h: 6, far: 520 },
  bulbs: {
    circles: [
      [12.4, 0, 0.13],
      [-12.4, 0, 0.13],
    ],
    h: 7,
    far: 620,
  },
  bale: { far: 360, knock: 90, hx: 0.6, hz: 0.5, h: 1.2 },
  barrier: { boxes: [[0, 0, 1.25, 0.28]], h: 0.95, far: 380 },
  sign: {
    circles: [
      [1.6, 0, 0.14],
      [-1.6, 0, 0.14],
    ],
    h: 3.6,
    far: 480,
  },
  pole: { r: 0.13, h: 7.5, far: 420 },
  arch: {
    circles: [
      [16.2, 0, 7.2],
      [-16.2, 0, 7.2],
    ],
    h: 26,
    far: 3600,
  },
  silos: {
    circles: [
      [-6.4, 0, 5.4],
      [6.4, 0, 5.4],
    ],
    h: 26,
    far: 4600,
  },
  gus: { boxes: [[0, -1, 2.5, 8.6]], h: 14, far: 2400 },
  nightcap: { r: 5.9, boxes: [[-7.6, 0, 3.2, 3.2]], h: 12, far: 3200 },
  headframe: {
    boxes: [
      [0, -1.5, 4.6, 6],
      [8.6, -4, 4.6, 3.6],
    ],
    h: 24,
    far: 2600,
  },
  ghosthut: { boxes: [[0, 0, 2.9, 2.4]], h: 4.6, far: 900 },
  turbine: { r: 1.9, h: 34, far: 6200 },
  rotor: { far: 6200 },
  bigtable: { r: 4.4, h: 10, far: 2200 },
  kettle: { r: 3.1, h: 8, far: 1300 },
  nickel: { boxes: [[0, 0, 3.4, 0.9]], h: 5.4, far: 900 },
  mare: { boxes: [[0, 0, 0.5, 0.35]], h: 10, far: 1300 },
  lodge: { boxes: [[0, -0.4, 15.6, 8.6]], h: 18, far: 3000 },
  gstation: { boxes: [[0, -1.2, 5, 6.4]], h: 9.5, far: 1700 },
  pylon: { r: 0.8, h: 17, far: 2200 },
  cabin: { far: 1700 },
  lastslice: { r: 6.6, h: 12, far: 3600 },
  moose: { boxes: [[0.2, 1, 5, 1.5]], h: 6, far: 900 },
  heron: { r: 0.7, h: 5.8, far: 900 },
  icehut: { boxes: [[0, 0, 1.6, 1.9]], h: 3.2, far: 700 },
  duster: {
    boxes: [
      [0, 0, 0.8, 3.9],
      [0, 0.7, 5.2, 1],
    ],
    h: 3.2,
    far: 1100,
  },
  barn: { boxes: [[0, 0, 5.6, 8]], circles: [[8.4, -4, 1.8]], h: 10, far: 2600 },
  shed: { boxes: [[0, 0, 3.7, 4]], h: 4.4, far: 900 },
  tarp: { far: 420 },
  closepost: { r: 0.32, h: 3, far: 520 },
  closearm: { far: 520 },
  billboard: {
    circles: [
      [2.6, 0, 0.26],
      [-2.6, 0, 0.26],
    ],
    h: 6.8,
    far: 1300,
  },
  watertower: {
    circles: [
      [3, 3, 0.4],
      [-3, 3, 0.4],
      [3, -3, 0.4],
      [-3, -3, 0.4],
    ],
    h: 26,
    far: 3400,
  },
  fence: { far: 380, knock: 26, hx: 3, hz: 0.16, h: 1.25 },
  table: { far: 320, knock: 55, hx: 0.85, hz: 0.7, h: 0.8 },
  pumpkins: { far: 300, knock: 22, hx: 1.1, hz: 0.7, h: 0.8 },
  loco: { far: 2200 },
  tender: { far: 2000 },
  coach: { far: 2000 },
  hopper: { far: 1800 },
  caboose: { far: 1800 },
  depot: { boxes: [[0, -0.4, 9.4, 6.3]], h: 6, far: 1100 },
  crossing: { r: 0.22, h: 3.8, far: 520 },
  snowcat: { boxes: [[0, 0.4, 1.9, 2.2]], h: 3, far: 700 },
  marker: { boxes: [[0, 0, 1.3, 0.1]], h: 3, far: 460 },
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
