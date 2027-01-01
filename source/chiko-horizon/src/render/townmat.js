// Painted facade tiles (color + data canvases) and the one material that draws every building and street prop.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { M, PAL, SHUTTERS } from '../world/townbuild.js';
import { WET_OUT } from './terrain.js';
import { rng } from '../core/math.js';

const S = 512,
  N = 4;
export function paintTiles() {
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = c.height = S * N;
    return c;
  };
  const cc = mk(),
    cd = mk(),
    C = cc.getContext('2d'),
    D = cd.getContext('2d');
  const R = rng(5);
  D.fillStyle = 'rgb(255,0,128)';
  D.fillRect(0, 0, S * N, S * N);
  const at = (i, fn) => {
    for (const g of [C, D]) {
      g.save();
      g.beginPath();
      g.rect((i % N) * S, Math.floor(i / N) * S, S, S);
      g.clip();
      g.translate((i % N) * S, Math.floor(i / N) * S);
    }
    fn();
    C.restore();
    D.restore();
  };
  /** c = color, t = tint mask (1 takes the wall color), e = glows at night, h = relief height 0..1 */
  const rect = (x, y, w, h, c, t = 0, e = 0, z = 0.5) => {
    C.fillStyle = c;
    C.fillRect(x, y, w, h);
    D.fillStyle = `rgb(${(t * 255) | 0},${(e * 255) | 0},${(z * 255) | 0})`;
    D.fillRect(x, y, w, h);
  };
  const arch = (x, y, w, h, c, t, e, z) => {
    const p = new Path2D();
    p.moveTo(x, y + h);
    p.lineTo(x, y + w / 2);
    p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    p.lineTo(x + w, y + h);
    p.closePath();
    C.fillStyle = c;
    C.fill(p);
    D.fillStyle = `rgb(${(t * 255) | 0},${(e * 255) | 0},${(z * 255) | 0})`;
    D.fill(p);
  };
  const wall = (dirt = 1) => {
    rect(0, 0, S, S, '#f3f1ec', 1, 0, 0.5);
    for (let i = 0; i < 120; i++) {
      const a = R() * 0.08 * dirt,
        r = R.range(14, 110),
        x = R() * S,
        y = R() * S,
        k = R() < 0.55 ? '80,62,44' : '255,255,250';
      const g = C.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${k},${a})`);
      g.addColorStop(1, `rgba(${k},0)`);
      C.fillStyle = g;
      C.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 9; i++) {
      const x = R() * S,
        g = C.createLinearGradient(0, 0, 0, R.range(60, 260));
      g.addColorStop(0, `rgba(70,55,40,${0.08 * dirt})`);
      g.addColorStop(1, 'rgba(70,55,40,0)');
      C.fillStyle = g;
      C.fillRect(x, 0, R.range(4, 22), 400);
    }
    for (let i = 0; i < 700; i++) {
      const v = R.range(118, 138) | 0;
      D.fillStyle = `rgb(255,0,${v})`;
      D.fillRect(R() * S, R() * S, R.range(2, 12), R.range(2, 7));
    }
  };
  const planks = (x, y, w, h, c1, c2, n) => {
    rect(x, y, w, h, c1, 0, 0, 0.36);
    for (let i = 0; i < n; i++) {
      const px = x + (w * i) / n;
      C.fillStyle = c2;
      C.fillRect(px + w / n - 3, y, 3, h);
      C.fillStyle = `rgba(0,0,0,${R() * 0.14})`;
      C.fillRect(px, y, w / n, h);
      D.fillStyle = 'rgb(0,0,60)';
      D.fillRect(px + w / n - 3, y, 3, h);
    }
  };
  const glass = (x, y, w, h, nx, ny, fr) => {
    rect(x, y, w, h, '#27343b', 0, 1, 0.24);
    const g = C.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#5d7986');
    g.addColorStop(0.45, '#2a3a43');
    g.addColorStop(1, '#1b262c');
    C.fillStyle = g;
    C.fillRect(x, y, w, h);
    for (let i = 0; i <= nx; i++) rect(x + (w * i) / nx - 4, y, 8, h, fr, 0, 0, 0.42);
    for (let j = 0; j <= ny; j++) rect(x, y + (h * j) / ny - 4, w, 8, fr, 0, 0, 0.42);
  };
  const frame = (x, y, w, h, b, c = '#f7f3e8') => {
    rect(x - b, y - b, w + b * 2, h + b * 2, c, 0, 0, 0.68);
  };
  // Magenta stands for "the color of this house's shutters". The shader replaces it, so one painting serves sixteen colors.
  const K1 = '#e600e6',
    K2 = '#a600a6',
    K3 = '#6e006e';
  const shutter = (x, y, w, h) => {
    rect(x, y, w, h, K1, 0, 0, 0.72);
    rect(x + 6, y + 8, w - 12, h - 16, K2, 0, 0, 0.6);
    for (let j = 14; j < h - 18; j += 10) rect(x + 8, y + j, w - 16, 5, K1, 0, 0, 0.68);
    rect(x, y + h * 0.5 - 5, w, 10, K1, 0, 0, 0.74);
  };
  /** Two window wings with three panes each, curtains, a stone sill. */
  const wings = (x, y, w, h, rows = 3, fr = '#f2ecdc') => {
    frame(x, y, w, h, 12, '#d9cfba');
    glass(x, y, w, h, 2, rows, fr);
    C.fillStyle = 'rgba(248,240,222,.5)';
    C.beginPath();
    C.moveTo(x + 6, y + 6);
    C.lineTo(x + w * 0.44, y + 6);
    C.quadraticCurveTo(x + w * 0.32, y + h * 0.5, x + 10, y + h * 0.72);
    C.lineTo(x + 6, y + h - 6);
    C.fill();
    C.beginPath();
    C.moveTo(x + w - 6, y + 6);
    C.lineTo(x + w * 0.56, y + 6);
    C.quadraticCurveTo(x + w * 0.68, y + h * 0.5, x + w - 10, y + h * 0.72);
    C.lineTo(x + w - 6, y + h - 6);
    C.fill();
    rect(x + w / 2 - 6, y, 12, h, fr, 0, 0, 0.5);
  };
  const sill = (x, y, w) => rect(x - 26, y, w + 52, 16, '#d2c7b0', 0, 0, 0.88);
  const ironwork = (x, y, w, h) => {
    rect(x, y, w, 7, '#26242a', 0, 0, 0.9);
    rect(x, y + h - 8, w, 8, '#26242a', 0, 0, 0.9);
    for (let i = 0; i <= w / 19; i++) rect(x + i * 19, y, 5, h, '#26242a', 0, 0, 0.86);
    C.strokeStyle = '#26242a';
    C.lineWidth = 4;
    for (let i = 0; i < w / 38 - 1; i++) {
      C.beginPath();
      C.arc(x + 21 + i * 38, y + h * 0.45, 13, 0, 7);
      C.stroke();
    }
  };
  /** Stones around an arch. */
  const voussoirs = (cx, cy, r0, r1, n, c = 'rgba(80,62,44,.42)') => {
    C.strokeStyle = c;
    C.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI;
      C.beginPath();
      C.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      C.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      C.stroke();
    }
  };
  at(M.DOOR, () => {
    wall();
    arch(132, 60, 248, 452, '#d4c9b2', 0, 0, 0.74);
    voussoirs(256, 184, 92, 124, 11);
    for (let j = 0; j < 5; j++) for (const x of [132, 350]) rect(x, 200 + j * 64, 30, 3, '#a99d85', 0, 0, 0.6);
    arch(162, 92, 188, 420, K1, 0, 0, 0.34);
    // glass above the door, planks and panels below
    const p = new Path2D();
    p.moveTo(174, 200);
    p.lineTo(174, 186);
    p.arc(256, 186, 82, Math.PI, 0);
    p.lineTo(338, 200);
    p.closePath();
    C.fillStyle = '#33444c';
    C.fill(p);
    D.fillStyle = 'rgb(0,255,60)';
    D.fill(p);
    for (let i = 1; i < 6; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      C.strokeStyle = K1;
      C.lineWidth = 6;
      C.beginPath();
      C.moveTo(256, 196);
      C.lineTo(256 + Math.cos(a) * 84, 196 + Math.sin(a) * 84);
      C.stroke();
    }
    rect(162, 198, 188, 12, K1, 0, 0, 0.5);
    for (const x of [172, 262]) {
      for (const [y, h] of [
        [222, 90],
        [326, 160],
      ]) {
        rect(x, y, 78, h, K2, 0, 0, 0.26);
        rect(x + 10, y + 10, 58, h - 20, K1, 0, 0, 0.42);
      }
    }
    rect(253, 210, 6, 302, K3, 0, 0, 0.2);
    rect(270, 344, 12, 24, '#d7b45a', 0, 0, 0.9);
    rect(120, 498, 272, 14, '#b5ab97', 0, 0, 0.88);
    rect(414, 150, 34, 8, '#26242a', 0, 0, 0.8);
    rect(420, 158, 24, 42, '#26242a', 0, 0, 0.74);
    rect(424, 166, 16, 28, '#ffdc94', 0, 1, 0.78);
  });
  /** Goods in a lit shop window. */
  const goods = (x, y, w, h, rows, cols, round = false) => {
    const g = C.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#8a6a42');
    g.addColorStop(1, '#3a2814');
    rect(x, y, w, h, '#1c140d', 0, 1, 0.14);
    C.fillStyle = g;
    C.fillRect(x, y, w, h);
    for (let j = 0; j < rows; j++) {
      const yy = y + (h * (j + 1)) / rows - 10;
      rect(x, yy, w, 7, '#b8925c', 0, 0.5, 0.2);
      for (let q = x + 8; q < x + w - 18;) {
        const ww = R.range(13, 28),
          hh = R.range(16, (h / rows) * 0.66);
        if (round) {
          C.fillStyle = R.pick(cols);
          C.beginPath();
          C.ellipse(q + ww / 2, yy - 9, ww / 2, 9 + R() * 7, 0, 0, 7);
          C.fill();
        } else rect(q, yy - hh, ww, hh, R.pick(cols), 0, 0.7, 0.2);
        q += ww + R.range(3, 9);
      }
    }
  };
  const BREAD = ['#d99a4a', '#e8b968', '#b8702f', '#f1dfb4', '#c98238', '#8f5222'],
    WARES = ['#c8352b', '#f2cf3c', '#2f7d4f', '#f1e4c4', '#2a4fa3', '#d98a58', '#e7a294', '#7c2f3a'];
  at(M.SHOP, () => {
    wall();
    rect(12, 62, 488, 450, K1, 0, 0, 0.7);
    rect(12, 62, 488, 8, K2, 0, 0, 0.8);
    rect(28, 78, 456, 8, K2, 0, 0, 0.6);
    goods(34, 152, 172, 258, 3, BREAD, true);
    goods(306, 152, 172, 258, 2, WARES);
    for (const x of [30, 302]) {
      for (const [q, r] of [
        [0, 180],
        [172, 0],
      ])
        rect(x + q, 148, 8, 266, K1, 0, 0, 0.6 + r * 0);
      rect(x, 148, 180, 8, K1, 0, 0, 0.6);
      rect(x, 426, 180, 74, K2, 0, 0, 0.5);
      rect(x + 12, 438, 156, 50, K1, 0, 0, 0.62);
    }
    rect(216, 148, 80, 364, K2, 0, 0, 0.36);
    rect(228, 162, 56, 210, '#4a3a26', 0, 1, 0.2);
    rect(236, 236, 40, 26, '#fbfbf6', 0, 0.6, 0.34);
    rect(228, 388, 56, 104, K1, 0, 0, 0.46);
    rect(284, 366, 8, 34, '#d7b45a', 0, 0, 0.9);
  });
  at(M.CAFE, () => {
    wall();
    rect(10, 70, 492, 442, K1, 0, 0, 0.68);
    rect(24, 86, 464, 426, '#2b1d12', 0, 1, 0.14);
    const g = C.createLinearGradient(0, 86, 0, 512);
    g.addColorStop(0, '#a8763c');
    g.addColorStop(0.6, '#6b4320');
    g.addColorStop(1, '#2e1c0e');
    C.fillStyle = g;
    C.fillRect(24, 86, 464, 426);
    // bottles on shelves, a counter, lamps, and somebody's hat
    for (let j = 0; j < 3; j++) {
      rect(60, 196 + j * 46, 392, 5, '#d0a868', 0, 0.6, 0.2);
      for (let q = 66; q < 440; q += R.range(10, 17))
        rect(
          q,
          168 + j * 46 + R() * 8,
          8,
          28,
          R.pick(['#2f7d4f', '#c8352b', '#f2cf3c', '#dfe9e4', '#7c2f3a', '#d98a58']),
          0,
          0.6,
          0.2,
        );
    }
    rect(24, 356, 464, 18, '#e8d9b8', 0, 0.8, 0.3);
    rect(24, 374, 464, 138, '#5a3318', 0, 0.5, 0.24);
    C.fillStyle = '#ffe7ae';
    for (const x of [90, 200, 312, 422]) {
      C.beginPath();
      C.arc(x, 122, 14, 0, 7);
      C.fill();
    }
    for (let i = 0; i <= 4; i++) rect(18 + i * 116, 86, 12, 426, K1, 0, 0, 0.62);
    rect(18, 138, 476, 9, K1, 0, 0, 0.62);
    rect(18, 440, 476, 72, K2, 0, 0, 0.5);
    for (let i = 0; i < 4; i++) rect(42 + i * 116, 452, 84, 48, K1, 0, 0, 0.62);
  });
  at(M.SASH, () => {
    // two sashes, one above the other, in a painted frame
    wall();
    rect(168, 92, 176, 310, K1, 0, 0, 0.74);
    rect(180, 104, 152, 286, '#f4efe2', 0, 0, 0.66);
    glass(190, 114, 132, 128, 2, 1, '#f4efe2');
    glass(190, 254, 132, 126, 2, 1, '#f4efe2');
    rect(184, 240, 144, 14, '#f4efe2', 0, 0, 0.72);
    C.fillStyle = 'rgba(250,244,230,.55)';
    C.beginPath();
    C.moveTo(192, 118);
    C.lineTo(250, 118);
    C.quadraticCurveTo(222, 250, 194, 330);
    C.fill();
    C.beginPath();
    C.moveTo(320, 118);
    C.lineTo(262, 118);
    C.quadraticCurveTo(290, 250, 318, 330);
    C.fill();
    rect(152, 402, 208, 16, '#e6dcc6', 0, 0, 0.9);
  });
  at(M.LACE, () => {
    // a door onto the balcony, taller than it needs to be
    wall();
    rect(170, 50, 172, 462, K1, 0, 0, 0.76);
    wings(188, 78, 136, 434, 4, '#f4efe2');
    rect(160, 40, 192, 16, '#e6dcc6', 0, 0, 0.92);
  });
  at(M.BLIND, () => {
    // aluminum window with half-closed blinds
    wall(0.35);
    rect(118, 128, 276, 214, '#dfe3e2', 0, 0, 0.7);
    glass(130, 140, 252, 190, 2, 1, '#dfe3e2');
    for (let j = 0; j < 11; j++) rect(136, 146 + j * 10, 116, 5, '#efe9d8', 0, 0.6, 0.3);
    rect(108, 342, 296, 14, '#d2c7b0', 0, 0, 0.86);
  });
  at(M.ARCHWIN, () => {
    wall();
    // two small arches and a column under one big arch
    arch(128, 56, 256, 344, '#d4c9b2', 0, 0, 0.78);
    voussoirs(256, 184, 104, 128, 13);
    arch(150, 80, 212, 320, '#c0b498', 0, 0, 0.6);
    for (const x of [160, 264]) {
      arch(x, 150, 88, 250, '#27343b', 0, 1, 0.22);
      const g = C.createLinearGradient(x, 150, x + 88, 400);
      g.addColorStop(0, 'rgba(140,175,190,.65)');
      g.addColorStop(1, 'rgba(30,40,46,0)');
      C.fillStyle = g;
      C.fillRect(x + 6, 194, 76, 200);
      rect(x + 40, 154, 7, 246, '#5a4030', 0, 0, 0.4);
      for (const y of [236, 318]) rect(x, y, 88, 7, '#5a4030', 0, 0, 0.4);
    }
    C.fillStyle = '#5a4a36';
    C.beginPath();
    C.arc(256, 128, 15, 0, 7);
    C.fill();
    rect(248, 196, 16, 204, '#f1ead8', 0, 0, 0.9);
    rect(242, 188, 28, 12, '#f1ead8', 0, 0, 0.95);
    rect(112, 400, 288, 18, '#d4c9b2', 0, 0, 0.9);
  });
  at(M.WALL, () => wall());
  at(M.BALCONY, () => {
    // a bay of a tower: deep shade, sliding doors, a glass balustrade and somebody's towel
    wall(0.3);
    rect(14, 46, 484, 466, '#8d9498', 0, 0, 0.16);
    const g = C.createLinearGradient(0, 46, 0, 512);
    g.addColorStop(0, '#565f66');
    g.addColorStop(1, '#a9b0b2');
    C.fillStyle = g;
    C.fillRect(14, 46, 484, 466);
    glass(44, 104, 424, 408, 3, 1, '#eef0ee');
    C.fillStyle = 'rgba(250,246,234,.4)';
    C.fillRect(52, 112, 128, 392);
    rect(14, 330, 484, 172, '#9fc4cc', 0, 0.12, 0.8);
    const q = C.createLinearGradient(14, 330, 498, 502);
    q.addColorStop(0, '#b9dbe2');
    q.addColorStop(0.5, '#86acb6');
    q.addColorStop(1, '#a8cbd3');
    C.fillStyle = q;
    C.fillRect(14, 330, 484, 172);
    rect(10, 322, 492, 10, '#f3f4f1', 0, 0, 0.92);
    for (const x of [14, 172, 332, 490]) rect(x, 330, 7, 176, '#f3f4f1', 0, 0, 0.9);
    rect(210, 324, 74, 96, '#e78fa8', 0, 0, 0.94);
    for (let k = 0; k < 4; k++) rect(210, 330 + k * 24, 74, 9, '#f7f4ec', 0, 0, 0.94);
    rect(0, 498, 512, 14, '#f3f4f1', 0.3, 0, 0.96);
  });
  at(M.GLASS, () => {
    // curtain wall
    rect(0, 0, S, S, '#2c4a57', 0, 1, 0.3);
    const g = C.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#8fc0d0');
    g.addColorStop(0.45, '#4b7787');
    g.addColorStop(1, '#234250');
    C.fillStyle = g;
    C.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        C.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '10,30,40'},${0.04 + R() * 0.12})`;
        C.fillRect(i * 128, j * 256, 128, 256);
      }
    for (let i = 0; i <= 4; i++) rect(i * 128 - 4, 0, 8, S, '#dfe5e5', 0, 0, 0.7);
    rect(0, 248, S, 8, '#dfe5e5', 0, 0, 0.66);
    rect(0, 0, S, 34, '#eef0ee', 1, 0, 0.8);
  });
  at(M.GARAGE, () => {
    // roller door
    wall();
    rect(36, 104, 440, 408, '#d9cfba', 0, 0, 0.76);
    rect(52, 120, 408, 392, K1, 0, 0, 0.3);
    for (let j = 0; j < 15; j++) {
      rect(52, 120 + j * 26, 408, 6, K3, 0, 0, 0.16);
      rect(52, 126 + j * 26, 408, 6, K2, 0, 0, 0.3);
    }
    rect(238, 470, 36, 12, '#26242a', 0, 0, 0.6);
  });
  at(M.LOUVER, () => {
    // glass slats, all at the same angle except one
    wall();
    rect(140, 118, 232, 252, K1, 0, 0, 0.74);
    rect(156, 134, 200, 220, '#1f2b31', 0, 1, 0.2);
    for (let j = 0; j < 11; j++) {
      const g = C.createLinearGradient(0, 134 + j * 20, 0, 152 + j * 20);
      g.addColorStop(0, '#c4dde2');
      g.addColorStop(1, '#5a7c86');
      rect(160, 136 + j * 20, 192, 15, '#8fb0b8', 0, 0.6, 0.5);
      C.fillStyle = g;
      C.fillRect(160, 136 + j * 20 + (j === 6 ? 3 : 0), 192, 15);
    }
    rect(252, 134, 8, 220, K1, 0, 0, 0.7);
    rect(126, 370, 260, 14, '#d2c7b0', 0, 0, 0.88);
  });
  at(M.IRON, () => {
    // corrugated iron, in sheets, with nails and a little rust
    rect(0, 0, S, S, '#cfd3d2', 1, 0, 0.5);
    const n = 24,
      w = S / n;
    for (let i = 0; i < n; i++) {
      const g = C.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      g.addColorStop(0, '#8e9594');
      g.addColorStop(0.5, '#ffffff');
      g.addColorStop(1, '#8e9594');
      C.fillStyle = g;
      C.fillRect(i * w, 0, w + 1, S);
      const h = D.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      h.addColorStop(0, 'rgb(255,0,50)');
      h.addColorStop(0.5, 'rgb(255,0,220)');
      h.addColorStop(1, 'rgb(255,0,50)');
      D.fillStyle = h;
      D.fillRect(i * w, 0, w + 1, S);
    }
    for (const y of [128, 384]) {
      C.fillStyle = 'rgba(40,34,30,.3)';
      C.fillRect(0, y, S, 5);
      for (let i = 0; i < n; i += 2) {
        C.fillStyle = 'rgba(60,48,40,.8)';
        C.fillRect(i * w + w / 2 - 2, y - 14, 5, 5);
      }
    }
    for (let i = 0; i < 26; i++) {
      C.fillStyle = `rgba(140,70,34,${0.05 + R() * 0.22})`;
      C.beginPath();
      C.ellipse(R() * S, R() * S, R.range(6, 26), R.range(20, 90), 0, 0, 7);
      C.fill();
    }
  });
  at(M.ROOF, () => {
    rect(0, 0, S, S, '#cfcac0', 1, 0, 0.5);
    for (let i = 0; i < 220; i++) {
      C.fillStyle = `rgba(${R() < 0.6 ? '50,46,42' : '255,252,244'},${R() * 0.1})`;
      C.beginPath();
      C.ellipse(R() * S, R() * S, R.range(10, 90), R.range(8, 40), R() * 3, 0, 7);
      C.fill();
    }
    for (let i = 0; i < 2600; i++) {
      C.fillStyle = `rgba(${R() < 0.5 ? '40,38,36' : '240,238,230'},.22)`;
      C.fillRect(R() * S, R() * S, 3, 3);
    }
  });
  // round clay tiles, no two from the same firing
  at(M.TILES, () => {
    rect(0, 0, S, S, '#7a3a22', 0, 0, 0.1);
    for (let j = 7; j >= 0; j--)
      for (let i = 0; i < 8; i++) {
        const x = i * 64,
          y = j * 64,
          v = R.range(-30, 26),
          pale = R() < 0.16 ? 34 : 0;
        const g = C.createLinearGradient(x, 0, x + 64, 0),
          lo = `rgb(${104 + v},${50 + v * 0.5 + pale * 0.6},${30 + v * 0.4 + pale * 0.7})`;
        g.addColorStop(0, lo);
        g.addColorStop(0.5, `rgb(${212 + v},${122 + v * 0.7 + pale},${80 + v * 0.5 + pale * 1.3})`);
        g.addColorStop(1, lo);
        C.fillStyle = g;
        C.fillRect(x + 2, y, 60, 64);
        C.fillStyle = 'rgba(40,14,6,.5)';
        C.fillRect(x, y + 56, 64, 8);
        const h = D.createLinearGradient(x, 0, x + 64, 0);
        h.addColorStop(0, 'rgb(0,0,40)');
        h.addColorStop(0.5, 'rgb(0,0,230)');
        h.addColorStop(1, 'rgb(0,0,40)');
        D.fillStyle = h;
        D.fillRect(x, y, 64, 58);
        D.fillStyle = 'rgb(0,0,20)';
        D.fillRect(x, y + 58, 64, 6);
      }
    for (let i = 0; i < 26; i++) {
      C.fillStyle = `rgba(92,96,50,${R() * 0.22})`;
      C.beginPath();
      C.ellipse(R() * S, R() * S, R.range(12, 60), R.range(8, 26), 0, 0, 7);
      C.fill();
    }
  });
  at(M.PLANK, () => {
    rect(0, 0, S, S, '#efe6d6', 1, 0, 0.5);
    for (let i = 0; i < 8; i++) {
      C.fillStyle = `rgba(60,40,20,${0.08 + R() * 0.16})`;
      C.fillRect(i * 64, 0, 64, S);
      for (let k = 0; k < 12; k++) {
        C.fillStyle = `rgba(60,38,20,${R() * 0.16})`;
        C.fillRect(i * 64 + R() * 60, R() * S, R.range(1, 3), R.range(60, 300));
      }
      rect(i * 64 + 60, 0, 4, S, '#6a5a48', 1, 0, 0.2);
    }
  });
  const t = new THREE.CanvasTexture(cc);
  t.colorSpace = THREE.SRGBColorSpace;
  const d = new THREE.CanvasTexture(cd);
  d.colorSpace = THREE.NoColorSpace;
  for (const x of [t, d]) {
    x.anisotropy = 8;
    x.flipY = true;
    x.generateMipmaps = true;
    x.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return [t, d];
}
/** Sheet of 16 hand-painted shop signs. Words come from the entry, so another region can hang its own. */
export function paintSigns(words) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  const pal = [
    ['#c7352a', '#fff6dc', '#7a150e'],
    ['#fff6dc', '#2f5f86', '#e8702a'],
    ['#f3c931', '#c7352a', '#a37a0a'],
    ['#2d5a45', '#f3c931', '#142c20'],
    ['#3fa7a5', '#fff6dc', '#1b5654'],
    ['#fff6dc', '#c7352a', '#2d5a45'],
    ['#26406b', '#ffd257', '#101f38'],
    ['#e78fa8', '#26406b', '#a34a66'],
  ];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < 16; i++) {
    const x = (i % 2) * 512,
      y = Math.floor(i / 2) * 128,
      [bg, fg, ln] = pal[(i * 3) % 8];
    g.fillStyle = bg;
    g.fillRect(x, y, 512, 128);
    g.strokeStyle = ln;
    g.lineWidth = 7;
    g.strokeRect(x + 9, y + 9, 494, 110);
    const w = words[i % words.length];
    let fs = 74;
    do {
      g.font =
        i % 3 === 1
          ? `700 ${fs + 6}px "Archivo Narrow", "Arial Narrow", sans-serif`
          : `400 ${fs - 8}px "Bowlby One", "Arial Black", sans-serif`;
      fs -= 3;
    } while (g.measureText(w).width > 440 && fs > 20);
    g.save();
    g.translate(x + 256, y + 68);
    g.fillStyle = ln;
    g.fillText(w, 4, 5);
    g.fillStyle = fg;
    g.fillText(w, 0, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const F_MAP = /* glsl */ `
float raw_ = floor(vQ.x + .5), wm = floor(raw_ / 32.0), mode = raw_ - wm * 32.0; vec4 dt = vec4(0.0, 0.0, .5, 1.0); vec3 tint = uPal[int(vQ.y + .5)]; float glow = 0.0; tWet = uWet * (vWN.y > .6 ? 1.0 : .35); tGloss = 0.0; tAO = 1.0; tN = dot(vWN, vWN) > .01 ? normalize(vWN) : vec3(0.0, 1.0, 0.0); float dist = distance(vWPos, uCam); vec3 bN = vec3(0.0);
if (mode < 15.5) {
  float tl = mode; vec2 cell = vec2(mod(tl, 4.0), 3.0 - floor(tl / 4.0)); vec2 ux = dFdx(vUvT) * .25, uy = dFdy(vUvT) * .25; vec2 f = fract(vUvT) * .984 + .008; vec2 uv = (cell + f) * .25; vec3 cl = textureGrad(uTc, uv, ux, uy).rgb; dt = textureGrad(uTd, uv, ux, uy); vec3 tn = tint; float km = clamp(min(cl.r, cl.b) - cl.g, 0.0, 1.0); if (km > .004 && mode < 11.5) cl = max(cl - vec3(km, 0.0, km), 0.0) + uShut[int(clamp(floor((vQ.w + .5) / 16.0), 0.0, 15.0))] * km * 1.25;
  if (vQ.z < 253.5 && vUvT.y < .3) { float b = 1.0 - smoothstep(.255, .27, vUvT.y); tn = mix(tn, uPal[int(vQ.z + .5)], b); }
  cl = mix(cl, cl * tn * 1.12, dt.r); if (mode < 11.5 && dt.r > .05) cl = mix(cl, cl * wallTex(wm, vUvT * vec2(3.2, 3.5), vQ.w), dt.r); if (mode == 14.0) cl *= mix(vec3(1.0), tint * 1.25, .4); diffuseColor.rgb = cl;
  if (dt.g > .02) { vec2 id = floor(vUvT); float r = h21(id + vQ.w * 3.7 + floor(vWPos.y / 3.5) * 5.1); float on = step(r, mode == 2.0 ? .9 : .5) * step(.3, uNight); vec3 warm = mix(vec3(1.0, .62, .26), vec3(.75, .86, 1.0), step(.44, r)); glow = dt.g * on; totalEmissiveRadiance += warm * dt.g * on * uNight * (mode == 1.0 || mode == 2.0 ? 1.4 : .85) * (cl * 1.6 + .16); if (on < .5 || mode > 2.5) tGloss = dt.g; }
  if (dist < 70.0) { vec2 e = vec2(1.6 / 2048.0, 0.0); float h1 = textureGrad(uTd, uv + e.xy, ux, uy).b - dt.b, h2 = textureGrad(uTd, uv + e.yx, ux, uy).b - dt.b; vec3 T = normalize(dFdx(vWPos) * dFdy(vUvT).y - dFdy(vWPos) * dFdx(vUvT).y + 1e-6), B = normalize(cross(tN, T)); float hand = sign(dot(B, dFdy(vWPos) * dFdx(vUvT).x - dFdx(vWPos) * dFdy(vUvT).x) + 1e-6); float k = 1.5 * (1.0 - dist / 70.0); vec3 pN = tN - (T * h1 + B * hand * h2) * k; float pl = dot(pN, pN); if (pl > .01 && pl < 100.0) tN = pN / sqrt(pl); tAO = mix(1.0, .62 + dt.b * .6, .8); }
} else if (mode < 16.5) { vec3 fc = tint; if (vQ.z > 253.5 && vQ.z < 254.5) { float aw = fwidth(vUvT.x); fc = mix(mix(vec3(.92, .90, .84), tint, smoothstep(.5 - aw, .5 + aw, abs(fract(vUvT.x) - .5) * 2.0)), mix(vec3(.92, .90, .84), tint, .5), smoothstep(.3, .9, aw)); } diffuseColor.rgb = fc * (.86 + .22 * texture2D(uNoise, vWPos.xz * .13 + vWPos.y * .21).r); }
else if (mode < 17.5) { vec4 a = textureGrad(uGA, vec3(vWPos.xz / 3.1, 10.0), dFdx(vWPos.xz) / 3.1, dFdy(vWPos.xz) / 3.1); vec4 nzz = texture2D(uNoise, vWPos.xz / 23.0); diffuseColor.rgb = a.rgb * a.rgb * (.8 + .4 * nzz.r); tGloss = .25; if (vQ.y > 21.5 && vQ.y < 22.5) { vec4 gr = textureGrad(uGA, vec3(vWPos.xz / 3.6, 3.0), dFdx(vWPos.xz) / 3.6, dFdy(vWPos.xz) / 3.6), dr = textureGrad(uGA, vec3(vWPos.xz / 3.6, 2.0), dFdx(vWPos.xz) / 3.6, dFdy(vWPos.xz) / 3.6); diffuseColor.rgb = mix(gr.rgb * gr.rgb, dr.rgb * dr.rgb, smoothstep(.35, .7, nzz.g)); tGloss = 0.0; } }
else if (mode < 18.5) { diffuseColor.rgb = tint; totalEmissiveRadiance += tint * uNight * 7.0; }
else if (mode < 19.5) {
  if (vQ.w > 5.5) { vec2 g = vec2(fract(vUvT.x) - .5, vUvT.y); float edge = .42 + .3 * abs(g.x) * 2.0 * abs(g.x) * 2.0 - .1 * cos(vUvT.x * 25.13); vec2 q = fract(g * vec2(6.0, 4.0)) - .5; float hole = step(length(q), .3), ring = step(abs(length(g - vec2(0.0, .72)) - .17), .035); if (g.y < edge * .8 && dist < 140.0) discard; if (hole > .5 && ring < .5 && g.y < .93 && g.y > edge * .8 + .07 && dist < 70.0) discard; diffuseColor.rgb = tint; }
  else if (vQ.w > 4.5) { vec2 g = vec2(fract(vUvT.x * 5.0) - .5, vUvT.y); float r = .16 + .15 * sin(g.y * 6.2831853 * 1.0 + 4.4) * step(g.y, .86); float k = step(abs(g.x), r) + step(.86, g.y) + step(g.y, .08); if (k < .5 && dist < 130.0) discard; diffuseColor.rgb = tint * (.62 + .45 * sqrt(max(0.0, 1.0 - 9.0 * g.x * g.x))); }
  else if (vQ.w > 3.5) { // washing: shirts, sheets and socks on a line
    float n = floor(vUvT.x), hk = h21(vec2(n, 3.0)); vec2 q = vec2(fract(vUvT.x) - .5, vUvT.y); float wire = step(.975, q.y); float wd = .28 + .2 * h21(vec2(n, 5.0)), ln = 1.0 - (.42 + .5 * h21(vec2(n, 9.0))); float in1 = step(abs(q.x), wd) * step(ln, q.y); if (hk < .3) in1 *= 1.0 - step(q.y, mix(ln, 1.0, .55)) * step(abs(q.x), .05); if (wire < .5 && (in1 < .5 || hk > .88)) discard; vec3 cc = hk < .22 ? vec3(.86, .85, .80) : hk < .4 ? vec3(.50, .66, .82) : hk < .55 ? vec3(.80, .32, .28) : hk < .7 ? vec3(.88, .70, .30) : hk < .8 ? vec3(.82, .84, .88) : vec3(.36, .55, .42); if (hk > .4 && hk < .55) cc = mix(cc, vec3(.88), step(.5, fract(q.y * 7.0))); diffuseColor.rgb = wire > .5 ? vec3(.12) : cc * (.8 + .3 * q.y); }
  else if (vQ.w > 2.5) { vec2 g = vUvT * vec2(11.0, 1.0); float bar = abs(fract(g.x) - .5) * 2.0; float k = step(.8, bar) + step(.93, vUvT.y) + step(vUvT.y, .05); if (k < .5 && dist < 110.0) discard; diffuseColor.rgb = tint; }
  else if (vQ.w > 1.5) { // pennants in the colors of one country or the other
    float n = floor(vUvT.x); vec2 q = vec2(fract(vUvT.x) - .5, vUvT.y); float wire = step(.955, q.y); if (wire < .5 && (abs(q.x) > q.y * .46 || q.y > .955)) discard; float k = mod(n, 3.0); vec3 fl = k < 1.0 ? tint : k < 2.0 ? vec3(.86, .5, .03) : vec3(.88, .87, .82); diffuseColor.rgb = wire > .5 ? vec3(.05) : fl; totalEmissiveRadiance += (1.0 - wire) * fl * uSunCol * .02; }
  else if (vQ.w > .5) { // wooden railing with crossed braces
    vec2 g = vec2(fract(vUvT.x), vUvT.y); float x1 = abs(g.y - g.x), x2 = abs(g.y - (1.0 - g.x)); float k = step(.9, g.y) + step(g.y, .1) + step(g.x, .05) + step(.95, g.x) + step(x1, .055) + step(x2, .055); if (k < .5 && dist < 130.0) discard; diffuseColor.rgb = tint * (.8 + .4 * texture2D(uNoise, vWPos.xz * .8 + vWPos.y * .3).r); }
  else { // a string of warm bulbs
    vec2 q = vec2(fract(vUvT.x) - .5, vUvT.y); float bulb = length(q * vec2(1.55, 1.0) - vec2(0.0, .62)); float wire = step(.93, q.y) + step(abs(q.x), .02) * step(.72, q.y); if (wire < .5 && bulb > .22) discard; if (wire > .5 && bulb > .2) diffuseColor.rgb = vec3(.03); else { diffuseColor.rgb = vec3(.95, .82, .55); totalEmissiveRadiance += vec3(1.0, .66, .28) * (.12 + uNight * 5.5) * smoothstep(.24, .05, bulb); } }
}
else if (mode < 20.5) { diffuseColor.rgb = tint * .8; tGloss = .3; }
else if (mode < 21.5) { vec2 w = texture2D(uNoise, vWPos.xz / 5.0 + uTime * .02).rb - texture2D(uNoise, vWPos.xz / 7.0 - uTime * .017).br; tN = normalize(vec3(w.x * .25, 1.0, w.y * .25)); diffuseColor.rgb = vec3(.03, .42, .50) * (.8 + w.x); tWet = 1.0; tGloss = .9; totalEmissiveRadiance += vec3(.02, .35, .42) * uNight; }
else if (mode < 22.5) { vec2 cell = vec2(mod(vQ.w, 2.0), 7.0 - floor(vQ.w / 2.0)); if (vQ.z > 253.5 && vQ.z < 254.5) { vec2 g = vUvT * vec2(9.0, 7.0); vec2 id = floor(g); vec3 h = h32(id + vQ.w); float r = length(fract(g) - .5); vec3 fr = h.x < .25 ? vec3(.78, .10, .05) : h.x < .5 ? vec3(.90, .42, .03) : h.x < .75 ? vec3(.30, .45, .07) : vec3(.86, .68, .12); diffuseColor.rgb = mix(vec3(.16, .09, .05), fr * (.7 + h.y * .5) * (1.15 - r), step(r, .46)); } else { diffuseColor.rgb = texture2D(uSg, (cell + clamp(vUvT, 0.0, 1.0)) * vec2(.5, .125)).rgb; totalEmissiveRadiance += diffuseColor.rgb * uNight * .35; } }
else if (mode > 23.5) { diffuseColor.rgb = mix(tint, vec3(1.0), .35); totalEmissiveRadiance += tint * tint * (.35 + uNight * 6.0); }
else { vec2 g = vUvT * 9.0; float a = h21(floor(g) + vQ.w), b = texture2D(uNoise, vUvT * .37 + vQ.w * .11).a; if (b + (1.0 - length(vUvT - .5) * 1.7) * .7 < .72 + a * .25) discard; diffuseColor.rgb = mix(vec3(.06, .13, .03), a > .42 ? tint : vec3(.13, .26, .06), .75) * (.6 + b * .7); }
diffuseColor.rgb *= mix(1.0, .74, tWet);
{ float ps = thingSnow(vWPos.y); if (ps > .01 && mode != 18.0 && mode != 24.0 && mode != 21.0) { float up = smoothstep(.3, .62, vWN.y); float walk = mode > 16.5 && mode < 17.5 ? .5 : 1.0; float edge = texture2D(uNoise, vWPos.xz * .23).b; float k = up * smoothstep(.35, .75, ps * (.72 + walk * .4) + (edge - .5) * .5) * (walk < .9 ? .72 : 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.87, .905, .965), k); tWet *= 1.0 - k; tN = normalize(mix(tN, vec3(0.0, 1.0, 0.0), k * .5)); } }`;
export function townMaterial(signs) {
  const [tc, td] = paintTiles();
  const pal = PAL.map((h) => new THREE.Color(h));
  while (pal.length < 48) pal.push(new THREE.Color('#888'));
  const noise = `float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }`;
  /** Wall materials, drawn in meters and faded out before they flicker. */
  const walls = /* glsl */ `
float aaK(float f) { return 1.0 - smoothstep(.22, .55, f); }
vec3 wallTex(float w, vec2 p, float sd) {
  vec2 fw = max(fwidth(p), vec2(1e-4)); float n = texture2D(uNoise, p * .11 + sd * .013).r, n2 = texture2D(uNoise, p * .9 + sd * .1).b; vec3 c = vec3(.82 + n * .34);
  if (w < .5) return c * (.94 + n2 * .12);
  if (w < 1.5) { vec2 b = vec2(.235, .078); float k = aaK(max(fw.x / b.x, fw.y / b.y)); vec2 g = p / b; g.x += mod(floor(g.y), 2.0) * .5; vec2 id = floor(g), f = fract(g); float m = step(.055, f.x) * step(f.x, .945) * step(.14, f.y) * step(f.y, .9); float r = h21(id + sd); vec3 br = vec3(.72 + r * .5) * mix(vec3(1.0), vec3(1.12, .9, .82), step(.8, h21(id + 7.0))); return c * mix(vec3(.94), mix(vec3(1.22, 1.18, 1.1), br, m), k); }
  if (w < 2.5) { float k = aaK(max(fw.x / .5, fw.y / .3)); vec2 g = p / vec2(.86, .4375); g.x += mod(floor(g.y), 2.0) * .5; vec2 id = floor(g), f = fract(g); vec2 e = min(f, 1.0 - f) * vec2(.86, .4375); float m = smoothstep(.006, .026, min(e.x, e.y)); return c * mix(vec3(.98), vec3(mix(.76, 1.0, m) * (.93 + .13 * h21(id + sd))) * (.95 + n2 * .1), k); }
  if (w < 3.5) { float y = p.y / .19, f = fract(y), k = aaK(fw.y / .19); float lap = 1.0 - smoothstep(0.0, .12, f) * .0 - (1.0 - smoothstep(0.0, .16, f)) * .42; return c * mix(vec3(.96), vec3(lap * (.94 + .1 * f)) * (.94 + .1 * h21(vec2(floor(y), sd))), k); }
  if (w < 4.5) { float k = aaK(max(fw.x / .7, fw.y / .4)), row = floor(p.y / .4), wd = .55 + .5 * h21(vec2(row, sd)); vec2 g = vec2(p.x / wd + h21(vec2(row, sd + 3.0)), p.y / .4), id = floor(g), f = fract(g); vec2 e = min(f, 1.0 - f) * vec2(wd, .4); float m = smoothstep(.008, .03, min(e.x, e.y) + (n2 - .5) * .02); float r = h21(id + sd); vec3 st = vec3(.74 + r * .44) * mix(vec3(1.05, .98, .9), vec3(.95, 1.0, 1.05), h21(id + 9.0)) * (.88 + n2 * .28); return c * mix(vec3(.96), mix(vec3(.66, .62, .56), st, m), k); }
  if (w < 5.5) { // old plaster: faded, stained, and gone in places
    vec2 q = p * .16 + sd * .031; float bare = smoothstep(.60, .66, texture2D(uNoise, q).g * .7 + texture2D(uNoise, q * 3.1).r * .3); vec2 b = vec2(.235, .078); float k = aaK(max(fw.x / b.x, fw.y / b.y)); vec2 g = p / b; g.x += mod(floor(g.y), 2.0) * .5; vec2 f = fract(g); float m = step(.055, f.x) * step(f.x, .945) * step(.14, f.y) * step(f.y, .9); vec3 br = mix(vec3(.82, .70, .60), mix(vec3(.95, .88, .78), vec3(.82, .56, .42) * (.8 + .5 * h21(floor(g) + sd)), m), k); vec3 pl = c * mix(vec3(.9, .88, .86), vec3(1.06), n2) * (.86 + .28 * texture2D(uNoise, vec2(p.x * .5, p.y * .06) + sd * .1).r); return mix(pl, br, bare); }
  if (w < 6.5) { float x = p.x / .34, f = fract(x), k = aaK(fw.x / .34); float bt = smoothstep(.02, .06, f) * smoothstep(.2, .16, f); vec3 g = vec3(.86 + .2 * h21(vec2(floor(x), sd)) + .24 * bt - .3 * smoothstep(.2, .23, f) * smoothstep(.29, .25, f)); return c * mix(vec3(.96), g * (.84 + .32 * texture2D(uNoise, vec2(p.x * 1.4, p.y * .09)).b), k); }
  { float x = p.x / .076, k = aaK(fw.x / .076), q = .5 + .5 * cos(x * 6.2831853); float rust = smoothstep(.62, .8, texture2D(uNoise, p * .13 + sd * .07).g) * .5, seam = 1.0 - (1.0 - smoothstep(0.0, .03, abs(fract(p.y / 1.75) - .5))) * .3; vec3 m = c * seam * mix(1.0, .74 + .4 * q, k); return mix(m, m * vec3(1.0, .56, .34), rust); }
}`;
  return enhance(new THREE.MeshLambertMaterial({ side: THREE.FrontSide }), {
    uniforms: {
      uTc: { value: tc },
      uTd: { value: td },
      uSg: { value: signs },
      uPal: { value: pal },
      uShut: { value: SHUTTERS.map((h) => new THREE.Color(h)) },
    },
    vPars:
      'attribute vec2 aUv; attribute vec4 aQ; varying vec2 vUvT; flat varying vec4 vQ; varying vec3 vWN; uniform float uTime; uniform vec4 uWind;',
    vTransform:
      'vUvT = aUv; vQ = aQ; vWN = normal; if (aQ.x > 18.5 && aQ.x < 19.5 && (aQ.w < .5 || aQ.w > 1.5 && aQ.w < 2.5 || aQ.w > 3.5 && aQ.w < 4.5)) { float k = (1.0 - aUv.y); transformed.xz += uWind.xy * k * uWind.z * (.5 + .5 * sin(uTime * 4.0 + position.x + position.z * 1.3)) * .5; }',
    fPars: `precision highp sampler2DArray; uniform sampler2DArray uGA; uniform sampler2D uTc, uTd, uSg, uNoise; uniform vec3 uPal[48], uShut[16]; varying vec2 vUvT; flat varying vec4 vQ; varying vec3 vWN; vec3 tN; float tAO, tWet, tGloss; ${noise} ${walls}`,
    fMap: '',
    fEmissive: F_MAP,
    fNormal: '',
    ao: 'tAO',
    fLight: '',
    fOut: WET_OUT,
    key: 'town',
    onShader: (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_lambert_fragment>',
        '{ normal = normalize((viewMatrix * vec4(tN, 0.0)).xyz); if (!gl_FrontFacing) normal = -normal; }\n#include <lights_lambert_fragment>',
      );
    },
  });
}
