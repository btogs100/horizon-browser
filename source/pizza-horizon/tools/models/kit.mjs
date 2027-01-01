// Modelling kit for the offline asset build: meshes, primitives, lofts and patches that hug a surface.
import earcutModule from 'three/src/extras/lib/earcut.js';
import { clamp, lerp, smooth, sat } from '../../src/core/math.js';
const earcut = earcutModule.default || earcutModule;

export const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};

/** Smooth 1D curve through [t, value] keys (monotone cubic, so profiles never overshoot). */
export function curve(keys) {
  const k = keys.map((p) => p.slice()).sort((a, b) => a[0] - b[0]),
    n = k.length;
  if (n === 1) return () => k[0][1];
  const d = [],
    m = [];
  for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0] || 1e-6));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (t) => {
    if (t <= k[0][0]) return k[0][1];
    if (t >= k[n - 1][0]) return k[n - 1][1];
    let i = 0;
    while (t > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0],
      u = (t - k[i][0]) / h,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * k[i + 1][1] + (u3 - u2) * h * m[i + 1]
    );
  };
}
/** Catmull-Rom through 2D/3D points. */
export function spline(pts, n, closed = false) {
  const N = pts.length,
    out = [],
    g = (i) => (closed ? pts[((i % N) + N) % N] : pts[clamp(i, 0, N - 1)]),
    S = closed ? N : N - 1;
  for (let i = 0; i <= n; i++) {
    const f = Math.min((i / n) * S, S - 1e-9),
      k = Math.floor(f),
      t = f - k,
      a = g(k - 1),
      b = g(k),
      c = g(k + 1),
      d = g(k + 2);
    out.push(
      b.map(
        (_, j) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t),
      ),
    );
  }
  return out;
}

export const rgb = (h) => {
  h = h.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, '$&$&');
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
};

/** Triangle soup with per-vertex color and a (rough, metal) pair in uv. */
export class Mesh {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.u = [];
    this.i = [];
  }
  get count() {
    return this.p.length / 3;
  }
  vert(p, n, c = [1, 1, 1], u = [0.5, 0]) {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.c.push(c[0], c[1], c[2]);
    this.u.push(u[0], u[1]);
    return this.count - 1;
  }
  tri(a, b, c) {
    this.i.push(a, b, c);
  }
  quad(a, b, c, d) {
    this.i.push(a, b, c, a, c, d);
  }
  add(m, M = null) {
    const o = this.count;
    for (let k = 0; k < m.count; k++) {
      let p = [m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]],
        n = [m.n[k * 3], m.n[k * 3 + 1], m.n[k * 3 + 2]];
      if (M) {
        p = M.pt(p);
        n = v3.norm(M.dir(n));
      }
      this.p.push(...p);
      this.n.push(...n);
      this.c.push(m.c[k * 3], m.c[k * 3 + 1], m.c[k * 3 + 2]);
      this.u.push(m.u[k * 2], m.u[k * 2 + 1]);
    }
    const f = M && M.flip;
    for (let k = 0; k < m.i.length; k += 3)
      f ? this.i.push(m.i[k] + o, m.i[k + 2] + o, m.i[k + 1] + o) : this.i.push(m.i[k] + o, m.i[k + 1] + o, m.i[k + 2] + o);
    return this;
  }
  mirrorX() {
    const m = new Mesh();
    m.add(this, { pt: (p) => [-p[0], p[1], p[2]], dir: (n) => [-n[0], n[1], n[2]], flip: true });
    return m;
  }
  sym() {
    const m = this.mirrorX();
    return this.add(m);
  }
  paint(c, rough = 0.5, metal = 0) {
    const q = typeof c === 'string' ? rgb(c) : c;
    for (let k = 0; k < this.count; k++) {
      this.c[k * 3] = q[0];
      this.c[k * 3 + 1] = q[1];
      this.c[k * 3 + 2] = q[2];
      this.u[k * 2] = rough;
      this.u[k * 2 + 1] = metal;
    }
    return this;
  }
  /** Recomputes smooth normals, splitting where faces meet at more than `deg`. */
  smooth(deg = 40) {
    const cosT = Math.cos((deg * Math.PI) / 180),
      key = (k) =>
        `${Math.round(this.p[k * 3] * 2e4)},${Math.round(this.p[k * 3 + 1] * 2e4)},${Math.round(this.p[k * 3 + 2] * 2e4)}`;
    const F = this.i.length / 3,
      fn = [],
      groups = new Map();
    const P = (k) => [this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]];
    for (let f = 0; f < F; f++) {
      const a = P(this.i[f * 3]),
        b = P(this.i[f * 3 + 1]),
        c = P(this.i[f * 3 + 2]);
      fn.push(v3.cross(v3.sub(b, a), v3.sub(c, a)));
      for (let k = 0; k < 3; k++) {
        const q = key(this.i[f * 3 + k]);
        if (!groups.has(q)) groups.set(q, []);
        groups.get(q).push(f);
      }
    }
    const out = new Mesh(),
      un = fn.map(v3.norm),
      cache = new Map();
    for (let f = 0; f < F; f++) {
      const ids = [];
      for (let k = 0; k < 3; k++) {
        const v = this.i[f * 3 + k];
        let n = [0, 0, 0];
        for (const g of groups.get(key(v))) if (v3.dot(un[f], un[g]) > cosT) n = v3.add(n, fn[g]);
        n = v3.norm(n);
        const ck = `${v}|${n.map((x) => Math.round(x * 200)).join()}`;
        let id = cache.get(ck);
        if (id === undefined) {
          id = out.vert(P(v), n, this.c.slice(v * 3, v * 3 + 3), this.u.slice(v * 2, v * 2 + 2));
          cache.set(ck, id);
        }
        ids.push(id);
      }
      out.tri(...ids);
    }
    Object.assign(this, { p: out.p, n: out.n, c: out.c, u: out.u, i: out.i });
    return this;
  }
}

/** Row-major affine transform helper. */
export function xf({ t = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  const S = Array.isArray(s) ? s : [s, s, s];
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(r[0]),
    Math.sin(r[0]),
    Math.cos(r[1]),
    Math.sin(r[1]),
    Math.cos(r[2]),
    Math.sin(r[2]),
  ];
  const R = [
    cy * cz,
    sx * sy * cz - cx * sz,
    cx * sy * cz + sx * sz,
    cy * sz,
    sx * sy * sz + cx * cz,
    cx * sy * sz - sx * cz,
    -sy,
    sx * cy,
    cx * cy,
  ];
  const m = (p) => [
    R[0] * p[0] + R[1] * p[1] + R[2] * p[2],
    R[3] * p[0] + R[4] * p[1] + R[5] * p[2],
    R[6] * p[0] + R[7] * p[1] + R[8] * p[2],
  ];
  return {
    pt: (p) => v3.add(m([p[0] * S[0], p[1] * S[1], p[2] * S[2]]), t),
    dir: (n) => m([n[0] / S[0], n[1] / S[1], n[2] / S[2]]),
    flip: S[0] * S[1] * S[2] < 0,
  };
}

// ---- primitives -----------------------------------------------------------------------------------------------
export function box(w, h, d, bevel = 0) {
  const m = new Mesh(),
    x = w / 2,
    y = h / 2,
    z = d / 2,
    b = Math.min(bevel, x * 0.95, y * 0.95, z * 0.95);
  if (b <= 0) {
    const F = [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [-1, 0, 0],
        [0, 1, 0],
        [0, 0, -1],
      ],
      [
        [0, 1, 0],
        [0, 0, 1],
        [1, 0, 0],
      ],
      [
        [0, -1, 0],
        [0, 0, 1],
        [-1, 0, 0],
      ],
      [
        [0, 0, 1],
        [0, 1, 0],
        [-1, 0, 0],
      ],
      [
        [0, 0, -1],
        [0, 1, 0],
        [1, 0, 0],
      ],
    ];
    const H = [x, y, z];
    for (const [n, u, v] of F) {
      const q = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, c]) =>
        m.vert(
          [0, 1, 2].map((k) => (n[k] + u[k] * c + v[k] * a) * H[k]),
          n,
        ),
      );
      const p = v3.cross(v, u);
      v3.dot(p, n) > 0 ? m.quad(q[0], q[1], q[2], q[3]) : m.quad(q[0], q[3], q[2], q[1]);
    }
    return m;
  }
  // bevelled box = rounded octants from a coarse sphere pushed to the corners
  const N = 2,
    ang = [];
  for (let i = 0; i <= N; i++) ang.push((i / N) * (Math.PI / 2));
  const rows = [];
  const lat = [...ang.map((a) => -Math.PI / 2 + a), ...ang.map((a) => a)],
    lon = [];
  for (let q = 0; q < 4; q++) for (const a of ang) lon.push(q * (Math.PI / 2) + a);
  for (let i = 0; i < lat.length; i++) {
    const row = [];
    for (let j = 0; j < lon.length; j++) {
      const n = [Math.cos(lat[i]) * Math.cos(lon[j]), Math.sin(lat[i]), Math.cos(lat[i]) * Math.sin(lon[j])];
      const q = Math.floor(j / (N + 1));
      const sx = q === 0 || q === 3 ? 1 : -1,
        sz = q < 2 ? 1 : -1,
        sy = i <= N ? -1 : 1;
      row.push(m.vert([sx * (x - b) + n[0] * b, sy * (y - b) + n[1] * b, sz * (z - b) + n[2] * b], n));
    }
    rows.push(row);
  }
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < lon.length; j++) {
      const k = (j + 1) % lon.length;
      m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][k], rows[i][k]);
    }
  const cap = (r, up) => {
    const c = [0, 1, 2, 3].map((q) => rows[r][q * (N + 1)]);
    const o = c.map((k) => m.vert([m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]], [0, up, 0]));
    up > 0 ? m.quad(o[0], o[3], o[2], o[1]) : m.quad(o[0], o[1], o[2], o[3]);
  };
  cap(0, -1);
  cap(rows.length - 1, 1);
  return m;
}
/** Surface of revolution about +x (handy for wheels). profile: [[x, r], ...]. */
export function lathe(profile, seg = 24, deg = 35, arc = Math.PI * 2, a0 = 0) {
  const m = new Mesh();
  const rows = profile.map(([x, r]) => {
    const row = [];
    for (let j = 0; j <= seg; j++) {
      const a = a0 + (j / seg) * arc;
      row.push(m.vert([x, Math.sin(a) * r, Math.cos(a) * r], [0, 1, 0]));
    }
    return row;
  });
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < seg; j++) m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
  return m.smooth(deg);
}
export function cyl(r, h, seg = 16, r2 = r, axis = 'y', caps = true) {
  const pr = caps
    ? [
        [-h / 2, 1e-4],
        [-h / 2, r],
        [h / 2, r2],
        [h / 2, 1e-4],
      ]
    : [
        [-h / 2, r],
        [h / 2, r2],
      ];
  const m = lathe(pr, seg, 35);
  if (axis === 'x') return m;
  const o = new Mesh();
  return o.add(
    m,
    axis === 'y'
      ? { pt: (p) => [-p[1], p[0], p[2]], dir: (n) => [-n[1], n[0], n[2]] }
      : { pt: (p) => [-p[2], p[1], p[0]], dir: (n) => [-n[2], n[1], n[0]] },
  );
}
export function sphere(r, seg = 14, rings = 10, a0 = 0, a1 = Math.PI) {
  const pr = [];
  for (let i = 0; i <= rings; i++) {
    const a = lerp(a0, a1, i / rings);
    pr.push([-Math.cos(a) * r, Math.max(1e-4, Math.sin(a) * r)]);
  }
  return lathe(pr, seg, 80);
}
/** Tube along a 3D path. */
export function tube(path, r, seg = 8, closed = false) {
  const m = new Mesh(),
    n = path.length,
    rows = [];
  let up = [0, 1, 0];
  const R = Array.isArray(r) ? r : null;
  for (let i = 0; i < n; i++) {
    const a = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)],
      b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = v3.norm(v3.sub(b, a));
    if (Math.abs(v3.dot(up, t)) > 0.94) up = Math.abs(t[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1];
    const s = v3.norm(v3.cross(up, t)),
      u = v3.cross(t, s);
    up = u;
    const row = [];
    const rr = R ? R[i] : r;
    for (let j = 0; j < seg; j++) {
      const q = (j / seg) * Math.PI * 2,
        d = v3.add(v3.mul(s, Math.cos(q)), v3.mul(u, Math.sin(q)));
      row.push(m.vert(v3.add(path[i], v3.mul(d, rr)), d));
    }
    rows.push(row);
  }
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let j = 0; j < seg; j++) {
      const a = rows[i],
        b = rows[(i + 1) % n],
        k = (j + 1) % seg;
      m.quad(a[j], a[k], b[k], b[j]);
    }
  if (!closed)
    for (const [e, s] of [
      [0, -1],
      [n - 1, 1],
    ]) {
      const f = path[Math.max(0, Math.min(n - 1, e - s))],
        out = v3.norm(v3.sub(path[e], f)),
        c = m.vert(path[e], out),
        cap = rows[e].map((q) => m.vert([m.p[q * 3], m.p[q * 3 + 1], m.p[q * 3 + 2]], out));
      for (let j = 0; j < seg; j++) {
        const k = (j + 1) % seg;
        s < 0 ? m.tri(c, cap[k], cap[j]) : m.tri(c, cap[j], cap[k]);
      }
    }
  return m;
}
/** Extrudes a closed 2D outline (counter-clockwise in x,y) along z from z0 to z1. */
export function extrude(outline, z0, z1, holes = [], deg = 30) {
  const m = new Mesh();
  const flat = [],
    hi = [];
  for (const p of outline) flat.push(p[0], p[1]);
  for (const h of holes) {
    hi.push(flat.length / 2);
    for (const p of h) flat.push(p[0], p[1]);
  }
  const T = earcut(flat, hi, 2),
    n = flat.length / 2;
  for (const [z, s] of [
    [z1, 1],
    [z0, -1],
  ]) {
    const o = m.count;
    for (let k = 0; k < n; k++) m.vert([flat[k * 2], flat[k * 2 + 1], z], [0, 0, s]);
    for (let k = 0; k < T.length; k += 3) {
      const a = T[k],
        b = T[k + 1],
        c = T[k + 2];
      const ar =
        (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) -
        (flat[b * 2 + 1] - flat[a * 2 + 1]) * (flat[c * 2] - flat[a * 2]);
      ar > 0 === s > 0 ? m.tri(o + a, o + b, o + c) : m.tri(o + a, o + c, o + b);
    }
  }
  const side = (loop) => {
    let A = 0;
    for (let k = 0; k < loop.length; k++) {
      const a = loop[k],
        b = loop[(k + 1) % loop.length];
      A += a[0] * b[1] - b[0] * a[1];
    }
    return A > 0;
  };
  const wall = (loop, inner) => {
    const ccw = side(loop) !== inner;
    for (let k = 0; k < loop.length; k++) {
      const a = loop[k],
        b = loop[(k + 1) % loop.length];
      const q = [
        m.vert([a[0], a[1], z0], [0, 0, 0]),
        m.vert([b[0], b[1], z0], [0, 0, 0]),
        m.vert([b[0], b[1], z1], [0, 0, 0]),
        m.vert([a[0], a[1], z1], [0, 0, 0]),
      ];
      ccw ? m.quad(...q) : m.quad(q[0], q[3], q[2], q[1]);
    }
  };
  wall(outline, false);
  for (const h of holes) wall(h, true);
  return m.smooth(deg);
}

// ---- outlines in 2D views ---------------------------------------------------------------------------------------
export const rrect = (cx, cy, w, h, r = 0.02, n = 4) => {
  const o = [],
    x = w / 2,
    y = h / 2;
  r = Math.min(r, x, y);
  for (const [sx, sy, a] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (let i = 0; i <= n; i++) {
      const t = ((a + i / n) * Math.PI) / 2;
      o.push([cx + sx * (x - r) + Math.cos(t) * r, cy + sy * (y - r) + Math.sin(t) * r]);
    }
  return o;
};
export const circle = (cx, cy, r, n = 20, ry = r) =>
  Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * ry]);
/** Rounds the corners of a polygon; r may be a number or per-corner list. */
export function roundPoly(pts, r = 0.03, n = 4, open = false) {
  const o = [],
    N = pts.length;
  for (let i = 0; i < N; i++) {
    if (open && (i === 0 || i === N - 1)) {
      o.push(pts[i].slice());
      continue;
    }
    const p = pts[(i + N - 1) % N],
      q = pts[i],
      s = pts[(i + 1) % N],
      R = Array.isArray(r) ? r[i] : r;
    const a = [p[0] - q[0], p[1] - q[1]],
      b = [s[0] - q[0], s[1] - q[1]],
      la = Math.hypot(...a),
      lb = Math.hypot(...b),
      k = Math.min(R, la * 0.45, lb * 0.45);
    if (k < 1e-4) {
      o.push(q.slice());
      continue;
    }
    const A = [q[0] + (a[0] / la) * k, q[1] + (a[1] / la) * k],
      B = [q[0] + (b[0] / lb) * k, q[1] + (b[1] / lb) * k];
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      o.push([
        (1 - t) ** 2 * A[0] + 2 * (1 - t) * t * q[0] + t * t * B[0],
        (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * q[1] + t * t * B[1],
      ]);
    }
  }
  return o;
}
export const densify = (pts, step, closed = true) => {
  const o = [],
    N = pts.length;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = pts[i],
      b = pts[(i + 1) % N],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  if (!closed) o.push(pts[N - 1].slice());
  return o;
};

/** Fills a 2D outline with triangles no longer than `step` and drapes it over surf(a, b) -> {p, n}. */
export function patch(surf, outline, { holes = [], step = 0.12, off = 0.004, lip = 0, inset = 0, tol = 0 } = {}) {
  const O = densify(outline, step),
    H = holes.map((h) => densify(h, step));
  const pts = [],
    hi = [];
  for (const p of O) pts.push(p);
  for (const h of H) {
    hi.push(pts.length);
    pts.push(...h);
  }
  let T = earcut(pts.flat(), hi, 2);
  let tris = [];
  for (let k = 0; k < T.length; k += 3) tris.push([T[k], T[k + 1], T[k + 2]]);
  for (let it = 0; it < 7; it++) {
    const mid = new Map(),
      out = [];
    let split = false;
    const M = (a, b) => {
      const k = a < b ? a * 1e6 + b : b * 1e6 + a;
      if (!mid.has(k)) {
        mid.set(k, pts.length);
        pts.push([(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]);
      }
      return mid.get(k);
    };
    const L = (a, b) => {
      const l = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
      if (l > step * 1.3) return true;
      if (!tol || l < 0.03) return false;
      // on a curved surface: split until the flat triangle lies close to it
      const A = surf(...pts[a]).p,
        B = surf(...pts[b]).p,
        c = surf((pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2);
      return Math.abs(v3.dot(v3.sub(c.p, v3.mul(v3.add(A, B), 0.5)), c.n)) > tol;
    };
    for (const [a, b, c] of tris) {
      const ab = L(a, b),
        bc = L(b, c),
        ca = L(c, a),
        n = ab + bc + ca;
      if (!n) {
        out.push([a, b, c]);
        continue;
      }
      split = true;
      if (n === 3) {
        const x = M(a, b),
          y = M(b, c),
          z = M(c, a);
        out.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
      } else {
        let q = [a, b, c];
        if (n === 1) {
          if (bc) q = [b, c, a];
          else if (ca) q = [c, a, b];
          const x = M(q[0], q[1]);
          out.push([q[0], x, q[2]], [x, q[1], q[2]]);
        } else {
          if (!ab) q = [b, c, a];
          else if (!bc) q = [c, a, b];
          const x = M(q[0], q[1]),
            y = M(q[1], q[2]);
          out.push([x, q[1], y], [q[0], x, y], [q[0], y, q[2]]);
        }
      }
    }
    tris = out;
    if (!split) break;
  }
  const m = new Mesh();
  const S = pts.map((p) => surf(p[0], p[1]));
  for (const s of S) m.vert(v3.add(s.p, v3.mul(s.n, off - inset)), s.n);
  for (const [a, b, c] of tris) {
    const P = (k) => [m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]];
    const n = v3.cross(v3.sub(P(b), P(a)), v3.sub(P(c), P(a)));
    if (v3.len(n) < 1e-9) continue;
    v3.dot(n, S[a].n) > 0 ? m.tri(a, b, c) : m.tri(a, c, b);
  }
  if (lip)
    for (const loop of [O, ...H]) {
      const N = loop.length;
      for (let k = 0; k < N; k++) {
        const a = surf(...loop[k]),
          b = surf(...loop[(k + 1) % N]);
        const t = v3.norm(v3.sub(b.p, a.p));
        let n = v3.norm(v3.cross(t, a.n));
        const A = v3.add(a.p, v3.mul(a.n, off)),
          B = v3.add(b.p, v3.mul(b.n, off)),
          A2 = v3.sub(A, v3.mul(a.n, lip)),
          B2 = v3.sub(B, v3.mul(b.n, lip));
        const q = [m.vert(A, n), m.vert(B, n), m.vert(B2, n), m.vert(A2, n)];
        m.i.push(q[0], q[1], q[2], q[0], q[2], q[3], q[0], q[2], q[1], q[0], q[3], q[2]);
      }
    }
  return m;
}
/** Narrow ribbon along a 2D polyline draped on a surface: shut lines, trims, light strips. */
export function strip(surf, line, w, { off = 0.004, step = 0.08, closed = false, raise = 0 } = {}) {
  const L = densify(line, step, closed),
    n = L.length,
    m = new Mesh(),
    rows = [];
  for (let i = 0; i < n; i++) {
    const a = L[closed ? (i + n - 1) % n : Math.max(0, i - 1)],
      b = L[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0],
      dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    const A = surf(L[i][0] - (dy * w) / 2, L[i][1] + (dx * w) / 2),
      B = surf(L[i][0] + (dy * w) / 2, L[i][1] - (dx * w) / 2),
      C = surf(L[i][0], L[i][1]);
    rows.push([
      m.vert(v3.add(A.p, v3.mul(A.n, off)), A.n),
      m.vert(v3.add(C.p, v3.mul(C.n, off + raise)), C.n),
      m.vert(v3.add(B.p, v3.mul(B.n, off)), B.n),
    ]);
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = rows[i],
      b = rows[(i + 1) % n];
    for (let k = 0; k < 2; k++) {
      const P = (q) => [m.p[q * 3], m.p[q * 3 + 1], m.p[q * 3 + 2]];
      const nn = v3.cross(v3.sub(P(a[k + 1]), P(a[k])), v3.sub(P(b[k]), P(a[k])));
      v3.dot(nn, [m.n[a[k] * 3], m.n[a[k] * 3 + 1], m.n[a[k] * 3 + 2]]) > 0
        ? m.quad(a[k], a[k + 1], b[k + 1], b[k])
        : m.quad(a[k], b[k], b[k + 1], a[k + 1]);
    }
  }
  return m;
}
export { clamp, lerp, smooth, sat };
