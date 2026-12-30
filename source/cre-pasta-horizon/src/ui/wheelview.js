// Flip of Luck: a crepe on a hot plate, scored into eleven pieces, and a wooden spreader that points at yours. The result is drawn first,
// then the plate turns to it.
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
    this.cv = h('canvas', { role: 'img', 'aria-label': 'A crepe with eleven prizes' });
    const free = G.freeSpin();
    const timer = h('span', { class: 'num' });
    this.hub.tickFn = () => {
      const s = Math.floor(msToMidnight() / 1000);
      timer.textContent = free
        ? 'Your free flip is ready.'
        : `Next free flip in ${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')} min.`;
      if (!free && G.freeSpin()) this.hub.draw();
    };
    this.hub.tickFn();
    this.out = h(
      'div',
      { style: 'min-height:4.6rem;margin:.7rem 0' },
      this.last ? this._prize(this.last) : h('h2', { style: 'padding-top:.7rem' }, 'Sweet or savory?'),
    );
    this.b1 = btn(free ? 'Flip for free' : 'Free flip used', () => this.spin(true), {
      cls: 'big red',
      off: !free,
      icon: 'wheel',
    });
    this.b2 = btn(`Flip for ${fmt(SPIN_COST)}`, () => this.spin(false), {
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
          'One free flip a day. More of them cost credits you earn by driving; real money is never involved. ',
          timer,
        ),
        this.out,
        h('div', { class: 'row', style: 'gap:1rem;margin-bottom:1rem' }, this.b1, this.b2),
        h(
          'div',
          { class: 'board scroll', style: 'margin:0' },
          h('h3', { style: 'margin-bottom:.3rem' }, 'What are the odds?'),
          h('p', { style: 'margin-bottom:.5rem' }, 'Free and paid flips use the same odds, every time.'),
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
  /** The crepe itself, baked once per size. */
  _bake(w) {
    const c = document.createElement('canvas'),
      R = w / 2,
      Q = rng('luck');
    c.width = c.height = w;
    const g = c.getContext('2d');
    g.translate(R, R);
    /** The edge of the batter: never quite round. */
    const edge = (r, wob) => {
      g.beginPath();
      for (let a = 0; a < 6.29; a += 0.04) {
        const q = r + Math.sin(a * 5 + 1) * wob + Math.sin(a * 13 + 4) * wob * 0.6 + Math.sin(a * 31) * wob * 0.35;
        g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      g.closePath();
    };
    edge(R * 0.885, R * 0.012);
    g.fillStyle = '#b06a22';
    g.fill();
    edge(R * 0.872, R * 0.012);
    g.fillStyle = '#dda24e';
    g.fill();
    edge(R * 0.84, R * 0.012);
    g.save();
    g.clip();
    SEGMENTS.forEach((s, i) => {
      const a0 = -1.5708 - STEP / 2 + i * STEP;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R, a0, a0 + STEP);
      g.closePath();
      g.fillStyle = s.color;
      g.fill();
    });
    // brown lace, the way a hot pan leaves it
    for (let k = 0; k < 240; k++) {
      const a = Q() * 6.283,
        q = R * Math.sqrt(0.05 + Q() * 0.66),
        z = R * (0.006 + Q() * 0.02);
      g.beginPath();
      g.arc(Math.cos(a) * q, Math.sin(a) * q, z, 0, 7);
      if (Q() < 0.55) {
        g.strokeStyle = 'rgba(150,84,24,.26)';
        g.lineWidth = R * 0.004;
        g.stroke();
      } else {
        g.fillStyle = 'rgba(150,84,24,.13)';
        g.fill();
      }
    }
    g.restore();
    SEGMENTS.forEach((s, i) => {
      g.save();
      g.rotate(i * STEP);
      const ink = lum(s.color) < 0.42 ? '#fff' : '#23203a';
      if (ink === '#fff') {
        g.beginPath();
        g.arc(0, -R * 0.695, R * 0.105, 0, 7);
        g.fillStyle = '#fff';
        g.fill();
      }
      drawIcon(g, s.icon, 0, -R * 0.695, R * 0.165);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.font = `600 ${R * 0.066}px "Jost", system-ui, sans-serif`;
      const words = s.name.replace(' credits', '').split(' ');
      words.forEach((t, k) => g.fillText(t, 0, -R * (0.5 - (k - (words.length - 1) / 2) * 0.066)));
      g.restore();
    });
    // scored with the edge of a spatula
    g.strokeStyle = '#8f5418';
    g.lineCap = 'round';
    g.lineWidth = R * 0.01;
    for (let i = 0; i < N; i++) {
      const a = -1.5708 - STEP / 2 + i * STEP;
      g.beginPath();
      g.moveTo(Math.cos(a) * R * 0.16, Math.sin(a) * R * 0.16);
      g.lineTo(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84);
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
    // the cast-iron plate and its steel ring stand still, the crepe turns
    for (const [q, col] of [
      [0.985, '#23203a'],
      [0.965, '#aeb6c4'],
      [0.935, '#23203a'],
      [0.92, '#3b3a4c'],
    ]) {
      g.beginPath();
      g.arc(0, 0, R * q, 0, 7);
      g.fillStyle = col;
      g.fill();
    }
    g.save();
    g.rotate(this.a);
    g.drawImage(this.pie, -R, -R);
    g.restore();
    // a pat of butter
    g.save();
    g.rotate(-0.3);
    g.fillStyle = 'rgba(35,32,58,.25)';
    g.fillRect(-R * 0.1, -R * 0.085, R * 0.22, R * 0.2);
    g.fillStyle = '#fbe58a';
    g.strokeStyle = '#23203a';
    g.lineWidth = R * 0.012;
    g.lineJoin = 'round';
    g.beginPath();
    g.rect(-R * 0.11, -R * 0.1, R * 0.22, R * 0.2);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff6cc';
    g.fillRect(-R * 0.09, -R * 0.08, R * 0.12, R * 0.04);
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
