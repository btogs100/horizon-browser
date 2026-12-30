// Colors that carry a meaning, in two sets. The second one is used by the color vision modes: it separates things by lightness and by
// blue against orange, which works for protan, deutan and tritan eyes alike.
const STANDARD = {
  route: '#2a4fa3',
  casing: 'rgba(255,255,252,.96)',
  rival: '#d8392c',
  css: { good: '#26713f', bad: '#b3261c', h1: '#8fb84a', h2: '#f2cf3c', h3: '#ea8a2c', h4: '#d23a2c', h5: '#6b2a7a' },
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
