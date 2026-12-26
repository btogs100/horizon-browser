// Drawn pieces that several pages share: the ridgelines behind the menus, the contour lines on the paper, county fair ribbons and portraits.
import { rng, clamp, lerp, sat } from '../core/math.js';
import { Noise } from '../core/math.js';

const svg = (markup, cls = '') => {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  const e = t.content.firstChild;
  if (cls) e.setAttribute('class', cls);
  return e;
};
/** A skyline by midpoint displacement: points from left to right, y down, 0..1. */
function ridge(R, base, amp, rough, n = 64) {
  const y = new Float32Array(n + 1);
  y[0] = base + (R() - 0.5) * amp;
  y[n] = base + (R() - 0.5) * amp;
  for (let s = n, a = amp; s > 1; s >>= 1, a *= rough)
    for (let i = s >> 1; i < n; i += s) y[i] = (y[i - (s >> 1)] + y[i + (s >> 1)]) / 2 + (R() - 0.5) * a;
  return y;
}
const f1 = (v) => Math.round(v * 10) / 10;
/** Three ridges and a row of spruces, tinted by the --r1 to --r4 colors of the section. */
export function ridges(seed = 5) {
  const R = rng('ridge' + seed),
    W = 1600,
    H = 520;
  const band = (base, amp, rough, c) => {
    const y = ridge(R, base, amp, rough),
      n = y.length - 1;
    let d = `M0 ${H}`;
    for (let i = 0; i <= n; i++) d += `L${f1((i / n) * W)} ${f1(clamp(y[i], 0.02, 1) * H)}`;
    return [`<path class="${c}" d="${d}L${W} ${H}Z"/>`, y];
  };
  const [a] = band(0.3, 0.5, 0.5, 'r1'),
    [b] = band(0.5, 0.36, 0.46, 'r2'),
    [c] = band(0.7, 0.2, 0.42, 'r3');
  const y = ridge(R, 0.88, 0.07, 0.4),
    n = y.length - 1;
  let d = `M0 ${H}`;
  for (let i = 0; i <= n; i++) d += `L${f1((i / n) * W)} ${f1(y[i] * H)}`;
  d += `L${W} ${H}Z`;
  // spruces in loose groups
  for (let x = 4; x < W;) {
    const k = (x / W) * n,
      g = lerp(y[Math.floor(k)], y[Math.min(n, Math.floor(k) + 1)], k % 1) * H + 6,
      s = 0.5 + R() * 0.75,
      h = 74 * s,
      w = 15 * s;
    d += `M${f1(x - w)} ${f1(g)}L${f1(x - w * 0.42)} ${f1(g - h * 0.34)}L${f1(x - w * 0.74)} ${f1(g - h * 0.31)}L${f1(x - w * 0.27)} ${f1(g - h * 0.64)}L${f1(x - w * 0.46)} ${f1(g - h * 0.62)}L${f1(x)} ${f1(g - h)}L${f1(x + w * 0.46)} ${f1(g - h * 0.62)}L${f1(x + w * 0.27)} ${f1(g - h * 0.64)}L${f1(x + w * 0.74)} ${f1(g - h * 0.31)}L${f1(x + w * 0.42)} ${f1(g - h * 0.34)}L${f1(x + w)} ${f1(g)}Z`;
    x += R() < 0.2 ? 60 + R() * 130 : 12 + R() * 22;
  }
  return svg(
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${a}${b}${c}<path class="r4" d="${d}"/></svg>`,
  );
}

/** Wheat, red rocks, aspens and pines for the picture of the climb. `sky` is the skyline as [x, y] points on a 1000 x 1000 sheet. */
export function hillside(sky) {
  const R = rng('hillside'),
    top = (x) => {
      for (let i = 1; i < sky.length; i++)
        if (x <= sky[i][0]) return lerp(sky[i - 1][1], sky[i][1], (x - sky[i - 1][0]) / (sky[i][0] - sky[i - 1][0] || 1));
      return 1000;
    };
  let wheat = '',
    rocks = '',
    pines = '',
    gold = '',
    trunks = '';
  for (let i = 0; i < 120; i++) {
    const x = R() * 395,
      y = lerp(top(x) + 46, 990, R()),
      s = 0.7 + ((y - 800) / 200) * 0.8;
    wheat += `M${f1(x)} ${f1(y)}l${f1(-5 * s)} ${f1(-13 * s)}M${f1(x)} ${f1(y)}l0 ${f1(-16 * s)}M${f1(x)} ${f1(y)}l${f1(5 * s)} ${f1(-13 * s)}`;
  }
  for (const [x, y, w, h] of [
    [432, 880, 34, 60],
    [500, 850, 46, 78],
    [476, 975, 60, 84],
    [545, 960, 30, 50],
  ])
    rocks += `M${x - w / 2} ${y}L${x - w * 0.4} ${f1(y - h * 0.86)}L${x - w * 0.18} ${y - h}L${f1(x + w * 0.3)} ${f1(y - h * 0.94)}L${f1(x + w * 0.42)} ${f1(y - h * 0.4)}L${x + w / 2} ${y}Z`;
  const P = [];
  for (let i = 0; i < 400 && P.length < 96; i++) {
    const x = 585 + R() * 405,
      t = Math.max(top(x) + 84, 430),
      y = lerp(t, 1000, Math.sqrt(R()));
    if (P.every((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.6) > 30)) P.push([x, y]);
  }
  P.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of P) {
    const s = 0.55 + ((y - 400) / 600) * 0.75;
    if (y > 520 && R() < 0.3) {
      trunks += `M${f1(x)} ${f1(y)}V${f1(y - 34 * s)}`;
      gold += `M${f1(x - 11 * s)} ${f1(y - 30 * s)}a${f1(11 * s)} ${f1(16 * s)} 0 1 1 ${f1(22 * s)} 0a${f1(11 * s)} ${f1(13 * s)} 0 1 1 ${f1(-22 * s)} 0Z`;
    } else
      pines += `M${f1(x - 11 * s)} ${f1(y)}L${f1(x - 4 * s)} ${f1(y - 19 * s)}L${f1(x - 8 * s)} ${f1(y - 18 * s)}L${f1(x)} ${f1(y - 48 * s)}L${f1(x + 8 * s)} ${f1(y - 18 * s)}L${f1(x + 4 * s)} ${f1(y - 19 * s)}L${f1(x + 11 * s)} ${f1(y)}Z`;
  }
  return `<path d="${wheat}" fill="none" stroke="#b8903f" stroke-width="3" stroke-linecap="round"/><path d="${rocks}" fill="#b0683f"/><path d="${trunks}" stroke="#f3ecd8" stroke-width="4"/><path d="${gold}" fill="#e3a53a"/><path d="${pines}" fill="#2f5a4f"/>`;
}

/** Faint contour lines for the paper, made once and handed to the style sheet as --contours. */
export function contours() {
  if (contours.done) return;
  contours.done = true;
  const W = 1000,
    H = 640,
    N = new Noise(17),
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    im = g.createImageData(W, H),
    D = im.data,
    F = new Float32Array((W + 1) * (H + 1));
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) F[j * (W + 1) + i] = N.fbm(i * 0.0034, j * 0.0034, 3) * 9;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const q = j * (W + 1) + i,
        f = F[q],
        gm = Math.hypot(F[q + 1] - f, F[q + W + 1] - f) || 1e-6,
        m = Math.round(f),
        k = sat((m % 5 === 0 ? 1.7 : 1.15) - Math.abs(f - m) / gm);
      if (!k) continue;
      const o = (j * W + i) * 4;
      D[o] = 166;
      D[o + 1] = 112;
      D[o + 2] = 64;
      D[o + 3] = k * (m % 5 === 0 ? 62 : 36);
    }
  g.putImageData(im, 0, 0);
  c.toBlob((b) => document.documentElement.style.setProperty('--contours', `url(${URL.createObjectURL(b)})`));
}

/** County fair ribbons: blue for first, red for second, white for third, green for everybody else. */
export function ribbon(place, text = '') {
  const [c, dark, ink] = {
    1: ['#2f5f9e', '#1f4272', '#fff8e8'],
    2: ['#b8402c', '#7c2417', '#fff8e8'],
    3: ['#f4ecd6', '#c9bd9c', '#2b1a10'],
  }[place] || ['#4f7a4a', '#335230', '#fff8e8'];
  const cx = 64,
    cy = 60,
    n = 22;
  let petals = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      b = ((i + 0.5) / n) * Math.PI * 2,
      e = ((i + 1) / n) * Math.PI * 2,
      p = (r, t) => `${f1(cx + Math.cos(t) * r)} ${f1(cy + Math.sin(t) * r)}`;
    petals += `<path d="M${p(34, a)}L${p(53, a + 0.03)}Q${p(60, b)} ${p(53, e - 0.03)}L${p(34, e)}Z" fill="${i % 2 ? c : dark}"/>`;
  }
  return svg(
    `<svg viewBox="0 0 128 172" aria-hidden="true"><path d="M38 84 28 164l18-13 15 17 5-80z" fill="${dark}"/><path d="M90 84l10 80-18-13-15 17-5-80z" fill="${c}"/>${petals}<circle cx="64" cy="60" r="37" fill="${c}"/><circle cx="64" cy="60" r="32.5" fill="none" stroke="${ink}" stroke-width="1.8" stroke-dasharray="3 3.4" opacity=".75"/><text x="64" y="${text.length > 2 ? 69 : 75}" text-anchor="middle" font-family="'Alfa Slab One', serif" font-size="${text.length > 2 ? 25 : 41}" fill="${ink}">${String(text).replace(/[&<>]/g, '')}</text></svg>`,
  );
}

const SKIN = {
  walt: '#e3b48f',
  imani: '#8a5636',
  roz: '#c98d62',
  otto: '#ecc3a2',
  kit: '#e8bd98',
  cass: '#d9ab8a',
  nona: '#dba883',
};
/** Portraits of the people who matter, as cut paper. */
export function portrait(id) {
  const s = SKIN[id] || '#d9ab8a',
    ink = '#2b1a10';
  const face = (extra = '', jaw = 'M36 50c0 30 8 46 28 46s28-16 28-46c0-20-12-30-28-30S36 30 36 50z') =>
    `<path d="M52 88h24v22H52z" fill="${s}"/><path d="M52 96c8 6 16 6 24 0v6c-8 6-16 6-24 0z" fill="${ink}" opacity=".18"/><path d="${jaw}" fill="${s}"/>${extra}`;
  const eyes = (x = 0, brow = 0) =>
    `<circle cx="${53 + x}" cy="56" r="2.6" fill="${ink}"/><circle cx="${75 + x}" cy="56" r="2.6" fill="${ink}"/><path d="M47 ${48 + brow}q6-3 11 0M70 ${48 + brow}q6-3 11 0" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M64 58l-3 9h5" stroke="${ink}" stroke-width="1.8" fill="none" opacity=".55" stroke-linejoin="round" stroke-linecap="round"/>`;
  const smile = (k = 4) => `<path d="M55 77q9 ${k} 18 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const body = (c, more = '') => `<path d="M12 150c2-28 18-40 40-42l12 8 12-8c22 2 38 14 40 42z" fill="${c}"/>${more}`;
  const P = {
    walt: [
      '#e6cf9a',
      `${body('#5f87a0', '<path d="M40 112l6 38M88 112l-6 38" stroke="#3f5f74" stroke-width="7"/><path d="M46 134h36v16H46z" fill="#4d7389"/>')}${face(`${eyes()}<path d="M44 72c8-8 16-6 20-3 4-3 12-5 20 3-6 6-14 6-20 2-6 4-14 4-20-2z" fill="#f2ead8"/><path d="M36 50c-3 6-2 14 1 18 1-8 1-12 2-18zM92 50c3 6 2 14-1 18-1-8-1-12-2-18z" fill="#f2ead8"/>`)}<path d="M33 40c2-18 16-26 31-26s29 8 31 26c-10-4-20-5-31-5s-21 1-31 5z" fill="#7f8f3f"/><path d="M34 41c14-7 46-7 62-1 8 3 12 7 12 9-14-6-50-9-74-8z" fill="#5f6d2c"/><path d="M56 20h16v9H56z" fill="#f1ecd9"/>`,
    ],
    imani: [
      '#3d3560',
      `${body('#e3a53a', '<path d="M52 109l12 22 12-22" fill="#2b2140"/>')}<path d="M24 58c-6-34 14-50 40-50s46 16 40 50c-2 16-8 24-14 26H38c-6-2-12-10-14-26z" fill="#1c1417"/>${face(`${eyes(0, -1)}${smile(6)}<circle cx="36" cy="70" r="4" fill="none" stroke="#e3a53a" stroke-width="2.4"/><circle cx="92" cy="70" r="4" fill="none" stroke="#e3a53a" stroke-width="2.4"/>`)}<path d="M36 46c0-20 12-28 28-28s28 8 28 28c-8-10-18-14-28-14s-20 4-28 14z" fill="#1c1417"/>`,
    ],
    roz: [
      '#dd8f5b',
      `${body('#b8402c', '<path d="M50 108l14 20 14-20 6 4-20 30-20-30z" fill="#8f2e1f"/>')}<path d="M30 46c-6 34-4 52 6 66h12V60zM98 46c6 34 4 52-6 66H80V60z" fill="#33201a"/>${face(`${smile(5)}<path d="M41 50h20v7c0 6-4 9-10 9s-10-3-10-9zM67 50h20v7c0 6-4 9-10 9s-10-3-10-9z" fill="#241a18"/><path d="M61 52h6" stroke="#241a18" stroke-width="3"/>`)}<path d="M8 38c18 8 94 8 112 0-8 12-24 14-28 13-14-6-42-6-56 0-4 1-20-1-28-13z" fill="#a9713c"/><path d="M38 38c2-20 10-28 26-28s24 8 26 28c-14 5-38 5-52 0z" fill="#bf8549"/><path d="M38 34c14 6 38 6 52 0l1 6c-14 6-40 6-54 0z" fill="#5a2a1c"/>`,
    ],
    otto: [
      '#8fa3a8',
      `${body('#7d8b95', '<path d="M46 110c8 10 28 10 36 0l4 6c-10 12-34 12-44 0z" fill="#b8402c"/>')}${face(`${eyes(0, 1)}<path d="M37 60c-1 34 8 50 27 50s28-16 27-50c-6 6-8 12-14 12-6-5-20-5-26 0-6 0-8-6-14-12z" fill="#d9d2c2"/><path d="M56 82q8 4 16 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`)}<path d="M34 44c0-22 12-32 30-32s30 10 30 32c-18-5-42-5-60 0z" fill="#c98a2e"/><path d="M33 38c18-6 44-6 62 0v11c-18-6-44-6-62 0z" fill="#a86f1f"/><path d="M54 38h20v9H54z" fill="#f6e9b8"/>`,
    ],
    kit: [
      '#a9cfdc',
      `${body('#8fc7d8', '<path d="M64 116v34" stroke="#4f8ba0" stroke-width="3"/>')}<path d="M34 52c-8 24-10 44-4 62l10-6c-2-16-2-34 2-54z" fill="#c9762f"/>${face(`${eyes(0, -1)}${smile(8)}<path d="M44 68h5M80 68h5" stroke="#d9694a" stroke-width="4" stroke-linecap="round" opacity=".6"/>`)}<path d="M34 46c0-22 12-32 30-32s30 10 30 32c-4-8-8-12-14-14-10 4-32 4-40 2-3 3-5 7-6 12z" fill="#c9762f"/><path d="M33 34c18-8 44-8 62 0v12c-18-8-44-8-62 0z" fill="#23303a"/><path d="M40 30c14-5 34-5 48 0 2 4 2 8 0 12-14-5-34-5-48 0-2-4-2-8 0-12z" fill="#e8772e"/><path d="M46 31c8-2 18-3 26-2l-6 8c-6 0-13 0-20 2z" fill="#ffd08a" opacity=".8"/>`,
    ],
    cass: [
      '#6f5a86',
      `${body('#1c1a24', '<path d="M52 108l12 10 12-10 8 5-14 20h-12L44 113z" fill="#33303f"/>')}<path d="M30 50c-4 24-4 36 0 48h12V56zM98 50c4 24 4 36 0 48H86V56z" fill="#e7e2da"/>${face(`${eyes(0, 2)}<path d="M57 78h15" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`)}<path d="M33 52c-2-26 12-38 31-38s33 12 31 38c-6-12-10-16-14-20-14 6-30 4-36 0-6 6-10 12-12 20z" fill="#efeae2"/><path d="M45 32c-6 4-10 12-12 20-1-14 2-24 12-30z" fill="#d6cfc4"/>`,
    ],
    nona: [
      '#e0b080',
      `${body('#fff8e8', '<path d="M40 116h48v34H40z" fill="#b8402c"/><path d="M52 109l-8 10M76 109l8 10" stroke="#b8402c" stroke-width="6"/>')}<circle cx="64" cy="13" r="12" fill="#d8d2c8"/>${face(`${eyes(0, -1)}${smile(8)}<circle cx="53" cy="57" r="8.5" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="75" cy="57" r="8.5" fill="none" stroke="${ink}" stroke-width="2"/><path d="M61 57h6" stroke="${ink}" stroke-width="2"/>`)}<path d="M34 52c-2-26 12-36 30-36s32 10 30 36c-6-10-10-16-14-20-12 6-26 6-34 2-6 4-9 10-12 18z" fill="#e6e1d8"/>`,
    ],
  };
  const [bg, art] = P[id] || P.nona;
  return svg(
    `<svg viewBox="0 0 128 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h128v150H0z" fill="${bg}"/><path d="M0 104l26-30 20 18 28-40 24 34 14-14 16 18v60H0z" fill="#2b1a10" opacity=".13"/>${art}</svg>`,
  );
}
