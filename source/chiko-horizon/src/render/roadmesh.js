// Road ribbons, junction patches, bridges and guard rails, batched into 512 m tiles. Returns geometry plus wall colliders.
import * as THREE from 'three';
import { enhance, NOISE_GLSL } from './shared.js';
import { TERRAIN_FRAG, WET_OUT } from './terrain.js';
import { DROP } from '../world/world.js';
import { lerp, smooth } from '../core/math.js';

const TYPE = { highway: 0, road: 1, street: 2, cobble: 3, dirt: 4, runway: 5, rail: 9 };
const JOIN = { highway: 6, road: 6, street: 6, runway: 6, cobble: 7, dirt: 8 };

/** From far away a road is drawn with every fourth cross-section and three points across. */
const COARSE = 4;

class Batch {
  constructor() {
    this.p = [];
    this.n = [];
    this.r = [];
    this.i = [];
    this.f = []; // the same surface with far fewer triangles
  }
  v(x, y, z, nx, ny, nz, a, b, c, d) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.r.push(a, b, c, d);
    return this.p.length / 3 - 1;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    const n = new Int8Array((this.n.length / 3) * 4);
    for (let k = 0; k < this.n.length / 3; k++) for (let a = 0; a < 3; a++) n[k * 4 + a] = this.n[k * 3 + a] * 127;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    g.setAttribute('aRoad', new THREE.Float32BufferAttribute(this.r, 4));
    const index = (l) =>
      this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(l, 1) : new THREE.Uint16BufferAttribute(l, 1);
    g.setIndex(index(this.i));
    if (this.f.length) {
      // both share the vertices on the graphics card
      const far = new THREE.BufferGeometry();
      for (const k in g.attributes) far.setAttribute(k, g.attributes[k]);
      far.setIndex(index(this.f));
      g.userData.far = far;
    }
    return g;
  }
}

/** `trails` are the off-road courses: guard rails leave a gap where one of them comes by. */
export function buildRoads(roads, ground, half, trails = {}) {
  const spots = new Map(),
    cell = (x, z) => Math.floor(x / 16) * 8192 + Math.floor(z / 16);
  for (const t of Object.values(trails))
    for (const [x, , z] of t) {
      const k = cell(x, z);
      if (!spots.has(k)) spots.set(k, []);
      spots.get(k).push(x, z);
    }
  const crossed = (x, z) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = spots.get(cell(x + a * 16, z + b * 16));
        for (let i = 0; l && i < l.length; i += 2) if (Math.hypot(l[i] - x, l[i + 1] - z) < 13) return true;
      }
    return false;
  };
  const tiles = new Map(),
    solid = new Map(),
    walls = [];
  const T = 512;
  const tile = (m, x, z) => {
    const k = Math.floor((x + half) / T) + ',' + Math.floor((z + half) / T);
    if (!m.has(k)) m.set(k, new Batch());
    return m.get(k);
  };
  for (const e of roads.edges) {
    const ty = TYPE[e.cls],
      sink = e.cls === 'rail' ? -0.07 : 0.012, // the track bed lies just below the asphalt, so level crossings stay clean
      w = e.R.shoulder + 1.1,
      h = e.half,
      a0 = e.trimA || 0,
      b0 = e.len - (e.trimB || 0);
    if (b0 - a0 < 1) continue;
    const lat = e.town
      ? [-h, -h * 0.5, 0, h * 0.5, h]
      : [-h - 0.35 - w, -h - 0.35 - w * 0.45, -h - 0.35, -h * 0.5, 0, h * 0.5, h + 0.35, h + 0.35 + w * 0.45, h + 0.35 + w];
    const S = [a0];
    for (let i = 0; i < e.n; i++) if (e.s[i] > a0 + 1 && e.s[i] < b0 - 1) S.push(e.s[i]);
    S.push(b0);
    let prev = null,
      pk = null,
      far = null,
      run = 0;
    const q = {};
    for (const s of S) {
      roads.at(e, s, q);
      const br = e.br[Math.min(e.n - 1, q.i)] && e.br[Math.min(e.n - 1, q.i + 1)];
      const B = tile(tiles, q.x, q.z);
      const row = [];
      const rx = -q.tz,
        rz = q.tx;
      const gx = roads.at(e, Math.min(e.len, s + 2)).y - roads.at(e, Math.max(0, s - 2)).y;
      const g = gx / Math.max(0.5, Math.min(e.len, s + 2) - Math.max(0, s - 2));
      const along = e.town ? Math.min(s - a0, b0 - s) : s;
      for (const l of lat) {
        const o = Math.abs(l) - h - 0.35;
        const dy = o > 0 ? -DROP * smooth(0, 1, o / w) : 0;
        const flat = br && o > 0;
        const ll = flat ? Math.sign(l) * (h + 0.35 + Math.min(o, 0.25)) : l;
        let nx = -q.tx * g - rx * q.bank,
          nz = -q.tz * g - rz * q.bank;
        if (o > 0 && !br) {
          nx += rx * Math.sign(l) * 0.3;
          nz += rz * Math.sign(l) * 0.3;
        }
        const nl = 1 / Math.hypot(nx, 1, nz);
        row.push([
          q.x + rx * ll,
          q.y + q.bank * ll + (flat ? 0 : dy) + sink,
          q.z + rz * ll,
          nx * nl,
          nl,
          nz * nl,
          ll,
          along,
          ty,
          h,
        ]);
      }
      if (prev) {
        const A = prev.map((v) => pk.v(...v)),
          C = row.map((v) => pk.v(...v)),
          m = lat.length >> 1,
          z = lat.length - 1;
        for (let k = 0; k < z; k++) pk.i.push(A[k], A[k + 1], C[k], A[k + 1], C[k + 1], C[k]);
        far ||= A;
        // a coarse piece ends after a few sections, where the next tile begins, and at the end of the road
        if (++run >= COARSE || pk !== B || s === b0) {
          pk.f.push(far[0], far[m], C[0], far[m], C[m], C[0], far[m], far[z], C[m], far[z], C[z], C[m]);
          far = null;
          run = 0;
        }
      }
      prev = row;
      pk = B;
    }
  }
  for (const n of roads.nodes.values()) {
    // junction floor: a fan through the ends of every leg
    const L = n.legs;
    if (!L || !L.length || n.rail) continue;
    const out = [],
      mouth = new Set(), // rim points where a road joins; the paving runs through there instead of fading to dirt
      q = {};
    let cls = 'dirt';
    for (const l of L)
      if (l.e.R.rank > (roads.edges[0] && { dirt: 1, cobble: 2, street: 2, road: 3, highway: 4, runway: 3 }[cls])) cls = l.e.cls;
    const ty = JOIN[cls];
    const ends = L.map((l) => {
      roads.at(l.e, l.end ? l.e.len - l.r : l.r, q);
      const s = l.end ? -1 : 1;
      const dx = q.tx * s,
        dz = q.tz * s,
        rx = -dz,
        rz = dx,
        h = l.half + (l.e.town ? 0 : 0.35);
      return { l: [q.x - rx * h, q.z - rz * h], r: [q.x + rx * h, q.z + rz * h], dx, dz, a: l.a };
    });
    if (L.length === 1) {
      const e = ends[0],
        l = L[0],
        R = l.half + 2.5;
      for (let i = 0; i <= 18; i++) {
        const a = l.a + 0.6 + (i / 18) * (Math.PI * 2 - 1.2);
        out.push([n.x + Math.cos(a) * R, n.z + Math.sin(a) * R]);
      }
      mouth.add(out.length).add(out.length + 1);
      out.push(e.l, e.r);
    } else
      for (let i = 0; i < ends.length; i++) {
        const a = ends[i],
          b = ends[(i + 1) % ends.length];
        mouth.add(out.length).add(out.length + 1);
        out.push(a.l, a.r);
        let gap = b.a - a.a;
        if (gap <= 0) gap += Math.PI * 2;
        if (gap > 2.9) {
          for (const t of [0.33, 0.67]) out.push([lerp(a.r[0], b.l[0], t), lerp(a.r[1], b.l[1], t)]);
          continue;
        } // corner curve: control point where the two curbs would meet
        const d = a.dx * b.dz - a.dz * b.dx;
        let cx = n.x,
          cz = n.z;
        if (Math.abs(d) > 0.08) {
          const t = ((b.l[0] - a.r[0]) * b.dz - (b.l[1] - a.r[1]) * b.dx) / d;
          cx = a.r[0] + a.dx * t;
          cz = a.r[1] + a.dz * t;
          if (Math.hypot(cx - n.x, cz - n.z) > 40) {
            cx = (a.r[0] + b.l[0]) / 2;
            cz = (a.r[1] + b.l[1]) / 2;
          }
        }
        const town = !!n.town && !n.gate;
        const m = town ? 3 : 7;
        for (let k = 1; k < m; k++) {
          const t = k / m;
          if (town) {
            out.push(k === 1 ? [cx, cz] : [lerp(cx, b.l[0], (k - 1) / (m - 1)), lerp(cz, b.l[1], (k - 1) / (m - 1))]);
          } else
            out.push([
              (1 - t) ** 2 * a.r[0] + 2 * t * (1 - t) * cx + t * t * b.l[0],
              (1 - t) ** 2 * a.r[1] + 2 * t * (1 - t) * cz + t * t * b.l[1],
            ]);
        }
      }
    const B = tile(tiles, n.x, n.z);
    const Y = (x, z) => {
      const r = roads.query(x, z, n.y);
      return (r.e && r.d < r.e.half + 6 ? r.y : n.y) + 0.018;
    };
    const c = B.v(n.x, n.y + 0.018, n.z, 0, 1, 0, 0, 0, ty, n.w);
    const M = out.length;
    const mid = out.map(([x, z]) => {
        const mx = lerp(n.x, x, 0.55),
          mz = lerp(n.z, z, 0.55);
        return B.v(mx, Y(mx, mz), mz, 0, 1, 0, 0, 0, ty, n.w);
      }),
      rim = out.map(([x, z], i) => B.v(x, Y(x, z), z, 0, 1, 0, mouth.has(i) ? 0 : 1, 0, ty, n.w));
    const skirt =
      n.town && !n.gate
        ? null
        : out.map(([x, z]) => {
            const dx = x - n.x,
              dz = z - n.z,
              l = Math.hypot(dx, dz) || 1;
            const X = x + (dx / l) * 2.4,
              Z = z + (dz / l) * 2.4;
            return B.v(X, Y(x, z) - DROP - 0.02, Z, (dx / l) * 0.3, 0.95, (dz / l) * 0.3, 2, 0, ty, n.w);
          });
    for (let i = 0; i < M; i++) {
      const j = (i + 1) % M;
      B.i.push(c, mid[j], mid[i], mid[i], mid[j], rim[i], rim[i], mid[j], rim[j]);
      B.f.push(c, rim[j], rim[i]);
      if (skirt) B.i.push(rim[i], rim[j], skirt[i], skirt[i], rim[j], skirt[j]);
    }
  }
  // bridges and rails
  const block = (B, a, b, prof, col) => {
    const A = prof.map(([l, y]) => [a.x - a.tz * l, a.y + a.bank * l + y, a.z + a.tx * l]),
      C = prof.map(([l, y]) => [b.x - b.tz * l, b.y + b.bank * l + y, b.z + b.tx * l]);
    const n = prof.length;
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      const ux = C[k][0] - A[k][0],
        uy = C[k][1] - A[k][1],
        uz = C[k][2] - A[k][2],
        vx = A[m][0] - A[k][0],
        vy = A[m][1] - A[k][1],
        vz = A[m][2] - A[k][2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      const q = [A[k], A[m], C[m], C[k]].map((p) => B.v(p[0], p[1], p[2], nx, ny, nz, 0, 0, col, 0));
      B.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  };
  const column = (B, x, y0, y1, z, w, d, yaw, col) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const P = [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]);
    for (let k = 0; k < 4; k++) {
      const a = P[k],
        b = P[(k + 1) % 4];
      let nx = b[1] - a[1],
        nz = -(b[0] - a[0]);
      const l = Math.hypot(nx, nz);
      nx /= l;
      nz /= l;
      const q = [
        B.v(a[0], y0, a[1], nx, 0, nz, 0, 0, col, 0),
        B.v(b[0], y0, b[1], nx, 0, nz, 0, 0, col, 0),
        B.v(b[0], y1, b[1], nx, 0, nz, 0, 0, col, 0),
        B.v(a[0], y1, a[1], nx, 0, nz, 0, 0, col, 0),
      ];
      B.i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  };
  /** Square timber or steel between two points. */
  const beam = (B, p, q, w, col, d = w) => {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2],
      l = Math.hypot(dx, dy, dz) || 1,
      t = [dx / l, dy / l, dz / l];
    let s = Math.abs(t[1]) > 0.92 ? [1, 0, 0] : [t[2], 0, -t[0]];
    const sl = Math.hypot(...s);
    s = s.map((v) => v / sl);
    const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
    const C = [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].map(([a, b]) => [0, 1, 2].map((k) => (s[k] * a + u[k] * b) / 2));
    for (let k = 0; k < 4; k++) {
      const a = C[k],
        b = C[(k + 1) % 4],
        n = [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
        nl = Math.hypot(...n) || 1;
      const v = [
        [p, a],
        [p, b],
        [q, b],
        [q, a],
      ].map(([o, c]) => B.v(o[0] + c[0], o[1] + c[1], o[2] + c[2], n[0] / nl, n[1] / nl, n[2] / nl, 0, 0, col, 0));
      B.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
    }
  };
  for (const e of roads.edges) if (e.cls === 'rail') track(e);
  /** The railway: two steel rails, and a timber trestle wherever the ground drops away. */
  function track(e) {
    const step = 7,
      n = Math.max(1, Math.round(e.len / step));
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const q = roads.at(e, (e.len * i) / n, {});
      q.br = e.br[q.i] && e.br[Math.min(e.n - 1, q.i + 1)];
      const at = (l, y) => [q.x - q.tz * l, y, q.z + q.tx * l];
      const B = tile(solid, q.x, q.z);
      if (prev) {
        const bt = (l, y) => [prev.x - prev.tz * l, y, prev.z + prev.tx * l];
        for (const l of [-0.74, 0.74]) beam(B, bt(l, prev.y + 0.0), at(l, q.y + 0.0), 0.075, 2, 0.15);
        if (q.br || prev.br) for (const l of [-1.55, 0, 1.55]) beam(B, bt(l, prev.y - 0.42), at(l, q.y - 0.42), 0.32, 3, 0.5);
      }
      if (q.br || (prev && prev.br)) {
        for (let k = -4; k <= 4; k++) {
          const t = roads.at(e, Math.min(e.len, Math.max(0, (e.len * i) / n + k * 0.78)), {});
          beam(
            B,
            [t.x + t.tz * 2.1, t.y - 0.13, t.z - t.tx * 2.1],
            [t.x - t.tz * 2.1, t.y - 0.13, t.z + t.tx * 2.1],
            0.26,
            3,
            0.15,
          );
        }
      }
      if (q.br) {
        const gy = ground.terrain(q.x, q.z) - 0.5,
          H = q.y - 0.7 - gy;
        const over = roads.query(q.x, q.z, gy + 1, {});
        if (H > 1 && !(over.e && over.e !== e && over.d < over.e.half + 1)) {
          beam(B, at(-2.3, q.y - 0.72), at(2.3, q.y - 0.72), 0.34, 3);
          const foot = 1.7 + H * 0.16;
          for (const [a, b] of [
            [-1.7, -foot],
            [-0.55, -foot * 0.36],
            [0.55, foot * 0.36],
            [1.7, foot],
          ])
            beam(B, at(a, q.y - 0.8), at(b, gy), 0.3, 3);
          for (let y = 5; y < H - 1; y += 5) {
            const w0 = 1.7 + (foot - 1.7) * (y / H),
              w1 = 1.7 + (foot - 1.7) * (Math.min(H, y + 5) / H),
              Y = q.y - 0.8;
            beam(B, at(-w0 - 0.3, Y - y), at(w0 + 0.3, Y - y), 0.24, 3);
            beam(B, at(-w0, Y - y), at(w1, Y - Math.min(H, y + 5)), 0.16, 3);
            beam(B, at(w0, Y - y), at(-w1, Y - Math.min(H, y + 5)), 0.16, 3);
          }
          walls.push([...((p) => [p[0], p[2]])(at(-2, 0)), ...((p) => [p[0], p[2]])(at(2, 0)), gy - 1, q.y - 0.9]);
        }
      }
      prev = q;
    }
  }
  for (const e of roads.edges) {
    if (e.town || e.cls === 'runway' || e.cls === 'rail') continue;
    const h = e.half + 0.35;
    let run = null;
    const step = 8;
    const n = Math.max(1, Math.round(e.len / step));
    let prev = null;
    const railL = [],
      railR = [],
      Q = [];
    for (let i = 0; i <= n; i++) {
      const s = (e.len * i) / n,
        q = roads.at(e, s, {});
      q.s = s;
      const br = e.br[q.i] && e.br[Math.min(e.n - 1, q.i + 1)];
      const free = s > (e.trimA || 0) + 5 && s < e.len - (e.trimB || 0) - 5;
      q.br = br;
      if (prev && (br || prev.br)) {
        const B = tile(solid, q.x, q.z);
        block(
          B,
          prev,
          q,
          [
            [-h - 0.32, -0.02],
            [h + 0.32, -0.02],
            [h * 0.72, -1.25],
            [-h * 0.72, -1.25],
          ].reverse(),
          0,
        );
        // the parapets stop where the junction starts
        const s0 = Math.max(prev.s, (e.trimA || 0) + 0.3),
          s1 = Math.min(s, e.len - (e.trimB || 0) - 0.3);
        if (s1 - s0 > 0.4) {
          const a = roads.at(e, s0, {}),
            b = roads.at(e, s1, {});
          for (const sd of [-1, 1]) {
            const P = [
              [sd * (h + 0.02), 0.62],
              [sd * (h + 0.3), 0.62],
              [sd * (h + 0.3), -0.05],
              [sd * (h + 0.02), -0.05],
            ];
            block(B, a, b, sd > 0 ? P : P.reverse(), 0);
            walls.push([
              a.x - a.tz * sd * h,
              a.z + a.tx * sd * h,
              b.x - b.tz * sd * h,
              b.z + b.tx * sd * h,
              Math.min(a.y, b.y) - 1,
              Math.max(a.y, b.y) + 1.1,
            ]);
          }
        }
      }
      if (br) {
        if (!run) run = { a: q, last: -99, pts: [] };
        run.pts.push(q);
        if (s - run.last > 27) {
          run.last = s;
          const gy = ground.terrain(q.x, q.z);
          if (q.y - gy > 3.2) run.pts[run.pts.length - 1].pier = gy;
        }
      }
      if ((!br || i === n) && run) {
        const len = run.pts.length * step,
          B0 = run.pts;
        const deep = Math.max(...B0.map((p) => p.y - ground.terrain(p.x, p.z)));
        const yaw = Math.atan2(B0[0].tz, B0[0].tx) + Math.PI / 2;
        if (len > 150 && deep > 38) {
          const m = B0.length;
          const arch = (t) => -4 - deep * 0.62 * (2 * t - 1) ** 2;
          for (let k = 1; k < m; k++) {
            const a = { ...B0[k - 1], bank: 0 },
              b = { ...B0[k], bank: 0 };
            const ya = arch((k - 1) / (m - 1)),
              yb = arch(k / (m - 1));
            a.y += ya;
            b.y += yb;
            const B = tile(solid, b.x, b.z);
            for (const x of [-h * 0.55, h * 0.55])
              block(
                B,
                a,
                b,
                [
                  [x - 0.8, 0.9],
                  [x + 0.8, 0.9],
                  [x + 0.8, -0.9],
                  [x - 0.8, -0.9],
                ].reverse(),
                0,
              );
            if (k % 3 === 0)
              for (const x of [-h * 0.55, h * 0.55])
                column(B, b.x - b.tz * x, b.y + 0.4, B0[k].y - 1.1, b.z + b.tx * x, 0.45, 0.45, yaw, 0);
          }
          for (const p of [B0[0], B0[m - 1]])
            column(tile(solid, p.x, p.z), p.x, ground.terrain(p.x, p.z) - 3, p.y - 1.1, p.z, h * 0.8, 1.4, yaw, 0);
        } else
          for (const p of B0)
            if (p.pier != null) {
              const B = tile(solid, p.x, p.z),
                yw = Math.atan2(p.tz, p.tx) + Math.PI / 2;
              column(B, p.x, p.pier - 2, p.y - 1.9, p.z, h * 0.34, 0.75, yw, 0);
              column(B, p.x, p.y - 2.0, p.y - 1.15, p.z, h * 0.68, 0.95, yw, 0);
            }
        run = null;
      }
      // rail where the ground falls away
      for (const [sd, R] of [
        [-1, railL],
        [1, railR],
      ]) {
        const x = q.x - q.tz * sd * (h + 6.5),
          z = q.z + q.tx * sd * (h + 6.5);
        const t = ground.terrain(x, z),
          t2 = ground.terrain(q.x - q.tz * sd * (h + 3.4), q.z + q.tx * sd * (h + 3.4));
        const need = !br && free && e.cls !== 'dirt' && (q.y - t > 2.3 || t < 0.4) && q.y - t2 > 0.45;
        const near = roads.query(x, z, null);
        const other = near.e && near.e !== e && near.d < near.e.half + 3;
        R.push(need && crossed(q.x - q.tz * sd * h, q.z + q.tx * sd * h) ? false : need && !other ? q : null);
      }
      prev = q;
      Q.push(q);
    }
    for (const [sd, R] of [
      [-1, railL],
      [1, railR],
    ]) {
      for (let i = 1; i < R.length - 1; i++)
        if (R[i] === null && R[i - 1] && R[i + 1]) {
          const q = roads.at(e, (e.len * i) / n, {});
          if (!e.br[q.i]) R[i] = q;
        }
      let i = 0;
      while (i < R.length) {
        if (!R[i]) {
          i++;
          continue;
        }
        let j = i;
        while (j + 1 < R.length && R[j + 1]) j++;
        if (j - i < 2) for (let k = i; k <= j; k++) R[k] = null;
        else
          for (let k = i; k < j; k++) {
            const a = R[k],
              b = R[k + 1],
              B = tile(solid, b.x, b.z);
            const l0 = sd * (h + 0.5);
            const P = [
              [l0, 0.78],
              [l0 + sd * 0.05, 0.7],
              [l0, 0.62],
              [l0 + sd * 0.05, 0.54],
              [l0, 0.46],
              [l0 + sd * 0.09, 0.46],
              [l0 + sd * 0.09, 0.78],
            ];
            block(B, { ...a, y: a.y - 0.08 }, { ...b, y: b.y - 0.08 }, sd > 0 ? P : P.reverse(), 1);
            const yw = Math.atan2(b.tz, b.tx);
            for (const t of [0, 0.5]) {
              const x = lerp(a.x, b.x, t) - lerp(a.tz, b.tz, t) * (l0 + sd * 0.16),
                z = lerp(a.z, b.z, t) + lerp(a.tx, b.tx, t) * (l0 + sd * 0.16),
                y = lerp(a.y, b.y, t);
              column(B, x, y - 1.1, y + 0.66, z, 0.06, 0.08, yw, 1);
            }
            walls.push([
              a.x - a.tz * l0,
              a.z + a.tx * l0,
              b.x - b.tz * l0,
              b.z + b.tx * l0,
              Math.min(a.y, b.y) - 1,
              Math.max(a.y, b.y) + 1,
            ]);
          }
        i = j + 1;
      }
      // every barrier begins and ends with a rail that bends away from the road, so that nobody meets a blunt end
      const on = (i) => Q[i].br || !!R[i];
      for (let i = 1; i < Q.length; i++) {
        if (on(i) === on(i - 1)) continue;
        const dir = on(i) ? -1 : 1,
          deck = on(i) ? Q[i].br : Q[i - 1].br,
          s0 = on(i) === !!deck ? Q[i - 1].s : Q[i].s,
          room = dir < 0 ? s0 - (e.trimA || 0) - 1 : e.len - (e.trimB || 0) - 1 - s0,
          L = Math.min(15, room);
        if (L < 6) continue;
        const l0 = deck ? h + 0.16 : h + 0.5,
          pts = [0, 0.5, 1].map((t) => {
            const q = roads.at(e, s0 + dir * L * t, {}),
              l = sd * (l0 + 3.4 * t * t);
            return { x: q.x - q.tz * l, z: q.z + q.tx * l, y: q.y + q.bank * l - 0.08 - 0.25 * t, bank: 0 };
          });
        const end = roads.query(pts[2].x, pts[2].z, null);
        if (end.e && end.e !== e && end.d < end.e.half + 2.5) continue;
        if (pts.some((q) => crossed(q.x, q.z))) continue;
        for (let k = 0; k < 2; k++) {
          const a = dir > 0 ? pts[k] : pts[k + 1],
            b = dir > 0 ? pts[k + 1] : pts[k],
            dx = b.x - a.x,
            dz = b.z - a.z,
            m = Math.hypot(dx, dz),
            B = tile(solid, b.x, b.z);
          a.tx = b.tx = dx / m;
          a.tz = b.tz = dz / m;
          const P = [
            [0, 0.78],
            [sd * 0.05, 0.7],
            [0, 0.62],
            [sd * 0.05, 0.54],
            [0, 0.46],
            [sd * 0.09, 0.46],
            [sd * 0.09, 0.78],
          ];
          block(B, a, b, sd > 0 ? P : P.reverse(), 1);
          column(B, a.x - a.tz * sd * 0.16, a.y - 1.2, a.y + 0.66, a.z + a.tx * sd * 0.16, 0.06, 0.08, Math.atan2(dz, dx), 1);
          walls.push([a.x, a.z, b.x, b.z, Math.min(a.y, b.y) - 1, Math.max(a.y, b.y) + 1]);
        }
      }
    }
  }
  /** x, z: the middle of the tile. */
  const list = (m) =>
    [...m].map(([k, b]) => {
      const [i, j] = k.split(',').map(Number);
      return { k, geo: b.geo(), x: (i + 0.5) * T - half, z: (j + 0.5) * T - half };
    });
  return {
    tiles: list(tiles),
    solid: list(solid),
    walls,
  };
}

const ROAD_MAP = /* glsl */ `
{
  vec2 P = vWPos.xz; float ty = vRoad.z, lat = vRoad.x, al = vRoad.y, hw = vRoad.w; float dist = distance(vWPos, uCam); vec2 dx = dFdx(P), dy = dFdy(P); float far = smoothstep(16.0, 85.0, dist); tN = normalize(vRN); vec4 nz = texture2D(uNoise, P / 47.0), nz2 = texture2D(uNoise, P / 9.0);
  bool rail = ty > 8.5; bool dirt = ty > 7.5 || (ty > 3.5 && ty < 4.5), cob = (ty > 2.5 && ty < 3.5) || (ty > 6.5 && ty < 7.5); float l = rail ? 14.0 : dirt ? 11.0 : cob ? 9.0 : 8.0; gRed = smoothstep(.2, .72, texture2D(uSplatB, (P - uWorld.x) / uWorld.y + .5 / 1024.0).b + (nz.r - .5) * .3); Lay A = layer(l, P * (cob ? 1.35 : 1.0), dx, dy, cob ? far * .8 : far); vec3 c = A.a.rgb, dn = A.n; float al2 = abs(lat); float fw = max(fwidth(lat), 1e-4), fa = max(fwidth(al), 1e-4); float line = 0.0; vec3 lc = vec3(.62, .60, .55);
  #define BAND(x, c0, w0) (1.0 - smoothstep(w0 - fw * .5, w0 + fw * .9, abs((x) - (c0))))
  #define DASH(p, on) (smoothstep(0.0, fa, fract(al / p) * p) * (1.0 - smoothstep(on - fa, on, fract(al / p) * p)))
  if (!dirt && !cob) { float pat = smoothstep(.52, .6, nz.r) * .22; c = mix(c * (.82 + nz.b * .3), c * .72, pat);
    if (ty < 5.5) { float lanes = ty < .5 ? 2.0 : 1.0; float lw = hw / lanes; float lp = mod(al2, lw) - lw * .5; float w1 = (abs(lp) - .85) * 2.2; float wear = exp(-w1 * w1); c *= 1.0 + wear * .16 - exp(-lp * lp * 2.56) * .13;
      if (ty < .5) { line = max(BAND(al2, hw - .42, .075), 0.0); float yl = BAND(al2, .17, .065); float ds = BAND(al2, hw * .5, .07) * DASH(12.0, 4.2); line = max(line, max(yl, ds)); }
      else if (ty < 1.5) { line = BAND(al2, hw - .34, .06); float seg = step(.62, fract(sin(floor(al / 170.0) * 91.7) * 437.5)); float yl = max(BAND(al2, .14, .055) * seg, BAND(lat, 0.0, .065) * DASH(9.0, 3.6) * (1.0 - seg)); line = max(line, yl); }
      else if (ty < 2.5) { float z = step(.9, al) * (1.0 - step(3.3, al)) * step(al2, hw - .5); float zb = z * smoothstep(.0, .06, abs(fract(lat / 1.1) - .5) - .22); float stop = BAND(al, 4.3, .16) * step(0.0, lat * uSideOfRoad); float mid = BAND(lat, 0.0, .055) * DASH(5.0, 2.2) * step(5.2, al); line = max(max(zb, stop), mid); }
      else { line = max(BAND(al2, hw - .8, .22), BAND(lat, 0.0, .24) * DASH(38.0, 22.0)); float th = step(6.0, al) * step(al, 30.0) * smoothstep(0.0, .1, abs(fract(lat / 2.4) - .5) - .25) * step(al2, hw - 2.0); line = max(line, th); } }
    line *= smoothstep(.30, .52, nz2.b * .6 + nz.r * .5) * .88 * (1.0 - smoothstep(420.0, 900.0, dist)); c = mix(c, lc * (.8 + A.a.a * .3), line); }
  float edge = ty < 5.5 ? al2 - hw : (lat - .82) * 6.0; float town = step(1.5, ty) * step(ty, 3.5); float ed = smoothstep(-.75, .35, edge + (nz2.r - .5) * 1.5 + (A.a.a - .5) * .4) * (1.0 - town); if (cob) ed *= .6;
  if (ed > .01) { vec4 sa = texture2D(uSplatA, (P - uWorld.x) / uWorld.y); Lay D = layer(11.0, P, dx, dy, far); vec3 dc = mix(D.a.rgb, D.a.rgb * vec3(1.06, 1.02, .96), sa.r); if (dirt) { dc *= .92; } c = mix(c, dc, ed * (dirt ? .4 : .95)); dn = mix(dn, D.n, ed); }
  if (rail) { float tie = step(abs(fract(al / .62) - .5), .21) * step(al2, 1.28) * (1.0 - smoothstep(60.0, 220.0, dist)); vec3 wood = mix(vec3(.12, .085, .06), vec3(.25, .19, .145), nz2.b) * (.8 + nz2.r * .4); c = mix(c, wood, tie * .92); c = mix(c, vec3(.16, .13, .11), .35 * (1.0 - smoothstep(.2, 1.1, abs(al2 - .74)))); }
  else if (dirt) { float rt = (al2 - 1.0) * 1.7; float rut = exp(-rt * rt); c *= 1.0 - rut * .2 * step(ty, 7.0); c = mix(c, c * vec3(.86, .92, .74), smoothstep(.5, 1.0, exp(-lat * lat * 1.69)) * .35 * step(ty, 7.0)); }
  vec4 sm = texture2D(uSnowMap, (P - uWorld.x) / uWorld.y + .5 / 1024.0); float rs = rail ? groundSnow(vWPos.y, sm) : roadSnow(vWPos.y, sm), sno = 0.0; if (ty < 5.5) rs = mix(rs, max(rs, groundSnow(vWPos.y, sm)), smoothstep(hw - .1, hw + .9, al2 + (nz2.b - .5) * .8)); else if (ty < 8.5) rs = mix(rs, max(rs, groundSnow(vWPos.y, sm)), smoothstep(.72, 1.05, lat + (nz2.b - .5) * .3));
  if (rs > .01) { float lw = ty < .5 ? hw * .5 : hw, tr = exp(-pow((abs(mod(al2, lw) - lw * .5) - .85) * 1.7, 2.0)); if (cob || ty > 5.5) tr = .3; float berm = smoothstep(hw - 1.5, hw + .1, al2) * step(ty, 5.5); sno = smoothstep(.42, .86, rs * 1.12 + (nz2.b - .5) * .55 + (nz.g - .5) * .5 + berm * .42 - tr * .34 * (1.0 - uSnow.y * .8)); Lay S = layer(12.0, P, dx, dy, far); c = mix(c * mix(1.0, .72, rs), S.a.rgb * mix(vec3(.80, .81, .84), vec3(.98), clamp(berm + uSnow.y * .7, 0.0, 1.0)), sno); dn = mix(dn, S.n, sno); }
  c *= mix(.86, 1.14, nz.r); float pud = smoothstep(.56, .66, nz.g + nz2.r * .12) * smoothstep(.5, 1.0, uWet) * smoothstep(.96, .985, tN.y); tWet = max(uWet, rs * .55) * (1.0 - sno * .85); tGloss = pud * (1.0 - sno); c *= mix(1.0, .5, tWet); vec3 T = vec3(1.0, 0.0, 0.0), B2 = vec3(0.0, 0.0, 1.0); tN = normalize(tN + (T * dn.x - B2 * dn.y) * (1.0 - pud) * .8); if (uRain > .1 && pud > .1 && dist < 40.0) { vec2 g = P * 2.4; vec2 id = floor(g); float ph = fract(uTime * 1.6 + h21(id)); float d = length(fract(g) - .5 - (h22(id) - .5) * .5); float rg = sin((d - ph * .5) * 60.0) * smoothstep(.09, .0, abs(d - ph * .5)) * (1.0 - ph); tN = normalize(tN + vec3(rg, 0.0, rg) * .22 * pud); }
  tAO = mix(1.0, dn.z, (1.0 - far) * .8); diffuseColor.rgb = c;
}`;
/** side: 1 where people drive on the right, -1 where they drive on the left. */
export function roadMaterial(side = 1) {
  return enhance(new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), {
    vPars: 'attribute vec4 aRoad; varying vec4 vRoad; varying vec3 vRN;',
    vTransform: 'vRoad = aRoad; vRN = normal;',
    fPars: `varying vec4 vRoad; varying vec3 vRN; uniform float uSideOfRoad;\n${NOISE_GLSL}\n${TERRAIN_FRAG}`,
    uniforms: { uSideOfRoad: { value: side } },
    fMap: ROAD_MAP,
    fNormal: 'normal = normalize((viewMatrix * vec4(tN, 0.0)).xyz);',
    // asphalt is dark, but headlamps still show on it
    fEmissive: 'totalEmissiveRadiance += headLight(vWPos, vec3(0.0, 1.0, 0.0)) * (.022 + diffuseColor.rgb * .2);',
    ao: 'tAO',
    fOut: WET_OUT,
    key: 'road',
  });
}
export function solidMaterial() {
  return enhance(new THREE.MeshLambertMaterial(), {
    vPars: 'attribute vec4 aRoad; varying vec4 vRoad; varying vec3 vRN;',
    vTransform: 'vRoad = aRoad; vRN = normal;',
    fPars: `precision highp sampler2DArray; uniform sampler2DArray uGA; uniform sampler2D uNoise; varying vec4 vRoad; varying vec3 vRN;`,
    fMap: `{ vec2 q = abs(vRN.y) > .7 ? vWPos.xz : abs(vRN.x) > abs(vRN.z) ? vWPos.zy : vWPos.xy; float n = texture2D(uNoise, q / 11.0).r, s = texture2D(uNoise, vec2(q.x / 5.0, q.y / 38.0)).b; vec3 c = mix(vec3(.36, .33, .29), vec3(.56, .52, .46), n) * mix(.72, 1.05, s); if (vRoad.z > .5) c = mix(vec3(.40, .41, .42), vec3(.52, .52, .51), n) * mix(.7, 1.0, s); if (vRoad.z > 1.5) c = vRN.y > .7 ? vec3(.55, .55, .54) : vec3(.25, .17, .13); if (vRoad.z > 2.5) c = mix(vec3(.115, .08, .055), vec3(.27, .20, .145), n) * mix(.7, 1.15, s); if (vRN.y > .5) c = mix(c, vec3(.88, .91, .96), thingSnow(vWPos.y) * smoothstep(.5, .8, vRN.y) * step(vRoad.z, 2.6) * (vRoad.z > 1.5 ? .0 : .85)); diffuseColor.rgb = c * mix(1.0, .7, uWet); }`,
    key: 'solid',
  });
}
