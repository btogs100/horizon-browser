// A pretend internet for the tests of the convoys: a PeerJS server, computers that lose their line, go to sleep or cannot reach each other, and
// a stand-in for the Peer class of PeerJS. It has its own time, so an hour on the road takes a moment.
import { PeerLink } from '../../src/net/peer.js';

const calm = () => new Promise(setImmediate); // lets promises settle
class Emitter {
  fns = {};
  on(what, f) {
    (this.fns[what] ||= []).push(f);
    return this;
  }
  emit(what, ...a) {
    for (const f of [...(this.fns[what] || [])]) f(...a);
  }
}

export class World {
  t = 0;
  n = 0;
  queue = [];
  names = new Map(); // who answers to which name, as the server sees it
  down = false; // the server does not answer
  walls = []; // pairs of computers without a way to each other
  lines = 0; // lines made so far
  constructor(delay = () => 40) {
    this.delay = delay;
  }
  at(ms, run) {
    const q = { t: this.t + ms, n: this.n++, run };
    this.queue.push(q);
    return q;
  }
  /** Lets time pass. */
  async run(ms) {
    const end = this.t + ms;
    await calm();
    for (;;) {
      let q = null;
      for (const o of this.queue) if (!q || o.t < q.t || (o.t === q.t && o.n < q.n)) q = o;
      if (!q || q.t > end) break;
      this.queue.splice(this.queue.indexOf(q), 1);
      this.t = Math.max(this.t, q.t);
      if (q.off) continue;
      q.run();
      await calm();
    }
    this.t = end;
  }
  /** Lets time pass until a promise settles, and returns or throws what it brings. */
  async wait(promise, max = 90000) {
    let done = false;
    const end = this.t + max;
    promise.then(
      () => (done = true),
      () => (done = true),
    );
    await calm();
    while (!done && this.t < end) await this.run(50);
    if (!done) throw new Error('nothing happens');
    return promise;
  }
  wall(a, b, on = true) {
    this.walls = this.walls.filter(([p, q]) => !((p === a && q === b) || (p === b && q === a)));
    if (on) this.walls.push([a, b]);
  }
  walled(a, b) {
    return this.walls.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
  }
  /** A computer with the game on it. */
  computer(name = 'pc' + this.n) {
    return new Computer(this, name);
  }
}
class Computer {
  offline = false; // no internet
  since = 0; // since when
  busy = false; // the page stands still, the browser below it does not
  dead = false;
  waiting = [];
  peers = new Set();
  constructor(world, name) {
    this.w = world;
    this.name = name;
  }
  /** Runs something in the page, or keeps it for later. */
  run(f) {
    if (this.dead) return;
    if (this.busy) this.waiting.push(f);
    else f();
  }
  wake() {
    this.busy = false;
    for (const f of this.waiting.splice(0)) f();
  }
  cut(on = true) {
    this.offline = on;
    this.since = this.w.t;
    if (on) for (const p of [...this.peers]) this.w.at(300, () => this.offline && p._drop(false));
    else for (const p of [...this.peers]) for (const c of [...p.conns]) c._resume();
  }
  /** Gone without a word. The server takes a minute to notice. */
  crash() {
    this.dead = this.offline = true;
    this.since = this.w.t;
    for (const [id, p] of this.w.names)
      if (p.pc === this) this.w.at(60000, () => this.w.names.get(id) === p && this.w.names.delete(id));
  }
  reaches(o) {
    return !this.offline && !o.offline && !this.w.walled(this, o);
  }
  link(o = {}) {
    const pc = this,
      w = this.w;
    class Mine extends PeerLink {
      now() {
        return w.t;
      }
      in(ms, run) {
        const q = w.at(ms, () => pc.run(() => q.off || run()));
        return q;
      }
      stop(q) {
        if (q) q.off = true;
      }
    }
    return new Mine({
      game: 'test-game',
      load: async () => ({
        Peer: class extends FakePeer {
          constructor(id, options) {
            super(pc, id, options);
          }
        },
      }),
      ...o,
    });
  }
}
class FakePeer extends Emitter {
  open = false;
  disconnected = false;
  destroyed = false;
  had = false;
  conns = new Set();
  constructor(pc, id, options) {
    super();
    Object.assign(this, { pc, w: pc.w, id, options, token: {} });
    pc.peers.add(this);
    this._dial();
  }
  _dial() {
    const { w, pc } = this;
    w.at(30, () =>
      pc.run(() => {
        if (this.destroyed || this.disconnected) return;
        if (w.down || pc.offline) {
          this.emit('error', { type: 'network', message: 'Lost connection to server.' });
          return this._drop(false);
        }
        const other = w.names.get(this.id);
        if (other && other.token !== this.token) {
          this.emit('error', { type: 'unavailable-id', message: `ID "${this.id}" is taken` });
          return this.had ? this._drop(false) : this.destroy();
        }
        w.names.set(this.id, this);
        this.open = this.had = true;
        this.emit('open', this.id);
      }),
    );
  }
  /** The socket to the server is closed. clean: the server hears about it. */
  _drop(clean) {
    if (this.disconnected) return;
    this.disconnected = true;
    this.open = false;
    const gone = () => this.w.names.get(this.id) === this && this.disconnected && this.w.names.delete(this.id);
    clean && !this.pc.offline ? gone() : this.w.at(60000, gone);
    this.pc.run(() => this.emit('disconnected', this.id));
  }
  disconnect() {
    this._drop(true);
  }
  reconnect() {
    if (!this.disconnected || this.destroyed) throw new Error('cannot reconnect');
    this.disconnected = false;
    this._dial();
  }
  destroy() {
    if (this.destroyed) return;
    this.disconnect();
    for (const c of [...this.conns]) c.close();
    this.destroyed = true;
    this.pc.peers.delete(this);
    this.emit('close');
  }
  connect(id, o) {
    if (this.disconnected) return undefined;
    const { w, pc } = this,
      out = new FakeConn(this, id, o);
    w.at(40, () => {
      const to = w.names.get(id);
      if (!to)
        return w.at(5000, () =>
          pc.run(() => this.emit('error', { type: 'peer-unavailable', message: `Could not connect to peer ${id}` })),
        );
      if (to.pc.offline || to.pc.dead || pc.offline) return;
      to.pc.run(() => {
        if (to.destroyed || !out.pcOpen) return;
        const into = new FakeConn(to, this.id, o);
        into.other = out;
        out.other = into;
        into.peerConnection.remoteDescription = {};
        to.emit('connection', into);
        w.at(40, () => {
          if (out.peerConnection) out.peerConnection.remoteDescription = {};
          if (w.walled(pc, to.pc))
            return w.at(15000, () => {
              for (const c of [out, into])
                c.pc.run(() => {
                  if (!c.pcOpen) return;
                  c.emit('error', { type: 'negotiation-failed' });
                  c.close();
                });
            });
          w.at(60, () => {
            if (!out.pcOpen || !into.pcOpen || !pc.reaches(to.pc)) return;
            w.lines++;
            for (const c of [into, out]) c.pc.run(() => c._up());
          });
        });
      });
    });
    return out;
  }
}
class FakeConn extends Emitter {
  open = false;
  pcOpen = true;
  other = null;
  lastAt = 0;
  held = [];
  constructor(peer, id, o) {
    super();
    Object.assign(this, { owner: peer, pc: peer.pc, w: peer.w, peer: id, label: o.label, metadata: o.metadata });
    peer.conns.add(this);
    const c = this;
    this.peerConnection = {
      remoteDescription: null,
      get iceConnectionState() {
        const b = c.other?.pc,
          t = c.w.t;
        if (!c.open || !b) return 'checking';
        const gone = [c.pc, b].filter((q) => q.offline).map((q) => q.since);
        if (c.w.walled(c.pc, b)) gone.push(-1e9);
        return gone.length && t - Math.min(...gone) > 5000 ? 'disconnected' : 'connected';
      },
      createDataChannel: (label, o2) =>
        (this.second = { label, ...o2, readyState: 'open', bufferedAmount: 0, send: (t) => this._throw(t) }),
    };
    this.dataChannel = { bufferedAmount: 0, readyState: 'connecting' };
  }
  _up() {
    if (!this.pcOpen || this.open) return;
    this.open = true;
    this.emit('open');
  }
  /** The first channel: everything arrives, in order. */
  send(text) {
    if (!this.open) throw new Error('not open');
    const { w } = this;
    this.lastAt = Math.max(this.lastAt, w.t + w.delay());
    w.at(this.lastAt - w.t, () => this._arrive(text));
  }
  _arrive(text) {
    const o = this.other;
    if (!this.pc.reaches(o.pc) || this.held.length) return void this.held.push(text);
    o.pc.run(() => o.pcOpen && o.emit('data', text));
  }
  _resume() {
    const o = this.other;
    if (!o || !this.pc.reaches(o.pc)) return;
    for (const c of [this, o]) for (const text of c.held.splice(0)) c._arrive(text);
  }
  /** The second one: what gets lost stays lost, and the order may change. */
  _throw(text) {
    const { w, other: o } = this;
    if (!o || Math.random() < 0.05) return;
    w.at(w.delay() + Math.random() * 30, () => {
      if (this.pc.reaches(o.pc)) o.pc.run(() => o.pcOpen && o.second?.onmessage?.({ data: text }));
    });
  }
  close() {
    if (!this.pcOpen) return;
    this.pcOpen = false;
    this.owner.conns.delete(this);
    const was = this.open,
      o = this.other;
    if (o && !this.pc.dead) this.w.at(this.w.delay(), () => this.pc.reaches(o.pc) && o.pc.run(() => o.close()));
    this.open = false;
    this.peerConnection = null;
    if (was) this.emit('close');
  }
}
