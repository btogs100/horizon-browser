// A few helpers for building the interface. Text always goes in as text, never as markup.
import { icon } from './icons.js';
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') {
      if (typeof v === 'string') e.style.cssText = v;
      else for (const [a, b] of Object.entries(v)) a.startsWith('--') ? e.style.setProperty(a, b) : (e.style[a] = b);
    } else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids);
  return e;
}
export function add(e, kids) {
  for (const k of [kids].flat(9)) {
    if (k == null || k === false) continue;
    e.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return e;
}
const holder = typeof document !== 'undefined' ? document.createElement('template') : null;
/** Icon as a node. The markup is our own, so it is safe to parse. */
export function ic(name, size = '1.4em', cls = '') {
  holder.innerHTML = icon(name, 24, cls);
  const s = holder.content.firstChild;
  s.style.width = s.style.height = typeof size === 'number' ? size + 'rem' : size;
  return s;
}
export const btn = (label, on, { cls = '', icon: i, title, off, ...rest } = {}) =>
  h('button', { class: `btn ${cls}`, type: 'button', onclick: on, title, disabled: !!off, ...rest }, i ? ic(i) : null, label);
export const clear = (e) => {
  while (e.firstChild) e.firstChild.remove();
  return e;
};
/** Slider with a live number. */
export function range(value, { min = 0, max = 1, step = 0.05, fmt = (v) => Math.round(v * 100) + '%', label, on }) {
  const out = h('output', {}, fmt(value));
  const set = (i) => {
    i.style.setProperty('--p', ((i.value - min) / (max - min)) * 100 + '%');
    out.textContent = fmt(+i.value);
  };
  const i = h('input', {
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    'aria-label': label,
    oninput: () => {
      set(i);
      on(+i.value);
    },
  });
  i.value = String(value);
  set(i);
  return h('div', { class: 'range' }, i, out);
}
export function toggle(value, on, label) {
  const b = h('button', {
    class: 'switch',
    type: 'button',
    role: 'switch',
    'aria-checked': String(!!value),
    'aria-label': label,
    onclick: () => {
      const v = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(v));
      on(v);
    },
  });
  return b;
}
export function seg(options, value, on, label, cls = '') {
  const box = h('div', { class: `seg ${cls}`, role: 'radiogroup', 'aria-label': label });
  const draw = (v) => {
    clear(box);
    for (const o of options)
      box.append(
        h(
          'button',
          {
            type: 'button',
            role: 'radio',
            'aria-checked': String(o.id === v),
            title: o.note,
            onclick: () => {
              draw(o.id);
              on(o.id);
              box.querySelector('[aria-checked="true"]')?.focus();
            },
          },
          o.name,
        ),
      );
  };
  draw(value);
  return box;
}
/** A row of a form: what it is about on the left, its control on the right. */
export const field = (label, control, note) => {
  const kind = ['switch', 'seg'].find((k) => control.classList?.contains(k));
  return h(
    'div',
    { class: kind ? `field has-${kind}` : 'field' },
    h('div', { class: 'l' }, label, note ? h('small', {}, note) : null),
    control,
  );
};
