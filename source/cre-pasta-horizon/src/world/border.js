// A line between two countries. It may wander as much as it likes, and either side may own small round islands in the other.
// `border` in region.js: { west: 'fr', east: 'it', pts: [[x, z], ...] from north to south, islands: [{ id, name, x, z, r, side }] }.
import { clamp, splineXZ } from '../core/math.js';

const CELL = 32,
  REACH = 640;

export class Border {
  constructor(b, size = 8192) {
    this.west = b.west;
    this.east = b.east;
    this.islands = b.islands || [];
    /** The line itself as a smooth curve, [x, z] every few meters. */
    this.line = splineXZ(b.pts, 12);
    // rows of segments, to count how often the line is crossed on the way west
    this.rows = new Map();
    for (let i = 0; i < this.line.length - 1; i++) {
      const a = this.line[i],
        c = this.line[i + 1];
      for (let r = Math.floor(Math.min(a[1], c[1]) / CELL); r <= Math.floor(Math.max(a[1], c[1]) / CELL); r++) {
        if (!this.rows.has(r)) this.rows.set(r, []);
        this.rows.get(r).push(i);
      }
    }
    // distance to the line on a grid, for everything that changes softly from one country to the other
    const n = (this.n = Math.ceil((size * 1.5) / CELL) + 1),
      o = (this.o = (-size * 1.5) / 2);
    this.d = new Float32Array(n * n).fill(REACH);
    const L = this.line;
    for (let i = 0; i < L.length; i += 2) {
      const [x, z] = L[i],
        k = Math.ceil(REACH / CELL),
        ci = Math.round((x - o) / CELL),
        cj = Math.round((z - o) / CELL);
      for (let j = Math.max(0, cj - k); j <= Math.min(n - 1, cj + k); j++)
        for (let a = Math.max(0, ci - k); a <= Math.min(n - 1, ci + k); a++) {
          const q = Math.hypot(o + a * CELL - x, o + j * CELL - z);
          if (q < this.d[j * n + a]) this.d[j * n + a] = q;
        }
    }
    for (let j = 0; j < n; j++) for (let a = 0; a < n; a++) if (!this._east(o + a * CELL, o + j * CELL)) this.d[j * n + a] *= -1;
  }
  _east(x, z) {
    const row = this.rows.get(Math.floor(z / CELL)),
      L = this.line;
    if (!row) return x > (z < L[0][1] ? L[0][0] : L[L.length - 1][0]);
    let odd = false;
    for (const i of row) {
      const a = L[i],
        b = L[i + 1];
      if (a[1] > z === b[1] > z) continue;
      if (a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) < x) odd = !odd;
    }
    return odd;
  }
  /** Meters to the line, negative in the west and positive in the east. Islands do not count. Levels off at 640. */
  dist(x, z) {
    const n = this.n,
      u = clamp((x - this.o) / CELL, 0, n - 1.001),
      v = clamp((z - this.o) / CELL, 0, n - 1.001),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      k = j * n + i,
      d = this.d;
    return (d[k] * (1 - f) + d[k + 1] * f) * (1 - g) + (d[k + n] * (1 - f) + d[k + n + 1] * f) * g;
  }
  /** Exact distance to the nearest line, the rims of the islands included; 99 when there is none within 30 m or so. */
  gap(x, z) {
    let d = 99;
    if (Math.abs(this.dist(x, z)) < 60)
      for (let r = Math.floor((z - 20) / CELL); r <= Math.floor((z + 20) / CELL); r++)
        for (const i of this.rows.get(r) || []) {
          const a = this.line[i],
            b = this.line[i + 1],
            dx = b[0] - a[0],
            dz = b[1] - a[1],
            t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
          d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
        }
    for (const q of this.islands) d = Math.min(d, Math.abs(Math.hypot(x - q.x, z - q.z) - q.r));
    return d;
  }
  /** The island a point lies on, if any. */
  island(x, z) {
    return this.islands.find((q) => (x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r) || null;
  }
  /** Which country is this? Exact to the centimeter. */
  side(x, z) {
    const q = this.island(x, z);
    return q ? q.side : this._east(x, z) ? this.east : this.west;
  }
}
/** The border of a region, built once. Regions without one get `null`. */
const made = new WeakMap();
export function borderOf(region) {
  if (!region.border) return null;
  if (!made.has(region)) made.set(region, new Border(region.border, region.size));
  return made.get(region);
}
