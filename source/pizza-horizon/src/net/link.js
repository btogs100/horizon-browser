// The wire between the computers of a convoy. A link has named channels. On a channel every member keeps one small object of their own and
// hears the objects of everybody else, so a message that gets lost never matters for long: the next one says how things are now.
// Two kinds of link: the room that claude.ai gives to a page it hosts, and the relay server that comes with this project (server/convoy.mjs).

export class LinkError extends Error {
  /** code: 'absent' (no rooms here), 'unreachable' (no server answers), 'refused' (the server or claude.ai says no), 'full' */
  constructor(code, text = code) {
    super(text);
    this.code = code;
  }
}
/** What a channel tells its owner: peer(id, data) when a member arrives or changes, peer(id, null) when one leaves, ended(code) when it is over. */
class Channel {
  constructor(link, name) {
    this.link = link;
    this.name = name;
    this.peers = new Map();
    this.peer = () => {};
    this.ended = () => {};
  }
  _put(id, data) {
    this.peers.set(id, data);
    this.peer(id, data);
  }
  _drop(id) {
    if (this.peers.delete(id)) this.peer(id, null);
  }
}
/** Shared by both links: `state` is 'ready' or 'lost', and changed() hears about it. */
class Link {
  constructor() {
    this.id = null;
    this.state = 'closed';
    this.changed = () => {};
  }
  _to(state) {
    if (this.state === state) return;
    this.state = state;
    this.changed(state);
  }
}

// --- the room of a page hosted on claude.ai
// Everybody who has the page open is in one room, and each of them shows the others one object. All channels live in that object, each
// under a name of its own. (There are also rooms with a name, but not every page may use them, and friends would miss each other.)
export class RoomLink extends Link {
  static here = () => typeof window !== 'undefined' && typeof window.claude?.use === 'function';
  kind = 'room';
  stay = 6000; // how long somebody whose line broke keeps their place, in milliseconds
  constructor() {
    super();
    this.rooms = new Map();
    this.here = new Map(); // what the others show, by id
    this.gone = new Map(); // timers of those who were here a moment ago
  }
  async open() {
    let slow;
    const late = new Promise((r) => (slow = setTimeout(r, 75000, null)));
    const room = await Promise.race([window.claude.use('room'), late]).finally(() => clearTimeout(slow));
    if (!room) throw new LinkError('absent');
    this.room = room;
    await new Promise((ok, no) => {
      let on = false;
      const t = setTimeout(() => fail('refused'), 25000),
        look = () => {
          if (!on || !this.id) return; // connected, and we know who we are
          clearTimeout(t);
          this._to('ready');
          ok();
        },
        fail = (code, text) => {
          clearTimeout(t);
          this._end(code);
          no(new LinkError(code, text));
        };
      this.stops = [
        room.onConnection(
          (yes) => {
            on = yes;
            clearTimeout(this.wait);
            if (yes) look();
            else if (this.state === 'ready') this.wait = setTimeout(() => this._to('lost'), 2500); // short breaks are normal here
          },
          (e) => fail(e?.code === 'not_granted' ? 'absent' : 'refused', e?.code),
        ),
        room.onPeers(({ peers }) => {
          this._hear(peers);
          look();
        }),
      ];
    });
    return this;
  }
  _hear(peers) {
    const now = new Set();
    for (const p of peers) {
      if (p.kind !== 'viewer') continue;
      if (p.sameTab) {
        this.id = p.peer;
        continue;
      }
      now.add(p.peer);
      clearTimeout(this.gone.get(p.peer));
      this.gone.delete(p.peer);
      if (this.here.get(p.peer) === p.presence) continue; // who has not changed keeps the same object
      this.here.set(p.peer, p.presence);
      for (const c of [...this.rooms.values()]) c._hear(p.peer, p.presence);
    }
    for (const id of this.here.keys())
      if (!now.has(id) && !this.gone.has(id))
        this.gone.set(
          id,
          setTimeout(() => {
            this.gone.delete(id);
            this.here.delete(id);
            for (const c of [...this.rooms.values()]) c._forget(id);
          }, this.stay),
        );
  }
  async join(name) {
    const c = new RoomChannel(this, name);
    this.rooms.set(name, c);
    for (const [id, d] of this.here) c._hear(id, d);
    return c;
  }
  _show(key, data) {
    this.room.presence({ [key]: data }).catch(() => {
      /* the next report replaces this one anyway */
    });
  }
  _end(code) {
    clearTimeout(this.wait);
    for (const f of this.stops || []) f();
    for (const t of this.gone.values()) clearTimeout(t);
    this.gone.clear();
    const R = [...this.rooms.values()];
    this.rooms.clear();
    this._to('closed');
    for (const c of R) c.ended(code);
  }
  close() {
    for (const c of [...this.rooms.values()]) c.leave();
    this._end('closed');
  }
}
class RoomChannel extends Channel {
  constructor(link, name) {
    super(link, name);
    this.key = name.replace(/[^a-z0-9]/g, '_');
    this.own = {};
    this.last = new Map(); // what was heard last, as text
  }
  _hear(id, all) {
    const d = all[this.key];
    if (!d || typeof d !== 'object') return this._forget(id);
    const t = JSON.stringify(d);
    if (this.last.get(id) === t) return;
    this.last.set(id, t);
    this._put(id, d);
  }
  _forget(id) {
    this.last.delete(id);
    this._drop(id);
  }
  set(patch) {
    for (const k in patch) patch[k] === null ? delete this.own[k] : (this.own[k] = patch[k]);
    this.link._show(this.key, Object.keys(this.own).length ? { ...this.own } : null);
  }
  leave() {
    if (this.link.rooms.delete(this.name)) this.link._show(this.key, null);
  }
}

// --- the project's own relay server
const PORT = 8480,
  FLUSH = 45;
/** Turns what somebody typed ("192.168.1.20", "play.example.com", "https://...") into the address of a relay. */
export function relayUrl(text, page = globalThis.location) {
  let t = String(text || '').trim();
  if (!t) return null;
  const plain = !/^[a-z]+:\/\//i.test(t),
    secure = page?.protocol === 'https:';
  if (plain) t = `${secure ? 'wss' : 'ws'}://${t}`;
  let u;
  try {
    u = new URL(t.replace(/^http/i, 'ws'));
  } catch (e) {
    return null;
  }
  if (!/^wss?:$/.test(u.protocol)) return null;
  if (plain && !u.port && !secure) u.port = String(PORT);
  if (u.pathname === '/') u.pathname = '/convoy';
  return u.href;
}
/** Where to look for a relay: the address in the link, or else the one used last time, the server that sent this page, and this computer. */
export function relays(saved, fixed, page = globalThis.location) {
  const link = relayUrl(new URLSearchParams(page.search).get('server'), page);
  if (link) return [link];
  const web = /^https?:$/.test(page.protocol),
    L = [saved, fixed];
  if (web) L.push(`${page.protocol}//${page.host}`);
  if (page.protocol !== 'https:') L.push(`${web ? page.hostname : 'localhost'}:${PORT}`);
  return [...new Set(L.map((a) => relayUrl(a, page)).filter(Boolean))];
}
/**
 * Tries several links at once, listed from the best to the last resort. A later one only wins when those before it fail, or still say nothing
 * a moment after it has answered: friends who open the same page have to end up on the same server.
 */
export function firstOf(links, patience, head = 1200) {
  return new Promise((ok, no) => {
    const L = links.map((link) => ({ link, state: 'open', code: null }));
    let late = null,
      done = false;
    const look = (hurry) => {
      if (done) return;
      const i = L.findIndex((q) => q.state === 'ready');
      if (i < 0) {
        if (L.some((q) => q.state === 'open')) return;
        done = true;
        no(new LinkError(L.map((q) => q.code).find((c) => c && c !== 'unreachable') || 'unreachable'));
      } else if (hurry || L.slice(0, i).every((q) => q.state === 'failed')) {
        done = true;
        clearTimeout(late);
        for (const q of L) if (q !== L[i]) q.link.close();
        ok(L[i].link);
      } else late ||= setTimeout(() => look(true), head);
    };
    for (const q of L)
      q.link.open(patience).then(
        () => {
          q.state = 'ready';
          look();
        },
        (e) => {
          q.state = 'failed';
          q.code = e.code;
          look();
        },
      );
  });
}
export class SocketLink extends Link {
  kind = 'relay';
  constructor(url) {
    super();
    this.url = url;
    this.rooms = new Map();
    // the same key after a reconnect means the same member
    this.key = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    this.tries = 0;
  }
  open(patience = 6000) {
    return new Promise((ok, no) => {
      this.first = { ok, no: (code) => no(new LinkError(code)) };
      this.late = setTimeout(() => this._fail('unreachable'), patience);
      this._dial();
    });
  }
  _fail(code) {
    const f = this.first;
    this.first = null;
    clearTimeout(this.late);
    this.dead = true;
    this.ws?.close();
    if (f) return f.no(code);
    // it did work for a while, so whoever is using it has to know
    const R = [...this.rooms.values()];
    this.rooms.clear();
    this._to('closed');
    for (const r of R) r.ended(code);
  }
  _dial() {
    let ws;
    try {
      ws = this.ws = new WebSocket(this.url);
    } catch (e) {
      return this._fail('unreachable');
    }
    ws.onopen = () => ws.send(JSON.stringify(['hi', 1, this.key]));
    ws.onmessage = (e) => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (err) {
        return;
      }
      if (Array.isArray(m) && ws === this.ws) this._hear(m);
    };
    ws.onclose = () => {
      if (ws !== this.ws || this.dead) return;
      if (this.first) return this._fail('unreachable');
      this._to('lost');
      this.retry = setTimeout(() => this._dial(), Math.min(8000, 700 * 1.7 ** this.tries++));
    };
  }
  _hear([what, a, b, c]) {
    const room = this.rooms.get(a);
    if (what === 'hi') {
      this.id = String(a);
      this.home = typeof b === 'string' && /^https?:\/\//.test(b) ? b : null; // where friends find the same game, when the relay knows
      this.tries = 0;
      clearTimeout(this.late);
      for (const r of this.rooms.values()) this._send(['join', r.name, r.own]);
      this._to('ready');
      this.first?.ok(this);
      this.first = null;
    } else if (what === 'room' && room && Array.isArray(b)) {
      const here = new Set();
      for (const [id, data] of b) {
        here.add(id);
        room._put(id, data);
      }
      const missing = [...room.peers.keys()].filter((id) => !here.has(id));
      if (missing.length) {
        // we are back after a break; the others may need a moment longer
        room.back = new Set(missing);
        setTimeout(() => {
          for (const id of room.back) room._drop(id);
          room.back.clear();
        }, 9000);
      }
      room.joined?.ok(room);
      room.joined = null;
    } else if (what === 'set' && room) {
      room.back?.delete(b);
      const now = { ...room.peers.get(b), ...c };
      for (const k in now) if (now[k] === null) delete now[k];
      room._put(b, now);
    } else if (what === 'gone' && room) room._drop(b);
    else if (what === 'no') {
      if (!a) return this._fail('refused');
      this.rooms.delete(a);
      if (room?.joined) room.joined.no(new LinkError(b === 'full' ? 'full' : 'refused'));
      else room?.ended(b);
    }
  }
  _send(m) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m));
  }
  join(name) {
    const r = new SocketChannel(this, name);
    this.rooms.set(name, r);
    return new Promise((ok, no) => {
      r.joined = { ok, no };
      setTimeout(() => {
        if (!r.joined) return;
        this.rooms.delete(name);
        no(new LinkError('refused'));
      }, 8000);
      this._send(['join', name, r.own]);
    });
  }
  /** Sends what changed since the last time, all channels at once, and waits while the line is busy. */
  _flush() {
    this.timer = null;
    if (this.ws?.bufferedAmount > 32000) {
      this.timer = setTimeout(() => this._flush(), 120);
      return;
    }
    for (const r of this.rooms.values())
      if (r.news) {
        this._send(['set', r.name, r.news]);
        r.news = null;
      }
  }
  close() {
    this.dead = true;
    clearTimeout(this.retry);
    clearTimeout(this.timer);
    this.rooms.clear();
    this.ws?.close(1000);
    this._to('closed');
  }
}
class SocketChannel extends Channel {
  own = {};
  news = null;
  set(patch) {
    for (const k in patch) patch[k] === null ? delete this.own[k] : (this.own[k] = patch[k]);
    this.news = { ...this.news, ...patch };
    this.link.timer ||= setTimeout(() => this.link._flush(), FLUSH);
  }
  leave() {
    this.link.rooms.delete(this.name);
    this.link._send(['leave', this.name]);
  }
}
