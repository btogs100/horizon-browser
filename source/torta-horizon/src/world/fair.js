// Festival Mediodía: what stands where. The ground has streets of its own, and every block between them is packed with something else.
// u runs along the road through the festival (roughly east), v away from it (roughly south); the avenue with the sawdust carpet is u = 0.
import { FairKit, dye, N, S, E, W, D } from './fairkit.js';
import { addInfo, lamp, WARM, GOLD, PINK, COOL } from './fair-info.js';
import { Wheel, DropTower, Swing, Boat, Cups, Bumpers, Carousel, Slide } from './rides.js';
import { Sparks, Lanterns } from '../render/sparkle.js';

const { truck, stall } = addInfo;
addInfo({
  sunstage: {
    boxes: [
      [0, 0, 19.2, 7.7],
      [21.1, 3.4, 4.2, 3],
      [-21.1, 3.4, 4.2, 3],
    ],
    h: 22,
    far: 3600,
    glow: [
      lamp(30, [1, 0.62, 0.25], 1, 0, 14),
      lamp(22, PINK, 0.8, -17, 14),
      lamp(22, COOL, 0.8, 17, 14),
      lamp(24, GOLD, 0.7, 0, 34),
    ],
  },
  brassstage: { boxes: [[0, 0, 11, 4.2]], h: 10, far: 2000, glow: [lamp(20, WARM, 0.9, 0, 9), lamp(16, PINK, 0.7, 0, 20)] },
  ring: {
    boxes: [[0, 0, 4.3, 4.3]],
    circles: [
      [5.4, 5.4, 0.4],
      [-5.4, 5.4, 0.4],
      [5.4, -5.4, 0.4],
      [-5.4, -5.4, 0.4],
    ],
    h: 7,
    far: 1400,
    glow: [lamp(18, [1, 0.96, 0.86], 1)],
  },
  castillo: { r: 1.6, h: 17, far: 2200, glow: [lamp(18, [1, 0.6, 0.3], 0.8)] },
  pinwheel: { far: 1200 },
  starpinata: { far: 1600 },
  gantry: {
    circles: [
      [6.4, 0, 1.3],
      [-6.4, 0, 1.3],
    ],
    h: 12,
    far: 1600,
    glow: [lamp(14, GOLD, 0.8)],
  },
  ighead: { far: 1800 },
  igcar: { far: 1800 },
  igtail: { far: 1800 },
  float1: { boxes: [[0, 0, 1.9, 4]], h: 6, far: 1500, glow: [lamp(11, PINK, 0.8)] },
  float2: { boxes: [[0, 0, 1.9, 4]], h: 7, far: 1500, glow: [lamp(11, COOL, 0.8)] },
  float3: { boxes: [[0, 0, 1.9, 4]], h: 6, far: 1500, glow: [lamp(11, GOLD, 0.8)] },
  trucktorta: truck(),
  trucktaco: truck([[1.6, 3.2, 0, 1.2, 0.6]]),
  truckpaleta: truck(),
  truckelote: truck([[1.6, 3.2, 0, 1.2, 0.6]]),
  aguas: stall(GOLD),
  churros: stall(GOLD, [[-0.9, 1.3, 1.1, 1.2, 0.5]]),
  fruit: stall(),
  pots: stall(),
  cloth: stall(),
  flowers: stall(PINK),
  masks: stall(PINK),
  pinatas: stall(PINK),
  longtorta: { boxes: [[0, 0, 0.8, 3]], h: 1.7, far: 800 },
  picado: {
    circles: [
      [8.5, 0, 0.1],
      [-8.5, 0, 0.1],
    ],
    h: 6,
    far: 800,
    glow: [lamp(11, GOLD, 0.4)],
  },
  picadoline: { far: 600, glow: [lamp(8, GOLD, 0.3)] },
  flowerarch: {
    circles: [
      [4.7, 0, 0.4],
      [-4.7, 0, 0.4],
    ],
    h: 6,
    far: 1300,
    glow: [lamp(9, GOLD, 0.7)],
  },
  agave: { r: 0.6, h: 1.4, far: 420 },
  organ: { r: 0.85, h: 3, far: 700 },
  kite: { far: 1800 },
});

const STREET = ['fruit', 'pots', 'cloth', 'flowers', 'masks', 'pinatas'];
const MARKET = [...STREET.map((k) => [k, 1]), ['stall', 0.7]],
  FOOD = [
    ['tstand', 3],
    ['trucktorta', 1.6],
    ['trucktaco', 1.8],
    ['truckelote', 1.2],
    ['truckpaleta', 1.2],
    ['churros', 1.8],
    ['aguas', 1.8],
    ['grill', 1.2],
    ['truckcoffee', 0.7],
  ],
  GAMES = [
    ['game', 6],
    ['striker', 1.8],
    ['duckpond', 1.6],
    ['prizes', 1.2],
    ['pinatas', 1],
    ['churros', 1],
    ['aguas', 0.8],
    ['ticketbooth', 0.6],
  ];
const m = [3.9, 3.6];
const LOOK = {
  at: [620, 830, 18.36],
  flat: [620, 830, 330],
  seed: 5150,
  cloth: ['#f05d8a', '#f2b134', '#1b9a92', '#d8412f', '#8fb339', '#ef7d2b', '#62bcd6', '#7a3f8f', '#f8cf3a'],
  flag: ['#d8412f', '#f2b134', '#1b9a92', '#f05d8a', '#8fb339', '#ef7d2b'],
  tent: ['#1b9a92', '#62bcd6', '#ef7d2b', '#d8412f', '#f2b134', '#f05d8a', '#9aa0a2', '#7a3f8f', '#e4cfa0'],
  paint: [
    '#f4f1e8',
    '#b93a2c',
    '#2f6f9a',
    '#e0a92b',
    '#3f7d6a',
    '#8c9196',
    '#ef7d2b',
    '#2b2a30',
    '#7fc4d6',
    '#d2b98a',
    '#7a2f2a',
    '#e7a6b4',
  ],
  box: ['#b4562e', '#14605c', '#e0a92b', '#2b6fb3', '#9aa0a2', '#d8412f'],
  shade: ['#1b9a92', '#14605c', '#b93a2c', '#7a3f8f'],
  loo: ['#2b8fb5', '#1b9a92', '#e0a92b'],
  paints: { carobase: '#f05d8a', bumperhall: '#1b9a92' },
  size: {
    fruit: [4.5, 3.6],
    pots: [4.5, 3.6],
    cloth: [4.5, 3.6],
    flowers: [4.5, 3.6],
    masks: [4.5, 3.6],
    pinatas: [4.5, 3.6],
    aguas: [4.5, 3.6],
    churros: [4.5, 3.6],
    tstand: [5.0, 2.6],
    trucktorta: [8.6, 3.4],
    trucktaco: [8.6, 3.4],
    truckpaleta: [8.6, 3.4],
    truckelote: [8.6, 3.4],
    truckcoffee: [8.6, 3.4],
    agave: m,
  },
  old: { tstand: 'stand' },
  floor: [
    [0.66, 0.24, 0.02],
    [0.74, 0.42, 0.03],
  ],
  works: ['#ff6f8f', '#ffd257', '#7ff0dc', '#ff9d3c', '#9be08a', '#fff3d0'],
};
/** The picture walls: pink, orange, teal, plum, yellow. */
export const SCREENS = [
  [0.84, 0.1, 0.26],
  [1.0, 0.36, 0.04],
  [0.01, 0.34, 0.31],
  [0.2, 0.05, 0.3],
  [0.98, 0.6, 0.06],
];

export class Fair extends FairKit {
  constructor(P, props, F, lights) {
    super(P, props, lights, LOOK);
    this.F = F;
    this.streets();
    this.avenue();
    this.plaza();
    this.stage();
    this.market();
    this.court();
    this.brass();
    this.lucha();
    this.cars_();
    this.alley();
    this.parade();
    this.fireworks();
    this.funpark();
    this.meadow();
    this.bigTorta();
    this.north();
    this.heaven();
    this.finish();
  }
  /** Lanes between the blocks, with paper and lamps overhead. */
  streets() {
    const over = ['picado', 'festoon', 'picado', 'bunting'],
      o = { kind: 'cobble', over, half: 4, size: 0.56 };
    this.lane(-246, -9, 248, -9, { ...o, half: 4.4, size: 0.6, step: 12 });
    this.lane(-94, -3, -94, 268, o);
    this.lane(94, -3, 94, 256, o);
    this.lane(-190, 95.6, -26, 95.6, o);
    this.lane(26, 95.6, 90, 95.6, o);
    this.lane(-190, 176, -34, 176, o);
    this.lane(34, 176, 236, 176, o);
    this.lane(-192, -3, -192, 176, { ...o, half: 3.6, size: 0.5 });
    this.lane(-258, 2, -258, 44, { ...o, half: 3.6, over: null });
    for (const [u, v] of [
      [-94, -9],
      [94, -9],
      [-94, 176],
      [94, 176],
      [-192, -9],
    ])
      this.put('waysign', u + 5.2, v + 5.2, this.R.range(0, 360));
    this.walk([-240, -12], [240, -12], [240, -6], [-240, -6]);
    for (const u of [-94, 94]) this.walk([u - 2.6, 0], [u + 2.6, 0], [u + 2.6, 250], [u - 2.6, 250]);
    this.walk([-188, 93], [-30, 93], [-30, 98], [-188, 98]);
    this.walk([-188, 174], [-38, 174], [-38, 178], [-188, 178]);
    this.walk([38, 174], [232, 174], [232, 178], [38, 178]);
  }
  /** From the road to the plaza: the carpet, arches of marigolds, cars to look at, stalls on both sides. */
  avenue() {
    const R = this.R;
    this.lanes.push([0, -16, 0, 100, 9.4]);
    this.floor('cobble', -10.5, -14, 10.5, 96, 1);
    for (const v of [14, 52, 93]) this.put('flowerarch', 0, v, S, 1.92);
    for (let v = 21; v < 92; v += 7.6)
      if (Math.abs(v - 52) > 3) this.put('picado', 0, v, S, 1.13, { tint: this.pick(this.flag), ghost: 1 });
    for (const k of [1, -1])
      for (let v = 1; v < 95; v += 7.8) {
        const t = Math.round(v) % 2 ? 'agave' : 'flag';
        this.put(t, k * 10.9, v, 30, t === 'flag' ? 1.2 : 1, { tint: this.pick(this.flag) });
      }
    this.walk([-9.6, 20], [-9.6, 94], [-10.2, 94], [-10.2, 20]);
    this.walk([9.6, 20], [9.6, 94], [10.2, 94], [10.2, 20]);
    for (const [u, v] of [
      [-9.9, 26],
      [9.8, 36],
      [-9.8, 60],
      [9.9, 76],
      [9.6, 20],
      [-9.6, 84],
    ])
      this.knot(u, v, R.int(3, 5), 0.8);
    this.flags(-236, -17.6, -14, -17.6, 9);
    this.flags(14, -17.6, 236, -17.6, 9);
  }
  /** A flower of 46 meters, painted on the ground, with the bandstand in its heart and the show cars on its petals. */
  plaza() {
    const c = 119,
      R = this.R;
    this.floor('tiles', -27, c - 25, 27, c + 25, 1.2);
    this.floor('flower', -24, c - 24, 24, c + 24, 0.3, [0, c]);
    this.old('kiosk', 0, c, S, 0.95);
    this.lamp(0, c, 20, [1, 0.68, 0.34], 1);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * 45;
      this.put('lampline', Math.sin(a * D) * 11.6, c + Math.cos(a * D) * 11.6, a + 90, 1);
      this.put('flag', Math.sin(a * D) * 18.4, c + Math.cos(a * D) * 18.4, 30, 1.25, { tint: this.flag[i % 6] });
    }
    const spots = [42, 64, 86, 108, 130, -42, -64, -86, -108, -130];
    this.F.cars.slice(0, spots.length).forEach(([id, team = -1], i) => {
      const a = spots[i] * D,
        [x, z] = this.w(Math.sin(a) * 19.6, c + Math.cos(a) * 19.6);
      this.cars.push([x, z, spots[i] + 180 + 24 + this.rot, id, team]);
      if (i % 2) this.knot(Math.sin(a + 0.19) * 21.4, c + Math.cos(a + 0.19) * 21.4, 3);
      this.put('feather', Math.sin(a + 0.19) * 23.4, c + Math.cos(a + 0.19) * 23.4, spots[i], 1.05, { tint: this.flag[i % 6] });
    });
    for (const [u, v] of [
      [-6, c - 9],
      [8, c + 7],
      [-8, c + 8],
      [7, c - 8],
    ])
      this.knot(u, v, R.int(3, 6));
    this.around(0, c, 6.6, 26, 0.35);
    const ringOf = (r) =>
      Array.from({ length: 12 }, (_, i) => [Math.sin((i / 12) * 6.283) * r, c + Math.cos((i / 12) * 6.283) * r]);
    this.walk(...ringOf(9.4));
    this.walk(...ringOf(15));
    this.walk(...ringOf(25));
    for (const k of [1, -1]) {
      this.put('organ', k * 26.4, c - 17, 0, 1.2);
      this.put('organ', k * 26.4, c + 17, 90, 1.1);
      for (let i = 0; i < 3; i++) this.put('agave', k * 26.4, c - 9 + i * 9, 0, 1.15, { tint: this.cloth[i] });
    }
  }
  /** The main stage at the end of everything, and a sea of people in front of it. */
  stage() {
    const v1 = 302,
      R = this.R;
    this.floor('dust', -33, 146, 33, 293, 4);
    const s = this.put('sunstage', 0, v1, N);
    this.stageAt = [s.x, this.y, s.z];
    this.fence('barrier', -25, v1 - 11.4, 25, v1 - 11.4, 2.5);
    this.audience(0, v1 - 12.8, S, 50, 126, 1750, {
      wide: 8,
      ok: (u, v) => {
        if (Math.abs(u) < 5 && v > 226 && v < 236) return false;
        if (Math.hypot(Math.abs(u) - 21, v - 254) < 3 || Math.hypot(Math.abs(u) - 21, v - 206) < 3) return false;
        return true;
      },
    });
    this.put('mixer', 0, 231, S, 1, { tint: dye('#14605c') });
    for (const k of [1, -1]) {
      this.put('speakers', k * 21, 254, N);
      this.put('speakers', k * 21, 206, N);
      this.put('lightmast', k * 31, 246, k > 0 ? -90 : 90);
      this.put('screen', k * 30.4, 220, 180 + k * 24, 1);
      for (let i = 0; i < 9; i++)
        this.put('flag', k * 32.6, 152 + i * 15, 30, 1.25, { tint: this.flag[(i + (k > 0 ? 3 : 0)) % 6] });
    }
    for (let i = 0; i < 4; i++) this.put('picado', 0, 152 + i * 9, S, 2.1, { ghost: 1, tint: this.pick(this.flag) });
    for (const [u, v, c] of [
      [-16, v1 - 24, [1, 0.35, 0.5]],
      [16, v1 - 24, [0.3, 0.85, 0.8]],
      [0, v1 - 44, [1, 0.62, 0.25]],
      [-14, 224, [0.7, 0.35, 1]],
      [14, 224, [1, 0.5, 0.3]],
    ])
      this.lamp(u, v, 26, c);
    // behind the curtain: trucks, boxes, cables
    for (let i = 0; i < 6; i++) this.put('semi', -46 - i * 5, 284 - i * 2, 20, 1, { tint: this.pick(this.paint) });
    for (let i = 0; i < 6; i++) this.put('pvan', 40 + i * 3, 296 - i * 1.2, -10, 1, { tint: this.pick(this.paint) });
    for (let i = 0; i < 4; i++) this.put('genset', 38 + i * 4.6, 284, 90);
    for (let i = 0; i < 12; i++)
      this.put('loo', -36.4 + (i % 2) * -1.3, 268 + (i >> 1) * 1.6, i % 2 ? -90 : 90, 1, { tint: this.loo[0] });
    void R;
  }
  /** West of the avenue: fruit, pots, cloth, flowers, masks. Four double rows with shade over every lane. */
  market() {
    const b = [-89.4, -2.6, -11.8, 91];
    this.floor('tiles', b[0], b[1], b[2], b[3], 1);
    this.front(b, { n: MARKET, w: MARKET, e: MARKET, s: [...MARKET, ...FOOD] }, { queue: 0.9, corner: 1 });
    for (let i = 0; i < 4; i++) {
      const u = -74.2 + i * 15;
      this.row(MARKET, u - 3.8, 84.6, u - 3.8, 5, W, { queue: 0.7 });
      this.row(MARKET, u + 3.8, 5, u + 3.8, 84.6, E, { queue: 0.7 });
    }
    // rows stand back to back, 3.8 m on both sides of their middle line, so the lanes between them are 7.4 m wide
    for (let i = 0; i < 5; i++) {
      const u = -81.7 + i * 15;
      for (let v = 7, k = 0; v < 86; v += 4.6, k++) this.put(k % 3 === 2 ? 'lampline' : 'picadoline', u, v, S, 0.7);
      this.walk([u - 1.5, 4], [u + 1.5, 4], [u + 1.5, 86], [u - 1.5, 86]);
      for (let v = 12 + i * 3; v < 84; v += 15) this.knot(u, v, 4, 0.8);
    }
  }
  /** The torta court: the longest torta of the coast, and tables for everybody who would like a slice. */
  court() {
    const b = [-89.4, 100.4, -30, 171.4],
      [u0, v0, u1, v1] = b,
      c = (u0 + u1) / 2;
    this.floor('tiles', u0, v0, u1, v1, 1);
    this.front(
      b,
      {
        n: FOOD,
        w: FOOD,
        s: FOOD,
        e: [
          ['tstand', 2],
          ['churros', 1],
          ['aguas', 1],
        ],
      },
      { queue: 1.2, corner: 2 },
    );
    for (let i = 0; i < 7; i++) {
      const v = v0 + 14.4 + i * 6;
      this.put('longtorta', c, v, S, 1, { tint: this.cloth[i % 9] });
      this.folk(5, (k) => [c + (k % 2 ? 1.7 : -1.7), v - 2.2 + k * 1.05, k % 2 ? -90 : 90, this.R() < 0.25 ? 1 : 0]);
    }
    this.tables('longtable', u0 + 9, v0 + 10.4, u1 - 9, v1 - 9, 3.7, 6.4, 0.9, (u) => Math.abs(u - c) > 4.4);
    this.put('bar', c, v0 + 8.4, N, 1, { tint: this.cloth[1] });
    for (let v = v0 + 11; v < v1 - 7; v += 7.4)
      for (const k of [-15, 15])
        this.put(Math.round(v) % 2 ? 'picado' : 'festoon', c + k, v, S, 0.86, { tint: this.pick(this.flag) });
    this.walk([u0 + 7, v0 + 7], [u1 - 7, v0 + 7], [u1 - 7, v1 - 7], [u0 + 7, v1 - 7]);
  }
  /** Brass: a small stage, a dance floor and a great deal of noise. */
  brass() {
    const b = [-89.4, 180.6, -38, 262],
      [u0, v0, u1, v1] = b,
      c = (u0 + u1) / 2;
    this.floor('dust', u0 + 1, v0 + 8, u1 - 1, v1, 2);
    this.floor('planks', c - 14, v1 - 32, c + 14, v1 - 13, 0.2);
    this.put('brassstage', c, v1 - 6, N);
    // couples on the dance floor
    for (let i = 0; i < 26; i++) {
      const u = c - 12 + (i % 7) * 4 + this.R.range(-0.8, 0.8),
        v = v1 - 30 + Math.floor(i / 7) * 4.4 + this.R.range(-0.8, 0.8),
        a = this.R.range(0, 360);
      this.folk(2, (k) => [
        u + Math.sin((a + k * 180) * D) * 0.34,
        v + Math.cos((a + k * 180) * D) * 0.34,
        a + k * 180 + 180,
        k ? 2 : 1,
      ]);
    }
    for (const k of [1, -1]) for (let i = 0; i < 3; i++) this.put('festoon', c + k * 7, v1 - 30 + i * 7, S, 0.82);
    this.audience(c, v1 - 34, S, 36, 20, 170);
    this.front(
      [u0, v0, u1, v0 + 44],
      {
        n: FOOD,
        w: GAMES,
        e: [
          ['tstand', 1],
          ['aguas', 1],
          ['churros', 1],
          ['truckpaleta', 1],
        ],
      },
      { queue: 1, corner: 2 },
    );
    this.tables('eating', u0 + 8, v0 + 9, u1 - 8, v0 + 20, 4.8, 5, 0.85);
    for (let v = v0 + 48; v < v1; v += 9) this.put('flag', u0 + 1, v, 30, 1.2, { tint: this.pick(this.flag) });
    this.row(FOOD, u0 + 0.6, v0 + 48, u0 + 0.6, v1, W, { queue: 0.8 });
  }
  /** Lucha: two heroes, four grandstands, everybody has an opinion. */
  lucha() {
    const b = [-187.6, -2.6, -98.6, 91],
      c = [-143, 45];
    this.floor('straw', b[0] + 1, b[1] + 1, b[2] - 1, b[3] - 1, 2);
    this.floor('stripes', c[0] - 18, c[1] - 18, c[0] + 18, c[1] + 18, 1);
    this.put('ring', ...c, S);
    for (const k of [-6.4, 6.4]) {
      this.seats(c[0] + k, c[1] - 14.5, S, 52);
      this.seats(c[0] + k, c[1] + 14.5, N, 52);
      this.seats(c[0] - 14.5, c[1] + k, E, 52);
      this.seats(c[0] + 14.5, c[1] + k, W, 52);
    }
    for (let i = 0; i < 70; i++) {
      const s = i % 4,
        o = this.R.range(-7, 7),
        d = this.R.range(7.4, 9.8);
      this.folk(1, () =>
        s < 2
          ? [c[0] + o, c[1] + (s ? d : -d), s ? 180 : 0, this.R() < 0.6 ? 2 : 1]
          : [c[0] + (s > 2 ? d : -d), c[1] + o, s > 2 ? -90 : 90, this.R() < 0.6 ? 2 : 1],
      );
    }
    this.front(
      b,
      {
        n: GAMES,
        e: [
          ['masks', 2],
          ['tstand', 1],
          ['churros', 1],
          ['aguas', 1],
          ['trucktaco', 0.8],
        ],
        s: FOOD,
        w: GAMES,
      },
      { queue: 1, corner: 2 },
    );
    for (const [a, d] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      this.put('screen', c[0] + a * 21.5, c[1] + d * 21.5, Math.atan2(-a, -d) / D, 0.7);
      this.put('lightmast', c[0] + a * 34, c[1] + d * 34, Math.atan2(-a, -d) / D);
    }
    this.front(
      [c[0] - 27.5, c[1] - 27.5, c[0] + 27.5, c[1] + 27.5],
      { n: FOOD, s: GAMES, w: MARKET, e: [...MARKET, ['masks', 3]] },
      { queue: 0.9, corner: 5 },
    );
    for (const k of [1, -1])
      for (let i = 0; i < 5; i++) {
        this.put(i % 2 ? 'picado' : 'festoon', c[0] - 28 + i * 14, c[1] + k * 33, E, 0.6, { tint: this.pick(this.flag) });
        this.put(i % 2 ? 'festoon' : 'picado', c[0] + k * 33, c[1] - 28 + i * 14, S, 0.6, { tint: this.pick(this.flag) });
      }
    this.scatter(
      40,
      b[0] + 7,
      b[1] + 7,
      b[2] - 7,
      b[3] - 7,
      4.6,
      (u, v, i) => {
        if (i % 4 === 0) this.put('eating', u, v, this.R.range(0, 90), 1, { tint: this.pick(this.cloth) });
        else if (i % 4 === 1) this.put('feather', u, v, this.R.range(0, 360), 1.1, { tint: this.pick(this.flag) });
        else this.knot(u, v, this.R.int(3, 6));
      },
      (u, v) => Math.max(Math.abs(u - c[0]), Math.abs(v - c[1])) > 29 && !this.taken(u, v, 1.5),
    );
    this.walk([b[0] + 7, b[1] + 7], [b[2] - 7, b[1] + 7], [b[2] - 7, b[3] - 7], [b[0] + 7, b[3] - 7]);
  }
  /** Tire smoke with a grandstand: drive in. */
  cars_() {
    this.arena(-187, 101, -100, 171, { gate: 'e', seats: ['n', 's', 'w'] });
    this.flags(-98.6, 104, -98.6, 128, 8);
    this.flags(-98.6, 146, -98.6, 170, 8);
  }
  /** East of the avenue: rings, ducks, hammers and prizes that do not fit into any car. */
  alley() {
    const b = [11.8, -2.6, 89.4, 91];
    this.floor('straw', ...b, 1.2);
    this.front(b, { n: GAMES, w: [...MARKET, ['game', 2]], e: GAMES, s: FOOD }, { queue: 1, corner: 1 });
    for (let i = 0; i < 4; i++) {
      const u = 28.6 + i * 14.6;
      this.row(GAMES, u - 3.8, 84, u - 3.8, 6, W, { queue: 0.8 });
      this.row(GAMES, u + 3.8, 6, u + 3.8, 84, E, { queue: 0.8 });
    }
    for (let i = 0; i < 5; i++) {
      const u = 21 + i * 14.9;
      for (let v = 8, k = 0; v < 86; v += 5.6, k++) this.put(k % 2 ? 'lampline' : 'picadoline', u, v, S, 0.66);
      this.walk([u - 1.2, 4], [u + 1.2, 4], [u + 1.2, 86], [u - 1.2, 86]);
      for (let v = 14 + i * 3; v < 84; v += 15) this.knot(u, v, 4, 0.8);
    }
  }
  /** Marigolds by the thousand, and animals that nobody has ever seen, on their wagons. */
  parade() {
    const b = [30, 100.4, 89.4, 171.4],
      [u0, v0, u1, v1] = b,
      c = (u0 + u1) / 2;
    for (const [a, d] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ])
      this.floor('blooms', u0 + 6 + a * 27, v0 + 6 + d * 33, u0 + 27 + a * 27, v0 + 27 + d * 33, 0.5);
    const at = [
      [c - 13.6, v0 + 16.5, 'float1', 90],
      [c + 13.6, v0 + 16.5, 'float2', -90],
      [c - 13.6, v0 + 49.5, 'float3', 90],
      [c + 13.6, v0 + 49.5, 'float1', -90],
    ];
    at.forEach(([u, v, t, a], i) => {
      this.put(t, u, v, a + (i % 2 ? 24 : -24), 1.25, { tint: this.cloth[(i * 2 + 2) % 9] });
      this.folk(18, (k) => {
        const q = this.R.range(0, 6.283),
          d = this.R.range(11.6, 13);
        void k;
        return [u + Math.sin(q) * d, v + Math.cos(q) * d, q / D + 180, this.R() < 0.4 ? 1 : 0];
      });
    });
    for (const k of [-1, 0, 1]) this.put('flowerarch', c, v0 + 33 + k * 26, S, 0.8);
    for (const k of [-1, 1]) this.put('flowerarch', c + k * 20, v0 + 33, E, 0.72);
    this.front(b, { n: [...MARKET, ['churros', 1]], e: FOOD, s: FOOD }, { queue: 0.9, corner: 2 });
    this.walk([c - 1.6, v0 + 5], [c + 1.6, v0 + 5], [c + 1.6, v1 - 5], [c - 1.6, v1 - 5]);
    this.walk([u0 + 4, v0 + 31.6], [u1 - 5, v0 + 31.6], [u1 - 5, v0 + 34.4], [u0 + 4, v0 + 34.4]);
    for (let i = 0; i < 6; i++) this.put('organ', u0 + 2.4, v0 + 8 + i * 11, i * 50, 1);
    for (let i = 0; i < 5; i++) this.put('agave', u0 + 2.2, v0 + 13 + i * 11, 0, 1, { tint: this.cloth[i] });
  }
  /** The fire tower with its wheels, and a star that has to come down. */
  fireworks() {
    const b = [38, 180.6, 89.4, 262],
      [u0, v0, u1, v1] = b,
      c = (u0 + u1) / 2,
      z = v1 - 24;
    this.floor('dust', u0 + 1, v0 + 6, u1 - 1, v1, 2);
    this.put('castillo', c, z, N);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.283;
      this.put('barrier', c + Math.sin(a) * 11.4, z + Math.cos(a) * 11.4, a / D, 1.4);
    }
    this.around(c, z, 12.4, 90, 0.5);
    this.around(c, z, 14.6, 110, 0.4);
    this.around(c, z, 17.4, 60, 0.3);
    const P = [
      [-3.3, 4.6],
      [3.3, 4.6],
      [-2.9, 8.6],
      [2.9, 8.6],
      [-2.4, 12.4],
      [2.4, 12.4],
      [0, 15.4],
    ];
    this.gadget(
      P.map(() => ['pinwheel', {}]),
      c,
      z,
      N,
      (g, t) =>
        g.p.forEach((p, i) => {
          g.at(p, P[i][0], P[i][1], 1.3);
          p.roll = t * (i % 2 ? 1.6 : -1.6) + i;
        }),
    );
    const [x, y] = this.w(c, z);
    this.sparks = new Sparks(
      this.e.scene,
      P.map(([u, h], i) => {
        const a = (N + this.rot) * D;
        return [
          x + u * Math.cos(a) + 1.3 * Math.sin(a),
          this.y + h,
          y - u * Math.sin(a) + 1.3 * Math.cos(a),
          a,
          1.7,
          i % 2 ? 1.1 : -1.1,
          ['#ffd257', '#ff9d3c', '#ff6f8f', '#7ff0dc'][i % 4],
        ];
      }),
    );
    // the star: whoever hits it may keep what falls out
    const s = v0 + 22;
    this.put('gantry', c, s, S);
    this.gadget([['starpinata', {}]], c, s, S, (g, t) => {
      g.at(g.p[0], 0, 11.2, 0);
      g.p[0].roll = Math.sin(t * 1.1) * 0.24;
      g.p[0].pitch = Math.sin(t * 0.83 + 1) * 0.2;
      g.p[0].yaw = g.yaw + Math.sin(t * 0.3) * 1.4;
    });
    this.around(c, s, 6.6, 54, 0.6);
    this.front(
      [u0, v0, u1, v1],
      {
        n: FOOD,
        e: [...GAMES, ['pinatas', 3]],
        w: [
          ['pinatas', 2],
          ['churros', 1],
          ['aguas', 1],
          ['tstand', 1],
        ],
      },
      { queue: 1, corner: 2 },
    );
    for (const k of [1, -1]) {
      this.put('screen', c + k * 17, s + 2, 180 + k * 20, 0.7);
      this.island(c + k * 15, s + 14, [...MARKET, ['churros', 2], ['aguas', 2]], { yaw: 90 });
      for (let i = 0; i < 5; i++) this.knot(c + k * this.R.range(6, 20), s + this.R.range(6, 22), this.R.int(3, 6));
    }
  }
  /** Everything that spins, drops, swings or screams. */
  funpark() {
    const u0 = 99,
      v0 = -2.6,
      u1 = 250,
      v1 = 170,
      R = this.R,
      { props } = this;
    this.floor('chips', u0, v0, u1, v1, 2);
    this.ride(Wheel, 'wheelbase', 176, 130, N);
    this.ride(DropTower, 'droptower', 126, 34, N);
    this.ride(Swing, 'swingpole', 162, 36, N);
    this.ride(Boat, 'boatframe', 203, 30, N);
    this.ride(Cups, 'cupbase', 133, 74, N);
    this.ride(Bumpers, 'bumperhall', 204, 70, N);
    this.ride(Carousel, 'carobase', 168, 82, N);
    const sl = this.put('slide', 126, 122, N, 1, { tint: this.cloth[1] });
    this.rides.push(new Slide(props, sl.x, this.y, sl.z, sl.yaw, this.cloth));
    this.rollercoaster(
      [
        [241, 2.0, 74],
        [241, 2.1, 56],
        [241, 6, 42],
        [240.4, 15, 26],
        [237, 24.5, 12],
        [229, 29, 3.5],
        [215, 26, 2.2],
        [199, 11, 2],
        [184, 6, 2.2],
        [168, 12.5, 2.2],
        [152, 15.5, 2.2],
        [136, 10, 2.4],
        [120, 6, 4.4],
        [109, 10, 13],
        [105.4, 13.4, 28],
        [105, 8, 43],
        [105, 5, 57],
        [105, 9.5, 73],
        [105.4, 11.4, 88],
        [106.6, 7.5, 102],
        [108, 5.6, 115],
        [109, 8.6, 130],
        [113, 11.2, 146],
        [123, 12.2, 157],
        [139, 10.2, 162.4],
        [157, 8, 163.4],
        [175, 10.2, 163],
        [193, 11.0, 161],
        [206, 9.3, 153],
        [211.6, 7.8, 139],
        [217, 8.8, 125],
        [229, 9.0, 115],
        [238.6, 7.4, 106],
        [241, 4.8, 97],
        [241, 2.6, 87],
      ],
      'station',
      [241, 72, N],
      {
        lift: [1, 5],
        train: ['ighead', 'igcar', 'igcar', 'igcar', 'igcar', 'igtail'],
        colors: { rail: [0.95, 0.72, 0.2], spine: [0.9, 0.36, 0.5], post: [0.2, 0.56, 0.52] },
      },
    );
    for (const [u, v, n] of [
      [126, 24, 14],
      [162, 22, 14],
      [203, 21, 12],
      [133, 61, 12],
      [204, 57, 12],
      [168, 71, 14],
      [126, 106, 12],
      [176, 118, 18],
      [233, 72, 14],
    ])
      this.waiting(u, v, n);
    this.front([u0, v0, 234, v1], { n: [...GAMES, ...FOOD], w: GAMES }, { queue: 1, corner: 14 });
    for (const [u, v, a, L] of [
      [146, 56, 0, GAMES],
      [
        180,
        50,
        90,
        [
          ['churros', 1],
          ['aguas', 1],
          ['tstand', 2],
          ['grill', 1],
        ],
      ],
      [
        152,
        100,
        0,
        [
          ['churros', 1],
          ['aguas', 1],
          ['tstand', 2],
        ],
      ],
      [190, 100, 90, GAMES],
      [146, 128, 90, GAMES],
      [
        224,
        50,
        0,
        [
          ['churros', 1],
          ['aguas', 1],
          ['tstand', 2],
          ['pinatas', 1],
        ],
      ],
      [150, 148, 0, MARKET],
      [184, 14, 90, MARKET],
      [
        142,
        16,
        90,
        [
          ['churros', 1],
          ['aguas', 1],
          ['masks', 1],
        ],
      ],
      [222, 98, 90, MARKET],
    ])
      this.island(u, v, L, { yaw: a });
    const inside = [u0 + 12, v0 + 12, u1 - 15, v1 - 12];
    this.scatter(
      50,
      ...inside,
      7.4,
      (u, v, i) => {
        const t = [
          'trucktorta',
          'game',
          'churros',
          'duckpond',
          'striker',
          'eating',
          'aguas',
          'game',
          'truckpaleta',
          'pinatas',
          'bar',
        ][i % 11];
        this.put(t, u, v, R.pick([0, 90, -90, 180]), 1, { tint: this.pick(this.cloth) });
      },
      (u, v) => !this.taken(u, v, 4),
    );
    this.scatter(
      260,
      ...inside,
      3.2,
      (u, v, i) => {
        if (i % 6 === 0) this.put(i % 12 ? 'festoon' : 'picado', u, v, R.pick([0, 90]), 0.7, { tint: this.pick(this.flag) });
        else if (i % 6 === 2) this.put('eating', u, v, R.range(0, 90), 1, { tint: this.pick(this.cloth) });
        else if (i % 6 === 1) this.put(i % 4 ? 'flag' : 'agave', u, v, 30, 1.15, { tint: this.pick(this.flag) });
        else this.knot(u, v, R.int(3, 6));
      },
      (u, v) => !this.taken(u, v, 1.4),
    );
    this.screen(u0 + 2, v1 + 0.4, u1 - 2, v1 + 0.4);
    this.walk([112, 54], [228, 54], [228, 98], [112, 98]);
    this.walk([142, 16], [188, 16], [188, 110], [142, 110]);
    this.walk([114, 90], [150, 90], [150, 150], [114, 150]);
  }
  /** Southeast: kites, balloons, tents on the grass. */
  meadow() {
    const R = this.R;
    this.floor('lawn', 99, 181, 214, 246, 5);
    for (const [u, v, s] of [
      [122, 200, 0.9],
      [152, 212, 1],
      [186, 200, 0.92],
    ])
      this.balloon(u, v, 0, s);
    this.row(FOOD, 100, 181.4, 208, 181.4, N, { queue: 0.9 });
    this.camp(104, 214, 176, 262, 5, 12, 60, ['caravan', 'belltent', 'pute', 'gazebo', 'belltent', 'pwagon'], 5);
    this.scatter(
      40,
      102,
      188,
      214,
      226,
      5,
      (u, v, i) => (i % 2 ? this.knot(u, v, 4) : this.put('eating', u, v, R.range(0, 90), 1, { tint: this.pick(this.cloth) })),
      (u, v) => !this.taken(u, v, 1.8) && this.open(u, v, 2),
    );
    const K = [
      [120, 60, 232, 0.2],
      [150, 78, 222, 1.9],
      [176, 54, 236, 3.1],
      [206, 70, 210, 4.4],
      [134, 92, 246, 5.2],
    ];
    this.gadget(
      K.map((_, i) => ['kite', { tint: this.cloth[i * 2], s: 1.5 }]),
      0,
      0,
      N,
      (g, t) =>
        K.forEach(([u, h, v, k], i) => {
          const p = g.p[i],
            [x, z] = this.w(u + Math.sin(t * 0.5 + k) * 9, v + Math.sin(t * 0.31 + k * 2) * 5);
          p.x = x;
          p.z = z;
          p.y = this.y + h + Math.sin(t * 0.73 + k) * 5;
          p.yaw = g.yaw + Math.sin(t * 0.4 + k) * 0.5;
          p.roll = Math.cos(t * 0.5 + k) * 0.35;
          p.pitch = -0.5;
        }),
      2600,
    );
  }
  /** West: a torta of eighteen meters deserves a garden. Around it tents and cars. */
  bigTorta() {
    const c = [-258, 62],
      R = this.R;
    this.floor('tiles', c[0] - 19, c[1] - 19, c[0] + 19, c[1] + 19, 3);
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) / 14) * 6.283,
        u = c[0] + Math.sin(a) * 17,
        v = c[1] + Math.cos(a) * 17;
      if (Math.abs(a - Math.PI) < 0.3) continue;
      this.put(i % 3 ? 'agave' : 'organ', u, v, i * 30, 1.15, { tint: this.cloth[i % 9] });
      if (i % 3 === 1)
        this.put('flag', c[0] + Math.sin(a + 0.22) * 19, c[1] + Math.cos(a + 0.22) * 19, 30, 1.3, { tint: this.flag[i % 6] });
    }
    this.around(c[0], c[1], 11.6, 36, 0.4);
    this.row(FOOD, -238, 0, -198, 0, N, { queue: 1 });
    this.row([...MARKET, ...FOOD], -198, 6, -198, 92, E, { queue: 0.9 });
    this.tables('eating', -234, 8, -206, 36, 5.2, 5.2, 0.8, (u, v) => this.open(u, v, 3) && !this.taken(u, v, 1.4));
    this.lot(-234, 40, -204, 96, true, 0.9, ['pute', 'pwagon', 'p4wd', 'pvan'], 4);
    this.camp(-292, 92, -198, 168, 7, 16, 80, undefined, 5);
    this.camp(-210, 184, -102, 252, 9, 24, 170, undefined, 5);
    for (const [u, v, a] of [
      [-236, 92, 200],
      [-198, 178, 180],
      [-104, 256, 200],
    ])
      if (this.open(u, v, 2)) this.put('lightmast', u, v, a);
    for (let i = 0; i < 12; i++) this.put('loo', -196.6, 104 + i * 1.5, -90, 1, { tint: this.loo[1 + (i % 2)] });
    void R;
  }
  /** Across the road: one more row of stalls, and behind it cars, tents and caravans. */
  north() {
    const R = this.R,
      v = -42.5;
    for (const [a, b, L] of [
      [-176, -104, [...FOOD, ...MARKET]],
      [-96, -16, [...MARKET, ...FOOD]],
      [16, 92, [...GAMES, ...FOOD]],
      [100, 200, [...FOOD, ...MARKET]],
    ])
      this.row(L, b, v, a, v, S, { queue: 1 });
    for (const [a, b] of [
      [-176, -16],
      [16, 200],
    ]) {
      this.walk([a, v + 2.4], [b, v + 2.4], [b, v + 4], [a, v + 4]);
      this.flags(a, v + 5.4, b, v + 5.4, 11);
    }
    const kinds = ['pute', 'pute', 'pwagon', 'pwagon', 'p4wd', 'pvan'];
    this.lanes.push([0, -32, 0, -290, 4.6]);
    this.floor('dust', -6, -230, 6, -34, 2);
    this.lot(-210, -150, -10, -56, false, 0.9, kinds, 4);
    this.camp(12, -138, 204, -54, 16, 44, 330, undefined, 4);
    for (let i = 0; i < 16; i++) {
      const u = 24 + (i % 8) * 23,
        w = -76 - (i >> 3) * 34;
      if (!this.taken(u, w, 2)) this.put(i % 2 ? 'picado' : 'festoon', u, w, 90 * (i % 2), 0.8, { tint: this.pick(this.flag) });
    }
    // travelers with a house on wheels, in rows as straight as a ruler
    for (let b = -190; b < -146; b += 15)
      for (let u = 16; u < 200; u += 11.8) {
        if (!this.open(u, b, 6) || R() < 0.08) continue;
        this.put('caravan', u, b, R.range(-3, 3), 1, { tint: this.pick(this.cloth) });
        this.put(R.pick(['p4wd', 'pwagon']), u + R.range(-1, 1), b - 5.2, 90 + R.range(-4, 4), 1, {
          tint: this.pick(this.paint),
        });
        if (R() < 0.4) this.knot(u + 1, b + 4, 3, 0.9);
      }
    for (let u = -196; u < -16; u += 6.2)
      if (this.open(u, -176, 10)) this.put('semi', u, -176, S, 1, { tint: this.pick(this.paint) });
    for (let u = -190; u < -20; u += 15) {
      this.put('feather', u, -162, 0, 1.3, { tint: this.pick(this.flag) });
      if (R() < 0.7) this.knot(u + 5, -163 + R.range(-2, 2), 4);
    }
    const M = this.maze(-70, -226, 7, 5, 9.6, 1.5, (u, w, a) => {
      if (this.open(u, w, 2)) this.put('bale', u, w, a + 90 * R.int(0, 2));
    });
    this.put('stall', ...M.at(4, 2), S, 1, { tint: this.cloth[1] });
    this.put('waysign', M.in[0] + 6, M.in[1] + 3, 20);
    this.knot(M.in[0] - 6, M.in[1] + 4, 5, 1.3);
    for (const [u, w, s] of [
      [40, -224, 0.95],
      [78, -236, 1],
      [112, -222, 0.9],
    ])
      this.balloon(u, w, 0, s);
    for (const [u, w, a] of [
      [-212, -60, 90],
      [-110, -154, 180],
      [-12, -54, -45],
      [14, -144, 90],
      [206, -100, -90],
      [8, -196, 90],
    ])
      if (this.open(u, w, 1.5)) this.put('lightmast', u, w, a);
    for (let i = 0; i < 14; i++) this.put('loo', 208, -128 + i * 1.5, 90, 1, { tint: this.loo[1 + (i % 2)] });
    this.walk([-8, -52], [8, -52], [8, -200], [-8, -200]);
    this.walk([-200, -154], [-14, -154], [-14, -156], [-200, -156]);
  }
  /** Balloons, a bread roll on a rope, searchlights, and lanterns that somebody lets go every evening. */
  heaven() {
    for (const [u, v, h] of [
      [-230, -110, 74],
      [-150, 250, 96],
      [70, 290, 82],
      [270, 140, 104],
      [250, -120, 90],
      [-60, -260, 120],
      [130, -250, 100],
      [-310, 40, 130],
    ])
      this.balloon(u, v, h);
    const [x, z] = this.w(0, 119);
    this.lanterns = new Lanterns(this.e.scene, [x, this.y, z], 26, ['#ff9d3c', '#ffb45c', '#ff8a5a', '#ffd257']);
    this.sky({
      blimp: ['blimp', -50, 96, 60, 1],
      works: [0, 318],
      beams: [
        [-24, 17, 298, 0.5, 0.9, 0.9, 0.75, 0.5],
        [24, 17, 298, 1, 0.45, 0.65, 0.75, -0.46],
        [-15, 15, 300, 1, 0.75, 0.3, 0.6, 0.62],
        [15, 15, 300, 1, 0.55, 0.25, 0.6, -0.58],
        [-64, 10, 256, 1, 0.4, 0.6, 0.8, 0.7],
        [126, 46, 34, 1, 0.4, 0.25, 1.1, 0.4],
        [0, 8, 119, 1, 0.8, 0.5, 0.4, 0.3],
        [-143, 8, 45, 0.5, 0.9, 1, 0.8, -0.5],
      ],
    });
  }
}
