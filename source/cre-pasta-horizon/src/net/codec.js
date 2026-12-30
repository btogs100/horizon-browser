// What the members of a convoy tell each other: packed small on the way out, checked hard on the way in.
// Everything read here comes from somebody else's computer, so nothing is trusted: not the shapes, not the numbers, not the names.
import { clamp, hashString } from '../core/math.js';
import { DEFAULT_TUNE } from '../vehicle/physics.js';
import { DEFAULT_LIVERY, PATTERNS, FINISHES, DECALS } from '../game/liveries.js';
import { TYPES } from '../game/courses.js';
import { DIFFICULTY } from '../game/economy.js';

/** Raised whenever the messages change. Players on different numbers see each other in the list, but not on the road. */
export const PROTO = 1;
/** Names an entry together with its cars: only players who know the same cars can see each other on the road. */
export const kin = (entry) => `${entry.id}.${hashString(entry.cars.map((c) => c.id).join()).toString(36)}`;
/** Seats in a convoy, and cars on a grid. */
export const SEATS = 8;
/** Bits of the flags field of a car report. */
export const F = { hand: 1, lights: 2, horn: 4, solid: 8, jump: 16 };
/** What a member is doing. The order is part of the messages. */
export const DOING = ['free', 'menu', 'race', 'load', 'photo', 'away'];
/** Short messages, so that nobody has to type (or read) anything unpleasant. */
export const PHRASES = ['Hello!', 'Follow me', 'Wait for me', 'Nice driving', 'Sorry!', 'Shall we race?', 'Yes!', 'Bye for now'];
export const CODE = /^[a-z]{3,10}-\d{3}$/;

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const int = (v, lo, hi, d = lo) => (num(v) ? clamp(Math.round(v), lo, hi) : d);
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const oneOf = (list, v, d) => (list.some((q) => q.id === v) ? v : d);

/** A name from elsewhere as plain text: no control or invisible characters, no towers of accents, 18 characters at most. */
export function cleanName(s, d = 'Driver') {
  const t = (typeof s === 'string' ? s.slice(0, 200) : '')
    .normalize('NFC')
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
    .replace(/(\p{M})\p{M}+/gu, '$1')
    .replace(/\s+/gu, ' ')
    .trim();
  return [...t].slice(0, 18).join('').trim() || d;
}

// --- a car on the move: 18 whole numbers
const FIELDS = 18;
/** v: Vehicle, input: what its driver is doing, t: the sender's clock in milliseconds. */
export function packCar(v, input, flags, t) {
  const r = Math.round,
    q = v.q,
    s = q[3] < 0 ? -1e4 : 1e4,
    d = v.damage,
    ten = (k) => clamp(r(k * 9), 0, 9);
  return [
    r(t),
    r(v.x * 100),
    r(v.y * 100),
    r(v.z * 100),
    r(q[0] * s),
    r(q[1] * s),
    r(q[2] * s),
    r(v.vx * 100),
    r(v.vy * 100),
    r(v.vz * 100),
    r(v.wx * 100),
    r(v.wy * 100),
    r(v.wz * 100),
    r((input.steer || 0) * 100),
    r((input.throttle || 0) * 100),
    r((input.brake || 0) * 100),
    flags,
    ten(d.front) * 1000 + ten(d.rear) * 100 + ten(d.left) * 10 + ten(d.right),
  ];
}
/** The report as an object, or null when it cannot be one. */
export function readCar(a) {
  if (!Array.isArray(a) || a.length !== FIELDS || !a.every(num)) return null;
  const x = a[1] / 100,
    y = a[2] / 100,
    z = a[3] / 100;
  if (Math.abs(x) > 6000 || Math.abs(z) > 6000 || y < -80 || y > 3000) return null;
  const q = [a[4] / 1e4, a[5] / 1e4, a[6] / 1e4],
    k = q[0] * q[0] + q[1] * q[1] + q[2] * q[2];
  if (k > 1.01) return null;
  q.push(Math.sqrt(Math.max(0, 1 - k)));
  const l = Math.hypot(...q) || 1;
  const vx = a[7] / 100,
    vy = a[8] / 100,
    vz = a[9] / 100;
  if (Math.hypot(vx, vy, vz) > 170) return null;
  const spin = (v) => clamp(v / 100, -9, 9),
    pedal = (v) => clamp(v / 100, 0, 1),
    d = int(a[17], 0, 9999);
  return {
    t: a[0],
    x,
    y,
    z,
    q: q.map((v) => v / l),
    vx,
    vy,
    vz,
    wx: spin(a[10]),
    wy: spin(a[11]),
    wz: spin(a[12]),
    steer: clamp(a[13] / 100, -1, 1),
    throttle: pedal(a[14]),
    brake: pedal(a[15]),
    flags: int(a[16], 0, 255),
    dents: [Math.floor(d / 1000), Math.floor(d / 100) % 10, Math.floor(d / 10) % 10, d % 10].map((v) => v / 9),
  };
}

// --- the car itself: model, upgrades, tuning and paint
const UPGRADES = ['engine', 'tires', 'suspension', 'aero', 'brakes', 'weight'],
  DIALS = ['stiffF', 'stiffR', 'ride', 'aero', 'aeroBalance', 'brakeBias', 'diff', 'pressure', 'gearing', 'split'],
  ZONE = ['sides', 'top', 'nose', 'tail'];
export function packRec(rec) {
  const L = { ...DEFAULT_LIVERY, ...rec.livery },
    T = { ...DEFAULT_TUNE, ...rec.tune },
    r = Math.round;
  return {
    i: rec.id,
    u: UPGRADES.map((k) => clamp(r(rec.upgrades?.[k] || 0), 0, 3)),
    t: [...DIALS.map((k) => r(T[k] * 100)), T.tireType === 'rally' ? 1 : 0],
    p: [L.paint, L.finish, L.pattern, L.c1, L.c2, L.rim || ''],
    d: (L.decals || [])
      .slice(0, 24)
      .map((k) => [
        k.id,
        Math.max(0, ZONE.indexOf(k.zone)),
        r((k.x ?? 0.5) * 1000),
        r((k.y ?? 0.5) * 1000),
        r((k.s || 0.5) * 100),
        r(k.r || 0),
        k.c1 || '',
        k.c2 || '',
        k.id === 'num' ? String(k.text ?? '27').slice(0, 3) : '',
      ]),
  };
}
/** Rebuilds a garage record from a message, or null for a car this game does not have. */
export function readRec(o, entry) {
  if (!o || typeof o !== 'object' || !entry.cars.some((c) => c.id === o.i)) return null;
  const list = (v) => (Array.isArray(v) ? v : []),
    u = list(o.u),
    t = list(o.t),
    p = list(o.p);
  const tune = Object.fromEntries(DIALS.map((k, i) => [k, num(t[i]) ? clamp(t[i] / 100, 0, 1) : DEFAULT_TUNE[k]]));
  tune.tireType = t[DIALS.length] === 1 ? 'rally' : 'road';
  return {
    id: o.i,
    upgrades: Object.fromEntries(UPGRADES.map((k, i) => [k, int(u[i], 0, 3)])),
    tune,
    livery: {
      paint: hex(p[0], DEFAULT_LIVERY.paint),
      finish: oneOf(FINISHES, p[1], 'gloss'),
      pattern: oneOf(PATTERNS, p[2], 'none'),
      c1: hex(p[3], DEFAULT_LIVERY.c1),
      c2: hex(p[4], DEFAULT_LIVERY.c2),
      rim: hex(p[5], null),
      decals: list(o.d)
        .slice(0, 24)
        .filter((k) => Array.isArray(k) && DECALS.some((q) => q.id === k[0]))
        .map((k) => ({
          id: k[0],
          zone: ZONE[int(k[1], 0, 3)],
          x: int(k[2], -200, 1200, 500) / 1000,
          y: int(k[3], -200, 1200, 500) / 1000,
          s: int(k[4], 5, 300, 50) / 100,
          r: int(k[5], -360, 360, 0),
          c1: hex(k[6], undefined),
          c2: hex(k[7], undefined),
          text: typeof k[8] === 'string' ? k[8].replace(/[^0-9A-Za-z]/g, '').slice(0, 3) || '27' : '27',
        })),
    },
  };
}

// --- a rival driven by the caller's computer: 16 whole numbers
export function packRival(r) {
  const v = r.veh,
    c = r.car.input,
    n = Math.round,
    q = v.q,
    s = q[3] < 0 ? -1e4 : 1e4;
  return [
    n(v.x * 100),
    n(v.y * 100),
    n(v.z * 100),
    n(q[0] * s),
    n(q[1] * s),
    n(q[2] * s),
    n(v.vx * 100),
    n(v.vy * 100),
    n(v.vz * 100),
    n(v.wy * 100),
    n((c.steer || 0) * 100),
    n((c.throttle || 0) * 100),
    n((c.brake || 0) * 100),
    r.gate,
    n(r.dist),
    r.done ? n(r.time * 1000) : 0,
  ];
}
export function readRival(a, t) {
  if (!Array.isArray(a) || a.length !== 16 || !a.every(num)) return null;
  const s = readCar([t, ...a.slice(0, 9), 0, a[9], 0, a[10], a[11], a[12], F.solid, 0]);
  return s && { ...s, race: progress(a[13], a[14], a[15]) };
}
const progress = (gate, dist, ms) => ({
  gate: int(gate, 0, 500),
  dist: num(dist) ? clamp(dist, -500, 200000) : 0,
  time: num(ms) && ms > 0 ? ms / 1000 : 0,
});

// --- races
/** Stages of a race for one member. */
export const STAGE = { loading: 1, ready: 2, racing: 3, done: 4 };
export const packRace = (id, stage, gate, dist, time) => [id, stage, gate, Math.round(dist), Math.round(time * 1000)];
export function readRace(a) {
  if (!Array.isArray(a) || a.length !== 5 || !a.every(num)) return null;
  return { id: a[0], stage: int(a[1], 1, 4), ...progress(a[2], a[3], a[4]) };
}
/** A call to race. Times are on the caller's clock. */
export const packCall = (c) => ({
  i: c.id,
  e: c.event.id,
  u: Math.round(c.until),
  h: Math.round(c.hour * 100),
  w: c.weather,
  n: c.rivals,
  r: c.target,
  f: c.difficulty,
  b: c.bump ? 1 : 0,
  s: c.seed,
  ...(c.grid ? { g: c.grid } : {}),
  ...(c.start ? { t: Math.round(c.start) } : {}),
});
/** Events that a convoy can drive together: everything with a grid, but no duels and no races against a machine. */
export const together = (e) => !!TYPES[e.type].grid && !TYPES[e.type].alone;
export function readCall(o, entry) {
  if (!o || typeof o !== 'object' || !num(o.i) || !num(o.u)) return null;
  const event = entry.events.find((e) => e.id === o.e && together(e));
  if (!event) return null;
  const grid = Array.isArray(o.g) ? o.g.filter((q) => typeof q === 'string' && q.length < 80).slice(0, SEATS) : null;
  return {
    id: o.i,
    event,
    until: o.u,
    hour: int(o.h, 0, 2400) / 100,
    weather: typeof o.w === 'string' && Object.hasOwn(entry.palette.weather, o.w) ? o.w : 'clear',
    rivals: int(o.n, 0, SEATS - 1),
    target: int(o.r, 100, 999, 300),
    difficulty: DIFFICULTY.some((d) => d.id === o.f) ? o.f : 'normal',
    bump: o.b === 1,
    seed: int(o.s, 0, 1e9),
    grid,
    start: num(o.t) ? o.t : 0,
  };
}
/** Settings of the driving aids, which decide how a car answers to the same steering. */
export const packAids = (a) => [a.steer, a.tcs, a.abs, a.esc, a.drift].map((v) => Math.round((v || 0) * 10));
export const readAids = (a) => {
  const v = (i, d) => (Array.isArray(a) && num(a[i]) ? clamp(a[i] / 10, 0, 1) : d);
  return { steer: v(0, 1), tcs: v(1, 1), abs: v(2, 1), esc: v(3, 0.6), drift: v(4, 0.6), auto: true };
};
