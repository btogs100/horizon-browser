// Colors that carry a meaning, in two sets. The second one is used by the color vision modes: it separates things by lightness and by
// blue against orange, which works for protan, deutan and tritan eyes alike. The two that end in "dark" stand on the letter board.
const STANDARD = {
  route: '#1470b8',
  casing: 'rgba(255,253,244,.97)',
  rival: '#d3341f',
  css: {
    good: '#26713f',
    bad: '#b3261c',
    'good-dark': '#86d391',
    'bad-dark': '#ffa08c',
    h1: '#7fb069',
    h2: '#f5b21c',
    h3: '#ea7a2c',
    h4: '#d3341f',
    h5: '#7a2a6a',
  },
};
const SAFE = {
  route: '#1238c8',
  casing: '#ffffff',
  rival: '#ffffff',
  css: {
    good: '#1d56b8',
    bad: '#9a3c00',
    'good-dark': '#9cc8ff',
    'bad-dark': '#ffb277',
    h1: '#e4eefb',
    h2: '#a3c8ee',
    h3: '#5b95dc',
    h4: '#2559b5',
    h5: '#0a2250',
  },
};
export const tint = { ...STANDARD };
export function setVision(mode) {
  Object.assign(tint, mode && mode !== 'none' ? SAFE : STANDARD);
  for (const [k, v] of Object.entries(tint.css)) document.documentElement.style.setProperty('--' + k, v);
}
