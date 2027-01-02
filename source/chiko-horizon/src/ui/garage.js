// Garage: owned cars, the dealership, upgrades, tuning and the paint shop. The car itself stands in the showroom behind this panel.
import { h, ic, btn, clear, field, range, seg } from './dom.js';
import { fmt, PARTS, partCost, carValue, dealerOffer, ratingOf } from '../game/economy.js';
import { DEFAULT_TUNE, maxedBy } from '../vehicle/physics.js';
import { specPlate } from './specs.js';
import { PATTERNS, DECALS, FINISHES, drawDecal, factoryLivery, paintLivery } from '../game/liveries.js';

/** Shelves of the dealership. A car can stand on several. */
const SHELVES = [
  { id: 'all', name: 'All', has: () => true },
  { id: 'old', name: 'Classics', has: (c) => c.year < 1990 },
  { id: 'dirt', name: 'Dirt', has: (c) => c.phys.offroad >= 0.55 },
  { id: 'fast', name: 'Fast', has: (c) => ratingOf(c) >= 520 },
  { id: 'ev', name: 'Electric', has: (c) => c.engine === 'ev' },
];
const PI = { engine: 'engine', tires: 'tire', suspension: 'spring', aero: 'wing', brakes: 'disc', weight: 'feather' };
const SUBS = [
  ['cars', 'Cars'],
  ['dealer', 'Dealer'],
  ['upgrades', 'Upgrades'],
  ['tuning', 'Tuning'],
  ['paint', 'Paint shop'],
];
export class Garage {
  constructor(hub) {
    this.hub = hub;
    this.g = hub.g;
    this.sub = 'cars';
    this.sel = null;
    this.shop = null;
    this.paintTab = 'color';
    this.dec = 0;
  }
  get p() {
    return this.g.store.p;
  }
  rec() {
    return this.p.cars.find((c) => c.uid === this.sel) || this.g.rec();
  }
  car(rec = this.rec()) {
    return this.g.entry.cars.find((c) => c.id === rec.id);
  }
  draw(room) {
    this.room = room;
    clear(room);
    if (!this.p.cars.some((c) => c.uid === this.sel)) this.sel = this.p.car;
    const col = h('div', { class: 'col', style: 'flex:0 0 calc(43% - 2.6rem)' });
    this.info = h('div', { class: 'plate-at' });
    col.append(
      h(
        'div',
        { class: 'sub', role: 'tablist' },
        SUBS.map(([k, n]) =>
          h(
            'button',
            {
              type: 'button',
              role: 'tab',
              'aria-selected': String(k === this.sub),
              onclick: () => {
                this.sub = k;
                this.draw(room);
                room.querySelector('.sub [aria-selected="true"]').focus();
              },
            },
            n,
          ),
        ),
      ),
    );
    room.append(
      col,
      h('div', {
        class: 'grow',
        style: 'cursor:grab;touch-action:none',
        onpointerdown: (e) => this._drag(e),
        onwheel: (e) => this.g.showroom.zoom(Math.exp(e.deltaY * 0.001)),
      }),
      this.info,
    );
    // lists of cars scroll above their buttons; everything else scrolls as one page
    this.body = h('div', { class: `col grow ${this.sub === 'cars' || this.sub === 'dealer' ? 'pinned' : 'scroll'}` });
    col.append(this.body);
    this[`_${this.sub}`](this.body);
  }
  redraw(keep = true) {
    const at = () => this.body.querySelector('.pinned > .items') || this.body,
      s = at().scrollTop,
      f = keep && document.activeElement?.dataset?.k;
    clear(this.body);
    this[`_${this.sub}`](this.body);
    at().scrollTop = s;
    if (f) this.body.querySelector(`[data-k="${f}"]`)?.focus({ preventScroll: true });
  }
  _drag(e) {
    let x = e.clientX,
      y = e.clientY;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const mv = (q) => {
      this.g.showroom.drag(q.clientX - x, q.clientY - y);
      x = q.clientX;
      y = q.clientY;
    };
    const up = () => {
      el.removeEventListener('pointermove', mv);
      el.removeEventListener('pointerup', up);
    };
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', up);
  }
  /** Puts a car in the showroom with its plate. `next` shows what a change would do. */
  sheet(rec, next = null) {
    this.g.showroom.show(next?.livery ? next : rec);
    this.info.replaceChildren(specPlate(this.hub, this.car(rec), rec, next));
  }
  _cars(box) {
    const G = this.g,
      p = this.p;
    this.sheet(this.rec());
    box.append(
      h(
        'div',
        { class: 'items', role: 'listbox', 'aria-label': 'Your cars' },
        p.cars.map((r) => {
          const c = this.car(r);
          return h(
            'button',
            {
              class: 'item',
              type: 'button',
              role: 'option',
              'data-k': r.uid,
              'aria-selected': String(r.uid === this.sel),
              onclick: () => {
                this.sel = r.uid;
                this.redraw();
              },
            },
            h('span', {
              style: {
                width: '.9rem',
                height: '2.1rem',
                background: r.livery.paint,
                flex: 'none',
                boxShadow: '0 0 0 .1rem var(--ink)',
                borderRadius: '.15rem',
              },
            }),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, `${c.maker} ${c.name}`),
              h('span', { class: 's' }, r.uid === p.car ? 'You are driving this one' : c.kind),
            ),
            this.hub.heat(c, r),
          );
        }),
      ),
    );
    const r = this.rec(),
      c = this.car(r),
      cur = r.uid === p.car;
    const offer = dealerOffer(c, r);
    const ok = !cur && p.cars.length > 1;
    const under = h(
      'div',
      { class: 'under' },
      h('p', { style: 'margin-bottom:.8rem' }, c.blurb),
      h(
        'div',
        { class: 'row', style: 'flex-wrap:wrap;gap:.8rem' },
        btn(
          cur ? 'Driving' : 'Drive this car',
          () => {
            G.switchCar(r.uid);
            this.hub.draw();
          },
          { off: cur, icon: 'car' },
        ),
        btn(
          'Take to the swap meet',
          () => {
            this.hub.market.sell(r.uid);
          },
          { cls: 'cal', off: !ok, icon: 'gavel' },
        ),
        btn(
          `Sell for ${fmt(offer)}`,
          () =>
            this.hub.ui.confirm(
              `Sell the ${c.name}?`,
              `The dealership pays ${fmt(offer)} credits right now. At the swap meet it could bring around ${fmt(carValue(c, r))}.`,
              'Sell it',
              () => {
                G.sellToDealer(r.uid);
                this.sel = p.car;
                this.hub.draw();
              },
            ),
          { cls: 'cal', off: !ok },
        ),
      ),
      ok
        ? null
        : h(
            'p',
            { class: 'muted', style: 'margin-top:.7rem' },
            p.cars.length < 2
              ? 'You need a second car before you can sell this one.'
              : 'To sell this car, switch to another one first.',
          ),
    );
    box.append(under);
  }
  _dealer(box) {
    const G = this.g,
      all = G.entry.cars.filter((c) => !c.rare).sort((a, b) => a.price - b.price),
      shelves = SHELVES.filter((s) => all.some(s.has)),
      shelf = shelves.find((s) => s.id === this.shelf) || shelves[0],
      L = all.filter(shelf.has);
    if (!L.some((c) => c.id === this.shop)) {
      this.shop = L.find((c) => !this.p.cars.some((r) => r.id === c.id))?.id || L[0].id;
      this.ci = 0;
    }
    const c = L.find((q) => q.id === this.shop);
    this.ci = this.ci || 0;
    const demo = { id: c.id, upgrades: {}, tune: {}, livery: factoryLivery(c, this.ci) };
    this.sheet(demo);
    box.append(
      seg(
        shelves.map((s) => ({ id: s.id, name: s.name, note: `${all.filter(s.has).length} cars` })),
        shelf.id,
        (id) => {
          this.shelf = id;
          this.redraw(false);
          const list = this.body.querySelector('.items');
          list.scrollTop = 0;
          list.querySelector('[aria-selected="true"]').scrollIntoView({ block: 'nearest' });
          this.body.querySelector('.seg [aria-checked="true"]').focus();
        },
        'Show',
      ),
      h(
        'div',
        { class: 'items', role: 'listbox', 'aria-label': 'Cars for sale' },
        L.map((q) =>
          h(
            'button',
            {
              class: 'item',
              type: 'button',
              role: 'option',
              'data-k': q.id,
              'aria-selected': String(q.id === this.shop),
              onclick: () => {
                this.shop = q.id;
                this.ci = 0;
                this.redraw();
              },
            },
            h(
              'div',
              { class: 'grow' },
              h('b', {}, `${q.maker} ${q.name}`),
              h('span', { class: 's' }, `${q.kind}${this.p.cars.some((r) => r.id === q.id) ? ', in your garage' : ''}`),
            ),
            h('div', { class: 'r' }, h('div', { class: 'num' }, fmt(q.price)), this.hub.heat(q)),
          ),
        ),
      ),
    );
    const can = this.p.credits >= c.price;
    const under = h(
      'div',
      { class: 'under' },
      h('p', { style: 'margin-bottom:.7rem' }, c.blurb),
      h(
        'div',
        { class: 'swatches', role: 'radiogroup', 'aria-label': 'Paint', style: 'margin-bottom:.9rem' },
        c.paints.map((x, i) =>
          h('button', {
            class: 'sw',
            type: 'button',
            role: 'radio',
            'data-k': 'c' + i,
            'aria-label': `Paint ${i + 1}`,
            'aria-checked': String(i === this.ci % c.paints.length),
            style: { background: x },
            onclick: () => {
              this.ci = i;
              this.redraw();
            },
          }),
        ),
      ),
      btn(
        `Buy for ${fmt(c.price)}`,
        () =>
          this.hub.ui.confirm(`Buy the ${c.name}?`, `${fmt(c.price)} of your ${fmt(this.p.credits)} credits.`, 'Buy it', () => {
            const r = G.buyNew(c.id, this.ci);
            if (r) {
              this.sel = r.uid;
              this.sub = 'cars';
              this.hub.draw();
            }
          }),
        { off: !can, icon: 'coin' },
      ),
      can
        ? null
        : h(
            'p',
            { class: 'muted', style: 'margin-top:.6rem' },
            `You are ${fmt(c.price - this.p.credits)} credits short. The swap meet is often cheaper.`,
          ),
    );
    box.append(under);
  }
  _upgrades(box) {
    const G = this.g,
      r = this.rec(),
      c = this.car(r),
      top = maxedBy(c, r.upgrades);
    this.sheet(r);
    box.append(
      h('h3', {}, `${c.maker} ${c.name}`),
      h(
        'p',
        { class: 'muted', style: 'margin-bottom:.4rem' },
        `Point at a part to see what it changes. Click it to ${c.freeParts ? 'fit' : 'buy'} the next stage.`,
      ),
      h(
        'div',
        { class: 'items' },
        PARTS.map((q) => {
          const s = top ? 3 : r.upgrades[q.id] || 0,
            n = s + 1,
            max = s >= 3,
            own = c.maxedBy?.part === q.id ? c.maxedBy : null; // the small part that makes the others unnecessary
          const cost = max ? 0 : partCost(c, q.id, n),
            free = !max && (!cost || this.p.parts[`${q.id}:${n}`] > 0);
          const next = { ...r, upgrades: { ...r.upgrades, [q.id]: n } };
          const see = () => {
              if (!max) this.sheet(r, next);
            },
            un = () => this.sheet(r);
          return h(
            'button',
            {
              class: 'item',
              type: 'button',
              'data-k': q.id,
              onpointerenter: see,
              onfocus: see,
              onpointerleave: un,
              onblur: un,
              onclick: () => {
                if (max) return;
                const buy = () => {
                  if (!G.upgrade(r.uid, q.id)) return;
                  this.hub.money();
                  this.redraw();
                };
                if (free || cost > this.p.credits) return buy();
                this.hub.ui.confirm(
                  `${q.name}, stage ${n}`,
                  `${q.stages[n]} for the ${c.name}. It costs ${fmt(cost)} of your ${fmt(this.p.credits)} credits.`,
                  'Fit it',
                  buy,
                );
              },
            },
            ic(PI[q.id], 2.2),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, q.name),
              h(
                'span',
                { class: 's' },
                max
                  ? `${top ? (own ? own.name + '. ' : '') : q.stages[3] + '. '}Nothing left to add.`
                  : `Next: ${(own?.name || q.stages[n]).toLowerCase()}`,
              ),
              h('span', { class: 's' }, own ? own.note : top ? top.rest : q.note),
            ),
            h(
              'div',
              { class: 'r' },
              h(
                'div',
                { class: 'stages', 'aria-label': `Stage ${s} of 3` },
                [1, 2, 3].map((i) => h('i', { class: i <= s ? 'on' : '' })),
              ),
              h(
                'div',
                { class: 'num', style: 'margin-top:.3rem' },
                max ? 'Fitted' : !cost ? 'Free' : free ? 'Free part' : fmt(cost),
              ),
            ),
          );
        }),
      ),
      h(
        'p',
        { class: 'muted', style: 'margin-top:.8rem' },
        c.thanks || 'Prices follow the value of the car. Parts won at the chocolate wheel are used first.',
      ),
    );
  }
  _tuning(box) {
    const G = this.g,
      r = this.rec(),
      c = this.car(r),
      T = { ...DEFAULT_TUNE, ...r.tune };
    this.sheet(r);
    let base = { ...r, tune: { ...r.tune } };
    const set = (k, v) => {
      r.tune = { ...r.tune, [k]: v };
      clearTimeout(this.tt);
      this.tt = setTimeout(() => {
        this.sheet(base, r);
        G.tuned(r.uid);
      }, 60);
    };
    const S = (k, label, note, a, b, extra = {}) =>
      field(
        label,
        range(T[k], {
          min: 0,
          max: 1,
          step: 0.02,
          fmt: (v) =>
            a
              ? v < 0.48
                ? `${a} ${Math.round((0.5 - v) * 200)}`
                : v > 0.52
                  ? `${b} ${Math.round((v - 0.5) * 200)}`
                  : 'Even'
              : Math.round(v * 100) + '%',
          label,
          on: (v) => set(k, v),
          ...extra,
        }),
        note,
      );
    box.append(
      h('h3', {}, `${c.maker} ${c.name}`),
      h(
        'div',
        { class: 'plain' },
        field(
          'Tires',
          seg(
            [
              { id: 'road', name: 'Road' },
              { id: 'rally', name: 'All-terrain' },
              { id: 'snow', name: 'Snow' },
            ],
            T.tireType,
            (v) => set('tireType', v),
            'Tires',
          ),
          'All-terrain is for dirt and snow tires are for winter. Both give up a little on dry asphalt',
        ),
        S('stiffF', 'Front springs', 'Stiffer turns in faster, softer soaks up bumps', 'Soft', 'Stiff'),
        S('stiffR', 'Rear springs', 'Stiffer rear makes the tail livelier', 'Soft', 'Stiff'),
        S('ride', 'Ride height', 'Lower corners better, higher clears rocks', 'Low', 'High'),
        S('aero', 'Downforce', 'More grip at speed, less top speed', 'Slim', 'Heavy'),
        S('aeroBalance', 'Downforce balance', 'Forward for turn-in, back for stability', 'Front', 'Rear'),
        S('brakeBias', 'Brake balance', 'Forward is safer, back helps rotate', 'Rear', 'Front'),
        S('pressure', 'Tire pressure', 'The middle is best for grip', 'Low', 'High'),
        S('gearing', 'Gearing', 'Short pulls harder, long goes faster', 'Short', 'Long'),
        c.phys.drive === 'AWD' ? S('split', 'Power split', 'How much goes to the front wheels', null, null) : null,
      ),
      h(
        'div',
        { style: 'margin-top:.9rem' },
        btn(
          'Reset tuning',
          () => {
            r.tune = {};
            G.tuned(r.uid);
            this.redraw(false);
          },
          { cls: 'cal small' },
        ),
      ),
    );
  }
  _paint(box) {
    const G = this.g,
      r = this.rec(),
      c = this.car(r),
      L = r.livery,
      own = (id) => this.p.cosmetics.includes(id);
    L.decals ||= [];
    this.sheet(r);
    const ch = () => {
      G.showroom.show(r);
      G.painted(r.uid);
    };
    const tabs = [
      ['color', 'Color'],
      ['pattern', 'Pattern'],
      ['decals', 'Decals'],
    ];
    const color = (v, set, label, list = []) =>
      h(
        'div',
        { class: 'swatches', role: 'radiogroup', 'aria-label': label },
        [
          ...new Set([
            ...list,
            '#d3341f',
            '#e8822a',
            '#f5b21c',
            '#9bbf5a',
            '#2f6b4f',
            '#3fa7a5',
            '#14699c',
            '#7fc0da',
            '#8d7cc0',
            '#ef7f98',
            '#fffdf4',
            '#b8beb9',
            '#7a4a24',
            '#1a1d36',
          ]),
        ]
          .slice(0, 15)
          .map((x) =>
            h('button', {
              class: 'sw',
              type: 'button',
              role: 'radio',
              'data-k': label + x,
              'aria-label': x,
              'aria-checked': String(x.toLowerCase() === (v || '').toLowerCase()),
              style: { background: x },
              onclick: () => {
                set(x);
                ch();
                this.redraw();
              },
            }),
          ),
        h(
          'label',
          {
            class: 'sw',
            title: 'Mix your own',
            style: { background: `conic-gradient(#d3341f,#f5b21c,#2f6b4f,#1d8fd0,#8d7cc0,#ef7f98,#d3341f)` },
          },
          h('input', {
            type: 'color',
            value: v || '#ffffff',
            'aria-label': `${label}: mix your own`,
            oninput: (e) => {
              set(e.target.value);
              clearTimeout(this.ct);
              this.ct = setTimeout(ch, 70);
            },
          }),
        ),
      );
    box.append(
      h(
        'div',
        { class: 'sub' },
        tabs.map(([k, n]) =>
          h(
            'button',
            {
              type: 'button',
              'data-k': 't' + k,
              'aria-selected': String(k === this.paintTab),
              onclick: () => {
                this.paintTab = k;
                this.redraw();
              },
            },
            n,
          ),
        ),
      ),
    );
    if (this.paintTab === 'color') {
      box.append(
        h('h3', { style: 'margin-bottom:.35rem' }, 'Body'),
        color(
          L.paint,
          (x) => {
            L.paint = x;
          },
          'Body color',
          c.paints,
        ),
        h('h3', { style: 'margin:1rem 0 .35rem' }, 'Finish'),
        h(
          'div',
          { class: 'tiles', role: 'radiogroup', 'aria-label': 'Finish' },
          FINISHES.map((f) => {
            const lock = f.lock && c.look?.finish !== f.id && !own('finish:' + f.id);
            return h(
              'button',
              {
                class: `tile ${lock ? 'lock' : ''}`,
                type: 'button',
                role: 'radio',
                'data-k': 'f' + f.id,
                'aria-checked': String((L.finish || 'gloss') === f.id),
                onclick: () => {
                  if (lock) return this.locked();
                  L.finish = f.id;
                  ch();
                  this.redraw();
                },
              },
              lock ? ic('lock', 1.1) : null,
              f.name,
            );
          }),
        ),
        h('h3', { style: 'margin:1rem 0 .35rem' }, 'Wheels'),
        color(
          L.rim || '#ffffff',
          (x) => {
            L.rim = x;
          },
          'Wheel color',
          ['#ffffff', '#c49a45'],
        ),
      );
    } else if (this.paintTab === 'pattern') {
      box.append(
        h(
          'div',
          { class: 'tiles', role: 'radiogroup', 'aria-label': 'Pattern' },
          PATTERNS.map((q) => {
            const lock = q.lock && c.look?.pattern !== q.id && !own('pattern:' + q.id);
            const cv = h('canvas', { width: 120, height: 60 });
            this._swatch(cv, { ...L, pattern: q.id, decals: [] });
            return h(
              'button',
              {
                class: `tile ${lock ? 'lock' : ''}`,
                type: 'button',
                role: 'radio',
                'data-k': 'p' + q.id,
                'aria-checked': String(L.pattern === q.id),
                onclick: () => {
                  if (lock) return this.locked();
                  L.pattern = q.id;
                  ch();
                  this.redraw();
                },
              },
              cv,
              lock ? ic('lock', 1.1) : null,
              q.name,
            );
          }),
        ),
        h('h3', { style: 'margin:1rem 0 .35rem' }, 'First color'),
        color(
          L.c1,
          (x) => {
            L.c1 = x;
          },
          'First color',
        ),
        h('h3', { style: 'margin:.8rem 0 .35rem' }, 'Second color'),
        color(
          L.c2,
          (x) => {
            L.c2 = x;
          },
          'Second color',
        ),
      );
    } else {
      const D = L.decals;
      this.dec = Math.min(this.dec, Math.max(0, D.length - 1));
      const d = D[this.dec];
      box.append(
        h(
          'div',
          { class: 'items', role: 'listbox', 'aria-label': 'Decals on the car' },
          D.length
            ? D.map((q, i) => {
                const cv = h('canvas', { width: 64, height: 40, style: 'width:3.2rem;height:2rem' });
                this._icon(cv, q);
                return h(
                  'button',
                  {
                    class: 'item',
                    type: 'button',
                    role: 'option',
                    'data-k': 'd' + i,
                    'aria-selected': String(i === this.dec),
                    onclick: () => {
                      this.dec = i;
                      this.redraw();
                    },
                  },
                  cv,
                  h(
                    'div',
                    { class: 'grow' },
                    h('b', {}, DECALS.find((x) => x.id === q.id)?.name || q.id),
                    h('span', { class: 's' }, { sides: 'Both sides', top: 'Hood and roof', nose: 'Nose', tail: 'Tail' }[q.zone]),
                  ),
                );
              })
            : h('p', {}, 'No decals yet. Add one below.'),
        ),
      );
      if (d) {
        const mv = (k, v) => {
          d[k] = v;
          clearTimeout(this.ct);
          this.ct = setTimeout(ch, 50);
        };
        const pct = (v) => Math.round(v * 100) + '%';
        box.append(
          h(
            'div',
            { class: 'plain', style: 'margin-top:.5rem' },
            d.id === 'num'
              ? field(
                  'Number',
                  h('input', {
                    class: 'text',
                    maxlength: '3',
                    inputmode: 'numeric',
                    value: d.text ?? '27',
                    style: 'width:5rem;min-width:0',
                    'aria-label': 'Race number',
                    oninput: (e) => mv('text', e.target.value.replace(/\D/g, '').slice(0, 3) || '0'),
                  }),
                )
              : null,
            field(
              'Place',
              seg(
                [
                  { id: 'sides', name: 'Sides' },
                  { id: 'top', name: 'Top' },
                  { id: 'nose', name: 'Nose' },
                  { id: 'tail', name: 'Tail' },
                ],
                d.zone,
                (v) => {
                  d.zone = v;
                  ch();
                },
                'Place',
              ),
            ),
            field(
              'Front to back',
              range(d.x, { min: 0, max: 1, step: 0.01, fmt: pct, label: 'Front to back', on: (v) => mv('x', v) }),
            ),
            field(
              'Top to bottom',
              range(d.y, { min: 0, max: 1, step: 0.01, fmt: pct, label: 'Top to bottom', on: (v) => mv('y', v) }),
            ),
            field(
              'Size',
              range(d.s, {
                min: 0.12,
                max: 1.6,
                step: 0.02,
                fmt: (v) => `${Math.round(v * 100)} cm`,
                label: 'Size',
                on: (v) => mv('s', v),
              }),
            ),
            field(
              'Turn',
              range(d.r || 0, { min: -180, max: 180, step: 5, fmt: (v) => `${v}°`, label: 'Turn', on: (v) => mv('r', v) }),
            ),
          ),
          h(
            'div',
            { style: 'margin:.7rem 0' },
            color(
              d.c1,
              (x) => {
                d.c1 = x;
              },
              'Decal color',
              ['#ffffff'],
            ),
          ),
          btn(
            'Remove this decal',
            () => {
              D.splice(this.dec, 1);
              ch();
              this.redraw(false);
            },
            { cls: 'cal small', icon: 'trash' },
          ),
        );
      }
      box.append(
        h('h3', { style: 'margin:1rem 0 .4rem' }, D.length >= 24 ? 'That is as many as fit' : 'Add a decal'),
        D.length >= 24
          ? ''
          : h(
              'div',
              { class: 'tiles' },
              DECALS.map((q) => {
                const lock = q.lock && !own('decal:' + q.id);
                const cv = h('canvas', { width: 100, height: 60 });
                this._icon(cv, { id: q.id, text: '27' });
                return h(
                  'button',
                  {
                    class: `tile ${lock ? 'lock' : ''}`,
                    type: 'button',
                    'data-k': 'a' + q.id,
                    onclick: () => {
                      if (lock) return this.locked();
                      D.push({ id: q.id, zone: 'sides', x: 0.5, y: 0.6, s: 0.5, r: 0, c1: '#ffffff', c2: '#2b1d1a', text: '27' });
                      this.dec = D.length - 1;
                      ch();
                      this.redraw(false);
                      this.body.scrollTop = 0;
                    },
                  },
                  cv,
                  lock ? ic('lock', 1.1) : null,
                  q.name,
                );
              }),
            ),
      );
    }
  }
  locked() {
    this.hub.ui.toast('Locked', 'Win it at the chocolate wheel.', { icon: 'lock' });
  }
  _swatch(cv, L) {
    const g = cv.getContext('2d'),
      k = document.createElement('canvas');
    k.width = k.height = 256;
    paintLivery(k.getContext('2d'), 256, { L: 4.2, H: 1.3, W: 0.9 }, L);
    g.fillStyle = L.paint;
    g.fillRect(0, 0, 120, 60);
    // the twin stripes run over the roof only, so that one shows the car from above
    if (L.pattern === 'twin') g.drawImage(k, 0, 128, 256, 80, 0, 4, 120, 52);
    else g.drawImage(k, 0, 0, 256, 64, 0, 12, 120, 40);
  }
  _icon(cv, d) {
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(43,26,16,.3)';
    g.fillRect(0, 0, cv.width, cv.height);
    g.translate(cv.width / 2, cv.height / 2);
    const s = Math.min(cv.width * 0.88, cv.height * 0.86);
    g.scale(s, s);
    drawDecal(g, d.id, d.c1 || '#ffffff', d.c2 || '#2b1d1a', d.text || '27');
  }
}
