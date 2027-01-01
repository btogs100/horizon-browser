// Cre-Pasta Horizon .2: everything the engine needs to know about the Noodle Line, gathered in one place.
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
  id: 'noodle-line',
  number: '.2',
  place: 'The Noodle Line',
  state: 'France and Italy',
  festival: places.festival.name,
  tagline: 'A fifth of a horizon. Extra sauce.',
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
  /**
   * Two halves of a recipe, three pages each, one cook per page. A chapter opens when everything in `after` has been won, so both countries
   * can be played in any order. `snow` is the height of the snow line (meters) after so many pages.
   */
  story: {
    name: 'The Long Table',
    sides: {
      fr: { name: 'France', half: 'The French half', hello: 'Bienvenue en France' },
      it: { name: 'Italy', half: 'The Italian half', hello: 'Benvenuti in Italia' },
    },
    chapters: [
      {
        id: 'fr1',
        side: 'fr',
        town: 'poelette',
        name: 'La Poêlette',
        after: [],
        page: 'The batter',
        text: 'Lavender, a windmill, and a miller who never lifts.',
        recipe: [
          '250 g of flour',
          '3 eggs',
          'Half a liter of milk',
          'A pinch of salt',
          'Let it rest, and rest a little yourself',
        ],
      },
      {
        id: 'fr2',
        side: 'fr',
        town: 'sucre',
        name: 'Sucre-sur-Mer',
        after: ['fr1'],
        page: 'The heat',
        text: 'A port, pink lagoons, and a road cut into the cliff.',
        recipe: [
          'A very hot pan',
          'A little butter, then a little more',
          'Wait for the sizzle',
          'The first one always goes wrong. Eat it and tell nobody',
        ],
      },
      {
        id: 'fr3',
        side: 'fr',
        town: 'blenoir',
        name: 'Blénoir',
        after: ['fr2'],
        page: 'The fold',
        text: 'A gorge, cowbells, and the high road to the pass.',
        recipe: ['Pasta and sauce down the middle', 'Left side over', 'Right side over', 'Like a letter to somebody you like'],
      },
      {
        id: 'it1',
        side: 'it',
        town: 'conchiglia',
        name: 'Conchiglia',
        after: [],
        page: 'The dough',
        text: 'Cypresses, seven towers, and a cook with very strong arms.',
        recipe: ['400 g of semola', '4 eggs', 'Knead until your arms file a complaint', 'Half an hour under a bowl'],
      },
      {
        id: 'it2',
        side: 'it',
        town: 'penne',
        name: 'Porto Penne',
        after: ['it1'],
        page: 'The salt',
        text: 'Lemon terraces, painted houses, and the old coast road.',
        recipe: [
          'A big pot. No, bigger',
          '10 g of salt for every liter',
          'It should taste like the sea in August',
          'Stir once, then leave it alone',
        ],
      },
      {
        id: 'it3',
        side: 'it',
        town: 'rigata',
        name: 'Rigata al Lago',
        after: ['it2'],
        page: 'The timing',
        text: 'A quiet lake, a marble quarry, and a woman with a stopwatch.',
        recipe: [
          'Read the time on the packet',
          'Take off one minute',
          'The packet has never cooked anything',
          'Keep a cup of the water',
        ],
      },
      {
        id: 'table',
        kind: 'final',
        after: ['fr3', 'it3'],
        name: 'The Long Table',
        text: 'All six cooks, and the two people who tore the recipe in half.',
        recipe: ['Serve hot, at one long table'],
      },
      {
        id: 'dessert',
        kind: 'after',
        after: ['table'],
        name: 'Dessert',
        text: 'Three more, for people who always have room for dessert.',
      },
    ],
    intro: [
      'Thirty years ago, Odette Crépin and Bruno Pastore invented the Cre-Pasta: a crepe, folded around a plate of pasta. People drove for days to eat one.',
      'Then they argued about who had thought of it first. They tore the recipe down the middle, and each half went home to its own country, three pages to three cooks.',
      'Every summer both sides still meet at one long table on the border, and nobody mentions it. This summer, somebody should.',
      'Get noticed around a cook’s town, beat the cook, and the page is yours. Six pages, two countries, in any order you like.',
    ],
    ending: {
      title: 'The recipe is whole',
      first:
        '{name} read it out loud, all six pages, in both languages. Odette made the crepes, Bruno salted the water, and for eleven minutes nobody argued about anything.',
      boss: 'They are still at it now. But they are both holding on to the same plate.',
      after:
        'The Cre-Pasta is back on the menu, and the car that they built together is in your garage. From now on you choose the season on the recipe page, and there is dessert.',
    },
    /** What the menus say about the last race before, at and after it. */
    words: {
      road: 'Two countries, three pages each. Start on whichever side you like and change sides whenever you want to.',
      open: 'All six pages are back on the table.',
      final: 'After all six pages',
      last: 'All six pages are here. Now everybody races for the same end of the table.',
      wait: 'Opens when both halves of the recipe are complete.',
      won: 'You won The Long Table. Pick any season you like.',
      after: {
        title: 'Dessert is served',
        text: 'Every event is open and you pick the season. There are three more races for people who always have room.',
      },
      dessert: 'After The Long Table',
    },
    /** Podiums around a town before its cook wants to race. */
    need: 2,
    finale: 'longtable',
    /** Height of the snow line after 0, 1, 2 ... 6 pages. The pass sits at 353. */
    snow: [700, 660, 600, 520, 430, 345, 300],
    /** Snow lines to choose from once the story is over. */
    seasons: [
      { id: 'summer', name: 'High summer', snow: 700, note: 'Lavender, crickets, and white only on the very top.' },
      { id: 'first', name: 'First snow', snow: 330, note: 'Winter in the mountains, still warm by the sea.' },
      { id: 'winter', name: 'Alpine winter', snow: 170, note: 'Snow down to the lavender. The sea does not care.' },
      { id: 'white', name: 'Snowed in', snow: -60, note: 'Both countries, white from end to end.' },
    ],
  },
  /** Models used by ordinary traffic. w = how common, kg = weight, side = the country where most of them live. */
  traffic: [
    { model: 'familiale', w: 4.2, mass: 1380, paints: ['#c9ccd0', '#6d8794', '#7a2f2a', '#d8ccb0', '#4c5860', '#5f7a5a'] },
    { model: 'crouton', w: 2.6, side: 'fr', mass: 760, paints: ['#d9a24a', '#c9574a', '#f1e7cf', '#7fa3b8'] },
    { model: 'gnocco', w: 2.6, side: 'it', mass: 560, paints: ['#ecd08a', '#8fae7a', '#d9806a', '#f3ead2', '#7fb0c0'] },
    { model: 'brocante', w: 1.8, side: 'fr', mass: 1460, paints: ['#b5a06a', '#7a8f6a', '#a8553f', '#8fb0b8'] },
    { model: 'commissario', w: 1.8, side: 'it', mass: 1230, paints: ['#2f4a6a', '#d8d2c2', '#7a2320', '#4a5a4a'] },
    { model: 'vigneron', w: 1.3, side: 'fr', mass: 1420, paints: ['#7a2f45', '#6d8a5a', '#c9b48a', '#4a5f7a'] },
    { model: 'capretta', w: 1.3, side: 'it', mass: 890, paints: ['#c9b06a', '#5f8f7f', '#b5452f', '#e9e2cf'] },
    { model: 'camionnette', w: 1.2, side: 'fr', mass: 1620, paints: ['#2c51a6', '#f3ead2', '#e0956a', '#6f9a86'] },
    { model: 'furgoncino', w: 1.4, side: 'it', mass: 940, paints: ['#c8352b', '#2f7d4f', '#f3ead2', '#e3b23c'] },
    { model: 'notaire', w: 0.7, side: 'fr', mass: 1880, paints: ['#1f2a3f', '#5a1f2a', '#c9c2b0', '#2f4438'] },
    { model: 'amaretto', w: 0.7, side: 'it', mass: 840, paints: ['#a8653a', '#d8dfe0', '#b02f2a', '#4f7f86'] },
    { model: 'pistache', w: 1.1, mass: 1380, paints: ['#9fc05a', '#e9e2cc', '#6fb0a8', '#3f4a3a'] },
    { model: 'camion', w: 1.1, mass: 5200, park: false, paints: ['#b5452f', '#2f4a6a', '#e3b23c', '#5f7a5a'] },
    { model: 'corriera', w: 0.8, mass: 7600, park: false, paints: ['#5f9ab5', '#e3c86a', '#c9574a'] },
  ],
  /** The drive of the benchmark (?bench=1): lavender, gorge, pass, lake, hills, coast and home again. */
  tour: [
    'fair',
    'fourche',
    'aqueduc',
    'poelette.e',
    'poelette.n',
    'gorgeS',
    'gorgeN',
    'blenoir.s',
    'blenoir.e',
    'col',
    'lagoN',
    'lagoW',
    'rigata.w',
    'rigata.e',
    'colander',
    'conchiglia.n',
    'conchiglia.e',
    'torre',
    'est',
    'belvedere',
    'penne.e',
    'penne.w',
    'capoJ',
    'plageI',
    'plage',
    'plageF',
    'polpetta',
    'boulette',
    'moitie.w',
    'moitie.n',
    'fair',
  ],
  tourCar: 'sprezzatura',
  /** Where a new player starts, and with what. */
  start: { x: -585, z: 199, yaw: 180, hour: 9.4, credits: 25000, choices: ['crouton', 'piment', 'capretta'] },
};
