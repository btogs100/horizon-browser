// Landmarks, festival gear and roadside props: instanced, with two detail levels and night glow.
import * as THREE from 'three';
import { enhance } from './shared.js';

/**
 * Collision shapes and draw distance per prop. box = [x, z, half width, half depth], circles = [x, z, radius], h = height,
 * r = pole radius, knock = kg (can be sent flying; hx and hz are its half sizes).
 */
export const PROP_INFO = {
  crepestand: { boxes: [[0, 0, 2.1, 1.05]], h: 3.4, far: 520 },
  pastashack: { boxes: [[0, -0.2, 2.2, 1.6]], h: 4, far: 560 },
  board: { h: 2.4, far: 340, soft: 1 },
  // the festival
  gate: {
    circles: [
      [8.6, 0, 0.9],
      [-8.6, 0, 0.9],
    ],
    h: 11,
    far: 1300,
  },
  stage: { boxes: [[0, 0, 13.2, 6.8]], h: 16, far: 2200 },
  wheelbase: { boxes: [[0, 0, 10, 4.8]], h: 17, far: 2600 },
  wheelring: { far: 2600 },
  gondola: { far: 1300 },
  balloon: { far: 3400 },
  basket: { far: 1300 },
  stallfr: { boxes: [[0, 0.6, 2.4, 1]], h: 4, far: 800 },
  stallit: { boxes: [[0, 0.6, 2.4, 1]], h: 4, far: 800 },
  longtable: { boxes: [[0, 0, 1.7, 3]], h: 1.1, far: 700 },
  banquetfr: { boxes: [[0, 0, 1.3, 3]], h: 1.1, far: 420 },
  banquetit: { boxes: [[0, 0, 1.3, 3]], h: 1.1, far: 420 },
  kiosk: { r: 5.5, h: 8, far: 900 },
  fountain: { r: 3.3, h: 1.4, far: 620 },
  cone: { far: 170, knock: 4, hx: 0.21, hz: 0.21, h: 0.7 },
  chevron: { far: 320, knock: 16, hx: 0.9, hz: 0.24, h: 1.4 },
  chevronit: { far: 320, knock: 16, hx: 0.9, hz: 0.24, h: 1.4 },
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
  table: { far: 320, knock: 22, hx: 0.6, hz: 0.45, h: 0.8 },
  tavolo: { far: 320, knock: 22, hx: 0.6, hz: 0.45, h: 0.8 },
  crates: { far: 300, knock: 26, hx: 1.1, hz: 0.45, h: 0.8 },
  barrels: { far: 340, knock: 120, hx: 1.2, hz: 0.45, h: 1.2 },
  // the border
  stone: { far: 300, knock: 60, hx: 0.21, hz: 0.18, h: 1 },
  signfr: {
    circles: [
      [1.15, 0, 0.1],
      [-1.15, 0, 0.1],
    ],
    h: 3.2,
    far: 520,
  },
  signit: {
    circles: [
      [1.15, 0, 0.1],
      [-1.15, 0, 0.1],
    ],
    h: 3.2,
    far: 520,
  },
  customs: {
    boxes: [[0, 0, 5.3, 3.3]],
    circles: [
      [6.6, 5, 0.4],
      [-6.6, 5, 0.4],
    ],
    h: 6,
    far: 1300,
  },
  toll: {
    boxes: [
      [10.4, 0, 0.9, 1.6],
      [-10.4, 0, 0.9, 1.6],
    ],
    h: 7,
    far: 2200,
  },
  // buildings
  church: { boxes: [[0, -1, 5, 10.6]], h: 18, far: 3000 },
  campanile: {
    boxes: [
      [0, -0.8, 5, 8.6],
      [8.2, 1.8, 2.2, 2.2],
    ],
    h: 20,
    far: 3000,
  },
  mas: {
    boxes: [
      [-1.2, -0.2, 7.4, 3.8],
      [8.6, 0.4, 3.1, 2.9],
    ],
    h: 7,
    far: 2400,
  },
  casale: {
    boxes: [
      [0, 0, 5.6, 4.1],
      [-8, -0.6, 2.8, 2.8],
    ],
    h: 10,
    far: 2600,
  },
  // hiding places. `door` = how far in front of the middle the car stands
  cellar: { boxes: [[0, -0.6, 5, 4.6]], h: 5.4, far: 900, door: 9.4 },
  boathouse: { boxes: [[0, 0, 3.7, 4.4]], h: 5, far: 900, door: 9.2 },
  lavshed: { boxes: [[0, 0, 3.6, 4]], h: 4.4, far: 900, door: 8.6 },
  tarp: { far: 420 },
  billboard: {
    circles: [
      [2.6, 0, 0.26],
      [-2.6, 0, 0.26],
    ],
    h: 6.8,
    far: 1300,
  },
  marker: { boxes: [[0, 0, 1.3, 0.1]], h: 3, far: 460 },
  pylon: { r: 1.7, h: 17, far: 2400 },
  cabin: { far: 1900 },
  gstation: { boxes: [[0, -1.2, 5, 6.4]], h: 9.5, far: 1700 },
  // landmarks, France
  whisk: { r: 5.2, h: 18, far: 4600 },
  aqueduct: {
    boxes: [
      [-9.8, 0, 1.4, 2],
      [9.8, 0, 1.4, 2],
      [-25, 0, 1.4, 2],
      [25, 0, 1.4, 2],
      [-40, 0, 1.2, 2],
      [40, 0, 1.2, 2],
    ],
    h: 24,
    far: 4200,
  },
  abbey: {
    boxes: [
      [0, 0, 5, 12.4],
      [0, -4, 7.4, 3.8],
      [8.4, 2.4, 3.4, 9],
    ],
    h: 16,
    far: 3400,
  },
  mill: { r: 4.7, h: 15, far: 3600 },
  sails: { far: 3600 },
  saltpile: { r: 6.2, h: 4, far: 1700 },
  flamingos: { far: 420 },
  pan: { r: 5.2, h: 2, far: 1200 },
  boules: {
    circles: [
      [0, 0, 2.5],
      [5.6, 1.7, 2.3],
      [-4.6, 3.6, 2.4],
      [1.6, 4.6, 0.6],
    ],
    h: 5,
    far: 1500,
  },
  egg: { r: 5.7, h: 16, far: 3400 },
  fonduehut: { boxes: [[0, 0, 5.7, 4.5]], h: 9, far: 2400 },
  chateau: {
    boxes: [[0, 0, 10.4, 5.8]],
    circles: [
      [12.2, 1.5, 4],
      [-12.2, 1.5, 4],
    ],
    h: 18,
    far: 4200,
  },
  seaplane: {
    boxes: [
      [0, -0.2, 0.9, 4.2],
      [0, 0.5, 5.8, 0.9],
    ],
    h: 3.4,
    far: 1100,
  },
  baguette: { boxes: [[0, 0, 12.8, 5.8]], h: 6, far: 2400 },
  sugar: { r: 5.4, h: 5, far: 1200 },
  cowbell: { boxes: [[0, 0, 3.6, 1.6]], h: 6, far: 1300 },
  // landmarks, Italy
  cheesetower: { r: 6.3, h: 25, far: 5200 },
  colander: {
    circles: [
      [6.5, 21.7, 2.6],
      [10.9, 19.8, 2.6],
      [14.8, 17.0, 2.6],
      [18.1, 13.5, 2.6],
      [20.6, 9.4, 2.6],
      [22.1, 4.8, 2.6],
      [22.6, 0.0, 2.6],
      [22.1, -4.8, 2.6],
      [20.6, -9.4, 2.6],
      [18.1, -13.5, 2.6],
      [14.8, -17.0, 2.6],
      [10.9, -19.8, 2.6],
      [6.5, -21.7, 2.6],
      [-6.5, -21.7, 2.6],
      [-10.9, -19.8, 2.6],
      [-14.8, -17.0, 2.6],
      [-18.1, -13.5, 2.6],
      [-20.6, -9.4, 2.6],
      [-22.1, -4.8, 2.6],
      [-22.6, -0.0, 2.6],
      [-22.1, 4.8, 2.6],
      [-20.6, 9.4, 2.6],
      [-18.1, 13.5, 2.6],
      [-14.8, 17.0, 2.6],
      [-10.9, 19.8, 2.6],
      [-6.5, 21.7, 2.6],
    ],
    h: 8,
    far: 3200,
  },
  fork: { r: 8.4, h: 26, far: 5200 },
  cheesewheels: {
    circles: [
      [0, 0, 2.3],
      [4.9, 0.6, 2.3],
      [-4.6, 1, 1.4],
    ],
    boxes: [[-0.4, 5.4, 3.2, 1.2]],
    h: 4,
    far: 1500,
  },
  crane: { boxes: [[0, 0, 1.8, 1.9]], h: 15, far: 2200 },
  grissini: { r: 4.3, h: 16, far: 2600 },
  tiramisu: { boxes: [[0, 0, 11.2, 7.8]], h: 9, far: 3000 },
  trabocco: { far: 2200 },
  oilfountain: { r: 4.3, h: 3, far: 900 },
  broth: { r: 7.6, h: 3, far: 1500 },
  dory: { far: 900 },
  dory2: { far: 900 },
  sailboat: { far: 2600 },
  pennetube: { r: 3.2, h: 5, far: 1100 },
  meatball: { r: 8.4, h: 10, far: 3400 },
  floating: { r: 10, h: 7, far: 2600 },
  // machines
  bigcheese: { far: 2600 },
  cheesestand: { boxes: [[0, 0, 2, 2.7]], h: 1.6, far: 700 },
  speedboat: { far: 2600 },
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
