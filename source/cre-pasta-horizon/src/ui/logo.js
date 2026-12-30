// The mark: the name in shop-sign lettering, blue for the crepe and red for the pasta. The hyphen is a noodle that runs away under the
// letters, makes a horizon and ends up on a fork. The number hangs beside it like the number of a house.
import { SERIES } from '../brand.js';
import { curve } from './scenery.js';

const INK = '#23203a';
export function logo(number, { title = SERIES } = {}) {
  const [a, ...b] = title.split(' '),
    [left, right = ''] = a.split('-');
  const esc = (t) => String(t).replace(/[&<>]/g, '');
  const face = `font-family="'Molle', 'Snell Roundhand', cursive" font-style="italic"`;
  const word = (t, x, y, size, col, more = '') =>
    `<text x="${x}" y="${y}" ${face} font-size="${size}" fill="${col}" ${more}>${esc(t)}</text>`;
  const both = (col, more) =>
    word(left, 13, 88, 94, col(0), more) + word(right, 187, 88, 94, col(1), more) + word(b.join(' '), 74, 164, 70, col(2), more);
  // the hyphen, then away to the left, around the H and along the ground
  const strand = curve([
    [163, 62],
    [176, 57],
    [190, 61],
    [195, 74],
    [184, 92],
    [140, 105],
    [70, 108],
    [24, 118],
    [20, 134],
    [48, 139],
    [64, 152],
    [50, 172],
    [66, 187],
    [150, 181],
    [250, 185],
    [350, 180],
    [410, 172],
  ]);
  const coil = curve([
    [406, 173],
    [426, 162],
    [430, 176],
    [413, 188],
    [397, 180],
    [400, 162],
    [421, 151],
    [437, 161],
    [435, 182],
    [416, 198],
  ]);
  const s = document.createElement('div');
  s.className = 'logo';
  s.innerHTML = `<svg viewBox="0 0 468 214" role="img" aria-label="${esc(title)} ${esc(number)}">
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<g stroke="#fff" stroke-width="25"><path d="${strand}"/><path d="${coil}"/><path d="M418 172 454 112"/></g></g>
<path d="M30 114 190 98 380 118 410 172 66 184 62 152 42 136z" fill="#fff"/>
<g stroke="#fff" stroke-width="20" stroke-linejoin="round">${both(() => '#fff')}</g>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="${strand}" stroke="#a87424" stroke-width="11.500"/><path d="${strand}" stroke="#f3d68a" stroke-width="7.600"/>
<path d="M420 168 454 112" stroke="${INK}" stroke-width="8"/><path d="M420 168 454 112" stroke="#dfe4ec" stroke-width="4"/>
<path d="${coil}" stroke="#a87424" stroke-width="11.500"/><path d="${coil}" stroke="#f3d68a" stroke-width="7.600"/></g>
${both((i) => ['#2a4fa3', '#c8352b', INK][i])}
<g transform="translate(374 136) rotate(4)"><rect x="-34" y="-25" width="68" height="50" rx="9" fill="#fff"/><rect x="-31" y="-22" width="62" height="44" rx="7" fill="#1d3a80"/><rect x="-27" y="-18" width="54" height="36" rx="4.500" fill="none" stroke="#fff" stroke-width="2.200"/><text x="-1" y="11.500" text-anchor="middle" font-family="'Jost', sans-serif" font-weight="700" font-size="33" fill="#fff">${esc(number)}</text></g></svg>`;
  return s;
}
