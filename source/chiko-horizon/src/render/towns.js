// Town meshes: near detail in 128 m tiles, plain boxes in the distance, lamp light baked into the night map.
import * as THREE from 'three';
import { U } from './shared.js';
import { townMaterial, paintSigns } from './townmat.js';

const geo = (b) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(b.p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(b.n, 4, true));
  g.setAttribute('aUv', new THREE.BufferAttribute(b.u, 2));
  g.setAttribute('aQ', new THREE.BufferAttribute(b.q, 4));
  g.setIndex(new THREE.BufferAttribute(b.i, 1));
  g.computeBoundingSphere();
  return g;
};
export class Towns {
  constructor(engine) {
    this.e = engine;
    this.list = [];
    this.colliders = [];
    this.byId = {};
    const reg = engine.entry.region;
    this.mat = townMaterial(paintSigns(engine.entry.places?.signs || ['Garage', 'Coffee', 'Market', 'Hotel']));
    this.want = (reg.towns || []).length;
    const old = engine.worker.onmessage;
    engine.worker.onmessage = (ev) => {
      if (ev.data.t === 'town') this._add(ev.data.o);
      else old(ev);
    };
    for (const t of reg.towns || []) engine.worker.postMessage({ t: 'town', entry: engine.entry.id, id: t.id });
    this.onTown = null;
    engine.systems.push(this);
  }
  get ready() {
    return this.list.length >= this.want;
  }
  _add(o) {
    const s = this.e.scene;
    const T = {
      id: o.id,
      spots: o.spots,
      paths: o.paths,
      lamps: o.lamps,
      y: o.y,
      tiles: o.tiles.map((t) => {
        const f = new THREE.Mesh(geo(t.far), this.mat);
        f.receiveShadow = true;
        f.matrixAutoUpdate = false;
        f.renderOrder = 8;
        s.add(f);
        return { x: t.x, z: t.z, far: f, src: t.near, near: null };
      }),
    };
    this.list.push(T);
    this.byId[o.id] = T;
    this.colliders.push(...o.colliders);
    this.addLights(o.lamps.map(([x, z, k]) => [x, z, 17 * (0.8 + k * 0.35), 1.0, 0.62, 0.3, 0.62 * k]));
    if (this.onTown) this.onTown(T, o);
  }
  /** Paints soft pools of light into the world night map. Each entry: [x, z, radius, r, g, b, strength]. */
  addLights(L) {
    if (!L.length) return;
    const r = this.e.renderer;
    if (!this.lm) {
      this.lm = new THREE.ShaderMaterial({
        uniforms: { uWorld: U.uWorld },
        vertexShader:
          'attribute vec4 a; attribute vec3 c; uniform vec4 uWorld; varying vec2 v; varying vec3 k; void main() { v = position.xy; k = c; vec2 p = (a.xy + position.xy * a.z - uWorld.x) / uWorld.y * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); k *= a.w; }',
        fragmentShader:
          'varying vec2 v; varying vec3 k; void main() { float d = 1.0 - length(v); if (d <= 0.0) discard; float f = d * d * (.35 + .65 * d); gl_FragColor = vec4(sqrt(k * f * .5), 1.0); }',
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcColorFactor,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        side: THREE.DoubleSide,
      });
      this.lsc = new THREE.Scene();
      this.lcam = new THREE.Camera();
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l) => [l[0], l[1], l[2], l[6]])), 4));
    g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l) => [l[3], l[4], l[5]])), 3));
    g.instanceCount = L.length;
    const m = new THREE.Mesh(g, this.lm);
    m.frustumCulled = false;
    this.lsc.clear();
    this.lsc.add(m);
    const o = r.getRenderTarget(),
      ac = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(this.e.nightRT);
    if (!this.cleared) {
      this.cleared = true;
      const c = new THREE.Color();
      r.getClearColor(c);
      const a = r.getClearAlpha();
      r.setClearColor(0, 1);
      r.clear();
      r.setClearColor(c, a);
    }
    r.render(this.lsc, this.lcam);
    r.setRenderTarget(o);
    r.autoClear = ac;
    g.dispose();
  }
  update(dt, cam) {
    const p = cam.position,
      N = this.e.q.buildNear;
    let built = 0;
    for (const T of this.list)
      for (const t of T.tiles) {
        const d = Math.hypot(t.x - p.x, t.z - p.z) - 90;
        const want = d < N;
        if (want && !t.near && built < 1) {
          t.near = new THREE.Mesh(geo(t.src), this.mat);
          t.near.castShadow = t.near.receiveShadow = true;
          t.near.matrixAutoUpdate = false;
          t.near.renderOrder = 6;
          this.e.scene.add(t.near);
          built++;
        } else if (!want && t.near && d > N + 260) {
          this.e.scene.remove(t.near);
          t.near.geometry.dispose();
          t.near = null;
        }
        const on = !!t.near && d < N + 40;
        if (t.near) t.near.visible = on;
        t.far.visible = !on;
      }
  }
  /** Builds every tile near the camera at once (loading screens, tests). */
  settle(cam) {
    for (let i = 0; i < 400; i++) {
      const n = this.list.flatMap((t) => t.tiles).filter((t) => t.near).length;
      this.update(0, cam);
      if (this.list.flatMap((t) => t.tiles).filter((t) => t.near).length === n) break;
    }
  }
}
