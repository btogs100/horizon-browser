// What grows on the island: a painted leaf atlas and the model of every species, built from cards, tubes and fronds.
import * as THREE from 'three';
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
  gum: 0,
  mulga: 1,
  wattle: 2,
  fig: 3,
  treefern: 4,
  palm: 5,
  strap: 6,
  spinifex: 7,
  saltbush: 8,
  daisy: 9,
  dry: 10,
  green: 11,
  norfolk: 12,
  banksia: 13,
  cane: 14,
  canola: 15,
  wheat: 16,
  vine: 17,
  apple: 18,
  jacaranda: 19,
  // cells without gaps share the last row, where they cannot bleed into the cut-out ones
  bark: 20,
  gumbark: 21,
  pale: 22,
  hay: 23,
  solid: 24,
};

export function paintAtlas() {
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
  const leaf = (x, y, len, w, ang, c1, c2, vein, bend = 0) => {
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
    g.bezierCurveTo(w + bend * 0.3, -len * 0.25, w * 0.9 + bend, -len * 0.7, bend, -len);
    g.bezierCurveTo(-w * 0.9 + bend, -len * 0.7, -w + bend * 0.3, -len * 0.25, 0, 0);
    g.fill();
    if (vein) {
      g.strokeStyle = vein;
      g.lineWidth = Math.max(1, w * 0.12);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(bend * 0.4, -len * 0.5, bend, -len * 0.92);
      g.stroke();
    }
    g.restore();
  };
  /** Twigs from the middle outward, for a spray of leaves. */
  const twigs = (n, sp, col, w = 5) => {
    g.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + R() * 0.5,
        l = sp * R.range(0.6, 1.05);
      g.strokeStyle = col;
      g.lineWidth = w;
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
  };
  /** A spray of leaves in a few loose balls around the twigs. */
  const cluster = (c, n, len, w, hue, sat, li, twig, sp = 200) =>
    at(c, () => {
      twigs(9, sp, twig);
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
  /** Blossoms scattered over a cluster that is already painted. */
  const bloom = (c, n, r0, h, s0, l0, sp = 190, petals = 5) =>
    at(c, () => {
      for (let i = 0; i < n; i++) {
        const a = R() * TAU,
          r = Math.sqrt(R()) * sp,
          x = 256 + Math.cos(a) * r,
          y = 256 + Math.sin(a) * r,
          q = r0 * R.range(0.7, 1.3);
        for (let k = 0; k < petals; k++) {
          g.fillStyle = hsl(h + R.range(-6, 6), s0, l0 + R.range(-9, 9));
          g.beginPath();
          g.arc(x + Math.cos(k * 1.257 + a) * q * 0.62, y + Math.sin(k * 1.257 + a) * q * 0.62, q * 0.52, 0, TAU);
          g.fill();
        }
      }
    });
  // gum leaves hang straight down, turn their edges to the sun, and let the sky through
  at(A.gum, () => {
    twigs(11, 214, '#8d7a66', 4);
    for (let c = 0; c < 30; c++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 188,
        x0 = 256 + Math.cos(a) * r,
        y0 = 236 + Math.sin(a) * r * 0.9,
        hue = 72 + R() * 26,
        dk = c / 30;
      for (let i = 0; i < 17; i++) {
        const young = R() < 0.05,
          li = (24 + dk * 11) * R.range(0.78, 1.3);
        leaf(
          x0 + R.range(-34, 34),
          y0 + R.range(-24, 20),
          R.range(36, 62),
          R.range(4.6, 7.4),
          Math.PI + R.range(-0.75, 0.75),
          hsl(young ? 18 : hue, young ? 42 : 19, li * 0.82),
          hsl(young ? 22 : hue + 6, young ? 48 : 24, li * 1.22),
          'rgba(255,240,200,.16)',
          R.range(-11, 11),
        );
      }
    }
  });
  // mulga: thin gray needles that all point up, to lead the rain to the trunk
  at(A.mulga, () => {
    twigs(9, 206, '#5b4a3c', 5);
    for (let i = 0; i < 1500; i++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 204,
        dk = i / 1500;
      g.strokeStyle = hsl(70 + R() * 34, 13 + R() * 9, (22 + dk * 24) * R.range(0.8, 1.2));
      g.lineWidth = R.range(2.4, 4.2);
      const x = 256 + Math.cos(a) * r,
        y = 256 + Math.sin(a) * r,
        q = -Math.PI / 2 + R.range(-0.8, 0.8),
        l = R.range(20, 40);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l);
      g.stroke();
    }
  });
  cluster(A.wattle, 700, 26, 4.4, [82, 26], 30, 28, '#5a4a36', 210);
  bloom(A.wattle, 620, 7.5, 47, 96, 55, 208, 3);
  cluster(A.fig, 640, 38, 14, [92, 26], 40, 20, '#4a3b2b', 214);
  cluster(A.saltbush, 780, 15, 6, [70, 60], 10, 52, '#6b6152', 204);
  cluster(A.banksia, 520, 30, 6, [84, 24], 30, 26, '#4c3d30', 206);
  at(A.banksia, () => {
    // flower spikes like bottle brushes, some fresh and some gone to seed
    for (let k = 0; k < 13; k++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 160,
        x = 256 + Math.cos(a) * r,
        y = 262 + Math.sin(a) * r,
        old = k % 4 === 0;
      g.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        const t = i / 90;
        g.strokeStyle = old ? hsl(24 + R() * 10, 26, 24 + R() * 14) : hsl(36 + R() * 14, 88, 46 + R() * 18);
        g.lineWidth = 3;
        const q = R.range(-1, 1);
        g.beginPath();
        g.moveTo(x, y - t * 52);
        g.lineTo(x + q * 17, y - t * 52 - R.range(2, 9));
        g.stroke();
      }
    }
  });
  cluster(A.apple, 560, 26, 11, [88, 22], 42, 27, '#5a4630', 210);
  at(A.apple, () => {
    for (let i = 0; i < 34; i++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * 176,
        x = 256 + Math.cos(a) * r,
        y = 256 + Math.sin(a) * r;
      g.fillStyle = '#7d1414';
      g.beginPath();
      g.arc(x, y, 14, 0, TAU);
      g.fill();
      g.fillStyle = '#d32f24';
      g.beginPath();
      g.arc(x - 2.5, y - 3, 10.5, 0, TAU);
      g.fill();
      g.fillStyle = '#f0a48c';
      g.beginPath();
      g.arc(x - 5, y - 6, 3, 0, TAU);
      g.fill();
    }
  });
  cluster(A.jacaranda, 240, 24, 5, [88, 24], 32, 30, '#5a4a3a', 206);
  bloom(A.jacaranda, 330, 15, 264, 52, 62, 208);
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
  at(A.treefern, () => {
    // one frond, stem at the bottom: pairs of feathers, each a small fern of its own
    g.lineCap = 'round';
    g.strokeStyle = '#6b5a2e';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(256, 512);
    g.lineTo(256, 10);
    g.stroke();
    for (let i = 0; i < 21; i++) {
      const y = 470 - i * 22,
        t = i / 21,
        L = 236 * Math.pow(Math.sin(Math.min(1, t * 1.25 + 0.16) * Math.PI * 0.62), 0.9) * (1 - t * 0.78);
      for (const s of [-1, 1]) {
        const dx = s * L,
          dy = -L * 0.2;
        g.strokeStyle = hsl(86, 34, 24);
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(256, y);
        g.lineTo(256 + dx, y + dy);
        g.stroke();
        const n = Math.ceil(L / 10);
        for (let k = 1; k <= n; k++) {
          const q = k / n,
            l = 15.5 * (1 - q * 0.78);
          for (const v of [-1, 1]) {
            g.strokeStyle = hsl(82 + R() * 22, 46 + R() * 12, 24 + R() * 18);
            g.lineWidth = 5;
            g.beginPath();
            g.moveTo(256 + dx * q, y + dy * q);
            g.lineTo(256 + dx * q + s * l * 0.4, y + dy * q + v * l * 0.72);
            g.stroke();
          }
        }
      }
    }
  });
  at(A.palm, () => {
    // one frond, stem at the bottom
    g.strokeStyle = '#8a8f4a';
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
        g.strokeStyle = hsl(76 + R() * 22, 38 + R() * 12, 25 + R() * 23);
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(256, y);
        g.quadraticCurveTo(256 + s * L * 0.55, y - 46, 256 + s * L, y - 34 + R.range(-10, 10));
        g.stroke();
      }
    }
  });
  at(A.strap, () => {
    // a bundle of long, saw-edged leaves
    for (let k = 0; k < 7; k++) {
      const x = 76 + k * 60 + R.range(-10, 10),
        w = R.range(26, 36),
        top = R.range(10, 90),
        h = 74 + R() * 18;
      const gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, hsl(h, 34, 19));
      gr.addColorStop(0.48, hsl(h, 40, 36));
      gr.addColorStop(0.52, hsl(h, 30, 20));
      gr.addColorStop(1, hsl(h, 38, 30));
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(256 + (x - 256) * 0.4 - w * 0.6, 512);
      g.bezierCurveTo(x - w, 360, x - w, 180, x, top);
      g.bezierCurveTo(x + w, 180, x + w, 360, 256 + (x - 256) * 0.4 + w * 0.6, 512);
      g.fill();
    }
  });
  at(A.spinifex, () => {
    // a cushion of needles, seen from the side
    g.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {
      const dk = i / 1500,
        a = -Math.PI / 2 + R.range(-1.5, 1.5) * Math.sqrt(R()) * 1.02,
        l = R.range(250, 400) * (1 - Math.abs(a + Math.PI / 2) * 0.1),
        x0 = 256 + R.gauss() * 26,
        x1 = x0 + Math.cos(a) * l * 0.66,
        y1 = 508 + Math.sin(a) * l;
      g.strokeStyle = hsl(44 + R() * 26, 26 + R() * 18, (24 + dk * 34) * R.range(0.8, 1.15));
      g.lineWidth = R.range(2, 3.6);
      g.beginPath();
      g.moveTo(x0, 512);
      g.quadraticCurveTo(x0 + Math.cos(a) * l * 0.2, 512 + Math.sin(a) * l * 0.62, x1, y1);
      g.stroke();
    }
  });
  at(A.daisy, () => {
    // paper daisies: white, pink and yellow, a hand high
    g.lineCap = 'round';
    for (let i = 0; i < 120; i++) {
      const x = 256 + R.gauss() * 104,
        L = R.range(90, 330) * (1 - Math.abs(x - 256) / 700),
        b = R.range(-40, 40),
        fl = i % 5 !== 0;
      g.strokeStyle = hsl(76 + R() * 24, 22, 36 + R() * 18);
      g.lineWidth = fl ? 4 : 8;
      g.beginPath();
      g.moveTo(x, 516);
      g.quadraticCurveTo(x + b * 0.2, 512 - L * 0.6, x + b, 512 - L);
      g.stroke();
      if (!fl) continue;
      const q = R.range(17, 27),
        kind = R();
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU;
        g.fillStyle =
          kind < 0.42 ? hsl(330 + R() * 14, 62, 74 + R() * 10) : kind < 0.72 ? hsl(48, 30, 90) : hsl(46 + R() * 6, 94, 56);
        g.beginPath();
        g.ellipse(x + b + Math.cos(a) * q * 0.6, 512 - L + Math.sin(a) * q * 0.42, q * 0.46, q * 0.24, a, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#d99a1e';
      g.beginPath();
      g.ellipse(x + b, 512 - L, q * 0.36, q * 0.27, 0, 0, TAU);
      g.fill();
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
          g.strokeStyle = hsl(40, 44, 66);
          g.lineWidth = 10;
          g.beginPath();
          g.moveTo(x + b, 512 - L);
          g.lineTo(x + b * 1.12, 512 - L - 34);
          g.stroke();
        }
      }
    });
  tuft(A.dry, 40, 46, 56, true);
  tuft(A.green, 74, 40, 34, false);
  at(A.norfolk, () => {
    // one flat branch: a spine with short, dense twigs on both sides, like a comb
    g.lineCap = 'round';
    g.strokeStyle = '#4a3b2c';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(256, 512);
    g.lineTo(256, 16);
    g.stroke();
    for (let i = 0; i < 34; i++) {
      const y = 470 - i * 13.4,
        t = i / 34,
        L = 214 * Math.pow(1 - t, 0.72) * Math.min(1, (i + 3) / 8);
      for (const s of [-1, 1]) {
        const x1 = 256 + s * L,
          y1 = y - L * 0.42;
        for (let k = 0; k < 3; k++) {
          g.strokeStyle = hsl(112 + R() * 24, 26 + R() * 10, 15 + k * 7 + R() * 6);
          g.lineWidth = 17 - k * 5.6;
          g.beginPath();
          g.moveTo(256, y);
          g.quadraticCurveTo(256 + s * L * 0.6, y - L * 0.14, x1, y1);
          g.stroke();
        }
      }
    }
  });
  at(A.cane, () => {
    // a wall of cane: jointed stems below, long bent leaves above
    g.lineCap = 'round';
    for (let i = 0; i < 34; i++) {
      const x = R.range(18, 494),
        L = R.range(250, 350);
      g.strokeStyle = hsl(48 + R() * 22, 38, 34 + R() * 16);
      g.lineWidth = R.range(11, 16);
      g.beginPath();
      g.moveTo(x, 516);
      g.lineTo(x + R.range(-14, 14), 512 - L);
      g.stroke();
      g.strokeStyle = 'rgba(60,44,20,.5)';
      g.lineWidth = 3;
      for (let k = 1; k < 9; k++) {
        g.beginPath();
        g.moveTo(x - 7, 512 - k * 32);
        g.lineTo(x + 7, 512 - k * 32);
        g.stroke();
      }
    }
    for (let i = 0; i < 230; i++) {
      const x = R.range(0, 512),
        y = R.range(150, 400),
        s = R() < 0.5 ? 1 : -1,
        l = R.range(90, 190),
        dk = i / 230;
      g.strokeStyle = hsl(74 + R() * 24, 42 + R() * 12, (22 + dk * 20) * R.range(0.85, 1.15));
      g.lineWidth = R.range(8, 13);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + s * l * 0.35, y - l * 0.95, x + s * l, y - l * 0.35);
      g.stroke();
    }
  });
  at(A.canola, () => {
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = R.range(16, 496),
        L = R.range(290, 440),
        b = R.range(-26, 26);
      g.strokeStyle = hsl(82 + R() * 20, 34, 28 + R() * 14);
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(x, 516);
      g.quadraticCurveTo(x, 512 - L * 0.6, x + b, 512 - L);
      g.stroke();
      for (let k = 0; k < 24; k++) {
        const t = k / 24;
        g.fillStyle = hsl(50 + R() * 7, 96, 46 + R() * 14);
        g.beginPath();
        g.arc(x + b + R.range(-20, 20) * (1 - t * 0.7), 512 - L - 18 + t * 96, R.range(5, 9), 0, TAU);
        g.fill();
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
  bark(A.bark, '#5d4a3a', '#33261c', '#8a735c', (R2) => g.fillRect(R2() * INK, R2() * INK, R2.range(3, 9), R2.range(30, 120)));
  // smooth gum bark: cream and gray, with long rusty tears where last year's bark came off
  at(A.gumbark, () => {
    g.fillStyle = '#d5cbb8';
    g.fillRect(0, 0, INK, INK);
    for (let i = 0; i < 150; i++) {
      const x = R() * INK,
        y = R() * INK,
        w = R.range(10, 40),
        h = w * R.range(1.6, 5);
      g.fillStyle = ['#ece5d6', '#b9ab98', '#a79a8c', '#c9a78c', '#b98f74', '#dcd6c8'][i % 6];
      g.globalAlpha = R.range(0.35, 0.8);
      g.beginPath();
      for (let k = 0; k <= 9; k++) {
        const a = (k / 9) * TAU,
          r = R.range(0.6, 1.05);
        g.lineTo(x + Math.cos(a) * r * w, y + Math.sin(a) * r * h);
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

/**
 * A gum tree: a smooth trunk that forks, long bent limbs, and at the end of each limb a loose cushion of leaves with sky in between.
 * H = height, fork = where the trunk divides, reach = how far the limbs go out, r = trunk radius, pads = size of the leaf cushions.
 */
function gumtree(m, R, hi, { H, fork, reach, r, pads, n, bark = A.gumbark, tint, leaf, lean = 0.5, flat = 0.56, cards = 9 }) {
  const lx = lean * R.range(0.6, 1.2),
    lz = lean * R.range(-0.7, 0.7),
    f = H * fork;
  m.tube(
    [
      [0, -0.6, 0],
      [lx * 0.25, f * 0.35, -lz * 0.3],
      [lx * 0.5, f * 0.72, lz * 0.5],
      [lx, f, lz],
    ],
    [r * 1.18, r * 0.92, r * 0.8, r * 0.7],
    hi ? 9 : 5,
    bark,
    tint,
    Math.max(1, H / 7),
    1,
  );
  const k0 = R() * TAU;
  for (let i = 0; i < n; i++) {
    const a = k0 + (i / n) * TAU + R.range(-0.3, 0.3),
      up = i / (n - 1),
      out = reach * lerp(1, 0.25, up) * R.range(0.8, 1.15),
      y = lerp(f + (H - f) * 0.36, H - pads * 0.6, Math.pow(up, 0.85)) + R.range(-0.4, 0.4),
      c = [lx + Math.cos(a) * out, y, lz + Math.sin(a) * out],
      kink = [lx + Math.cos(a + 0.25) * out * 0.42, lerp(f, y, 0.46), lz + Math.sin(a + 0.25) * out * 0.42];
    m.tube(
      [[lx, f - r, lz], kink, [lerp(kink[0], c[0], 0.6), lerp(kink[1], c[1], 0.66), lerp(kink[2], c[2], 0.6)], c],
      [r * 0.56, r * 0.38, r * 0.24, r * 0.1],
      hi ? 6 : 3,
      bark,
      tint,
      2,
      1,
    );
    const s = pads * R.range(0.82, 1.18);
    crown(m, R, hi ? cards : 3, [c[0], c[1] + s * 0.12, c[2]], s, A.gum, s * (hi ? 1.62 : 2.5), leaf, flat);
  }
}
/** Leaves that fan out from one point, all the way around. */
function rosette(m, R, hi, at, n, len, w, cell, tint, rise, droop, wind = 0.45, segs = 5) {
  for (let i = 0; i < n; i++) {
    const t = i / n;
    m.frond(
      at,
      i * 2.39996 + R() * 0.2,
      len * R.range(0.88, 1.1),
      w,
      lerp(rise[0], rise[1], t),
      lerp(droop[0], droop[1], t),
      cell,
      tint.map((x) => x * lerp(1.1, 0.72, t)),
      hi ? segs : 3,
      wind,
      0.18,
    );
  }
}

export const MAKE = {
  gum: (m, R, hi) =>
    gumtree(m, R, hi, {
      H: 15,
      fork: 0.34,
      reach: 3.9,
      r: 0.4,
      pads: 1.75,
      n: hi ? 8 : 6,
      tint: rgb(0.94, 0.9, 0.86),
      leaf: rgb(1, 1, 1),
    }),
  // white as a sheet, and never quite straight
  ghostgum: (m, R, hi) =>
    gumtree(m, R, hi, {
      H: 9.4,
      fork: 0.3,
      reach: 3.3,
      r: 0.31,
      pads: 1.35,
      n: hi ? 7 : 5,
      tint: rgb(1.3, 1.28, 1.24),
      leaf: rgb(1.1, 1.2, 0.86),
      lean: 1.0,
      flat: 0.5,
      cards: 7,
    }),
  karri: (m, R, hi) =>
    gumtree(m, R, hi, {
      H: 33,
      fork: 0.62,
      reach: 5,
      r: 0.82,
      pads: 2.7,
      n: hi ? 8 : 6,
      tint: rgb(1.08, 0.99, 0.88),
      leaf: rgb(0.9, 1.06, 0.84),
      lean: 0.4,
      flat: 0.66,
    }),
  // bent by the snow, streaked with pink and olive
  snowgum(m, R, hi) {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + 0.4;
      m.tube(
        [
          [Math.cos(a) * 0.12, -0.4, Math.sin(a) * 0.12],
          [Math.cos(a + 0.7) * 0.5, 1.0, Math.sin(a + 0.7) * 0.5],
          [Math.cos(a) * 1.15, 2.2, Math.sin(a) * 1.15],
          [Math.cos(a - 0.3) * 1.75, 3.7, Math.sin(a - 0.3) * 1.75],
        ],
        [0.27, 0.21, 0.15, 0.05],
        hi ? 7 : 4,
        A.gumbark,
        rgb(1.02, 0.94, 0.84),
        2,
        1,
      );
    }
    for (let i = 0; i < (hi ? 7 : 4); i++) {
      const a = i * 2.39996,
        q = Math.sqrt((i + 0.4) / (hi ? 7 : 4)) * 1.9;
      crown(
        m,
        R,
        hi ? 8 : 3,
        [Math.cos(a) * q, 4.3 - q * 0.42 + (i % 2) * 0.4, Math.sin(a) * q],
        1.15,
        A.gum,
        hi ? 1.75 : 2.6,
        rgb(0.92, 0.98, 0.94),
        0.6,
      );
    }
  },
  paperbark(m, R, hi) {
    m.tube(
      [
        [0, -0.4, 0],
        [0.1, 1.5, 0.05],
        [-0.12, 3.4, 0.1],
        [0.1, 6.2, 0],
      ],
      [0.42, 0.33, 0.27, 0.12],
      hi ? 8 : 5,
      A.pale,
      rgb(1.42, 1.34, 1.22),
      3,
      1,
    );
    limbs(m, hi, [0, 0.06], A.pale, rgb(1.3, 1.24, 1.12), hi ? 5 : 3, 2.8, 6.2, 1.7, 0.12);
    for (let i = 0; i < 4; i++)
      crown(
        m,
        R,
        hi ? 10 : 4,
        [Math.cos(i * 1.7) * 1.15, 5.3 + i * 0.95, Math.sin(i * 1.7) * 1.15],
        1.7,
        A.gum,
        hi ? 1.9 : 3,
        rgb(0.86, 1.02, 0.8),
        0.72,
      );
  },
  // a bottle with a tree stuck in the top
  boab(m, R, hi) {
    m.tube(
      [
        [0, -0.6, 0],
        [0.05, 0.6, 0],
        [0.1, 2.2, 0.05],
        [0.0, 3.8, 0.1],
        [0.05, 5.1, 0.05],
        [0.05, 5.9, 0.05],
      ],
      [1.5, 1.62, 1.74, 1.5, 0.82, 0.4],
      hi ? 16 : 8,
      A.pale,
      rgb(1.0, 0.86, 0.76),
      2,
      2,
      0,
      0.07,
    );
    const n = hi ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R.range(-0.2, 0.2),
        l = R.range(2.2, 3.4),
        y = 5.1 + (i % 3) * 0.3,
        e = [Math.cos(a) * l, y + 2 + (i % 2) * 1.1, Math.sin(a) * l];
      m.tube(
        [
          [Math.cos(a) * 0.3, y, Math.sin(a) * 0.3],
          [Math.cos(a) * l * 0.5, y + 1.05, Math.sin(a) * l * 0.5],
          [Math.cos(a + 0.2) * l * 0.8, y + 1.45, Math.sin(a + 0.2) * l * 0.8],
          e,
        ],
        [0.32, 0.2, 0.12, 0.05],
        hi ? 6 : 3,
        A.pale,
        rgb(0.96, 0.84, 0.74),
      );
      crown(m, R, hi ? 5 : 2, e, 0.85, A.fig, hi ? 1.35 : 2, rgb(1.4, 1.5, 0.9), 0.6);
    }
  },
  mulga(m, R, hi) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.3,
        l = R.range(0.8, 1.35);
      m.tube(
        [
          [Math.cos(a) * 0.05, -0.3, Math.sin(a) * 0.05],
          [Math.cos(a) * l * 0.35, 1.1, Math.sin(a) * l * 0.35],
          [Math.cos(a) * l, 2.9, Math.sin(a) * l],
        ],
        [0.1, 0.075, 0.03],
        hi ? 5 : 3,
        A.bark,
        rgb(0.86, 0.76, 0.7),
      );
      crown(
        m,
        R,
        hi ? 6 : 3,
        [Math.cos(a) * l, 3.0 + (i % 2) * 0.6, Math.sin(a) * l],
        0.95,
        A.mulga,
        hi ? 1.5 : 2.2,
        rgb(1, 1, 1),
        0.72,
      );
    }
  },
  wattle(m, R, hi) {
    m.tube(
      [
        [0, -0.3, 0],
        [0.1, 1.0, 0.05],
        [0, 2.1, 0.1],
      ],
      [0.15, 0.12, 0.08],
      hi ? 6 : 4,
      A.bark,
      rgb(0.86, 0.78, 0.7),
    );
    limbs(m, hi, [0, 0.08], A.bark, rgb(0.84, 0.76, 0.68), hi ? 4 : 3, 1.2, 2.9, 1.0, 0.06);
    crown(m, R, hi ? 26 : 10, [0, 3.0, 0], 1.75, A.wattle, hi ? 1.6 : 2.5, rgb(1, 1, 1), 0.8);
  },
  banksia(m, R, hi) {
    m.tube(
      [
        [0, -0.3, 0],
        [0.25, 0.9, 0.05],
        [0.0, 1.8, 0.2],
        [0.2, 2.7, 0.1],
      ],
      [0.24, 0.19, 0.15, 0.08],
      hi ? 7 : 4,
      A.bark,
      rgb(0.96, 0.9, 0.84),
    );
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39996;
      crown(
        m,
        R,
        hi ? 6 : 3,
        [0.1 + Math.cos(a) * 1.05, 2.8 + (i % 3) * 0.55, 0.1 + Math.sin(a) * 1.05],
        0.9,
        A.banksia,
        hi ? 1.45 : 2.1,
        rgb(1, 1, 1),
        0.66,
      );
    }
  },
  // the big one of the rainforest: roots like walls, and no sky at all
  fig(m, R, hi) {
    m.tube(
      [
        [0, -0.6, 0],
        [0.05, 2.5, 0],
        [0.1, 7.5, 0.05],
      ],
      [0.95, 0.66, 0.42],
      hi ? 10 : 5,
      A.bark,
      rgb(1.12, 1.04, 0.92),
      3,
      2,
      0,
      0.22,
    );
    if (hi)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + 0.2;
        m.tube(
          [
            [Math.cos(a) * 0.35, 2.6, Math.sin(a) * 0.35],
            [Math.cos(a) * 0.9, 0.9, Math.sin(a) * 0.9],
            [Math.cos(a) * 1.9, -0.25, Math.sin(a) * 1.9],
          ],
          [0.16, 0.24, 0.12],
          5,
          A.bark,
          rgb(1.05, 0.98, 0.86),
        );
      }
    limbs(m, hi, [0.1, 0.05], A.bark, rgb(1, 0.94, 0.84), hi ? 6 : 3, 5.2, 10.5, 3.2, 0.24);
    crown(m, R, hi ? 44 : 15, [0, 11, 0], 4.3, A.fig, hi ? 3.1 : 5.2, rgb(1, 1, 1), 0.72);
    crown(m, R, hi ? 14 : 5, [0.4, 13.2, 0.3], 2.4, A.fig, hi ? 2.7 : 4.2, rgb(1.12, 1.14, 0.9), 0.62);
  },
  fern(m, R, hi) {
    const H = 2.9;
    m.tube(
      [
        [0, -0.3, 0],
        [0.06, H * 0.5, 0.02],
        [0.02, H, 0.05],
      ],
      [0.17, 0.13, 0.16],
      hi ? 7 : 4,
      A.bark,
      rgb(0.66, 0.5, 0.38),
      3,
      1,
    );
    rosette(
      m,
      R,
      hi,
      [0.02, H, 0.05],
      hi ? 17 : 9,
      2.5,
      hi ? 1.15 : 1.6,
      A.treefern,
      rgb(1, 1, 1),
      [0.95, -0.1],
      [1.35, 0.95],
      0.4,
    );
  },
  palm(m, R, hi) {
    const H = 8.6;
    m.tube(
      [
        [0, -0.3, 0],
        [0.35, H * 0.35, 0.05],
        [0.85, H * 0.75, 0.1],
        [1.05, H, 0.12],
      ],
      [0.27, 0.17, 0.15, 0.17],
      hi ? 8 : 5,
      A.pale,
      rgb(0.9, 0.82, 0.72),
      6,
      1,
    );
    rosette(m, R, hi, [1.05, H, 0.12], hi ? 19 : 10, 3.5, hi ? 1.2 : 1.7, A.palm, rgb(1, 1, 1), [1.2, -0.5], [1.75, 1.1], 0.55);
    if (hi)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        m.tube(
          [
            [1.05 + Math.cos(a) * 0.16, H - 0.34, 0.12 + Math.sin(a) * 0.16],
            [1.05 + Math.cos(a) * 0.21, H - 0.2, 0.12 + Math.sin(a) * 0.21],
            [1.05 + Math.cos(a) * 0.17, H - 0.05, 0.12 + Math.sin(a) * 0.17],
          ],
          [0.06, 0.125, 0.05],
          6,
          A.solid,
          rgb(0.3, 0.26, 0.09),
        );
      }
  },
  // stands on stilts and carries its leaves in spirals
  pandanus(m, R, hi) {
    m.tube(
      [
        [0, 0.5, 0],
        [0.15, 1.7, 0.05],
        [0, 2.5, 0.1],
      ],
      [0.14, 0.13, 0.12],
      hi ? 7 : 4,
      A.pale,
      rgb(0.92, 0.82, 0.7),
      2,
    );
    for (let i = 0; i < (hi ? 7 : 4); i++) {
      const a = i * (TAU / (hi ? 7 : 4));
      m.tube(
        [
          [0, 1.0, 0],
          [Math.cos(a) * 0.35, 0.5, Math.sin(a) * 0.35],
          [Math.cos(a) * 0.62, -0.2, Math.sin(a) * 0.62],
        ],
        [0.05, 0.045, 0.04],
        3,
        A.pale,
        rgb(0.84, 0.74, 0.62),
      );
    }
    for (const [x, y, z, k] of [
      [0.75, 3.5, 0.2, 1],
      [-0.6, 3.9, 0.5, 1],
      [-0.1, 3.2, -0.8, 0.9],
    ]) {
      m.tube(
        [
          [0, 2.4, 0.1],
          [x * 0.6, (y + 2.4) / 2, z * 0.6],
          [x, y, z],
        ],
        [0.11, 0.09, 0.08],
        hi ? 6 : 3,
        A.pale,
        rgb(0.9, 0.8, 0.68),
      );
      rosette(m, R, hi, [x, y, z], hi ? 12 : 6, 1.7 * k, hi ? 0.5 : 0.8, A.strap, rgb(1, 1, 1), [1.35, 0.1], [1.7, 1.3], 0.35, 4);
    }
  },
  // the tree that says "beach": straight as a flagpole, with branches in rings
  norfolk(m, R, hi) {
    const H = 21;
    m.tube(
      [
        [0, -0.5, 0],
        [0, H * 0.5, 0],
        [0, H, 0],
      ],
      [0.42, 0.25, 0.03],
      hi ? 8 : 4,
      A.bark,
      rgb(0.9, 0.84, 0.8),
      4,
    );
    const L = hi ? 15 : 9;
    for (let k = 0; k < L; k++) {
      const t = k / (L - 1),
        y = lerp(3.2, H - 0.9, t),
        l = lerp(4.4, 0.55, Math.pow(t, 0.92));
      for (let i = 0; i < 6; i++)
        m.frond(
          [0, y, 0],
          (i / 6) * TAU + k * 0.5,
          l,
          l * (hi ? 0.62 : 0.8),
          0.1 + t * 0.4,
          -0.42,
          A.norfolk,
          rgb(1, 1, 1).map((x) => x * lerp(0.76, 1.12, t)),
          hi ? 3 : 1,
          0.16,
          0.1,
        );
    }
  },
  grasstree(m, R, hi) {
    m.tube(
      [
        [0, -0.2, 0],
        [0.03, 0.5, 0],
        [0, 1.0, 0.02],
      ],
      [0.17, 0.15, 0.16],
      hi ? 7 : 4,
      A.bark,
      rgb(0.42, 0.34, 0.3),
    );
    for (let k = 0; k < (hi ? 5 : 3); k++) {
      const a = k * (Math.PI / (hi ? 5 : 3));
      m.card(
        [0, 0.86, 0],
        [0, 1, 0],
        [Math.cos(a), 0, Math.sin(a)],
        A.spinifex,
        2.0,
        1.25,
        rgb(0.82, 1.0, 0.62),
        0.3,
        null,
        0.12,
        [0, 1, 0],
      );
    }
    m.tube(
      [
        [0, 1.0, 0],
        [0.02, 2.2, 0.02],
        [0.05, 3.1, 0.02],
      ],
      [0.025, 0.045, 0.04],
      hi ? 6 : 3,
      A.bark,
      rgb(0.72, 0.6, 0.48),
    );
  },
  spinifex(m, R, hi) {
    for (let k = 0; k < (hi ? 5 : 2); k++) {
      const a = k * (Math.PI / (hi ? 5 : 2)) + 0.2,
        s = 1.42 - (k % 2) * 0.16;
      m.card(
        [0, -0.06, 0],
        [0, 1, 0],
        [Math.cos(a), 0, Math.sin(a)],
        A.spinifex,
        s,
        s * 0.56,
        rgb(1.06, 1.0, 0.84),
        0.16,
        null,
        0,
        [0, 1, 0],
      );
    }
  },
  saltbush(m, R, hi) {
    crown(m, R, hi ? 9 : 4, [0, 0.42, 0], 0.52, A.saltbush, hi ? 0.94 : 1.3, rgb(0.98, 1.02, 1.04), 0.7);
  },
  everlasting(m, R, hi) {
    for (let k = 0; k < (hi ? 4 : 2); k++) {
      const a = k * 0.8 + 0.2,
        o = hi ? 0.36 : 0;
      m.card(
        [Math.cos(k * 1.6) * o, -0.03, Math.sin(k * 1.6) * o],
        [0, 1, 0],
        [Math.cos(a), 0, Math.sin(a)],
        A.daisy,
        1.15,
        0.62,
        rgb(1, 1, 1),
        0.4,
        null,
        0,
        [0, 1, 0],
      );
    }
  },
  drygrass(m, R, hi) {
    for (let k = 0; k < (hi ? 4 : 2); k++) {
      const a = k * 0.8 + 0.1,
        o = hi ? 0.3 : 0;
      m.card(
        [Math.cos(k * 1.6) * o, -0.05, Math.sin(k * 1.6) * o],
        [0, 1, 0],
        [Math.cos(a), 0, Math.sin(a)],
        A.dry,
        1.7,
        1.25,
        rgb(1.04, 1, 0.92),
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
        A.green,
        1.8,
        2.1,
        rgb(1.25, 1.18, 0.86),
        0.45,
        null,
        0,
        [0, 1, 0],
      );
    }
  },
  // built by several million residents, without a permit
  termite(m, R, hi) {
    const n = hi ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        q = i ? R.range(0.22, 0.5) : 0,
        h = i ? R.range(0.9, 1.9) : 2.5,
        r = i ? R.range(0.22, 0.36) : 0.46,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q;
      m.tube(
        [
          [x, -0.3, z],
          [x * 0.96 + 0.05, h * 0.3, z],
          [x * 0.9 - 0.03, h * 0.62, z * 0.95],
          [x * 0.84, h * 0.88, z * 0.9],
          [x * 0.82, h, z * 0.9],
        ],
        [r * 1.25, r, r * 0.86, r * 0.5, r * 0.16],
        hi ? 9 : 5,
        A.solid,
        rgb(0.4, 0.17, 0.085),
        1,
        1,
        0,
        0.16,
      );
    }
  },
  jacaranda(m, R, hi) {
    m.tube(
      [
        [0, -0.4, 0],
        [0.1, 1.6, 0.05],
        [0, 3.0, 0.1],
      ],
      [0.3, 0.24, 0.18],
      hi ? 8 : 4,
      A.bark,
      rgb(0.96, 0.9, 0.86),
    );
    limbs(m, hi, [0, 0.08], A.bark, rgb(0.94, 0.88, 0.84), hi ? 6 : 3, 2.4, 5.4, 2.3, 0.13);
    crown(m, R, hi ? 34 : 13, [0, 5.7, 0], 3.1, A.jacaranda, hi ? 2.3 : 3.7, rgb(1, 1, 1), 0.62);
  },
  apple(m, R, hi) {
    m.tube(
      [
        [0, -0.2, 0],
        [0.04, 0.8, 0],
        [0, 1.6, 0.03],
      ],
      [0.12, 0.1, 0.07],
      hi ? 6 : 4,
      A.bark,
      rgb(0.86, 0.78, 0.7),
    );
    crown(m, R, hi ? 20 : 8, [0, 2.3, 0], 1.3, A.apple, hi ? 1.4 : 2.1, rgb(1, 1, 1), 0.86);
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
