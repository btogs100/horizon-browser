// Plants: painted leaf atlas, procedural models in two detail levels, baked billboards for the distance, and a grass carpet.
import * as THREE from 'three';
import { U, enhance, depthMat, NOISE_GLSL } from './shared.js';
import { SNOW_GLSL } from '../world/snow.js';
import { PLANT_IDS, PLANTS, CHUNK } from '../world/scatter.js';
import { rng, clamp, lerp, TAU } from '../core/math.js';

const CELL = 448,
  COLS = 5;
/** Cells are painted on a 512 x 512 canvas, whatever their size in the atlas. */
const INK = 512;
const cellUV = (c, u, v) => [
  ((c % COLS) + 0.012 + u * 0.976) / COLS,
  1 - (Math.floor(c / COLS) + 0.012 + (1 - v) * 0.976) / COLS,
];
/** The same in shader code, for the grass and the crops. */
export const CELL_GLSL = `vec2 cellUV(int c, vec2 q) { return vec2((float(c % ${COLS}) + .012 + q.x * .976) / ${COLS}.0, 1.0 - (float(c / ${COLS}) + .012 + (1.0 - q.y) * .976) / ${COLS}.0); }`;
export const A = {
  fir: 0,
  larch: 1,
  pine: 2,
  broad: 3,
  oak: 4,
  herb: 5,
  cypress: 6,
  olive: 7,
  lemon: 8,
  broom: 9,
  oleander: 10,
  palm: 11,
  vine: 12,
  dry: 13,
  green: 14,
  lavender: 15,
  sunflower: 16,
  wheat: 17,
  poppy: 18,
  reed: 19,
  // cells without gaps share the last row, where they cannot bleed into the cut-out ones
  bark: 20,
  plane: 21,
  pale: 22,
  hay: 23,
  solid: 24,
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
    g.scale(CELL / INK, CELL / INK);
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
  /** A spray of leaves around a few twigs. `round` leaves are discs (aspen), others are pointed. */
  const cluster = (c, n, len, w, hue, sat, li, twig, sp = 200, round = false) =>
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
      const lobes = Array.from({ length: 9 }, (_, k) => {
        const a = (k / 9) * TAU + R.range(-0.3, 0.3),
          l = k % 3 === 0 ? sp * R.range(0.1, 0.35) : sp * R.range(0.45, 0.72);
        return [256 + Math.cos(a) * l, 256 + Math.sin(a) * l, sp * R.range(0.24, 0.4)];
      });
      for (let i = 0; i < n; i++) {
        const L = lobes[i % 9],
          r = Math.sqrt(R()) * L[2] * (R() < 0.12 ? 1.35 : 1),
          a = R() * TAU,
          dk = i / n,
          x = L[0] + Math.cos(a) * r,
          y = L[1] + Math.sin(a) * r,
          h = hue[0] + R() * hue[1];
        if (round) {
          const q = w * R.range(0.8, 1.25);
          g.fillStyle = hsl(h, sat + R() * 10, li * (0.5 + dk * 0.62));
          g.beginPath();
          g.ellipse(x, y, q, q * R.range(0.55, 1), R() * TAU, 0, TAU);
          g.fill();
          g.fillStyle = hsl(h + 4, sat + 8, li * (0.72 + dk * 0.6));
          g.beginPath();
          g.ellipse(x - q * 0.2, y - q * 0.25, q * 0.6, q * 0.42, 0, 0, TAU);
          g.fill();
        } else
          leaf(
            x,
            y,
            len * R.range(0.7, 1.25),
            w * R.range(0.8, 1.2),
            a + Math.PI / 2 + R.range(-1.1, 1.1),
            hsl(h, sat, li * (0.5 + dk * 0.55)),
            hsl(h, sat + 6, li * (0.72 + dk * 0.62)),
            'rgba(250,235,180,.12)',
          );
      }
    });
  cluster(A.broad, 600, 32, 12, [78, 26], 38, 28, '#5b4a33', 215);
  cluster(A.oak, 760, 20, 8, [86, 26], 30, 24, '#4a3a2a', 208);
  cluster(A.herb, 520, 24, 4.6, [82, 40], 17, 46, '#6d6552', 205);
  cluster(A.cypress, 1250, 17, 5, [98, 26], 30, 21, '#3f3426', 214);
  cluster(A.olive, 640, 30, 5.4, [80, 26], 15, 46, '#6a6153', 212);
  cluster(A.lemon, 520, 30, 10, [92, 22], 48, 28, '#4d3d28', 208);
  at(A.lemon, () => {
    for (let i = 0; i < 26; i++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 165;
      g.save();
      g.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
      g.rotate(R.range(-0.6, 0.6));
      g.fillStyle = '#d79a12';
      g.beginPath();
      g.ellipse(0, 0, 15, 20, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f7d13a';
      g.beginPath();
      g.ellipse(-3, -4, 10, 14, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  });
  /** Blossoms scattered over a cluster that is already painted. */
  const bloom = (c, n, r0, h, s0, l0, sp = 190) =>
    at(c, () => {
      for (let i = 0; i < n; i++) {
        const a = R() * TAU,
          r = Math.sqrt(R()) * sp,
          x = 256 + Math.cos(a) * r,
          y = 256 + Math.sin(a) * r,
          q = r0 * R.range(0.7, 1.3);
        for (let k = 0; k < 5; k++) {
          g.fillStyle = hsl(h + R.range(-6, 6), s0, l0 + R.range(-9, 9));
          g.beginPath();
          g.arc(x + Math.cos(k * 1.257 + a) * q * 0.62, y + Math.sin(k * 1.257 + a) * q * 0.62, q * 0.52, 0, TAU);
          g.fill();
        }
      }
    });
  cluster(A.broom, 420, 34, 4, [74, 20], 34, 34, '#53603a', 212);
  bloom(A.broom, 190, 13, 50, 94, 54, 205);
  cluster(A.oleander, 520, 34, 8, [92, 24], 30, 29, '#5a4d3a', 210);
  bloom(A.oleander, 105, 19, 334, 74, 62, 200);
  cluster(A.vine, 330, 38, 19, [78, 24], 48, 32, '#5a4630', 214);
  at(A.vine, () => {
    // bunches of dark grapes hang low between the leaves
    for (let b = 0; b < 5; b++) {
      const x = 90 + b * 82 + R.range(-16, 16),
        y = 330 + R.range(-30, 40);
      for (let i = 0; i < 26; i++) {
        const t = i / 26,
          w = 24 * (1 - t);
        g.fillStyle = hsl(268 + R() * 24, 34, 17 + R() * 16);
        g.beginPath();
        g.arc(x + R.range(-w, w), y + t * 66, 8, 0, TAU);
        g.fill();
      }
    }
  });
  /** One evergreen branch, base at the bottom. */
  const branch = (c, hue, sat, li, need, fan) =>
    at(c, () => {
      const br = (x, y, a, L, d) => {
        g.strokeStyle = '#46352a';
        g.lineWidth = 3 + d * 2;
        g.beginPath();
        g.moveTo(x, y);
        const ex = x + Math.cos(a) * L,
          ey = y + Math.sin(a) * L;
        g.lineTo(ex, ey);
        g.stroke();
        const n = Math.floor(L / 2.6);
        for (let i = 0; i < n; i++) {
          const t = i / n,
            px = lerp(x, ex, t),
            py = lerp(y, ey, t);
          for (const s of [-1, 1]) {
            g.strokeStyle = hsl(hue[0] + R() * hue[1], sat + R() * 10, li * (0.55 + R() * 0.95));
            g.lineWidth = 4.2;
            const q = a + s * R.range(0.4, 1.0),
              l = need * R.range(0.75, 1.3) * (1 - t * 0.35);
            g.beginPath();
            g.moveTo(px, py);
            g.lineTo(px + Math.cos(q) * l, py + Math.sin(q) * l);
            g.stroke();
          }
        }
        if (d > 0)
          for (let k = 0; k < 10; k++)
            for (const s of [-1, 1])
              br(lerp(x, ex, (k + 0.5) / 11), lerp(y, ey, (k + 0.5) / 11), a + s * fan, L * 0.46 * (1 - k * 0.075), d - 1);
      };
      br(256, 508, -Math.PI / 2, 480, 1);
    });
  branch(A.fir, [128, 30], 26, 25, 44, 0.72);
  branch(A.larch, [88, 24], 30, 30, 40, 0.8);
  at(A.pine, () => {
    // long needles in round tufts at the ends of short twigs
    for (let k = 0; k < 30; k++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 172,
        x = 256 + Math.cos(a) * r,
        y = 256 + Math.sin(a) * r;
      g.strokeStyle = '#5a4029';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(256 + Math.cos(a) * r * 0.45, 256 + Math.sin(a) * r * 0.45);
      g.lineTo(x, y);
      g.stroke();
      for (let i = 0; i < 74; i++) {
        const q = R() * TAU,
          l = R.range(34, 66);
        g.strokeStyle = hsl(84 + R() * 26, 32 + R() * 14, 17 + R() * 22);
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l);
        g.stroke();
      }
    }
  });
  at(A.lavender, () => {
    // a round bush seen from the side: gray-green stems, each with a long purple head
    g.lineCap = 'round';
    for (let i = 0; i < 210; i++) {
      const a = R.range(-1.12, 1.12),
        L = R.range(270, 440) * (1 - Math.abs(a) * 0.2),
        x0 = 256 + a * 46,
        x1 = 256 + Math.sin(a) * L * 0.72,
        y1 = 508 - Math.cos(a) * L,
        dk = i / 210;
      g.strokeStyle = hsl(86 + R() * 20, 18, 24 + dk * 26);
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x0, 512);
      g.quadraticCurveTo(256 + a * 70, 420, x1, y1);
      g.stroke();
      const dx = Math.sin(a),
        dy = -Math.cos(a),
        n = 7;
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1),
          px = x1 - dx * t * 74,
          py = y1 - dy * t * 74;
        g.fillStyle = hsl(262 + R() * 20, 46 + R() * 14, (30 + R() * 26) * (0.72 + dk * 0.5));
        g.beginPath();
        g.ellipse(px, py, 10.5 * (0.55 + 0.45 * Math.sin((t + 0.12) * 2.6)), 9, a, 0, TAU);
        g.fill();
      }
    }
  });
  at(A.sunflower, () => {
    // the whole plant from the front
    g.lineCap = 'round';
    g.strokeStyle = '#5d7a2c';
    g.lineWidth = 17;
    g.beginPath();
    g.moveTo(256, 512);
    g.quadraticCurveTo(248, 330, 256, 150);
    g.stroke();
    for (let i = 0; i < 9; i++) {
      const s = i % 2 ? 1 : -1,
        y = 480 - i * 31,
        L = R.range(120, 175) * (1 - i * 0.05);
      leaf(
        256,
        y,
        L,
        50,
        s * R.range(1.25, 1.75),
        hsl(88 + R() * 14, 44, 20 + R() * 8),
        hsl(84 + R() * 12, 48, 32 + R() * 8),
        'rgba(220,235,160,.25)',
      );
    }
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * TAU + R.range(-0.05, 0.05);
      g.save();
      g.translate(256, 128);
      g.rotate(a);
      g.fillStyle = hsl(42 + R() * 9, 96, 48 + R() * 12);
      g.beginPath();
      g.moveTo(0, -46);
      g.quadraticCurveTo(24, -84, 0, -122 - R() * 6);
      g.quadraticCurveTo(-24, -84, 0, -46);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#3b2413';
    g.beginPath();
    g.arc(256, 128, 58, 0, TAU);
    g.fill();
    for (let i = 0; i < 260; i++) {
      const r = Math.sqrt(i / 260) * 55,
        a = i * 2.39996;
      g.fillStyle = i > 170 ? '#a8702a' : '#5a3a1c';
      g.fillRect(256 + Math.cos(a) * r - 2, 128 + Math.sin(a) * r - 2, 4, 4);
    }
  });
  at(A.poppy, () => {
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = 256 + R.gauss() * 92,
        L = R.range(180, 420),
        b = R.range(-70, 70),
        fl = i % 2 === 0;
      g.strokeStyle = hsl(84 + R() * 22, 34, 30 + R() * 16);
      g.lineWidth = fl ? 4.5 : 8;
      g.beginPath();
      g.moveTo(x, 516);
      g.quadraticCurveTo(x + b * 0.2, 512 - L * 0.6, x + b, 512 - L);
      g.stroke();
      if (!fl) continue;
      const q = R.range(24, 38);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = hsl(4 + R() * 8, 88, 40 + R() * 14);
        g.beginPath();
        g.ellipse(
          x + b + Math.cos(k * 1.57 + 0.6) * q * 0.45,
          512 - L + Math.sin(k * 1.57 + 0.6) * q * 0.34,
          q * 0.66,
          q * 0.52,
          k,
          0,
          TAU,
        );
        g.fill();
      }
      g.fillStyle = '#231414';
      g.beginPath();
      g.arc(x + b, 512 - L, q * 0.24, 0, TAU);
      g.fill();
    }
  });
  at(A.palm, () => {
    // one frond, stem at the bottom
    g.strokeStyle = '#7d8a45';
    g.lineCap = 'round';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(256, 512);
    g.lineTo(256, 14);
    g.stroke();
    for (let i = 0; i < 78; i++) {
      const y = 480 - i * 6,
        L = 225 * Math.sin(Math.min(1, (i + 8) / 30) * 1.5) * (1 - i / 104);
      for (const s of [-1, 1]) {
        g.strokeStyle = hsl(78 + R() * 18, 34 + R() * 12, 24 + R() * 22);
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(256, y);
        g.quadraticCurveTo(256 + s * L * 0.55, y - 46, 256 + s * L, y - 34 + R.range(-10, 10));
        g.stroke();
      }
    }
  });
  at(A.reed, () => {
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const x = 256 + R.gauss() * 84,
        L = R.range(300, 480),
        b = R.range(-46, 46);
      g.strokeStyle = hsl(58 + R() * 26, 30, 34 + R() * 20);
      g.lineWidth = R.range(5, 9);
      g.beginPath();
      g.moveTo(x, 516);
      g.quadraticCurveTo(x + b * 0.2, 300, x + b, 512 - L);
      g.stroke();
      if (i % 3) continue;
      for (let k = 0; k < 26; k++) {
        g.strokeStyle = hsl(34 + R() * 12, 26, 56 + R() * 18);
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x + b, 512 - L + k * 2);
        g.lineTo(x + b + R.range(-22, 22), 512 - L - 20 + k * 3.4);
        g.stroke();
      }
    }
  });
  at(A.wheat, () => {
    g.lineCap = 'round';
    for (let i = 0; i < 170; i++) {
      const x = R.range(16, 496),
        L = R.range(330, 470),
        b = R.range(-34, 34),
        li = 0.62 + (i / 170) * 0.45;
      g.strokeStyle = hsl(40 + R() * 8, 48, 50 * li);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x, 516);
      g.quadraticCurveTo(x, 512 - L * 0.6, x + b, 512 - L);
      g.stroke();
      g.strokeStyle = hsl(40 + R() * 8, 60, 62 * li);
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(x + b, 512 - L);
      g.lineTo(x + b * 1.25, 512 - L - 34);
      g.stroke();
      g.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + b * 1.2, 512 - L - 26);
        g.lineTo(x + b * 1.25 + s * 12, 512 - L - 70);
        g.stroke();
      }
    }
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
  tuft(A.dry, 42, 46, 54, true);
  tuft(A.green, 74, 40, 34, false);
  const bark = (c, base, d1, d2, fn) =>
    at(c, () => {
      g.fillStyle = base;
      g.fillRect(0, 0, INK, INK);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = R() < 0.5 ? d1 : d2;
        g.globalAlpha = R.range(0.15, 0.5);
        fn(R);
      }
      g.globalAlpha = 1;
    });
  bark(A.bark, '#5d4a36', '#33261a', '#8a7358', (R2) => g.fillRect(R2() * INK, R2() * INK, R2.range(3, 9), R2.range(30, 120)));
  // plane trees shed their bark in plates: cream, olive and gray, like a jigsaw puzzle
  at(A.plane, () => {
    g.fillStyle = '#b9b29a';
    g.fillRect(0, 0, INK, INK);
    for (let i = 0; i < 230; i++) {
      const x = R() * INK,
        y = R() * INK,
        w = R.range(18, 60);
      g.fillStyle = ['#d9d3bb', '#8f8c70', '#a39c80', '#c8c2a6', '#74715a'][i % 5];
      g.globalAlpha = 0.85;
      g.beginPath();
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * TAU,
          r = w * R.range(0.55, 1.05);
        g.lineTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 1.25);
      }
      g.fill();
    }
    g.globalAlpha = 1;
  });
  bark(A.pale, '#a39b8c', '#6a6256', '#cfc8b8', (R2) => g.fillRect(R2() * INK, R2() * INK, R2.range(2, 6), R2.range(40, 160)));
  // hay: left half = straw wrapped around the roll, right half = the spiral on its flat end
  at(A.hay, () => {
    g.fillStyle = '#b9934a';
    g.fillRect(0, 0, INK, INK);
    for (let i = 0; i < 2600; i++) {
      g.strokeStyle = hsl(38 + R() * 10, 42 + R() * 20, 34 + R() * 34);
      g.lineWidth = R.range(1, 3);
      const x = R() * 250,
        y = R() * INK;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + R.range(-5, 5), y + R.range(16, 60));
      g.stroke();
    }
    g.save();
    g.beginPath();
    g.rect(256, 0, 256, INK);
    g.clip();
    for (let r = 340; r > 3; r -= 3.4) {
      g.strokeStyle = hsl(38 + R() * 8, 44 + R() * 16, 32 + R() * 34);
      g.lineWidth = 3.6;
      g.beginPath();
      g.ellipse(384, 256, r * 0.4, r * 0.8, 0, R() * 6, R() * 6 + 5.4);
      g.stroke();
    }
    g.restore();
  });
  at(A.solid, () => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, INK, INK);
  });
  const t = new THREE.CanvasTexture(cv);
  t.premultiplyAlpha = true;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Tiny mesh collector: position, normal, uv, color + wind weight. */
export class Collector {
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

/** A conifer in tiers. */
function tiers(m, R, hi, cell, H, wide, tint, gap = 1) {
  m.tube(
    [
      [0, -0.5, 0],
      [0.03, H * 0.5, 0.02],
      [0, H, 0],
    ],
    [0.3, 0.17, 0.02],
    hi ? 7 : 4,
    A.bark,
    rgb(0.8, 0.74, 0.7),
    1,
    1,
  );
  const L = Math.round((hi ? 23 : 11) * gap);
  for (let k = 0; k < L; k++) {
    const t = k / (L - 1),
      y = lerp(0.7, H - 0.7, t),
      l = lerp(wide, 0.42, Math.pow(t, 0.86)) * (k % 2 ? 0.86 : 1),
      n = hi ? 7 : 5;
    for (let i = 0; i < n; i++)
      m.frond(
        [0, y, 0],
        (i / n) * TAU + k * 0.9 + R() * 0.3,
        l * R.range(0.82, 1.16),
        l * (hi ? 1.02 : 1.35),
        -0.3 + t * 0.85,
        -0.12,
        cell,
        tint.map((x) => x * lerp(0.62, 1.16, t) * (k % 2 ? 0.86 : 1)),
        hi ? 2 : 1,
        0.3,
        0.2,
      );
  }
  for (const r of [
    [1, 0, 0],
    [0, 0, 1],
  ])
    m.card(
      [0, H - 0.7, 0],
      [0, 1, 0],
      r,
      cell,
      0.8,
      1.9,
      tint.map((x) => x * 1.15),
      0.4,
      [0, H - 2, 0],
      0.3,
    );
}
/** Trunk and a few limbs that reach into the crown. */
function limbs(m, hi, base, cell, tint, n, from, to, reach, r) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.4;
    m.tube(
      [
        [base[0], from, base[1]],
        [base[0] + Math.cos(a) * reach * 0.5, lerp(from, to, 0.6), base[1] + Math.sin(a) * reach * 0.5],
        [base[0] + Math.cos(a) * reach, to, base[1] + Math.sin(a) * reach],
      ],
      [r, r * 0.65, r * 0.25],
      hi ? 5 : 3,
      cell,
      tint,
    );
  }
}

const MAKE = {
  fir: (m, R, hi) => tiers(m, R, hi, A.fir, 13, 2.9, rgb(1, 1, 1)),
  larch: (m, R, hi) => tiers(m, R, hi, A.larch, 12, 2.3, rgb(1, 1, 1), 0.8),
  // a green flame, straight up
  cypress(m, R, hi) {
    const H = 12.6;
    m.tube(
      [
        [0, -0.4, 0],
        [0, 1.4, 0],
      ],
      [0.2, 0.17],
      hi ? 6 : 4,
      A.pale,
      rgb(0.72, 0.62, 0.54),
    );
    const n = hi ? 46 : 15;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        y = lerp(0.9, H - 0.5, t),
        r = 0.92 * Math.pow(Math.sin(Math.PI * lerp(0.2, 0.985, t)), 0.75) + 0.02,
        a = i * 2.39996,
        s = lerp(1.55, 1.0, t) * (hi ? 1 : 1.55),
        sh = lerp(0.66, 1.12, t) * R.range(0.88, 1.1),
        d = [Math.cos(a), Math.sin(a)];
      m.card(
        [d[0] * r * 0.52, y, d[1] * r * 0.52],
        [d[0] * -0.1, 1, d[1] * -0.1],
        [-d[1], 0, d[0]],
        A.cypress,
        s * (0.55 + r * 0.72),
        s * 1.6,
        rgb(sh, sh, sh),
        0.22 * t,
        [0, y - 0.6, 0],
      );
    }
    for (const r of [
      [1, 0, 0],
      [0, 0, 1],
    ])
      m.card([0, H - 0.6, 0], [0, 1, 0], r, A.cypress, 0.62, 2.2, rgb(1.1, 1.1, 1.1), 0.35, [0, H - 2, 0], 0.4);
  },
  // the umbrella pine of the coast
  stonepine(m, R, hi) {
    const lx = 0.5,
      lz = 0.2;
    m.tube(
      [
        [0, -0.5, 0],
        [0.1, 2.6, 0.02],
        [lx * 0.7, 5.6, lz * 0.6],
        [lx, 7.4, lz],
      ],
      [0.42, 0.33, 0.27, 0.2],
      hi ? 8 : 5,
      A.bark,
      rgb(1.42, 1.02, 0.78),
    );
    limbs(m, hi, [lx, lz], A.bark, rgb(1.3, 0.96, 0.74), hi ? 6 : 4, 6.9, 9.0, 2.7, 0.15);
    const n = hi ? 34 : 13;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        q = Math.sqrt((i + 0.5) / n),
        r = q * 3.75,
        y = 9.75 - q * q * 1.15 + R.range(-0.15, 0.15),
        s = (hi ? 2.05 : 3.2) * R.range(0.85, 1.15),
        k = R() * TAU,
        sh = R.range(0.86, 1.14);
      m.card(
        [lx + Math.cos(a) * r, y, lz + Math.sin(a) * r],
        [-Math.sin(k) * 0.55, 0.83, Math.cos(k) * 0.55],
        [Math.cos(k), 0, Math.sin(k)],
        A.pine,
        s * 1.2,
        s * 0.92,
        rgb(sh, sh, sh),
        0.3,
        [lx, 7.6, lz],
      );
      if (hi && i % 2)
        m.card(
          [lx + Math.cos(a) * r * 0.9, y - 0.62, lz + Math.sin(a) * r * 0.9],
          [Math.cos(a) * 0.9, 0.42, Math.sin(a) * 0.9],
          [-Math.sin(a), 0, Math.cos(a)],
          A.pine,
          s,
          s * 0.8,
          rgb(0.6, 0.6, 0.6),
          0.25,
          [lx, 9.4, lz],
        );
    }
  },
  olive(m, R, hi) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.3;
      m.tube(
        [
          [Math.cos(a) * 0.12, -0.3, Math.sin(a) * 0.12],
          [Math.cos(a + 0.8) * 0.22, 0.8, Math.sin(a + 0.8) * 0.22],
          [Math.cos(a) * 0.62, 1.7, Math.sin(a) * 0.62],
          [Math.cos(a) * 1.15, 2.7, Math.sin(a) * 1.15],
        ],
        [0.22, 0.17, 0.11, 0.04],
        hi ? 6 : 3,
        A.pale,
        rgb(0.78, 0.7, 0.62),
      );
    }
    for (let i = 0; i < (hi ? 5 : 3); i++) {
      const a = i * (TAU / (hi ? 5 : 3)) + 0.3;
      crown(
        m,
        R,
        hi ? 7 : 4,
        [Math.cos(a) * 1.05, 2.75 + (i % 2) * 0.5, Math.sin(a) * 1.05],
        1.05,
        A.olive,
        hi ? 1.45 : 2.1,
        rgb(1, 1, 1),
        0.8,
      );
    }
  },
  holmoak(m, R, hi) {
    m.tube(
      [
        [0, -0.4, 0],
        [0.12, 1.1, 0.05],
        [0.0, 2.6, 0.1],
      ],
      [0.32, 0.24, 0.16],
      hi ? 7 : 4,
      A.bark,
      rgb(0.92, 0.86, 0.78),
    );
    limbs(m, hi, [0, 0.1], A.bark, rgb(0.9, 0.84, 0.76), hi ? 4 : 3, 1.8, 3.4, 1.4, 0.11);
    crown(m, R, hi ? 34 : 12, [0, 3.6, 0], 2.25, A.oak, hi ? 1.9 : 3.0, rgb(1, 1, 1), 0.78);
  },
  // the big shade tree of French roads and squares
  plane(m, R, hi) {
    m.tube(
      [
        [0, -0.5, 0],
        [0.06, 2, 0.02],
        [0.02, 4.4, 0.06],
        [0.1, 6.2, 0],
      ],
      [0.52, 0.42, 0.36, 0.22],
      hi ? 10 : 5,
      A.plane,
      rgb(1, 1, 1),
      2,
      1,
    );
    limbs(m, hi, [0.04, 0.04], A.plane, rgb(1, 0.99, 0.94), hi ? 6 : 3, 4.1, 8.2, 2.7, 0.2);
    crown(m, R, hi ? 46 : 16, [0, 8.6, 0], 3.5, A.broad, hi ? 2.45 : 4.0, rgb(1.02, 1.05, 0.95), 0.82);
  },
  chestnut(m, R, hi) {
    m.tube(
      [
        [0, -0.5, 0],
        [0.1, 1.7, 0],
        [0.05, 4, 0.1],
      ],
      [0.5, 0.38, 0.26],
      hi ? 8 : 4,
      A.bark,
      rgb(0.95, 0.88, 0.8),
    );
    limbs(m, hi, [0.05, 0.05], A.bark, rgb(0.92, 0.85, 0.78), hi ? 5 : 3, 2.8, 6.4, 2.3, 0.19);
    crown(m, R, hi ? 42 : 15, [0, 6.7, 0], 3.3, A.broad, hi ? 2.35 : 3.9, rgb(0.86, 0.96, 0.8), 0.86);
  },
  lemon(m, R, hi) {
    m.tube(
      [
        [0, -0.2, 0],
        [0.04, 0.7, 0],
        [0, 1.4, 0.03],
      ],
      [0.1, 0.08, 0.06],
      hi ? 6 : 4,
      A.pale,
      rgb(0.7, 0.62, 0.5),
    );
    crown(m, R, hi ? 20 : 8, [0, 2.05, 0], 1.05, A.lemon, hi ? 1.25 : 1.9, rgb(1, 1, 1), 0.92);
  },
  palm(m, R, hi) {
    const H = 7.2;
    m.tube(
      [
        [0, -0.3, 0],
        [0.1, H * 0.4, 0],
        [0.26, H * 0.8, 0.05],
        [0.3, H, 0.06],
      ],
      [0.34, 0.24, 0.23, 0.26],
      hi ? 9 : 5,
      A.pale,
      rgb(0.72, 0.6, 0.48),
      6,
      1,
    );
    const n = hi ? 24 : 12;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      m.frond(
        [0.3, H + 0.05, 0.06],
        i * 2.39996,
        2.9 * R.range(0.9, 1.1),
        hi ? 1.05 : 1.5,
        lerp(1.25, -0.45, t),
        lerp(1.7, 1.0, t),
        A.palm,
        rgb(1, 1, 1).map((x) => x * lerp(1.1, 0.74, t)),
        hi ? 5 : 3,
        0.5,
        0.18,
      );
    }
  },
  broom(m, R, hi) {
    crown(m, R, hi ? 13 : 5, [0, 0.82, 0], 0.72, A.broom, hi ? 1.2 : 1.8, rgb(1, 1, 1), 0.86);
  },
  oleander(m, R, hi) {
    crown(m, R, hi ? 15 : 6, [0, 1.15, 0], 0.95, A.oleander, hi ? 1.45 : 2.1, rgb(1, 1, 1), 0.92);
  },
  thyme(m, R, hi) {
    crown(m, R, hi ? 7 : 3, [0, 0.3, 0], 0.4, A.herb, hi ? 0.74 : 1.0, rgb(1, 1, 1), 0.58);
  },
  poppy(m, R, hi) {
    for (let k = 0; k < (hi ? 4 : 2); k++) {
      const a = k * 0.8 + 0.2,
        o = hi ? 0.34 : 0;
      m.card(
        [Math.cos(k * 1.6) * o, -0.03, Math.sin(k * 1.6) * o],
        [0, 1, 0],
        [Math.cos(a), 0, Math.sin(a)],
        A.poppy,
        1.0,
        0.68,
        rgb(1, 1, 1),
        0.5,
        null,
        0,
        [0, 1, 0],
      );
    }
  },
  reed(m, R, hi) {
    for (let k = 0; k < (hi ? 4 : 2); k++) {
      const a = k * 0.8 + 0.1,
        o = hi ? 0.4 : 0;
      m.card(
        [Math.cos(k * 1.6) * o, -0.05, Math.sin(k * 1.6) * o],
        [0, 1, 0],
        [Math.cos(a), 0, Math.sin(a)],
        A.reed,
        1.9,
        2.5,
        rgb(1, 1, 1),
        0.45,
        null,
        0,
        [0, 1, 0],
      );
    }
  },
  bale(m, R, hi) {
    // a round bale, 1.5 m high, lying on its side
    const n = hi ? 20 : 10,
      r = 0.76,
      w = 0.66;
    const uvS = (u, v) => cellUV(A.hay, 0.02 + u * 0.44, v),
      uvE = (x, y) => cellUV(A.hay, 0.75 + x * 0.23, 0.5 + y * 0.46);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU;
      const p = (q, z, k = 1) => [Math.cos(q) * r * k, 0.72 + Math.sin(q) * r * k * (Math.sin(q) < 0 ? 0.95 : 1), z];
      const N = (q) => [Math.cos(q), Math.sin(q), 0];
      const c = rgb(1, 1, 1).map((x) => x * lerp(0.72, 1.06, Math.sin((a + b) / 2) * 0.5 + 0.5));
      const q = [
        m.v(p(a, -w), N(a), uvS(0, i / n), c, 0),
        m.v(p(b, -w), N(b), uvS(0, (i + 1) / n), c, 0),
        m.v(p(b, w), N(b), uvS(1, (i + 1) / n), c, 0),
        m.v(p(a, w), N(a), uvS(1, i / n), c, 0),
      ];
      m.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      for (const s of [-1, 1]) {
        const e = [
          m.v([0, 0.72, w * s * 1.02], [0, 0, s], uvE(0, 0), rgb(1, 1, 1), 0),
          m.v(p(a, w * s), [0, 0, s], uvE(Math.cos(a), Math.sin(a)), c, 0),
          m.v(p(b, w * s), [0, 0, s], uvE(Math.cos(b), Math.sin(b)), c, 0),
        ];
        m.i.push(...e);
      }
    }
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
        const m = new Collector();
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
      fMap: `vec4 tx = texture2D(uAtlas, vPuv); if (tx.a < ${fade ? '.42' : '.3'}) discard; vec3 lc = tx.rgb / max(tx.a, .01); lc *= lc; diffuseColor.rgb = lc * vC.rgb; float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vFade < ig) discard; if (vRock > .5) { float n1 = texture2D(uNoise, vWPos.xz * .11 + vWPos.y * .17).r, n2 = texture2D(uNoise, vWPos.xy * .6 + vWPos.z * .4).b; vec3 rc = mix(vec3(.30, .28, .24), vec3(.62, .58, .51), n1); if (vRock > 1.5) rc = mix(vec3(.46, .41, .33), vec3(.80, .75, .65), n1); diffuseColor.rgb = rc * (.7 + n2 * .55) * vC.rgb; } diffuseColor.rgb *= mix(1.0, .72, uWet); { float ps = thingSnow(vWPos.y); if (ps > .01) { float up = (vec4(normalize(vNormal), 0.0) * viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .96), ps * smoothstep(.3, .82, up + (texture2D(uNoise, vWPos.xz * .9 + vWPos.y * .7).b - .5) * 1.5) * .84); } }`,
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
        fragmentShader: `uniform sampler2D t; uniform float uR; varying vec2 u; varying vec3 n; varying vec3 c; varying vec3 p; void main() { vec4 x = texture2D(t, u); if (x.a < .35) discard; vec3 l = x.rgb / x.a; l *= l; if (uR > .5) l = vec3(.47, .44, .38) * (.8 + .3 * sin(p.x * 9.0) * sin(p.y * 7.0 + p.z * 5.0)); vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; ${nrm ? 'gl_FragColor = vec4(m * .5 + .5, 1.0);' : 'gl_FragColor = vec4(sqrt(l * c), 1.0);'} }`,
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
    while (dims.length < 24) dims.push(new THREE.Vector4());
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
        'attribute vec4 iPos; attribute vec4 iMeta; uniform vec4 uDim[24]; uniform vec2 uGrid2; uniform vec3 uLodI, uCam; uniform float uTime; uniform vec4 uWind; varying vec2 vIuv; varying float vFade, vTint; varying vec3 vRt, vFc;',
      vTransform: `{ int sp = int(iMeta.x * 255.0 + .5); vec4 D = uDim[sp]; vec2 to = uCam.xz - iPos.xz; float d = length(to); to /= max(d, .01); float farK = D.z > .5 ? .22 : 1.0; float keep = step(iMeta.w, uLodI.z * mix(1.0, .5, smoothstep(uLodI.y * .3, uLodI.y * .75, d))); float grow = mix(1.0, 1.32, smoothstep(uLodI.y * .3, uLodI.y * .75, d)); vFade = smoothstep(uLodI.x * .93, uLodI.x, d) * (1.0 - smoothstep(uLodI.y * farK * .86, uLodI.y * farK, d)) * keep; vec3 r = vec3(to.y, 0.0, -to.x); vRt = r; vFc = vec3(to.x, 0.0, to.y); float s = iPos.w * grow; vec2 q = position.xy; float sway = q.y * uWind.z * (sin(uTime * 1.7 + iPos.x * .13 + iPos.z * .11) * .5 + .3) * .22 * s * (1.0 - D.w); vec3 wp = iPos.xyz + r * q.x * D.x * s + vec3(0.0, q.y * D.y * s, 0.0) + vec3(uWind.x, 0.0, uWind.y) * sway; if (vFade <= 0.0) wp = vec3(0.0, -1e5, 0.0); transformed = wp; float ang = atan(to.x, to.y) - iMeta.y * 6.2831853 * -1.0; float vw = mod(floor(-ang / 1.5707963 + .5), 4.0); float id = float(sp) * 4.0 + vw; vIuv = (vec2(mod(id, uGrid2.x), floor(id / uGrid2.x)) + vec2(q.x * .5 + .5, q.y) * .985 + .0075) / uGrid2; vTint = iMeta.z; }`,
      fPars: 'uniform sampler2D uIA, uIN, uNoise; varying vec2 vIuv; varying float vFade, vTint; varying vec3 vRt, vFc;',
      fMap: `vec4 ic = texture2D(uIA, vIuv); if (ic.a < .34) discard; float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vFade < 1.0 - ig && vFade < .999) discard; vec3 lc = ic.rgb / max(ic.a, .4); diffuseColor.rgb = lc * lc * mix(vec3(.92, .98, .84), vec3(1.42, 1.24, 1.04), vTint) * mix(1.0, .72, uWet) * .96; { float ps = thingSnow(vWPos.y); if (ps > .01) { float up = texture2D(uIN, vIuv).y * 2.0 - 1.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .95), ps * smoothstep(.1, .8, up + (texture2D(uNoise, vIuv * 9.0).b - .5) * 1.2) * .74); } }`,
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
        'attribute vec4 iPos; attribute vec4 iMeta; uniform vec4 uDim[24], uWorld; varying vec2 v; varying float k; void main() { vec4 D = uDim[int(iMeta.x * 255.0 + .5)]; v = vec2(position.x, position.y * 2.0 - 1.0); float r = max(D.x * iPos.w * .95, 1.6); k = D.z > .5 ? .35 : clamp(D.y * iPos.w * .22, .25, .95); vec2 p = (iPos.xz + v * (r + 2.5) - uWorld.x) / uWorld.y * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }',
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
      vPars: `attribute vec2 iId; uniform highp sampler2D uHeight; uniform sampler2D uNrm, uSplatA, uSplatB, uNoise, uFields; ${SNOW_GLSL} uniform vec4 uWorld, uWind, uPlayer; uniform vec3 uCam, uGr; uniform float uTime; varying vec2 vPuv; varying float vF, vDry; varying vec3 vGt; ${NOISE_GLSL} ${CELL_GLSL} float gH(vec2 p) { vec2 g = clamp((p - uWorld.x) / uWorld.z, vec2(0.0), vec2(uWorld.w - 1.001)); ivec2 i = ivec2(g); vec2 f = fract(g); float a = texelFetch(uHeight, i, 0).r, b = texelFetch(uHeight, i + ivec2(1, 0), 0).r, c = texelFetch(uHeight, i + ivec2(0, 1), 0).r, d = texelFetch(uHeight, i + ivec2(1, 1), 0).r; return f.x + f.y < 1.0 ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }`,
      vTransform: `{ float n = uGr.x, st = uGr.y; vec2 base = floor(uCam.xz / st); vec2 id = mod(iId - base, n); vec2 cell = base - n * .5 + id; vec2 h = h22(cell); vec2 p = (cell + h) * st; vec2 uvw = (p - uWorld.x) / uWorld.y; float dist = distance(p, uCam.xz); vec4 nm = textureLod(uNrm, uvw, 0.0), sa = textureLod(uSplatA, uvw, 0.0), sb = textureLod(uSplatB, uvw, 0.0); float green = sa.a + sb.r * .22, dry = sa.b + sb.g * .3 + sa.r * .06; float dens = green + dry; vec3 h3 = h32(cell + 9.7); float y = gH(p); float ok = step(h3.x, dens * .95) * step(nm.b, .06) * step(.7, y); vec2 nn = (nm.xy * 255.0 - 128.0) / 127.0; ok *= step(dot(nn, nn), .16); vec4 smp = textureLod(uSnowMap, uvw, 0.0); ok *= step(smp.g, .3) * step(textureLod(uFields, uvw + .5 / 1024.0, 0.0).a, .3); float gsn = groundSnow(y, smp); ok *= 1.0 - step(.9, gsn) * .8; vF = (1.0 - smoothstep(uGr.z * .62, uGr.z * .97, dist)) * ok; float s = mix(.30, .72, h3.y) * mix(1.05, .95, green) * (1.0 - gsn * .55); vec3 q = transformed * vec3(s * 1.5, s, s * 1.5); float a = h3.z * 6.283; q.xz = vec2(q.x * cos(a) - q.z * sin(a), q.x * sin(a) + q.z * cos(a)); float g = sin(uTime * 2.1 + p.x * .21 + p.y * .17) * .5 + sin(uTime * 5.3 + p.x * .9) * .2; q.xz += uWind.xy * uv.y * uv.y * uWind.z * (.35 + g) * s * .9; vec2 dp = p - uPlayer.xz; float dl = length(dp); float push = (1.0 - smoothstep(.9, 2.3, dl)) * uv.y; q.y *= 1.0 - push * .75; q.xz += dp / max(dl, .1) * push * .45; if (vF < .02) q *= 0.0; transformed = vec3(p.x, y - .03, p.y) + q * mix(.35, 1.0, smoothstep(0.0, .3, vF)); vDry = step(green, dry * (.6 + h3.y)); int cidx = vDry > .5 ? ${A.dry} : ${A.green}; vPuv = cellUV(cidx, uv); float mvv = textureLod(uNoise, p * .017, 0.0).g; vGt = mix(vec3(.5), vec3(1.12), uv.y) * mix(.8, 1.15, mvv) * mix(vec3(1.0), vec3(1.12, 1.0, .82), h3.y); objectNormal = vec3(nn.x, 1.0, nn.y); }`,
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
