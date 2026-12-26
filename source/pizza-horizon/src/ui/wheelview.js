// Slice of Luck: a prize wheel that is a pizza, and a server that points at your slice. The result is drawn first, then the wheel turns to it.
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
    this.cv = h('canvas', { role: 'img', 'aria-label': 'Prize wheel with eleven prizes' });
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
      this.last
        ? this._prize(this.last)
        : h('div', { style: 'font-weight:800;font-size:1.7rem;opacity:.7;padding-top:.8rem' }, 'What will it be today?'),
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
          { style: 'font-size:1.06rem' },
          'One free spin a day. More spins cost credits you earn by driving; real money is never involved. ',
          timer,
        ),
        this.out,
        h('div', { class: 'row', style: 'gap:1rem;margin-bottom:1rem' }, this.b1, this.b2),
        h(
          'div',
          { class: 'board scroll', style: 'margin:0' },
          h('h3', { style: 'margin-bottom:.3rem' }, 'What are the odds?'),
          h('p', { style: 'margin-bottom:.5rem' }, 'Free and paid spins use the same odds, on every spin.'),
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
    return h(
      'div',
      { class: 'row', style: 'gap:.9rem' },
      ic(w.icon, 3.4),
      h('div', {}, h('div', { style: 'font-weight:800;font-size:1.8rem;line-height:1.1' }, w.title), w.text),
    );
  }
  /** The pizza itself, baked once per size. */
  _bake(w) {
    const c = document.createElement('canvas'),
      R = w / 2,
      Q = rng('luck');
    c.width = c.height = w;
    const g = c.getContext('2d');
    g.translate(R, R);
    const disc = (r, col, wob = 0) => {
      g.beginPath();
      for (let a = 0; a < 6.29; a += 0.05)
        g.lineTo(
          Math.cos(a) * (r + Math.sin(a * 17) * wob + Math.sin(a * 29 + 1) * wob * 0.7),
          Math.sin(a) * (r + Math.sin(a * 17) * wob + Math.sin(a * 29 + 1) * wob * 0.7),
        );
      g.closePath();
      g.fillStyle = col;
      g.fill();
    };
    disc(R * 0.985, '#7a4518', R * 0.0032);
    disc(R * 0.972, '#c98a43', R * 0.0032);
    disc(R * 0.945, '#e3b063', R * 0.003);
    for (let i = 0; i < 60; i++) {
      const a = Q() * 6.283,
        r = R * (0.905 + Q() * 0.055);
      g.fillStyle = Q() < 0.5 ? 'rgba(122,69,24,.35)' : 'rgba(255,232,184,.5)';
      g.beginPath();
      g.ellipse(Math.cos(a) * r, Math.sin(a) * r, R * (0.008 + Q() * 0.018), R * 0.008, a + 1.57, 0, 7);
      g.fill();
    }
    disc(R * 0.89, '#a83a24', R * 0.008);
    SEGMENTS.forEach((s, i) => {
      const a0 = -1.5708 - STEP / 2 + i * STEP;
      g.save();
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R * 0.868, a0, a0 + STEP);
      g.closePath();
      g.clip();
      g.fillStyle = s.color;
      g.fillRect(-R, -R, w, w);
      // bubbles in the cheese
      for (let k = 0; k < 16; k++) {
        const a = a0 + Q() * STEP,
          r = R * (0.24 + Q() * 0.62);
        g.fillStyle = Q() < 0.5 ? 'rgba(255,240,200,.2)' : 'rgba(40,16,6,.1)';
        g.beginPath();
        g.ellipse(Math.cos(a) * r, Math.sin(a) * r, R * (0.012 + Q() * 0.03), R * (0.01 + Q() * 0.018), Q() * 3, 0, 7);
        g.fill();
      }
      g.restore();
      g.save();
      g.rotate(i * STEP);
      const dark = lum(s.color) < 0.42,
        ink = dark ? '#fff8e8' : '#2b1a10';
      drawIcon(g, s.icon, 0, -R * 0.72, R * 0.2, ink);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.font = `800 ${R * 0.062}px "National Park", system-ui, sans-serif`;
      const words = s.name.replace(' credits', '').split(' ');
      words.forEach((t, k) => g.fillText(t, 0, -R * (0.535 - (k - (words.length - 1) / 2) * 0.064)));
      g.restore();
    });
    // the cuts
    g.strokeStyle = '#2b1a10';
    g.lineWidth = R * 0.016;
    for (let i = 0; i < N; i++) {
      const a = -1.5708 - STEP / 2 + i * STEP;
      g.beginPath();
      g.moveTo(Math.cos(a) * R * 0.1, Math.sin(a) * R * 0.1);
      g.lineTo(Math.cos(a) * R * 0.975, Math.sin(a) * R * 0.975);
      g.stroke();
    }
    return c;
  }
  paint() {
    const c = this.cv;
    if (!c.isConnected) return;
    const d = Math.min(2, devicePixelRatio || 1),
      w = Math.round(c.clientWidth * d);
    if (!w) return;
    if (c.width !== w) c.width = c.height = w;
    if (this.pie?.width !== w) this.pie = this._bake(w);
    const g = c.getContext('2d'),
      R = w / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, w);
    g.translate(R, R);
    g.save();
    g.rotate(this.a);
    g.drawImage(this.pie, -R, -R);
    g.restore();
    g.beginPath();
    g.arc(0, 0, R * 0.19, 0, 7);
    g.fillStyle = '#fff8e8';
    g.fill();
    g.lineWidth = R * 0.02;
    g.strokeStyle = '#2b1a10';
    g.stroke();
    g.beginPath();
    g.arc(0, 0, R * 0.16, 0, 7);
    g.lineWidth = R * 0.007;
    g.stroke();
    drawIcon(g, 'slice', 0, R * 0.005, R * 0.25);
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
