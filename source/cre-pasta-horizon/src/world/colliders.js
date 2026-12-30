// Spatial hash of solid things: houses, walls, poles, props and tree trunks. Everything is an upright box or a cylinder.
const C = 24;
export class Colliders {
  constructor() {
    this.g = new Map();
    this.stamp = 0;
    this.out = [];
  }
  _key(a, b) {
    return a * 65536 + b;
  }
  _add(o, r) {
    const x0 = Math.floor((o.x - r) / C),
      x1 = Math.floor((o.x + r) / C),
      z0 = Math.floor((o.z - r) / C),
      z1 = Math.floor((o.z + r) / C);
    o.cells = [];
    for (let b = z0; b <= z1; b++)
      for (let a = x0; a <= x1; a++) {
        const k = this._key(a, b);
        let l = this.g.get(k);
        if (!l) this.g.set(k, (l = []));
        l.push(o);
        o.cells.push(k);
      }
    o.q = 0;
    return o;
  }
  /** Box with half sizes hx, hz, turned by `rot` (radians, same sense as the town grids). */
  box(x, z, hx, hz, rot, y0, y1, extra) {
    return this._add({ x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), y0, y1, r: 0, ...extra }, Math.hypot(hx, hz));
  }
  circle(x, z, r, y0, y1, extra) {
    return this._add({ x, z, r, y0, y1, ...extra }, r);
  }
  wall(x0, z0, x1, z1, y0, y1, extra) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    return this.box((x0 + x1) / 2, (z0 + z1) / 2, l / 2 + 0.05, 0.16, Math.atan2(z1 - z0, x1 - x0), y0, y1, {
      rail: 1,
      ...extra,
    });
  }
  remove(o) {
    for (const k of o.cells) {
      const l = this.g.get(k);
      const i = l ? l.indexOf(o) : -1;
      if (i >= 0) l.splice(i, 1);
    }
  }
  /** Everything whose cell touches a circle around the point. The returned array is reused. */
  near(x, z, r) {
    const out = this.out;
    out.length = 0;
    const st = ++this.stamp;
    const x0 = Math.floor((x - r) / C),
      x1 = Math.floor((x + r) / C),
      z0 = Math.floor((z - r) / C),
      z1 = Math.floor((z + r) / C);
    for (let b = z0; b <= z1; b++)
      for (let a = x0; a <= x1; a++) {
        const l = this.g.get(this._key(a, b));
        if (l)
          for (const o of l)
            if (o.q !== st) {
              o.q = st;
              out.push(o);
            }
      }
    return out;
  }
}

const hit = { pen: 0, nx: 0, nz: 0, x: 0, z: 0 };
/**
 * Overlap of two upright boxes seen from above. A and B: {x, z, c, s, hx, hz} where (c, s) is the direction of the local x axis.
 * Returns null or { pen, nx, nz (from B toward A), x, z (contact) }.
 */
export function boxBox(A, B) {
  const dx = A.x - B.x,
    dz = A.z - B.z;
  let best = 1e9,
    bx = 0,
    bz = 0;
  const ax = [
    [A.c, A.s],
    [-A.s, A.c],
    [B.c, B.s],
    [-B.s, B.c],
  ];
  for (let k = 0; k < 4; k++) {
    const [ux, uz] = ax[k];
    const d = dx * ux + dz * uz;
    const ra = A.hx * Math.abs(A.c * ux + A.s * uz) + A.hz * Math.abs(-A.s * ux + A.c * uz),
      rb = B.hx * Math.abs(B.c * ux + B.s * uz) + B.hz * Math.abs(-B.s * ux + B.c * uz);
    const p = ra + rb - Math.abs(d);
    if (p <= 0) return null;
    if (p < best) {
      best = p;
      const s = d < 0 ? -1 : 1;
      bx = ux * s;
      bz = uz * s;
    }
  }
  // contact point: average of the corners that are deep inside the other box
  let cx = 0,
    cz = 0,
    w = 0;
  const probe = (P, Q, sgn) => {
    for (const [i, j] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const x = P.x + P.c * P.hx * i - P.s * P.hz * j,
        z = P.z + P.s * P.hx * i + P.c * P.hz * j;
      const rx = x - Q.x,
        rz = z - Q.z;
      const u = rx * Q.c + rz * Q.s,
        v = -rx * Q.s + rz * Q.c;
      const e = Math.min(Q.hx - Math.abs(u), Q.hz - Math.abs(v));
      if (e > -0.02) {
        const depth = Math.max(0.01, sgn * ((x - Q.x) * -bx + (z - Q.z) * -bz) + 50);
        const k = Math.max(0.02, e) * (depth > 0 ? 1 : 0);
        cx += x * k;
        cz += z * k;
        w += k;
      }
    }
  };
  probe(A, B, 1);
  probe(B, A, -1);
  if (!w) {
    cx = A.x - bx * Math.min(A.hx, A.hz);
    cz = A.z - bz * Math.min(A.hx, A.hz);
    w = 1;
  }
  hit.pen = best;
  hit.nx = bx;
  hit.nz = bz;
  hit.x = cx / w;
  hit.z = cz / w;
  return hit;
}
/** Box A against a circle. Normal points from the circle toward the box. */
export function boxCircle(A, x, z, r) {
  const dx = x - A.x,
    dz = z - A.z;
  let u = dx * A.c + dz * A.s,
    v = -dx * A.s + dz * A.c;
  const cu = u < -A.hx ? -A.hx : u > A.hx ? A.hx : u,
    cv = v < -A.hz ? -A.hz : v > A.hz ? A.hz : v;
  let nu = cu - u,
    nv = cv - v;
  let d = Math.hypot(nu, nv);
  if (d > r) return null;
  if (d < 1e-5) {
    const ex = A.hx - Math.abs(u),
      ez = A.hz - Math.abs(v);
    if (ex < ez) {
      nu = -Math.sign(u) || 1;
      nv = 0;
      hit.pen = ex + r;
    } else {
      nu = 0;
      nv = -Math.sign(v) || 1;
      hit.pen = ez + r;
    }
    d = 1;
  } else {
    hit.pen = r - d;
  }
  nu /= d;
  nv /= d;
  hit.nx = nu * A.c - nv * A.s;
  hit.nz = nu * A.s + nv * A.c;
  hit.x = A.x + cu * A.c - cv * A.s;
  hit.z = A.z + cu * A.s + cv * A.c;
  return hit;
}
