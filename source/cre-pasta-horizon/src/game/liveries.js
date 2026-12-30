// Paints liveries onto a flat wrap: both sides, the top, the nose and the tail of a car share one square canvas.
// Everything here is original artwork drawn with canvas paths. Lengths are meters on the car body.
import { rng } from '../core/math.js';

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
  { id: 'hood', name: 'Dark hood' },
  { id: 'gingham', name: 'Tablecloth' },
  { id: 'breton', name: 'Sailor shirt' },
  { id: 'noodles', name: 'Loose noodles' },
  { id: 'peaks', name: 'Alps' },
  { id: 'tiles', name: 'Majolica' },
  { id: 'rays', name: 'Sunburst' },
  { id: 'flames', name: 'Flambé' },
  { id: 'splash', name: 'Tomato sauce' },
  { id: 'shards', name: 'Broken plates' },
  { id: 'number', name: 'Old racer' },
  { id: 'lavender', name: 'Lavender', lock: 1 },
  { id: 'shapes', name: 'Pasta shapes', lock: 1 },
  { id: 'lights', name: 'String lights', lock: 1 },
];
export const DECALS = [
  { id: 'num', name: 'Race number' },
  { id: 'crepe', name: 'Crepe' },
  { id: 'fork', name: 'Fork and noodle' },
  { id: 'farfalle', name: 'Bow tie' },
  { id: 'chef', name: 'Chef’s hat' },
  { id: 'whisk', name: 'Whisk' },
  { id: 'grapes', name: 'Grapes' },
  { id: 'lemon', name: 'Lemon' },
  { id: 'basil', name: 'Basil' },
  { id: 'sunflower', name: 'Sunflower' },
  { id: 'anchor', name: 'Anchor' },
  { id: 'cicada', name: 'Cicada' },
  { id: 'boar', name: 'Wild boar' },
  { id: 'star', name: 'Star' },
  { id: 'bolt', name: 'Bolt' },
  { id: 'fair', name: 'The Long Table' },
  { id: 'flour', name: 'Farine Lucette' },
  { id: 'oil', name: 'Olio del Nonno' },
  { id: 'tires', name: 'Rigatoni Tires' },
  { id: 'soda', name: 'Limonata Capo' },
  { id: 'radio', name: 'Radio Moitié' },
  { id: 'brakes', name: 'Doucement Brakes' },
  { id: 'heart', name: 'Heart', lock: 1 },
  { id: 'visitor', name: 'Tourist', lock: 1 },
  { id: 'crown', name: 'Crown', lock: 1 },
];
export const DEFAULT_LIVERY = { paint: '#c8352b', finish: 'gloss', pattern: 'none', c1: '#f4f1ea', c2: '#23203a', decals: [] };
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
export function drawDecal(g, id, c1 = '#fff', c2 = '#23203a', text = '27') {
  const T = (s, size, font, fill, stroke, y = 0, max = 0.94) => {
    g.font = `${font.replace('$', size + 'px')}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const w = g.measureText(s).width;
    const k = Math.min(1, max / w);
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
  const SH = 'italic 400 $ "Molle", cursive',
    SA = '700 $ "Jost", "Arial Narrow", sans-serif';
  const ring = (x, y, r, w, c) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
  };
  const line = (pts, w, c) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const leaf = (x, y, r, a, c, v) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, -r);
    g.quadraticCurveTo(r * 0.75, -r * 0.2, 0, r);
    g.quadraticCurveTo(-r * 0.75, -r * 0.2, 0, -r);
    g.fillStyle = c;
    g.fill();
    line(
      [
        [0, -r * 0.8],
        [0, r * 1.15],
      ],
      r * 0.09,
      v,
    );
    g.restore();
  };
  /** A noodle: a dark line with a lighter one on top. */
  const noodle = (pts, w) => {
    line(pts, w, '#a87424');
    line(pts, w * 0.68, '#f3d68a');
  };
  const plaque = (c, h = 0.4, r = 0.07) => {
    g.beginPath();
    g.roundRect(-0.5, -h / 2, 1, h, r);
    g.fillStyle = c;
    g.fill();
    g.beginPath();
    g.roundRect(-0.475, -h / 2 + 0.025, 0.95, h - 0.05, r * 0.8);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 0.014;
    g.stroke();
  };
  switch (id) {
    case 'num':
      disc(g, 0, 0, 0.5, c1);
      ring(0, 0, 0.45, 0.035, c2);
      T(String(text).slice(0, 3), String(text).length > 2 ? 0.5 : 0.62, SA, c2, null, 0.03, 0.7);
      break;
    case 'crepe':
      g.beginPath();
      g.moveTo(-0.46, -0.3);
      g.quadraticCurveTo(0, -0.5, 0.46, -0.3);
      g.quadraticCurveTo(0.3, 0.2, 0, 0.5);
      g.quadraticCurveTo(-0.3, 0.2, -0.46, -0.3);
      g.fillStyle = '#d9973a';
      g.fill();
      g.beginPath();
      g.moveTo(-0.46, -0.3);
      g.quadraticCurveTo(0.1, -0.26, 0.2, 0.24);
      g.quadraticCurveTo(0.1, 0.4, 0, 0.5);
      g.quadraticCurveTo(-0.3, 0.2, -0.46, -0.3);
      g.fillStyle = '#f0c672';
      g.fill();
      for (const [x, y, r] of [
        [-0.24, -0.12, 0.035],
        [-0.08, 0.08, 0.045],
        [0.02, 0.32, 0.03],
        [0.22, -0.2, 0.04],
        [0.26, 0.0, 0.028],
      ])
        disc(g, x, y, r, '#a86a22');
      disc(g, 0.2, -0.32, 0.13, '#f2cf3c');
      ring(0.2, -0.32, 0.1, 0.016, '#fff6cc');
      break;
    case 'fork':
      line(
        [
          [0.0, -0.12],
          [0.24, 0.5],
        ],
        0.065,
        c1,
      );
      for (const x of [-0.13, -0.04, 0.05])
        line(
          [
            [x - 0.1, -0.48],
            [x, -0.2],
          ],
          0.045,
          c1,
        );
      for (let i = 0; i < 6; i++) {
        const p = [];
        for (let k = 0; k <= 12; k++) {
          const t = -0.5 + (k / 12) * 4.1;
          p.push([-0.05 + i * 0.022 + Math.cos(t) * (0.24 - Math.abs(i - 2.5) * 0.028), -0.2 + i * 0.062 + Math.sin(t) * 0.06]);
        }
        noodle(p, 0.06);
      }
      noodle(
        [
          [0.12, 0.14],
          [0.26, 0.2],
          [0.34, 0.1],
          [0.44, 0.16],
        ],
        0.06,
      );
      break;
    case 'farfalle':
      for (const s of [-1, 1]) {
        const p = [
          [0, -0.1],
          [s * 0.2, -0.24],
          [s * 0.42, -0.34],
        ];
        for (let i = 0; i <= 8; i++) p.push([s * (0.42 + (i % 2 ? 0.06 : 0)), -0.34 + i * 0.085]);
        p.push([s * 0.2, 0.24], [0, 0.1]);
        poly(g, p, '#f3d68a');
        line(
          [
            [s * 0.06, -0.06],
            [s * 0.34, -0.2],
          ],
          0.022,
          '#c99a45',
        );
        line(
          [
            [s * 0.06, 0.06],
            [s * 0.34, 0.2],
          ],
          0.022,
          '#c99a45',
        );
        line(
          [
            [s * 0.08, 0],
            [s * 0.36, 0],
          ],
          0.022,
          '#c99a45',
        );
      }
      g.beginPath();
      g.roundRect(-0.07, -0.13, 0.14, 0.26, 0.05);
      g.fillStyle = '#dfb55a';
      g.fill();
      break;
    case 'chef':
      for (const [x, y, r] of [
        [-0.24, -0.14, 0.2],
        [0, -0.24, 0.24],
        [0.24, -0.14, 0.2],
      ])
        disc(g, x, y, r, '#ffffff');
      poly(
        g,
        [
          [-0.27, -0.06],
          [0.27, -0.06],
          [0.24, 0.42],
          [-0.24, 0.42],
        ],
        '#ffffff',
      );
      rect(g, -0.25, 0.24, 0.5, 0.05, c2);
      for (const x of [-0.1, 0.1])
        line(
          [
            [x, -0.02],
            [x, 0.14],
          ],
          0.025,
          '#c4cad6',
        );
      break;
    case 'whisk':
      line(
        [
          [0.12, 0.14],
          [0.32, 0.46],
        ],
        0.1,
        '#8a5a34',
      );
      for (const [a, b] of [
        [-0.26, 0.02],
        [-0.13, 0.1],
        [0.02, 0.16],
      ]) {
        g.beginPath();
        g.moveTo(0.1, 0.12);
        g.bezierCurveTo(a - 0.2, 0.05 - b, a - 0.24, -0.62 + b, -0.12, -0.44);
        g.bezierCurveTo(0.12 - a * 0.2, -0.4 - b, 0.3 - b, -0.1, 0.1, 0.12);
        g.strokeStyle = c1;
        g.lineWidth = 0.032;
        g.stroke();
      }
      break;
    case 'grapes':
      line(
        [
          [0, -0.5],
          [0.02, -0.3],
        ],
        0.045,
        '#6b4a34',
      );
      leaf(0.2, -0.36, 0.2, 1.1, '#5f9a4a', '#3f7434');
      for (const [y, n] of [
        [-0.22, 4],
        [-0.05, 3],
        [0.12, 3],
        [0.28, 2],
        [0.43, 1],
      ])
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.19 + (y === 0.12 ? 0.03 : 0);
          disc(g, x, y, 0.105, '#5a2a5e');
          disc(g, x - 0.03, y - 0.035, 0.03, '#a878b0');
        }
      break;
    case 'lemon':
      g.save();
      g.rotate(-0.4);
      disc(g, 0, 0.04, 0.42, '#f2cf3c', 0.3);
      poly(
        g,
        [
          [0.36, -0.06],
          [0.52, 0.04],
          [0.36, 0.14],
        ],
        '#f2cf3c',
      );
      disc(g, -0.12, -0.08, 0.16, '#fbe892', 0.07);
      g.restore();
      leaf(-0.24, -0.34, 0.19, -1.2, '#4f8f4a', '#2f6a38');
      break;
    case 'basil':
      leaf(-0.17, 0.02, 0.36, -0.6, '#3f8a4a', '#26613a');
      leaf(0.2, 0.06, 0.34, 0.7, '#4f9a52', '#26613a');
      leaf(0.02, -0.2, 0.28, 0.05, '#6bb05e', '#3a7a42');
      break;
    case 'sunflower':
      for (let i = 0; i < 16; i++) {
        g.save();
        g.rotate(i * 0.3927);
        poly(
          g,
          [
            [-0.07, -0.2],
            [0, -0.5],
            [0.07, -0.2],
          ],
          i % 2 ? '#f2cf3c' : '#eba92a',
        );
        g.restore();
      }
      disc(g, 0, 0, 0.25, '#5a3520');
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4,
          q = 0.032 * Math.sqrt(i);
        disc(g, Math.cos(a) * q, Math.sin(a) * q, 0.013, '#c98a3a');
      }
      break;
    case 'anchor':
      ring(0, -0.38, 0.08, 0.05, c1);
      line(
        [
          [0, -0.3],
          [0, 0.42],
        ],
        0.075,
        c1,
      );
      line(
        [
          [-0.2, -0.16],
          [0.2, -0.16],
        ],
        0.07,
        c1,
      );
      g.beginPath();
      g.arc(0, 0.04, 0.38, 0.3, 2.84);
      g.strokeStyle = c1;
      g.lineWidth = 0.075;
      g.stroke();
      for (const s of [-1, 1])
        poly(
          g,
          [
            [s * 0.28, 0.16],
            [s * 0.48, 0.0],
            [s * 0.45, 0.28],
          ],
          c1,
        );
      break;
    case 'cicada':
      for (const s of [-1, 1]) {
        g.save();
        g.rotate(s * 0.3);
        g.globalAlpha *= 0.8;
        disc(g, s * 0.13, 0.08, 0.13, '#d9e8c4', 0.4);
        g.globalAlpha /= 0.8;
        for (const a of [-0.16, 0.02, 0.2])
          line(
            [
              [s * 0.06, a - 0.08],
              [s * 0.21, a + 0.08],
            ],
            0.012,
            '#6f7d3a',
          );
        g.restore();
        disc(g, s * 0.16, -0.33, 0.065, '#b3372a');
      }
      disc(g, 0, 0.02, 0.13, '#6f7d3a', 0.4);
      for (let i = 0; i < 5; i++) rect(g, -0.11 + i * 0.008, 0.02 + i * 0.075, 0.22 - i * 0.016, 0.022, '#3d4720');
      disc(g, 0, -0.32, 0.15, '#55622c', 0.1);
      break;
    case 'boar':
      g.beginPath();
      g.moveTo(-0.5, 0.02);
      g.bezierCurveTo(-0.44, -0.08, -0.34, -0.2, -0.16, -0.24);
      g.bezierCurveTo(0.02, -0.4, 0.38, -0.3, 0.44, -0.04);
      g.bezierCurveTo(0.48, 0.14, 0.38, 0.2, 0.3, 0.2);
      g.lineTo(0.28, 0.38);
      g.lineTo(0.18, 0.38);
      g.lineTo(0.16, 0.22);
      g.lineTo(-0.1, 0.22);
      g.lineTo(-0.12, 0.38);
      g.lineTo(-0.22, 0.38);
      g.lineTo(-0.22, 0.18);
      g.bezierCurveTo(-0.32, 0.18, -0.42, 0.16, -0.5, 0.1);
      g.closePath();
      g.fillStyle = c1;
      g.fill();
      for (let i = 0; i < 7; i++)
        line(
          [
            [-0.12 + i * 0.07, -0.27 - Math.sin(i * 0.5) * 0.05],
            [-0.09 + i * 0.07, -0.38 - Math.sin(i * 0.5) * 0.05],
          ],
          0.03,
          c1,
        );
      poly(
        g,
        [
          [-0.42, 0.08],
          [-0.46, -0.08],
          [-0.37, 0.04],
        ],
        c2,
      );
      disc(g, -0.27, -0.06, 0.024, c2);
      line(
        [
          [0.44, -0.06],
          [0.5, 0.02],
          [0.47, 0.1],
        ],
        0.025,
        c1,
      );
      break;
    case 'star': {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = -1.5708 + i * 0.6283,
          r = i % 2 ? 0.2 : 0.5;
        p.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly(g, p, c1);
      break;
    }
    case 'bolt':
      poly(
        g,
        [
          [0.06, -0.5],
          [-0.32, 0.06],
          [-0.06, 0.06],
          [-0.2, 0.5],
          [0.32, -0.14],
          [0.05, -0.14],
          [0.22, -0.5],
        ],
        c1,
      );
      break;
    case 'fair':
      for (let i = 0; i < 8; i++)
        for (let k = 0; k < 2; k++) {
          const blue = i < 4 ? '#2a4fa3' : '#c8352b';
          rect(g, -0.48 + i * 0.12, -0.06 + k * 0.12, 0.12, 0.12, (i + k) % 2 ? blue : '#ffffff');
        }
      for (const x of [-0.42, 0.38]) rect(g, x, 0.18, 0.04, 0.2, c1);
      T('The Long Table', 0.2, SH, c1, null, -0.22);
      break;
    case 'flour':
      plaque('#2a4fa3', 0.44);
      T('Farine Lucette', 0.22, SH, '#ffffff', null, -0.05, 0.84);
      T('finest since breakfast', 0.082, SA, '#f2cf3c', null, 0.12);
      break;
    case 'oil':
      disc(g, 0, 0, 0.5, '#2f7d4f', 0.25);
      g.beginPath();
      g.ellipse(0, 0, 0.47, 0.22, 0, 0, 7);
      g.strokeStyle = '#f2cf3c';
      g.lineWidth = 0.018;
      g.stroke();
      T('Olio del Nonno', 0.19, SH, '#ffffff', null, -0.03, 0.8);
      disc(g, -0.05, 0.13, 0.034, '#c4d06a', 0.026);
      disc(g, 0.05, 0.13, 0.034, '#c4d06a', 0.026);
      break;
    case 'tires':
      T('Rigatoni', 0.26, SA, c1, null, -0.05);
      for (let i = 0; i < 5; i++) rect(g, -0.45, 0.095 + i * 0.026, 0.9, 0.012, c1);
      break;
    case 'soda':
      plaque('#f2cf3c', 0.4, 0.2);
      T('Limonata Capo', 0.21, SH, '#23203a', null, 0, 0.8);
      break;
    case 'radio':
      for (let i = 1; i < 4; i++) {
        g.lineWidth = 0.032;
        for (const [a, b, c] of [
          [2.4, 3.9, '#5b84c8'],
          [-0.76, 0.76, '#e0574a'],
        ]) {
          g.strokeStyle = c;
          g.beginPath();
          g.arc(0, -0.2, 0.05 + i * 0.075, a, b);
          g.stroke();
        }
      }
      disc(g, 0, -0.2, 0.05, c1);
      T('Radio Moitié', 0.24, SH, c1, null, 0.18);
      break;
    case 'brakes':
      plaque('#c8352b', 0.38);
      T('Doucement', 0.22, SH, '#ffffff', null, -0.045, 0.76);
      T('brakes', 0.1, SA, '#f2cf3c', null, 0.11);
      break;
    case 'heart':
      g.beginPath();
      g.moveTo(0, 0.44);
      g.bezierCurveTo(-0.62, 0.02, -0.42, -0.46, 0, -0.18);
      g.bezierCurveTo(0.42, -0.46, 0.62, 0.02, 0, 0.44);
      g.fillStyle = '#c8352b';
      g.fill();
      line(
        [
          [-0.24, -0.02],
          [-0.1, -0.02],
          [-0.04, -0.14],
          [0.04, 0.12],
          [0.1, -0.02],
          [0.26, -0.02],
        ],
        0.035,
        '#f1e6cc',
      );
      break;
    case 'visitor':
      // sun hat, sunglasses, camera, no idea where the hotel is
      disc(g, 0, 0.02, 0.27, '#f0c49a', 0.3);
      disc(g, 0, -0.18, 0.5, '#f3e2b0', 0.12);
      g.beginPath();
      g.ellipse(0, -0.2, 0.27, 0.24, 0, Math.PI, 0);
      g.fillStyle = '#f3e2b0';
      g.fill();
      rect(g, -0.27, -0.25, 0.54, 0.06, '#c8352b');
      for (const s of [-1, 1]) disc(g, s * 0.12, 0.0, 0.1, '#23203a', 0.08);
      line(
        [
          [-0.04, -0.01],
          [0.04, -0.01],
        ],
        0.025,
        '#23203a',
      );
      line(
        [
          [-0.08, 0.17],
          [0.0, 0.2],
          [0.09, 0.16],
        ],
        0.025,
        '#a3322a',
      );
      g.beginPath();
      g.roundRect(-0.17, 0.3, 0.34, 0.2, 0.03);
      g.fillStyle = '#23203a';
      g.fill();
      disc(g, 0, 0.4, 0.075, '#8cc0dc');
      break;
    case 'crown':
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
        '#f2cf3c',
      );
      for (const [x, y] of [
        [-0.46, -0.27],
        [0, -0.38],
        [0.46, -0.27],
      ])
        disc(g, x, y, 0.055, '#c8352b');
      rect(g, -0.42, 0.18, 0.84, 0.08, '#b98a1c');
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
  const w = z === 'side' ? L : W * 2,
    X = top ? L : w,
    Y = top ? W * 2 : H;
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
    case 'hood':
      if (top) {
        rect(g, L * 0.03, W * 0.42, L * 0.27, W * 1.16, a);
        rect(g, L * 0.3, W * 0.42, L * 0.008, W * 1.16, b);
      } else if (z === 'tail') rect(g, 0, H * 0.42, w, H * 0.1, a);
      break;
    case 'gingham': {
      // the lower half of the sides and the hood wear a tablecloth
      const q = 0.105,
        y0 = top ? 0 : H * 0.5,
        x1 = top ? L * 0.33 : X;
      rect(g, 0, y0, x1, Y - y0, '#fbfbf7');
      g.save();
      g.beginPath();
      g.rect(0, y0, x1, Y - y0);
      g.clip();
      g.globalAlpha *= 0.55;
      for (let x = 0; x < x1; x += q * 2) rect(g, x, y0, q, Y - y0, a);
      for (let y = y0; y < Y; y += q * 2) rect(g, 0, y, x1, q, a);
      g.restore();
      if (top) rect(g, x1, 0, 0.03, Y, b);
      else rect(g, 0, y0 - 0.03, X, 0.03, b);
      break;
    }
    case 'breton': {
      const q = 0.125;
      if (top) for (let x = L * 0.3; x < L * 0.74; x += q * 2) rect(g, x, 0, q, Y, a);
      else for (let y = H * 0.4; y < H * 0.92; y += q * 1.6) rect(g, 0, y, X, q * 0.8, a);
      if (side) rect(g, 0, H * 0.36, X, 0.022, b);
      break;
    }
    case 'noodles': {
      const n = top ? 9 : 8;
      for (let i = 0; i < n; i++) {
        const y0 = top ? (Y * (i + 0.5)) / n : H * (0.42 + (0.5 * i) / n),
          f = 1.6 + R() * 1.5,
          p = R() * 6,
          m = 0.05 + R() * 0.09;
        for (const [c, lw] of [
          [b, 0.074],
          [a, 0.05],
        ]) {
          g.beginPath();
          for (let k = 0; k <= 60; k++) {
            const x = (X * k) / 60;
            g.lineTo(x, y0 + Math.sin(x * f * 2.2 + p) * m + Math.sin(x * f * 5 + p * 2) * m * 0.35);
          }
          g.strokeStyle = c;
          g.lineWidth = lw;
          g.lineCap = g.lineJoin = 'round';
          g.stroke();
        }
      }
      break;
    }
    case 'peaks': {
      if (top) {
        poly(
          g,
          [
            [0, W * 0.1],
            [L * 0.34, W],
            [0, W * 1.9],
          ],
          a,
        );
        poly(
          g,
          [
            [0, W * 0.45],
            [L * 0.2, W],
            [0, W * 1.55],
          ],
          b,
        );
        break;
      }
      const ridge = (base, h, n, c, seed) => {
        const q = rng(hash(d.pattern) + seed),
          p = [[0, H]];
        for (let i = 0; i <= n; i++) p.push([(w * i) / n, H * (base - (i % 2 ? h * (0.7 + q() * 0.5) : h * q() * 0.25))]);
        p.push([w, H]);
        poly(g, p, c);
        return p;
      };
      const p = ridge(0.78, 0.3, 9, a, 3);
      for (let i = 2; i < p.length - 1; i += 2) {
        const [x, y] = p[i],
          k = H * 0.085,
          m = w / 9;
        poly(
          g,
          [
            [x, y],
            [x + m * 0.3, y + k],
            [x + m * 0.1, y + k * 0.75],
            [x, y + k * 1.25],
            [x - m * 0.12, y + k * 0.72],
            [x - m * 0.3, y + k],
          ],
          '#ffffff',
        );
      }
      ridge(0.88, 0.2, 13, b, 11);
      break;
    }
    case 'tiles': {
      // painted tiles along the flanks and over the hood
      const q = side ? H * 0.23 : 0.29,
        tile = (x, y, k) => {
          rect(g, x, y, q, q, '#fbfbf7');
          g.save();
          g.translate(x + q / 2, y + q / 2);
          g.scale(q, q);
          for (let i = 0; i < 4; i++) {
            g.save();
            g.rotate(i * 1.5708);
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(0.24, -0.16, 0, -0.46);
            g.quadraticCurveTo(-0.24, -0.16, 0, 0);
            g.fillStyle = k ? a : '#2a4fa3';
            g.fill();
            g.beginPath();
            g.arc(0.5, -0.5, 0.2, 1.5708, 3.1416);
            g.lineTo(0.5, -0.5);
            g.closePath();
            g.fillStyle = b;
            g.fill();
            g.restore();
          }
          disc(g, 0, 0, 0.09, b);
          g.restore();
          g.strokeStyle = 'rgba(35,32,58,.35)';
          g.lineWidth = 0.008;
          g.strokeRect(x, y, q, q);
        };
      if (side) for (let i = 0; i * q < L; i++) for (let k = 0; k < 2; k++) tile(i * q, H * 0.5 + k * q, (i + k) % 2);
      else if (top) for (let i = 0; i < 4; i++) for (let k = 0; k * q < Y; k++) tile(L * 0.03 + i * q, k * q, (i + k) % 2);
      break;
    }
    case 'rays': {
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
    case 'flames': {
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
    case 'splash': {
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
    case 'shards': {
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
    case 'number': {
      // a roundel on each door and one on the hood, the way old racers wore them
      const door = (x, y, r) => {
        disc(g, x, y, r * 1.06, b);
        disc(g, x, y, r, a);
      };
      if (side) {
        rect(g, 0, H * 0.6, L, H * 0.035, a);
        rect(g, 0, H * 0.65, L, H * 0.014, a);
      } else if (top) {
        for (const s of [-1, 1]) rect(g, L * 0.02, W + s * W * 0.56 - 0.03, L * 0.3, 0.06, a);
        door(L * 0.2, W, Math.min(0.34, W * 0.42));
      }
      break;
    }
    case 'lavender': {
      const n = top ? 46 : 58;
      for (let i = 0; i < n; i++) {
        const x = X * (0.02 + 0.96 * R()),
          y = top ? Y * R() : H * (0.62 + 0.34 * R()),
          h = R.range(0.2, 0.36),
          t = top ? R() * 6.28 : R.range(-0.28, 0.28);
        g.save();
        g.translate(x, y);
        g.rotate(t);
        rect(g, -0.006, -h * 0.55, 0.012, h * 0.75, '#5f8a4f');
        for (let k = 0; k < 7; k++) {
          const s = 1 - k * 0.1;
          disc(g, -0.022 * s, -h * (0.4 + k * 0.085), 0.024 * s, k % 2 ? a : b, 0.018 * s);
          disc(g, 0.022 * s, -h * (0.42 + k * 0.085), 0.024 * s, k % 2 ? b : a, 0.018 * s);
        }
        g.restore();
      }
      break;
    }
    case 'shapes': {
      // penne, bow ties, shells and little stars
      const n = top ? 44 : 56;
      for (let i = 0; i < n; i++) {
        const x = X * R(),
          y = top ? Y * R() : H * R.range(0.24, 1),
          c = i % 3 ? a : b,
          k = R.range(0.75, 1.25);
        g.save();
        g.translate(x, y);
        g.rotate(R() * 6.28);
        g.scale(k, k);
        if (i % 4 === 0) {
          poly(
            g,
            [
              [-0.11, -0.035],
              [0.08, -0.035],
              [0.13, 0.035],
              [-0.06, 0.035],
            ],
            c,
          );
          g.strokeStyle = 'rgba(35,32,58,.4)';
          g.lineWidth = 0.007;
          for (const o of [-0.014, 0.014]) {
            g.beginPath();
            g.moveTo(-0.08, o);
            g.lineTo(0.1, o);
            g.stroke();
          }
        } else if (i % 4 === 1) {
          for (const s of [-1, 1])
            poly(
              g,
              [
                [0, -0.02],
                [s * 0.1, -0.06],
                [s * 0.085, 0],
                [s * 0.1, 0.06],
                [0, 0.02],
              ],
              c,
            );
        } else if (i % 4 === 2) {
          g.beginPath();
          g.arc(0, 0.02, 0.075, Math.PI, 0);
          g.quadraticCurveTo(0, 0.09, -0.075, 0.02);
          g.fillStyle = c;
          g.fill();
          g.strokeStyle = 'rgba(35,32,58,.4)';
          g.lineWidth = 0.007;
          for (const q of [-0.045, -0.015, 0.015, 0.045]) {
            g.beginPath();
            g.moveTo(q * 0.4, 0.05);
            g.lineTo(q, -0.045);
            g.stroke();
          }
        } else {
          const p = [];
          for (let q = 0; q < 10; q++)
            p.push([Math.cos(q * 0.628) * (q % 2 ? 0.026 : 0.06), Math.sin(q * 0.628) * (q % 2 ? 0.026 : 0.06)]);
          poly(g, p, c);
        }
        g.restore();
      }
      break;
    }
    case 'lights': {
      const rows = top ? 4 : 2;
      for (let r = 0; r < rows; r++) {
        const y0 = top ? (Y * (r + 0.3)) / rows : H * (0.36 + r * 0.24),
          span = 0.95,
          at = (x) => {
            const t = ((x / span + r * 0.5) % 1) * 2 - 1;
            return y0 + (1 - t * t) * 0.13;
          };
        g.beginPath();
        for (let x = 0; x <= X; x += 0.03) g.lineTo(x, at(x));
        g.strokeStyle = 'rgba(35,32,58,.85)';
        g.lineWidth = 0.016;
        g.stroke();
        for (let x = 0.06, i = 0; x < X; x += 0.135, i++) {
          const y = at(x) + 0.04;
          g.save();
          g.globalAlpha *= 0.3;
          disc(g, x, y, 0.062, a);
          g.restore();
          disc(g, x, y, 0.032, i % 3 ? a : b);
        }
      }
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
      drawDecal(g, k.id, k.c1 || '#ffffff', k.c2 || '#23203a', k.text ?? '27');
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
  { paint: '#c8352b', pattern: 'twin', c1: '#f4f1ea', c2: '#f2cf3c', sponsor: ['flour', 'brakes'] },
  { paint: '#2a4fa3', pattern: 'breton', c1: '#f4f1ea', c2: '#c8352b', sponsor: ['soda', 'tires'] },
  { paint: '#f2cf3c', pattern: 'flames', c1: '#c8352b', c2: '#23203a', sponsor: ['oil', 'radio'] },
  { paint: '#1b1f3b', pattern: 'lights', c1: '#ffd873', c2: '#e0574a', sponsor: ['radio', 'fair'] },
  { paint: '#f4f1ea', pattern: 'tiles', c1: '#1f6fa3', c2: '#f2cf3c', sponsor: ['soda', 'flour'] },
  { paint: '#7fb8d8', pattern: 'side', c1: '#f4f1ea', c2: '#c8352b', sponsor: ['brakes', 'oil'] },
  { paint: '#2f7d4f', pattern: 'noodles', c1: '#f3d68a', c2: '#8a5c16', sponsor: ['tires', 'fair'] },
  { paint: '#f4f1ea', pattern: 'gingham', c1: '#c8352b', c2: '#2f7d4f', sponsor: ['oil', 'tires'] },
  { paint: '#e8842c', pattern: 'split', c1: '#f4f1ea', c2: '#23203a', sponsor: ['soda', 'radio'] },
  { paint: '#5a4a86', pattern: 'lavender', c1: '#b9a6ea', c2: '#8d7bc0', sponsor: ['flour', 'radio'] },
  { paint: '#d9dde4', pattern: 'peaks', c1: '#6f8fc0', c2: '#2a4fa3', sponsor: ['brakes', 'flour'] },
  { paint: '#7a2140', pattern: 'number', c1: '#f4f1ea', c2: '#f2cf3c', sponsor: ['oil', 'soda'] },
].map((t, i) => ({ ...t, finish: i % 4 === 1 ? 'metallic' : 'gloss', number: [8, 14, 52, 71, 4, 33, 60, 17, 26, 95, 9, 47][i] }));
export const teamLivery = (i) => {
  const t = TEAM[i % TEAM.length];
  return {
    ...t,
    decals: [
      { id: 'num', zone: 'sides', x: 0.47, y: 0.62, s: 0.5, text: t.number },
      { id: t.sponsor[0], zone: 'sides', x: 0.77, y: 0.54, s: 0.5, c1: '#ffffff' },
      { id: t.sponsor[1], zone: 'sides', x: 0.2, y: 0.6, s: 0.4, c1: '#ffffff' },
      { id: 'num', zone: 'top', x: 0.2, y: 0.5, s: 0.66, r: 90, text: t.number },
      { id: t.sponsor[0], zone: 'tail', x: 0.5, y: 0.62, s: 0.6 },
    ],
  };
};
