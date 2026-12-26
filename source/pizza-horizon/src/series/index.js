// The games built on this engine. An entry is a folder of data: region, roads, cars, events, places, music, palette.
// The engine never mentions a region by name. To add an entry, see docs/ADDING-AN-ENTRY.md.
import { SERIES } from '../brand.js';

export const ENTRIES = [
  { id: 'timber-county', number: '.1', place: 'Timber County', status: 'ready', load: () => import('./timber-county/index.js') },
  // A tiny island that proves the engine runs on data alone. Open the game with ?entry=_template to drive on it.
  { id: '_template', number: '.0', place: 'Practice Island', status: 'template', load: () => import('./_template/index.js') },
];
export const titleOf = (e) => `${SERIES} ${e.number}`;
export async function loadEntry(id = 'timber-county') {
  const e = ENTRIES.find((q) => q.id === id && q.load) || ENTRIES.find((q) => q.status === 'ready');
  const m = await e.load();
  return { ...m.default, title: titleOf(e) };
}
