// Drawn pieces that several pages share: the tablecloth behind the menus, the awning, the noodle that cooks while the game loads,
// the plate one wins, the torn recipe, and the portraits.
import { rng, clamp } from '../core/math.js';
import { h } from './dom.js';

const INK = '#23203a',
  BLUE = '#2a4fa3',
  RED = '#c8352b',
  NOODLE = '#f3d68a',
  CRUST = '#a87424';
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
/** Four strokes make a noodle: shadow, crust, body, shine. */
const noodle = (d, w) =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-opacity=".22" stroke-width="${f1(w * 1.12)}" transform="translate(${f1(w * 0.16)} ${f1(w * 0.3)})"/><path d="${d}" stroke="${CRUST}" stroke-width="${w}"/><path d="${d}" stroke="${NOODLE}" stroke-width="${f1(w * 0.78)}"/><path d="${d}" stroke="#fdf0c4" stroke-width="${f1(w * 0.2)}" transform="translate(${f1(-w * 0.16)} ${f1(-w * 0.12)})"/></g>`;
const gingham = (id, c, col) =>
  `<pattern id="${id}" width="${c * 2}" height="${c * 2}" patternUnits="userSpaceOnUse"><path d="M0 0h${c * 2}v${c * 2}H0z" fill="#fbfbf7"/><path d="M0 0h${c}v${c * 2}H0z" fill="${col}" fill-opacity=".48"/><path d="M0 0h${c * 2}v${c}H0z" fill="${col}" fill-opacity=".48"/></pattern>`;

/** The tablecloth: blue checks up to the seam, red checks after it. at: where the seam is, 0 to 1 across the picture. */
export function cloth(at = 0.5, { w = 0, hgt = 0, thick = 1 } = {}) {
  const W = w || Math.max(640, globalThis.innerWidth || 1280),
    H = hgt || Math.max(400, globalThis.innerHeight || 720),
    c = Math.max(14, Math.round(Math.min(W / 1280, H / 720) * 27 * (w ? 1.5 : 1))),
    k = 'c' + uid++,
    R = rng('seam' + Math.round(at * 40)),
    a = R() * 6,
    b = R() * 6,
    P = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    P.push([
      at * W + Math.sin(t * 8.4 + a) * W * 0.026 + Math.sin(t * 19 + b) * W * 0.011,
      -0.06 * H + t * 1.12 * H + Math.cos(t * 19 + b) * H * 0.018,
    ]);
  }
  const d = curve(P);
  return svg(
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${gingham(k + 'b', c, BLUE)}${gingham(k + 'r', c, RED)}</defs><path d="M0 0h${W}v${H}H0z" fill="url(#${k}b)"/><path d="${d}L${W * 1.1} ${H * 1.1}V${-H * 0.1}Z" fill="url(#${k}r)"/>${noodle(d, Math.max(9, c * 0.72 * thick))}</svg>`,
  );
}
/** A cafe awning with `n` stripes: blue before the seam, red after it. */
export const awning = (n = 9, seam = (n - 1) / 2) =>
  h(
    'div',
    { class: 'awning', 'aria-hidden': 'true' },
    Array.from({ length: n }, (_, i) => h('span', { class: `flap ${i % 2 ? '' : i <= seam ? 'fr' : 'it'}` })),
  );

/** The loading bar: a pale noodle that turns golden from left to right. Returns { el, set(0..1) }. */
export function cooking() {
  const P = [];
  for (let i = 0; i <= 24; i++) P.push([8 + i * 17.7, 32 + Math.sin(i * 1.05) * 15 + Math.sin(i * 0.43 + 1) * 6]);
  const d = curve(P),
    el = svg(
      `<svg class="cook" viewBox="0 0 440 64" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-opacity=".3" stroke-width="15"/><path d="${d}" stroke="#fff" stroke-width="12"/><path class="done" d="${d}" pathLength="100" stroke="${CRUST}" stroke-width="15" stroke-dasharray="0 200"/><path class="done" d="${d}" pathLength="100" stroke="#f0c95c" stroke-width="11" stroke-dasharray="0 200"/></g></svg>`,
    ),
    L = el.querySelectorAll('.done');
  return {
    el,
    set(t) {
      for (const p of L) {
        p.style.visibility = t > 0.004 ? '' : 'hidden';
        p.setAttribute('stroke-dasharray', `${f1(clamp(t, 0, 1) * 100)} 200`);
      }
    },
  };
}

/** What one wins: a plate with a golden, silver or copper rim, between a fork and a knife. */
export function dish(place, text = '') {
  const rim = { 1: '#f2cf3c', 2: '#b9c1cc', 3: '#dc9a45' }[place] || '#8cc0dc';
  return svg(
    `<svg viewBox="0 0 140 140" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 34v18c0 9 5 11 5 17v44M22 34v18c0 9-5 11-5 17M17 34v16"/><path d="M124 113V34c-7 5-9 20-8 36l8 3"/></g><circle cx="70" cy="70" r="46" fill="#fff" stroke="${INK}" stroke-width="3.4"/><circle cx="70" cy="70" r="39" fill="none" stroke="${rim}" stroke-width="9"/><circle cx="70" cy="70" r="32.500" fill="none" stroke="${INK}" stroke-width="1.8"/><text x="69" y="${text.length > 2 ? 80 : 84}" text-anchor="middle" font-family="'Molle', cursive" font-style="italic" font-size="${text.length > 2 ? 29 : 40}" fill="${INK}">${String(text).replace(/[&<>]/g, '')}</text></svg>`,
  );
}

/** The recipe, torn down the middle. gap: 1 for two separate halves, 0 for one sheet again. */
export function torn(gap = 1) {
  const R = rng('tear'),
    L = [];
  for (let i = 0; i <= 26; i++)
    L.push([500 + Math.sin(i * 0.72) * 22 + Math.sin(i * 0.31 + 2) * 16 + (R() - 0.5) * 17, (i / 26) * 1000]);
  const o = 5 + gap * 17,
    line = (dx, rev) => (rev ? [...L].reverse() : L).map(([x, y]) => `${f1(x + dx)} ${f1(y)}`).join('L');
  const side = (path, fill, edge, sh) =>
    `<path d="${path}" fill="${INK}" opacity=".16" transform="translate(${sh} 7)"/><path d="${path}" fill="${fill}"/><path d="${path}" fill="none" stroke="${edge}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-opacity=".55"/>`;
  return svg(
    `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${side(`M3 3L${line(-o)}L3 997Z`, '#eef3fc', BLUE, 2)}${side(`M997 3L${line(o)}L997 997Z`, '#fdf0ee', RED, 3)}</svg>`,
  );
}

/**
 * Portraits in two flat tones, the way posters were drawn when everybody still had a hat. The light side and the dark side of a face meet
 * along the nose. Each entry: background, skin, shaded skin, what lies behind the head, the head's outline, what lies in front of it.
 */
const HEAD = 'M35 54c0 32 12 50 29 50s29-18 29-50c0-22-12-34-29-34S35 32 35 54z';
const NOSE = 'M67 14L67 47 57 71C58 75 62 76 66 75L65 112H120V14Z';
const eyes = (y = 55, o = {}) =>
  `<g fill="${INK}"><ellipse cx="51" cy="${y}" rx="${o.r ?? 3}" ry="${o.ry ?? 3.4}"/><ellipse cx="79" cy="${y}" rx="${o.r ?? 3}" ry="${o.ry ?? 3.4}"/></g>`;
const brows = (y, tilt = 0, col = INK, w = 3.4) =>
  `<path d="M43 ${y + tilt}Q50 ${y - 4 - tilt} 57 ${y}M73 ${y}Q80 ${y - 4 - tilt} 87 ${y + tilt}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
const PEOPLE = {
  // flour on her nose, a scarf with dots
  lucette: {
    bg: '#8cb3e0',
    skin: ['#f3cdae', '#dba786'],
    back: `<path d="M33 60C24 40 36 14 64 14s42 26 31 48l-4 30H37z" fill="#d9a441"/><circle cx="96" cy="86" r="11" fill="#d9a441"/>`,
    body: `<path d="M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z" fill="#2a4fa3"/><path d="M44 107l-4 43h48l-4-43-20 12z" fill="#fff"/>`,
    front: `${brows(45, 1, '#8a5f1e')}${eyes(56)}<path d="M52 84q12 11 25-2" fill="none" stroke="#b3322a" stroke-width="4" stroke-linecap="round"/><path d="M32 46C32 22 46 12 64 12s34 12 33 34C84 34 74 31 64 31s-22 4-32 15z" fill="#2a4fa3"/><g fill="#fff"><circle cx="48" cy="26" r="2.6"/><circle cx="62" cy="20" r="2.6"/><circle cx="77" cy="25" r="2.6"/><circle cx="87" cy="36" r="2.6"/><circle cx="39" cy="38" r="2.400"/></g><path d="M94 40l17-9-4 15 12 4-22 6z" fill="#1d3a80"/><path d="M54 67q5-5 9-1l-2 8q-6 1-7-7z" fill="#fff" opacity=".9"/>`,
  },
  // the bandana keeps the sweat out of the batter
  baptiste: {
    bg: '#f0b24a',
    skin: ['#a86c44', '#80492c'],
    back: `<path d="M30 58c-4-34 14-48 34-48s40 14 35 48z" fill="#1c1722"/>`,
    body: `<path d="M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z" fill="#fff"/><path d="M13 128c30-6 72-6 102 0M9 142c32-6 78-6 110 0M30 114c22-5 46-5 68 0" stroke="#1f4f8f" stroke-width="5.500" fill="none"/>`,
    front: `${brows(44, -1)}${eyes(55)}<path d="M50 80q15 14 29-1-3 13-15 13t-14-12z" fill="#fff"/><path d="M34 44c1-22 14-29 30-29s29 7 30 29c-18-9-42-9-60 0z" fill="#d9541e"/><path d="M92 40l15 6-4 7 8 8-19-9z" fill="#b8400f"/><path d="M36 38c17-8 39-8 56 0" stroke="#fff" stroke-width="2.200" fill="none" stroke-dasharray="2 5"/>`,
  },
  // forty winters on the snowplow
  berthe: {
    bg: '#cfe2ee',
    skin: ['#efc9ae', '#d2a086'],
    back: `<g fill="#f7f7f4"><circle cx="36" cy="58" r="12"/><circle cx="33" cy="74" r="10"/><circle cx="92" cy="58" r="12"/><circle cx="95" cy="74" r="10"/></g>`,
    body: `<path d="M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z" fill="#6b4a34"/><path d="M42 104c12 10 32 10 44 0l5 12c-16 13-38 13-54 0z" fill="#c8352b"/><path d="M80 116l8 30H76z" fill="#a3271f"/>`,
    front: `${brows(46, 1, '#a9a9a6', 4)}${eyes(57, { r: 2.4, ry: 2.6 })}<g fill="none" stroke="${INK}" stroke-width="2.400"><circle cx="51" cy="57" r="9.500"/><circle cx="79" cy="57" r="9.500"/><path d="M60.500 56q5-3 9 0"/></g><path d="M52 85q13 7 25-1" fill="none" stroke="#8a3a30" stroke-width="3.400" stroke-linecap="round"/><path d="M41 74q3 4 2 8M88 74q-3 4-2 8" stroke="#b98468" stroke-width="2" fill="none"/><path d="M31 44c0-22 14-32 33-32s33 10 33 32c-20-8-46-8-66 0z" fill="#c8352b"/><path d="M29 38c22-9 48-9 70 0v10c-22-8-48-8-70 0z" fill="#fff"/><circle cx="64" cy="10" r="8" fill="#fff"/>`,
  },
  // the mustache has its own opinions
  fausto: {
    bg: '#eeb0a4',
    skin: ['#e9b48e', '#c78a63'],
    back: `<path d="M33 62c-6-10-2-26 4-30l4 32zM95 62c6-10 2-26-4-30l-4 32z" fill="#2b2430"/>`,
    body: `<path d="M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z" fill="#fff"/><path d="M46 104l18 16 18-16 5 9-23 19-23-19z" fill="#c8352b"/><path d="M64 134v16" stroke="#b9c1cc" stroke-width="2.400"/>`,
    front: `${brows(45, 2, '#2b2430', 6)}${eyes(56)}<path d="M64 74c-7-5-19-4-28 7 9-1 12 5 19 5 5 0 7-3 9-5 2 2 4 5 9 5 7 0 10-6 19-5-9-11-21-12-28-7z" fill="#2b2430"/><path d="M57 91q7 5 14 0" stroke="#a3271f" stroke-width="3.400" fill="none" stroke-linecap="round"/><path d="M36 40c4-16 14-22 28-22s24 6 28 22c-6-9-14-14-28-14s-22 5-28 14z" fill="#f3c9a6" opacity=".55"/>`,
  },
  // off duty in ten minutes
  marina: {
    bg: '#7fcabf',
    skin: ['#dba176', '#b87a50'],
    back: `<path d="M33 60C26 32 40 12 64 12s40 20 31 46l12 44c-10 4-20 0-22-10H42c-6 4-8-14-9-32z" fill="#3a2320"/>`,
    body: `<path d="M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z" fill="#c9895f"/><path d="M30 150l12-42 12 26h20l12-26 12 42z" fill="#1f6fa3"/><path d="M41 108l-5 20M87 108l5 20" stroke="#1f6fa3" stroke-width="6"/>`,
    front: `${brows(46, 0, '#3a2320')}${eyes(56, { r: 3.2 })}<path d="M46 52l-5-3M84 52l5-3" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/><path d="M52 84c4-4 9-4 12-2 4-2 9-2 13 1-4 7-20 8-25 1z" fill="#c8352b"/><path d="M33 50c0-24 12-34 31-34s32 10 31 34c-8-14-16-18-24-20-10 8-26 8-38 20z" fill="#3a2320"/><path d="M36 26c18-8 38-8 56 0l-3 11c-7 5-16 4-20-2h-10c-4 6-13 7-20 2z" fill="#f2cf3c"/><path d="M39 27c7-3 13-4 19-4l-2 11c-5 5-11 4-15 1zM89 27c-7-3-13-4-19-4l2 11c5 5 11 4 15 1z" fill="#23203a"/>`,
  },
  // exactly on time
  nives: {
    bg: '#b7c2d6',
    skin: ['#f0d2bd', '#d3aa92'],
    back: `<path d="M31 88C24 40 36 12 64 12s42 26 34 76l-14 4V52H44v40z" fill="#e6e9ee"/>`,
    body: `<path d="M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z" fill="#4a7fa8"/><path d="M48 98h32l4 14c-12 7-28 7-40 0z" fill="#3a678a"/><path d="M64 118v14" stroke="#f2cf3c" stroke-width="2.400"/><circle cx="64" cy="138" r="8" fill="#fff" stroke="#f2cf3c" stroke-width="3"/><path d="M64 133v5l3 2" stroke="${INK}" stroke-width="1.800" fill="none"/>`,
    front: `${brows(47, -1, '#7d8794', 3)}${eyes(57)}<path d="M54 85h20" stroke="#a3322a" stroke-width="3.400" stroke-linecap="round"/><circle cx="79" cy="57" r="10" fill="none" stroke="#f2cf3c" stroke-width="3"/><path d="M88 62l9 34" stroke="#f2cf3c" stroke-width="1.800"/><path d="M33 58c-2-28 12-42 31-42s34 14 31 42c-4-14-10-20-14-22H47c-6 4-10 10-14 22z" fill="#f4f6f8"/><path d="M48 34v-8M58 34v-12M70 34v-12M80 34v-8" stroke="#ccd3dc" stroke-width="2"/>`,
  },
  camille: {
    bg: '#2a4fa3',
    skin: ['#e6b590', '#c48b66'],
    under: `<path d="M66 0C60 30 74 52 64 80s6 46 0 70h64V0z" fill="#c8352b"/>`,
    back: `<path d="M32 56c-4-32 12-46 32-46s37 14 33 46l-4 12H35z" fill="#33211f"/>`,
    body: `<path d="M8 150c2-30 20-40 42-43h28c22 3 40 13 42 43z" fill="#f2cf3c"/><path d="M50 106l14 14 14-14 6 6-20 20-20-20z" fill="#fff"/>`,
    front: `${brows(46, -1, '#33211f')}${eyes(56)}<path d="M49 80q15 15 31-1-3 14-16 14T49 80z" fill="#fff"/><path d="M34 50c-1-22 12-32 30-32s31 10 30 32c-4-10-9-15-14-17-12 3-24 1-32-3-6 4-11 10-14 20z" fill="#33211f"/><path d="M31 58C28 20 44 8 64 8s37 12 33 50" fill="none" stroke="${INK}" stroke-width="5"/><rect x="25" y="50" width="12" height="24" rx="6" fill="${INK}"/><rect x="91" y="50" width="12" height="24" rx="6" fill="${INK}"/><path d="M31 74c0 18 8 24 19 25" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="52" cy="99" r="4.600" fill="${INK}"/>`,
  },
};
/** The two who share a car, a plate and nothing else. */
const BOTH = `<path d="M0 0h128v150H0z" fill="#2a4fa3"/><path d="M66 0C58 34 72 56 64 84s6 42 0 66h64V0z" fill="#c8352b"/>
<g transform="translate(-8 24) rotate(-7 40 60) scale(.72)"><path d="M30 66C20 36 38 10 64 10s44 28 34 56l-6 22H38z" fill="#b5442c"/><circle cx="64" cy="8" r="13" fill="#b5442c"/><path d="M4 180c0-52 22-70 46-73h28c24 3 46 21 46 73z" fill="#f4f6f8"/><path d="${HEAD}" fill="#f3cfb4"/><path d="M61 14L61 47 71 71C70 75 66 76 62 75L63 104C46 104 35 86 35 54 35 32 47 20 61 20z" fill="#dba88a"/>${brows(45, 2, '#7a2c1c')}${eyes(56)}<path d="M53 88q11-8 22 0" fill="none" stroke="#b3322a" stroke-width="4" stroke-linecap="round"/><path d="M33 52c0-22 12-34 31-34s32 12 31 34c-12-12-20-16-31-16s-20 4-31 16z" fill="#b5442c"/></g>
<g transform="translate(42 30) rotate(8 50 60) scale(.72)"><path d="M4 180c0-52 22-70 46-73h28c24 3 46 21 46 73z" fill="#fff"/><path d="M46 104l18 14 18-14 5 9-23 18-23-18z" fill="#2f7d4f"/><path d="${HEAD}" fill="#e6b48f"/><path d="${NOSE}" fill="#c58a65" clip-path="url(#ID)"/><path d="M35 58c-2 40 12 54 29 54s31-14 29-54c-5 12-10 16-16 16-8-4-18-4-26 0-6 0-11-4-16-16z" fill="#8d8b90"/>${brows(45, 3, '#5a5860', 5)}${eyes(56)}<path d="M55 90q9-6 18 0" fill="none" stroke="#a3271f" stroke-width="3.600" stroke-linecap="round"/><path d="M33 46C34 24 46 14 64 14s30 10 31 32c-10-10-18-12-31-12s-21 2-31 12z" fill="#77757c"/></g>`;
/** The people who matter, by id. */
export function portrait(id) {
  const k = 'p' + uid++,
    p = PEOPLE[id],
    clip = `<clipPath id="${k}"><path d="${HEAD}"/></clipPath>`;
  if (!p)
    return svg(
      `<svg viewBox="0 0 128 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${clip}</defs>${BOTH.replace('#ID', '#' + k)}</svg>`,
    );
  return svg(
    `<svg viewBox="0 0 128 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${clip}</defs><path d="M0 0h128v150H0z" fill="${p.bg}"/>${p.under || ''}${p.back}${p.body}<path d="M53 90h22v20c-7 6-15 6-22 0z" fill="${p.skin[1]}"/><path d="${HEAD}" fill="${p.skin[0]}"/><path d="${NOSE}" fill="${p.skin[1]}" clip-path="url(#${k})"/>${p.front}</svg>`,
  );
}

/** The last picture: the long table in the evening, France on the left, Italy on the right, and on the plate what the fuss was about. */
export function feast() {
  const W = 640,
    H = 620,
    HZ = 300, // where the table meets the horizon
    R = rng('feast');
  // the table runs away from us: u across (-1..1), t from the near edge (0) to the far one (1)
  const at = (u, t) => {
    const k = 1 / (1 + t * 9);
    return [320 + u * 300 * k, HZ + 2 + 314 * k];
  };
  const quad = (u0, u1, t0, t1, fill, op = 1) =>
    `<path d="M${[at(u0, t0), at(u1, t0), at(u1, t1), at(u0, t1)].map((p) => p.map(f1).join(' ')).join('L')}Z" fill="${fill}" fill-opacity="${op}"/>`;
  const T = (i) => (i / 22) ** 1.7;
  let checks = quad(-1, 1, 0, 1, '#fbfbf7');
  for (let i = 0; i < 22; i++) if (i % 2) checks += quad(-1, 0, T(i), T(i + 1), BLUE, 0.5) + quad(0, 1, T(i), T(i + 1), RED, 0.5);
  for (let j = 0; j < 8; j++)
    if (j % 2) checks += quad(-1 + j / 8, -1 + (j + 1) / 8, 0, 1, BLUE, 0.5) + quad(j / 8, (j + 1) / 8, 0, 1, RED, 0.5);
  let plates = '';
  for (let i = 16; i > 2; i--)
    for (const s of [-1, 1]) {
      const [x, y] = at(s * 0.7, T(i) + 0.012),
        k = 1 / (1 + T(i) * 9);
      plates += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(44 * k)}" ry="${f1(13 * k)}" fill="#fff" stroke="${INK}" stroke-width="${f1(2 * k)}"/><ellipse cx="${f1(x)}" cy="${f1(y - 3 * k)}" rx="${f1(24 * k)}" ry="${f1(8 * k)}" fill="${s < 0 ? '#e9b45c' : '#f3d68a'}"/>`;
      if (i % 3 === 0) {
        const [bx, by] = at(s * 0.32, T(i) + 0.01);
        plates += `<path d="M${f1(bx - 7 * k)} ${f1(by)}v${f1(-36 * k)}q0 ${f1(-9 * k)} ${f1(4 * k)} ${f1(-14 * k)}v${f1(-14 * k)}h${f1(6 * k)}v${f1(14 * k)}q${f1(4 * k)} ${f1(5 * k)} ${f1(4 * k)} ${f1(14 * k)}v${f1(36 * k)}z" fill="${s < 0 ? '#2f7d4f' : '#7a2140'}"/>`;
      }
    }
  // the guests, seen from behind the near end of the table: shirts, heads, and here and there a raised glass
  let guests = '';
  const shirts = ['#e9e6f2', '#c8352b', '#2a4fa3', '#f2cf3c', '#2f7d4f', '#8d7bc0', '#dc7a4a', '#8cc0dc'],
    hair = ['#2b2430', '#5a3726', '#8d8b90', '#b5442c', '#d9a441', '#33211f'];
  for (let i = 21; i > 0; i--)
    for (const s of [-1, 1]) {
      if (R() < 0.12) continue;
      const [x, y] = at(s * (1.16 + R() * 0.05), T(i) + 0.012),
        k = 1.05 / (1 + T(i) * 9),
        c = shirts[Math.floor(R() * shirts.length)],
        q = hair[Math.floor(R() * hair.length)],
        hx = x - s * 5 * k;
      guests += `<path d="M${f1(x - 24 * k)} ${f1(y + 40 * k)}q${f1(-3 * k)} ${f1(-52 * k)} ${f1(24 * k)} ${f1(-54 * k)}t${f1(24 * k)} ${f1(54 * k)}z" fill="${c}"/><path d="M${f1(x)} ${f1(y - 14 * k)}q${f1(24 * k)} ${f1(3 * k)} ${f1(24 * k)} ${f1(54 * k)}h${f1(-24 * k)}z" fill="#1b1f3b" opacity=".22"/><circle cx="${f1(hx)}" cy="${f1(y - 28 * k)}" r="${f1(14 * k)}" fill="#d9a078"/><path d="M${f1(hx - 15 * k)} ${f1(y - 26 * k)}a${f1(15 * k)} ${f1(16 * k)} 0 0 1 ${f1(30 * k)} 0q${f1(-15 * k)} ${f1(-9 * k)} ${f1(-30 * k)} 0z" fill="${q}"/>`;
    }
  const strand = curve(Array.from({ length: 24 }, (_, i) => at(Math.sin(i * 0.9) * 0.07, (i / 23) ** 1.9 * 0.98)));
  const bulbs = (y, sag, n, a) => {
    const P = Array.from({ length: n + 1 }, (_, i) => [
      (i / n) * (W + 40) - 20,
      y + sag * 4 * (i / n) * (1 - i / n) + (i % 2 ? 3 : 0),
    ]);
    return `<path d="${curve(P)}" fill="none" stroke="#1b1f3b" stroke-width="2"/>${P.map(([x, q]) => `<circle cx="${f1(x)}" cy="${f1(q + 7)}" r="13" fill="#ffd873" opacity="${a}"/><circle cx="${f1(x)}" cy="${f1(q + 7)}" r="4.600" fill="#fff3c4"/>`).join('')}`;
  };
  let lavender = '';
  for (let i = 0; i < 9; i++)
    lavender += `<path d="M${-60 + i * 34} 336Q${20 + i * 27} 316 ${120 + i * 17} 304l5 0Q${44 + i * 28} 320 ${-34 + i * 35} 336z" fill="#6f58ad"/>`;
  let trees = '';
  for (const [x, y, s] of [
    [438, 306, 0.6],
    [462, 300, 0.7],
    [492, 293, 0.85],
    [528, 290, 1],
    [570, 292, 1.15],
    [612, 298, 1.3],
  ])
    trees += `<path d="M${x} ${f1(y - 74 * s)}q${f1(12 * s)} ${f1(38 * s)} ${f1(7 * s)} ${f1(74 * s)}h${f1(-14 * s)}q${f1(-5 * s)} ${f1(-36 * s)} ${f1(7 * s)} ${f1(-74 * s)}z" fill="#1f3a3a"/>`;
  let steam = '';
  for (const [x, k] of [
    [286, 0],
    [320, 1],
    [352, 2],
  ])
    steam += `<path d="M${x} 396q-14 -22 0 -42t${k % 2 ? 4 : -4} -44" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="7" stroke-linecap="round"/>`;
  let pasta = '';
  for (let i = 0; i < 16; i++) {
    const x = 262 + i * 7.6,
      a = (R() - 0.5) * 34;
    pasta += `<path d="M${f1(x)} 474q${f1(a)} -34 ${f1(a * 0.4 + 8)} -58t${f1(-a)} ${f1(-20 + R() * 34)}" />`;
  }
  return svg(
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20295c"/><stop offset=".5" stop-color="#8a5a8f"/><stop offset=".8" stop-color="#f0906a"/><stop offset="1" stop-color="#ffd98a"/></linearGradient><linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6f8f"/><stop offset=".3" stop-color="#4d4a7a"/><stop offset="1" stop-color="#2a2852"/></linearGradient></defs>
<path d="M0 0h${W}v322H0z" fill="url(#dusk)"/><circle cx="320" cy="290" r="40" fill="#fff0b8"/><path d="M180 296h280v26H180z" fill="#6f79ad"/><path d="M292 296h56l12 26h-80z" fill="#ffe3a0" opacity=".8"/>
<path d="M-10 316L40 214 66 246 104 176 146 238 168 214 216 304 240 322H-10z" fill="#4a4a86"/><path d="M104 176l20 30-12-3-8 10-9-9-10 6zM40 214l12 16-9-2-6 6-6-3z" fill="#f4eef6"/>
<path d="M-10 336V300q90-22 200-4l30 40z" fill="#54459a"/>${lavender}<g fill="#2a2553"><path d="M56 304l5-38h16l5 38z"/><path d="M52 268l17-13 17 13z"/></g><g stroke="#2a2553" stroke-width="3.400"><path d="M44 246l50 42M94 246l-50 42"/></g>
<path d="M650 340V286q-90-34-210 24l-26 30z" fill="#2f5a4a"/><path d="M650 340v-26q-110-22-230 20z" fill="#3f7358"/><path d="M552 292v-66h20v66z" fill="#c98f6a"/><path d="M549 226h26v-7h-5v4h-5v-4h-6v4h-5v-4h-5z" fill="#c98f6a"/><path d="M572 292v-66h-6v66z" fill="#a36a4a"/>${trees}
<path d="M0 318h${W}v302H0z" fill="url(#lawn)"/>${checks}<path d="${strand}" fill="none" stroke="${CRUST}" stroke-width="7" stroke-linecap="round"/><path d="${strand}" fill="none" stroke="${NOODLE}" stroke-width="4.600" stroke-linecap="round"/>${plates}${guests}
${bulbs(26, 62, 12, 0.32)}${bulbs(120, 44, 18, 0.24)}${bulbs(186, 28, 26, 0.18)}${steam}
<ellipse cx="320" cy="560" rx="206" ry="46" fill="${INK}" opacity=".32"/><ellipse cx="320" cy="548" rx="206" ry="46" fill="#fff" stroke="${INK}" stroke-width="3.400"/><path d="M114 548a206 46 0 0 1 206-46v10a172 36 0 0 0-172 36z" fill="${BLUE}"/><path d="M526 548a206 46 0 0 0-206-46v10a172 36 0 0 1 172 36z" fill="${RED}"/>
<g fill="none" stroke-linecap="round"><g stroke="${CRUST}" stroke-width="9">${pasta}</g><g stroke="${NOODLE}" stroke-width="6">${pasta}</g></g><ellipse cx="324" cy="432" rx="42" ry="17" fill="#b3271c"/><ellipse cx="318" cy="426" rx="30" ry="11" fill="#d23a2c"/><path d="M322 420q-20-16-34 0 16 12 34 0zM324 420q12-22 32-12-8 18-32 12z" fill="#3f8a4a"/>
<path d="M204 450Q320 428 436 448 408 520 340 568 322 580 306 566 236 520 204 450z" fill="#d9973a"/><path d="M204 450Q330 474 368 546L340 568Q322 580 306 566 236 520 204 450z" fill="#edbe68"/><path d="M204 450Q330 474 368 546" fill="none" stroke="#a86a22" stroke-width="3.400"/><g fill="#a86a22" opacity=".62"><circle cx="250" cy="478" r="6"/><circle cx="288" cy="506" r="8"/><circle cx="318" cy="548" r="6"/><circle cx="390" cy="474" r="7"/><circle cx="366" cy="500" r="4.600"/><circle cx="410" cy="456" r="4"/><circle cx="318" cy="482" r="4"/><circle cx="340" cy="528" r="4.600"/></g><path d="M204 450Q320 428 436 448 408 520 340 568 322 580 306 566 236 520 204 450z" fill="none" stroke="${INK}" stroke-width="3.600" stroke-linejoin="round"/></svg>`,
  );
}
