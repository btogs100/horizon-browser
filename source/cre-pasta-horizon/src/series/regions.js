// Region data the world worker needs. Add one line per new entry.
import noodle from './noodle-line/region.js';
import noodleRoads from './noodle-line/roads.baked.js';
import noodlePlaces from './noodle-line/places.baked.js';
import sample from './_template/region.js';
import sampleRoads from './_template/roads.baked.js';
import samplePlaces from './_template/places.baked.js';

const make = (region, baked, places) => {
  region.clearings = (places?.clearings || []).map(([x, z, r]) => ({ x, z, r }));
  return { region, baked, places };
};
export const REGIONS = {
  'noodle-line': make(noodle, noodleRoads, noodlePlaces),
  _template: make(sample, sampleRoads, samplePlaces),
};
