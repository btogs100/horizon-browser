// El Tianguis: a listing board where cars are auctioned. Everybody except the player is simulated.
// Time runs on the real clock, also while the game is closed. All state lives in profile.market so that it is saved.
import { rng, hashString, clamp } from '../core/math.js';
import { carValue, round, PARTS } from './economy.js';
import { factoryLivery } from './liveries.js';

export const LIST_FEE = 0.02,
  SALE_FEE = 0.06,
  SNIPE = 15000;
export const DURATIONS = [
  { id: '10m', name: '10 minutes', ms: 6e5 },
  { id: '30m', name: '30 minutes', ms: 18e5 },
  { id: '2h', name: '2 hours', ms: 72e5 },
  { id: '12h', name: '12 hours', ms: 432e5 },
];
const DAY = 864e5,
  TARGET = 22;
const dayOf = (t) => Math.floor(t / DAY);
export const increment = (p) => (p < 20000 ? 250 : p < 60000 ? 500 : p < 150000 ? 1000 : 2500);
const NOTES = [
  'One careful owner and one other.',
  'Smells faintly of lime.',
  'Sold because my mother found out.',
  'Never raced. Well, not on purpose.',
  'Radio works on the good days.',
  'New tires, old stories.',
  'Always parked in the shade.',
  'The dent has a name.',
  'Runs like a cumbia: slightly off beat.',
  'Need the space for a bigger mistake.',
  'Quick sale, slow goodbye.',
  'Serviced by my cousin, who is mostly a baker.',
];

export class Market {
  constructor(entry, profile, now = Date.now()) {
    this.entry = entry;
    this.p = profile;
    this.cars = Object.fromEntries(entry.cars.map((c) => [c.id, c]));
    this.R = Math.random;
    this.inbox = [];
    const m = (profile.market ||= { listings: [], seq: 1, last: now, sales: [] });
    this.m = m;
    if (!m.listings.length) {
      for (let i = 0; i < TARGET; i++) this._spawn(now, true);
    }
    m.last = Math.min(m.last, now);
  }
  /** How popular a car is on a given day: slow waves plus daily noise, always the same for the same day. */
  demand(id, day) {
    const h = hashString(id);
    const a = (h % 1000) / 1000,
      b = ((h >> 10) % 1000) / 1000;
    const n = rng(h ^ (day * 7919))();
    const c = this.cars[id];
    return (
      (c.rare ? 1.22 : 1) *
      (1 + 0.1 * Math.sin(6.2832 * (day / 19 + a)) + 0.06 * Math.sin(6.2832 * (day / 7.3 + b)) + (n - 0.5) * 0.09)
    );
  }
  /** Going rate for a specific car today. */
  fair(id, upgrades, now = Date.now()) {
    return carValue(this.cars[id], { upgrades }) * this.demand(id, dayOf(now));
  }
  /** Thirty days of average, low and high sale prices plus the number of sales. The last day includes real trades. */
  history(id, now = Date.now(), days = 30) {
    const d0 = dayOf(now),
      base = this.cars[id].price,
      out = [];
    for (let i = days - 1; i >= 0; i--) {
      const day = d0 - i,
        r = rng(hashString(id) + day * 31);
      const avg = base * this.demand(id, day) * 0.97;
      const n = Math.max(1, Math.round((this.cars[id].rare ? 1.6 : 9 - this.cars[id].tier) * (0.6 + r() * 0.9)));
      const sp = 0.05 + r() * 0.07;
      out.push({
        day,
        t: day * DAY,
        avg: round(avg),
        low: round(avg * (1 - sp)),
        high: round(avg * (1 + sp * 1.2)),
        n,
        real: false,
      });
    }
    const real = this.m.sales.filter((s) => s.id === id && !s.up);
    for (const o of out) {
      const l = real.filter((s) => dayOf(s.t) === o.day);
      if (!l.length) continue;
      const sum = l.reduce((a, s) => a + s.price, 0);
      o.avg = round((o.avg * o.n + sum) / (o.n + l.length));
      o.low = Math.min(o.low, ...l.map((s) => s.price));
      o.high = Math.max(o.high, ...l.map((s) => s.price));
      o.n += l.length;
      o.real = true;
    }
    return out;
  }
  _pick(a) {
    return a[Math.floor(this.R() * a.length)];
  }
  /** What a listed car looks like: the player's own work, or the factory look in the seller's color. */
  livery(l) {
    return l.rec?.livery || { ...factoryLivery(this.cars[l.id]), paint: l.paint };
  }
  _spawn(now, old = false) {
    const pool = this.entry.cars;
    const w = pool.map((c) => (c.rare ? 0.12 : 1.5 / (0.6 + c.tier * 0.32)));
    let t = this.R() * w.reduce((a, b) => a + b, 0),
      k = 0;
    while (k < pool.length - 1 && (t -= w[k]) > 0) k++;
    const car = pool[k];
    const up = {};
    if (this.R() < 0.45) for (const q of PARTS) if (this.R() < 0.4) up[q.id] = 1 + Math.floor(this.R() * this.R() * 3);
    const fair = this.fair(car.id, up, now);
    const dur = this._pick([4, 7, 12, 20, 35, 60, 120]) * 6e4;
    const bargain = this.R() < 0.07;
    const start = round(fair * (0.5 + this.R() * 0.3));
    const l = {
      n: this.m.seq++,
      seller: this._pick(this.entry.people.sellers),
      id: car.id,
      up,
      paint: this._pick(car.paints),
      start,
      bid: 0,
      bids: 0,
      by: null,
      buy: bargain ? round(fair * 0.74) : this.R() < 0.72 ? round(fair * (1.04 + this.R() * 0.28)) : 0,
      from: now,
      ends: now + dur,
      cap: round(fair * Math.exp((this.R() + this.R() - 1) * 0.24)),
      note: this._pick(NOTES),
    };
    if (old) {
      const e = this.R() * dur * 0.85;
      l.from -= e;
      l.ends -= e;
      if (this.R() < 0.6) {
        l.bid = Math.min(l.cap, round(l.start * (1 + this.R() * 0.3)));
        l.bids = 1 + Math.floor(this.R() * 5);
        l.by = this._pick(this.entry.people.sellers);
      }
    }
    if (l.buy && l.buy <= l.bid) l.buy = 0;
    this.m.listings.push(l);
    return l;
  }
  minBid(l) {
    return l.bid ? l.bid + increment(l.bid) : l.start;
  }
  find(n) {
    return this.m.listings.find((l) => l.n === n);
  }
  /** Places a bid for the player. The money is set aside until somebody bids more. */
  bid(n, amount, now = Date.now()) {
    this.tick(now);
    const l = this.find(n);
    if (!l) return { ok: false, msg: 'That listing has ended.' };
    if (l.me) return { ok: false, msg: 'This is your own car.' };
    if (l.by === 'you') return { ok: false, msg: 'You already have the highest bid.' };
    amount = Math.floor(amount);
    if (!(amount >= this.minBid(l)))
      return { ok: false, msg: `The next bid has to be at least ${this.minBid(l).toLocaleString('en-US')}.` };
    if (amount > this.p.credits) return { ok: false, msg: 'You do not have enough credits for that bid.' };
    if (l.buy && amount >= l.buy) return this.buy(n, now);
    this.p.credits -= amount;
    l.bid = amount;
    l.by = 'you';
    l.bids++;
    if (l.ends - now < SNIPE) l.ends = now + SNIPE;
    return { ok: true, msg: 'Your bid is in the lead.' };
  }
  buy(n, now = Date.now()) {
    const l = this.find(n);
    if (!l || !l.buy || l.me) return { ok: false, msg: 'This car cannot be bought right now.' };
    if (l.by === 'you') this.p.credits += l.bid;
    if (this.p.credits < l.buy) {
      if (l.by === 'you') this.p.credits -= l.bid;
      return { ok: false, msg: 'You do not have enough credits.' };
    }
    this.p.credits -= l.buy;
    const car = this._deliver(l, l.buy, now);
    this._sale(l, l.buy, now);
    this._drop(l);
    return { ok: true, msg: 'It is yours.', car };
  }
  listFee(start) {
    return Math.max(100, round(start * LIST_FEE));
  }
  /** Puts one of the player's cars on the board. */
  list(uid, { start, buy = 0, dur = '30m' }, now = Date.now()) {
    const rec = this.p.cars.find((c) => c.uid === uid);
    if (!rec) return { ok: false, msg: 'That car is not in your garage.' };
    if (this.p.cars.length < 2) return { ok: false, msg: 'You need to keep at least one car.' };
    if (this.p.car === uid) return { ok: false, msg: 'You are driving this car. Switch to another one first.' };
    start = Math.floor(start);
    buy = Math.floor(buy || 0);
    if (!(start >= 500)) return { ok: false, msg: 'The starting price has to be at least 500.' };
    if (buy && buy <= start) return { ok: false, msg: 'The buy-now price has to be higher than the starting price.' };
    const fee = this.listFee(start);
    if (fee > this.p.credits) return { ok: false, msg: 'You cannot cover the listing fee.' };
    const D = DURATIONS.find((d) => d.id === dur) || DURATIONS[1];
    this.p.credits -= fee;
    this.p.cars = this.p.cars.filter((c) => c !== rec);
    const fair = this.fair(rec.id, rec.upgrades, now);
    this.m.listings.push({
      n: this.m.seq++,
      seller: 'you',
      me: true,
      rec,
      id: rec.id,
      up: { ...rec.upgrades },
      paint: rec.livery.paint,
      start,
      bid: 0,
      bids: 0,
      by: null,
      buy,
      from: now,
      ends: now + D.ms,
      cap: round(fair * Math.exp((this.R() + this.R() - 0.94) * 0.2)),
      note: '',
    });
    return { ok: true, msg: `Listed for ${D.name}. Fee paid: ${fee.toLocaleString('en-US')}.` };
  }
  cancel(n) {
    const l = this.find(n);
    if (!l || !l.me) return { ok: false, msg: 'Not your listing.' };
    if (l.bids) return { ok: false, msg: 'Somebody has already placed a bid.' };
    this.p.cars.push(l.rec);
    this._drop(l);
    return { ok: true, msg: 'The car is back in your garage.' };
  }
  _drop(l) {
    this.m.listings = this.m.listings.filter((o) => o !== l);
  }
  _sale(l, price, t) {
    this.m.sales.push({ id: l.id, price: round(price), t, up: Object.values(l.up || {}).some(Boolean) ? 1 : 0 });
    if (this.m.sales.length > 260) this.m.sales.splice(0, this.m.sales.length - 260);
  }
  _deliver(l, price, now) {
    const rec = {
      uid: 'm' + l.n + '-' + now.toString(36),
      id: l.id,
      upgrades: { ...l.up },
      tune: {},
      livery: this.livery(l),
      odo: Math.round(this.R() * 60000),
      got: 'market',
      paid: price,
    };
    this.p.cars.push(rec);
    this.p.stats.bought = (this.p.stats.bought || 0) + 1;
    return rec;
  }
  /** Settles a listing whose time is up. */
  _close(l, t) {
    const car = this.cars[l.id],
      name = `${car.maker} ${car.name}`;
    if (l.bids) {
      this._sale(l, l.bid, t);
      if (l.me) {
        const cut = round(l.bid * SALE_FEE),
          net = l.bid - cut;
        this.p.credits += net;
        this.p.stats.sold = (this.p.stats.sold || 0) + 1;
        this.inbox.push({
          kind: 'sold',
          text: `Your ${name} sold for ${l.bid.toLocaleString('en-US')}. After the fee you get ${net.toLocaleString('en-US')}.`,
        });
      } else if (l.by === 'you') {
        const rec = this._deliver(l, l.bid, t);
        this.inbox.push({
          kind: 'won',
          text: `You won the ${name} for ${l.bid.toLocaleString('en-US')}. It is in your garage.`,
          car: rec.uid,
        });
      }
    } else if (l.me) {
      this.p.cars.push(l.rec);
      this.inbox.push({ kind: 'back', text: `Nobody bid on your ${name}. It is back in your garage.` });
    }
    this._drop(l);
  }
  _rival(l, now, amount) {
    const was = l.by;
    if (was === 'you') {
      this.p.credits += l.bid;
      this.inbox.push({
        kind: 'outbid',
        text: `You were outbid on the ${this.cars[l.id].maker} ${this.cars[l.id].name}. Your ${l.bid.toLocaleString('en-US')} credits are back.`,
        n: l.n,
      });
    }
    l.bid = amount;
    let who = this._pick(this.entry.people.sellers);
    if (who === l.seller) who = 'curioso_01';
    l.by = who;
    l.bids++;
    if (l.ends - now < SNIPE) l.ends = now + SNIPE;
  }
  /** Moves the market forward to `now`. Works for one second or for a week away from the keyboard. */
  tick(now = Date.now()) {
    const m = this.m,
      dt = Math.max(0, now - m.last);
    m.last = now;
    if (!dt) return;
    const live = dt < 5000;
    for (const l of [...m.listings]) {
      if (l.buy && l.me && !l.by && l.cap >= l.buy && this.R() < 1 - Math.exp(-dt / 9e4)) {
        l.bid = l.buy;
        l.bids = 1;
        l.by = this._pick(this.entry.people.sellers);
        this._close(l, Math.min(now, l.ends));
        continue;
      }
      if (l.buy && !l.me && !l.by && l.cap > l.buy * 1.05 && this.R() < 1 - Math.exp(-dt / 2.4e5)) {
        this._sale(l, l.buy, now);
        this._drop(l);
        continue;
      }
      if (live) {
        if (now >= l.ends) {
          this._close(l, l.ends);
          continue;
        }
        const next = this.minBid(l);
        if (next <= l.cap) {
          const left = l.ends - now,
            room = clamp((l.cap - next) / l.cap, 0, 1);
          const rate = (1 / 75000) * (0.4 + room * 3) * (left < 6e4 ? 3.2 : 1) * (l.by === 'you' ? 1.25 : 1);
          if (this.R() < 1 - Math.exp(-dt * rate))
            this._rival(l, now, Math.min(l.cap, round(next + increment(next) * Math.floor(this.R() * 3))));
        }
      } else {
        // a longer absence: settle on what the crowd would have paid by now
        const f = clamp((Math.min(now, l.ends) - Math.max(l.from, now - dt)) / Math.max(1, l.ends - l.from), 0, 1);
        const target = now >= l.ends ? l.cap * (0.93 + this.R() * 0.07) : l.start + (l.cap - l.start) * f * 0.7;
        const amt = round(Math.min(l.cap, target));
        if (amt >= this.minBid(l) && (l.by !== 'you' || amt > l.bid)) {
          this._rival(l, Math.min(now, l.ends - SNIPE - 1), amt);
          l.bids += Math.floor(this.R() * 4);
        }
        if (now >= l.ends) this._close(l, l.ends);
      }
    }
    const ai = m.listings.filter((l) => !l.me).length;
    const miss = TARGET - ai;
    if (miss > 0) {
      const n = live ? (this.R() < dt / 14000 ? 1 : 0) : miss;
      for (let i = 0; i < n; i++) this._spawn(now, !live && i < miss * 0.8);
    }
  }
  take() {
    const i = this.inbox;
    this.inbox = [];
    return i;
  }
}
