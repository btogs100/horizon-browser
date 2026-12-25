// Template Island: the smallest region that uses every kind of data. Copy this folder to start a new entry.
// Meters. +x is east, +z is south, sea level is y = 0. `size` is the width of the playable square and must be a power of two.
export default {
  size: 4096,
  cell: 4,
  seed: 1205,
  windDir: 2.1,

  /** Land outline. Here: an island. */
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

  /** The first biome covers everything the others do not. */
  biomes: {
    meadow: {
      base: 0.55,
      relief: { type: 'hills', level: 26, amp: 18, scale: 520 },
      ground: { dry: 0.3, grass: 0.9 },
      plants: { mesquite: 0.6, grassTuft: 1, bush: 0.7, jacaranda: 0.5, rock: 0.2 },
    },
    heights: {
      areas: [{ x: 520, z: -520, rx: 800, rz: 640, soft: 0.45 }],
      relief: { type: 'ridges', level: 80, amp: 150, scale: 900 },
      ground: { grass: 0.6, alpine: 0.3 },
      plants: { pine: 1.1, bush: 0.3, rock: 0.5 },
    },
  },
  features: [{ type: 'flat', id: 'festival', x: -160, z: 640, r: 170, h: 18, blend: 160 }],
  rivers: [],

  /** Towns are rotated street grids. `cols` and `rows` are street center-lines in town space. */
  towns: [
    {
      id: 'ensayo',
      name: 'Puerto Ensayo',
      kind: 'port',
      x: -760,
      z: -140,
      rot: 0.15,
      y: 12,
      cols: [-130, -45, 45, 130],
      rows: [-90, 0, 90],
      plaza: [1, 0],
      church: [2, 0],
      drop: [],
      palette: 'port',
      floors: [1, 2],
      gates: { n: ['row', 0, 1], e: ['col', 3, 1], s: ['row', 2, 2] },
    },
  ],

  /** Road graph. "town.gate" ids come from the towns above. */
  nodes: {
    fest: { x: -240, z: 470 },
    south: { x: 420, z: 880 },
    east: { x: 1060, z: 160 },
    pass: { x: 620, z: -640 },
    north: { x: -260, z: -960 },
  },
  /** [from, to, class, name] - classes: highway, road, dirt, runway. */
  links: [
    ['ensayo.s', 'fest', 'road', 'Camino Uno'],
    ['fest', 'south', 'road', 'Camino Uno'],
    ['south', 'east', 'highway', 'Camino Dos'],
    ['east', 'pass', 'road', 'Camino Alto'],
    ['pass', 'north', 'road', 'Camino Alto'],
    ['north', 'ensayo.n', 'road', 'Camino Uno'],
    ['ensayo.e', 'fest', 'dirt', 'Atajo'],
  ],
  /** Off-road routes. The planner threads them through the terrain and keeps plants off them. */
  trails: {
    lomas: {
      pts: [
        [-420, 860],
        [60, 1080],
        [520, 620],
        [200, 160],
      ],
    },
  },
};
