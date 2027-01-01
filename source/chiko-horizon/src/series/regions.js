// Region data the world worker needs. Add one line per new entry.
import lap from './big-lap/region.js';
import lapRoads from './big-lap/roads.baked.js';
import lapPlaces from './big-lap/places.baked.js';
import sample from './_template/region.js';
import sampleRoads from './_template/roads.baked.js';
import samplePlaces from './_template/places.baked.js';

const make = (region, baked, places) => {
  region.clearings = (places?.clearings || []).map(([x, z, r]) => ({ x, z, r }));
  return { region, baked, places };
};
export const REGIONS = {
  'big-lap': make(lap, lapRoads, lapPlaces),
  _template: make(sample, sampleRoads, samplePlaces),
};
