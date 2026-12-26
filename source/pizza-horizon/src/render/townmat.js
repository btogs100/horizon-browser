// Painted facade tiles (color + data canvases) and the one material that draws every building and street prop.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { M, PAL } from '../world/townbuild.js';
import { WET_OUT } from './terrain.js';
import { rng } from '../core/math.js';

const S = 512,
  N = 4;
function paint() {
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
  const wall = () => {
    rect(0, 0, S, S, '#f3f1ec', 1, 0, 0.5);
    for (let i = 0; i < 120; i++) {
      const a = R() * 0.11,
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
      g.addColorStop(0, 'rgba(70,55,40,.09)');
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
  const shutters = (x, y, w, h, c1, c2) => {
    rect(x, y, w, h, c1, 0, 0, 0.62);
    for (let j = 8; j < h - 8; j += 11) {
      rect(x + 7, y + j, w - 14, 5, c2, 0, 0, 0.48);
    }
  };
  /** Two sashes that slide past each other, with a wooden frame. */
  const sash = (x, y, w, h, fr = '#f4efe2', curtain = true) => {
    frame(x, y, w, h, 15, fr);
    glass(x, y, w, h, 1, 0, fr);
    if (curtain) {
      C.fillStyle = 'rgba(240,226,196,.55)';
      C.fillRect(x + 8, y + 8, w * 0.2, h - 16);
      C.fillRect(x + w - 8 - w * 0.2, y + 8, w * 0.2, h - 16);
    }
    rect(x, y + h * 0.5 - 6, w, 12, fr, 0, 0, 0.5);
    rect(x + w / 2 - 4, y, 8, h * 0.5, fr, 0, 0, 0.42);
    rect(x - 22, y + h + 10, w + 44, 16, fr, 0, 0, 0.85);
    rect(x - 20, y - 30, w + 40, 20, fr, 0, 0, 0.82);
  };
  at(M.DOOR, () => {
    wall();
    rect(140, 60, 232, 452, '#f0ead9', 0, 0, 0.72);
    rect(158, 78, 196, 60, '#2c3b42', 0, 1, 0.28);
    for (let i = 1; i < 4; i++) rect(158 + i * 49 - 3, 78, 6, 60, '#f0ead9', 0, 0, 0.5);
    rect(158, 150, 196, 362, '#5b3a24', 0, 0, 0.36);
    rect(182, 172, 148, 130, '#2f3d44', 0, 1, 0.24);
    rect(252, 172, 8, 130, '#5b3a24', 0, 0, 0.42);
    for (const x of [178, 262]) {
      rect(x, 330, 72, 150, '#6d4830', 0, 0, 0.5);
      rect(x + 10, 342, 52, 126, '#57371f', 0, 0, 0.32);
    }
    rect(330, 318, 12, 26, '#d7b45a', 0, 0, 0.9);
    rect(120, 496, 272, 16, '#a9a294', 0, 0, 0.85);
    rect(404, 150, 36, 56, '#241f1b', 0, 0, 0.7);
    rect(411, 160, 22, 34, '#ffdc94', 0, 1, 0.75);
  });
  /** Goods in a lit shop window. */
  const goods = (x, y, w, h, rows, cols) => {
    const g = C.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#7a5832');
    g.addColorStop(1, '#33220f');
    rect(x, y, w, h, '#1c140d', 0, 1, 0.14);
    C.fillStyle = g;
    C.fillRect(x, y, w, h);
    for (let j = 0; j < rows; j++) {
      const yy = y + (h * (j + 1)) / rows - 10;
      rect(x, yy, w, 7, '#94693a', 0, 0.5, 0.2);
      for (let q = x + 8; q < x + w - 18;) {
        const ww = R.range(11, 26),
          hh = R.range(18, (h / rows) * 0.72);
        rect(q, yy - hh, ww, hh, R.pick(cols), 0, 0.7, 0.2);
        q += ww + R.range(3, 10);
      }
    }
  };
  const PRODUCE = ['#c94a2c', '#e0a32e', '#8c9b45', '#f1e4c4', '#5d7f96', '#a8643f', '#d8b48a', '#7a3b2c'];
  at(M.SHOP, () => {
    wall();
    rect(12, 70, 488, 442, '#e9e1cd', 0, 0, 0.7);
    rect(24, 82, 464, 60, '#2c3b42', 0, 1, 0.3);
    for (let i = 1; i < 6; i++) rect(24 + i * 77 - 3, 82, 6, 60, '#e9e1cd', 0, 0, 0.55);
    goods(24, 156, 176, 250, 2, PRODUCE);
    goods(312, 156, 176, 250, 2, PRODUCE);
    rect(24, 418, 176, 94, '#8b6a45', 0, 0, 0.56);
    rect(312, 418, 176, 94, '#8b6a45', 0, 0, 0.56);
    for (const x of [36, 324]) rect(x, 430, 152, 70, '#76573a', 0, 0, 0.42);
    rect(212, 156, 88, 356, '#4b2f1c', 0, 0, 0.3);
    rect(222, 170, 68, 210, '#3b2f22', 0, 1, 0.2);
    rect(228, 250, 40, 24, '#f4e9cf', 0, 0.6, 0.34);
    rect(280, 380, 9, 30, '#d7b45a', 0, 0, 0.9);
  });
  at(M.DINER, () => {
    wall();
    rect(10, 96, 492, 416, '#c9ced0', 0, 0, 0.7);
    for (let i = 0; i < 5; i++) rect(10, 430 + i * 17, 492, 5, '#9aa3a8', 0, 0, 0.5);
    goods(26, 112, 300, 296, 1, ['#d9d2c0', '#c94a2c']);
    // booths, a counter and a row of hanging lamps
    rect(26, 330, 300, 78, '#9c3527', 0, 0.45, 0.3);
    for (let i = 0; i < 4; i++) rect(34 + i * 74, 292, 58, 46, '#b8422f', 0, 0.55, 0.36);
    C.fillStyle = '#ffe7ae';
    for (const x of [70, 146, 222, 298]) {
      C.beginPath();
      C.arc(x, 176, 13, 0, 7);
      C.fill();
    }
    for (let i = 1; i < 3; i++) rect(26 + i * 100 - 4, 112, 8, 296, '#c9ced0', 0, 0, 0.5);
    rect(350, 112, 136, 400, '#b7bdc0', 0, 0, 0.5);
    rect(366, 128, 104, 250, '#3a2a1c', 0, 1, 0.2);
    rect(366, 128, 104, 60, '#ff6a5a', 0, 1, 0.24);
  });
  at(M.SASH, () => {
    wall();
    sash(76, 128, 150, 250);
    sash(286, 128, 150, 250);
  });
  at(M.TALL, () => {
    wall();
    sash(172, 84, 168, 330);
  });
  at(M.WIDE, () => {
    wall();
    rect(40, 74, 432, 354, '#4a4640', 0, 0, 0.6);
    glass(54, 88, 404, 326, 6, 5, '#4a4640');
    for (let i = 0; i < 9; i++) {
      C.fillStyle = R() < 0.5 ? 'rgba(200,214,214,.32)' : 'rgba(20,26,30,.4)';
      C.fillRect(58 + R.int(0, 5) * 67.3, 92 + R.int(0, 4) * 65.2, 60, 58);
    }
    rect(28, 428, 456, 20, '#bdb5a4', 0, 0, 0.86);
    rect(28, 50, 456, 24, '#8a5a45', 0, 0, 0.8);
  });
  at(M.ARCHWIN, () => {
    wall();
    arch(140, 62, 232, 356, '#cdbda4', 0, 0, 0.74);
    for (let i = 0; i < 11; i++) {
      C.strokeStyle = 'rgba(70,45,32,.5)';
      C.lineWidth = 3;
      const a = Math.PI + (i / 10) * Math.PI;
      C.beginPath();
      C.moveTo(256 + Math.cos(a) * 92, 178 + Math.sin(a) * 92);
      C.lineTo(256 + Math.cos(a) * 116, 178 + Math.sin(a) * 116);
      C.stroke();
    }
    arch(164, 88, 184, 330, '#26343c', 0, 1, 0.26);
    const g = C.createLinearGradient(164, 88, 348, 418);
    g.addColorStop(0, 'rgba(130,165,180,.6)');
    g.addColorStop(1, 'rgba(30,40,46,0)');
    C.fillStyle = g;
    C.fillRect(172, 140, 168, 270);
    rect(252, 92, 8, 326, '#efe8d6', 0, 0, 0.42);
    for (const y of [180, 296]) rect(164, y, 184, 9, '#efe8d6', 0, 0, 0.42);
    rect(130, 418, 252, 18, '#cdbda4', 0, 0, 0.85);
  });
  at(M.WALL, () => wall());
  at(M.CHALET, () => {
    wall();
    rect(120, 60, 272, 452, '#5a4334', 0, 0, 0.66);
    glass(140, 80, 232, 432, 2, 3, '#7a5636');
    C.fillStyle = 'rgba(255,214,150,.25)';
    C.fillRect(146, 86, 220, 420);
    shutters(44, 70, 66, 420, '#8a4030', '#6b2f22');
    shutters(402, 70, 66, 420, '#8a4030', '#6b2f22');
    // a heart cut into each shutter
    for (const x of [77, 435]) {
      C.fillStyle = '#2a1a12';
      C.beginPath();
      C.arc(x - 7, 120, 8, 0, 7);
      C.arc(x + 7, 120, 8, 0, 7);
      C.moveTo(x - 15, 124);
      C.lineTo(x, 144);
      C.lineTo(x + 15, 124);
      C.fill();
    }
  });
  at(M.DOCK, () => {
    wall();
    rect(26, 88, 460, 424, '#6b655c', 0, 0, 0.66);
    rect(44, 106, 424, 406, '#7d8386', 0, 0, 0.36);
    for (let j = 0; j < 19; j++) rect(44, 106 + j * 21.4, 424, 5, '#5c6265', 0, 0, 0.24);
    for (let i = 0; i < 4; i++) rect(80 + i * 98, 190, 58, 30, '#33424a', 0, 1, 0.3);
    rect(44, 470, 424, 14, '#e0b23c', 0, 0, 0.44);
    for (let i = 0; i < 11; i++) rect(52 + i * 40, 470, 18, 14, '#26221f', 0, 0, 0.44);
    rect(18, 400, 18, 112, '#d9a441', 0, 0, 0.8);
    rect(476, 400, 18, 112, '#d9a441', 0, 0, 0.8);
  });
  at(M.GARAGE, () => {
    wall();
    rect(34, 84, 444, 428, '#efe8d6', 0, 0, 0.7);
    for (const x of [50, 260]) {
      planks(x, 100, 202, 412, '#efe9da', '#b9ae97', 6);
      C.strokeStyle = '#a34d38';
      C.lineWidth = 16;
      C.strokeRect(x + 10, 110, 182, 394);
      C.beginPath();
      C.moveTo(x + 14, 498);
      C.lineTo(x + 188, 116);
      C.moveTo(x + 14, 116);
      C.lineTo(x + 188, 498);
      C.stroke();
    }
  });
  // an old advertisement, painted on the side of a warehouse and nearly gone
  at(M.GHOST, () => {
    wall();
    C.save();
    D.save();
    const mask = (fn) => {
      fn(C);
    };
    C.globalAlpha = 0.72;
    mask((g) => {
      g.fillStyle = '#e8dcc0';
      g.fillRect(56, 210, 400, 236);
      g.fillStyle = '#2f5a62';
      g.fillRect(70, 224, 372, 208);
      g.strokeStyle = '#e8dcc0';
      g.lineWidth = 5;
      g.strokeRect(84, 238, 344, 180);
      g.textAlign = 'center';
      g.fillStyle = '#f0e4c8';
      g.font = '700 74px "Alfa Slab One", Georgia, serif';
      g.fillText('KETTLE', 256, 318);
      g.fillStyle = '#e0b04a';
      g.font = '700 44px "Alfa Slab One", Georgia, serif';
      g.fillText('root beer', 256, 368);
      g.fillStyle = '#f0e4c8';
      g.font = '600 24px "National Park", sans-serif';
      g.fillText('Cold as a miner’s Monday', 256, 402);
    });
    C.globalAlpha = 1;
    for (let i = 0; i < 900; i++) {
      C.fillStyle = `rgba(243,241,236,${R.range(0.2, 0.75)})`;
      C.fillRect(56 + R() * 400, 210 + R() * 236, R.range(2, 20), R.range(1, 5));
    }
    D.fillStyle = 'rgb(150,0,128)';
    D.fillRect(56, 210, 400, 236);
    C.restore();
    D.restore();
  });
  at(M.SHINGLE, () => {
    rect(0, 0, S, S, '#8d8a84', 1, 0, 0.2);
    for (let j = 0; j < 12; j++)
      for (let i = -1; i < 10; i++) {
        const x = i * 57 + (j % 2) * 28 + R.range(-3, 3),
          y = S - (j + 1) * (S / 12),
          v = R.range(150, 236) | 0;
        rect(x + 1, y, 54, S / 12 - 3, `rgb(${v},${v - 3},${v - 9})`, 1, 0, 0.5 + R() * 0.18);
        C.fillStyle = 'rgba(0,0,0,.28)';
        C.fillRect(x + 1, y + S / 12 - 9, 54, 6);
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
  at(M.CORR, () => {
    for (let i = 0; i < 16; i++) {
      const g = C.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
      g.addColorStop(0, '#9a9a9a');
      g.addColorStop(0.5, '#ffffff');
      g.addColorStop(1, '#9a9a9a');
      C.fillStyle = g;
      C.fillRect(i * 32, 0, 32, S);
      const h = D.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
      h.addColorStop(0, 'rgb(255,0,60)');
      h.addColorStop(0.5, 'rgb(255,0,200)');
      h.addColorStop(1, 'rgb(255,0,60)');
      D.fillStyle = h;
      D.fillRect(i * 32, 0, 32, S);
    }
    for (let i = 0; i < 70; i++) {
      C.fillStyle = `rgba(130,62,24,${R() * 0.26})`;
      C.fillRect(R() * S, R() * S, R.range(10, 60), R.range(20, 160));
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
    ['#5a3a22', '#f4e2b8', '#2c1a0e'],
    ['#9c3527', '#fff1d6', '#4a130c'],
    ['#2f5a4f', '#f6e6b4', '#14302a'],
    ['#efe6d2', '#8a2f22', '#2f5a4f'],
    ['#2c4664', '#ffd98a', '#13243a'],
    ['#d9a441', '#4a2412', '#7a3b16'],
    ['#33302c', '#ff8f6b', '#6b2f22'],
    ['#efe6d2', '#2c4664', '#c4623a'],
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
        i % 3 === 1 ? `700 ${fs}px "National Park", "Overpass", sans-serif` : `400 ${fs}px "Alfa Slab One", Georgia, serif`;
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
  float tl = mode; vec2 cell = vec2(mod(tl, 4.0), 3.0 - floor(tl / 4.0)); vec2 ux = dFdx(vUvT) * .25, uy = dFdy(vUvT) * .25; vec2 f = fract(vUvT) * .984 + .008; vec2 uv = (cell + f) * .25; vec3 cl = textureGrad(uTc, uv, ux, uy).rgb; dt = textureGrad(uTd, uv, ux, uy); vec3 tn = tint;
  if (vQ.z < 253.5 && vUvT.y < .3) { float b = 1.0 - smoothstep(.255, .27, vUvT.y); tn = mix(tn, uPal[int(vQ.z + .5)], b); }
  if (mode == 14.0 && vQ.z > 253.5 && vQ.z < 254.5) { float st = step(.5, fract(vUvT.x * 1.5 + .001)); cl = mix(vec3(.86, .80, .68), tint, st); dt.r = 0.0; } else { cl = mix(cl, cl * tn * 1.12, dt.r); if (mode < 11.5 && dt.r > .05) cl = mix(cl, cl * wallTex(wm, vUvT * vec2(3.2, 3.5), vQ.w), dt.r); } diffuseColor.rgb = cl;
  if (dt.g > .02) { vec2 id = floor(vUvT); float r = h21(id + vQ.w * 3.7 + floor(vWPos.y / 3.5) * 5.1); float on = step(r, mode == 2.0 ? .9 : .5) * step(.3, uNight); vec3 warm = mix(vec3(1.0, .62, .26), vec3(.75, .86, 1.0), step(.44, r)); glow = dt.g * on; totalEmissiveRadiance += warm * dt.g * on * uNight * (mode == 1.0 || mode == 2.0 ? 1.4 : .85) * (cl * 1.6 + .16); if (on < .5 || mode > 2.5) tGloss = dt.g; }
  if (dist < 70.0) { vec2 e = vec2(1.6 / 2048.0, 0.0); float h1 = textureGrad(uTd, uv + e.xy, ux, uy).b - dt.b, h2 = textureGrad(uTd, uv + e.yx, ux, uy).b - dt.b; vec3 T = normalize(dFdx(vWPos) * dFdy(vUvT).y - dFdy(vWPos) * dFdx(vUvT).y + 1e-6), B = normalize(cross(tN, T)); float hand = sign(dot(B, dFdy(vWPos) * dFdx(vUvT).x - dFdx(vWPos) * dFdy(vUvT).x) + 1e-6); float k = 1.5 * (1.0 - dist / 70.0); vec3 pN = tN - (T * h1 + B * hand * h2) * k; float pl = dot(pN, pN); if (pl > .01 && pl < 100.0) tN = pN / sqrt(pl); tAO = mix(1.0, .62 + dt.b * .6, .8); }
} else if (mode < 16.5) diffuseColor.rgb = tint * (.86 + .22 * texture2D(uNoise, vWPos.xz * .13 + vWPos.y * .21).r);
else if (mode < 17.5) { vec4 a = textureGrad(uGA, vec3(vWPos.xz / 3.1, 10.0), dFdx(vWPos.xz) / 3.1, dFdy(vWPos.xz) / 3.1); vec4 nzz = texture2D(uNoise, vWPos.xz / 23.0); diffuseColor.rgb = a.rgb * a.rgb * (.8 + .4 * nzz.r); tGloss = .25; if (vQ.y > 21.5 && vQ.y < 22.5) { vec4 gr = textureGrad(uGA, vec3(vWPos.xz / 3.6, 3.0), dFdx(vWPos.xz) / 3.6, dFdy(vWPos.xz) / 3.6), dr = textureGrad(uGA, vec3(vWPos.xz / 3.6, 2.0), dFdx(vWPos.xz) / 3.6, dFdy(vWPos.xz) / 3.6); diffuseColor.rgb = mix(gr.rgb * gr.rgb, dr.rgb * dr.rgb, smoothstep(.35, .7, nzz.g)); tGloss = 0.0; } }
else if (mode < 18.5) { diffuseColor.rgb = tint; totalEmissiveRadiance += tint * uNight * 7.0; }
else if (mode < 19.5) {
  if (vQ.w > 2.5) { vec2 g = vUvT * vec2(11.0, 1.0); float bar = abs(fract(g.x) - .5) * 2.0; float k = step(.8, bar) + step(.93, vUvT.y) + step(vUvT.y, .05); if (k < .5 && dist < 110.0) discard; diffuseColor.rgb = tint; }
  else if (vQ.w > 1.5) { // pennants in harvest colors
    float n = floor(vUvT.x); vec2 q = vec2(fract(vUvT.x) - .5, vUvT.y); float wire = step(.955, q.y); if (wire < .5 && (abs(q.x) > q.y * .46 || q.y > .955)) discard; float k = mod(n, 5.0); vec3 fl = k < 1.0 ? vec3(.62, .10, .06) : k < 2.0 ? vec3(.86, .48, .08) : k < 3.0 ? vec3(.90, .84, .68) : k < 4.0 ? vec3(.10, .28, .24) : vec3(.72, .27, .08); diffuseColor.rgb = wire > .5 ? vec3(.05) : fl; totalEmissiveRadiance += (1.0 - wire) * fl * uSunCol * .02; }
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
  const [tc, td] = paint();
  const pal = PAL.map((h) => new THREE.Color(h));
  while (pal.length < 40) pal.push(new THREE.Color('#888'));
  const noise = `float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }`;
  /** Wall materials, drawn in meters and faded out before they flicker. */
  const walls = /* glsl */ `
float aaK(float f) { return 1.0 - smoothstep(.22, .55, f); }
vec3 wallTex(float w, vec2 p, float sd) {
  vec2 fw = max(fwidth(p), vec2(1e-4)); float n = texture2D(uNoise, p * .11 + sd * .013).r, n2 = texture2D(uNoise, p * .9 + sd * .1).b; vec3 c = vec3(.82 + n * .34);
  if (w < .5) return c * (.94 + n2 * .12);
  if (w < 1.5) { vec2 b = vec2(.235, .078); float k = aaK(max(fw.x / b.x, fw.y / b.y)); vec2 g = p / b; g.x += mod(floor(g.y), 2.0) * .5; vec2 id = floor(g), f = fract(g); float m = step(.055, f.x) * step(f.x, .945) * step(.14, f.y) * step(f.y, .9); float r = h21(id + sd); vec3 br = vec3(.72 + r * .5) * mix(vec3(1.0), vec3(1.12, .9, .82), step(.8, h21(id + 7.0))); return c * mix(vec3(.94), mix(vec3(1.22, 1.18, 1.1), br, m), k); }
  if (w < 2.5) { float y = p.y / .145, f = fract(y), k = aaK(fw.y / .145); float s = .78 + .3 * smoothstep(0.0, .3, f) - .34 * smoothstep(.0, .09, .09 - f); return c * mix(vec3(1.0), vec3(s * (.95 + .1 * h21(vec2(floor(y), sd)))), k); }
  if (w < 3.5) { float y = p.y / .3, f = fract(y) - .5, k = aaK(fw.y / .3); float rd = sqrt(max(0.0, 1.0 - f * f * 4.0)); float ch = smoothstep(.40, .46, abs(f)); vec3 lg = vec3(.5 + .62 * rd) * (.8 + .4 * texture2D(uNoise, vec2(p.x * .12 + floor(y) * .37, p.y * 1.7)).b); return c * mix(vec3(.92), mix(lg, vec3(1.5, 1.42, 1.25), ch), k); }
  if (w < 4.5) { float k = aaK(max(fw.x / .7, fw.y / .4)), row = floor(p.y / .4), wd = .55 + .5 * h21(vec2(row, sd)); vec2 g = vec2(p.x / wd + h21(vec2(row, sd + 3.0)), p.y / .4), id = floor(g), f = fract(g); vec2 e = min(f, 1.0 - f) * vec2(wd, .4); float m = smoothstep(.008, .03, min(e.x, e.y) + (n2 - .5) * .02); float r = h21(id + sd); vec3 st = vec3(.74 + r * .44) * mix(vec3(1.05, .98, .9), vec3(.95, 1.0, 1.05), h21(id + 9.0)) * (.88 + n2 * .28); return c * mix(vec3(.96), mix(vec3(.66, .62, .56), st, m), k); }
  if (w < 5.5) { float f = fract(p.x / .2), k = aaK(fw.x / .2); return c * mix(vec3(.9), vec3(.72 + .42 * abs(f - .5) * 2.0), k) * (1.0 - .25 * smoothstep(.55, .8, n)); }
  if (w < 6.5) { float x = p.x / .34, f = fract(x), k = aaK(fw.x / .34); float bt = smoothstep(.02, .06, f) * smoothstep(.2, .16, f); vec3 g = vec3(.86 + .2 * h21(vec2(floor(x), sd)) + .24 * bt - .3 * smoothstep(.2, .23, f) * smoothstep(.29, .25, f)); return c * mix(vec3(.96), g * (.84 + .32 * texture2D(uNoise, vec2(p.x * 1.4, p.y * .09)).b), k); }
  { vec2 b = vec2(.2, .17); float k = aaK(max(fw.x / b.x, fw.y / b.y)); vec2 g = p / b; g.x += mod(floor(g.y), 2.0) * .5; vec2 f = fract(g); return c * mix(vec3(.95), vec3((.78 + .4 * h21(floor(g) + sd)) * (.72 + .36 * smoothstep(0.0, .3, f.y)) * (.75 + .25 * step(.06, f.x))), k); }
}`;
  return enhance(new THREE.MeshLambertMaterial({ side: THREE.FrontSide }), {
    uniforms: { uTc: { value: tc }, uTd: { value: td }, uSg: { value: signs }, uPal: { value: pal } },
    vPars:
      'attribute vec2 aUv; attribute vec4 aQ; varying vec2 vUvT; flat varying vec4 vQ; varying vec3 vWN; uniform float uTime; uniform vec4 uWind;',
    vTransform:
      'vUvT = aUv; vQ = aQ; vWN = normal; if (aQ.x > 18.5 && aQ.x < 19.5 && (aQ.w < .5 || aQ.w > 1.5 && aQ.w < 2.5)) { float k = (1.0 - aUv.y); transformed.xz += uWind.xy * k * uWind.z * (.5 + .5 * sin(uTime * 4.0 + position.x + position.z * 1.3)) * .5; }',
    fPars: `precision highp sampler2DArray; uniform sampler2DArray uGA; uniform sampler2D uTc, uTd, uSg, uNoise; uniform vec3 uPal[40]; varying vec2 vUvT; flat varying vec4 vQ; varying vec3 vWN; vec3 tN; float tAO, tWet, tGloss; ${noise} ${walls}`,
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
