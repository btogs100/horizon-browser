// Drawn pieces that several pages share: the shop wall behind the menus, the fly strips in the doorway, the roll that browns while the
// game loads, the ribbons from the show, the seven rubber stamps, the portraits, and the last picture.
import { rng, clamp } from '../core/math.js';

const INK = '#2b1d1a',
  BATTER = '#f5b21c',
  CRUST = '#a8621a',
  SAUCE = '#d3341f',
  GUM = '#2f6b4f',
  GALAH = '#ef7f98',
  SKY = '#1d8fd0';
const svg = (markup) => {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstChild;
};
const f1 = (v) => Math.round(v * 10) / 10;
let uid = 0;

/** A smooth line through points, as SVG path data. */
export const curve = (P) => {
  let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[i],
      c = P[i + 1],
      e = P[Math.min(P.length - 1, i + 2)];
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d;
};

/** The wall of the shop: square tiles that somebody wipes twice a day, and a colored row where the counter used to end. */
export function tiles({ w = 0, hgt = 0 } = {}) {
  const W = w || Math.max(640, globalThis.innerWidth || 1280),
    H = hgt || Math.max(400, globalThis.innerHeight || 720),
    c = Math.max(26, Math.round(Math.min(W / 1280, H / 720) * 46)),
    k = 't' + uid++,
    R = rng('wall'),
    band = Math.floor((H * 0.74) / c),
    tile = (id, col, lo, hi, grout) =>
      `<pattern id="${id}" width="${c}" height="${c}" patternUnits="userSpaceOnUse"><path d="M0 0h${c}v${c}H0z" fill="${grout}"/><rect x="1.500" y="1.500" width="${c - 3}" height="${c - 3}" rx="${f1(c * 0.09)}" fill="${lo}"/><rect x="1.500" y="1.500" width="${c - 3}" height="${f1(c * 0.86)}" rx="${f1(c * 0.09)}" fill="${col}"/><path d="M${f1(c * 0.14)} ${f1(c * 0.3)}V${f1(c * 0.18)}q0 ${f1(-c * 0.05)} ${f1(c * 0.05)} ${f1(-c * 0.05)}H${f1(c * 0.62)}" fill="none" stroke="${hi}" stroke-width="${f1(c * 0.045)}" stroke-linecap="round"/></pattern>`;
  // a few tiles were replaced over the years, and the new ones never quite matched
  let odd = '';
  for (let i = 0; i < 26; i++) {
    const x = Math.floor((R() * W) / c) * c,
      y = Math.floor(R() * band) * c;
    odd += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${c - 3}" height="${c - 3}" rx="${f1(c * 0.09)}" fill="${['#dfeae2', '#f1ead9', '#e6eef0'][i % 3]}"/>`;
  }
  let row = '';
  const cols = [GALAH, '#fffdf4', GUM, BATTER, '#fffdf4', SKY];
  for (let i = 0; i * c < W + c; i++) {
    const x = i * c,
      y = band * c,
      col = cols[i % cols.length];
    row += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${c - 3}" height="${c - 3}" rx="${f1(c * 0.09)}" fill="${col}"/><path d="M${x + c / 2} ${f1(y + c * 0.22)}L${f1(x + c * 0.78)} ${y + c / 2} ${x + c / 2} ${f1(y + c * 0.78)} ${f1(x + c * 0.22)} ${y + c / 2}z" fill="${col === '#fffdf4' ? SAUCE : '#fffdf4'}" fill-opacity="${col === '#fffdf4' ? 1 : 0.9}"/>`;
  }
  return svg(
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${tile(k + 'a', '#eff5ef', '#d9e4da', '#fff', '#c6d3c9')}${tile(k + 'b', '#3a7a5c', '#28583f', '#6fa389', '#1f4a36')}<radialGradient id="${k}l" cx=".5" cy=".1" r=".95"><stop offset="0" stop-color="#fffbe6" stop-opacity=".7"/><stop offset=".55" stop-color="#fffbe6" stop-opacity="0"/><stop offset="1" stop-color="#1a1d36" stop-opacity=".34"/></radialGradient></defs><path d="M0 0h${W}v${H}H0z" fill="url(#${k}a)"/>${odd}<path d="M0 ${band * c}h${W}v${H}H0z" fill="url(#${k}b)"/>${row}<path d="M0 0h${W}v${H}H0z" fill="url(#${k}l)"/></svg>`,
  );
}
/** Colors of the strips, in the order in which they came out of the box. */
export const STRIPS = [BATTER, GALAH, SKY, GUM, SAUCE, '#3fa7a5', '#e8822a', '#8d7cc0', '#6f7a72'];
/** Half of the door curtain, held aside so that one can see the world. side: 'left' or 'right'. It keeps the flies out. It keeps most of the flies out. */
export function flyStrips(side) {
  const R = rng('door' + side),
    k = 'd' + uid++,
    right = side === 'right';
  let defs = '',
    s = '';
  STRIPS.forEach((c, i) => {
    defs += `<linearGradient id="${k}${i}"><stop offset="0" stop-color="${c}"/><stop offset=".22" stop-color="#fff" stop-opacity="1"/><stop offset=".3" stop-color="${c}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  });
  for (let i = 15; i >= 0; i--) {
    const x = 2 + i * 29,
      l = 742 - i * 38 + R() * 46,
      a = -(i * i) * 0.5,
      e = a * 1.5 - R() * 8,
      n = (i * 4) % STRIPS.length;
    s += `<path style="--d:${f1(-R() * 11)}s" d="M${x}-8h26q${f1(a)} ${f1(l * 0.52)} ${f1(e)} ${f1(l)}l-26 ${f1(5 - R() * 10)}q${f1(-e * 0.42)} ${f1(-l * 0.48)} ${f1(-e)} ${f1(-l)}z" fill="url(#${k}${n})" stroke="${INK}" stroke-opacity=".4"/>`;
  }
  return svg(
    `<svg class="strips ${side}" viewBox="0 0 560 720" preserveAspectRatio="none" aria-hidden="true"><defs>${defs}</defs><g${right ? ' transform="translate(560 0) scale(-1 1)"' : ''}>${s}</g></svg>`,
  );
}

/** The outline of a roll, lying down, w long and t thick, around (0, 0): two blunt ends and a skin that has bubbled. */
const rollPath = (w, t, seed = 'roll') => {
  const R = rng(seed),
    P = [],
    n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      e = 0.24; // close to a rectangle, with round ends
    P.push([
      Math.sign(c) * Math.abs(c) ** e * (w / 2) * (1 + (R() - 0.5) * 0.02),
      Math.sign(s) * Math.abs(s) ** 0.62 * (t / 2) * (1 + (R() - 0.5) * 0.12),
    ]);
  }
  P.push(P[0]);
  return curve(P) + 'z';
};
/** Blisters and crumbs on the crust. */
const crumbs = (w, t, n, seed, cols = ['#ffd27a', '#8a4a10']) => {
  const R = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++)
    s += `<ellipse cx="${f1((R() - 0.5) * w * 0.92)}" cy="${f1((R() - 0.5) * t * 0.74)}" rx="${f1(1.4 + R() * t * 0.07)}" ry="${f1(1 + R() * t * 0.045)}" fill="${cols[i % 2]}" opacity="${f1(0.35 + R() * 0.45)}"/>`;
  return s;
};

/** The loading bar: a pale roll that turns golden from left to right. Returns { el, set(0..1) }. */
export function fryer() {
  const k = 'f' + uid++,
    d = rollPath(400, 40),
    el = svg(
      `<svg class="fry" viewBox="0 0 440 74" aria-hidden="true"><defs><clipPath id="${k}"><rect class="done" x="16" y="0" width="0" height="74"/></clipPath></defs><path d="M8 40q18-9 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 28 0v26q0 6-6 6H14q-6 0-6-6z" fill="${BATTER}" opacity=".45"/><g transform="translate(220 36)"><path d="${d}" fill="#f7ead0" stroke="${INK}" stroke-width="3"/></g><g clip-path="url(#${k})"><g transform="translate(220 36)"><path d="${d}" fill="#dc8f26" stroke="${INK}" stroke-width="3"/><path d="M-186-9Q0-17 186-9" fill="none" stroke="#ffd27a" stroke-width="5" stroke-linecap="round"/>${crumbs(400, 40, 74, 'crumb')}</g></g><g class="bub" fill="#fff" stroke="${CRUST}" stroke-width="1.500"><circle cx="0" cy="12" r="4"/><circle cx="9" cy="62" r="5.500"/><circle cx="-10" cy="58" r="3.500"/><circle cx="12" cy="22" r="2.800"/></g></svg>`,
    ),
    bar = el.querySelector('.done'),
    bub = el.querySelector('.bub');
  return {
    el,
    set(t) {
      const x = clamp(t, 0, 1) * 408;
      bar.setAttribute('width', f1(x));
      bub.setAttribute('transform', `translate(${f1(16 + x)} ${f1(Math.sin(x * 0.4) * 3)})`);
      bub.style.visibility = t > 0.985 ? 'hidden' : '';
    },
  };
}

/** What one wins: a ribbon from the show. Blue comes first, then red, then white, and green says that somebody was very nice about it. */
export function ribbon(place, text = '') {
  const [a, b, t] = { 1: ['#1f6fc0', '#4f9be0', '#fff'], 2: [SAUCE, '#ec6a50', '#fff'], 3: ['#e9e2d0', '#fffdf4', INK] }[
    place
  ] || [GUM, '#5b9a7a', '#fff'];
  let pleats = '';
  for (let i = 0; i < 18; i++) {
    const p = (r, q) => `${f1(70 + Math.cos(((i + q) / 18) * 6.2832) * r)} ${f1(54 + Math.sin(((i + q) / 18) * 6.2832) * r)}`;
    pleats += `<path d="M${p(24, 0)}L${p(47, 0.06)}Q${p(52, 0.5)} ${p(47, 0.94)}L${p(24, 1)}z" fill="${i % 2 ? a : b}" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/>`;
  }
  return svg(
    `<svg viewBox="0 0 140 140" aria-hidden="true"><g stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"><path d="M50 84L36 136l14-8 9 11 9-49z" fill="${a}"/><path d="M90 84l14 52-14-8-9 11-9-49z" fill="${b}"/></g>${pleats}<circle cx="70" cy="54" r="29" fill="${place === 1 ? BATTER : '#fffdf4'}" stroke="${INK}" stroke-width="2.800"/><circle cx="70" cy="54" r="24" fill="none" stroke="${a === '#e9e2d0' ? GRAYISH : a}" stroke-width="1.800" stroke-dasharray="3 3"/><text x="70" y="${text.length > 2 ? 61.5 : 65}" text-anchor="middle" font-family="'Bowlby One', sans-serif" font-size="${text.length > 2 ? 19 : 28}" fill="${INK}" data-t="${t}">${String(text).replace(/[&<>]/g, '')}</text></svg>`,
  );
}
const GRAYISH = '#9a8f7a';

/** The motifs of the seven stamps, one color each, 100 units wide. */
const STAMPS = {
  w1: '<path d="M35 77L60 39" stroke-width="7" stroke-linecap="round"/><path class="f" d="M33 33q23-14 48 14-17-9-26-8l-3 5-9-6z"/><path d="M27 60l5-4M70 66l4 6M24 47l6 1" stroke-width="3.500" stroke-linecap="round"/>',
  w2: '<path class="f" d="M27 67c-6-10 3-21 17-31s28-13 32-5-2 23-16 33-28 12-33 3z"/><g class="h"><circle cx="40" cy="58" r="3"/><circle cx="50" cy="48" r="3"/><circle cx="62" cy="43" r="3"/><circle cx="51" cy="60" r="2.500"/><circle cx="66" cy="54" r="2.500"/></g><path d="M76 31q7-5 5-12" stroke-width="4" stroke-linecap="round"/>',
  w3: '<path class="f" d="M50 77C32 77 22 64 22 50c9-15 18-20 28-20s19 5 28 20c0 14-10 27-28 27z"/><path class="g" d="M50 74V47M41 73l-9-22M59 73l9-22M34 68l-8-15M66 68l8-15" stroke-width="2.800"/><circle class="h" cx="50" cy="38" r="11"/><circle cx="50" cy="38" r="11" stroke-width="3"/>',
  e1: '<ellipse class="f" cx="50" cy="51" rx="19" ry="29" transform="rotate(28 50 51)"/><path class="g" d="M63 28c-14 10 0 22-14 32-5 4-10 7-12 14" stroke-width="4.500" stroke-linecap="round"/>',
  e2: '<path class="f" d="M26 63C34 44 47 29 67 24c-5 13-1 27 8 39z"/><path d="M20 70q8-7 15 0t15 0 15 0 15 0" stroke-width="5" stroke-linecap="round"/><path d="M28 81q7-5 13 0t13 0 13 0" stroke-width="3.500" stroke-linecap="round"/>',
  e3: '<path class="f" d="M24 66c0-20 11-28 26-28s26 8 26 28c-6 9-46 9-52 0z"/><circle class="f" cx="35" cy="38" r="9"/><circle class="f" cx="65" cy="38" r="9"/><g class="h"><circle cx="35" cy="37" r="4.500"/><circle cx="65" cy="37" r="4.500"/><circle cx="38" cy="66" r="2"/><circle cx="50" cy="69" r="2"/><circle cx="62" cy="66" r="2"/></g><path class="g" d="M33 55q17 10 34 0" stroke-width="3.500" stroke-linecap="round"/>',
  nan: '<path class="f" d="M27 46h40v14c0 12-8 19-20 19s-20-7-20-19z"/><path d="M67 50c12-3 14 16-1 16" stroke-width="5"/><path class="h" d="M47 71c-9-6-12-10-9-15 3-4 7-2 9 1 2-3 6-5 9-1 3 5 0 9-9 15z"/><path d="M38 38q-5-6 0-12M50 38q-5-6 0-12" stroke-width="4" stroke-linecap="round"/>',
};
const INKS = { w1: '#9a4a1c', w2: '#3f7a34', w3: '#8a4a86', e1: '#5a3a22', e2: '#1f6fae', e3: '#4f6f1c', nan: '#c0284a' };
/** The print of a rubber stamp. id: a chapter of the story, or "nan". Nobody has ever pressed one down evenly. */
export function stamp(id) {
  const k = 's' + uid++,
    c = INKS[id],
    R = rng('ink' + id);
  let wear = '';
  for (let i = 0; i < 46; i++) wear += `<circle cx="${f1(R() * 100)}" cy="${f1(R() * 100)}" r="${f1(0.4 + R() ** 3 * 2.6)}"/>`;
  return svg(
    `<svg class="print" viewBox="0 0 100 100" aria-hidden="true" style="--ink:${c}"><defs><mask id="${k}"><path d="M0 0h100v100H0z" fill="#fff"/><g fill="#000" opacity=".8">${wear}</g></mask></defs><g mask="url(#${k})" fill="none" stroke="${c}"><circle cx="50" cy="50" r="46" stroke-width="4"/><circle cx="50" cy="50" r="40.500" stroke-width="1.600"/><g transform="translate(50 50) scale(.88) translate(-50 -51)">${STAMPS[id]}</g></g></svg>`,
  );
}

/**
 * Portraits in two flat tones. The light side and the dark side of a face meet along the nose, the sun stands behind everybody's head.
 * Each entry: background and its rays, skin, shaded skin, what lies behind the head, the body, what lies in front of the face.
 */
const HEAD = 'M35 54c0 32 12 50 29 50s29-18 29-50c0-22-12-34-29-34S35 32 35 54z';
const NOSE = 'M67 14L67 47 57 71C58 75 62 76 66 75L65 112H120V14Z';
const eyes = (y = 55, o = {}) =>
  `<g fill="${INK}"><ellipse cx="51" cy="${y}" rx="${o.r ?? 3}" ry="${o.ry ?? 3.4}"/><ellipse cx="79" cy="${y}" rx="${o.r ?? 3}" ry="${o.ry ?? 3.4}"/></g>`;
const brows = (y, tilt = 0, col = INK, w = 3.4) =>
  `<path d="M43 ${y + tilt}Q50 ${y - 4 - tilt} 57 ${y}M73 ${y}Q80 ${y - 4 - tilt} 87 ${y + tilt}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
const rays = (col) => {
  let d = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832,
      p = (q) => `${f1(64 + Math.cos(a + q) * 130)} ${f1(62 + Math.sin(a + q) * 130)}`;
    d += `M64 62L${p(-0.13)} ${p(0.13)}z`;
  }
  return `<path d="${d}" fill="${col}"/>`;
};
const TORSO = 'M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z';
const PEOPLE = {
  // a helmet, a lamp, and eyes that would rather be underground
  opal: {
    bg: ['#d98a5a', '#e39c6d'],
    skin: ['#e2b08a', '#bd8460'],
    back: '<path d="M34 58c-6 20-4 40-12 58 8 2 14 0 18-4l2-40zM94 58c6 20 4 40 12 58-8 2-14 0-18-4l-2-40z" fill="#8f9a96"/><path d="M27 84l10 3M25 98l11 3M101 84l-10 3M103 98l-11 3" stroke="#6d7774" stroke-width="2"/>',
    body: `<path d="${TORSO}" fill="#3f7f8f"/><path d="M40 108l24 20 24-20 8 6-32 32-32-32z" fill="#2c5d69"/><path d="M64 128v22" stroke="#e0b24a" stroke-width="3"/>`,
    front: `${brows(47, -1, '#6d7774')}<path d="M44 55h14M72 55h14" stroke="${INK}" stroke-width="3.200" stroke-linecap="round"/><path d="M46 60q5 3 10 0M74 60q5 3 10 0" stroke="#a06a4a" stroke-width="1.800" fill="none"/><path d="M53 86h23" stroke="#8a3a2a" stroke-width="3.400" stroke-linecap="round"/><path d="M27 44C27 18 44 6 64 6s37 12 37 38z" fill="${BATTER}"/><path d="M64 6c20 0 37 12 37 38H66z" fill="#d9921a"/><path d="M22 42h84c3 0 3 7 0 7H22c-3 0-3-7 0-7z" fill="#c07f14"/><circle cx="64" cy="26" r="11" fill="#fffbe0" stroke="${INK}" stroke-width="3.400"/><circle cx="64" cy="26" r="5" fill="#ffe27a"/><g fill="#a8562f" opacity=".5"><circle cx="45" cy="74" r="2"/><circle cx="50" cy="78" r="1.400"/><circle cx="84" cy="72" r="1.800"/></g>`,
  },
  // the ferry was sold, the cap was not
  skip: {
    bg: ['#7fb3cf', '#93c2da'],
    skin: ['#eab894', '#c98a66'],
    back: '<path d="M33 60c-5-8-4-20 0-26l4 26zM95 60c5-8 4-20 0-26l-4 26z" fill="#e6e4dc"/>',
    body: `<path d="${TORSO}" fill="#26406b"/><path d="M50 106l14 26 14-26 8 4-22 40-22-40z" fill="#fff"/><g fill="${BATTER}"><circle cx="38" cy="130" r="2.600"/><circle cx="38" cy="142" r="2.600"/><circle cx="92" cy="130" r="2.600"/><circle cx="92" cy="142" r="2.600"/></g>`,
    front: `${brows(47, 2, '#e6e4dc', 5)}${eyes(56, { r: 2.6, ry: 3 })}<path d="M42 62q-3 3-5 2M86 62q3 3 5 2" stroke="#b9785a" stroke-width="2" fill="none"/><path d="M36 66c4 8 12 9 18 7 4-3 7-3 10 0 3-3 6-3 10 0 6 2 14 1 18-7 2 28-10 50-28 50S34 94 36 66z" fill="#f4f2ea"/><path d="M64 73c3-3 6-3 10 0 6 2 14 1 18-7 2 28-10 50-28 50z" fill="#d9d6ca"/><path d="M56 84q8 5 17 0" stroke="#a3402f" stroke-width="3.600" fill="none" stroke-linecap="round"/><path d="M30 34c2-14 16-22 34-22s32 8 34 22l-6 8H36z" fill="#fff"/><path d="M64 12c18 0 32 8 34 22l-6 8H66z" fill="#d9dee2"/><path d="M32 36q32-10 64 0l-2 9q-30-8-60 0z" fill="#1d2f4f"/><path d="M34 45q30-8 60 0 2 6-6 7-24-7-48 0-8-1-6-7z" fill="${INK}"/><circle cx="64" cy="28" r="5" fill="${BATTER}"/><path d="M106 118l-14 26" stroke="#c9ced2" stroke-width="3"/><path d="M99 104c5-6 14-7 16-3s-2 11-8 15-12 3-13-2 1-6 5-10z" fill="#6f9a3f" stroke="${INK}" stroke-width="2"/>`,
  },
  // just came up, will go down again in a minute
  merle: {
    bg: ['#b594b8', '#c4a6c7'],
    skin: ['#8f5f42', '#6d432c'],
    back: '<path d="M32 62C26 34 40 10 64 10s38 24 32 52l-6 10H38z" fill="#d9dde0"/>',
    body: `<path d="${TORSO}" fill="#20242e"/><path d="M44 106q20 16 40 0l4 8q-24 18-48 0z" fill="#343a48"/><path d="M64 122v28" stroke="${GALAH}" stroke-width="3.400"/>`,
    front: `${brows(50, -1, '#c9cdd0')}${eyes(59)}<path d="M50 82q14 10 27-1" fill="none" stroke="#f0b8a8" stroke-width="4" stroke-linecap="round"/><g fill="#fdf6ee" stroke="#b9a9b4" stroke-width="1"><circle cx="35" cy="76" r="5"/><circle cx="93" cy="76" r="5"/></g><path d="M34 46c0-20 12-32 30-32s30 12 30 32c-8-6-18-8-30-8s-22 2-30 8z" fill="#eef0f1"/><path d="M42 40q3-16 12-22M56 37q0-14 6-21M72 37q1-12-3-20M86 41q-2-14-9-20" stroke="#c3c9cc" stroke-width="2.400" fill="none"/><path d="M33 26c18-11 44-11 62 0l-3 17c-6 6-18 6-23-1h-10c-5 7-17 7-23 1z" fill="#1d8fd0" opacity=".9"/><path d="M33 26c18-11 44-11 62 0l-3 17c-6 6-18 6-23-1h-10c-5 7-17 7-23 1z" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M41 28q8-5 16-6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><g fill="#bfe6f2"><path d="M44 70q-3 5 0 7 3-2 0-7zM86 88q-3 5 0 7 3-2 0-7z"/></g>`,
  },
  // cold brew, warm scarf
  rupert: {
    bg: ['#cbb79a', '#d8c6ab'],
    skin: ['#f2d0b6', '#d6a688'],
    back: '<path d="M33 60c-5-20 0-34 8-40h46c8 6 13 20 8 40z" fill="#5a3422"/>',
    body: `<path d="${TORSO}" fill="#fff"/><path d="M40 112h48v38H40z" fill="#2b2422"/><path d="M38 100c14 12 38 12 52 0l6 12c-18 15-46 15-64 0z" fill="#b5502f"/><path d="M42 106l4 10M54 111l2 10M70 112l-1 10M84 107l-4 10" stroke="#f0c9a0" stroke-width="3"/><path d="M78 112l12 34H76l-6-32z" fill="#8f3a20"/>`,
    front: `${brows(45, 1, '#5a3422')}<g fill="#fff" fill-opacity=".45" stroke="${INK}" stroke-width="3"><circle cx="50" cy="57" r="11"/><circle cx="80" cy="57" r="11"/></g><path d="M61 56q4-3 8 0" stroke="${INK}" stroke-width="3" fill="none"/>${eyes(57, { r: 2.4, ry: 2.8 })}<path d="M64 79c-4-3-9-2-12 1-3 2-7 2-8-2M64 79c4-3 9-2 12 1 3 2 7 2 8-2" fill="none" stroke="#5a3422" stroke-width="4" stroke-linecap="round"/><path d="M58 89q6 3 12 0" stroke="#a3402f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M34 44C31 20 44 8 64 8s33 12 30 36c-18-8-42-8-60 0z" fill="#4f6b57"/><path d="M64 8c20 0 33 12 30 36-8-4-18-6-28-6z" fill="#3b5243"/><path d="M32 42c18-9 46-9 64 0v9c-18-8-46-8-64 0z" fill="#6b8a73"/>`,
  },
  // zinc on, whistle ready
  coral: {
    bg: ['#f3c25a', '#f7d077'],
    skin: ['#c98a5c', '#a0653d'],
    back: '<path d="M36 66c-4 12-2 24-8 34 8 2 14-2 16-8zM92 66c4 12 2 24 8 34-8 2-14-2-16-8z" fill="#3a2620"/>',
    body: `<path d="${TORSO}" fill="${BATTER}"/><path d="M50 106l14 14 14-14 6 6-20 20-20-20z" fill="${SAUCE}"/><path d="M50 108l12 32M78 108l-12 32" stroke="#fff" stroke-width="2.400"/><rect x="58" y="138" width="13" height="8" rx="3" fill="${SAUCE}"/>`,
    front: `${brows(47, 0, '#3a2620')}${eyes(57)}<path d="M48 79q16 16 32-1-4 15-17 15T48 79z" fill="#fff"/><path d="M60 58c2-3 6-3 8 0l3 14c-3 5-12 5-15 0z" fill="#fff"/><path d="M42 71l10-2M76 69l11 2" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><path d="M33 50c-3-26 11-40 31-40s34 14 31 40c-8-8-18-11-31-11s-23 3-31 11z" fill="${SAUCE}"/><path d="M64 10c20 0 34 14 31 40-8-8-18-11-31-11z" fill="#f8d23a"/><path d="M33 50q1 26 14 42M95 50q-1 26-14 42" fill="none" stroke="#fff" stroke-width="3.600"/><path d="M31 48c10-12 56-12 66 0" fill="none" stroke="#fff" stroke-width="3"/>`,
  },
  // … … … good morning
  norm: {
    bg: ['#8fae6a', '#a0bd7d'],
    skin: ['#e6a47c', '#c27a54'],
    back: '<path d="M34 62c-4-10-2-22 2-28h56c4 6 6 18 2 28z" fill="#8a6a45"/>',
    body: `<path d="${TORSO}" fill="#6d8fb0"/><path d="M50 106l14 16 14-16 8 5-14 20-8-6-8 6-14-20z" fill="#557796"/><path d="M34 116v34M94 116v34" stroke="#4a3a2a" stroke-width="7"/>`,
    front: `${brows(49, 3, '#8a6a45', 4.4)}<path d="M44 57q7-3 14 0M72 57q7-3 14 0" stroke="${INK}" stroke-width="3.200" fill="none" stroke-linecap="round"/><path d="M45 62q6 2 11 0M74 62q6 2 11 0" stroke="#b06a46" stroke-width="2" fill="none"/><path d="M52 86q12 3 22 0" stroke="#8a3a2a" stroke-width="3.400" fill="none" stroke-linecap="round"/><path d="M74 86l27 8M101 94l7-5M101 94l8 1" stroke="#c9b04a" stroke-width="2.600" stroke-linecap="round"/><g fill="#8a6a45" opacity=".5"><circle cx="48" cy="88" r="1.300"/><circle cx="54" cy="95" r="1.300"/><circle cx="62" cy="97" r="1.300"/><circle cx="71" cy="95" r="1.300"/><circle cx="79" cy="88" r="1.300"/><circle cx="44" cy="80" r="1.300"/></g><path d="M40 40C40 18 48 10 64 12s24 6 24 28z" fill="#e6c46a"/><path d="M64 12c16 2 24 6 24 28H66z" fill="#cda54a"/><path d="M4 44c16-14 104-14 120 0-14 9-34 6-60 6S18 53 4 44z" fill="#e6c46a"/><path d="M64 34c26 0 52 3 60 10-14 9-34 6-60 6z" fill="#cda54a"/><path d="M39 37q25-6 50 0v5q-25-5-50 0z" fill="${SAUCE}"/>`,
  },
  // the oven is on
  nan: {
    bg: ['#e9a3b2', '#f0b6c2'],
    skin: ['#f5d6c4', '#dbb09a'],
    back: '<g fill="#f7f5f7"><circle cx="38" cy="34" r="16"/><circle cx="54" cy="22" r="16"/><circle cx="75" cy="22" r="16"/><circle cx="91" cy="34" r="16"/><circle cx="32" cy="52" r="13"/><circle cx="96" cy="52" r="13"/><circle cx="35" cy="68" r="10"/><circle cx="93" cy="68" r="10"/></g>',
    body: `<path d="${TORSO}" fill="#8d7cc0"/><path d="M46 105h36l-3 45H49z" fill="#fff"/><path d="M52 118h24M51 130h26M50 142h28" stroke="${GALAH}" stroke-width="3"/><path d="M46 105l-8 45M82 105l8 45" stroke="#6f5fa3" stroke-width="4"/><g fill="${BATTER}"><circle cx="40" cy="124" r="2.400"/><circle cx="37" cy="138" r="2.400"/></g>`,
    front: `<path d="M42 45q8-6 15-1M72 44q8-5 15 1" fill="none" stroke="#c9c2cc" stroke-width="3.400" stroke-linecap="round"/><g fill="#fff" fill-opacity=".5" stroke="#c0284a" stroke-width="3.400"><path d="M37 49c6-3 18-3 23 0 1 10-3 17-11 17s-13-7-12-17zM70 49c6-3 18-3 23 0 1 10-3 17-11 17s-13-7-12-17z"/><path d="M60 52q5-3 10 0" fill="none"/></g>${eyes(57, { r: 2.8, ry: 3.2 })}<path d="M46 81q17 15 34-1-4 14-17 14T46 81z" fill="#fff"/><path d="M46 81q17 15 34-1" fill="none" stroke="#c0284a" stroke-width="3" stroke-linecap="round"/><g fill="#f08a90" opacity=".55"><circle cx="43" cy="76" r="6"/><circle cx="86" cy="76" r="6"/></g><g fill="#fff"><circle cx="42" cy="28" r="11"/><circle cx="56" cy="19" r="12"/><circle cx="73" cy="19" r="12"/><circle cx="87" cy="28" r="11"/><circle cx="64" cy="27" r="10"/></g><path d="M37 60q-12 14-6 34M93 60q12 14 6 34" fill="none" stroke="${BATTER}" stroke-width="2" stroke-dasharray="3 3"/>`,
  },
  // live from the roll
  trace: {
    bg: ['#4f9fd0', '#68aed9'],
    skin: ['#f3cdb0', '#d9a07c'],
    back: '<g fill="#c8602a"><circle cx="34" cy="44" r="15"/><circle cx="94" cy="44" r="15"/><circle cx="30" cy="66" r="14"/><circle cx="98" cy="66" r="14"/><circle cx="34" cy="86" r="12"/><circle cx="94" cy="86" r="12"/><circle cx="50" cy="22" r="16"/><circle cx="78" cy="22" r="16"/></g>',
    body: `<path d="${TORSO}" fill="#8a5a34"/><path d="M44 104l20 18 20-18 10 8-30 30-30-30z" fill="#f4ecd8"/><path d="M58 122q6 6 12 0l4 28H54z" fill="${GALAH}"/>`,
    front: `${brows(47, 0, '#a34a1e')}${eyes(57)}<g fill="#c8602a" opacity=".45"><circle cx="45" cy="69" r="1.500"/><circle cx="50" cy="72" r="1.500"/><circle cx="55" cy="69" r="1.500"/><circle cx="76" cy="70" r="1.500"/><circle cx="82" cy="72" r="1.500"/></g><path d="M48 79q16 17 32-1-3 16-16 16T48 79z" fill="#fff"/><path d="M34 46c2-22 14-30 30-30s28 8 30 30c-6-9-14-13-22-13-4 5-18 6-26 1-6 2-9 6-12 12z" fill="#d9722f"/><path d="M34 30c18-10 42-10 60 0l-2 13c-7 5-17 4-21-2H57c-4 6-14 7-21 2z" fill="#7a4a24"/><g fill="#bfe3f2" stroke="${INK}" stroke-width="2.400"><ellipse cx="49" cy="34" rx="10.500" ry="7.500"/><ellipse cx="79" cy="34" rx="10.500" ry="7.500"/></g><path d="M29 60C24 18 44 4 64 4s40 14 35 56" fill="none" stroke="${INK}" stroke-width="5"/><rect x="22" y="52" width="13" height="25" rx="6" fill="${SAUCE}" stroke="${INK}" stroke-width="2"/><rect x="93" y="52" width="13" height="25" rx="6" fill="${SAUCE}" stroke="${INK}" stroke-width="2"/><path d="M29 76c0 18 8 24 20 25" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="52" cy="101" r="4.600" fill="${INK}"/>`,
  },
};
const drawn = (p, k) =>
  `<path d="M0 0h128v150H0z" fill="${p.bg[0]}"/>${rays(p.bg[1])}${p.back}${p.body}<path d="M53 90h22v20c-7 6-15 6-22 0z" fill="${p.skin[1]}"/><path d="${HEAD}" fill="${p.skin[0]}"/><path d="${NOSE}" fill="${p.skin[1]}" clip-path="url(#${k})"/>${p.front}`;
/** The people who matter, by id. */
export function portrait(id) {
  const k = 'p' + uid++,
    p = PEOPLE[id] || PEOPLE.trace;
  return svg(
    `<svg viewBox="0 0 128 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><clipPath id="${k}"><path d="${HEAD}"/></clipPath></defs>${drawn(p, k)}</svg>`,
  );
}

/** The last picture: Nan's counter at the end of the day, a full card on it, and the seventh roll. */
export function counter() {
  const W = 640,
    H = 620,
    R = rng('counter'),
    k = 'n' + uid++;
  // the big wheel outside, lit
  let wheel = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.2832,
      x = 486 + Math.cos(a) * 58,
      y = 196 + Math.sin(a) * 58;
    wheel += `<path d="M486 196L${f1(x)} ${f1(y)}" stroke="#5a3a5f" stroke-width="2"/><circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="${[BATTER, GALAH, '#8fd0c0'][i % 3]}"/>`;
  }
  // strips on both sides of the door
  let strips = '';
  for (let i = 0; i < 26; i++) {
    const left = i < 13,
      j = left ? i : i - 13,
      x = left ? 4 + j * 11 : W - 15 - j * 11,
      l = 330 - j * 13 + R() * 26,
      sw = (left ? 1 : -1) * j * j * 0.22;
    strips += `<path d="M${x} -6h10q${f1(sw)} ${f1(l / 2)} ${f1(sw * 1.6)} ${f1(l)}l-10 ${f1(4 - R() * 9)}q${f1(-sw * 0.6)} ${f1(-l / 2)} ${f1(-sw * 1.6)} ${f1(-l)}z" fill="${STRIPS[(i * 5) % 8]}" stroke="${INK}" stroke-opacity=".35"/>`;
  }
  const boxes = ['w1', 'w2', 'w3', 'e1', 'e2', 'e3'].map((id, i) => {
    const x = 92 + (i % 3) * 62,
      y = 479 + Math.floor(i / 3) * 49;
    return `<rect x="${x - 26}" y="${y - 21}" width="52" height="42" rx="6" fill="#fffdf4" stroke="${INK}" stroke-width="1.600"/><g transform="translate(${x} ${y}) rotate(${f1((R() - 0.5) * 30)}) scale(.38) translate(-50 -50)" fill="none" stroke="${INKS[id]}"><circle cx="50" cy="50" r="46" stroke-width="5"/>${STAMPS[
      id
    ]
      .replace(/class="f"/g, `fill="${INKS[id]}" stroke="none"`)
      .replace(/class="h"/g, 'fill="#fffdf4" stroke="none"')
      .replace(/class="g"/g, 'stroke="#fffdf4"')}</g>`;
  });
  const seven = `<rect x="246" y="458" width="74" height="91" rx="8" fill="#fff1c9" stroke="${INK}" stroke-width="2"/><g transform="translate(283 503) rotate(-9) scale(.62) translate(-50 -50)" fill="none" stroke="${INKS.nan}"><circle cx="50" cy="50" r="46" stroke-width="5"/>${STAMPS.nan.replace(/class="f"/g, `fill="${INKS.nan}" stroke="none"`).replace(/class="h"/g, 'fill="#fff1c9" stroke="none"')}</g>`;
  let steam = '';
  for (const [x, q] of [
    [448, 0],
    [478, 1],
    [508, 2],
  ])
    steam += `<path d="M${x} 372q-14-20 0-38t${q % 2 ? 4 : -4}-40" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/>`;
  const d = rollPath(208, 62, 'seventh');
  return svg(
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${k}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a5c"/><stop offset=".45" stop-color="#a8507a"/><stop offset=".75" stop-color="#f08a4a"/><stop offset="1" stop-color="#ffd27a"/></linearGradient><linearGradient id="${k}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe6e6"/><stop offset=".12" stop-color="#f6f9f8"/><stop offset="1" stop-color="#a9b5b5"/></linearGradient><clipPath id="${k}h"><path d="${HEAD}"/></clipPath><clipPath id="${k}b"><path d="M392 452l12-12 14 11 14-12 14 12 14-11 14 12 14-12 14 11 14-12 14 12 12-9-16 124H408z"/></clipPath></defs>
<path d="M0 0h${W}v420H0z" fill="url(#${k}s)"/><circle cx="196" cy="292" r="46" fill="#fff0b8"/>${wheel}<path d="M462 270l24-74 24 74" fill="none" stroke="#5a3a5f" stroke-width="5"/><path d="M-10 316L70 314 96 268H214L240 300 330 306 420 298 470 304 560 292 650 306V420H-10z" fill="#8a3a3f"/><path d="M-10 344Q160 322 330 336T650 326V420H-10z" fill="#5f2a35"/>
<g transform="translate(226 142) scale(1.72)">${drawn(PEOPLE.nan, k + 'h')
      .replace(/^<path d="M0 0h128v150H0z"[^>]*>/, '')
      .replace(rays(PEOPLE.nan.bg[1]), '')}</g>
<path d="M0 398h${W}v222H0z" fill="url(#${k}c)"/><path d="M0 398h${W}v12H0z" fill="#fff" opacity=".7"/><path d="M0 590h${W}v30H0z" fill="${GUM}"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<path d="M${i * 66 + 6} 594h54v22h-54z" fill="${[GALAH, '#fffdf4', BATTER][i % 3]}" opacity=".9"/>`).join('')}
<g transform="rotate(-5 190 510)"><path d="M40 440h296q8 0 8 8v122q0 8-8 8H40q-8 0-8-8V448q0-8 8-8z" fill="${INK}" opacity=".25" transform="translate(6 9)"/><path d="M40 440h296q8 0 8 8v122q0 8-8 8H40q-8 0-8-8V448q0-8 8-8z" fill="${GALAH}" stroke="${INK}" stroke-width="3"/>${boxes.join('')}${seven}<text x="52" y="570" font-family="'Archivo Narrow', sans-serif" font-weight="600" font-size="15" fill="${INK}">Six from around the island, one from Nan</text><circle cx="318" cy="452" r="13" fill="none" stroke="#7a4a24" stroke-width="3" opacity=".45"/></g>
<ellipse cx="478" cy="566" rx="136" ry="17" fill="${INK}" opacity=".25"/>${steam}<g transform="translate(478 430) rotate(-68)"><path d="${d}" fill="#dc8f26" stroke="${INK}" stroke-width="4"/><path d="M-92-14Q0-26 92-14" fill="none" stroke="#ffd27a" stroke-width="7" stroke-linecap="round"/>${crumbs(208, 62, 60, 'last')}<path d="M100-24q10 24 0 48-9-24 0-48z" fill="#8fae5a" stroke="${INK}" stroke-width="2.600"/></g>
<path d="M392 452l12-12 14 11 14-12 14 12 14-11 14 12 14-12 14 11 14-12 14 12 12-9-16 124H408z" fill="#fffdf4"/><g clip-path="url(#${k}b)">${[0, 1, 2, 3, 4].map((i) => `<path d="M${403 + i * 31} 430h15l${3.6 - i * 2} 140h-15z" fill="${SAUCE}"/>`).join('')}</g><path d="M392 452l12-12 14 11 14-12 14 12 14-11 14 12 14-12 14 11 14-12 14 12 12-9-16 124H408z" fill="none" stroke="${INK}" stroke-width="3.600" stroke-linejoin="round"/>
<g transform="translate(590 470)"><path d="M-34 0h56v26q0 24-28 24T-34 26z" fill="#fff" stroke="${INK}" stroke-width="3.400"/><path d="M22 6q20-3 18 16-2 14-20 13" fill="none" stroke="${INK}" stroke-width="6"/><path d="M22 6q20-3 18 16-2 14-20 13" fill="none" stroke="#fff" stroke-width="2.400"/><path d="M-6 38c-12-8-15-13-11-19 4-5 9-2 11 1 2-3 7-6 11-1 4 6 1 11-11 19z" fill="#c0284a"/><ellipse cx="-6" cy="2" rx="28" ry="5" fill="#8a4a24"/></g>${strips}</svg>`,
  );
}
