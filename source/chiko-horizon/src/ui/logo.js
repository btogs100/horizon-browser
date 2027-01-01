// The mark: the lit sign over the counter of a roadside shop. The name stands on the horizon with the sun going down behind it, the red
// ground carries the second word, and the number is on a road sign that somebody has driven into, once.
import { SERIES } from '../brand.js';

const INK = '#2b1d1a';
export function logo(number, { title = SERIES } = {}) {
  const [a, ...b] = title.split(' '),
    esc = (t) => String(t).replace(/[&<>]/g, ''),
    face = `font-family="'Bowlby One', 'Arial Black', sans-serif"`;
  const word = (t, x, y, size, len, col, more = '') =>
    `<text x="${x}" y="${y}" ${face} font-size="${size}" textLength="${len}" lengthAdjust="spacingAndGlyphs" fill="${col}" ${more}>${esc(t)}</text>`;
  let rays = '';
  for (let i = 0; i < 15; i++) {
    const a0 = Math.PI * (1 + (i - 0.24) / 14),
      a1 = Math.PI * (1 + (i + 0.24) / 14);
    rays += `M205 128L${(205 + Math.cos(a0) * 330).toFixed(1)} ${(128 + Math.sin(a0) * 330).toFixed(1)} ${(205 + Math.cos(a1) * 330).toFixed(1)} ${(128 + Math.sin(a1) * 330).toFixed(1)}z`;
  }
  const s = document.createElement('div');
  s.className = 'logo';
  s.innerHTML = `<svg viewBox="0 0 468 224" role="img" aria-label="${esc(title)} ${esc(number)}">
<defs><clipPath id="lg-in"><rect x="17" y="17" width="378" height="190" rx="9"/></clipPath><linearGradient id="lg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf5c"/><stop offset="1" stop-color="#ff9a5c"/></linearGradient></defs>
<path d="M66 0v12M346 0v12" stroke="${INK}" stroke-width="7"/>
<rect x="4" y="6" width="404" height="212" rx="17" fill="${INK}"/><rect x="8" y="10" width="396" height="204" rx="14" fill="#e9e4d6"/><rect x="14" y="14" width="384" height="196" rx="11" fill="${INK}"/>
<g clip-path="url(#lg-in)"><path d="M0 0h420v140H0z" fill="url(#lg-sky)"/><path d="${rays}" fill="#ffe39a" fill-opacity=".62"/><circle cx="205" cy="128" r="74" fill="#fff6d2"/>
<path d="M0 128H64l12-17h46l12 17H292l9-11h64l11 11h60v100H0z" fill="#b5482a"/><path d="M0 128H420v100H0z" fill="#a83a22"/><path d="M0 199q60-9 120-3t140-2 160 4v30H0z" fill="#8a2c1a"/></g>
<g stroke-linejoin="round">${word(a, 41, 122, 104, 328, '#fffdf4', 'stroke="#fffdf4" stroke-width="13"')}${word(a, 41, 122, 104, 328, '#1f4a38')}${word(b.join(' '), 45, 191, 62, 320, '#fffdf4', `stroke="${INK}" stroke-width="9" paint-order="stroke"`)}</g>
<g transform="translate(405 118) rotate(7)"><path d="M-5 40h10v70H-5z" fill="#b9b2a2" stroke="${INK}" stroke-width="3.400"/><path d="M0-57Q4-57 7-54L54-7Q60 0 54 7L7 54Q0 60-7 54L-54 7Q-60 0-54-7L-7-54Q-4-57 0-57z" fill="${INK}"/><path d="M0-52Q3-52 5-50L50-5Q54 0 50 5L5 50Q0 54-5 50L-50 5Q-54 0-50-5L-5-50Q-3-52 0-52z" fill="#f7c22e"/><path d="M0-44L44 0 0 44-44 0z" fill="none" stroke="${INK}" stroke-width="3.400" stroke-linejoin="round"/><text x="-3" y="13" text-anchor="middle" ${face} font-size="37" fill="${INK}">${esc(number)}</text></g></svg>`;
  return s;
}
