// What stands where in Timber County: landmarks to discover, the county fair, road gates, the railroad, the gondola and forgotten cars.
// Positions are meters; `at` names a road node and `off` moves away from it. Yaw is in degrees (0 faces south, 90 faces east).

/** The fair's main street runs from the parking lot to the big wheel. `s` is meters along it, `o` meters to its right. */
const STREET = { x: 1996, z: 1040, yaw: 90 };
const st = (s, o) => {
  const a = (STREET.yaw * Math.PI) / 180;
  return [+(STREET.x + Math.sin(a) * s - Math.cos(a) * o).toFixed(1), +(STREET.z + Math.cos(a) * s + Math.sin(a) * o).toFixed(1)];
};
const every = (from, to, step, fn) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => fn(from + i * step, i)).flat();
const LEFT = STREET.yaw + 90,
  RIGHT = STREET.yaw - 90;
/** Ovens and tents face the street. The right-hand row leaves a gap so that the stage can be seen. */
const stalls = every(40, 188, 12.5, (s, i) => {
  const L = [];
  L.push([i % 3 === 1 ? 'tent' : 'stand', ...st(s, i % 3 === 1 ? -20.5 : -17), LEFT + 180, 1]);
  if (s < 112 || s > 152) L.push([i % 3 === 2 ? 'tent' : 'stand', ...st(s, i % 3 === 2 ? 20.5 : 17), RIGHT + 180, 1]);
  L.push([i % 2 ? 'pumpkins' : 'table', ...st(s + 6.2, i % 2 ? -15.8 : -21), 40 * i, 1]);
  if (s < 112 || s > 152) L.push([i % 2 ? 'table' : 'pumpkins', ...st(s + 6.2, i % 2 ? 21 : 15.8), 70 * i, 1]);
  return L;
});

export default {
  /** The title picture: where the car stands, which way it points, and the camera around it (degrees and meters). */
  title: { at: st(13, 1.2), turn: STREET.yaw - 146, from: STREET.yaw - 176, sweep: 24, r: 11.5, h: 1.35, aim: 1.75 },

  /** Hidden landmarks. Finding one pays `reward` credits and unlocks fast travel to it. */
  landmarks: [
    {
      id: 'cutter',
      name: 'The Cutter',
      x: st(236, 0)[0],
      z: st(236, 0)[1],
      r: 70,
      reward: 2000,
      note: 'The biggest wheel at the fair. It has never cut anything, but the crust jokes write themselves.',
    },
    {
      id: 'shakers',
      name: 'The Salt and the Pepper',
      at: 'silos',
      off: [38, 20],
      yaw: -90,
      props: [['silos', 0, 0, 0, 1]],
      r: 90,
      reward: 2500,
      note: 'Two grain silos and one very long-running joke.',
    },
    {
      id: 'gus',
      name: 'Gus',
      at: 'gus',
      off: [34, -20],
      yaw: 235,
      props: [
        ['gus', 0, 0, 0, 1],
        ['table', -9, 9, 30, 1],
      ],
      r: 80,
      reward: 3000,
      note: 'Fourteen meters of concrete dinosaur, built to sell postcards. Gus is on every one of them.',
    },
    {
      id: 'duster',
      name: 'Duster Strip',
      at: 'stripA',
      off: [-26, 34],
      yaw: 60,
      props: [
        ['duster', 0, 0, 20, 1],
        ['tent', 15, -2, 0, 1],
        ['flag', 9, 9, 0, 1.1],
      ],
      r: 80,
      reward: 2500,
      note: 'One runway, one biplane, one pilot. The control tower is a lawn chair.',
    },
    {
      id: 'fanclub',
      name: 'The Fan Club',
      at: 'fan',
      off: [-60, 90],
      yaw: 0,
      shift: 0,
      props: [
        ['turbine', 0, 0, 0, 1],
        ['turbine', -150, 60, 0, 1],
        ['turbine', -300, 20, 0, 1],
        ['turbine', -90, 210, 0, 1],
        ['turbine', -260, 220, 0, 1],
        ['turbine', 190, 270, 0, 1],
        ['turbine', 60, 330, 0, 1],
        ['turbine', -440, 160, 0, 1],
        ['turbine', 330, 420, 0, 1],
      ],
      r: 150,
      reward: 3000,
      note: 'Nine wind turbines, always turning, always supportive.',
    },
    {
      id: 'heron',
      name: 'Heron Reservoir',
      at: 'heron',
      off: [70, -190],
      yaw: 200,
      props: [
        ['heron', 0, 0, 0, 1],
        ['table', 6, 3, 20, 1],
        ['table', -6, 4, -30, 1],
      ],
      r: 130,
      reward: 3000,
      note: 'The metal heron is taller than the real ones and just as patient.',
    },
    {
      id: 'bagel',
      name: 'The Bagel',
      /** Astride a road: [from, to, meters from the first end]. */
      along: ['bagel', 'painted.s', 78],
      sink: 3.3,
      props: [['arch', 0, 0, 0, 1]],
      r: 60,
      reward: 3000,
      note: 'A ring of red rock with a road through the middle. Nobody has found the cream cheese.',
    },
    {
      id: 'table',
      name: 'Table for One',
      at: 'table',
      off: [-26, 24],
      yaw: 20,
      props: [['bigtable', 0, 0, 0, 1]],
      r: 80,
      reward: 3500,
      note: 'A single flat-topped rock, set for a very large guest who is running late.',
    },
    {
      id: 'kettle',
      name: 'Kettle Springs',
      at: 'kettleJ',
      off: [-96, -70],
      yaw: 60,
      props: [
        ['kettle', 0, 0, 0, 1],
        ['table', 10, 5, 0, 1],
      ],
      r: 100,
      reward: 3500,
      note: 'Hot water straight out of the ground. The town voted for the giant kettle, four to three.',
    },
    {
      id: 'nightcap',
      name: 'The Nightcap',
      at: 'stars',
      off: [21, -34],
      yaw: 215,
      props: [['nightcap', 0, 0, 0, 1]],
      r: 80,
      reward: 4500,
      note: 'An observatory with excellent skies and even better cocoa. Closed on cloudy nights, which is most of them.',
    },
    {
      id: 'nickel',
      name: 'The Found Nickel',
      town: 'nickel',
      spot: 'plaza',
      r: 60,
      reward: 3500,
      note: 'The town is still called Lost Nickel. They found it in 1961 and put it up in the square.',
    },
    {
      id: 'penny',
      name: 'Penny Candle Mine',
      at: 'mine',
      off: [-20, 35],
      yaw: 60,
      props: [
        ['headframe', 0, 0, 0, 1],
        ['sign', -14, 12, 0, 1],
      ],
      r: 90,
      reward: 4000,
      note: 'Silver came out by candlelight. The echo stayed, and it has opinions.',
    },
    {
      id: 'boots',
      name: 'Hollow Boots',
      at: 'boots',
      off: [-46, 6],
      yaw: 90,
      props: [
        ['ghosthut', 0, 0, 0, 1],
        ['ghosthut', 4, 16, 14, 1],
        ['ghosthut', -14, 8, -20, 0.95],
        ['ghosthut', -10, 26, 8, 1.05],
        ['headframe', -30, -6, 20, 0.8],
      ],
      r: 90,
      reward: 5000,
      note: 'Everyone left in 1893, in such a hurry that the boots are still by the doors.',
    },
    {
      id: 'thin',
      name: 'Thin Air Pass',
      at: 'thin',
      off: [16, -12],
      yaw: 200,
      props: [
        ['table', 0, 0, 0, 1],
        ['flag', 5, 3, 0, 1],
        ['flag', -5, 3, 0, 1],
        ['marker', 9, 0, 0, 1],
      ],
      r: 60,
      reward: 5000,
      note: 'Bring a jacket and half your usual breath. On clear days you can see Bunting, and Bunting can see you.',
    },
    {
      id: 'coldplate',
      name: 'Cold Plate Lake',
      x: -1690,
      z: -1000,
      yaw: 20,
      props: [
        ['icehut', 0, 0, 0, 1],
        ['icehut', 14, 9, 60, 1],
        ['icehut', -12, 16, -30, 1],
        ['icehut', 6, 28, 140, 1],
        ['table', -4, 6, 10, 1],
      ],
      r: 140,
      reward: 4000,
      note: 'Frozen solid from October to May. The fishing is terrible and nobody comes for the fish.',
    },
    {
      id: 'moose',
      name: 'Two Moose Lake',
      at: 'moose',
      off: [-34, -34],
      yaw: 140,
      props: [
        ['moose', 0, 0, 0, 1],
        ['table', 9, 6, 0, 1],
      ],
      r: 100,
      reward: 3500,
      note: 'Named after the first count. The second count was much higher.',
    },
    {
      id: 'lodge',
      name: 'Upper Crust Lodge',
      x: -2586,
      z: -3126,
      yaw: 8,
      props: [
        ['lodge', 0, 0, 0, 1],
        ['fountain', 2, 20, 0, 1],
        ['snowcat', -24, 10, 50, 1],
      ],
      r: 90,
      reward: 5000,
      note: 'Hot chocolate costs more than a tire here. The view is included.',
    },
    {
      id: 'slice',
      name: 'The Last Slice',
      at: 'tip',
      off: [16, 14],
      yaw: 215,
      props: [['lastslice', 0, 0, 0, 1]],
      r: 70,
      reward: 10000,
      note: 'A stone oven at fourteen thousand feet, with Nona Tillery behind it. Ring the bell when you arrive.',
    },
    {
      id: 'mare',
      name: 'The Painted Mare',
      town: 'painted',
      spot: 'plaza',
      r: 55,
      reward: 2500,
      note: 'The neon horse has galloped on this corner since 1957 without getting anywhere.',
    },
    {
      id: 'halfmile',
      name: 'Halfmile Square',
      town: 'halfmile',
      spot: 'plaza',
      r: 60,
      reward: 2500,
      note: 'The plaque says elevation: one mile. The surveyor had very short legs, so the name stuck instead.',
    },
    {
      id: 'green',
      name: 'Bunting Green',
      town: 'bunting',
      spot: 'plaza',
      r: 55,
      reward: 2000,
      note: 'Brass band on Sundays, potluck on Mondays, leftovers until Thursday.',
    },
    {
      id: 'firepit',
      name: 'Snowbell Firepit',
      town: 'snowbell',
      spot: 'plaza',
      r: 55,
      reward: 3000,
      note: 'Everyone in town has a favorite bench and will tell you which one it is, usually while you sit on it.',
    },
    {
      id: 'aspens',
      name: 'Tremble',
      town: 'tremble',
      spot: 'plaza',
      r: 60,
      reward: 3000,
      note: 'Forty people and one grove of aspens, all joined at the roots. The trees, probably.',
    },
  ],

  /** The Timber County Fair: [prop, x, z, yaw, scale]. Props too close to a road are moved aside when the world loads. */
  festival: {
    name: 'Timber County Fair',
    x: 2030,
    z: 1070,
    r: 62,
    park: [STREET.x, STREET.z, 270],
    /** Center and size of the area kept free of trees. */
    clear: [2110, 1060, 210],
    props: [
      ['stage', ...st(132, 100), 0, 1],
      ['wheelbase', ...st(236, 0), STREET.yaw + 160, 1],
      ['gate', 1908, 822, 'road', 1],
      ['gate', 1968, 1272, 'road', 1],
      ['gate', 2043, 619, 'road', 1],
      ...stalls,
      ...every(32, 200, 14, (s) => [['bulbs', ...st(s, 0), STREET.yaw, 1]]),
      ['kiosk', ...st(150, -58), 0, 1],
      ['fountain', ...st(200, 0), 0, 1.15],
      ['barn', ...st(74, -60), 0, 1],
      ['watertower', ...st(206, -58), 0, 1],
      ['bale', ...st(60, -50), 10, 1],
      ['bale', ...st(62.4, -50), -6, 1],
      ['bale', ...st(88, -50), 24, 1],
      // a second row of bigger tents behind the ovens, and two by the stage
      ['tent', ...st(112, -37), 0, 1.25],
      ['tent', ...st(176, -37), 0, 1.25],
      ['tent', ...st(46, 38), 0, 1.25],
      ['tent', ...st(78, 40), 0, 1.25],
      ['tent', ...st(176, 38), 0, 1.25],
      ['tent', ...st(90, 104), 0, 1.2],
      ['tent', ...st(176, 104), 0, 1.2],
      ...every(-14, 22, 9, (s) => [
        ['bale', ...st(s, -24), RIGHT, 1],
        ['bale', ...st(s, 24), RIGHT, 1],
      ]),
      ...[-14, -11, -8, 8, 11, 14].map((d) => ['barrier', ...st(132 + d, 76), 0, 1]),
      ['sign', 1872, 860, 200, 1],
      ['sign', 1950, 1330, 20, 1],
    ],
    flags: {
      ring: [2110, 1062, 172, 34],
      at: [
        ...every(-14, 24, 12, (s) => [st(s, -21), st(s, 21)]),
        // both sides of the way to the stage
        ...every(30, 92, 15, (o) => [st(116, o), st(149, o)]),
      ],
      colors: ['#b8402c', '#e3a53a', '#2f5a4f', '#f1e6cc', '#5f87a0'],
    },
    /** The longest pizza in the county, laid out down the middle of the street: [x, z, yaw, width, length]. */
    carpet: [...st(82, 0), STREET.yaw, 11, 78],
    /** The car meet by the entrance: [x, z, yaw, car id, team livery or -1]. */
    cars: ['wicker', 'thunderhead', 'magpie', 'homestead', 'sundown', 'krispig'].flatMap((id, i) => [
      [...st(-10 + i * 6.8, -14.5), RIGHT - 32, id, i % 3 === 2 ? i : -1],
      [
        ...st(-10 + i * 6.8, 14.5),
        LEFT + 32,
        ['tumbleweed', 'marmot', 'sprout', 'rattler', 'biscotto', 'prospector'][i],
        i % 3 === 0 ? i + 3 : -1,
      ],
    ]),
    /** Loops that visitors stroll around. */
    walks: [
      [st(30, -12.6), st(196, -12.6), st(196, -29), st(30, -29)],
      [st(30, 12.6), st(110, 12.6), st(110, 29), st(30, 29)],
      [st(154, 12.6), st(196, 12.6), st(196, 29), st(154, 29)],
      [st(120, 24), st(145, 24), st(145, 74), st(120, 74)],
      [st(-14, -19), st(24, -19), st(24, -27), st(-14, -27)],
      [st(-14, 19), st(24, 19), st(24, 27), st(-14, 27)],
      [st(60, -46), st(160, -46), st(160, -50), st(60, -50)],
    ],
    balloons: [
      [2060, 1240, 62],
      [2230, 1160, 88],
      [2290, 960, 74],
      [1840, 1120, 105],
      [2100, 860, 96],
      [1740, 900, 120],
      [2420, 1080, 138],
      [2160, 1330, 150],
    ],
  },

  /** What stands in the squares: [prop, meters along the main street, meters across it, yaw, scale]. */
  plazas: {
    bunting: [
      ['kiosk', 0, 0, 0, 1],
      ['table', 11, 6, 0, 1],
      ['table', -11, 6, 0, 1],
      ['pumpkins', 9, -8, 0, 1],
      ['bale', -9, -8, 20, 1],
      ['flag', 13, 0, 0, 1],
      ['flag', -13, 0, 0, 1],
    ],
    halfmile: [
      ['fountain', 0, 0, 0, 1.2],
      ['kiosk', 19, 0, 0, 0.95],
      ['table', -14, 8, 0, 1],
      ['table', -14, -8, 0, 1],
      ['table', -20, 0, 90, 1],
    ],
    painted: [
      ['mare', 0, -4, 0, 1],
      ['table', 10, 6, 20, 1],
      ['table', -10, 6, -20, 1],
    ],
    nickel: [
      ['nickel', 0, 0, 0, 1],
      ['table', 9, 7, 0, 1],
      ['fence', -10, 8, 0, 1],
      ['fence', -10, -8, 0, 1],
    ],
    snowbell: [
      ['fountain', 0, 0, 0, 1.25],
      ['kiosk', 15, 0, 0, 0.85],
      ['snowcat', -14, 7, 60, 1],
      ['flag', -9, -9, 0, 1],
      ['flag', 9, -9, 0, 1],
    ],
    tremble: [
      ['kiosk', 0, 0, 0, 0.8],
      ['pumpkins', 7, 5, 0, 1],
      ['table', -8, 4, 0, 1],
    ],
  },

  /**
   * Roads that stay shut until a town's champion has been beaten. `road` names the two ends of the link, `s` how far from the
   * first of them the barrier stands (negative: from the second), `by` the champion who lifts it.
   */
  gates: [
    { id: 'longtable', by: 'walt', road: ['halfmile.e', 'forkE'], s: 330, name: 'Longtable Highway' },
    { id: 'butter', by: 'walt', road: ['footN', 'plainsN'], s: -260, name: 'Butter Creek Road' },
    { id: 'silolane', by: 'walt', road: ['northE', 'tremble.e'], s: 180, name: 'Silo Lane' },
    { id: 'paintbrushN', by: 'imani', road: ['mouth', 'painted.n'], s: 210, name: 'Paintbrush Highway' },
    { id: 'paintbrushS', by: 'imani', road: ['dunesN', 'painted.e'], s: 330, name: 'Paintbrush Highway' },
    { id: 'sandwich', by: 'imani', road: ['dunesE', 'dunesS'], s: 200, name: 'Sandwich Road' },
    { id: 'kettle', by: 'roz', road: ['kettleJ', 'nickel.s'], s: 260, name: 'Kettle Road' },
    { id: 'breadbox', by: 'roz', road: ['bread', 'nickel.e'], s: 160, name: 'Breadbox Canyon Road' },
    { id: 'goldleaf', by: 'otto', road: ['tremble.w', 'ridgeN'], s: 340, name: 'Goldleaf Parkway' },
    { id: 'mooseroad', by: 'otto', road: ['moose', 'plate'], s: 240, name: 'Moose Road' },
    { id: 'thinair', by: 'otto', road: ['elbow', 'thin'], s: 200, name: 'Thin Air Pass' },
    { id: 'sliceroad', by: 'kit', road: ['lodge', 'sliceN'], s: 190, name: 'Slice Road' },
  ],

  /** The Nickel and Dime Railroad: nodes along the line, and the stations where the train waits. */
  rail: {
    name: 'Nickel and Dime Railroad',
    line: ['depotS', 'depotB', 'depotH', 'depotP'],
    stops: [
      { at: 'depotB', name: 'Bunting depot', side: 1 },
      { at: 'depotH', name: 'Halfmile yard', side: -1 },
      { at: 'depotP', name: 'Painted Mare depot', side: 1 },
    ],
    speed: 17,
    train: ['loco', 'tender', 'coach', 'coach', 'hopper', 'hopper', 'caboose'],
  },

  /** The gondola from Snowbell up to the lodge. */
  lift: { name: 'Golden Gondola', from: [-1774, -2088], to: [-2534, -3108], speed: 6.5, gap: 95, golden: 0 },

  /**
   * Forgotten cars. Each waits under a tarp in a barn or a shed somewhere around `near`; the map shows a circle once a rumor is out.
   * `after` counts events won in that chapter's part of the county.
   */
  finds: [
    {
      id: 'bunting',
      car: 'moonshine',
      house: 'barn',
      near: [3080, 1500],
      r: 420,
      chapter: 1,
      rumor: 'Old Mrs. Pell says her late husband hid something fast in a barn between Bunting and Gus.',
      story:
        'Under the tarp: a 1940 coupe with a trunk big enough for two hundred gallons. Mrs. Pell says to take it before the sheriff asks.',
    },
    {
      id: 'duster',
      car: 'silverdollar',
      house: 'barn',
      near: [2050, -2260],
      r: 420,
      chapter: 2,
      rumor: 'A crop duster pilot built a race car out of a wing tank. It has to be in a barn near Duster Strip.',
      story: 'It is real, and it is shiny. The pilot left a note on the seat: "It does not like corners. Neither did I."',
    },
    {
      id: 'heron',
      car: 'magpie',
      house: 'barn',
      near: [800, -2520],
      r: 420,
      chapter: 2,
      rumor: 'Somebody saw a wire wheel through a crack in a barn wall, west of Heron Reservoir.',
      story: "A prewar roadster with a bird's nest on the back seat. The bird has moved out. The nest comes with the car.",
    },
    {
      id: 'mare',
      car: 'sidewinder',
      house: 'shed',
      near: [-320, 2620],
      r: 420,
      chapter: 3,
      rumor: 'An oval racer went missing the night it won its last race. Look among the red rocks south of the Nightcap.',
      story: 'The number is still on the door and the helmet is still on the seat. It has been turning left in its dreams.',
    },
    {
      id: 'mine',
      car: 'cinder',
      house: 'shed',
      near: [-2986, 1340],
      r: 420,
      room: 30,
      chapter: 4,
      rumor: 'They say the hill climb car from 1994 never left the mountain. Try the sheds above the Penny Candle Mine.',
      story: 'The wing barely fits through the door. Taped to the wheel: "Too loud for Lost Nickel. Sorry. O.L."',
    },
    {
      id: 'snowbell',
      car: 'plow',
      house: 'barn',
      near: [-1460, -2620],
      r: 420,
      chapter: 5,
      rumor: 'The county retired its best snowplow. Snowbell hid it, so that nobody could sell it.',
      story: 'The key is in the ignition and the salt is still dry. Somebody has been starting it every Sunday.',
    },
  ],

  /** Scenery without a purpose of its own: how many farms and billboards the baking tool should place. */
  decor: { farms: 15, billboards: 9 },
  /** Names of the roadside pizza stands, in the order they are placed. */
  standNames: [
    'The Crusty Corner',
    'Slice of Life',
    'Saucy Bend',
    'Last Crumb',
    'Pie in the Sky',
    'The Hot Box',
    'Uncle Mozz',
    'Extra Napkins',
    'The Cold Slice',
    'Basil Stop',
    'Deep Dish Dave',
    'The Folded Slice',
    'Dough Before Dawn',
    'The Stone Hearth',
  ],
  /** Words painted on shop signs. */
  signs: [
    'Pizza',
    'Diner',
    'Bakery',
    'Hardware',
    'Feed & seed',
    'Barber',
    'Motel',
    'Garage',
    'Quilts',
    'Skis',
    'Books',
    'Soda',
    'Boots',
    'Post office',
    'Fly shop',
    'Pie',
  ],
};
