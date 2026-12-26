// A complete entry made of data files. It borrows cars, models, music and people from Timber County to stay small;
// a real entry brings its own. Open the game with ?entry=_template to drive here (development server only).
import region from './region.js';
import baked from './roads.baked.js';
import places from './places.js';
import placesBaked from './places.baked.js';
import events from './events.js';
import timber from '../timber-county/index.js';

const [walt] = timber.people.champions;
export default {
  ...timber,
  id: '_template',
  number: '.0',
  place: 'Practice Island',
  state: '',
  festival: places.festival.name,
  tagline: 'Copy this folder. Add toppings.',
  region,
  baked,
  /** The art palette: sky, light, weather, water and interface colors. Change only what differs. */
  palette: { ...timber.palette, water: { deep: '#0a3346', shallow: '#5fc1b4' } },
  places,
  placesBaked,
  events,
  calendar: undefined,
  people: { ...timber.people, champions: [{ ...walt, town: 'Practice', chapter: 1 }] },
  signs: places.signs,
  /** One champion, one last race. Add chapters and champions as the region grows. */
  story: {
    name: 'The Practice Run',
    chapters: [
      { n: 1, town: 'practice', name: 'Practice', snow: 900, text: 'One town, one champion.' },
      { n: 2, town: 'practice', name: 'The Pass', snow: 900, text: 'Over the top and home again.' },
    ],
    way: ['practice.s', 'fair', 'south', 'east', 'pass', 'north'],
    intro: [
      'This island is here for practice. It has one town, one champion and five events.',
      'Copy the folder and start changing things.',
    ],
    ending: {
      title: 'That was everything',
      first: 'Well driven, {name}.',
      boss: 'Everybody claps.',
      after: 'Now build the real one.',
    },
    words: {
      road: 'Two stops and one champion.',
      open: 'Every road is open.',
      final: 'After the champion',
      last: 'The last race is ready.',
      wait: 'Everybody is waiting.',
      won: 'You won the practice run.',
      after: { title: 'That was the practice run', text: 'Now build the real one.' },
      list: 'Afterwards',
      stuck: 'You are on the far side of a closed gate.',
    },
    need: 1,
    finale: 'over',
    seasons: [{ id: 'fall', name: 'Early fall', snow: 900, note: 'No snow at all.' }],
  },
  start: { x: -200, z: 590, yaw: 60, hour: 9, credits: 25000, choices: ['tumbleweed', 'sprout', 'marmot'] },
};
