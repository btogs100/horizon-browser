// The mark: half a torta rising like the sun, over a horizon of lettuce. Half, because this is entry .5.
import { SERIES } from '../brand.js';
export function logo(number, { ink = '#0a3c38', title = SERIES } = {}) {
  const [a, ...b] = title.split(' ');
  const rays = Array.from({ length: 13 }, (_, i) => {
    const t = Math.PI + (i / 12) * Math.PI,
      r0 = 86,
      r1 = i % 2 ? 104 : 118;
    const w = 0.045;
    const p = (r, q) => `${(200 + Math.cos(t + q) * r).toFixed(1)} ${(122 + Math.sin(t + q) * r).toFixed(1)}`;
    return `<path d="M${p(r0, -w)}L${p(r1, -w * 0.45)}L${p(r1, w * 0.45)}L${p(r0, w)}Z" fill="${i % 2 ? '#d23b26' : '#f5b82e'}"/>`;
  }).join('');
  const s = document.createElement('div');
  s.className = 'logo';
  const text = (t, y, size, x = 4) =>
    `<text x="${x}" y="${y}" font-family="Shrikhand, Georgia, serif" font-size="${size}" fill="${ink}" transform="translate(5 5)">${t}</text><text x="${x}" y="${y}" font-family="Shrikhand, Georgia, serif" font-size="${size}" fill="#fbf6ea">${t}</text>`;
  const esc = (t) => t.replace(/[&<>]/g, '');
  s.innerHTML = `<svg viewBox="0 0 400 292" role="img" aria-label="${esc(title)} ${esc(number)}"><g>${rays}<path d="M122 122C121 73 158 50 201 50s79 23 78 72z" fill="#e2a13f"/><path d="M122 122C121 73 158 50 201 50c12 0 24 2 34 6-52-2-88 20-92 66z" fill="#f2bd62"/><path d="M166 72l12 22M199 62l5 27M233 68l-1 25" stroke="#a5611f" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M96 126c12-12 22 8 35 0s22 8 35 0 22 8 35 0 22 8 35 0 22 8 35 0 22 10 34 1l-4 15H100z" fill="#8fb339"/><path d="M104 140h193v9H104z" fill="#d23b26"/><path d="M4 156h392" stroke="#fbf6ea" stroke-width="6" stroke-linecap="round"/></g>${text(esc(a), 222, 86)}${text(esc(b.join(' ')), 282, 62)}<g transform="translate(318 196) rotate(-7)"><path d="M-6-34h84v62H-6z" fill="${ink}" transform="translate(5 5)"/><path d="M-6-34h84v62H-6z" fill="#f5b82e"/><text x="36" y="14" text-anchor="middle" font-family="Shrikhand, Georgia, serif" font-size="58" fill="#221417">${esc(number)}</text></g></svg>`;
  return s;
}
