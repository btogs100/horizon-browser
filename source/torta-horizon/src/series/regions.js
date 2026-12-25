// Region data the world worker needs. Add one line per new entry.
import costa from './costa-sombra/region.js';
import costaRoads from './costa-sombra/roads.baked.js';
import costaPlaces from './costa-sombra/places.baked.js';
import sample from './_template/region.js';
import sampleRoads from './_template/roads.baked.js';
import samplePlaces from './_template/places.baked.js';

const make = (region, baked, places) => {
  region.clearings = (places?.clearings || []).map(([x, z, r]) => ({ x, z, r }));
  return { region, baked, places };
};
export const REGIONS = {
  'costa-sombra': make(costa, costaRoads, costaPlaces),
  _template: make(sample, sampleRoads, samplePlaces),
};
