// The wire between the computers of a convoy. A link has named channels. On a channel every member keeps one small object of their own and
// hears the objects of everybody else, so a message that gets lost never matters for long: the next one says how things are now.
// Two kinds of link: direct lines from player to player (peer.js), and the room that claude.ai gives to a page it hosts, where a page may not
// connect to anything else.

export class LinkError extends Error {
  /**
   * code: 'absent' (this page or browser cannot do it), 'unreachable' (no server answers), 'refused' (claude.ai or the convoy says no), 'full',
   * 'taken' (somebody else has this name), 'silent' (nobody answers), 'blocked' (they answer, but no line gets through), 'closed' (by us)
   */
  constructor(code, text = code) {
    super(text);
    this.code = code;
  }
}
/** What a channel tells its owner: peer(id, data) when a member arrives or changes, peer(id, null) when one leaves, ended(code) when it is over. */
export class Channel {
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
/** Shared by both links: `state` is 'ready' or 'lost', and changed() hears about it. join(name, o) opens a channel. */
export class Link {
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
