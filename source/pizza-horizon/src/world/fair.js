// The Timber County Fair: what stands where. The fairground has streets of its own, and every block between them is packed with
// something else. u runs east, v runs south, both in meters from the middle; the highway passes through it from north to south.
import { FairKit, dye, N, S, E, W, D } from './fairkit.js';
import { addInfo, lamp, WARM, GOLD, PINK, COOL } from './fair-info.js';
import { Wheel, DropTower, Swing, Boat, Cups, Bumpers, Carousel, Slide } from './rides.js';

const { truck, stall } = addInfo,
  beast = (w, d, h = 1.6) => ({ boxes: [[0, 0, w, d]], h, far: 620 });
addInfo({
  ovenstage: {
    boxes: [
      [0, 0, 19.2, 7.7],
      [21.9, 3.4, 4.2, 3],
      [-21.9, 3.4, 4.2, 3],
    ],
    h: 21,
    far: 3600,
    glow: [
      lamp(30, [1, 0.5, 0.18], 1, 0, 14),
      lamp(22, GOLD, 0.8, -17, 14),
      lamp(22, [1, 0.45, 0.3], 0.8, 17, 14),
      lamp(24, GOLD, 0.7, 0, 34),
    ],
    vents: [[0, 22, -2.4, 3, 2.2]],
  },
  barnstage: { boxes: [[0, 0, 9.4, 4.6]], h: 12, far: 2200, glow: [lamp(20, WARM, 0.9, 0, 8), lamp(16, GOLD, 0.7, 0, 20)] },
  fairgate: {
    circles: [
      [9, 0, 1.4],
      [-9, 0, 1.4],
    ],
    h: 10,
    far: 2200,
    glow: [lamp(18, GOLD, 0.9)],
  },
  loghead: { far: 1800 },
  logcar: { far: 1800 },
  logtail: { far: 1800 },
  ghostmine: { boxes: [[0, -4, 9.4, 6]], h: 10, far: 2000, glow: [lamp(18, [0.5, 1, 0.6], 0.8, 0, 5)] },
  chute: { boxes: [[0, -1.6, 6.3, 2]], h: 4, far: 1000, glow: [lamp(14, GOLD, 0.8, 0, 5)] },
  oildrum: { far: 420, knock: 22, hx: 0.34, hz: 0.34, h: 0.95 },
  bullpit: { r: 5, h: 1.5, far: 1000, glow: [lamp(14, GOLD, 0.9)] },
  bull: { far: 700 },
  rider1: { far: 900 },
  rider2: { far: 900 },
  stockbarn: {
    boxes: [
      [0, 3.2, 12.2, 2],
      [0, -3.2, 12.2, 2],
    ],
    h: 6,
    far: 1600,
    glow: [lamp(14, WARM, 0.8, -6), lamp(14, WARM, 0.8, 6)],
  },
  horse: beast(0.35, 1),
  horse2: beast(0.35, 1),
  cow: beast(0.4, 1.1),
  cow2: beast(0.4, 1.1),
  pig: beast(0.35, 0.7, 1),
  sheep: beast(0.3, 0.6, 1),
  goat: beast(0.25, 0.5, 1),
  hen: { far: 160 },
  giantpumpkin: { r: 1.3, h: 2, far: 700 },
  weighoff: { boxes: [[0, 0, 6, 3]], h: 6, far: 1300, glow: [lamp(14, GOLD, 0.9, 0, 5)] },
  corn: { boxes: [[0, 0, 1, 0.3]], h: 2.6, far: 700 },
  hayhill: { boxes: [[0, 0, 5.2, 5.2]], h: 4.5, far: 1100 },
  tractor: { boxes: [[0, 0.3, 1.1, 1.9]], h: 2, far: 800 },
  combine: { boxes: [[0, 1, 2, 4]], h: 4, far: 1100 },
  monster: { far: 1600 },
  flatcars: { boxes: [[0, 0, 4.4, 2.2]], h: 1, far: 800 },
  rail: { boxes: [[0, 0, 1.25, 0.12]], h: 1.5, far: 620 },
  oven: {
    boxes: [[0, 0, 2.3, 1.6]],
    h: 3.4,
    far: 800,
    glow: [lamp(10, [1, 0.55, 0.22], 0.9, 0, 2.2)],
    vents: [[-0.9, 3.4, -0.6, 1.8, 0.7]],
  },
  truckslice: truck(),
  truckdog: truck([[1.6, 3.2, 0, 1, 0.6]]),
  trucklemon: truck(),
  pies: stall(GOLD),
  honey: stall(GOLD),
  quilts: stall(),
  hats: stall(),
  apples: stall(),
  quiltrack: { boxes: [[0, 0, 5, 0.15]], h: 2.7, far: 620 },
  chili: { boxes: [[0, 0, 1.9, 1.7]], h: 2.6, far: 640, glow: [lamp(9, [1, 0.56, 0.24], 0.9)], vents: [[0, 1.4, 0.5, 2.4, 0.8]] },
  buttercow: { boxes: [[0, 0, 2.3, 1.8]], h: 4, far: 900, glow: [lamp(10, [1, 0.96, 0.8], 0.9)] },
  logpool: { boxes: [[0, 0, 6.5, 3.6]], h: 1.1, far: 1200, glow: [lamp(14, GOLD, 0.8, 0, 5)] },
  rollinglog: { far: 600 },
  spars: {
    circles: [
      [2.4, 0, 0.4],
      [-2.4, 0, 0.4],
    ],
    h: 15,
    far: 1800,
  },
  climber: { far: 600 },
  woodchop: { boxes: [[0, 0, 5, 2.4]], h: 3, far: 900, glow: [lamp(10, WARM, 0.6, 0, 3)] },
  rv: { boxes: [[0, 0.2, 1.3, 4.6]], h: 3.4, far: 1100, glow: [lamp(8, WARM, 0.6, 3.4, 0)] },
  horsebox: { boxes: [[0, 0, 1.1, 2.6]], h: 2.6, far: 800 },
  aspen: { r: 0.2, h: 8, far: 1400 },
});

const CRAFT = [
    ['pies', 2],
    ['honey', 1.2],
    ['quilts', 1],
    ['hats', 1.2],
    ['apples', 1.4],
    ['stall', 0.6],
  ],
  FOOD = [
    ['oven', 3],
    ['ovenstand', 2],
    ['truckslice', 1.6],
    ['truckdog', 1.6],
    ['trucklemon', 1.3],
    ['grill', 1.4],
    ['chili', 1],
    ['truckcoffee', 0.8],
    ['truckice', 1],
    ['bar', 0.7],
  ],
  GAMES = [
    ['game', 6],
    ['striker', 1.8],
    ['duckpond', 1.6],
    ['prizes', 1.2],
    ['trucklemon', 0.8],
    ['truckdog', 0.8],
    ['ticketbooth', 0.6],
  ],
  SNACK = [
    ['oven', 2],
    ['pies', 1.4],
    ['apples', 1],
    ['grill', 1],
    ['honey', 0.6],
  ];
const LOOK = {
  at: [1960, 1040, 0],
  flat: [1960, 1040, 300],
  seed: 1903,
  cloth: ['#b8402c', '#e3a53a', '#2f5a4f', '#5f87a0', '#f1e6cc', '#d9732e', '#8a4a2a', '#6b4250', '#7f9f6a'],
  flag: ['#b8402c', '#e3a53a', '#2f5a4f', '#f1e6cc', '#5f87a0', '#d9732e'],
  tent: ['#2f5a4f', '#5f87a0', '#d9732e', '#b8402c', '#e3a53a', '#7f9f6a', '#9aa0a2', '#6b4250', '#cdb88a'],
  paint: [
    '#f4f1e8',
    '#a33a2c',
    '#3f6a8a',
    '#d9a23a',
    '#4f6f55',
    '#8c9196',
    '#c2622e',
    '#2b2a30',
    '#8fb3c6',
    '#c9b48a',
    '#6b2f2a',
    '#55606a',
  ],
  box: ['#a4523a', '#28493f', '#d9a23a', '#3f6a8a', '#8d8f90', '#b8402c'],
  shade: ['#2f5a4f', '#28493f', '#8a4a2a'],
  loo: ['#3f7fa5', '#2f7a5a', '#d9a23a'],
  paints: { carobase: '#b8402c', bumperhall: '#2f5a4f', slide: '#5f87a0' },
  size: {
    oven: [5.2, 4.2],
    ovenstand: [5.8, 2.6],
    pies: [4.5, 3.6],
    honey: [4.5, 3.6],
    quilts: [4.5, 3.6],
    hats: [4.5, 3.6],
    apples: [4.5, 3.6],
    chili: [4.2, 4.0],
    truckslice: [8.6, 3.4],
    truckdog: [8.6, 3.4],
    trucklemon: [8.6, 3.4],
    truckcoffee: [8.6, 3.4],
    truckice: [8.6, 3.4],
  },
  old: { ovenstand: 'stand' },
  floor: [
    [0.44, 0.07, 0.045],
    [0.72, 0.64, 0.5],
  ],
  works: ['#ff8a5a', '#ffd257', '#bfe3ff', '#ff6f6f', '#9be08a', '#fff3d0'],
};
/** The picture walls: tomato, amber, forest, night, cream. */
export const SCREENS = [
  [0.62, 0.08, 0.04],
  [0.95, 0.42, 0.06],
  [0.03, 0.24, 0.17],
  [0.04, 0.07, 0.2],
  [0.95, 0.72, 0.36],
];

export class Fair extends FairKit {
  constructor(P, props, F, lights) {
    super(P, props, lights, LOOK);
    this.F = F;
    this.streets();
    this.main();
    this.plaza();
    this.ovens();
    this.crafts();
    this.hayloft();
    this.livestock();
    this.rodeo();
    this.midway();
    this.funpark();
    this.stage();
    this.lumber();
    this.maze_();
    this.monsters();
    this.dirt();
    this.harvest();
    this.campers();
    this.parking();
    this.trees();
    this.heaven();
    this.finish();
  }
  streets() {
    const o = { kind: 'gravel', over: ['festoon', 'bunting', 'festoon'], half: 4, size: 0.56 };
    this.lane(26, -128, 26, 262, o);
    this.lane(26, -94, 250, -94, o);
    this.lane(26, 94, 112, 94, o);
    this.lane(112, -190, 112, -12, o);
    this.lane(112, 12, 112, 262, o);
    this.lane(200, -90, 200, -26, o);
    this.lane(116, 163, 214, 163, o);
    this.lane(-226, 4, -8, 4, o);
    this.lane(-117, -214, -117, 236, { ...o, half: 3.8, size: 0.52 });
    for (const [u, v] of [
      [26, 9],
      [26, -94],
      [112, -94],
      [112, 163],
      [-117, 4],
    ])
      this.put('waysign', u + 5.4, v + 5.4, this.R.range(0, 360));
    this.walk([23, -120], [29, -120], [29, 255], [23, 255]);
    for (const v of [-94]) this.walk([30, v - 2.4], [240, v - 2.4], [240, v + 2.4], [30, v + 2.4]);
    for (const [a, b] of [
      [-180, -14],
      [14, 256],
    ])
      this.walk([109.6, a], [114.4, a], [114.4, b], [109.6, b]);
    this.walk([-220, 2], [-14, 2], [-14, 6], [-220, 6]);
  }
  /** Main Street: the gate, the longest pizza of the county, and lamps from end to end. */
  main() {
    const R = this.R;
    this.lanes.push([20, 0, 250, 0, 8.8]);
    this.floor('gravel', 20, -9.6, 198, 9.6, 1);
    this.put('fairgate', 33, 0, W);
    for (let u = 46; u < 196; u += 12.4) this.put('festoon', u, 0, E, 1.13, { ghost: 1 });
    for (let u = 52; u < 196; u += 24.8) this.put('bunting', u, 0, E, 1.13, { tint: this.pick(this.flag), ghost: 1 });
    for (const k of [1, -1]) {
      for (let u = 42, i = 0; u < 196; u += 9, i++)
        this.put(i % 3 === 2 ? 'aspen' : 'flag', u, k * 10.6, 30, i % 3 === 2 ? 0.72 : 1.2, { tint: this.flag[i % 6] });
      this.walk([40, k * 8.2], [194, k * 8.2], [194, k * 9.2], [40, k * 9.2]);
      for (let i = 0; i < 7; i++) this.knot(50 + i * 21 + R.range(-4, 4), k * 7.9, R.int(3, 5), 0.8);
    }
    this.flags(18, -100, 18, -16, 9);
    this.flags(18.6, 16, 18.6, 250, 9);
  }
  /** The end of the street: a quilt block of 48 meters, painted on the ground, and the wheel behind it. */
  plaza() {
    const c = 222,
      R = this.R;
    this.floor('quilt', c - 24, -24, c + 24, 24, 0.3, [c, 0]);
    this.old('fountain', c, 0, S, 1.15);
    this.lamp(c, 0, 18, [1, 0.66, 0.32], 0.9);
    const spots = [22, 46, 70, 110, 134, 158, -22, -46, 202, 226];
    this.F.cars.slice(0, spots.length).forEach(([id, team = -1], i) => {
      const a = spots[i] * D,
        [x, z] = this.w(c + Math.sin(a) * 18.6, Math.cos(a) * 18.6);
      this.cars.push([x, z, spots[i] + 180 + 24 + this.rot, id, team]);
      if (i % 2) this.knot(c + Math.sin(a + 0.2) * 20.4, Math.cos(a + 0.2) * 20.4, 3);
      this.put('feather', c + Math.sin(a + 0.2) * 22.4, Math.cos(a + 0.2) * 22.4, spots[i], 1.05, { tint: this.flag[i % 6] });
    });
    this.around(c, 0, 5, 22, 0.35);
    const ringOf = (r) =>
      Array.from({ length: 12 }, (_, i) => [c + Math.sin((i / 12) * 6.283) * r, Math.cos((i / 12) * 6.283) * r]);
    this.walk(...ringOf(8));
    this.walk(...ringOf(13.5));
    this.ride(Wheel, 'wheelbase', 267, 0, W);
    this.waiting(252, 0, 10, false);
    this.folk(24, () => [252 + R.range(-3, 2), R.range(-9, 9), 90 + R.range(-40, 40), R() < 0.25 ? 1 : 0]);
    this.put('ticketbooth', 254, 12, W, 1, { tint: this.cloth[0] });
    this.put('ticketbooth', 254, -12, W, 1, { tint: this.cloth[3] });
  }
  /** North side of the street: one brick oven next to the other, and tables for all of it. */
  ovens() {
    const b = [30.8, -89.4, 107.4, -11.6],
      [u0, v0, u1, v1] = b,
      m = (u0 + u1) / 2,
      c = (v0 + v1) / 2;
    this.floor('planks', u0 + 5, v0 + 5, u1 - 5, v1 - 5, 0.3);
    const OVENS = [
      ['oven', 4],
      ['ovenstand', 2.4],
      ['truckslice', 1.2],
    ];
    this.front(b, { s: OVENS, n: FOOD, w: OVENS, e: FOOD }, { queue: 1.2, corner: 1.4 });
    this.tables('longtable', u0 + 10, v0 + 11, u1 - 10, v1 - 10, 3.7, 6.4, 0.9, (u, v) => Math.hypot(u - m, (v - c) * 1.1) > 9.4);
    this.old('kiosk', m, c, S, 0.92);
    this.lamp(m, c, 18, [1, 0.7, 0.36], 0.9);
    for (let v = v0 + 11; v < v1 - 7; v += 8)
      for (const k of [-22, 0, 22]) if (k || Math.abs(v - c) > 9) this.put('festoon', m + k, v, S, 0.9);
    this.walk([u0 + 7, v0 + 7], [u1 - 7, v0 + 7], [u1 - 7, v1 - 7], [u0 + 7, v1 - 7]);
  }
  /** Pies, honey, hats, quilts, and a cow of butter. */
  crafts() {
    const b = [116.6, -89.4, 195.4, -11.6],
      [u0, v0, u1, v1] = b,
      m = (u0 + u1) / 2;
    this.floor('straw', ...b, 1.4);
    this.front(b, { s: CRAFT, n: [...CRAFT, ...FOOD], w: CRAFT, e: CRAFT }, { queue: 1, corner: 1.4 });
    for (const u of [u0 + 14, u0 + 27.4])
      for (const v of [v0 + 15, v0 + 28.4]) {
        this.put('marquee', u, v, 0, 1, { tint: this.pick(this.cloth) });
        this.around(u, v, 4.4, 10, 0.2);
      }
    for (let i = 0; i < 5; i++) {
      const v = v0 + 43 + i * 6;
      this.put('quiltrack', u0 + 20.6, v, S);
      this.folk(5, () => [u0 + 20.6 + this.R.range(-5, 5), v + this.R.range(1.2, 2.2), 180 + this.R.range(-30, 30), 0]);
    }
    this.put('buttercow', m + 6, v0 + 33, S);
    this.around(m + 6, v0 + 33, 3.6, 24, 0.3);
    this.row(CRAFT, u1 - 24, v1 - 10, u1 - 24, v0 + 10, W, { queue: 0.8 });
    this.row(CRAFT, u1 - 16.4, v0 + 10, u1 - 16.4, v1 - 10, E, { queue: 0.8 });
    for (let v = v0 + 10; v < v1 - 6; v += 6.6) {
      this.put('lampline', u1 - 10.4, v, S, 0.72);
      this.put('festoon', m, v, S, 0.5, { ghost: 1 });
    }
    this.tables('eating', m + 1, v0 + 42, m + 11, v1 - 10, 4.8, 5, 0.85);
    this.walk([u0 + 7, v0 + 7], [u1 - 8, v0 + 7], [u1 - 8, v1 - 7], [u0 + 7, v1 - 7]);
    this.walk([m - 3, v0 + 8], [m, v0 + 8], [m, v1 - 8], [m - 3, v1 - 8]);
  }
  /** A barn with a band in it. */
  hayloft() {
    const b = [205, -89.4, 258, -31],
      [u0, v0, u1, v1] = b,
      c = (u0 + u1) / 2,
      R = this.R;
    this.floor('straw', u0 + 1, v0 + 1, u1 - 1, v1 - 1, 3);
    this.floor('planks', c - 12, v0 + 11, c + 12, v0 + 26, 0.2);
    this.put('barnstage', c, v0 + 5.6, S);
    for (let i = 0; i < 20; i++) {
      const u = c - 10 + (i % 6) * 4 + R.range(-0.8, 0.8),
        v = v0 + 13.4 + Math.floor(i / 6) * 3.4 + R.range(-0.6, 0.6),
        a = R.range(0, 360);
      this.folk(2, (k) => [
        u + Math.sin((a + k * 180) * D) * 0.34,
        v + Math.cos((a + k * 180) * D) * 0.34,
        a + k * 180 + 180,
        k ? 2 : 1,
      ]);
    }
    this.audience(c, v0 + 27, N, 36, 18, 130);
    this.row([...SNACK, ['bar', 1]], u0 + 2, v1 - 1, u1 - 2, v1 - 1, S, { queue: 0.9 });
    this.row(CRAFT, u1 - 1, v1 - 8, u1 - 1, v0 + 14, E, { queue: 0.5 });
    for (let i = 0; i < 4; i++) this.put('festoon', c, v0 + 13 + i * 7, S, 1.3);
    for (let i = 0; i < 12; i++) this.put('bale', u0 + 4 + (i % 3) * 1.6, v0 + 16 + Math.floor(i / 3) * 6, R.range(-10, 10));
  }
  /** Cows, pigs, sheep and everybody who has brushed one this morning. */
  livestock() {
    const b = [30.8, -188, 107.4, -98.8],
      [u0, v0, u1, v1] = b,
      R = this.R;
    this.floor('straw', ...b, 2);
    const herds = [
      ['cow', 'cow2'],
      ['horse', 'horse2'],
      ['pig', 'pig'],
      ['sheep', 'goat'],
    ];
    [
      [50, -176],
      [88, -176],
      [50, -158],
      [88, -158],
    ].forEach(([u, v], k) => {
      if (Math.hypot(u, v) > 290) return;
      this.put('stockbarn', u, v, S);
      for (let i = 0; i < 6; i++)
        for (const s of [1, -1]) {
          const big = k < 2,
            n = big ? R.int(1, 2) : R.int(2, 4);
          for (let j = 0; j < n; j++)
            this.put(
              this.pick(herds[k]),
              u - 10 + i * 4 + (j - (n - 1) / 2) * (big ? 1.5 : 1.0),
              v + s * (3.2 + R.range(-0.7, 0.7)),
              R.pick([0, 180]) + R.range(-25, 25),
              1,
              { ghost: 1 },
            );
          if (R() < 0.8)
            this.folk(R.int(1, 3), (q) => [u - 10.6 + i * 4 + q * 0.8, v + s * 6.3, s > 0 ? 180 : 0, R() < 0.2 ? 1 : 0]);
        }
      this.walk([u - 11, v - 0.5], [u + 11, v - 0.5], [u + 11, v + 0.5], [u - 11, v + 0.5]);
    });
    for (const [u, v, kind, n] of [
      [42, -139, 'goat', 7],
      [55, -139, 'sheep', 6],
      [83, -139, 'pig', 6],
      [96, -139, 'hen', 14],
      [42, -125, 'cow2', 3],
      [96, -125, 'goat', 7],
    ]) {
      this.put('pen', u, v, R.range(0, 90));
      for (let i = 0; i < n; i++) {
        const a = R.range(0, 6.283),
          d = R.range(0.4, 3.2);
        this.put(kind, u + Math.sin(a) * d, v + Math.cos(a) * d, R.range(0, 360), 1, { ghost: 1 });
      }
      this.around(u, v, 5.4, 13, 0.3);
    }
    this.old('barn', 69, -132, S, 1);
    this.front(b, { s: [...CRAFT, ...SNACK], w: CRAFT, e: FOOD }, { queue: 0.9, corner: 1.4 });
    this.tables('eating', 52, -117, 86, -109, 4.9, 4.9, 0.8);
    this.scatter(
      26,
      u0 + 6,
      v0 + 30,
      u1 - 6,
      v1 - 8,
      4,
      (u, v, i) => (i % 3 ? this.knot(u, v, R.int(3, 5)) : this.put('bale', u, v, i * 40)),
      (u, v) => !this.taken(u, v, 1.6),
    );
  }
  /** Barrel racing, chutes, and a place to sit for both. */
  rodeo() {
    const b = [117, -188, 214, -99.4],
      [u0, v0, u1, v1] = b,
      c = [(u0 + u1) / 2 + 3, (v0 + v1) / 2];
    this.arena(u0, v0, u1, v1, { gate: '', seats: ['n', 'e', 's'], wall: 'rail', middle: false });
    this.put('chute', u0 + 4.4, c[1], E);
    for (const k of [1, -1]) {
      this.put('screen', u0 + 6, c[1] + k * 17, 90 + k * 8, 0.8);
      for (let i = 0; i < 4; i++) this.put('bale', u0 + 9 + (i % 2) * 1.5, c[1] + k * (9 + (i >> 1) * 1.6), this.R.range(0, 90));
      for (let i = 0; i < 3; i++) this.put('horsebox', u0 + 6.6 + i * 3, c[1] + k * 29, S, 1, { tint: this.pick(this.paint) });
      for (let i = 0; i < 6; i++) this.put('flag', u0 + 22 + i * 12, k > 0 ? v1 - 8.6 : v0 + 8.6, 30, 1, { tint: this.flag[i] });
    }
    const B = [
      [c[0] + 22, c[1]],
      [c[0] - 10, c[1] - 16],
      [c[0] - 10, c[1] + 16],
    ];
    for (const [u, v] of B) this.put('oildrum', u, v, 0);
    // four riders on a cloverleaf, a quarter of a lap apart
    const P = [];
    const leaf = (u, v, a0, dir, n = 16) => {
      for (let i = 0; i <= n; i++) {
        const a = a0 + dir * (i / n) * 4.4;
        P.push([u + Math.sin(a) * 4.4, v + Math.cos(a) * 4.4]);
      }
    };
    P.push([c[0] - 34, c[1] - 3]);
    leaf(...B[1], 4.0, -1);
    leaf(...B[2], 3.4, 1);
    leaf(...B[0], 5.6, 1);
    P.push([c[0] - 10, c[1]], [c[0] - 32, c[1] + 2]);
    const len = [0];
    for (let i = 1; i <= P.length; i++)
      len.push(len[i - 1] + Math.hypot(P[i % P.length][0] - P[i - 1][0], P[i % P.length][1] - P[i - 1][1]));
    const L = len.at(-1),
      at = (s) => {
        s = ((s % L) + L) % L;
        let i = 0;
        while (len[i + 1] < s) i++;
        const a = P[i],
          q = P[(i + 1) % P.length],
          f = (s - len[i]) / (len[i + 1] - len[i] || 1);
        return [a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f];
      };
    this.gadget(
      [
        ['rider1', { tint: this.cloth[0] }],
        ['rider1', { tint: this.cloth[3] }],
        ['rider1', { tint: this.cloth[1] }],
        ['rider1', { tint: this.cloth[4] }],
      ],
      ...c,
      S,
      (g, t) =>
        g.p.forEach((p, k) => {
          const s = t * 8.4 + (k * L) / 4,
            [u, v] = at(s),
            [u1, v1] = at(s + 1.6),
            [u0, v0] = at(s - 1.6),
            [x, z] = this.w(u, v),
            beat = (t * 2.1 + k * 0.3) % 1;
          p.x = x;
          p.z = z;
          p.y = this.y + Math.abs(Math.sin(beat * Math.PI)) * 0.22;
          p.yaw = Math.atan2(u1 - u0, v1 - v0) + this.rot * D;
          p.pitch = Math.sin(beat * 6.283) * 0.09;
          const pose = beat < 0.5 ? 'rider1' : 'rider2';
          if (p.type !== pose) this.props.swap(p, pose);
        }),
    );
    this.row([...FOOD, ...GAMES], u0 + 8, v1 + 0.2, u1 - 8, v1 + 0.2, S, { queue: 0.9 });
    // what the riders came in
    for (let i = 0; i < 7; i++) {
      this.put('horsebox', 221 + (i % 2) * 1, -172 + i * 9.4, E, 1, { tint: this.pick(this.paint) });
      this.put('pute', 227.4 + (i % 2) * 1, -172 + i * 9.4, E, 1, { tint: this.pick(this.paint) });
      if (i % 2) this.put(this.pick(['horse', 'horse2']), 219, -167.4 + i * 9.4, this.R.range(0, 360));
    }
    this.old('watertower', 236, -112, 0, 1);
  }
  /** South side of the street: rings, ducks, hammers, prizes. */
  midway() {
    const b = [30.8, 11.6, 107.4, 89.4];
    this.floor('chips', ...b, 1.4);
    this.front(b, { n: GAMES, s: GAMES, w: GAMES, e: GAMES }, { queue: 1, corner: 1.2 });
    for (let i = 0; i < 4; i++) {
      const u = 47 + i * 14.6;
      this.row(GAMES, u - 3.8, 82.6, u - 3.8, 18.4, W, { queue: 0.8 });
      this.row(GAMES, u + 3.8, 18.4, u + 3.8, 82.6, E, { queue: 0.8 });
    }
    for (let i = 0; i < 5; i++) {
      const u = 39.4 + i * 14.7;
      for (let v = 20, k = 0; v < 84; v += 6, k++)
        this.put(k % 2 ? 'lampline' : 'bunting', u, v, S, k % 2 ? 0.66 : 0.42, { tint: this.pick(this.flag), ghost: 1 });
      this.walk([u - 1.2, 16], [u + 1.2, 16], [u + 1.2, 85], [u - 1.2, 85]);
      for (let v = 24 + i * 3; v < 82; v += 15) this.knot(u, v, 4, 0.8);
    }
  }
  /** Everything that spins, drops, swings or splinters. */
  funpark() {
    const u0 = 116.6,
      v0 = 29,
      u1 = 249,
      v1 = 157,
      R = this.R,
      { props } = this;
    this.floor('chips', u0, v0, u1, v1, 2);
    this.row([...GAMES, ...FOOD], 117.8, 11.8, 195, 11.8, N, { queue: 1 });
    this.ride(DropTower, 'droptower', 150, 58, N);
    this.ride(Swing, 'swingpole', 186, 61, N, null, {
      rings: [
        [9.3, 12],
        [7.2, 9],
      ],
    });
    this.ride(Boat, 'boatframe', 217, 56, N);
    this.ride(Cups, 'cupbase', 145, 88, N);
    this.ride(Bumpers, 'bumperhall', 180, 97, N);
    this.ride(Carousel, 'carobase', 217, 88, N);
    const sl = this.put('slide', 141, 121, N);
    this.rides.push(new Slide(props, sl.x, this.y, sl.z, sl.yaw, this.cloth));
    this.put('ghostmine', 172, 133, N);
    this.bullring(206, 124);
    this.rollercoaster(
      [
        [243, 2.0, 96],
        [243, 2.1, 80],
        [243, 6, 66],
        [242, 14, 52],
        [238, 23, 40],
        [229, 27.5, 33.6],
        [216, 25, 32.4],
        [201, 11, 32.4],
        [187, 6, 32.4],
        [172, 12, 32.4],
        [157, 14.5, 32.6],
        [142, 9, 33],
        [129, 6, 36],
        [122, 9.5, 45],
        [120.6, 12.6, 58],
        [120.4, 8, 72],
        [120.4, 5.2, 86],
        [120.6, 9.2, 100],
        [121.4, 10.8, 114],
        [124, 8, 128],
        [130, 6, 140],
        [141, 8.6, 149],
        [156, 10.6, 152],
        [172, 8.4, 152.4],
        [188, 6.4, 152],
        [203, 8.6, 151],
        [217, 9.2, 148],
        [230, 7.4, 142],
        [239.5, 5.2, 131],
        [243, 3.4, 120],
        [243, 2.4, 109],
      ],
      'station',
      [243, 94, N],
      {
        wood: true,
        lift: [1, 5],
        train: ['loghead', 'logcar', 'logcar', 'logcar', 'logcar', 'logtail'],
        step: 2.5,
        colors: { rail: [0.66, 0.68, 0.7], spine: [0.62, 0.44, 0.27], post: [0.9, 0.87, 0.78] },
      },
    );
    for (const [u, v, n] of [
      [150, 47, 14],
      [186, 46, 14],
      [217, 47, 12],
      [145, 75, 12],
      [180, 84, 12],
      [217, 77, 14],
      [141, 105, 12],
      [172, 122, 14],
      [235, 94, 14],
    ])
      this.waiting(u, v, n);
    for (const [u, v, a, L] of [
      [134, 56, 90, SNACK],
      [168, 72, 0, GAMES],
      [202, 76, 90, SNACK],
      [161, 112, 90, GAMES],
      [226, 110, 0, CRAFT],
      [196, 142, 0, SNACK],
      [226, 132, 90, GAMES],
      [162, 88, 90, SNACK],
      [202, 104, 0, GAMES],
    ])
      if (!this.taken(u, v, 4)) this.island(u, v, L, { yaw: a });
    const inside = [u0 + 8, v0 + 8, u1 - 10, v1 - 8];
    this.scatter(
      44,
      ...inside,
      7.4,
      (u, v, i) => {
        const t = [
          'truckslice',
          'game',
          'pies',
          'duckpond',
          'striker',
          'eating',
          'trucklemon',
          'game',
          'truckdog',
          'chili',
          'bar',
        ][i % 11];
        this.put(t, u, v, R.pick([0, 90, -90, 180]), 1, { tint: this.pick(this.cloth) });
      },
      (u, v) => !this.taken(u, v, 4),
    );
    this.scatter(
      230,
      ...inside,
      3.2,
      (u, v, i) => {
        if (i % 6 === 0) this.put(i % 12 ? 'festoon' : 'bunting', u, v, R.pick([0, 90]), 0.7, { tint: this.pick(this.flag) });
        else if (i % 6 === 2) this.put('eating', u, v, R.range(0, 90), 1, { tint: this.pick(this.cloth) });
        else if (i % 6 === 1) this.put('flag', u, v, 30, 1.15, { tint: this.pick(this.flag) });
        else this.knot(u, v, R.int(3, 6));
      },
      (u, v) => !this.taken(u, v, 1.4),
    );
    this.walk([128, 66], [232, 66], [232, 112], [128, 112]);
    this.walk([156, 44], [204, 44], [204, 118], [156, 118]);
  }
  /** Eight seconds are a long time. */
  bullring(u, v) {
    this.put('bullpit', u, v, N);
    this.gadget(
      [['bull', {}]],
      u,
      v,
      N,
      (g, t) => {
        const p = g.p[0],
          q = t % 17,
          k = q < 1.5 || q > 12.5 ? 0 : Math.min(1, (q - 1.5) / 3);
        p.y = g.y + 1.35 + Math.abs(Math.sin(t * 3.1)) * 0.3 * k;
        p.yaw = g.yaw + Math.sin(t * 0.9) * 2.6 * k;
        p.pitch = Math.sin(t * 4.3) * 0.5 * k;
        p.roll = Math.sin(t * 2.7 + 1) * 0.22 * k;
      },
      900,
    );
    this.around(u, v, 5.8, 40, 0.5);
  }
  /** The main stage is a pizza oven. In front of it stands everybody who likes it hot. */
  stage() {
    const c = 68.6,
      v1 = 274,
      b = [30.8, 98.8, 107.4, v1];
    this.floor('dust', b[0] + 4, 104, b[2] - 4, v1 - 8, 3);
    const s = this.put('ovenstage', c, v1, N);
    this.stageAt = [s.x, this.y, s.z];
    this.fence('barrier', c - 25, v1 - 11.4, c + 25, v1 - 11.4, 2.5);
    this.audience(c, v1 - 12.8, S, 52, 118, 1600, {
      wide: 4,
      ok: (u, v) => {
        if (Math.abs(u - c) < 5 && v > 198 && v < 208) return false;
        return !(Math.hypot(Math.abs(u - c) - 21, v - 228) < 3 || Math.hypot(Math.abs(u - c) - 21, v - 180) < 3);
      },
    });
    this.put('mixer', c, 203, S, 1, { tint: dye('#28493f') });
    for (const k of [1, -1]) {
      this.put('speakers', c + k * 21, 228, N);
      this.put('speakers', c + k * 21, 180, N);
      this.put('lightmast', c + k * 30, 214, k > 0 ? -90 : 90);
      this.put('screen', c + k * 29, 194, 180 + k * 24, 1);
      for (let i = 0; i < 6; i++)
        this.put('flag', c + k * 31, 146 + i * 20, 30, 1.25, { tint: this.flag[(i + (k > 0 ? 3 : 0)) % 6] });
    }
    for (let i = 0; i < 3; i++) this.put('festoon', c, 112 + i * 11, S, 2, { ghost: 1 });
    this.front([b[0], b[1], b[2], 262], { n: FOOD, w: FOOD, e: [...FOOD, ...GAMES] }, { queue: 1, corner: 1.4 });
    for (const [u, v, k] of [
      [-16, v1 - 24, [1, 0.45, 0.25]],
      [16, v1 - 24, [1, 0.7, 0.3]],
      [0, v1 - 44, [1, 0.55, 0.2]],
      [-14, 196, [0.5, 0.7, 1]],
      [14, 196, [1, 0.5, 0.3]],
    ])
      this.lamp(c + u, v, 26, k);
    for (let i = 0; i < 5; i++)
      if (this.open(116 + i * 5, 258 - i * 4, 2))
        this.put('semi', 118 + i * 5, 250 - i * 3, -20, 1, { tint: this.pick(this.paint) });
    for (let i = 0; i < 12; i++)
      this.put('loo', 34.4 + (i % 2) * 1.3, 266 + (i >> 1) * 1.6, i % 2 ? 90 : -90, 1, { tint: this.loo[0] });
  }
  /** Axes, logs, two very tall poles, and pumpkins that had to come by truck. */
  lumber() {
    const b = [117, 168, 196, 226],
      R = this.R;
    this.floor('chips', b[0], b[1], 188, b[3], 3);
    this.put('logpool', 131, 184, S);
    this.gadget(
      [
        ['rollinglog', {}],
        ['rollinglog', {}],
        ['climber', { s: 1 }],
        ['climber', { s: 1 }],
      ],
      131,
      184,
      S,
      (g, t) => {
        g.at(g.p[0], -3, 1.02, 0.4);
        g.at(g.p[1], 3, 1.02, -0.6);
        g.p[0].pitch = Math.sin(t * 0.7) * 9 + t * 1.4;
        g.p[1].pitch = Math.cos(t * 0.6) * 8 - t * 1.1;
      },
      1000,
    )
      .p.slice(2)
      .forEach((p) => (p.hidden = true));
    // runners on the logs: they stay on top, whatever the log does
    for (const [u, v] of [
      [127, 184.4],
      [129, 184.4],
      [133, 183.4],
      [135, 183.4],
    ])
      this.folk(1, () => [u, v, u < 131 === (Math.round(u) % 4 === 3) ? 90 : -90, 2, 1.42]);
    this.around(131, 184, 8, 60, 0.5, 3.14, -1.57);
    this.put('spars', 152, 184, S);
    this.gadget(
      [
        ['climber', {}],
        ['climber', {}],
      ],
      152,
      184,
      S,
      (g, t) =>
        g.p.forEach((p, i) => {
          const q = (t * (1 + i * 0.09) + i * 1.5) % 21,
            h = q < 12 ? (q / 12) * 12.6 : q < 14 ? 12.6 : Math.max(0, 12.6 - (q - 14) * 4.6);
          g.at(p, i ? 2.4 : -2.4, h + (q < 12 ? Math.abs(Math.sin(q * 5)) * 0.14 : 0), 0);
        }),
      1000,
    );
    this.around(152, 184, 6, 34, 0.5, 3.6, -1.8);
    this.put('woodchop', 133, 204, N);
    this.audience(133, 199, S, 12, 6, 34);
    this.put('weighoff', 166, 206, N);
    this.audience(166, 201, S, 16, 7, 60);
    for (let i = 0; i < 14; i++) {
      const u = 148 + (i % 7) * 5,
        v = 214 + Math.floor(i / 7) * 4.4;
      if (this.open(u, v, 2))
        this.put('giantpumpkin', u, v, 180 + R.range(-25, 25), R.range(0.66, 1.2), { tint: dye('#f1e6cc') });
    }
    this.row([...SNACK, ['bar', 1]], 117.4, 168.4, 196, 168.4, N, { queue: 0.9 });
    this.island(146, 200, SNACK, { yaw: 90 });
    this.island(182, 192, GAMES, { yaw: 0 });
    this.tables('eating', 168, 176, 186, 186, 4.8, 4.9, 0.85, (u, v) => this.open(u, v, 2));
    this.scatter(
      34,
      118,
      174,
      186,
      222,
      3.4,
      (u, v) => this.knot(u, v, R.int(3, 5)),
      (u, v) => this.open(u, v, 2) && !this.taken(u, v, 2),
    );
    for (let i = 0; i < 8; i++) this.put('festoon', 122 + (i % 4) * 16, 177 + (i >> 2) * 19, 90 * (i % 2), 0.8);
  }
  /** West of the highway: a maze of maize. It is as easy as it sounds. */
  maze_() {
    const R = this.R,
      M = this.maze(-63, 56, 9, 8, 9.6, 1.95, (u, v, a) => {
        if (this.open(u, v, 1)) this.put('corn', u, v, a + R.pick([0, 180]), R.range(0.94, 1.1));
      });
    this.floor('dust', M.u0, M.v0, M.u0 + 86, M.v0 + 77, 1);
    const [a, b] = M.at(5, 3);
    this.put('ticketbooth', a, b, S, 1, { tint: this.cloth[1] });
    for (const [i, j] of [
      [1, 1],
      [4, 2],
      [7, 1],
      [2, 5],
      [6, 6],
      [3, 3],
      [7, 4],
      [0, 6],
    ])
      this.knot(...M.at(i, j), R.int(2, 4), 0.9);
    for (const [q, k] of [
      [M.in, 1],
      [M.out, -1],
    ]) {
      for (const s of [1, -1]) this.put('flag', q[0] + s * 5.4, q[1] + k * 2, 30, 1.3, { tint: this.flag[s > 0 ? 1 : 5] });
      this.put('waysign', q[0] + 7, q[1] + k * 3.4, 20);
      this.knot(q[0] - 7, q[1] + k * 4, 5, 1.2);
    }
    this.row([...SNACK, ['truckcoffee', 1]], -106, 101.4, -12, 101.4, S, { queue: 0.8 });
  }
  /** One truck, eight sedans, four grandstands. */
  monsters() {
    const b = [-214, 12, -122.4, 99],
      c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    this.arena(...b, { gate: '', seats: ['n', 's', 'w', 'e'], middle: false });
    const at = [c[0] - 9, c[0] + 9],
      v0 = c[1] - 9;
    for (const u of at) this.put('flatcars', u, v0, S, 1);
    for (const k of [1, -1]) {
      this.put('flatcars', c[0], c[1] + 9 + 9 * 0 + (k > 0 ? 9 : 13.6), S, 1);
      this.put('semi', c[0] + k * 26, c[1] + 20, E, 1, { tint: this.cloth[k > 0 ? 0 : 3] });
      for (let i = 0; i < 5; i++) this.put('tires', c[0] + k * 30, c[1] - 14 + i * 3, 90);
      this.put('screen', c[0] + k * 26, c[1] - 24, k * -30, 0.8);
      for (let i = 0; i < 6; i++) this.put('flag', c[0] + k * (6 + i * 5.6), b[3] - 9.4, 30, 1.1, { tint: this.flag[i] });
    }
    // straight over the cars, around, back, around
    const H = 23,
      r = 9,
      L = 4 * H + 2 * Math.PI * r,
      way = (s) => {
        s = ((s % L) + L) % L;
        if (s < 2 * H) return [c[0] - H + s, c[1] - r, 90];
        s -= 2 * H;
        if (s < Math.PI * r) return [c[0] + H + Math.sin(s / r) * r, c[1] - Math.cos(s / r) * r, 90 - (s / r) * 57.296];
        s -= Math.PI * r;
        if (s < 2 * H) return [c[0] + H - s, c[1] + r, -90];
        s -= 2 * H;
        return [c[0] - H - Math.sin(s / r) * r, c[1] + Math.cos(s / r) * r, -90 - (s / r) * 57.296];
      },
      hop = (u, v) =>
        Math.abs(v - v0) > 2
          ? 0
          : at.reduce((h, q) => h + 1.15 * Math.max(0, Math.cos(Math.min(1.571, Math.abs(u - q) / 4.4))), 0);
    this.gadget(
      [['monster', { tint: this.cloth[2] }]],
      ...c,
      S,
      (g, t) => {
        const s = t * 7.4,
          [u, v, a] = way(s),
          [u1, v1] = way(s + 1.3),
          [u2, v2] = way(s - 1.3),
          h1 = hop(u1, v1),
          h2 = hop(u2, v2),
          p = g.p[0];
        [p.x, p.z] = this.w(u, v);
        p.y = g.y + (h1 + h2) / 2 + Math.abs(Math.sin(t * 9)) * 0.03;
        p.yaw = (a + this.rot) * D;
        p.pitch = -Math.atan2(h1 - h2, 2.6);
        p.roll = Math.sin(t * 5) * 0.02;
      },
      1700,
    );
  }
  /** Bring your own car. */
  dirt() {
    this.arena(-214, -91, -122.4, -4, { gate: 'e', seats: ['n', 's', 'w'] });
  }
  /** Straw, pumpkins and tractors, washed for the occasion. */
  harvest() {
    const b = [-112, -91, -30, -3.6],
      [u0, v0, u1, v1] = b,
      R = this.R;
    this.floor('straw', u0 + 1, v0 + 1, u1, v1, 3);
    for (const [u, v, s] of [
      [u0 + 15, v0 + 15, 1.15],
      [u0 + 34, v0 + 12, 0.85],
    ]) {
      this.put('hayhill', u, v, R.range(-10, 10), s);
      this.around(u, v, 7.4, 16, 0.5);
    }
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 9; i++) {
        const u = u0 + 8 + i * 4.4 + R.range(-0.7, 0.7),
          v = v0 + 30 + j * 4 + R.range(-0.5, 0.5);
        if (this.open(u, v, 4)) this.old('pumpkins', u, v, R.range(0, 360), R.range(0.9, 1.3));
      }
    this.scatter(12, u0 + 8, v0 + 30, u0 + 46, v0 + 52, 5, (u, v) => this.knot(u, v, R.int(2, 4)));
    // tractors and combines look at the lane, in the order of their age
    for (let i = 0; i < 12; i++) {
      const u = u0 + 7 + i * 5.4;
      if (this.open(u, v1 - 7, 3)) this.put('tractor', u, v1 - 6, S, R.range(0.92, 1.1), { tint: this.cloth[i % 9] });
      if (i % 3 === 1) this.knot(u + 2.7, v1 - 2.4, 3, 0.8);
    }
    for (let i = 0; i < 4; i++)
      if (this.open(u0 + 12 + i * 11, v1 - 19, 5))
        this.put('combine', u0 + 12 + i * 11, v1 - 21, S, 1, { tint: this.cloth[(i * 2) % 9] });
    this.row([...SNACK, ...CRAFT], u1 + 2, v0 + 8, u1 - 18, v0 + 8, N, { queue: 0.9 });
    this.scatter(
      12,
      u1 - 26,
      v0 + 14,
      u1 + 4,
      v1 - 26,
      4.8,
      (u, v, i) => (i % 2 ? this.put('eating', u, v, R.range(0, 90), 1, { tint: this.pick(this.cloth) }) : this.knot(u, v, 4)),
      (u, v) => this.open(u, v, 5) && !this.taken(u, v, 2),
    );
    for (let i = 0; i < 5; i++) this.put('festoon', u0 + 14 + i * 13, v0 + 27, S, 0.74);
  }
  /** Northwest: houses on wheels under yellow trees. */
  campers() {
    const R = this.R;
    for (let v = -204; v < -102; v += 16)
      for (let u = -226; u < -46; u += 11.4) {
        if (!this.open(u, v, 7) || Math.abs(u + 117) < 9 || R() < 0.07) continue;
        this.put('rv', u, v, R.range(-3, 3), 1, { tint: this.pick(this.cloth) });
        if (R() < 0.55)
          this.put(R.pick(['p4wd', 'pute', 'pwagon']), u - 2.9, v + 1, R.range(-4, 4), 1, { tint: this.pick(this.paint) });
        if (R() < 0.34) {
          this.put('campfire', u + 5, v + 4.4, R.range(0, 360));
          this.folk(R.int(3, 6), (i) => [
            u + 5 + Math.sin(i * 0.9) * 2.4,
            v + 4.4 + Math.cos(i * 0.9) * 2.4,
            i * 51 + 180,
            R() < 0.3 ? 1 : 0,
          ]);
        } else if (R() < 0.4) this.knot(u + 4.6, v, 3, 0.9);
      }
    this.camp(-116, -282, -66, -218, 3, 8, 34, ['belltent', 'pute', 'gazebo', 'p4wd'], 6);
    for (let i = 0; i < 12; i++) this.put('loo', -112, -200 + i * 1.5, 90, 1, { tint: this.loo[1 + (i % 2)] });
    for (const [u, v, a] of [
      [-112, -150, -90],
      [-230, -140, 90],
      [-112, -104, 200],
    ])
      if (this.open(u, v, 1.5)) this.put('lightmast', u, v, a);
  }
  /** Southwest: the lot. */
  parking() {
    const R = this.R,
      kinds = ['pute', 'pute', 'pute', 'pwagon', 'p4wd', 'p4wd', 'pvan'];
    this.lot(-226, 112, -14, 272, false, 0.9, kinds, 5);
    for (const [u, v, a] of [
      [-112, 120, 90],
      [-112, 200, 90],
      [-4.6, 150, -90],
      [-4.6, 220, -90],
    ])
      if (this.open(u, v, 0.5)) this.put('lightmast', u, v, a);
    for (let u = -210; u < -20; u += 16) this.put('feather', u, 107, 0, 1.2, { tint: this.pick(this.flag) });
    this.walk([-200, 106], [-20, 106], [-20, 108], [-200, 108]);
    void R;
  }
  /** Aspens in October colors wherever nobody has put anything. */
  trees() {
    const R = this.R;
    this.scatter(
      300,
      -292,
      -292,
      292,
      292,
      6,
      (u, v) => this.put('aspen', u, v, R.range(0, 360), R.range(0.75, 1.25)),
      (u, v) => {
        const d = Math.hypot(u, v);
        return d < 294 && d > 100 && this.open(u, v, 6) && !this.taken(u, v, 3) && !this.inside(u, v);
      },
    );
  }
  /** In one of the blocks where trees would only be in the way? */
  inside(u, v) {
    return this.plans.some(([k, a, b, c, d]) => k !== 'lawn' && u > a - 2 && u < c + 2 && v > b - 2 && v < d + 2);
  }
  heaven() {
    for (const [u, v, h] of [
      [-240, -60, 74],
      [-150, 190, 96],
      [180, 215, 82],
      [285, 110, 104],
      [250, -190, 90],
      [20, -262, 120],
      [-90, -260, 100],
      [-286, 90, 130],
    ])
      this.balloon(u, v, h);
    for (const [u, v, s] of [
      [-248, 128, 0.95],
      [-262, 34, 1],
      [-252, -34, 0.9],
    ])
      if (this.open(u, v, 8) && !this.taken(u, v, 6)) this.balloon(u, v, 0, s);
    this.sky({
      blimp: ['blimp', 70, 92, -60, 1],
      works: [68, 290],
      beams: [
        [44, 17, 270, 1, 0.6, 0.3, 0.75, 0.5],
        [93, 17, 270, 0.6, 0.8, 1, 0.75, -0.46],
        [56, 20, 272, 1, 0.75, 0.3, 0.6, 0.62],
        [81, 20, 272, 1, 0.45, 0.25, 0.6, -0.58],
        [231, 12, -84, 1, 0.5, 0.3, 0.8, 0.7],
        [150, 46, 58, 1, 0.8, 0.4, 1.1, 0.4],
        [222, 2, 0, 1, 0.8, 0.5, 0.4, 0.3],
        [-168, 8, 56, 0.6, 0.85, 1, 0.8, -0.5],
      ],
    });
  }
}
