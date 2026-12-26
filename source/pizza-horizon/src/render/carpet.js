// The longest pizza in the county, laid out down the middle of the fair's main street. Original picture, drawn in meters.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { rng } from '../core/math.js';

const C = {
  board: '#a9793f',
  plank: '#8f6231',
  crust: '#c98a43',
  brown: '#a5652a',
  sauce: '#b8402c',
  cheese: '#eebc4c',
  pale: '#f6dd95',
  meat: '#b3352a',
  fat: '#cf6a55',
  leaf: '#5d8a3a',
  olive: '#2d2b26',
  onion: '#8d4a72',
  shroom: '#d9c39c',
};
const blob = (g, x, z, r, R, k = 0.16) => {
  g.beginPath();
  const n = 9,
    p = Array.from({ length: n }, () => 1 - k + R() * k * 2);
  for (let i = 0; i <= n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2,
      t = ((i / 4) % 1) * 1,
      u = p[Math.floor(i / 4) % n],
      v = p[(Math.floor(i / 4) + 1) % n],
      q = r * (u + (v - u) * t * t * (3 - 2 * t));
    g.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q);
  }
  g.fill();
};
function draw(W, L) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 2048;
  const g = c.getContext('2d'),
    R = rng(12);
  g.scale(c.width / W, c.height / L);
  g.translate(W / 2, L / 2);
  // boards under everything
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? C.board : C.plank;
    g.fillRect(-W / 2 + (i * W) / 12, -L / 2, W / 12 + 0.02, L);
  }
  const edge = (m, wob) => {
    // the dough's outline, wavy because it was rolled by forty people at once
    g.beginPath();
    const n = 90;
    const side = (z, s) => s * (W / 2 - m + Math.sin(z * 0.9 + s) * wob + Math.sin(z * 2.3 + s * 2) * wob * 0.5);
    for (let i = 0; i <= n; i++) {
      const z = -L / 2 + m + ((L - 2 * m) * i) / n,
        e = Math.min(1, Math.min(i, n - i) / 4);
      g.lineTo(side(z, 1) * Math.sqrt(1 - (1 - e) ** 2), z);
    }
    for (let i = n; i >= 0; i--) {
      const z = -L / 2 + m + ((L - 2 * m) * i) / n,
        e = Math.min(1, Math.min(i, n - i) / 4);
      g.lineTo(side(z, -1) * Math.sqrt(1 - (1 - e) ** 2), z);
    }
    g.fill();
  };
  g.fillStyle = C.brown;
  edge(0.55, 0.12);
  g.fillStyle = C.crust;
  edge(0.68, 0.12);
  for (let i = 0; i < 70; i++) {
    const s = i % 2 ? 1 : -1;
    g.fillStyle = `rgba(110,60,20,${0.1 + R() * 0.25})`;
    blob(g, s * (W / 2 - 0.95 + R() * 0.2), (R() - 0.5) * (L - 3), 0.1 + R() * 0.2, R);
  }
  g.fillStyle = C.sauce;
  edge(1.25, 0.14);
  g.fillStyle = C.cheese;
  edge(1.5, 0.22);
  const at = () => [(R() - 0.5) * (W - 4), (R() - 0.5) * (L - 4)];
  for (let i = 0; i < 150; i++) {
    const [x, z] = at();
    g.fillStyle = i % 3 ? C.pale : 'rgba(184,64,44,.55)';
    blob(g, x, z, 0.2 + R() * 0.55, R, 0.3);
  }
  const put = [];
  const free = (x, z, r) => put.every((p) => Math.hypot(p[0] - x, p[1] - z) > p[2] + r + 0.1);
  for (let i = 0; i < 1400 && put.length < 118; i++) {
    const [x, z] = at(),
      r = 0.62 + R() * 0.12;
    if (Math.abs(x) > W / 2 - 2.4 || !free(x, z, r)) continue;
    put.push([x, z, r]);
    g.fillStyle = '#8a241c';
    blob(g, x + 0.05, z + 0.06, r * 1.04, R, 0.03);
    g.fillStyle = C.meat;
    blob(g, x, z, r, R, 0.03);
    g.fillStyle = C.fat;
    for (let k = 0; k < 7; k++) {
      const a = R() * 6.28,
        q = Math.sqrt(R()) * r * 0.72;
      g.beginPath();
      g.arc(x + Math.cos(a) * q, z + Math.sin(a) * q, 0.05 + R() * 0.05, 0, 7);
      g.fill();
    }
  }
  for (let i = 0; i < 260; i++) {
    const [x, z] = at(),
      k = i % 4;
    if (!free(x, z, k === 1 ? -0.1 : 0.12)) continue;
    g.save();
    g.translate(x, z);
    g.rotate(R() * 6.28);
    if (k === 0) {
      g.strokeStyle = C.olive;
      g.lineWidth = 0.1;
      g.beginPath();
      g.arc(0, 0, 0.17, 0, 7);
      g.stroke();
    } else if (k === 1) {
      g.fillStyle = C.leaf;
      g.beginPath();
      g.ellipse(0, 0, 0.5, 0.24, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#86ad5a';
      g.lineWidth = 0.05;
      g.beginPath();
      g.moveTo(-0.45, 0);
      g.lineTo(0.45, 0);
      g.stroke();
    } else if (k === 2) {
      g.strokeStyle = C.onion;
      g.lineWidth = 0.08;
      g.beginPath();
      g.arc(0, 0, 0.34, 0.3, 3.4);
      g.stroke();
    } else {
      g.fillStyle = C.shroom;
      g.beginPath();
      g.arc(0, 0, 0.27, Math.PI, 0);
      g.fill();
      g.fillRect(-0.08, -0.02, 0.16, 0.26);
    }
    g.restore();
  }
  // people have been cutting slices all day
  g.strokeStyle = 'rgba(120,60,20,.5)';
  g.lineWidth = 0.09;
  for (let i = 1; i < 26; i++) {
    const z = -L / 2 + (i * L) / 26;
    g.beginPath();
    g.moveTo(-W / 2 + 0.7, z);
    g.lineTo(W / 2 - 0.7, z);
    g.stroke();
  }
  const id = g.getImageData(0, 0, c.width, c.height),
    d = id.data;
  for (let k = 0; k < d.length; k += 4) {
    const n = 0.9 + R() * 0.14;
    d[k] *= n;
    d[k + 1] *= n;
    d[k + 2] *= n;
  }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** place: [x, z, yaw in degrees, width, length]. The ground there has to be level. */
export function carpet([x, z, yaw, W, L], ground) {
  const m = enhance(
    new THREE.MeshLambertMaterial({
      map: draw(W, L),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }),
    { key: 'carpet' },
  );
  const me = new THREE.Mesh(new THREE.PlaneGeometry(W, L, 1, 12).rotateX(-Math.PI / 2), m);
  me.position.set(x, ground.height(x, z) + 0.03, z);
  me.rotation.y = (yaw * Math.PI) / 180;
  me.receiveShadow = true;
  me.renderOrder = -1;
  return me;
}
