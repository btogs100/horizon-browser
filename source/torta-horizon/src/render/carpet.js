// The festival carpet: dyed sawdust sifted onto the ground through stencils. Original pattern, drawn in meters.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { rng } from '../core/math.js';

const C = {
  ground: '#8a2148',
  deep: '#6b1738',
  gold: '#f0ad35',
  teal: '#1b8079',
  red: '#cf3c28',
  pink: '#ea6a94',
  cream: '#f6ead0',
  leaf: '#7d9c35',
  crust: '#d9963a',
};
function dahlia(g, x, z, r, cols, turn = 0) {
  g.save();
  g.translate(x, z);
  g.rotate(turn);
  cols.forEach((c, k) => {
    const R = r * (1 - k * 0.27),
      n = 14 - k * 2;
    g.fillStyle = c;
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate(((i + (k % 2) * 0.5) / n) * Math.PI * 2);
      g.beginPath();
      g.ellipse(0, -R * 0.64, R * 0.19, R * 0.37, 0, 0, 7);
      g.fill();
      g.restore();
    }
  });
  g.fillStyle = C.gold;
  g.beginPath();
  g.arc(0, 0, r * 0.17, 0, 7);
  g.fill();
  g.restore();
}
/** The half-sun sandwich, both ways up, so that it reads from either end of the avenue. */
function sun(g, x, z, r) {
  for (const flip of [1, -1]) {
    g.save();
    g.translate(x, z);
    g.scale(1, flip);
    for (let i = 0; i < 11; i++) {
      g.save();
      g.rotate(-Math.PI / 2 + ((i + 0.5) / 11) * Math.PI);
      g.fillStyle = i % 2 ? C.red : C.gold;
      g.beginPath();
      g.moveTo(-0.13, -r * 1.12);
      g.lineTo(-0.3, -r * (i % 2 ? 1.34 : 1.56));
      g.lineTo(0.3, -r * (i % 2 ? 1.34 : 1.56));
      g.lineTo(0.13, -r * 1.12);
      g.fill();
      g.restore();
    }
    g.fillStyle = C.crust;
    g.beginPath();
    g.arc(0, 0, r, Math.PI, 0);
    g.fill();
    g.strokeStyle = '#8f5420';
    g.lineWidth = r * 0.07;
    g.lineCap = 'round';
    for (const k of [-0.42, 0, 0.42]) {
      g.beginPath();
      g.moveTo(k * r - r * 0.06, -r * (0.74 - Math.abs(k) * 0.4));
      g.lineTo(k * r + r * 0.06, -r * (0.46 - Math.abs(k) * 0.3));
      g.stroke();
    }
    g.restore();
  }
  g.fillStyle = C.leaf;
  g.fillRect(x - r * 1.08, z - 0.34, r * 2.16, 0.68);
  g.fillStyle = C.red;
  g.fillRect(x - r * 1.02, z - 0.12, r * 2.04, 0.24);
}
function fret(g, x0, z0, z1, side) {
  const step = 1.5,
    n = Math.round((z1 - z0) / step),
    d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const z = z0 + i * d;
    g.fillStyle = i % 2 ? C.cream : C.gold;
    for (let k = 0; k < 4; k++) g.fillRect(x0 + (side > 0 ? 0 : k * 0.24 - 0.96), z + (k * d) / 8, 0.96 - k * 0.24, d / 4.4);
  }
}
function draw(W, L) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 2048;
  const g = c.getContext('2d'),
    R = rng(12);
  g.scale(c.width / W, c.height / L);
  g.translate(W / 2, L / 2);
  g.fillStyle = C.teal;
  g.fillRect(-W / 2 + 0.2, -L / 2 + 0.2, W - 0.4, L - 0.4);
  fret(g, -W / 2 + 0.55, -L / 2 + 0.6, L / 2 - 0.6, 1);
  fret(g, W / 2 - 0.55, -L / 2 + 0.6, L / 2 - 0.6, -1);
  g.fillStyle = C.gold;
  g.fillRect(-W / 2 + 1.9, -L / 2 + 1.7, W - 3.8, L - 3.4);
  g.fillStyle = C.ground;
  g.fillRect(-W / 2 + 2.2, -L / 2 + 2, W - 4.4, L - 4);
  // a lattice of leaves between the medallions
  const cell = 15.2;
  for (let i = -2; i <= 2; i++) {
    const z = i * cell;
    g.fillStyle = C.deep;
    g.beginPath();
    g.moveTo(0, z - cell / 2);
    g.lineTo(W / 2 - 2.6, z);
    g.lineTo(0, z + cell / 2);
    g.lineTo(-W / 2 + 2.6, z);
    g.fill();
    for (const [sx, sz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      dahlia(g, sx * (W / 2 - 4.1), z + sz * (cell / 2 - 1.2), 1.55, [C.pink, C.cream, C.red], i);
      g.fillStyle = C.leaf;
      for (let k = 0; k < 5; k++) {
        const t = 0.16 + k * 0.15;
        g.save();
        g.translate(sx * (W / 2 - 3.4) * t, z + sz * (cell / 2) * (1 - t));
        g.rotate(Math.atan2(sz * cell, -sx * W) + (k % 2 ? 0.7 : -0.7));
        g.beginPath();
        g.ellipse(0.34, 0, 0.52, 0.17, 0, 0, 7);
        g.fill();
        g.restore();
      }
    }
    if (i % 2 === 0) sun(g, 0, z, 2.35);
    else dahlia(g, 0, z, 3.1, [C.gold, C.red, C.pink, C.cream], 0.2);
  }
  // sawdust is grainy, and people have walked here
  const id = g.getImageData(0, 0, c.width, c.height),
    d = id.data;
  for (let y = 0, k = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++, k += 4) {
      const n = 0.86 + R() * 0.2,
        edge = Math.min(
          x,
          c.width - 1 - x,
          (y * c.width * L) / (c.height * W),
          ((c.height - 1 - y) * c.width * L) / (c.height * W),
        ),
        a = Math.min(1, edge / 9 + (R() - 0.5) * 0.7);
      d[k] *= n;
      d[k + 1] *= n;
      d[k + 2] *= n;
      d[k + 3] = d[k + 3] * Math.max(0, a) * (R() < 0.035 ? 0.55 : 0.96);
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
