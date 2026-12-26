// The mark: a slice of pizza standing on its crust like a mountain with snow on top. The crust is the horizon. Below it hangs the sign.
import { SERIES } from '../brand.js';
export function logo(number, { title = SERIES } = {}) {
  const [a, ...b] = title.split(' ');
  const esc = (t) => String(t).replace(/[&<>]/g, '');
  const text = (t, x, y, size) =>
    `<text x="${x}" y="${y + 4}" font-family="'Alfa Slab One', Georgia, serif" font-size="${size}" fill="#2b1407">${t}</text><text x="${x}" y="${y}" font-family="'Alfa Slab One', Georgia, serif" font-size="${size}" fill="#fbeecb">${t}</text>`;
  const pep = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#8f2d1c"/><circle cx="${x - 0.6}" cy="${y - 1}" r="${r * 0.86}" fill="#c24a30"/><circle cx="${x - r * 0.32}" cy="${y - r * 0.28}" r="${r * 0.15}" fill="#e58d6c"/><circle cx="${x + r * 0.3}" cy="${y + r * 0.22}" r="${r * 0.19}" fill="#e58d6c"/>`;
  const grain = [178, 201, 222, 246, 268, 284]
    .map(
      (y, i) =>
        `<path d="M14 ${y}q${90 + i * 13} ${i % 2 ? 7 : -6} 186 1t186 ${i % 2 ? -4 : 3}" stroke="#3a2010" stroke-width="1.6" fill="none" opacity=".32"/>`,
    )
    .join('');
  const s = document.createElement('div');
  s.className = 'logo';
  s.innerHTML = `<svg viewBox="0 0 400 306" role="img" aria-label="${esc(title)} ${esc(number)}">
<circle cx="118" cy="104" r="43" fill="#f0a848"/>
<path d="M30 142 88 74l22 24 14-12 52 56z" fill="#3d6a5d"/><path d="M88 74l22 24-10 4-9-7-11 9-10-8z" fill="#f7f3e6"/>
<path d="M226 142l58-62 20 20 14-10 52 52z" fill="#2f5a4f"/><path d="M284 80l20 20-9 3-9-6-10 8-9-6z" fill="#f7f3e6"/>
<path d="M205 5 301 140H109z" fill="#d9923a"/><path d="M205 5l88 135H117z" fill="#f3bb4e"/>
<path d="M205 5l45 69c-5 9-11 1-15 9s-10 19-15 5-9-2-13 8-11 8-13-5-10-3-14-9-11 4-19-8z" fill="#fffaf0"/>
<path d="M205 5l45 69c-5 9-11 1-15 9-6-26-16-52-30-78z" fill="#e2ddcd"/>
${pep(163, 113, 13)}${pep(214, 118, 14.5)}${pep(256, 112, 12)}
<path d="M188 122c4-9 13-11 19-9-2 8-10 13-19 9z" fill="#4f7a2e" transform="rotate(-24 197 118) translate(-6 6)"/>
<rect x="12" y="150" width="376" height="150" rx="12" fill="#4a2a14"/><rect x="12" y="146" width="376" height="150" rx="12" fill="#6d4427"/>${grain}
<rect x="22" y="160" width="356" height="126" rx="7" fill="none" stroke="#fbeecb" stroke-width="2.6" opacity=".82"/>
<path d="M22 134h356c13 0 19 7 19 14s-6 14-19 14H22c-13 0-19-7-19-14s6-14 19-14z" fill="#9c5f26"/><path d="M22 133h356c12 0 17 5 17 11s-5 11-17 11H22c-12 0-17-5-17-11s5-11 17-11z" fill="#d08e42"/><path d="M26 137h180M232 137h60M306 137h44" stroke="#ecc07c" stroke-width="4" stroke-linecap="round"/><path d="M64 150h10M142 149h14M254 150h12M330 149h9" stroke="#8a5220" stroke-width="4" stroke-linecap="round"/>
${text(esc(a), 36, 221, 68)}${text(esc(b.join(' ')), 35, 277, 57)}
<g transform="translate(292 200) rotate(-4)"><path d="M-6-28h84l24 27-24 27H-6z" fill="#2b1407" transform="translate(0 5)" opacity=".55"/><path d="M-6-28h84l24 27-24 27H-6z" fill="#e8aa3c"/><circle cx="5" cy="-1" r="3.4" fill="#5a3310"/><text x="45" y="18" text-anchor="middle" font-family="'Alfa Slab One', Georgia, serif" font-size="52" fill="#2b1407">${esc(number)}</text></g></svg>`;
  return s;
}
