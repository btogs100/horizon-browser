// Rueda Sabrosa: the prize wheel on screen. The result is drawn first, then the wheel turns to it.
import { h, ic, btn, clear } from './dom.js';
import { drawIcon } from './icons.js';
import { fmt } from '../game/economy.js';
import { SEGMENTS, SPIN_COST, odds, TOTAL } from '../game/wheel.js';
import { msToMidnight } from '../game/calendar.js';

const N = SEGMENTS.length,
  STEP = 6.283185 / N;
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
        : h('div', { class: 'sign', style: 'font-size:1.9rem;opacity:.6;padding-top:.7rem' }, 'What will it be today?'),
    );
    this.b1 = btn(free ? 'Spin for free' : 'Free spin used', () => this.spin(true), { cls: 'big', off: !free, icon: 'wheel' });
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
        h('div', { class: 'wheel-box', style: 'height:calc(var(--u) * 540)' }, this.cv, h('div', { class: 'needle' })),
      ),
      h(
        'div',
        { class: 'col grow' },
        h('h2', {}, 'La Rueda Sabrosa'),
        h('p', {}, 'One free spin a day. More spins cost credits you earn by driving; real money is never involved. ', timer),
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
      h('div', {}, h('div', { class: 'sign', style: 'font-size:1.9rem;color:var(--maiz)' }, w.title), w.text),
    );
  }
  paint() {
    const c = this.cv;
    if (!c.isConnected) return;
    const d = Math.min(2, devicePixelRatio || 1),
      w = Math.round(c.clientWidth * d);
    if (c.width !== w) c.width = c.height = w;
    const g = c.getContext('2d'),
      R = w / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, w);
    g.translate(R, R);
    g.beginPath();
    g.arc(0, 0, R * 0.985, 0, 7);
    g.fillStyle = '#221417';
    g.fill();
    g.save();
    g.rotate(this.a);
    SEGMENTS.forEach((s, i) => {
      const a0 = -1.5708 - STEP / 2 + i * STEP;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R * 0.93, a0, a0 + STEP);
      g.closePath();
      g.fillStyle = s.color;
      g.fill();
      g.lineWidth = R * 0.012;
      g.strokeStyle = '#221417';
      g.stroke();
      g.save();
      g.rotate(i * STEP);
      const dark = ['#2a1a14', '#7a4e7e', '#1b7f79', '#d8412f'].includes(s.color);
      drawIcon(g, s.icon, 0, -R * 0.74, R * 0.21, dark ? '#fbf6ea' : '#221417');
      g.fillStyle = dark ? '#fbf6ea' : '#221417';
      g.textAlign = 'center';
      g.font = `700 ${R * 0.068}px "Barlow Condensed", sans-serif`;
      const words = s.name.replace(' credits', '').split(' ');
      words.forEach((t, k) => g.fillText(t, 0, -R * (0.55 - (k - (words.length - 1) / 2) * 0.068)));
      g.restore();
    });
    for (let i = 0; i < N * 2; i++) {
      const a = (i * STEP) / 2;
      g.beginPath();
      g.arc(Math.cos(a) * R * 0.957, Math.sin(a) * R * 0.957, R * 0.013, 0, 7);
      g.fillStyle = (i + Math.floor(this.a * 6)) % 2 ? '#f5b82e' : '#fbf6ea';
      g.fill();
    }
    g.restore();
    g.beginPath();
    g.arc(0, 0, R * 0.2, 0, 7);
    g.fillStyle = '#fbf6ea';
    g.fill();
    g.lineWidth = R * 0.02;
    g.strokeStyle = '#221417';
    g.stroke();
    drawIcon(g, 'torta', 0, 0, R * 0.3);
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
