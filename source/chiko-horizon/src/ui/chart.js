// Price history: one line (average price paid per day) with the day's range as a wash behind it.
// Hover or arrow keys move a crosshair; the same numbers are available as a table.
import { h, clear } from './dom.js';
import { fmt } from '../game/economy.js';
const NS = 'http://www.w3.org/2000/svg';
const S = (t, a, x) => {
  const e = document.createElementNS(NS, t);
  for (const k in a) e.setAttribute(k, a[k]);
  if (x != null) e.textContent = x;
  return e;
};
const nice = (v) => {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};
const compact = (v) => (v >= 1e6 ? +(v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? +(v / 1e3).toFixed(1) + 'K' : fmt(v));
const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
export function priceChart(rows, { line = '#ffc23a', surface = '#262122', ink = 'currentColor' } = {}) {
  const W = 520,
    H = 176,
    L = 46,
    R = 58,
    T = 12,
    B = 24;
  const lo = Math.min(...rows.map((r) => r.low)),
    hi = Math.max(...rows.map((r) => r.high));
  const st = nice((hi - lo) / 3 || 1);
  const y0 = Math.max(0, Math.floor(lo / st) * st),
    y1 = Math.ceil(hi / st) * st;
  const X = (i) => L + ((W - L - R) * i) / (rows.length - 1),
    Y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0 || 1));
  const box = h('div', { class: 'chart' });
  const s = S('svg', {
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    tabindex: '0',
    'aria-label': `Average sale price over the last ${rows.length} days. Now about ${fmt(rows.at(-1).avg)} credits, lowest day ${fmt(Math.min(...rows.map((r) => r.avg)))}, highest day ${fmt(Math.max(...rows.map((r) => r.avg)))}.`,
  });
  const mute = 'currentColor', // it hangs on the letter board, and takes the color of the letters
    grid = 'currentColor';
  const text = (x, y, t, o = {}) =>
    S('text', { x, y, fill: mute, 'font-size': 13.5, 'font-weight': 600, 'fill-opacity': 0.86, ...o }, t);
  for (let v = y0; v <= y1 + 1e-6; v += st) {
    s.append(
      S('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: grid, 'stroke-opacity': 0.22, 'stroke-width': 1 }),
      text(L - 7, Y(v) + 4, compact(v), { 'text-anchor': 'end' }),
    );
  }
  for (const i of [0, 10, 20]) s.append(text(X(i), H - 6, day(rows[i].t), { 'text-anchor': i ? 'middle' : 'start' }));
  s.append(text(X(rows.length - 1), H - 6, 'Today', { 'text-anchor': 'middle' }));
  const up = rows.map((r, i) => `${X(i).toFixed(1)} ${Y(r.high).toFixed(1)}`),
    dn = rows.map((r, i) => `${X(i).toFixed(1)} ${Y(r.low).toFixed(1)}`).reverse();
  s.append(
    S('path', { d: `M${up.join('L')}L${dn.join('L')}Z`, fill: line, opacity: 0.17 }),
    S('path', {
      d: 'M' + rows.map((r, i) => `${X(i).toFixed(1)} ${Y(r.avg).toFixed(1)}`).join('L'),
      fill: 'none',
      stroke: line,
      'stroke-width': 2,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    }),
  );
  const e = rows.at(-1),
    n = rows.length - 1;
  s.append(
    S('circle', { cx: X(n), cy: Y(e.avg), r: 4.5, fill: line, stroke: surface, 'stroke-width': 2 }),
    S('text', { x: X(n) + 9, y: Y(e.avg) + 5, fill: ink, 'font-size': 15, 'font-weight': 700 }, compact(e.avg)),
  );
  const cross = S('g', { visibility: 'hidden' });
  const vl = S('line', { y1: T, y2: H - B, stroke: 'currentColor', 'stroke-opacity': 0.6, 'stroke-width': 1 }),
    dot = S('circle', { r: 4.5, fill: line, stroke: surface, 'stroke-width': 2 });
  cross.append(vl, dot);
  s.append(cross);
  const tip = h('div', { class: 'tip hide' });
  let cur = -1;
  const show = (i) => {
    i = Math.max(0, Math.min(n, i));
    cur = i;
    const r = rows[i];
    cross.setAttribute('visibility', 'visible');
    vl.setAttribute('x1', X(i));
    vl.setAttribute('x2', X(i));
    dot.setAttribute('cx', X(i));
    dot.setAttribute('cy', Y(r.avg));
    clear(tip);
    tip.append(
      h('b', { class: 'num' }, fmt(r.avg)),
      h('div', {}, `${i === n ? 'Today' : day(r.t)}, ${r.n} ${r.n === 1 ? 'sale' : 'sales'}`),
      h('div', { class: 'num' }, `${fmt(r.low)} to ${fmt(r.high)}`),
    );
    tip.classList.remove('hide');
    tip.style.left = Math.max(15, Math.min(85, (X(i) / W) * 100)) + '%';
    tip.style.top = (Y(r.high) / H) * 100 + '%';
  };
  const hide = () => {
    cross.setAttribute('visibility', 'hidden');
    tip.classList.add('hide');
    cur = -1;
  };
  s.addEventListener('pointermove', (ev) => {
    const b = s.getBoundingClientRect();
    show(Math.round((((ev.clientX - b.left) / b.width) * W - L) / ((W - L - R) / n)));
  });
  s.addEventListener('pointerleave', hide);
  s.addEventListener('blur', hide);
  s.addEventListener('focus', () => show(n));
  s.addEventListener('keydown', (ev) => {
    if (ev.code === 'ArrowLeft' || ev.code === 'ArrowRight') {
      show((cur < 0 ? n : cur) + (ev.code === 'ArrowLeft' ? -1 : 1));
      ev.preventDefault();
      ev.stopPropagation();
    }
  });
  box.append(s, tip);
  return box;
}
export const priceTable = (rows) =>
  h(
    'table',
    {},
    h(
      'thead',
      {},
      h(
        'tr',
        {},
        h('th', {}, 'Day'),
        h('th', { class: 'n' }, 'Average'),
        h('th', { class: 'n' }, 'Lowest'),
        h('th', { class: 'n' }, 'Highest'),
        h('th', { class: 'n' }, 'Sales'),
      ),
    ),
    h(
      'tbody',
      {},
      [...rows]
        .reverse()
        .map((r, i) =>
          h(
            'tr',
            {},
            h('td', {}, i ? day(r.t) : 'Today'),
            h('td', { class: 'n' }, fmt(r.avg)),
            h('td', { class: 'n' }, fmt(r.low)),
            h('td', { class: 'n' }, fmt(r.high)),
            h('td', { class: 'n' }, r.n),
          ),
        ),
    ),
  );
