// What stands where on Practice Island. The same fields as in Timber County, with as little in them as possible.
export default {
  /** The title picture: where the car stands, which way it points, and the camera around it (degrees and meters). */
  title: { at: [-190, 600], turn: 40, from: 10, sweep: 20, r: 12, h: 1.6, aim: 1.6 },
  landmarks: [
    {
      id: 'teapot',
      name: 'The Practice Kettle',
      at: 'east',
      off: [120, 40],
      yaw: 90,
      props: [['kettle', 0, 0, 0, 1]],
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
      ['tent', -210, 690, 0, 1],
      ['tent', -80, 640, 0, 1],
      ['stand', -170, 660, 160, 1],
      ['stand', -140, 655, 190, 1],
      ['bulbs', -165, 625, 60, 1],
    ],
    flags: { ring: [-150, 670, 90, 16], colors: ['#b8402c', '#e3a53a', '#2f5a4f'] },
    balloons: [[-60, 800, 60]],
  },
  plazas: { practice: [['kiosk', 0, 0, 0, 0.8]] },
  /** One barrier, lifted by the only champion. No course of an earlier chapter may run through it. */
  gates: [{ id: 'cut', by: 'walt', road: ['practice.e', 'fair'], s: 90, name: 'Short Cut' }],
  standNames: ['The First One', 'The Second One', 'One More Bite'],
  signs: ['Bakery', 'Coffee', 'Tires', 'Hats'],
};
