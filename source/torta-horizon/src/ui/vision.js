// Colors that carry a meaning, in two sets. The second one is used by the color vision modes: it separates things by lightness and by
// blue against orange, which works for protan, deutan and tritan eyes alike.
const STANDARD = {
  route: '#d23b26',
  casing: 'rgba(34,20,23,.8)',
  rival: '#d23b26',
  css: { good: '#44701f', bad: '#b52a18', h1: '#6fae4a', h2: '#f5b82e', h3: '#ec7a2b', h4: '#d23b26', h5: '#7a2fa0' },
};
const SAFE = {
  route: '#1238c8',
  casing: '#ffffff',
  rival: '#ffffff',
  css: { good: '#1d56b8', bad: '#9a3c00', h1: '#e4eefb', h2: '#a3c8ee', h3: '#5b95dc', h4: '#2559b5', h5: '#0a2250' },
};
export const tint = { ...STANDARD };
export function setVision(mode) {
  Object.assign(tint, mode && mode !== 'none' ? SAFE : STANDARD);
  for (const [k, v] of Object.entries(tint.css)) document.documentElement.style.setProperty('--' + k, v);
}
