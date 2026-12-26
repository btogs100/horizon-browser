// Region data the world worker needs. Add one line per new entry.
import timber from './timber-county/region.js';
import timberRoads from './timber-county/roads.baked.js';
import timberPlaces from './timber-county/places.baked.js';
import sample from './_template/region.js';
import sampleRoads from './_template/roads.baked.js';
import samplePlaces from './_template/places.baked.js';

const make = (region, baked, places) => {
  region.clearings = (places?.clearings || []).map(([x, z, r]) => ({ x, z, r }));
  return { region, baked, places };
};
export const REGIONS = {
  'timber-county': make(timber, timberRoads, timberPlaces),
  _template: make(sample, sampleRoads, samplePlaces),
};
