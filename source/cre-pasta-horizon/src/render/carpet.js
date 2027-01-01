// The tablecloth at the entrance of the festival: blue checks for the crepe side, red checks for the pasta side. Drawn in meters.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { rng } from '../core/math.js';

const HUE = {
  west: ['#ffffff', '#a9badd', '#2c51a6'],
  east: ['#ffffff', '#e9a9a3', '#c5352b'],
};
const CHECK = 1.25;

function draw(W, L) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 3072;
  const g = c.getContext('2d'),
    R = rng(12);
  g.scale(c.width / W, c.height / L);
  g.translate(W / 2, L / 2);
  // checks: white, tint, and full color where two stripes meet
  const nx = Math.round(W / 2 / CHECK),
    nz = Math.round(L / CHECK),
    cw = W / 2 / nx,
    ch = L / nz;
  for (const [s, hue] of [
    [-1, HUE.west],
    [1, HUE.east],
  ])
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        g.fillStyle = hue[(i % 2) + (j % 2)];
        g.fillRect(s > 0 ? i * cw : -(i + 1) * cw, -L / 2 + j * ch, cw + 0.02, ch + 0.02);
      }
  // threads
  g.globalAlpha = 0.06;
  g.fillStyle = '#20242a';
  for (let x = -W / 2; x < W / 2; x += 0.1) g.fillRect(x, -L / 2, 0.035, L);
  for (let z = -L / 2; z < L / 2; z += 0.1) g.fillRect(-W / 2, z, W, 0.035);
  g.globalAlpha = 1;
  // creases from being folded eleven months a year
  const fold = (x0, z0, x1, z1) => {
    const vert = x0 === x1;
    for (const [o, a] of [
      [-0.07, 'rgba(255,255,255,.35)'],
      [0.07, 'rgba(20,20,40,.16)'],
    ]) {
      g.strokeStyle = a;
      g.lineWidth = 0.12;
      g.beginPath();
      g.moveTo(x0 + (vert ? o : 0), z0 + (vert ? 0 : o));
      g.lineTo(x1 + (vert ? o : 0), z1 + (vert ? 0 : o));
      g.stroke();
    }
  };
  for (const x of [-W / 4, W / 4]) fold(x, -L / 2, x, L / 2);
  for (let k = 1; k < 8; k++) fold(-W / 2, -L / 2 + (k * L) / 8, W / 2, -L / 2 + (k * L) / 8);
  // what is left of last year: butter on one side, sauce on the other
  const spot = (x, z, r, col) => {
    g.fillStyle = col;
    g.beginPath();
    const n = 11,
      p = Array.from({ length: n }, () => 0.82 + R() * 0.36);
    for (let i = 0; i <= n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2,
        t = (i / 4) % 1,
        u = p[Math.floor(i / 4) % n],
        v = p[(Math.floor(i / 4) + 1) % n],
        q = r * (u + (v - u) * t * t * (3 - 2 * t));
      g.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q);
    }
    g.fill();
  };
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1,
      x = s * (1.2 + R() * (W / 2 - 2.4)),
      z = (R() - 0.5) * (L - 4);
    spot(x, z, 0.12 + R() * 0.42, s < 0 ? 'rgba(196,150,60,.28)' : 'rgba(150,34,18,.34)');
    for (let k = 0; k < 4; k++)
      spot(
        x + (R() - 0.5) * 1.8,
        z + (R() - 0.5) * 1.8,
        0.05 + R() * 0.08,
        s < 0 ? 'rgba(170,120,40,.35)' : 'rgba(150,34,18,.4)',
      );
  }
  // hem
  g.strokeStyle = '#fdfdfb';
  g.lineWidth = 0.7;
  g.strokeRect(-W / 2 + 0.35, -L / 2 + 0.35, W - 0.7, L - 0.7);
  g.setLineDash([0.34, 0.26]);
  g.strokeStyle = 'rgba(60,66,90,.55)';
  g.lineWidth = 0.06;
  g.strokeRect(-W / 2 + 0.58, -L / 2 + 0.58, W - 1.16, L - 1.16);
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
  me.position.set(x, ground.height(x, z) + 0.075, z);
  me.rotation.y = (yaw * Math.PI) / 180;
  me.receiveShadow = true;
  me.renderOrder = 5;
  return me;
}
