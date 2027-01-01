// A convoy: who is in it, whose clock says what, one sky for everybody, quick messages, and calls to race.
// Nobody is in charge. Every member writes only about themselves, and small rules that all of them follow decide the rest:
// the member who has been here longest keeps the time of day and the weather, and whoever calls a race looks after that race.
// This file knows nothing about cars on the road, screens or browsers, so the tests can run whole convoys without any of them.
import {
  cleanName,
  readCar,
  readRec,
  readAids,
  readCall,
  packCall,
  readRace,
  readRival,
  PROTO,
  kin,
  SEATS,
  DOING,
  PHRASES,
  STAGE,
  CODE,
} from './codec.js';

const WINDOW = 12000, // how long a best-case delay counts, in milliseconds
  GUESS = 40, // one-way trip assumed until it has been measured
  CALL = 30000, // time to answer a call
  LOADING = 60000, // time to get to the grid
  LIGHTS = 5200; // from "everybody is here" to the start

export class Member {
  constructor(id, now) {
    this.id = id;
    this.name = 'Driver';
    this.place = 0; // place in line: lower means longer in the convoy
    this.doing = 'menu';
    this.same = false; // runs the same version of the same entry
    this.rec = null; // their car, as a garage record
    this.look = 0; // counts up whenever the car or its paint changes
    this.car = null; // the last report of that car on the road
    this.lo = [null, null];
    this.loAt = now;
    this.their = null; // the best delay they have seen from us
    this.race = null;
    this.rivals = null;
    this.call = null;
    this.answer = null;
    this.said = null;
    this.saidAt = -1e9;
    this.hidden = false;
  }
  /** The smallest delay seen lately: the difference of the clocks plus the fastest trip. */
  get low() {
    const [a, b] = this.lo;
    return a == null ? b : b == null ? a : Math.min(a, b);
  }
  /** What to add to a time on their clock to get ours. Measured once both sides know their delays, a guess before that. */
  get shift() {
    const l = this.low;
    if (l == null) return 0;
    return this.their != null ? (l - this.their) / 2 : l - GUESS;
  }
  /** One-way travel time of a message, in milliseconds. */
  get lag() {
    const l = this.low;
    return l == null || this.their == null ? GUESS : Math.max(0, (l + this.their) / 2);
  }
}

export class Convoy {
  /**
   * entry: the entry being played. me(): { name, car, suit, horn, aids, doing } is what the others get to know. pace: seconds per hour in the game.
   * on: listeners { joined, left, said, sky, call, callOff, grid, gone }. now(): a clock in milliseconds.
   */
  constructor({ entry, me, pace = 60, on = {}, now = () => performance.now(), random = Math.random }) {
    Object.assign(this, { entry, me, pace, on, now, random, kin: kin(entry) });
    this.members = new Map();
    this._clean();
  }
  _clean() {
    this.members.clear();
    this.code = null;
    this.fast = this.slow = null;
    this.sent = {}; // what the others already know, as text, so that only news travels
    this.place = 0;
    this.sky = null;
    this.mine = null; // our own call to race
    this.reply = null; // our answer to somebody's call: [member, call, 1 or 2]
    this.race = null; // the race we are in: { call, by (null = us), at }
    this.sayN = 0;
    this.sayI = 0;
    this.shared = -1e9;
    this.quiet = Infinity; // whoever shows up before this moment was here before us
  }
  get id() {
    return this.link?.id;
  }
  _tell(what, ...a) {
    this.on[what]?.(...a);
  }
  /** Members that can be on the road with us: same version, and not hidden by the player. */
  mates() {
    return [...this.members.values()].filter((m) => m.same && m.place && !m.hidden);
  }
  /** Everybody, longest member first. The player is { me: true }. */
  line() {
    const L = [...this.members.values()].filter((m) => m.place).map((m) => ({ id: m.id, place: m.place, m }));
    if (this.place) L.push({ id: this.id, place: this.place, me: true });
    return L.sort((a, b) => a.place - b.place || (a.id < b.id ? -1 : 1));
  }
  /** Whether this computer keeps the sky for everybody. */
  get keeper() {
    return !!this.line()[0]?.me;
  }

  // --- coming and going
  /**
   * Enters a convoy, or opens it when nobody is there. Resolves with the number of members found. fresh: only if nobody is there.
   * Fails with 'full', and with whatever goes wrong on the link.
   */
  async enter(link, code, settle = link.settle ?? 1500, fresh = false) {
    const wait = (ms) => ms && new Promise((r) => setTimeout(r, ms)),
      full = () => Object.assign(new Error('full'), { code: 'full' });
    this._clean();
    this.link = link;
    try {
      this.slow = await link.join(`cv${PROTO}.${code}.s`, { seats: SEATS, fresh });
      this.slow.ended = () => this._over('gone');
      this.slow.peer = (id, d) => this._slow(id, d);
      for (const [id, d] of this.slow.peers) this._slow(id, d);
      await wait(settle); // the others answer one after the other
      if (this.members.size >= SEATS) throw full();
      this.fast = await link.join(`cv${PROTO}.${code}`, { fast: true });
      this.fast.ended = () => this._over('gone');
      this.fast.peer = (id, d) => this._fast(id, d);
      for (const [id, d] of this.fast.peers) this._fast(id, d);
      this.code = code;
      this.place = Math.max(0, ...[...this.members.values()].map((m) => m.place % 1e6)) + 1;
      this.share();
      // two people may take the last seat at the same moment; the later one gives it back
      await wait(settle / 2);
      if (this.line().findIndex((q) => q.me) >= SEATS) throw full();
    } catch (e) {
      this._drop();
      throw e;
    }
    this.quiet = this.now() + 1500;
    return this.members.size;
  }
  leave() {
    this._drop();
    this._tell('gone', 'left');
  }
  _drop() {
    this.slow?.leave();
    this.fast?.leave();
    this._clean();
  }
  _over(why) {
    if (!this.code) return;
    this._drop();
    this._tell('gone', why);
  }
  _member(id) {
    let m = this.members.get(id);
    if (!m) this.members.set(id, (m = new Member(id, this.now())));
    return m;
  }

  // --- what the others say
  _slow(id, d) {
    if (!d) {
      const m = this.members.get(id);
      if (!m) return;
      this._call(m, null);
      this.members.delete(id);
      if (m.place) this._tell('left', m);
      return;
    }
    if (typeof d !== 'object' || (d.v == null && !this.members.has(id))) return; // has not introduced itself yet
    const m = this._member(id),
      now = this.now(),
      fresh = !m.place;
    m.name = cleanName(d.n);
    m.place = Number.isFinite(d.j) ? Math.min(999999, Math.max(1, Math.round(d.j))) : m.place || 999999;
    m.same = d.v === PROTO && d.e === this.kin;
    m.doing = DOING[d.s] || 'free';
    m.horn = typeof d.h === 'string' ? d.h.slice(0, 20) : 'normal';
    const look = m.same ? JSON.stringify([d.c, d.q]) : null;
    if (look !== m.key) {
      m.key = look;
      m.rec = look && readRec(d.c, this.entry);
      m.suit = typeof d.q === 'string' && /^#[0-9a-f]{6}$/i.test(d.q) ? d.q : '#d8412f';
      m.look++;
    }
    if (!m.rec) m.same = false;
    m.aids = readAids(d.a);
    const t = Array.isArray(d.d) ? d.d.find((q) => Array.isArray(q) && q[0] === this.id) : null;
    if (t && Number.isFinite(t[1])) m.their = t[1];
    if (Array.isArray(d.m) && Number.isInteger(d.m[0]) && PHRASES[d.m[1]]) {
      const news = m.said != null && d.m[0] !== m.said;
      m.said = d.m[0];
      if (news && !m.hidden && now - m.saidAt > 900) {
        m.saidAt = now;
        m.phrase = PHRASES[d.m[1]];
        this._tell('said', m, m.phrase);
      }
    }
    if (Array.isArray(d.w) && Number.isFinite(d.w[0]) && Number.isFinite(d.w[1]))
      m.sky = {
        hour: (((d.w[0] / 1000) % 24) + 24) % 24,
        at: d.w[1],
        weather: typeof d.w[2] === 'string' && Object.hasOwn(this.entry.palette.weather, d.w[2]) ? d.w[2] : 'clear',
        snow: Number.isFinite(d.w[3]) ? Math.max(-200, Math.min(1200, d.w[3])) : null,
      };
    m.answer = Array.isArray(d.r) && d.r.length === 3 ? { to: d.r[0], id: d.r[1], yes: d.r[2] === 1 } : null;
    this._call(m, m.same ? readCall(d.k, this.entry) : null);
    if (fresh) this._tell('joined', m, now < this.quiet);
  }
  _fast(id, d) {
    const m = d ? this._member(id) : this.members.get(id);
    if (!d) {
      if (m) m.car = m.race = m.rivals = null;
      if (m && !m.place) this.members.delete(id);
      return;
    }
    const now = this.now(),
      c = readCar(d.p);
    if (c && c.t !== m.car?.t) {
      const lo = now - c.t;
      if (now - m.loAt > WINDOW) {
        m.lo = [null, m.lo[0]];
        m.loAt = now;
      }
      if (m.lo[0] == null || lo < m.lo[0]) m.lo[0] = lo;
      c.got = now;
      m.car = c;
    }
    m.race = readRace(d.r);
    m.rivals = Array.isArray(d.b) && m.car ? d.b.slice(0, SEATS).map((q) => readRival(q, m.car.t)) : null;
  }
  /** Seconds since a report was true, by both clocks. */
  age(m) {
    return Math.max(0, (this.now() - m.car.t - m.shift) / 1000);
  }

  // --- what we say
  /** Our car on the road, where we are in a race, and the rivals we drive for the others. */
  report(car, race = null, rivals = null) {
    this.fast?.set({ p: car, r: race, b: rivals });
  }
  say(i) {
    const now = this.now();
    if (!PHRASES[i] || now - (this.saidAt || -1e9) < 1000) return false;
    this.saidAt = now;
    this.sayN = (this.sayN % 999) + 1;
    this.sayI = i;
    this.share();
    return true;
  }
  /** Tells the others what is new about us. */
  share() {
    if (!this.slow || !this.place) return;
    this.shared = this.now();
    const me = this.me(),
      d = {
        v: PROTO,
        e: this.kin,
        n: me.name,
        j: this.place,
        s: Math.max(0, DOING.indexOf(me.doing)),
        c: me.car,
        q: me.suit,
        h: me.horn,
        a: me.aids,
        m: [this.sayN, this.sayI],
        d: [...this.members.values()].filter((m) => m.low != null).map((m) => [m.id, Math.round(m.low / 4) * 4]),
        w:
          this.keeper && this.sky
            ? [Math.round(this.sky.hour * 1000), Math.round(this.sky.at), this.sky.weather, this.sky.snow ?? null]
            : null,
        k: this.mine && packCall(this.mine),
        r: this.reply,
      };
    const news = {};
    for (const k in d) {
      const t = JSON.stringify(d[k]);
      if (this.sent[k] === t || (d[k] == null && !(k in this.sent))) continue;
      this.sent[k] = t;
      news[k] = d[k];
    }
    if (Object.keys(news).length) this.slow.set(news);
  }

  // --- one sky
  /** The hour, the weather and the height of the snow line for everybody at this moment, or null when nobody has said yet. */
  skyNow() {
    const s = this.sky;
    return s && { hour: (s.hour + (this.now() - s.at) / 1000 / this.pace + 24) % 24, weather: s.weather, snow: s.snow ?? null };
  }
  setSky(hour, weather, snow = this.sky?.snow ?? null) {
    this.sky = { hour, at: this.now(), weather, snow };
    this.share();
  }

  // --- races
  /** Asks everybody to an event. o: { rivals, target, hour, weather, difficulty, bump } */
  callRace(event, o) {
    const id = () => Math.floor(this.random() * 1e9);
    this.reply = null;
    this.mine = { id: id(), event, until: this.now() + CALL, seed: id(), grid: null, start: 0, ...o };
    this.share();
    return this.mine;
  }
  /** Answers to our call: who said yes, who said no, and who could still answer. */
  answers() {
    const o = { yes: [], no: [], open: [] };
    for (const m of this.mates()) {
      const a = m.answer;
      if (a && a.to === this.id && a.id === this.mine?.id) (a.yes ? o.yes : o.no).push(m);
      else if (!['away', 'race', 'load'].includes(m.doing)) o.open.push(m);
    }
    return o;
  }
  /** Takes our call back. */
  cancel() {
    this.mine = null;
    if (this.race && !this.race.by) this.race = null;
    this.share();
  }
  /** Our answer to the call of member m. */
  answer(m, yes) {
    if (!m.call || m.call.grid) return false;
    if (yes && this.mine) this.mine = null;
    this.reply = [m.id, m.call.id, yes ? 1 : 2];
    this.share();
    return true;
  }
  answered(m) {
    return !!this.reply && this.reply[0] === m.id && this.reply[1] === m.call?.id;
  }
  /** Sends everybody who said yes to the grid. */
  go() {
    const c = this.mine;
    if (!c || c.grid) return;
    const yes = this.answers().yes.filter((m) => m.doing !== 'away');
    c.grid = [this.id, ...yes.map((m) => m.id)].slice(0, SEATS);
    c.rivals = Math.min(c.rivals, SEATS - c.grid.length);
    this.race = { call: c, by: null };
    this.share();
    this._tell('grid', c, null);
  }
  /** The call of a member as it is now, or null when there is none. */
  _call(m, c) {
    const old = m.call,
      same = old && c && old.id === c.id,
      now = this.now();
    m.call = c;
    if (old && !same) {
      if (this.race?.by === m && !this.race.at) {
        this.race = null; // still waiting for the lights: without its caller there is no race
        this._tell('callOff', m, old, 'race');
      } else if (!old.grid) this._tell('callOff', m, old, 'withdrawn');
    }
    if (!c) return;
    if (!same && !c.grid && !m.hidden && now < c.until + m.shift) this._tell('call', m, c);
    if (c.grid && !(same && old.grid)) {
      if (c.grid.includes(this.id) && this.reply?.[2] === 1 && this.answered(m) && !this.race) {
        this.race = { call: c, by: m };
        this._tell('grid', c, m);
      } else if (same) this._tell('callOff', m, c, 'started');
    }
    if (this.race?.by === m && this.race.call.id === c.id) this.race.call = c;
  }
  /** Seconds left to answer a call: that of member m, or our own. */
  left(m) {
    return Math.max(0, (m ? m.call.until + m.shift : (this.mine?.until ?? 0)) - this.now()) / 1000;
  }
  /** Seconds until the start of our race, below zero once it runs; null while people are still getting to the grid. */
  countdown() {
    const r = this.race;
    if (!r?.call.start) return null;
    // the clocks are compared until just before the start; later corrections would only make the race jump
    if (!r.fixed) {
      r.at = r.call.start + (r.by?.shift ?? 0);
      r.fixed = this.now() > r.at - 300;
    }
    return (r.at - this.now()) / 1000;
  }
  /** Whether a member is on the grid or on the course with us. */
  races(m) {
    return !!this.race && m.race?.id === this.race.call.id;
  }
  /** We are out of the race, finished or not. */
  endRace() {
    const r = this.race;
    this.race = this.reply = null;
    if (r && !r.by) this.mine = null;
    this.share();
  }

  /** Keeps everything moving; call it at least a few times a second. stage: how far we are in our race. */
  tick(stage = 0) {
    if (!this.code) return;
    const now = this.now();
    // the sky of whoever has been here longest is the sky of everybody
    const first = this.line()[0]?.m;
    if (first?.sky && first.low != null) {
      const s = first.sky,
        at = s.at + first.shift;
      if (
        !this.sky ||
        this.sky.weather !== s.weather ||
        this.sky.snow !== s.snow ||
        this.sky.hour !== s.hour ||
        Math.abs(this.sky.at - at) > 60
      ) {
        this.sky = { ...s, at };
        this._tell('sky');
      }
    }
    const c = this.mine;
    if (c && !c.grid) {
      const a = this.answers();
      if (!a.open.length || now > c.until) {
        if (a.yes.length) this.go();
        else {
          this.mine = null;
          this.share();
          this._tell('callOff', null, c, 'nobody');
        }
      }
    } else if (c && !c.start && this.race && stage >= STAGE.ready) {
      // we start the race once everybody stands on the grid; whoever takes too long starts late
      this.race.up ??= now;
      const late = c.grid.some((id) => {
        const m = this.members.get(id);
        return m && m.doing !== 'away' && m.answer?.id === c.id && !(m.race?.id === c.id && m.race.stage >= STAGE.ready);
      });
      if ((!late && now - this.race.up > 600) || now - this.race.up > LOADING) {
        c.start = now + LIGHTS;
        this.share();
      }
    }
    if (now - this.shared > 700) this.share();
  }
}

/** The list of convoys that anybody may join: on a hosted page those of everybody who has it open, between peers those of all players. */
export class Lobby {
  constructor(channel, entry) {
    this.ch = channel;
    this.kin = kin(entry);
    this.changed = () => {};
    channel.peer = () => this.changed();
  }
  /** Puts our convoy on the list, or takes it off. */
  show(code, drivers, name) {
    const t = code ? `${code}|${drivers}|${name}` : '';
    if (t === (this.t || '')) return;
    this.t = t;
    this.ch.set(
      code
        ? { convoy: code, drivers, driver: name, entry: this.kin, version: PROTO }
        : { convoy: null, drivers: null, driver: null, entry: null, version: null },
    );
  }
  /** Fetches the list, on a link where it does not come by itself. */
  look() {
    return this.ch.look?.();
  }
  /** Open convoys: { code, names of those who show it, drivers } */
  list() {
    const L = new Map();
    for (const d of this.ch.peers.values()) {
      if (!d || d.version !== PROTO || d.entry !== this.kin || typeof d.convoy !== 'string' || !CODE.test(d.convoy)) continue;
      const c = L.get(d.convoy) || { code: d.convoy, names: [], drivers: 1 };
      if (c.names.length < SEATS) c.names.push(cleanName(d.driver));
      c.drivers = Math.max(c.drivers, c.names.length, Number.isFinite(d.drivers) ? Math.min(SEATS, Math.round(d.drivers)) : 1);
      L.set(d.convoy, c);
    }
    return [...L.values()].sort((a, b) => b.drivers - a.drivers);
  }
  leave() {
    this.ch.leave();
  }
}
