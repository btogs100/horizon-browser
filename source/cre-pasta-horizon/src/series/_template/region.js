// Practice Island: the smallest region that uses most kinds of data. Copy this folder to start a new entry.
// Meters. +x is east, +z is south, sea level is y = 0. `size` is the width of the playable square and must be a power of two.
export default {
  size: 4096,
  cell: 4,
  seed: 1205,
  windDir: 2.1,

  /** What the altimeter shows: height `y0` in the world reads as `base` meters, and every meter above it counts `scale` times. */
  altitude: { y0: 0, base: 0, scale: 1 },
  /** Above this height nothing grows but rock and grass. */
  treeline: 320,

  /** Land outline. Leave it out for a region without a sea. */
  coast: [
    [-1500, -500],
    [-1100, -1250],
    [-300, -1480],
    [620, -1330],
    [1290, -820],
    [1560, -60],
    [1280, 720],
    [640, 1290],
    [-260, 1460],
    [-1040, 1130],
    [-1520, 420],
  ],
  cliffs: [{ x: 1200, z: -900, rx: 600, rz: 500 }],

  /** Two countries. The line runs from north to south and may wander; `islands` are bits of one country inside the other. */
  border: {
    west: 'fr',
    east: 'it',
    pts: [
      [-260, -3000],
      [-60, -1500],
      [180, -900],
      [-120, -300],
      [130, 260],
      [-60, 760],
      [120, 1300],
      [60, 3000],
    ],
    islands: [{ id: 'crumb', name: 'The Crumb', x: 760, z: 260, r: 110, side: 'fr' }],
  },

  /** The first biome covers everything the others do not. */
  biomes: {
    meadow: {
      base: 0.55,
      relief: { type: 'swell', level: 26, amp: 18, scale: 520 },
      ground: { dry: 0.3, grass: 0.9 },
      plants: { holmoak: 0.4, stonepine: 0.3, broom: 0.6, thyme: 0.6, rock: 0.2 },
    },
    heights: {
      areas: [{ x: 520, z: -520, rx: 800, rz: 640, soft: 0.45 }],
      relief: { type: 'ridges', level: 90, amp: 170, scale: 900 },
      ground: { grass: 0.6, alpine: 0.3 },
      plants: { fir: 1, larch: 0.4, chestnut: 0.3, rock: 0.5 },
    },
  },
  features: [{ type: 'flat', id: 'fair', x: -160, z: 640, r: 170, h: 18, blend: 160 }],
  rivers: [],

  /** Towns are rotated street grids. `cols` and `rows` are street center-lines in town space. */
  towns: [
    {
      id: 'practice',
      name: 'Practice',
      kind: 'provence',
      x: -760,
      z: -140,
      rot: 0.15,
      y: 12,
      cols: [-130, -45, 45, 130],
      rows: [-90, 0, 90],
      plaza: [1, 0],
      church: [2, 0],
      drop: [],
      floors: [1, 2],
      gates: { n: ['row', 0, 1], e: ['col', 3, 1], s: ['row', 2, 2] },
    },
  ],

  /** Road graph. "town.gate" ids come from the towns above. */
  nodes: {
    fair: { x: -240, z: 470 },
    south: { x: 420, z: 880 },
    east: { x: 1060, z: 160 },
    pass: { x: 620, z: -640 },
    north: { x: -260, z: -960 },
  },
  /** [from, to, class, name]. Classes: highway, road, dirt, rail, runway. */
  links: [
    ['practice.s', 'fair', 'road', 'First Street'],
    ['fair', 'south', 'road', 'First Street'],
    ['south', 'east', 'highway', 'Shore Highway'],
    ['east', 'pass', 'road', 'Pass Road'],
    ['pass', 'north', 'road', 'Pass Road'],
    ['north', 'practice.n', 'road', 'First Street'],
    ['practice.e', 'fair', 'dirt', 'Short Cut'],
  ],
  /** Off-road courses. The planner threads them through the terrain and keeps plants off them. */
  trails: {
    hills: {
      pts: [
        [-420, 860],
        [60, 1080],
        [520, 620],
        [200, 160],
      ],
    },
  },
};
