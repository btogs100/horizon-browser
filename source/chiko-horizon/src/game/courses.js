// Turns event data into a drivable course: center-line, start grid, checkpoints and a safe place to come back to.
import { RouteTracker } from '../world/roads.js';
import { clamp } from '../core/math.js';

export const TYPES = {
  circuit: { name: 'Circuit', icon: 'circuit', grid: 7 },
  sprint: { name: 'Sprint', icon: 'sprint', grid: 7 },
  street: { name: 'Street race', icon: 'street', grid: 5 },
  cross: { name: 'Cross-country', icon: 'cross', grid: 6 },
  clock: { name: 'Beat the clock', icon: 'clock', grid: 0 },
  /** One car at a time against the times the others have posted. In a convoy everybody starts together. */
  climb: { name: 'Hill climb', icon: 'climb', grid: 5, solo: true },
  /** The player against something that moves by itself: a blimp, a road train, or a very large emu. */
  versus: { name: 'Showdown', icon: 'blimp', grid: 1, solo: true, alone: true },
  /** One against one with the legend of a town, who has a rubber stamp. */
  duel: { name: 'Stamp race', icon: 'stamp', grid: 1, alone: true, story: true },
};
/** Difficulty grades: how hot it is inside. */
export const GRADES = [
  null,
  { icon: 'hot1', name: 'Lukewarm' },
  { icon: 'hot2', name: 'Warm' },
  { icon: 'hot3', name: 'Hot' },
  { icon: 'hot4', name: 'Lava' },
];
export function buildCourse(ev, roads, trails) {
  const closed = !!ev.closed;
  let pts;
  if (ev.trail) {
    const t = trails[ev.trail];
    pts = t.map(([x, y, z]) => ({ x, y, z, half: 6, surf: 2, cut: 1.8 }));
    if (closed && Math.hypot(pts[0].x - pts.at(-1).x, pts[0].z - pts.at(-1).z) > 1) pts.push({ ...pts[0] });
  } else pts = roads.route(ev.route, { closed });
  const trk = new RouteTracker(pts, closed);
  const laps = closed ? ev.laps || 1 : 1;
  const len = trk.len;
  // circuits start a little way into the lap so that the grid stands on a straight piece of road
  const s0 = closed ? straightest(trk, 70, len - 60) : Math.min(74, len * 0.1);
  const total = closed ? len * laps : len - s0 - Math.min(95, len * 0.05); // room to stop after the finish
  const every = ev.type === 'clock' ? total / (ev.gates || 8) : clamp(len / 9, 190, 460);
  const n = Math.max(2, Math.round((closed ? len : total) / every));
  const gates = [];
  for (let l = 0; l < laps; l++)
    for (let i = 1; i <= n; i++) {
      const d = (closed ? len * l : 0) + ((closed ? len : total) * i) / n;
      const a = trk.at(s0 + d);
      gates.push({
        d,
        x: a.x,
        y: a.y,
        z: a.z,
        tx: a.tx,
        tz: a.tz,
        half: a.half,
        lap: l + 1,
        finish: l === laps - 1 && i === n,
        line: closed && i === n,
      });
    }
  return { ev, pts, closed, trk, laps, len, s0, total, gates, off: ev.type === 'cross', start: trk.at(s0) };
}
/** How much of a course lies above the snow line, 0 to 1. */
export const snowShare = (course, line) => course.pts.reduce((n, p) => n + (p.y > line - 8), 0) / course.pts.length;
/** Are winter tires worth fitting? */
export const wintry = (course, line, weather = '') => weather === 'snow' || snowShare(course, line) > 0.12;
function straightest(trk, a, b) {
  let best = a,
    bs = 1e9;
  for (let s = a; s < b; s += 12) {
    let c = 0;
    const p = trk.at(s);
    for (const o of [-60, -40, -20, 20, 40, 70, 100]) {
      const q = trk.at(s + o);
      c += 1 - (p.tx * q.tx + p.tz * q.tz) + Math.abs(q.y - p.y) * 0.004;
    }
    if (c < bs - 1e-4) {
      bs = c;
      best = s;
    }
  }
  return best;
}
/** Grid slot i (0 = pole): two columns behind the line. */
export function gridSlot(course, i) {
  const s = course.s0 - 9 - i * 8.5;
  const a = course.trk.at(s);
  const w = Math.min(2.5, a.half * 0.5) * (i % 2 ? 1 : -1);
  return { x: a.x - a.tz * w, z: a.z + a.tx * w, y: a.y, yaw: Math.atan2(a.tx, a.tz) };
}
/**
 * Seconds a very tidy driver needs with this car: distance over the speed the road allows, corner by corner.
 * `at`, if given, is filled with the time at which each checkpoint of the first lap is passed.
 */
export function estimate(line, prof, course, spec, at = null) {
  const n = line.length,
    lap = (v0) => {
      let t = 0,
        v = v0;
      for (let i = 1; i < n; i++) {
        const ds = Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z);
        if (!course.closed && (course.trk.s[i] < course.s0 || course.trk.s[i] > course.s0 + course.total)) continue;
        // full throttle until the profile says otherwise
        const grade = (line[i].y - line[i - 1].y) / Math.max(ds, 0.1),
          pull = Math.min(
            spec.grip * 9.5 * (spec.split > 0.2 && spec.split < 0.8 ? 0.95 : 0.62),
            (spec.power * 870) / spec.mass / Math.max(v, 6),
          ),
          a = pull - (0.6 * spec.cda * v * v) / spec.mass - grade * 11 - 0.16;
        v = Math.max(3, Math.min(prof[i], Math.sqrt(Math.max(9, v * v + 2 * a * ds))));
        t += ds / v;
        while (at && at.length < course.gates.length && course.trk.s[i] - course.s0 >= course.gates[at.length].d) at.push(t);
      }
      if (at && !course.closed) at[course.gates.length - 1] = t; // the finish lies between two points of the line
      return [t, v];
    };
  const [a, v] = lap(3);
  return course.closed ? a + (course.laps - 1) * lap(v)[0] : a;
}
