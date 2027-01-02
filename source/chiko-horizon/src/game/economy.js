// Prices, upgrades, payouts and levels. Pure functions, no DOM.
import { deriveSpec, rate, heatOf } from '../vehicle/physics.js';
import { clamp } from '../core/math.js';

export const PARTS = [
  {
    id: 'engine',
    name: 'Engine',
    stages: ['Stock', 'Street filter and map', 'Big injectors', 'Grandmother does not know'],
    cost: [0.12, 0.22, 0.38],
    note: 'More power, more fuel, more shutters opening.',
  },
  {
    id: 'tires',
    name: 'Tires',
    stages: ['Stock', 'Sport', 'Semi-slick', 'Race'],
    cost: [0.08, 0.14, 0.24],
    note: 'Grip in every direction. The best money you can spend.',
  },
  {
    id: 'suspension',
    name: 'Suspension',
    stages: ['Stock', 'Sport springs', 'Coilovers', 'Cobblestone kit'],
    cost: [0.07, 0.12, 0.2],
    note: 'Less lean, fewer spilled drinks.',
  },
  {
    id: 'aero',
    name: 'Aero',
    stages: ['Stock', 'Lip and spoiler', 'Splitter and wing', 'Full race aero'],
    cost: [0.06, 0.11, 0.18],
    note: 'Presses the car down at speed. Costs a little top end.',
  },
  {
    id: 'brakes',
    name: 'Brakes',
    stages: ['Stock', 'Sport pads', 'Big discs', 'Race calipers'],
    cost: [0.05, 0.09, 0.15],
    note: 'Later is faster.',
  },
  {
    id: 'weight',
    name: 'Weight',
    stages: ['Stock', 'No spare wheel', 'Bucket seats', 'No picnic basket'],
    cost: [0.08, 0.15, 0.26],
    note: 'Less to push, less to stop.',
  },
];
export const round = (v, k = 50) => Math.round(v / k) * k;
export const partCost = (car, part, stage) => {
  if (car.freeParts) return 0;
  const P = PARTS.find((p) => p.id === part);
  return Math.max([600, 1200, 2400][stage - 1], round(Math.min(car.price, 260000) * P.cost[stage - 1]));
};
/** What a car is worth to a sensible buyer, upgrades included. */
export function carValue(car, rec = {}) {
  let v = car.price;
  for (const p of PARTS) for (let s = 1; s <= (rec.upgrades?.[p.id] || 0); s++) v += partCost(car, p.id, s) * 0.55;
  return round(v);
}
export const dealerOffer = (car, rec) => round(carValue(car, rec) * 0.5);
export const ratingOf = (car, rec = {}) => rate(deriveSpec(car, { upgrades: rec.upgrades, tune: rec.tune }));
export const heat = (car, rec) => heatOf(ratingOf(car, rec));

/** Experience needed to reach a level. Level 1 is where everybody starts. */
export const xpFor = (level) => Math.round((700 * Math.pow(level - 1, 1.55)) / 50) * 50;
export function levelOf(xp) {
  let l = 1;
  while (l < 99 && xp >= xpFor(l + 1)) l++;
  const a = xpFor(l),
    b = xpFor(l + 1);
  return { level: l, into: xp - a, need: b - a, t: clamp((xp - a) / (b - a), 0, 1) };
}
/** skill: how much of their car the rivals use. band: how much they wait for you or hurry after you. */
export const DIFFICULTY = [
  { id: 'starter', name: 'Minimum chips', note: 'A relaxed drive with friendly rivals', skill: 0.8, pay: 0.8, band: 0.07 },
  { id: 'normal', name: 'Large chips', note: 'A fair fight', skill: 0.88, pay: 1, band: 0.045 },
  { id: 'lot', name: 'With the lot', note: 'They brake late and mean it', skill: 0.945, pay: 1.25, band: 0.02 },
  { id: 'nan', name: 'Like Nan', note: 'Perfect lines, no mercy, home for tea', skill: 1.0, pay: 1.55, band: 0 },
];
const PLACE = [1, 0.72, 0.55, 0.42, 0.34, 0.28, 0.24, 0.2];
/**
 * Credits and experience for finishing an event. place 1 = win. medal (0 none .. 3 gold) is used by clock events.
 * convoy: a race with other players. It pays a little extra, but winning against two cars is not winning against seven.
 */
export function payout(
  ev,
  { place = 1, medal = 0, difficulty = 'normal', bonus = 1, damage = 0, field = 8, first = false, convoy = false },
) {
  const D = DIFFICULTY.find((d) => d.id === difficulty) || DIFFICULTY[1];
  const rank = place + (convoy ? Math.max(0, 4 - field) : 0);
  const f = ev.type === 'clock' ? [0.25, 0.5, 0.75, 1][medal] : PLACE[Math.min(rank, 8) - 1];
  const base = ev.pay * f;
  const list = [
    {
      label: ev.type === 'clock' ? ['Finished', 'Bronze', 'Silver', 'Gold'][medal] : ordinal(place) + ' place',
      value: round(base),
    },
  ];
  if (ev.type !== 'clock') list.push({ label: `Difficulty: ${D.name}`, value: round(base * (D.pay - 1)) });
  if (convoy) list.push({ label: 'Driving together', value: round(base * 0.15) });
  if (bonus > 1) list.push({ label: `Featured today ×${bonus}`, value: round(base * (bonus - 1)) });
  if (damage < 0.03 && (place <= 3 || medal >= 2)) list.push({ label: 'Clean car', value: round(ev.pay * 0.1) });
  if (first && (place <= 3 || medal)) list.push({ label: 'First podium here', value: round(ev.pay * 0.35) });
  const credits = Math.max(
    0,
    list.reduce((a, b) => a + b.value, 0),
  );
  const xp = Math.round((120 + ev.tier * 90) * (0.5 + f) * (ev.type === 'clock' ? 1 : D.pay) * (bonus > 1 ? 1.4 : 1));
  return { credits, xp, lines: list.filter((l) => l.value) };
}
export const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
/** Gold, silver and bronze times for the events against the clock. */
export const medalTimes = (ev, rating = ev.heat) => {
  // a car well below the usual one for the event gets more time, so that a delivery is as hard in an ice cream van as in a sports car
  const t = ev.ref * (1 + 0.032 * (Math.max(0, ev.heat - rating) / 100) ** 2);
  return [t * 1.06, t * 1.2, t * 1.4];
};
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
/** Hour of the day as people say it: 15.5 is 3:30 pm. */
export const clock = (h) => {
  const m = Math.floor((((h % 24) + 24) % 24) * 60 + 0.01),
    k = Math.floor(m / 60);
  return `${k % 12 || 12}:${String(m % 60).padStart(2, '0')} ${k < 12 ? 'am' : 'pm'}`;
};
export const time = (s, d = 2) => {
  if (s == null || !isFinite(s)) return '–';
  const m = Math.floor(s / 60),
    r = s - m * 60;
  return `${m}:${r.toFixed(d).padStart(d ? 3 + d : 2, '0')}`;
};
