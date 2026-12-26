// The signpost and the pages it points to: the fair, the trail up the mountain, garage, swap meet, Slice of Luck, convoy, map, album and settings.
import { h, ic, btn, clear, add, seg } from './dom.js';
import { fmt, time, clock, ratingOf, levelOf, medalTimes, ordinal, DIFFICULTY } from '../game/economy.js';
import { week, dayKey, msToMidnight } from '../game/calendar.js';
import { heatOf } from '../vehicle/physics.js';
import { TYPES, GRADES } from '../game/courses.js';
import { BigMap, feet, altitude } from './map.js';
import { away } from './hud.js';
import { ridges, contours, portrait, hillside } from './scenery.js';
import { Garage } from './garage.js';
import { MarketView } from './marketview.js';
import { WheelView } from './wheelview.js';
import { SettingsView, creditsBody } from './settings.js';
import { ConvoyView } from './convoyview.js';
import { COSMETICS } from '../game/wheel.js';

const HC = { warm: 'var(--h1)', hot: 'var(--h2)', piping: 'var(--h3)', stone: 'var(--h4)', volcano: 'var(--h5)' };
/** Every section has its own time of day behind the page: sky, glow at the horizon, and three ridges with a row of trees. */
export const TABS = [
  { id: 'fair', name: 'The fair', icon: 'fair', sky: ['#e9a66b', '#fbe3b4'], r: ['#d79a6c', '#ad654a', '#743f2f', '#35231d'] },
  { id: 'trail', name: 'The trail', icon: 'trail', sky: ['#7fb4d2', '#e9efe2'], r: ['#b3c9cf', '#7a9ea2', '#456f68', '#1d3b34'] },
  { id: 'garage', name: 'Garage', icon: 'garage', sky: ['#8fa6a4', '#d9dcc6'], r: ['#8fa6a4', '#6d8c85', '#3d6158', '#1d3b34'] },
  {
    id: 'market',
    name: 'Swap meet',
    icon: 'market',
    sky: ['#dd8f86', '#f8dfb8'],
    r: ['#cc9087', '#a0606a', '#653b4e', '#2e1f2b'],
  },
  {
    id: 'wheel',
    name: 'Slice of Luck',
    icon: 'wheel',
    dark: 1,
    sky: ['#171c3d', '#75608c'],
    r: ['#4f4d7e', '#383860', '#262744', '#131426'],
  },
  { id: 'convoy', name: 'Convoy', icon: 'convoy', sky: ['#78adc4', '#eceace'], r: ['#a5bca6', '#769778', '#476e54', '#203b2c'] },
  { id: 'map', name: 'Map', icon: 'map', sky: ['#5a4231', '#5a4231'], r: ['#5a4231', '#5a4231', '#5a4231', '#3a2718'], dark: 1 },
  { id: 'album', name: 'Album', icon: 'star', sky: ['#a9bb8a', '#f4ecc4'], r: ['#a7b07c', '#7a8c57', '#4f683e', '#273825'] },
  {
    id: 'settings',
    name: 'Settings',
    icon: 'settings',
    dark: 1,
    sky: ['#3d4f60', '#a3b1af'],
    r: ['#768894', '#546672', '#384854', '#1b252d'],
  },
];
/** Outline of the climb on a sheet of 1000 by 1000. */
const SKYLINE = [
  [0, 872],
  [70, 860],
  [180, 838],
  [250, 792],
  [330, 778],
  [420, 716],
  [470, 700],
  [520, 640],
  [575, 545],
  [640, 512],
  [690, 470],
  [742, 392],
  [800, 372],
  [838, 250],
  [872, 178],
  [900, 92],
  [932, 176],
  [958, 270],
  [1000, 330],
];
/** Where the towns stand on the picture of the mountain, in percent. */
const STOPS = [
  [9, 83],
  [26, 75],
  [43, 67],
  [59, 51],
  [75, 38],
  [90, 15],
];
/** The same road with another number of stops: evenly spread, the last one always on top. */
const stopsFor = (n) =>
  n === STOPS.length
    ? STOPS
    : Array.from({ length: n }, (_, i) => {
        const k = n < 2 ? STOPS.length - 1 : (i / (n - 1)) * (STOPS.length - 1),
          j = Math.min(STOPS.length - 2, Math.floor(k));
        return [0, 1].map((q) => STOPS[j][q] + (STOPS[j + 1][q] - STOPS[j][q]) * (k - j));
      });
/** Snow line in world meters against its height on the same picture. */
const SNOWY = [
  [-60, 104],
  [90, 84],
  [300, 62],
  [385, 53],
  [480, 42],
  [545, 34],
  [600, 28],
  [640, 24],
  [1100, 0],
];
const snowAt = (v) => {
  for (let i = 1; i < SNOWY.length; i++) {
    const [a, y0] = SNOWY[i - 1],
      [b, y1] = SNOWY[i];
    if (v <= b) return y0 + ((y1 - y0) * (v - a)) / (b - a);
  }
  return 0;
};
export class Hub {
  constructor(ui, art) {
    this.ui = ui;
    this.g = ui.g;
    this.art = art;
    this.garage = new Garage(this);
    this.market = new MarketView(this);
    this.wheel = new WheelView(this);
    this.sets = new SettingsView(this);
    this.convoy = new ConvoyView(this);
    this.day = 0;
    this.evSel = null;
    this.filter = 'all';
    this.mapFilter = 'all';
    contours();
  }
  get units() {
    return this.g.settings.view.units;
  }
  heat(car, rec) {
    const r = ratingOf(car, rec),
      k = heatOf(r);
    return h(
      'span',
      { class: 'heat', style: { '--h': HC[k.id] }, title: `Heat ${r}, class ${k.name}` },
      h('i'),
      h('span', { class: 'num' }, `${k.name} ${r}`),
    );
  }
  heatLabel(r) {
    const k = heatOf(r);
    return h('span', { class: 'heat', style: { '--h': HC[k.id] } }, h('i'), `${k.name}, about ${r}`);
  }
  height(y) {
    return this.units === 'mph'
      ? `${(Math.round(feet(this.g.entry.region, y) / 10) * 10).toLocaleString('en-US')} ft`
      : `${(Math.round(altitude(this.g.entry.region, y) / 5) * 5).toLocaleString('en-US')} m`;
  }
  /** The mountains for a section, as a backdrop element. */
  scene(T) {
    const el = h('div', { class: 'back' }, ridges(TABS.indexOf(T) + 5));
    el.style.setProperty('--sky', T.sky[0]);
    el.style.setProperty('--glow', T.sky[1]);
    T.r.forEach((c, i) => el.style.setProperty(`--r${i + 1}`, c));
    return el;
  }
  open(tab = 'fair') {
    const G = this.g;
    this.tab = tab;
    if (!this.L) {
      this.back = h('div', { class: 'back' });
      this.nav = h('div', { class: 'street', role: 'tablist', 'aria-label': 'Sections', 'aria-orientation': 'vertical' });
      this.top = h('div', { class: 'purse' });
      this.room = h('div', { class: 'room' });
      this.foot = h('div', { class: 'street-foot' });
      this.el = h('div', { class: 'wall' }, this.back, this.nav, this.top, this.room, this.foot);
      this.L = this.ui.open(this.el, { back: () => this.leave(), focus: false });
      this.L.key = (e) => this.key(e);
      this.timer = setInterval(() => this.tick(), 1000);
    }
    this.draw();
    G.audio.music(G.entry.music.menu, 'menu');
  }
  leave() {
    clearInterval(this.timer);
    this.stop?.();
    this.stop = null;
    if (this.L) this.ui.close(this.L);
    this.L = null;
    this.g.hubClosed();
  }
  key(e) {
    const i = TABS.findIndex((t) => t.id === this.tab);
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
    if (e.code === 'PageDown' || (!e.pad && e.code === 'KeyE' && !typing)) {
      this.go(TABS[(i + 1) % TABS.length].id);
      return true;
    }
    if (e.code === 'PageUp' || (!e.pad && e.code === 'KeyQ' && !typing)) {
      this.go(TABS[(i + TABS.length - 1) % TABS.length].id);
      return true;
    }
    return this.sub?.(e) || false;
  }
  go(tab) {
    this.g.audio.play('click', { ui: 1 });
    this.tab = tab;
    this.draw();
    this.nav.querySelector('[aria-selected="true"]')?.focus();
  }
  title(tab = this.tab) {
    const E = this.g.entry;
    return (
      { fair: E.festival, trail: E.story.name, map: `${E.place} trail map`, album: 'Your season' }[tab] ||
      TABS.find((t) => t.id === tab).name
    );
  }
  draw() {
    const G = this.g,
      p = G.store.p,
      T = TABS.find((t) => t.id === this.tab);
    this.stop?.();
    this.stop = null;
    this.sub = null;
    this.tickFn = null;
    const back = this.scene(T);
    this.back.replaceWith(back);
    this.back = back;
    this.el.className = `wall ${T.dark ? 'dark' : ''} ${this.tab === 'garage' ? 'open' : ''} ${this.tab === 'map' ? 'bare' : ''}`;
    const lv = levelOf(p.xp),
      next = G.story.next();
    const news = {
      trail: !!next.champ && G.story.ready(next.champ.id),
      market: p.market?.listings.some((l) => l.me && l.bids),
      wheel: G.freeSpin(),
      convoy: !!G.convoys.calling(),
    };
    clear(this.nav).append(
      h(
        'div',
        { class: 'town' },
        h('b', {}, G.entry.place),
        G.w?.player ? `Elevation ${this.height(G.w.player.veh.y)}` : G.entry.state,
      ),
      ...TABS.map((t, i) =>
        h(
          'button',
          {
            class: 'shop',
            type: 'button',
            role: 'tab',
            'aria-selected': String(t.id === this.tab),
            style: { '--tilt': `${[-0.9, 0.6, -0.4, 0.9, -0.7, 0.4, -0.8, 0.7, -0.5][i]}deg` },
            onclick: () => this.go(t.id),
          },
          ic(t.icon, 1.75),
          t.name,
          news[t.id] ? h('span', { class: 'dot', title: 'Something is waiting here' }) : null,
        ),
      ),
    );
    clear(this.top).append(
      h('h1', {}, this.title()),
      h(
        'div',
        { class: 'lv' },
        `Level ${lv.level}`,
        h(
          'div',
          { class: 'bar', title: `${fmt(lv.into)} of ${fmt(lv.need)} experience` },
          h('i', { style: `width:${lv.t * 100}%` }),
        ),
      ),
      h('div', { class: 'row num cash' }, ic('coin', 1.8), (this.cash = h('span', {}, fmt(p.credits)))),
    );
    clear(this.room);
    clear(this.foot).append(
      h('span', {}, G.input.device === 'pad' ? 'LB and RB switch sections' : 'Q and E switch sections, Esc goes back'),
      h(
        'div',
        { class: 'row' },
        btn(
          'Photo mode',
          () => {
            this.leave();
            G.photo();
          },
          { cls: 'small cal', icon: 'camera' },
        ),
        btn(
          'Quit to title',
          () =>
            this.ui.confirm(
              `Leave ${G.entry.place}?`,
              'Your progress is saved.',
              'Quit to title',
              () => {
                this.leave();
                G.toTitle();
              },
              'Stay',
            ),
          { cls: 'small cal' },
        ),
        btn('Drive', () => this.leave(), { cls: 'small red', icon: 'play' }),
      ),
    );
    G.show3d(this.tab === 'garage' ? 'garage' : 'off');
    this[`_${this.tab}`](this.room);
    if (!this.el.contains(document.activeElement))
      requestAnimationFrame(() => this.nav.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true }));
  }
  money() {
    if (this.cash) this.cash.textContent = fmt(this.g.store.p.credits);
  }
  tick() {
    this.g.tickMarket();
    this.money();
    this.tickFn?.();
  }
  /** Icon of an event: what kind it is, or a lock. */
  mark(ev, size = 2.1) {
    const G = this.g;
    return ic(!G.story.open(ev) ? 'lock' : ev.finale ? 'slice' : ev.against === 'lift' ? 'lift' : TYPES[ev.type].icon, size);
  }
  grade(ev, size = 1.15) {
    const g = GRADES[ev.tier];
    return h(
      'span',
      { class: 'row', style: 'gap:.35rem;font-weight:600', title: g.name },
      ic(g.icon, size),
      h('span', {}, g.name),
    );
  }
  best(ev) {
    const r = this.g.store.p.results[ev.id];
    if (!r) return null;
    const top = r.place === 1 || r.medal === 3;
    return h(
      'span',
      { class: 'row', style: 'gap:.4rem;justify-content:flex-end' },
      top ? ic('trophy', 1.3) : r.podium ? ic('medal', 1.3) : null,
      h('span', { class: 'num' }, r.best ? time(r.best) : ''),
    );
  }
  // --- the fair
  _fair(room) {
    const G = this.g,
      p = G.store.p,
      S = G.story,
      now = new Date(),
      days = week(G.entry, now, 7, S.reach);
    if (this.key0 !== dayKey(now)) {
      this.key0 = dayKey(now);
      this.day = 0;
    }
    const D = days[this.day];
    const left = h('div', { class: 'col', style: 'flex:0 0 56%' });
    const right = h('div', { class: 'col grow board' });
    const tl = h('span', { class: 'num' }, '');
    this.tickFn = () => {
      const s = Math.floor(msToMidnight() / 1000);
      tl.textContent = `New events in ${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')} min`;
    };
    this.tickFn();
    const redraw = () => {
      clear(room);
      this._fair(room);
    };
    const slots = D.slots;
    if (!this.evSel || (this.evSel.day !== undefined && this.evSel.day !== this.day))
      this.evSel = { ev: slots[0].event, slot: slots[0], day: this.day };
    const W = h(
      'div',
      { class: 'week', role: 'tablist', 'aria-label': 'Next seven days' },
      days.map((d, i) =>
        h(
          'button',
          {
            class: 'day',
            type: 'button',
            role: 'tab',
            'aria-selected': String(i === this.day),
            onclick: () => {
              this.day = i;
              this.evSel = null;
              redraw();
              room.querySelector('.day[aria-selected="true"]').focus();
            },
            title: d.theme.name,
          },
          h('b', {}, i ? d.date.toLocaleDateString('en-US', { weekday: 'short' }) : 'Today'),
          h('span', { class: 'd num' }, d.date.getDate()),
          h(
            'span',
            { class: 'pips' },
            d.slots.map((s) => h('i', { class: p.claims[s.id] ? 'done' : '' })),
          ),
        ),
      ),
    );
    const row = (ev, slot, day) => {
      const lock = !S.open(ev);
      const on = this.evSel.ev === ev && !!this.evSel.slot === !!slot;
      const wx = slot ? G.entry.palette.weather[slot.weather].name.toLowerCase() : '';
      const s = lock ? S.why(ev) : `${TYPES[ev.type].name}${slot ? `, ${slot.slot.toLowerCase()}, ${wx}` : ''}`;
      return h(
        'button',
        {
          class: `item ${lock ? 'lock' : ''}`,
          type: 'button',
          'aria-selected': String(on),
          onclick: () => {
            this.evSel = { ev, slot, day };
            redraw();
            [...room.querySelectorAll('.item[aria-selected="true"]')].at(-1)?.focus({ preventScroll: true });
          },
        },
        this.mark(ev),
        h('div', { class: 'grow' }, h('b', {}, ev.name), h('span', { class: 's' }, s)),
        ic(GRADES[ev.tier].icon, 1.15),
        h(
          'div',
          { class: 'r', style: 'min-width:5.4rem' },
          slot
            ? p.claims[slot.id]
              ? h('span', { class: 'row', style: 'gap:.3rem;justify-content:flex-end' }, ic('check', 1.2), 'Collected')
              : h('span', { class: 'badge red' }, `×${slot.bonus} pay`)
            : this.best(ev),
        ),
      );
    };
    const F = [['all', 'All'], ...Object.entries(TYPES).map(([k, t]) => [k, t.name])];
    const list = h('div', { class: 'items' });
    const C = G.entry.story.chapters;
    for (let n = 1; n <= C.length + 1; n++) {
      const L = G.entry.events.filter((e) => (e.chapter ?? 1) === n && (this.filter === 'all' || e.type === this.filter));
      if (!L.length) continue;
      list.append(
        h(
          'h3',
          { style: 'margin:.9rem 0 .1rem' },
          n < S.top ? `Around ${C[n - 1].name}` : n === S.top ? C[n - 1].name : S.data.words.list,
        ),
        ...L.map((e) => row(e, null)),
      );
    }
    const wk = p.streak.week === G.weekId() ? p.streak.n : 0;
    add(left, [
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;align-items:baseline' },
        h('h2', {}, D.theme.name),
        h('div', { style: 'font-weight:600' }, tl),
      ),
      h('p', { style: 'margin:.1rem 0 .7rem' }, D.theme.note),
      W,
      h(
        'div',
        { class: 'scroll', style: 'margin-top:.5rem' },
        h('div', { class: 'items' }, ...slots.map((s) => row(s.event, s, this.day))),
        h(
          'p',
          { style: 'margin:.6rem 0 0;font-weight:600' },
          wk >= 3
            ? 'This week’s extra spin is yours already.'
            : `Win ${3 - wk} more featured ${3 - wk === 1 ? 'event' : 'events'} this week for an extra spin.`,
        ),
        h('h2', { style: 'margin:1.3rem 0 .4rem' }, 'Every event'),
        h(
          'div',
          { class: 'sub', style: 'margin:0' },
          F.map(([k, n]) =>
            h(
              'button',
              {
                type: 'button',
                'aria-selected': String(this.filter === k),
                style: 'font-size:.96rem',
                onclick: () => {
                  this.filter = k;
                  redraw();
                  room.querySelector('.sub [aria-selected="true"]')?.focus({ preventScroll: true });
                },
              },
              n,
            ),
          ),
        ),
        list,
      ),
    ]);
    this.eventSheet(right, this.evSel.ev, this.evSel.slot, this.day === 0);
    room.append(left, right);
    const sc = left.querySelector('.scroll');
    sc.scrollTop = this.fs || 0;
    sc.addEventListener('scroll', () => {
      this.fs = sc.scrollTop;
    });
  }
  /** Everything about one event, with its map. Also shown when the player drives up to a start line. */
  eventSheet(box, ev, slot, today = true, close = null) {
    const G = this.g,
      p = G.store.p,
      S = G.story,
      C = G.course(ev),
      res = p.results[ev.id],
      lock = !S.open(ev),
      who = ev.champ ? S.champ(ev.champ) : null,
      T = TYPES[ev.type],
      goal = medalTimes(ev, ratingOf(G.car(), G.rec())); // in the car the player has right now
    const cv = h('canvas', { class: 'course', role: 'img', 'aria-label': `Map of ${ev.name}` }),
      pf = h('canvas', { class: 'profile', role: 'img', 'aria-label': 'Side view of the course' });
    const wx = slot ? slot.weather : ev.weather || 'clear',
      hr = slot ? slot.hour : ev.hour;
    const hh = clock(hr);
    const long = C.closed ? C.len * C.laps : C.total;
    const off = C.off && G.car().phys.offroad < 0.5,
      ice = ev.snow && !G.settings.drive.snowTires && G.rec().tune?.tireType !== 'snow';
    const D = DIFFICULTY.find((d) => d.id === G.settings.drive.difficulty);
    const go = () => {
      if (close) close();
      else this.leave();
      G.startEvent(ev, slot);
    };
    const pay = ev.pay * (slot && !p.claims[slot.id] ? slot.bonus : 1) * (ev.type === 'clock' ? 1 : D.pay);
    const facts = h(
      'dl',
      { class: 'kv' },
      h('dt', {}, 'Distance'),
      h('dd', { class: 'num' }, `${C.closed && C.laps > 1 ? `${C.laps} laps, ` : ''}${away(Math.max(long, 200), this.units)}`),
      h('dt', {}, 'Conditions'),
      h('dd', {}, `${hh}, ${G.entry.palette.weather[wx].name.toLowerCase()}`),
      h('dt', {}, 'Suggested Heat'),
      h('dd', {}, this.heatLabel(ev.heat)),
      h('dt', {}, 'Your car'),
      h('dd', {}, this.heat(G.car(), G.rec())),
      h('dt', {}, ev.type === 'clock' ? 'Gold pays' : 'First place pays'),
      h('dd', { class: 'num' }, `${fmt(pay)} credits`),
      res
        ? [
            h('dt', {}, 'Your best'),
            h('dd', { class: 'num' }, `${res.best ? time(res.best) : '–'}${res.place ? `, ${ordinal(res.place)}` : ''}`),
          ]
        : null,
    );
    add(box, [
      h(
        'div',
        { class: 'scroll grow' },
        cv,
        ev.trail && C.closed ? null : pf,
        h(
          'div',
          { class: 'row', style: 'justify-content:space-between;margin:.6rem 0 .1rem;align-items:baseline' },
          h('h2', {}, ev.name),
        ),
        h(
          'div',
          { class: 'row', style: 'justify-content:space-between;margin-bottom:.4rem;font-weight:600' },
          h('span', {}, T.name),
          this.grade(ev),
        ),
        h('p', { style: 'margin-bottom:.6rem' }, ev.note),
        who
          ? h(
              'div',
              { class: 'champ', style: 'margin:.2rem 0 .8rem' },
              h('div', { class: 'face', style: 'width:5rem;height:6.2rem;border-width:.3rem .3rem .8rem' }, portrait(who.id)),
              h(
                'div',
                { class: 'grow' },
                h('h3', {}, who.name),
                h('p', {}, `“${p.story.beaten.includes(who.id) ? who.won : who.hello}”`),
              ),
            )
          : null,
        facts,
        ev.type === 'clock'
          ? h(
              'div',
              { class: 'medals', style: 'margin-top:.6rem' },
              ['Gold', 'Silver', 'Bronze'].map((m, i) => h('span', { class: 'num' }, `${m} ${time(goal[i], 0)}`)),
            )
          : null,
        T.solo && ev.type === 'climb'
          ? h('p', { style: 'margin-top:.6rem' }, 'One car at a time. The others have already posted their times.')
          : null,
        off
          ? h(
              'p',
              { style: 'margin-top:.6rem;color:var(--bad);font-weight:800' },
              'This course is off-road. A car with long suspension will have an easier day.',
            )
          : null,
        ice
          ? h(
              'p',
              { style: 'margin-top:.6rem;color:var(--bad);font-weight:800' },
              'There is snow up there and your car is on summer tires.',
            )
          : null,
      ),
      h(
        'div',
        { class: 'row', style: 'margin-top:.8rem;flex-wrap:wrap' },
        lock
          ? h('p', { style: 'font-weight:800' }, `${S.why(ev)}.`)
          : !today && slot
            ? h('p', { style: 'font-weight:600' }, 'The bonus starts on that day. You can practice now.')
            : null,
        lock
          ? null
          : btn(who ? `Race ${who.name.split(' ')[0]}` : 'Start event', go, { cls: 'red', icon: 'flag', 'data-first': '1' }),
        !lock && T.grid && !T.alone && G.convoys.on && G.convoys.c.mates().length
          ? btn(
              'Call the convoy',
              () => {
                const N = G.settings.net;
                G.convoys.call(ev, { fill: N.fill, bump: N.bumpRace });
                close?.();
              },
              { icon: 'convoy' },
            )
          : null,
        close
          ? btn('Not now', close, { cls: 'cal' })
          : lock
            ? null
            : btn(
                'Set route',
                () => {
                  this.leave();
                  G.setRoute({ x: C.start.x, z: C.start.z, name: ev.name, event: ev, slot });
                },
                { cls: 'cal', icon: 'pin' },
              ),
      ),
    ]);
    const snow = ev.finale ? 230 : S.snow();
    requestAnimationFrame(() => {
      if (!cv.isConnected) return;
      this.art.course(cv, C, 2, snow);
      if (pf.isConnected) this.art.profile(pf, C, { snow, units: this.units });
    });
  }
  /** Sheet shown at a start line in the world. */
  eventDialog(ev, slot) {
    const el = h('div', { class: 'veil', style: 'place-items:center start;padding-left:3rem;background:none' });
    const box = h('div', { class: 'board', style: 'width:min(29rem,90vw);max-height:90vh;display:flex;flex-direction:column' });
    el.append(box);
    let L = null;
    const close = () => {
      this.ui.close(L);
      this.g.resume();
    };
    this.eventSheet(box, ev, slot, true, close);
    L = this.ui.open(el, { back: close });
  }
  // --- the trail up the mountain
  _trail(room) {
    const G = this.g,
      S = G.story,
      s = S.s,
      D = S.data,
      n = S.chapter,
      next = S.next();
    this.stopSel = this.stopSel ?? Math.min(S.top, n);
    const redraw = () => {
      clear(room);
      this._trail(room);
    };
    const left = h('div', { class: 'col', style: 'flex:0 0 58%' }),
      right = h('div', { class: 'col grow board' });
    const stops = stopsFor(D.chapters.length),
      line = [[-2, 86], ...stops, [90, 15]],
      path = (L) => {
        let d = `M${L[0][0] * 10} ${L[0][1] * 10}`;
        for (let i = 1; i < L.length; i++) {
          const [x0, y0] = L[i - 1],
            [x1, y1] = L[i],
            w = i % 2 ? 26 : -26;
          d += `C${x0 * 10 + 70} ${y0 * 10 + w} ${x1 * 10 - 90} ${y1 * 10 + 46} ${x1 * 10} ${y1 * 10}`;
        }
        return d;
      };
    const sy = snowAt(S.snow()) * 10;
    let edge = `M0 ${sy}`;
    for (let x = 0; x <= 1000; x += 25) edge += `L${x} ${(sy + ((x / 25) % 2 ? 13 : -8) + Math.sin(x * 0.031) * 9).toFixed(0)}`;
    const land = `M0 1000L${SKYLINE.join('L')}V1000Z`;
    const holder = document.createElement('template');
    holder.innerHTML = `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="hill"><path d="${land}"/></clipPath></defs>
<path d="M0 760L120 700 230 742 380 610 470 640 600 420 690 470 800 260 900 330 1000 180V1000H0Z" fill="#c9d3c2"/>
<path d="${land}" fill="#9db17c"/><g clip-path="url(#hill)"><path d="M0 1000V850C200 830 330 800 470 760V1000Z" fill="#dcc27c"/><path d="M400 1000V720C450 690 520 700 560 760V1000Z" fill="#cf8f63"/><path d="M560 1000 585 560C640 520 700 480 1000 500V1000Z" fill="#7f9a63"/>${hillside(SKYLINE)}
<path d="${edge}L1000 0H0Z" fill="#fbfdfd"/><g fill="#c24a30"><circle cx="884" cy="190" r="13"/><circle cx="918" cy="250" r="16"/><circle cx="868" cy="286" r="14"/><circle cx="930" cy="336" r="12"/></g><path d="M900 92L932 176 958 270 1000 330V1000H900Z" fill="#2b1a10" opacity=".09"/></g>
<path d="${land}" fill="none" stroke="#2b1a10" stroke-width="5" vector-effect="non-scaling-stroke" stroke-linejoin="round" style="stroke-width:2.5px"/>
<path d="${path(line)}" fill="none" stroke="#2b1a10" vector-effect="non-scaling-stroke" style="stroke-width:7px" stroke-linecap="round"/><path d="${path(line)}" fill="none" stroke="#fff8e8" vector-effect="non-scaling-stroke" style="stroke-width:3.4px" stroke-dasharray="2 9" stroke-linecap="round"/>
<path d="${path(line.slice(0, Math.min(S.top, n) + 1))}" fill="none" stroke="#e3a53a" vector-effect="non-scaling-stroke" style="stroke-width:4.2px" stroke-linecap="round"/></svg>`;
    left.append(
      h('p', { style: 'margin-bottom:.4rem;font-weight:600;font-size:1.06rem' }, n > S.top ? D.words.open : D.words.road),
      h(
        'div',
        { class: 'climb', role: 'tablist', 'aria-label': 'Stops on the way up' },
        holder.content.firstChild,
        D.chapters.map((c, i) => {
          const k = i + 1,
            done = k < n,
            shut = k > n && !S.free;
          return h(
            'button',
            {
              type: 'button',
              role: 'tab',
              class: `stop ${done ? 'done' : ''} ${shut ? 'shut' : ''}`,
              style: { left: `${stops[i][0]}%`, top: `${stops[i][1]}%` },
              'aria-selected': String(this.stopSel === k),
              onclick: () => {
                this.stopSel = k;
                redraw();
                room.querySelector('.stop[aria-selected="true"]').focus();
              },
            },
            h('span', { class: 'p' }, c.name),
          );
        }),
      ),
    );
    const k = this.stopSel,
      c = D.chapters[k - 1],
      champ = S.champs.find((q) => q.chapter === k) || (k === S.top ? S.champ(G.entry.people.boss.id) : null),
      duel = k === S.top ? G.entry.events.find((e) => e.id === D.finale) : G.entry.events.find((e) => e.champ === champ.id),
      beat = k === S.top ? s.done : s.beaten.includes(champ.id),
      have = Math.min(D.need, S.podiums(k)),
      ready = S.open(duel);
    const body = h('div', { class: 'scroll grow' });
    body.append(
      h('h2', {}, c.name),
      h('p', { style: 'margin:.15rem 0 .8rem' }, c.text),
      h(
        'div',
        { class: 'champ' },
        h('div', { class: 'face' }, portrait(champ.id)),
        h(
          'div',
          { class: 'grow' },
          h('h3', {}, champ.name),
          h('p', { style: 'margin:.1rem 0 .4rem' }, champ.about),
          h('p', { style: 'font-weight:600' }, `“${beat ? champ.won : champ.hello}”`),
        ),
      ),
    );
    const step = beat
      ? k === S.top
        ? D.words.won
        : `Beaten. ${G.w.places.gates.filter((q) => q.by === champ.id).length} roads opened because of you.`
      : k > n && !S.free
        ? `The road here opens once ${S.champs[k - 2]?.name || 'everybody below'} has been beaten.`
        : ready
          ? k === S.top
            ? D.words.wait
            : `${champ.name.split(' ')[0]} is waiting at the line.`
          : `Finish on the podium in ${D.need} event${D.need === 1 ? '' : 's'} around ${c.name}, and ${champ.name.split(' ')[0]} will want to race you.`;
    body.append(
      h(
        'div',
        { class: 'row', style: 'margin:1rem 0 .3rem;align-items:center' },
        k < S.top
          ? h(
              'div',
              { class: 'steps', role: 'img', 'aria-label': `${have} of ${D.need} podiums` },
              Array.from({ length: D.need }, (_, i) => h('i', { class: i < have || beat ? 'on' : '' })),
            )
          : null,
        h('p', { class: 'grow', style: 'font-weight:600' }, step),
      ),
    );
    if (s.done && k === S.top)
      body.append(
        h('h3', { style: 'margin:1rem 0 .3rem' }, 'Season'),
        seg(
          D.seasons.map((q) => ({ id: q.id, name: q.name, note: q.note })),
          s.season,
          (id) => {
            G.p.story.season = id;
            G.store.dirty = true;
            S.sync(false);
            redraw();
          },
          'Season',
          'two',
        ),
        h('p', { style: 'margin-top:.4rem' }, D.seasons.find((q) => q.id === s.season)?.note),
      );
    const L = S.events(k);
    if (L.length)
      body.append(
        h('h3', { style: 'margin:1.1rem 0 .1rem' }, 'Events here'),
        h(
          'div',
          { class: 'items' },
          L.map((ev) =>
            h(
              'button',
              {
                class: `item ${S.open(ev) ? '' : 'lock'}`,
                type: 'button',
                onclick: () => {
                  this.evSel = { ev, slot: null };
                  this.go('fair');
                },
              },
              this.mark(ev, 1.8),
              h('div', { class: 'grow' }, h('b', {}, ev.name), h('span', { class: 's' }, TYPES[ev.type].name)),
              ic(GRADES[ev.tier].icon, 1.1),
              h('div', { class: 'r', style: 'min-width:4.6rem' }, this.best(ev)),
            ),
          ),
        ),
      );
    right.append(
      body,
      h(
        'div',
        { class: 'row', style: 'margin-top:.8rem;flex-wrap:wrap' },
        ready
          ? btn(
              k === S.top
                ? 'Start the last race'
                : beat
                  ? `Race ${champ.name.split(' ')[0]} again`
                  : `Race ${champ.name.split(' ')[0]}`,
              () => {
                this.leave();
                G.startEvent(duel, null);
              },
              { cls: 'red', icon: k === S.top ? 'slice' : 'crown' },
            )
          : null,
        ready || next.chapter !== k
          ? null
          : btn(
              'Show the events',
              () => {
                const ev = L.find((q) => !G.p.results[q.id]?.podium) || L[0];
                this.evSel = { ev, slot: null };
                this.go('fair');
              },
              { icon: 'flag' },
            ),
        ready
          ? btn(
              'Set route',
              () => {
                const C = G.course(duel);
                this.leave();
                G.setRoute({ x: C.start.x, z: C.start.z, name: duel.name, event: duel });
              },
              { cls: 'cal', icon: 'pin' },
            )
          : null,
      ),
    );
    room.append(left, right);
  }
  // --- pages with their own files
  _garage(room) {
    this.garage.draw(room);
  }
  _market(room) {
    this.market.draw(room);
  }
  _wheel(room) {
    this.wheel.draw(room);
  }
  _convoy(room) {
    this.convoy.draw(room);
  }
  _settings(room) {
    this.sets.draw(room, 'plain');
  }
  /** Settings from the title screen. */
  settings() {
    const T = TABS.find((t) => t.id === 'settings');
    const el = h('div', { class: 'wall dark', style: 'grid-template-columns:1rem minmax(0,1fr)' }, this.scene(T));
    const room = h('div', { class: 'room' });
    let L = null;
    el.append(
      h('div', { class: 'purse' }, h('h1', {}, 'Settings')),
      room,
      h(
        'div',
        { class: 'street-foot' },
        h('span', {}, 'Changes are saved right away'),
        btn('Back', () => this.ui.close(L), { cls: 'small red' }),
      ),
    );
    L = this.ui.open(el, { back: () => this.ui.close(L), focus: false });
    this.sets.draw(room);
  }
  credits() {
    this.ui.dialog({
      title: 'Credits',
      color: 'var(--pine)',
      wide: true,
      body: creditsBody(this.g),
      actions: [{ label: 'Close' }],
    });
  }
  // --- map
  _map(room) {
    const G = this.g,
      p = G.store.p,
      S = G.story,
      me = G.me();
    const cv = h('canvas', { tabindex: '0', 'aria-label': 'Map of the region. Arrow keys move between signs.' });
    const wrap = h('div', { class: 'mapwrap' }, cv);
    const side = h('div', { class: 'col', style: 'flex:0 0 21rem' });
    const info = h('div', { class: 'grow scroll' });
    const F = [
      ['all', 'Everything'],
      ['events', 'Events'],
      ['places', 'Places'],
      ['towns', 'Towns'],
    ];
    const names = G.entry.region.towns.map((t) => ({ name: t.name, note: this.height(t.padY), x: t.x, z: t.z + t.rows[0] }));
    const top = G.entry.story.peak;
    if (top) {
      const n = G.entry.region.nodes[top.at];
      names.push({ name: top.name, note: this.height(n.y), x: n.x + top.off[0], z: n.z + top.off[1], big: 1 });
    }
    const map = new BigMap(cv, this.art, (m) => show(m));
    const marks = () => {
      const f = this.mapFilter,
        L = [],
        A = G.w.places;
      if (f === 'all' || f === 'events')
        for (const e of G.entry.events) {
          const c = G.course(e),
            open = S.open(e);
          L.push({
            kind: 'event',
            name: e.name,
            x: c.start.x,
            z: c.start.z,
            icon: !open ? 'lock' : e.finale ? 'slice' : e.against === 'lift' ? 'lift' : TYPES[e.type].icon,
            bg: open ? (e === S.next().ev ? '#f0b03a' : undefined) : '#cfc8b4',
            small: open ? 0 : 1,
            from: open ? 0 : 0.15, // locked events only show up when one looks closely
            ev: e,
            done: !!p.results[e.id]?.podium || (e.champ && p.story.beaten.includes(e.champ)),
          });
        }
      if (f === 'all' || f === 'towns')
        for (const t of G.entry.region.towns)
          L.push({ kind: 'town', name: t.name, note: this.height(t.padY), x: t.x, z: t.z, icon: 'home', small: 1 });
      if (f === 'all' || f === 'places') {
        for (const l of A.landmarks)
          if (p.found.landmarks.includes(l.id))
            L.push({ kind: 'landmark', name: l.name, note: l.note, x: l.x, z: l.z, icon: 'eye', bg: '#cfe2ea', travel: 1 });
        for (const s of A.stands)
          if (p.found.stands.includes(s.id))
            L.push({
              kind: 'stand',
              name: s.name,
              note: 'A bite to eat, and your car gets repaired for free.',
              x: s.x,
              z: s.z,
              icon: 'slice',
              bg: '#f4dfae',
              travel: 1,
            });
        for (const b of A.boards)
          if (p.found.boards.includes(b.id))
            L.push({
              kind: 'board',
              name: 'Barn quilt',
              note: 'Smashed, with love.',
              x: b.x,
              z: b.z,
              icon: 'board',
              small: 1,
              done: 1,
            });
        for (const q of A.gates)
          if (!q.open) {
            const c = S.champ(q.by);
            L.push({
              kind: 'gate',
              name: `${q.name} is closed`,
              note: `Beat ${c.name} in ${c.town} and the gate goes up.`,
              x: q.x,
              z: q.z,
              icon: 'lock',
              bg: '#e8b9a4',
            });
          }
        for (const q of A.finds)
          if (p.story.rumors.includes(q.id) && !p.found.cars.includes(q.id)) {
            const a = q.x * 0.37 + q.z * 0.61;
            L.push({
              kind: 'rumor',
              name: 'A rumor',
              note: q.rumor,
              x: q.x + Math.sin(a) * 150,
              z: q.z + Math.cos(a) * 150,
              icon: 'barn',
              ring: 260,
            });
          }
      }
      if (f === 'all') {
        const t = A.train?.cars[0].p;
        if (t)
          L.push({
            kind: 'train',
            name: G.entry.places.rail.name || 'The train',
            note: 'It keeps its own time and does not stop for cars.',
            x: t.x,
            z: t.z,
            icon: 'train',
            bg: '#e3d6b4',
          });
        for (const q of G.convoys.people())
          if (q.at && !q.hidden && q.same)
            L.push({
              kind: 'friend',
              name: q.name,
              note: 'From your convoy.',
              x: q.at.x,
              z: q.at.z,
              icon: 'car',
              bg: q.color,
              friend: q,
            });
      }
      const F2 = A.festival;
      L.push({
        kind: 'fair',
        name: F2.name,
        note: 'Garage, swap meet, Slice of Luck and most of the noise.',
        x: F2.x,
        z: F2.z,
        icon: 'fair',
        bg: '#dc7354',
        travel: 1,
        free: 1,
      });
      return L;
    };
    const show = (m) => {
      clear(info);
      if (!m) {
        info.append(
          h('p', {}, 'Choose a sign on the map, or click any spot to mark it.'),
          h(
            'dl',
            { class: 'kv', style: 'margin-top:1rem' },
            h('dt', {}, 'Landmarks found'),
            h('dd', { class: 'num' }, `${p.found.landmarks.length} of ${G.w.places.landmarks.length}`),
            h('dt', {}, 'Barn quilts smashed'),
            h('dd', { class: 'num' }, `${p.found.boards.length} of ${G.w.places.boards.length}`),
            h('dt', {}, 'Pizza stands'),
            h('dd', { class: 'num' }, `${p.found.stands.length} of ${G.w.places.stands.length}`),
            h('dt', {}, 'Forgotten cars'),
            h('dd', { class: 'num' }, `${p.found.cars.length} of ${G.w.places.finds.length}`),
            h('dt', {}, 'Snow line'),
            h('dd', { class: 'num' }, this.height(G.w.engine.sky.snowLine)),
          ),
          h(
            'div',
            { class: 'legend' },
            [
              ...Object.values(TYPES).map((t) => [t.icon, t.name]),
              ['slice', 'Pizza stand'],
              ['eye', 'Landmark'],
              ['barn', 'Rumor'],
              ['lock', 'Closed road'],
            ].map(([i, n]) => h('span', {}, ic(i, 1.5), n)),
          ),
        );
        return;
      }
      const d = Math.hypot(m.x - me.x, m.z - me.z);
      const cost = m.free ? 0 : G.travelCost(m);
      const shut = m.ev && !S.open(m.ev);
      info.append(
        h('h2', {}, m.name),
        h('p', { style: 'margin:.3rem 0 .6rem' }, m.note || m.ev?.note || ''),
        shut ? h('p', { style: 'font-weight:800;margin-bottom:.4rem' }, `${S.why(m.ev)}.`) : null,
        m.ev && !shut ? h('div', { style: 'margin-bottom:.4rem' }, this.grade(m.ev)) : null,
        h('p', { class: 'num' }, `${away(d, this.units)} away`),
        h(
          'div',
          { style: 'display:flex;flex-direction:column;gap:.7rem;margin-top:1rem;align-items:flex-start' },
          btn(
            'Set route',
            () => {
              this.leave();
              G.setRoute({ x: m.x, z: m.z, name: m.name, event: m.ev });
            },
            { icon: 'pin' },
          ),
          m.friend
            ? btn(
                'Go there',
                () => {
                  this.leave();
                  G.convoys.visit(m.friend);
                },
                { cls: 'cal', icon: 'car' },
              )
            : null,
          m.travel
            ? btn(
                cost ? `Travel there for ${fmt(cost)}` : 'Travel there',
                () => {
                  if (p.credits < cost)
                    return this.ui.toast('Not enough credits', `Traveling there costs ${fmt(cost)}.`, {
                      kind: 'bad',
                      icon: 'coin',
                    });
                  this.leave();
                  G.travel(m, cost);
                },
                { cls: 'cal', icon: 'car' },
              )
            : null,
          m.ev
            ? btn(
                'Event details',
                () => {
                  this.evSel = { ev: m.ev, slot: null };
                  this.go('fair');
                },
                { cls: 'cal' },
              )
            : null,
          G.route
            ? btn(
                'Clear route',
                () => {
                  G.setRoute(null);
                  draw();
                  show(null);
                },
                { cls: 'ghost' },
              )
            : null,
        ),
      );
    };
    const draw = () => map.draw({ me, names, route: G.route?.pts, snow: G.w.engine.sky.snowLine, units: this.units });
    side.append(
      h(
        'div',
        { class: 'sub' },
        F.map(([k, n]) =>
          h(
            'button',
            {
              type: 'button',
              'aria-selected': String(this.mapFilter === k),
              onclick: (e) => {
                this.mapFilter = k;
                for (const b of e.target.parentNode.children) b.setAttribute('aria-selected', String(b === e.target));
                map.marks = marks();
                map.draw();
              },
            },
            n,
          ),
        ),
      ),
      info,
      h(
        'div',
        { class: 'row', style: 'margin-top:.6rem' },
        btn('Zoom in', () => map.zoom(1.5), { cls: 'small cal' }),
        btn('Zoom out', () => map.zoom(1 / 1.5), { cls: 'small cal' }),
      ),
    );
    room.append(wrap, side);
    show(null);
    map.marks = marks();
    requestAnimationFrame(() => {
      map.size();
      map.x = me.x * 0.55;
      map.z = me.z * 0.55;
      map.s = Math.max(map.min * 1.25, 0.1);
      draw();
    });
    const rs = () => map.draw();
    window.addEventListener('resize', rs);
    this.stop = () => window.removeEventListener('resize', rs);
    this.sub = (e) => {
      if (document.activeElement !== cv) return false;
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
      if (d) {
        map.step(...d);
        return true;
      }
      if (e.code === 'Enter' && map.sel) {
        info.querySelector('button')?.focus();
        return true;
      }
      return false;
    };
  }
  // --- album
  _album(room) {
    const G = this.g,
      p = G.store.p,
      A = G.w.places,
      s = p.stats;
    const mi = this.units === 'mph';
    const left = h('div', { class: 'col scroll', style: 'flex:0 0 55%' });
    const right = h('div', { class: 'col scroll grow board' });
    const n = p.found.landmarks.length;
    left.append(
      h('h2', {}, 'Forgotten cars'),
      h(
        'p',
        { style: 'margin-bottom:.4rem' },
        'Somebody pulled a tarp over them and never came back. Good results make people talk.',
      ),
      h(
        'div',
        { class: 'items' },
        A.finds.map((f) => {
          const got = p.found.cars.includes(f.id),
            heard = p.story.rumors.includes(f.id),
            c = G.entry.cars.find((q) => q.id === f.car);
          return h(
            'div',
            { class: `item ${got || heard ? '' : 'lock'}` },
            ic(got ? 'car' : heard ? 'barn' : 'help', 2),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, got ? `${c.maker} ${c.name}` : heard ? 'A rumor' : 'Nobody is talking yet'),
              h(
                'span',
                { class: 's' },
                got ? f.story : heard ? f.rumor : `Finish on a podium around ${G.entry.story.chapters[f.chapter - 1].name}.`,
              ),
            ),
          );
        }),
      ),
      h('h2', { style: 'margin-top:1.4rem' }, 'Landmarks'),
      h(
        'p',
        { style: 'margin-bottom:.4rem' },
        n === A.landmarks.length
          ? 'You have seen them all.'
          : `${n} of ${A.landmarks.length} found. The rest are out there; look for things that should not be where they are.`,
      ),
      h(
        'div',
        { class: 'items' },
        A.landmarks.map((l) => {
          const f = p.found.landmarks.includes(l.id);
          return h(
            'div',
            { class: `item ${f ? '' : 'lock'}` },
            ic(f ? 'eye' : 'help', 2),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, f ? l.name : 'Not found yet'),
              h('span', { class: 's' }, f ? l.note : `Pays ${fmt(l.reward)} credits`),
            ),
          );
        }),
      ),
    );
    const kv = (a, b) => [h('dt', {}, a), h('dd', { class: 'num' }, b)];
    const dist = (s.dist / 1000) * (mi ? 0.6214 : 1);
    right.append(
      h('h2', {}, 'Numbers'),
      h(
        'dl',
        { class: 'kv', style: 'margin:.4rem 0 1.2rem' },
        kv('Champions beaten', `${p.story.beaten.length} of ${G.entry.people.champions.length}`),
        kv('Barn quilts smashed', `${p.found.boards.length} of ${A.boards.length}`),
        kv('Pizza stands visited', `${p.found.stands.length} of ${A.stands.length}`),
        kv('Distance driven', `${dist.toFixed(1)} ${mi ? 'mi' : 'km'}`),
        kv('Top speed', `${Math.round(s.top * (mi ? 2.237 : 3.6))} ${mi ? 'mph' : 'km/h'}`),
        kv('Drifted', mi ? `${fmt(s.drift * 1.094)} yd` : `${fmt(s.drift)} m`),
        kv('Longest jump', `${s.air.toFixed(1)} s`),
        kv('Close shaves', fmt(s.near)),
        kv('Things knocked over', fmt(s.smashed)),
        kv('Events finished', fmt(s.races)),
        kv('Wins', fmt(s.wins)),
        kv('Cars bought', fmt(s.bought)),
        kv('Cars sold', fmt(s.sold)),
        kv('Slices of luck', fmt(s.spins)),
        kv('Time behind the wheel', `${Math.floor(s.played / 3600)} h ${Math.floor(s.played / 60) % 60} min`),
      ),
      h('h2', {}, 'Cosmetics'),
      h('p', { style: 'margin-bottom:.4rem' }, 'Won with a Slice of Luck.'),
      h(
        'div',
        { class: 'items' },
        COSMETICS.map((c) => {
          const f = p.cosmetics.includes(c.id);
          const [k, v] = c.id.split(':');
          const use = f && ['horn', 'suit', 'smoke'].includes(k);
          const val = k === 'suit' ? '#c9a227' : v;
          const cur = p[k] === val;
          return h(
            'div',
            { class: `item ${f ? '' : 'lock'}` },
            ic(f ? 'check' : 'lock', 1.5),
            h('div', { class: 'grow' }, h('b', {}, c.name)),
            use
              ? btn(
                  cur ? 'Take off' : 'Use',
                  () => {
                    p[k] = cur ? { horn: 'normal', suit: '#b8402c', smoke: 'normal' }[k] : val;
                    G.store.dirty = true;
                    G.applyLook();
                    if (k === 'horn' && !cur) G.honk(v);
                    clear(room);
                    this._album(room);
                  },
                  { cls: 'small cal' },
                )
              : null,
          );
        }),
      ),
    );
    room.append(left, right);
  }
}
