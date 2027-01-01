// Measures a car on an endless flat road with the real physics: what the garage shows is what the car does.
import { Vehicle, DT } from '../vehicle/physics.js';
const flat = { h: 0, nx: 0, ny: 1, nz: 0, s: 0, road: null, lat: 0, water: 0, bridge: 0, snow: 0 };
const ROAD = { sample: () => flat, height: () => 0, limit: 0 };
const cache = new Map();
/** @returns {{top:number, t100:number, stop:number, lat:number, off:number}} m/s, s, m, g, 0..1 */
export function testDrive(spec) {
  const key = [
    spec.id,
    spec.mass,
    spec.power,
    spec.grip,
    spec.clF,
    spec.clR,
    spec.cda,
    spec.brakeG,
    spec.brakeBias,
    spec.freqF,
    spec.freqR,
    spec.ride,
    spec.split,
    spec.ratios[0],
    spec.ratios.at(-1),
    spec.offroad,
  ]
    .map((v) => (typeof v === 'number' ? v.toFixed(4) : v))
    .join('|');
  if (cache.has(key)) return cache.get(key);
  const v = new Vehicle(spec, ROAD, { tcs: 1, abs: 1, esc: 1, drift: 0, auto: true });
  v.place(0, 0, 0, 0);
  let t = 0,
    t100 = 0;
  const go = { steer: 0, throttle: 1, brake: 0, hand: 0 };
  while (t < 24 && !t100) {
    v.step(DT, go);
    t += DT;
    if (v.fwd >= 27.78) t100 = t;
  }
  if (!t100) t100 = 24;
  const slow = v.fwd < 27.78;
  const v0 = v.fwd,
    z0 = v.z;
  const stop = { steer: 0, throttle: 0, brake: 1, hand: 0 };
  let s = 0;
  while (s < 9 && v.fwd > 0.3) {
    v.step(DT, stop);
    s += DT;
  }
  const d = (v.z - z0) * (slow ? (27.78 / Math.max(5, v0)) ** 2 : 1);
  const out = {
    top: Math.min(spec.vmax, (((spec.redline * Math.PI) / 30) * spec.radius) / spec.ratios.at(-1)),
    t100,
    stop: d,
    lat: spec.grip * (1 + (0.6 * (spec.clF + spec.clR) * 35 * 35) / (spec.mass * 9.81)) * 1.02,
    off: spec.offroad,
  };
  cache.set(key, out);
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  return out;
}
