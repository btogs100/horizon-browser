// Convoys straight from player to player, over lines made with PeerJS (https://peerjs.com). A PeerJS server only introduces the players: it
// knows who answers to which name, and passes on the first messages two browsers need to find a way to each other. Everything about the game
// travels on the direct lines after that, and no server of ours is needed.
//
// The code of a convoy gives its door a name, such as "chiko-horizon-cv1-banksia-417". Only one computer at a time can answer to a name, and
// that is all the order there is:
// - Whoever gets the name is the first one here, and keeps the door.
// - Whoever finds it taken knocks. The doorkeeper tells the others, and each of them calls the newcomer, so everybody has a line to everybody.
// - When the doorkeeper goes, the next member takes the name.
// Some networks do not let a direct line through. Then a member who can reach both sides passes their words on.
import { Link, Channel, LinkError } from './link.js';

const NAME = 12000, // patience with the PeerJS server, in milliseconds
  CALL = 12000, // patience with a line that is being made
  BEAT = 2000, // every line carries a sign of life this often
  SILENT = 8000, // a line without one is cut after this long, unless the browser still reaches the other computer
  STUCK = 30000, // in that case the page over there is only busy, but not for longer than this
  STAY = 7000, // how long somebody we have lost every line to keeps their place
  FLUSH = 45,
  BIG = 40000, // nothing we say is longer
  MANY = 500, // nor does anybody have this much to say between two looks at the clock, and that several times in a row
  ID = /^[0-9a-f]{20}$/,
  KEY = /^[a-z]{1,12}$/i;

const isObject = (o) => !!o && typeof o === 'object' && !Array.isArray(o),
  isId = (s) => typeof s === 'string' && ID.test(s);
const read = (text) => {
  if (typeof text !== 'string' || text.length > BIG) return null;
  try {
    const m = JSON.parse(text);
    return Array.isArray(m) ? m : null;
  } catch (e) {
    return null;
  }
};
/** What somebody shows, after some news about it. null takes a thing away. */
const change = (old, news) => {
  const o = { ...old };
  for (const k of Object.keys(news)) {
    if (!KEY.test(k)) continue;
    if (news[k] === null) delete o[k];
    else o[k] = news[k];
  }
  return o;
};

/** Turns what somebody typed ("192.168.1.20", "https://play.example.com/friends") into PeerJS options for that server, or null. */
export function peerServer(text, page = globalThis.location) {
  const t = String(text || '').trim();
  if (!t) return null;
  const plain = !/^[a-z]+:\/\//i.test(t),
    safe = page?.protocol === 'https:';
  let u;
  try {
    u = new URL(plain ? `${safe ? 'https' : 'http'}://${t}` : t.replace(/^ws/i, 'http'));
  } catch (e) {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || !/^(\[[0-9a-f:.]+\]|[a-z0-9-]+(\.[a-z0-9-]+)*)$/i.test(u.hostname)) return null;
  const secure = u.protocol === 'https:';
  return { host: u.hostname, port: +u.port || (secure ? 443 : plain ? 9000 : 80), path: u.pathname, secure };
}
/** The other way round: an address that peerServer() understands. */
export const serverText = (s) => `${s.secure ? 'https' : 'http'}://${s.host}:${s.port}${s.path || '/'}`;

/** A name of ours on the PeerJS server, under which others can call us. When the line to that server breaks, it asks for the name again. */
class Name {
  here = false; // the server knows us by this name at the moment
  over = false;
  tries = 0;
  fail = () => {};
  rings = (conn) => conn.close(); // somebody calls
  lost = () => {}; // somebody else got the name while we were away
  /** `open` resolves once the name is ours. It fails with 'taken', 'unreachable', 'absent' (no WebRTC here) or 'closed'. */
  constructor(link, id) {
    this.link = link;
    this.id = id;
    link.names.add(this);
    this.open = new Promise((ok, no) => {
      let had = false;
      const p = (this.peer = new link.Peer(id, { debug: 0, ...link.server }));
      const late = link.in(NAME, () => fail('unreachable'));
      const fail = (this.fail = (code) => {
        link.stop(late);
        if (had) return;
        no(new LinkError(code));
        this.free();
      });
      p.on('open', () => {
        if (this.over) return;
        link.stop(late);
        this.here = had = true;
        this.tries = 0;
        ok(this);
      });
      p.on('connection', (c) => this.rings(c));
      p.on('error', (e) => {
        if (!had) fail({ 'unavailable-id': 'taken', 'browser-incompatible': 'absent' }[e.type] || 'unreachable');
        else if (e.type === 'unavailable-id') {
          this.free();
          this.lost();
        } else if (e.type === 'peer-unavailable') link._nobody(String(e.message));
      });
      p.on('disconnected', () => {
        this.here = false;
        if (!had || this.over) return;
        // the lines to other players live on without the server; only newcomers need it
        this.again = link.in(Math.min(20000, 700 * 2 ** this.tries++), () => {
          if (!this.over && p.disconnected && !p.destroyed) p.reconnect();
        });
      });
    });
    this.open.catch(() => {}); // whoever waits for it hears about it
  }
  /** Gives the name back at once. The lines made under it stay for a moment longer, so that a goodbye gets out. */
  free() {
    if (this.over) return;
    this.over = true;
    this.here = false;
    this.link.names.delete(this);
    this.fail('closed');
    this.link.stop(this.again);
    this.peer?.disconnect();
    this.link.in(500, () => this.peer?.destroy());
  }
}

/** A line to one other computer. */
class Line {
  id = null; // who is at the other end; known from their hello
  up = false; // that hello has arrived
  hello = false; // ours is out
  gone = false;
  met = false; // the other computer has answered, whether or not a line came of it
  no = null; // why we do not let them in
  keeps = false; // they keep the door
  load = 0; // messages since we last looked
  flood = 0; // how many times in a row that were too many
  knows = new Set(); // whom they have a line to
  wants = new Set(); // whose words we pass on to them
  asked = new Set(); // whose words they pass on to us
  words = new Map(); // what everybody shows, as far as we have heard it on this line
  last = new Map(); // the number of the last quick message, by sender
  constructor(group, conn) {
    this.group = group;
    this.conn = conn;
    this.born = this.heard = group.link.now();
    group.lines.add(this);
    conn.on('open', () => this._hello());
    conn.on('data', (text) => this._hear(read(text)));
    conn.on('close', () => this.cut());
    conn.on('error', () => this.cut());
  }
  /** Whether the browser still reaches the other computer, even if its page says nothing. */
  get linked() {
    return ['connected', 'completed'].includes(this.conn.peerConnection?.iceConnectionState);
  }
  _hello() {
    if (this.gone) return;
    const G = this.group;
    this.met = this.hello = true;
    this.heard = G.link.now();
    if (this.no) {
      this.send(['no', this.no]);
      this.hello = false;
      return void G.link.in(1500, () => this.cut());
    }
    this.send(['hi', G.link.id, G.reach(), G.keeper(), G.own]);
    // where cars are is old news a moment later: a second channel does not send again what got lost on the way
    try {
      this.quick = this.conn.peerConnection.createDataChannel('quick', {
        negotiated: true,
        id: 100,
        ordered: false,
        maxRetransmits: 0,
      });
      this.quick.onmessage = (e) => this._hear(read(e.data));
    } catch (e) {
      this.quick = null; // then everything takes the first one
    }
  }
  send(m) {
    if (this.hello && this.conn.open) this.conn.send(JSON.stringify(m));
  }
  /** Says something that the next message replaces. It stays unsaid while the line is busy. */
  dash(m) {
    const ch = this.quick?.readyState === 'open' ? this.quick : this.conn.dataChannel;
    if (!this.hello || !this.conn.open || !ch || ch.bufferedAmount > 20000) return;
    try {
      ch.send(JSON.stringify(m));
    } catch (e) {
      /* it is closing */
    }
  }
  /** Passes on everything that member `id` shows. */
  tell(id) {
    const all = this.group.members.get(id)?.lines[0]?.words.get(id);
    for (const part in all) this.send(['v', id, part, all[part], 1]);
  }
  _hear(m) {
    const G = this.group;
    if (!m || this.gone || this.no || G.over) return;
    this.heard = G.link.now();
    this.load++;
    const [what, a, b, c, d] = m;
    if (what === 'hi' && !this.up) {
      // at the door answers somebody with a name of their own
      const id = this.conn.peer === G.doorId ? a : this.conn.peer;
      if (!isId(id) || id === G.link.id) return this.cut();
      this.id = id;
      this.up = true;
      const all = {};
      if (isObject(d)) for (const part of Object.keys(d).slice(0, 4)) if (isObject(d[part])) all[part] = change({}, d[part]);
      this.words.set(id, all);
      this._lists(b, c);
      G._up(this);
    } else if (what === 'no') G._refused(this, a);
    else if (!this.up) return;
    else if (typeof what === 'number') this._quick(m);
    else if (what === 's') G._news(this, this.id, a, b);
    else if (what === 'v') {
      if (this.asked.has(a)) G._news(this, a, b, c, d === 1);
    } else if (what === 'b') {
      this._lists(a, b);
      G._learn(this);
    } else if (what === 'want' && isId(a)) {
      if (!b) this.wants.delete(a);
      else if (this.wants.size < 32) {
        this.wants.add(a);
        this.tell(a);
      }
    } else if (what === 'new') {
      if (this.keeps && isId(a)) G._expect(a);
    } else if (what === 'bye') G._gone(this.id, true);
    else if (what === 'gone' && this.asked.has(a)) G._gone(a);
  }
  _quick([n, part, all, id = this.id]) {
    if (!isObject(all) || (id !== this.id && !this.asked.has(id))) return;
    if (n <= (this.last.get(id) ?? -1)) return; // a newer one was faster
    this.last.set(id, n);
    this.group._news(this, id, part, all, true, n);
  }
  _lists(ids, door) {
    this.knows = new Set((Array.isArray(ids) ? ids : []).filter(isId).slice(0, 32));
    this.door = isId(door) ? door : null;
    this.keeps = this.door === this.id;
  }
  cut() {
    if (this.gone) return;
    this.gone = true;
    this.met ||= !!this.conn.peerConnection?.remoteDescription;
    this.conn.close();
    this.group._cut(this);
  }
}

/** Everybody in one convoy, as this computer sees them. */
class Group {
  members = new Map(); // by id: { lines: newest first, via: the line of a friend who passes their words on, from: the one of these in use, ... }
  lines = new Set(); // all of them, also those that are still being made
  parts = new Map(); // our channels
  own = {}; // what we show on them
  left = new Map(); // who has gone, and when
  n = 0;
  door = null; // the name of the door, while it is ours
  constructor(link, key, seats) {
    Object.assign(this, { link, key, seats, beat: link.now(), minded: link.now() });
    this.doorId = `${link.game}-${key.replace(/[^a-z0-9]+/gi, '-')}`;
  }

  // --- the way in
  /** Fails with 'taken' (somebody is here, and we wanted to be the first), 'silent' (nobody answers), 'blocked' (no way through) or 'full'. */
  async enter(fresh) {
    this.entering = true;
    for (let i = 0; ; i++) {
      if (await this._takeDoor()) {
        // somebody was here a moment ago; if they are still around, they will look for their door
        if (i) await this._until(() => this._ups().length, 3000);
        break;
      }
      this._open();
      if (fresh) throw new LinkError('taken');
      const what = await this._knock();
      if (!what) break;
      if (what !== 'silent' || i) throw new LinkError(what);
    }
    // everybody is calling us by now. Until a line is made, a friend passes on what they say
    await this._until(() => [...this.members.values()].every((m) => this.parts.get('s')?.peers.has(m.id)), 4000);
    this._open();
    this.entering = false;
  }
  _open() {
    if (this.over) throw new LinkError('closed');
  }
  _until(ok, ms) {
    const end = this.link.now() + ms;
    return new Promise((r) => {
      const look = () => (ok() || this.over || this.link.now() >= end ? r() : this.link.in(25, look));
      look();
    });
  }
  async _takeDoor() {
    const d = new Name(this.link, this.doorId);
    try {
      await d.open;
    } catch (e) {
      if (e.code === 'taken') return false;
      throw e;
    }
    if (this.over) d.free();
    this._open();
    d.rings = (c) => this._knocked(c);
    d.lost = () => {
      this.door = null;
      this._beat();
    };
    this.door = d;
    this._beat();
    return true;
  }
  /** Calls the door and waits for the first hello, whoever it comes from. Resolves with what went wrong, if anything. */
  async _knock() {
    this.refusal = null;
    const l = this._call(this.doorId);
    if (!l) return 'unreachable';
    // when the doorkeeper cannot get through to us, another member may
    const done = () => this.refusal || this._ups().length || (l.gone && (!l.met || this.link.now() - l.born > 6000));
    await this._until(done, CALL);
    this._open();
    if (this._ups().length) return null;
    l.cut();
    return this.refusal || (l.met ? 'blocked' : 'silent');
  }
  /** Somebody is at the door. */
  _knocked(c) {
    if (c.metadata?.convoy !== this.key || !isId(c.peer) || c.peer === this.link.id) return c.close();
    const l = new Line(this, c);
    if (this.members.has(c.peer)) return; // a member who has lost their lines
    if (this.members.size + 1 >= this.seats) return void (l.no = 'full');
    for (const q of this._ups()) q.send(['new', c.peer]);
    this.left.delete(c.peer);
    this._meet(c.peer, CALL); // the call is on its way, no need for one of ours
  }
  /** Somebody calls us by our own name: a member we have just been introduced to, or one who has lost their line. */
  _called(c) {
    if (c.metadata?.convoy !== this.key || !isId(c.peer)) return c.close();
    new Line(this, c);
  }
  _call(id) {
    const c = this.link._connect(id, { label: 'convoy', reliable: true, metadata: { convoy: this.key } });
    return c && new Line(this, c);
  }
  _refused(l, code) {
    const why = code === 'full' ? 'full' : 'refused';
    l.cut();
    if (this.entering) this.refusal = why;
    else if (!this.members.size) this._end(why);
  }

  // --- who is here
  _ups() {
    return [...this.lines].filter((l) => l.up);
  }
  /** The members we have a line to. */
  reach() {
    return [...this.members.values()].filter((m) => m.lines.length).map((m) => m.id);
  }
  /** The doorkeeper, as far as we can say from our own lines. */
  keeper() {
    return this.door?.here ? this.link.id : (this._ups().find((l) => l.keeps)?.id ?? '');
  }
  /** wait: how long to leave the calling to them. */
  _meet(id, wait = this.link.id < id ? 2500 : 5000) {
    const now = this.link.now();
    let m = this.members.get(id);
    if (!m && this.members.size < 2 * this.seats) {
      m = { id, lines: [], via: null, from: null, until: now + CALL, callAt: now + wait, tries: 0 };
      this.members.set(id, m);
    }
    return m;
  }
  /** The doorkeeper has announced a newcomer. */
  _expect(id) {
    if (id === this.link.id) return;
    this.left.delete(id);
    const m = this._meet(id, 0);
    if (!m || m.lines.length) return;
    m.until = this.link.now() + CALL;
    m.callAt = 0;
    this._calls();
  }
  _calls() {
    const now = this.link.now();
    for (const m of this.members.values()) {
      if (m.lines.length || now < m.callAt || !this.link.me.here) continue;
      if ([...this.lines].some((l) => !l.up && l.conn.peer === m.id)) continue; // it is ringing already
      m.callAt = now + CALL + 3000 * 3 ** Math.min(4, m.tries++);
      this._call(m.id);
    }
  }
  /** A line is ready for use. */
  _up(l) {
    const m = this._meet(l.id);
    if (!m) return l.cut();
    this.left.delete(l.id);
    m.lines.unshift(l);
    m.tries = 0;
    // two calls may have crossed. One side picks the line that stays, or both would hang up on a different one
    if (this.link.id < l.id) for (const q of m.lines.slice(1)) q.cut();
    for (const q of this.lines) if (q.wants.has(l.id)) q.tell(l.id);
    this._learn(l);
    this._beat();
  }
  /** Looks at whom a friend can reach: somebody may be new to us, or lost to us alone. */
  _learn(l) {
    for (const id of l.knows) if (id !== this.link.id && !this.members.has(id) && !this.left.has(id)) this._meet(id);
    this._route();
  }
  /** Decides for everybody where their words come from: straight from them, or from a friend who has a line to them. */
  _route() {
    for (const m of this.members.values()) {
      const can = (l) => l?.up && !l.gone && l.knows.has(m.id),
        via = m.lines.length ? null : can(m.via) ? m.via : this._ups().find(can) || null,
        was = m.from;
      if (via !== m.via) {
        m.via?.asked.delete(m.id);
        m.via?.send(['want', m.id, 0]);
        via?.asked.add(m.id);
        via?.send(['want', m.id, 1]);
        m.via = via;
      }
      m.from = m.lines[0] || via;
      if (m.from === was) continue;
      const all = m.from?.words.get(m.id);
      if (!m.from) m.until = this.link.now() + STAY;
      for (const part in all) this.parts.get(part)?._put(m.id, all[part]);
    }
  }
  _cut(l) {
    if (!this.lines.delete(l) || this.over) return;
    const m = l.id && this.members.get(l.id);
    if (m?.lines.includes(l)) {
      m.lines = m.lines.filter((q) => q !== l);
      if (!m.lines.length) m.callAt = this.link.now() + (this.link.id < m.id ? 300 : 3500);
      this._beat();
    }
    this._route();
  }
  /** A member is gone for good. said: they have told us so themselves. */
  _gone(id, said = false) {
    const m = this.members.get(id);
    if (!m) return;
    if (said) for (const l of this.lines) if (l.wants.has(id)) l.send(['gone', id]);
    this.members.delete(id);
    this.left.set(id, this.link.now());
    m.via?.asked.delete(id);
    m.via?.send(['want', id, 0]);
    for (const l of [...this.lines]) {
      l.wants.delete(id);
      if (l.id === id || l.conn.peer === id) l.cut();
    }
    for (const c of [...this.parts.values()]) c._drop(id);
  }

  // --- what is said
  /** News from member `id`, heard on line l. all: this is everything they show, not only what has changed. n: number of a quick message. */
  _news(l, id, part, news, all = false, n = null) {
    if (typeof part !== 'string' || part.length > 4 || !isObject(news)) return;
    const w = l.words.get(id) || {};
    if (!(part in w) && Object.keys(w).length > 3) return;
    const now = change(all ? {} : w[part], news);
    l.words.set(id, { ...w, [part]: now });
    if (this.members.get(id)?.from === l) this.parts.get(part)?._put(id, now);
    if (id !== l.id) return;
    for (const q of this.lines)
      if (q !== l && q.wants.has(id)) n == null ? q.send(['v', id, part, news, all ? 1 : 0]) : q.dash([n, part, news, id]);
  }
  _set(c, patch) {
    this.own[c.part] = change(this.own[c.part], patch);
    if (c.fast) {
      this.n++;
      for (const l of this.lines) l.dash([this.n, c.part, this.own[c.part]]);
      return;
    }
    c.news = { ...c.news, ...patch };
    this.flush ||= this.link.in(FLUSH, () => {
      this.flush = null;
      for (const q of this.parts.values()) {
        if (!q.news) continue;
        for (const l of this.lines) l.send(['s', q.part, q.news]);
        q.news = null;
      }
    });
  }
  _beat() {
    this.beat = this.link.now();
    for (const l of this.lines) l.send(['b', this.reach(), this.keeper()]);
  }

  // --- keeping it together
  tick(now) {
    for (const l of [...this.lines]) {
      const quiet = now - l.heard;
      l.flood = l.load > MANY ? l.flood + 1 : 0; // once is what piles up while a page is busy
      l.load = 0;
      if (l.flood > 2 || (l.up ? quiet > STUCK || (quiet > SILENT && !l.linked) : now - l.born > CALL)) l.cut();
    }
    for (const m of [...this.members.values()]) if (!m.from && now > m.until && this.link.state !== 'lost') this._gone(m.id);
    for (const [id, t] of this.left) if (now - t > 15000) this.left.delete(id);
    this._calls();
    if (now - this.beat > BEAT) this._beat();
    if (!this.entering) this._mind(now);
  }
  /** Sees to it that somebody keeps the door. */
  _mind(now) {
    if (this.door || this._ups().some((l) => this.members.has(l.door))) this.minded = now;
    // one after the other, so that not everybody runs to it at once
    const turn = [this.link.id, ...this.members.keys()].sort().indexOf(this.link.id);
    if (now - this.minded < 700 + 1500 * turn || this.running || !this.link.me.here) return;
    this.running = true;
    this._takeDoor()
      // somebody answers to it, but none of us: the others are still there, and it is us who got lost
      .then((ours) => ours || this._call(this.doorId))
      .catch(() => {})
      .finally(() => {
        this.running = false;
        this.minded = this.link.now() + 6000;
      });
  }
  /** After a break of our own: everybody gets some time to be found again. */
  _back(now) {
    for (const m of this.members.values()) {
      m.until = Math.max(m.until, now + STAY + 5000);
      m.callAt = Math.min(m.callAt, now + 500);
    }
  }
  /** This page has stood still for a while. Nobody else is to blame for the silence. */
  _slept(gap) {
    for (const l of this.lines) {
      l.heard += gap;
      l.born += gap;
    }
    for (const m of this.members.values()) m.until += gap;
  }
  _bye() {
    for (const l of this.lines) l.send(['bye']);
    this.door?.free();
    this.door = null;
  }
  _end(code) {
    if (this.over) return;
    this._bye();
    this.over = true;
    this.link.stop(this.flush);
    const L = [...this.lines],
      C = [...this.parts.values()];
    this.lines.clear();
    this.parts.clear();
    this.link.in(500, () => L.forEach((l) => l.cut()));
    if (this.link.group === this) this.link.group = null;
    if (code) for (const c of C) c.ended(code);
  }
}
class PeerChannel extends Channel {
  constructor(group, name, part, fast) {
    super(group.link, name);
    Object.assign(this, { group, part, fast });
  }
  set(patch) {
    if (!this.group.over) this.group._set(this, patch);
  }
  leave() {
    const G = this.group;
    if (G.parts.get(this.part) !== this) return;
    G.parts.delete(this.part);
    if (!G.parts.size) G._end();
  }
}

/**
 * The list of convoys that are open to everybody who plays this game. One of those who have put theirs on it keeps it for all, under a name that
 * everybody knows. Reading it takes one short call.
 */
class Board extends Channel {
  sheets = new Map(); // while we keep the list: what the others have put on it, by their line
  constructor(link) {
    super(link, 'lobby');
    this.boardId = `${link.game}-cv1-open`;
  }
  /** Puts our convoy on the list, or takes it off. */
  set(sheet) {
    this.mine = sheet.convoy ? { ...sheet } : null;
    if (!this.mine) return this.leave();
    if (this.keeps || this.busy) return; // when we keep the list, ours is read as soon as somebody asks
    this.line ? this._put() : this._pin();
  }
  async _pin() {
    if (!this.mine || this.busy || this.keeps || this.line) return;
    this.busy = true;
    const n = new Name(this.link, this.boardId);
    try {
      await n.open;
      if (this.mine) {
        this.keeps = n;
        n.rings = (c) => this._reader(c);
        n.lost = () => {
          this.keeps = null;
          this._again();
        };
      } else n.free();
    } catch (e) {
      const c = e.code === 'taken' && this.mine && this.link._connect(this.boardId, { label: 'list', reliable: true });
      if (c) {
        this.line = c;
        this.heard = this.put = this.link.now();
        c.on('open', () => this._put());
        c.on('data', () => (this.heard = this.link.now()));
        c.on('close', () => this._off(c));
        c.on('error', () => this._off(c));
      } else this._again();
    }
    this.busy = false;
  }
  _put() {
    this.put = this.link.now();
    if (this.line?.open) this.line.send(JSON.stringify(['put', this.mine]));
  }
  _off(c) {
    if (this.line !== c) return;
    this.line = null;
    c.close();
    this._again();
  }
  _again() {
    this.link.stop(this.later);
    if (this.mine) this.later = this.link.in(1500 + Math.random() * 3000, () => this._pin());
  }
  /** Whoever kept the list has just gone. */
  _nobody() {
    this.asking?.();
    if (this.line && !this.line.open) this._off(this.line);
  }
  /** Somebody else's line to the list we keep. */
  _reader(c) {
    if (this.sheets.size >= 60) return c.close();
    const s = { at: this.link.now(), sheet: null };
    this.sheets.set(c, s);
    c.on('data', (text) => {
      const m = typeof text === 'string' && text.length < 1000 && read(text);
      if (!m) return;
      s.at = this.link.now();
      if (m[0] === 'put' && isObject(m[1])) {
        s.sheet = m[1];
        c.send('["ok"]');
      } else if (m[0] === 'ask') {
        const L = [this.mine, ...[...this.sheets.values()].map((q) => q.sheet)];
        c.send(JSON.stringify(['all', L.filter(Boolean).slice(0, 40)]));
      }
    });
    const off = () => this.sheets.delete(c);
    c.on('close', off);
    c.on('error', off);
  }
  tick(now) {
    if (this.line && now - this.heard > 16000) this._off(this.line);
    else if (this.line && now - this.put > 5000) this._put();
    for (const [c, s] of this.sheets)
      if (now - s.at > 16000) {
        this.sheets.delete(c);
        c.close();
      }
  }
  /** Reads the list. Fails with 'unreachable', or 'silent' when the one who keeps it does not answer. */
  async look() {
    const n = new Name(this.link, this.boardId);
    let all = [];
    try {
      await n.open;
      n.free(); // nobody keeps a list, so there is nothing on it
    } catch (e) {
      if (e.code !== 'taken') throw e;
      all = await this._ask();
    }
    this.peers = new Map(all.map((s, i) => [i, s]));
    this.peer();
  }
  _ask() {
    return new Promise((ok, no) => {
      const c = this.link._connect(this.boardId, { label: 'list', reliable: true }),
        end = (all) => {
          this.link.stop(late);
          this.asking = null;
          c?.close();
          all ? ok(all) : no(new LinkError(this.link.over ? 'closed' : 'silent'));
        },
        late = this.link.in(CALL, () => end());
      this.asking = end;
      if (!c) return end();
      c.on('open', () => c.send('["ask"]'));
      c.on('data', (text) => {
        const m = read(text);
        if (m?.[0] === 'all' && Array.isArray(m[1])) end(m[1].filter(isObject).slice(0, 40));
      });
      c.on('error', () => end());
    });
  }
  leave() {
    this.mine = null;
    if (this.link.over) this.asking?.();
    this.link.stop(this.later);
    this.keeps?.free();
    this.keeps = null;
    this.sheets.clear();
    const c = this.line;
    this.line = null;
    c?.close();
  }
}

export class PeerLink extends Link {
  kind = 'peer';
  settle = 0; // join() comes back when everybody has said who they are
  deaf = false; // the PeerJS server has been gone for a while
  /** game: the start of every name we use. server: options for PeerJS, {} for its free public server. load: gets PeerJS, or a stand-in for tests. */
  constructor({ game, server = {}, load = () => import('peerjs') }) {
    super();
    Object.assign(this, { game, server, load, names: new Set() });
  }
  // time, so that the tests can bring their own
  now() {
    return performance.now();
  }
  in(ms, run) {
    return setTimeout(run, ms);
  }
  stop(timer) {
    clearTimeout(timer);
  }
  async open() {
    let lib;
    try {
      lib = await this.load();
    } catch (e) {
      throw new LinkError('unreachable', String(e));
    }
    if (lib.util && !lib.util.supports.data) throw new LinkError('absent');
    if (this.over) throw new LinkError('closed');
    this.Peer = lib.Peer;
    this.id = [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, '0')).join('');
    this.me = new Name(this, this.id);
    this.me.rings = (c) => (this.group ? this.group._called(c) : c.close());
    this.me.lost = () => {
      this.group?._end('refused');
      this.close();
    };
    await this.me.open;
    globalThis.addEventListener?.('pagehide', (this.hide = () => this.group?._bye()));
    this.seen = this.lit = this.now();
    this._tick();
    this._to('ready');
    return this;
  }
  _connect(id, o) {
    return this.me.here ? this.me.peer.connect(id, { serialization: 'raw', ...o }) : null;
  }
  /** The server says that nobody answers to a name we have called. */
  _nobody(text) {
    for (const l of [...(this.group?.lines || [])]) if (!l.hello && text.endsWith(' ' + l.conn.peer)) l.cut();
    if (this.board && text.endsWith(' ' + this.board.boardId)) this.board._nobody();
  }
  _tick() {
    if (this.over) return;
    const now = this.now(),
      gap = now - this.seen,
      G = this.group;
    this.seen = now;
    if (gap > 3000) G?._slept(gap);
    G?.tick(now);
    this.board?.tick(now);
    // without the server and without a word from anybody, it is our own connection that is gone
    if (this.me.here || G?._ups().some((l) => now - l.heard < SILENT)) {
      this.lit = now;
      if (this.state === 'lost') {
        G?._back(now);
        this._to('ready');
      }
    } else if (now - this.lit > 3000) this._to('lost');
    // the game goes on without it, but nobody new can come in
    this.away = this.me.here ? null : (this.away ?? now);
    const deaf = this.away != null && now - this.away > 6000;
    if (deaf !== this.deaf) {
      this.deaf = deaf;
      this.changed(this.state);
    }
    this.timer = this.in(400, () => this._tick());
  }
  /**
   * Opens a channel. Names look like "cv1.banksia-417.s": all channels of one convoy share its lines. "lobby" is the list of open convoys.
   * o: { fast: every message replaces the one before, fresh: only if nobody is there yet, seats }
   */
  async join(name, o = {}) {
    if (name === 'lobby') return (this.board ||= new Board(this));
    const [a, b, part = 'q'] = name.split('.'),
      key = `${a}.${b}`;
    let G = this.group;
    if (G?.key !== key) {
      G?._end('closed');
      G = this.group = new Group(this, key, o.seats || 8);
      G.entered = G.enter(o.fresh);
    }
    const c = new PeerChannel(G, name, part, !!o.fast);
    G.parts.set(part, c);
    G.own[part] = {};
    for (const m of G.members.values()) {
      const all = m.from?.words.get(m.id);
      if (all?.[part]) c._put(m.id, all[part]);
    }
    try {
      await G.entered;
    } catch (e) {
      G._end();
      throw e;
    }
    return c;
  }
  close() {
    if (this.over) return;
    this.over = true;
    this.stop(this.timer);
    globalThis.removeEventListener?.('pagehide', this.hide);
    this.group?._end();
    this.board?.leave();
    for (const n of [...this.names]) n.free();
    this._to('closed');
  }
}
