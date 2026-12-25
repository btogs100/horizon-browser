// The interface shell: title screen, dialogs, toasts, subtitles and menu navigation for keyboard and gamepad.
import { h, ic, btn, clear, add, field, range, seg } from './dom.js';
import { logo } from './logo.js';
import { Hud } from './hud.js';
import { Hub } from './hub.js';
import { fmt, time, medalTimes, ordinal, DIFFICULTY } from '../game/economy.js';
import { specPlate } from './specs.js';
import { callFacts } from './convoyview.js';
import { cleanName } from '../net/codec.js';
import { factoryLivery } from '../game/liveries.js';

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
  /** Plain curtain for short trips around the map. */
  async curtain(text, fn) {
    const c = h('div', { class: 'load fade' }, h('div', { class: 'sign', style: 'font-size:2.4rem' }, text));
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
        h(
          'div',
          { class: 'in' },
          h('div', { class: 'sign', style: 'font-size:2.6rem;margin-bottom:.8rem' }, title),
          h('p', { style: 'font-size:1.2rem' }, text),
          h(
            'p',
            { style: 'margin-top:1.2rem' },
            btn('Try again', () => location.reload()),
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
  toast(title, text, { icon = 'festival', kind = 'info', sec = 4.2 } = {}) {
    const c = {
      info: ['#fbf6ea', '#221417'],
      good: ['#f5b82e', '#221417'],
      bad: ['#d23b26', '#fff'],
      money: ['#12776f', '#fff'],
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
      color: '#b5460f',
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
      color: '#b5460f',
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
            G.p.name = name.value.trim() ? cleanName(name.value) : 'Piloto';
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
          class: s ? 's shade' : 'shade',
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
        h('div', {}, logo(G.entry.number)),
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
        h('div', { class: 'foot' }, G.entry.tagline),
      ),
      h('div', {}),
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
      color: 'var(--cobalto)',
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
    const box = h('div', { class: 'col scroll', style: 'flex:0 0 38%' }),
      plate = h('div', { class: 'plate-at' });
    const draw = () => {
      const car = E.cars.find((c) => c.id === pick);
      const rec = { id: pick, upgrades: {}, tune: {}, livery: factoryLivery(car, paint) };
      G.showroom.show(rec);
      plate.replaceChildren(specPlate(this.hub, car, rec));
      clear(box).append(
        h('h2', { style: 'margin-bottom:.2rem' }, 'Pick your first car'),
        h('p', { style: 'margin-bottom:.7rem' }, 'All three can win here. You can buy the others later.'),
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
              G.store.p.name = name.value.trim().slice(0, 18) || 'Piloto';
              this.close(L);
              G.begin(pick, paint);
            },
            { cls: 'big', icon: 'car' },
          ),
        ),
      );
    };
    const el = h(
      'div',
      { class: 'wall open' },
      h('div', { class: 'back' }),
      h('div', { class: 'room', style: 'padding-top:2rem' }, box, plate),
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
      {
        class: 'results',
        style: { '--dc': (res.place === 1 && ev.type !== 'clock') || res.medal === 3 ? 'var(--rosa)' : 'var(--turquesa)' },
      },
      h('h1', { class: 'shade' }, head),
      h('h3', { style: 'font-size:1.35rem' }, ev.name),
      ev.type === 'clock'
        ? h(
            'div',
            {},
            h(
              'div',
              { class: 'kv', style: 'font-size:1.2rem;max-width:20rem' },
              h('dt', {}, 'Your time'),
              h('dd', { class: 'num' }, res.failed ? '–' : time(res.time)),
              ['Gold', 'Silver', 'Bronze'].map((m, i) => [h('dt', {}, m), h('dd', { class: 'num' }, time(medalTimes(ev)[i], 1))]),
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
        ic('chile', 1.5),
        h('span', {}, `+${fmt(pay.xp)} Sabor`),
        extra.level ? h('span', { class: 'badge' }, `Festival level ${extra.level}`) : null,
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
          { cls: 'big', 'data-first': '1' },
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
  sliderField(label, v, o, note) {
    return field(label, range(v, { label, ...o }), note);
  }
}
