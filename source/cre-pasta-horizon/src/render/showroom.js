// The workshop on the border: one car on a dinner plate, with an arch open to the sea. Drawn instead of the world, so menus stay quick.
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

/** The wall: half of it French, half of it Italian, and an arch in the middle through which both look at the same sea. */
function mural() {
  const W = 2048,
    H = Math.round(TALL * PX),
    c = document.createElement('canvas'),
    Q = rng('workshop');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    m = (v) => v * PX,
    mid = W / 2;
  // plaster with a painted base, pale on one side and apricot on the other
  for (const [x, wall, base] of [
    [0, [232, 226, 212], [88, 122, 176]],
    [mid, [235, 184, 142], [176, 78, 58]],
  ]) {
    g.fillStyle = `rgb(${wall})`;
    g.fillRect(x, 0, mid, H);
    for (let i = 0; i < 900; i++) {
      const r = 6 + Q() * 60;
      g.fillStyle = Q() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(110,70,40,.03)';
      g.beginPath();
      g.ellipse(x + Q() * mid, Q() * H, r, r * 0.6, Q() * 3, 0, 7);
      g.fill();
    }
    g.fillStyle = `rgb(${base})`;
    g.fillRect(x, H - m(1.25), mid, m(1.25));
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.fillRect(x, H - m(1.3), mid, m(0.05));
  }
  // windows with shutters and a box of geraniums
  const window_ = (x, shut, dark) => {
    const w = m(1.7),
      h = m(2.5),
      y = H - m(4.55);
    g.fillStyle = 'rgba(60,40,30,.25)';
    g.fillRect(x - w / 2 - m(1.0), y + m(0.1), w + m(2.05), h);
    g.fillStyle = '#f6f1e6';
    g.fillRect(x - w / 2 - m(0.14), y - m(0.14), w + m(0.28), h + m(0.28));
    const sky = g.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#5a7fa8');
    sky.addColorStop(1, '#c9dbe4');
    g.fillStyle = sky;
    g.fillRect(x - w / 2, y, w, h);
    g.fillStyle = '#f6f1e6';
    g.fillRect(x - m(0.05), y, m(0.1), h);
    g.fillRect(x - w / 2, y + h * 0.42, w, m(0.08));
    for (const s of [-1, 1]) {
      const sx = s < 0 ? x - w / 2 - m(1.02) : x + w / 2 + m(0.14);
      g.fillStyle = shut;
      g.fillRect(sx, y - m(0.06), m(0.88), h + m(0.12));
      g.fillStyle = dark;
      for (let k = 0; k < 17; k++) g.fillRect(sx + m(0.09), y + m(0.06) + (k * h) / 17, m(0.7), m(0.035));
    }
    g.fillStyle = '#a5563a';
    g.fillRect(x - w / 2 - m(0.05), y + h + m(0.06), w + m(0.1), m(0.3));
    for (let k = 0; k < 90; k++) {
      g.fillStyle = Q() < 0.55 ? '#4f8a45' : Q() < 0.7 ? '#d8392c' : '#f08a7a';
      g.beginPath();
      g.arc(x + (Q() - 0.5) * w * 1.08, y + h + m(0.06) - Q() * m(0.34), m(0.035 + Q() * 0.05), 0, 7);
      g.fill();
    }
  };
  window_(m(6.0), '#4a74b4', '#345a94');
  window_(W - m(6.0), '#3f7a54', '#2b5a3c');
  // a clock that is right on neither side, and an enamel lamp for each half
  for (const [x, col] of [
    [m(10.0), '#2a4fa3'],
    [W - m(10.0), '#c8352b'],
  ]) {
    g.strokeStyle = '#2b2a35';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x, m(3.0));
    g.quadraticCurveTo(x, m(2.45), x + m(0.5), m(2.6));
    g.stroke();
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x + m(0.52), m(2.95), m(0.5), m(0.3), 0, Math.PI, 0);
    g.fill();
    const l = g.createRadialGradient(x + m(0.52), m(3.0), 0, x + m(0.52), m(3.0), m(1.5));
    l.addColorStop(0, 'rgba(255,226,150,.75)');
    l.addColorStop(1, 'rgba(255,206,110,0)');
    g.fillStyle = l;
    g.fillRect(x - m(1), m(2.95), m(3.1), m(1.6));
  }
  // shade under the roof
  let q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, 'rgba(44,30,40,.72)');
  q.addColorStop(0.3, 'rgba(44,30,40,.1)');
  q.addColorStop(0.88, 'rgba(44,30,40,0)');
  q.addColorStop(1, 'rgba(44,30,40,.34)');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  // the arch
  const dw = m(10.4),
    dh = m(6.2),
    x0 = mid - dw / 2,
    y0 = H - dh,
    hz = H - m(1.95),
    arch = (o) => {
      g.beginPath();
      g.moveTo(x0 - o, H);
      g.lineTo(x0 - o, y0 + m(2.6));
      g.bezierCurveTo(x0 - o, y0 - o + m(0.2), x0 + dw + o, y0 - o + m(0.2), x0 + dw + o, y0 + m(2.6));
      g.lineTo(x0 + dw + o, H);
      g.closePath();
    };
  arch(m(0.5));
  g.fillStyle = '#d9cfbd';
  g.fill();
  g.save();
  arch(m(0.5));
  g.clip();
  g.strokeStyle = 'rgba(90,70,60,.4)';
  g.lineWidth = 2.5;
  for (let i = -12; i <= 12; i++) {
    const a = (i / 12) * 1.45;
    g.beginPath();
    g.moveTo(mid + Math.sin(a) * m(3), H - m(2.4) - Math.cos(a) * m(2));
    g.lineTo(mid + Math.sin(a) * m(9), H - m(2.4) - Math.cos(a) * m(7));
    g.stroke();
  }
  for (let y = H; y > y0 + m(2.4); y -= m(0.62)) {
    g.beginPath();
    g.moveTo(x0 - m(0.5), y);
    g.lineTo(x0 + dw + m(0.5), y);
    g.stroke();
  }
  g.restore();
  g.save();
  arch(0);
  g.clip();
  q = g.createLinearGradient(0, y0, 0, hz);
  q.addColorStop(0, '#5f86c4');
  q.addColorStop(0.45, '#eab6a4');
  q.addColorStop(0.95, '#ffe3a4');
  g.fillStyle = q;
  g.fillRect(x0, y0, dw, dh);
  g.fillStyle = '#fff3cc';
  g.beginPath();
  g.arc(mid + m(1.0), hz - m(0.72), m(0.44), 0, 7);
  g.fill();
  // the sea, with the light on it
  q = g.createLinearGradient(0, hz, 0, H);
  q.addColorStop(0, '#8fb0cf');
  q.addColorStop(1, '#2f6f9c');
  g.fillStyle = q;
  g.fillRect(x0, hz, dw, H);
  for (let i = 0; i < 240; i++) {
    const t = Q(),
      y = hz + t * t * m(1.95);
    g.fillStyle = `rgba(255,236,176,${0.25 + Q() * 0.5})`;
    g.fillRect(mid + m(1.0) + (Q() - 0.5) * m(0.6 + t * 2.4), y, 4 + Q() * 26 * (0.3 + t), 1.5 + t * 2);
  }
  const hill = (pts, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(...pts[0]);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1];
      g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    g.lineTo(...pts.at(-1));
    g.fill();
  };
  hill(
    [
      [x0, hz],
      [x0 + m(1.0), hz - m(1.5)],
      [x0 + m(2.2), hz - m(1.1)],
      [x0 + m(3.4), hz - m(0.5)],
      [x0 + m(4.4), hz],
      [x0 + m(4.4), hz],
    ],
    '#8f8fbe',
  );
  hill(
    [
      [x0 + dw, hz],
      [x0 + dw - m(0.8), hz - m(1.2)],
      [x0 + dw - m(1.9), hz - m(1.35)],
      [x0 + dw - m(3.0), hz - m(0.4)],
      [x0 + dw - m(3.9), hz],
      [x0 + dw - m(3.9), hz],
    ],
    '#b08f9c',
  );
  // sails
  for (const [x, k, col] of [
    [mid - m(0.9), 1, '#fdf8ee'],
    [mid + m(2.3), 0.62, '#fbe9d8'],
    [mid - m(2.2), 0.5, '#fdf8ee'],
  ]) {
    const y = hz + m(0.18 * k);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, y - m(1.0 * k));
    g.lineTo(x + m(0.5 * k), y);
    g.lineTo(x, y);
    g.moveTo(x - m(0.05 * k), y - m(0.86 * k));
    g.lineTo(x - m(0.05 * k), y);
    g.lineTo(x - m(0.34 * k), y);
    g.fill();
    g.fillStyle = '#4a3a4a';
    g.fillRect(x - m(0.4 * k), y, m(0.95 * k), m(0.09 * k));
  }
  // lavender on the left bank, cypresses on the right one
  hill(
    [
      [x0, H],
      [x0, H - m(1.7)],
      [x0 + m(1.6), H - m(1.55)],
      [x0 + m(3.4), H - m(0.7)],
      [x0 + m(4.4), H],
      [x0 + m(4.4), H],
    ],
    '#7f9a62',
  );
  for (let i = 0; i < 620; i++) {
    const u = Q() * m(3.6),
      t = Q(),
      y = H - m(1.62) + (u / m(3.6)) ** 1.6 * m(1.2) + t * m(1.1);
    g.fillStyle = ['#7a62b8', '#9a86d0', '#5f4a9c'][Math.floor(Q() * 3)];
    g.fillRect(x0 + u, y, 3, 12 + t * 14);
  }
  hill(
    [
      [x0 + dw, H],
      [x0 + dw, H - m(1.8)],
      [x0 + dw - m(1.6), H - m(1.6)],
      [x0 + dw - m(3.2), H - m(0.7)],
      [x0 + dw - m(4.2), H],
      [x0 + dw - m(4.2), H],
    ],
    '#8a9a58',
  );
  for (const [d, k] of [
    [0.55, 1],
    [1.15, 0.86],
    [1.8, 0.94],
    [2.5, 0.7],
  ]) {
    const x = x0 + dw - m(d),
      y = H - m(1.55 - d * 0.22);
    g.fillStyle = '#2f5240';
    g.beginPath();
    g.moveTo(x, y - m(2.5 * k));
    g.quadraticCurveTo(x + m(0.36 * k), y - m(0.9 * k), x + m(0.12 * k), y);
    g.lineTo(x - m(0.12 * k), y);
    g.quadraticCurveTo(x - m(0.36 * k), y - m(0.9 * k), x, y - m(2.5 * k));
    g.fill();
  }
  g.restore();
  // bulbs on a wire
  g.strokeStyle = 'rgba(30,24,34,.9)';
  g.lineWidth = 3;
  const wy = (x) => m(1.2) + Math.abs(Math.sin((x / W) * Math.PI * 4)) * m(0.8);
  g.beginPath();
  for (let x = 0; x <= W; x += 16) x ? g.lineTo(x, wy(x)) : g.moveTo(0, wy(0));
  g.stroke();
  for (let i = 0; i < 26; i++) {
    const x = ((i + 0.5) / 26) * W,
      y = wy(x) + 9;
    const r = g.createRadialGradient(x, y, 0, x, y, m(0.34));
    r.addColorStop(0, 'rgba(255,224,150,.85)');
    r.addColorStop(1, 'rgba(255,200,110,0)');
    g.fillStyle = r;
    g.fillRect(x - m(0.34), y - m(0.34), m(0.68), m(0.68));
    g.fillStyle = '#fff6da';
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
/** Six-sided clay tiles, waxed for a hundred years. */
function tiles() {
  const c = document.createElement('canvas'),
    Q = rng('tiles'),
    N = 1024;
  c.width = c.height = N;
  const g = c.getContext('2d'),
    nx = 8,
    ny = 10,
    w = N / nx,
    h = N / ny,
    r = h / 1.5;
  g.fillStyle = '#6a4a3c';
  g.fillRect(0, 0, N, N);
  for (let j = -1; j <= ny; j++)
    for (let i = -1; i <= nx; i++) {
      const L = rng(`t${(i + nx) % nx},${(j + ny) % ny}`),
        x = (i + (((j % 2) + 2) % 2 ? 0.5 : 0)) * w + w / 2,
        y = j * h + h / 2,
        l = 0.82 + L() * 0.36,
        red = L();
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6;
        g.lineTo(x + Math.cos(a) * (w / 1.732 - 3), y + Math.sin(a) * (r - 3));
      }
      g.closePath();
      g.fillStyle = `rgb(${(178 + red * 16) * l},${(98 + red * 14) * l},${(70 + red * 10) * l})`;
      g.fill();
      g.save();
      g.clip();
      for (let k = 0; k < 10; k++) {
        g.fillStyle = L() < 0.5 ? 'rgba(255,214,180,.06)' : 'rgba(70,24,14,.07)';
        g.beginPath();
        g.ellipse(x + (L() - 0.5) * w, y + (L() - 0.5) * h, 8 + L() * 34, 6 + L() * 20, L() * 3, 0, 7);
        g.fill();
      }
      g.restore();
    }
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = Q() < 0.5 ? 'rgba(255,230,200,.06)' : 'rgba(40,16,10,.08)';
    g.fillRect(Q() * N, Q() * N, 1 + Q() * 3, 1 + Q() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ROOM / 1.5, ROOM / 1.5);
  t.anisotropy = 8;
  return t;
}
/** Cars are served on a plate here, with a fork on the French side and a knife on the Italian one. */
function dinner() {
  const c = document.createElement('canvas'),
    N = 1536,
    o = N / 2,
    R = N * 0.392;
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.translate(o, o);
  // a soft shadow all around
  let q = g.createRadialGradient(0, 0, R * 0.96, 0, 0, R * 1.07);
  q.addColorStop(0, 'rgba(30,14,10,.6)');
  q.addColorStop(1, 'rgba(30,14,10,0)');
  g.fillStyle = q;
  g.fillRect(-o, -o, N, N);
  const disc = (r, f) => {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fillStyle = f;
    g.fill();
  };
  disc(R, '#d6d8dc');
  disc(R * 0.99, '#f4f4f1');
  // the well of the plate, with its edge catching the light
  q = g.createLinearGradient(-R, -R, R, R);
  q.addColorStop(0, '#c9ccd2');
  q.addColorStop(0.5, '#ececea');
  q.addColorStop(1, '#ffffff');
  disc(R * 0.745, q);
  disc(R * 0.72, '#f1f1ee');
  for (const [col, a] of [
    ['#2a4fa3', Math.PI / 2],
    ['#c8352b', -Math.PI / 2],
  ]) {
    g.strokeStyle = col;
    for (const [r, w] of [
      [0.94, 0.034],
      [0.895, 0.009],
    ]) {
      g.lineWidth = R * w;
      g.beginPath();
      g.arc(0, 0, R * r, a, a + Math.PI);
      g.stroke();
    }
  }
  const steel = (draw) => {
    g.save();
    g.translate(10, 16);
    g.fillStyle = 'rgba(30,14,10,.45)';
    draw();
    g.restore();
    q = g.createLinearGradient(-o, 0, o, 0);
    for (let i = 0; i <= 40; i++) q.addColorStop(i / 40, i % 2 ? '#f3f5f7' : '#aeb4bd');
    g.fillStyle = q;
    draw();
  };
  steel(() => {
    const x = -R * 1.13;
    g.beginPath();
    g.roundRect(x - 13, -40, 26, R * 0.98, 13);
    g.fill();
    g.beginPath();
    g.moveTo(x - 44, -R * 0.78);
    g.lineTo(x - 44, -R * 0.42);
    g.quadraticCurveTo(x - 44, -R * 0.2, x, -R * 0.03);
    g.quadraticCurveTo(x + 44, -R * 0.2, x + 44, -R * 0.42);
    g.lineTo(x + 44, -R * 0.78);
    for (const d of [30, 14, -14, -30]) {
      g.lineTo(x + d, -R * (Math.abs(d) === 30 ? 0.78 : 0.45));
      g.lineTo(x + d - (d === 30 || d === -14 ? 0 : 0), -R * 0.45);
      if (d === 14) {
        g.lineTo(x + 14, -R * 0.78);
        g.lineTo(x - 0, -R * 0.78);
      }
    }
    g.closePath();
    g.fill();
  });
  steel(() => {
    const x = R * 1.13;
    g.beginPath();
    g.roundRect(x - 14, R * 0.1, 28, R * 0.72, 14);
    g.fill();
    g.beginPath();
    g.moveTo(x + 14, R * 0.14);
    g.lineTo(x + 14, -R * 0.8);
    g.quadraticCurveTo(x - 40, -R * 0.66, x - 42, -R * 0.1);
    g.quadraticCurveTo(x - 40, R * 0.1, x - 14, R * 0.14);
    g.closePath();
    g.fill();
  });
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
    s.background = new THREE.Color('#4a3a44');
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
      new THREE.MeshLambertMaterial({ map: tiles() }),
    );
    f.receiveShadow = true;
    s.add(f);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 8.4).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: dinner(), transparent: true, depthWrite: false }),
    );
    plate.position.y = 0.004;
    plate.receiveShadow = true;
    s.add(plate);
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
            'varying vec3 d; void main() { vec3 n = normalize(d); vec3 c = mix(vec3(.70, .60, .50), vec3(.46, .45, .47), smoothstep(-.1, .5, n.y)); c = mix(vec3(.44, .33, .27), c, smoothstep(-.05, .04, n.y)); float s = smoothstep(.55, .72, n.y) * (1.0 - smoothstep(.12, .2, abs(n.x))) ; c += vec3(5.0, 4.7, 4.2) * s; c += vec3(1.6, 1.4, 1.1) * smoothstep(.93, .97, dot(n, normalize(vec3(.6, .35, .7)))); gl_FragColor = vec4(c, 1.0); }',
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
    this.wall.rotation.y = this.az + Math.PI / 4; // the arch is always behind the car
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
