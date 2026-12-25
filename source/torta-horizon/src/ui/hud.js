// Everything shown while driving. The rev counter is a half sun: its rays light up from left to right.
import { h, clear } from './dom.js';
import { MiniMap } from './map.js';
import { time, fmt } from '../game/economy.js';
import { keyName, padName } from '../game/input.js';
import { clamp, sat } from '../core/math.js';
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

const RAYS = 25;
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
      if (!r.clock) k.push(h('div', { class: 'num' }, `${Math.max(0, (C.gates.at(-1).d - me.dist) / 1000).toFixed(1)} km to go`));
      clear(el).append(...k);
    });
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
    g.clearRect(0, 0, 264, 180);
    const v = s.veh,
      red = v.spec.redline,
      x = sat(v.rpm / red);
    const cx = 148,
      cy = 112;
    const cut = Math.round(0.87 * (RAYS - 1));
    const blink = x > 0.965 && Math.floor(this.t * 14) % 2;
    for (let i = 0; i < RAYS; i++) {
      const f = i / (RAYS - 1),
        a = Math.PI + f * Math.PI;
      const lit = f <= x + 0.004;
      const hot = i >= cut;
      const r0 = 62,
        r1 = i % 4 === 0 ? 96 : 88;
      g.beginPath();
      const q = 0.045;
      g.moveTo(cx + Math.cos(a - q) * r0, cy + Math.sin(a - q) * r0);
      g.lineTo(cx + Math.cos(a - q * 0.7) * r1, cy + Math.sin(a - q * 0.7) * r1);
      g.lineTo(cx + Math.cos(a + q * 0.7) * r1, cy + Math.sin(a + q * 0.7) * r1);
      g.lineTo(cx + Math.cos(a + q) * r0, cy + Math.sin(a + q) * r0);
      g.closePath();
      g.fillStyle = lit ? (hot ? (blink ? '#fff' : '#ff6a4a') : '#f5b82e') : hot ? 'rgba(150,40,28,.62)' : 'rgba(28,18,20,.62)';
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = 'rgba(20,10,12,.75)';
      g.stroke();
    }
    g.beginPath();
    g.arc(cx, cy, 57, Math.PI, 0);
    g.closePath();
    g.fillStyle = 'rgba(28,18,20,.78)';
    g.fill();
    g.lineWidth = 2.4;
    g.strokeStyle =
      v.boost > 0.05 && (v.spec.curve === 'turbo' || v.spec.curve === 'diesel') ? '#52d6c4' : 'rgba(251,246,234,.35)';
    g.beginPath();
    g.arc(
      cx,
      cy,
      52,
      Math.PI,
      Math.PI + Math.PI * (v.spec.curve === 'turbo' || v.spec.curve === 'diesel' ? clamp(v.boost, 0.001, 1) : 1),
    );
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#fbf6ea';
    g.font = '46px Shrikhand, Georgia, serif';
    const gear = v.gear === -1 ? 'R' : v.gear === 0 ? 'N' : v.spec.curve === 'ev' ? 'D' : String(v.gear);
    g.fillText(gear, cx - 1, cy - 8);
    const mph = s.units === 'mph';
    const sp = Math.round(Math.abs(v.speed) * (mph ? 2.23694 : 3.6));
    g.font = '800 58px "Barlow Condensed", sans-serif';
    g.lineJoin = 'round';
    g.textAlign = 'right';
    g.lineWidth = 7;
    g.strokeStyle = 'rgba(20,10,12,.82)';
    g.strokeText(sp, cx + 34, 162);
    g.fillStyle = '#fff';
    g.fillText(sp, cx + 34, 162);
    g.font = '700 20px "Barlow Condensed", sans-serif';
    g.textAlign = 'left';
    g.lineWidth = 5;
    g.strokeText(mph ? 'mph' : 'km/h', cx + 41, 161);
    g.fillText(mph ? 'mph' : 'km/h', cx + 41, 161);
    const D = v.damage;
    if (D.body > 0.04) {
      const bx = 34,
        by = 104;
      g.save();
      g.translate(bx, by);
      const col = (q) => (q < 0.06 ? 'rgba(251,246,234,.75)' : q < 0.35 ? '#f5b82e' : '#ff6a4a');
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
