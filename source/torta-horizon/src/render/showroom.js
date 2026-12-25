// The garage floor: one car on a tiled disc in front of a painted wall. Drawn instead of the world, so menus stay quick.
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js';
import { U } from './shared.js';
import { CarView } from './cars.js';
import { Post } from './post.js';
import { deriveSpec } from '../vehicle/physics.js';

/** Room radius in meters. The mural is painted at the same scale both ways and repeats four times around the room. */
const ROOM = 22,
  TALL = 9.2,
  PX = 2048 / ((Math.PI * 2 * ROOM) / 4);

function mural(k) {
  const W = 2048,
    H = Math.round(TALL * PX),
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    base = H - 0.62 * PX,
    R = 2.5 * PX;
  g.fillStyle = k.wall;
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, base);
  // wide pale beams, then the rays of the half sun
  for (let i = 0; i < 15; i++) {
    const a = Math.PI + ((i + 0.5) / 15) * Math.PI,
      w = 0.052;
    g.fillStyle = k.beam;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a - w) * W, Math.sin(a - w) * W);
    g.lineTo(Math.cos(a + w) * W, Math.sin(a + w) * W);
    g.fill();
  }
  for (let i = 0; i < 17; i++) {
    g.save();
    g.rotate(Math.PI + ((i + 0.5) / 17) * Math.PI);
    const big = i % 2 === 0;
    g.fillStyle = big ? k.sun : k.base;
    const r0 = R * 1.16,
      r1 = R * (big ? 1.62 : 1.38),
      t = R * (big ? 0.036 : 0.03);
    g.beginPath();
    g.moveTo(r0, -t * 0.7);
    g.lineTo(r1, -t * 1.7);
    g.lineTo(r1, t * 1.7);
    g.lineTo(r0, t * 0.7);
    g.fill();
    g.restore();
  }
  g.fillStyle = k.crust;
  g.beginPath();
  g.ellipse(0, 0, R, R * 0.94, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = k.light;
  g.beginPath();
  g.ellipse(-R * 0.12, 0, R * 0.86, R * 0.84, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = k.crust;
  g.beginPath();
  g.ellipse(R * 0.1, R * 0.02, R * 0.84, R * 0.8, 0, Math.PI, 0);
  g.fill();
  g.strokeStyle = k.cut;
  g.lineWidth = R * 0.05;
  g.lineCap = 'round';
  for (const x of [-0.42, 0, 0.42]) {
    g.beginPath();
    g.moveTo(x * R - R * 0.07, -R * (0.74 - Math.abs(x) * 0.42));
    g.lineTo(x * R + R * 0.06, -R * (0.44 - Math.abs(x) * 0.3));
    g.stroke();
  }
  g.restore();
  g.fillStyle = k.base;
  g.fillRect(0, base, W, H - base);
  g.fillStyle = k.sun;
  g.fillRect(0, base - 0.05 * PX, W, 0.1 * PX);
  // brush marks
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '40,20,10'},${Math.random() * 0.03})`;
    g.fillRect(Math.random() * W, Math.random() * H, 20 + Math.random() * 120, 4 + Math.random() * 22);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  t.anisotropy = 4;
  return t;
}
/** Cement tiles, faded by a lot of parked cars. */
function tiles() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#c9b995';
  g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(i * 128 + 64, j * 128 + 64);
      g.fillStyle = (i + j) % 2 ? '#e6d9b8' : '#dfd1ad';
      g.fillRect(-62, -62, 124, 124);
      for (let k = 0; k < 4; k++) {
        g.rotate(Math.PI / 2);
        g.fillStyle = '#93ada0';
        g.beginPath();
        g.moveTo(62, 62);
        g.arc(62, 62, 34, Math.PI, Math.PI * 1.5);
        g.fill();
        g.fillStyle = '#c98b70';
        g.beginPath();
        g.ellipse(0, -30, 8, 19, 0, 0, 7);
        g.fill();
      }
      g.fillStyle = '#d3a85a';
      g.beginPath();
      g.arc(0, 0, 9, 0, 7);
      g.fill();
      g.restore();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ROOM / 2.2, ROOM / 2.2);
  t.anisotropy = 8;
  return t;
}
/** Soft dark patch that sits under the car. */
function contact() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d'),
    d = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 64; x++) {
      const u = Math.abs((x - 31.5) / 32),
        v = Math.abs((y - 63.5) / 64),
        q = Math.hypot(Math.max(0, u - 0.52) / 0.48, Math.max(0, v - 0.68) / 0.32),
        a = Math.max(0, 1 - q);
      d.data[(y * 64 + x) * 4 + 3] = 255 * a * a * (3 - 2 * a) * 0.8;
    }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
}

export class Showroom {
  constructor(engine, assets, entry) {
    this.e = engine;
    this.a = assets;
    this.entry = entry;
    const s = (this.scene = new THREE.Scene());
    this.cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 120);
    this.view = new CarView(engine, assets, s, true);
    // One car is cheap to draw, so it always gets full resolution and smooth edges, whatever the preset.
    this.post = new Post(engine.renderer, { ...engine.q, res: 1, msaa: 4, blur: false });
    this.post.exposure = 0.92;
    this.az = 0.62;
    this.el = 0.1;
    this.t = 0;
    this.auto = true;
    this.off = 0.205;
    this.lift = 0.1;
    this.sun = new SunLight('#fff1d8', 5.6);
    this.sun.position.set(38, 62, 46);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.far = 26;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.03;
    s.add(this.sun);
    s.background = new THREE.Color('#0f6660');
    this.wallMat = new THREE.MeshBasicMaterial({
      map: mural({
        wall: '#12776f',
        beam: '#187f77',
        sun: '#f5b82e',
        crust: '#e0a03c',
        light: '#efb95f',
        cut: '#a8622a',
        base: '#b8351f',
      }),
      toneMapped: false,
      side: THREE.BackSide,
    });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(ROOM, ROOM, TALL, 96, 1, true, 0, Math.PI * 2), this.wallMat);
    w.position.y = TALL / 2;
    this.wall = w;
    s.add(w);
    const f = new THREE.Mesh(
      new THREE.CircleGeometry(ROOM + 0.1, 64).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: tiles() }),
    );
    f.receiveShadow = true;
    s.add(f);
    this.under = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: contact(), color: '#1a0f0c', transparent: true, depthWrite: false }),
    );
    this.under.position.y = 0.008;
    s.add(this.under);
    this.h = null;
    const env = new THREE.Scene();
    env.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(40, 24, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader:
            'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader:
            'varying vec3 d; void main() { vec3 n = normalize(d); vec3 c = mix(vec3(.55, .50, .40), vec3(.34, .52, .56), smoothstep(-.1, .5, n.y)); c = mix(vec3(.30, .20, .13), c, smoothstep(-.05, .04, n.y)); float s = smoothstep(.55, .72, n.y) * (1.0 - smoothstep(.12, .2, abs(n.x))) ; c += vec3(5.0, 4.7, 4.2) * s; c += vec3(1.6, 1.4, 1.1) * smoothstep(.93, .97, dot(n, normalize(vec3(.6, .35, .7)))); gl_FragColor = vec4(c, 1.0); }',
        }),
      ),
    );
    const pm = new THREE.PMREMGenerator(engine.renderer);
    s.environment = pm.fromScene(env, 0.02, 0.1, 100).texture;
    pm.dispose();
  }
  /** Shows a garage record: { id, upgrades, tune, livery }. */
  show(rec) {
    const car = this.entry.cars.find((c) => c.id === rec.id);
    if (!car) return;
    const L = rec.livery || {};
    const key = JSON.stringify([rec.id, L, rec.tune?.ride]);
    if (key === this.key) return;
    this.key = key;
    const wrap = L.pattern && L.pattern !== 'none' ? 1 : L.decals?.length ? 1 : -1;
    if (wrap === 1) this.a.own.paint(1, this.a.dims(car.model), L);
    const d = {
      model: car.model,
      paint: L.paint || car.paints[0],
      finish: L.finish || 'gloss',
      wrap,
      hero: true,
      rim: L.rim || null,
      driver: false,
      drl: 1,
    };
    if (!this.h || this.h.M.id !== car.model) {
      if (this.h) this.view.remove(this.h);
      this.h = this.view.add(d);
    } else this.view.restyle(this.h, d);
    const h = this.h;
    const sp = deriveSpec(car, { tune: rec.tune });
    const lift = sp.ride - deriveSpec(car).ride;
    h.wrap = wrap;
    h.cg = 0;
    h.x = h.z = 0;
    h.y = lift;
    h.zo = 0;
    h.R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    h.wheels.forEach((w, i) => {
      const W = h.M.meta.wheel;
      w.y = (i < 2 && W.rF ? W.rF : W.r) - lift;
      w.steer = i < 2 ? 0.32 : 0;
      w.ang = 0.5;
    });
    h.head = 0.35;
    h.brake = 0;
    const b = h.M.bounds,
      W = h.M.meta.wheel;
    this.size = b[2] + b[3];
    this.wide = W ? Math.max(0, W.x + W.w / 2 - b[0]) : 0; // wheels that stand clear of the body

    this.mid = (b[2] - b[3]) / 2;
    this.high = h.M.tall;
    this.under.scale.set(b[0] * 2 + 0.7, 1, this.size + 0.75);
    this.under.position.z = this.mid;
  }
  drag(dx, dy) {
    this.az -= dx * 0.008;
    this.el = Math.max(0.03, Math.min(1.1, this.el + dy * 0.006));
    this.auto = false;
    this.idle = 0;
  }
  zoom(k) {
    this.zoomK = Math.max(0.55, Math.min(1.5, (this.zoomK || 1) * k));
  }
  _setup(w, h, off) {
    const c = this.cam;
    const fit =
      (Math.max(3.4, this.size || 4.2) * 1.62 + Math.max(0, (this.high || 1.3) - 1.35) * 2.4) *
      (1 + Math.min(0.12, (this.wide || 0) * 0.3)) *
      (off ? 1.16 : 1) *
      (this.zoomK || 1);
    c.position.set(
      Math.sin(this.az) * Math.cos(this.el) * fit,
      0.35 + Math.sin(this.el) * fit + 0.25,
      (this.mid || 0) + Math.cos(this.az) * Math.cos(this.el) * fit,
    );
    c.lookAt(0, (this.high || 1.3) * 0.42, this.mid || 0);
    this.wall.rotation.y = this.az + Math.PI / 4; // the half sun always rises behind the car
    c.aspect = w / h;
    if (off) c.setViewOffset(w, h, -w * off, h * this.lift, w, h);
    else c.clearViewOffset();
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  /** Runs `fn` with the shared weather uniforms set to calm indoor light, then puts them back. */
  _indoors(fn) {
    const u = [U.uNight, U.uWet, U.uRain],
      f = U.uFog.value.clone(),
      v = u.map((q) => q.value);
    for (const q of u) q.value = 0;
    U.uFog.value.set(0, 0.002, 0, 0);
    for (const p of U.uHP.value) p.w = 0;
    try {
      fn();
    } finally {
      u.forEach((q, i) => {
        q.value = v[i];
      });
      U.uFog.value.copy(f);
    }
  }
  _draw(w, h, off, dt) {
    this._setup(w, h, off);
    U.uCam.value.copy(this.cam.position);
    this.view.update(dt, this.cam);
    this.e.renderer.info.reset();
    const P = this.post;
    P.scale = 1;
    if (P.w !== w || P.h !== h) P.setSize(w, h);
    P.cb = this.e.post.cb;
    P.render(this.scene, this.cam, this.t);
  }
  /** Hands the big render target back while the player is out driving. */
  rest() {
    this.post.setSize(16, 16);
  }
  render(dt, reduced) {
    this.idle = (this.idle || 0) + dt;
    if (this.idle > 6) this.auto = true;
    if (this.auto && !reduced) this.az += dt * 0.16;
    this.t += dt;
    this._indoors(() => this._draw(this.e.post.w, this.e.post.h, this.off, dt));
  }
  /** Small picture of a car, copied to a 2D canvas. Cached by model and paint job. */
  thumb(rec, w = 180, h = 90) {
    this.cache ||= new Map();
    const L = rec.livery || { paint: rec.paint };
    const key = JSON.stringify([rec.id, L, w]);
    const hit = this.cache.get(key);
    if (hit) return hit;
    const keep = [this.zoomK, this.az, this.el];
    this.show({ id: rec.id, livery: L });
    this.zoomK = 0.92;
    this.az = 0.95;
    this.el = 0.14;
    const el = this.e.renderer.domElement,
      W = this.e.post.w,
      H = this.e.post.h;
    this._indoors(() => this._draw(W, H, 0, 0));
    [this.zoomK, this.az, this.el] = keep;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const sw = Math.min(el.width, (el.height * w) / h) * 0.86,
      sh = (sw * h) / w;
    c.getContext('2d').drawImage(el, (el.width - sw) / 2, (el.height - sh) / 2, sw, sh, 0, 0, w, h);
    this.key = null;
    this.cache.set(key, c);
    return c;
  }
}
