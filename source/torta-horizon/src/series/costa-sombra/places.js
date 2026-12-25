// What stands where in Costa Sombra: landmarks to discover, the festival ground, roadside furniture.
// Positions are meters; `at` names a road node and `off` moves away from it. Yaw is in degrees (0 faces south, 90 faces east).

/** The festival avenue runs from the car park to the big wheel. `s` is meters along it, `o` meters to its right. */
const AVENUE = { x: 604, z: 872, yaw: 60 };
const ave = (s, o) => {
  const a = (AVENUE.yaw * Math.PI) / 180;
  return [+(AVENUE.x + Math.sin(a) * s - Math.cos(a) * o).toFixed(1), +(AVENUE.z + Math.cos(a) * s + Math.sin(a) * o).toFixed(1)];
};
const every = (from, to, step, fn) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => fn(from + i * step, i)).flat();
const LEFT = AVENUE.yaw + 90,
  RIGHT = AVENUE.yaw - 90;
/** Stalls face the avenue. The right-hand row leaves a gap so that the stage can be seen. */
const stalls = every(40, 188, 12.5, (s, i) => {
  const L = [];
  L.push([i % 3 === 1 ? 'tent' : 'stand', ...ave(s, i % 3 === 1 ? -20.5 : -17), LEFT + 180, 1]);
  if (s < 112 || s > 152) L.push([i % 3 === 2 ? 'tent' : 'stand', ...ave(s, i % 3 === 2 ? 20.5 : 17), RIGHT + 180, 1]);
  L.push(['umbrella', ...ave(s + 5.6, i % 2 ? -15.4 : -19), 40 * i, 1]);
  if (s < 112 || s > 152) L.push(['umbrella', ...ave(s + 6.2, i % 2 ? 19 : 15.4), 70 * i, 1]);
  return L;
});

export default {
  /** The title picture: where the car stands, which way it points, and the camera around it (degrees and meters). */
  title: { at: ave(13, 1.2), turn: AVENUE.yaw - 146, from: AVENUE.yaw - 176, sweep: 24, r: 11.5, h: 1.35, aim: 1.75 },

  /** Hidden landmarks. Finding one pays `reward` credits and unlocks fast travel to it. */
  landmarks: [
    {
      id: 'faro',
      name: 'Faro Última Luz',
      at: 'cape',
      off: [-46, 16],
      yaw: 60,
      props: [['lighthouse', 0, 0, 0, 1]],
      r: 75,
      reward: 4000,
      note: 'The last lamp before the open sea. Its keeper is a very committed pelican.',
    },
    {
      id: 'gradas',
      name: 'Las Gradas Dormidas',
      at: 'ruins',
      off: [-62, -46],
      yaw: 38,
      props: [['temple', 0, 0, 0, 1]],
      r: 95,
      reward: 6000,
      note: 'Stairs that climb to nothing in particular. The jungle has been reading over their shoulder for centuries.',
    },
    {
      id: 'oidos',
      name: 'Los Oídos',
      at: 'ears',
      off: [58, -14],
      yaw: -40,
      props: [
        ['dish', 0, 0, 0, 1],
        ['dish', 34, 26, 20, 0.86],
        ['dish', -8, 52, -15, 0.72],
      ],
      r: 90,
      reward: 4500,
      note: 'Three great ears turned to the sky. So far: static, and once a cumbia.',
    },
    {
      id: 'colorada',
      name: 'Puerta Colorada',
      at: 'colorada',
      off: [0, 0],
      yaw: 'road',
      props: [['arch', 0, 0, 0, 1.05]],
      r: 60,
      reward: 3000,
      note: 'The road goes through because nobody could agree on which side.',
    },
    {
      id: 'brasero',
      name: 'Mirador del Brasero',
      at: 'rim',
      off: [22, -14],
      yaw: 210,
      props: [['kiosk', 0, 0, 0, 0.8]],
      r: 70,
      reward: 6000,
      note: 'A lookout on the lip of the volcano. Lunch keeps warm by itself.',
    },
    {
      id: 'ojo',
      name: 'Ojo Quieto',
      at: 'cenote',
      off: [30, 26],
      yaw: 200,
      props: [['hut', 0, 0, 0, 1]],
      r: 80,
      reward: 5000,
      note: 'A sinkhole full of still, green water. Whisper near it; everything echoes.',
    },
    {
      id: 'tajo',
      name: 'Tajo de Cobrezal',
      at: 'mine',
      off: [18, 20],
      yaw: 140,
      props: [['sign', 0, 0, 0, 1]],
      r: 60,
      reward: 3500,
      note: 'Copper came out. Dust stayed.',
    },
    {
      id: 'balcon',
      name: 'Balcón del Norte',
      at: 'ridge',
      off: [-12, -16],
      yaw: 20,
      props: [['kiosk', 0, 0, 0, 0.7]],
      r: 60,
      reward: 7000,
      note: 'The highest place you can park. On clear days you can see tomorrow.',
    },
    {
      id: 'arcomar',
      name: 'La Oreja del Mar',
      x: -2760,
      z: 2010,
      yaw: 70,
      sink: 3,
      props: [['arch', 0, 0, 0, 1.5]],
      r: 210,
      reward: 4000,
      note: 'A sea arch. The waves come here to be overheard.',
    },
    {
      id: 'naufragio',
      name: 'La Sin Prisa',
      x: -2120,
      z: 2520,
      yaw: 128,
      sink: 1.2,
      shore: 1,
      props: [['wreck', 0, 0, 0, 1]],
      r: 150,
      reward: 4500,
      note: 'A cargo ship that arrived early once and never recovered.',
    },
    {
      id: 'torta',
      name: 'La Torta Mayor',
      x: 372,
      z: 968,
      yaw: -35,
      props: [['bigtorta', 0, 0, 0, 1]],
      r: 55,
      reward: 2500,
      note: 'Thirteen meters of concrete, zero grams of avocado.',
    },
    {
      id: 'gaviota',
      name: 'Aeródromo Gaviota',
      at: 'aeroA',
      off: [-40, 30],
      yaw: 100,
      props: [
        ['tent', 0, 0, 0, 1.2],
        ['flag', 9, 4, 0, 1],
        ['sign', 16, -8, 30, 1],
      ],
      r: 80,
      reward: 3000,
      note: 'One runway, no timetable.',
    },
    {
      id: 'salar',
      name: 'Salar del Espejo',
      x: 3180,
      z: 2560,
      yaw: 0,
      props: [
        ['flag', 0, 0, 0, 1.2],
        ['flag', 4, 0, 0, 1.2],
        ['flag', -4, 0, 0, 1.2],
      ],
      r: 120,
      reward: 4000,
      note: 'White, flat, and mercilessly honest about your top speed.',
    },
    {
      id: 'catedral',
      name: 'Santa Candelina',
      town: 'candelina',
      spot: 'church',
      r: 60,
      reward: 2500,
      note: 'Two towers, one bell, and a disagreement about the time.',
    },
    {
      id: 'malecon',
      name: 'Plaza de Velamar',
      town: 'velamar',
      spot: 'plaza',
      r: 60,
      reward: 2500,
      note: 'Where the boats, the gossip and the coffee all come in.',
    },
    {
      id: 'pinar',
      name: 'Plaza de Nubarrón',
      town: 'nubarron',
      spot: 'plaza',
      r: 55,
      reward: 3000,
      note: 'Clouds pass through at street level. Please give way.',
    },
  ],

  /** Festival Mediodía: [prop, x, z, yaw, scale]. Props too close to a road are moved aside when the world loads. */
  festival: {
    name: 'Festival Mediodía',
    x: 640,
    z: 905,
    r: 62,
    park: [604, 872, 60],
    props: [
      ['stage', 660, 1040, 180, 1],
      ['wheelbase', 800, 985, 200, 1],
      ['gate', 420, 868, 'road', 1],
      ['gate', 900, 690, 'road', 1],
      ...stalls,
      ...every(32, 200, 14, (s) => [['papel', ...ave(s, 0), AVENUE.yaw, 1]]),
      ['kiosk', ...ave(86, -52), 0, 0.95],
      ['fountain', ...ave(200, 0), 0, 1.25],
      // a second row of bigger tents behind the stalls, and two by the stage
      ...every(48, 176, 32, (s) => [['tent', ...ave(s, -36), 0, 1.25]]),
      ['tent', ...ave(62, 38), 0, 1.25],
      ['tent', ...ave(94, 40), 0, 1.25],
      ['tent', 620, 1046, 0, 1.2],
      ['tent', 702, 1044, 0, 1.2],
      ...every(-22, 22, 11, (s) => [
        ['bale', ...ave(s, -23.5), RIGHT, 1],
        ['bale', ...ave(s, 23.5), RIGHT, 1],
      ]),
      ['barrier', 646, 1016, 0, 1],
      ['barrier', 649, 1016, 0, 1],
      ['barrier', 652, 1016, 0, 1],
      ['barrier', 668, 1016, 0, 1],
      ['barrier', 671, 1016, 0, 1],
      ['barrier', 674, 1016, 0, 1],
      ['sign', 330, 880, 90, 1],
      ['sign', 985, 655, 240, 1],
    ],
    flags: {
      ring: [690, 930, 158, 34],
      at: [
        ...every(-24, 24, 12, (s) => [ave(s, -21), ave(s, 21)]),
        // both sides of the way to the stage
        ...every(30, 92, 15, (o) => [ave(116, o), ave(149, o)]),
      ],
      colors: ['#d8412f', '#f2b134', '#1b7f79', '#f05d8a', '#8fb339'],
    },
    /** A long carpet of dyed sawdust down the middle of the avenue: [x, z, yaw, width, length]. */
    carpet: [...ave(82, 0), AVENUE.yaw, 15, 78],
    /** The car meet by the entrance: [x, z, yaw, car id, team livery or -1]. */
    cars: ['chamuco', 'cabriola', 'taleggio', 'mezquite', 'serenata', 'telerita', 'pecorino'].flatMap((id, i) => [
      [...ave(-19 + i * 6.4, -14.5), RIGHT - 32, id, i % 3 === 2 ? i : -1],
      [
        ...ave(-19 + i * 6.4, 14.5),
        LEFT + 32,
        ['fusilli', 'alacran', 'bolillo', 'kiri', 'zafarrancho', 'llamarada', 'cenzontle'][i],
        i % 3 === 0 ? i + 3 : -1,
      ],
    ]),
    /** Loops that visitors stroll around. */
    walks: [
      [ave(30, -12.6), ave(196, -12.6), ave(196, -28), ave(30, -28)],
      [ave(30, 12.6), ave(110, 12.6), ave(110, 28), ave(30, 28)],
      [ave(154, 12.6), ave(196, 12.6), ave(196, 28), ave(154, 28)],
      [ave(120, 24), ave(145, 24), ave(145, 84), ave(120, 84)],
      [ave(-24, -19), ave(24, -19), ave(24, -27), ave(-24, -27)],
      [ave(-24, 19), ave(24, 19), ave(24, 27), ave(-24, 27)],
    ],
    balloons: [
      [560, 1120, 62],
      [760, 1110, 88],
      [900, 960, 74],
      [420, 1010, 105],
      [660, 640, 96],
      [250, 760, 120],
      [1080, 820, 138],
    ],
  },

  /** Beach and harbor dressing. Dropped along the shore near these points. */
  shore: [
    { x: -2010, z: 700, r: 230, props: ['boat', 'boat', 'boat', 'umbrella', 'hut'], n: 26 },
    { x: -1560, z: 2700, r: 330, props: ['umbrella', 'umbrella', 'umbrella', 'hut', 'boat'], n: 60 },
    { x: -2020, z: 1050, r: 180, props: ['boat', 'boat', 'umbrella'], n: 14 },
    { x: -300, z: 3010, r: 260, props: ['hut', 'umbrella', 'boat'], n: 14 },
    { x: 900, z: 3190, r: 240, props: ['boat', 'hut'], n: 9 },
  ],
  /** Words painted on shop signs. */
  signs: [
    'Panadería',
    'Tortería',
    'Café Olla',
    'Taller Paco',
    'Llantas',
    'Frutas',
    'Abarrotes',
    'Farmacia',
    'Hotel Sol',
    'Mariscos',
    'Discos',
    'Barbería',
    'Flores',
    'Hielo',
    'Mezcal',
    'Tacos',
  ],
};
