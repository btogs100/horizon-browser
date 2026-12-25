// Turns event data into a drivable course: center-line, start grid, checkpoints and a safe place to come back to.
import { RouteTracker } from '../world/roads.js';
import { clamp } from '../core/math.js';

export const TYPES = {
  circuit: { name: 'Circuit', icon: 'circuit', grid: 7 },
  sprint: { name: 'Sprint', icon: 'sprint', grid: 7 },
  street: { name: 'Street race', icon: 'street', grid: 5 },
  cross: { name: 'Cross-country', icon: 'cross', grid: 6 },
  clock: { name: 'Beat the clock', icon: 'clock', grid: 0 },
};
export function buildCourse(ev, roads, trails) {
  const closed = !!ev.closed;
  let pts;
  if (ev.trail) {
    const t = trails[ev.trail];
    pts = t.map(([x, y, z]) => ({ x, y, z, half: 6, surf: 2 }));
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
