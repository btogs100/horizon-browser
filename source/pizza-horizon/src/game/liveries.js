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
  { id: 'hood', name: 'Dark hood' },
  { id: 'quilt', name: 'Barn quilt' },
  { id: 'plaid', name: 'Flannel' },
  { id: 'peaks', name: 'Peaks' },
  { id: 'contour', name: 'Trail map' },
  { id: 'rays', name: 'Sunrise' },
  { id: 'napkin', name: 'Diner checks' },
  { id: 'flames', name: 'Flames' },
  { id: 'splash', name: 'Paint splash' },
  { id: 'shards', name: 'Shards' },
  { id: 'number', name: 'Old racer' },
  { id: 'aspen', name: 'Aspen leaves', lock: 1 },
  { id: 'trout', name: 'Trout', lock: 1 },
  { id: 'stars', name: 'Night sky', lock: 1 },
];
export const DECALS = [
  { id: 'num', name: 'Race number' },
  { id: 'slice', name: 'Slice' },
  { id: 'pie', name: 'Whole pie' },
  { id: 'pine', name: 'Pine' },
  { id: 'range', name: 'The Big Slice' },
  { id: 'antlers', name: 'Antlers' },
  { id: 'star', name: 'Star' },
  { id: 'bolt', name: 'Bolt' },
  { id: 'columbine', name: 'Wildflower' },
  { id: 'heron', name: 'Heron' },
  { id: 'hat', name: 'Ranch hat' },
  { id: 'basil', name: 'Basil' },
  { id: 'boot', name: 'Hollow boot' },
  { id: 'nona', name: "Nona's Oven" },
  { id: 'oil', name: 'Kettle Oil' },
  { id: 'tires', name: 'Rolling Pin Tires' },
  { id: 'soda', name: 'Halfmile Soda' },
  { id: 'radio', name: 'Front Porch 88' },
  { id: 'brakes', name: 'Whoa Nelly Brakes' },
  { id: 'fair', name: 'County Fair' },
  { id: 'heart', name: 'Heart', lock: 1 },
  { id: 'visitor', name: 'Visitor', lock: 1 },
  { id: 'crown', name: 'Crown', lock: 1 },
];
export const DEFAULT_LIVERY = { paint: '#b8402c', finish: 'gloss', pattern: 'none', c1: '#f1e6cc', c2: '#2b1a10', decals: [] };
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
  const SH = '400 $ "Alfa Slab One", Georgia, serif',
    SA = '800 $ "National Park", "Arial Narrow", sans-serif';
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
  switch (id) {
    case 'num':
      disc(g, 0, 0, 0.5, c1);
      ring(0, 0, 0.45, 0.035, c2);
      T(String(text).slice(0, 3), String(text).length > 2 ? 0.5 : 0.68, SA, c2, null, 0.035);
      break;
    case 'slice':
      poly(
        g,
        [
          [-0.42, -0.3],
          [0.42, -0.3],
          [0, 0.5],
        ],
        '#eebc4c',
      );
      g.beginPath();
      g.roundRect(-0.48, -0.46, 0.96, 0.2, 0.1);
      g.fillStyle = '#c98a43';
      g.fill();
      for (const [x, y, r] of [
        [-0.18, -0.13, 0.095],
        [0.17, -0.09, 0.1],
        [0.0, 0.14, 0.085],
      ])
        disc(g, x, y, r, '#b3352a');
      poly(
        g,
        [
          [0.24, 0.05],
          [0.3, 0.05],
          [0.29, 0.2],
          [0.26, 0.23],
          [0.23, 0.18],
        ],
        '#eebc4c',
      );
      break;
    case 'pie':
      disc(g, 0, 0, 0.5, '#c98a43');
      disc(g, 0, 0, 0.43, '#b8402c');
      disc(g, 0, 0, 0.4, '#eebc4c');
      for (let i = 0; i < 8; i++) {
        const t = i * 0.7854 + 0.39;
        disc(g, Math.cos(t) * 0.25, Math.sin(t) * 0.25, 0.072, '#b3352a');
      }
      disc(g, 0, 0, 0.06, '#5d8a3a');
      for (let i = 0; i < 4; i++)
        line(
          [
            [Math.cos(i * 0.7854) * 0.46, Math.sin(i * 0.7854) * 0.46],
            [-Math.cos(i * 0.7854) * 0.46, -Math.sin(i * 0.7854) * 0.46],
          ],
          0.018,
          'rgba(120,60,20,.55)',
        );
      break;
    case 'pine':
      rect(g, -0.045, 0.3, 0.09, 0.2, '#6b4a30');
      for (let i = 0; i < 4; i++) {
        const w = 0.14 + i * 0.09,
          y = -0.5 + i * 0.19;
        poly(
          g,
          [
            [0, y],
            [w, y + 0.29],
            [-w, y + 0.29],
          ],
          i % 2 ? '#2f5a4f' : '#3d6f5e',
        );
      }
      break;
    case 'range':
      disc(g, 0.18, -0.16, 0.17, '#e3a53a');
      poly(
        g,
        [
          [-0.5, 0.32],
          [-0.08, -0.4],
          [0.34, 0.32],
        ],
        '#5f87a0',
      );
      poly(
        g,
        [
          [-0.21, -0.18],
          [-0.08, -0.4],
          [0.05, -0.18],
          [-0.02, -0.11],
          [-0.08, -0.2],
          [-0.14, -0.1],
        ],
        '#fffaf0',
      );
      poly(
        g,
        [
          [0.0, 0.32],
          [0.26, -0.06],
          [0.5, 0.32],
        ],
        '#2f5a4f',
      );
      rect(g, -0.5, 0.32, 1, 0.06, c1);
      break;
    case 'antlers':
      for (const s of [-1, 1]) {
        line(
          [
            [s * 0.05, 0.36],
            [s * 0.16, 0.1],
            [s * 0.38, -0.02],
            [s * 0.45, -0.32],
          ],
          0.07,
          c1,
        );
        line(
          [
            [s * 0.17, 0.08],
            [s * 0.13, -0.24],
          ],
          0.055,
          c1,
        );
        line(
          [
            [s * 0.3, 0.0],
            [s * 0.29, -0.34],
          ],
          0.055,
          c1,
        );
      }
      poly(
        g,
        [
          [-0.1, 0.3],
          [0.1, 0.3],
          [0.06, 0.5],
          [-0.06, 0.5],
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
    case 'columbine':
      for (let i = 0; i < 5; i++) {
        g.save();
        g.rotate(i * 1.2566);
        poly(
          g,
          [
            [0, -0.5],
            [0.13, -0.24],
            [0, -0.06],
            [-0.13, -0.24],
          ],
          '#7d7fc4',
        );
        g.restore();
      }
      for (let i = 0; i < 5; i++) {
        g.save();
        g.rotate(i * 1.2566 + 0.628);
        disc(g, 0, -0.2, 0.09, '#fffaf0', 0.13);
        g.restore();
      }
      disc(g, 0, 0, 0.08, '#e3a53a');
      break;
    case 'heron':
      line(
        [
          [-0.02, 0.1],
          [-0.16, -0.1],
          [-0.04, -0.24],
          [-0.12, -0.38],
        ],
        0.07,
        '#8fa6b2',
      );
      poly(
        g,
        [
          [-0.12, -0.44],
          [-0.46, -0.32],
          [-0.1, -0.33],
        ],
        '#e3a53a',
      );
      disc(g, -0.12, -0.39, 0.07, '#dfe6ea');
      line(
        [
          [-0.08, -0.42],
          [0.1, -0.47],
        ],
        0.03,
        '#2b3a44',
      );
      disc(g, 0.1, 0.12, 0.25, '#5f87a0', 0.13);
      poly(
        g,
        [
          [0.12, 0.04],
          [0.48, 0.24],
          [0.16, 0.24],
        ],
        '#3f6379',
      );
      line(
        [
          [0.05, 0.22],
          [0.03, 0.5],
        ],
        0.026,
        '#e3a53a',
      );
      line(
        [
          [0.14, 0.22],
          [0.16, 0.5],
        ],
        0.026,
        '#e3a53a',
      );
      break;
    case 'hat':
      g.beginPath();
      g.moveTo(-0.5, 0.06);
      g.quadraticCurveTo(-0.3, 0.32, 0, 0.3);
      g.quadraticCurveTo(0.3, 0.32, 0.5, 0.06);
      g.quadraticCurveTo(0.3, 0.18, 0.24, 0.12);
      g.lineTo(0.18, -0.26);
      g.quadraticCurveTo(0.08, -0.34, 0, -0.24);
      g.quadraticCurveTo(-0.08, -0.34, -0.18, -0.26);
      g.lineTo(-0.24, 0.12);
      g.quadraticCurveTo(-0.3, 0.18, -0.5, 0.06);
      g.fillStyle = c1;
      g.fill();
      rect(g, -0.232, 0.03, 0.464, 0.075, '#b8402c');
      break;
    case 'basil':
      leaf(-0.14, 0.06, 0.32, -0.7, '#5d8a3a', '#86ad5a');
      leaf(0.17, 0.0, 0.34, 0.6, '#6f9e46', '#9cc06a');
      leaf(0, -0.16, 0.28, 0, '#4c7a30', '#86ad5a');
      break;
    case 'boot':
      g.beginPath();
      g.moveTo(-0.22, -0.46);
      g.lineTo(0.14, -0.46);
      g.lineTo(0.13, 0.06);
      g.quadraticCurveTo(0.46, 0.12, 0.46, 0.3);
      g.lineTo(-0.24, 0.3);
      g.closePath();
      g.fillStyle = '#8a5a33';
      g.fill();
      rect(g, -0.26, 0.3, 0.74, 0.07, '#4a3020');
      rect(g, -0.26, 0.34, 0.2, 0.12, '#4a3020');
      line(
        [
          [-0.14, -0.3],
          [-0.05, -0.16],
          [0.04, -0.3],
        ],
        0.03,
        '#e3a53a',
      );
      break;
    case 'nona':
      g.beginPath();
      g.arc(0, 0.04, 0.44, Math.PI, 0);
      g.lineTo(0.44, 0.26);
      g.lineTo(-0.44, 0.26);
      g.closePath();
      g.fillStyle = '#b8402c';
      g.fill();
      g.beginPath();
      g.arc(0, 0.26, 0.15, Math.PI, 0);
      g.fillStyle = '#2b1a10';
      g.fill();
      poly(
        g,
        [
          [-0.07, 0.26],
          [0, 0.13],
          [0.07, 0.26],
        ],
        '#e3a53a',
      );
      T("Nona's", 0.2, SH, '#f1e6cc', null, -0.1);
      break;
    case 'oil':
      g.beginPath();
      g.roundRect(-0.5, -0.18, 1, 0.36, 0.18);
      g.fillStyle = '#e3a53a';
      g.fill();
      poly(
        g,
        [
          [-0.34, -0.13],
          [-0.25, 0.02],
          [-0.29, 0.11],
          [-0.39, 0.11],
          [-0.43, 0.02],
        ],
        '#2b1a10',
      );
      g.save();
      g.translate(0.12, 0);
      g.scale(0.7, 0.7);
      T('KETTLE OIL', 0.28, SA, '#2b1a10', null, 0.02);
      g.restore();
      break;
    case 'tires':
      disc(g, -0.34, 0, 0.16, '#1c1a24');
      disc(g, -0.34, 0, 0.075, '#f1e6cc');
      g.save();
      g.translate(0.15, 0);
      g.scale(0.7, 0.7);
      T('ROLLING PIN', 0.24, SA, c1, null, -0.12);
      T('TIRES', 0.24, SA, '#e3a53a', null, 0.13);
      g.restore();
      break;
    case 'soda':
      for (const [x, y, r] of [
        [-0.4, -0.14, 0.05],
        [-0.44, 0.06, 0.035],
        [0.42, 0.12, 0.05],
        [0.38, -0.13, 0.03],
      ])
        ring(x, y, r, 0.018, '#8fc7d8');
      T('Halfmile', 0.24, SH, c1, '#2f5a4f', -0.05);
      T('SODA', 0.13, SA, '#e3a53a', null, 0.16);
      break;
    case 'radio':
      for (let i = 1; i < 4; i++) {
        g.strokeStyle = '#e3a53a';
        g.lineWidth = 0.032;
        g.beginPath();
        g.arc(-0.36, 0.13, i * 0.08, -1.9, -0.2);
        g.stroke();
      }
      g.save();
      g.translate(0.12, 0.02);
      g.scale(0.74, 0.74);
      T('FRONT PORCH 88', 0.24, SA, c1, null);
      g.restore();
      break;
    case 'brakes':
      g.beginPath();
      g.roundRect(-0.5, -0.17, 1, 0.34, 0.05);
      g.fillStyle = '#2f5a4f';
      g.fill();
      T('WHOA NELLY', 0.17, SA, '#f1e6cc', null, -0.045);
      T('BRAKES', 0.1, SA, '#e3a53a', null, 0.1);
      break;
    case 'fair':
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate(i * 0.5236);
        rect(g, -0.012, -0.36, 0.024, 0.36, c1);
        disc(g, 0, -0.38, 0.055, ['#b8402c', '#e3a53a', '#5f87a0'][i % 3]);
        g.restore();
      }
      ring(0, 0, 0.36, 0.03, c1);
      disc(g, 0, 0, 0.1, '#e3a53a');
      break;
    case 'heart':
      g.beginPath();
      g.moveTo(0, 0.44);
      g.bezierCurveTo(-0.62, 0.02, -0.42, -0.46, 0, -0.18);
      g.bezierCurveTo(0.42, -0.46, 0.62, 0.02, 0, 0.44);
      g.fillStyle = '#b8402c';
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
      disc(g, 0, -0.1, 0.22, '#a9dbe6', 0.2);
      disc(g, 0, 0, 0.48, '#6f5a86', 0.13);
      for (let i = 0; i < 5; i++) disc(g, -0.32 + i * 0.16, 0.02, 0.03, '#e3a53a');
      g.globalAlpha *= 0.5;
      poly(
        g,
        [
          [-0.12, 0.12],
          [0.12, 0.12],
          [0.3, 0.48],
          [-0.3, 0.48],
        ],
        '#c8e58a',
      );
      g.globalAlpha *= 2;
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
        '#e3a53a',
      );
      for (const [x, y] of [
        [-0.46, -0.27],
        [0, -0.38],
        [0.46, -0.27],
      ])
        disc(g, x, y, 0.055, '#b8402c');
      rect(g, -0.42, 0.18, 0.84, 0.08, '#b3762a');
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
    case 'hood':
      if (top) {
        rect(g, L * 0.03, W * 0.42, L * 0.27, W * 1.16, a);
        rect(g, L * 0.3, W * 0.42, L * 0.008, W * 1.16, b);
      } else if (z === 'tail') rect(g, 0, H * 0.42, w, H * 0.1, a);
      break;
    case 'quilt': {
      // eight-pointed barn stars in square blocks
      const q = side ? H * 0.34 : 0.62;
      const star = (x, y, r, k) => {
        rect(g, x - r, y - r, r * 2, r * 2, k ? a : '#f1e6cc');
        rect(g, x - r * 0.94, y - r * 0.94, r * 1.88, r * 1.88, k ? '#f1e6cc' : a);
        for (let i = 0; i < 8; i++) {
          const t = i * 0.7854,
            p = (t2, q2) => [x + Math.cos(t2) * r * q2, y + Math.sin(t2) * r * q2];
          poly(g, [[x, y], p(t, 0.42), p(t + 0.3927, 0.86)], i % 2 ? b : '#b8402c');
          poly(g, [[x, y], p(t + 0.7854, 0.42), p(t + 0.3927, 0.86)], i % 2 ? '#e3a53a' : '#2f5a4f');
        }
      };
      if (side) for (let i = 0, x = L * 0.34; x < L * 0.74; x += q * 1.02, i++) star(x + q / 2, H * 0.63, q / 2, i % 2);
      else if (top) star(L * 0.18, W, Math.min(0.42, W * 0.6), 0);
      break;
    }
    case 'plaid': {
      const X = top ? L : w,
        Y = top ? W * 2 : H,
        y0 = top ? 0 : H * 0.3;
      const u = 0.34;
      g.save();
      g.globalAlpha *= 0.55;
      for (let x = 0; x < X; x += u) rect(g, x, y0, u * 0.5, Y - y0, a);
      for (let y = y0; y < Y; y += u) rect(g, 0, y, X, u * 0.5, a);
      g.globalAlpha *= 1.4;
      for (let x = u * 0.72; x < X; x += u) rect(g, x, y0, u * 0.05, Y - y0, b);
      for (let y = y0 + u * 0.72; y < Y; y += u) rect(g, 0, y, X, u * 0.05, b);
      g.restore();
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
          '#fffaf0',
        );
      }
      ridge(0.88, 0.2, 13, b, 11);
      break;
    }
    case 'contour': {
      const X = top ? L : w,
        Y = top ? W * 2 : H;
      const cs = [
        [X * 0.3, Y * 0.62, 1],
        [X * 0.78, Y * 0.5, 0.8],
      ];
      for (const [cx, cy, k] of cs)
        for (let r = 1; r < 9; r++) {
          g.strokeStyle = r % 4 ? a : b;
          g.lineWidth = r % 4 ? 0.012 : 0.026;
          g.beginPath();
          for (let i = 0; i <= 60; i++) {
            const t = (i / 60) * 6.2832,
              q = r * 0.115 * k * (1 + 0.22 * Math.sin(t * 2 + cx) + 0.12 * Math.sin(t * 5 + r * 0.35));
            g.lineTo(cx + Math.cos(t) * q * 1.6, cy + Math.sin(t) * q);
          }
          g.stroke();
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
    case 'napkin': {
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
    case 'aspen': {
      const n = top ? 34 : 46,
        X = top ? L : w,
        Y = top ? W * 2 : H;
      for (let i = 0; i < n; i++) {
        const x = X * (1 - Math.pow(R(), 1.6)),
          y = R.range(top ? 0 : H * 0.22, Y),
          r = R.range(0.05, 0.13),
          t = R() * 6.28;
        g.save();
        g.translate(x, y);
        g.rotate(t);
        g.beginPath();
        g.moveTo(0, -r * 1.1);
        g.bezierCurveTo(r * 1.1, -r * 0.9, r * 1.1, r * 0.8, 0, r * 0.8);
        g.bezierCurveTo(-r * 1.1, r * 0.8, -r * 1.1, -r * 0.9, 0, -r * 1.1);
        g.fillStyle = i % 3 ? a : b;
        g.fill();
        rect(g, -r * 0.05, -r * 0.6, r * 0.1, r * 2, 'rgba(60,30,10,.45)');
        g.restore();
      }
      break;
    }
    case 'trout': {
      const X = top ? L : w,
        Y = top ? W * 2 : H;
      if (side) {
        g.save();
        g.globalAlpha *= 0.8;
        rect(g, 0, H * 0.56, X, H * 0.16, a);
        g.restore();
      }
      for (let i = 0; i < (top ? 120 : 130); i++) {
        const x = R() * X,
          y = top ? R() * Y : H * (0.18 + Math.pow(R(), 1.5) * 0.62);
        disc(g, x, y, R.range(0.012, 0.034), b);
      }
      break;
    }
    case 'stars': {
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
      drawDecal(g, k.id, k.c1 || '#fffaf0', k.c2 || '#2b1a10', k.text ?? '27');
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
  { paint: '#b8402c', pattern: 'twin', c1: '#f1e6cc', c2: '#e3a53a', sponsor: ['nona', 'brakes'] },
  { paint: '#2f5a4f', pattern: 'peaks', c1: '#5f87a0', c2: '#1d3a33', sponsor: ['soda', 'tires'] },
  { paint: '#e3a53a', pattern: 'flames', c1: '#b8402c', c2: '#2b1a10', sponsor: ['oil', 'radio'] },
  { paint: '#1c2433', pattern: 'rays', c1: '#e3a53a', c2: '#2b3650', sponsor: ['radio', 'fair'] },
  { paint: '#f1e6cc', pattern: 'quilt', c1: '#5f87a0', c2: '#2b1a10', sponsor: ['fair', 'nona'] },
  { paint: '#5f87a0', pattern: 'side', c1: '#f1e6cc', c2: '#e3a53a', sponsor: ['soda', 'oil'] },
  { paint: '#8a9a45', pattern: 'splash', c1: '#33401a', c2: '#f1e6cc', sponsor: ['tires', 'brakes'] },
  { paint: '#8c2f2a', pattern: 'plaid', c1: '#1c1a24', c2: '#e3a53a', sponsor: ['radio', 'nona'] },
  { paint: '#c98a43', pattern: 'split', c1: '#f1e6cc', c2: '#2b1a10', sponsor: ['oil', 'fair'] },
  { paint: '#2b3a44', pattern: 'shards', c1: '#8fc7d8', c2: '#e3a53a', sponsor: ['soda', 'radio'] },
  { paint: '#d8ccb0', pattern: 'contour', c1: '#8a5a33', c2: '#b8402c', sponsor: ['nona', 'fair'] },
  { paint: '#f4f1ea', pattern: 'napkin', c1: '#b8402c', c2: '#b8402c', sponsor: ['brakes', 'tires'] },
].map((t, i) => ({ ...t, finish: i % 4 === 1 ? 'metallic' : 'gloss', number: [8, 14, 52, 71, 4, 33, 60, 17, 26, 95, 9, 47][i] }));
export const teamLivery = (i) => {
  const t = TEAM[i % TEAM.length];
  return {
    ...t,
    decals: [
      { id: 'num', zone: 'sides', x: 0.47, y: 0.62, s: 0.5, text: t.number },
      { id: t.sponsor[0], zone: 'sides', x: 0.77, y: 0.54, s: 0.5, c1: '#fffaf0' },
      { id: t.sponsor[1], zone: 'sides', x: 0.2, y: 0.6, s: 0.4, c1: '#fffaf0' },
      { id: 'num', zone: 'top', x: 0.2, y: 0.5, s: 0.66, r: 90, text: t.number },
      { id: t.sponsor[0], zone: 'tail', x: 0.5, y: 0.62, s: 0.6 },
    ],
  };
};
