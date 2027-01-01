// Owns the renderer and the visible world. Knows nothing about races, money or menus.
import * as THREE from 'three';
import { U } from './shared.js';
import { makeGround, makeNoise } from './groundtex.js';
import { Sky } from './sky.js';
import { TerrainView } from './terrain.js';
import { buildRoads, roadMaterial, solidMaterial } from './roadmesh.js';
import { Water } from './water.js';
import { Plants, Grass } from './plants.js';
import { Crops } from './crops.js';
import { Post } from './post.js';
import { PRESETS } from './quality.js';
import { RoadNetwork } from '../world/roads.js';
import { Ground, decodeTrails } from '../world/world.js';
import { CHUNK } from '../world/scatter.js';
import WorldWorker from '../world/world.worker.js?worker&inline';

export class Engine {
  constructor(canvas, entry, gfx = {}) {
    this.entry = entry;
    this.q = { ...PRESETS[gfx.preset || 'medium'], ...(gfx.custom || {}) };
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    const r = this.renderer;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    r.setPixelRatio(1);
    r.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.3, 9000);
    this.post = new Post(r, this.q);
    this.time = 0;
    this.hour = 9;
    this.chunks = new Map();
    this.queue = [];
    this.ready = [];
    this.inflight = 0;
    this.stats = { load: 0, chunks: 0, drawn: 0 };
    this.systems = [];
    this.autoScale = gfx.autoScale !== false;
    this.ft = 16;
    this.scaleHold = 0;
    this.onContext = null;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      this.onContext && this.onContext('lost');
    });
    canvas.addEventListener('webglcontextrestored', () => this.onContext && this.onContext('restored'));
  }
  /** Starts the world builder: in a worker if the browser allows one, otherwise right here. */
  _build(progress) {
    return new Promise((ok, no) => {
      const start = (w) => {
        this.worker = w;
        w.onmessage = (ev) => {
          if (ev.data.t === 'progress') progress(ev.data.p);
          else if (ev.data.t === 'ready') {
            w.onerror = (e) => console.error('World builder:', e.message);
            ok(ev.data.data);
          }
        };
        w.postMessage({ t: 'init', entry: this.entry.id });
      };
      const local = async () => {
        const { createBuilder } = await import('../world/builder.js');
        const w = { postMessage: (m) => setTimeout(() => attempt(() => run(m))), terminate() {} };
        const attempt = (f) => {
          try {
            f();
          } catch (e) {
            no(e);
          }
        };
        const run = createBuilder((m) => setTimeout(() => w.onmessage({ data: m })));
        start(w);
      };
      try {
        const w = new WorldWorker();
        w.onerror = (e) => {
          e.preventDefault?.();
          w.terminate();
          console.warn('No worker available, building the world on the page.', e.message || '');
          local().catch(no);
        };
        start(w);
      } catch (e) {
        local().catch(no);
      }
    });
  }
  async load(progress = () => {}) {
    const { region, baked, palette } = this.entry;
    progress(0.02, 'Heating the oil');
    const data = await this._build((p) =>
      progress(
        0.02 + p * 0.5,
        p < 0.45 ? 'Squeezing a continent onto an island' : p < 0.7 ? 'Paving the long way around' : 'Planting gum trees',
      ),
    );
    this.data = data;
    this.worker.onmessage = (ev) => {
      const m = ev.data;
      if (m.t === 'chunk') {
        this.inflight--;
        this.ready.push(m);
      }
    };
    (region.towns || []).forEach((t, i) => {
      t.padY = data.pads[i];
    });
    this.roads = new RoadNetwork(region, baked);
    this.ground = new Ground(region, data, this.roads);
    this.trails = decodeTrails(baked);
    progress(0.56, 'Mixing the zinc cream');
    await tick();
    const tex = (arr, n, f, ty, filt) => {
      const t = new THREE.DataTexture(arr, n, n, f, ty);
      t.magFilter = filt;
      t.minFilter = filt === THREE.LinearFilter ? THREE.LinearMipmapLinearFilter : filt;
      t.generateMipmaps = filt === THREE.LinearFilter;
      t.anisotropy = filt === THREE.LinearFilter ? this.q.anis : 1;
      t.needsUpdate = true;
      return t;
    };
    U.uHeight.value = tex(data.H, data.n, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter);
    U.uNrm.value = tex(data.nrm, data.n, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter);
    U.uSplatA.value = tex(data.splatA, data.splatN, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter);
    U.uSplatB.value = tex(data.splatB, data.splatN, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter);
    U.uSnowMap.value = tex(data.snowMap, data.splatN, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter);
    U.uFields.value = tex(data.fields, data.splatN, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter);
    U.uFields.value.generateMipmaps = false;
    U.uFields.value.minFilter = THREE.LinearFilter;
    U.uWorld.value.set(data.origin, data.n * data.cell, data.cell, data.n);
    const g = makeGround(this.renderer, this.q.ground);
    U.uGA.value = g.albedo;
    U.uGN.value = g.normal;
    this.noise = makeNoise(this.renderer);
    this.nightRT = new THREE.WebGLRenderTarget(this.q.impostor > 128 ? 2048 : 1024, this.q.impostor > 128 ? 2048 : 1024, {
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    U.uNightMap.value = this.nightRT.texture;
    this.sky = new Sky(this.scene, this.renderer, palette, this.noise);
    const L = this.sky.light;
    L.shadow.mapSize.set(this.q.shadow, this.q.shadow);
    L.shadow.camera.far = this.q.shadowFar;
    L.shadow.normalBias = 0.06 * Math.max(1, 2048 / this.q.shadow); // coarser maps need more distance to stay free of stripes
    progress(0.64, 'Melting the asphalt');
    await tick();
    this.terrain = new TerrainView(this.scene, data, this.q);
    const rb = buildRoads(this.roads, this.ground, region.size / 2, this.trails);
    this.walls = rb.walls;
    this.roadMat = roadMaterial(region.drive === 'left' ? -1 : 1);
    this.solidMat = solidMaterial();
    this.pieces = [];
    for (const [list, mat, ro] of [
      [rb.tiles, this.roadMat, 18],
      [rb.solid, this.solidMat, 10],
    ])
      for (const t of list) {
        const m = new THREE.Mesh(t.geo, mat);
        m.receiveShadow = true;
        m.castShadow = mat === this.solidMat;
        m.renderOrder = ro;
        m.matrixAutoUpdate = false;
        this.scene.add(m);
        this.pieces.push({ m, x: t.x, z: t.z, near: t.geo, far: t.geo.userData.far || null });
      }
    this.water = new Water(this.scene, data, palette, this.q, !!region.coast);
    progress(0.74, 'Counting the sharks');
    await tick();
    this.plants = new Plants(this.scene, this.renderer, this.q);
    this.plants.half = region.size / 2;
    U.uWoods.value = this.q.plantFar;
    if (this.q.grass) this.grass = new Grass(this.scene, this.plants.atlas, this.q.grass, this.q.grass > 20000 ? 74 : 58);
    if (this.q.crops) this.systems.push((this.crops = new Crops(this.scene, this.plants.atlas, data, this.q.crops)));
    const sB = data.splatB,
      sn = data.splatN;
    region.strataAt = (x, z) => {
      const i = Math.max(0, Math.min(sn - 1, Math.round((x - data.origin) / 8))),
        j = Math.max(0, Math.min(sn - 1, Math.round((z - data.origin) / 8)));
      return sB[(j * sn + i) * 4 + 2] / 255;
    };
    this.CN = region.size / CHUNK;
    progress(0.82, 'Lighting the barbecue');
    await tick();
  }
  resize(w, h, dpr = 1) {
    const s = Math.min(dpr, 2);
    this.renderer.setSize(Math.round(w * s), Math.round(h * s), false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.post.scale = this.q.res * (this.dyn ?? 1);
    this.post.setSize(Math.round(w * s), Math.round(h * s));
  }
  /** Chunk streaming: ask the worker for what is near, upload at most one finished chunk per frame, drop what is far. */
  stream(cam, budget = 1) {
    const half = this.entry.region.size / 2,
      R = this.q.plantFar + CHUNK,
      p = cam.position,
      t0 = performance.now();
    const cx = Math.floor((p.x + half) / CHUNK),
      cz = Math.floor((p.z + half) / CHUNK);
    if (cx !== this.ccx || cz !== this.ccz || this.force) {
      this.ccx = cx;
      this.ccz = cz;
      this.force = false;
      const r = Math.ceil(R / CHUNK);
      this.queue.length = 0;
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          const a = cx + i,
            b = cz + j;
          if (a < 0 || b < 0 || a >= this.CN || b >= this.CN) continue;
          const d = Math.hypot(i, j) * CHUNK;
          if (d > R) continue;
          const k = a + ',' + b;
          if (!this.chunks.has(k)) this.queue.push([d, a, b, k]);
        }
      this.queue.sort((a, b) => a[0] - b[0]);
      for (const [k, c] of this.chunks)
        if (Math.hypot(c.cx - cx, c.cz - cz) * CHUNK > R + CHUNK * 1.5) {
          this.plants.removeChunk(k);
          this.chunks.delete(k);
        }
    }
    while (this.inflight < 3 && this.queue.length) {
      const [, a, b, k] = this.queue.shift();
      this.chunks.set(k, { cx: a, cz: b });
      this.inflight++;
      this.worker.postMessage({ t: 'chunk', cx: a, cz: b, key: k });
    }
    while (budget-- > 0 && this.ready.length) {
      const m = this.ready.shift();
      if (!this.chunks.has(m.key)) continue;
      m.c.x0 = -half + m.c.cx * CHUNK;
      m.c.z0 = -half + m.c.cz * CHUNK;
      this.plants.addChunk(m.key, m.c);
      this.stats.chunks++;
    }
    this.stats.load = performance.now() - t0;
  }
  update(dt, realDt = dt) {
    this.time += dt;
    const c = this.camera;
    c.updateMatrixWorld();
    this.sky.update(dt, this.hour, c, this.time);
    // tires, drivers and plants feel the same snow that the shaders draw
    this.ground.snowLine = this.sky.snowLine;
    this.ground.fresh = this.sky.fresh;
    this.post.exposure = this.sky.exposure;
    this.stream(c);
    this.terrain.update(c);
    this._roads(c.position);
    this.plants.update(c, this.entry.region);
    for (const s of this.systems) s.update(dt, c, realDt);
    this.sky.refreshEnv(this.time);
    if (this.autoScale) this._scale(realDt);
  }
  /** Distant roads get by with fewer triangles, and distant guard rails and posts are left out. */
  _roads(p) {
    const D = this.q.roadNear;
    for (const t of this.pieces) {
      const d = Math.hypot(t.x - p.x, t.z - p.z, p.y - this.ground.height(p.x, p.z)) - 300;
      if (t.far) t.m.geometry = d < D ? t.near : t.far;
      else t.m.visible = d < D * 3.2;
    }
  }
  _scale(dt) {
    const ms = dt * 1000;
    if (ms > 200 || ms <= 0) return;
    this.ft = this.ft * 0.96 + ms * 0.04;
    this.scaleHold -= dt;
    if (this.scaleHold > 0) return;
    const d = this.dyn ?? 1;
    if (this.ft > 19.5 && d > 0.55) {
      this.dyn = Math.max(0.55, d - 0.08);
      this.scaleHold = 1.6;
      this.upTry = (this.upTry || 6) * 1.6;
      this.lastDown = this.time;
    } else if (this.ft < 15.2 && d < 1 && this.time - (this.lastDown || 0) > (this.upTry || 6)) {
      this.dyn = Math.min(1, d + 0.06);
      this.scaleHold = 3;
    }
    if (this.dyn && Math.abs(this.post.scale - this.q.res * this.dyn) > 0.02) this.post.setScale(this.q.res * this.dyn);
  }
  render() {
    this.renderer.info.reset();
    this.post.render(this.scene, this.camera, this.time);
  }
  /** Loads every chunk in range before continuing (used behind loading screens and by the tests). */
  async settle(cam = this.camera, limit = 9000) {
    const t = performance.now();
    this.force = true;
    do {
      this.stream(cam, 99);
      await new Promise((r) => setTimeout(r, 4));
    } while ((this.queue.length || this.inflight || this.ready.length) && performance.now() - t < limit);
    this.plants.lx = 1e9;
  }
}
const tick = () => new Promise((r) => setTimeout(r, 0));
