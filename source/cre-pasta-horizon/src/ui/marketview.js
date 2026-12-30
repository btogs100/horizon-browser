// The flea market: browse lots, bid, buy, and sell your own cars. The rules live in game/market.js.
import { h, ic, btn, clear, field, seg, toggle } from './dom.js';
import { fmt, round, PARTS } from '../game/economy.js';
import { DURATIONS, LIST_FEE, SALE_FEE } from '../game/market.js';
import { priceChart, priceTable } from './chart.js';

const left = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return s >= 3600
    ? `${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min`
    : s >= 60
      ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`
      : `${s} s`;
};
export class MarketView {
  constructor(hub) {
    this.hub = hub;
    this.g = hub.g;
    this.sel = null;
    this.view = 'all';
    this.sort = 'ends';
    this.table = false;
  }
  get M() {
    return this.g.market;
  }
  car(id) {
    return this.g.entry.cars.find((c) => c.id === id);
  }
  list() {
    const L = this.M.m.listings.filter((l) => (this.view === 'mine' ? l.me : this.view === 'bids' ? l.by === 'you' : true));
    const price = (l) => l.bid || l.start;
    const S = {
      ends: (a, b) => a.ends - b.ends,
      price: (a, b) => price(a) - price(b),
      heat: (a, b) => this.car(b.id).price - this.car(a.id).price,
    };
    return L.sort(S[this.sort]);
  }
  draw(room) {
    this.room = room;
    clear(room);
    const L = this.list();
    if (!L.some((l) => l.n === this.sel)) this.sel = L[0]?.n ?? null;
    const col = h('div', { class: 'col', style: 'flex:0 0 47%' });
    const mine = this.M.m.listings.filter((l) => l.me).length,
      bids = this.M.m.listings.filter((l) => l.by === 'you').length;
    this.rows = new Map();
    this.sig = this._sig();
    col.append(
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;align-items:center;margin-bottom:.7rem' },
        h(
          'p',
          { class: 'grow' },
          `Cars listed by drivers all over ${this.g.entry.place.replace(/^The /, 'the ')}. Every seller except you is simulated.`,
        ),
        btn('Sell a car', () => this.sell(), { cls: 'small', icon: 'tag' }),
      ),
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap' },
        h(
          'div',
          { class: 'sub', style: 'margin:0' },
          [
            ['all', 'All lots'],
            ['bids', `My bids (${bids})`],
            ['mine', `My listings (${mine})`],
          ].map(([k, n]) =>
            h(
              'button',
              {
                type: 'button',
                'aria-selected': String(this.view === k),
                onclick: () => {
                  this.view = k;
                  this.draw(room);
                  room.querySelector('.sub [aria-selected="true"]').focus();
                },
              },
              n,
            ),
          ),
        ),
        h(
          'div',
          { class: 'plain' },
          seg(
            [
              { id: 'ends', name: 'Ending soon' },
              { id: 'price', name: 'Cheapest' },
              { id: 'heat', name: 'Grandest' },
            ],
            this.sort,
            (v) => {
              this.sort = v;
              this.draw(room);
            },
            'Sort by',
          ),
        ),
      ),
      (this.sc = h(
        'div',
        { class: 'scroll grow', style: 'margin-top:.6rem' },
        L.length
          ? h(
              'div',
              { class: 'items', role: 'listbox', 'aria-label': 'Lots' },
              L.map((l) => this._row(l)),
            )
          : h(
              'p',
              { style: 'padding:1rem .3rem' },
              this.view === 'mine'
                ? 'Nothing of yours is listed. Pick “Sell a car” to put one on the board.'
                : 'You have no leading bids right now.',
            ),
      )),
    );
    this.sc.scrollTop = this.st || 0;
    this.sc.addEventListener('scroll', () => {
      this.st = this.sc.scrollTop;
    });
    this.box = h('div', { class: 'col grow board' });
    room.append(col, this.box);
    this._detail();
    this.hub.tickFn = () => this.tick();
    this._thumbs(L);
  }
  _sig() {
    return this.list()
      .map((l) => l.n)
      .join();
  }
  _row(l) {
    const c = this.car(l.id);
    const time = h('span', { class: 'num' }),
      price = h('div', { class: 'num' }),
      by = h('span', { class: 's' });
    const cv = h('canvas', { width: 168, height: 84 });
    const e = h(
      'button',
      {
        class: 'item lot',
        type: 'button',
        role: 'option',
        'aria-selected': String(l.n === this.sel),
        onclick: () => {
          this.sel = l.n;
          for (const [n, r] of this.rows) r.e.setAttribute('aria-selected', String(n === l.n));
          this._detail();
        },
      },
      cv,
      h('div', {}, h('b', {}, `${c.maker} ${c.name}`), by),
      h('div', { class: 'r' }, price, time),
    );
    const r = { e, time, price, by, cv, l };
    this.rows.set(l.n, r);
    this._fill(r);
    return e;
  }
  _fill(r) {
    const l = r.l,
      now = Date.now(),
      ms = l.ends - now;
    r.time.textContent = left(ms);
    r.time.className = `num ${ms < 6e4 ? 'soon' : ''}`;
    r.price.textContent = fmt(l.bid || l.start);
    const ups = Object.values(l.up || {}).filter(Boolean).length;
    const t = l.me
      ? l.bids
        ? `Your car, ${l.bids} ${l.bids === 1 ? 'bid' : 'bids'}`
        : 'Your car, no bids yet'
      : l.by === 'you'
        ? 'You are leading'
        : `${l.bids ? `${l.bids} ${l.bids === 1 ? 'bid' : 'bids'}` : 'No bids yet'}${ups ? `, ${ups} ${ups === 1 ? 'upgrade' : 'upgrades'}` : ''}`;
    r.by.textContent = t;
  }
  /** Draws the small pictures a few at a time so that the page opens at once. */
  _thumbs(L) {
    const q = [...L];
    const step = () => {
      if (this.hub.tab !== 'market' || !this.room.isConnected) return;
      for (let i = 0; i < 2 && q.length; i++) {
        const l = q.shift(),
          r = this.rows.get(l.n);
        if (!r) continue;
        const t = this.g.showroom.thumb({ id: l.id, livery: this.M.livery(l) }, 168, 84);
        r.cv.getContext('2d').drawImage(t, 0, 0);
      }
      if (q.length) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  tick() {
    if (this._sig() !== this.sig) {
      const f = document.activeElement?.closest?.('.lot') ? 1 : 0;
      this.draw(this.room);
      if (f) this.rows.get(this.sel)?.e.focus({ preventScroll: true });
      return;
    }
    for (const r of this.rows.values()) this._fill(r);
    const l = this.M.find(this.sel);
    if (l && this.live) this.live(l);
  }
  _detail() {
    const G = this.g,
      l = this.M.find(this.sel),
      box = clear(this.box);
    this.live = null;
    if (!l) {
      box.append(h('p', {}, 'Choose a lot to see its price history.'));
      return;
    }
    const c = this.car(l.id),
      now = Date.now();
    const rows = this.M.history(l.id, now);
    const cur = h('span', { class: 'sign num', style: 'font-size:2.1rem' }),
      who = h('div', {}),
      clock = h('b', { class: 'num' }),
      act = h('div', { class: 'row', style: 'flex-wrap:wrap;gap:.8rem;margin-top:.8rem' });
    const cv = h('canvas', {
      width: 400,
      height: 200,
      style: 'width:min(12.5rem,33%);aspect-ratio:2;flex:none;background:rgba(43,26,16,.1)',
      role: 'img',
      'aria-label': `${c.maker} ${c.name}`,
    });
    cv.getContext('2d').drawImage(G.showroom.thumb({ id: l.id, livery: this.M.livery(l) }, 400, 200), 0, 0);
    const up = Object.entries(l.up || {}).filter(([, v]) => v);
    const inp = h('input', {
      class: 'text num',
      type: 'text',
      inputmode: 'numeric',
      style: 'width:8.6rem;min-width:0',
      'aria-label': 'Your bid',
    });
    let last = '';
    const say = (r) => {
      G.audio.play(r.ok ? 'coin' : 'back', { ui: 1 });
      this.hub.ui.toast(r.ok ? 'Done' : 'Not possible', r.msg, { icon: r.ok ? 'gavel' : 'help', kind: r.ok ? 'good' : 'bad' });
      G.store.dirty = true;
      this.hub.money();
      if (r.car) G.gotCar(r.car);
      this.draw(this.room);
    };
    const buttons = (q) => {
      const m = this.M.minBid(q);
      inp.value = String(m);
      clear(act);
      if (q.me) {
        act.append(
          btn('Take it back', () => say(this.M.cancel(q.n)), { cls: 'cal', off: !!q.bids }),
          h(
            'span',
            { class: 'muted' },
            q.bids ? 'With a bid on it, the sale goes ahead.' : 'You can take it back until the first bid.',
          ),
        );
        return;
      }
      if (q.by === 'you') act.append(h('span', { class: 'row mine' }, ic('check', 1.4), 'Your bid is in the lead'));
      else
        act.append(
          inp,
          btn('Place bid', () => say(this.M.bid(q.n, parseInt(inp.value.replace(/\D/g, ''), 10))), { icon: 'gavel', cls: 'red' }),
        );
      if (q.buy)
        act.append(
          btn(
            `Buy now for ${fmt(q.buy)}`,
            () =>
              this.hub.ui.confirm(`Buy the ${c.name}?`, `${fmt(q.buy)} credits, and it is yours straight away.`, 'Buy it', () =>
                say(this.M.buy(q.n)),
              ),
            { off: G.store.p.credits + (q.by === 'you' ? q.bid : 0) < q.buy },
          ),
        );
    };
    this.live = (q) => {
      cur.textContent = fmt(q.bid || q.start);
      clear(who).append(
        q.bids
          ? `${q.by === 'you' ? 'You' : q.by} with ${q.bids} ${q.bids === 1 ? 'bid' : 'bids'}`
          : 'Starting price, no bids yet',
      );
      clock.textContent = left(q.ends - Date.now());
      const s = `${q.bid}|${q.by}|${q.buy}`;
      if (s !== last) {
        last = s;
        if (document.activeElement !== inp || q.by === 'you') buttons(q);
      }
    };
    const chart = h('div', {});
    const pic = () => {
      clear(chart).append(
        this.table ? h('div', { class: 'scroll', style: 'max-height:12rem' }, priceTable(rows)) : priceChart(rows),
      );
    };
    pic();
    box.append(
      h(
        'div',
        { class: 'scroll grow' },
        h(
          'div',
          { class: 'row', style: 'align-items:flex-start;gap:1.1rem' },
          cv,
          h(
            'div',
            { class: 'grow' },
            h('h2', {}, `${c.maker} ${c.name}`),
            h(
              'div',
              { class: 'row', style: 'justify-content:space-between' },
              h('span', {}, `${c.kind}, ${c.year}`),
              this.hub.heat(c, { upgrades: l.up }),
            ),
            h('p', { style: 'margin-top:.35rem' }, l.me ? 'Your listing.' : `${l.seller} says: ${l.note}`),
            h(
              'p',
              { class: 'muted' },
              up.length
                ? up.map(([k, v]) => `${PARTS.find((q) => q.id === k).name} stage ${v}`).join(', ')
                : 'No upgrades fitted.',
            ),
          ),
        ),
        h('hr'),
        h(
          'div',
          { class: 'row', style: 'justify-content:space-between;align-items:flex-end' },
          h('div', {}, cur, who),
          h('div', { style: 'text-align:right' }, 'Ends in', h('div', { style: 'font-size:1.4rem' }, clock)),
        ),
        act,
        h('hr'),
        h(
          'div',
          { class: 'row', style: 'justify-content:space-between;margin-bottom:.3rem' },
          h(
            'div',
            {},
            h('h3', {}, 'Average sale price, last 30 days'),
            h('span', { class: 'muted' }, 'Standard cars. The band runs from the cheapest to the dearest sale of the day.'),
          ),
          h(
            'div',
            { class: 'row' },
            'Table',
            toggle(
              this.table,
              (v) => {
                this.table = v;
                pic();
              },
              'Show the price history as a table',
            ),
          ),
        ),
        chart,
      ),
    );
    this.live(l);
  }
  /** The form for listing one of your cars. */
  sell(uid) {
    const G = this.g,
      p = G.store.p,
      ui = this.hub.ui;
    const can = p.cars.filter((c) => c.uid !== p.car);
    if (!can.length)
      return ui.dialog({
        title: 'Nothing to sell yet',
        body: h(
          'p',
          {},
          'You can list any car except the one you are driving. Buy a second car, or switch cars in the garage first.',
        ),
        actions: [{ label: 'All right' }],
      });
    let rec = can.find((c) => c.uid === uid) || can[0],
      dur = '30m',
      start = 0,
      buy = 0;
    const body = h('div', {});
    const err = h('p', { role: 'alert', style: 'color:var(--bad);font-weight:700;min-height:1.4em' });
    const num = (v, on, label) => {
      const i = h('input', {
        class: 'text num',
        inputmode: 'numeric',
        value: v ? String(v) : '',
        style: 'width:9rem;min-width:0',
        'aria-label': label,
        oninput: () => {
          on(parseInt(i.value.replace(/\D/g, ''), 10) || 0);
          fee();
        },
      });
      return i;
    };
    const out = h('dl', { class: 'kv' });
    const fee = () => {
      const f = this.M.listFee(start || 0);
      clear(out).append(
        h('dt', {}, `Listing fee, ${LIST_FEE * 100}% of the starting price`),
        h('dd', { class: 'num' }, fmt(f)),
        h('dt', {}, `Sale fee, ${SALE_FEE * 100}% of the final price`),
        h('dd', { class: 'num' }, `about ${fmt(round((buy || start * 1.6) * SALE_FEE))}`),
      );
    };
    const draw = () => {
      const c = this.car(rec.id),
        fair = this.M.fair(rec.id, rec.upgrades);
      start = round(fair * 0.7);
      buy = round(fair * 1.12);
      clear(body).append(
        field(
          'Car',
          h(
            'select',
            {
              class: 'text',
              'aria-label': 'Car',
              onchange: (e) => {
                rec = can.find((q) => q.uid === e.target.value);
                draw();
              },
            },
            can.map((q) => {
              const k = this.car(q.id);
              return h('option', { value: q.uid, selected: q === rec }, `${k.maker} ${k.name}`);
            }),
          ),
        ),
        h('p', { style: 'margin:.7rem 0' }, `Cars like this ${c.name} are going for about ${fmt(round(fair))} today.`),
        field(
          'Starting price',
          num(
            start,
            (v) => {
              start = v;
            },
            'Starting price',
          ),
          'Low prices attract more bidders',
        ),
        field(
          'Buy-now price',
          num(
            buy,
            (v) => {
              buy = v;
            },
            'Buy-now price',
          ),
          'Leave empty for bids only',
        ),
        field(
          'Time on the board',
          seg(
            DURATIONS,
            dur,
            (v) => {
              dur = v;
            },
            'Time on the board',
          ),
          'The clock keeps running while you play, and while you do not',
        ),
        h('div', { style: 'margin-top:.8rem' }, out),
      );
      fee();
    };
    draw();
    const L = ui.dialog({
      title: 'Sell a car',
      color: 'var(--basil)',
      body: [body, err],
      actions: [
        {
          label: 'Put it on the board',
          cls: 'red',
          icon: 'gavel',
          keep: true,
          run: () => {
            const r = this.M.list(rec.uid, { start, buy, dur });
            if (!r.ok) {
              err.textContent = r.msg;
              return;
            }
            ui.close(L);
            G.audio.play('coin', { ui: 1 });
            G.store.dirty = true;
            ui.toast('Listed', r.msg, { icon: 'gavel', kind: 'good' });
            this.view = 'mine';
            this.sel = null;
            if (this.hub.tab !== 'market') this.hub.go('market');
            else this.draw(this.room);
            this.hub.money();
          },
        },
        { label: 'Cancel' },
      ],
    });
  }
}
