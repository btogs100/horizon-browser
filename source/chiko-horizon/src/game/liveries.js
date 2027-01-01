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
  { id: 'shoptiles', name: 'Shop wall' },
  { id: 'corrugated', name: 'Tin shed' },
  { id: 'waves', name: 'Big surf' },
  { id: 'flags', name: 'Between the flags' },
  { id: 'swirl', name: 'Flat white' },
  { id: 'cane', name: 'Sugar cane' },
  { id: 'pearls', name: 'Pearls' },
  { id: 'rays', name: 'Sunburst' },
  { id: 'flames', name: 'Barbecue' },
  { id: 'splash', name: 'Red mud' },
  { id: 'shards', name: 'Gravel rash' },
  { id: 'number', name: 'Old racer' },
  { id: 'galahs', name: 'Galahs', lock: 1 },
  { id: 'opal', name: 'Opal', lock: 1 },
  { id: 'lights', name: 'String lights', lock: 1 },
];
export const DECALS = [
  { id: 'num', name: 'Race number' },
  { id: 'roll', name: 'Roll' },
  { id: 'sauce', name: 'Sauce bottle' },
  { id: 'ibis', name: 'Bin chicken' },
  { id: 'emu', name: 'Emu' },
  { id: 'wombat', name: 'Wombat' },
  { id: 'croc', name: 'Crocodile' },
  { id: 'mozzie', name: 'Mosquito' },
  { id: 'flipflop', name: 'Flip-flop' },
  { id: 'mango', name: 'Mango' },
  { id: 'wattle', name: 'Wattle' },
  { id: 'shades', name: 'Sunglasses' },
  { id: 'anchor', name: 'Anchor' },
  { id: 'star', name: 'Star' },
  { id: 'bolt', name: 'Bolt' },
  { id: 'fair', name: 'The Big Fry-Up' },
  { id: 'flour', name: 'Nan’s Flour' },
  { id: 'oil', name: 'Slippery Dip Oil' },
  { id: 'tires', name: 'Baldy’s Tires' },
  { id: 'soda', name: 'Fizzy Lizzy' },
  { id: 'radio', name: 'Saltwater Radio' },
  { id: 'brakes', name: 'Whoa Brakes' },
  { id: 'heart', name: 'I love Nan', lock: 1 },
  { id: 'visitor', name: 'Tourist', lock: 1 },
  { id: 'crown', name: 'Crown', lock: 1 },
];
export const DEFAULT_LIVERY = { paint: '#d3341f', finish: 'gloss', pattern: 'none', c1: '#fffdf4', c2: '#2b1d1a', decals: [] };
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
export function drawDecal(g, id, c1 = '#fff', c2 = '#2b1d1a', text = '27') {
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
  const SH = '400 $ "Bowlby One", "Arial Black", sans-serif',
    SA = '700 $ "Archivo Narrow", "Arial Narrow", sans-serif';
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
  /** A closed smooth shape through points. */
  const blob = (pts, c) => {
    const n = pts.length,
      q = (i) => pts[((i % n) + n) % n];
    g.beginPath();
    g.moveTo(...pts[0]);
    for (let i = 0; i < n; i++) {
      const [a, b, e, f] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
      g.bezierCurveTo(
        b[0] + (e[0] - a[0]) / 6,
        b[1] + (e[1] - a[1]) / 6,
        e[0] - (f[0] - b[0]) / 6,
        e[1] - (f[1] - b[1]) / 6,
        e[0],
        e[1],
      );
    }
    g.fillStyle = c;
    g.fill();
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
    case 'roll':
      g.save();
      g.rotate(-0.62);
      g.beginPath();
      g.roundRect(-0.44, -0.145, 0.94, 0.29, 0.1);
      g.fillStyle = '#dc8f26';
      g.fill();
      rect(g, -0.36, -0.105, 0.78, 0.035, '#ffd27a');
      for (const [x, y, r] of [
        [0.1, 0.02, 0.022],
        [0.22, 0.07, 0.016],
        [0.3, -0.03, 0.024],
        [0.18, -0.05, 0.014],
        [0.38, 0.06, 0.02],
        [0.08, 0.09, 0.015],
      ])
        disc(g, x, y, r, '#8a4a10');
      disc(g, 0.49, 0, 0.045, '#8fae5a', 0.115);
      poly(
        g,
        [
          [-0.52, -0.17],
          [0.02, -0.17],
          [0.07, -0.11],
          [0.01, -0.06],
          [0.06, 0],
          [0.01, 0.06],
          [0.07, 0.11],
          [0.02, 0.17],
          [-0.52, 0.17],
        ],
        '#fffdf4',
      );
      for (const y of [-0.12, -0.02, 0.08]) rect(g, -0.52, y, 0.52, 0.045, '#d3341f');
      g.restore();
      break;
    case 'sauce':
      poly(
        g,
        [
          [-0.025, -0.5],
          [0.025, -0.5],
          [0.07, -0.26],
          [-0.07, -0.26],
        ],
        '#fffdf4',
      );
      g.beginPath();
      g.roundRect(-0.19, -0.28, 0.38, 0.78, 0.09);
      g.fillStyle = '#d3341f';
      g.fill();
      rect(g, -0.13, -0.3, 0.26, 0.09, '#fffdf4');
      g.beginPath();
      g.roundRect(-0.19, -0.06, 0.38, 0.32, 0.01);
      g.fillStyle = '#fffdf4';
      g.fill();
      T('sauce', 0.15, SA, '#2b1d1a', null, 0.105, 0.33);
      rect(g, -0.13, 0.3, 0.05, 0.14, 'rgba(255,255,255,.5)');
      break;
    case 'ibis':
      line(
        [
          [-0.04, 0.2],
          [-0.06, 0.48],
        ],
        0.032,
        c2,
      );
      line(
        [
          [0.08, 0.2],
          [0.1, 0.48],
        ],
        0.032,
        c2,
      );
      poly(
        g,
        [
          [-0.26, -0.02],
          [-0.5, 0.2],
          [-0.2, 0.18],
        ],
        c2,
      );
      blob(
        [
          [-0.36, 0.02],
          [-0.14, -0.14],
          [0.12, -0.12],
          [0.26, 0.03],
          [0.12, 0.2],
          [-0.18, 0.2],
        ],
        c1,
      );
      line(
        [
          [0.17, -0.02],
          [0.26, -0.14],
          [0.23, -0.28],
          [0.25, -0.38],
        ],
        0.085,
        c2,
      );
      disc(g, 0.26, -0.4, 0.085, c2);
      line(
        [
          [0.31, -0.41],
          [0.4, -0.38],
          [0.46, -0.3],
          [0.48, -0.18],
        ],
        0.036,
        c2,
      );
      break;
    case 'emu':
      for (const [a, b, c, d] of [
        [-0.04, 0.12, -0.1, 0.46],
        [0.08, 0.12, 0.14, 0.46],
      ]) {
        line(
          [
            [a, b],
            [(a + c) / 2 + 0.05, (b + d) / 2],
            [c, d],
            [c + 0.1, d],
          ],
          0.036,
          c1,
        );
      }
      blob(
        [
          [-0.46, 0.04],
          [-0.26, -0.12],
          [0.02, -0.14],
          [0.18, -0.06],
          [0.22, -0.26],
          [0.27, -0.44],
          [0.35, -0.49],
          [0.4, -0.42],
          [0.34, -0.3],
          [0.32, -0.02],
          [0.18, 0.15],
          [-0.2, 0.18],
        ],
        c1,
      );
      poly(
        g,
        [
          [0.37, -0.46],
          [0.5, -0.38],
          [0.38, -0.38],
        ],
        c1,
      );
      disc(g, 0.345, -0.43, 0.018, c2);
      break;
    case 'wombat':
      for (const x of [-0.24, -0.06, 0.16, 0.3]) {
        g.beginPath();
        g.roundRect(x - 0.06, 0.12, 0.13, 0.22, 0.05);
        g.fillStyle = '#5a4232';
        g.fill();
      }
      blob(
        [
          [-0.46, 0.02],
          [-0.36, -0.16],
          [-0.12, -0.24],
          [0.2, -0.26],
          [0.44, -0.1],
          [0.46, 0.12],
          [0.24, 0.24],
          [-0.2, 0.24],
          [-0.42, 0.16],
        ],
        '#8a6a50',
      );
      for (const x of [-0.33, -0.2])
        poly(
          g,
          [
            [x - 0.05, -0.15],
            [x, -0.29],
            [x + 0.06, -0.17],
          ],
          '#5a4232',
        );
      disc(g, -0.445, 0.02, 0.05, '#2b1d1a', 0.06);
      disc(g, -0.33, -0.05, 0.026, '#2b1d1a');
      break;
    case 'croc':
      blob(
        [
          [-0.5, 0.02],
          [-0.44, -0.04],
          [-0.26, -0.06],
          [-0.18, -0.14],
          [0.06, -0.13],
          [0.26, -0.06],
          [0.5, 0.0],
          [0.3, 0.09],
          [0.06, 0.12],
          [-0.18, 0.12],
          [-0.44, 0.08],
        ],
        '#5f7a3a',
      );
      for (let i = 0; i < 9; i++)
        poly(
          g,
          [
            [-0.1 + i * 0.06, -0.115 + i * 0.013],
            [-0.065 + i * 0.06, -0.18 + i * 0.013],
            [-0.03 + i * 0.06, -0.11 + i * 0.013],
          ],
          '#48602a',
        );
      for (let i = 0; i < 6; i++)
        poly(
          g,
          [
            [-0.46 + i * 0.04, 0.02],
            [-0.44 + i * 0.04, 0.055],
            [-0.42 + i * 0.04, 0.02],
          ],
          '#fffdf4',
        );
      for (const x of [-0.08, 0.14])
        line(
          [
            [x, 0.09],
            [x - 0.05, 0.19],
            [x - 0.11, 0.2],
          ],
          0.06,
          '#48602a',
        );
      disc(g, -0.2, -0.13, 0.04, '#f5b21c');
      disc(g, -0.2, -0.13, 0.014, '#2b1d1a', 0.034);
      break;
    case 'mozzie':
      for (const s of [-1, 1]) {
        g.save();
        g.rotate(s * 0.62);
        g.globalAlpha *= 0.72;
        disc(g, s * 0.03, -0.26, 0.075, '#dfeaf0', 0.24);
        g.globalAlpha /= 0.72;
        g.restore();
        for (const [a, b] of [
          [-0.05, -0.28],
          [0.06, 0.02],
          [0.16, 0.34],
        ])
          line(
            [
              [0, a],
              [s * 0.2, a + b * 0.2 - 0.06],
              [s * 0.34, a + b + 0.12],
            ],
            0.018,
            c2,
          );
      }
      disc(g, 0, 0.2, 0.05, c2, 0.24);
      for (let i = 0; i < 4; i++) rect(g, -0.045, 0.08 + i * 0.075, 0.09, 0.026, '#fffdf4');
      disc(g, 0, -0.07, 0.075, c2, 0.09);
      disc(g, 0, -0.2, 0.05, c2);
      line(
        [
          [0, -0.24],
          [0, -0.5],
        ],
        0.016,
        c2,
      );
      break;
    case 'flipflop':
      g.save();
      g.rotate(0.3);
      blob(
        [
          [0, -0.48],
          [0.19, -0.34],
          [0.17, -0.04],
          [0.13, 0.2],
          [0.14, 0.4],
          [0, 0.49],
          [-0.13, 0.4],
          [-0.12, 0.2],
          [-0.18, -0.04],
          [-0.17, -0.34],
        ],
        c2,
      );
      blob(
        [
          [0, -0.45],
          [0.16, -0.32],
          [0.14, -0.04],
          [0.1, 0.2],
          [0.11, 0.38],
          [0, 0.46],
          [-0.1, 0.38],
          [-0.09, 0.2],
          [-0.15, -0.04],
          [-0.14, -0.32],
        ],
        '#3fa7a5',
      );
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, -0.27);
        g.quadraticCurveTo(s * 0.12, -0.16, s * 0.135, 0.07);
        g.strokeStyle = c1;
        g.lineWidth = 0.05;
        g.lineCap = 'round';
        g.stroke();
      }
      disc(g, 0, -0.28, 0.035, c1);
      g.restore();
      break;
    case 'mango':
      g.save();
      g.rotate(-0.5);
      blob(
        [
          [-0.42, 0.02],
          [-0.24, -0.24],
          [0.1, -0.27],
          [0.38, -0.12],
          [0.44, 0.1],
          [0.2, 0.28],
          [-0.2, 0.24],
        ],
        '#f5a51f',
      );
      g.globalAlpha *= 0.7;
      disc(g, -0.16, -0.06, 0.2, '#e2553a', 0.13);
      g.globalAlpha /= 0.7;
      disc(g, 0.12, -0.14, 0.12, '#ffd36a', 0.05);
      g.restore();
      leaf(0.3, -0.36, 0.2, 1.2, '#4f8f4a', '#2f6a38');
      break;
    case 'wattle':
      line(
        [
          [-0.42, 0.42],
          [-0.1, 0.06],
          [0.36, -0.42],
        ],
        0.03,
        '#6b5a34',
      );
      for (const [x, y, a] of [
        [-0.36, 0.14, -0.5],
        [-0.1, 0.32, 2.1],
        [0.06, -0.28, -0.4],
        [0.34, 0.0, 2],
      ])
        leaf(x, y, 0.2, a, '#5f8a4f', '#3f6a38');
      for (const [x, y, r] of [
        [-0.24, 0.0, 0.09],
        [-0.08, -0.1, 0.1],
        [0.04, 0.14, 0.09],
        [0.17, 0.0, 0.1],
        [0.14, -0.22, 0.09],
        [0.3, -0.18, 0.08],
        [0.3, -0.36, 0.07],
        [-0.26, 0.24, 0.08],
      ]) {
        disc(g, x, y, r, '#f5c022');
        for (let i = 0; i < 9; i++)
          disc(g, x + Math.cos(i * 0.7) * r * 0.86, y + Math.sin(i * 0.7) * r * 0.86, r * 0.2, '#ffdf5e');
      }
      break;
    case 'shades':
      for (const s of [-1, 1]) {
        blob(
          [
            [s * 0.05, -0.12],
            [s * 0.26, -0.18],
            [s * 0.47, -0.12],
            [s * 0.42, 0.13],
            [s * 0.24, 0.2],
            [s * 0.08, 0.1],
          ],
          c1,
        );
        blob(
          [
            [s * 0.09, -0.09],
            [s * 0.26, -0.135],
            [s * 0.42, -0.09],
            [s * 0.38, 0.1],
            [s * 0.24, 0.155],
            [s * 0.12, 0.08],
          ],
          c2,
        );
        line(
          [
            [s * 0.2 - 0.05, 0.04],
            [s * 0.2 + 0.05, -0.08],
          ],
          0.03,
          'rgba(255,255,255,.55)',
        );
      }
      rect(g, -0.07, -0.12, 0.14, 0.05, c1);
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
      for (let i = 0; i < 3; i++)
        line(
          [
            [-0.12 + i * 0.12, -0.3],
            [-0.15 + i * 0.12, -0.36],
            [-0.09 + i * 0.12, -0.42],
            [-0.12 + i * 0.12, -0.49],
          ],
          0.028,
          c1,
        );
      g.beginPath();
      g.roundRect(-0.3, -0.26, 0.6, 0.15, 0.06);
      g.fillStyle = '#dc8f26';
      g.fill();
      T('The Big', 0.17, SH, c1, null, 0.01, 0.7);
      T('Fry-Up', 0.27, SH, c1, null, 0.24);
      break;
    case 'flour':
      plaque('#ef7f98', 0.44);
      T('Nan’s', 0.21, SH, '#fffdf4', null, -0.035, 0.8);
      T('flour, sifted twice', 0.1, SA, '#2b1d1a', null, 0.125);
      break;
    case 'oil':
      disc(g, 0, 0, 0.5, '#2f6b4f', 0.25);
      g.beginPath();
      g.ellipse(0, 0, 0.47, 0.22, 0, 0, 7);
      g.strokeStyle = '#f5b21c';
      g.lineWidth = 0.018;
      g.stroke();
      T('Slippery Dip', 0.15, SH, '#fffdf4', null, -0.035, 0.8);
      T('motor oil', 0.09, SA, '#f5b21c', null, 0.1);
      break;
    case 'tires':
      T('Baldy’s', 0.26, SH, c1, null, -0.09);
      T('tires', 0.17, SA, c1, null, 0.12);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) rect(g, s * 0.31 - 0.16, 0.08 + i * 0.035, 0.32, 0.015, c1);
      break;
    case 'soda':
      plaque('#1d8fd0', 0.4, 0.2);
      T('Fizzy Lizzy', 0.19, SH, '#fffdf4', null, 0.01, 0.8);
      for (const [x, y, r] of [
        [-0.42, -0.02, 0.028],
        [0.42, 0.04, 0.03],
        [0.38, -0.08, 0.018],
        [-0.38, 0.09, 0.018],
      ])
        ring(x, y, r, 0.01, '#fffdf4');
      break;
    case 'radio':
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let i = 0; i <= 40; i++) g.lineTo(-0.44 + i * 0.022, -0.3 + k * 0.075 + Math.sin(i * 0.78 + k * 0.7) * 0.03);
        g.strokeStyle = ['#7fc8ea', '#3fa7a5', c1][k];
        g.lineWidth = 0.034;
        g.lineCap = 'round';
        g.stroke();
      }
      T('Saltwater', 0.2, SH, c1, null, 0.04);
      T('radio', 0.15, SA, c1, null, 0.2);
      break;
    case 'brakes':
      plaque('#d3341f', 0.4);
      T('Whoa', 0.21, SH, '#fffdf4', null, -0.03, 0.76);
      T('brakes', 0.115, SA, '#ffd36a', null, 0.115);
      break;
    case 'heart':
      g.beginPath();
      g.moveTo(0, 0.44);
      g.bezierCurveTo(-0.62, 0.02, -0.42, -0.46, 0, -0.18);
      g.bezierCurveTo(0.42, -0.46, 0.62, 0.02, 0, 0.44);
      g.fillStyle = '#d3341f';
      g.fill();
      poly(
        g,
        [
          [-0.5, -0.02],
          [0.5, -0.1],
          [0.44, 0.02],
          [0.5, 0.12],
          [-0.5, 0.2],
          [-0.44, 0.08],
        ],
        '#fffdf4',
      );
      g.save();
      g.rotate(-0.08);
      T('Nan', 0.18, SH, '#2b1d1a', null, 0.055, 0.6);
      g.restore();
      break;
    case 'visitor':
      // sun hat, sunglasses, camera, no idea where the hotel is
      disc(g, 0, 0.02, 0.27, '#f0c49a', 0.3);
      disc(g, 0, -0.18, 0.5, '#f3e2b0', 0.12);
      g.beginPath();
      g.ellipse(0, -0.2, 0.27, 0.24, 0, Math.PI, 0);
      g.fillStyle = '#f3e2b0';
      g.fill();
      rect(g, -0.27, -0.25, 0.54, 0.06, '#d3341f');
      for (const s of [-1, 1]) disc(g, s * 0.12, 0.0, 0.1, '#2b1d1a', 0.08);
      line(
        [
          [-0.04, -0.01],
          [0.04, -0.01],
        ],
        0.025,
        '#2b1d1a',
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
      rect(g, -0.035, 0.03, 0.07, 0.09, '#ffffff'); // zinc on the nose
      g.beginPath();
      g.roundRect(-0.17, 0.3, 0.34, 0.2, 0.03);
      g.fillStyle = '#2b1d1a';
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
        '#f5b21c',
      );
      for (const [x, y] of [
        [-0.46, -0.27],
        [0, -0.38],
        [0.46, -0.27],
      ])
        disc(g, x, y, 0.055, '#d3341f');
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
    case 'shoptiles': {
      // the row of tiles that runs along the wall of every shop, here along the flanks and over the hood
      const q = side ? H * 0.17 : 0.24,
        y0 = side ? H * 0.52 : 0,
        rows = side ? 2 : Math.ceil(Y / q),
        cols = top ? 4 : Math.ceil(X / q);
      if (!side && !top) break;
      for (let i = 0; i < cols; i++)
        for (let k = 0; k < rows; k++) {
          const x = i * q + (top ? L * 0.03 : 0),
            y = y0 + k * q,
            odd = (i + k) % 2;
          rect(g, x, y, q, q, odd ? '#fffdf4' : a);
          poly(
            g,
            [
              [x + q / 2, y + q * 0.16],
              [x + q * 0.84, y + q / 2],
              [x + q / 2, y + q * 0.84],
              [x + q * 0.16, y + q / 2],
            ],
            odd ? b : '#fffdf4',
          );
          g.strokeStyle = 'rgba(43,29,26,.35)';
          g.lineWidth = 0.008;
          g.strokeRect(x, y, q, q);
        }
      break;
    }
    case 'corrugated': {
      const q = 0.09,
        y0 = top ? 0 : H * 0.44;
      rect(g, 0, y0, X, Y - y0, a);
      for (let x = 0; x < X; x += q) {
        rect(g, x, y0, q * 0.32, Y - y0, 'rgba(43,29,26,.2)');
        rect(g, x + q * 0.52, y0, q * 0.24, Y - y0, 'rgba(255,255,255,.3)');
      }
      // rust, from the screws down
      for (let i = 0; i < (top ? 14 : 22); i++) {
        const x = Math.floor((R() * X) / q) * q + q * 0.5,
          y = y0 + R() * (Y - y0) * 0.8,
          h = R.range(0.06, 0.3);
        g.save();
        g.globalAlpha *= 0.75;
        disc(g, x, y, R.range(0.02, 0.05), b);
        poly(
          g,
          [
            [x - 0.02, y],
            [x + 0.02, y],
            [x + 0.004, y + h],
            [x - 0.004, y + h],
          ],
          b,
        );
        g.restore();
      }
      if (!top) rect(g, 0, y0 - 0.02, X, 0.024, b);
      break;
    }
    case 'waves': {
      const sea = (y0, amp, len, c, foam) => {
        g.beginPath();
        g.moveTo(0, Y);
        for (let x = 0; x <= X + len; x += len) {
          // every wave leans forward and breaks
          g.lineTo(x, y0 + amp);
          g.bezierCurveTo(x + len * 0.16, y0 + amp * 0.2, x + len * 0.3, y0 - amp, x + len * 0.62, y0 - amp * 0.9);
          g.bezierCurveTo(x + len * 0.44, y0 - amp * 0.4, x + len * 0.5, y0 + amp * 0.5, x + len, y0 + amp);
        }
        g.lineTo(X + len, Y);
        g.closePath();
        g.fillStyle = c;
        g.fill();
        if (!foam) return;
        for (let x = 0; x <= X; x += len)
          for (let i = 0; i < 6; i++)
            disc(g, x + len * (0.6 - i * 0.07), y0 - amp * (0.9 - i * 0.06) - 0.012, 0.018 + (i % 3) * 0.008, '#ffffff');
      };
      if (top) {
        for (let k = 0; k < 7; k++) {
          g.beginPath();
          for (let i = 0; i <= 50; i++) g.lineTo(L * 0.04 + k * 0.17 + Math.sin(i * 0.5 + k) * 0.05, (Y * i) / 50);
          g.strokeStyle = k % 2 ? a : b;
          g.lineWidth = 0.055;
          g.stroke();
        }
        break;
      }
      sea(H * 0.62, H * 0.1, 0.72, b, 0);
      sea(H * 0.76, H * 0.12, 0.95, a, 1);
      break;
    }
    case 'flags': {
      // red over yellow, the way the beach is marked; swim between them
      const q = 0.62;
      if (side) {
        rect(g, 0, H * 0.4, X, H * 0.27, a);
        rect(g, 0, H * 0.67, X, H * 0.33, b);
      } else if (top) {
        for (const s of [-1, 1]) {
          rect(g, 0, W + s * W * 0.5 - 0.17, X, 0.17, a);
          rect(g, 0, W + s * W * 0.5, X, 0.17, b);
        }
        for (let x = 0; x < X; x += q) rect(g, x, 0, 0.02, Y, 'rgba(43,29,26,.12)');
      } else {
        rect(g, 0, H * 0.4, X, H * 0.27, a);
        rect(g, 0, H * 0.67, X, H * 0.33, b);
      }
      break;
    }
    case 'swirl': {
      // milk poured into coffee by somebody with a steady hand
      const leafy = (cx, cy, r, tilt) => {
        g.save();
        g.translate(cx, cy);
        g.rotate(tilt);
        for (let i = 7; i > 0; i--) {
          const q = (r * i) / 7;
          g.beginPath();
          g.moveTo(0, q * 0.95);
          g.bezierCurveTo(-q * 1.15, q * 0.1, -q * 0.75, -q * 0.9, 0, -q * 0.42);
          g.bezierCurveTo(q * 0.75, -q * 0.9, q * 1.15, q * 0.1, 0, q * 0.95);
          g.fillStyle = i % 2 ? a : b;
          g.fill();
        }
        g.restore();
      };
      if (top) {
        leafy(L * 0.17, W, W * 0.72, 1.5708);
        leafy(L * 0.55, W, W * 0.6, 1.5708);
        break;
      }
      const n = Math.max(2, Math.round(X / 1.05));
      for (let i = 0; i < n; i++) {
        const x = (X * (i + 0.5)) / n,
          r = H * (i % 2 ? 0.17 : 0.23);
        disc(g, x, H * 0.68, r * 1.24, a);
        disc(g, x, H * 0.68, r * 1.1, b);
        leafy(x, H * 0.69, r, i % 2 ? 0.5 : -0.35);
      }
      break;
    }
    case 'cane': {
      if (top) {
        for (let y = 0.03; y < Y; y += 0.115) {
          rect(g, 0, y, L * 0.31, 0.05, a);
          for (let x = R() * 0.2; x < L * 0.3; x += 0.24) rect(g, x, y - 0.004, 0.022, 0.058, b);
        }
        break;
      }
      for (let x = 0.02; x < X; x += 0.1) {
        const h = H * R.range(0.42, 0.62),
          lean = R.range(-0.05, 0.05);
        g.save();
        g.translate(x, H);
        g.rotate(lean);
        rect(g, -0.022, -h, 0.044, h, a);
        for (let y = R() * 0.1; y < h; y += 0.15) rect(g, -0.026, -y, 0.052, 0.018, b);
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(0, -h + 0.03);
          g.quadraticCurveTo(s * 0.1, -h - 0.16, s * R.range(0.16, 0.26), -h + R.range(-0.04, 0.08));
          g.quadraticCurveTo(s * 0.08, -h - 0.1, 0, -h + 0.03);
          g.fillStyle = b;
          g.fill();
        }
        g.restore();
      }
      break;
    }
    case 'pearls': {
      // one long necklace, worn low
      const rows = top ? 2 : 1,
        span = 1.5,
        n = Math.ceil(X / 0.16);
      for (let r = 0; r < rows; r++) {
        const at = (x) => {
          const t = ((x / span + 0.2) % 1) * 2 - 1;
          return [(top ? Y * (r ? 0.74 : 0.12) : H * 0.52) + (1 - t * t) * H * 0.2, 1 - t * t];
        };
        g.beginPath();
        for (let x = 0; x <= X; x += 0.03) g.lineTo(x, at(x)[0]);
        g.strokeStyle = b;
        g.lineWidth = 0.018;
        g.stroke();
        for (let i = 0; i <= n; i++) {
          const x = i * 0.16 + 0.05,
            [y, k] = at(x),
            q = 0.05 + 0.034 * k;
          disc(g, x + 0.012, y + 0.018, q, 'rgba(43,29,26,.32)');
          disc(g, x, y, q, a);
          disc(g, x + q * 0.2, y + q * 0.24, q * 0.7, 'rgba(231,143,168,.28)');
          disc(g, x - q * 0.32, y - q * 0.36, q * 0.3, 'rgba(255,255,255,.95)');
        }
      }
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
    case 'galahs': {
      // a mob of them, all shouting
      const n = top ? 15 : 19;
      for (let i = 0; i < n; i++) {
        const x = X * ((i + 0.5) / n + (R() - 0.5) * 0.05),
          y = top ? Y * R() : H * R.range(0.36, 0.9),
          k = R.range(0.16, 0.27);
        g.save();
        g.translate(x, y);
        g.rotate(R.range(-0.5, 0.3));
        g.scale(k, k);
        // gray wings up, pink underneath, pale crest
        poly(
          g,
          [
            [-0.1, 0.02],
            [0.12, -0.75],
            [0.42, -0.55],
            [0.3, 0.05],
          ],
          b,
        );
        g.beginPath();
        g.ellipse(0.02, 0.06, 0.5, 0.2, 0.12, 0, 7);
        g.fillStyle = a;
        g.fill();
        poly(
          g,
          [
            [0.4, 0.05],
            [0.95, 0.12],
            [0.9, 0.28],
            [0.36, 0.2],
          ],
          b,
        );
        disc(g, -0.46, -0.08, 0.17, a);
        poly(
          g,
          [
            [-0.56, -0.2],
            [-0.36, -0.36],
            [-0.32, -0.14],
          ],
          '#ffe3e4',
        );
        poly(
          g,
          [
            [-0.6, -0.12],
            [-0.76, 0.0],
            [-0.58, 0.02],
          ],
          '#f4ecd8',
        );
        disc(g, -0.5, -0.1, 0.03, '#2b1d1a');
        poly(
          g,
          [
            [-0.12, 0.04],
            [-0.02, -0.62],
            [0.3, -0.72],
            [0.2, 0.08],
          ],
          b,
        );
        g.restore();
      }
      break;
    }
    case 'opal': {
      // chips of fire in dark stone
      rect(g, 0, top ? 0 : H * 0.34, X, Y, 'rgba(26,29,54,.72)');
      const cols = [a, b, '#ef7f98', '#1d8fd0', '#8d7cc0', '#9bdf8a', '#ff8a4a'],
        n = top ? 150 : 170;
      for (let i = 0; i < n; i++) {
        const x = X * R(),
          y = top ? Y * R() : H * R.range(0.34, 1),
          t = R() * 6.28,
          m = 5 + (i % 3),
          r = R.range(0.05, 0.15);
        g.save();
        g.globalAlpha *= R.range(0.45, 0.95);
        poly(
          g,
          Array.from({ length: m }, (_, k) => {
            const q = r * (0.6 + 0.4 * Math.abs(Math.sin(k * 3.1 + i)));
            return [x + Math.cos(t + (k / m) * 6.283) * q * 1.3, y + Math.sin(t + (k / m) * 6.283) * q];
          }),
          cols[i % cols.length],
        );
        g.restore();
      }
      if (!top) rect(g, 0, H * 0.33, X, 0.018, b);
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
        g.strokeStyle = 'rgba(43,29,26,.85)';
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
      drawDecal(g, k.id, k.c1 || '#ffffff', k.c2 || '#2b1d1a', k.text ?? '27');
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
  { paint: '#d3341f', pattern: 'twin', c1: '#fffdf4', c2: '#f5b21c', sponsor: ['flour', 'brakes'] },
  { paint: '#14699c', pattern: 'waves', c1: '#fffdf4', c2: '#7fc0da', sponsor: ['soda', 'tires'] },
  { paint: '#f5b21c', pattern: 'flames', c1: '#d3341f', c2: '#2b1d1a', sponsor: ['oil', 'radio'] },
  { paint: '#1a1d36', pattern: 'lights', c1: '#ffd36a', c2: '#ef7f98', sponsor: ['radio', 'fair'] },
  { paint: '#fffdf4', pattern: 'shoptiles', c1: '#2f6b4f', c2: '#d3341f', sponsor: ['soda', 'flour'] },
  { paint: '#7fc0da', pattern: 'side', c1: '#fffdf4', c2: '#d3341f', sponsor: ['brakes', 'oil'] },
  { paint: '#2f6b4f', pattern: 'rays', c1: '#3f8a64', c2: '#f5b21c', sponsor: ['tires', 'fair'] },
  { paint: '#e9e2cf', pattern: 'corrugated', c1: '#b8beb9', c2: '#a5512a', sponsor: ['oil', 'tires'] },
  { paint: '#e8822a', pattern: 'split', c1: '#fffdf4', c2: '#2b1d1a', sponsor: ['soda', 'radio'] },
  { paint: '#cfd3cf', pattern: 'galahs', c1: '#ef7f98', c2: '#7f8a88', sponsor: ['flour', 'radio'] },
  { paint: '#b5482a', pattern: 'splash', c1: '#7a3a1c', c2: '#e2a06a', sponsor: ['brakes', 'flour'] },
  { paint: '#4a3a6a', pattern: 'number', c1: '#fffdf4', c2: '#f5b21c', sponsor: ['oil', 'soda'] },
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
