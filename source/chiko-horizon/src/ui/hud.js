// Everything shown while driving: the map in the frame of a road sign, the gear on another one, the speed in the letters of the shop, and
// the rev counter, which is a roll. The faster the engine turns, the more of it is golden brown, and in the end there is sauce on it.
import { h, clear } from './dom.js';
import { MiniMap } from './map.js';
import { time, fmt } from '../game/economy.js';
import { keyName, padName } from '../game/input.js';
import { clamp, sat, rng } from '../core/math.js';
import { Vector3 } from 'three';

const V3 = new Vector3();
/** A distance for people: meters up close, then kilometers or miles. */
export const away = (d, units) =>
  units === 'mph'
    ? d < 160
      ? `${Math.round(d * 1.094)} yd`
      : `${(d / 1609).toFixed(1)} mi`
    : d < 1000
      ? `${Math.round(d < 100 ? d : d / 10) * (d < 100 ? 1 : 10)} m`
      : `${(d / 1000).toFixed(1)} km`;

/** The roll lies along the lower edge of its canvas, 352 x 160 units. Sauce from here on. */
const RX = 14,
  RW = 324,
  RY = 122,
  RH = 42,
  RED = 0.87,
  INK = '#2b1d1a',
  FONT = '"Archivo Narrow", "Arial Narrow", sans-serif',
  SIGN = '"Bowlby One", "Arial Black", sans-serif';
export class Hud {
  constructor(root, art) {
    this.el = h('div', { class: 'hud off', 'aria-hidden': 'true' });
    const mc = h('canvas');
    this.gc = h('canvas');
    this.map = new MiniMap(mc, art);
    this.pos = h('div', { class: 'pos' });
    this.rivals = h('div', { class: 'rivals' });
    this.tim = h('div', { class: 'tim' });
    this.bank = h('div', { class: 'bank hide' });
    this.msg = h('div', { class: 'msg hide' });
    this.count = h('div', { class: 'count hide' });
    this.skill = h('div', { class: 'skill hide' });
    this.use = h('div', { class: 'use hide' });
    this.radio = h('div', { class: 'radio hide' });
    this.fps = h('div', { class: 'fps hide num' });
    this.where = h('div', { class: 'where hide' });
    this.mapBox = h('div', { class: 'map' }, mc);
    this.greet = h('div', { class: 'hello hide' });
    this.names = h('div', { class: 'names' });
    this.crew = h('div', { class: 'crew hide' });
    this.card = h('div', { class: 'card hide' });
    this.says = h('div', { class: 'says hide' });
    this.el.append(
      this.names,
      this.crew,
      this.card,
      this.says,
      this.pos,
      this.rivals,
      this.tim,
      this.bank,
      this.msg,
      this.count,
      this.skill,
      this.use,
      this.radio,
      this.fps,
      this.where,
      this.greet,
      this.mapBox,
      h('div', { class: 'gauge' }, this.gc),
    );
    root.append(this.el);
    this.g = this.gc.getContext('2d');
    this.t = 0;
    this.mt = 0;
    this.ct = 0;
    this.k = {};
    this.on = false;
  }
  show(on) {
    if (this.on === on) return;
    this.on = on;
    this.el.classList.toggle('off', !on);
    // what was being shouted when the display went dark is old news when it comes back
    if (!on) {
      this.mt = this.ct = 0;
      this.msg.classList.add('hide');
      this.count.classList.add('hide');
    }
  }
  /** Large message in the middle of the view for `sec` seconds. */
  say(text, sec = 2) {
    this.msg.textContent = text;
    this.msg.classList.remove('hide');
    this.mt = sec;
  }
  big(text, sec = 0.9) {
    this.count.textContent = text;
    this.count.classList.remove('hide');
    this.ct = sec;
  }
  station(name, note) {
    clear(this.radio).append(h('div', {}, name), h('div', { class: 'muted' }, note || ''));
    this.radio.classList.remove('hide');
    this.rt = 5;
  }
  place(name) {
    this.where.textContent = name;
    this.where.classList.remove('hide');
    this.wt = 4.5;
  }
  /** The green sign that stands where another part of the island begins. p: { name, sign } */
  hello(p) {
    const el = this.greet;
    el.className = 'hello hide';
    void el.offsetWidth; // starts the swing again
    el.className = 'hello';
    clear(el).append('Welcome to', h('b', {}, p.name), p.sign);
    this.ht = 4.2;
  }
  _set(k, el, v, fn) {
    if (this.k[k] === v) return;
    this.k[k] = v;
    fn(el, v);
  }
  prompt(p, input) {
    const id = p ? p.id + p.title + input.device : '';
    this._set('use', this.use, id, (el) => {
      el.classList.toggle('hide', !p);
      this.el.classList.toggle('near', !!p);
      if (!p) return;
      const m = input.map.use;
      clear(el).append(
        h('span', { class: 'key' }, input.device === 'pad' ? padName(m.pad) : keyName(m.keys.find(Boolean))),
        h('div', {}, h('b', {}, p.title), p.text),
      );
    });
  }
  // --- the convoy
  /** Names over the cars of friends. L: { id, name, color, x, y, z, note } in world coordinates. */
  tags(L, cam, units) {
    const T = (this.tagEls ||= new Map()),
      here = new Set(),
      seen = [],
      full = [];
    for (const q of L) {
      const p = V3.set(q.x, q.y, q.z),
        d = p.distanceTo(cam.position);
      p.project(cam);
      if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05 || d > 900) continue;
      seen.push({ q, d, x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight });
    }
    // whoever just said something comes first, then the nearest; a name that would cover one of those shrinks to its mark
    seen.sort((a, b) => !!b.q.said - !!a.q.said || a.d - b.d);
    for (const { q, d, x, y } of seen) {
      here.add(q.id);
      let t = T.get(q.id);
      if (!t) {
        t = { el: h('div', { class: 'tag' }), a: h('b'), b: h('span', { class: 'num' }) };
        t.el.append(t.a, t.b);
        this.names.append(t.el);
        T.set(q.id, t);
      }
      const far = away(d, units),
        note = q.note ? (q.said ? q.note : `${far}, ${q.note}`) : far;
      if (t.name !== q.name || t.said !== !!q.said || t.note?.length !== note.length) t.w = 0;
      if (t.name !== q.name) t.a.textContent = t.name = q.name;
      if (t.note !== note) t.b.textContent = t.note = note;
      if (t.said !== !!q.said) t.el.classList.toggle('said', (t.said = !!q.said));
      if (t.color !== q.color) t.el.style.setProperty('--c', (t.color = q.color));
      if (!t.w) [t.w, t.h] = [t.el.offsetWidth, t.el.offsetHeight];
      const s = clamp(1.08 - d / 900, 0.72, 1),
        r = { x, y, w: (t.w * s) / 2, h: t.h * s },
        gap = t.short ? 8 : -3, // a little stubborn, so that names do not blink
        short = full.some((o) => Math.abs(o.x - x) < o.w + r.w + gap && y - r.h < o.y + gap && o.y - o.h < y + gap);
      if (!short) full.push(r);
      if (t.short !== short) t.el.classList.toggle('short', (t.short = short));
      t.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${s.toFixed(3)})`;
      t.el.style.opacity = String(clamp(1.35 - d / 700, 0.35, 1).toFixed(2));
    }
    for (const [id, t] of T)
      if (!here.has(id)) {
        t.el.remove();
        T.delete(id);
      }
  }
  /** The members of the convoy and how far away they are. */
  friends(L, units) {
    const rows = L.map((q) => [
      q.name,
      q.color,
      q.same === false
        ? 'other version'
        : { menu: 'in the menu', photo: 'taking a photo', away: 'away', race: 'racing', load: 'on the way' }[q.doing] ||
          (q.dist == null ? '' : away(q.dist, units)),
    ]);
    this._set('crew', this.crew, JSON.stringify(rows), (el) => {
      el.classList.toggle('hide', !rows.length);
      clear(el).append(
        ...rows.map(([n, c, s]) =>
          h('div', {}, h('i', { style: { background: c } }), h('span', {}, n), h('span', { class: 'num' }, s)),
        ),
      );
    });
  }
  /** A call to race. c: { title, text, act: what the key does, left: 0..1 } or null. */
  call(c, input) {
    this._set('card', this.card, c ? c.title + c.text + c.act + input?.device : '', (el) => {
      el.classList.toggle('hide', !c);
      if (!c) return;
      const m = input.map.use;
      clear(el).append(
        h('b', {}, c.title),
        h('div', {}, c.text),
        ...(c.act
          ? [
              h(
                'div',
                { class: 'act' },
                h('span', { class: 'key' }, input.device === 'pad' ? padName(m.pad) : keyName(m.keys.find(Boolean))),
                c.act,
              ),
            ]
          : []),
        h('div', { class: 'bar' }, (this.cardBar = h('i'))),
      );
    });
    if (c) this.cardBar.style.width = `${clamp(c.left, 0, 1) * 100}%`;
  }
  /** Quick messages, numbered, with one of them selected. */
  phrases(L, at, input) {
    this.says.classList.toggle('hide', !L);
    this.crew.classList.toggle('under', !!L); // both do not fit with large text
    if (!L) return;
    const m = input.map,
      k = (a) => (input.device === 'pad' ? padName(m[a].pad) : keyName(m[a].keys.find(Boolean)));
    clear(this.says).append(
      ...L.map((t, i) => h('div', { class: i === at ? 'on' : '' }, h('span', { class: 'num' }, i + 1), t)),
      h(
        'p',
        {},
        input.device === 'pad' ? `${k('talk')} next, ${k('use')} sends` : `Number keys send, or ${k('talk')} and ${k('use')}`,
      ),
    );
  }
  /** s: { veh, units, race, skills, fps, minimap, dt } */
  update(dt, s) {
    if (!this.on) return;
    this.t += dt;
    for (const [k, el] of [
      ['mt', this.msg],
      ['ct', this.count],
      ['rt', this.radio],
      ['wt', this.where],
      ['ht', this.greet],
    ])
      if (this[k] > 0) {
        this[k] -= dt;
        if (this[k] <= 0) el.classList.add('hide');
      }
    this.frame = (this.frame || 0) + 1;
    this._gauge(s);
    if (this.frame % 2 === 0) this.map.draw(s.me, s.map);
    this.mapBox.classList.toggle('hide', !!s.map.off);
    const sk = s.skills;
    const act = sk && sk.active && sk.score * sk.mult > 40;
    this._set('ska', this.skill, act, (el, v) => el.classList.toggle('hide', !v));
    if (act && this.frame % 4 === 0)
      this._set('skv', this.skill, `${Math.round(sk.score * sk.mult)}|${sk.label}`, (el) => {
        clear(el).append(
          h('div', { class: 'sign num' }, fmt(sk.score * sk.mult)),
          `${sk.label}${sk.mult > 1 ? ` ×${sk.mult.toFixed(1)}` : ''}`,
        );
      });
    this._set('fps', this.fps, s.fps || '', (el, v) => {
      el.classList.toggle('hide', !v);
      el.textContent = v;
    });
    if (this.frame % 5 === 0) this._race(s.race, s);
  }
  _race(r, s) {
    const on = !!r && r.state !== 'over' && r.state !== 'load';
    this._set('ron', this.pos, on, (el, v) => {
      for (const e of [this.pos, this.tim, this.rivals]) e.classList.toggle('hide', !v);
      if (!v) this.bank.classList.add('hide');
    });
    if (!on) return;
    const me = r.me,
      C = r.c;
    if (r.clock) {
      this.bank.classList.remove('hide');
      this._set('bank', this.bank, r.bank.toFixed(1), (el, v) => {
        clear(el).append(h('div', { class: 'sign num' }, v), 'seconds left');
        el.classList.toggle('low', r.bank < 6);
      });
      this._set('pos', this.pos, `g${me.gate}`, (el) => {
        clear(el).append(
          h('div', { class: 'num' }, h('span', { class: 'sign' }, me.gate), h('span', { class: 'of' }, ` of ${C.gates.length}`)),
          'checkpoints',
        );
      });
      this.rivals.classList.add('hide');
    } else {
      this.bank.classList.add('hide');
      this.rivals.classList.remove('hide');
      this._set('pos', this.pos, `${me.pos}/${r.runners.length}`, (el) => {
        clear(el).append(
          h('div', { class: 'num' }, h('span', { class: 'sign' }, me.pos), h('span', { class: 'of' }, ` of ${r.runners.length}`)),
          'position',
        );
      });
      const list = r.order.map((q) => q.name + (q.out ? 'x' : '')).join() + Math.floor(s.t * 2);
      this._set('riv', this.rivals, list, (el) => {
        clear(el);
        r.order.forEach((q, i) => {
          const gap =
            q === me
              ? ''
              : q.out
                ? 'left'
                : q.dist < -5000
                  ? ''
                  : `${q.dist > me.dist ? '-' : '+'}${(Math.abs(q.dist - me.dist) / Math.max(9, me.veh.speed)).toFixed(1)}`;
          if (Math.abs(i + 1 - me.pos) < 3 || i === 0)
            el.append(
              h(
                'div',
                { class: q === me ? 'me' : '' },
                h('i', { class: 'num' }, i + 1),
                q.color ? h('i', { class: 'dot', style: { background: q.color } }) : null,
                h('span', { class: 'grow' }, q.name),
                h('span', { class: 'num' }, gap),
              ),
            );
        });
      });
    }
    this._set('tim', this.tim, `${time(r.t, 1)}|${me.lap}|${me.gate}`, (el) => {
      const k = [h('div', { class: 'big num' }, time(r.t, 1))];
      if (C.closed) k.push(h('div', { class: 'num' }, `Lap ${Math.min(me.lap, C.laps)} of ${C.laps}`));
      if (me.laps.length) k.push(h('div', { class: 'num' }, `Best lap ${time(Math.min(...me.laps))}`));
      if (!r.clock) k.push(h('div', { class: 'num' }, `${away(Math.max(0, C.gates.at(-1).d - me.dist), s.units)} to go`));
      clear(el).append(...k);
    });
  }
  /** Three rolls at the size of the display: raw, golden brown, and with sauce. */
  _bake(k) {
    if (this.bk === k) return this.rolls;
    this.bk = k;
    const R = rng('gauge'),
      out = new Path2D(),
      n = 40;
    for (let i = 0; i <= n; i++) {
      const a = ((i % n) / n) * 6.2832,
        c = Math.cos(a),
        s = Math.sin(a),
        w = 1 + Math.sin(a * 9 + 1) * 0.022;
      const x = RW / 2 + Math.sign(c) * Math.abs(c) ** 0.2 * (RW / 2 - 3),
        y = RH / 2 + 4 + Math.sign(s) * Math.abs(s) ** 0.55 * (RH / 2 - 1) * w;
      i ? out.lineTo(x, y) : out.moveTo(x, y);
    }
    out.closePath();
    const dots = Array.from({ length: 90 }, () => [
      8 + R() * (RW - 16),
      9 + R() * (RH - 10),
      1 + R() ** 2 * 3.4,
      0.6 + R() * 1.4,
      R(),
    ]);
    return (this.rolls = ['raw', 'done', 'sauce'].map((kind) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(RW * k);
      c.height = Math.ceil((RH + 8) * k);
      const g = c.getContext('2d');
      g.scale(k, k);
      g.fillStyle = kind === 'raw' ? '#f3e4c4' : kind === 'done' ? '#dc8f26' : '#d3341f';
      g.fill(out);
      g.save();
      g.clip(out);
      // light from above, crust below
      const q = g.createLinearGradient(0, 4, 0, RH + 4);
      q.addColorStop(0, kind === 'raw' ? 'rgba(255,255,255,.7)' : 'rgba(255,226,140,.75)');
      q.addColorStop(0.45, 'rgba(255,255,255,0)');
      q.addColorStop(1, kind === 'raw' ? 'rgba(180,140,80,.35)' : 'rgba(110,40,0,.5)');
      g.fillStyle = q;
      g.fillRect(0, 0, RW, RH + 8);
      for (const [x, y, rx, ry, t] of dots) {
        g.beginPath();
        g.ellipse(x, y, rx, ry, 0, 0, 7);
        g.fillStyle =
          kind === 'raw'
            ? `rgba(200,164,104,${0.2 + t * 0.2})`
            : t < 0.5
              ? `rgba(255,220,130,${0.35 + t * 0.6})`
              : `rgba(120,52,8,${t * 0.6})`;
        g.fill();
      }
      g.restore();
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.lineJoin = 'round';
      g.stroke(out);
      return c;
    }));
  }
  _gauge(s) {
    const c = this.gc,
      d = Math.min(2, devicePixelRatio || 1),
      w = c.clientWidth,
      H = c.clientHeight;
    if (!w) return;
    if (c.width !== Math.round(w * d)) {
      c.width = Math.round(w * d);
      c.height = Math.round(H * d);
    }
    const g = this.g,
      k = (w / 352) * d,
      v = s.veh,
      x = sat(v.rpm / v.spec.redline),
      ev = v.spec.curve === 'ev',
      hot = sat((x - 0.86) / 0.12),
      [raw, done, sauce] = this._bake(k);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    // the roll shakes when the engine is close to its limit
    const jx = hot * Math.sin(this.t * 71) * 1.1,
      jy = hot * Math.cos(this.t * 83) * 1.1,
      top = RY - RH / 2 - 4;
    g.setTransform(k, 0, 0, k, jx * k, jy * k);
    g.save();
    g.shadowColor = 'rgba(24,14,18,.6)';
    g.shadowBlur = 7 * k;
    g.shadowOffsetY = 2.5 * k;
    g.drawImage(raw, RX, top, RW, RH + 8);
    g.restore();
    const slice = (im, a, b) => {
      if (b - a < 0.004) return;
      g.drawImage(im, a * im.width, 0, (b - a) * im.width, im.height, RX + a * RW, top, (b - a) * RW, RH + 8);
    };
    slice(done, 0, Math.min(x, RED));
    if (x > RED) slice(x > 0.965 && Math.floor(this.t * 14) % 2 ? raw : sauce, RED, x);
    // a mark for every 1,000 revolutions
    const turns = ev ? 10 : v.spec.redline / 1000;
    g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 2.2;
    for (let i = 1; i < turns; i++) {
      const q = RX + (RW * i) / turns;
      g.beginPath();
      g.moveTo(q, RY + RH / 2 - 11);
      g.lineTo(q, RY + RH / 2 - 4);
      g.stroke();
    }
    // hot oil where raw turns into brown
    if (x > 0.02 && x < 0.985) {
      const q = RX + RW * x;
      g.fillStyle = '#fff6da';
      g.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const t = (this.t * (1.6 + x * 2) + i * 0.27) % 1;
        g.globalAlpha = 1 - t;
        g.beginPath();
        g.arc(q + Math.sin(i * 9 + this.t * 3) * 5, RY + RH / 2 - 4 - t * (RH - 4), 1.6 + t * 2.6, 0, 7);
        g.fill();
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    // boost, as a squeeze of blue above the roll
    if (v.spec.curve === 'turbo' || v.spec.curve === 'diesel')
      for (const [a, col, lw] of [
        [1, 'rgba(24,14,18,.72)', 8],
        [clamp(v.boost, 0.002, 1), '#7fc8ea', 4],
      ]) {
        g.beginPath();
        g.moveTo(98, top - 7);
        g.lineTo(98 + 172 * a, top - 7);
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.stroke();
      }
    // the gear, on a yellow sign
    const gear = v.gear === -1 ? 'R' : v.gear === 0 ? 'N' : ev ? 'D' : String(v.gear);
    g.save();
    g.translate(48, 47);
    g.save();
    g.rotate(Math.PI / 4);
    g.shadowColor = 'rgba(24,14,18,.6)';
    g.shadowBlur = 7 * k;
    g.fillStyle = '#f7c22e';
    g.beginPath();
    g.roundRect(-28, -28, 56, 56, 7);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    g.beginPath();
    g.roundRect(-24, -24, 48, 48, 5);
    g.stroke();
    g.restore();
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = INK;
    g.font = `35px ${SIGN}`;
    g.fillText(gear, 0, 12.6);
    g.restore();
    const mph = s.units === 'mph',
      sp = String(Math.round(Math.abs(v.speed) * (mph ? 2.23694 : 3.6)));
    const text = (t, tx, ty, font, lw, al) => {
      g.font = font;
      g.textAlign = al;
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(24,14,18,.86)';
      g.lineWidth = lw;
      g.strokeText(t, tx, ty);
      g.fillStyle = '#fffdf4';
      g.fillText(t, tx, ty);
    };
    text(sp, 246, 80, `66px ${SIGN}`, 9, 'right');
    text(mph ? 'mph' : 'km/h', 256, 79, `700 25px ${FONT}`, 6, 'left');
    const D = v.damage;
    if (D.body > 0.04) {
      g.save();
      g.translate(326, 36);
      g.scale(0.92, 0.92);
      const col = (q) => (q < 0.06 ? 'rgba(255,255,255,.86)' : q < 0.35 ? '#ffce5c' : '#ff7a5e');
      for (const [p, a, b, c2, d2] of [
        [D.front, -9, -30, 9, -30],
        [D.rear, -9, 30, 9, 30],
        [D.left, -15, -22, -15, 22],
        [D.right, 15, -22, 15, 22],
      ])
        for (const [q, lw] of [
          ['rgba(24,14,18,.85)', 9],
          [col(p), 5],
        ]) {
          g.strokeStyle = q;
          g.lineWidth = lw;
          g.beginPath();
          g.moveTo(a, b);
          g.lineTo(c2, d2);
          g.stroke();
        }
      if (D.engine > 0.1) {
        g.fillStyle = col(D.engine);
        g.fillRect(-6, -18, 12, 9);
      }
      if (D.steering > 0.1 || D.suspension > 0.1) {
        g.fillStyle = col(Math.max(D.steering, D.suspension));
        g.fillRect(-6, 6, 12, 9);
      }
      g.restore();
    }
  }
}
