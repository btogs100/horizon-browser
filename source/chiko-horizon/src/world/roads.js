// Road network: dense center-lines, nearest-road queries, routing and lanes. Pure JS (Node, worker, browser).
import { clamp, lerp, smooth, sat, smoothPath, resample, wrapPi } from '../core/math.js';
import { ROAD_CLASS } from './terrain.js';
import { layoutTown } from './towns.js';

const CELL = 32;
const hermite = (a, b, ma, mb, t) => {
  const t2 = t * t,
    t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b + (t3 - t2) * mb;
};
/** Doubles the point density of a baked center-line with a Catmull-Rom midpoint. */
/** How fast a road rises at each of its points, for the curve in between. */
const slopes = (e) => {
  const { y, dy, n } = e;
  for (let i = 0; i < n; i++) dy[i] = i === 0 ? y[1] - y[0] : i === n - 1 ? y[i] - y[i - 1] : (y[i + 1] - y[i - 1]) * 0.5;
};
const refine = (p) => {
  const o = [],
    n = p.length;
  for (let i = 0; i < n - 1; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(n - 1, i + 2)];
    o.push(
      b,
      [0, 1, 2].map((k) => (b[k] + c[k]) * 0.5625 - (a[k] + d[k]) * 0.0625),
    );
  }
  o.push(p[n - 1]);
  return o;
};

export class RoadNetwork {
  constructor(region, baked) {
    this.half = region.size / 2;
    /** Places where the railroad crosses a road at the same height: [x, z]. */
    this.crossings = baked.crossings || [];
    this.nodes = new Map();
    this.edges = [];
    for (const [id, p] of Object.entries(baked.nodes))
      this.nodes.set(id, { id, x: p[0] / 100, y: p[1] / 100, z: p[2] / 100, links: [] });
    for (const t of region.towns || [])
      for (const [id, n] of Object.entries(layoutTown(t).nodes)) {
        if (!this.nodes.has(id)) this.nodes.set(id, { id, x: n.x, y: t.padY, z: n.z, links: [] });
        this.nodes.get(id).town = t.id;
        this.nodes.get(id).gate = !!n.gate;
      }
    for (const e of baked.edges) {
      const pts = [];
      let x = 0,
        y = 0,
        z = 0;
      for (let i = 0; i < e.p.length; i += 3) {
        x += e.p[i];
        y += e.p[i + 1];
        z += e.p[i + 2];
        pts.push([x / 100, y / 100, z / 100]);
      }
      let br = new Uint8Array(pts.length);
      if (e.br) for (let i = 0; i < e.br.length; i += 2) br.fill(1, e.br[i], e.br[i + 1] + 1);
      const fine = refine(pts);
      const b2 = new Uint8Array(fine.length);
      for (let i = 0; i < b2.length; i++) b2[i] = i & 1 ? br[i >> 1] & br[Math.min(br.length - 1, (i >> 1) + 1)] : br[i >> 1];
      this._addEdge(e.a, e.b, e.c, e.n, fine, b2);
    }
    for (const t of region.towns || [])
      for (const [a, b, cls, name] of layoutTown(t).links) {
        if (this.edges.some((e) => e.a === a && e.b === b)) continue;
        const p = this.nodes.get(a),
          q = this.nodes.get(b);
        if (!p || !q || p.town == null || q.town == null) continue;
        const len = Math.hypot(q.x - p.x, q.z - p.z),
          n = Math.max(2, Math.round(len / 8));
        const pts = [];
        for (let i = 0; i <= n; i++) pts.push([lerp(p.x, q.x, i / n), lerp(p.y, q.y, i / n), lerp(p.z, q.z, i / n)]);
        this._addEdge(a, b, cls, name, pts, new Uint8Array(pts.length), t.id);
      }
    this._junctions();
    this._level();
    this._index();
    this._q = { d: 1e9, y: 0, e: null, i: 0, t: 0, side: 0, bridge: 0, lat: 0 };
  }
  _addEdge(a, b, cls, name, pts, br, town) {
    const n = pts.length,
      R = ROAD_CLASS[cls];
    const e = {
      id: this.edges.length,
      a,
      b,
      cls,
      name: name || null,
      R,
      half: R.half,
      n,
      x: new Float32Array(n),
      y: new Float32Array(n),
      z: new Float32Array(n),
      tx: new Float32Array(n),
      tz: new Float32Array(n),
      s: new Float32Array(n),
      bank: new Float32Array(n),
      curv: new Float32Array(n),
      dy: new Float32Array(n),
      br,
      town: town || null,
    };
    for (let i = 0; i < n; i++) {
      e.x[i] = pts[i][0];
      e.y[i] = pts[i][1];
      e.z[i] = pts[i][2];
    }
    for (let i = 0; i < n; i++) {
      const p = Math.max(0, i - 1),
        q = Math.min(n - 1, i + 1);
      const dx = e.x[q] - e.x[p],
        dz = e.z[q] - e.z[p],
        l = Math.hypot(dx, dz) || 1;
      e.tx[i] = dx / l;
      e.tz[i] = dz / l;
      if (i) e.s[i] = e.s[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
    }
    slopes(e);
    for (let i = 1; i < n - 1; i++) {
      const c = e.tx[i - 1] * e.tz[i + 1] - e.tz[i - 1] * e.tx[i + 1];
      e.curv[i] = c / Math.max(1, e.s[i + 1] - e.s[i - 1]);
    }
    e.len = e.s[n - 1];
    if (!town && cls !== 'runway') {
      // gentle superelevation, faded out at junctions
      const raw = new Float32Array(n);
      for (let i = 0; i < n; i++) raw[i] = clamp(e.curv[i] * (cls === 'highway' ? 5 : 2.2), -0.075, 0.075);
      for (let i = 0; i < n; i++) {
        let s = 0,
          c = 0;
        for (let k = -7; k <= 7; k++) {
          const q = clamp(i + k, 0, n - 1);
          s += raw[q];
          c++;
        }
        e.bank[i] = (s / c) * smooth(18, 60, e.s[i]) * smooth(18, 60, e.len - e.s[i]);
      }
    }
    this.edges.push(e);
    this.nodes.get(a).links.push({ e, end: 0 });
    this.nodes.get(b).links.push({ e, end: 1 });
  }
  _junctions() {
    // how far each ribbon must stop short of the node so that the legs do not overlap
    for (const n of this.nodes.values()) {
      n.legs = n.links
        .map(({ e, end }) => {
          const k = Math.min(e.town ? 3 : 5, e.n - 1);
          const i = end ? e.n - 1 - k : k;
          const dx = e.x[i] - n.x,
            dz = e.z[i] - n.z,
            l = Math.hypot(dx, dz) || 1;
          return { e, end, dx: dx / l, dz: dz / l, a: Math.atan2(dz, dx), half: e.half, r: 0 };
        })
        .sort((p, q) => p.a - q.a);
      const m = n.legs.length;
      n.rail = m > 0 && n.legs.every((l) => l.e.cls === 'rail');
      let w = 0;
      for (const l of n.legs) w = Math.max(w, l.half);
      n.w = w;
      for (let i = 0; i < m; i++) {
        const l = n.legs[i];
        let r = m > 1 && !n.rail ? l.half * 0.5 : 0;
        for (let k = 0; k < (n.rail ? 0 : m); k++)
          if (k !== i) {
            const o = n.legs[k];
            let d = Math.abs(l.a - o.a) % (Math.PI * 2);
            if (d > Math.PI) d = Math.PI * 2 - d;
            if (d < 2.6) r = Math.max(r, (o.half + l.half * Math.cos(d)) / Math.max(0.35, Math.sin(d)) + (n.town ? 1.6 : 5));
          }
        l.r = Math.min(r, l.e.len * 0.42, 34);
        if (l.end) l.e.trimB = l.r;
        else l.e.trimA = l.r;
      }
      n.r = Math.max(0, ...n.legs.map((l) => l.r));
    }
  }
  /** Two arms of a junction that leave almost side by side share their height until they are clear of each other. */
  _level() {
    const at = (l, s) => this.at(l.e, l.end ? l.e.len - s : s);
    for (const n of this.nodes.values()) {
      if (n.rail || n.town != null) continue;
      n.legs.forEach((l, i) => {
        for (const o of n.legs.slice(i + 1)) {
          if (Math.abs(wrapPi(l.a - o.a)) > 0.9) continue;
          const most = Math.min(l.e.len, o.e.len) * 0.3;
          let far = 0;
          for (let s = 4; s < Math.min(64, most); s += 2) {
            const p = at(l, s),
              { x, z } = at(o, s);
            if (Math.hypot(p.x - x, p.z - z) < l.half + o.half + 1.2) far = s + 2;
          }
          const both = (s) => (at(l, s).y + at(o, s).y) / 2;
          if (!far || Math.abs(at(l, far).y - at(o, far).y) < 0.12) continue;
          const next = [l, o].map((leg) => {
            const e = leg.e,
              L = Math.min(150, (e.len - far) * 0.6),
              off = (s) => at(leg, s).y - both(s),
              d = off(far),
              g = (off(far + 2) - off(far - 2)) / 4;
            return e.y.map((y, k) => {
              const s = leg.end ? e.len - e.s[k] : e.s[k];
              return s <= far ? both(s) : s >= far + L ? y : y - hermite(d, 0, g * L, 0, (s - far) / L);
            });
          });
          [l, o].forEach(({ e }, k) => {
            e.y.set(next[k]);
            slopes(e);
          });
        }
      });
    }
  }
  _index() {
    const W = (this.W = Math.ceil((this.half * 2) / CELL));
    this.grid = new Array(W * W);
    for (const e of this.edges)
      for (let i = 0; i < e.n - 1; i++) {
        const pad = e.half + 10;
        const x0 = Math.min(e.x[i], e.x[i + 1]) - pad,
          x1 = Math.max(e.x[i], e.x[i + 1]) + pad,
          z0 = Math.min(e.z[i], e.z[i + 1]) - pad,
          z1 = Math.max(e.z[i], e.z[i + 1]) + pad;
        for (let b = this._c(z0); b <= this._c(z1); b++)
          for (let a = this._c(x0); a <= this._c(x1); a++) (this.grid[b * W + a] ||= []).push(e.id, i);
      }
    for (let i = 0; i < this.grid.length; i++) if (this.grid[i]) this.grid[i] = Int32Array.from(this.grid[i]);
  }
  _c(v) {
    return clamp(Math.floor((v + this.half) / CELL), 0, this.W - 1);
  }
  /**
   * Road under or beside a point. `yHint` chooses between a bridge deck and the ground below it.
   * Result is shared; copy what you need. d is distance from the center-line, lat is signed (right positive).
   */
  query(x, z, yHint = null, out = this._q) {
    out.e = null;
    out.d = 1e9;
    let bestScore = 1e9;
    const cell = this.grid[this._c(z) * this.W + this._c(x)];
    if (!cell) return out;
    for (let k = 0; k < cell.length; k += 2) {
      const e = this.edges[cell[k]],
        i = cell[k + 1];
      const ax = e.x[i],
        az = e.z[i],
        dx = e.x[i + 1] - ax,
        dz = e.z[i + 1] - az;
      const l2 = dx * dx + dz * dz;
      let t = ((x - ax) * dx + (z - az) * dz) / l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = x - ax - dx * t,
        pz = z - az - dz * t;
      const d = Math.sqrt(px * px + pz * pz);
      let score = d - e.half;
      if (score > 12) continue;
      if (score < 0) score *= 0.2;
      const y = hermite(e.y[i], e.y[i + 1], e.dy[i], e.dy[i + 1], t);
      const b = e.br[i] && e.br[i + 1];
      if (yHint != null && b && yHint < y - 2.4) continue; // we are underneath this bridge
      if (yHint != null) {
        const dy = Math.abs(yHint - y) - 2;
        if (dy > 0) score += Math.min(8, dy) * 0.8;
      }
      if (score < bestScore) {
        bestScore = score;
        const lat = px * -e.tz[i] + pz * e.tx[i] >= 0 ? d : -d;
        out.e = e;
        out.i = i;
        out.t = t;
        out.d = d;
        out.lat = lat;
        out.bridge = b;
        out.y = y + (e.bank[i] + (e.bank[i + 1] - e.bank[i]) * t) * lat;
      }
    }
    return out;
  }
  /** Position + direction at arc length s on an edge. */
  at(e, s, out = {}) {
    s = clamp(s, 0, e.len);
    let i = Math.min(e.n - 2, Math.floor((s / e.len) * (e.n - 1)));
    while (i > 0 && e.s[i] > s) i--;
    while (i < e.n - 2 && e.s[i + 1] < s) i++;
    const t = (s - e.s[i]) / Math.max(1e-4, e.s[i + 1] - e.s[i]);
    out.x = lerp(e.x[i], e.x[i + 1], t);
    out.y = hermite(e.y[i], e.y[i + 1], e.dy[i], e.dy[i + 1], t);
    out.z = lerp(e.z[i], e.z[i + 1], t);
    const tx = lerp(e.tx[i], e.tx[i + 1], t),
      tz = lerp(e.tz[i], e.tz[i + 1], t),
      l = Math.hypot(tx, tz) || 1;
    out.tx = tx / l;
    out.tz = tz / l;
    out.bank = lerp(e.bank[i], e.bank[i + 1], t);
    out.i = i;
    return out;
  }
  nearestNode(x, z, filter) {
    let b = null,
      bd = 1e18;
    for (const n of this.nodes.values()) {
      if (filter && !filter(n)) continue;
      const d = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d < bd) {
        bd = d;
        b = n;
      }
    }
    return b;
  }
  /** Dijkstra over nodes. Returns [{e, dir}] or null. */
  path(from, to, { avoid, prefer } = {}) {
    if (from === to) return [];
    const dist = new Map([[from, 0]]),
      prev = new Map(),
      open = new Set([from]);
    while (open.size) {
      let u = null,
        bd = Infinity;
      for (const k of open) {
        const d = dist.get(k);
        if (d < bd) {
          bd = d;
          u = k;
        }
      }
      open.delete(u);
      if (u === to) break;
      for (const { e, end } of this.nodes.get(u).links) {
        const v = end ? e.a : e.b;
        if (e.cls === 'rail' || (avoid && avoid(e))) continue;
        const w = bd + e.len * (prefer ? prefer(e) : 1);
        if (w < (dist.get(v) ?? Infinity)) {
          dist.set(v, w);
          prev.set(v, { u, e, dir: end ? -1 : 1 });
          open.add(v);
        }
      }
    }
    if (!prev.has(to)) return null;
    const out = [];
    let c = to;
    while (c !== from) {
      const p = prev.get(c);
      out.push({ e: p.e, dir: p.dir });
      c = p.u;
    }
    return out.reverse();
  }
  /** The road closest to a point, however far away: { e, i: index of its nearest point, s: how far along, d: distance }. */
  nearest(x, z) {
    let b = null,
      bi = 0,
      bd = 1e18;
    for (const e of this.edges) {
      if (e.cls === 'runway' || e.cls === 'rail') continue;
      for (let i = 1; i < e.n - 1; i++) {
        const d = (e.x[i] - x) ** 2 + (e.z[i] - z) ** 2;
        if (d < bd) {
          bd = d;
          b = e;
          bi = i;
        }
      }
    }
    return { e: b, i: bi, s: b.s[bi], d: Math.sqrt(bd) };
  }
  /**
   * Turns an ordered list of node ids into a drivable center-line: [{x,y,z,half,cls}] about every `step` meters.
   * The shortest way counts, except to a node written as '>node'.
   */
  route(ids, { closed = false, step = 6, round = 5 } = {}) {
    const legs = [];
    const seq = closed ? [...ids, ids[0]] : ids;
    for (let i = 1; i < seq.length; i++) {
      const a = seq[i - 1].replace('>', ''),
        b = seq[i].replace('>', '');
      let p;
      if (seq[i][0] === '>') {
        // the scenic way: the longest road that joins the two without a stop
        const e = this.edges
          .filter((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a))
          .reduce((m, q) => (!m || q.len > m.len ? q : m), null);
        p = e && [{ e, dir: e.a === a ? 1 : -1 }];
      } else p = this.path(a, b);
      if (!p) throw new Error(`no road between ${a} and ${b}`);
      legs.push(...p);
    }
    let pts = [];
    for (const { e, dir } of legs)
      for (let k = 0; k < e.n; k++) {
        const i = dir > 0 ? k : e.n - 1 - k;
        const p = [
          e.x[i],
          e.z[i],
          e.y[i],
          e.half,
          ROAD_CLASS[e.cls].surface === 'asphalt' ? 0 : ROAD_CLASS[e.cls].surface === 'cobble' ? 1 : 2,
          e.town ? 1 : 0,
        ];
        const l = pts[pts.length - 1];
        if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.5) pts.push(p);
      }
    pts = resample(pts, step);
    if (closed) {
      const m = pts.length;
      pts = [...pts.slice(m - 13, m - 1), ...pts, ...pts.slice(1, 13)];
    }
    pts = smoothPath(pts, round, 0.6);
    if (closed) pts = pts.slice(12, pts.length - 12);
    const L = resample(pts, step);
    return L.map((p, i) => {
      const o = { x: p[0], z: p[1], y: p[2], half: p[3], surf: Math.round(p[4]), town: p[5] > 0.5, cut: 0, side: 0 };
      const q = this.query(o.x, o.z, o.y);
      if (o.town)
        o.cut = q.e ? Math.min(3, q.d * 1.25) : 0; // how far the rounded path already cuts the corner of the block
      else if (q.e && q.d < 3.5) {
        // the rounded path also runs a little to the inside of every bend: how far right of the middle of the road?
        const a = L[Math.max(0, i - 1)],
          b = L[Math.min(L.length - 1, i + 1)],
          along = (q.e.tx[q.i] * (b[0] - a[0]) + q.e.tz[q.i] * (b[1] - a[1])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
        if (Math.abs(along) > 0.85) o.side = along > 0 ? q.lat : -q.lat;
      }
      return o;
    });
  }
}

/** Distance along a route from a point: a windowed search that never jumps to another lap or a parallel leg. */
export class RouteTracker {
  constructor(pts, closed) {
    this.p = pts;
    this.closed = closed;
    this.n = pts.length;
    this.s = new Float32Array(pts.length);
    for (let i = 1; i < pts.length; i++) this.s[i] = this.s[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    this.len = this.s[pts.length - 1];
  }
  locate(x, z, hint, win = 14) {
    const n = this.n,
      p = this.p;
    let bi = 0,
      bt = 0,
      bd = 1e18;
    const a = hint == null ? 0 : hint - win,
      b = hint == null ? n - 2 : hint + win;
    for (let k = a; k <= b; k++) {
      let i = k;
      if (this.closed) i = ((k % (n - 1)) + (n - 1)) % (n - 1);
      else if (i < 0 || i > n - 2) continue;
      const q = p[i],
        r = p[i + 1];
      const dx = r.x - q.x,
        dz = r.z - q.z;
      let t = ((x - q.x) * dx + (z - q.z) * dz) / (dx * dx + dz * dz || 1);
      t = sat(t);
      const d = (q.x + dx * t - x) ** 2 + (q.z + dz * t - z) ** 2;
      if (d < bd) {
        bd = d;
        bi = i;
        bt = t;
      }
    }
    const q = p[bi],
      r = p[bi + 1];
    const dx = r.x - q.x,
      dz = r.z - q.z,
      l = Math.hypot(dx, dz) || 1;
    return {
      i: bi,
      t: bt,
      s: this.s[bi] + l * bt,
      d: Math.sqrt(bd),
      lat: ((x - q.x) * -dz + (z - q.z) * dx) / l,
      tx: dx / l,
      tz: dz / l,
    };
  }
  at(s) {
    const L = this.len;
    if (this.closed) s = ((s % L) + L) % L;
    else s = clamp(s, 0, L);
    let lo = 0,
      hi = this.n - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.s[m] <= s) lo = m;
      else hi = m;
    }
    const q = this.p[lo],
      r = this.p[hi];
    const t = (s - this.s[lo]) / Math.max(1e-4, this.s[hi] - this.s[lo]);
    const dx = r.x - q.x,
      dz = r.z - q.z,
      l = Math.hypot(dx, dz) || 1;
    return {
      x: lerp(q.x, r.x, t),
      y: lerp(q.y, r.y, t),
      z: lerp(q.z, r.z, t),
      half: lerp(q.half, r.half, t),
      tx: dx / l,
      tz: dz / l,
      i: lo,
      surf: q.surf,
    };
  }
}
