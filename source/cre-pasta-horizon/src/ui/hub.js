// The awning and the pages under it: today's events, the recipe, garage, flea market, Flip of Luck, convoy, map, album and settings.
import { h, ic, btn, clear, add, seg } from './dom.js';
import { fmt, time, clock, ratingOf, levelOf, medalTimes, ordinal, DIFFICULTY } from '../game/economy.js';
import { week, dayKey, msToMidnight } from '../game/calendar.js';
import { heatOf } from '../vehicle/physics.js';
import { TYPES, GRADES, wintry } from '../game/courses.js';
import { BigMap, feet, altitude } from './map.js';
import { away } from './hud.js';
import { cloth, torn, portrait } from './scenery.js';
import { Garage } from './garage.js';
import { MarketView } from './marketview.js';
import { WheelView } from './wheelview.js';
import { SettingsView, creditsBody } from './settings.js';
import { ConvoyView } from './convoyview.js';
import { COSMETICS } from '../game/wheel.js';

const HC = { simmer: 'var(--h1)', sizzle: 'var(--h2)', boil: 'var(--h3)', sear: 'var(--h4)', flambe: 'var(--h5)' };
/** The sections, one stripe of the awning each. The noodle on the tablecloth ends up below the open one. */
export const TABS = [
  { id: 'fair', name: 'Today', icon: 'fair' },
  { id: 'recipe', name: 'Recipe', icon: 'recipe' },
  { id: 'garage', name: 'Garage', icon: 'garage' },
  { id: 'market', name: 'Flea market', icon: 'market' },
  { id: 'wheel', name: 'Flip of Luck', icon: 'wheel' },
  { id: 'convoy', name: 'Convoy', icon: 'convoy' },
  { id: 'map', name: 'Map', icon: 'map' },
  { id: 'album', name: 'Album', icon: 'star' },
  { id: 'settings', name: 'Settings', icon: 'settings' },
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
    this.land = 'all';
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
  open(tab = 'fair') {
    const G = this.g;
    this.tab = tab;
    if (!this.L) {
      this.back = h('div', { class: 'back' });
      this.nav = h('div', { class: 'awning', role: 'tablist', 'aria-label': 'Sections' });
      this.here = h('div', { class: 'here' });
      this.top = h('div', { class: 'purse' });
      this.room = h('div', { class: 'room' });
      this.foot = h('div', { class: 'foot-row' });
      this.el = h('div', { class: 'wall' }, this.back, this.nav, this.here, this.top, this.room, this.foot);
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
      at = TABS.findIndex((t) => t.id === this.tab);
    this.stop?.();
    this.stop = null;
    this.sub = null;
    this.tickFn = null;
    const back = this.ui.cloth((at + 0.5) / TABS.length);
    this.back.replaceWith(back);
    this.back = back;
    this.el.className = `wall ${this.tab === 'garage' ? 'open' : ''} ${this.tab === 'map' ? 'bare' : ''}`;
    const lv = levelOf(p.xp);
    const news = {
      recipe: G.story.steps().some((q) => q.ready),
      market: p.market?.listings.some((l) => l.me && l.bids),
      wheel: G.freeSpin(),
      convoy: !!G.convoys.calling(),
    };
    clear(this.nav).append(
      ...TABS.map((t, i) =>
        h(
          'button',
          {
            class: `flap ${i % 2 ? '' : i < at ? 'fr' : 'it'}`,
            type: 'button',
            role: 'tab',
            'aria-selected': String(i === at),
            onclick: () => this.go(t.id),
          },
          h(
            'span',
            { class: 'pic' },
            ic(t.icon, 1.75),
            news[t.id] ? h('span', { class: 'dot', title: 'Something is waiting here' }) : null,
          ),
          t.name,
        ),
      ),
    );
    const v = G.w?.player?.veh,
      side = v && G.border?.side(v.x, v.z);
    clear(this.here).append(
      h('span', {}, v ? `${side ? `${G.entry.story.sides[side].name}, ` : ''}${this.height(v.y)} above the sea` : G.entry.place),
    );
    clear(this.top).append(
      h(
        'div',
        { class: 'lv', title: `${fmt(lv.into)} of ${fmt(lv.need)} experience` },
        `Level ${lv.level}`,
        h('div', { class: 'bar' }, h('i', { style: `width:${lv.t * 100}%` })),
      ),
      h('div', { class: 'row num cash' }, ic('coin', 1.45), (this.cash = h('span', {}, fmt(p.credits)))),
    );
    this.room.setAttribute('aria-label', TABS[at].name);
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
    return ic(!G.story.open(ev) ? 'lock' : G.mark(ev), size);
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
  // --- today
  _fair(room) {
    const G = this.g,
      p = G.store.p,
      S = G.story,
      now = new Date(),
      days = week(G.entry, now, 7, (e) => S.open(e));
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
    for (const c of S.data.chapters) {
      if (this.land !== 'all' && c.side && c.side !== this.land) continue;
      const L = G.entry.events.filter((e) => e.chapter === c.id && (this.filter === 'all' || e.type === this.filter));
      if (!L.length) continue;
      list.append(
        h('h3', { style: 'margin:.9rem 0 .1rem' }, c.side ? `Around ${c.name}, ${S.data.sides[c.side].name}` : c.name),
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
            ? 'This week’s extra flip is yours already.'
            : `Win ${3 - wk} more featured ${3 - wk === 1 ? 'event' : 'events'} this week for an extra flip.`,
        ),
        h(
          'div',
          { class: 'row', style: 'justify-content:space-between;margin:1.3rem 0 .5rem' },
          h('h2', {}, 'Every event'),
          seg(
            [{ id: 'all', name: 'Both countries' }, ...Object.entries(S.data.sides).map(([id, q]) => ({ id, name: q.name }))],
            this.land,
            (id) => {
              this.land = id;
              redraw();
            },
            'Country',
          ),
        ),
        h(
          'div',
          { class: 'sub', style: 'margin:0' },
          F.map(([k, n]) =>
            h(
              'button',
              {
                type: 'button',
                'aria-selected': String(this.filter === k),
                style: 'font-size:1rem',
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
      ice =
        wintry(C, S.snow(), slot ? slot.weather : ev.weather) && !G.settings.drive.snowTires && G.rec().tune?.tireType !== 'snow';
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
              h('div', { class: 'face', style: 'width:5rem;height:6.1rem;border-width:.28rem' }, portrait(who.id)),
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
              { style: 'margin-top:.6rem;color:var(--bad);font-weight:600' },
              'This course is off-road. A car with long suspension will have an easier day.',
            )
          : null,
        ice
          ? h(
              'p',
              { style: 'margin-top:.6rem;color:var(--bad);font-weight:600' },
              'There is snow up there and your car is on summer tires.',
            )
          : null,
      ),
      h(
        'div',
        { class: 'row', style: 'margin-top:.8rem;flex-wrap:wrap' },
        lock
          ? h('p', { style: 'font-weight:600' }, `${S.why(ev)}.`)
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
    const snow = S.snow();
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
  // --- the recipe: two halves, three pages each
  _recipe(room) {
    const G = this.g,
      S = G.story,
      s = S.s,
      D = S.data,
      steps = S.steps(),
      due = (c) => steps.some((q) => q.chapter.id === c.id);
    if (!this.pageSel || !S.ch(this.pageSel)) this.pageSel = S.next(G.side).chapter.id;
    const redraw = () => {
      clear(room);
      this._recipe(room);
    };
    const pick = (c) => ({
      type: 'button',
      role: 'tab',
      'aria-selected': String(this.pageSel === c.id),
      onclick: () => {
        this.pageSel = c.id;
        redraw();
        room.querySelector('.recipe-at [aria-selected="true"]').focus();
      },
    });
    /** What stands on a page: the recipe once it is ours, otherwise who keeps it. */
    const leaf = (c) => {
      const k = S.cook(c.id),
        won = S.won(c.id),
        shut = !S.opened(c.id),
        have = Math.min(D.need, S.podiums(c.id));
      return h(
        'button',
        { class: `leaf ${shut ? 'shut' : ''}`, ...pick(c) },
        h('div', { class: 'face' }, portrait(k.id)),
        h(
          'div',
          { class: 'grow' },
          h('b', {}, c.page),
          won
            ? h('span', { class: 's' }, `${c.recipe.slice(0, s.done ? 1 : 3).join('. ')}.`)
            : [
                h('span', { class: 's' }, `${k.name}, ${c.name}`),
                h(
                  'span',
                  { class: 's', style: 'font-weight:600' },
                  shut
                    ? `After ${S.ch(c.after[0]).name}`
                    : S.ready(k.id)
                      ? `${k.name.split(' ')[0]} is waiting for you`
                      : `${have} of ${D.need} podiums`,
                ),
              ],
        ),
        won ? ic('check', 1.5) : due(c) && S.ready(k.id) ? ic('chef', 1.7) : null,
      );
    };
    const count = S.count(),
      total = S.pages().length,
      fin = D.chapters.find((c) => c.kind === 'final'),
      sweet = D.chapters.find((c) => c.kind === 'after'),
      last = s.done ? sweet : fin;
    const left = h('div', {
      class: 'col recipe-at',
      style: 'flex:0 0 60%',
      role: 'tablist',
      'aria-label': 'Pages of the recipe',
    });
    left.append(
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;align-items:baseline;margin-bottom:.5rem' },
        h('h2', {}, 'The Cre-Pasta recipe'),
        h('div', { class: 'num', style: 'font-weight:600' }, `${count} of ${total} pages`),
      ),
      h(
        'div',
        { class: s.done ? 'recipe whole' : 'recipe' },
        torn(count === total ? 0 : 1),
        Object.entries(D.sides).map(([side, q]) =>
          h('div', { class: `half ${side}` }, h('h3', {}, q.half), S.pages(side).map(leaf)),
        ),
      ),
      ...[...new Set([s.done ? fin : null, last])]
        .filter(Boolean)
        .map((c) =>
          h(
            'button',
            { class: `serve ${S.due(c.id) ? '' : 'shut'}`, ...pick(c) },
            ic(c.kind === 'final' ? 'table' : 'crepe', 2.6),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, c.name),
              h(
                'span',
                {},
                c.kind === 'final' && s.done
                  ? D.words.won
                  : S.due(c.id)
                    ? c.text
                    : c.kind === 'final'
                      ? D.words.wait
                      : `${D.words.dessert}.`,
              ),
            ),
            c.kind === 'final' && s.done ? ic('trophy', 1.7) : null,
          ),
        ),
    );
    room.append(left, this._page(S.ch(this.pageSel), redraw));
  }
  /** The right-hand side of the recipe: one page, its cook, and the events around the town. */
  _page(c, redraw) {
    const G = this.g,
      S = G.story,
      s = S.s,
      D = S.data,
      fin = c.kind === 'final',
      champ = c.kind ? (fin ? G.entry.people.boss : null) : S.cook(c.id),
      duel = G.entry.events.find((e) => (fin ? e.id === D.finale : champ && e.champ === champ.id)),
      first = fin ? 'them' : champ?.name.split(' ')[0],
      beat = S.won(c.id),
      ready = !!duel && S.open(duel),
      have = Math.min(D.need, c.kind ? 0 : S.podiums(c.id)),
      body = h('div', { class: 'scroll grow' });
    body.append(
      h('h2', {}, c.page || c.name),
      h('p', { style: 'margin:.1rem 0 .7rem' }, c.page ? `${c.name}. ${c.text}` : c.text),
    );
    if (champ)
      body.append(
        h(
          'div',
          { class: 'champ' },
          h('div', { class: 'face' }, portrait(champ.id)),
          h(
            'div',
            { class: 'grow' },
            h('h3', {}, champ.name),
            h('p', { style: 'margin:.1rem 0 .4rem' }, champ.about),
            h('p', { style: 'font-weight:600' }, fin ? (beat ? champ.won : champ.hello) : `“${beat ? champ.won : champ.hello}”`),
          ),
        ),
      );
    if (beat && c.recipe && !fin)
      body.append(
        h('h3', { style: 'margin:.9rem 0 .2rem' }, 'What it says'),
        h(
          'div',
          { class: 'items' },
          c.recipe.map((t) => h('div', { class: 'item', style: 'padding:.3rem .2rem' }, t)),
        ),
      );
    const step = !champ
      ? ''
      : beat
        ? fin
          ? D.words.won
          : ''
        : fin
          ? ready
            ? D.words.last
            : D.words.wait
          : !S.opened(c.id)
            ? `${first} has never heard of you. Bring the page from ${S.ch(c.after[0]).name} first.`
            : ready
              ? `${first} is waiting at the line.`
              : `Finish on the podium in ${D.need} event${D.need === 1 ? '' : 's'} around ${c.name}, and ${first} will want to race you.`;
    if (step)
      body.append(
        h(
          'div',
          { class: 'row', style: 'margin:.9rem 0 .3rem;align-items:center' },
          fin
            ? null
            : h(
                'div',
                { class: 'steps', role: 'img', 'aria-label': `${have} of ${D.need} podiums` },
                Array.from({ length: D.need }, (_, i) => h('i', { class: i < have ? 'on' : '' })),
              ),
          h('p', { class: 'grow', style: 'font-weight:600' }, step),
        ),
      );
    if (s.done && c.kind)
      body.append(
        h('h3', { style: 'margin:1rem 0 .3rem' }, 'Season'),
        seg(
          D.seasons.map((q) => ({ id: q.id, name: q.name, note: q.note })),
          D.seasons.some((q) => q.id === s.season) ? s.season : D.seasons[0].id,
          (id) => {
            G.p.story.season = id;
            G.store.dirty = true;
            S.sync(false);
            redraw();
          },
          'Season',
          'two',
        ),
        h('p', { style: 'margin-top:.4rem' }, (D.seasons.find((q) => q.id === s.season) || D.seasons[0]).note),
      );
    const L = S.events(c.id);
    if (L.length)
      body.append(
        h('h3', { style: 'margin:1rem 0 .1rem' }, c.kind ? 'On the menu' : `Events around ${c.name}`),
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
              ic(GRADES[ev.tier].icon, 1.3),
              h('div', { class: 'r', style: 'min-width:4.6rem' }, this.best(ev)),
            ),
          ),
        ),
      );
    return h(
      'div',
      { class: 'col grow board' },
      body,
      h(
        'div',
        { class: 'row', style: 'margin-top:.8rem;flex-wrap:wrap' },
        ready
          ? btn(
              fin ? 'Start the last race' : beat ? `Race ${first} again` : `Race ${first}`,
              () => {
                this.leave();
                G.startEvent(duel, null);
              },
              { cls: 'red', icon: fin ? 'table' : 'chef' },
            )
          : null,
        ready || c.kind || !S.opened(c.id)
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
    const el = h('div', { class: 'wall plain' }, this.ui.cloth(0.94));
    const room = h('div', { class: 'room' });
    let L = null;
    el.append(
      h('h1', {}, 'Settings'),
      room,
      h(
        'div',
        { class: 'foot-row' },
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
      color: 'var(--basil)',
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
    const map = new BigMap(cv, this.art, (m) => show(m));
    const marks = () => {
      const f = this.mapFilter,
        L = [],
        A = G.w.places;
      const now = S.steps().map((q) => q.ev);
      if (f === 'all' || f === 'events')
        for (const e of G.entry.events) {
          const c = G.course(e),
            open = S.open(e);
          L.push({
            kind: 'event',
            name: e.name,
            x: c.start.x,
            z: c.start.z,
            icon: open ? G.mark(e) : 'lock',
            bg: open ? (now.includes(e) ? '#f2cf3c' : undefined) : '#d3d8e2',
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
            L.push({ kind: 'landmark', name: l.name, note: l.note, x: l.x, z: l.z, icon: 'eye', bg: '#d6e9f3', travel: 1 });
        for (const s of A.stands)
          if (p.found.stands.includes(s.id))
            L.push({
              kind: 'stand',
              name: s.name,
              note: `${s.kind === 'crepe' ? 'A crepe' : 'A plate of pasta'} for you, a free repair for the car.`,
              x: s.x,
              z: s.z,
              icon: s.kind,
              travel: 1,
            });
        for (const b of A.boards)
          if (p.found.boards.includes(b.id))
            L.push({
              kind: 'board',
              name: 'Menu board',
              note: 'Nobody will ever know what the soup was.',
              x: b.x,
              z: b.z,
              icon: 'board',
              small: 1,
              done: 1,
            });
        for (const q of A.finds)
          if (p.story.rumors.includes(q.id) && !p.found.cars.includes(q.id)) {
            const a = q.x * 0.37 + q.z * 0.61;
            L.push({
              kind: 'rumor',
              name: 'A rumor',
              note: q.rumor,
              x: q.x + Math.sin(a) * 150,
              z: q.z + Math.cos(a) * 150,
              icon: 'shed',
              ring: 260,
            });
          }
      }
      if (f === 'all') {
        for (const m of A.machines)
          L.push({ kind: 'machine', name: m.name, note: m.def.note, x: m.p.x, z: m.p.z, icon: m.def.icon, small: 1 });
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
        note: 'Garage, flea market, Flip of Luck, and lunch for five hundred.',
        x: F2.x,
        z: F2.z,
        icon: 'fair',
        bg: '#f2cf3c',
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
            h('dt', {}, 'Menu boards smashed'),
            h('dd', { class: 'num' }, `${p.found.boards.length} of ${G.w.places.boards.length}`),
            h('dt', {}, 'Crepe stands'),
            h('dd', { class: 'num' }, G._stands('crepe')),
            h('dt', {}, 'Pasta shacks'),
            h('dd', { class: 'num' }, G._stands('pasta')),
            h('dt', {}, 'Hidden cars'),
            h('dd', { class: 'num' }, `${p.found.cars.length} of ${G.w.places.finds.length}`),
            h('dt', {}, 'Snow line'),
            h('dd', { class: 'num' }, this.height(G.w.engine.sky.snowLine)),
          ),
          h(
            'div',
            { class: 'legend' },
            [
              ...Object.values(TYPES).map((t) => [t.icon, t.name]),
              ['crepe', 'Crepe stand'],
              ['pasta', 'Pasta shack'],
              ['eye', 'Landmark'],
              ['shed', 'Rumor'],
              ['lock', 'Not open yet'],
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
        shut ? h('p', { style: 'font-weight:600;margin-bottom:.4rem' }, `${S.why(m.ev)}.`) : null,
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
      h('h2', {}, 'Hidden cars'),
      h(
        'p',
        { style: 'margin-bottom:.4rem' },
        'Somebody closed a door on them and forgot which door. Good results make people talk.',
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
            ic(got ? 'car' : heard ? 'shed' : 'help', 2),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, got ? `${c.maker} ${c.name}` : heard ? 'A rumor' : 'Nobody is talking yet'),
              h(
                'span',
                { class: 's' },
                got ? f.story : heard ? f.rumor : `Finish on a podium around ${G.story.ch(f.chapter).name}.`,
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
        kv('Pages of the recipe', `${G.story.count()} of ${G.story.pages().length}`),
        kv('Border crossings', fmt(s.border || 0)),
        kv('Menu boards smashed', `${p.found.boards.length} of ${A.boards.length}`),
        kv('Crepe stands visited', G._stands('crepe')),
        kv('Pasta shacks visited', G._stands('pasta')),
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
        kv('Crepes flipped', fmt(s.spins)),
        kv('Time behind the wheel', `${Math.floor(s.played / 3600)} h ${Math.floor(s.played / 60) % 60} min`),
      ),
      h('h2', {}, 'Cosmetics'),
      h('p', { style: 'margin-bottom:.4rem' }, 'Won with a Flip of Luck.'),
      h(
        'div',
        { class: 'items' },
        COSMETICS.map((c) => {
          const f = p.cosmetics.includes(c.id);
          const [k, v] = c.id.split(':');
          const use = f && ['horn', 'suit', 'smoke'].includes(k);
          const val = k === 'suit' ? '#d9a71e' : v;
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
                    p[k] = cur ? { horn: 'normal', suit: '#c8352b', smoke: 'normal' }[k] : val;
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
