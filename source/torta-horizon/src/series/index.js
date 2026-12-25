// The Torta Horizon series. An entry is a folder of data: region, roads, cars, events, places, music, palette.
// The engine never mentions a region by name. To add an entry, see docs/ADDING-AN-ENTRY.md.
import { SERIES } from '../brand.js';

export const ENTRIES = [
  { id: 'entrada', number: '.1', place: 'To be announced', status: 'planned' },
  { id: 'relleno', number: '.2', place: 'To be announced', status: 'planned' },
  { id: 'salsa', number: '.3', place: 'To be announced', status: 'planned' },
  { id: 'media-luna', number: '.4', place: 'To be announced', status: 'planned' },
  { id: 'costa-sombra', number: '.5', place: 'Costa Sombra', status: 'ready', load: () => import('./costa-sombra/index.js') },
  { id: 'postre', number: '.6', place: 'To be announced', status: 'planned' },
  // A tiny island that proves the engine runs on data alone. Open the game with ?entry=_template to drive on it.
  { id: '_template', number: '.0', place: 'Template Island', status: 'template', load: () => import('./_template/index.js') },
];
export const titleOf = (e) => `${SERIES} ${e.number}`;
export async function loadEntry(id = 'costa-sombra') {
  const e = ENTRIES.find((q) => q.id === id && q.load) || ENTRIES.find((q) => q.status === 'ready');
  const m = await e.load();
  return { ...m.default, title: titleOf(e) };
}
