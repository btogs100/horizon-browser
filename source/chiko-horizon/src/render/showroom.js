// The shed behind the festival: one car on a giant road sign, and a door open to the red middle. Drawn instead of the world, so menus stay quick.
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js';
import { U } from './shared.js';
import { CarView } from './cars.js';
import { Post } from './post.js';
import { deriveSpec } from '../vehicle/physics.js';
import { drawDecal } from '../game/liveries.js';
import { rng } from '../core/math.js';

/** Room radius in meters. The mural is painted at the same scale both ways and repeats four times around the room. */
const ROOM = 22,
  TALL = 9.2,
  PX = 2048 / ((Math.PI * 2 * ROOM) / 4);

/** The wall: iron sheets on a wooden frame, everything that hangs on it, and the big door in the middle. */
function mural() {
  const W = 2048,
    H = Math.round(TALL * PX),
    c = document.createElement('canvas'),
    Q = rng('shed');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    m = (v) => v * PX,
    mid = W / 2,
    rect = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    },
    round = (x, y, w, h, r, col) => {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = col;
      g.fill();
    },
    disc = (x, y, r, col) => {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = col;
      g.fill();
    };
  // iron: ribs, sheets that overlap, rust that comes down from the nails
  rect(0, 0, W, H, '#8f9a96');
  for (let x = 0; x < W; x += 9) {
    rect(x, 0, 3, H, 'rgba(30,34,40,.2)');
    rect(x + 5, 0, 2, H, 'rgba(255,255,255,.17)');
  }
  for (let x = 0; x < W; x += m(1.62)) {
    rect(x, 0, m(1.62), H, `rgba(${Q() < 0.5 ? '255,250,235' : '60,50,50'},${0.03 + Q() * 0.1})`);
    rect(x, 0, 2.5, H, 'rgba(30,24,28,.42)');
  }
  for (let i = 0; i < 90; i++) {
    const x = Math.floor((Q() * W) / 9) * 9 + 4,
      y = m([1.7, 4.1, 6.5][Math.floor(Q() * 3)]) + 4,
      h = m(0.2 + Q() * 1.5),
      q = g.createLinearGradient(0, y, 0, y + h);
    q.addColorStop(0, `rgba(150,72,34,${0.35 + Q() * 0.4})`);
    q.addColorStop(1, 'rgba(150,72,34,0)');
    g.fillStyle = q;
    g.fillRect(x - 3, y, 5 + Q() * 7, h);
  }
  // the frame
  const wood = (x, y, w, h, dark = 0) => {
    rect(x + 4, y + 5, w, h, 'rgba(24,16,20,.36)');
    rect(x, y, w, h, dark ? '#5f4432' : '#7a5a40');
    for (let i = 0; i < (w * h) / 900; i++)
      g.fillRect(
        x + Q() * w,
        y + Q() * h,
        w > h ? 20 + Q() * 90 : 1.5,
        w > h ? 1.5 : 20 + Q() * 90,
        (g.fillStyle = Q() < 0.5 ? 'rgba(40,24,16,.26)' : 'rgba(220,180,140,.16)'),
      );
  };
  for (const y of [1.6, 4.0, 6.4]) wood(0, m(y), W, m(0.17));
  for (let x = m(1.2); x < W; x += m(4.6)) if (Math.abs(x - mid) > m(6)) wood(x, 0, m(0.24), H, 1);
  // signs of the people who paid for the paint
  const board = (id, x, y, w, h, bg, c1 = '#fffdf4', tilt = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    round(-w / 2 + 5, -h / 2 + 7, w, h, 7, 'rgba(24,16,20,.4)');
    round(-w / 2, -h / 2, w, h, 7, bg);
    g.save();
    const k = Math.min(w, h * 2.1) * 0.9;
    g.scale(k, k);
    drawDecal(g, id, c1, '#2b1d1a');
    g.restore();
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      disc(a * (w / 2 - 8), b * (h / 2 - 8), 3, 'rgba(30,20,20,.6)');
    g.restore();
  };
  board('oil', m(3.6), H - m(5.2), m(2.7), m(1.5), '#fffdf4', '#fffdf4', -0.03);
  board('tires', m(7.4), H - m(5.25), m(2.6), m(1.4), '#f5b21c', '#2b1d1a', 0.02);
  board('soda', W - m(3.4), H - m(5.3), m(2.6), m(1.3), '#fffdf4', '#fffdf4', 0.03);
  board('brakes', W - m(7.5), H - m(5.2), m(2.5), m(1.3), '#1a1d36', '#fffdf4', -0.02);
  // old plates, one per car that nobody came back for
  for (let i = 0; i < 9; i++) {
    const x = i < 5 ? m(2.3 + i * 1.55) : W - m(2.2 + (i - 5) * 1.55),
      y = H - m(3.62 + (i % 2) * 0.1);
    g.save();
    g.translate(x, y);
    g.rotate((Q() - 0.5) * 0.16);
    round(-m(0.52), -m(0.17), m(1.04), m(0.34), 4, ['#f7c22e', '#fffdf4', '#2f6b4f'][i % 3]);
    g.fillStyle = i % 3 === 2 ? '#fffdf4' : '#2b1d1a';
    g.font = `700 ${m(0.27)}px "Archivo Narrow", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const L = 'ABCDEFGHJKLMNPRSTUVWXYZ',
      ch = () => L[Math.floor(Q() * L.length)];
    g.fillText(`${ch()}${ch()}${ch()} ${100 + Math.floor(Q() * 899)}`, 0, 1);
    g.restore();
  }
  // the bench on the left: a vice, a radio, tins, and spanners in order of size, which was a good day
  const by = H - m(1.35);
  rect(m(1.9), by + m(0.16), m(8.0), m(1.35), 'rgba(24,16,20,.45)');
  wood(m(1.8), by, m(8.2), m(0.2));
  for (const x of [2.0, 5.6, 9.6]) wood(m(x), by + m(0.2), m(0.22), m(1.2), 1);
  for (let i = 0; i < 9; i++) {
    const x = m(2.5 + i * 0.42),
      l = m(0.5 + i * 0.075),
      y = H - m(3.05);
    g.strokeStyle = '#d7dbd8';
    g.lineWidth = 6 + i * 0.7;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + l);
    g.stroke();
    disc(x, y, 7 + i * 0.7, '#d7dbd8');
    disc(x, y, 3 + i * 0.4, '#5d5f60');
  }
  round(m(6.9), by - m(0.62), m(1.15), m(0.62), 8, '#d3341f');
  disc(m(7.2), by - m(0.31), m(0.2), '#2b1d1a');
  disc(m(7.2), by - m(0.31), m(0.12), '#5d5250');
  rect(m(7.5), by - m(0.5), m(0.45), m(0.14), '#ffe39a');
  for (const [x, w, h, col] of [
    [8.5, 0.34, 0.44, '#1d8fd0'],
    [8.95, 0.3, 0.36, '#f5b21c'],
    [9.35, 0.36, 0.5, '#2f6b4f'],
    [4.9, 0.3, 0.34, '#ef7f98'],
  ]) {
    round(m(x), by - m(h), m(w), m(h), 3, col);
    rect(m(x), by - m(h * 0.68), m(w), m(h * 0.34), '#fffdf4');
  }
  // the fridge on the right. It has been running since 1974 and nobody dares to open the bottom half
  const fx = W - m(4.5);
  round(fx + 6, H - m(2.62), m(1.3), m(2.62), 16, 'rgba(24,16,20,.4)');
  round(fx, H - m(2.7), m(1.3), m(2.62), 16, '#a9d8cc');
  round(fx + m(0.06), H - m(2.64), m(0.5), m(2.5), 12, 'rgba(255,255,255,.24)');
  rect(fx, H - m(1.95), m(1.3), 4, 'rgba(40,60,60,.55)');
  round(fx + m(1.1), H - m(1.75), m(0.08), m(0.5), 4, '#f4f4ef');
  round(fx + m(1.1), H - m(2.4), m(0.08), m(0.32), 4, '#f4f4ef');
  for (const [id, x, y, k] of [
    ['roll', 0.35, 1.5, 0.42],
    ['croc', 0.72, 1.15, 0.5],
    ['heart', 0.36, 0.8, 0.4],
    ['mango', 0.66, 2.3, 0.36],
  ]) {
    g.save();
    g.translate(fx + m(x), H - m(y + 0.1));
    g.rotate((Q() - 0.5) * 0.7);
    g.scale(m(k), m(k));
    drawDecal(g, id, '#fffdf4', '#2b1d1a');
    g.restore();
  }
  // tires, and a surfboard for the one week a year
  for (let i = 0; i < 4; i++) {
    const y = H - m(0.28 + i * 0.4),
      x = W - m(6.6) + (i % 2) * 6;
    round(x - m(0.66), y - m(0.17), m(1.32), m(0.36), 13, '#262225');
    for (let k = 0; k < 9; k++) rect(x - m(0.6) + k * m(0.14), y - m(0.15), 3, m(0.3), 'rgba(255,255,255,.1)');
  }
  g.save();
  g.translate(W - m(9.3), H - m(0.05));
  g.rotate(-0.1);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-m(0.5), -m(0.6), -m(0.46), -m(2.6), 0, -m(3.3));
  g.bezierCurveTo(m(0.46), -m(2.6), m(0.5), -m(0.6), 0, 0);
  g.fillStyle = '#fdf3dc';
  g.fill();
  g.clip();
  rect(-m(0.6), -m(2.2), m(1.2), m(0.42), '#ef7f98');
  rect(-m(0.6), -m(1.78), m(1.2), m(0.2), '#f5b21c');
  rect(-3, -m(3.4), 6, m(3.5), 'rgba(120,80,50,.5)');
  g.restore();
  // shade under the roof
  let q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, 'rgba(26,18,30,.86)');
  q.addColorStop(0.32, 'rgba(26,18,30,.24)');
  q.addColorStop(0.86, 'rgba(26,18,30,.04)');
  q.addColorStop(1, 'rgba(26,18,30,.42)');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  // the door, rolled up as far as it goes
  const dw = m(10.8),
    dh = m(5.7),
    x0 = mid - dw / 2,
    y0 = H - dh,
    hz = H - m(1.75);
  g.save();
  g.beginPath();
  g.rect(x0, y0, dw, dh);
  g.clip();
  q = g.createLinearGradient(0, y0, 0, hz);
  q.addColorStop(0, '#3f4a8f');
  q.addColorStop(0.4, '#c8688a');
  q.addColorStop(0.74, '#f7985a');
  q.addColorStop(1, '#ffd890');
  g.fillStyle = q;
  g.fillRect(x0, y0, dw, dh);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(255,${190 + i * 5},${150 + i * 4},.34)`;
    g.beginPath();
    g.ellipse(x0 + Q() * dw, y0 + m(0.8 + i * 0.32), m(0.8 + Q() * 1.7), m(0.05 + Q() * 0.05), 0, 0, 7);
    g.fill();
  }
  disc(mid - m(1.5), hz - m(0.46), m(0.62), '#fff3c4');
  const land = (pts, col) => {
    g.fillStyle = col;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x0 + m(x), hz - m(y)) : g.moveTo(x0 + m(x), hz - m(y))));
    g.lineTo(x0 + dw, H);
    g.lineTo(x0, H);
    g.fill();
  };
  land(
    [
      [0, 0.16],
      [0.5, 0.2],
      [0.8, 0.95],
      [2.3, 0.98],
      [2.7, 0.2],
      [5.6, 0.12],
      [6.4, 0.16],
      [6.7, 0.62],
      [7.5, 0.64],
      [7.9, 0.18],
      [10.8, 0.14],
    ],
    '#9a4a5a',
  );
  // the wheel of the festival, a long way off
  const wx = x0 + m(9.2),
    wy = hz - m(0.92),
    wr = m(0.82);
  g.strokeStyle = '#4a2a48';
  g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI;
    g.beginPath();
    g.moveTo(wx - Math.cos(a) * wr, wy - Math.sin(a) * wr);
    g.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr);
    g.stroke();
  }
  g.beginPath();
  g.arc(wx, wy, wr, 0, 7);
  g.moveTo(wx, wy);
  g.lineTo(wx - m(0.4), hz);
  g.moveTo(wx, wy);
  g.lineTo(wx + m(0.4), hz);
  g.stroke();
  for (let i = 0; i < 18; i++)
    disc(wx + Math.cos(i * 0.349) * wr, wy + Math.sin(i * 0.349) * wr, 4, ['#ffe39a', '#ef7f98', '#8fe0d0'][i % 3]);
  land(
    [
      [0, 0.02],
      [3, 0.07],
      [6, 0],
      [10.8, 0.05],
    ],
    '#7a2f33',
  );
  for (let i = 0; i < 26; i++)
    disc(x0 + m(7.4 + i * 0.135), hz - m(0.1 + (i % 4) * 0.05), 2.6, ['#ffe39a', '#ff9d7a', '#fff6da', '#8fe0d0'][i % 4]);
  // red ground with a track that runs straight out of the door
  q = g.createLinearGradient(0, hz, 0, H);
  q.addColorStop(0, '#a8452f');
  q.addColorStop(1, '#c4603a');
  g.fillStyle = q;
  g.fillRect(x0, hz + m(0.06), dw, H);
  g.fillStyle = '#dc8a5a';
  g.beginPath();
  g.moveTo(mid - m(0.12), hz + m(0.06));
  g.lineTo(mid + m(0.12), hz + m(0.06));
  g.lineTo(mid + m(2.6), H);
  g.lineTo(mid - m(2.6), H);
  g.fill();
  for (let i = 0; i < 210; i++) {
    const t = Q() ** 0.7,
      y = hz + m(0.1) + t * m(1.6),
      x = x0 + Q() * dw;
    if (Math.abs(x - mid) < m(0.2 + t * 2.4)) continue;
    const r = 3 + t * 15;
    g.strokeStyle = ['#c9b46a', '#a8923f', '#8f8a4a'][i % 3];
    g.lineWidth = 1.4;
    for (let k = 0; k < 7; k++) {
      const a = -2.7 + k * 0.38;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      g.stroke();
    }
  }
  // a windmill and its tank
  const tx0 = x0 + m(3.4),
    ty = hz + m(0.3);
  g.strokeStyle = '#33202c';
  g.lineWidth = 3.4;
  g.beginPath();
  for (const d of [-0.42, 0.42]) {
    g.moveTo(tx0 + m(d), ty);
    g.lineTo(tx0 + m(d * 0.12), ty - m(2.6));
  }
  for (let i = 0; i < 4; i++) {
    const a = 0.42 * (1 - i * 0.22),
      b = 0.42 * (1 - (i + 1) * 0.22);
    g.moveTo(tx0 - m(a), ty - m(i * 0.6));
    g.lineTo(tx0 + m(b), ty - m((i + 1) * 0.6));
    g.lineTo(tx0 - m(b), ty - m((i + 1) * 0.6));
  }
  g.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    g.save();
    g.translate(tx0, ty - m(2.66));
    g.rotate(a);
    g.fillStyle = i % 2 ? '#4a3240' : '#33202c';
    g.beginPath();
    g.moveTo(6, -2);
    g.lineTo(m(0.58), -m(0.1));
    g.lineTo(m(0.58), m(0.05));
    g.fill();
    g.restore();
  }
  rect(tx0 + m(0.7), ty - m(0.55), m(1.0), m(0.6), '#4a3240');
  g.restore();
  // posts, and the door itself wound up under the beam
  for (const s of [-1, 1]) wood(s < 0 ? x0 - m(0.34) : x0 + dw, y0 - m(0.3), m(0.34), dh + m(0.3), 1);
  round(x0 - m(0.4), y0 - m(0.72), dw + m(0.8), m(0.86), 12, '#6d7774');
  for (let y = 0; y < 7; y++)
    rect(x0 - m(0.4), y0 - m(0.66) + y * m(0.12), dw + m(0.8), 2.4, y < 3 ? 'rgba(255,255,255,.24)' : 'rgba(24,18,24,.32)');
  g.strokeStyle = '#2b2226';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x0 + dw - m(0.5), y0 + m(0.1));
  g.lineTo(x0 + dw - m(0.5), H - m(1.3));
  g.stroke();
  // lamps on chains
  for (const x of [m(4.2), m(8.6), W - m(8.4), W - m(4.0)]) {
    rect(x - 1.5, 0, 3, m(1.7), '#1d181c');
    g.fillStyle = '#2f6b4f';
    g.beginPath();
    g.moveTo(x - m(0.14), m(1.65));
    g.lineTo(x + m(0.14), m(1.65));
    g.lineTo(x + m(0.52), m(2.08));
    g.lineTo(x - m(0.52), m(2.08));
    g.fill();
    const l = g.createRadialGradient(x, m(2.1), 0, x, m(2.1), m(2.3));
    l.addColorStop(0, 'rgba(255,232,170,.72)');
    l.addColorStop(0.3, 'rgba(255,220,140,.24)');
    l.addColorStop(1, 'rgba(255,206,110,0)');
    g.fillStyle = l;
    g.fillRect(x - m(2.3), m(2.08), m(4.6), m(2.4));
    g.fillStyle = '#fff6da';
    g.fillRect(x - m(0.34), m(2.05), m(0.68), 5);
  }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = THREE.RepeatWrapping;
  tx.repeat.set(-4, 1); // one looks at it from the inside
  tx.anisotropy = 4;
  return tx;
}
/** Concrete with forty years of oil changes in it, and red dust that comes in whatever one does about it. */
function slab() {
  const c = document.createElement('canvas'),
    Q = rng('slab'),
    N = 1024;
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#a89a8c';
  g.fillRect(0, 0, N, N);
  /** Everything is drawn nine times, so that the edges fit together. */
  const all = (x, y, r, fn) => {
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N]) if (x + dx > -r && x + dx < N + r && y + dy > -r && y + dy < N + r) fn(x + dx, y + dy);
  };
  for (let i = 0; i < 260; i++) {
    const r = 20 + Q() * 120,
      col = ['rgba(255,245,230,.05)', 'rgba(60,40,36,.05)', 'rgba(190,96,56,.07)'][i % 3],
      k = 0.4 + Q() * 0.5,
      a = Q() * 3;
    all(Q() * N, Q() * N, r, (x, y) => {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(x, y, r, r * k, a, 0, 7);
      g.fill();
    });
  }
  for (let i = 0; i < 9; i++) {
    const r = 14 + Q() * 46;
    all(Q() * N, Q() * N, r, (x, y) => {
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(34,24,26,.5)');
      q.addColorStop(0.7, 'rgba(34,24,26,.32)');
      q.addColorStop(1, 'rgba(34,24,26,0)');
      g.fillStyle = q;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    });
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = Q() < 0.5 ? 'rgba(255,245,230,.12)' : 'rgba(50,36,34,.14)';
    g.fillRect(Q() * N, Q() * N, 1 + Q() * 2, 1 + Q() * 2);
  }
  g.fillStyle = 'rgba(40,28,30,.6)';
  g.fillRect(0, 0, N, 6);
  g.fillRect(0, 0, 6, N);
  g.fillStyle = 'rgba(255,245,230,.22)';
  g.fillRect(0, 6, N, 2);
  g.fillRect(6, 0, 2, N);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ROOM / 2.4, ROOM / 2.4);
  t.anisotropy = 8;
  return t;
}
/** What the car stands on: a warning sign for something very large. Diamond, black line, dents, four bolts. */
function platform() {
  const c = document.createElement('canvas'),
    N = 1536,
    o = N / 2,
    Q = rng('sign');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.translate(o, o);
  /** r: from the middle to a corner. */
  const diamond = (r, k) => {
    g.save();
    g.rotate(Math.PI / 4);
    g.beginPath();
    const q = r / Math.SQRT2;
    g.roundRect(-q, -q, q * 2, q * 2, k);
    g.restore();
  };
  g.save();
  g.shadowColor = 'rgba(24,12,10,.8)';
  g.shadowBlur = 34;
  g.shadowOffsetY = 10;
  diamond(o * 0.9, 64);
  g.fillStyle = '#b98a1c';
  g.fill();
  g.restore();
  diamond(o * 0.888, 60);
  g.fillStyle = '#f7c22e';
  g.fill();
  g.save();
  g.clip();
  // dents and scratches; it has been driven into before
  for (let i = 0; i < 46; i++) {
    const x = (Q() - 0.5) * N,
      y = (Q() - 0.5) * N,
      r = 16 + Q() * 80,
      q = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    q.addColorStop(0, 'rgba(255,240,170,.34)');
    q.addColorStop(0.6, 'rgba(255,220,110,.08)');
    q.addColorStop(1, 'rgba(120,70,0,0)');
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 80; i++) {
    const x = (Q() - 0.5) * N,
      y = (Q() - 0.5) * N,
      a = Q() * 3.1,
      l = 14 + Q() * 90;
    g.strokeStyle = Q() < 0.6 ? 'rgba(255,248,210,.42)' : 'rgba(120,70,10,.3)';
    g.lineWidth = 1 + Q() * 2.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(178,78,40,${0.05 + Q() * 0.1})`;
    g.beginPath();
    g.ellipse((Q() - 0.5) * N, (Q() - 0.5) * N, 60 + Q() * 140, 30 + Q() * 70, Q() * 3, 0, 7);
    g.fill();
  }
  g.restore();
  diamond(o * 0.8, 44);
  g.strokeStyle = '#2b1d1a';
  g.lineWidth = 26;
  g.stroke();
  for (const [x, y] of [
    [0, -0.7],
    [0, 0.7],
    [-0.7, 0],
    [0.7, 0],
  ]) {
    g.fillStyle = '#2b1d1a';
    g.beginPath();
    g.arc(x * o, y * o, 15, 0, 7);
    g.fill();
    g.fillStyle = '#c9cdc9';
    g.beginPath();
    g.arc(x * o, y * o, 10, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Soft dark patch that sits under the car. */
function contact() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d'),
    d = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 64; x++) {
      const u = Math.abs((x - 31.5) / 32),
        v = Math.abs((y - 63.5) / 64),
        q = Math.hypot(Math.max(0, u - 0.52) / 0.48, Math.max(0, v - 0.68) / 0.32),
        a = Math.max(0, 1 - q);
      d.data[(y * 64 + x) * 4 + 3] = 255 * a * a * (3 - 2 * a) * 0.8;
    }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
}

export class Showroom {
  constructor(engine, assets, entry) {
    this.e = engine;
    this.a = assets;
    this.entry = entry;
    const s = (this.scene = new THREE.Scene());
    this.cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 120);
    this.view = new CarView(engine, assets, s, true);
    // One car is cheap to draw, so it always gets full resolution and smooth edges, whatever the preset.
    this.post = new Post(engine.renderer, { ...engine.q, res: 1, msaa: 4, blur: false });
    this.post.exposure = 0.92;
    this.az = 0.62;
    this.el = 0.1;
    this.t = 0;
    this.auto = true;
    this.off = 0.26;
    this.lift = 0.1;
    this.sun = new SunLight('#fff1d8', 5.6);
    this.sun.position.set(38, 62, 46);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.far = 26;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.03;
    s.add(this.sun);
    s.background = new THREE.Color('#2b2028');
    this.wallMat = new THREE.MeshBasicMaterial({
      map: mural(),
      toneMapped: false,
      side: THREE.BackSide,
    });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(ROOM, ROOM, TALL, 96, 1, true, 0, Math.PI * 2), this.wallMat);
    w.position.y = TALL / 2;
    this.wall = w;
    s.add(w);
    const f = new THREE.Mesh(
      new THREE.CircleGeometry(ROOM + 0.1, 64).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: slab() }),
    );
    f.receiveShadow = true;
    s.add(f);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.6).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: platform(), transparent: true, depthWrite: false }),
    );
    plate.position.y = 0.004;
    plate.receiveShadow = true;
    s.add(plate);
    this.under = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: contact(), color: '#1a0f0c', transparent: true, depthWrite: false }),
    );
    this.under.position.y = 0.008;
    s.add(this.under);
    this.h = null;
    const env = new THREE.Scene();
    env.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(40, 24, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader:
            'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader:
            'varying vec3 d; void main() { vec3 n = normalize(d); vec3 c = mix(vec3(.72, .56, .48), vec3(.40, .42, .46), smoothstep(-.1, .5, n.y)); c = mix(vec3(.44, .36, .22), c, smoothstep(-.05, .04, n.y)); float s = smoothstep(.55, .72, n.y) * (1.0 - smoothstep(.12, .2, abs(n.x))) ; c += vec3(5.0, 4.7, 4.2) * s; c += vec3(1.6, 1.4, 1.1) * smoothstep(.93, .97, dot(n, normalize(vec3(.6, .35, .7)))); gl_FragColor = vec4(c, 1.0); }',
        }),
      ),
    );
    const pm = new THREE.PMREMGenerator(engine.renderer);
    s.environment = pm.fromScene(env, 0.02, 0.1, 100).texture;
    pm.dispose();
  }
  /** Shows a garage record: { id, upgrades, tune, livery }. */
  show(rec) {
    const car = this.entry.cars.find((c) => c.id === rec.id);
    if (!car) return;
    const L = rec.livery || {};
    const key = JSON.stringify([rec.id, L, rec.tune?.ride]);
    if (key === this.key) return;
    this.key = key;
    const wrap = L.pattern && L.pattern !== 'none' ? 1 : L.decals?.length ? 1 : -1;
    if (wrap === 1) this.a.own.paint(1, this.a.dims(car.model), L);
    const d = {
      model: car.model,
      paint: L.paint || car.paints[0],
      finish: L.finish || 'gloss',
      wrap,
      hero: true,
      rim: L.rim || null,
      driver: false,
      drl: 1,
    };
    if (!this.h || this.h.M.id !== car.model) {
      if (this.h) this.view.remove(this.h);
      this.h = this.view.add(d);
    } else this.view.restyle(this.h, d);
    const h = this.h;
    const sp = deriveSpec(car, { tune: rec.tune });
    const lift = sp.ride - deriveSpec(car).ride;
    h.wrap = wrap;
    h.cg = 0;
    h.x = h.z = 0;
    h.y = lift;
    h.zo = 0;
    h.R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    h.wheels.forEach((w, i) => {
      const W = h.M.meta.wheel;
      w.y = (i < 2 && W.rF ? W.rF : W.r) - lift;
      w.steer = i < 2 ? 0.32 : 0;
      w.ang = 0.5;
    });
    h.head = 0.35;
    h.brake = 0;
    const b = h.M.bounds,
      W = h.M.meta.wheel;
    this.size = b[2] + b[3];
    this.wide = W ? Math.max(0, W.x + W.w / 2 - b[0]) : 0; // wheels that stand clear of the body

    this.mid = (b[2] - b[3]) / 2;
    this.high = h.M.tall;
    this.under.scale.set(b[0] * 2 + 0.7, 1, this.size + 0.75);
    this.under.position.z = this.mid;
  }
  drag(dx, dy) {
    this.az -= dx * 0.008;
    this.el = Math.max(0.03, Math.min(1.1, this.el + dy * 0.006));
    this.auto = false;
    this.idle = 0;
  }
  zoom(k) {
    this.zoomK = Math.max(0.55, Math.min(1.5, (this.zoomK || 1) * k));
  }
  _setup(w, h, off) {
    const c = this.cam;
    const fit =
      (Math.max(3.4, this.size || 4.2) * 1.62 + Math.max(0, (this.high || 1.3) - 1.35) * 2.4) *
      (1 + Math.min(0.12, (this.wide || 0) * 0.3)) *
      (off ? 1.16 : 1) *
      (this.zoomK || 1);
    c.position.set(
      Math.sin(this.az) * Math.cos(this.el) * fit,
      0.35 + Math.sin(this.el) * fit + 0.25,
      (this.mid || 0) + Math.cos(this.az) * Math.cos(this.el) * fit,
    );
    c.lookAt(0, (this.high || 1.3) * 0.42, this.mid || 0);
    this.wall.rotation.y = this.az + Math.PI / 4; // the door is always behind the car
    c.aspect = w / h;
    if (off) c.setViewOffset(w, h, -w * off, h * this.lift, w, h);
    else c.clearViewOffset();
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  /** Runs `fn` with the shared weather uniforms set to calm indoor light, then puts them back. */
  _indoors(fn) {
    const u = [U.uNight, U.uWet, U.uRain],
      f = U.uFog.value.clone(),
      v = u.map((q) => q.value);
    for (const q of u) q.value = 0;
    U.uFog.value.set(0, 0.002, 0, 0);
    for (const p of U.uHP.value) p.w = 0;
    try {
      fn();
    } finally {
      u.forEach((q, i) => {
        q.value = v[i];
      });
      U.uFog.value.copy(f);
    }
  }
  _draw(w, h, off, dt) {
    this._setup(w, h, off);
    U.uCam.value.copy(this.cam.position);
    this.view.update(dt, this.cam);
    this.e.renderer.info.reset();
    const P = this.post;
    P.scale = 1;
    if (P.w !== w || P.h !== h) P.setSize(w, h);
    P.cb = this.e.post.cb;
    P.render(this.scene, this.cam, this.t);
  }
  /** Hands the big render target back while the player is out driving. */
  rest() {
    this.post.setSize(16, 16);
  }
  render(dt, reduced) {
    this.idle = (this.idle || 0) + dt;
    if (this.idle > 6) this.auto = true;
    if (this.auto && !reduced) this.az += dt * 0.16;
    this.t += dt;
    this._indoors(() => this._draw(this.e.post.w, this.e.post.h, this.off, dt));
  }
  /** Small picture of a car, copied to a 2D canvas. Cached by model and paint job. */
  thumb(rec, w = 180, h = 90) {
    this.cache ||= new Map();
    const L = rec.livery || { paint: rec.paint };
    const key = JSON.stringify([rec.id, L, w]);
    const hit = this.cache.get(key);
    if (hit) return hit;
    const keep = [this.zoomK, this.az, this.el];
    this.show({ id: rec.id, livery: L });
    this.zoomK = 0.92;
    this.az = 0.95;
    this.el = 0.14;
    const el = this.e.renderer.domElement,
      W = this.e.post.w,
      H = this.e.post.h;
    this._indoors(() => this._draw(W, H, 0, 0));
    [this.zoomK, this.az, this.el] = keep;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const sw = Math.min(el.width, (el.height * w) / h) * 0.86,
      sh = (sw * h) / w;
    c.getContext('2d').drawImage(el, (el.width - sw) / 2, (el.height - sh) / 2, sw, sh, 0, 0, w, h);
    this.key = null;
    this.cache.set(key, c);
    return c;
  }
}
