// The street of shopfronts: festival, garage, market, prize wheel, map, album and settings.
import { h, ic, btn, clear, add } from './dom.js';
import { fmt, time, ratingOf, levelOf, medalTimes, TIER_LEVEL, DIFFICULTY } from '../game/economy.js';
import { week, dayKey, msToMidnight } from '../game/calendar.js';
import { heatOf } from '../vehicle/physics.js';
import { TYPES } from '../game/courses.js';
import { BigMap } from './map.js';
import { Garage } from './garage.js';
import { MarketView } from './marketview.js';
import { WheelView } from './wheelview.js';
import { SettingsView, creditsBody } from './settings.js';
import { ConvoyView } from './convoyview.js';
import { COSMETICS } from '../game/wheel.js';

const HC = { suave: 'var(--h1)', medio: 'var(--h2)', picoso: 'var(--h3)', bravo: 'var(--h4)', infierno: 'var(--h5)' };
export const TABS = [
  { id: 'festival', name: 'Festival', icon: 'festival', wall: '#f5b82e', base: '#b8351f' },
  { id: 'garage', name: 'Garage', icon: 'garage', wall: '#12776f', base: '#b8351f' },
  { id: 'market', name: 'Tianguis', icon: 'market', wall: '#bf2560', base: '#7d123b' },
  { id: 'wheel', name: 'Rueda', icon: 'wheel', wall: '#5b3472', base: '#38204a' },
  { id: 'convoy', name: 'Convoy', icon: 'convoy', wall: '#b5460f', base: '#6f2807' },
  { id: 'map', name: 'Map', icon: 'map', wall: '#44701f', base: '#294712' },
  { id: 'album', name: 'Album', icon: 'star', wall: '#1f4fa3', base: '#12336d' },
  { id: 'settings', name: 'Settings', icon: 'settings', wall: '#3b2620', base: '#22140f' },
];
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
  open(tab = 'festival') {
    const G = this.g;
    this.tab = tab;
    if (!this.L) {
      this.back = h('div', { class: 'back' });
      this.nav = h('div', { class: 'street', role: 'tablist', 'aria-label': 'Sections' });
      this.room = h('div', { class: 'room' });
      this.foot = h('div', { class: 'street-foot' });
      this.el = h('div', { class: 'wall' }, this.back, this.nav, this.room, this.foot);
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
  draw() {
    const G = this.g,
      p = G.store.p,
      T = TABS.find((t) => t.id === this.tab);
    this.stop?.();
    this.stop = null;
    this.sub = null;
    this.tickFn = null;
    this.el.style.setProperty('--wall', T.wall);
    this.el.style.setProperty('--base', T.base);
    this.el.className = `wall ${this.tab === 'festival' ? 'fest' : ''} ${this.tab === 'garage' ? 'open' : ''}`;
    const lv = levelOf(p.xp);
    const news = { market: p.market?.listings.some((l) => l.me && l.bids), wheel: G.freeSpin(), convoy: !!G.convoys.calling() };
    clear(this.nav).append(
      ...TABS.map((t) =>
        h(
          'button',
          {
            class: 'shop',
            type: 'button',
            role: 'tab',
            'aria-selected': String(t.id === this.tab),
            style: { '--c': t.wall, color: t.id === 'festival' ? 'var(--ink)' : null },
            onclick: () => this.go(t.id),
          },
          ic(t.icon, 1.35),
          t.name,
          news[t.id] ? h('span', { class: 'dot', title: 'Something is waiting here' }) : null,
        ),
      ),
      h(
        'div',
        { class: 'purse' },
        h(
          'div',
          { class: 'lv' },
          `Festival level ${lv.level}`,
          h(
            'div',
            { class: 'bar', title: `${fmt(lv.into)} of ${fmt(lv.need)} Sabor` },
            h('i', { style: `width:${lv.t * 100}%` }),
          ),
        ),
        h('div', { class: 'row num' }, ic('coin', 1.7), (this.cash = h('span', {}, fmt(p.credits)))),
      ),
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
              'Leave the festival?',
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
        btn('Drive', () => this.leave(), { cls: 'small', icon: 'play' }),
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
  // --- festival
  _festival(room) {
    const G = this.g,
      p = G.store.p,
      now = new Date(),
      days = week(G.entry, now);
    if (this.key0 !== dayKey(now)) {
      this.key0 = dayKey(now);
      this.day = 0;
    }
    const D = days[this.day];
    const lv = levelOf(p.xp).level;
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
      this._festival(room);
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
          h('b', {}, i ? d.date.toLocaleDateString('en-US', { weekday: 'long' }) : 'Today'),
          h('span', { class: 'd num' }, d.date.getDate()),
          h(
            'span',
            { class: 'pips' },
            d.slots.map((s) => h('i', { class: p.claims[s.id] ? 'done' : '' })),
          ),
        ),
      ),
    );
    const items = h('div', { class: 'items' });
    const row = (ev, slot, day) => {
      const res = p.results[ev.id],
        lock = lv < TIER_LEVEL[ev.tier];
      const on = this.evSel.ev === ev && !!this.evSel.slot === !!slot;
      const s = `${TYPES[ev.type].name}${slot ? `, ${slot.slot.toLowerCase()}, ${G.entry.palette.weather[slot.weather].name.toLowerCase()}` : ''}${lock ? `, opens at level ${TIER_LEVEL[ev.tier]}` : ''}`;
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
        ic(lock ? 'lock' : TYPES[ev.type].icon, 2.1),
        h('div', { class: 'grow' }, h('b', {}, ev.name), h('span', { class: 's' }, s)),
        h(
          'div',
          { class: 'r' },
          slot
            ? p.claims[slot.id]
              ? h('span', { class: 'row', style: 'gap:.3rem' }, ic('check', 1.2), 'Bonus collected')
              : h('span', { class: 'badge red' }, `×${slot.bonus} pay`)
            : res
              ? h(
                  'span',
                  { class: 'row', style: 'gap:.35rem' },
                  res.place === 1 || res.medal === 3 ? ic('trophy', 1.3) : null,
                  h('span', { class: 'num' }, res.best ? time(res.best) : ''),
                )
              : null,
        ),
      );
    };
    items.append(...slots.map((s) => row(s.event, s, this.day)));
    const F = [['all', 'All'], ...Object.entries(TYPES).map(([k, t]) => [k, t.name])];
    const list = h(
      'div',
      { class: 'items' },
      G.entry.events.filter((e) => this.filter === 'all' || e.type === this.filter).map((e) => row(e, null)),
    );
    const wk = p.streak.week === G.weekId() ? p.streak.n : 0;
    add(left, [
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;align-items:baseline' },
        h('h2', {}, G.entry.festival),
        h('div', { style: 'font-weight:600' }, tl),
      ),
      h('div', { style: 'margin:.5rem 0 .7rem' }, W),
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;align-items:baseline;margin-bottom:.1rem' },
        h('h3', {}, D.theme.name),
        h(
          'span',
          {},
          wk >= 3
            ? 'Weekly free spin collected'
            : `Win ${3 - wk} more featured ${3 - wk === 1 ? 'event' : 'events'} this week for a free spin`,
        ),
      ),
      h('p', { style: 'margin-bottom:.2rem' }, D.theme.note),
      h(
        'div',
        { class: 'scroll', 'data-keep': 'fest' },
        items,
        h(
          'div',
          { class: 'row', style: 'margin:.9rem 0 .2rem;justify-content:space-between' },
          h('h3', {}, 'Every event'),
          h(
            'div',
            { class: 'sub', style: 'margin:0' },
            F.map(([k, n]) =>
              h(
                'button',
                {
                  type: 'button',
                  'aria-selected': String(this.filter === k),
                  style: 'font-size:.98rem;padding:.12rem .5rem .18rem',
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
      C = G.course(ev),
      res = p.results[ev.id],
      lock = levelOf(p.xp).level < TIER_LEVEL[ev.tier];
    const cv = h('canvas', { class: 'course', role: 'img', 'aria-label': `Map of ${ev.name}` });
    const wx = slot ? slot.weather : ev.weather || 'clear',
      hr = slot ? slot.hour : ev.hour;
    const hh = `${Math.floor(hr)}:${String(Math.round((hr % 1) * 60)).padStart(2, '0')}`;
    const km = (C.closed ? C.len * C.laps : C.total) / 1000;
    const off = C.off && G.car().phys.offroad < 0.5;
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
      h('dt', {}, C.closed ? 'Distance' : 'Length'),
      h(
        'dd',
        { class: 'num' },
        C.closed ? `${C.laps} ${C.laps === 1 ? 'lap' : 'laps'}, ${km.toFixed(1)} km` : `${km.toFixed(1)} km`,
      ),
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
            h(
              'dd',
              { class: 'num' },
              `${res.best ? time(res.best) : '–'}${res.place ? `, ${res.place}${['th', 'st', 'nd', 'rd'][res.place] || 'th'}` : ''}`,
            ),
          ]
        : null,
    );
    add(box, [
      h(
        'div',
        { class: 'scroll grow' },
        cv,
        h(
          'div',
          { class: 'row', style: 'justify-content:space-between;margin:.7rem 0 .15rem;align-items:baseline' },
          h('h2', {}, ev.name),
          h('span', { style: 'font-weight:600' }, TYPES[ev.type].name),
        ),
        h('p', { style: 'margin-bottom:.6rem' }, ev.note),
        facts,
        ev.type === 'clock'
          ? h(
              'div',
              { class: 'medals', style: 'margin-top:.6rem' },
              ['Gold', 'Silver', 'Bronze'].map((m, i) => h('span', { class: 'num' }, `${m} ${time(medalTimes(ev)[i], 0)}`)),
            )
          : null,
        off
          ? h(
              'p',
              { style: 'margin-top:.6rem;color:var(--bad);font-weight:700' },
              'This course is off-road. A car with long suspension will have an easier day.',
            )
          : null,
      ),
      h(
        'div',
        { class: 'row', style: 'margin-top:.8rem;flex-wrap:wrap' },
        lock
          ? h('p', { style: 'font-weight:700' }, `Opens at festival level ${TIER_LEVEL[ev.tier]}.`)
          : !today && slot
            ? h('p', { style: 'font-weight:600' }, 'The bonus starts on that day. You can practice now.')
            : null,
        lock ? null : btn('Start event', go, { cls: 'red', icon: 'flag', 'data-first': '1' }),
        !lock && TYPES[ev.type].grid && G.convoys.on && G.convoys.c.mates().length
          ? btn(
              'Call the convoy',
              () => {
                const S = G.settings.net;
                G.convoys.call(ev, { fill: S.fill, bump: S.bumpRace });
                close?.();
              },
              { cls: 'red', icon: 'convoy' },
            )
          : null,
        close
          ? btn('Not now', close, { cls: 'cal' })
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
    requestAnimationFrame(() => cv.isConnected && this.art.course(cv, C));
  }
  /** Sheet shown at a start line in the world. */
  eventDialog(ev, slot) {
    const el = h('div', { class: 'veil', style: 'place-items:center start;padding-left:3rem;background:none' });
    const box = h('div', {
      class: 'board',
      style:
        'width:min(30rem,90vw);max-height:88vh;display:flex;flex-direction:column;box-shadow:.6rem .6rem 0 rgba(27,17,19,.7)',
    });
    el.append(box);
    let L = null;
    const close = () => {
      this.ui.close(L);
      this.g.resume();
    };
    this.eventSheet(box, ev, slot, true, () => {
      this.ui.close(L);
      this.g.resume();
    });
    L = this.ui.open(el, { back: close });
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
    const el = h('div', { class: 'wall', style: { '--wall': '#3b2620', '--base': '#22140f' } }, h('div', { class: 'back' }));
    const room = h('div', { class: 'room', style: 'padding-top:1.8rem' });
    let L = null;
    const foot = h(
      'div',
      { class: 'street-foot' },
      h('span', {}, 'Changes are saved right away'),
      btn('Back', () => this.ui.close(L), { cls: 'small' }),
    );
    el.append(room, foot);
    L = this.ui.open(el, { back: () => this.ui.close(L), focus: false });
    this.sets.draw(room);
  }
  credits() {
    this.ui.dialog({
      title: 'Credits',
      color: 'var(--cobalto)',
      wide: true,
      body: creditsBody(this.g),
      actions: [{ label: 'Close' }],
    });
  }
  // --- map
  _map(room) {
    const G = this.g,
      p = G.store.p,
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
    const names = G.entry.region.towns.map((t) => ({ name: t.name, x: t.x, z: t.z - 260 }));
    names.push({ name: G.entry.place, x: 0, z: -3650, big: 1 });
    const map = new BigMap(cv, this.art, (m) => show(m));
    const marks = () => {
      const f = this.mapFilter,
        L = [];
      const A = G.w.places;
      if (f !== 'places') {
        if (f !== 'towns')
          for (const e of G.entry.events) {
            const c = G.course(e);
            L.push({
              kind: 'event',
              name: e.name,
              x: c.start.x,
              z: c.start.z,
              icon: TYPES[e.type].icon,
              ev: e,
              done: !!p.results[e.id],
            });
          }
      }
      if (f === 'all' || f === 'towns')
        for (const t of G.entry.region.towns) L.push({ kind: 'town', name: t.name, x: t.x, z: t.z, icon: 'home', small: 1 });
      if (f === 'all' || f === 'places') {
        for (const l of A.landmarks)
          if (p.found.landmarks.includes(l.id))
            L.push({ kind: 'landmark', name: l.name, note: l.note, x: l.x, z: l.z, icon: 'eye', bg: '#bcd6f2', travel: 1 });
        for (const s of A.stands)
          if (p.found.stands.includes(s.id))
            L.push({
              kind: 'stand',
              name: `Tortas ${s.name}`,
              note: 'Repairs your car for free.',
              x: s.x,
              z: s.z,
              icon: 'torta',
              bg: '#f2d9a6',
              travel: 1,
            });
        for (const b of A.boards)
          if (p.found.boards.includes(b.id))
            L.push({ kind: 'board', name: 'Smashed board', x: b.x, z: b.z, icon: 'board', small: 1, done: 1 });
      }
      if (f === 'all')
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
      const F2 = A.festival;
      L.push({
        kind: 'festival',
        name: F2.name,
        note: 'Garage, market, prize wheel and most of the noise.',
        x: F2.x,
        z: F2.z,
        icon: 'festival',
        bg: '#d23b26',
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
            h('dt', {}, 'Boards smashed'),
            h('dd', { class: 'num' }, `${p.found.boards.length} of ${G.w.places.boards.length}`),
            h('dt', {}, 'Torta stands'),
            h('dd', { class: 'num' }, `${p.found.stands.length} of ${G.w.places.stands.length}`),
          ),
          h(
            'div',
            { class: 'legend' },
            [
              ...Object.values(TYPES).map((t) => [t.icon, t.name]),
              ['torta', 'Torta stand'],
              ['eye', 'Landmark'],
              ['home', 'Town'],
            ].map(([i, n]) => h('span', {}, ic(i, 1.5), n)),
          ),
        );
        return;
      }
      const d = Math.hypot(m.x - me.x, m.z - me.z);
      const cost = m.free ? 0 : G.travelCost(m);
      info.append(
        h('h2', {}, m.name),
        h('p', { style: 'margin:.3rem 0 .6rem' }, m.note || m.ev?.note || ''),
        h('p', { class: 'num' }, `${(d / 1000).toFixed(1)} km away`),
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
                  this.go('festival');
                },
                { cls: 'cal' },
              )
            : null,
          G.route
            ? btn(
                'Clear route',
                () => {
                  G.setRoute(null);
                  map.draw({ me, names, route: null });
                  show(null);
                },
                { cls: 'ghost' },
              )
            : null,
        ),
      );
    };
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
        { class: 'row' },
        btn('Zoom in', () => map.zoom(1.5), { cls: 'small cal' }),
        btn('Zoom out', () => map.zoom(1 / 1.5), { cls: 'small cal' }),
      ),
    );
    room.append(wrap, side);
    show(null);
    map.marks = marks();
    requestAnimationFrame(() => {
      map.size();
      map.x = me.x;
      map.z = me.z;
      map.s = Math.max(map.min * 1.7, 0.16);
      map.draw({ me, names, route: G.route?.pts });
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
    const mi = G.settings.view.units === 'mph';
    const left = h('div', { class: 'col scroll', style: 'flex:1.25' });
    const right = h('div', { class: 'col scroll', style: 'flex:1' });
    const n = p.found.landmarks.length;
    left.append(
      h('h2', {}, 'Landmarks'),
      h(
        'p',
        { style: 'margin-bottom:.5rem' },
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
      h('h2', {}, 'Your season'),
      h(
        'dl',
        { class: 'kv', style: 'margin:.4rem 0 1.2rem' },
        kv('Boards smashed', `${p.found.boards.length} of ${A.boards.length}`),
        kv('Torta stands visited', `${p.found.stands.length} of ${A.stands.length}`),
        kv('Distance driven', `${dist.toFixed(1)} ${mi ? 'mi' : 'km'}`),
        kv('Top speed', `${Math.round(s.top * (mi ? 2.237 : 3.6))} ${mi ? 'mph' : 'km/h'}`),
        kv('Drifted', `${fmt(s.drift)} m`),
        kv('Longest jump', `${s.air.toFixed(1)} s`),
        kv('Close shaves', fmt(s.near)),
        kv('Things knocked over', fmt(s.smashed)),
        kv('Events finished', fmt(s.races)),
        kv('Wins', fmt(s.wins)),
        kv('Cars bought', fmt(s.bought)),
        kv('Cars sold', fmt(s.sold)),
        kv('Wheel spins', fmt(s.spins)),
        kv('Time behind the wheel', `${Math.floor(s.played / 3600)} h ${Math.floor(s.played / 60) % 60} min`),
      ),
      h('h2', {}, 'Cosmetics'),
      h('p', { style: 'margin-bottom:.4rem' }, 'Won on the Rueda Sabrosa.'),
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
                    p[k] = cur ? { horn: 'normal', suit: '#d8412f', smoke: 'normal' }[k] : val;
                    G.store.dirty = true;
                    G.applyLook();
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
