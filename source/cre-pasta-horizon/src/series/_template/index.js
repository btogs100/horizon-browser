// A complete entry made of data files. It borrows cars, models, music and people from the Noodle Line to stay small;
// a real entry brings its own. Open the game with ?entry=_template to drive here (development server only).
import region from './region.js';
import baked from './roads.baked.js';
import places from './places.js';
import placesBaked from './places.baked.js';
import events from './events.js';
import story from './story.js';
import main from '../noodle-line/index.js';

const cook = (id, chapter) => ({ ...main.people.champions.find((c) => c.id === id), chapter });
export default {
  ...main,
  id: '_template',
  number: '.0',
  place: 'Practice Island',
  state: 'Two countries, one bakery',
  festival: places.festival.name,
  tagline: 'Copy this folder. Season to taste.',
  region,
  baked,
  /** The art palette: sky, light, weather, water and interface colors. Change only what differs. */
  palette: { ...main.palette, water: { deep: '#0a3346', shallow: '#5fc1b4' } },
  places,
  placesBaked,
  events,
  calendar: undefined,
  people: { ...main.people, champions: [cook('lucette', 'west'), cook('fausto', 'east')] },
  signs: places.signs,
  story,
  tour: ['fair', 'south', 'east', 'pass', 'north', 'practice.n', 'practice.s', 'fair'],
  start: { x: -200, z: 590, yaw: 60, hour: 9, credits: 25000, choices: ['crouton', 'piment', 'capretta'] },
};
