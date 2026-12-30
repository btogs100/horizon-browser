// What stands where on Practice Island. The same fields as on the Noodle Line, with as little in them as possible.
export default {
  /** The title picture: where the car stands, which way it points, and the camera around it (degrees and meters). */
  title: { at: [-190, 600], turn: 40, from: 10, sweep: 20, r: 12, h: 1.6, aim: 1.6 },

  /** Things that look different on either side of the border. A region without a border has a single kit called `any`. */
  kit: {
    fr: {
      stand: 'crepestand',
      dish: 'crepe',
      flag: '#2a4fa3',
      table: 'table',
      church: 'church',
      bend: 'chevron',
      farm: 'mas',
      welcome: 'signfr',
    },
    it: {
      stand: 'pastashack',
      dish: 'pasta',
      flag: '#c8352b',
      table: 'tavolo',
      church: 'campanile',
      bend: 'chevronit',
      farm: 'casale',
      welcome: 'signit',
    },
  },
  landmarks: [
    {
      id: 'practicefork',
      name: 'The Practice Fork',
      at: 'east',
      off: [120, 40],
      yaw: 90,
      props: [['fork', 0, 0, 0, 1]],
      r: 70,
      reward: 1000,
      note: 'A landmark for testing landmarks.',
    },
  ],
  festival: {
    name: 'Practice Fair',
    x: -160,
    z: 640,
    r: 50,
    /** Car park with the sign: [x, z, yaw]. */
    park: [-200, 590, 60],
    /** Center and size of the area kept free of trees. */
    clear: [-160, 680, 170],
    /** [type, x, z, yaw in degrees, scale]. All types are listed in src/world/places.js. */
    props: [
      ['stage', -120, 760, 180, 1],
      ['crepestand', -210, 690, 0, 1],
      ['pastashack', -80, 640, 0, 1],
      ['table', -170, 660, 160, 1],
      ['tavolo', -140, 655, 190, 1],
    ],
    flags: { ring: [-150, 670, 90, 16], colors: ['#2a4fa3', '#f2cf3c', '#c8352b'] },
    balloons: [[-60, 800, 60]],
  },
  plazas: { practice: [['table', 0, 0, 0, 1]] },
  /** How many roadside stands the baker looks for in all, and what they are called on either side. */
  decor: { stands: 4 },
  standNames: { fr: ['The First Crepe', 'The Second Crepe'], it: ['The First Plate', 'The Second Plate'] },
  signs: ['Bakery', 'Coffee', 'Tires', 'Hats'],
};
