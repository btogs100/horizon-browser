// Car builder: turns a design sheet (curves + 2D-view shapes) into meshes. +z forward, +x left, y up, origin on the ground
// under the middle of the wheelbase.
import {
  Mesh,
  box,
  cyl,
  lathe,
  tube,
  extrude,
  patch,
  strip,
  curve,
  spline,
  roundPoly,
  rgb,
  xf,
  v3,
  clamp,
  lerp,
  smooth,
  sat,
} from './kit.mjs';

export const C = {
  black: '#101114',
  rubber: '#1b1c1e',
  dark: '#24262a',
  gray: '#4a4d52',
  silver: '#b9bcc0',
  chrome: '#e6e8ea',
  seat: '#2b2623',
  tan: '#a5784c',
  red: '#a3161b',
  white: '#eceae4',
  wood: '#6b3f22',
  gold: '#c49a45',
  cloth: '#5b5148',
};
const T = {
  trim: [0.62, 0],
  gloss: [0.12, 0.1],
  chrome: [0.1, 1],
  metal: [0.32, 0.9],
  rubber: [0.92, 0],
  cloth: [0.95, 0],
  satin: [0.4, 0.2],
};
export const LAMP = { head: 0, tail: 1, brake: 2, reverse: 3, amber: 4, drl: 5 };

export class Shell {
  constructor(d) {
    this.d = d;
    this.zF = d.zF;
    this.zR = d.zR;
    this.w = curve(d.plan);
    this.deck = curve(d.deck);
    this.belt = curve(d.belt);
    this.sill = curve(d.sill);
    this.nose = curve(d.nose || [[0, 0]]);
    this.tail = curve(d.tail || [[0, 0]]);
    this.tuck = d.tuck ?? 0.93;
    this.bulge = d.bulge ?? 0.6;
    this.cap = d.cap ?? [0.09, 0.07];
    this.axF = d.wb / 2;
    this.axR = -d.wb / 2;
    this.Ra = d.r + (d.gap ?? 0.055);
    this.fl = d.flare || [0, 0];
    this.sh = d.shoulder ?? [0.975, 0.9, 0.62];
    this.cache = new Map();
  }
  sec(z) {
    // section as a dense polyline from the sill to the center-line
    const key = Math.round(z * 4e3);
    let s = this.cache.get(key);
    if (s) return s;
    const d = this.d;
    const w = this.w(z),
      y0 = this.sill(z),
      yb = this.belt(z),
      yd = this.deck(z),
      h = yb - y0;
    const S = this.sh;
    const pts = [
      [w * this.tuck, y0],
      [w * lerp(this.tuck, 1, 0.62), y0 + h * 0.24],
      [w, y0 + h * this.bulge],
      [w * S[0], yb],
      [w * S[1], lerp(yb, yd, 0.5)],
      [w * S[2], lerp(yb, yd, 0.86)],
      [w * S[2] * 0.5, lerp(yb, yd, 0.97)],
      [0, yd],
    ];
    const f = (zc, amt) => {
      if (!amt) return;
      const g = Math.exp(-(Math.abs((z - zc) / (this.Ra * 1.12)) ** 3));
      for (let i = 0; i < 4; i++) pts[i][0] += amt * g * [0.8, 1, 1, 0.55][i];
    };
    f(this.axF, this.fl[0]);
    f(this.axR, this.fl[1]);
    if (d.crease) {
      const c = d.crease;
      pts.splice(3, 0, [pts[2][0] * 0.4 + pts[3 - 0][0] * 0.6 + c, lerp(pts[2][1], pts[3][1], 0.55)]);
    }
    const P = spline(pts, 72);
    const L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    s = { P, L, len: L[L.length - 1], w };
    let ti = 0;
    for (let i = 1; i < P.length; i++) if (P[i][1] > P[ti][1] + 1e-5 && i < P.length * 0.72) ti = i;
    s.top = L[ti] / s.len;
    this.cache.set(key, s);
    return s;
  }
  at(s, t) {
    const q = clamp(t, 0, 1) * s.len,
      L = s.L;
    let lo = 0,
      hi = L.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      L[m] <= q ? (lo = m) : (hi = m);
    }
    const f = (q - L[lo]) / (L[hi] - L[lo] || 1);
    return [lerp(s.P[lo][0], s.P[hi][0], f), lerp(s.P[lo][1], s.P[hi][1], f)];
  }
  dz(z, y) {
    return this.nose(y) * smooth(this.zF - 0.55, this.zF, z) + this.tail(y) * smooth(this.zR + 0.55, this.zR, z);
  }
  pos(z, t) {
    const p = this.at(this.sec(z), t);
    return [p[0], p[1], z + this.dz(z, p[1])];
  }
  nrm(z, t) {
    const e = 0.012,
      a = this.pos(Math.min(this.zF, z + e), t),
      b = this.pos(Math.max(this.zR, z - e), t),
      c = this.pos(z, Math.min(1, t + e)),
      d = this.pos(z, Math.max(0, t - e));
    return v3.norm(v3.cross(v3.sub(c, d), v3.sub(a, b)));
  }
  tOfY(z, y) {
    const s = this.sec(z);
    let lo = 0,
      hi = s.top;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      this.at(s, m)[1] < y ? (lo = m) : (hi = m);
    }
    return (lo + hi) / 2;
  }
  tOfX(z, x) {
    const s = this.sec(z);
    let lo = 0.32,
      hi = 1;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      this.at(s, m)[0] > x ? (lo = m) : (hi = m);
    }
    return (lo + hi) / 2;
  }
  // surfaces addressed in blueprint views
  side = (z, y) => {
    let zz = z;
    for (let i = 0; i < 3; i++) zz = z - this.dz(zz, y);
    zz = clamp(zz, this.zR, this.zF);
    const t = this.tOfY(zz, y);
    return { p: this.pos(zz, t), n: this.nrm(zz, t) };
  };
  top = (x, z) => {
    const zz = clamp(z, this.zR, this.zF),
      t = this.tOfX(zz, Math.abs(x));
    const p = this.pos(zz, t),
      n = this.nrm(zz, t);
    return x < 0 ? { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] } : { p, n };
  };
  _end(x, y, f) {
    const zE = f ? this.zF : this.zR,
      sg = f ? 1 : -1,
      ax = Math.abs(x);
    const te = this.tOfY(zE, y),
      xe = this.at(this.sec(zE), te)[0];
    let p;
    if (ax <= xe) {
      const s = ax / xe;
      p = [ax, y, zE + this.dz(zE, y) + sg * this.cap[f ? 0 : 1] * (1 - s * s)];
    } else {
      let lo = 0,
        hi = 1.1;
      for (let i = 0; i < 20; i++) {
        const m = (lo + hi) / 2,
          z = zE - sg * m;
        this.at(this.sec(z), this.tOfY(z, y))[0] < ax ? (lo = m) : (hi = m);
      }
      const z = zE - sg * hi;
      p = [ax, y, z + this.dz(z, y)];
    }
    return p;
  }
  _face(x, y, f) {
    const e = 0.012,
      p = this._end(x, y, f),
      a = this._end(Math.abs(x) + e, y, f),
      b = this._end(Math.max(0, Math.abs(x) - e), y, f),
      c = this._end(x, y + e, f),
      d = this._end(x, y - e, f);
    let n = v3.norm(v3.cross(v3.sub(a, b), v3.sub(c, d)));
    if (n[2] * (f ? 1 : -1) < 0) n = v3.mul(n, -1);
    return x < 0 ? { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] } : { p, n };
  }
  front = (x, y) => this._face(x, y, true);
  rear = (x, y) => this._face(x, y, false);
}

export class House {
  // greenhouse sitting on the shell
  constructor(sh, g) {
    this.sh = sh;
    this.g = g;
    this.roof = curve(g.roof);
    this.wb = curve(g.base);
    this.wr = curve(g.top);
    this.edge = g.edge ?? 0.05;
    this.crown = g.crown ?? 0.02;
    this.z0 = g.z0;
    this.z1 = g.z1;
    this.cache = new Map();
  }
  sec(z) {
    const key = Math.round(z * 4e3);
    let s = this.cache.get(key);
    if (s) return s;
    const wb = this.wb(z),
      yb = this.sh.top(wb, z).p[1] - 0.012,
      yr = Math.max(this.roof(z), yb + 0.012),
      h = yr - yb,
      e = Math.min(this.edge, h * 0.4),
      wr = lerp(wb, this.wr(z), sat(h / 0.42));
    const pts = [
      [wb, yb],
      [lerp(wb, wr, 0.42) + 0.012 * sat(h * 3), yb + h * 0.45],
      [wr, yr - e],
      [wr - e * 1.25, yr - e * 0.28],
      [(wr - e) * 0.55, yr + this.crown * 0.7 * sat(h * 4)],
      [0, yr + this.crown * sat(h * 4)],
    ];
    const P = spline(pts, 60),
      L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    s = { P, L, len: L[L.length - 1], yb, yr, ye: yr - e, xe: wr };
    this.cache.set(key, s);
    return s;
  }
  at(s, t) {
    return Shell.prototype.at.call(this, s, t);
  }
  pos(z, t) {
    const p = this.at(this.sec(z), t);
    return [p[0], p[1], z];
  }
  nrm(z, t) {
    const e = 0.014,
      a = this.pos(Math.min(this.z0, z + e), t),
      b = this.pos(Math.max(this.z1, z - e), t),
      c = this.pos(z, Math.min(1, t + e)),
      d = this.pos(z, Math.max(0, t - e));
    return v3.norm(v3.cross(v3.sub(c, d), v3.sub(a, b)));
  }
  side = (z, y) => {
    z = clamp(z, this.z1, this.z0);
    const s = this.sec(z);
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      this.at(s, m)[1] < y ? (lo = m) : (hi = m);
    }
    const t = (lo + hi) / 2;
    return { p: this.pos(z, t), n: this.nrm(z, t) };
  };
  top = (x, z) => {
    z = clamp(z, this.z1, this.z0);
    const s = this.sec(z),
      ax = Math.abs(x);
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      this.at(s, m)[0] > ax ? (lo = m) : (hi = m);
    }
    const t = (lo + hi) / 2,
      p = this.pos(z, t),
      n = this.nrm(z, t);
    return x < 0 ? { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] } : { p, n };
  };
}

/** Letters and digits for number plates, three dots wide and five high, one number per row. */
const DOTS = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], Q: [2, 5, 5, 6, 3], R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7], 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6],
  4: [5, 5, 7, 1, 1], 5: [7, 4, 6, 1, 6], 6: [3, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 6],
}; // prettier-ignore
/** Two letters, three digits, two letters: every car has its own number, made from its id. */
function regOf(id) {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const L = id.toUpperCase().replace(/[^A-Z]/g, '');
  return `${L.slice(0, 2)} ${String(h % 1000).padStart(3, '0')} ${L.slice(-2)}`;
}
/** A long white plate with a blue strip at either end, the way they look on both sides of the border. dir: 1 front, -1 rear. */
function numberPlate(put, text, y, z, dir) {
  const slab = (w, h, x, yy, out, t, col) =>
    put(new Mesh().add(box(w, h, t, 0), xf({ t: [x * dir, yy, z + dir * out] })), col, 'trim');
  put(new Mesh().add(box(0.41, 0.1, 0.012, 0.004), xf({ t: [0, y, z + dir * 0.012] })), '#f3f3ee', 'trim');
  for (const e of [-1, 1]) slab(0.032, 0.09, e * 0.184, y, 0.019, 0.003, '#24489a');
  const U = 0.0114,
    step = 0.0424;
  let x = -((text.replace(/ /g, '').length - 1) * step + (text.split(' ').length - 1) * 0.02) / 2;
  for (const c of text) {
    if (c === ' ') {
      x += 0.02;
      continue;
    }
    const rows = [...DOTS[c]];
    for (let r = 0; r < 5; r++)
      for (let k = 0; k < 3; k++) {
        const on = (rr, kk) => rr < 5 && kk < 3 && rows[rr] & (4 >> kk);
        if (!on(r, k)) continue;
        // one box for as many dots as possible, to the right or downwards
        let w = 1,
          h = 1;
        while (on(r, k + w)) w++;
        if (w === 1) while (on(r + h, k)) h++;
        for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) rows[r + a] &= ~(4 >> (k + b));
        slab(U * w, U * h, x + (k - 1 + (w - 1) / 2) * U, y + (2 - r - (h - 1) / 2) * U, 0.0195, 0.003, '#23242c');
      }
    x += step;
  }
}

export function buildCar(d) {
  const paint = new Mesh(),
    glass = new Mesh(),
    trim = new Mesh(),
    lamps = new Mesh();
  const S = new Shell(d);
  const both = (m) => {
    const o = new Mesh();
    o.add(m);
    o.add(m.mirrorX());
    return o;
  };
  const T1 = (m, col, k = 'trim') => trim.add(m.paint(col, T[k][0], T[k][1]));
  const lamp = (m, type, col = '#ffffff') => {
    const c = rgb(col);
    for (let k = 0; k < m.count; k++) {
      m.c[k * 3] = c[0];
      m.c[k * 3 + 1] = c[1];
      m.c[k * 3 + 2] = c[2];
      m.u[k * 2] = (LAMP[type] + 0.5) / 8;
      m.u[k * 2 + 1] = 0;
    }
    lamps.add(m);
  };
  // --- body shell, following the wheel arches
  const zs = new Set([S.zR, S.zF]);
  const nU = Math.round(46 / Math.sqrt(d.step ?? 1));
  for (let i = 0; i <= nU; i++) zs.add(lerp(S.zR, S.zF, i / nU));
  for (const zc of [S.axF, S.axR])
    for (let i = 0; i <= 18; i++) {
      const z = zc - Math.cos((i / 18) * Math.PI) * S.Ra;
      if (z > S.zR && z < S.zF) zs.add(z);
    }
  for (const e of [S.zF, S.zR]) for (const k of [0.02, 0.05, 0.1, 0.16]) zs.add(e - Math.sign(e) * k);
  const holes = [...(d.cabin ? [{ z0: d.cabin.z0, z1: d.cabin.z1, w: d.cabin.w }] : []), ...(d.bed ? [d.bed] : [])];
  for (const h of holes) {
    zs.add(h.z0);
    zs.add(h.z1);
  }
  let Z = [...zs].sort((a, b) => a - b);
  Z = Z.filter((z, i) => i === 0 || z - Z[i - 1] > 0.006 || holes.some((h) => z === h.z0 || z === h.z1));
  // Rows follow the shoulder line along the whole car, and are cut off at the wheel arch instead of being squeezed above it.
  const ROWS = [...Array(9).keys()].map((i) => [i / 9, 0]);
  for (let i = 0; i < 12; i++) ROWS.push([i / 12, 1]);
  for (let i = 0; i <= 7; i++) ROWS.push([i / 7, 2]);
  const nV = ROWS.length - 1;
  // open: the wheels stand clear of the body, so nothing is cut out. spat: the rear wheels are covered down to this height.
  const arch = (z) => {
    let y = S.sill(z);
    if (d.open) return y;
    for (const zc of [S.axF, S.axR]) {
      const q = z - zc;
      if (Math.abs(q) >= S.Ra) continue;
      const a = d.r + Math.sqrt(S.Ra * S.Ra - q * q) * (d.archY ?? 1);
      y = Math.max(y, d.spat && zc < 0 ? Math.min(a, d.spat) : a);
    }
    return y;
  };
  const half = new Mesh(),
    exact = new Map();
  const pk = (p) => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`;
  const spread = (z) => {
    const b = S.tOfY(z, S.belt(z)),
      k = [0, b * 0.8, b + (1 - b) * 0.34, 1];
    return ROWS.map(([f, i]) => lerp(k[i], k[i + 1], f));
  };
  const row = (z, t1) => {
    const t0 = arch(z) > S.sill(z) + 1e-4 ? S.tOfY(z, arch(z)) : 0;
    return spread(z).map((u) => {
      const t = clamp(u, t0, t1),
        p = S.pos(z, t),
        n = S.nrm(z, t);
      if (t > 0.9995) n[0] = 0;
      exact.set(pk(p), v3.norm(n));
      return half.vert(p, n);
    });
  };
  const same = (a, b) =>
    half.p[a * 3] === half.p[b * 3] && half.p[a * 3 + 1] === half.p[b * 3 + 1] && half.p[a * 3 + 2] === half.p[b * 3 + 2];
  const cell = (a, b, c, e) => {
    // a quad with collapsed sides left out, split along its shorter diagonal
    const P = (k) => half.p.slice(k * 3, k * 3 + 3);
    const T =
      v3.len(v3.sub(P(a), P(c))) <= v3.len(v3.sub(P(b), P(e)))
        ? [
            [a, b, c],
            [a, c, e],
          ]
        : [
            [a, b, e],
            [b, c, e],
          ];
    for (const [x, y, w] of T) if (!same(x, y) && !same(y, w) && !same(x, w)) half.tri(x, y, w);
  };
  for (let i = 0; i < Z.length - 1; i++) {
    const m = (Z[i] + Z[i + 1]) / 2;
    const h = holes.find((q) => m < Math.max(q.z0, q.z1) && m > Math.min(q.z0, q.z1));
    const a = row(Z[i], h ? S.tOfX(Z[i], h.w) : 1),
      b = row(Z[i + 1], h ? S.tOfX(Z[i + 1], h.w) : 1);
    for (let j = 0; j < nV; j++) cell(a[j], a[j + 1], b[j + 1], b[j]);
  }
  for (const f of [1, 0]) {
    const zE = f ? S.zF : S.zR,
      sg = f ? 1 : -1,
      K = 7,
      rows = [],
      T = spread(zE);
    for (let k = 0; k <= K; k++) {
      const s = 1 - k / K,
        r = [];
      for (let j = 0; j <= nV; j++) {
        const p = S.at(S.sec(zE), T[j]);
        const x = p[0] * s,
          q = [x, p[1], zE + S.dz(zE, p[1]) + sg * S.cap[f ? 0 : 1] * (1 - s * s)];
        r.push(half.vert(q, [0, 0, sg]));
      }
      rows.push(r);
    }
    for (let k = 0; k < K; k++)
      for (let j = 0; j < nV; j++)
        f
          ? half.quad(rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j])
          : half.quad(rows[k][j], rows[k + 1][j], rows[k + 1][j + 1], rows[k][j + 1]);
  }
  half.smooth(d.hard ?? 48);
  for (let k = 0; k < half.count; k++) {
    // away from hard edges the true surface normal is better than one averaged from triangles
    const n = exact.get(pk(half.p.slice(k * 3, k * 3 + 3)));
    if (n && v3.dot(n, half.n.slice(k * 3, k * 3 + 3)) > 0.86) for (let a = 0; a < 3; a++) half.n[k * 3 + a] = n[a];
  }
  paint.add(both(half));
  // underbody, wheel wells
  {
    const u = new Mesh(),
      rows = [];
    for (const z of Z) {
      const y = S.sill(z) + 0.012,
        x = S.sec(z).P[0][0] * 0.985;
      rows.push([u.vert([x, y, z + S.dz(z, y)], [0, -1, 0]), u.vert([-x, y, z + S.dz(z, y)], [0, -1, 0])]);
    }
    for (let i = 0; i < rows.length - 1; i++) {
      if (!d.open && [S.axF, S.axR].some((zc) => Math.abs((Z[i] + Z[i + 1]) / 2 - zc) < S.Ra)) continue;
      u.quad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]);
    }
    T1(u, C.black, 'rubber');
    for (const zc of d.open ? [] : [S.axF, S.axR]) {
      const w = new Mesh(),
        rr = [],
        x1 = S.sec(zc).w + (zc > 0 ? S.fl[0] : S.fl[1]) - 0.012,
        x0 = x1 - d.tw - 0.22;
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI,
          y = d.r + Math.sin(a) * S.Ra * (d.archY ?? 1),
          z = zc - Math.cos(a) * S.Ra;
        const n = [0, -Math.sin(a), Math.cos(a)];
        const xe = Math.min(x1, S.side(z, Math.max(y, S.sill(z) + 0.02)).p[0] - 0.006);
        const yi = Math.min(y, S.top(x0, z).p[1] - 0.03),
          yo = Math.min(y, S.top(xe * 0.97, z).p[1] - 0.012);
        rr.push([
          w.vert([xe, Math.max(yo, S.sill(z)), z], n),
          w.vert([lerp(x0, xe, 0.5), Math.max(Math.min(y, S.top(lerp(x0, xe, 0.5), z).p[1] - 0.03), S.sill(z)), z], n),
          w.vert([x0, Math.max(yi, S.sill(z)), z], n),
        ]);
      }
      for (let i = 0; i < 16; i++) for (let k = 0; k < 2; k++) w.quad(rr[i][k], rr[i][k + 1], rr[i + 1][k + 1], rr[i + 1][k]);
      const c = w.vert([x0, d.r, zc], [1, 0, 0]);
      for (let i = 0; i < 16; i++) {
        const a = rr[i][2],
          b = rr[i + 1][2];
        const p = w.vert([w.p[a * 3], w.p[a * 3 + 1], w.p[a * 3 + 2]], [1, 0, 0]),
          q = w.vert([w.p[b * 3], w.p[b * 3 + 1], w.p[b * 3 + 2]], [1, 0, 0]);
        w.tri(c, q, p);
      }
      T1(both(w), '#0a0a0b', 'rubber');
    }
  }
  // arch lips
  if (d.lip !== 0 && !d.open)
    for (const zc of d.spat ? [S.axF] : [S.axF, S.axR]) {
      const L = d.lip ?? 0.012;
      const pts = [];
      for (let i = 0; i <= 22; i++) {
        const a = lerp(d.lipA ?? 0.12, Math.PI - (d.lipA ?? 0.12), i / 22),
          k = S.Ra + (d.lipW ? d.lipW / 2 - 0.004 : 0);
        pts.push([zc - Math.cos(a) * k, Math.max(S.sill(zc) + 0.01, d.r + Math.sin(a) * k * (d.archY ?? 1))]);
      }
      if (d.lipW) {
        T1(both(strip(S.side, pts, d.lipW, { off: 0.004, step: 0.05, raise: L })), d.lipCol || C.dark, 'trim');
      } else
        paint.add(
          both(
            tube(
              pts.map(([z, y]) => {
                const q = S.side(z, y);
                return v3.add(q.p, v3.mul(q.n, 0.001));
              }),
              L,
              6,
            ),
          ),
        );
    }
  // --- greenhouse
  let H = null;
  if (d.house) {
    const g = d.house;
    H = new House(S, g);
    const K = d.step ?? 1;
    const grow = (p, k = 0.02) => {
      const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
      return p.map((q) => {
        const dx = q[0] - c[0],
          dy = q[1] - c[1],
          l = Math.hypot(dx, dy) || 1;
        return [q[0] + (dx / l) * k, q[1] + (dy / l) * k];
      });
    };
    const silB = [],
      silT = [],
      topO = [];
    const N = 30;
    for (let i = 0; i <= N; i++) {
      const z = lerp(g.z1 + 0.004, g.z0 - 0.004, i / N),
        s = H.sec(z);
      silB.push([z, s.yb + 0.004]);
      silT.push([z, s.ye + 0.003]);
      topO.push([s.xe + 0.002, z]);
    }
    // a pickup's cab ends in a wall of its own, so its roof stops where that wall begins
    const back = d.bed && g.roof[1][0];
    if (back) {
      while (topO[1][1] < back) topO.shift();
      topO[0] = [H.sec(back).xe + 0.002, back];
    }
    const sideO = [...silB, ...silT.reverse()];
    const wins = (g.windows || []).map((w) => roundPoly(w.p, w.r ?? 0.04, 4));
    for (const w of wins) glass.add(both(patch(H.side, grow(w), { step: 0.14 * K, off: -0.004 })));
    const frame = patch(H.side, sideO, { holes: wins, step: 0.11 * K, off: 0.007, lip: 0.014 });
    g.sideMat === 'trim'
      ? T1(both(frame), C.black, 'gloss')
      : g.sideMat
        ? T1(both(frame), g.sideMat, 'gloss')
        : paint.add(both(frame));
    for (const w of wins)
      T1(
        both(strip(H.side, w, 0.016 * Math.min(1.6, K), { off: 0.0085, closed: true, step: 0.09 * K })),
        g.chrome ? C.chrome : C.black,
        g.chrome ? 'chrome' : 'gloss',
      );
    const topPoly = [
      ...topO.map((p) => p.slice()),
      ...topO
        .slice()
        .reverse()
        .map((p) => [-p[0], p[1]]),
    ];
    const tw = [g.ws, g.rw, ...(g.roofGlass || [])].filter(Boolean).map((w) =>
      roundPoly(
        w.p || [
          [w.w0, w.z0],
          [-w.w0, w.z0],
          [-w.w1, w.z1],
          [w.w1, w.z1],
        ],
        w.r ?? 0.05,
        4,
      ),
    );
    for (const w of tw) glass.add(patch(H.top, grow(w), { step: 0.15 * K, off: -0.004 }));
    const tp = patch(H.top, topPoly, { holes: tw, step: 0.13 * K, off: 0.007, lip: 0.014 });
    g.roofMat === 'black' ? T1(tp, C.black, 'gloss') : g.roofMat?.[0] === '#' ? T1(tp, g.roofMat, 'gloss') : paint.add(tp);
    for (const w of tw)
      T1(
        strip(H.top, w, 0.018, { off: 0.0085, closed: true, step: 0.1 * K }),
        g.chrome ? C.chrome : C.black,
        g.chrome ? 'chrome' : 'gloss',
      );
    if (back) {
      const [[za, ya], [zb, yb]] = g.roof,
        n = v3.norm([0, zb - za, ya - yb]),
        wall = (x, y) => ({ p: [x, y, za + Math.max(0, (y - ya) / (yb - ya)) * (zb - za)], n: y > ya ? n : [0, 0, -1] });
      const half = H.sec(back)
          .P.filter((_, i) => i % 4 === 0)
          .map(([x, y]) => [x + 0.004, Math.min(y, yb + 0.012)]),
        foot = S.top(0, za).p[1] - 0.05,
        edge = [[half[0][0], foot], ...half],
        outline = [
          ...edge,
          ...edge
            .slice()
            .reverse()
            .map(([x, y]) => [-x, y]),
        ].filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 1e-3);
      const x = half[0][0] - 0.2,
        win = roundPoly(
          [
            [x, ya - 0.02],
            [x - 0.05, yb - 0.1],
            [-x + 0.05, yb - 0.1],
            [-x, ya - 0.02],
          ],
          0.05,
          4,
        );
      paint.add(patch(wall, outline, { holes: [win], step: 0.16 * K, off: 0.002, lip: 0.014 }));
      glass.add(patch(wall, grow(win), { step: 0.2 * K, off: -0.006 }));
      T1(strip(wall, win, 0.022, { off: 0.005, closed: true, step: 0.12 * K }), C.black, 'gloss');
    }
    // vans and buses are as tall at the back as in the middle: close them with a wall, with two doors and a small window in it
    const last = H.sec(g.z1 + 0.004);
    if (!back && last.yr - last.yb > 0.4) {
      const z = g.z1 + 0.004,
        wall = (x, y) => ({ p: [x, y, z - 0.03 * (1 - (x / last.P[0][0]) ** 2)], n: [0, 0, -1] }),
        half = last.P.filter((_, i) => i % 4 === 0).map(([x, y]) => [x + 0.004, y + 0.004]),
        edge = [[half[0][0], S.top(0, z).p[1] - 0.06], ...half],
        outline = [
          ...edge,
          ...edge
            .slice()
            .reverse()
            .map(([x, y]) => [-x, y]),
        ].filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 1e-3),
        w = last.P[0][0],
        h = last.yr - last.yb,
        wins = (g.back === 0 ? [] : [1, -1]).map((s) => {
          const r = roundPoly(
            [
              [w * 0.74, last.yb + h * 0.84],
              [w * 0.1, last.yb + h * 0.86],
              [w * 0.1, last.yb + h * 0.42],
              [w * 0.76, last.yb + h * 0.42],
            ],
            0.05,
            4,
          );
          return s > 0 ? r : r.map(([x, y]) => [-x, y]).reverse();
        });
      paint.add(patch(wall, outline, { holes: wins, step: 0.16 * K, off: 0.002, lip: 0.014 }));
      for (const q of wins) {
        glass.add(patch(wall, grow(q), { step: 0.2 * K, off: -0.006 }));
        T1(strip(wall, q, 0.022, { off: 0.005, closed: true, step: 0.12 * K }), C.black, 'gloss');
      }
      if (g.back !== 0)
        T1(
          strip(
            wall,
            [
              [0, last.yb - 0.02],
              [0, last.yr - 0.06],
            ],
            0.012,
            { off: 0.004 },
          ),
          '#0b0b0d',
          'rubber',
        );
    }
    if (g.pillarB)
      for (const z of g.pillarB) {
        const s = H.sec(z);
        T1(
          both(
            patch(
              H.side,
              [
                [z - 0.035, s.yb + 0.02],
                [z + 0.035, s.yb + 0.02],
                [z + 0.03, s.ye - 0.03],
                [z - 0.03, s.ye - 0.03],
              ],
              { off: 0.006 },
            ),
          ),
          C.black,
          'gloss',
        );
      }
    if (g.wiper !== 0 && g.ws) {
      const zb = g.ws.z0 ?? Math.max(...g.ws.p.map((p) => p[1]));
      for (const [x0, x1] of [
        [0.02, 0.52],
        [-0.5, 0.05],
      ]) {
        const L = [];
        for (let i = 0; i <= 5; i++) {
          const x = lerp(x0, x1, i / 5);
          const q = H.top(x, zb - 0.02 - 0.03 * Math.sin((i / 5) * 3));
          L.push(v3.add(q.p, v3.mul(q.n, 0.022)));
        }
        T1(tube(L, 0.007, 4), C.black, 'trim');
      }
    }
  }
  // --- drawn details in blueprint views
  const view = (v) =>
      v === 'side'
        ? S.side
        : v === 'front'
          ? S.front
          : v === 'rear'
            ? S.rear
            : v === 'hside'
              ? H.side
              : v === 'htop'
                ? H.top
                : S.top,
    // one: 1 = as drawn (on the left side of the car), -1 = on the right side only
    sym = (v, m, one) => (one < 0 ? new Mesh().add(m.mirrorX()) : one ? m : both(m));
  // side lines stop at the wheel arches instead of running across the tires
  const clipped = (l) => {
    if (l.v !== 'side' || d.open || l.clip === 0) return [l];
    const src = l.r ? roundPoly(l.p, l.r, 6, !l.closed) : l.p.slice();
    if (l.closed) src.push(src[0]);
    const m = S.Ra + 0.008 + (l.w ?? 0.0105) / 2 + (d.lipW || 0),
      inside = ([z, y]) =>
        [S.axF, S.axR].some((zc) => !(d.spat && zc < 0) && y < d.r + m && Math.hypot(z - zc, y - d.r) < m) || false;
    if (
      !src.some(
        (p, i) =>
          i &&
          Array.from({ length: 13 }, (_, k) => k / 12).some((t) =>
            inside([lerp(src[i - 1][0], p[0], t), lerp(src[i - 1][1], p[1], t)]),
          ),
      )
    )
      return [l];
    const out = [];
    let run = [];
    const cut = () => {
      if (run.length > 1) out.push({ ...l, p: run, r: 0, closed: false });
      run = [];
    };
    for (let i = 1; i < src.length; i++) {
      const n = Math.max(1, Math.ceil(Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]) / 0.02));
      for (let k = i > 1 ? 1 : 0; k <= n; k++) {
        const q = [lerp(src[i - 1][0], src[i][0], k / n), lerp(src[i - 1][1], src[i][1], k / n)];
        inside(q) ? cut() : run.push(q);
      }
    }
    cut();
    return out;
  };
  for (const l of (d.lines || []).flatMap(clipped))
    T1(
      sym(
        l.v,
        strip(view(l.v), l.r ? roundPoly(l.p, l.r, 6, !l.closed) : l.p, l.w ?? 0.0105, {
          off: l.off ?? ((l.w ?? 0) > 0.03 ? 0.006 : 0.003),
          closed: l.closed ?? false,
          raise: l.k ? 0.006 : 0,
          step: 0.07 * (d.step ?? 1),
        }),
        l.one,
      ),
      l.c || '#0b0b0d',
      l.k || 'rubber',
    );
  for (const a of d.panels || []) {
    const o = a.o || (a.r === 0 ? a.p : roundPoly(a.p, a.r ?? 0.03, 5));
    const m = sym(
      a.v,
      patch(view(a.v), o, { step: a.step ?? 0.09, off: a.off ?? 0.005, holes: a.holes || [], lip: a.lip ?? 0, tol: 0.002 }),
      a.one,
    );
    if (a.paint) paint.add(m);
    else T1(m, a.c || C.black, a.k || 'trim');
    if (a.frame)
      T1(
        sym(
          a.v,
          strip(view(a.v), o, a.frame, { off: (a.off ?? 0.005) + 0.004, closed: true, raise: a.frame * 0.35, step: 0.06 }),
          a.one,
        ),
        a.fc || C.chrome,
        a.fk || 'chrome',
      );
    if (a.bars) {
      const xs = o.map((p) => p[0]),
        ys = o.map((p) => p[1]),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      const B = a.bars;
      for (let i = 1; i <= B.n; i++) {
        const t = i / (B.n + 1);
        const cut = (fixed, isH) => {
          const hit = [];
          for (let k = 0; k < o.length; k++) {
            const p = o[k],
              q = o[(k + 1) % o.length];
            const pa = isH ? p[1] : p[0],
              qa = isH ? q[1] : q[0];
            if (pa > fixed !== qa > fixed) {
              const f = (fixed - pa) / (qa - pa);
              hit.push(isH ? lerp(p[0], q[0], f) : lerp(p[1], q[1], f));
            }
          }
          return hit.length > 1 ? [Math.min(...hit), Math.max(...hit)] : null;
        };
        const isH = B.dir !== 'v',
          f = isH ? lerp(y0, y1, t) : lerp(x0, x1, t),
          c = cut(f, isH);
        if (!c) continue;
        T1(
          sym(
            a.v,
            strip(
              view(a.v),
              isH
                ? [
                    [c[0], f],
                    [c[1], f],
                  ]
                : [
                    [f, c[0]],
                    [f, c[1]],
                  ],
              B.w ?? 0.014,
              { off: (a.off ?? 0.005) + 0.003, raise: B.raise ?? 0.008, step: 0.08 },
            ),
            a.one,
          ),
          B.c || C.dark,
          B.k || 'satin',
        );
      }
    }
  }
  for (const l of d.lampsV || []) {
    const o = l.o || roundPoly(l.p, l.r ?? 0.03, 5);
    if (l.house !== 0)
      T1(sym(l.v, patch(view(l.v), o, { step: 0.07, off: 0.004, tol: 0.0015 }), l.one), l.hc || '#0c0d10', 'gloss');
    for (const e of l.e || [{ o }])
      lamp(
        sym(
          l.v,
          e.line
            ? strip(view(l.v), e.line, e.w ?? 0.018, { off: 0.0075, raise: 0.004, step: 0.05 })
            : patch(view(l.v), e.o || roundPoly(e.p, e.r ?? 0.02, 4), { step: 0.06, off: 0.008, tol: 0.001 }),
          l.one,
        ),
        e.t || l.t || 'head',
        e.c || l.c || (l.t === 'tail' || e.t === 'tail' ? '#ff2a1a' : '#fff6e6'),
      );
  }
  for (const l of d.rounds || []) {
    // round lamps standing on the bodywork
    const f = l.v !== 'rear';
    const q = l.at || (f ? S.front(l.x, l.y) : S.rear(l.x, l.y)).p;
    const z = q[2] + (f ? 1 : -1) * (l.out ?? 0.005) - (f ? 1 : -1) * (l.sink ?? 0.03);
    const r = l.r;
    const M = xf({ t: [l.at ? q[0] : l.x, l.at ? q[1] : l.y, z], r: [f ? -(l.tilt || 0) : l.tilt || 0, f ? 0 : Math.PI, 0] });
    const mk = (m) => {
      const o = new Mesh();
      const a = new Mesh();
      a.add(m, { pt: (p) => [p[1], p[2], p[0]], dir: (n) => [n[1], n[2], n[0]] });
      o.add(a, M);
      return l.x === 0 || l.one ? o : both(o);
    };
    if (l.pod)
      l.podPaint === false
        ? T1(
            mk(
              lathe(
                [
                  [-l.pod, r * 0.72],
                  [-l.pod * 0.5, r * 1.02],
                  [0, r * 1.14],
                  [0.02, r * 1.12],
                ],
                22,
                60,
              ),
            ),
            C.chrome,
            'chrome',
          )
        : paint.add(
            mk(
              lathe(
                [
                  [-l.pod, r * 0.6],
                  [-l.pod * 0.55, r * 1.0],
                  [0, r * 1.16],
                  [0.025, r * 1.14],
                ],
                22,
                60,
              ),
            ),
          );
    T1(
      mk(
        lathe(
          [
            [0.0, r * 1.12],
            [0.03, r * 1.1],
            [0.034, r * 0.99],
            [0.012, r * 0.93],
          ],
          22,
          40,
        ),
      ),
      l.ring || C.chrome,
      l.ring ? 'trim' : 'chrome',
    );
    T1(
      mk(
        lathe(
          [
            [0.012, r * 0.95],
            [-0.004, 1e-4],
          ],
          18,
          60,
        ),
      ),
      l.t === 'tail' ? '#3a0706' : '#8d9296',
      'metal',
    );
    lamp(
      mk(
        lathe(
          [
            [0.02, r * 0.93],
            [0.034, r * 0.55],
            [0.038, 1e-4],
          ],
          18,
          80,
        ),
      ),
      l.t || 'head',
      l.c || (l.t === 'tail' ? '#ff2a1a' : '#fff1d6'),
    );
  }
  // --- bolt-on parts
  for (const h of d.handles || []) {
    const q = S.side(h[0], h[1]);
    T1(
      both(new Mesh().add(box(0.022, 0.026, 0.15, 0.009), xf({ t: v3.add(q.p, v3.mul(q.n, 0.016)) }))),
      d.oldTrim ? C.chrome : C.black,
      d.oldTrim ? 'chrome' : 'gloss',
    );
  }
  if (d.mirror) {
    const m = d.mirror,
      q = (H && m.house !== 0 ? H.side : S.side)(m.z, m.y);
    const o = new Mesh();
    if (m.round) {
      o.add(cyl(0.055, 0.03, 16, 0.05, 'z'), xf({ t: v3.add(q.p, [0.1, 0.06, 0]) }));
      trim.add(
        both(
          new Mesh()
            .add(tube([q.p, v3.add(q.p, [0.06, 0.03, 0]), v3.add(q.p, [0.1, 0.05, 0])], 0.008, 6))
            .paint(C.chrome, 0.1, 1),
        ),
      );
      T1(both(o), C.chrome, 'chrome');
    } else {
      const s = m.s ?? 1;
      o.add(box(0.19 * s, 0.115 * s, 0.09 * s, 0.032), xf({ t: v3.add(q.p, [0.15 * s, 0.05 * s, -0.01]), r: [0, 0.16, 0] }));
      m.black ? T1(both(o), C.black, 'gloss') : paint.add(both(o));
      T1(both(new Mesh().add(box(0.13 * s, 0.03, 0.05, 0.012), xf({ t: v3.add(q.p, [0.045, 0.012, 0]) }))), C.black, 'trim');
      T1(
        both(
          new Mesh().add(
            box(0.155 * s, 0.085 * s, 0.006, 0),
            xf({ t: v3.add(q.p, [0.15 * s, 0.05 * s, -0.056 * s]), r: [0, 0.16, 0] }),
          ),
        ),
        '#8fa3b0',
        'chrome',
      );
    }
  }
  for (const e of d.exhaust || []) {
    const z = e.z ?? S.rear(e.x, e.y).p[2];
    const o = new Mesh().add(
      lathe(
        [
          [-0.1, e.r * 0.98],
          [0.07, e.r],
          [0.075, e.r * 0.9],
          [-0.06, e.r * 0.84],
          [-0.06, 1e-4],
        ],
        16,
        40,
      ),
      { pt: (p) => [e.x + p[1] * (e.sx ?? 1), e.y + p[2], z - p[0]], dir: (n) => [n[1], n[2], -n[0]], flip: true },
    );
    T1(e.one ? o : both(o), e.c || C.silver, 'metal');
  }
  if (d.splitter) {
    const s = d.splitter,
      O = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const x = lerp(-s.w, s.w, i / n);
      const q = S.front(clamp(x, -s.w, s.w), s.y + 0.05).p;
      O.push([x, q[2] + s.out * (1 - 0.35 * Math.abs(x / s.w) ** 3)]);
    }
    const back = Math.min(...O.map((p) => p[1])) - 0.25;
    O.push([s.w, back], [-s.w, back]);
    const m = extrude(
      O.map(([x, z]) => [x, -z]),
      0,
      s.t ?? 0.022,
    );
    T1(new Mesh().add(m, { pt: (p) => [p[0], s.y + p[2], -p[1]], dir: (k) => [k[0], k[2], -k[1]] }), s.c || C.black, 'gloss');
  }
  if (d.skirt) {
    const s = d.skirt,
      z0 = S.axR + S.Ra + 0.02,
      z1 = S.axF - S.Ra - 0.02,
      P = [];
    for (let i = 0; i <= 10; i++) {
      const z = lerp(z0, z1, i / 10);
      P.push([z, S.sill(z) + s.h / 2]);
    }
    T1(both(strip(S.side, P, s.h, { off: 0.004, raise: s.out ?? 0.02, step: 0.12 })), s.c || C.black, 'trim');
  }
  if (d.diffuser) {
    const f = d.diffuser;
    for (let i = 0; i < f.n; i++) {
      const x = lerp(-f.w, f.w, f.n > 1 ? i / (f.n - 1) : 0.5);
      const z = S.rear(x, f.y + 0.05).p[2];
      T1(
        new Mesh().add(box(0.012, f.h * 0.62, 0.34, 0), xf({ t: [x, f.y + 0.035, z + 0.17], r: [-0.13, 0, 0] })),
        C.black,
        'gloss',
      );
    }
  }
  for (const w of [].concat(d.wing || [])) {
    const prof = [
      [0.5, 0],
      [0.42, 0.055],
      [0.15, 0.075],
      [-0.2, 0.05],
      [-0.5, 0.012],
      [-0.5, -0.004],
      [-0.1, 0.0],
      [0.3, -0.022],
    ].map(([z, y]) => [z * w.c, y * w.c * 1.2]);
    const bl = new Mesh().add(extrude(prof, -w.w, w.w), {
      pt: (p) => [p[2], p[1], p[0]],
      dir: (n) => [n[2], n[1], n[0]],
      flip: true,
    });
    const M = xf({ t: [0, w.y, w.z], r: [w.a ?? 0.12, 0, 0] });
    w.paint ? paint.add(bl, M) : T1(new Mesh().add(bl, M), C.black, 'gloss');
    if (w.plate !== 0) {
      const pl = extrude(
        roundPoly(
          [
            [-0.62 * w.c, -0.07],
            [0.6 * w.c, -0.05],
            [0.55 * w.c, 0.12],
            [-0.6 * w.c, 0.15],
          ],
          0.02,
          3,
        ),
        -0.007,
        0.007,
      );
      T1(
        both(
          new Mesh().add(
            new Mesh().add(pl, { pt: (p) => [p[2], p[1], p[0]], dir: (n) => [n[2], n[1], n[0]], flip: true }),
            xf({ t: [w.w, w.y, w.z] }),
          ),
        ),
        C.black,
        'gloss',
      );
    }
    if (w.strut !== 0) {
      const base = S.top(w.sx ?? w.w * 0.6, clamp(w.z, S.zR + 0.06, S.zF)).p;
      T1(
        both(
          tube(
            [
              [w.sx ?? w.w * 0.6, base[1] - 0.02, base[2]],
              [w.sx ?? w.w * 0.6, lerp(base[1], w.y, 0.5), lerp(base[2], w.z, 0.4)],
              [w.sx ?? w.w * 0.6, w.y + 0.005, w.z],
            ],
            0.014,
            6,
          ),
        ),
        C.black,
        'gloss',
      );
    }
  }
  if (d.duck) {
    const k = d.duck;
    const n = 14,
      m = new Mesh(),
      rows = [];
    for (let i = 0; i <= n; i++) {
      const x = lerp(-k.w, k.w, i / n),
        e = 1 - Math.abs((i / n) * 2 - 1) ** 6,
        y = S.top(x, k.z).p[1];
      rows.push(
        [
          [x, y - 0.012, k.z + 0.16],
          [x, y + k.h * e, k.z - k.o * e],
          [x, y + k.h * e - 0.014, k.z - k.o * e - 0.006],
          [x, y - 0.03, k.z - 0.01],
        ].map((p) => m.vert(p, [0, 1, 0])),
      );
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
    m.smooth(40);
    k.black ? T1(m, C.black, 'gloss') : paint.add(m);
  }
  for (const b of d.bars || [])
    T1(
      b.one ? tube(spline(b.p, b.n ?? 18), b.r ?? 0.03, 8) : both(tube(spline(b.p, b.n ?? 14), b.r ?? 0.03, 8)),
      b.c || C.black,
      b.k || 'satin',
    );
  for (const b of d.boxes || []) {
    const m = new Mesh().add(box(b.s[0], b.s[1], b.s[2], b.b ?? 0.012), xf({ t: b.t, r: b.r }));
    const o = b.t[0] === 0 || b.one ? m : both(m);
    b.glass ? glass.add(o) : b.paint ? paint.add(o) : T1(o, b.c || C.black, b.k || 'trim');
  }
  for (const q of d.plates || []) {
    // flat sheets drawn in the side view: fins, fences, end plates
    const t = (q.w ?? 0.012) / 2,
      o = new Mesh().add(extrude(roundPoly(q.p, q.r ?? 0.02, 4), -t, t), {
        pt: (p) => [p[2] + (q.x || 0), p[1], p[0]],
        dir: (n) => [n[2], n[1], n[0]],
        flip: true,
      }),
      m = q.x ? both(o) : o;
    q.paint ? paint.add(m) : T1(m, q.c || C.black, q.k || 'gloss');
  }
  for (const b of d.bumper || []) {
    const f = b.v !== 'rear',
      P = [];
    for (let i = 0; i <= 18; i++) {
      const x = lerp(-b.w, b.w, i / 18);
      const q = (f ? S.front : S.rear)(x, b.y);
      P.push([x, b.y + (b.curve || 0) * (x / b.w) ** 2, q.p[2] + (f ? 1 : -1) * (b.out ?? 0.05)]);
    }
    const o = new Mesh();
    const rr = [];
    for (const p of P) {
      const pr = [
        [-0.5, 0],
        [-0.35, 0.8],
        [0.15, 1],
        [0.5, 0.4],
        [0.5, -0.4],
        [0.15, -1],
        [-0.35, -0.8],
      ].map(([a, c]) => o.vert([p[0], p[1] + (c * b.h) / 2, p[2] + (f ? 1 : -1) * a * (b.t ?? 0.05)], [0, 0, 1]));
      rr.push(pr);
    }
    for (let i = 0; i < rr.length - 1; i++)
      for (let j = 0; j < 7; j++) {
        const k = (j + 1) % 7;
        f ? o.quad(rr[i][j], rr[i + 1][j], rr[i + 1][k], rr[i][k]) : o.quad(rr[i][j], rr[i][k], rr[i + 1][k], rr[i + 1][j]);
      }
    o.smooth(50);
    T1(o, b.c || C.chrome, b.k || 'chrome');
  }
  if (d.plate !== 0)
    for (const [f, y] of [
      [true, d.plateF],
      [false, d.plateR ?? 0.42],
    ]) {
      if (y == null) continue;
      const q = (f ? S.front : S.rear)(0, y);
      numberPlate(T1, d.reg || regOf(d.id || 'car'), y, q.p[2] + (f ? d.plateOut || 0 : 0), f ? 1 : -1);
    }
  // --- interior
  const inn = new Mesh();
  if (d.cabin) {
    const c = d.cabin,
      col = c.col || C.seat,
      y0 = c.floor ?? 0.24;
    const I = (m, k = col, t = 'cloth') => inn.add(m.paint(k, T[t][0], T[t][1]));
    const tub = new Mesh();
    const w = c.w;
    const q = (a, b, cc, e, n) => {
      const v = [a, b, cc, e].map((p) => tub.vert(p, n));
      tub.quad(...v);
    };
    q([w, y0, c.z0], [-w, y0, c.z0], [-w, y0, c.z1], [w, y0, c.z1], [0, 1, 0]);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const za = lerp(c.z0, c.z1, i / n),
        zb = lerp(c.z0, c.z1, (i + 1) / n);
      const ya = S.top(w, za).p[1],
        yb = S.top(w, zb).p[1];
      q([w, y0, zb], [w, y0, za], [w, ya, za], [w, yb, zb], [-1, 0, 0]);
      q([-w, y0, za], [-w, y0, zb], [-w, yb, zb], [-w, ya, za], [1, 0, 0]);
    }
    q([w, y0, c.z1], [w, S.deck(c.z1), c.z1], [-w, S.deck(c.z1), c.z1], [-w, y0, c.z1], [0, 0, -1]);
    q([-w, y0, c.z0], [-w, S.deck(c.z0), c.z0], [w, S.deck(c.z0), c.z0], [w, y0, c.z0], [0, 0, 1]);
    I(tub.smooth(20), '#17161a');
    const sx = c.sx ?? 0.36,
      sz = c.sz ?? -0.12,
      sy = c.sy ?? 0.3;
    const seat = new Mesh();
    seat.add(box(0.46, 0.14, 0.5, 0.05), xf({ t: [0, sy, sz + 0.12], r: [-0.12, 0, 0] }));
    seat.add(box(0.46, 0.62, 0.13, 0.05), xf({ t: [0, sy + 0.33, sz - 0.18], r: [-0.22, 0, 0] }));
    seat.add(box(0.26, 0.17, 0.09, 0.035), xf({ t: [0, sy + 0.71, sz - 0.27], r: [-0.2, 0, 0] }));
    for (const s of c.solo ? [0] : [sx, -sx]) I(new Mesh().add(seat, xf({ t: [s, 0, 0] })), col);
    if (c.rearSeat) {
      I(new Mesh().add(box(w * 1.7, 0.16, 0.45, 0.05), xf({ t: [0, sy + 0.02, sz - 0.75] })), col);
      I(new Mesh().add(box(w * 1.7, 0.55, 0.13, 0.05), xf({ t: [0, sy + 0.32, sz - 0.99], r: [-0.25, 0, 0] })), col);
    }
    const dz = c.dash ?? c.z1 - 0.2,
      dy = c.dashY ?? S.deck(c.z1) - 0.05;
    I(new Mesh().add(box(w * 1.94, 0.2, 0.34, 0.06), xf({ t: [0, dy - 0.1, dz + 0.12] })), c.dashCol || C.dark, 'trim');
    I(
      new Mesh().add(box(0.42, 0.1, 0.12, 0.04), xf({ t: [c.solo ? 0 : sx, dy + 0.02, dz + 0.02], r: [0.2, 0, 0] })),
      C.black,
      'trim',
    );
    I(new Mesh().add(box(0.2, 0.24, 0.62, 0.04), xf({ t: [0, y0 + 0.12, dz - 0.3] })), C.dark, 'trim');
    if (!c.solo)
      I(new Mesh().add(box(0.3, 0.16, 0.02, 0.01), xf({ t: [0, dy - 0.05, dz - 0.06], r: [-0.12, 0, 0] })), '#0c1418', 'gloss');
    I(new Mesh().add(cyl(0.018, 0.14, 8), xf({ t: [0, y0 + 0.3, dz - 0.32] })), C.silver, 'metal');
    if (H && d.house.ws) {
      // from the foot of the windshield, over the strip of deck inside the car, down to the dashboard
      const g = d.house.ws,
        zg = (g.z0 ?? Math.max(...g.p.map((p) => p[1]))) - 0.012,
        hw = (g.w0 ?? Math.max(...g.p.map((p) => Math.abs(p[0])))) + 0.04;
      const s = new Mesh(),
        rows = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 8 - 1,
          f = H.top(u * hw, zg),
          a = v3.add(f.p, v3.mul(f.n, -0.014)),
          b = [u * w * 0.95, dy - 0.02, dz + 0.22],
          r = [];
        for (let k = 0; k <= 5; k++) {
          const p = [0, 1, 2].map((q) => lerp(a[q], b[q], k / 5));
          if (k && p[2] > c.z1 - 0.01) p[1] = Math.max(p[1], S.top(p[0], p[2]).p[1] + 0.014);
          r.push(s.vert(p, [0, 1, 0]));
        }
        rows.push(r);
      }
      for (let i = 0; i < 16; i++)
        for (let k = 0; k < 5; k++) s.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
      I(s.smooth(60), '#131215', 'trim');
    }
    trim.add(inn);
  }
  const seatX = d.cabin?.solo ? 0 : (d.cabin?.sx ?? 0.36),
    seatZ = (d.cabin?.sz ?? -0.12) + 0.02;
  let seatY = (d.cabin?.sy ?? 0.3) + 0.07;
  if (d.cabin && H)
    for (const x of [-0.1, 0, 0.1])
      for (const z of [-0.12, 0, 0.06]) seatY = Math.min(seatY, H.top(seatX + x, seatZ + z).p[1] - 0.94); // room for the helmet
  return {
    paint,
    glass,
    trim,
    lamps,
    shell: S,
    house: H,
    wheelPos: { x: d.track / 2, zf: S.axF, zr: S.axR, r: d.r, rF: d.rF, w: d.tw },
    // where bodywork seen from the driver's seat belongs to the cabin: [front, rear, half width]
    cab: H && d.house.ws ? [H.z0 + 0.005, H.z1, Math.max(...d.house.base.map((p) => p[1])) + 0.015] : null,
    driver: d.cabin
      ? {
          x: seatX,
          y: seatY,
          z: seatZ,
          wheel: [seatX, (d.cabin.dashY ?? S.deck(d.cabin.z1) - 0.05) - 0.03, (d.cabin.dash ?? d.cabin.z1 - 0.2) - 0.16],
        }
      : null,
  };
}

/** Wheel facing +x. Tire, rim, disc and caliper in one vertex-colored mesh; r = 1 unit is scaled by the game. */
export function buildWheel(st, lod = 0) {
  const m = new Mesh(),
    seg = lod ? 18 : 40,
    R = 1,
    hw = st.wide ?? 0.36,
    rim = st.rim ?? 0.7;
  const pr = [
    [-hw * 0.8, rim],
    [-hw, rim + 0.05],
    [-hw * 1.03, (rim + R) / 2],
    [-hw * 0.94, R * 0.955],
    [-hw * 0.8, R * 0.99],
    [0, R],
    [hw * 0.8, R * 0.99],
    [hw * 0.94, R * 0.955],
    [hw * 1.03, (rim + R) / 2],
    [hw, rim + 0.05],
    [hw * 0.8, rim],
  ];
  m.add(lathe(pr, seg, 40).paint(st.tire || '#17181a', 0.93, 0));
  if (!lod) {
    const n = st.knob ? 22 : st.slick ? 0 : 56;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      for (const s of st.knob ? [-0.62, 0, 0.62] : [-0.55, -0.18, 0.18, 0.55]) {
        const b = box(hw * (st.knob ? 0.46 : 0.26), st.knob ? 0.1 : 0.022, st.knob ? 0.17 : 0.075, 0);
        const off = st.knob ? (s === 0 ? 0 : Math.PI / n) : s > 0 ? Math.PI / n : 0;
        const q = xf({ t: [s * hw, 0, 0] });
        m.add(b.paint(st.knob ? '#1d1e20' : '#222427', 0.95, 0), {
          pt: (p) => {
            const u = q.pt(p);
            const y = u[1] + R * (st.knob ? 1.01 : 0.992),
              z = u[2];
            return [u[0], y * Math.cos(a + off) - z * Math.sin(a + off), y * Math.sin(a + off) + z * Math.cos(a + off)];
          },
          dir: (k) => [
            k[0],
            k[1] * Math.cos(a + off) - k[2] * Math.sin(a + off),
            k[1] * Math.sin(a + off) + k[2] * Math.cos(a + off),
          ],
        });
      }
    }
    if (st.white)
      m.add(
        lathe(
          [
            [hw * 1.03, st.white[1]],
            [hw * 1.05, (st.white[0] + st.white[1]) / 2],
            [hw * 1.045, st.white[0]],
          ],
          seg,
          60,
        ).paint(st.whiteCol || '#ece6d6', 0.8, 0),
      );
  }
  const rc = st.col || '#b9bcc0',
    rm = st.metal ?? 0.9,
    rr = st.rough ?? 0.3;
  const face = hw * (st.face ?? 0.72);
  m.add(
    lathe(
      [
        [face + 0.05, rim * 1.02],
        [face + 0.06, rim * 0.985],
        [face + 0.02, rim * 0.95],
        [-hw * 0.78, rim * 0.9],
        [-hw * 0.8, rim],
      ],
      seg,
      40,
    ).paint(st.lipCol || rc, rr, rm),
  );
  m.add(
    lathe(
      [
        [-hw * 0.3, rim * 0.9],
        [-hw * 0.32, 0.12],
      ],
      seg,
      60,
    ).paint('#0c0c0e', 0.9, 0),
  );
  if (!lod && st.disc !== 0) {
    m.add(
      lathe(
        [
          [-hw * 0.12, rim * 0.72],
          [0.02, rim * 0.72],
          [0.02, 0.2],
        ],
        30,
        40,
      ).paint('#7c7f83', 0.35, 0.95),
    );
    m.add(
      box(0.14, rim * 0.5, rim * 0.3, 0.03).paint(st.cal || '#b3242a', 0.4, 0.2),
      xf({ t: [0.03, rim * 0.18, -rim * 0.6], r: [0.3, 0, 0] }),
    );
  }
  const spoke = (a, w0, w1, x0, x1, r0 = 0.12, r1 = rim * 0.955, th = 0.07) => {
    const b = new Mesh();
    const P = [
      [r0, w0, x0],
      [(r0 + r1) / 2, lerp(w0, w1, 0.42), lerp(x0, x1, 0.62)],
      [r1, w1, x1],
    ];
    const rows = P.map(([r, w, x]) =>
      [
        [x, r, w],
        [x + 0.012, r, 0],
        [x, r, -w],
        [x - th, r, -w * 0.8],
        [x - th, r, w * 0.8],
      ].map((p) => b.vert(p, [1, 0, 0])),
    );
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 5; j++) {
        const k = (j + 1) % 5;
        b.quad(rows[i][j], rows[i + 1][j], rows[i + 1][k], rows[i][k]);
      }
    b.smooth(35);
    m.add(b.paint(rc, rr, rm), {
      pt: (p) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)],
      dir: (k) => [k[0], k[1] * Math.cos(a) - k[2] * Math.sin(a), k[1] * Math.sin(a) + k[2] * Math.cos(a)],
    });
  };
  const n = st.n ?? 5;
  if (st.type === 'spoke')
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (st.twin) {
        spoke(a - st.twin, st.w0 ?? 0.05, st.w1 ?? 0.05, st.x0 ?? face - 0.1, face);
        spoke(a + st.twin, st.w0 ?? 0.05, st.w1 ?? 0.05, st.x0 ?? face - 0.1, face);
      } else spoke(a, st.w0 ?? 0.08, st.w1 ?? 0.09, st.x0 ?? face - 0.1, face);
    }
  if (st.type === 'steel') {
    m.add(
      lathe(
        [
          [face - 0.02, rim * 0.95],
          [face - 0.14, rim * 0.8],
          [face - 0.05, rim * 0.52],
          [face - 0.13, rim * 0.34],
          [face - 0.13, 1e-3],
        ],
        seg,
        30,
      ).paint(rc, rr, rm),
    );
    if (!lod)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        m.add(
          cyl(0.05, 0.02, 8, 0.05, 'x').paint('#0a0a0a', 0.9, 0),
          xf({ t: [face - 0.125, Math.cos(a) * rim * 0.79, Math.sin(a) * rim * 0.79] }),
        );
      }
  }
  if (st.type === 'aero') {
    m.add(
      lathe(
        [
          [face, rim * 0.96],
          [face + 0.02, rim * 0.6],
          [face - 0.01, 0.12],
          [face - 0.01, 1e-3],
        ],
        seg,
        40,
      ).paint(rc, rr, rm),
    );
    if (!lod)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        m.add(box(0.012, rim * 0.62, 0.05, 0).paint('#0b0b0d', 0.6, 0), {
          pt: (p) => {
            const y = p[1] + rim * 0.56,
              z = p[2] + p[1] * 0.35;
            return [p[0] + face + 0.012, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
          },
          dir: (k) => k,
        });
      }
  }
  if (st.noodles) {
    // a plate of spaghetti in every wheel
    const p = [],
      n = lod ? 40 : 110;
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        a = f * Math.PI * 2 * 6,
        r = rim * lerp(0.62, 0.2, f);
      p.push([face + 0.03 + f * 0.05 + Math.sin(i * 1.7) * 0.008, Math.cos(a) * r, Math.sin(a) * r]);
    }
    m.add(tube(p, 0.032, lod ? 4 : 5).paint('#efcd72', 0.5, 0));
    if (!lod)
      for (const [y, z] of [
        [0.1, 0.06],
        [-0.12, 0.08],
        [0.02, -0.13],
      ])
        m.add(cyl(0.075, 0.09, 10, 0.05, 'x').paint('#6b3a20', 0.8, 0), xf({ t: [face + 0.1, y, z] }));
  }
  m.add(
    lathe(
      [
        [face - 0.12, 0.17],
        [face - 0.05, 0.16],
        [face - 0.02, 0.1],
        [face - 0.015, 1e-3],
      ],
      16,
      40,
    ).paint(st.cap || rc, 0.3, 0.8),
  );
  return m;
}
