// The chocolate wheel: painted wood, eleven fields, a nail between each two of them, and a leather flap that points at yours. The result is
// drawn first, then the wheel turns to it.
import { h, ic, btn, clear } from './dom.js';
import { drawIcon } from './icons.js';
import { fmt } from '../game/economy.js';
import { SEGMENTS, SPIN_COST, odds, TOTAL } from '../game/wheel.js';
import { msToMidnight } from '../game/calendar.js';
import { rng } from '../core/math.js';

const N = SEGMENTS.length,
  STEP = 6.283185 / N;
/** Rough brightness of a #rrggbb color. */
const lum = (c) =>
  (parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11) / 255;
export class WheelView {
  constructor(hub) {
    this.hub = hub;
    this.g = hub.g;
    this.a = 0;
    this.busy = false;
    this.won = [];
  }
  draw(room) {
    const G = this.g,
      p = G.store.p;
    clear(room);
    this.cv = h('canvas', { role: 'img', 'aria-label': 'A wheel with eleven prizes' });
    const free = G.freeSpin();
    const timer = h('span', { class: 'num' });
    this.hub.tickFn = () => {
      const s = Math.floor(msToMidnight() / 1000);
      timer.textContent = free
        ? 'Your free spin is ready.'
        : `Next free spin in ${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')} min.`;
      if (!free && G.freeSpin()) this.hub.draw();
    };
    this.hub.tickFn();
    this.out = h(
      'div',
      { style: 'min-height:4.6rem;margin:.7rem 0' },
      this.last ? this._prize(this.last) : h('h2', { style: 'padding-top:.7rem' }, 'Step right up'),
    );
    this.b1 = btn(free ? 'Spin for free' : 'Free spin used', () => this.spin(true), {
      cls: 'big red',
      off: !free,
      icon: 'wheel',
    });
    this.b2 = btn(`Spin for ${fmt(SPIN_COST)}`, () => this.spin(false), {
      cls: 'cal big',
      off: p.credits < SPIN_COST,
      icon: 'coin',
    });
    const list = [...odds()].sort((a, b) => b.p - a.p);
    room.append(
      h(
        'div',
        { class: 'col', style: 'flex:0 0 48%;align-items:center;justify-content:center' },
        h('div', { class: 'wheel-box', style: 'height:calc(var(--u) * 520)' }, this.cv, h('div', { class: 'needle' })),
      ),
      h(
        'div',
        { class: 'col grow' },
        h(
          'p',
          {},
          'It is called a chocolate wheel. Nobody remembers ever winning chocolate. One free spin a day; more of them cost credits you earn by driving, and real money is never involved. ',
          timer,
        ),
        this.out,
        h('div', { class: 'row', style: 'gap:1rem;margin-bottom:1rem' }, this.b1, this.b2),
        h(
          'div',
          { class: 'board scroll', style: 'margin:0' },
          h('h3', { style: 'margin-bottom:.3rem' }, 'What are the odds?'),
          h('p', { style: 'margin-bottom:.5rem' }, 'Free and paid spins use the same odds, every time.'),
          h(
            'table',
            {},
            h(
              'thead',
              {},
              h('tr', {}, h('th', {}, 'Prize'), h('th', { class: 'n' }, 'Chance'), h('th', { class: 'n' }, 'About one in')),
            ),
            h(
              'tbody',
              {},
              list.map((s) =>
                h(
                  'tr',
                  {},
                  h('td', {}, ic(s.icon, 1.3), ' ', s.name),
                  h('td', { class: 'n' }, `${((s.weight / TOTAL) * 100).toFixed(1)}%`),
                  h('td', { class: 'n' }, Math.round(TOTAL / s.weight)),
                ),
              ),
            ),
          ),
          h('p', { style: 'margin-top:.6rem' }, 'Cosmetic items and rare cars you already own turn into credits.'),
        ),
      ),
    );
    requestAnimationFrame(() => this.paint());
    this.stop = null;
    this.hub.stop = () => {
      this.gone = true;
    };
    this.gone = false;
    if (this.busy) this.busy = false;
  }
  _prize(w) {
    return h('div', { class: 'row', style: 'gap:.9rem' }, ic(w.icon, 3.4), h('div', {}, h('h2', {}, w.title), w.text));
  }
  /** The wheel itself, painted once per size. */
  _paint(w) {
    const c = document.createElement('canvas'),
      R = w / 2,
      Q = rng('luck');
    c.width = c.height = w;
    const g = c.getContext('2d'),
      disc = (q, col) => {
        g.beginPath();
        g.arc(0, 0, R * q, 0, 7);
        g.fillStyle = col;
        g.fill();
      };
    g.translate(R, R);
    disc(0.875, '#2b1d1a');
    disc(0.862, '#a8703a');
    SEGMENTS.forEach((s, i) => {
      const a0 = -1.5708 - STEP / 2 + i * STEP;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R * 0.8, a0, a0 + STEP);
      g.closePath();
      g.fillStyle = s.color;
      g.fill();
    });
    // boards under the paint, and forty years of fetes on top of it
    g.save();
    g.beginPath();
    g.arc(0, 0, R * 0.86, 0, 7);
    g.clip();
    g.strokeStyle = 'rgba(43,29,26,.16)';
    g.lineWidth = R * 0.006;
    for (let y = -0.8; y < 0.85; y += 0.16) {
      g.beginPath();
      g.moveTo(-R, y * R);
      g.lineTo(R, y * R);
      g.stroke();
    }
    for (let k = 0; k < 90; k++) {
      const a = Q() * 6.283,
        q = R * Math.sqrt(Q()) * 0.84,
        z = R * (0.004 + Q() ** 3 * 0.02);
      g.beginPath();
      g.ellipse(Math.cos(a) * q, Math.sin(a) * q, z * 2.4, z, 0, 0, 7);
      g.fillStyle = k % 3 ? 'rgba(255,253,244,.2)' : 'rgba(80,44,16,.26)';
      g.fill();
    }
    g.restore();
    SEGMENTS.forEach((s, i) => {
      g.save();
      g.rotate(i * STEP);
      const ink = lum(s.color) < 0.5 ? '#fffdf4' : '#2b1d1a';
      if (ink !== '#2b1d1a') {
        g.beginPath();
        g.arc(0, -R * 0.665, R * 0.1, 0, 7);
        g.fillStyle = '#fffdf4';
        g.fill();
      }
      drawIcon(g, s.icon, 0, -R * 0.665, R * 0.165);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.font = `700 ${R * 0.072}px "Archivo Narrow", "Arial Narrow", sans-serif`;
      const words = s.name.replace(' credits', '').split(' ');
      words.forEach((t, k) => g.fillText(t, 0, -R * (0.475 - (k - (words.length - 1) / 2) * 0.068)));
      g.restore();
    });
    for (let i = 0; i < N; i++) {
      const a = -1.5708 - STEP / 2 + i * STEP,
        x = Math.cos(a),
        y = Math.sin(a);
      g.strokeStyle = '#2b1d1a';
      g.lineWidth = R * 0.011;
      g.beginPath();
      g.moveTo(x * R * 0.1, y * R * 0.1);
      g.lineTo(x * R * 0.8, y * R * 0.8);
      g.stroke();
      // the nail
      g.beginPath();
      g.arc(x * R * 0.832, y * R * 0.832, R * 0.02, 0, 7);
      g.fillStyle = '#e4e2d8';
      g.fill();
      g.lineWidth = R * 0.007;
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, R * 0.8, 0, 7);
    g.lineWidth = R * 0.011;
    g.stroke();
    // the hub, with a star on it
    disc(0.15, '#2b1d1a');
    disc(0.138, '#d3341f');
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832 - 1.5708,
        q = R * (i % 2 ? 0.044 : 0.1);
      g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g.closePath();
    g.fillStyle = '#ffd75e';
    g.fill();
    return c;
  }
  paint() {
    const c = this.cv;
    if (!c.isConnected) return;
    const d = Math.min(2, devicePixelRatio || 1),
      w = Math.round(c.clientWidth * d);
    if (!w) return;
    if (c.width !== w) c.width = c.height = w;
    if (this.pie?.width !== w) this.pie = this._paint(w);
    const g = c.getContext('2d'),
      R = w / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, w);
    g.translate(R, R);
    // the ring with the lamps stands still, the wheel turns
    for (const [q, col] of [
      [0.99, '#2b1d1a'],
      [0.975, '#1f4a38'],
      [0.89, '#2b1d1a'],
    ]) {
      g.beginPath();
      g.arc(0, 0, R * q, 0, 7);
      g.fillStyle = col;
      g.fill();
    }
    const L = 33,
      on = Math.floor(this.a / STEP) + 999;
    for (let i = 0; i < L; i++) {
      const a = (i / L) * 6.2832 - 1.5708,
        lit = (i + on) % 3 === 0;
      g.beginPath();
      g.arc(Math.cos(a) * R * 0.933, Math.sin(a) * R * 0.933, R * 0.021, 0, 7);
      g.fillStyle = lit ? '#fff3b8' : '#c98a2c';
      g.shadowColor = '#ffd75e';
      g.shadowBlur = lit ? R * 0.05 : 0;
      g.fill();
      g.shadowBlur = 0;
    }
    g.save();
    g.rotate(this.a);
    g.drawImage(this.pie, -R, -R);
    g.restore();
  }
  spin(free) {
    if (this.busy) return;
    const G = this.g;
    const r = G.spin(free);
    if (!r) return;
    this.busy = true;
    this.b1.disabled = this.b2.disabled = true;
    this.hub.money();
    clear(this.out);
    const i = SEGMENTS.indexOf(r.seg);
    const calm = G.settings.access.motion;
    const jit = (Math.random() - 0.5) * STEP * 0.72;
    const from = this.a % 6.283185;
    let to = -i * STEP + jit;
    while (to < from + (calm ? 0 : 6.283185 * 5)) to += 6.283185;
    const T = calm ? 0.5 : 5.2,
      t0 = performance.now();
    let tick = Math.floor(from / STEP);
    const done = () => {
      this.a = to;
      if (!this.gone) this.paint();
      this.busy = false;
      const w = r.finish();
      this.last = w;
      if (this.gone) return;
      G.audio.play(r.seg.kind === 'car' || r.seg.id === 'c5' ? 'win' : 'find', { ui: 1 });
      G.audio.say('wheel');
      this.hub.draw();
    };
    const step = () => {
      if (this.gone) return done();
      const t = Math.min(1, (performance.now() - t0) / 1000 / T),
        e = 1 - Math.pow(1 - t, 3.4);
      this.a = from + (to - from) * e;
      const k = Math.floor((this.a + STEP / 2) / STEP);
      if (k !== tick) {
        tick = k;
        G.audio.play('tick', { ui: 1, rate: 0.9 + Math.random() * 0.2 });
      }
      this.paint();
      if (t < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  }
}
