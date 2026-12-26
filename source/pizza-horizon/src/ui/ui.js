// The interface shell: title screen, dialogs, toasts, subtitles and menu navigation for keyboard and gamepad.
import { h, ic, btn, clear, add, field, range, seg } from './dom.js';
import { logo } from './logo.js';
import { Hud } from './hud.js';
import { Hub, TABS } from './hub.js';
import { ridges, ribbon, portrait, contours } from './scenery.js';
import { fmt, time, ordinal, DIFFICULTY } from '../game/economy.js';
import { specPlate } from './specs.js';
import { callFacts } from './convoyview.js';
import { cleanName } from '../net/codec.js';
import { factoryLivery } from '../game/liveries.js';
import { clamp } from '../core/math.js';

const FOCUS = 'button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]';
export class UI {
  constructor(game) {
    this.g = game;
    this.root = document.getElementById('ui');
    this.layers = [];
    this.toasts = h('div', { class: 'toasts', role: 'status' });
    this.subs = h('div', { class: 'subs hide', role: 'status' });
    this.root.append(this.toasts, this.subs);
    this.screen = null;
    this.ld = null;
  }
  build(art) {
    this.hud = new Hud(this.root, art);
    this.hub = new Hub(this, art);
    this.root.append(this.toasts, this.subs);
  }
  // --- loading
  loading(p, msg) {
    if (!this.ld) {
      this.lb = h('i', { style: 'width:0' });
      this.lt = h('div', { class: 'num' }, '');
      this.ld = h(
        'div',
        { class: 'load' },
        this._sky('settings', 9),
        h('div', { class: 'in' }, logo(this.g.entry.number), h('div', { class: 'bar' }, this.lb), this.lt),
      );
      this.root.append(this.ld);
    }
    this.lb.style.width = Math.round(p * 100) + '%';
    this.lt.textContent = msg;
  }
  loaded() {
    this.ld?.remove();
    this.ld = null;
  }
  /** Mountains in the colors of one of the menu sections. */
  _sky(id, seed) {
    const T = TABS.find((t) => t.id === id),
      el = h('div', { class: 'back' }, ridges(seed));
    el.style.setProperty('--sky', T.sky[0]);
    el.style.setProperty('--glow', T.sky[1]);
    T.r.forEach((c, i) => el.style.setProperty(`--r${i + 1}`, c));
    return el;
  }
  /** Plain curtain for short trips around the map. */
  async curtain(text, fn) {
    const c = h('div', { class: 'load fade' }, h('div', { style: 'font-weight:800;font-size:2.2rem' }, text));
    this.root.append(c);
    await new Promise((r) => setTimeout(r, 30));
    try {
      await fn();
    } finally {
      c.remove();
    }
  }
  fatal(title, text) {
    this.dead = true;
    clear(this.root).append(
      h(
        'div',
        { class: 'load', role: 'alert' },
        this._sky('settings', 9),
        h(
          'div',
          { class: 'in' },
          h('div', { style: 'font-weight:800;font-size:2.2rem;line-height:1.1;margin-bottom:.8rem' }, title),
          h('p', { style: 'font-size:1.2rem' }, text),
          h(
            'p',
            { style: 'margin-top:1.2rem' },
            btn('Try again', () => location.reload(), { cls: 'red' }),
          ),
        ),
      ),
    );
  }
  // --- layers and focus
  open(el, { back, focus = true } = {}) {
    const L = { el, back, prev: document.activeElement };
    this.layers.push(L);
    this.root.insertBefore(el, this.toasts);
    this.g.input.menu = (e) => this.nav(e);
    if (focus)
      requestAnimationFrame(() => {
        if (el.isConnected && !el.contains(document.activeElement))
          (el.querySelector('[data-first]') || el.querySelector(FOCUS))?.focus({ preventScroll: true });
      });
    return L;
  }
  close(L = this.layers.at(-1)) {
    if (!L) return;
    this.layers = this.layers.filter((q) => q !== L);
    L.el.remove();
    const top = this.layers.at(-1);
    if (top) {
      if (L.prev?.isConnected) L.prev.focus?.({ preventScroll: true });
    } else {
      this.g.input.menu = null;
      document.activeElement?.blur?.();
      this.g.input.flush();
    }
  }
  closeAll() {
    while (this.layers.length) this.close();
  }
  /** Arrow keys and the gamepad move focus to the nearest control in that direction. */
  nav(e) {
    const top = this.layers.at(-1);
    if (!top) return false;
    const a = document.activeElement,
      code = e.code;
    const inField = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    if (top.key && top.key(e)) return true;
    if (code === 'Escape' || (code === 'Backspace' && !inField)) {
      this.g.audio.play('back', { ui: 1 });
      if (top.back) top.back();
      return true;
    }
    if (code === 'Enter' || code === 'Space') {
      if (e.pad && a && a !== document.body) {
        a.click();
        return true;
      }
      return false;
    }
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code];
    if (!d) return false;
    if (inField && a.type === 'range' && d[0]) {
      if (e.pad) {
        a.value = +a.value + d[0] * (+a.step || 1) * ((a.max - a.min) / (+a.step || 1) > 60 ? 3 : 1);
        a.dispatchEvent(new Event('input', { bubbles: true }));
      } else return false;
      return true;
    }
    if (inField && a.type !== 'range' && a.type !== 'color' && d[0]) return false;
    const list = [...top.el.querySelectorAll(FOCUS)].filter((q) => q.offsetParent !== null && q !== a);
    if (!a || a === document.body || !top.el.contains(a)) {
      list[0]?.focus();
      return true;
    }
    const r = a.getBoundingClientRect();
    const c = [r.left + r.width / 2, r.top + r.height / 2];
    let best = null,
      bs = 1e9;
    for (const q of list) {
      const b = q.getBoundingClientRect();
      const dx = d[0] > 0 ? b.left - r.right : d[0] < 0 ? r.left - b.right : 0,
        dy = d[1] > 0 ? b.top - r.bottom : d[1] < 0 ? r.top - b.bottom : 0;
      const along = d[0] ? dx : dy;
      if (along < -6) continue;
      const off = d[0]
        ? Math.max(0, b.top - r.bottom, r.top - b.bottom) + Math.abs(b.top + b.height / 2 - c[1]) * 0.25
        : Math.max(0, b.left - r.right, r.left - b.right) + Math.abs(b.left + b.width / 2 - c[0]) * 0.12;
      const s = Math.max(0, along) + off * 2.2;
      if (s < bs) {
        bs = s;
        best = q;
      }
    }
    if (best) {
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      this.g.audio.play('hover', { ui: 1 });
    }
    return true;
  }
  // --- messages
  /** kind: info | good | bad | money */
  toast(title, text, { icon = 'fair', kind = 'info', sec = 4.2 } = {}) {
    const c = {
      info: ['#6d4529', '#ffeec6'],
      good: ['#2f5a4f', '#fff8e8'],
      bad: ['#a83220', '#fff'],
      money: ['#e3a53a', '#2b1a10'],
    }[kind];
    const t = h(
      'div',
      { class: 'toast', style: { '--tc': c[0], '--tt': c[1] } },
      ic(icon, 2),
      h('div', {}, h('b', {}, title), text || null),
    );
    while (this.toasts.children.length > 2) this.toasts.firstChild.remove();
    this.toasts.append(t);
    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), 320);
    }, sec * 1000);
  }
  subtitle(who, text) {
    if (!this.g.settings.access.subtitles) return;
    clear(this.subs).append(h('b', {}, who), text);
    this.subs.classList.remove('hide');
    clearTimeout(this.st);
    this.st = setTimeout(() => this.subs.classList.add('hide'), 2200 + text.length * 52);
  }
  dialog({ title, color, wide, body, actions = [], onBack, first }) {
    const el = h('div', { class: 'veil' });
    const box = h(
      'div',
      {
        class: `dialog ${wide ? 'wide' : ''}`,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': title,
        style: color ? { '--dc': color } : null,
      },
      h('header', {}, title),
      add(h('div', {}), [body]),
      actions.length
        ? h(
            'footer',
            {},
            actions.map((a, i) =>
              btn(
                a.label,
                () => {
                  if (a.keep) return a.run?.();
                  this.close(L);
                  a.run?.();
                },
                { cls: a.cls || (i ? 'cal' : ''), icon: a.icon, ...((first ?? 0) === i ? { 'data-first': '1' } : {}) },
              ),
            ),
          )
        : null,
    );
    el.append(box);
    const L = this.open(el, {
      back: () => {
        this.close(L);
        onBack?.();
      },
    });
    return L;
  }
  confirm(title, text, yes, run, no = 'Cancel') {
    return this.dialog({ title, body: h('p', {}, text), actions: [{ label: yes, run, cls: 'red' }, { label: no }], first: 1 });
  }
  // --- the convoy
  /** Somebody calls a race while a menu is open. Returns a function that takes the question away again. */
  raceCall(m, call) {
    const G = this.g,
      V = G.convoys;
    const L = this.dialog({
      title: `${m.name} calls a race`,
      color: 'var(--pine)',
      body: callFacts(G, call),
      onBack: () => V.answer(m, false),
      actions: [
        {
          label: 'Join the race',
          cls: 'red',
          icon: 'flag',
          run: () => {
            if (G.state === 'results') {
              this.closeAll();
              G.leaveRace();
            }
            V.answer(m, true);
          },
        },
        { label: 'Not this time', run: () => V.answer(m, false) },
      ],
    });
    return () => this.close(L);
  }
  /** Somebody opened the game through the link of a convoy. */
  invite(code, join) {
    const G = this.g,
      name = h('input', {
        class: 'text',
        maxlength: '18',
        value: G.p.name,
        placeholder: G.convoys.name(),
        'aria-label': 'Your name',
      }),
      say = h('p', { role: 'alert', style: 'margin-top:.8rem;font-weight:700' });
    const stop = this.g.state === 'free';
    if (stop) this.g.state = 'dialog';
    const done = () => {
      this.close(L);
      if (stop) this.g.resume();
    };
    const L = this.dialog({
      title: `Join the convoy ${code}?`,
      color: 'var(--pine)',
      body: [
        h('p', { style: 'margin-bottom:.9rem' }, 'You will share the roads, the weather and the time of day with the others.'),
        field('Your name', name, 'The others see it over your car'),
        say,
      ],
      onBack: () => stop && this.g.resume(),
      actions: [
        {
          label: 'Join',
          icon: 'convoy',
          keep: true,
          run: async () => {
            G.p.name = name.value.trim() ? cleanName(name.value) : 'Driver';
            say.textContent = 'Looking for the others';
            if (await join()) return done();
            const p = G.convoys.problem;
            say.textContent =
              p === 'full'
                ? 'That convoy is full.'
                : p === 'absent'
                  ? 'Convoys here are for the people the owner of this page has invited, signed in to Claude.'
                  : 'No connection. The Convoy page in the menu tells you what to do.';
          },
        },
        { label: 'Not now', run: () => stop && this.g.resume() },
      ],
    });
    L.invite = true;
    return L;
  }
  // --- title
  title() {
    const G = this.g,
      has = !!G.store.p?.cars.length;
    const item = (t, run, s) =>
      h(
        'button',
        {
          type: 'button',
          class: s ? 's' : '',
          onclick: () => {
            G.audio.start();
            G.audio.play('click', { ui: 1 });
            run();
          },
        },
        t,
      );
    const el = h(
      'div',
      { class: 'title' },
      h(
        'div',
        { class: 'paint' },
        logo(G.entry.number),
        h(
          'nav',
          { class: 'menu-list', 'aria-label': 'Main menu' },
          has ? item('Continue', () => G.continue()) : null,
          item(has ? 'New game' : 'Start driving', () =>
            has
              ? this.confirm(
                  'Start over?',
                  'This erases your cars, credits and discoveries on this computer. Export the save file first if you might want them back.',
                  'Erase and start over',
                  () => G.newGame(),
                )
              : G.newGame(),
          ),
          item('Settings', () => this.hub.settings()),
          item('Import a save file', () => this.importSave(), 1),
          item('Credits', () => this.hub.credits(), 1),
        ),
      ),
      h('div', { class: 'foot' }, G.entry.tagline),
    );
    if (!G.store.ok)
      this.toast('This browser is not keeping saves', 'You can still play. Export your save file before you close the page.', {
        icon: 'help',
        kind: 'bad',
        sec: 9,
      });
    if (G.store.damaged)
      this.toast('The save file was damaged', has ? 'The last backup was loaded instead.' : 'It could not be repaired.', {
        icon: 'help',
        kind: 'bad',
        sec: 8,
      });
    this.closeAll();
    this.titleL = this.open(el, { back: () => {} });
    return this.titleL;
  }
  importSave() {
    const G = this.g;
    const inp = h('input', {
      type: 'file',
      accept: '.json,application/json,text/plain',
      class: 'hide',
      onchange: async () => {
        const f = inp.files[0];
        if (f) load(await f.text());
      },
    });
    const ta = h('textarea', {
      class: 'text',
      rows: '5',
      style: 'width:100%;font-size:.95rem',
      placeholder: 'Or paste the text of a save file here',
      'aria-label': 'Save file text',
    });
    const err = h('p', { style: 'color:var(--bad);font-weight:700;margin-top:.6rem', role: 'alert' });
    const load = (t) => {
      try {
        G.store.import(t);
        this.close(L);
        this.toast('Save file loaded', `Welcome back, ${G.store.p.name}.`, { icon: 'check', kind: 'good' });
        G.imported();
      } catch (e) {
        err.textContent = e.message;
      }
    };
    const L = this.dialog({
      title: 'Import a save file',
      color: 'var(--pine)',
      body: [
        h(
          'p',
          { style: 'margin-bottom:.8rem' },
          'Choose a file you exported earlier. It replaces the progress on this computer.',
        ),
        inp,
        h(
          'div',
          { style: 'margin-bottom:.9rem' },
          btn('Choose a file', () => inp.click(), { icon: 'upload' }),
        ),
        ta,
        err,
      ],
      actions: [{ label: 'Load pasted text', keep: true, run: () => load(ta.value.trim()) }, { label: 'Cancel' }],
    });
    return L;
  }
  /** First car, name and difficulty. */
  starter() {
    const G = this.g,
      E = G.entry;
    let pick = E.start.choices[0],
      paint = 0;
    const name = h('input', { class: 'text', maxlength: '18', value: G.store.p.name, 'aria-label': 'Driver name' });
    const box = h('div', { class: 'col scroll', style: 'flex:0 0 39%' }),
      plate = h('div', { class: 'plate-at' });
    const draw = () => {
      const car = E.cars.find((c) => c.id === pick);
      const rec = { id: pick, upgrades: {}, tune: {}, livery: factoryLivery(car, paint) };
      G.showroom.show(rec);
      plate.replaceChildren(specPlate(this.hub, car, rec));
      clear(box).append(
        h('p', { style: 'margin-bottom:.5rem;font-weight:600' }, 'All three can win here. You can buy the others later.'),
        h(
          'div',
          { class: 'items', role: 'radiogroup', 'aria-label': 'First car' },
          E.start.choices.map((id) => {
            const c = E.cars.find((q) => q.id === id);
            return h(
              'button',
              {
                class: 'item',
                type: 'button',
                role: 'radio',
                'aria-selected': String(id === pick),
                'aria-checked': String(id === pick),
                onclick: () => {
                  pick = id;
                  paint = 0;
                  draw();
                  box.querySelector('[aria-selected="true"]').focus();
                },
              },
              h('div', { class: 'grow' }, h('b', {}, `${c.maker} ${c.name}`), h('span', { class: 's' }, `${c.kind}, ${c.year}`)),
              G.ui.hub.heat(c),
            );
          }),
        ),
        h('p', { style: 'margin:.8rem 0' }, car.blurb),
        h(
          'div',
          { class: 'swatches', style: 'margin-bottom:1rem' },
          car.paints.map((p, i) =>
            h('button', {
              class: 'sw',
              type: 'button',
              style: { background: p },
              'aria-label': `Paint ${i + 1}`,
              'aria-checked': String(i === paint % car.paints.length),
              onclick: () => {
                paint = i;
                draw();
              },
            }),
          ),
        ),
        h(
          'div',
          { class: 'plain' },
          field('Driver name', name),
          field(
            'Rivals',
            seg(
              DIFFICULTY.map((d) => ({ id: d.id, name: d.name, note: d.note })),
              G.settings.drive.difficulty,
              (v) => {
                G.settings.drive.difficulty = v;
              },
              'Difficulty',
            ),
          ),
        ),
        h(
          'div',
          { style: 'margin-top:1.1rem' },
          btn(
            'Take the keys',
            () => {
              G.store.p.name = name.value.trim().slice(0, 18) || 'Driver';
              this.close(L);
              G.begin(pick, paint);
            },
            { cls: 'big red', icon: 'car' },
          ),
        ),
      );
    };
    const el = h(
      'div',
      { class: 'wall open', style: 'grid-template-columns:1rem minmax(0,1fr)' },
      h('div', { class: 'back' }),
      h('div', { class: 'purse' }, h('h1', {}, 'Pick your first car')),
      h('div', { class: 'room' }, box, plate),
    );
    G.show3d('garage');
    draw();
    const L = this.open(el, {
      back: () => {
        this.close(L);
        G.toTitle();
      },
    });
  }
  // --- after a race
  results(res, pay, extra) {
    const G = this.g,
      ev = res.ev,
      me = extra.convoy ? G.convoys.name() : G.store.p.name;
    const rows = (list) =>
      list.map((q, i) =>
        h(
          'tr',
          { class: q.me ? 'me' : '' },
          h('td', { class: 'n' }, q.out ? '' : i + 1),
          h('td', {}, q.color ? h('i', { class: 'who small', style: { background: q.color } }) : null, q.me ? me : q.name),
          h(
            'td',
            { class: 'n' },
            q.out ? 'left' : extra.convoy && !q.done ? 'on the road' : i ? `+${(q.t - list[0].t).toFixed(2)}` : time(q.t),
          ),
          h('td', { class: 'n' }, q.best ? time(q.best) : ''),
        ),
      );
    const table = h('tbody', {}, rows(res.list));
    // in a convoy the others are still arriving while this is on screen
    this.liveRows = extra.convoy ? (list) => clear(table).append(...rows(list)) : null;
    const win = ev.type === 'clock' ? ['Time is up', 'Bronze', 'Silver', 'Gold'][res.medal] : ordinal(res.place) + ' place';
    const head = ev.type === 'clock' && !res.failed && !res.medal ? 'Finished' : win;
    const el = h(
      'div',
      { class: 'results' },
      h(
        'header',
        {},
        res.failed
          ? null
          : ribbon(
              ev.type === 'clock' ? 4 - res.medal : res.place,
              ev.type === 'clock' ? ['?', '3', '2', '1'][res.medal].replace('?', 'ok') : ordinal(res.place),
            ),
        h('div', {}, h('h1', {}, head), h('h3', {}, ev.name)),
      ),
      ev.type === 'clock'
        ? h(
            'div',
            {},
            h(
              'div',
              { class: 'kv', style: 'font-size:1.2rem;max-width:20rem' },
              h('dt', {}, 'Your time'),
              h('dd', { class: 'num' }, res.failed ? '–' : time(res.time)),
              ['Gold', 'Silver', 'Bronze'].map((m, i) => [h('dt', {}, m), h('dd', { class: 'num' }, time(res.medals[i], 1))]),
            ),
          )
        : h(
            'div',
            { class: 'scroll' },
            h(
              'table',
              {},
              h(
                'thead',
                {},
                h(
                  'tr',
                  {},
                  h('th', { 'aria-label': 'Place' }),
                  h('th', {}, 'Driver'),
                  h('th', { class: 'n' }, 'Time'),
                  h('th', { class: 'n' }, res.list.some((q) => q.best) ? 'Best lap' : ''),
                ),
              ),
              table,
            ),
          ),
      h(
        'div',
        { class: 'pay' },
        pay.lines.map((l) => [h('span', {}, l.label), h('span', { class: 'num' }, fmt(l.value))]),
        h('span', { class: 't' }, 'Earned'),
        h('span', { class: 't num' }, `${fmt(pay.credits)} credits`),
      ),
      h(
        'div',
        { class: 'row' },
        ic('pepper', 1.5),
        h('span', {}, `+${fmt(pay.xp)} experience`),
        extra.level ? h('span', { class: 'badge' }, `Level ${extra.level}`) : null,
        extra.record ? h('span', { class: 'badge red' }, 'Personal best') : null,
      ),
      h(
        'div',
        { class: 'row', style: 'margin-top:auto;gap:.9rem' },
        btn(
          'Continue',
          () => {
            this.close(L);
            G.leaveRace();
          },
          { cls: 'big red', 'data-first': '1' },
        ),
        btn(
          extra.convoy ? 'Call it again' : 'Race again',
          () => {
            this.close(L);
            extra.convoy ? G.recall() : G.again();
          },
          { cls: 'cal big' },
        ),
        btn(
          'Photo',
          () => {
            this.close(L);
            G.photo(true);
          },
          { cls: 'ghost', icon: 'camera' },
        ),
      ),
    );
    const L = this.open(el, {
      back: () => {
        this.close(L);
        G.leaveRace();
      },
    });
  }
  // --- the story
  /** A page out of the travel guide: a picture on the left, words on the right. */
  _page(pic, words, actions, onClose) {
    const el = h(
      'div',
      { class: 'story' },
      h(
        'div',
        { class: 'sheet', role: 'dialog', 'aria-modal': 'true' },
        pic,
        h('div', { class: 'words' }, words, h('div', { class: 'row', style: 'flex-wrap:wrap' }, actions)),
      ),
    );
    contours();
    const L = this.open(el, {
      back: () => {
        this.close(L);
        onClose();
      },
    });
    return L;
  }
  /** The way up the mountain, drawn on the map while the story is told. */
  intro(done) {
    const G = this.g,
      E = G.entry,
      R = G.w.engine.roads,
      art = G.art;
    const cv = h('canvas'),
      pins = h('div', { style: 'position:absolute;inset:0;pointer-events:none' }),
      pic = h('div', { style: 'position:relative;overflow:hidden' }, cv, pins);
    const D = E.story,
      half = E.region.size / 2,
      way = R.route(D.way, { closed: false }),
      S = [0];
    for (let i = 1; i < way.length; i++) S.push(S[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z));
    const total = S.at(-1),
      people = [
        ...E.people.champions.map((c) => [c.id, E.region.towns.find((t) => t.name === c.town)]),
        ...(D.peak ? [[D.peak.who, E.region.nodes[D.peak.at]]] : []),
      ].map(([id, t]) => {
        let b = 1e18,
          s = 0;
        way.forEach((p, i) => {
          const d = (p.x - t.x) ** 2 + (p.z - t.z) ** 2;
          if (d < b) {
            b = d;
            s = S[i];
          }
        });
        return { id, t, s };
      });
    let k = 0,
      raf = 0,
      last = 0,
      shut = false;
    const calm = G.settings.access.motion,
      snow = G.story.snow();
    const draw = (now) => {
      if (shut) return;
      if (cv.isConnected && cv.clientWidth) {
        const d = Math.min(2, devicePixelRatio || 1),
          w = cv.clientWidth,
          H = cv.clientHeight,
          s = Math.max(w, H) / half / 2,
          cx = clamp(D.center?.[0] || 0, w / 2 / s - half, half - w / 2 / s),
          cz = clamp(D.center?.[1] || 0, H / 2 / s - half, half - H / 2 / s);
        if (!this.paper || this.paper.w !== w || this.paper.h !== H) {
          // the sheet underneath does not move, so it is only drawn once
          const c = document.createElement('canvas');
          c.width = cv.width = w * d;
          c.height = cv.height = H * d;
          const g = c.getContext('2d');
          g.setTransform(d * s, 0, 0, d * s, (w / 2) * d, (H / 2) * d);
          g.translate(-cx, -cz);
          art.base(g, s, [-half, -half, half, half], { wide: 0.6, snow });
          this.paper = { c, w, h: H };
          pins.replaceChildren(
            ...people.map((q) => {
              const f = h(
                'div',
                {
                  class: 'face',
                  style: `position:absolute;left:${(((q.t.x - cx) * s + w / 2) / w) * 100}%;top:${(((q.t.z - cz) * s + H / 2) / H) * 100}%;width:3.7rem;height:4.7rem;margin:-5.2rem 0 0 -1.85rem;border:.24rem solid #fffdf6;border-bottom-width:.6rem;box-shadow:0 .2rem .6rem rgba(20,10,4,.5);opacity:0;transform:translateY(.8rem) rotate(${q.id.length % 2 ? -4 : 3}deg);transition:opacity .35s,transform .35s`,
                },
                portrait(q.id),
              );
              q.el = f;
              return f;
            }),
          );
        }
        k = calm ? 1 : Math.min(1, k + (last ? Math.min(0.05, (now - last) / 1000) : 0) / 11);
        last = now;
        const g = cv.getContext('2d'),
          at = total * (k < 1 ? k * k * (3 - 2 * k) : 1);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(this.paper.c, 0, 0);
        g.setTransform(d * s, 0, 0, d * s, (w / 2) * d, (H / 2) * d);
        g.translate(-cx, -cz);
        let n = S.findIndex((v) => v > at);
        if (n < 0) n = way.length;
        art.route(g, way.slice(0, Math.max(2, n)), s, 5);
        g.setTransform(d, 0, 0, d, 0, 0);
        const p = way[Math.min(way.length - 1, n)],
          o = way[Math.max(0, n - 3)];
        art.arrow(g, (p.x - cx) * s + w / 2, (p.z - cz) * s + H / 2, Math.atan2(p.x - o.x, -(p.z - o.z)), 10);
        for (const q of people)
          if (q.s <= at + 1 && !q.on) {
            q.on = true;
            q.el.style.opacity = 1;
            q.el.style.transform = `rotate(${q.id.length % 2 ? -4 : 3}deg)`;
          }
      }
      if (k < 1 || !cv.isConnected) raf = requestAnimationFrame(draw);
    };
    const end = () => {
      shut = true;
      this.paper = null;
      cancelAnimationFrame(raf);
      done();
    };
    const go = () => {
      this.close(L);
      end();
    };
    const L = this._page(
      pic,
      [h('h2', {}, D.name), D.intro.map((t, i) => h('p', i === D.intro.length - 1 ? { style: 'font-weight:600' } : {}, t))],
      [btn('Start driving', go, { cls: 'red big', icon: 'car', 'data-first': '1' })],
      end,
    );
    raf = requestAnimationFrame(draw);
  }
  /** A forgotten car, with its story. q: the find, c: the car, r: the record in the garage. */
  found(q, c, r, done) {
    const G = this.g;
    const L = this.dialog({
      title: `${c.maker} ${c.name}`,
      color: 'var(--tomato)',
      wide: true,
      body: [
        h('p', { style: 'font-size:1.16rem;margin-bottom:.8rem' }, q.story),
        h('p', { style: 'margin-bottom:.9rem' }, c.blurb),
        specPlate(this.hub, c, r),
        h(
          'p',
          { style: 'margin-top:.9rem;font-weight:600' },
          `Forgotten car ${G.p.found.cars.length} of ${G.w.places.finds.length}. It is in your garage now, dust included.`,
        ),
      ],
      onBack: done,
      actions: [
        {
          label: 'Drive it now',
          cls: 'red',
          icon: 'car',
          run: () => {
            G.switchCar(r.uid);
            done();
          },
        },
        { label: 'Leave it in the garage', run: done },
      ],
    });
    return L;
  }
  /** Top of the mountain. */
  ending(done) {
    const G = this.g,
      E = G.entry,
      p = G.p,
      s = p.stats,
      prize = E.cars.find((c) => c.prize === 'finale'),
      W = E.story.ending,
      mi = G.settings.view.units === 'mph';
    const t = document.createElement('template');
    t.innerHTML = `<svg viewBox="0 0 640 620" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block" aria-hidden="true"><defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27305c"/><stop offset=".45" stop-color="#a35a6e"/><stop offset=".72" stop-color="#f3a65c"/><stop offset="1" stop-color="#ffe2a0"/></linearGradient></defs><path fill="url(#dawn)" d="M0 0h640v620H0z"/><circle cx="446" cy="332" r="52" fill="#ffe9b0"/><path d="M0 360l90-70 70 40 90-90 80 80 70-40 90 70 80-60 70 50v200H0z" fill="#6b4a6a"/><path d="M90 290l28 16-20 8-14-6-18 12-14-1zM250 240l34 34-18 4-14-10-20 14-12-14z" fill="#f7e9e2"/><path d="M0 420l120-40 110 36 130-50 120 44 160-40v250H0z" fill="#43344f"/><path d="M0 500q160-30 320-12t320-14v146H0z" fill="#f5f8fb"/><path d="M0 520q160-24 320-8t320-10v118H0z" fill="#dfe8f0"/><g><path d="M96 474h448v26H96z" fill="#8a5a34"/><path d="M96 474h448v7H96z" fill="#b57b48"/><path d="M130 500h22v96h-22zM488 500h22v96h-22z" fill="#6d4527"/><ellipse cx="320" cy="470" rx="176" ry="17" fill="#cfd6d8"/><ellipse cx="320" cy="466" rx="176" ry="17" fill="#fbfcfa"/><g transform="translate(320 462)"><path d="M0-206 118-8H-118z" fill="#d9923a"/><path d="M0-206l108 196h-216z" fill="#f3bb4e"/><path d="M0-206l52 94c-8 12-15 0-20 12s-14 24-21 6-14-3-18 10-14 10-18-6-12 0-20-12-14 2-24-14z" fill="#fffaf0"/><circle cx="-46" cy="-44" r="20" fill="#8f2d1c"/><circle cx="-47" cy="-46" r="17" fill="#c24a30"/><circle cx="18" cy="-38" r="22" fill="#8f2d1c"/><circle cx="17" cy="-40" r="19" fill="#c24a30"/><circle cx="68" cy="-36" r="16" fill="#8f2d1c"/><circle cx="67" cy="-38" r="13.5" fill="#c24a30"/><path d="M-122-12h244c12 0 18 6 18 13s-6 13-18 13h-244c-12 0-18-6-18-13s6-13 18-13z" fill="#c98a43"/><path d="M-112-8h110M22-8h70" stroke="#ecc07c" stroke-width="5" stroke-linecap="round"/></g><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"><path d="M262 214q-22-26 0-52t0-52"/><path d="M322 226q-24-30 0-60t0-60"/><path d="M382 214q-22-26 0-52t0-52"/></g></g></svg>`;
    const pic = h(
      'div',
      { style: 'position:relative;overflow:hidden' },
      t.content.firstChild,
      h('div', { style: 'position:absolute;right:1.1rem;top:1.1rem;width:6rem' }, ribbon(1, '1st')),
    );
    const end = () => done();
    const go = () => {
      this.close(L);
      end();
    };
    const L = this._page(
      pic,
      [
        h('h2', {}, W.title),
        h('p', {}, W.first.replace('{name}', p.name)),
        h('p', {}, `“${E.people.boss.won}” ${W.boss}`),
        prize
          ? h('p', { style: 'font-weight:600' }, `The ${prize.maker} ${prize.name} is parked outside with your name on it.`)
          : null,
        h(
          'dl',
          { class: 'kv' },
          h('dt', {}, 'Wins'),
          h('dd', { class: 'num' }, fmt(s.wins)),
          h('dt', {}, 'Driven'),
          h('dd', { class: 'num' }, `${((s.dist / 1000) * (mi ? 0.6214 : 1)).toFixed(0)} ${mi ? 'mi' : 'km'}`),
          h('dt', {}, 'Behind the wheel'),
          h('dd', { class: 'num' }, `${Math.floor(s.played / 3600)} h ${Math.floor(s.played / 60) % 60} min`),
        ),
        h('p', {}, W.after),
      ],
      [btn('Keep driving', go, { cls: 'red big', icon: 'car', 'data-first': '1' })],
      end,
    );
  }
  sliderField(label, v, o, note) {
    return field(label, range(v, { label, ...o }), note);
  }
}
