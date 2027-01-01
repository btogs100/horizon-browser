// What the game has to know about the things on the festival ground besides their looks.
// Collision: r = pole radius, circles = [x, z, radius], boxes = [x, z, half width, half depth], h = height,
//   knock = kg (can be sent flying; hx and hz are its half sizes).
// far = draw distance, sink = how deep it stands in the ground, glow = light on the ground at night [dx, dz, radius, r, g, b, strength],
// vents = steam [dx, dy, dz, puffs a second, size].
export const WARM = [1, 0.74, 0.42],
  GOLD = [1, 0.8, 0.46],
  PINK = [1, 0.46, 0.6],
  COOL = [0.5, 0.78, 1];
export const lamp = (r, c = WARM, k = 0.7, x = 0, z = 0) => [x, z, r, ...c, k];
const truck = (vents) => ({ boxes: [[0.4, 0, 3.8, 1.2]], h: 3.2, far: 900, glow: [lamp(11, GOLD, 0.8, -0.4, 2.6)], vents });
const stall = (c = WARM, vents) => ({ boxes: [[0, 0, 2.0, 1.6]], h: 2.8, far: 700, glow: [lamp(8, c, 0.6, 0, 1.6)], vents });
const INFO = {
  // ---- rides
  wheelbase: { boxes: [[0, 0, 10, 6]], h: 25, far: 4200, glow: [lamp(28, GOLD, 0.85, 0, 6)] },
  wheelring: { far: 4200 },
  cab: { far: 1500 },
  droptower: { r: 6.4, h: 46, far: 4600, glow: [lamp(22, GOLD, 0.8)] },
  dropcar: { far: 2600 },
  swingpole: { r: 8.5, h: 13, far: 2600, glow: [lamp(24, GOLD, 0.85)] },
  swingtop: { far: 2600 },
  swingseat: { far: 1200 },
  boatframe: { boxes: [[0, 0, 6.5, 4.5]], h: 11, far: 2200, glow: [lamp(18, COOL, 0.8, 0, 3)] },
  boat: { far: 2200 },
  cupbase: { r: 8.6, h: 2, far: 1400, glow: [lamp(20, [1, 0.6, 0.28], 1)], vents: [[0, 3.4, 0, 1.6, 0.9]] },
  cup: { far: 1100 },
  bumperhall: { boxes: [[0, 0, 14.4, 9.4]], h: 8, far: 1800, glow: [lamp(24, [1, 0.94, 0.8], 0.9)] },
  bumper: { far: 700 },
  carobase: { r: 7.6, h: 9, far: 2000, glow: [lamp(20, PINK, 0.9)] },
  beast1: { far: 900 },
  beast2: { far: 900 },
  beast3: { far: 900 },
  station: {
    boxes: [
      [2.6, 0, 1.5, 7],
      [-2.6, 0, 1.5, 7],
    ],
    h: 7,
    far: 1800,
    glow: [lamp(17, WARM, 0.8)],
  },
  slide: { boxes: [[0, -1.5, 3.4, 12.6]], h: 13, far: 2600, glow: [lamp(18, PINK, 0.7, 0, 8)] },
  sackrider: { far: 700 },
  // ---- games
  game: { boxes: [[0, 0, 2.3, 1.6]], h: 3.6, far: 760, glow: [lamp(9, GOLD, 0.75, 0, 2.4)] },
  duckpond: { r: 2.7, h: 3.6, far: 760, glow: [lamp(9, COOL, 0.75)] },
  striker: { boxes: [[0, 0, 1.3, 1.3]], h: 9, far: 1000, glow: [lamp(7, PINK, 0.7, 0, 1.6)] },
  prizes: { boxes: [[0, 0, 4.6, 2.5]], h: 4.6, far: 1000, glow: [lamp(13, GOLD, 0.8, 0, 3)] },
  // ---- food
  stall: { boxes: [[0, 0, 2.0, 1.7]], h: 3, far: 700, glow: [lamp(8, WARM, 0.6, 0, 1.6)] },
  truckcoffee: truck([[-0.6, 4.4, 0, 1.2, 0.6]]),
  truckice: truck(),
  grill: { boxes: [[0, 0.4, 1.6, 1.5]], h: 2.6, far: 620, glow: [lamp(7, WARM, 0.6)], vents: [[0, 1.2, 0.5, 2.2, 0.7]] },
  bar: { boxes: [[0, -0.3, 4.6, 2.2]], h: 3.4, far: 900, glow: [lamp(12, WARM, 0.8, 0, 2.4)] },
  eating: { boxes: [[0, 0, 0.95, 0.95]], h: 1, far: 520 },
  longtable: { boxes: [[0, 0, 1.0, 2.9]], h: 1, far: 520 },
  bins: { far: 340, knock: 34, hx: 0.75, hz: 0.38, h: 1.05 },
  // ---- masts, strings, fences, signs
  festoon: {
    circles: [
      [8.5, 0, 0.13],
      [-8.5, 0, 0.13],
    ],
    h: 6.4,
    far: 900,
    glow: [lamp(13, GOLD, 0.6)],
  },
  lampline: { far: 700, glow: [lamp(9, GOLD, 0.5)] },
  bunting: {
    circles: [
      [8.5, 0, 0.1],
      [-8.5, 0, 0.1],
    ],
    h: 6,
    far: 700,
  },
  flag: { r: 0.06, h: 6, far: 620 },
  feather: { r: 0.12, h: 4, far: 460 },
  lightmast: { boxes: [[0, 0, 0.9, 1.3]], h: 9, far: 1400, glow: [lamp(24, [0.92, 0.96, 1], 0.7, 0, 7)] },
  speakers: { boxes: [[0, 0, 1.9, 1.9]], h: 10, far: 1500 },
  screen: { boxes: [[0, -0.4, 1.6, 1.4]], h: 8, far: 1800, glow: [lamp(14, COOL, 0.6, 0, 6)] },
  mixer: { boxes: [[0, 0, 3.5, 2.7]], h: 4.4, far: 900 },
  barrier: { boxes: [[0, 0, 1.25, 0.24]], h: 1.0, far: 420 },
  tempfence: { boxes: [[0, 0, 1.75, 0.16]], h: 2, far: 640 },
  loo: { boxes: [[0, 0, 0.58, 0.58]], h: 2.2, far: 520 },
  ticketbooth: { r: 1.45, h: 3, far: 700, glow: [lamp(8, GOLD, 0.8, 0, 1.6)] },
  waysign: { r: 0.14, h: 4.4, far: 420 },
  // ---- camp and car park
  tent: { r: 1.4, h: 1.3, far: 620 },
  belltent: { r: 2.5, h: 3, far: 760, glow: [lamp(6, WARM, 0.5)] },
  caravan: { boxes: [[0, 0, 2.7, 1.1]], h: 2.6, far: 820, glow: [lamp(6, WARM, 0.5, 0, 2)] },
  campfire: { r: 0.9, h: 0.6, far: 420, glow: [lamp(10, [1, 0.52, 0.2], 1)], vents: [[0, 1.2, 0, 1.2, 0.6]] },
  gazebo: {
    circles: [
      [1.45, 1.45, 0.08],
      [-1.45, 1.45, 0.08],
      [1.45, -1.45, 0.08],
      [-1.45, -1.45, 0.08],
    ],
    h: 2.3,
    far: 620,
  },
  pute: { boxes: [[0, 0, 0.9, 2.45]], h: 1.4, far: 760 },
  pwagon: { boxes: [[0, 0, 0.9, 2.45]], h: 1.4, far: 760 },
  p4wd: { boxes: [[0, 0, 0.95, 2.35]], h: 1.9, far: 760 },
  pvan: { boxes: [[0, 0, 0.92, 2.4]], h: 1.9, far: 760 },
  container: { boxes: [[0, 0, 3.05, 1.25]], h: 2.6, far: 1100 },
  semi: { boxes: [[0, 0, 1.3, 9.2]], h: 4, far: 1600 },
  genset: { boxes: [[0, 0, 0.85, 1.55]], h: 1.8, far: 460 },
  // ---- arena and markets
  grandstand: { boxes: [[0, 0, 6.1, 2.8]], h: 7, far: 1300, glow: [lamp(12, WARM, 0.4)] },
  tires: { boxes: [[0, 0, 1.1, 0.38]], h: 0.76, far: 360 },
  bale: { far: 420, knock: 90, hx: 0.6, hz: 0.6, h: 1.2 },
  marquee: {
    circles: [
      [3.2, 0, 1.2],
      [-3.2, 0, 1.2],
      [0, 3.2, 1.2],
      [0, -3.2, 1.2],
    ],
    h: 6,
    far: 1200,
    glow: [lamp(12, WARM, 0.7)],
  },
  pen: { r: 4.7, h: 1.3, far: 620 },
  blimp: { far: 6000 },
};
/** Adds what only one festival has. */
export const addInfo = (o) => Object.assign(INFO, o);
addInfo.truck = truck;
addInfo.stall = stall;
export const infoOf = (id) => INFO[id] || { far: 700 };
