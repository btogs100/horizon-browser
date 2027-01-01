// Torta Horizon .5: everything the engine needs to know about Costa Sombra, gathered in one place.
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
  id: 'costa-sombra',
  number: '.5',
  place: 'Costa Sombra',
  festival: places.festival.name,
  tagline: 'Half a horizon. Extra beans.',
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
  /** Models used by ordinary traffic. w = how common, kg = weight. */
  traffic: [
    { model: 'sedan', w: 5, mass: 1250, paints: ['#c9ccd0', '#7fa3a8', '#b8573f', '#e6dcc4', '#50606b', '#d9b45a'] },
    { model: 'telerita', w: 2.4, mass: 1280, paints: ['#f0d9a8', '#3f7f77', '#e59a2f', '#c8452f'] },
    { model: 'bolillo', w: 2.6, mass: 690, paints: ['#e9c46a', '#7fb7a3', '#d9593d', '#f3ead7'] },
    { model: 'migaja', w: 1.5, mass: 690, paints: ['#4f9d97', '#f2c14e', '#ebe4d3', '#d9593d'] },
    { model: 'chispa', w: 1.6, mass: 1020, paints: ['#ff6b5c', '#8ecae6', '#f6bd60', '#f5f3ee'] },
    { model: 'mesalarga', w: 1.2, mass: 1860, paints: ['#e6d3a3', '#5b7553', '#7a2e2e', '#3d5a73'] },
    { model: 'mezquite', w: 1.6, mass: 1690, paints: ['#c9b98f', '#58724f', '#b4532f'] },
    { model: 'terco', w: 1.7, mass: 1980, paints: ['#33475b', '#e9e4d8', '#a33a2c'] },
    { model: 'reiher', w: 0.8, mass: 1650, paints: ['#2b2d33', '#cfd3d6', '#3d4f66'] },
    { model: 'camion', w: 1.3, mass: 4200, park: false, paints: ['#e6dcc4', '#3f7cac', '#c8452f', '#8fb339'] },
    { model: 'autobus', w: 0.9, mass: 7800, park: false, paints: ['#f2b134', '#1b7f79', '#d8412f'] },
  ],
  /** Told once to players who come back with an older save. */
  news: {
    title: 'Thirteen new cars have arrived',
    text: 'Twelve are at the dealership in the Garage. The single-seater is a rare prize on the wheel.',
  },
  /** Where a new player starts, and with what. */
  start: { x: 620.6, z: 831.9, yaw: 18.36, hour: 9.2, credits: 25000, choices: ['cenzontle', 'kiri', 'terco'] },
};
