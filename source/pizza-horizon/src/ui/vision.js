// Colors that carry a meaning, in two sets. The second one is used by the color vision modes: it separates things by lightness and by
// blue against orange, which works for protan, deutan and tritan eyes alike.
const STANDARD = {
  route: '#2a4fb4',
  casing: 'rgba(255,250,240,.95)',
  rival: '#d9482f',
  css: { good: '#44701f', bad: '#a83220', h1: '#8a9a45', h2: '#e3a53a', h3: '#dd7a2e', h4: '#b8402c', h5: '#6a2344' },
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
