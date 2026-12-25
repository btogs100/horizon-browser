// Paints liveries onto a flat wrap: both sides, the top, the nose and the tail of a car share one square canvas.
// Everything here is original artwork drawn with canvas paths. Lengths are meters on the car body.
import { rng, clamp } from '../core/math.js';

export const FINISHES = [
  { id: 'gloss', name: 'Gloss' },
  { id: 'metallic', name: 'Metallic' },
  { id: 'matte', name: 'Matte' },
  { id: 'pearl', name: 'Pearl', lock: 1 },
  { id: 'chrome', name: 'Mirror', lock: 1 },
];
export const finishIndex = (id) =>
  Math.max(
    0,
    FINISHES.findIndex((f) => f.id === id),
  );
/** Where each part of the car sits on the wrap, as fractions of its size: x, y, w, h. The shader uses the same numbers. */
export const ZONES = {
  left: [0, 0, 1, 0.25],
  right: [0, 0.25, 1, 0.25],
  top: [0, 0.5, 1, 0.3125],
  nose: [0, 0.8125, 0.5, 0.1875],
  tail: [0.5, 0.8125, 0.5, 0.1875],
};

export const PATTERNS = [
  { id: 'none', name: 'Plain' },
  { id: 'twin', name: 'Twin stripes' },
  { id: 'side', name: 'Side sweep' },
  { id: 'split', name: 'Two-tone' },
  { id: 'sarape', name: 'Sarape' },
  { id: 'papel', name: 'Papel picado' },
  { id: 'rayos', name: 'Sunburst' },
  { id: 'olas', name: 'Waves' },
  { id: 'greca', name: 'Stepped fret' },
  { id: 'cuadros', name: 'Checkers' },
  { id: 'llamas', name: 'Flames' },
  { id: 'salpicon', name: 'Paint splash' },
  { id: 'triangulos', name: 'Shards' },
  { id: 'talavera', name: 'Tilework', lock: 1 },
  { id: 'jaguar', name: 'Jaguar', lock: 1 },
  { id: 'constelacion', name: 'Night sky', lock: 1 },
];
export const DECALS = [
  { id: 'num', name: 'Race number' },
  { id: 'torta', name: 'Torta' },
  { id: 'chile', name: 'Chile' },
  { id: 'cactus', name: 'Cactus' },
  { id: 'sol', name: 'Sun' },
  { id: 'calavera', name: 'Calavera' },
  { id: 'estrella', name: 'Star' },
  { id: 'rayo', name: 'Bolt' },
  { id: 'flor', name: 'Flower' },
  { id: 'pelicano', name: 'Pelican' },
  { id: 'sombrero', name: 'Hat' },
  { id: 'aguacate', name: 'Avocado' },
  { id: 'telera', name: 'Doña Telera' },
  { id: 'aceite', name: 'Aceite Güero' },
  { id: 'llantas', name: 'Rueda Loca' },
  { id: 'burbuja', name: 'Burbuja' },
  { id: 'radio', name: 'Radio Sombra' },
  { id: 'frenos', name: 'Frenos Ya Mero' },
  { id: 'festival', name: 'Mediodía' },
  { id: 'corazon', name: 'Heart', lock: 1 },
  { id: 'ovni', name: 'Visitor', lock: 1 },
  { id: 'corona', name: 'Crown', lock: 1 },
];
export const DEFAULT_LIVERY = { paint: '#d8412f', finish: 'gloss', pattern: 'none', c1: '#f7ecd3', c2: '#2a1a14', decals: [] };
/** How a car leaves the factory: one of its paints, plus the stripes, flames or finish its data sheet asks for (`look`). */
export const factoryLivery = (car, i = 0) => {
  const n = car.paints.length,
    k = ((i % n) + n) % n;
  return { ...DEFAULT_LIVERY, ...car.look, decals: [...(car.look?.decals || [])], paint: car.paints[k] };
};

const poly = (g, pts, c) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = c;
  g.fill();
};
const disc = (g, x, y, r, c, ry = r) => {
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, 7);
  g.fillStyle = c;
  g.fill();
};
const rect = (g, x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

/** Draws one decal centered on 0,0 about one unit wide. */
export function drawDecal(g, id, c1 = '#fff', c2 = '#2a1a14', text = '27') {
  const T = (s, size, font, fill, stroke, y = 0) => {
    g.font = `${font.replace('$', size + 'px')}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const w = g.measureText(s).width;
    const k = Math.min(1, 0.94 / w);
    g.save();
    g.scale(k, k);
    if (stroke) {
      g.lineWidth = size * 0.16;
      g.lineJoin = 'round';
      g.strokeStyle = stroke;
      g.strokeText(s, 0, y / k);
    }
    g.fillStyle = fill;
    g.fillText(s, 0, y / k);
    g.restore();
  };
  const SH = 'italic 700 $ "Shrikhand", Georgia, serif',
    SA = '800 $ "Barlow Condensed", "Arial Narrow", sans-serif';
  switch (id) {
    case 'num':
      disc(g, 0, 0, 0.5, c1);
      g.lineWidth = 0.035;
      g.strokeStyle = c2;
      g.beginPath();
      g.arc(0, 0, 0.45, 0, 7);
      g.stroke();
      T(String(text).slice(0, 3), String(text).length > 2 ? 0.5 : 0.68, SA, c2, null, 0.035);
      break;
    case 'torta':
      disc(g, 0, -0.06, 0.46, '#d99a4a', 0.26);
      rect(g, -0.46, -0.05, 0.92, 0.06, '#d99a4a');
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = '#a8662a';
        g.lineWidth = 0.03;
        g.beginPath();
        g.moveTo(-0.24 + i * 0.24, -0.27 + Math.abs(i - 1) * 0.04);
        g.lineTo(-0.16 + i * 0.2, -0.12);
        g.stroke();
      }
      g.fillStyle = '#7fae3c';
      g.beginPath();
      g.moveTo(-0.48, 0);
      for (let i = 0; i <= 12; i++) g.lineTo(-0.48 + i * 0.08, i % 2 ? 0.08 : 0.02);
      g.lineTo(0.48, 0);
      g.fill();
      rect(g, -0.45, 0.05, 0.9, 0.05, '#d8412f');
      rect(g, -0.46, 0.1, 0.92, 0.05, '#f7ecd3');
      g.beginPath();
      g.roundRect(-0.46, 0.14, 0.92, 0.17, 0.08);
      g.fillStyle = '#c98638';
      g.fill();
      break;
    case 'chile':
      g.beginPath();
      g.moveTo(-0.3, -0.32);
      g.bezierCurveTo(-0.52, 0.1, -0.1, 0.5, 0.48, 0.36);
      g.bezierCurveTo(0.12, 0.3, 0.06, 0.02, -0.06, -0.3);
      g.closePath();
      g.fillStyle = '#d8412f';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.6)';
      g.lineWidth = 0.035;
      g.beginPath();
      g.moveTo(-0.27, -0.14);
      g.quadraticCurveTo(-0.26, 0.1, -0.05, 0.25);
      g.stroke();
      g.fillStyle = '#4c8b3a';
      g.beginPath();
      g.ellipse(-0.18, -0.33, 0.15, 0.06, -0.1, 0, 7);
      g.fill();
      g.strokeStyle = '#4c8b3a';
      g.lineWidth = 0.05;
      g.beginPath();
      g.moveTo(-0.18, -0.34);
      g.quadraticCurveTo(-0.18, -0.46, -0.05, -0.48);
      g.stroke();
      break;
    case 'cactus':
      g.strokeStyle = '#3f8a4a';
      g.lineCap = 'round';
      g.lineWidth = 0.17;
      g.beginPath();
      g.moveTo(0, 0.42);
      g.lineTo(0, -0.36);
      g.stroke();
      g.lineWidth = 0.12;
      g.beginPath();
      g.moveTo(0, 0.14);
      g.lineTo(-0.28, 0.14);
      g.lineTo(-0.28, -0.12);
      g.moveTo(0, 0);
      g.lineTo(0.27, 0);
      g.lineTo(0.27, -0.24);
      g.stroke();
      disc(g, 0, -0.46, 0.06, '#f05d8a');
      disc(g, 0.27, -0.33, 0.045, '#f2b134');
      break;
    case 'sol':
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate((i / 12) * 6.2832);
        poly(
          g,
          [
            [-0.07, -0.26],
            [0.07, -0.26],
            [0, i % 2 ? -0.42 : -0.5],
          ],
          i % 2 ? '#d8412f' : '#f2b134',
        );
        g.restore();
      }
      disc(g, 0, 0, 0.27, '#f2b134');
      disc(g, -0.09, -0.05, 0.03, c2);
      disc(g, 0.09, -0.05, 0.03, c2);
      g.strokeStyle = c2;
      g.lineWidth = 0.03;
      g.beginPath();
      g.arc(0, 0.02, 0.12, 0.3, 2.84);
      g.stroke();
      break;
    case 'calavera':
      disc(g, 0, -0.08, 0.36, '#fffaf0');
      g.beginPath();
      g.roundRect(-0.2, 0.12, 0.4, 0.27, 0.07);
      g.fillStyle = '#fffaf0';
      g.fill();
      for (const s of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785;
          disc(g, s * 0.15 + Math.cos(a) * 0.1, -0.07 + Math.sin(a) * 0.1, 0.035, i % 2 ? '#d8412f' : '#1b7f79');
        }
        disc(g, s * 0.15, -0.07, 0.085, c2);
      }
      poly(
        g,
        [
          [0, 0.03],
          [0.05, 0.13],
          [-0.05, 0.13],
        ],
        c2,
      );
      g.strokeStyle = c2;
      g.lineWidth = 0.02;
      for (let i = -2; i < 3; i++) {
        g.beginPath();
        g.moveTo(i * 0.065, 0.2);
        g.lineTo(i * 0.065, 0.35);
        g.stroke();
      }
      disc(g, 0, -0.31, 0.05, '#f2b134');
      break;
    case 'estrella': {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = -1.5708 + i * 0.6283,
          r = i % 2 ? 0.2 : 0.5;
        p.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly(g, p, c1);
      break;
    }
    case 'rayo':
      poly(
        g,
        [
          [0.12, -0.5],
          [-0.3, 0.08],
          [-0.03, 0.08],
          [-0.14, 0.5],
          [0.32, -0.12],
          [0.04, -0.12],
        ],
        c1,
      );
      break;
    case 'flor':
      for (let i = 0; i < 8; i++) {
        g.save();
        g.rotate(i * 0.7854);
        disc(g, 0, -0.29, 0.13, i % 2 ? '#f05d8a' : '#d8412f', 0.2);
        g.restore();
      }
      disc(g, 0, 0, 0.15, '#f2b134');
      disc(g, 0, 0, 0.07, '#a85b1c');
      break;
    case 'pelicano':
      disc(g, 0.08, 0.12, 0.3, '#fffaf0', 0.2);
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 0.11;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-0.12, 0.08);
      g.quadraticCurveTo(-0.28, -0.06, -0.14, -0.26);
      g.stroke();
      disc(g, -0.13, -0.29, 0.1, '#fffaf0');
      g.beginPath();
      g.moveTo(-0.17, -0.31);
      g.lineTo(-0.52, -0.16);
      g.quadraticCurveTo(-0.3, 0.02, -0.15, -0.21);
      g.fillStyle = '#f2b134';
      g.fill();
      disc(g, -0.13, -0.31, 0.022, c2);
      poly(
        g,
        [
          [0.02, 0.04],
          [0.46, -0.04],
          [0.3, 0.2],
        ],
        '#8c9aa5',
      );
      rect(g, 0.02, 0.3, 0.035, 0.16, '#f2913a');
      rect(g, 0.14, 0.3, 0.035, 0.16, '#f2913a');
      break;
    case 'sombrero':
      disc(g, 0, 0.16, 0.5, c1, 0.13);
      g.beginPath();
      g.moveTo(-0.22, 0.14);
      g.quadraticCurveTo(-0.17, -0.36, 0, -0.34);
      g.quadraticCurveTo(0.17, -0.36, 0.22, 0.14);
      g.fillStyle = c1;
      g.fill();
      rect(g, -0.215, 0.02, 0.43, 0.075, '#d8412f');
      for (let i = 0; i < 7; i++) disc(g, -0.39 + i * 0.13, 0.2 + Math.sin((i / 6) * 3.14) * 0.05, 0.022, '#d8412f');
      break;
    case 'aguacate':
      g.beginPath();
      g.moveTo(0, -0.48);
      g.bezierCurveTo(0.22, -0.46, 0.18, -0.15, 0.32, 0.08);
      g.bezierCurveTo(0.46, 0.36, 0.2, 0.5, 0, 0.5);
      g.bezierCurveTo(-0.2, 0.5, -0.46, 0.36, -0.32, 0.08);
      g.bezierCurveTo(-0.18, -0.15, -0.22, -0.46, 0, -0.48);
      g.fillStyle = '#39602c';
      g.fill();
      g.save();
      g.scale(0.84, 0.86);
      g.fillStyle = '#d7e08a';
      g.fill();
      g.restore();
      disc(g, 0, 0.17, 0.16, '#8a5a2b');
      disc(g, -0.05, 0.12, 0.045, 'rgba(255,255,255,.4)');
      break;
    case 'telera':
      g.beginPath();
      g.ellipse(0, 0, 0.5, 0.27, 0, 0, 7);
      g.fillStyle = '#d8412f';
      g.fill();
      g.strokeStyle = '#f2b134';
      g.lineWidth = 0.03;
      g.stroke();
      T('Doña Telera', 0.17, SH, '#fff3d6', null, 0.01);
      break;
    case 'aceite':
      rect(g, -0.5, -0.17, 1, 0.34, '#f2b134');
      poly(
        g,
        [
          [-0.5, -0.17],
          [-0.3, -0.17],
          [-0.42, 0.17],
          [-0.5, 0.17],
        ],
        '#1b7f79',
      );
      T('ACEITE GÜERO', 0.2, SA, '#2a1a14', null, 0.015);
      break;
    case 'llantas':
      disc(g, -0.33, 0, 0.17, '#1d1526');
      disc(g, -0.33, 0, 0.085, '#f7ecd3');
      g.save();
      g.translate(0.16, 0);
      g.scale(0.7, 0.7);
      T('RUEDA', 0.34, SA, c1, null, -0.13);
      T('LOCA', 0.34, SA, '#d8412f', null, 0.16);
      g.restore();
      break;
    case 'burbuja':
      for (const [x, y, r] of [
        [-0.36, 0.1, 0.09],
        [-0.26, -0.12, 0.06],
        [0.39, -0.1, 0.08],
        [0.31, 0.13, 0.05],
      ]) {
        g.strokeStyle = '#52d6c4';
        g.lineWidth = 0.02;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.stroke();
      }
      T('Burbuja', 0.24, SH, c1, '#1b5f8f');
      break;
    case 'radio':
      g.strokeStyle = '#f05d8a';
      g.lineWidth = 0.032;
      for (let i = 1; i < 4; i++) {
        g.beginPath();
        g.arc(-0.34, 0.12, i * 0.075, -2.2, -0.5);
        g.stroke();
      }
      g.save();
      g.translate(0.1, 0.03);
      g.scale(0.78, 0.78);
      T('RADIO SOMBRA', 0.24, SA, c1, null);
      g.restore();
      break;
    case 'frenos':
      g.beginPath();
      g.roundRect(-0.5, -0.16, 1, 0.32, 0.06);
      g.fillStyle = '#2a1a14';
      g.fill();
      T('FRENOS YA MERO', 0.19, SA, '#ffcf7a', null, 0.012);
      break;
    case 'festival':
      for (let i = 0; i < 9; i++) {
        g.save();
        g.rotate(-1.5708 + (i - 4) * 0.36);
        poly(
          g,
          [
            [0.2, -0.04],
            [0.42, 0],
            [0.2, 0.04],
          ],
          ['#d8412f', '#f2b134', '#1b7f79'][i % 3],
        );
        g.restore();
      }
      g.beginPath();
      g.arc(0, 0, 0.17, Math.PI, 0);
      g.fillStyle = '#f2b134';
      g.fill();
      g.save();
      g.translate(0, 0.14);
      T('MEDIODÍA', 0.2, SA, c1, null);
      g.restore();
      break;
    case 'corazon':
      g.beginPath();
      g.moveTo(0, 0.42);
      g.bezierCurveTo(-0.6, 0.0, -0.4, -0.46, 0, -0.18);
      g.bezierCurveTo(0.4, -0.46, 0.6, 0.0, 0, 0.42);
      g.fillStyle = '#d8412f';
      g.fill();
      poly(
        g,
        [
          [-0.08, -0.26],
          [0, -0.5],
          [0.08, -0.26],
          [0.16, -0.42],
          [0.13, -0.2],
          [-0.13, -0.2],
          [-0.16, -0.42],
        ],
        '#f2b134',
      );
      break;
    case 'ovni':
      disc(g, 0, -0.1, 0.22, '#9fe3ef', 0.2);
      disc(g, 0, 0, 0.48, '#7a4e7e', 0.13);
      for (let i = 0; i < 5; i++) disc(g, -0.32 + i * 0.16, 0.02, 0.03, '#ffcf7a');
      g.globalAlpha *= 0.5;
      poly(
        g,
        [
          [-0.12, 0.12],
          [0.12, 0.12],
          [0.3, 0.48],
          [-0.3, 0.48],
        ],
        '#b9f27c',
      );
      g.globalAlpha *= 2;
      break;
    case 'corona':
      poly(
        g,
        [
          [-0.42, 0.26],
          [-0.46, -0.24],
          [-0.2, 0.02],
          [0, -0.34],
          [0.2, 0.02],
          [0.46, -0.24],
          [0.42, 0.26],
        ],
        '#f2b134',
      );
      for (const [x, y] of [
        [-0.46, -0.27],
        [0, -0.38],
        [0.46, -0.27],
      ])
        disc(g, x, y, 0.055, '#d8412f');
      rect(g, -0.42, 0.18, 0.84, 0.08, '#c98638');
      break;
  }
}

function pattern(g, z, L, H, W, d) {
  // z: 'side' (front at x = 0, roof at y = 0), 'top', 'nose', 'tail'
  const a = d.c1,
    b = d.c2,
    R = rng(hash(d.pattern + a));
  const side = z === 'side',
    top = z === 'top';
  const w = z === 'side' ? L : W * 2;
  switch (d.pattern) {
    case 'twin':
      if (top)
        for (const s of [-1, 1]) {
          rect(g, 0, W + s * 0.19 - 0.13, L, 0.26, a);
          rect(g, 0, W + s * 0.36 - 0.012, L, 0.024, b);
        }
      else if (!side) for (const s of [-1, 1]) rect(g, W + s * 0.19 - 0.13, 0, 0.26, H, a);
      break;
    case 'side':
      if (side) {
        g.beginPath();
        g.moveTo(0, H * 0.6);
        g.bezierCurveTo(L * 0.3, H * 0.58, L * 0.5, H * 0.7, L, H * 0.42);
        g.lineTo(L, H * 0.62);
        g.bezierCurveTo(L * 0.55, H * 0.82, L * 0.3, H * 0.7, 0, H * 0.68);
        g.closePath();
        g.fillStyle = a;
        g.fill();
        g.beginPath();
        g.moveTo(0, H * 0.71);
        g.bezierCurveTo(L * 0.3, H * 0.73, L * 0.55, H * 0.85, L, H * 0.66);
        g.lineTo(L, H * 0.7);
        g.bezierCurveTo(L * 0.55, H * 0.89, L * 0.3, H * 0.76, 0, H * 0.73);
        g.fillStyle = b;
        g.fill();
      }
      break;
    case 'split':
      if (side) {
        rect(g, 0, H * 0.58, L, H, a);
        rect(g, 0, H * 0.565, L, H * 0.022, b);
      } else if (!top) {
        rect(g, 0, H * 0.58, w, H, a);
        rect(g, 0, H * 0.565, w, H * 0.022, b);
      }
      break;
    case 'sarape': {
      const c = ['#d8412f', '#f2b134', '#1b7f79', '#f05d8a', '#3f7cac', '#8fb339', '#f7ecd3', '#7a4e7e'];
      const band = (x0, y0, ww, hh, vert) => {
        let q = 0,
          i = 0;
        const len = vert ? ww : hh;
        while (q < len) {
          const t = R.range(0.018, 0.075);
          const cc = i % 3 === 1 ? a : c[(i * 5) % c.length];
          vert ? rect(g, x0 + q, y0, t, hh, cc) : rect(g, x0, y0 + q, ww, t, cc);
          q += t;
          i++;
        }
      };
      if (side) {
        band(0, H * 0.5, L, H * 0.26);
      } else if (top) {
        band(L * 0.26, 0, L * 0.12, W * 2, true);
        band(L * 0.8, 0, L * 0.1, W * 2, true);
      }
      break;
    }
    case 'papel':
      if (side) {
        const n = 9,
          s = L / n;
        for (let i = 0; i < n; i++) {
          const x = i * s,
            y = H * 0.44,
            c = i % 2 ? a : b;
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(x + 0.02, y);
          g.lineTo(x + s - 0.02, y);
          g.lineTo(x + s - 0.02, y + H * 0.26);
          for (let k = 5; k >= 0; k--) g.lineTo(x + 0.02 + ((s - 0.04) * k) / 5, y + H * (k % 2 ? 0.33 : 0.27));
          g.closePath();
          const q = (px, py, r) => {
            g.moveTo(px + r, py);
            g.arc(px, py, r, 0, 7, true);
          };
          q(x + s / 2, y + H * 0.14, s * 0.13);
          for (let k = 0; k < 6; k++)
            q(x + s / 2 + Math.cos(k * 1.047) * s * 0.26, y + H * 0.14 + Math.sin(k * 1.047) * s * 0.26, s * 0.055);
          g.fill('evenodd');
        }
      }
      break;
    case 'rayos': {
      const cx = side ? L * 0.2 : top ? L * 0.02 : w / 2,
        cy = side ? H * 0.74 : top ? W : H;
      for (let i = 0; i < 22; i++) {
        const t = (i / 22) * 6.2832,
          k = 0.072;
        poly(
          g,
          [
            [cx, cy],
            [cx + Math.cos(t - k) * 9, cy + Math.sin(t - k) * 9],
            [cx + Math.cos(t + k) * 9, cy + Math.sin(t + k) * 9],
          ],
          i % 2 ? a : b,
        );
      }
      break;
    }
    case 'olas': {
      const line = (y, A, len, c, base) => {
        g.beginPath();
        g.moveTo(0, base);
        for (let x = 0; x <= w + 0.01; x += 0.03) {
          const t = (x / len) % 1;
          g.lineTo(x, y - A * (t < 0.7 ? Math.pow(t / 0.7, 1.7) : Math.pow(1 - (t - 0.7) / 0.3, 0.6)));
        }
        g.lineTo(w, base);
        g.closePath();
        g.fillStyle = c;
        g.fill();
      };
      if (!top) {
        line(H * 0.7, H * 0.16, 0.62, a, H);
        line(H * 0.8, H * 0.12, 0.44, b, H);
      }
      break;
    }
    case 'greca': {
      const u = 0.075;
      const fret = (y, c) => {
        for (let x = -u * 2; x < w; x += u * 9)
          for (const [i, j] of [
            [0, 0],
            [1, 0],
            [2, 0],
            [3, 0],
            [4, 0],
            [5, 0],
            [6, 0],
            [7, 0],
            [8, 0],
            [1, -1],
            [2, -2],
            [3, -3],
            [4, -4],
            [5, -4],
            [6, -4],
            [7, -4],
            [7, -3],
            [7, -2],
            [6, -2],
            [5, -2],
            [2, -1],
            [3, -2],
            [3, -1],
            [4, -3],
          ])
            rect(g, x + i * u, y + j * u, u * 1.02, u * 1.02, c);
      };
      if (side) {
        rect(g, 0, H * 0.47, L, u * 6.4, b);
        fret(H * 0.47 + u * 5.1, a);
      } else if (top) {
        rect(g, L * 0.1, W - 0.2, L * 0.24, 0.4, b);
      }
      break;
    }
    case 'cuadros': {
      const q = 0.13;
      if (side) {
        for (let x = L * 0.45; x < L; x += q)
          for (let y = 0; y < H; y += q) {
            const f = (x / L - 0.45) / 0.55;
            if ((Math.round(x / q) + Math.round(y / q)) % 2 === 0) {
              const s = q * clamp(f * 1.6, 0.1, 1);
              rect(g, x + (q - s) / 2, y + (q - s) / 2, s, s, a);
            }
          }
      } else if (top)
        for (let x = L * 0.36; x < L * 0.75; x += q)
          for (let y = 0; y < W * 2; y += q) if ((Math.round(x / q) + Math.round(y / q)) % 2 === 0) rect(g, x, y, q, q, a);
      break;
    }
    case 'llamas': {
      const flame = (ox, oy, ln, hh, n, c) => {
        g.beginPath();
        g.moveTo(ox, oy - hh);
        for (let i = 0; i < n; i++) {
          const y0 = oy - hh + ((hh * 2) / n) * i,
            st = (hh * 2) / n,
            l2 = ln * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.1 + 1)));
          g.bezierCurveTo(ox + l2 * 0.5, y0 - st * 0.1, ox + l2 * 0.7, y0 + st * 0.55, ox + l2, y0 + st * 0.35);
          g.bezierCurveTo(ox + l2 * 0.65, y0 + st * 0.95, ox + l2 * 0.4, y0 + st * 0.75, ox + ln * 0.24, y0 + st);
        }
        g.lineTo(ox, oy + hh);
        g.closePath();
        g.fillStyle = c;
        g.fill();
      };
      if (side) {
        flame(-0.05, H * 0.66, L * 0.62, H * 0.24, 4, b);
        flame(-0.05, H * 0.66, L * 0.5, H * 0.19, 4, a);
      } else if (top) {
        flame(-0.05, W, L * 0.42, W * 0.85, 6, b);
        flame(-0.05, W, L * 0.34, W * 0.75, 6, a);
      } else if (z === 'nose') rect(g, 0, H * 0.36, w, H * 0.4, a);
      break;
    }
    case 'salpicon': {
      const nn = top ? 26 : 30;
      for (let i = 0; i < nn; i++) {
        const x = R.range(0, top ? L : w),
          y = R.range(top ? 0 : H * 0.25, top ? W * 2 : H),
          r = Math.pow(R(), 2) * 0.24 + 0.015,
          c = R() < 0.6 ? a : b;
        g.beginPath();
        for (let k = 0; k <= 18; k++) {
          const t = (k / 18) * 6.2832,
            q = r * (1 + 0.35 * Math.sin(k * 2.7 + i));
          g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q);
        }
        g.fillStyle = c;
        g.fill();
        if (r > 0.1)
          for (let k = 0; k < 5; k++) {
            const t = R() * 6.28;
            disc(g, x + Math.cos(t) * r * 1.7, y + Math.sin(t) * r * 1.7, r * R.range(0.08, 0.22), c);
          }
      }
      break;
    }
    case 'triangulos': {
      const nn = top ? 20 : 26;
      for (let i = 0; i < nn; i++) {
        const X = top ? L : w,
          x = Math.pow(R(), 0.7) * X,
          y = R.range(top ? 0 : H * 0.2, top ? W * 2 : H),
          s = R.range(0.06, 0.34) * (0.4 + (x / X) * 0.8);
        const t = R() * 6.28;
        poly(
          g,
          [0, 2.2, 4.1].map((k) => [x + Math.cos(t + k) * s, y + Math.sin(t + k) * s]),
          i % 3 ? a : b,
        );
      }
      break;
    }
    case 'talavera': {
      const q = 0.3;
      const X = top ? L : w,
        Y = top ? W * 2 : H;
      for (let y = top ? 0 : H * 0.42; y < (top ? Y : H * 0.86); y += q)
        for (let x = 0; x < X; x += q) {
          if (top && (x < L * 0.05 || x > L * 0.35)) continue;
          rect(g, x, y, q, q, '#f7f3e8');
          g.save();
          g.translate(x + q / 2, y + q / 2);
          for (let k = 0; k < 4; k++) {
            g.rotate(1.5708);
            disc(g, 0, -q * 0.24, q * 0.09, a, q * 0.18);
            g.fillStyle = b;
            g.beginPath();
            g.moveTo(q * 0.5, q * 0.5);
            g.arc(q * 0.5, q * 0.5, q * 0.2, Math.PI, Math.PI * 1.5);
            g.fill();
          }
          disc(g, 0, 0, q * 0.08, '#f2b134');
          g.restore();
          g.strokeStyle = 'rgba(40,30,25,.35)';
          g.lineWidth = 0.008;
          g.strokeRect(x, y, q, q);
        }
      break;
    }
    case 'jaguar': {
      const X = top ? L : w,
        Y = top ? W * 2 : H;
      for (let y = 0.05; y < Y; y += 0.16)
        for (let x = 0.05; x < X; x += 0.19) {
          const px = x + R.range(-0.05, 0.05),
            py = y + R.range(-0.04, 0.04),
            r = R.range(0.045, 0.075);
          g.strokeStyle = b;
          g.lineWidth = 0.03;
          for (let k = 0; k < 3; k++) {
            const t = R() * 6.28;
            g.beginPath();
            g.ellipse(px, py, r, r * 0.8, 0, t, t + 1.5);
            g.stroke();
          }
          disc(g, px, py, r * 0.42, a);
        }
      break;
    }
    case 'constelacion': {
      const X = top ? L : w,
        Y = top ? W * 2 : H;
      const P = [];
      for (let i = 0; i < 60; i++) {
        const x = R() * X,
          y = R() * Y;
        disc(g, x, y, R.range(0.004, 0.018), a);
        if (i < 14) P.push([x, y]);
      }
      P.sort((p, q) => p[0] - q[0]);
      g.strokeStyle = b;
      g.lineWidth = 0.008;
      g.beginPath();
      P.forEach((p, i) => (i % 5 ? g.lineTo(...p) : g.moveTo(...p)));
      g.stroke();
      for (const p of P) disc(g, p[0], p[1], 0.026, b);
      break;
    }
  }
}
const hash = (s) => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

/**
 * Paints a whole wrap on a square canvas. `dims` = { L, H, W } with W the half width.
 * decals: [{ id, zone: 'sides' | 'top' | 'nose' | 'tail', x, y (0..1 of the zone), s (meters), r (degrees), c1, c2, text }]
 */
export function paintLivery(ctx, size, dims, design) {
  const { L, H, W } = dims;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  const d = { ...DEFAULT_LIVERY, ...design };
  const zone = (name, wM, hM, fn, flip) => {
    const [x, y, w, h] = ZONES[name];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x * size, y * size, w * size, h * size);
    ctx.clip();
    ctx.translate(x * size, y * size);
    ctx.scale((w * size) / wM, (h * size) / hM);
    if (flip) {
      ctx.translate(wM, 0);
      ctx.scale(-1, 1);
    }
    fn(ctx);
    ctx.restore();
  };
  if (d.pattern !== 'none') {
    zone('left', L, H, (g) => pattern(g, 'side', L, H, W, d));
    zone('right', L, H, (g) => pattern(g, 'side', L, H, W, d), true);
    zone('top', L, W * 2, (g) => pattern(g, 'top', L, H, W, d));
    zone('nose', W * 2, H, (g) => pattern(g, 'nose', L, H, W, d));
    zone('tail', W * 2, H, (g) => pattern(g, 'tail', L, H, W, d));
  }
  for (const k of d.decals || []) {
    const put = (g, x, y, flipR) => {
      g.save();
      g.translate(x, y);
      g.rotate((((k.r || 0) * Math.PI) / 180) * (flipR ? -1 : 1));
      const s = k.s || 0.5;
      g.scale(s, s);
      drawDecal(g, k.id, k.c1 || '#fffaf0', k.c2 || '#2a1a14', k.text ?? '27');
      g.restore();
    };
    if (k.zone === 'top') zone('top', L, W * 2, (g) => put(g, k.x * L, k.y * W * 2));
    else if (k.zone === 'nose' || k.zone === 'tail') zone(k.zone, W * 2, H, (g) => put(g, k.x * W * 2, k.y * H));
    else {
      zone('left', L, H, (g) => put(g, k.x * L, k.y * H));
      zone('right', L, H, (g) => put(g, (1 - k.x) * L, k.y * H, true));
    }
  }
}

/** Ready-made race liveries for rivals and event cars. */
export const TEAM = [
  { paint: '#d8412f', pattern: 'twin', c1: '#f7ecd3', c2: '#f2b134', sponsor: ['telera', 'frenos'] },
  { paint: '#1b7f79', pattern: 'olas', c1: '#f7ecd3', c2: '#0d3b38', sponsor: ['burbuja', 'llantas'] },
  { paint: '#f2b134', pattern: 'llamas', c1: '#d8412f', c2: '#2a1a14', sponsor: ['aceite', 'radio'] },
  { paint: '#2b2d42', pattern: 'rayos', c1: '#f05d8a', c2: '#3b3e5c', sponsor: ['radio', 'festival'] },
  { paint: '#f4f1ea', pattern: 'sarape', c1: '#d8412f', c2: '#2a1a14', sponsor: ['festival', 'telera'] },
  { paint: '#3b6fb6', pattern: 'side', c1: '#f4f1ea', c2: '#f2b134', sponsor: ['burbuja', 'aceite'] },
  { paint: '#8fb339', pattern: 'salpicon', c1: '#2f4413', c2: '#f7ecd3', sponsor: ['llantas', 'frenos'] },
  { paint: '#7a4e7e', pattern: 'greca', c1: '#ffcf7a', c2: '#4a2c50', sponsor: ['radio', 'telera'] },
  { paint: '#ec6f4a', pattern: 'split', c1: '#f7ecd3', c2: '#2a1a14', sponsor: ['aceite', 'festival'] },
  { paint: '#22313a', pattern: 'triangulos', c1: '#52d6c4', c2: '#f2b134', sponsor: ['burbuja', 'radio'] },
  { paint: '#e7a6a1', pattern: 'papel', c1: '#b8392e', c2: '#1b7f79', sponsor: ['telera', 'festival'] },
  { paint: '#c9cdd2', pattern: 'cuadros', c1: '#2a1a14', c2: '#d8412f', sponsor: ['frenos', 'llantas'] },
].map((t, i) => ({ ...t, finish: i % 4 === 1 ? 'metallic' : 'gloss', number: [7, 23, 88, 11, 42, 5, 64, 31, 19, 90, 3, 56][i] }));
export const teamLivery = (i) => {
  const t = TEAM[i % TEAM.length];
  return {
    ...t,
    decals: [
      { id: 'num', zone: 'sides', x: 0.47, y: 0.62, s: 0.48, text: t.number },
      { id: t.sponsor[0], zone: 'sides', x: 0.76, y: 0.52, s: 0.52, c1: '#fffaf0' },
      { id: t.sponsor[1], zone: 'sides', x: 0.19, y: 0.6, s: 0.38, c1: '#fffaf0' },
      { id: 'num', zone: 'top', x: 0.2, y: 0.5, s: 0.66, r: -90, text: t.number },
      { id: t.sponsor[0], zone: 'tail', x: 0.5, y: 0.62, s: 0.6 },
    ],
  };
};
