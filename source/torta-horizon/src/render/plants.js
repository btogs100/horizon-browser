// Plants: painted leaf atlas, procedural models in two detail levels, baked billboards for the distance, and a grass carpet.
import * as THREE from 'three';
import { U, enhance, depthMat, NOISE_GLSL } from './shared.js';
import { PLANT_IDS, PLANTS, CHUNK } from '../world/scatter.js';
import { rng, clamp, lerp, TAU } from '../core/math.js';

const CELL = 512,
  COLS = 4;
const cellUV = (c, u, v) => [
  ((c % COLS) + 0.012 + u * 0.976) / COLS,
  1 - (Math.floor(c / COLS) + 0.012 + (1 - v) * 0.976) / COLS,
];
const A = {
  palm: 0,
  broad: 1,
  pine: 2,
  mesq: 3,
  jaca: 4,
  fern: 5,
  banana: 6,
  bush: 7,
  dry: 8,
  green: 9,
  wand: 10,
  bark: 11,
  ring: 12,
  pale: 13,
  skin: 14,
  solid: 15,
};

function paintAtlas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = CELL * COLS;
  const g = cv.getContext('2d');
  const R = rng(77);
  const at = (c, fn) => {
    g.save();
    g.beginPath();
    g.rect((c % COLS) * CELL, Math.floor(c / COLS) * CELL, CELL, CELL);
    g.clip();
    g.translate((c % COLS) * CELL, Math.floor(c / COLS) * CELL);
    fn();
    g.restore();
  };
  const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  const leaf = (x, y, len, w, ang, c1, c2, vein) => {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    const gr = g.createLinearGradient(-w, 0, w, 0);
    gr.addColorStop(0, c1);
    gr.addColorStop(0.5, c2);
    gr.addColorStop(1, c1);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(w, -len * 0.25, w * 0.9, -len * 0.7, 0, -len);
    g.bezierCurveTo(-w * 0.9, -len * 0.7, -w, -len * 0.25, 0, 0);
    g.fill();
    if (vein) {
      g.strokeStyle = vein;
      g.lineWidth = Math.max(1, w * 0.12);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -len * 0.92);
      g.stroke();
    }
    g.restore();
  };
  at(A.palm, () => {
    g.strokeStyle = '#7d8a3c';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(256, 512);
    g.quadraticCurveTo(262, 250, 256, 14);
    g.stroke();
    for (let i = 0; i < 74; i++) {
      const t = i / 73,
        y = 490 - t * 470,
        L = 235 * Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.14) * Math.PI), 0.62) + 14;
      for (const s of [-1, 1])
        leaf(
          256,
          y,
          L * R.range(0.88, 1.05),
          8.5,
          s * (1.16 - t * 0.62) + R.range(-0.05, 0.05),
          hsl(78 + R() * 14, 38 + R() * 12, 22 + R() * 8),
          hsl(74 + R() * 14, 42, 28 + R() * 8),
        );
    }
  });
  const cluster = (c, n, len, w, hue, sat, li, twig, sp = 200) =>
    at(c, () => {
      g.lineCap = 'round';
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU + R() * 0.5,
          l = sp * R.range(0.6, 1.05);
        g.strokeStyle = twig;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(256, 256);
        g.quadraticCurveTo(
          256 + Math.cos(a + 0.3) * l * 0.5,
          256 + Math.sin(a + 0.3) * l * 0.5,
          256 + Math.cos(a) * l,
          256 + Math.sin(a) * l,
        );
        g.stroke();
      }
      for (let i = 0; i < n; i++) {
        const r = Math.sqrt(R()) * sp,
          a = R() * TAU,
          dk = i / n;
        leaf(
          256 + Math.cos(a) * r,
          256 + Math.sin(a) * r,
          len * R.range(0.7, 1.25),
          w * R.range(0.8, 1.2),
          a + Math.PI / 2 + R.range(-1.1, 1.1),
          hsl(hue[0] + R() * hue[1], sat, li * (0.5 + dk * 0.55)),
          hsl(hue[0] + R() * hue[1], sat + 6, li * (0.72 + dk * 0.62)),
          'rgba(230,240,180,.14)',
        );
      }
    });
  cluster(A.broad, 520, 38, 11, [70, 30], 30, 27, '#43351f', 215);
  cluster(A.bush, 420, 27, 8, [54, 26], 24, 33, '#5a4a30', 205);
  cluster(A.jaca, 620, 24, 8, [264, 26], 38, 56, '#5b4638', 212);
  at(A.pine, () => {
    const br = (x, y, a, L, d) => {
      g.strokeStyle = '#4d3a26';
      g.lineWidth = 3 + d * 2;
      g.beginPath();
      g.moveTo(x, y);
      const ex = x + Math.cos(a) * L,
        ey = y + Math.sin(a) * L;
      g.lineTo(ex, ey);
      g.stroke();
      const n = Math.floor(L / 3);
      for (let i = 0; i < n; i++) {
        const t = i / n,
          px = lerp(x, ex, t),
          py = lerp(y, ey, t);
        for (const s of [-1, 1]) {
          g.strokeStyle = hsl(84 + R() * 26, 24 + R() * 10, 15 + R() * 17);
          g.lineWidth = 4.2;
          const q = a + s * R.range(0.45, 1.0),
            l = R.range(30, 54) * (1 - t * 0.35);
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + Math.cos(q) * l, py + Math.sin(q) * l);
          g.stroke();
        }
      }
      if (d > 0)
        for (let k = 0; k < 10; k++)
          for (const s of [-1, 1])
            br(lerp(x, ex, (k + 0.5) / 11), lerp(y, ey, (k + 0.5) / 11), a + s * 0.8, L * 0.46 * (1 - k * 0.075), d - 1);
    };
    br(256, 508, -Math.PI / 2, 480, 1);
  });
  at(A.mesq, () => {
    for (let k = 0; k < 24; k++) {
      const a = R() * TAU,
        r = R() * 60;
      let x = 256 + Math.cos(a) * r,
        y = 256 + Math.sin(a) * r,
        d = a + R.range(-0.4, 0.4);
      for (let s = 0; s < 9; s++) {
        const nx = x + Math.cos(d) * 21,
          ny = y + Math.sin(d) * 21;
        g.strokeStyle = '#5c4a35';
        g.lineWidth = 3.4 - s * 0.3;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
        for (const sd of [-1, 1]) {
          const q = d + sd * R.range(0.7, 1.2);
          for (let i = 0; i < 9; i++) {
            const px = nx + Math.cos(q) * i * 5.4,
              py = ny + Math.sin(q) * i * 5.4;
            for (const e of [-1, 1])
              leaf(
                px,
                py,
                13,
                2.6,
                q + Math.PI / 2 + e * 1.1,
                hsl(70 + R() * 18, 30, 25 + R() * 10),
                hsl(68 + R() * 18, 34, 36 + R() * 12),
              );
          }
        }
        x = nx;
        y = ny;
        d += R.range(-0.35, 0.35);
      }
    }
  });
  at(A.fern, () => {
    g.strokeStyle = '#5b6b2a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(256, 512);
    g.lineTo(256, 10);
    g.stroke();
    for (let i = 0; i < 34; i++) {
      const t = i / 33,
        y = 480 - t * 465,
        L = 200 * Math.sin((t * 0.88 + 0.12) * Math.PI) ** 0.8 + 6;
      for (const s of [-1, 1])
        for (let k = 0; k < 11; k++) {
          const q = k / 11,
            px = 256 + s * L * q,
            py = y - L * q * 0.34;
          for (const e of [-1, 1])
            leaf(
              px,
              py,
              17 * (1 - q * 0.6) + 4,
              4.6,
              s * 1.2 + e * 1.15,
              hsl(88 + R() * 16, 42, 20 + R() * 8),
              hsl(86 + R() * 14, 46, 26 + R() * 8),
            );
        }
    }
  });
  at(A.banana, () => {
    const gr = g.createLinearGradient(90, 0, 422, 0);
    gr.addColorStop(0, '#3e6420');
    gr.addColorStop(0.5, '#6d8e33');
    gr.addColorStop(1, '#446a22');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(256, 512);
    g.bezierCurveTo(60, 430, 70, 130, 256, 6);
    g.bezierCurveTo(442, 130, 452, 430, 256, 512);
    g.fill();
    for (let i = 0; i < 46; i++) {
      const y = 480 - i * 10.2;
      for (const s of [-1, 1]) {
        g.strokeStyle = i % 2 ? 'rgba(30,60,10,.35)' : 'rgba(190,210,110,.25)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(256, y);
        g.quadraticCurveTo(256 + s * 90, y - 20, 256 + s * 190, y - 60);
        g.stroke();
      }
    }
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 13; i++) {
      const s = R() < 0.5 ? -1 : 1,
        y = R.range(90, 440);
      g.beginPath();
      g.moveTo(256 + s * 200, y - 66);
      g.lineTo(256 + s * R.range(40, 90), y - 14);
      g.lineTo(256 + s * 200, y - 56 + R() * 12);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#b9c46a';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(256, 512);
    g.lineTo(256, 20);
    g.stroke();
  });
  const tuft = (c, h, s, l, dry) =>
    at(c, () => {
      for (let i = 0; i < 120; i++) {
        const x = 256 + R.gauss() * 78,
          L = R.range(200, 490) * (1 - Math.abs(x - 256) / 460),
          b = R.range(-120, 120);
        g.strokeStyle = hsl(h + R() * 14, s + R() * 14, l * (0.6 + (i / 120) * 0.7));
        g.lineWidth = R.range(4, 9);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, 520);
        g.quadraticCurveTo(x + b * 0.2, 512 - L * 0.6, x + b, 512 - L);
        g.stroke();
        if (dry && R() < 0.34) {
          g.strokeStyle = hsl(40, 44, 62);
          g.lineWidth = 10;
          g.beginPath();
          g.moveTo(x + b, 512 - L);
          g.lineTo(x + b * 1.12, 512 - L - 34);
          g.stroke();
        }
      }
    });
  tuft(A.dry, 40, 34, 47, true);
  tuft(A.green, 58, 30, 31, false);
  at(A.wand, () => {
    g.strokeStyle = '#6b6a4a';
    g.lineWidth = 22;
    g.beginPath();
    g.moveTo(256, 512);
    g.lineTo(256, 70);
    g.stroke();
    for (let i = 0; i < 90; i++) {
      const y = 505 - i * 4.8;
      leaf(256, y, 34, 9, (i % 2 ? 1 : -1) * R.range(0.7, 1.4), hsl(82, 34, 26), hsl(78, 38, 38));
    }
    for (let i = 0; i < 30; i++) leaf(256, 90 - i * 1.6, 42, 9, R.range(-0.9, 0.9), '#a5281c', '#e8502c');
  });
  const bark = (c, base, d1, d2, fn) =>
    at(c, () => {
      g.fillStyle = base;
      g.fillRect(0, 0, CELL, CELL);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = R() < 0.5 ? d1 : d2;
        g.globalAlpha = R.range(0.15, 0.5);
        fn(R);
      }
      g.globalAlpha = 1;
    });
  bark(A.bark, '#5d4a36', '#33261a', '#8a7358', (R2) => g.fillRect(R2() * CELL, R2() * CELL, R2.range(3, 9), R2.range(30, 120)));
  bark(A.ring, '#8f7d62', '#54452f', '#b7a585', (R2) =>
    g.fillRect(R2() * CELL, Math.floor(R2() * 26) * 20, R2.range(40, 160), R2.range(3, 8)),
  );
  bark(A.pale, '#8e8574', '#5b5446', '#b8af9b', (R2) => {
    g.beginPath();
    g.ellipse(R2() * CELL, R2() * CELL, R2.range(4, 26), R2.range(3, 12), 0, 0, 7);
    g.fill();
  });
  at(A.skin, () => {
    for (let i = 0; i < 16; i++) {
      const gr = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
      gr.addColorStop(0, '#3a4d2a');
      gr.addColorStop(0.5, '#93a868');
      gr.addColorStop(1, '#3a4d2a');
      g.fillStyle = gr;
      g.fillRect(i * 32, 0, 32, CELL);
      for (let y = 0; y < 32; y++) {
        g.strokeStyle = '#e9dfc0';
        g.lineWidth = 1.6;
        for (let k = 0; k < 5; k++) {
          const a = R() * TAU;
          g.beginPath();
          g.moveTo(i * 32 + 16, y * 16 + 8);
          g.lineTo(i * 32 + 16 + Math.cos(a) * 9, y * 16 + 8 + Math.sin(a) * 9);
          g.stroke();
        }
      }
    }
  });
  at(A.solid, () => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, CELL, CELL);
  });
  const t = new THREE.CanvasTexture(cv);
  t.premultiplyAlpha = true;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

class G {
  // tiny mesh collector: position, normal, uv, color + wind weight
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  v(p, n, uv, c, w) {
    this.p.push(...p);
    this.n.push(...n);
    this.u.push(...uv);
    this.c.push(c[0], c[1], c[2], w);
    return this.p.length / 3 - 1;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4));
    g.setIndex(this.i);
    return g;
  }
  card(c, up, right, cell, w, h, col = [1, 1, 1], wind = 0.5, ctr = null, piv = 0.5, nrm = null) {
    const q = [
      [-0.5, 0],
      [0.5, 0],
      [0.5, 1],
      [-0.5, 1],
    ].map(([a, b]) => {
      const p = [0, 1, 2].map((k) => c[k] + right[k] * a * w + up[k] * (b - piv) * h);
      let n = nrm;
      if (ctr) {
        const d = [p[0] - ctr[0], (p[1] - ctr[1]) * 1.1 + 0.4, p[2] - ctr[2]],
          l = Math.hypot(...d) || 1;
        n = d.map((x) => x / l);
      }
      return this.v(p, n || [0, 1, 0], cellUV(cell, a + 0.5, b), col, wind * (b + 0.3));
    });
    this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  tube(path, rad, seg, cell, col, vs = 1, us = 1, wind = 0, rib = 0) {
    const rows = [];
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)];
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(...t) || 1;
      t = t.map((x) => x / l);
      let s = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [t[2], 0, -t[0]];
      const d = s[0] * t[0] + s[1] * t[1] + s[2] * t[2];
      s = s.map((x, k) => x - t[k] * d);
      const sl = Math.hypot(...s);
      s = s.map((x) => x / sl);
      const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
      const r = Array.isArray(rad) ? rad[i] : rad;
      const row = [];
      for (let j = 0; j <= seg; j++) {
        const q = (j / seg) * TAU,
          rr = r * (rib && j % 2 ? 1 - rib : 1);
        const n = [0, 1, 2].map((k) => s[k] * Math.cos(q) + u[k] * Math.sin(q));
        row.push(
          this.v(
            [0, 1, 2].map((k) => path[i][k] + n[k] * rr),
            n,
            cellUV(cell, ((j / seg) * us) % 1.0001, ((i / (path.length - 1)) * vs) % 1.0001),
            col,
            wind * (i / path.length),
          ),
        );
      }
      rows.push(row);
    }
    for (let i = 0; i < rows.length - 1; i++)
      for (let j = 0; j < seg; j++)
        this.i.push(rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j], rows[i][j + 1], rows[i + 1][j + 1]);
    if (rad.length && rad[rad.length - 1] > 0.02) {
      const e = path[path.length - 1],
        c = this.v(e, [0, 1, 0], cellUV(cell, 0.5, 0.5), col, wind);
      const r = rows[rows.length - 1];
      for (let j = 0; j < seg; j++) this.i.push(c, r[j], r[j + 1]);
    }
  }
  /** Curved leaf: a strip that rises, arcs over and droops, folded along its spine. */
  frond(o, yaw, len, w, rise, droop, cell, col, segs, wind = 0.6, fold = 0.25) {
    const dx = Math.cos(yaw),
      dz = Math.sin(yaw),
      rx = -dz,
      rz = dx;
    let x = 0,
      y = 0,
      a = rise;
    const st = len / segs;
    const rows = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const c = [o[0] + dx * x, o[1] + y, o[2] + dz * x];
      const nn = [-dx * Math.sin(a), Math.cos(a), -dz * Math.sin(a)];
      const f = w * fold * (1 - t * 0.5);
      rows.push([
        this.v(
          [c[0] + (rx * w) / 2 + nn[0] * -f, c[1] - f * nn[1], c[2] + (rz * w) / 2 + nn[2] * -f],
          [nn[0] + rx * 0.35, nn[1], nn[2] + rz * 0.35],
          cellUV(cell, 0, t),
          col,
          wind * t,
        ),
        this.v(c, nn, cellUV(cell, 0.5, t), col, wind * t),
        this.v(
          [c[0] - (rx * w) / 2 + nn[0] * -f, c[1] - f * nn[1], c[2] - (rz * w) / 2 + nn[2] * -f],
          [nn[0] - rx * 0.35, nn[1], nn[2] - rz * 0.35],
          cellUV(cell, 1, t),
          col,
          wind * t,
        ),
      ]);
      x += Math.cos(a) * st;
      y += Math.sin(a) * st;
      a -= droop / segs;
    }
    for (let i = 0; i < segs; i++)
      for (let k = 0; k < 2; k++) {
        const p = rows[i],
          q = rows[i + 1];
        this.i.push(p[k], p[k + 1], q[k], q[k], p[k + 1], q[k + 1]);
      }
  }
}
const rgb = (r, g, b) => [r, g, b];
function crown(m, R, n, c, rad, cell, size, col, squash = 0.72) {
  for (let i = 0; i < n; i++) {
    const u = R() * 2 - 1,
      a = R() * TAU,
      k = Math.cbrt(R.range(0.45, 1)),
      s = Math.sqrt(1 - u * u);
    const p = [c[0] + Math.cos(a) * s * rad * k, c[1] + u * rad * squash * k, c[2] + Math.sin(a) * s * rad * k];
    const y = R() * TAU,
      t = R.range(-0.5, 0.5);
    const right = [Math.cos(y), 0, Math.sin(y)],
      up = [-Math.sin(y) * Math.sin(t), Math.cos(t), Math.cos(y) * Math.sin(t)];
    const sh = lerp(0.62, 1.08, clamp(((p[1] - c[1]) / (rad * squash)) * 0.5 + 0.5, 0, 1));
    const sz = size * R.range(0.82, 1.2);
    m.card(
      p,
      up,
      right,
      cell,
      sz,
      sz,
      col.map((x) => x * sh),
      0.55,
      c,
    );
  }
}

const MAKE = {
  palm(m, R, hi) {
    const H = 8.2,
      P = [];
    for (let i = 0; i <= (hi ? 7 : 3); i++) {
      const t = i / (hi ? 7 : 3);
      P.push([Math.pow(t, 1.8) * 1.5, t * H, 0]);
    }
    m.tube(
      P,
      P.map((_, i) => lerp(0.24, 0.13, i / (P.length - 1))),
      hi ? 8 : 5,
      A.ring,
      rgb(0.92, 0.88, 0.8),
      1,
      1,
    );
    const top = [1.5, H, 0];
    const n = hi ? 19 : 11;
    for (let i = 0; i < n; i++) {
      const k = i % 3;
      m.frond(
        top,
        i * 2.4 + R() * 0.4,
        R.range(3.3, 4.3) * (k === 2 ? 0.9 : 1),
        hi ? 1.35 : 1.7,
        [0.95, 0.45, 0.05][k] + R.range(-0.12, 0.12),
        R.range(1.25, 1.8),
        A.palm,
        [1, 1, 1].map((x) => x * [1.06, 0.95, 0.78][k]),
        hi ? 5 : 3,
        0.8,
        0.22,
      );
    }
    if (hi)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        m.tube(
          [
            [1.5 + Math.cos(a) * 0.24, H - 0.38, Math.sin(a) * 0.24],
            [1.5 + Math.cos(a) * 0.26, H - 0.1, Math.sin(a) * 0.26],
          ],
          [0.12, 0.13],
          5,
          A.solid,
          rgb(0.35, 0.42, 0.14),
        );
      }
  },
  ceiba(m, R, hi) {
    const H = 7.5;
    m.tube(
      [
        [0, -0.4, 0],
        [0.05, 0.9, 0],
        [0.12, 3, 0.05],
        [0.1, 5.4, 0.1],
        [0.0, H, 0],
      ],
      [0.75, 0.42, 0.32, 0.27, 0.12],
      hi ? 9 : 5,
      A.pale,
      rgb(0.86, 0.84, 0.76),
      1,
      1,
    );
    if (hi)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + 0.3,
          l = R.range(2, 3);
        m.tube(
          [
            [0.1, 3.8 + i * 0.4, 0.05],
            [Math.cos(a) * l * 0.6, 5.4 + i * 0.2, Math.sin(a) * l * 0.6],
            [Math.cos(a) * l * 1.15, 6.4 + i * 0.25, Math.sin(a) * l * 1.15],
          ],
          [0.17, 0.11, 0.04],
          5,
          A.pale,
          rgb(0.8, 0.78, 0.7),
        );
      }
    crown(m, R, hi ? 46 : 17, [0, 7.4, 0], 3.7, A.broad, hi ? 2.7 : 4.2, rgb(1, 1, 1), 0.74);
    if (hi) crown(m, R, 12, [1.4, 6.0, 1.2], 1.9, A.broad, 2.2, rgb(0.9, 0.95, 0.9), 0.6);
  },
  banana(m, R, hi) {
    m.tube(
      [
        [0, -0.2, 0],
        [0.02, 1.4, 0],
        [0.05, 2.3, 0],
      ],
      [0.17, 0.13, 0.08],
      hi ? 7 : 4,
      A.solid,
      rgb(0.42, 0.46, 0.2),
      1,
      1,
    );
    const n = hi ? 10 : 6;
    for (let i = 0; i < n; i++)
      m.frond(
        [0.03, 1.9 + (i % 3) * 0.2, 0],
        i * 2.4 + R(),
        R.range(1.9, 2.7),
        0.85,
        R.range(0.6, 1.25),
        R.range(1.2, 2.0),
        A.banana,
        rgb(R.range(0.85, 1.05), 1, 0.9),
        hi ? 5 : 2,
        0.9,
        0.14,
      );
  },
  fern(m, R, hi) {
    const n = hi ? 10 : 5;
    for (let i = 0; i < n; i++)
      m.frond(
        [0, 0.05, 0],
        i * 2.4 + R() * 0.5,
        R.range(0.9, 1.4),
        hi ? 0.52 : 0.8,
        R.range(0.7, 1.15),
        R.range(1.2, 1.9),
        A.fern,
        rgb(1, 1, 1),
        hi ? 4 : 2,
        0.6,
        0.1,
      );
  },
  pine(m, R, hi) {
    const H = 10.5;
    m.tube(
      [
        [0, -0.4, 0],
        [0.04, H * 0.5, 0.03],
        [0, H, 0],
      ],
      [0.32, 0.18, 0.03],
      hi ? 7 : 4,
      A.bark,
      rgb(1, 0.92, 0.84),
      1,
      1,
    );
    const L = hi ? 13 : 7;
    for (let k = 0; k < L; k++) {
      const t = k / (L - 1),
        y = lerp(1.7, H - 0.7, t),
        l = lerp(3.1, 0.75, Math.pow(t, 0.85)),
        n = hi ? 7 : 5;
      for (let i = 0; i < n; i++)
        m.frond(
          [0, y, 0],
          (i / n) * TAU + k * 0.9 + R() * 0.3,
          l * R.range(0.85, 1.15),
          l * (hi ? 1.0 : 1.25),
          0.12 + t * 0.45,
          0.75,
          A.pine,
          [1, 1, 1].map((x) => x * lerp(0.74, 1.12, t)),
          hi ? 2 : 1,
          0.35,
          0.1,
        );
    }
    m.card([0, H - 0.6, 0], [0, 1, 0], [1, 0, 0], A.pine, 1.2, 1.9, rgb(1.1, 1.1, 1.1), 0.4, [0, H - 2, 0], 0.3);
    m.card([0, H - 0.6, 0], [0, 1, 0], [0, 0, 1], A.pine, 1.2, 1.9, rgb(1.1, 1.1, 1.1), 0.4, [0, H - 2, 0], 0.3);
  },
  mesquite(m, R, hi) {
    const st = hi ? 4 : 2;
    for (let i = 0; i < st; i++) {
      const a = i * 1.7 + 0.4;
      m.tube(
        [
          [0, -0.2, 0],
          [Math.cos(a) * 0.35, 1.0, Math.sin(a) * 0.35],
          [Math.cos(a) * 1.0, 1.9, Math.sin(a) * 1.0],
          [Math.cos(a + 0.3) * 1.9, 3.0, Math.sin(a + 0.3) * 1.9],
        ],
        [0.2, 0.15, 0.1, 0.04],
        hi ? 6 : 4,
        A.bark,
        rgb(0.9, 0.85, 0.8),
        1,
        1,
      );
    }
    crown(m, R, hi ? 32 : 12, [0, 3.2, 0], 2.9, A.mesq, hi ? 2.3 : 3.6, rgb(1, 1, 1), 0.36);
  },
  jacaranda(m, R, hi) {
    m.tube(
      [
        [0, -0.2, 0],
        [0.08, 1.5, 0],
        [-0.05, 3.0, 0.1],
        [0.1, 4.6, 0],
      ],
      [0.26, 0.19, 0.14, 0.05],
      hi ? 7 : 4,
      A.bark,
      rgb(0.95, 0.92, 0.9),
    );
    if (hi)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        m.tube(
          [
            [0, 2.4 + i * 0.2, 0],
            [Math.cos(a) * 1.1, 3.6, Math.sin(a) * 1.1],
            [Math.cos(a) * 2.0, 4.6, Math.sin(a) * 2.0],
          ],
          [0.11, 0.07, 0.03],
          5,
          A.bark,
          rgb(0.9, 0.88, 0.85),
        );
      }
    crown(m, R, hi ? 40 : 15, [0, 4.9, 0], 2.8, A.jaca, hi ? 2.0 : 3.1, rgb(1, 1, 1), 0.66);
  },
  bush(m, R, hi) {
    crown(m, R, hi ? 9 : 4, [0, 0.55, 0], 0.62, A.bush, hi ? 1.1 : 1.5, rgb(1, 1, 1), 0.6);
  },
  cardon(m, R, hi) {
    const c = rgb(1, 1, 1),
      s = hi ? 14 : 7;
    const col = (P, r) => m.tube(P, r, s, A.skin, c, 1, 1, 0, 0.12);
    col(
      [
        [0, -0.2, 0],
        [0, 2.4, 0],
        [0, 4.8, 0],
        [0, 5.6, 0],
        [0, 5.85, 0],
      ],
      [0.3, 0.34, 0.32, 0.24, 0.06],
    );
    for (const [a, y, h, r] of [
      [0.3, 1.7, 2.8, 0.75],
      [2.5, 2.2, 2.3, 0.7],
      [4.3, 1.3, 3.1, 0.85],
      ...(hi ? [[5.4, 2.7, 1.5, 0.6]] : []),
    ]) {
      const x = Math.cos(a),
        z = Math.sin(a);
      col(
        [
          [x * 0.2, y, z * 0.2],
          [x * r * 0.75, y + 0.1, z * r * 0.75],
          [x * r, y + 0.55, z * r],
          [x * r, y + h * 0.7, z * r],
          [x * r, y + h - 0.1, z * r],
          [x * r, y + h, z * r],
        ],
        [0.17, 0.2, 0.22, 0.22, 0.15, 0.04],
      );
    }
  },
  candelabro(m, R, hi) {
    const n = hi ? 15 : 8;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 0.25 + Math.sqrt(i / n) * 0.95,
        h = R.range(2.2, 3.7) * (1.1 - r * 0.25),
        x = Math.cos(a),
        z = Math.sin(a);
      m.tube(
        [
          [x * r * 0.35, -0.1, z * r * 0.35],
          [x * r * 0.9, 0.5, z * r * 0.9],
          [x * r, h * 0.6, z * r],
          [x * r * 1.02, h - 0.12, z * r * 1.02],
          [x * r * 1.02, h, z * r * 1.02],
        ],
        [0.1, 0.12, 0.13, 0.09, 0.02],
        hi ? 9 : 5,
        A.skin,
        rgb(0.86, 0.95, 0.9),
        1,
        1,
        0,
        0.12,
      );
    }
  },
  nopal(m, R, hi) {
    const pad = (c, yaw, tilt, w, h, d) => {
      const N = hi ? 9 : 6,
        rx = Math.cos(yaw),
        rz = Math.sin(yaw),
        ux = -rz * Math.sin(tilt),
        uy = Math.cos(tilt),
        uz = rx * Math.sin(tilt);
      const nx = -rz * Math.cos(tilt),
        ny = -Math.sin(tilt),
        nz = rx * Math.cos(tilt);
      const pt = (a, b, t) => [c[0] + rx * a + ux * b + nx * t, c[1] + uy * b + ny * t, c[2] + rz * a + uz * b + nz * t];
      const col = rgb(R.range(0.85, 1.05), 1, R.range(0.8, 0.95));
      const f = m.v(pt(0, h / 2, 0.055), [nx, ny, nz], cellUV(A.skin, 0.5, 0.5), col, 0),
        b = m.v(pt(0, h / 2, -0.055), [-nx, -ny, -nz], cellUV(A.skin, 0.5, 0.5), col, 0);
      const ring = [];
      for (let i = 0; i < N; i++) {
        const q = (i / N) * TAU,
          a = ((Math.cos(q) * w) / 2) * (1 - 0.2 * Math.sin(q - 1.57) * -1 * 0.4),
          e = h / 2 + (Math.sin(q) * h) / 2;
        ring.push([
          m.v(
            pt(a, e, 0.012),
            [nx * 0.6 + rx * Math.cos(q) * 0.7, ny * 0.6 + uy * Math.sin(q) * 0.7, nz * 0.6 + rz * Math.cos(q) * 0.7],
            cellUV(A.skin, 0.5 + Math.cos(q) * 0.4, 0.5 + Math.sin(q) * 0.4),
            col.map((x) => x * 0.92),
            0,
          ),
          m.v(
            pt(a, e, -0.012),
            [-nx * 0.6 + rx * Math.cos(q) * 0.7, -ny * 0.6 + uy * Math.sin(q) * 0.7, -nz * 0.6 + rz * Math.cos(q) * 0.7],
            cellUV(A.skin, 0.5 + Math.cos(q) * 0.4, 0.5 + Math.sin(q) * 0.4),
            col.map((x) => x * 0.92),
            0,
          ),
        ]);
      }
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        m.i.push(f, ring[i][0], ring[j][0], b, ring[j][1], ring[i][1]);
      }
      const top = pt(0, h * 0.94, 0);
      if (d > 0) {
        const k = hi ? R.int(2, 3) : 2;
        for (let i = 0; i < k; i++) {
          const a = lerp(-0.42, 0.42, k > 1 ? i / (k - 1) : 0.5) * w;
          pad(
            pt(a, h * 0.86, 0),
            yaw + R.range(-0.8, 0.8),
            tilt * 0.5 + R.range(-0.35, 0.35),
            w * R.range(0.78, 0.95),
            h * R.range(0.78, 0.95),
            d - 1,
          );
        }
      } else if (hi && R() < 0.6)
        m.tube(
          [
            [top[0], top[1] - 0.02, top[2]],
            [top[0], top[1] + 0.09, top[2]],
          ],
          [0.035, 0.03],
          5,
          A.solid,
          rgb(0.62, 0.1, 0.16),
        );
    };
    for (let i = 0; i < (hi ? 4 : 3); i++)
      pad([Math.cos(i * 1.7) * 0.18, -0.06, Math.sin(i * 1.7) * 0.18], i * 1.3, R.range(-0.3, 0.3), 0.42, 0.56, 2);
  },
  agave(m, R, hi) {
    const n = hi ? 24 : 11;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = i * 2.39996,
        L = lerp(1.0, 0.72, t) * R.range(0.92, 1.08),
        el = lerp(0.24, 1.32, t);
      const dx = Math.cos(a),
        dz = Math.sin(a),
        rx = -dz,
        rz = dx;
      const pt = (s, w, u) => [
        dx * Math.cos(el) * s * L + rx * w - dx * Math.sin(el) * u,
        0.05 + Math.sin(el) * s * L + Math.cos(el) * u + 0.06 * Math.sin(s * 3),
        dz * Math.cos(el) * s * L + rz * w - dz * Math.sin(el) * u,
      ];
      const c1 = rgb(0.3, 0.42, 0.38),
        c2 = rgb(0.46, 0.58, 0.5);
      const nn = [-dx * Math.sin(el), Math.cos(el), -dz * Math.sin(el)];
      const uv = cellUV(A.solid, 0.5, 0.5);
      const w = 0.085;
      const q = [
        m.v(pt(0.05, w * 0.7, 0.02), [nn[0] + rx * 0.6, nn[1], nn[2] + rz * 0.6], uv, c1, 0),
        m.v(pt(0.05, 0, -0.03), nn, uv, c1, 0),
        m.v(pt(0.05, -w * 0.7, 0.02), [nn[0] - rx * 0.6, nn[1], nn[2] - rz * 0.6], uv, c1, 0),
        m.v(pt(0.5, w, 0.03), [nn[0] + rx * 0.6, nn[1], nn[2] + rz * 0.6], uv, c2, 0),
        m.v(pt(0.5, 0, -0.012), nn, uv, c2, 0),
        m.v(pt(0.5, -w, 0.03), [nn[0] - rx * 0.6, nn[1], nn[2] - rz * 0.6], uv, c2, 0),
        m.v(pt(1, 0, 0), nn, uv, rgb(0.16, 0.12, 0.1), 0),
      ];
      m.i.push(q[0], q[1], q[3], q[3], q[1], q[4], q[1], q[2], q[4], q[4], q[2], q[5], q[3], q[4], q[6], q[4], q[5], q[6]);
    }
  },
  ocotillo(m, R, hi) {
    const n = hi ? 11 : 6;
    for (let i = 0; i < n; i++)
      m.frond(
        [0, 0, 0],
        i * 2.4,
        R.range(3, 4.2),
        hi ? 0.34 : 0.44,
        R.range(1.05, 1.4),
        R.range(0.1, 0.4),
        A.wand,
        rgb(1, 1, 1),
        3,
        0.5,
        0,
      );
  },
  rock(m, R, hi) {
    const g = new THREE.IcosahedronGeometry(0.62, hi ? 3 : 1),
      p = g.attributes.position;
    const K = [R() * 9, R() * 9, R() * 9];
    const f = (x, y, z) =>
      0.72 +
      0.26 * Math.sin(x * 2.3 + K[0]) * Math.sin(y * 2.9 + K[1]) +
      0.17 * Math.sin(z * 3.7 + K[2] + x * 2) +
      0.07 * Math.sin(x * 9 + y * 7) * Math.sin(z * 8 + K[0]);
    const pos = [];
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const s = f(x * 1.6, y * 1.6, z * 1.6);
      pos.push([x * s * 1.25, Math.max(-0.2, y * s * 0.85) + 0.18, z * s]);
    }
    const uv = cellUV(A.solid, 0.5, 0.5);
    for (let i = 0; i < p.count; i += 3) {
      const [a, b, c] = [pos[i], pos[i + 1], pos[i + 2]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1;
      n = n.map((q) => q / l);
      for (const q of [a, b, c]) {
        const d = [q[0], q[1] - 0.15, q[2]],
          dl = Math.hypot(...d) || 1;
        const t = 0.45;
        m.i.push(
          m.v(
            q,
            [0, 1, 2].map((k) => n[k] * (1 - t) + (d[k] / dl) * t),
            uv,
            rgb(0.9, 0.9, 0.9).map((x) => x * lerp(0.62, 1, clamp(q[1] * 1.6, 0, 1))),
            0,
          ),
        );
      }
    }
  },
};

const V_INST = /* glsl */ `attribute vec4 iPos; attribute vec4 iMeta; attribute vec4 aCol; varying vec4 vC; varying float vFade; varying vec2 vPuv; varying float vRock; uniform float uTime; uniform vec4 uWind; uniform vec3 uCam; uniform vec2 uLod; uniform vec4 uPlayer;`;
const V_XF = /* glsl */ `{ float a = iMeta.y * 6.2831853; float c = cos(a), s = sin(a); vec3 p = transformed * iPos.w; p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); vec3 wp = p + iPos.xyz; float g = sin(uTime * 1.7 + iPos.x * .13 + iPos.z * .11) * .5 + sin(uTime * 3.9 + iPos.z * .3 + p.y) * .22; float w = aCol.w * uWind.z * iPos.w; wp.xz += uWind.xy * w * (.35 + g) * .9; wp.y -= w * abs(g) * .12; wp += vec3(sin(uTime * 7.0 + wp.x * 3.0), sin(uTime * 6.0 + wp.z * 3.0), cos(uTime * 6.5 + wp.y * 3.0)) * aCol.w * .018 * (.4 + uWind.z); vec2 dp = wp.xz - uPlayer.xz; float dl = length(dp); if (iPos.w * uLod.y < 0.0 && dl < 2.6) wp.xz += dp / max(dl, .1) * (2.6 - dl) * .5 * step(abs(uPlayer.y - wp.y), 3.0); transformed = wp; float d = distance(iPos.xz, uCam.xz); vFade = 1.0 - smoothstep(uLod.x * .93, uLod.x, d); vC = vec4(aCol.rgb * mix(vec3(.92, .98, .84), vec3(1.42, 1.24, 1.04), iMeta.z), 1.0); vPuv = uv; vRock = iMeta.w; }`;
const V_NRM = `{ float a = iMeta.y * 6.2831853; float c = cos(a), s = sin(a); objectNormal = vec3(objectNormal.x * c - objectNormal.z * s, objectNormal.y, objectNormal.x * s + objectNormal.z * c); }`;

export class Plants {
  constructor(scene, renderer, q) {
    this.q = q;
    this.scene = scene;
    this.half = 4096;
    this.atlas = paintAtlas();
    this.chunks = new Map();
    this.sp = PLANT_IDS.map((id, k) => {
      const mk = (hi) => {
        const m = new G();
        MAKE[id](m, rng(100 + k * 7), hi);
        return m.geo();
      };
      const L0 = mk(true),
        L1 = mk(false);
      L0.computeBoundingBox();
      const b = L0.boundingBox;
      const w = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.04,
        h = b.max.y * 1.02;
      return { id, k, L0, L1, w, h, y0: Math.min(0, b.min.y) };
    });
    const f = (fade) => ({
      fPars: `uniform sampler2D uAtlas, uNoise; varying vec4 vC; varying float vFade; varying vec2 vPuv; varying float vRock; ${NOISE_GLSL}`,
      fMap: `vec4 tx = texture2D(uAtlas, vPuv); if (tx.a < ${fade ? '.42' : '.3'}) discard; vec3 lc = tx.rgb / max(tx.a, .01); lc *= lc; diffuseColor.rgb = lc * vC.rgb; float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vFade < ig) discard; if (vRock > .5) { float n1 = texture2D(uNoise, vWPos.xz * .11 + vWPos.y * .17).r, n2 = texture2D(uNoise, vWPos.xy * .6 + vWPos.z * .4).b; vec3 rc = mix(vec3(.20, .185, .165), vec3(.50, .46, .41), n1); if (vRock > 1.5) rc = mix(vec3(.34, .165, .10), vec3(.70, .42, .27), n1); diffuseColor.rgb = rc * (.7 + n2 * .55) * vC.rgb; } diffuseColor.rgb *= mix(1.0, .72, uWet);`,
      fNormal: 'if (!gl_FrontFacing) normal = -normal; ',
    });
    this.uni = (x, y = 1) => ({ uAtlas: { value: this.atlas }, uLod: { value: new THREE.Vector2(x, y) } });
    const near = q.plantNear;
    const mat = (lod) => {
      const u = this.uni(lod, 1);
      const m = enhance(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
        uniforms: u,
        vPars: V_INST,
        vNormal: V_NRM,
        vTransform: V_XF,
        ...f(true),
        fLight: '',
        key: 'plant',
      });
      m.userData.u = u;
      return m;
    };
    this.m0 = mat(near * 0.45);
    this.m1 = mat(near);
    this.dm = depthMat({ vPars: V_INST, vTransform: V_XF, uniforms: this.uni(near, 1) });
    this.dm.onBeforeCompile = ((old) => (s, r) => {
      old(s, r);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uAtlas; varying vec2 vPuv;')
        .replace('#include <map_fragment>', 'if (texture2D(uAtlas, vPuv).a < .42) discard;');
    })(this.dm.onBeforeCompile);
    this.pool = this.sp.map((s) =>
      [s.L0, s.L1].map((g, l) => {
        const cap = l ? 900 : 260;
        const ig = new THREE.InstancedBufferGeometry();
        for (const k of ['position', 'normal', 'uv', 'aCol']) ig.setAttribute(k, g.attributes[k]);
        ig.setIndex(g.index);
        const ip = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage),
          im = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
        ig.setAttribute('iPos', ip);
        ig.setAttribute('iMeta', im);
        ig.instanceCount = 0;
        const me = new THREE.Mesh(ig, l ? this.m1 : this.m0);
        me.frustumCulled = false;
        me.castShadow = true;
        me.receiveShadow = true;
        me.customDepthMaterial = this.dm;
        me.renderOrder = 12;
        scene.add(me);
        return { me, ip, im, cap, n: 0 };
      }),
    );
    this._bake(renderer, q.impostor);
    this.nearC = null;
    this.lx = 1e9;
    this.lz = 1e9;
  }
  _bake(renderer, S) {
    // photograph every plant from four sides into a color and a normal atlas
    const C = 8,
      rows = Math.ceil((this.sp.length * 4) / C);
    const mk = () =>
      new THREE.WebGLRenderTarget(C * S, rows * S, {
        type: THREE.UnsignedByteType,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
        anisotropy: 4,
      });
    const A0 = mk(),
      N0 = mk();
    const mat = (nrm) =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { t: { value: this.atlas }, uR: { value: 0 } },
        vertexShader:
          'attribute vec4 aCol; varying vec2 u; varying vec3 n; varying vec3 c; varying vec3 p; void main() { u = uv; n = normalize(mat3(modelViewMatrix) * normal); c = aCol.rgb; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D t; uniform float uR; varying vec2 u; varying vec3 n; varying vec3 c; varying vec3 p; void main() { vec4 x = texture2D(t, u); if (x.a < .35) discard; vec3 l = x.rgb / x.a; l *= l; if (uR > .5) l = vec3(.36, .33, .29) * (.8 + .3 * sin(p.x * 9.0) * sin(p.y * 7.0 + p.z * 5.0)); vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; ${nrm ? 'gl_FragColor = vec4(m * .5 + .5, 1.0);' : 'gl_FragColor = vec4(sqrt(l * c), 1.0);'} }`,
      });
    const mc = mat(false),
      mn = mat(true);
    const sc = new THREE.Scene(),
      me = new THREE.Mesh(this.sp[0].L0, mc);
    sc.add(me);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, 0, 0.1, 100);
    const old = renderer.getRenderTarget(),
      oc = renderer.autoClear,
      cc = new THREE.Color();
    renderer.getClearColor(cc);
    const ca = renderer.getClearAlpha();
    renderer.autoClear = false;
    for (const [rt, m, c] of [
      [A0, mc, 0x38451f],
      [N0, mn, 0x8080ff],
    ]) {
      renderer.setRenderTarget(rt);
      rt.scissorTest = false;
      rt.viewport.set(0, 0, C * S, rows * S);
      renderer.setClearColor(c, 0);
      renderer.clear();
      me.material = m;
      for (const s of this.sp)
        for (let v = 0; v < 4; v++) {
          const i = s.k * 4 + v;
          me.geometry = s.L0;
          m.uniforms.uR.value = s.id === 'rock' ? 1 : 0;
          me.rotation.y = (v * Math.PI) / 2;
          cam.left = -s.w;
          cam.right = s.w;
          cam.top = s.h;
          cam.bottom = 0;
          cam.position.set(0, 0, 40);
          cam.updateProjectionMatrix();
          rt.viewport.set((i % C) * S, Math.floor(i / C) * S, S, S);
          rt.scissor.copy(rt.viewport);
          rt.scissorTest = true;
          renderer.setRenderTarget(rt);
          if (v === 3 && s.k === this.sp.length - 1) rt.texture.generateMipmaps = true;
          else rt.texture.generateMipmaps = false;
          renderer.render(sc, cam);
        }
    }
    renderer.setRenderTarget(old);
    renderer.autoClear = oc;
    renderer.setClearColor(cc, ca);
    mc.dispose();
    mn.dispose();
    const dims = this.sp.map((s) => new THREE.Vector4(s.w, s.h, PLANTS[s.id].near ? 1 : 0, s.id === 'rock' ? 1 : 0));
    while (dims.length < 16) dims.push(new THREE.Vector4());
    this.iu = {
      uIA: { value: A0.texture },
      uIN: { value: N0.texture },
      uDim: { value: dims },
      uGrid2: { value: new THREE.Vector2(C, rows) },
      uLodI: { value: new THREE.Vector3(this.q.plantNear, this.q.plantFar, this.q.density) },
    };
    this.im = enhance(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
      uniforms: this.iu,
      vPars:
        'attribute vec4 iPos; attribute vec4 iMeta; uniform vec4 uDim[16]; uniform vec2 uGrid2; uniform vec3 uLodI, uCam; uniform float uTime; uniform vec4 uWind; varying vec2 vIuv; varying float vFade, vTint; varying vec3 vRt, vFc;',
      vTransform: `{ int sp = int(iMeta.x * 255.0 + .5); vec4 D = uDim[sp]; vec2 to = uCam.xz - iPos.xz; float d = length(to); to /= max(d, .01); float farK = D.z > .5 ? .22 : 1.0; float keep = step(iMeta.w, uLodI.z * mix(1.0, .5, smoothstep(uLodI.y * .3, uLodI.y * .75, d))); float grow = mix(1.0, 1.32, smoothstep(uLodI.y * .3, uLodI.y * .75, d)); vFade = smoothstep(uLodI.x * .93, uLodI.x, d) * (1.0 - smoothstep(uLodI.y * farK * .86, uLodI.y * farK, d)) * keep; vec3 r = vec3(to.y, 0.0, -to.x); vRt = r; vFc = vec3(to.x, 0.0, to.y); float s = iPos.w * grow; vec2 q = position.xy; float sway = q.y * uWind.z * (sin(uTime * 1.7 + iPos.x * .13 + iPos.z * .11) * .5 + .3) * .22 * s * (1.0 - D.w); vec3 wp = iPos.xyz + r * q.x * D.x * s + vec3(0.0, q.y * D.y * s, 0.0) + vec3(uWind.x, 0.0, uWind.y) * sway; if (vFade <= 0.0) wp = vec3(0.0, -1e5, 0.0); transformed = wp; float ang = atan(to.x, to.y) - iMeta.y * 6.2831853 * -1.0; float vw = mod(floor(-ang / 1.5707963 + .5), 4.0); float id = float(sp) * 4.0 + vw; vIuv = (vec2(mod(id, uGrid2.x), floor(id / uGrid2.x)) + vec2(q.x * .5 + .5, q.y) * .985 + .0075) / uGrid2; vTint = iMeta.z; }`,
      fPars: 'uniform sampler2D uIA, uIN; varying vec2 vIuv; varying float vFade, vTint; varying vec3 vRt, vFc;',
      fMap: `vec4 ic = texture2D(uIA, vIuv); if (ic.a < .34) discard; float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vFade < 1.0 - ig && vFade < .999) discard; vec3 lc = ic.rgb / max(ic.a, .4); diffuseColor.rgb = lc * lc * mix(vec3(.92, .98, .84), vec3(1.42, 1.24, 1.04), vTint) * mix(1.0, .72, uWet) * .96;`,
      fNormal:
        'vec3 inn = texture2D(uIN, vIuv).xyz * 2.0 - 1.0; normal = normalize((viewMatrix * vec4(normalize(vRt * inn.x + vec3(0.0, 1.0, 0.0) * (inn.y + .25) + vFc * inn.z), 0.0)).xyz);',
      key: 'impostor',
    });
    this.quad = new THREE.BufferGeometry();
    this.quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    this.quad.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    this.quad.setIndex([0, 1, 2, 0, 2, 3]);
    this.imp = [A0, N0];
    this.canopy = new THREE.WebGLRenderTarget(2048, 2048, {
      type: THREE.UnsignedByteType,
      format: THREE.RedFormat,
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    U.uCanopy.value = this.canopy.texture;
    this.cScene = new THREE.Scene();
    this.cMat = new THREE.ShaderMaterial({
      uniforms: { uDim: this.iu.uDim, uWorld: U.uWorld },
      vertexShader:
        'attribute vec4 iPos; attribute vec4 iMeta; uniform vec4 uDim[16], uWorld; varying vec2 v; varying float k; void main() { vec4 D = uDim[int(iMeta.x * 255.0 + .5)]; v = vec2(position.x, position.y * 2.0 - 1.0); float r = max(D.x * iPos.w * .95, 1.6); k = D.z > .5 ? .35 : clamp(D.y * iPos.w * .22, .25, .95); vec2 p = (iPos.xz + v * (r + 2.5) - uWorld.x) / uWorld.y * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }',
      fragmentShader:
        'varying vec2 v; varying float k; void main() { float d = 1.0 - length(v); if (d < 0.0) discard; gl_FragColor = vec4(smoothstep(0.0, .62, d) * k); }',
      blending: THREE.CustomBlending,
      blendEquation: THREE.MaxEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      side: THREE.DoubleSide,
    });
    this.cMesh = new THREE.Mesh(this.quad, this.cMat);
    this.cMesh.frustumCulled = false;
    this.cScene.add(this.cMesh);
    this.cCam = new THREE.Camera();
    this.cDone = new Set();
    this.r = renderer;
    const o2 = renderer.getRenderTarget();
    renderer.setRenderTarget(this.canopy);
    const c2 = new THREE.Color();
    renderer.getClearColor(c2);
    const a2 = renderer.getClearAlpha();
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.setClearColor(c2, a2);
    renderer.setRenderTarget(o2);
  }
  _shade(key, geo) {
    if (this.cDone.has(key)) return;
    this.cDone.add(key);
    const r = this.r,
      o = r.getRenderTarget(),
      ac = r.autoClear;
    r.autoClear = false;
    this.cMesh.geometry = geo;
    r.setRenderTarget(this.canopy);
    r.render(this.cScene, this.cCam);
    r.setRenderTarget(o);
    r.autoClear = ac;
  }
  addChunk(key, c) {
    if (!c.n) {
      this.chunks.set(key, { ...c, me: null });
      return;
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', this.quad.attributes.position);
    g.setAttribute('normal', this.quad.attributes.normal);
    g.setIndex(this.quad.index);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(c.inst, 4));
    g.setAttribute('iMeta', new THREE.InstancedBufferAttribute(c.meta, 4, true));
    g.instanceCount = Math.max(1, Math.floor(c.n * this.q.density));
    const x0 = c.x0,
      z0 = c.z0;
    g.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(x0 + CHUNK / 2, (c.lo + c.hi) / 2 + 6, z0 + CHUNK / 2),
      Math.hypot(CHUNK / 2, CHUNK / 2, (c.hi - c.lo) / 2 + 14),
    );
    const me = new THREE.Mesh(g, this.im);
    me.renderOrder = 30;
    me.matrixAutoUpdate = false;
    this.scene.add(me);
    this.chunks.set(key, { ...c, me });
    this.lx = 1e9;
    this._shade(key, g);
  }
  removeChunk(key) {
    const c = this.chunks.get(key);
    if (!c) return;
    if (c.me) {
      this.scene.remove(c.me);
      c.me.geometry.dispose();
    }
    this.chunks.delete(key);
    this.lx = 1e9;
  }
  /** Plants with a trunk (or a body worth driving over) near a point: [{x, y, z, r, id, c, i}]. */
  around(x, z, rad, out = []) {
    out.length = 0;
    const half = this.half;
    const a0 = Math.floor((x - rad + half) / CHUNK),
      a1 = Math.floor((x + rad + half) / CHUNK),
      b0 = Math.floor((z - rad + half) / CHUNK),
      b1 = Math.floor((z + rad + half) / CHUNK);
    for (let b = b0; b <= b1; b++)
      for (let a = a0; a <= a1; a++) {
        const c = this.chunks.get(a + ',' + b);
        if (!c || !c.n) continue;
        if (!c.grid) {
          c.grid = new Map();
          for (let i = 0; i < c.n; i++) {
            const g = ((c.inst[i * 4 + 2] - c.z0) >> 4) * 16 + ((c.inst[i * 4] - c.x0) >> 4);
            let l = c.grid.get(g);
            if (!l) c.grid.set(g, (l = []));
            l.push(i);
          }
        }
        const n = Math.floor(c.n * this.q.density);
        const i0 = Math.max(0, (x - rad - c.x0) >> 4),
          i1 = Math.min(15, (x + rad - c.x0) >> 4),
          j0 = Math.max(0, (z - rad - c.z0) >> 4),
          j1 = Math.min(15, (z + rad - c.z0) >> 4);
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const l = c.grid.get(j * 16 + i);
            if (l)
              for (const k of l) {
                const s = c.inst[k * 4 + 3];
                if (!s || k >= n) continue;
                const id = PLANT_IDS[c.meta[k * 4]],
                  P = PLANTS[id];
                out.push({ x: c.inst[k * 4], y: c.inst[k * 4 + 1], z: c.inst[k * 4 + 2], r: P.col * s, s, id, c, i: k });
              }
          }
      }
    return out;
  }
  /** Flattens one small plant. It comes back when its chunk is loaded again. */
  crush(c, i) {
    c.inst[i * 4 + 3] = 0;
    if (c.me) {
      const a = c.me.geometry.attributes.iPos;
      a.addUpdateRange(i * 4, 4);
      a.needsUpdate = true;
    }
    this.lx = 1e9;
  }
  /** Refills the detailed instance pools around the camera. Called every frame, works only after ~4 m of movement. */
  update(cam, region) {
    const p = cam.position;
    if (Math.hypot(p.x - this.lx, p.z - this.lz) < 4) return;
    this.lx = p.x;
    this.lz = p.z;
    const near = this.q.plantNear + 6,
      n2 = near * near,
      m2 = (this.q.plantNear * 0.45) ** 2;
    for (const s of this.pool) for (const l of s) l.n = 0;
    const dens = this.q.density;
    const strata = region.strataAt;
    for (const c of this.chunks.values()) {
      if (!c.n) continue;
      const dx = Math.max(c.x0 - p.x, 0, p.x - c.x0 - CHUNK),
        dz = Math.max(c.z0 - p.z, 0, p.z - c.z0 - CHUNK);
      if (dx * dx + dz * dz > n2) continue;
      const I = c.inst,
        M = c.meta,
        N = Math.floor(c.n * dens);
      for (let i = 0; i < N; i++) {
        const x = I[i * 4] - p.x,
          z = I[i * 4 + 2] - p.z,
          d2 = x * x + z * z;
        if (d2 > n2) continue;
        if (!I[i * 4 + 3]) continue;
        const k = M[i * 4],
          P = this.pool[k];
        const put = (l) => {
          if (l.n >= l.cap) return;
          const a = l.n * 4;
          l.ip.array[a] = I[i * 4];
          l.ip.array[a + 1] = I[i * 4 + 1];
          l.ip.array[a + 2] = I[i * 4 + 2];
          l.ip.array[a + 3] = I[i * 4 + 3];
          l.im.array[a] = k;
          l.im.array[a + 1] = M[i * 4 + 1] / 255;
          l.im.array[a + 2] = M[i * 4 + 2] / 255;
          l.im.array[a + 3] = PLANT_IDS[k] === 'rock' ? (strata && strata(I[i * 4], I[i * 4 + 2]) > 0.5 ? 2 : 1) : 0;
          l.n++;
        };
        if (d2 < m2 * 1.0) put(P[0]);
        else put(P[1]);
      }
    }
    for (const s of this.pool)
      for (const l of s) {
        l.me.geometry.instanceCount = l.n;
        l.me.visible = l.n > 0;
        if (l.n) {
          l.ip.clearUpdateRanges();
          l.im.clearUpdateRanges();
          l.ip.addUpdateRange(0, l.n * 4);
          l.im.addUpdateRange(0, l.n * 4);
          l.ip.needsUpdate = l.im.needsUpdate = true;
        }
      }
  }
}

/** Grass tufts on a grid that wraps around the camera; height, color and density are read from the world textures. */
export class Grass {
  constructor(scene, atlas, count, radius = 62) {
    this.r = radius;
    const n = Math.floor(Math.sqrt(count));
    this.n = n;
    const g = new THREE.InstancedBufferGeometry();
    const P = [],
      N = [],
      T = [],
      I = [];
    for (let k = 0; k < 2; k++) {
      const a = k * 1.6 + 0.3,
        c = Math.cos(a),
        s = Math.sin(a),
        b = P.length / 3;
      for (const [x, y] of [
        [-0.5, 0],
        [0.5, 0],
        [0.5, 1],
        [-0.5, 1],
      ]) {
        P.push(x * c, y, x * s);
        N.push(0, 1, 0);
        T.push(x + 0.5, y);
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    g.setIndex(I);
    const id = new Float32Array(n * n * 2);
    for (let i = 0; i < n * n; i++) {
      id[i * 2] = i % n;
      id[i * 2 + 1] = Math.floor(i / n);
    }
    g.setAttribute('iId', new THREE.InstancedBufferAttribute(id, 2));
    g.instanceCount = n * n;
    this.mat = enhance(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
      uniforms: { uAtlas: { value: atlas }, uGr: { value: new THREE.Vector3(n, (radius * 2) / n, radius) } },
      vPars: `attribute vec2 iId; uniform highp sampler2D uHeight; uniform sampler2D uNrm, uSplatA, uSplatB, uNoise; uniform vec4 uWorld, uWind, uPlayer; uniform vec3 uCam, uGr; uniform float uTime; varying vec2 vPuv; varying float vF, vDry; varying vec3 vGt; ${NOISE_GLSL} float gH(vec2 p) { vec2 g = clamp((p - uWorld.x) / uWorld.z, vec2(0.0), vec2(uWorld.w - 1.001)); ivec2 i = ivec2(g); vec2 f = fract(g); float a = texelFetch(uHeight, i, 0).r, b = texelFetch(uHeight, i + ivec2(1, 0), 0).r, c = texelFetch(uHeight, i + ivec2(0, 1), 0).r, d = texelFetch(uHeight, i + ivec2(1, 1), 0).r; return f.x + f.y < 1.0 ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }`,
      vTransform: `{ float n = uGr.x, st = uGr.y; vec2 base = floor(uCam.xz / st); vec2 id = mod(iId - base, n); vec2 cell = base - n * .5 + id; vec2 h = h22(cell); vec2 p = (cell + h) * st; vec2 uvw = (p - uWorld.x) / uWorld.y; float dist = distance(p, uCam.xz); vec4 nm = textureLod(uNrm, uvw, 0.0), sa = textureLod(uSplatA, uvw, 0.0), sb = textureLod(uSplatB, uvw, 0.0); float green = sa.a + sb.r * .7, dry = sa.b + sb.g * .35 + sa.r * .12; float dens = green + dry; vec3 h3 = h32(cell + 9.7); float y = gH(p); float ok = step(h3.x, dens * .95) * step(nm.b, .06) * step(.7, y); vec2 nn = (nm.xy * 255.0 - 128.0) / 127.0; ok *= step(dot(nn, nn), .16); vF = (1.0 - smoothstep(uGr.z * .62, uGr.z * .97, dist)) * ok; float s = mix(.34, .78, h3.y) * mix(.9, 1.15, green); vec3 q = transformed * vec3(s * 1.5, s, s * 1.5); float a = h3.z * 6.283; q.xz = vec2(q.x * cos(a) - q.z * sin(a), q.x * sin(a) + q.z * cos(a)); float g = sin(uTime * 2.1 + p.x * .21 + p.y * .17) * .5 + sin(uTime * 5.3 + p.x * .9) * .2; q.xz += uWind.xy * uv.y * uv.y * uWind.z * (.35 + g) * s * .9; vec2 dp = p - uPlayer.xz; float dl = length(dp); float push = (1.0 - smoothstep(.9, 2.3, dl)) * uv.y; q.y *= 1.0 - push * .75; q.xz += dp / max(dl, .1) * push * .45; if (vF < .02) q *= 0.0; transformed = vec3(p.x, y - .03, p.y) + q * mix(.35, 1.0, smoothstep(0.0, .3, vF)); vDry = step(green, dry * (.6 + h3.y)); int cidx = vDry > .5 ? 8 : 9; vPuv = vec2((float(cidx % 4) + .012 + uv.x * .976) / 4.0, 1.0 - (float(cidx / 4) + .012 + (1.0 - uv.y) * .976) / 4.0); float mvv = textureLod(uNoise, p * .017, 0.0).g; vGt = mix(vec3(.5), vec3(1.12), uv.y) * mix(.8, 1.15, mvv) * mix(vec3(1.0), vec3(1.12, 1.0, .82), h3.y); objectNormal = vec3(nn.x, 1.0, nn.y); }`,
      fPars: 'uniform sampler2D uAtlas; varying vec2 vPuv; varying float vF, vDry; varying vec3 vGt;',
      fMap: 'vec4 tx = texture2D(uAtlas, vPuv); if (tx.a < .36 || vF < .02) discard; vec3 lc = tx.rgb / max(tx.a, .01); diffuseColor.rgb = lc * lc * vGt * mix(1.0, .7, uWet);',
      fNormal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
      key: 'grass',
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 14;
    scene.add(this.mesh);
  }
}
