// The festival around the long table: what stands where. The table runs along the border, so everything west of it is France and everything
// east of it is Italy. Both sides have streets of their own, and every block between them is packed with something else.
// u runs east, v runs south, both in meters from the middle of the ground; the table is u = 0.
import { FairKit, dye, N, S, E, W, D } from './fairkit.js';
import { addInfo, lamp, WARM, GOLD, PINK, COOL } from './fair-info.js';
import { Wheel, DropTower, Swing, Boat, Cups, Bumpers, Carousel, Slide } from './rides.js';

const { truck, stall } = addInfo,
  arch = (a) => ({
    circles: [
      [a, 0, 0.8],
      [-a, 0, 0.8],
    ],
    h: 7,
    far: 1300,
    glow: [lamp(11, GOLD, 0.7)],
  });
addInfo({
  operastage: {
    boxes: [
      [0, 0, 19.2, 7.7],
      [23.4, 3.4, 4.2, 3],
      [-23.4, 3.4, 4.2, 3],
    ],
    h: 21,
    far: 3600,
    glow: [
      lamp(30, [1, 0.62, 0.34], 1, 0, 14),
      lamp(22, GOLD, 0.8, -17, 14),
      lamp(22, [1, 0.42, 0.34], 0.8, 17, 14),
      lamp(24, GOLD, 0.7, 0, 34),
    ],
  },
  crepestand: {
    boxes: [[0, 0, 2.1, 1.05]],
    h: 3.4,
    far: 800,
    glow: [[0, 1.6, 9, 1, 0.76, 0.42, 0.8]],
    vents: [[-0.95, 1.8, 0.25, 1.4, 0.5]],
  },
  pastashack: {
    boxes: [[0, -0.2, 2.2, 1.6]],
    h: 4,
    far: 800,
    glow: [[0, 2.4, 10, 1, 0.66, 0.32, 0.85]],
    vents: [[-0.6, 2.2, 1.2, 1.8, 0.6]],
  },
  feast: { boxes: [[0, 0, 1.7, 3]], h: 1.1, far: 800, glow: [[0, 0, 8, 1, 0.74, 0.4, 0.6]] },
  guinguette: { boxes: [[0, 0, 9.5, 3.8]], h: 8, far: 2000, glow: [lamp(18, WARM, 0.9, 0, 7), lamp(16, GOLD, 0.7, 0, 18)] },
  puppets: { boxes: [[0, 0, 1.8, 1.2]], h: 5, far: 800, glow: [lamp(9, GOLD, 0.9, 0, 3)] },
  cab2: { far: 1500 },
  macahead: { far: 1800 },
  macacar: { far: 1800 },
  macatail: { far: 1800 },
  icepalace: { boxes: [[0, -0.6, 9.6, 5]], h: 11, far: 2000, glow: [lamp(18, COOL, 0.9, 0, 7)] },
  panstand: { r: 5.3, h: 2, far: 1800, glow: [lamp(20, [1, 0.6, 0.26], 1)], vents: [[0, 3, 0, 2, 1.6]] },
  bigpan: { far: 1800 },
  bigcrepe: { far: 2200 },
  giantpot: {
    r: 5,
    circles: [
      [7.4, 0, 1.3],
      [-7.4, 0, 1.3],
    ],
    h: 18,
    far: 2600,
    glow: [lamp(20, [1, 0.58, 0.24], 1)],
    vents: [
      [0, 6.2, 0, 3, 2.4],
      [1.8, 6.2, 1, 2, 1.8],
    ],
  },
  bigfork: { far: 2600 },
  macarontower: { r: 2.3, h: 8, far: 1400, glow: [lamp(10, PINK, 0.8)] },
  velotrack: {
    boxes: [[0, 0, 9, 13.1]],
    circles: [
      [9, 0, 13.1],
      [-9, 0, 13.1],
    ],
    h: 4,
    far: 2000,
    glow: [lamp(24, [1, 0.95, 0.84], 0.9)],
  },
  cyclist1: { far: 620 },
  cyclist2: { far: 620 },
  courtfr: { boxes: [[0, 0, 2.2, 6.8]], h: 0.3, far: 620, glow: [lamp(10, GOLD, 0.6)] },
  courtit: { boxes: [[0, 0, 2.2, 6.8]], h: 0.3, far: 620, glow: [lamp(10, GOLD, 0.6)] },
  grapevat: { r: 2.9, h: 1.2, far: 800, glow: [lamp(10, GOLD, 0.7)] },
  stomper: { far: 520 },
  bigscreen: {
    circles: [
      [11.6, 0, 1.3],
      [-11.6, 0, 1.3],
    ],
    boxes: [[0, 0, 7, 0.4]],
    h: 17,
    far: 2400,
    glow: [lamp(28, COOL, 0.9, 0, 14)],
  },
  hedge: { boxes: [[0, 0, 1, 0.34]], h: 1.9, far: 700 },
  boxhedge: { far: 420, knock: 30, hx: 1, hz: 0.25, h: 0.56 },
  topspiral: { r: 0.6, h: 4, far: 620 },
  topball: { r: 0.6, h: 4, far: 620 },
  topsnail: { boxes: [[0, 0, 1.3, 3.4]], h: 5, far: 1200 },
  lavender: { far: 620 },
  vine: { boxes: [[0, 0, 1.5, 0.1]], h: 1.7, far: 620 },
  lemonpot: { r: 0.55, h: 2.2, far: 520 },
  cypress: { r: 0.3, h: 9, far: 1500 },
  lamppost: { r: 0.3, h: 4.6, far: 760, glow: [lamp(10, GOLD, 0.7)] },
  lampions: {
    circles: [
      [8.5, 0, 0.12],
      [-8.5, 0, 0.12],
    ],
    h: 6.2,
    far: 900,
    glow: [lamp(13, [1, 0.66, 0.42], 0.6)],
  },
  archmarche: arch(5.5),
  archmanege: arch(5.5),
  archjardin: arch(5.5),
  archmercato: arch(5.5),
  archteatro: arch(5.5),
  archcinema: arch(5.5),
  pastaline: { boxes: [[0, 0, 5, 0.12]], h: 2.7, far: 620 },
  cafe: { r: 0.5, h: 1, far: 520 },
  pew: { boxes: [[0, -0.05, 3, 0.3]], h: 1, far: 620 },
  blanket: { far: 420 },
  scooter: { far: 420, knock: 90, hx: 0.3, hz: 0.85, h: 1.1 },
  tripor: { far: 620, knock: 130, hx: 0.7, hz: 1, h: 2 },
  casks: { boxes: [[0, 0, 1.2, 0.4]], h: 1, far: 460 },
  truckcrepe: truck([[-0.6, 3.2, 0.5, 1, 0.5]]),
  trucktomato: truck([[1.4, 3.2, 0, 1, 0.5]]),
  truckbaguette: truck(),
  cheeses: stall(),
  breads: stall(GOLD),
  flowers: stall(PINK),
  tomatoes: stall(),
  lemons: stall(GOLD),
  oils: stall(),
  macarons: stall(PINK),
  freshpasta: stall(GOLD, [[0.9, 2.9, -0.4, 1, 0.4]]),
});

const FRANCE = [
    ['crepestand', 3],
    ['truckcrepe', 1.4],
    ['macarons', 1.2],
    ['breads', 1.2],
    ['truckbaguette', 1],
    ['truckice', 0.8],
    ['truckcoffee', 0.6],
    ['bar', 0.6],
  ],
  ITALY = [
    ['pastashack', 3],
    ['trucktomato', 1.5],
    ['freshpasta', 1.4],
    ['truckice', 1],
    ['truckcoffee', 0.9],
    ['lemons', 0.8],
    ['bar', 0.5],
  ],
  CREPES = [
    ['crepestand', 5],
    ['truckcrepe', 1.2],
    ['macarons', 0.7],
  ],
  PASTA = [
    ['pastashack', 5],
    ['trucktomato', 1.2],
    ['freshpasta', 0.7],
  ],
  MARCHE = [
    ['cheeses', 1.5],
    ['breads', 1.4],
    ['flowers', 1.7],
    ['macarons', 1.1],
    ['oils', 0.5],
    ['stall', 0.4],
  ],
  MERCATO = [
    ['tomatoes', 1.7],
    ['lemons', 1.5],
    ['freshpasta', 1.3],
    ['oils', 1.3],
    ['cheeses', 0.7],
    ['flowers', 0.7],
  ],
  GAMES = [
    ['game', 6],
    ['striker', 1.6],
    ['duckpond', 1.6],
    ['prizes', 1.1],
    ['truckice', 0.8],
    ['ticketbooth', 0.5],
  ];
const s0 = [4.5, 3.6],
  t0 = [8.6, 3.4];
const LOOK = {
  at: [-585, -20, 0],
  flat: [-580, -20, 300],
  seed: 2026,
  cloth: ['#c8352b', '#2a4fa3', '#2f7d4f', '#e7b23c', '#f3ead4', '#8f7cc0', '#dc7a33', '#5f9fae', '#7c2f3a'],
  flag: ['#2a4fa3', '#f9f6ee', '#c8352b', '#2f7d4f', '#f9f6ee', '#e7b23c'],
  tent: ['#2f7d4f', '#5f9fae', '#dc7a33', '#c8352b', '#e7b23c', '#8f7cc0', '#9aa0a2', '#2a4fa3', '#dccfa6'],
  paint: [
    '#f4f1e8',
    '#b33a2e',
    '#3f6a9a',
    '#d9b23a',
    '#4f7d5f',
    '#8c9196',
    '#d98a5a',
    '#2b2a30',
    '#9fc0cf',
    '#cdbb94',
    '#7c2f3a',
    '#a9c9b0',
  ],
  box: ['#c0653f', '#24407f', '#d9b23a', '#3f6a9a', '#8d8f90', '#c8352b'],
  shade: ['#24407f', '#2e5a45', '#7c2f3a'],
  loo: ['#3f7fa5', '#2f7d5a', '#d9b23a'],
  paints: { carobase: '#c8352b', bumperhall: '#c8352b', slide: '#f4c84e' },
  size: {
    crepestand: [5.6, 2.6],
    pastashack: [5.0, 3.6],
    cheeses: s0,
    breads: s0,
    flowers: s0,
    tomatoes: s0,
    lemons: s0,
    oils: s0,
    macarons: s0,
    freshpasta: s0,
    truckcrepe: t0,
    trucktomato: t0,
    truckbaguette: t0,
    truckcoffee: t0,
    truckice: t0,
    vine: [3, 1],
  },
  floor: [
    [0.56, 0.05, 0.032],
    [0.74, 0.69, 0.57],
  ],
  works: ['#7fa8ff', '#fff3d0', '#ff6a52', '#7fcf8a', '#ffd257', '#e0b8ff'],
};
/** The picture walls: sauce, butter, basil, night, a clear morning. */
export const SCREENS = [
  [0.66, 0.06, 0.035],
  [0.95, 0.62, 0.12],
  [0.04, 0.27, 0.09],
  [0.03, 0.08, 0.34],
  [0.62, 0.78, 0.92],
];

export class Fair extends FairKit {
  constructor(P, props, F, lights) {
    super(P, props, lights, LOOK);
    this.F = F;
    this.streets();
    this.table();
    this.pan();
    this.pot();
    this.concours();
    this.scooters();
    this.markets();
    this.guinguette();
    this.courts();
    this.garden();
    this.cortile();
    this.rides_();
    this.opera();
    this.velodrome();
    this.cinema();
    this.wheel();
    this.hills();
    this.parking();
    this.trees();
    this.heaven();
    this.finish();
  }
  /** Cobbles in France, clay tiles in Italy, and no agreement on which one is easier to clean. */
  streets() {
    const fr = { kind: 'cobble', over: ['lampions', 'bunting', 'festoon'], half: 4, size: 0.56 },
      it = { kind: 'tiles', over: ['festoon', 'bunting', 'lampions'], half: 4, size: 0.56 },
      thin = { half: 3, size: 0.46 };
    this.lanes.push([0, 250, 0, -176, 13]);
    this.floor('cobble', -14, -178, 14, 244, 0.6);
    this.floor('tiles', 0, -178, 14, 244, 0.05);
    for (const [k, o] of [
      [-1, fr],
      [1, it],
    ]) {
      this.lane(k * 236, 88, k * 15, 88, o);
      this.lane(k * 236, -46, k * 15, -46, o);
      this.lane(k * 210, -182, k * 15, -182, o);
      this.lane(k * 100, 82, k * 100, -177, o);
      this.lane(k * 100, 94, k * 100, 232, o);
      this.lane(k * 96, 163, k * 15, 163, { ...o, ...thin });
      this.lane(k * 96, 22, k * 15, 22, { ...o, ...thin });
      for (const v of [88, -46, -182]) this.walk([k * 20, v - 2.4], [k * 230, v - 2.4], [k * 230, v + 2.4], [k * 20, v + 2.4]);
      for (const [a, b] of [
        [-172, 80],
        [96, 226],
      ])
        this.walk([k * 97.6, a], [k * 102.4, a], [k * 102.4, b], [k * 97.6, b]);
      for (const v of [163, 22]) this.walk([k * 18, v - 1.6], [k * 94, v - 1.6], [k * 94, v + 1.6], [k * 18, v + 1.6]);
      for (const v of [88, -46]) this.put('waysign', k * 94, v + 5.6, this.R.range(0, 360));
    }
    for (const [id, u, v] of [
      ['archmarche', -19.6, 88],
      ['archjardin', -19.6, -46],
      ['archmanege', -105.6, 22],
      ['archmercato', 19.6, 88],
      ['archcinema', 19.6, -46],
      ['archteatro', 105.6, 22],
    ])
      this.put(id, u, v, u < 0 ? E : W);
  }
  /** The reason for all of this: 250 meters of table, guests on both sides, lamps from one end to the other. */
  table() {
    const T = this.F.table,
      R = this.R,
      v0 = this.back(T.x, T.z0)[1],
      v1 = this.back(T.x, T.z1)[1],
      a = Math.min(v0, v1),
      b = Math.max(v0, v1);
    for (let v = b - 3; v > a + 1; v -= 6) this.put('feast', 0, v, S);
    for (let v = a + 4; v < b; v += 36)
      this.folk(72, (i) => {
        const q = v + 0.5 + (i >> 1),
          s = i % 2 ? 1 : -1;
        return q > b || R() < 0.14 ? null : [s * 1.6, q, -s * 90, R() < 0.2 ? 5 : 4];
      });
    // those who bring more of everything
    this.folk(44, () => {
      const s = R() < 0.5 ? 1 : -1;
      return [s * R.range(2.5, 3), R.range(a, b), -s * 90 + R.range(-30, 30), R() < 0.4 ? 1 : 0];
    });
    for (let v = a + 7, i = 0; v < 234; v += 14, i++) this.put(i % 2 ? 'festoon' : 'lampions', 0, v, S, 1.6);
    for (let v = a + 14; v < 234; v += 28)
      this.put('bunting', 0, v, S, 1.6, { tint: this.flag[(v | 0) % 3 === 0 ? 0 : 2], ghost: 1 });
    for (const k of [1, -1]) {
      for (let v = -168, i = 0; v < 238; v += 14, i++) {
        if ([88, -46, 22, 163].some((q) => Math.abs(q - v) < 6.5)) continue;
        this.put('lamppost', k * 14.9, v, 90, 1.1, { tint: this.cloth[(i * 2 + (k > 0 ? 1 : 0)) % 9] });
        if (i % 3 === 1) this.put(k > 0 ? 'lemonpot' : 'topball', k * 15, v + 4.6, i * 40, 0.9);
      }
      this.walk([k * 9, -174], [k * 11.6, -174], [k * 11.6, 232], [k * 9, 232]);
      this.walk([k * 3.4, a + 2], [k * 5.2, a + 2], [k * 5.2, b - 2], [k * 3.4, b - 2]);
      for (let i = 0; i < 20; i++) this.knot(k * R.range(8, 12), -164 + i * 20 + R.range(-6, 6), R.int(2, 5), 0.8);
      this.flags(k * 18, 240, k * 70, 240, 7, 1.3);
    }
  }
  /** Tables of both kinds fill what is left of a block. */
  seatsFor([u0, v0, u1, v1], type, du, dv, ok) {
    this.tables(type, u0, v0, u1, v1, du, dv, 0.86, ok);
  }
  /** France, first block: one pan, nine meters across, and the whole square waiting for the toss. */
  pan() {
    const b = [-95.4, 92.6, -17.6, 158.6],
      [u0, v0, u1, v1] = b,
      m = (u0 + u1) / 2,
      c = (v0 + v1) / 2;
    this.floor('ginghamb', u0 + 4, v0 + 4, u1 - 4, v1 - 4, 0.3);
    this.front(b, { n: FRANCE, e: CREPES, s: FRANCE, w: FRANCE }, { queue: 1.2 });
    this.put('panstand', m, c, E);
    this.gadget(
      [
        ['bigpan', {}],
        ['bigcrepe', {}],
      ],
      m,
      c,
      E,
      (g, t) => {
        // bake, dip, flick, and a catch that has gone well every time so far
        const T = 8.6,
          n = Math.floor(t / T),
          q = t - n * T,
          bump = (a, d) => (q > a && q < a + d ? Math.sin(((q - a) / d) * Math.PI) : 0),
          f = Math.min(1, Math.max(0, (q - 5.9) / 2.1)),
          lift = bump(5.3, 1.1) * 0.7 - bump(8.0, 0.5) * 0.3,
          [pan, cr] = g.p;
        g.at(pan, 0, 2.3 + lift, 0);
        pan.roll = Math.sin(t * 1.9) * 0.025 * (1 - f) - bump(5.3, 1.1) * 0.16;
        pan.pitch = Math.cos(t * 1.9) * 0.025 * (1 - f);
        const fly = 4 * 10.5 * f * (1 - f);
        g.at(cr, 0, 2.48 + lift * (f > 0 && f < 1 ? 1 - f : 1) + fly, 0);
        cr.pitch = (n % 2) * Math.PI + f * Math.PI * 3 + (fly ? 0 : pan.pitch);
        cr.roll = fly ? 0 : pan.roll;
        cr.yaw = g.yaw + f * 0.8;
      },
      2200,
    );
    this.around(m, c, 7.2, 90, 0.5, 4.9, 2.3);
    this.around(m, c, 9.4, 60, 0.4, 4.9, 2.3);
    this.put('macarontower', u0 + 13, v0 + 13, S);
    this.around(u0 + 13, v0 + 13, 3.4, 12, 0.3);
    this.seatsFor(
      [u0 + 9, v0 + 9, u1 - 8, v1 - 8],
      'cafe',
      4.3,
      4.4,
      (u, v) => Math.hypot(u - m, v - c) > 13.5 && Math.hypot(u - u0 - 13, v - v0 - 13) > 6 && !(Math.abs(u - m) < 2.6 && v > c),
    );
    for (const [u, v, a] of [
      [m - 21, c, 0],
      [m + 21, c, 0],
      [m, v0 + 12, 90],
      [m, v1 - 12, 90],
      [m - 20, v1 - 13, 90],
      [m + 20, v0 + 13, 90],
      [m + 20, v1 - 13, 90],
    ])
      this.put('lampions', u, v, a, 0.9);
    this.walk([u0 + 7, v0 + 7], [u1 - 7, v0 + 7], [u1 - 7, v1 - 7], [u0 + 7, v1 - 7]);
  }
  /** Italy, first block: one pot, one fork, and the longest mouthful in the south. */
  pot() {
    const b = [17.6, 92.6, 95.4, 158.6],
      [u0, v0, u1, v1] = b,
      m = (u0 + u1) / 2,
      c = (v0 + v1) / 2;
    this.floor('ginghamr', u0 + 4, v0 + 4, u1 - 4, v1 - 4, 0.3);
    this.front(b, { n: ITALY, w: PASTA, s: ITALY, e: ITALY }, { queue: 1.2 });
    this.put('giantpot', m, c, W);
    this.gadget(
      [['bigfork', {}]],
      m,
      c,
      W,
      (g, t) => {
        const p = g.p[0];
        g.at(p, 0, 6.5 + 1.7 * (1 - Math.cos(t * 0.5)), 0);
        p.yaw = g.yaw + t * 1.4;
        p.roll = Math.sin(t * 0.7) * 0.02;
      },
      2600,
    );
    this.around(m, c, 8.6, 110, 0.45);
    this.seatsFor([u0 + 9, v0 + 11, u1 - 9, v1 - 10], 'longtable', 4, 6.6, (u, v) => Math.hypot(u - m, v - c) > 14);
    for (const [u, v, a] of [
      [m - 21, c, 0],
      [m + 21, c, 0],
      [m, v0 + 12, 90],
      [m, v1 - 12, 90],
      [m - 20, v1 - 13, 90],
      [m + 20, v0 + 13, 90],
      [m - 20, v0 + 13, 90],
      [m + 20, v1 - 13, 90],
    ])
      this.put('festoon', u, v, a, 0.9);
    this.walk([u0 + 7, v0 + 7], [u1 - 7, v0 + 7], [u1 - 7, v1 - 7], [u0 + 7, v1 - 7]);
  }
  /** By the entrance, left: a dinner plate of 47 meters, and the best-looking cars in two countries around its rim. */
  concours() {
    const c = [-56.5, 201.5],
      R = this.R;
    this.floor('plate', c[0] - 24, c[1] - 24, c[0] + 24, c[1] + 24, 0.3, c);
    this.old('fountain', ...c, S, 1.15);
    this.lamp(...c, 18, [1, 0.8, 0.5], 0.9);
    const n = this.F.cars.length;
    this.F.cars.forEach(([id, team = -1], i) => {
      const a = (90 + 24 + (i * 312) / (n - 1)) * D,
        [x, z] = this.w(c[0] + Math.sin(a) * 18.4, c[1] + Math.cos(a) * 18.4);
      this.cars.push([x, z, a / D + 180 + 26 + this.rot, id, team]);
      const b = a + 0.22;
      if (i % 2 === 0) this.knot(c[0] + Math.sin(b) * 20.6, c[1] + Math.cos(b) * 20.6, 3, 0.8);
      this.put('topball', c[0] + Math.sin(b) * 24.6, c[1] + Math.cos(b) * 24.6, 0);
    });
    this.around(...c, 5, 20, 0.35);
    const ring = (r) =>
      Array.from({ length: 12 }, (_, i) => [c[0] + Math.sin((i / 12) * 6.283) * r, c[1] + Math.cos((i / 12) * 6.283) * r]);
    this.walk(...ring(8));
    this.walk(...ring(13.4));
    this.row(MARCHE, -93, 167.4, -22, 167.4, N, { queue: 0.9 });
    this.row([...MARCHE, ...CREPES], -93, 175, -22, 175, S, { queue: 0.8 });
    this.row(FRANCE, -95.6, 226, -95.6, 172, W, { queue: 0.8 });
    for (const [u, v] of [
      [-86, 180],
      [-26, 180],
      [-87, 226],
      [-27, 227],
    ]) {
      this.put('cypress', u, v, u, 1.05);
      this.put('lamppost', u + 3, v + 2, 30, 1.1, { tint: this.cloth[0] });
    }
    for (let i = 0; i < 4; i++) this.put('tripor', -24 - i * 3.2, 236, S + R.range(-10, 10), 1, { tint: this.cloth[i * 2] });
  }
  /** By the entrance, right: everybody who came on two wheels, and the tower that tells them when it is time to eat. */
  scooters() {
    const R = this.R;
    this.floor('tiles', 18, 168, 96, 238, 1.2);
    this.old('campanile', 56, 200, 180, 0.72);
    this.row(MERCATO, 22, 167.4, 93, 167.4, N, { queue: 0.9 });
    this.row([...MERCATO, ...PASTA], 22, 175, 93, 175, S, { queue: 0.8 });
    this.row(ITALY, 95.6, 172, 95.6, 226, E, { queue: 0.8 });
    for (const [v, k] of [
      [181, 0],
      [187.5, 1],
      [219, 0],
      [225.5, 1],
      [240, 1],
    ])
      for (let u = 22; u < 88; u += 1.25) {
        if (Math.abs(u - 56) < 4 || R() < 0.12 || this.taken(u, v, 0.4)) continue;
        this.put('scooter', u, v, (k ? N : S) + R.range(-8, 8) + 14, 1, { tint: this.pick(this.cloth) });
      }
    this.tables('cafe', 23, 194.4, 44, 214, 4.3, 4.3, 0.9);
    this.tables('cafe', 69, 194.4, 90, 214, 4.3, 4.3, 0.9);
    this.around(56, 200, 6.4, 24, 0.2);
    for (let i = 0; i < 9; i++) this.knot(24 + i * 7.6, 184.2 + (i % 2) * 38, 3, 0.7);
    for (const [u, v] of [
      [34, 203],
      [79, 203],
      [34, 222],
      [79, 222],
      [34, 184],
      [79, 184],
    ])
      this.put('festoon', u, v, 90, 0.9);
    for (const u of [47, 65]) for (const v of [192, 208]) this.put('lemonpot', u, v, 0, 1.2);
    for (const [u, v, a] of [
      [49, 217, 0],
      [63, 217, 0],
      [33, 233, 90],
      [79, 233, 90],
    ])
      this.island(u, v, MERCATO, { yaw: a });
    for (let i = 0; i < 14; i++)
      this.put('tripor', 23 + i * 5, 190.6 + (i % 2) * 1.0, S + R.range(-20, 20), 1, { tint: this.cloth[i % 9] });
    this.walk([46, 190], [66, 190], [66, 212], [46, 212]);
  }
  /** Three double rows of stalls with a roof of lamps. `k` -1: France, 1: Italy. */
  alleys([u0, v0, u1, v1], list, over) {
    const n = 4,
      w = (u1 - u0 - 9) / n;
    for (let i = 0; i < n; i++) {
      const u = u0 + 4.5 + w * (i + 0.5);
      this.row(list, u - 3.8, v1 - 8.4, u - 3.8, v0 + 8.4, W, { queue: 0.8 });
      this.row(list, u + 3.8, v0 + 8.4, u + 3.8, v1 - 8.4, E, { queue: 0.8 });
    }
    for (let i = 0; i <= n; i++) {
      const u = u0 + 4.5 + w * i;
      for (let v = v0 + 9, k = 0; v < v1 - 7; v += 6, k++)
        this.put(k % 2 ? 'lampline' : over, u, v, S, k % 2 ? 0.7 : 0.42, { tint: this.pick(this.flag), ghost: 1 });
      if (i && i < n) {
        this.walk([u - 1.2, v0 + 7], [u + 1.2, v0 + 7], [u + 1.2, v1 - 7], [u - 1.2, v1 - 7]);
        for (let v = v0 + 12 + i * 4; v < v1 - 9; v += 14) this.knot(u, v, 4, 0.8);
      }
    }
  }
  /** Cheese, bread and flowers on one side; tomatoes, lemons and oil on the other. */
  markets() {
    const fr = [-95.4, 25.6, -17.6, 83.4],
      it = [17.6, 25.6, 95.4, 83.4];
    this.floor('gravel', fr[0] + 1, fr[1] + 1, fr[2] - 1, fr[3] - 1, 1);
    this.floor('tiles', it[0] + 1, it[1] + 1, it[2] - 1, it[3] - 1, 1);
    this.front(fr, { s: MARCHE, n: [...MARCHE, ...FRANCE], e: CREPES, w: MARCHE }, { queue: 1 });
    this.front(it, { s: MERCATO, n: [...MERCATO, ...ITALY], w: PASTA, e: MERCATO }, { queue: 1 });
    this.alleys(fr, MARCHE, 'lampions');
    this.alleys(it, MERCATO, 'festoon');
  }
  /** Two accordions, one bass, and a floor for everybody who cannot sit still after lunch. */
  guinguette() {
    const b = [-95.4, -41.4, -17.6, 18.4],
      [u0, v0, u1, v1] = b,
      m = (u0 + u1) / 2,
      R = this.R;
    this.floor('gravel', u0 + 1, v0 + 1, u1 - 1, v1 - 1, 1.4);
    this.floor('planks', m - 17, v0 + 14, m + 17, v1 - 13, 0.2);
    this.put('guinguette', m, v0 + 8, S);
    for (let i = 0; i < 46; i++) {
      const u = m - 14.6 + (i % 10) * 3.2 + R.range(-0.7, 0.7),
        v = v0 + 17 + Math.floor(i / 10) * 5.6 + R.range(-0.9, 0.9),
        a = R.range(0, 360);
      this.folk(2, (k) => [
        u + Math.sin((a + k * 180) * D) * 0.34,
        v + Math.cos((a + k * 180) * D) * 0.34,
        a + k * 180 + 180,
        k ? 2 : 1,
      ]);
    }
    this.front(b, { s: FRANCE, e: CREPES, w: [...FRANCE, ...MARCHE] }, { queue: 1 });
    this.row(FRANCE, u1 - 5, v0 + 0.6, m + 12, v0 + 0.6, N, { queue: 0.6 });
    this.row(FRANCE, m - 12, v0 + 0.6, u0 + 5, v0 + 0.6, N, { queue: 0.6 });
    for (const k of [1, -1]) {
      this.seatsFor([m + (k > 0 ? 20 : -33), v0 + 10, m + (k > 0 ? 33 : -20), v1 - 9], 'cafe', 4.2, 4.3);
      for (let i = 0; i < 3; i++) this.put('lampions', m + k * 26, v0 + 12 + i * 13, S, 0.66);
    }
    this.seatsFor([m - 16, v1 - 11, m + 16, v1 - 8], 'cafe', 4.2, 4.3);
    for (let i = 0; i < 4; i++) this.put('lampions', m, v0 + 17 + i * 8, S, 1.96);
  }
  /** The same game under two names, grapes under bare feet, and a lobster that answers back. */
  courts() {
    const b = [17.6, -41.4, 95.4, 18.4],
      [u0, v0, u1, v1] = b,
      R = this.R;
    this.floor('gravel', u0 + 1, v0 + 1, u1 - 1, v1 - 1, 1.4);
    this.front(b, { s: ITALY, w: PASTA, e: [...ITALY, ...MERCATO], n: ITALY }, { queue: 1 });
    for (let i = 0; i < 6; i++) {
      const u = u0 + 12 + i * 6.1,
        v = v0 + 16;
      this.put(i % 2 ? 'courtit' : 'courtfr', u, v, S);
      // one throws, the others know better
      this.folk(1, () => [u + R.range(-0.5, 0.5), v + 7.4, N, 1]);
      this.folk(5, (k) => [u + R.range(-1.6, 1.6), v + 8.4 + k * 0.5, 180 + R.range(-30, 30), 0]);
      this.folk(4, () => [
        u + 3.05 + R.range(-0.3, 0.3),
        v + R.range(-5, 5),
        R.pick([90, -90]) + R.range(-20, 20),
        R() < 0.2 ? 1 : 0,
      ]);
    }
    for (let i = 0; i < 3; i++) this.put('festoon', u0 + 17 + i * 14, v0 + 29, S, 0.8);
    const vats = [
      [u0 + 54, v0 + 14],
      [u0 + 64, v0 + 21],
      [u0 + 54, v0 + 28],
    ];
    for (const [u, v] of vats) {
      this.put('grapevat', u, v, S);
      this.gadget(
        Array.from({ length: 5 }, () => ['stomper', {}]),
        u,
        v,
        S,
        (g, t) =>
          g.p.forEach((p, i) => {
            const a = i * 1.257 + t * 0.35,
              k = t * 4.4 + i * 1.3;
            g.at(p, Math.sin(a) * 1.4, 0.78 + Math.abs(Math.sin(k)) * 0.24, Math.cos(a) * 1.4);
            p.yaw = a + Math.PI / 2 + Math.sin(k * 0.5) * 0.4;
          }),
        620,
      );
      this.around(u, v, 4, 22, 0.5);
      this.old('barrels', u + 4.6, v - 2.6, 30);
    }
    for (const [u, v, a] of [
      [u0 + 16, v1 - 15, N],
      [u0 + 31, v1 - 15, N],
    ]) {
      this.put('puppets', u, v + 4, a);
      this.folk(34, (i) => [
        u - 3.4 + (i % 8) * 0.98 + R.range(-0.2, 0.2),
        v - 0.4 - Math.floor(i / 8) * 1.1,
        S + R.range(-14, 14),
        R() < 0.35 ? 5 : 4,
        -0.46,
      ]);
      this.folk(12, () => [u + R.range(-5, 5), v - 6.4 + R.range(-1, 1), S + R.range(-16, 16), R() < 0.2 ? 1 : 0]);
    }
    this.seatsFor([u0 + 42, v1 - 23, u1 - 9, v1 - 9], 'cafe', 4.3, 4.4);
    this.seatsFor([u0 + 9, v0 + 31, u0 + 39, v0 + 36], 'cafe', 4.3, 4.4, (u, v) => !this.taken(u, v, 1));
    for (const [u, v] of [
      [u0 + 12, v1 - 9],
      [u0 + 23.6, v1 - 12],
      [u0 + 39, v1 - 11],
    ])
      this.put('tripor', u, v, R.range(0, 360), 1, { tint: this.pick(this.cloth) });
    for (let i = 0; i < 7; i++) this.put('lemonpot', u0 + 9 + i * 6.1, v0 + 25.6, i * 50, 0.95);
    for (let i = 0; i < 3; i++) this.put('festoon', u0 + 50 + i * 9, v1 - 16, S, 0.62);
  }
  /** Le jardin: everything that can be cut has been cut, and a maze for those who did not ask for directions. */
  garden() {
    const b = [-95.4, -177.4, -17.6, -50.6],
      [u0, v0, u1, v1] = b,
      m = (u0 + u1) / 2,
      R = this.R;
    this.floor('gravel', u0 + 1, v0 + 1, u1 - 1, v1 - 1, 1.4);
    this.row(CREPES, u1 - 0.6, v1 - 5, u1 - 0.6, v0 + 5, E, { queue: 1 });
    this.row([...FRANCE, ...MARCHE], u0 + 0.6, v0 + 5, u0 + 0.6, v1 - 5, W, { queue: 0.9 });
    // the pattern: four beds around the snail, with the bandstand at one end and a fountain at the other
    const c = -74;
    this.put('topsnail', m, c, 90);
    this.around(m, c, 5.4, 26, 0.3);
    for (const [k, q] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const u = m + k * 17,
        v = c + q * 11;
      this.floor('lawn', u - 9, v - 6.6, u + 9, v + 6.6, 0.1);
      this.floor('blooms', u - 5, v - 3.4, u + 5, v + 3.4, 0.1);
      for (let i = 0; i < 9; i++) for (const s of [1, -1]) this.put('boxhedge', u - 8 + i * 2, v + s * 6.6, 0);
      for (let i = 0; i < 6; i++) for (const s of [1, -1]) this.put('boxhedge', u + s * 9, v - 5.5 + i * 2.2, 90);
      for (const s of [1, -1]) {
        this.put('topspiral', u + s * 7, v + 4.6, 0);
        this.put('topball', u + s * 7, v - 4.6, 0);
        this.put('lavender', u + s * 3, v + 4.6, 0);
        this.put('lavender', u + s * 3, v - 4.6, 0);
      }
    }
    for (const k of [1, -1]) {
      this.old(k > 0 ? 'kiosk' : 'fountain', m + k * 30, c, S, k > 0 ? 0.9 : 1.1);
      this.around(m + k * 30, c, k > 0 ? 6.6 : 4.4, 20, 0.35);
      for (let i = 0; i < 4; i++) this.put('lampions', m + k * 17, c - 22 + i * 14.6, S, 0.9);
    }
    this.walk([m - 27.4, c - 20], [m + 27.4, c - 20], [m + 27.4, c + 20], [m - 27.4, c + 20]);
    this.walk([m - 6.6, c - 19], [m + 6.6, c - 19], [m + 6.6, c + 19], [m - 6.6, c + 19]);
    this.scatter(
      34,
      u0 + 8,
      v1 - 46,
      u1 - 8,
      v1 - 2,
      4,
      (u, v) => this.knot(u, v, R.int(2, 4)),
      (u, v) => !this.taken(u, v, 1.6) && Math.hypot((u - m) / 2, v - c) > 7,
    );
    // the maze
    const M = this.maze(m, -138.6, 7, 7, 9.2, 1.84, (u, v, a) =>
      this.put('hedge', u, v, a + R.pick([0, 180]), R.range(0.95, 1.05)),
    );
    for (const [i, j] of [
      [1, 1],
      [4, 2],
      [5, 5],
      [2, 4],
      [3, 3],
      [6, 1],
      [0, 5],
    ])
      this.knot(...M.at(i, j), R.int(2, 4), 0.9);
    this.old('fountain', ...M.at(3, 3).map((q, i) => q + (i ? 2.4 : 2.2)), S, 0.5);
    for (const [q, k] of [
      [M.in, 1],
      [M.out, -1],
    ]) {
      for (const s of [1, -1]) this.put('topspiral', q[0] + s * 5.6, q[1] + k * 1.6, 0, 1.2);
      this.put('waysign', q[0] + 7.4, q[1] + k * 2.6, 20);
      this.knot(q[0] - 7.6, q[1] + k * 2.8, 5, 1);
    }
  }
  /** Il cortile: somebody's grandmother has invited four hundred people. */
  cortile() {
    const b = [17.6, -177.4, 95.4, -50.6],
      [u0, v0, u1, v1] = b,
      m = (u0 + u1) / 2,
      R = this.R;
    this.floor('tiles', u0 + 1, v0 + 1, u1 - 1, v1 - 1, 1.4);
    this.row(PASTA, u0 + 0.6, v0 + 5, u0 + 0.6, v1 - 5, W, { queue: 1 });
    this.row([...ITALY, ...MERCATO], u1 - 0.6, v1 - 5, u1 - 0.6, v0 + 5, E, { queue: 0.9 });
    this.old('casale', m, v0 + 17, S, 1);
    this.old('cellar', u0 + 15, v0 + 20, S, 1);
    this.around(m, v0 + 31, 2, 16, 0.4, 3.1, -1.5);
    this.seatsFor([u0 + 10, v0 + 42, u1 - 10, v1 - 32], 'longtable', 4, 6.7, (u) => Math.abs(u - m) > 2.6);
    for (let j = 0; j < 3; j++) for (const k of [-1, 0, 1]) this.put('festoon', m + k * 20, v0 + 46 + j * 15, S, 1);
    // what hangs here is lasagne
    for (let i = 0; i < 3; i++)
      for (const k of [1, -1]) {
        this.put('pastaline', m + k * 17, v1 - 25 + i * 5.4, 0);
        if (i < 2)
          this.folk(4, () => [
            m + k * 17 + R.range(-5, 5),
            v1 - 22.4 + i * 5.4,
            R.pick([0, 180]) + R.range(-30, 30),
            R() < 0.3 ? 1 : 0,
          ]);
      }
    this.put('puppets', m, v1 - 27, S);
    this.folk(24, (i) => [
      m - 2.9 + (i % 7) * 0.96,
      v1 - 22.6 + Math.floor(i / 7) * 1.1,
      N + R.range(-14, 14),
      R() < 0.3 ? 5 : 4,
      -0.46,
    ]);
    this.seatsFor([m - 9, v1 - 14, m + 9, v1 - 11], 'cafe', 4.4, 4.4);
    for (const k of [1, -1]) this.island(m + k * 27, v1 - 6, MERCATO, { yaw: 0, lamps: false });
    for (let i = 0; i < 11; i++) {
      if (Math.abs(i - 1) > 1 && Math.abs(i - 9) > 1) this.put('lemonpot', u0 + 9 + i * 6, v1 - 7.6, i * 50, 1.15);
      if (i % 2) this.old('barrels', u0 + 24 + i * 5.4, v0 + 33, i * 30);
    }
    this.old('cheesewheels', u1 - 17, v0 + 22, 200, 0.8);
    this.around(u1 - 17, v0 + 22, 5, 14, 0.3);
    for (const [u, v] of [
      [u1 - 12, v0 + 9],
      [u1 - 24, v0 + 8],
      [u0 + 30, v0 + 9],
      [u0 + 9, v0 + 9],
      [m + 13, v0 + 7],
      [m - 13, v0 + 7],
    ])
      this.put('cypress', u, v, u, 1.1);
    this.walk([u0 + 7, v0 + 38], [u1 - 7, v0 + 38], [u1 - 7, v1 - 30], [u0 + 7, v1 - 30]);
    this.walk([m - 1.6, v0 + 36], [m + 1.6, v0 + 36], [m + 1.6, v1 - 31], [m - 1.6, v1 - 31]);
  }
  /** Les manèges: everything that turns, drops, swings, or makes you wish you had eaten afterwards. */
  rides_() {
    const u0 = -238,
      v0 = -40.6,
      u1 = -104.8,
      v1 = 83.4,
      R = this.R,
      { props } = this;
    this.floor('chips', u0, v0, u1, v1, 2);
    this.ride(Cups, 'cupbase', -130, -17, E);
    this.ride(Boat, 'boatframe', -161, -18, S);
    this.ride(Swing, 'swingpole', -199, -12, S, null, {
      rings: [
        [9.3, 14],
        [7.2, 10],
      ],
    });
    this.ride(DropTower, 'droptower', -130, 50, E);
    this.ride(Bumpers, 'bumperhall', -166, 14, E);
    this.ride(Carousel, 'carobase', -138, 21, E);
    const sl = this.put('slide', -165, 52, E);
    this.rides.push(new Slide(props, sl.x, this.y, sl.z, sl.yaw, this.cloth));
    this.put('icepalace', -204, 22, E);
    const keep = (x, z) => {
      const [u, v] = this.back(x, z);
      // no post through the lower turn of the spiral
      return !this.road(u, v, 1) && !this.taken(u, v, 0.7) && Math.hypot(u + 225.5, v - 55) > 4.6;
    };
    this.rollercoaster(
      [
        [-234, 2.0, 24],
        [-234, 2.1, 9],
        [-234, 6, -3],
        [-233, 14, -15],
        [-229, 23, -26],
        [-220, 28, -33.4],
        [-207, 26, -36],
        [-193, 12, -36.4],
        [-178, 5.6, -36.4],
        [-163, 11, -36.4],
        [-149, 14, -36],
        [-135, 8, -35],
        [-122, 5.8, -31],
        [-112.6, 9, -22],
        [-109.2, 13, -8],
        [-108.8, 8.6, 6],
        [-108.8, 8.6, 20],
        [-109, 10.6, 34],
        [-109.6, 7, 48],
        [-112, 5.6, 60],
        [-119, 7.8, 71],
        [-131, 9.6, 77],
        [-146, 7, 78.4],
        [-161, 5.4, 78.4],
        [-176, 8.6, 78.2],
        [-190, 11.4, 77],
        [-200, 11.8, 78],
        [-211.5, 11.4, 78.4],
        [-222.4, 10.6, 73],
        [-228, 9.6, 61],
        [-222.8, 8.7, 50],
        [-211.5, 7.9, 45.6],
        [-201, 7.0, 50.6],
        [-197.6, 6.2, 61],
        [-202.6, 5.4, 69.6],
        [-212, 4.6, 72.2],
        [-219.4, 4.0, 67],
        [-222, 3.5, 58],
        [-228.4, 3.0, 46],
        [-233, 2.4, 36],
      ],
      'station',
      [-234, 22, N],
      {
        lift: [1, 5],
        train: ['macahead', 'macacar', 'macacar', 'macacar', 'macacar', 'macatail'],
        step: 2.5,
        colors: { rail: [0.9, 0.74, 0.3], spine: [0.72, 0.1, 0.07], post: [0.95, 0.92, 0.84] },
        keep,
      },
    );
    for (const [u, v, n] of [
      [-118, -17, 14],
      [-161, -8, 12],
      [-199, 2, 14],
      [-118, 50, 14],
      [-148, 32, 10],
      [-126, 21, 12],
      [-149, 52, 12],
      [-196, 22, 14],
      [-226, 22, 12],
    ])
      this.waiting(u, v, n, v < 0 || u > -130);
    for (const [u, v, a, L] of [
      [-146, -30, 0, FRANCE],
      [-180, -22, 90, GAMES],
      [-184, 40, 90, GAMES],
      [-190, 62, 0, FRANCE],
      [-146, 66, 0, GAMES],
      [-212, 2, 90, FRANCE],
      [-118, 68, 0, FRANCE],
      [-216, 34, 90, GAMES],
      [-120, 4, 90, GAMES],
      [-182, -4, 90, FRANCE],
    ])
      if (!this.taken(u, v, 4)) this.island(u, v, L, { yaw: a });
    const inside = [u0 + 12, v0 + 9, u1 - 9, v1 - 9];
    this.scatter(
      46,
      ...inside,
      7.2,
      (u, v, i) => {
        const t = [
          'truckcrepe',
          'game',
          'macarons',
          'duckpond',
          'striker',
          'tripor',
          'truckice',
          'game',
          'breads',
          'truckbaguette',
          'bar',
        ][i % 11];
        this.put(t, u, v, R.pick([0, 90, -90, 180]), 1, { tint: this.pick(this.cloth) });
      },
      (u, v) => !this.taken(u, v, 4),
    );
    this.scatter(
      240,
      ...inside,
      3.2,
      (u, v, i) => {
        if (i % 6 === 0) this.put(i % 12 ? 'festoon' : 'lampions', u, v, R.pick([0, 90]), 0.7);
        else if (i % 6 === 2) this.put('cafe', u, v, R.range(0, 90), 1, { tint: this.pick(this.cloth) });
        else if (i % 6 === 1) this.put('flag', u, v, 30, 1.15, { tint: this.pick(this.flag) });
        else if (i % 18 === 3) this.put('lamppost', u, v, R.range(0, 180), 1, { tint: this.pick(this.cloth) });
        else this.knot(u, v, R.int(3, 6));
      },
      (u, v) => !this.taken(u, v, 1.4),
    );
    this.walk([-214, -2], [-118, -2], [-118, 32], [-214, 32]);
    this.walk([-182, -28], [-146, -28], [-146, 70], [-182, 70]);
    for (let u = -232; u < -110; u += 9.4) {
      if (this.open(u, 82.2, 0.6)) this.put('flag', u, 82.4, 30, 1.2, { tint: this.flag[Math.abs(u | 0) % 6] });
      if (this.open(u, -40, 0.6)) this.put('flag', u, -40.4, 30, 1.2, { tint: this.flag[Math.abs(u | 0) % 6] });
    }
  }
  /** Il teatro: red velvet in front, grass behind it, and a tenor who can be heard in both countries. */
  opera() {
    const c = 21,
      us = 281,
      R = this.R,
      b = [104.8, -41.4, 268, 83.4];
    this.floor('lawn', 112, -36, 268, 78, 2);
    this.floor('tiles', 224, c - 24, 269, c + 24, 0.4);
    this.floor('stripes', 112, c - 2.6, 269, c + 2.6, 0.3);
    const s = this.put('operastage', us, c, W);
    this.stageAt = [s.x, this.y, s.z];
    this.fence('barrier', us - 11, c - 20, us - 11, c + 20, 2.5, () => ({}));
    // the good seats
    for (let j = 0; j < 17; j++) {
      const u = 264 - j * 1.9;
      for (const v of [-20.4, -14.2, -7.4, 7.4, 14.2, 20.4]) {
        this.put('pew', u, c + v, E, 1, { tint: dye('#b8342a') });
        this.folk(11, (i) =>
          R() < 0.06
            ? null
            : [u + 0.02, c + v - 2.7 + i * 0.54 + R.range(-0.04, 0.04), 90 + R.range(-9, 9), R() < 0.16 ? 5 : 4, -0.02],
        );
      }
    }
    // the better ones
    this.scatter(
      96,
      122,
      -32,
      221,
      74,
      3.9,
      (u, v, i) => {
        this.put('blanket', u, v, R.range(0, 90), 1, { tint: this.cloth[i % 9] });
        this.folk(R.int(2, 5), (k) => [
          u + Math.sin(k * 1.4) * 0.8,
          v + Math.cos(k * 1.4) * 0.8,
          90 + R.range(-40, 40),
          R() < 0.3 ? 5 : 4,
          -0.42,
        ]);
      },
      (u, v) => Math.abs(v - c) > 4.4,
    );
    this.audience(224, c, E, 60, 100, 1180, {
      wide: 50,
      ok: (u, v) =>
        Math.abs(v - c) > 3.4 && v > -33 && v < 75 && !(Math.abs(u - 208) < 5 && Math.abs(v - c) < 6) && !this.taken(u, v, 0.9),
    });
    for (const k of [1, -1]) {
      this.put('mixer', 208, c + k * 7, E, 0.8, { tint: dye('#24407f') });
      this.put('speakers', 218, c + k * 30, E);
      this.put('speakers', 176, c + k * 33, E);
      this.put('screen', 196, c + k * 36, 90 - k * 22, 1);
      this.put('lightmast', 231, c + k * 33, k > 0 ? 180 : 0);
      for (let i = 0; i < 11; i++)
        this.put(i % 2 ? 'lemonpot' : 'lamppost', 268 - i * 14, c + k * (i < 4 ? 26.4 : 4.6), 0, 1.15, {
          tint: this.cloth[i % 9],
        });
      for (let i = 0; i < 6; i++)
        this.put('flag', 264 - i * 22, c + k * 43, 30, 1.3, { tint: this.flag[(i + (k > 0 ? 3 : 0)) % 6] });
    }
    this.front(b, { n: ITALY, s: [...ITALY, ...MERCATO] }, { queue: 1 });
    this.row(ITALY, b[0] + 0.6, c - 9, b[0] + 0.6, b[1] + 5, W, { queue: 1 });
    this.row(ITALY, b[0] + 0.6, b[3] - 5, b[0] + 0.6, c + 9, W, { queue: 1 });
    for (let i = 0; i < 5; i++) for (const k of [1, -1]) this.put('festoon', 126 + i * 19, c + k * 25, 90, 1.3);
    for (const [u, v, k] of [
      [-24, -14, [1, 0.5, 0.34]],
      [-24, 14, [1, 0.78, 0.4]],
      [-42, 0, [1, 0.66, 0.34]],
      [-78, -18, [0.5, 0.7, 1]],
      [-78, 18, [1, 0.5, 0.36]],
      [-118, 0, [1, 0.74, 0.4]],
    ])
      this.lamp(us + u, c + v, 26, k);
    // the back door
    for (let i = 0; i < 4; i++)
      for (const k of [1, -1])
        if (this.open(283 - i * 4, c + k * (46 + i * 5), 3))
          this.put('semi', 283 - i * 4, c + k * (46 + i * 5), 90 + k * 20, 1, { tint: this.pick(this.paint) });
    for (let i = 0; i < 10; i++) this.put('loo', 236 + i * 1.7, 79.6, N, 1, { tint: this.loo[i % 2] });
  }
  /** Le petit vélodrome: banked wood, seven riders, and a crowd that has known all of them since they were small. */
  velodrome() {
    const c = [-170, -93],
      R = this.R,
      b = [-236, -177.4, -104.6, -50.6];
    this.floor('dust', -206, -122, -134, -64, 2);
    this.put('velotrack', ...c, S, 1, { tint: dye('#5f8fc4') });
    for (const k of [1, -1]) {
      for (let i = 0; i < 4; i++) this.seats(c[0] - 18.9 + i * 12.6, c[1] + k * 18.4, k > 0 ? N : S, 50);
      for (let i = 0; i < 5; i++) this.put('flag', c[0] + k * 25, c[1] - 12 + i * 6, 30, 1.2, { tint: this.flag[i % 6] });
      this.put('lightmast', c[0] + k * 28, c[1] + k * 16, k > 0 ? -120 : 60);
    }
    // the same oval as the model: two straights of 18 m, bends of 8 to 13 m
    const H = 9,
      L = [2 * H, Math.PI * 10.5, 2 * H, Math.PI * 10.5],
      sum = L.reduce((a, q) => a + q),
      on = (d, r) => {
        let s = ((d % sum) + sum) % sum,
          k = 0;
        while (s > L[k]) s -= L[k++];
        const q = s / L[k],
          a = q * Math.PI,
          bend = k % 2 ? 1 : 1 - Math.sin(a),
          [x, z, ox, oz] =
            k === 0
              ? [-H + 2 * H * q, 0, 0, 1]
              : k === 1
                ? [H, 0, Math.sin(a), Math.cos(a)]
                : k === 2
                  ? [H - 2 * H * q, 0, 0, -1]
                  : [-H, 0, -Math.sin(a), -Math.cos(a)],
          rise = 1 + 2.1 * bend * bend * (3 - 2 * bend),
          f = (r - 8) / 5;
        return [x + ox * r, 0.18 + rise * f * (0.7 + 0.3 * f), z + oz * r, Math.atan((rise * (0.7 + 0.6 * f)) / 5)];
      };
    this.gadget(
      Array.from({ length: 7 }, (_, i) => ['cyclist1', { tint: this.cloth[i] }]),
      ...c,
      S,
      (g, t) =>
        g.p.forEach((p, i) => {
          const d = t * 10.6 + i * 2.3 + Math.sin(t * 0.21 + i) * 5,
            r = 9.4 + Math.sin(t * 0.17 + i * 1.9) * 1.1 + (i % 3) * 0.4,
            a = on(d, r),
            z = on(d + 1.2, r);
          g.at(p, a[0], a[1], a[2]);
          p.yaw = g.yaw + Math.atan2(z[0] - a[0], z[2] - a[2]);
          p.roll = -a[3] * 0.96;
          const pose = (t * 3.1 + i * 0.37) % 1 < 0.5 ? 'cyclist1' : 'cyclist2';
          if (p.type !== pose) this.props.swap(p, pose);
        }),
      900,
    );
    this.front(b, { s: [...FRANCE, ...GAMES], e: FRANCE }, { queue: 0.9 });
    for (const [u, v, a] of [
      [-212, -74, 90],
      [-212, -104, 90],
      [-122, -74, 90],
      [-122, -104, 90],
    ])
      if (this.open(u, v, 3)) this.island(u, v, FRANCE, { yaw: a });
    for (const u of [-196, -183, -170, -157, -144])
      this.put('tripor', u, -66 + (u % 2) * 2, R.range(0, 360), 1, { tint: this.pick(this.cloth) });
    this.scatter(
      74,
      -226,
      -128,
      -112,
      -56,
      3.6,
      (u, v, i) => {
        if (i % 9 === 4) this.put('lampions', u, v, R.pick([0, 90]), 0.6);
        else if (i % 3) this.knot(u, v, R.int(3, 5));
        else this.put('cafe', u, v, R.range(0, 90), 1, { tint: this.pick(this.cloth) });
      },
      (u, v) => this.open(u, v, 2.4) && !this.taken(u, v, 1.8),
    );
    // lavender, in rows, as it should be, and the house that owns it
    for (let j = 0; j < 9; j++)
      for (let u = -222; u < -112; u += 3) {
        const v = -132 - j * 4.6;
        if (!this.open(u, v, 4) || (Math.abs(u + 166) < 2 && j < 8) || Math.hypot(u + 196, v + 156) < 13) continue;
        this.put('lavender', u, v, 0, R.range(0.9, 1.15));
      }
    this.old('mas', -196, -158, S, 1);
    for (const [u, v] of [
      [-207, -148],
      [-184, -148],
      [-186, -166],
    ])
      if (this.open(u, v, 2)) this.put('cypress', u, v, u, 1.1);
    for (let i = 0; i < 9; i++) this.knot(-216 + i * 12, -134.4 - (i % 4) * 9.2, R.int(2, 3), 0.7);
    this.walk([-167.2, -128], [-164.8, -128], [-164.8, -166], [-167.2, -166]);
  }
  /** Il cinema: 22 meters of picture, very small cars, and a front row on scooters. */
  cinema() {
    const b = [104.6, -177.4, 236, -50.6],
      m = 168,
      R = this.R;
    this.floor('asphalt', 126, -152, 212, -66, 2);
    this.put('bigscreen', m, -164, S);
    const kinds = ['pute', 'pwagon', 'pvan', 'pwagon', 'p4wd'];
    for (let j = 0; j < 9; j++) {
      const v = -128 + j * 7;
      for (let i = 0; i < 27; i++) {
        const u = m - 39 + i * 3;
        if (i === 13 || R() < 0.08 || !this.open(u, v, 4)) continue;
        this.put(R.pick(kinds), u + R.range(-0.1, 0.1), v, N + R.range(-2, 2), 0.92, { tint: this.pick(this.paint) });
        if (R() < 0.1) this.folk(2, (k) => [u - 1.5 + k * 0.1, v + k * 0.9, N + R.range(-20, 20), 0]);
      }
    }
    for (let i = 0; i < 44; i++) {
      const u = m - 27 + i * 1.25;
      if (R() < 0.1) continue;
      this.put('scooter', u, -139, N + R.range(-6, 6), 1, { tint: this.pick(this.cloth) });
    }
    this.folk(90, () => [m + R.range(-28, 28), -142 + R.range(-3, 1), N + R.range(-10, 10), R() < 0.1 ? 1 : 4, -0.46]);
    for (let i = 0; i < 10; i++)
      if (i !== 5 && i !== 4) this.put('tripor', m - 45 + i * 10, -134, R.range(0, 360), 1, { tint: this.cloth[i % 9] });
    this.front(b, { s: [...ITALY, ...GAMES], w: ITALY }, { queue: 0.9 });
    for (const k of [1, -1]) {
      this.put('speakers', m + k * 19, -160, S);
      this.put('lightmast', m + k * 46, -70, 180);
      for (let i = 0; i < 6; i++)
        if (this.open(m + k * 45, -150 + i * 14, 3)) this.put('cypress', m + k * 45, -150 + i * 14, i * 40, 1);
      for (let i = 0; i < 4; i++)
        if (this.open(m + k * 44, -140 + i * 20, 3)) this.put('festoon', m + k * 44, -143 + i * 20, 0, 0.5);
    }
    this.scatter(
      18,
      112,
      -172,
      232,
      -56,
      6,
      (u, v, i) => (i % 2 ? this.knot(u, v, R.int(3, 5)) : this.put('cafe', u, v, 0, 1, { tint: this.pick(this.cloth) })),
      (u, v) => this.open(u, v, 3) && !this.taken(u, v, 2) && (Math.abs(u - m) > 46 || v > -62),
    );
  }
  /** At the far end of the table: half the cabs are macarons, the other half are ravioli. */
  wheel() {
    const R = this.R;
    this.floor('gravel', -26, -232, 26, -178, 2);
    this.ride(Wheel, 'wheelbase', 0, -211, S, null, { cab: ['cab', 'cab2'] });
    this.folk(34, () => [R.range(-13, 13), -199 + R.range(-3, 4), 180 + R.range(-40, 40), R() < 0.25 ? 1 : 0]);
    for (const k of [1, -1]) {
      this.put('ticketbooth', k * 13, -200, S, 1, { tint: this.cloth[k > 0 ? 0 : 1] });
      this.put('lamppost', k * 17, -192, 0, 1.2, { tint: this.cloth[3] });
      this.put(k > 0 ? 'lemonpot' : 'topspiral', k * 20, -196, 0, 1.3);
      this.row(k > 0 ? ITALY : FRANCE, k > 0 ? 20 : -90, -186.6, k > 0 ? 90 : -20, -186.6, S, { queue: 0.8 });
    }
  }
  /** North of everything: vines on the French side, tents on the Italian one. */
  hills() {
    const R = this.R;
    for (let j = 0; j < 13; j++)
      for (let u = -196; u < -34; u += 3.1) {
        const v = -200 - j * 6.4;
        if (!this.open(u, v, 7) || Math.abs(u + 112) < 3) continue;
        this.put('vine', u, v, R.pick([0, 180]), R.range(0.94, 1.08));
      }
    for (let i = 0; i < 12; i++)
      if (this.open(-182 + i * 13, -203.2 - (i % 4) * 12.8, 6))
        this.knot(-182 + i * 13, -203.2 - (i % 4) * 12.8, R.int(2, 4), 0.8);
    this.camp(34, -286, 196, -194, 7, 30, 120, ['belltent', 'pute', 'gazebo', 'pvan', 'belltent', 'caravan', 'pwagon'], 7);
    for (let i = 0; i < 10; i++) this.put('loo', 30, -232 + i * 1.5, W, 1, { tint: this.loo[i % 2] });
  }
  /** The south: cars in the west, and in the east a ring of barrels to drive into. */
  parking() {
    const kinds = ['pute', 'pwagon', 'pwagon', 'pvan', 'p4wd', 'pwagon', 'pvan'];
    this.lot(-236, 97, -107, 262, false, 0.92, kinds, 6);
    this.lot(112, 186, 236, 262, false, 0.88, kinds, 6);
    this.arena(108, 94, 204, 180, { gate: 'w', seats: ['n', 'e', 's'], wall: 'casks' });
    for (const [u, v, a] of [
      [-170, 94, 180],
      [-170, 168, 180],
      [-104.6, 190, -90],
      [172, 186, 180],
    ])
      if (this.open(u, v, 0.5)) this.put('lightmast', u, v, a);
    for (let u = -228; u < -108; u += 15) this.put('feather', u, 93.4, 0, 1.2, { tint: this.pick(this.flag) });
    this.camp(206, 96, 262, 176, 2, 8, 26, ['belltent', 'pute', 'gazebo', 'caravan'], 6);
  }
  /** Cypresses wherever nobody has put anything. */
  trees() {
    const R = this.R;
    this.scatter(
      150,
      -296,
      -296,
      296,
      296,
      7,
      (u, v, i) => this.put(i % 9 === 4 ? 'lemonpot' : 'cypress', u, v, R.range(0, 360), i % 9 === 4 ? 1.5 : R.range(0.75, 1.25)),
      (u, v) =>
        Math.hypot(u - 5, v) < 292 &&
        Math.hypot(u, v) > 110 &&
        this.open(u, v, 5) &&
        !this.taken(u, v, 3.4) &&
        !this.inside(u, v) &&
        !(v < -190 && u > -200 && u < 200),
    );
  }
  /** In one of the blocks? */
  inside(u, v) {
    return (
      this.plans.some(([, a, b, c, d]) => u > a - 3 && u < c + 3 && v > b - 3 && v < d + 3) ||
      (Math.abs(u) > 104 && Math.abs(u) < 240 && v > 90 && v < 264)
    );
  }
  heaven() {
    for (const [u, v, h] of [
      [-115, 80, 70],
      [115, -130, 88],
      [-55, -310, 96],
      [165, 110, 74],
      [-275, -100, 110],
      [255, -190, 128],
      [25, 440, 104],
      [-375, 220, 142],
      [-262, 60, 84],
      [-30, -130, 118],
    ])
      this.balloon(u, v, h);
    for (const [u, v, s] of [
      [-256, -70, 1],
      [-262, 30, 0.95],
      [-250, 92, 0.9],
      [248, -76, 1],
      [226, -190, 0.9],
    ])
      if (this.open(u, v, 8) && !this.taken(u, v, 6)) this.balloon(u, v, 0, s);
    this.sky({
      blimp: ['blimp', 66, 92, -70, 1],
      works: [296, 21],
      beams: [
        [276, 18, 6, 1, 0.5, 0.36, 0.75, 0.5],
        [276, 18, 36, 0.6, 0.76, 1, 0.75, -0.46],
        [280, 21, -2, 1, 0.8, 0.4, 0.6, 0.62],
        [280, 21, 44, 0.5, 1, 0.6, 0.6, -0.58],
        [-56, 9, -36, 1, 0.66, 0.36, 0.8, 0.7],
        [-130, 50, 50, 1, 0.8, 0.5, 1.1, 0.4],
        [56, 24, 200, 1, 0.84, 0.5, 0.5, 0.3],
        [-170, 5, -96, 0.6, 0.85, 1, 0.8, -0.5],
      ],
    });
  }
}
