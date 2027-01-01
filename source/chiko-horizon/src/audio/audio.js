// Mixer, engine voices, ambience and the radio. Everything that reaches the speakers passes through here.
import SynthWorker from './synth.worker.js?worker&inline';
import { LOOPS } from './sfx.js';
import { clamp, sat, damp } from '../core/math.js';
import { SURFACES } from '../world/world.js';
import { U } from '../render/shared.js';

const SR = 32000;
export class AudioSys {
  constructor(entry, settings) {
    this.entry = entry;
    this.s = settings;
    this.buf = {};
    this.eng = {};
    this.loops = {};
    this.ready = false;
    this.voices = new Map();
    this.t = 0;
    this.onLine = null;
    this.want = null;
    this.lastLine = 0;
    this.amb = { high: 0, wild: 0, crowd: 0, sea: 0, warm: 0, fair: 0 };
    this.squealK = 0;
  }
  /** Call from a click or key press: browsers do not allow sound before that. */
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.hidden) this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) {
      return;
    }
    const c = this.ctx;
    const g = (v, to) => {
      const n = c.createGain();
      n.gain.value = v;
      n.connect(to);
      return n;
    };
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.knee.value = 8;
    lim.ratio.value = 8;
    lim.attack.value = 0.004;
    lim.release.value = 0.16;
    lim.connect(c.destination);
    this.master = g(this.s.master, lim);
    this.bus = { engine: g(1, this.master), fx: g(1, this.master), ui: g(1, this.master) };
    this.musicLP = c.createBiquadFilter();
    this.musicLP.type = 'lowpass';
    this.musicLP.frequency.value = 18000;
    this.bus.music = g(1, this.musicLP);
    this.musicLP.connect(this.master);
    this.world = g(1, this.master);
    this.bus.engine.disconnect();
    this.bus.engine.connect(this.world);
    this.bus.fx.disconnect();
    this.bus.fx.connect(this.world);
    try {
      this.w = new SynthWorker();
    } catch (e) {
      this.failed = true;
      return;
    }
    this.w.onmessage = (e) => this._got(e.data);
    this.w.postMessage({ t: 'sfx', sr: SR });
    this.volumes();
    document.addEventListener('visibilitychange', () => {
      this.hidden = document.hidden;
      if (document.hidden) c.suspend().catch(() => {});
      else c.resume().catch(() => {});
    });
    this.ready = true;
    if (this.want) {
      const q = this.want;
      this.want = null;
      this.music(q.recipe, q.id);
    }
    if (this.wantEng) this.engineFor(...this.wantEng);
  }
  volumes(s = this.s) {
    this.s = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      set = (n, v) => n.gain.setTargetAtTime(v, t, 0.05);
    set(this.master, s.master);
    set(this.bus.engine, s.engine * 0.95);
    set(this.bus.fx, s.fx * 0.9);
    set(this.bus.ui, s.fx * 0.8);
    set(this.bus.music, s.music * 0.46);
  }
  _buffer(x, sr = SR) {
    const b = this.ctx.createBuffer(1, x.length, sr);
    b.copyToChannel(x, 0);
    return b;
  }
  _got(m) {
    if (m.t === 'sfx') {
      this.buf[m.name] = this._buffer(m.x, m.sr);
      if (LOOPS.has(m.name)) this._loop(m.name);
    } else if (m.t === 'engine') {
      this.eng[m.key] = m.loops.map((l) => ({ rpm: l.rpm, on: this._buffer(l.on, m.sr), off: this._buffer(l.off, m.sr) }));
      if (this.pending === m.key) this._playerVoice(m.key);
    } else if (m.t === 'music') this._block(m);
  }
  _loop(name) {
    const c = this.ctx,
      src = c.createBufferSource();
    src.buffer = this.buf[name];
    src.loop = true;
    const g = c.createGain();
    g.gain.value = 0;
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    src.connect(g);
    if (p) {
      g.connect(p);
      p.connect(this.bus.fx);
    } else g.connect(this.bus.fx);
    src.start(0, Math.random() * src.buffer.duration);
    this.loops[name] = { src, g, p, v: 0 };
  }
  _set(name, v, rate = 1, pan = 0) {
    const l = this.loops[name];
    if (!l) return;
    const t = this.ctx.currentTime;
    if (Math.abs(v - l.v) > 0.002 || v === 0) {
      l.g.gain.setTargetAtTime(v, t, 0.06);
      l.v = v;
    }
    if (rate !== l.r) {
      l.src.playbackRate.setTargetAtTime(rate, t, 0.05);
      l.r = rate;
    }
    if (l.p && pan !== l.pan) {
      l.p.pan.setTargetAtTime(pan, t, 0.05);
      l.pan = pan;
    }
  }
  /** One-shot. opts: gain, rate, pan, ui, at ({ x, z } in the world) */
  play(name, o = {}) {
    if (!this.ready || !this.buf[name] || this.ctx.state !== 'running') return;
    let g = o.gain ?? 1,
      pan = o.pan ?? 0;
    if (o.at && this.cam) {
      const [d, p] = this._place(o.at);
      g *= clamp(12 / (d + 6), 0, 1.4);
      pan = p;
      if (g < 0.01) return;
    }
    const c = this.ctx,
      s = c.createBufferSource();
    s.buffer = this.buf[name];
    s.playbackRate.value = o.rate ?? 1;
    const n = c.createGain();
    n.gain.value = g;
    s.connect(n);
    let out = n;
    if (c.createStereoPanner && pan) {
      const p = c.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      n.connect(p);
      out = p;
    }
    out.connect(o.ui ? this.bus.ui : this.bus.fx);
    s.start();
    return s;
  }
  _place(o) {
    const m = this.cam.matrixWorld.elements,
      dx = o.x - m[12],
      dz = o.z - m[14];
    const d = Math.hypot(dx, dz) || 1;
    return [d, clamp((dx * m[0] + dz * m[2]) / d, -1, 1) * sat(d / 8) * 0.85];
  }
  // --- engines
  engineFor(car) {
    if (!this.ready) {
      this.wantEng = [car];
      return;
    }
    const p = car.phys,
      key = `${car.engine}-${p.redline}`;
    this.engKey = key;
    this.car = car;
    if (this.eng[key]) this._playerVoice(key);
    else {
      this.pending = key;
      this._ask(car);
    }
  }
  _ask(car) {
    const key = `${car.engine}-${car.phys.redline}`;
    if (this.eng[key] !== undefined) return;
    this.eng[key] = null;
    this.w.postMessage({ t: 'engine', key, type: car.engine, redline: car.phys.redline, idle: car.phys.idle, sr: SR });
  }
  _playerVoice(key) {
    this.pending = null;
    if (this.me) this.me.stop();
    this.me = new Voice(this, this.eng[key], true);
    this.meKey = key;
  }
  /** Rival and traffic engines: only the nearest few get a voice. */
  _others(cars, player) {
    const near = [];
    for (const c of cars) {
      if (c.veh === player) continue;
      const [d, pan] = this._place(c.veh);
      if (d < 95) near.push({ c, d, pan });
    }
    near.sort((a, b) => a.d - b.d);
    const keep = new Set();
    for (const n of near.slice(0, 4)) {
      const car = n.c.sound;
      const key = `${car.engine}-${car.phys.redline}`;
      if (!this.eng[key]) {
        this._ask(car);
        continue;
      }
      let v = this.voices.get(n.c.id);
      if (!v || v.key !== key) {
        if (v) v.stop();
        v = new Voice(this, this.eng[key], false);
        v.key = key;
        this.voices.set(n.c.id, v);
      }
      keep.add(n.c.id);
      const m = this.cam.matrixWorld.elements;
      const dx = (n.c.veh.x - m[12]) / n.d,
        dz = (n.c.veh.z - m[14]) / n.d;
      const vr = (n.c.veh.vx - (player?.vx || 0)) * dx + (n.c.veh.vz - (player?.vz || 0)) * dz;
      v.set(n.c.rpm, n.c.load, clamp(7 / (n.d + 5), 0, 0.75) * n.c.vol, clamp(1 - vr / 340, 0.75, 1.3), n.pan);
    }
    for (const [id, v] of this.voices)
      if (!keep.has(id)) {
        v.stop();
        this.voices.delete(id);
      }
  }
  /** st: { player, cars, cam, crowd, high, machine, sea, crickets, church, hour, paused, inside, town } */
  update(dt, st) {
    if (!this.ready || this.ctx.state !== 'running') return;
    this.cam = st.cam;
    this.t += dt;
    const now = this.ctx.currentTime;
    const v = st.player;
    const vol = st.paused ? 0 : 1;
    if (vol !== this.wv) {
      this.wv = vol;
      this.world.gain.setTargetAtTime(vol, now, 0.12);
      this.musicLP.frequency.setTargetAtTime(st.paused && !st.menuMusic ? 900 : 18000, now, 0.15);
    }
    if (!v || st.paused) {
      if (st.paused) return;
    }
    if (v) {
      const sp = v.speed,
        load = v.shiftT > 0 ? 0 : (v.throttle_ ?? st.throttle ?? 0);
      const red = v.spec.redline;
      if (this.me) {
        const x = v.rpm / red;
        this.me.set(
          v.rpm + (v.gear === 0 ? 0 : 0) + Math.sin(this.t * 38) * (1 - load) * 12,
          load,
          (0.42 + 0.34 * x + load * 0.24) * (st.inside ? 0.85 : 1),
          1,
          0,
          st.inside,
        );
      }
      let paved = 0,
        loose = 0,
        white = 0;
      for (const w of v.wheels) {
        if (!w.on) continue;
        const S = SURFACES[w.surf];
        if (S.winter || w.snow > 0.35)
          white = Math.max(white, (S.winter ? 1 : w.snow) * (sat(sp / 24) * 0.55 + w.skid * 0.5 * sat(sp / 5)));
        else if (S.loose) loose = Math.max(loose, sat(sp / 28) * 0.5 + w.skid * 0.6 * sat(sp / 6));
        else paved = Math.max(paved, w.skid * sat(sp / 5));
      }
      this.squealK = damp(this.squealK, paved > 0.22 ? sat((paved - 0.18) * 1.35) : 0, 14, dt);
      const wet = U.uWet.value;
      this._set('squeal', this.squealK * 0.3 * (1 - wet * 0.65), 0.86 + sat(sp / 45) * 0.3 + this.squealK * 0.06);
      this._set('gravel', loose * 0.55, 0.75 + sat(sp / 40) * 0.6);
      this._set('snow', white * 0.7, 0.72 + sat(sp / 45) * 0.6);
      const on = v.contacts > 0 ? 1 : 0;
      this._set('road', on * sat(sp / 50) * 0.42, 0.7 + sat(sp / 60) * 0.9);
      this._set(
        'wind',
        Math.pow(sat(sp / 85), 1.7) * 0.6 * (st.inside ? 0.45 : 1) + sat(U.uFog.value.z) * 0.22,
        0.75 + sat(sp / 80) * 0.7,
      );
      this._set('scrape', st.scrape ? 0.4 * st.scrape : v.scrape > 0.1 ? 0.35 * v.scrape : 0, 0.9 + sat(sp / 40) * 0.3);
      const turbo = v.spec.curve === 'turbo' || v.spec.curve === 'diesel';
      this._set(
        'spool',
        turbo ? v.boost * v.boost * 0.05 * (st.inside ? 1.5 : 1) : 0,
        0.55 + v.boost * 0.75 * (0.6 + 0.4 * (v.rpm / red)),
      );
      if (turbo && this.lastLoad > 0.6 && load < 0.2 && v.boost > 0.55 && this.t - (this.bo || 0) > 0.7) {
        this.bo = this.t;
        this.play('blowoff', { gain: 0.4 * v.boost, rate: 0.9 + Math.random() * 0.25 });
      }
      this.lastLoad = load;
      if (v.gear !== this.lg) {
        if (this.lg !== undefined && v.gear > 0) this.play('shift', { gain: 0.35 });
        this.lg = v.gear;
      }
    } else {
      for (const k of ['squeal', 'gravel', 'snow', 'road', 'scrape', 'spool']) this._set(k, 0);
      if (this.me) this.me.set(900, 0, 0, 1, 0);
    }
    this._others(st.cars || [], v);
    const night = U.uNight.value,
      rain = U.uRain.value;
    this._set('rain', rain * (st.inside ? 0.34 : 0.26));
    const quiet = v ? 1 - sat(v.speed / 40) * 0.6 : 1;
    const A = this.amb;
    const k = 1 - Math.exp(-dt * 1.5);
    A.high += ((st.high || 0) - A.high) * k;
    A.wild += ((st.town ? 0 : 1) - A.wild) * k;
    A.crowd += ((st.crowd || 0) - A.crowd) * k;
    const cold = sat(U.uFlakes.value * 1.5 + A.high);
    this._set('gale', sat(A.high * 0.5 + U.uFlakes.value * 0.3) * 0.5 * (st.inside ? 0.5 : 1), 0.9 + A.high * 0.25);
    A.sea += ((st.sea || 0) - A.sea) * k;
    A.warm += ((st.crickets || 0) - A.warm) * k;
    this._set('crickets', A.wild * night * (1 - rain) * (1 - cold) * 0.22 * quiet);
    this._set('cicadas', A.warm * (1 - night) * (1 - rain) * (st.town ? 0.5 : 1) * 0.16 * quiet * (st.inside ? 0.5 : 1));
    this._set('birds', A.wild * (1 - night) * (1 - rain) * (1 - cold * 0.8) * 0.18 * quiet);
    this._set('sea', A.sea * 0.34 * quiet * (st.inside ? 0.5 : 1));
    if (A.sea > 0.25 && night < 0.4 && rain < 0.3 && (this.gullT = (this.gullT ?? 6) - dt) < 0) {
      this.gullT = 7 + Math.random() * 16;
      this.play('gull', {
        gain: 0.1 + Math.random() * 0.22 * A.sea,
        rate: 0.86 + Math.random() * 0.3,
        pan: Math.random() * 1.6 - 0.8,
      });
    }
    this._wild(dt, st, A, night, rain);
    // whatever one is racing against: the blimp, the emu or the road train
    const M = st.machine,
      [md, mp] = M ? this._place(M.at) : [0, 0],
      is = (kind, near, top) => (M?.kind === kind ? clamp(near / (md + near * 0.9), 0, top) : 0);
    this._set('blimp', is('blimp', 34, 0.8), M ? clamp(0.8 + M.v * 0.014, 0.75, 1.7) : 1, mp);
    this._set('stomps', M?.kind === 'emu' && M.v > 1 ? is('emu', 30, 1) : 0, M ? clamp(M.v * 0.038, 0.5, 2) : 1, mp);
    this._set('roadtrain', is('train', 30, 1), M ? clamp(0.62 + M.v * 0.018, 0.6, 1.5) : 1, mp);
    // the fair: a hum from far away, an organ and voices close by
    A.fair += ((st.fair || 0) - A.fair) * k;
    this._set('midway', A.fair * 0.5 * quiet * (st.inside ? 0.6 : 1));
    if (A.fair > 0.55 && (this.rideT = (this.rideT ?? 4) - dt) < 0) {
      this.rideT = 5 + Math.random() * 11;
      this.play('scream', { gain: (A.fair - 0.4) * 0.5, rate: 0.86 + Math.random() * 0.3, pan: Math.random() * 1.6 - 0.8 });
    }
    // the clock on the town hall, three strokes at most
    const hr = Math.floor(st.hour ?? 0);
    if (this.hr !== undefined && hr === (this.hr + 1) % 24 && st.church && hr > 6 && hr < 23) {
      const at = st.church;
      for (let i = 0; i < Math.min(3, hr % 12 || 12); i++)
        setTimeout(() => !this.hidden && this.wv && this.play('bell', { at, gain: 4.5, rate: at.rate }), i * 2300);
    }
    this.hr = hr;
    this._set('crowd', A.crowd * 0.42);
  }
  /** Birds one at a time: who sings depends on the hour and on the part of the island. */
  _wild(dt, st, A, night, rain) {
    if (A.wild < 0.4 || rain > 0.4 || A.fair > 0.5) return;
    if ((this.birdT = (this.birdT ?? 5) - dt) > 0) return;
    this.birdT = 8 + Math.random() * 18;
    const h = st.hour ?? 12,
      edge = (h > 4.6 && h < 8) || (h > 16.8 && h < 19.4),
      wet = st.part === 'right' || st.part === 'forgot',
      red = st.part === 'middle' || st.part === 'left' || st.part === 'top';
    if (night > 0.7) return;
    const L = [
      ['magpie', edge ? 3 : 2],
      ['crow', red ? 3 : 1],
      ['galah', red ? 2 : 1],
      ['kookaburra', edge ? 4 : wet ? 1 : 0.4],
      ['whipbird', wet ? 2.4 : 0],
    ];
    let q = Math.random() * L.reduce((a, b) => a + b[1], 0);
    const [name] = L.find((b) => (q -= b[1]) < 0) || L[0];
    this.play(name, {
      gain: (0.1 + Math.random() * 0.2) * A.wild * (st.inside ? 0.6 : 1),
      rate: 0.92 + Math.random() * 0.16,
      pan: Math.random() * 1.7 - 0.85,
    });
  }
  /** Stops engine and tire sounds at once (menus with their own scene). */
  hush() {
    for (const k in this.loops) this._set(k, 0);
    if (this.me) this.me.set(900, 0, 0, 1, 0);
    for (const [id, v] of this.voices) {
      v.stop();
      this.voices.delete(id);
    }
  }
  // --- radio
  /** Switches the music. recipe = null turns it off. */
  music(recipe, id) {
    if (!this.ready) {
      this.want = { recipe, id };
      return;
    }
    if (this.now?.id === id) return;
    const c = this.ctx,
      t = c.currentTime;
    if (this.now) {
      const o = this.now;
      o.g.gain.cancelScheduledValues(t);
      o.g.gain.setTargetAtTime(0, t, 0.22);
      setTimeout(() => {
        for (const s of o.src)
          try {
            s.stop();
          } catch (e) {
            /* already stopped */
          }
        o.g.disconnect();
      }, 1400);
      o.dead = true;
    }
    this.now = null;
    if (!recipe) return;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.setTargetAtTime(1, t + 0.1, 0.25);
    g.connect(this.bus.music);
    this.now = {
      id,
      recipe,
      g,
      index: 0,
      next: 0,
      src: [],
      seed: Math.floor(Math.random() * 1e6),
      sid: (this.sid = (this.sid || 0) + 1),
    };
    this._ask2();
  }
  _ask2() {
    const n = this.now;
    if (!n) return;
    this.w.postMessage({ t: 'music', id: n.sid, recipe: n.recipe, index: n.index++, seed: n.seed, sr: SR });
  }
  _block(m) {
    const n = this.now;
    if (!n || m.id !== n.sid) return;
    const c = this.ctx;
    const b = c.createBuffer(2, m.L.length, m.sr);
    b.copyToChannel(m.L, 0);
    b.copyToChannel(m.R, 1);
    const s = c.createBufferSource();
    s.buffer = b;
    s.connect(n.g);
    const at = Math.max(c.currentTime + 0.06, n.next);
    s.start(at);
    n.next = at + m.dur;
    n.src = n.src.filter((q) => !q.over);
    n.src.push(s);
    s.onended = () => {
      s.over = true;
      s.disconnect();
    };
    const ahead = n.next - c.currentTime;
    const wait = Math.max(50, (ahead - 14) * 1000);
    setTimeout(() => {
      if (this.now === n) this._ask2();
    }, wait);
  }
  tune(id) {
    const S = this.entry.music.stations;
    const st = S.find((q) => q.id === id);
    this.station = st || null;
    this.music(st || null, st ? 'st-' + st.id : 'off');
    return st;
  }
  // --- the host
  /** Says one of the host's lines: always as a subtitle event, and out loud if the player turned the voice on. */
  say(kind, vars = {}, force = false) {
    const L = this.entry.people.lines[kind];
    if (!L || (!force && this.t - this.lastLine < 5 && this.lastLine)) return;
    this.lastLine = this.t;
    let i = Math.floor(Math.random() * L.length);
    if (L.length > 1 && this.lastI?.[kind] === i) i = (i + 1) % L.length;
    this.lastI = { ...(this.lastI || {}), [kind]: i };
    const text = L[i].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
    this.onLine && this.onLine(this.entry.people.host, text);
    if (this.s.voice && window.speechSynthesis)
      try {
        const u = new SpeechSynthesisUtterance(text);
        const vs = speechSynthesis.getVoices();
        u.voice = vs.find((v) => /^en[-_]US/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
        if (u.voice) u.lang = u.voice.lang;
        u.rate = 1.05;
        u.pitch = 1.15;
        u.volume = clamp(this.s.master, 0, 1);
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } catch (e) {
        /* no speech on this device */
      }
  }
}

/** One running engine: loops recorded at several speeds, crossfaded by rpm and throttle. */
class Voice {
  constructor(sys, loops, full) {
    this.sys = sys;
    const c = sys.ctx;
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 9000;
    this.pan = c.createStereoPanner ? c.createStereoPanner() : null;
    this.lp.connect(this.out);
    if (this.pan) {
      this.out.connect(this.pan);
      this.pan.connect(sys.bus.engine);
    } else this.out.connect(sys.bus.engine);
    const pick = full ? loops : loops.filter((_, i) => i % 2 === 1 || i === loops.length - 1);
    this.n = pick.map((l) => {
      const mk = (b) => {
        const s = c.createBufferSource();
        s.buffer = b;
        s.loop = true;
        const g = c.createGain();
        g.gain.value = 0;
        s.connect(g);
        g.connect(this.lp);
        s.start(0, Math.random() * b.duration);
        return { s, g };
      };
      return { rpm: l.rpm, on: mk(l.on), off: full ? mk(l.off) : null };
    });
  }
  set(rpm, load, vol, dop = 1, pan = 0, inside = false) {
    const t = this.sys.ctx.currentTime,
      N = this.n;
    for (let i = 0; i < N.length; i++) {
      const l = N[i],
        a = i ? N[i - 1].rpm : 0,
        b = i < N.length - 1 ? N[i + 1].rpm : 1e9;
      let w = rpm <= l.rpm ? (i ? sat((rpm - a) / (l.rpm - a)) : 1) : i < N.length - 1 ? sat((b - rpm) / (b - l.rpm)) : 1;
      w = Math.sin(w * 1.5708);
      const r = clamp((rpm / l.rpm) * dop, 0.3, 3.2);
      l.on.s.playbackRate.setTargetAtTime(r, t, 0.025);
      const on = l.off ? w * Math.sqrt(0.1 + 0.9 * load) : w * (0.55 + 0.45 * load);
      l.on.g.gain.setTargetAtTime(on, t, 0.03);
      if (l.off) {
        l.off.s.playbackRate.setTargetAtTime(r, t, 0.025);
        l.off.g.gain.setTargetAtTime(w * Math.sqrt(1 - load) * 0.9, t, 0.03);
      }
    }
    this.out.gain.setTargetAtTime(vol, t, 0.05);
    this.lp.frequency.setTargetAtTime(inside ? 2600 + load * 1500 : 5200 + load * 6500, t, 0.06);
    if (this.pan) this.pan.pan.setTargetAtTime(pan, t, 0.05);
  }
  stop() {
    const c = this.sys.ctx,
      t = c.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0, t, 0.06);
    setTimeout(() => {
      for (const l of this.n)
        for (const k of [l.on, l.off])
          if (k)
            try {
              k.s.stop();
              k.s.disconnect();
            } catch (e) {
              /* already stopped */
            }
      this.out.disconnect();
    }, 500);
  }
}
