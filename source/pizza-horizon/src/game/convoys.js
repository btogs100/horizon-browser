// Puts a convoy on the road: tells the others where our car is, shows theirs, shares the sky with them, and runs races together.
import { Convoy, Lobby } from '../net/convoy.js';
import { RoomLink } from '../net/link.js';
import { PeerLink, peerServer, serverText } from '../net/peer.js';
import { RemoteCars } from '../net/remote.js';
import { packCar, packRec, packAids, packRace, packRival, F, STAGE, SEATS, CODE } from '../net/codec.js';
import { TYPES } from './courses.js';
import { DEFAULT_LIVERY } from './liveries.js';
import { SLUG, HOME, PEERJS } from '../brand.js';
import { rate } from '../vehicle/physics.js';
import { wrapPi } from '../core/math.js';

/** One color for each friend on the map, in the lists and over the cars. Light enough to read on the road. */
const COLORS = ['#3fd6c6', '#ff8fbd', '#8fc0ff', '#ffb347', '#b7e36a', '#d3adff', '#ffe07a', '#ffffff'];
const WORDS = ['aspen', 'basil', 'crust', 'elk', 'finch', 'maple', 'olive', 'pepper', 'pinto', 'spruce', 'trout', 'yeast'];

export class Convoys {
  constructor(game, pace) {
    this.g = game;
    this.pace = pace;
    this.status = 'off'; // off, looking, ready, entering, in
    this.problem = null; // what went wrong last: a code of LinkError, 'address' or 'lost'
    this.link = this.lobby = this.c = null;
    this.S.open = false; // a convoy is only open to strangers when the player has just said so
    // the PeerJS server to use: the one from the invitation, the one the player has typed before, or '' for the usual one
    this.server = new URLSearchParams(location.search).get('peerjs') || this.S.peerjs;
    this.busy = false; // joining, or reading the list
    this.found = null; // open convoys, once the player has asked for them; 'silent' when nobody answered
    this.changed = () => {}; // the open menu page listens here
    this.stage = 0;
    this.last = { t: -1e9, x: 0, z: 0 };
    this.jump = 0;
    this.slots = new Map(); // cars waiting on the grid for the first word of their drivers
    this.invited = null;
    const look = () => {
      const code = decodeURIComponent(location.hash.slice(1)).toLowerCase();
      if (CODE.test(code) && code !== this.c?.code) this.invited = code;
    };
    look();
    window.addEventListener('hashchange', () => {
      look();
      this.invitation();
    });
  }
  /** Whether we are in a convoy. */
  get on() {
    return !!this.c?.code;
  }
  get S() {
    return this.g.settings.net;
  }
  /** The name the others see. Everybody starts out as the same driver, so that one gets a number. */
  name() {
    const n = this.g.p?.name;
    if (n && n !== 'Driver') return n;
    this.S.no ||= 10 + Math.floor(Math.random() * 90);
    return `Driver ${this.S.no}`;
  }
  _to(status, problem = null) {
    this.status = status;
    this.problem = problem;
    this.changed();
  }

  // --- finding each other
  /** Whether players connect straight to each other. On claude.ai they cannot: pages there may only use the room of that page. */
  get direct() {
    return !RoomLink.here();
  }
  /** Gets ready to meet other players. address: another PeerJS server, if the player has typed one. */
  async open(address = null) {
    if (this.link) return true;
    if (this.opening) return this.opening;
    const at = (address ?? this.server).trim(),
      server = at ? peerServer(at) : PEERJS;
    if (!server) {
      this._to('off', 'address');
      return false;
    }
    const l = (this.dialing = this.direct ? new PeerLink({ game: SLUG, server }) : new RoomLink());
    this._to('looking');
    this.opening = (async () => {
      try {
        await l.open();
        l.changed = (s) => this._line(s);
        this.link = l;
        if (address != null) this.server = this.S.peerjs = at;
        this.lobby = new Lobby(await l.join('lobby'), this.g.entry);
        this.lobby.changed = () => this.changed();
        this._to('ready');
        return true;
      } catch (e) {
        const had = this.link;
        this.link = this.lobby = null;
        if (had || this.direct) l.close();
        this._to('off', e.code === 'closed' ? null : e.code || 'unreachable');
        return false;
      }
    })();
    try {
      return await this.opening;
    } finally {
      this.opening = null;
    }
  }
  /** Changes our mind while it is still looking for the others. */
  stop() {
    if (this.busy) this.dialing?.close();
  }
  /** Hangs up when nobody needs the line: no convoy, no connections. The room of a hosted page costs nothing and stays. */
  rest() {
    const l = this.link;
    if (l?.kind !== 'peer' || this.on || this.busy) return;
    this.link = this.lobby = null;
    l.changed = () => {};
    l.close();
    if (this.status === 'ready') this._to('off', this.problem === 'lost' ? null : this.problem);
  }
  /** What went wrong, in words. */
  trouble() {
    const own = this.dialing?.server?.host;
    const T = {
      full: `That convoy is full. ${SEATS} drivers fit in one.`,
      refused: 'That did not work. Try again in a moment.',
      ...(this.direct
        ? {
            absent: 'This browser does not allow direct connections (WebRTC), and convoys need them.',
            unreachable: `The PeerJS server ${own ? `at ${own} ` : ''}does not answer. Check your internet connection, or try again in a minute.`,
            address: 'That is not an address. It looks like play.example.com or 192.168.1.20:9000.',
            silent: 'Nobody answers in that convoy right now. If your friends are in it, try again in a minute.',
            blocked:
              'The convoy is there, but your network and theirs do not let you connect directly. Another network often helps, like the hotspot of a phone.',
          }
        : { absent: 'Convoys here are for the people the owner of this page has invited, signed in to Claude.' }),
    };
    return T[this.problem] || 'The connection could not be made. It may work in a moment.';
  }
  _line(state) {
    const U = this.g.ui;
    if (state === 'lost') {
      this.problem = 'lost';
      if (this.on)
        U.toast('The connection is gone', 'Trying to get it back. You can keep driving.', { icon: 'convoy', kind: 'bad' });
    } else if (state === 'ready') {
      if (this.problem === 'lost' && this.on) U.toast('Connected again', null, { icon: 'convoy', kind: 'good' });
      this.problem = null;
    } else {
      this.link = this.lobby = null;
      this.status = 'off';
      this.problem = this.direct ? null : 'refused';
    }
    this.changed();
  }
  /** A new code: a word and three digits, easy to say on the phone. */
  _code() {
    const W = this.g.entry.convoy?.words || WORDS;
    return `${W[Math.floor(Math.random() * W.length)]}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;
  }
  /** Joins a convoy, or starts a new one without a code. Resolves with true when we are in. */
  join(code = null) {
    this.back = null;
    return this._join(code);
  }
  async _join(code) {
    if (this.busy) return false;
    if (this.on) this.leave();
    this.busy = true;
    try {
      if (!(await this.open())) return false;
      this._to('entering');
      const c = (this.c = new Convoy({ entry: this.g.entry, me: () => this._me(), pace: this.pace, on: this._listen() }));
      let n = 0;
      for (let i = 0; ; i++) {
        try {
          n = await c.enter(this.link, code || this._code(), undefined, !code);
        } catch (e) {
          if (code || e.code !== 'taken' || i > 5) throw e;
          continue; // somebody is already using this code
        }
        if (code || !n || i > 2) break;
        c._drop();
      }
      if (!n) c.setSky(this.g.w.engine.hour, this.g.w.engine.sky.weather, Math.round(this.g.story.snow()));
      this.S.last = c.code;
      this._hash(c.code);
      this._to('in');
      this._list();
      this.last.t = -1e9;
      const others = c.line().filter((q) => q.m);
      for (const q of others) this._color(q.m);
      this.g.ui.toast(
        `Convoy ${c.code}`,
        others.length
          ? `You are driving with ${others.map((q) => q.m.name).join(', ')}.`
          : code
            ? 'Nobody else is here yet.'
            : 'Give your friends the code, and they can join you.',
        { icon: 'convoy', kind: 'good', sec: 6 },
      );
      this.sky(true);
      this.g.store.dirty = true;
      return true;
    } catch (e) {
      this.c = null;
      this.busy = false;
      this.problem = e.code === 'closed' ? null : e.code || 'refused';
      this.rest();
      this._to(this.link ? 'ready' : 'off', this.problem);
      return false;
    } finally {
      this.busy = false;
      this.changed();
    }
  }
  leave() {
    this.back = null;
    if (this.on) this.c.leave();
  }
  /** We have lost the convoy, which can happen after a long break in the line: ask for our place again before giving up. */
  async _return(code) {
    const U = this.g.ui,
      mine = (this.back = {});
    U.toast('The connection is gone', 'Trying to get it back. You can keep driving.', { icon: 'convoy', kind: 'bad' });
    for (const ms of [1200, 3000, 7000]) {
      await new Promise((r) => setTimeout(r, ms));
      if (this.back !== mine) return; // the player has moved on
      if (!this.direct && !this.link) break;
      if (await this._join(code)) return;
      if (this.problem === 'full') break;
    }
    if (this.back === mine)
      U.toast('The convoy has ended', 'The connection was closed.', { icon: 'convoy', kind: 'bad', sec: 6 });
  }
  _clean() {
    this.S.open = false;
    this.cars?.clear();
    this.slots.clear();
    this.stage = 0;
    this.lobby?.show(null);
    this.c = null;
    this._hash('');
    this.g.ui.hud?.call(null);
    if (['free', 'hub'].includes(this.g.state)) this.g.story.sync(false); // back to our own gates and our own snow
    this.rest();
    this.link ? this._to('ready') : this._to('off', this.direct ? null : this.problem);
    if (this.g.state === 'free') this.g._stuck();
  }
  /** The code travels in the address, so a copied link brings people right into the convoy. */
  _hash(code) {
    this.invited = null;
    try {
      history.replaceState(history.state, '', location.pathname + location.search + (code ? '#' + code : ''));
    } catch (e) {
      if (code || location.hash) location.hash = code;
    }
  }
  /** The address to send to friends, or null when there is none that would work for them. */
  address() {
    const l = this.link;
    if (l?.kind !== 'peer' || !this.on) return null;
    const here = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname),
      u = new URL(here ? location.href : HOME);
    u.searchParams.delete('peerjs');
    if (l.server.host && l.server !== PEERJS) {
      if (!l.server.secure && u.protocol === 'https:') return null; // a page with a certificate may only talk to servers with one
      u.searchParams.set('peerjs', serverText(l.server));
    }
    u.hash = this.c.code;
    return u.href;
  }
  /** Shows our convoy to everybody, if the player wants that. */
  _list() {
    if (!this.on) return;
    const show = this.link?.kind === 'peer' ? this.S.open : this.S.listed;
    this.lobby?.show(show ? this.c.code : null, this.c.members.size + 1, this.name());
  }
  /** Asks for the open convoys of all players. That takes a short call to one of them, so it only happens when the player wants it. */
  async look() {
    if (this.busy) return;
    this.busy = true;
    try {
      if (!(await this.open())) return;
      await this.lobby.look();
      this.found = this.lobby.list();
      this.problem = null;
    } catch (e) {
      this.found = e.code === 'closed' ? null : 'silent';
    } finally {
      this.busy = false;
      this.rest();
      this.changed();
    }
  }
  /** Open convoys: on a hosted page those of everybody who has it open, otherwise what the last look has found. */
  listed() {
    const L = this.direct ? this.found : this.lobby?.list();
    return (Array.isArray(L) ? L : []).filter((l) => l.code !== this.c?.code);
  }
  /** Offers the convoy from the link, once the player is somewhere they can say yes. */
  invitation() {
    const G = this.g,
      code = this.invited;
    if (!code || !['free', 'hub'].includes(G.state) || !G.p?.cars.length || G.ui.layers.some((l) => l.invite)) return;
    this.invited = null;
    G.ui.invite(code, () => this.join(code));
  }

  // --- who we are and who they are
  _me() {
    const G = this.g,
      r = G.rec(),
      key = JSON.stringify([r.id, r.upgrades, r.tune, r.livery]);
    if (key !== this.recKey) {
      this.recKey = key;
      this.pack = packRec(r);
    }
    const D = { free: 'free', race: 'race', paused: 'race', load: 'load', photo: 'photo' };
    return {
      name: this.name(),
      car: this.pack,
      suit: G.p.suit,
      horn: G.p.horn,
      aids: packAids(G.assists()),
      doing: document.hidden ? 'away' : D[G.state] || 'menu',
    };
  }
  _color(m) {
    if (m.color) return;
    const used = new Set([...this.c.members.values()].map((q) => q.color));
    m.color = COLORS.find((c) => !used.has(c)) || COLORS[0];
  }
  _listen() {
    const G = this.g,
      U = G.ui;
    return {
      joined: (m, before) => {
        this._color(m);
        if (!before && this.status === 'in') {
          U.toast(
            `${m.name} joined the convoy`,
            m.same ? null : 'They have another version of the game, so you cannot see each other on the road.',
            {
              icon: 'convoy',
              kind: 'good',
            },
          );
          G.audio.play('gate', { ui: 1, gain: 0.7 });
        }
        this._list();
        this.changed();
      },
      left: (m) => {
        U.toast(`${m.name} left the convoy`, null, { icon: 'convoy' });
        this._list();
        this.changed();
      },
      said: (m, text) => {
        U.toast(m.name, text, { icon: 'chat', sec: 4 });
        G.audio.play('hover', { ui: 1, gain: 1 });
      },
      sky: () => this.sky(),
      call: (m, c) => {
        G.audio.play('lap', { ui: 1 });
        const where = `${c.event.name}, ${TYPES[c.event.type].name.toLowerCase()}`;
        if (G.state === 'free') return this.changed(); // the card on the road says it all
        if (['race', 'photo', 'load', 'paused'].includes(G.state))
          U.toast(`${m.name} calls a race`, `${where}. You can join when you are back on the road.`, { icon: 'flag', sec: 7 });
        else this.dialog = U.raceCall(m, c);
        this.changed();
      },
      callOff: (m, c, why) => {
        this.dialog?.();
        this.dialog = null;
        if (why === 'nobody') U.toast('No race this time', 'Nobody answered the call.', { icon: 'flag' });
        else if (why === 'race') {
          U.toast('The race is off', `${m.name} left before the start.`, { icon: 'flag', kind: 'bad', sec: 6 });
          G.convoyOff();
        } else if (why === 'withdrawn' && !m.hidden) U.toast(`${m.name} took the call back`, c.event.name, { icon: 'flag' });
        this.changed();
      },
      grid: (c) => {
        this.dialog?.();
        this.dialog = null;
        this._stage(STAGE.loading);
        G.convoyRace(c);
        this.changed();
      },
      gone: (why) => {
        this._clean();
        G.convoyOff(); // a race that already runs goes on without the others
        if (why !== 'left') this._return(this.S.last);
      },
    };
  }
  /** Everybody in the convoy for the lists: us first. */
  people() {
    if (!this.on) return [];
    const me = this.g.me();
    return this.c.line().map((q) =>
      q.me
        ? { me: true, id: q.id, name: this.name(), color: '#f5b82e', doing: this._me().doing }
        : {
            id: q.id,
            m: q.m,
            name: q.m.name,
            color: q.m.color,
            doing: q.m.doing,
            same: q.m.same,
            hidden: q.m.hidden,
            car: q.m.rec && this.g.entry.cars.find((c) => c.id === q.m.rec.id),
            at: q.m.car && {
              x: q.m.car.x,
              z: q.m.car.z,
              yaw: Math.atan2(
                2 * (q.m.car.q[0] * q.m.car.q[2] + q.m.car.q[1] * q.m.car.q[3]),
                1 - 2 * (q.m.car.q[0] ** 2 + q.m.car.q[1] ** 2),
              ),
            },
            dist: q.m.car ? Math.hypot(q.m.car.x - me.x, q.m.car.z - me.z) : null,
          },
    );
  }
  hide(m, on) {
    m.hidden = on;
    this.changed();
  }
  say(i) {
    if (!this.c?.say(i)) return false;
    this.g.audio.play('click', { ui: 1 });
    return true;
  }
  /** Takes us to a friend: onto the road a little behind them. */
  visit(q) {
    const G = this.g,
      r = G._road(q.at.x, q.at.z, q.at.yaw);
    G.travel({ x: r.x - Math.sin(r.yaw) * 16, z: r.z - Math.cos(r.yaw) * 16, yaw: r.yaw, name: `To ${q.name}` }, 0);
  }

  // --- one sky
  /** Brings hour and weather in line with the convoy; `now` without waiting for the sun to travel. */
  sky(now = false) {
    const s = this.c?.skyNow(),
      E = this.g.w?.engine;
    if (!s || !E || this.c.race || !['free', 'hub'].includes(this.g.state)) return;
    if (now || this.g.state === 'hub') {
      E.hour = s.hour;
      E.sky.envT = -99;
    }
    if (E.sky.weather !== s.weather) E.sky.setWeather(s.weather, now);
    this.g.story.sync(now);
  }
  /** Height of the snow line for everybody in the convoy, or null. */
  get snow() {
    return this.on ? (this.c.skyNow()?.snow ?? null) : null;
  }
  /** The hour for the next frame while driving around. */
  hour(h, dt) {
    const s = this.c.skyNow();
    if (!s) return h;
    const d = (wrapPi(((s.hour - h) * Math.PI) / 12) * 12) / Math.PI;
    return (h + Math.sign(d) * Math.min(Math.abs(d), dt * 1.6 + 1e-9) + 24) % 24;
  }
  /** Only one computer rolls the dice for the weather. True when it is this one. */
  weather(id) {
    if (id === undefined) return !this.on || this.c.keeper;
    if (this.on) this.c.setSky(this.c.skyNow()?.hour ?? this.g.w.engine.hour, id);
    return true;
  }

  // --- races
  /** Calls everybody to an event. o: { fill: rivals in the empty places, bump } */
  call(event, o) {
    const G = this.g,
      n = this.c.mates().length + 1,
      heat = [rate(G.w.spec(G.rec())), ...this.c.mates().map((m) => rate(G.w.spec(m.rec)))],
      slot = G.slotFor(event);
    this.S.fill = o.fill;
    this.S.bumpRace = o.bump;
    this.c.callRace(event, {
      rivals: o.fill ? Math.max(0, TYPES[event.type].grid + 1 - n) : 0,
      target: Math.round(heat.reduce((a, b) => a + b, 0) / heat.length),
      hour: slot ? slot.hour : event.hour,
      weather: (slot ? slot.weather : event.weather) || 'clear',
      difficulty: G.settings.drive.difficulty,
      bump: o.bump,
    });
    this.changed();
  }
  /** The call that waits for an answer of ours, if any: { m, call, left, said } */
  calling() {
    if (!this.on || this.c.race) return null;
    for (const m of this.c.mates()) {
      const c = m.call;
      if (!c || c.grid) continue;
      const left = this.c.left(m),
        said = this.c.answered(m) ? this.c.reply[2] : 0;
      if (left > 0 && said !== 2) return { m, call: c, left, said };
    }
    return null;
  }
  answer(m, yes) {
    this.c.answer(m, yes);
    this.g.audio.play(yes ? 'gate' : 'back', { ui: 1 });
    this.changed();
  }
  _stage(n) {
    this.stage = n;
    this.last.t = -1e9; // say so right away
  }
  /** What a Race needs to know about the drivers on other computers. */
  race(call) {
    const C = this.c,
      R = C.race;
    this.slots.clear();
    // reports are a little old; on the way to the finish that would be a few meters too many for whoever looks at the list
    const now = (p, car, m) =>
      p.time || !car ? p : { ...p, dist: p.dist + Math.min(0.5, C.age(m)) * Math.hypot(car.vx, car.vz) };
    const drivers = call.grid.map((id) => {
      if (id === C.id) return { me: true };
      const m = C.members.get(id);
      if (!m) return { gone: true };
      let seen = false;
      return {
        key: id,
        name: m.name,
        color: m.color,
        race: () => {
          if (!C.members.has(id)) return null;
          if (m.race?.id === call.id) {
            seen = true;
            return now(m.race, m.car, m);
          }
          return seen ? null : { gate: 0, dist: -1e4, time: 0 }; // still on the way to the grid
        },
      };
    });
    return {
      grid: drivers,
      rivals: call.rivals,
      target: call.target,
      drives: !R.by,
      sync: () => (R.fixed ? (R.at - C.now()) / 1000 : C.race === R ? C.countdown() : null),
      car: (key) => this.cars.car(key),
      rival: (k) => {
        const r = R.by?.rivals?.[k];
        return r ? now(r.race, r, R.by) : R.at && C.now() - R.at > 4000 ? null : { gate: 0, dist: -1e4, time: 0 };
      },
      stand: (key, make, s) => {
        const m = C.members.get(key),
          h = s.yaw / 2,
          G = this.g.w.engine.ground;
        const car = {
          x: s.x,
          y: G.height(s.x, s.z, s.y) + 0.5,
          z: s.z,
          q: [0, Math.sin(h), 0, Math.cos(h)],
          vx: 0,
          vy: 0,
          vz: 0,
          wx: 0,
          wy: 0,
          wz: 0,
          steer: 0,
          throttle: 0,
          brake: 0,
          flags: F.solid,
          dents: [0, 0, 0, 0],
        };
        const o = { car, age: 0, rev: m ? m.look : 1, solid: false, pin: true, make: make || (() => this._make(m)) };
        this.slots.set(key, o);
        this.cars.drop(key);
        return this.cars.show(key, o, 1 / 60);
      },
    };
  }
  ready() {
    this._stage(STAGE.ready);
  }
  started() {
    this._stage(STAGE.racing);
  }
  finished() {
    this._stage(STAGE.done);
  }
  /** The player is out of the race. */
  raceOver() {
    this.stage = 0;
    this.slots.clear();
    this.c?.endRace();
    this.last.t = -1e9;
    this.sky(true);
  }

  // --- every frame
  /** Runs before the world moves. sim: how much it is going to move; 0 while a menu is open. */
  frame(dt, sim) {
    if (!this.on) return;
    const G = this.g;
    this.cars ||= new RemoteCars(G.w);
    this.cars.gone = (key) => this._layer(key, false);
    this.c.tick(this.stage);
    if (!this.on || !G.w.player) return; // the convoy may have ended just now
    this._send();
    if (sim > 0) this._show(dt);
  }
  _send() {
    const G = this.g,
      P = G.w.player,
      v = P.veh,
      C = this.c,
      L = this.last,
      S = G.state,
      now = C.now();
    const live = (S === 'free' || S === 'race' || S === 'results') && !document.hidden,
      since = now - L.t;
    if (since < (live && v.speed > 0.3 ? 64 : 300)) return;
    if (Math.hypot(v.x - L.x, v.z - L.z) > (v.speed * Math.min(since, 2000)) / 1000 + 6) this.jump ^= F.jump;
    Object.assign(L, { t: now, x: v.x, z: v.z });
    // nobody bumps into a car whose driver is looking at something else
    this.solid =
      !document.hidden && P.ghost <= 0 && ((S === 'free' && this.S.bump) || (S === 'race' && !!C.race && C.race.call.bump));
    const flags =
      this.jump |
      (this.solid ? F.solid : 0) |
      (P.input.hand > 0.3 ? F.hand : 0) |
      (P.view.head > 0.5 ? F.lights : 0) |
      (now < (this.hornT || 0) ? F.horn : 0);
    const still = { x: v.x, y: v.y, z: v.z, q: v.q, damage: v.damage, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 },
      R = G.race?.o.convoy ? G.race : null;
    C.report(
      packCar(live ? v : still, live ? P.input : {}, flags, now),
      C.race && this.stage
        ? packRace(C.race.call.id, this.stage, R?.me?.gate || 0, R?.me?.dist || 0, R?.me?.done ? R.me.time : 0)
        : null,
      R && !C.race?.by ? R.runners.filter((r) => r.own).map(packRival) : null,
    );
  }
  /** The page went out of sight, or came back: the others should know at once. */
  seen() {
    if (!this.on || !this.g.w?.player) return;
    this.last.t = -1e9;
    this._send();
    this.c.share();
  }
  honk() {
    this.hornT = (this.c?.now() || 0) + 380;
  }
  _show(dt) {
    const C = this.c,
      R = C.race,
      G = this.g;
    for (const m of C.mates()) {
      const slot = R && this.slots.get(m.id);
      if (slot && !(C.races(m) && m.race.stage >= STAGE.ready)) {
        this.cars.show(m.id, slot, dt); // their place on the grid is kept for them
        continue;
      }
      if (!m.car) continue;
      this.slots.delete(m.id);
      // cars touch when both are in the same race, or both are just driving around
      const together = R ? C.races(m) : !m.race;
      const c = this.cars.show(
        m.id,
        {
          car: m.car,
          age: C.age(m),
          rev: m.look,
          solid: this.solid && together && !!(m.car.flags & F.solid),
          pin: !!R && together,
          make: () => this._make(m),
        },
        dt,
      );
      const horn = !!(m.car.flags & F.horn);
      if (c && horn && !m.honks) G.honk(m.horn, c.veh);
      m.honks = horn;
    }
    if (R?.by)
      for (const [key, o] of this.slots) {
        if (!key.startsWith('rival')) continue;
        const r = R.by.rivals?.[+key.slice(5)];
        const c = r
          ? this.cars.show(key, { ...o, car: r, age: C.age(R.by), solid: this.solid && R.by.doing !== 'away' }, dt)
          : !R.at || C.now() - R.at < 4000
            ? this.cars.show(key, o, dt)
            : null;
        if (c) c.view.head = G.w.lights ?? 0;
      }
    this.cars.sweep();
  }
  /** The car of a member as a real car of this world, in their paint. */
  _make(m) {
    const G = this.g,
      A = G.w.assets,
      car = G.entry.cars.find((c) => c.id === m.rec.id),
      L = { ...DEFAULT_LIVERY, ...m.rec.livery };
    const wrap = L.pattern !== 'none' || L.decals.length ? this._layer(m.id, true) : -1;
    if (wrap >= 0) A.mate(wrap, car.model, L);
    return {
      spec: G.w.spec(m.rec),
      look: {
        model: car.model,
        paint: L.paint,
        finish: L.finish,
        wrap,
        set: wrap >= 0 ? 'mate' : 'fleet',
        rim: L.rim || '#ffffff',
        suit: m.suit,
      },
      cg: car.phys.cgH,
      aids: m.aids,
      sound: car,
    };
  }
  _layer(id, take) {
    const L = (this.layers ||= Array(SEATS).fill(null));
    const i = L.indexOf(id);
    if (!take) {
      if (i >= 0) L[i] = null;
      return -1;
    }
    if (i >= 0) return i;
    const free = L.indexOf(null);
    if (free >= 0) L[free] = id;
    return free;
  }
  /** Friends on the road right now, for the name tags: { name, color, x, y, z, note } */
  tags() {
    const L = [],
      C = this.c;
    if (!this.on || !this.S.tags) return L;
    for (const m of C.mates()) {
      const c = this.cars?.car(m.id);
      if (!c) continue;
      const note =
        C.now() - m.saidAt < 5000
          ? m.phrase
          : C.now() - (m.car?.got ?? 0) > 2500 && m.doing !== 'away'
            ? 'no signal'
            : {
                menu: 'in the menu',
                photo: 'taking a photo',
                away: 'away',
                load: 'on the way',
                race: C.race && C.races(m) ? null : 'in an event',
              }[m.doing] || null;
      L.push({
        id: m.id,
        name: m.name,
        color: m.color,
        x: c.rx,
        y: c.ry + c.view.M.tall + 0.55,
        z: c.rz,
        said: C.now() - m.saidAt < 5000,
        note,
      });
    }
    return L;
  }
}
