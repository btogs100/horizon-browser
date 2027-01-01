// Pizza Horizon .1: everything the engine needs to know about Timber County, gathered in one place.
import region from './region.js';
import baked from './roads.baked.js';
import palette from './palette.js';
import cars from './cars.js';
import places from './places.js';
import placesBaked from './places.baked.js';
import events from './events.js';
import calendar from './calendar.js';
import music from './music.js';
import people from './people.js';
import carsUrl from './assets/cars.glb?url';
import propsUrl from './assets/props.glb?url';
import fairUrl from './assets/fair.glb?url';
import peopleUrl from './assets/people.glb?url';

export default {
  id: 'timber-county',
  number: '.1',
  place: 'Timber County',
  state: 'Colorado',
  festival: places.festival.name,
  tagline: 'A tenth of a horizon. Extra cheese.',
  region,
  baked,
  palette,
  cars,
  places,
  placesBaked,
  events,
  calendar,
  music,
  people,
  signs: places.signs,
  assets: { cars: carsUrl, props: propsUrl, fair: fairUrl, people: peopleUrl },
  /** The road up the mountain: one chapter per town, and how far down the snow has come (meters) while it lasts. */
  story: {
    name: 'The Last Slice',
    chapters: [
      { n: 1, town: 'bunting', name: 'Bunting', snow: 640, text: 'Flat roads, big sky, and a farmer who has never lifted.' },
      { n: 2, town: 'halfmile', name: 'Halfmile', snow: 600, text: 'The city at the foot of the mountains, best seen at night.' },
      { n: 3, town: 'painted', name: 'Painted Mare', snow: 545, text: 'Red rock, sand, and a train that will not wait.' },
      { n: 4, town: 'nickel', name: 'Lost Nickel', snow: 480, text: 'Old mines, narrow shelves, and the first real climbs.' },
      { n: 5, town: 'snowbell', name: 'Snowbell', snow: 385, text: 'Snow on the road, ice on the lake, lights in every window.' },
      { n: 6, town: 'snowbell', name: 'The Big Slice', snow: 300, text: 'Everybody, all the way to the top.' },
    ],
    /** The way up, drawn on the map while the story is told: road nodes from the start to the top. `center` moves the picture. */
    way: [
      'silos',
      'bunting.e',
      'bunting.w',
      'fair',
      'forkE',
      'halfmile.e',
      'halfmile.s',
      'mouth',
      'painted.n',
      'painted.w',
      'kettleJ',
      'nickel.s',
      'nickel.n',
      'bend',
      'boots',
      'elbow',
      'thin',
      'saddle',
      'plate',
      'snowbell.e',
      'snowbell.w',
      'lodge',
      'sliceN',
      'sliceW',
      'tip',
    ],
    center: [-100, -450],
    /** Who waits at the top, where that is, and what the map calls it. */
    peak: { who: 'nona', at: 'tip', name: 'The Big Slice', off: [90, -130] },
    intro: [
      'Every fall, before the big snow shuts the high passes, Nona Tillery lights the oven on top of the Big Slice and bakes one last pizza.',
      'The first driver up the mountain gets a hot slice and a seat by the oven. Everybody else gets a very nice view of somebody eating.',
      'Each town on the way has a champion. Beat them, and the gate to the next town goes up. The snow comes down a little further every time.',
      'Start on the plains, around Bunting. Two good results, and Walt will want to meet you.',
    ],
    ending: {
      title: 'The last slice is yours',
      first:
        'Ring the bell! First up the mountain this year: {name}. The snow has closed the passes behind you, the oven is warm, and nobody is going anywhere until spring.',
      boss: 'Cass Whitlock sits down next to you and does not say thank you to the oven. But she thinks it.',
      after:
        'Every road stays open now, and you choose the season on the trail page. There is one more long race, for people who like maps.',
    },
    /** What the menus say about the last race before, at and after it. */
    words: {
      road: 'Six stops, five champions, one oven at the top. The snow comes down a little every time you go up.',
      open: 'The road is open from the first cornfield to the last slice.',
      final: 'After all five champions',
      last: 'Everybody is waiting in Snowbell. This is the one that counts.',
      wait: 'Everybody is waiting in Snowbell.',
      won: 'You won The Last Slice. Pick any season you like below.',
      after: {
        title: 'The oven stays warm',
        text: 'Every road is open and you pick the season. There is one more long race for people who like maps.',
      },
      list: 'After the last slice',
      stuck:
        'You are on the far side of a closed gate. Look around if you like. Whenever you have seen enough, Roz tows you back to the fair for free.',
    },
    /** Podiums in a chapter before its champion wants to race. */
    need: 2,
    finale: 'lastslice',
    /** Snow lines to choose from once the story is over. */
    seasons: [
      { id: 'fall', name: 'Early fall', snow: 640, note: 'Gold aspens, dry roads, white tips.' },
      { id: 'first', name: 'First snow', snow: 385, note: 'Winter up high, fall down low.' },
      { id: 'winter', name: 'Deep winter', snow: 90, note: 'Snow almost everywhere but the plains.' },
      { id: 'blizzard', name: 'The big one', snow: -60, note: 'White from one end of the county to the other.' },
    ],
  },
  /** Models used by ordinary traffic. w = how common, kg = weight. */
  traffic: [
    { model: 'parcel', w: 4.6, mass: 1450, paints: ['#c9ccd0', '#6d8794', '#8a3b2c', '#d8ccb0', '#4c5860', '#b8953f'] },
    { model: 'homestead', w: 2.4, mass: 1560, paints: ['#5f8f86', '#a5402c', '#d8b15a', '#3d4f63'] },
    { model: 'wicker', w: 2, mass: 1880, paints: ['#c9b37e', '#5d7a55', '#8a3b2c', '#8fb0b8'] },
    { model: 'elkhorn', w: 2.2, mass: 2620, paints: ['#6b2f27', '#e6e2d8', '#33424f', '#59664a'] },
    { model: 'marmot', w: 1.7, mass: 1180, paints: ['#7d8f5a', '#c9a24a', '#a34d38', '#5a7f96'] },
    { model: 'switchback', w: 1.5, mass: 1370, paints: ['#b8c2c8', '#2f5fa0', '#3a3f45', '#6b7a4a'] },
    { model: 'biscotto', w: 1.1, mass: 590, paints: ['#e8c868', '#7fae9e', '#c9543c', '#efe6d2'] },
    { model: 'hush', w: 1, mass: 2060, paints: ['#cfd8dc', '#2f5a4f', '#1f2a37'] },
    { model: 'breadwinner', w: 1.2, mass: 1640, paints: ['#f1e6cc', '#2f6a5c', '#d99a34'] },
    { model: 'hauler', w: 1.2, mass: 5200, park: false, paints: ['#8a3b2c', '#33424f', '#c98a2e', '#59664a'] },
    { model: 'bus', w: 0.8, mass: 7600, park: false, paints: ['#e0a02c'] },
  ],
  /** The drive of the benchmark (?bench=1): plains, creek, aspens, snow, mines, red rocks, dunes and home again. */
  tour: [
    'fair',
    'forkE',
    'plainsN',
    'footN',
    'tremble.e',
    'tremble.w',
    'ridgeN',
    'snowbell.n',
    'snowbell.e',
    'plate',
    'saddle',
    'thin',
    'elbow',
    'boots',
    'bend',
    'nickel.n',
    'nickel.s',
    'kettleJ',
    'table',
    'bagel',
    'painted.s',
    'painted.e',
    'dunesN',
    'fairS',
    'fair',
    'bunting.w',
    'bunting.n',
    'strip',
  ],
  tourCar: 'stagioni',
  /** Where a new player starts, and with what. */
  start: { x: 1996, z: 1040, yaw: 90, hour: 9.4, credits: 25000, choices: ['tumbleweed', 'sprout', 'marmot'] },
};
