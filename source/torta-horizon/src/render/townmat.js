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
  at(M.DOOR, () => {
    wall();
    arch(116, 66, 280, 446, '#cdbf9f', 0, 0, 0.72);
    for (let i = 0; i < 9; i++) {
      C.strokeStyle = 'rgba(90,70,45,.45)';
      C.lineWidth = 3;
      const a = Math.PI + (i / 8) * Math.PI;
      C.beginPath();
      C.moveTo(256 + Math.cos(a) * 106, 206 + Math.sin(a) * 106);
      C.lineTo(256 + Math.cos(a) * 140, 206 + Math.sin(a) * 140);
      C.stroke();
    }
    arch(150, 100, 212, 412, '#2d1a0f', 0, 0, 0.3);
    planks(158, 206, 97, 306, '#6d3f1f', '#2f190b', 4);
    planks(257, 206, 97, 306, '#6d3f1f', '#2f190b', 4);
    arch(158, 108, 196, 98, '#31414a', 0, 1, 0.28);
    for (let k = 0; k < 5; k++) {
      C.strokeStyle = '#1c1410';
      C.lineWidth = 5;
      const a = Math.PI + ((k + 1) / 6) * Math.PI;
      C.beginPath();
      C.moveTo(256, 206);
      C.lineTo(256 + Math.cos(a) * 98, 206 + Math.sin(a) * 98);
      C.stroke();
    }
    rect(158, 200, 196, 10, '#3c220f', 0, 0, 0.5);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 4; i++) for (const o of [172, 271]) rect(o + i * 22, 236 + j * 46, 7, 7, '#1a1410', 0, 0, 0.7);
    rect(120, 494, 272, 18, '#a99c80', 0, 0, 0.8);
    rect(410, 150, 40, 60, '#1c1a18', 0, 0, 0.7);
    rect(418, 160, 24, 36, '#ffd98c', 0, 1, 0.75);
  });
  at(M.SHOP, () => {
    wall();
    rect(20, 84, 472, 428, '#3a2a1f', 0, 0, 0.62);
    rect(34, 98, 444, 414, '#1a130f', 0, 1, 0.12);
    const g = C.createLinearGradient(0, 98, 0, 512);
    g.addColorStop(0, '#6b4a2a');
    g.addColorStop(1, '#2a1b11');
    C.fillStyle = g;
    C.fillRect(34, 98, 444, 414);
    for (let j = 0; j < 3; j++) {
      rect(48, 176 + j * 74, 250, 7, '#8a6238', 0, 0.5, 0.2);
      for (let i = 0; i < 13; i++) {
        const c = R.pick(['#d8412f', '#f2b134', '#8fb339', '#f3e6c8', '#3f7cac', '#c77b3b', '#e7a6a1']);
        const w = R.range(10, 17),
          h = R.range(20, 46);
        rect(54 + i * 18.6, 176 + j * 74 - h, w, h, c, 0, 0.7, 0.2);
      }
    }
    rect(320, 130, 140, 382, '#38261a', 0, 0.35, 0.16);
    rect(34, 404, 280, 108, '#9a6a3a', 0, 0.2, 0.34);
    for (let i = 0; i < 7; i++) {
      rect(40 + i * 39, 410, 32, 96, i % 2 ? '#c43d2c' : '#f0dfb8', 0, 0.25, 0.36);
    }
    rect(60, 372, 220, 32, '#caa36a', 0, 0.5, 0.4);
    C.fillStyle = '#ffe2a0';
    for (const x of [120, 230, 390]) {
      C.beginPath();
      C.arc(x, 118, 11, 0, 7);
      C.fill();
    }
  });
  at(M.SHUTTER, () => {
    wall();
    rect(28, 92, 456, 420, '#5d6165', 0, 0, 0.6);
    for (let j = 0; j < 38; j++) {
      rect(40, 104 + j * 10.7, 432, 7, j % 2 ? '#8b9094' : '#7a7f84', 0, 0, j % 2 ? 0.5 : 0.42);
    }
    C.save();
    C.globalAlpha = 0.86;
    const pal = ['#d8412f', '#f2b134', '#1b7f79', '#f7ecd3', '#7a4e7e'];
    for (let i = 0; i < 5; i++) {
      C.fillStyle = pal[i];
      C.beginPath();
      const x = 90 + i * 82,
        y = 320 + Math.sin(i * 1.9) * 60;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 6.283,
          r = k % 2 ? 26 : 56;
        C.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      C.fill();
      C.fillStyle = pal[(i + 2) % 5];
      C.beginPath();
      C.arc(x, y, 17, 0, 7);
      C.fill();
    }
    C.restore();
  });
  at(M.GRILLE, () => {
    wall();
    frame(150, 130, 212, 262, 20);
    glass(150, 130, 212, 262, 2, 3, '#6d3f1f');
    for (let i = 0; i < 8; i++) rect(146 + i * 31, 116, 7, 290, '#17130f', 0, 0, 0.92);
    for (const y of [120, 250, 392]) rect(136, y, 240, 8, '#17130f', 0, 0, 0.95);
    rect(122, 402, 268, 20, '#e9dfc6', 0, 0, 0.8);
    for (let i = 0; i < 24; i++) {
      C.fillStyle = R.pick(['#3f7a35', '#5a9a3f', '#d8412f', '#f05d8a']);
      C.beginPath();
      C.arc(140 + R() * 232, 398 - R() * 26, R.range(5, 13), 0, 7);
      C.fill();
    }
  });
  at(M.BALCONY, () => {
    wall();
    frame(146, 40, 220, 428, 22);
    glass(196, 48, 120, 420, 2, 5, '#f3ead2');
    shutters(146, 48, 52, 420, '#2f7d72', '#1f5a52');
    shutters(314, 48, 52, 420, '#2f7d72', '#1f5a52');
    rect(118, 6, 276, 16, '#efe5cb', 0, 0, 0.85);
  });
  at(M.WINDOW, () => {
    wall();
    frame(158, 112, 196, 270, 16);
    glass(158, 112, 196, 270, 2, 3, '#f0e7cf');
    shutters(82, 106, 62, 282, '#6f4a2a', '#4d3119');
    shutters(368, 106, 62, 282, '#6f4a2a', '#4d3119');
    rect(140, 392, 232, 18, '#efe5cb', 0, 0, 0.82);
  });
  at(M.ARCHWIN, () => {
    wall();
    arch(150, 88, 212, 316, '#efe5cb', 0, 0, 0.7);
    arch(170, 108, 172, 296, '#26343c', 0, 1, 0.26);
    for (let i = 1; i < 3; i++) rect(170 + i * 57, 116, 7, 288, '#5a3a20', 0, 0, 0.4);
    for (let j = 0; j < 4; j++) rect(170, 194 + j * 70, 172, 7, '#5a3a20', 0, 0, 0.4);
    rect(140, 404, 232, 16, '#e4d9bd', 0, 0, 0.8);
  });
  at(M.WALL, () => wall());
  at(M.RESORT, () => {
    wall();
    glass(34, 70, 444, 432, 4, 1, '#d9d4c8');
    rect(300, 74, 84, 424, '#c7b79a', 0, 0.8, 0.3);
    for (let i = 0; i < 9; i++) {
      C.fillStyle = 'rgba(0,0,0,.08)';
      C.fillRect(300 + i * 9.4, 74, 4, 424);
    }
  });
  at(M.STRIP, () => {
    wall();
    glass(0, 120, 512, 250, 5, 1, '#e4dfd2');
  });
  at(M.GARAGE, () => {
    wall();
    rect(34, 90, 444, 422, '#efe5cb', 0, 0, 0.66);
    planks(48, 104, 208, 408, '#2f6f78', '#1c4850', 6);
    planks(258, 104, 206, 408, '#2f6f78', '#1c4850', 6);
    for (const y of [150, 300, 450]) rect(48, y, 416, 12, '#27424a', 0, 0, 0.7);
  });
  at(M.STONE, () => {
    rect(0, 0, S, S, '#b7a88a', 0, 0, 0.3);
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 5; i++) {
        const x = i * 128 + (j % 2) * 64,
          v = R.range(-16, 16);
        rect(x + 3, j * 64 + 3, 122, 58, `rgb(${196 + v},${180 + v},${148 + v})`, 0, 0, 0.58 + R() * 0.1);
      }
    for (let i = 0; i < 500; i++) {
      C.fillStyle = `rgba(70,55,35,${R() * 0.12})`;
      C.fillRect(R() * S, R() * S, R.range(2, 16), R.range(2, 8));
    }
  });
  at(M.TILES, () => {
    rect(0, 0, S, S, '#7a3a22', 0, 0, 0.1);
    for (let j = 7; j >= 0; j--)
      for (let i = 0; i < 8; i++) {
        const x = i * 64,
          y = j * 64,
          v = R.range(-24, 24);
        const g = C.createLinearGradient(x, 0, x + 64, 0);
        g.addColorStop(0, `rgb(${96 + v},${44 + v * 0.5},${26 + v * 0.4})`);
        g.addColorStop(0.5, `rgb(${204 + v},${112 + v * 0.7},${70 + v * 0.5})`);
        g.addColorStop(1, `rgb(${96 + v},${44 + v * 0.5},${26 + v * 0.4})`);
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
  });
  at(M.ROOF, () => {
    rect(0, 0, S, S, '#e7e1d4', 1, 0, 0.5);
    for (let i = 0; i < 220; i++) {
      C.fillStyle = `rgba(${R() < 0.6 ? '60,50,40' : '255,250,240'},${R() * 0.09})`;
      C.beginPath();
      C.ellipse(R() * S, R() * S, R.range(10, 90), R.range(8, 40), R() * 3, 0, 7);
      C.fill();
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
    for (let i = 0; i < 50; i++) {
      C.fillStyle = `rgba(120,60,25,${R() * 0.2})`;
      C.fillRect(R() * S, R() * S, R.range(10, 60), R.range(20, 160));
    }
  });
  at(M.PLANK, () => {
    rect(0, 0, S, S, '#efe6d6', 1, 0, 0.5);
    for (let i = 0; i < 8; i++) {
      C.fillStyle = `rgba(60,40,20,${0.08 + R() * 0.12})`;
      C.fillRect(i * 64, 0, 64, S);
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
    ['#d8412f', '#fff3d6', '#2a1a14'],
    ['#f2b134', '#8c1f16', '#fff8e4'],
    ['#1b7f79', '#ffe9a8', '#0d3b38'],
    ['#f7ecd3', '#c02f22', '#1b7f79'],
    ['#22406b', '#ffd97a', '#f7ecd3'],
    ['#8fb339', '#fff8e4', '#2f4413'],
  ];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < 16; i++) {
    const x = (i % 2) * 512,
      y = Math.floor(i / 2) * 128,
      [bg, fg, ln] = pal[i % 6];
    g.fillStyle = bg;
    g.fillRect(x, y, 512, 128);
    g.strokeStyle = ln;
    g.lineWidth = 7;
    g.strokeRect(x + 9, y + 9, 494, 110);
    const w = words[i % words.length];
    let fs = 74;
    do {
      g.font = `italic 700 ${fs}px "Shrikhand", "Chango", Georgia, serif`;
      fs -= 3;
    } while (g.measureText(w).width > 440 && fs > 20);
    g.save();
    g.translate(x + 256, y + 68);
    g.rotate(-0.025);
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
float mode = floor(vQ.x + .5); vec4 dt = vec4(0.0, 0.0, .5, 1.0); vec3 tint = uPal[int(vQ.y + .5)]; float glow = 0.0; tWet = uWet * (vWN.y > .6 ? 1.0 : .35); tGloss = 0.0; tAO = 1.0; tN = dot(vWN, vWN) > .01 ? normalize(vWN) : vec3(0.0, 1.0, 0.0); float dist = distance(vWPos, uCam); vec3 bN = vec3(0.0);
if (mode < 15.5) {
  float tl = mode; vec2 cell = vec2(mod(tl, 4.0), 3.0 - floor(tl / 4.0)); vec2 ux = dFdx(vUvT) * .25, uy = dFdy(vUvT) * .25; vec2 f = fract(vUvT) * .984 + .008; vec2 uv = (cell + f) * .25; vec3 cl = textureGrad(uTc, uv, ux, uy).rgb; dt = textureGrad(uTd, uv, ux, uy); vec3 tn = tint;
  if (vQ.z < 253.5 && vUvT.y < .3) { float b = 1.0 - smoothstep(.255, .27, vUvT.y); tn = mix(tn, uPal[int(vQ.z + .5)], b); }
  if (mode == 14.0 && vQ.z > 253.5 && vQ.z < 254.5) { float st = step(.5, fract(vUvT.x * 1.5 + .001)); cl = mix(vec3(.86, .80, .68), tint, st); dt.r = 0.0; } else cl = mix(cl, cl * tn * 1.12, dt.r); diffuseColor.rgb = cl;
  if (dt.g > .02) { vec2 id = floor(vUvT); float r = h21(id + vQ.w * 3.7 + floor(vWPos.y / 3.5) * 5.1); float on = step(r, .52) * step(.3, uNight); vec3 warm = mix(vec3(1.0, .62, .26), vec3(.75, .86, 1.0), step(.44, r)); glow = dt.g * on; totalEmissiveRadiance += warm * dt.g * on * uNight * (mode == 1.0 ? 1.5 : .85) * (cl * 1.6 + .16); if (on < .5 || mode != 1.0) tGloss = dt.g; }
  if (dist < 70.0) { vec2 e = vec2(1.6 / 2048.0, 0.0); float h1 = textureGrad(uTd, uv + e.xy, ux, uy).b - dt.b, h2 = textureGrad(uTd, uv + e.yx, ux, uy).b - dt.b; vec3 T = normalize(dFdx(vWPos) * dFdy(vUvT).y - dFdy(vWPos) * dFdx(vUvT).y + 1e-6), B = normalize(cross(tN, T)); float hand = sign(dot(B, dFdy(vWPos) * dFdx(vUvT).x - dFdx(vWPos) * dFdy(vUvT).x) + 1e-6); float k = 1.5 * (1.0 - dist / 70.0); vec3 pN = tN - (T * h1 + B * hand * h2) * k; float pl = dot(pN, pN); if (pl > .01 && pl < 100.0) tN = pN / sqrt(pl); tAO = mix(1.0, .62 + dt.b * .6, .8); }
} else if (mode < 16.5) diffuseColor.rgb = tint * (.86 + .22 * texture2D(uNoise, vWPos.xz * .13 + vWPos.y * .21).r);
else if (mode < 17.5) { vec4 a = textureGrad(uGA, vec3(vWPos.xz / 3.1, 10.0), dFdx(vWPos.xz) / 3.1, dFdy(vWPos.xz) / 3.1); diffuseColor.rgb = a.rgb * a.rgb * (.8 + .4 * texture2D(uNoise, vWPos.xz / 23.0).r); tGloss = .25; }
else if (mode < 18.5) { diffuseColor.rgb = tint; totalEmissiveRadiance += tint * uNight * 7.0; }
else if (mode < 19.5) { if (vQ.w > .5) { vec2 g = vUvT * vec2(9.0, 1.0); float bar = min(abs(fract(g.x) - .5) * 2.0, 1.0); float k = step(.72, bar) + step(.9, vUvT.y) + step(vUvT.y, .08); float sc = length(vec2(fract(g.x * .5) - .5, (vUvT.y - .62) * 2.2)); k += step(abs(sc - .33), .05); if (k < .5 && dist < 90.0) discard; diffuseColor.rgb = tint; } else { float n = floor(vUvT.x); vec2 q = vec2(fract(vUvT.x), vUvT.y); if (q.x < .06 || q.x > .94) discard; float zig = .10 + .07 * abs(fract(q.x * 4.0) - .5); if (q.y < zig) discard; vec2 c = (q - vec2(.5, .55)); float r = length(c), a = atan(c.y, c.x); float cut = step(abs(r - .27), .035) * step(.2, abs(sin(a * 4.0))) + step(r, .15) * step(.35, abs(cos(a * 3.0))) + step(abs(fract(q.x * 5.0) - .5), .16) * step(abs(q.y - .92), .03); if (cut > .5 && dist < 60.0) discard; float k = mod(n * 3.0 + vQ.z * 0.0, 7.0); vec3 fl = k < 1.0 ? vec3(.80, .06, .20) : k < 2.0 ? vec3(.95, .48, .03) : k < 3.0 ? vec3(.02, .38, .36) : k < 4.0 ? vec3(.88, .68, .08) : k < 5.0 ? vec3(.36, .10, .42) : k < 6.0 ? vec3(.86, .22, .06) : vec3(.10, .30, .58); diffuseColor.rgb = fl; totalEmissiveRadiance += fl * max(dot(-normalize(vWPos - uCam), uSunDir) * -1.0, 0.0) * .35 * uSunCol * .12; } }
else if (mode < 20.5) { diffuseColor.rgb = tint * .8; tGloss = .3; }
else if (mode < 21.5) { vec2 w = texture2D(uNoise, vWPos.xz / 5.0 + uTime * .02).rb - texture2D(uNoise, vWPos.xz / 7.0 - uTime * .017).br; tN = normalize(vec3(w.x * .25, 1.0, w.y * .25)); diffuseColor.rgb = vec3(.03, .42, .50) * (.8 + w.x); tWet = 1.0; tGloss = .9; totalEmissiveRadiance += vec3(.02, .35, .42) * uNight; }
else if (mode < 22.5) { vec2 cell = vec2(mod(vQ.w, 2.0), 7.0 - floor(vQ.w / 2.0)); if (vQ.z > 253.5 && vQ.z < 254.5) { vec2 g = vUvT * vec2(9.0, 7.0); vec2 id = floor(g); vec3 h = h32(id + vQ.w); float r = length(fract(g) - .5); vec3 fr = h.x < .25 ? vec3(.78, .10, .05) : h.x < .5 ? vec3(.90, .42, .03) : h.x < .75 ? vec3(.30, .45, .07) : vec3(.86, .68, .12); diffuseColor.rgb = mix(vec3(.16, .09, .05), fr * (.7 + h.y * .5) * (1.15 - r), step(r, .46)); } else { diffuseColor.rgb = texture2D(uSg, (cell + clamp(vUvT, 0.0, 1.0)) * vec2(.5, .125)).rgb; totalEmissiveRadiance += diffuseColor.rgb * uNight * .35; } }
else { vec2 g = vUvT * 9.0; float a = h21(floor(g) + vQ.w), b = texture2D(uNoise, vUvT * .37 + vQ.w * .11).a; if (b + (1.0 - length(vUvT - .5) * 1.7) * .7 < .72 + a * .25) discard; diffuseColor.rgb = mix(vec3(.06, .13, .03), a > .42 ? tint : vec3(.13, .26, .06), .75) * (.6 + b * .7); }
diffuseColor.rgb *= mix(1.0, .74, tWet);`;
export function townMaterial(signs) {
  const [tc, td] = paint();
  const pal = PAL.map((h) => new THREE.Color(h));
  while (pal.length < 40) pal.push(new THREE.Color('#888'));
  const noise = `float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }`;
  return enhance(new THREE.MeshLambertMaterial({ side: THREE.FrontSide }), {
    uniforms: { uTc: { value: tc }, uTd: { value: td }, uSg: { value: signs }, uPal: { value: pal } },
    vPars:
      'attribute vec2 aUv; attribute vec4 aQ; varying vec2 vUvT; flat varying vec4 vQ; varying vec3 vWN; uniform float uTime; uniform vec4 uWind;',
    vTransform:
      'vUvT = aUv; vQ = aQ; vWN = normal; if (aQ.x > 18.5 && aQ.x < 19.5 && aQ.w < .5) { float k = (1.0 - aUv.y); transformed.xz += uWind.xy * k * uWind.z * (.5 + .5 * sin(uTime * 4.0 + position.x + position.z * 1.3)) * .5; }',
    fPars: `precision highp sampler2DArray; uniform sampler2DArray uGA; uniform sampler2D uTc, uTd, uSg, uNoise; uniform vec3 uPal[40]; varying vec2 vUvT; flat varying vec4 vQ; varying vec3 vWN; vec3 tN; float tAO, tWet, tGloss; ${noise}`,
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
