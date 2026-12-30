// The rolling event calendar: seven real days ahead, three featured events a day, one theme per weekday.
// The themes come from the entry (calendar.js in its folder).
import { rng } from '../core/math.js';
import { TYPES } from './courses.js';

/** Used by entries that do not bring a calendar of their own. */
const PLAIN = {
  slots: ['Morning', 'Midday', 'Night'],
  days: [{ name: 'Open day', note: 'A bit of everything.', hours: [9, 13, 20.5] }],
};
export const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d, n) => {
  const o = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  o.setDate(o.getDate() + n);
  return o;
};
/** Featured events for one date. The same date always gives the same card, on every computer. */
/** `open` says whether an event can be driven yet: the card only holds races one can get to. */
export function dayCard({ events, calendar = PLAIN, palette, story }, date, open = () => true) {
  const key = dayKey(date),
    R = rng('fair-' + key),
    odd = Object.keys(palette?.weather || {}).filter((k) => k !== 'clear'),
    T = calendar.days[date.getDay() % calendar.days.length];
  const all = events.filter((e) => e.tier < 4 && !TYPES[e.type].story && !e.finale && open(e));
  const pool = all.filter((e) => !T.pick || T.pick(e));
  const rest = all.filter((e) => !pool.includes(e));
  const chosen = [];
  /** The country an event belongs to, for days that ask for one of each. */
  const from = (e) => story?.chapters.find((c) => c.id === e.chapter)?.side;
  const take = (list, ok) => {
    const l = list.filter((e) => !chosen.includes(e) && ok(e));
    if (l.length) chosen.push(R.pick(l));
  };
  for (const s of T.sides || []) if (s) take(all, (e) => from(e) === s);
  if (!chosen.length) take(pool, (e) => e.tier === 1);
  if (!chosen.length) take(rest, (e) => e.tier === 1);
  while (chosen.length < 3 && pool.some((e) => !chosen.includes(e))) take(pool, () => true);
  while (chosen.length < 3) take(rest, () => true);
  return {
    key,
    date,
    theme: T,
    slots: chosen.map((e, i) => {
      const wx = T.weather ? R.pick(T.weather) : R() < 0.2 && odd.length ? R.pick(odd) : e.weather || 'clear';
      return { event: e, slot: calendar.slots[i], bonus: [1.5, 1.75, 2][i], hour: T.hours[i], weather: wx, id: `${key}:${e.id}` };
    }),
  };
}
export const week = (entry, from = new Date(), n = 7, open = undefined) =>
  Array.from({ length: n }, (_, i) => dayCard(entry, addDays(from, i), open));
export const msToMidnight = (now = new Date()) => {
  const t = new Date(now);
  t.setHours(24, 0, 0, 0);
  return t - now;
};
