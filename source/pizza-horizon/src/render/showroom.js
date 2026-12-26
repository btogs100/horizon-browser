// The barn at the fair: one car on old floorboards, with the big doors open to the mountains. Drawn instead of the world, so menus stay quick.
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js';
import { U } from './shared.js';
import { CarView } from './cars.js';
import { Post } from './post.js';
import { deriveSpec } from '../vehicle/physics.js';
import { rng } from '../core/math.js';

/** Room radius in meters. The mural is painted at the same scale both ways and repeats four times around the room. */
const ROOM = 22,
  TALL = 9.2,
  PX = 2048 / ((Math.PI * 2 * ROOM) / 4);

/** The wall: red boards, a wide open door with a view, lights on a wire. */
function mural() {
  const W = 2048,
    H = Math.round(TALL * PX),
    c = document.createElement('canvas'),
    Q = rng('barn');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  // boards
  const bw = 0.34 * PX;
  for (let x = 0; x < W; x += bw) {
    const l = 0.86 + Q() * 0.26;
    g.fillStyle = `rgb(${132 * l},${50 * l},${36 * l})`;
    g.fillRect(x, 0, bw + 1, H);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${Q() < 0.5 ? '255,190,150' : '30,8,4'},${0.02 + Q() * 0.05})`;
      g.fillRect(x + Q() * bw, Q() * H, 1 + Q() * 2.4, 40 + Q() * 260);
    }
    g.fillStyle = 'rgba(24,8,5,.8)';
    g.fillRect(x, 0, 2.6, H);
  }
  // shade under the roof and along the floor
  let q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, 'rgba(20,8,6,.78)');
  q.addColorStop(0.34, 'rgba(20,8,6,.12)');
  q.addColorStop(0.86, 'rgba(20,8,6,0)');
  q.addColorStop(1, 'rgba(20,8,6,.45)');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  // the view through the door
  const dw = 9.4 * PX,
    dh = 6.1 * PX,
    x0 = (W - dw) / 2,
    y0 = H - dh,
    hz = H - 1.7 * PX;
  g.save();
  g.beginPath();
  g.rect(x0, y0, dw, dh);
  g.clip();
  q = g.createLinearGradient(0, y0, 0, hz);
  q.addColorStop(0, '#5b8fb4');
  q.addColorStop(0.5, '#e8b98c');
  q.addColorStop(0.9, '#fbd98f');
  g.fillStyle = q;
  g.fillRect(x0, y0, dw, dh);
  g.fillStyle = '#fff0c0';
  g.beginPath();
  g.arc(x0 + dw * 0.71, hz - 1.35 * PX, 0.42 * PX, 0, 7);
  g.fill();
  const range = (top, amp, col, n, snow) => {
    const P = [];
    for (let i = 0; i <= n; i++)
      P.push([x0 + (dw * i) / n, hz - (top + (Q() - 0.4) * amp) * PX * (0.7 + 0.5 * Math.sin((i / n) * 3.1))]);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x0, H);
    for (const r of P) g.lineTo(...r);
    g.lineTo(x0 + dw, H);
    g.fill();
    if (snow)
      for (let i = 1; i < n; i++) {
        const [x, y] = P[i],
          [xa, ya] = P[i - 1],
          [xb, yb] = P[i + 1];
        if (y > ya || y > yb) continue;
        g.fillStyle = '#fbf3ec';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (xb - x) * 0.36, y + (yb - y) * 0.36);
        g.lineTo(x + (xb - x) * 0.1, y + Math.abs(yb - y) * 0.26 + 6);
        g.lineTo(x - (x - xa) * 0.08, y + Math.abs(ya - y) * 0.4 + 6);
        g.lineTo(x - (x - xa) * 0.34, y + (ya - y) * 0.34);
        g.fill();
      }
  };
  range(2.5, 1.6, '#8b86a0', 9, true);
  range(1.35, 0.8, '#5b7480', 13);
  range(0.55, 0.4, '#36574f', 17);
  g.fillStyle = '#c9a45c';
  g.fillRect(x0, hz + 0.1 * PX, dw, H);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = Q() < 0.5 ? 'rgba(255,226,150,.4)' : 'rgba(120,84,36,.35)';
    g.fillRect(x0 + Q() * dw, hz + 0.1 * PX + Q() * 1.6 * PX, 3 + Q() * 26, 2);
  }
  for (let i = 0; i < 30; i++) {
    const x = x0 + Q() * dw,
      h = (0.5 + Q() * 0.85) * PX,
      y = hz + 0.16 * PX;
    g.fillStyle = '#213d36';
    g.beginPath();
    g.moveTo(x, y - h);
    g.lineTo(x + h * 0.2, y);
    g.lineTo(x - h * 0.2, y);
    g.fill();
  }
  g.restore();
  // white trim, and a sliding door on each side
  const board = (x, y, w, h, a = 0, col = '#efe3c9') => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = 'rgba(20,8,5,.5)';
    g.fillRect(4, 5, w, h);
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,90,60,.25)';
    for (let i = 0; i < 5; i++) g.fillRect(0, (h * (i + 0.3)) / 5, w, 1.5);
    g.restore();
  };
  const t = 0.26 * PX;
  for (const sd of [-1, 1]) {
    const pw = 3.6 * PX,
      px = sd < 0 ? x0 - pw - t * 0.2 : x0 + dw + t * 0.2;
    board(px, y0, pw, t);
    board(px, H - t * 1.6, pw, t);
    board(px, y0 + dh * 0.47, pw, t);
    board(px, y0, t, dh);
    board(px + pw - t, y0, t, dh);
    for (const [ya, yb] of [
      [y0 + t, y0 + dh * 0.47],
      [y0 + dh * 0.47 + t, H - t * 1.6],
    ]) {
      const L = Math.hypot(pw - t * 2, yb - ya),
        a = Math.atan2(yb - ya, pw - t * 2);
      board(px + t, ya, L, t * 0.8, a);
      board(px + t, yb - t * 0.4, L, t * 0.8, -a);
    }
  }
  board(x0 - 4.2 * PX, y0 - t * 1.5, dw + 8.4 * PX, t * 0.7, 0, '#3a2a22');
  // lights on a wire
  g.strokeStyle = 'rgba(16,10,8,.9)';
  g.lineWidth = 3;
  const wy = (x) => 1.35 * PX + Math.abs(Math.sin((x / W) * Math.PI * 4)) * 0.75 * PX;
  g.beginPath();
  for (let x = 0; x <= W; x += 16) x ? g.lineTo(x, wy(x)) : g.moveTo(0, wy(0));
  g.stroke();
  for (let i = 0; i < 26; i++) {
    const x = ((i + 0.5) / 26) * W,
      y = wy(x) + 9;
    const r = g.createRadialGradient(x, y, 0, x, y, 0.34 * PX);
    r.addColorStop(0, 'rgba(255,214,130,.85)');
    r.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = r;
    g.fillRect(x - 0.34 * PX, y - 0.34 * PX, 0.68 * PX, 0.68 * PX);
    g.fillStyle = '#fff3cf';
    g.beginPath();
    g.arc(x, y, 6.5, 0, 7);
    g.fill();
  }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = THREE.RepeatWrapping;
  tx.repeat.set(4, 1);
  tx.anisotropy = 4;
  return tx;
}
/** Floorboards, worn pale by a lot of boots. */
function planks() {
  const c = document.createElement('canvas'),
    Q = rng('floor'),
    N = 1024;
  c.width = c.height = N;
  const g = c.getContext('2d'),
    n = 14,
    w = N / n;
  for (let i = 0; i < n; i++) {
    let y = -Q() * 500;
    while (y < N) {
      const h = 420 + Q() * 380,
        l = 0.84 + Q() * 0.3;
      g.fillStyle = `rgb(${164 * l},${122 * l},${82 * l})`;
      g.fillRect(i * w, y, w, h);
      for (let k = 0; k < 34; k++) {
        g.fillStyle = `rgba(${Q() < 0.45 ? '255,226,180' : '62,34,16'},${0.04 + Q() * 0.1})`;
        g.fillRect(i * w + Q() * w, y + Q() * h, 1 + Q() * 2, 30 + Q() * 200);
      }
      if (Q() < 0.5) {
        g.fillStyle = 'rgba(66,36,18,.55)';
        g.beginPath();
        g.ellipse(i * w + w * (0.3 + Q() * 0.4), y + h * Q(), 4 + Q() * 4, 7 + Q() * 9, 0, 0, 7);
        g.fill();
      }
      g.fillStyle = 'rgba(30,16,8,.75)';
      g.fillRect(i * w, y, w, 3);
      y += h;
    }
    g.fillStyle = 'rgba(30,16,8,.8)';
    g.fillRect(i * w - 1.5, 0, 3, N);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ROOM / 1.9, ROOM / 1.9);
  t.anisotropy = 8;
  return t;
}
/** A compass painted on the boards long ago. */
function compass() {
  const c = document.createElement('canvas'),
    Q = rng('worn'),
    N = 1024,
    o = N / 2;
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.translate(o, o);
  g.strokeStyle = g.fillStyle = '#f3e8cf';
  g.lineWidth = 26;
  g.beginPath();
  g.arc(0, 0, o - 40, 0, 7);
  g.stroke();
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 0, o - 76, 0, 7);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4);
    const L = i % 2 ? o * 0.5 : o * 0.8;
    g.globalAlpha = 0.95;
    g.beginPath();
    g.moveTo(0, -L);
    g.lineTo(44, -58);
    g.lineTo(0, 0);
    g.fill();
    g.globalAlpha = 0.5;
    g.beginPath();
    g.moveTo(0, -L);
    g.lineTo(-44, -58);
    g.lineTo(0, 0);
    g.fill();
    g.restore();
  }
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${Q() * 0.7})`;
    g.fillRect((Q() - 0.5) * N, (Q() - 0.5) * N, 2 + Q() * 5, 20 + Q() * 90);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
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
    this.off = 0.26;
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
    s.background = new THREE.Color('#3a1c15');
    this.wallMat = new THREE.MeshBasicMaterial({
      map: mural(),
      toneMapped: false,
      side: THREE.BackSide,
    });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(ROOM, ROOM, TALL, 96, 1, true, 0, Math.PI * 2), this.wallMat);
    w.position.y = TALL / 2;
    this.wall = w;
    s.add(w);
    const f = new THREE.Mesh(
      new THREE.CircleGeometry(ROOM + 0.1, 64).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: planks() }),
    );
    f.receiveShadow = true;
    s.add(f);
    const rose = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 8.6).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: compass(), transparent: true, opacity: 0.42, depthWrite: false }),
    );
    rose.position.y = 0.004;
    rose.receiveShadow = true;
    s.add(rose);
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
            'varying vec3 d; void main() { vec3 n = normalize(d); vec3 c = mix(vec3(.62, .50, .36), vec3(.44, .40, .38), smoothstep(-.1, .5, n.y)); c = mix(vec3(.32, .22, .14), c, smoothstep(-.05, .04, n.y)); float s = smoothstep(.55, .72, n.y) * (1.0 - smoothstep(.12, .2, abs(n.x))) ; c += vec3(5.0, 4.7, 4.2) * s; c += vec3(1.6, 1.4, 1.1) * smoothstep(.93, .97, dot(n, normalize(vec3(.6, .35, .7)))); gl_FragColor = vec4(c, 1.0); }',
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
    this.wall.rotation.y = this.az + Math.PI / 4; // the open doors are always behind the car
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
