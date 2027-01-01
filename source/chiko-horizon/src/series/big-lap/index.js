// Chiko Horizon .3: everything the engine needs to know about the Big Lap, gathered in one place.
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
import peopleUrl from './assets/people.glb?url';

export default {
  id: 'big-lap',
  number: '.3',
  place: 'The Big Lap',
  state: 'Australia',
  festival: places.festival.name,
  tagline: 'Three tenths of a horizon. Eat it in the car.',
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
  assets: { cars: carsUrl, props: propsUrl, people: peopleUrl },
  /**
   * A loyalty card with seven boxes. Six stamps come from six roadside legends, three each way around the island, and a chapter opens when
   * everything in `after` has been won, so both ways can be driven in any order. The seventh stamp is on Nan. `snow` is the height of the
   * snow line (meters) after so many stamps.
   */
  story: {
    name: 'The Big Lap',
    sides: {
      left: { name: 'Clockwise', half: 'The left side of the card', way: 'Turn left at the roadhouse' },
      right: { name: 'Counterclockwise', half: 'The right side of the card', way: 'Turn right at the roadhouse' },
    },
    chapters: [
      {
        id: 'w1',
        side: 'left',
        town: 'potch',
        name: 'Potch',
        after: [],
        page: 'The pick',
        text: 'A town under the ground, a straight road over it, and a truck with three trailers.',
        rules: [
          'Check the water',
          'Check the other water',
          'Wave with one finger. The friendly one',
          'If the road bends, you have fallen asleep',
        ],
      },
      {
        id: 'w2',
        side: 'left',
        town: 'vinegar',
        name: 'Port Vinegar',
        after: ['w1'],
        page: 'The gherkin',
        text: 'Tall trees, a pink lake, and a captain without a ship.',
        rules: [
          'Never drive into the sun before breakfast',
          'A shortcut is a longer road with a better story',
          'Leave every gate the way you found it',
          'Unless there is a bull',
        ],
      },
      {
        id: 'w3',
        side: 'left',
        town: 'barley',
        name: 'Pearl Barley',
        after: ['w2'],
        page: 'The pearl',
        text: 'Red gorges, a salt lake, and an emu that remembers everything.',
        rules: ['Look before you cross a river', 'Look again. It moved', 'Walk back to the car, do not run', 'Run'],
      },
      {
        id: 'e1',
        side: 'right',
        town: 'crumb',
        name: 'Crumbourne',
        after: [],
        page: 'The bean',
        text: 'Trams, sea cliffs, and a mountain with icing on it.',
        rules: ['Take a coat', 'Take the coat off', 'Put the coat back on', 'It will be sunny once you have parked'],
      },
      {
        id: 'e2',
        side: 'right',
        town: 'batter',
        name: 'Goldbatter',
        after: ['e1'],
        page: 'The fin',
        text: 'Forty hotels, one beach, and a lifeguard who drives like a wave.',
        rules: [
          'Swim between the flags',
          'Park between the lines',
          'Shake out the towel before you sit in the car',
          'You will still have sand in there next year',
        ],
      },
      {
        id: 'e3',
        side: 'right',
        town: 'fritter',
        name: 'Fritter Cove',
        after: ['e2'],
        page: 'The toad',
        text: 'Sugar cane, rainforest, and a noise at night that is probably a frog.',
        rules: [
          'Lights on, windows up',
          'That noise is only a frog',
          'That noise is not a frog',
          'Give the big bird your fruit and all the time it wants',
        ],
      },
      {
        id: 'nan',
        kind: 'final',
        after: ['w3', 'e3'],
        name: 'The Big Lap',
        text: 'All six legends, all the way around, and one Nan with a cake in the oven.',
        rules: ['Once around, and home for tea'],
      },
      {
        id: 'seconds',
        kind: 'after',
        after: ['nan'],
        name: 'Seconds',
        text: 'Three more, for people who are somehow still hungry.',
      },
    ],
    intro: [
      'Every roadhouse on this island has the same card next to the till: seven boxes, and a small roll printed in each of them. Nan Batterby had it made forty years ago.',
      'Six of the stamps belong to six people around the coast, and they only stamp for somebody who is faster than they are. In the seventh box it says “see Nan”.',
      'Nan drives the Big Lap once a year, all the way around the edge, and she is home in time for tea. She has never come second. She has also never seen a full card.',
      'So turn left or turn right. Get noticed around a town, beat its legend, get your stamp. It is an island. You will meet yourself on the other side.',
    ],
    ending: {
      title: 'The card is full',
      first:
        '{name} put the card on the counter, all six stamps and a coffee ring. Nan looked at it for a long time. Then she found her glasses and looked at it again.',
      boss: '“Forty years,” she said, and stamped it. “I was starting to think that I would have to eat them all by myself.”',
      after:
        'The Drop Bear is in your garage, and the next roll is free, like every roll after it. From now on you choose the season on the card, and there are seconds.',
    },
    /** What the menus say about the last race before, at and after it. */
    words: {
      road: 'Seven boxes on one card, three stamps each way around. Start whichever way you like and turn around whenever you want to.',
      open: 'All six stamps are on the card.',
      final: 'After all six stamps',
      last: 'All six stamps are on the card. The seventh one is on Nan, and she is already in the car.',
      wait: 'Opens when both sides of the card are full.',
      won: 'You won the Big Lap. Pick any season you like.',
      after: {
        title: 'There are seconds',
        text: 'Every event is open and you pick the season. There are three more races for people who are still hungry.',
      },
      dessert: 'After the Big Lap',
    },
    /** Podiums around a town before its legend wants to race. */
    need: 2,
    finale: 'biglap',
    /** Height of the snow line after 0, 1, 2 ... 6 stamps. Pavlova Peak is 368 meters high. */
    snow: [700, 640, 560, 470, 390, 340, 300],
    /** Snow lines to choose from once the story is over. */
    seasons: [
      { id: 'dry', name: 'The Dry', snow: 700, note: 'Blue sky, red dust, and not one cloud that means it.' },
      { id: 'icing', name: 'Icing sugar', snow: 300, note: 'Snow on Pavlova Peak, thongs on the beach.' },
      { id: 'cold', name: 'Cold snap', snow: 120, note: 'White all over the high country. The sheep have opinions.' },
      { id: 'white', name: 'White Christmas', snow: -60, note: 'Snow down to the surf. The lifeguards are staying in the car.' },
    ],
  },
  /**
   * Models used by ordinary traffic. w = how common, kg = weight, in = the parts of the island where most of them live,
   * tow = what hangs on the hook: [model, meters from the middle of the one in front to the hook, meters from the hook to the middle of this one].
   */
  traffic: [
    {
      model: 'nap',
      w: 3.4,
      mass: 1260,
      in: ['right', 'bottom'],
      paints: ['#c9ccd0', '#6d8794', '#b5382c', '#f1efe6', '#4c5860', '#5f7a5a'],
    },
    { model: 'arvo', w: 2.2, mass: 1430, paints: ['#efe3c4', '#7d9a86', '#b5583a', '#6f8ea3'] },
    {
      model: 'smoko',
      w: 2.6,
      mass: 1370,
      in: ['left', 'middle', 'top', 'bottom'],
      paints: ['#f1efe6', '#3f6f9a', '#c9a23c', '#7a8a6a'],
    },
    { model: 'cobber', w: 1.0, mass: 1090, in: ['bottom', 'left'], paints: ['#7fb5a0', '#c9574a', '#e6cf9c', '#5f86a8'] },
    {
      model: 'squatter',
      w: 0.8,
      mass: 1420,
      in: ['bottom', 'left', 'middle'],
      paints: ['#4a6350', '#7a2f2a', '#c9b98a', '#3a4a5f'],
    },
    {
      model: 'bushbasher',
      w: 2.0,
      mass: 2060,
      in: ['middle', 'top', 'left'],
      paints: ['#d9d2ba', '#6d7a4a', '#a8553f', '#5d7f96'],
    },
    { model: 'fairgo', w: 1.5, mass: 1530, paints: ['#7a2f3a', '#2d5a45', '#26406b', '#8d9196'] },
    { model: 'shagpile', w: 0.7, mass: 1470, in: ['right'], paints: ['#6a3a7a', '#d8702a', '#2f5f86', '#3f7a5a'] },
    { model: 'softserve', w: 0.6, mass: 1560, in: ['right', 'bottom'], paints: ['#fbf3e6', '#8fd0c0', '#f3c5d2', '#a9d3e4'] },
    { model: 'postie', w: 1.4, mass: 1500, paints: ['#f1efe6', '#e6ddc8'] },
    { model: 'camper', w: 1.2, mass: 1720, in: ['right', 'top', 'left'], paints: ['#6fa8b5', '#d98a4a', '#8a9a5a', '#a86a8a'] },
    { model: 'coach', w: 0.7, mass: 9800, slow: 0.92, park: false, paints: ['#f1efe6', '#d9e2e4'] },
    // the great migration: a four-wheel drive, a caravan and no hurry
    {
      model: 'bushbasher',
      w: 1.4,
      mass: 2060,
      slow: 0.86,
      park: false,
      paints: ['#f1efe6', '#c9b98a', '#5d7f96'],
      loads: ['#f7f4ea', '#efe6d2'],
      tow: [['caravan', 2.5, 3.65]],
    },
    {
      model: 'smoko',
      w: 0.8,
      mass: 1370,
      slow: 0.92,
      park: false,
      in: ['right', 'top', 'bottom'],
      paints: ['#f1efe6', '#3f6f9a', '#7a8a6a'],
      loads: ['#8d9196'],
      tow: [['tinny', 2.75, 3.1]],
    },
    {
      model: 'hauler',
      w: 1.2,
      mass: 12000,
      slow: 0.95,
      park: false,
      in: ['middle', 'left', 'top'],
      paints: ['#b5382c', '#26406b', '#e0a03c', '#2d5a45'],
      loads: ['#3a3c40'],
      tow: [
        [['crate', 'sauce'], 1.9, 4.5],
        [['crate', 'sauce'], 5.3, 6.25],
      ],
    },
    {
      model: 'hauler',
      w: 0.7,
      mass: 12000,
      slow: 0.95,
      park: false,
      in: ['right', 'bottom'],
      paints: ['#5d7f96', '#f1efe6', '#7a2f3a'],
      loads: ['#3a3c40'],
      tow: [[['sauce', 'crate'], 1.9, 4.5]],
    },
  ],
  /** The drive of the benchmark (?bench=1): once around the whole island. */
  tour: [
    'fair',
    'potch.n',
    'potch.e',
    'whichway',
    'cliffs',
    'bend',
    'squeak',
    'tree',
    'vinegar.s',
    'vinegar.n',
    'cordial',
    'ningaloo',
    'rust',
    'barley.w',
    'barley.e',
    'rissole',
    'boab',
    'crocJ',
    'falls',
    'gulf',
    'table',
    'fritter.s',
    'caneS',
    'hervey',
    'batter.n',
    'batter.s',
    'dolphin',
    'cornerS',
    'crumb.e',
    'crumb.w',
    'dim',
    'mouth',
    'whichway',
    'potch.e',
    'fair',
  ],
  tourCar: 'boomer',
  /** Where a new player starts, and with what. */
  start: { x: -9, z: 134, yaw: 160, hour: 9.4, credits: 25000, choices: ['arvo', 'smoko', 'bathtub'] },
};
