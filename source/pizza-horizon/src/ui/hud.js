// Everything shown while driving. The rev counter is a pizza that gets served slice by slice; the last slice is burnt.
import { h, clear } from './dom.js';
import { MiniMap, feet, altitude } from './map.js';
import { time, fmt } from '../game/economy.js';
import { keyName, padName } from '../game/input.js';
import { clamp, damp, sat, rng } from '../core/math.js';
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

/** The pan is 270 degrees of a circle; the missing quarter at the bottom is where the gear goes. */
const A0 = Math.PI * 0.75,
  SWEEP = Math.PI * 1.5,
  SLICES = 9,
  RED = 0.87;
/** The whole pizza, drawn once: crust, cheese, toppings, and a charred end. `r` is the outer radius. */
function bake(r, hole) {
  const c = document.createElement('canvas'),
    R = rng('pizza'),
    n = Math.ceil(r * 2 + 8);
  c.width = c.height = n;
  const g = c.getContext('2d'),
    o = n / 2,
    at = (a, q) => [o + Math.cos(a) * q, o + Math.sin(a) * q];
  const ring = (r0, r1, col, a0 = A0, a1 = A0 + SWEEP, wob = 0) => {
    g.beginPath();
    for (let a = a0; a <= a1 + 0.001; a += (a1 - a0) / 90)
      g.lineTo(...at(a, r1 + (wob ? Math.sin(a * 23) * wob + Math.sin(a * 41 + 2) * wob * 0.7 : 0)));
    for (let a = a1; a >= a0 - 0.001; a -= (a1 - a0) / 60) g.lineTo(...at(a, r0));
    g.closePath();
    g.fillStyle = col;
    g.fill();
  };
  const cut = A0 + SWEEP * RED;
  ring(hole, r, '#8f5520', A0, A0 + SWEEP, r * 0.006);
  ring(hole, r * 0.985, '#d69a4c', A0, A0 + SWEEP, r * 0.006);
  ring(hole, r * 0.93, '#e8b868', A0, A0 + SWEEP, r * 0.004);
  ring(hole, r * 0.865, '#b9452c', A0, A0 + SWEEP, r * 0.008);
  ring(hole, r * 0.835, '#f2c04f', A0, A0 + SWEEP, r * 0.012);
  // melted patches
  for (let i = 0; i < 46; i++) {
    const [x, y] = at(A0 + R() * SWEEP, hole + r * 0.05 + R() * (r * 0.74 - hole));
    g.fillStyle = R() < 0.5 ? 'rgba(255,238,190,.75)' : 'rgba(222,140,48,.5)';
    g.beginPath();
    g.ellipse(x, y, r * (0.02 + R() * 0.035), r * (0.015 + R() * 0.025), R() * 3, 0, 7);
    g.fill();
  }
  const step = SWEEP / SLICES;
  for (let i = 0; i < SLICES - 1; i++) {
    const a = A0 + step * (i + 0.5) + (R() - 0.5) * 0.12,
      q = hole + (r * 0.835 - hole) * (i % 2 ? 0.36 : 0.62),
      [x, y] = at(a, q),
      k = r * 0.108;
    g.fillStyle = '#7f2617';
    g.beginPath();
    g.arc(x, y, k, 0, 7);
    g.fill();
    g.fillStyle = '#c44b30';
    g.beginPath();
    g.arc(x - k * 0.05, y - k * 0.08, k * 0.86, 0, 7);
    g.fill();
    g.fillStyle = '#e58d6c';
    for (const [u, v, w] of [
      [-0.3, -0.3, 0.16],
      [0.32, 0.2, 0.2],
      [-0.2, 0.4, 0.13],
    ]) {
      g.beginPath();
      g.arc(x + u * k, y + v * k, w * k, 0, 7);
      g.fill();
    }
    // a leaf or an olive in the next free spot
    const [lx, ly] = at(a + step * 0.36, hole + (r * 0.835 - hole) * (i % 2 ? 0.74 : 0.3));
    if (i % 3 === 1) {
      g.strokeStyle = '#2d2a33';
      g.lineWidth = r * 0.03;
      g.beginPath();
      g.arc(lx, ly, r * 0.038, 0, 7);
      g.stroke();
    } else {
      g.fillStyle = '#4f7f33';
      g.beginPath();
      g.ellipse(lx, ly, r * 0.062, r * 0.03, a, 0, 7);
      g.fill();
    }
  }
  // the end that stayed in the oven too long
  const burn = (a0, a1, col) => ring(hole, r + 1, col, a0, a1);
  g.globalCompositeOperation = 'source-atop';
  burn(cut - 0.05, A0 + SWEEP + 0.02, 'rgba(52,18,8,.42)');
  burn(cut, A0 + SWEEP + 0.02, 'rgba(38,12,6,.62)');
  for (let i = 0; i < 26; i++) {
    const [x, y] = at(cut + R() * (A0 + SWEEP - cut), hole + R() * (r - hole));
    g.fillStyle = R() < 0.35 ? 'rgba(226,86,40,.8)' : 'rgba(12,6,6,.75)';
    g.beginPath();
    g.arc(x, y, r * (0.012 + R() * 0.03), 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = r * 0.022;
  for (let i = 1; i < SLICES; i++) {
    g.beginPath();
    g.moveTo(...at(A0 + step * i, hole - 2));
    g.lineTo(...at(A0 + step * i, r + 4));
    g.stroke();
  }
  return c;
}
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
    this.ac = h('canvas');
    this.altBox = h('div', { class: 'alti' }, this.ac);
    this.region = art.region;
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
      this.mapBox,
      this.altBox,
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
    ])
      if (this[k] > 0) {
        this[k] -= dt;
        if (this[k] <= 0) el.classList.add('hide');
      }
    this.frame = (this.frame || 0) + 1;
    this._gauge(s);
    if (this.frame % 2 === 0) this.map.draw(s.me, s.map);
    this.mapBox.classList.toggle('hide', !!s.map.off);
    this.altBox.classList.toggle('solo', !!s.map.off);
    if (this.frame % 3 === 0) this._alti(s, dt * 3);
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
        clear(el).append(h('div', { class: 'sign num shade' }, v), 'seconds left');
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
  /** The altimeter: a slope with the snow line on it and a flag where the car is. */
  _alti(s, dt) {
    const c = this.ac,
      d = Math.min(2, devicePixelRatio || 1),
      w = c.clientWidth,
      H = c.clientHeight;
    if (!w) return;
    if (c.width !== Math.round(w * d)) {
      c.width = Math.round(w * d);
      c.height = Math.round(H * d);
    }
    const g = c.getContext('2d'),
      k = (w / 121) * d;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, 121, 202);
    const lo = 40,
      hi = 1044,
      top = 24,
      bot = 196,
      Y = (y) => bot - Math.sqrt(sat((y - lo) / (hi - lo))) * (bot - top);
    this.ay = this.ay === undefined ? s.alt : damp(this.ay, s.alt, 5, dt);
    const slope = () => {
      g.beginPath();
      g.moveTo(5, bot);
      g.lineTo(5, 168);
      g.lineTo(9, 150);
      g.lineTo(8, 128);
      g.lineTo(14, 108);
      g.lineTo(13, 84);
      g.lineTo(19, 58);
      g.lineTo(18, 44);
      g.lineTo(24, top);
      g.lineTo(29, 40);
      g.lineTo(31, 62);
      g.lineTo(36, 92);
      g.lineTo(37, 120);
      g.lineTo(42, 156);
      g.lineTo(44, bot);
      g.closePath();
    };
    slope();
    g.save();
    g.shadowColor = 'rgba(20,10,4,.6)';
    g.shadowBlur = 6 * k;
    g.fillStyle = '#5f7f4c';
    g.fill();
    g.restore();
    g.save();
    slope();
    g.clip();
    g.fillStyle = '#c9a25a';
    g.fillRect(0, Y(110), 60, 100);
    const sy = Y(Math.max(lo, s.snow));
    g.fillStyle = '#f6f9fb';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(60, 0);
    g.lineTo(60, sy);
    for (let x = 60; x >= 0; x -= 6) g.lineTo(x, sy + ((x / 6) % 2 ? 3.5 : -1.5));
    g.fill();
    g.restore();
    slope();
    g.lineWidth = 2.4;
    g.lineJoin = 'round';
    g.strokeStyle = '#2b1a10';
    g.stroke();
    // the flag
    const y = Y(this.ay);
    g.beginPath();
    g.moveTo(16, y);
    g.lineTo(33, y - 7.5);
    g.lineTo(33, y + 7.5);
    g.closePath();
    g.fillStyle = '#ffc861';
    g.strokeStyle = '#2b1a10';
    g.lineWidth = 2.4;
    g.stroke();
    g.fill();
    const mph = s.units === 'mph',
      n = mph ? Math.round(feet(this.region, this.ay) / 10) * 10 : Math.round(altitude(this.region, this.ay) / 5) * 5;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.strokeStyle = 'rgba(24,14,8,.86)';
    g.font = '800 17px "National Park", system-ui, sans-serif';
    g.lineWidth = 5;
    const ty = clamp(y, 34, 186),
      txt = n.toLocaleString('en-US');
    g.strokeText(txt, 38, ty - 1);
    g.fillStyle = '#fff';
    g.fillText(txt, 38, ty - 1);
    const m = g.measureText(txt).width;
    g.font = '800 12px "National Park", system-ui, sans-serif';
    g.lineWidth = 4;
    g.strokeText(mph ? 'ft' : 'm', 41 + m, ty);
    g.fillText(mph ? 'ft' : 'm', 41 + m, ty);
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
      k = (w / 264) * d;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, 264, 210);
    const v = s.veh,
      red = v.spec.redline,
      x = sat(v.rpm / red);
    const cx = 158,
      cy = 100,
      ro = 92,
      hole = 47;
    if (this.bk !== k) {
      this.bk = k;
      this.pizza = bake(ro * k, hole * k);
    }
    // the pan
    g.beginPath();
    g.arc(cx, cy, ro + 5, A0 - 0.05, A0 + SWEEP + 0.05);
    g.arc(cx, cy, hole - 3, A0 + SWEEP + 0.09, A0 - 0.09, true);
    g.closePath();
    g.fillStyle = 'rgba(30,22,18,.74)';
    g.fill();
    g.lineWidth = 2.6;
    g.strokeStyle = 'rgba(255,244,218,.62)';
    g.stroke();
    g.lineWidth = 1.2;
    g.strokeStyle = 'rgba(255,244,218,.2)';
    for (let i = 1; i < SLICES; i++) {
      const a = A0 + (SWEEP * i) / SLICES;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (hole + 2), cy + Math.sin(a) * (hole + 2));
      g.lineTo(cx + Math.cos(a) * ro, cy + Math.sin(a) * ro);
      g.stroke();
    }
    g.beginPath();
    g.arc(cx, cy, ro - 1, A0 + SWEEP * RED, A0 + SWEEP);
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(226,86,40,.8)';
    g.stroke();
    // what has been served so far
    const end = A0 + SWEEP * Math.max(0.004, x);
    g.save();
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, ro + 6, A0 - 0.02, end);
    g.closePath();
    g.clip();
    g.drawImage(
      this.pizza,
      cx - this.pizza.width / 2 / k,
      cy - this.pizza.height / 2 / k,
      this.pizza.width / k,
      this.pizza.height / k,
    );
    if (x > 0.965 && Math.floor(this.t * 14) % 2) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,120,60,.38)';
      g.fillRect(0, 0, 264, 210);
    }
    g.restore();
    // boost
    const blown = v.spec.curve === 'turbo' || v.spec.curve === 'diesel';
    if (blown) {
      g.beginPath();
      g.arc(cx, cy, hole - 7, A0, A0 + SWEEP);
      g.lineWidth = 3.4;
      g.strokeStyle = 'rgba(255,244,218,.22)';
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, hole - 7, A0, A0 + SWEEP * clamp(v.boost, 0.002, 1));
      g.strokeStyle = '#7cc3e0';
      g.stroke();
    }
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    const mph = s.units === 'mph';
    const sp = Math.round(Math.abs(v.speed) * (mph ? 2.23694 : 3.6));
    const ink = 'rgba(24,14,8,.86)';
    g.font = '800 45px "National Park", system-ui, sans-serif';
    g.lineWidth = 7;
    g.strokeStyle = ink;
    g.strokeText(sp, cx, cy + 12);
    g.fillStyle = '#fff';
    g.fillText(sp, cx, cy + 12);
    g.font = '800 15px "National Park", system-ui, sans-serif';
    g.lineWidth = 4;
    g.strokeText(mph ? 'mph' : 'km/h', cx, cy + 29);
    g.fillText(mph ? 'mph' : 'km/h', cx, cy + 29);
    // the gear sits where the first slice went
    g.fillStyle = '#ffc861';
    g.font = '52px "Alfa Slab One", Georgia, serif';
    const gear = v.gear === -1 ? 'R' : v.gear === 0 ? 'N' : v.spec.curve === 'ev' ? 'D' : String(v.gear);
    g.lineWidth = 8;
    g.strokeStyle = ink;
    g.strokeText(gear, cx, cy + 96);
    g.fillText(gear, cx, cy + 96);
    const D = v.damage;
    if (D.body > 0.04) {
      const bx = 30,
        by = 150;
      g.save();
      g.translate(bx, by);
      const col = (q) => (q < 0.06 ? 'rgba(255,248,232,.78)' : q < 0.35 ? '#ffc861' : '#ff7a58');
      g.lineWidth = 5;
      g.lineCap = 'round';
      for (const [p, a, b, c2, d2] of [
        [D.front, -9, -30, 9, -30],
        [D.rear, -9, 30, 9, 30],
        [D.left, -15, -22, -15, 22],
        [D.right, 15, -22, 15, 22],
      ]) {
        g.strokeStyle = 'rgba(20,10,12,.8)';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c2, d2);
        g.stroke();
        g.strokeStyle = col(p);
        g.lineWidth = 5;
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
