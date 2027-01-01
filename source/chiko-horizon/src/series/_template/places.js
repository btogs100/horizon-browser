// What stands where on Practice Island. The same fields as on the Big Lap, with as little in them as possible.
export default {
  /** The title picture: where the car stands, which way it points, and the camera around it (degrees and meters). */
  title: { at: [-190, 600], turn: 40, from: 10, sweep: 20, r: 12, h: 1.6, aim: 1.6 },

  /** Things that look different from one part of the region to the next. `any` is for parts without a kit of their own. */
  kit: {
    any: {
      stand: 'chikostand',
      dish: 'roll',
      flag: '#e78fa8',
      table: 'eating',
      bend: 'chevron',
      farm: 'homestead',
      church: 'church',
    },
    east: {
      stand: 'chikostand',
      dish: 'roll',
      flag: '#1f93a6',
      table: 'eating',
      bend: 'chevron',
      farm: 'homestead',
      church: 'hall',
    },
  },
  landmarks: [
    {
      id: 'practiceapple',
      name: 'The Practice Apple',
      at: 'east',
      off: [120, 40],
      yaw: 90,
      props: [['bigapple', 0, 0, 0, 1]],
      r: 70,
      reward: 1000,
      note: 'A landmark for testing landmarks.',
    },
  ],
  /**
   * The festival. A town of the kind `fair` turns into a fairground (see src/world/fair.js). Without one, like here, the festival is only
   * the place where the menu opens: `park` is the parking space with the sign, `clear` the area kept free of plants, `cars` the cars on show.
   */
  festival: {
    name: 'Practice Fair',
    x: -160,
    z: 640,
    r: 50,
    park: [-200, 590, 60],
    clear: [-160, 680, 170],
    cars: [],
  },
  plazas: { practice: [['eating', 0, 0, 0, 1]] },
  /** How many of each the baker looks for. */
  decor: { stands: 4, boards: 15 },
  standNames: ['The First Roll', 'The Second Roll', 'The Third Roll', 'The Last Roll'],
  signs: ['Bakery', 'Coffee', 'Tires', 'Hats'],
};
