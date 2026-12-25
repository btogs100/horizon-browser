// A complete entry made of data files. It borrows cars, models, music and people from Costa Sombra to stay small;
// a real entry brings its own. Open the game with ?entry=_template to drive here.
import region from './region.js';
import baked from './roads.baked.js';
import places from './places.js';
import placesBaked from './places.baked.js';
import events from './events.js';
import costa from '../costa-sombra/index.js';

const cars = costa.cars.filter((c) => ['bolillo', 'cenzontle', 'kiri', 'terco', 'bravio', 'relampago'].includes(c.id));
export default {
  id: '_template',
  number: '.0',
  place: 'Template Island',
  festival: places.festival.name,
  tagline: 'Copy this folder. Add salsa.',
  region,
  baked,
  /** The art palette: sky, light, weather, water and interface colors. Change only what differs. */
  palette: { ...costa.palette, dust: '#9a8f6a', water: { deep: '#0a3346', shallow: '#5fc1b4' }, pools: [] },
  cars,
  places,
  placesBaked,
  events,
  music: costa.music,
  people: costa.people,
  signs: places.signs,
  assets: costa.assets,
  traffic: costa.traffic.filter((t) => ['sedan', 'bolillo', 'terco'].includes(t.model)),
  start: { x: -200, z: 590, yaw: 60, hour: 9, credits: 25000, choices: ['cenzontle', 'kiri', 'terco'] },
};
