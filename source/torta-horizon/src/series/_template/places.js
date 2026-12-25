// What stands where on Template Island. The same fields as in Costa Sombra, with as little in them as possible.
export default {
  /** The title picture: where the car stands, which way it points, and the camera around it (degrees and meters). */
  title: { at: [-190, 600], turn: 40, from: 10, sweep: 20, r: 12, h: 1.6, aim: 1.6 },
  landmarks: [
    {
      id: 'faro',
      name: 'Faro de Prueba',
      at: 'east',
      off: [120, 40],
      yaw: 90,
      props: [['lighthouse', 0, 0, 0, 1]],
      r: 70,
      reward: 1000,
      note: 'A lighthouse for testing lighthouses.',
    },
  ],
  festival: {
    name: 'Festival de Prueba',
    x: -160,
    z: 640,
    r: 50,
    /** Car park with the sign: [x, z, yaw]. */
    park: [-200, 590, 60],
    /** [type, x, z, yaw in degrees, scale] - types are listed in src/render/props.js. */
    props: [
      ['stage', -120, 760, 180, 1],
      ['tent', -210, 690, 0, 1],
      ['tent', -80, 640, 0, 1],
      ['stand', -170, 660, 160, 1],
      ['stand', -140, 655, 190, 1],
      ['papel', -165, 625, 60, 1],
    ],
    flags: { ring: [-150, 670, 90, 16], colors: ['#e7a13d', '#2f7d8c', '#f2efe6'] },
    balloons: [[-60, 800, 60]],
  },
  shore: [],
  signs: ['Panadería', 'Café', 'Llantas', 'Frutas'],
};
