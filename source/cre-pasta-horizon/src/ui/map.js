// The road map of two countries: fields in their colors, red motorways, a dashed line for every farm track, and a noodle for the border.
// One painting serves the corner map, the full-screen map and the small course drawings.
import { drawIcon } from './icons.js';
import { tint } from './vision.js';
import { overLake } from '../world/terrain.js';
import { decodeTrails } from '../world/world.js';
import { borderOf } from '../world/border.js';
import { clamp, lerp, sat } from '../core/math.js';

/** fill, casing, width in pixels at normal zoom */
const ROAD = {
  highway: ['#d8402f', '#6d1610', 3.7],
  road: ['#ffffff', '#3a4470', 2.4],
  street: ['#ffffff', '#6c7596', 1.4],
  cobble: ['#ffffff', '#6c7596', 1.4],
  dirt: ['#ffffff', '#8a7a5a', 1.5],
  runway: ['#d5dae3', '#6c7596', 5],
};
/** Fields as they look from a balloon in July: lavender, wheat, sunflowers, vines, stubble, olives. */
const CROP = [null, [190, 172, 226], [244, 226, 150], [248, 216, 92], [186, 212, 140], [238, 222, 176], [204, 216, 176]];
const INK = '#23203a',
  PAPER = '#fbfbf7',
  FONT = '"Jost", system-ui, sans-serif';
const FEET = 3.28084;
/** Height above sea level for people, from world meters. */
export const altitude = (region, y) => {
  const a = region.altitude;
  return a.base + (y - a.y0) * a.scale;
};
export const feet = (region, y) => altitude(region, y) * FEET;

export class MapArt {
  constructor(engine) {
    this.e = engine;
    this.region = engine.entry.region;
    this.half = this.region.size / 2;
    const E = engine.roads.edges;
    this.paths = E.map((e) => {
      const p = [];
      let x0 = 1e9,
        z0 = 1e9,
        x1 = -1e9,
        z1 = -1e9;
      const st = e.town ? e.n - 1 : 2;
      for (let i = 0; ; i += st) {
        const k = Math.min(i, e.n - 1);
        p.push(e.x[k], e.z[k]);
        x0 = Math.min(x0, e.x[k]);
        x1 = Math.max(x1, e.x[k]);
        z0 = Math.min(z0, e.z[k]);
        z1 = Math.max(z1, e.z[k]);
        if (k === e.n - 1) break;
      }
      const path = new Path2D();
      for (let i = 0; i < p.length; i += 2) i ? path.lineTo(p[i], p[i + 1]) : path.moveTo(p[0], p[1]);
      return { e, path, b: [x0, z0, x1, z1] };
    });
    this.trails = Object.values(decodeTrails(engine.entry.baked)).map((t) => {
      const p = new Path2D();
      t.forEach((q, i) => (i ? p.lineTo(q[0], q[2]) : p.moveTo(q[0], q[2])));
      if (t.closed) p.closePath();
      return p;
    });
    this.lift = engine.entry.places.lift;
    this.border = borderOf(this.region);
  }
  /** The paper itself, 4 m per pixel, painted once. */
  relief() {
    if (this.img) return this.img;
    const { data, entry } = this.e,
      N = 2048,
      n = data.n,
      H = data.H,
      B = data.splatB,
      A = data.splatA,
      sn = data.splatN;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: false }),
      im = g.createImageData(N, N),
      D = im.data;
    const alt = this.region.altitude,
      F = data.fields,
      cf = alt.scale / 50, // a contour line every 50 meters, a bold one every 250
      c0 = (alt.base - alt.y0 * alt.scale) / 50;
    const lakes = data.lakes || [],
      sea = !!this.region.coast;
    const step = (this.half * 2) / N;
    for (let j = 0; j < N; j++) {
      const b = Math.min(n - 2, (j * n) / N) | 0,
        sj = (Math.min(sn - 1, (j * sn) / N) | 0) * sn;
      for (let i = 0; i < N; i++) {
        const a = Math.min(n - 2, (i * n) / N) | 0,
          q = b * n + a,
          h = H[q],
          dx = H[q + 1] - h,
          dz = H[q + n] - h,
          o = (j * N + i) * 4,
          s = (sj + (Math.min(sn - 1, (i * sn) / N) | 0)) * 4;
        const sand = A[s],
          des = A[s + 1],
          dry = A[s + 2],
          grass = A[s + 3],
          duff = B[s],
          alp = B[s + 1],
          w = sand + des + dry + grass + duff + alp || 1;
        let r = (sand * 247 + des * 238 + dry * 243 + grass * 222 + duff * 190 + alp * 226) / w,
          gg = (sand * 232 + des * 222 + dry * 239 + grass * 237 + duff * 217 + alp * 234) / w,
          bb = (sand * 190 + des * 196 + dry * 214 + grass * 196 + duff * 172 + alp * 232) / w;
        const crop = CROP[F[s]];
        if (crop) {
          const k = (F[s + 3] / 255) * 0.86;
          r = lerp(r, crop[0], k);
          gg = lerp(gg, crop[1], k);
          bb = lerp(bb, crop[2], k);
        }
        const sh = clamp(1 - (dx * 0.055 + dz * 0.06), 0.8, 1.07);
        r *= sh;
        gg *= sh;
        bb *= sh;
        const f = c0 + h * cf,
          m = Math.round(f),
          gm = Math.sqrt(dx * dx + dz * dz) * cf;
        if (gm > 0.0035) {
          const bold = m % 5 === 0,
            k = sat((bold ? 1.5 : 1.02) - Math.abs(f - m) / gm) * (bold ? 0.78 : 0.42) * sat(gm * 90);
          if (k > 0.02) {
            r += (150 - r) * k;
            gg += (128 - gg) * k;
            bb += (112 - bb) * k;
          }
        }
        if (sea && h < 1) {
          const k = sat(1 - h) * 0.96,
            deep = sat(-h / 26);
          r = lerp(r, 176 - deep * 38, k);
          gg = lerp(gg, 217 - deep * 26, k);
          bb = lerp(bb, 233 - deep * 10, k);
        }
        const t = ((i * 7 + j * 13) ^ (i * j)) & 7;
        D[o] = r + t * 0.5;
        D[o + 1] = gg + t * 0.5;
        D[o + 2] = bb + t * 0.5;
        D[o + 3] = 255;
      }
    }
    // lakes, water and ice
    for (const l of lakes) {
      const R = l.r * 1.1,
        i0 = Math.max(0, ((l.x - R + this.half) / step) | 0),
        i1 = Math.min(N - 1, ((l.x + R + this.half) / step) | 0),
        j0 = Math.max(0, ((l.z - R + this.half) / step) | 0),
        j1 = Math.min(N - 1, ((l.z + R + this.half) / step) | 0);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = -this.half + (i + 0.5) * step,
            z = -this.half + (j + 0.5) * step;
          if (!overLake(l, x, z, 1.32)) continue;
          const q = (Math.min(n - 1, (j * n) / N) | 0) * n + (Math.min(n - 1, (i * n) / N) | 0);
          if (H[q] > l.y - 0.05) continue;
          const o = (j * N + i) * 4,
            c = { pink: [240, 178, 192], milk: [170, 222, 222] }[l.tint] || [158, 206, 228];
          D[o] = c[0];
          D[o + 1] = c[1];
          D[o + 2] = c[2];
        }
    }
    g.putImageData(im, 0, 0);
    const S = N / (this.half * 2);
    g.setTransform(S, 0, 0, S, N / 2, N / 2);
    g.lineCap = g.lineJoin = 'round';
    for (const [col, k] of [
      ['#5b95bd', 1.35],
      ['#a5d3e8', 0.92],
    ])
      for (const r of data.rivers) {
        g.strokeStyle = col;
        g.lineWidth = r.width * k;
        g.beginPath();
        r.pts.forEach((p, i) => (i ? g.lineTo(p[0], p[2]) : g.moveTo(p[0], p[2])));
        g.stroke();
      }
    for (const t of entry.region.towns || []) {
      g.save();
      g.translate(t.x, t.z);
      g.rotate(t.rot);
      g.fillStyle = 'rgba(236,146,118,.5)';
      g.fillRect(t.cols[0] - 14, t.rows[0] - 14, t.cols.at(-1) - t.cols[0] + 28, t.rows.at(-1) - t.rows[0] + 28);
      g.restore();
    }
    // the festival ground with its blocks and lanes
    const fair = this.e.fair;
    if (fair) {
      g.save();
      g.translate(fair.T.x, fair.T.z);
      g.rotate(fair.T.rot);
      for (const [u, v, w, d, color] of fair.plan()) {
        g.fillStyle = color;
        g.fillRect(u, v, w, d);
      }
      g.restore();
    }
    g.strokeStyle = 'rgba(110,84,50,.85)';
    g.lineWidth = 6;
    g.setLineDash([16, 13]);
    for (const p of this.trails) g.stroke(p);
    g.setLineDash([]);
    if (this.lift) {
      const [ax, az] = this.lift.from,
        [bx, bz] = this.lift.to,
        L = Math.hypot(bx - ax, bz - az);
      g.strokeStyle = g.fillStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(ax, az);
      g.lineTo(bx, bz);
      g.stroke();
      for (let d = 0; d <= L; d += 90) {
        g.beginPath();
        g.arc(ax + ((bx - ax) * d) / L, az + ((bz - az) * d) / L, 10, 0, 7);
        g.fill();
      }
    }
    if (this.border) this._bands(g);
    // the grid that every road atlas has
    g.strokeStyle = 'rgba(42,79,163,.2)';
    g.lineWidth = 5;
    for (let k = 1; k < 8; k++) {
      const a = -this.half + (this.half * k) / 4;
      g.beginPath();
      g.moveTo(a, -this.half);
      g.lineTo(a, this.half);
      g.moveTo(-this.half, a);
      g.lineTo(this.half, a);
      g.stroke();
    }
    return (this.img = c);
  }
  /** A blue band on the French side of the border and a red one on the Italian side, and the names of the two countries. */
  _bands(g) {
    const B = this.border,
      H = this.half * 1.2,
      L = B.line,
      col = { fr: 'rgba(42,79,163,.26)', it: 'rgba(200,53,43,.26)' };
    const line = new Path2D();
    L.forEach(([x, z], i) => (i ? line.lineTo(x, z) : line.moveTo(x, z)));
    for (const [side, edge] of [
      [B.west, -H],
      [B.east, H],
    ]) {
      const land = new Path2D(line);
      land.lineTo(edge, L.at(-1)[1]);
      land.lineTo(edge, L[0][1]);
      land.closePath();
      g.save();
      g.clip(land);
      g.strokeStyle = col[side];
      g.lineWidth = 210;
      g.stroke(line);
      g.restore();
    }
    for (const q of B.islands)
      for (const [r, side] of [
        [q.r - 32, q.side],
        [q.r + 32, q.side === B.west ? B.east : B.west],
      ]) {
        g.beginPath();
        g.arc(q.x, q.z, r, 0, 7);
        g.strokeStyle = col[side];
        g.lineWidth = 64;
        g.stroke();
      }
    this.strand = line;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'italic 430px "Molle", cursive';
    for (const [t, x, z, a, c] of [
      ['France', -2560, 40, -0.3, 'rgba(42,79,163,.17)'],
      ['Italia', 2560, -60, 0.24, 'rgba(200,53,43,.17)'],
    ]) {
      g.save();
      g.translate(x, z);
      g.rotate(a);
      g.fillStyle = c;
      g.fillText(t, 0, 0);
      g.restore();
    }
  }
  /** The border itself. pts: [[x, z], ...] or the whole of it; w: pixels. */
  noodle(g, pts, s, w) {
    let p = pts;
    if (Array.isArray(pts)) {
      p = new Path2D();
      pts.forEach(([x, z], i) => (i ? p.lineTo(x, z) : p.moveTo(x, z)));
    }
    g.lineCap = g.lineJoin = 'round';
    for (const [c, k] of [
      ['#8a5c16', 1.42],
      ['#f0c95c', 1],
      ['#fdeeb8', 0.34],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = (w * k) / s;
      g.stroke(p);
    }
  }
  islands(g, s, w) {
    for (const q of this.border.islands) {
      const p = new Path2D();
      p.arc(q.x, q.z, q.r, 0, 7);
      this.noodle(g, p, s, w);
    }
  }
  /** Where the snow lies when it reaches down to `line`. */
  snow(line) {
    const k = Math.round(line / 8);
    if (this.sk === k) return this.sc;
    const N = 512,
      { data } = this.e,
      n = data.n,
      H = data.H;
    const c = (this.sc ||= document.createElement('canvas'));
    c.width = c.height = N;
    const g = c.getContext('2d'),
      im = g.createImageData(N, N),
      D = im.data;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const h = H[((((j + 0.5) * n) / N) | 0) * n + ((((i + 0.5) * n) / N) | 0)],
          a = sat((h - line + 10) / 46);
        if (a <= 0) continue;
        const o = (j * N + i) * 4;
        D[o] = 250;
        D[o + 1] = 252;
        D[o + 2] = 255;
        D[o + 3] = a * 190;
      }
    g.putImageData(im, 0, 0);
    this.sk = k;
    return c;
  }
  /** Draws land and roads. s = pixels per meter. The context must already be centered on (cx, cz) in world meters. */
  base(g, s, box, { wide = 1, dim = 1, snow = 1e9, border = true } = {}) {
    const H = this.half;
    g.globalAlpha = dim;
    g.imageSmoothingEnabled = true;
    g.drawImage(this.relief(), -H, -H, H * 2, H * 2);
    if (snow < 1200) g.drawImage(this.snow(snow), -H, -H, H * 2, H * 2);
    g.globalAlpha = 1;
    g.lineCap = g.lineJoin = 'round';
    const L = this.paths.filter((p) => p.b[2] > box[0] && p.b[0] < box[2] && p.b[3] > box[1] && p.b[1] < box[3]);
    const wd = (p) => Math.max((ROAD[p.e.cls][2] * wide) / s, p.e.half * 1.7);
    if (border && this.border) {
      // under the roads, so that nobody has to swim
      const w = Math.max(4.2 * wide, 7 * s);
      this.noodle(g, this.strand, s, w);
      this.islands(g, s, w * 0.8);
    }
    for (const p of L) {
      g.strokeStyle = ROAD[p.e.cls][1];
      g.lineWidth = wd(p) + (1.9 * wide) / s;
      g.stroke(p.path);
    }
    for (const p of L) {
      const dirt = p.e.cls === 'dirt';
      g.strokeStyle = ROAD[p.e.cls][0];
      g.lineWidth = wd(p);
      if (dirt) {
        g.lineCap = 'butt';
        g.setLineDash([22, 13]);
      }
      g.stroke(p.path);
      if (dirt) {
        g.setLineDash([]);
        g.lineCap = 'round';
      }
    }
  }
  route(g, pts, s, w = 5) {
    if (!pts || pts.length < 2) return;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)));
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = tint.casing;
    g.lineWidth = (w + 3.4) / s;
    g.stroke();
    g.strokeStyle = tint.route;
    g.lineWidth = w / s;
    g.stroke();
  }
  arrow(g, x, y, a, r, fill = '#c8352b') {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r * 0.74, r * 0.78);
    g.lineTo(0, r * 0.4);
    g.lineTo(-r * 0.74, r * 0.78);
    g.closePath();
    g.lineJoin = 'round';
    g.strokeStyle = INK;
    g.lineWidth = r * 0.62;
    g.stroke();
    g.strokeStyle = '#fff';
    g.lineWidth = r * 0.34;
    g.stroke();
    g.fillStyle = fill;
    g.fill();
    g.restore();
  }
  /** A marker: a small round enamel plate with a drawing on it. */
  plate(g, x, y, r, bg = '#fff', name = null, line = 1.8) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = bg;
    g.strokeStyle = INK;
    g.lineWidth = line;
    g.fill();
    g.stroke();
    if (name) drawIcon(g, name, x, y, r * 1.42);
  }
  /** Small drawing of a course for the event sheet. */
  course(canvas, course, dpr = 2, snow = 1e9) {
    const w = canvas.clientWidth || 480,
      h = canvas.clientHeight || 270;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const g = canvas.getContext('2d');
    let x0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      z1 = -1e9;
    for (const p of course.pts) {
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      z0 = Math.min(z0, p.z);
      z1 = Math.max(z1, p.z);
    }
    const s = Math.min((w * 0.8) / Math.max(200, x1 - x0), (h * 0.78) / Math.max(200, z1 - z0)),
      half = this.half,
      // keep the window on the map: past its edge there is nothing to show
      inside = (c, r) => (r < half ? Math.max(-half + r, Math.min(half - r, c)) : 0),
      cx = inside((x0 + x1) / 2, w / s / 2),
      cz = inside((z0 + z1) / 2, h / s / 2);
    g.setTransform(s * dpr, 0, 0, s * dpr, (w / 2) * dpr, (h / 2) * dpr);
    g.translate(-cx, -cz);
    this.base(g, s, [cx - w / s, cz - h / s, cx + w / s, cz + h / s], { wide: 0.6, snow });
    this.route(g, course.pts, s, 4.5);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const P = (p) => [(p.x - cx) * s + w / 2, (p.z - cz) * s + h / 2];
    const a = course.trk.at(course.s0),
      [ax, ay] = P(a);
    this.arrow(g, ax, ay, Math.atan2(a.tx, -a.tz), 11);
    if (!course.closed) {
      const [bx, by] = P(course.trk.at(course.s0 + course.total));
      drawIcon(g, 'finish', bx + 5, by - 11, 28);
    }
  }
  /** Side view of a course: how high it goes and where the snow begins. `units` 'mph' labels feet, otherwise meters. */
  profile(canvas, course, { snow = 1e9, units = 'mph', dpr = 2 } = {}) {
    const w = canvas.clientWidth || 480,
      h = canvas.clientHeight || 90;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = 160,
      Y = [],
      len = course.closed ? course.trk.len : course.total;
    for (let i = 0; i <= n; i++)
      Y.push(
        course.trk.at(
          course.s0 + (len * i) / n - (course.closed && course.s0 + (len * i) / n > course.trk.len ? course.trk.len : 0),
        ).y,
      );
    let lo = Math.min(...Y),
      hi = Math.max(...Y);
    const pad = Math.max(12, (hi - lo) * 0.18);
    lo -= pad;
    hi = Math.max(hi + pad * 0.7, lo + 60);
    const top = 20,
      px = (i) => 3 + ((w - 6) * i) / n,
      py = (y) => h - 3 - ((y - lo) / (hi - lo)) * (h - top - 3);
    const shape = () => {
      g.beginPath();
      g.moveTo(px(0), h);
      Y.forEach((y, i) => g.lineTo(px(i), py(y)));
      g.lineTo(px(n), h);
      g.closePath();
    };
    shape();
    g.fillStyle = '#b9d3a0';
    g.fill();
    if (snow < hi) {
      g.save();
      shape();
      g.clip();
      g.fillStyle = '#f4f8fb';
      g.fillRect(0, 0, w, py(Math.max(lo, snow)));
      g.restore();
    }
    g.beginPath();
    Y.forEach((y, i) => (i ? g.lineTo(px(i), py(y)) : g.moveTo(px(0), py(y))));
    g.strokeStyle = INK;
    g.lineWidth = 2.4;
    g.lineJoin = g.lineCap = 'round';
    g.stroke();
    const name = (y) =>
      units === 'mph'
        ? `${(Math.round(feet(this.region, y) / 10) * 10).toLocaleString('en-US')} ft`
        : `${(Math.round(altitude(this.region, y) / 5) * 5).toLocaleString('en-US')} m`;
    g.fillStyle = INK;
    g.font = '600 13px "Jost", system-ui, sans-serif';
    const hiAt = Y.indexOf(Math.max(...Y)),
      put = (i, txt) => {
        const m = g.measureText(txt).width;
        g.fillText(txt, clamp(px(i) - m / 2, 3, w - m - 3), Math.max(12, py(Y[i]) - 7));
      };
    put(0, name(Y[0]));
    if (hiAt > n * 0.2) put(hiAt, name(Y[hiAt]));
  }
}

/** Corner map while driving, served on a plate. It turns with the car unless the player prefers north up. */
export class MiniMap {
  constructor(canvas, art) {
    this.c = canvas;
    this.art = art;
    this.g = canvas.getContext('2d');
    this.z = 0.42;
  }
  draw(p, o) {
    const c = this.c,
      q = Math.min(2, devicePixelRatio || 1),
      w = Math.round(c.clientWidth * q);
    if (!w) return;
    if (c.width !== w) c.width = c.height = w;
    const g = this.g,
      k = w / 214,
      X = w / 2,
      C = w / 2,
      R = 90 * k, // the map, inside the rim
      Y = C + (o.north ? 0 : 0.3 * R);
    const want = lerp(0.52, 0.24, sat(p.speed / 70)) * k;
    this.z += (want - this.z) * 0.06;
    const s = this.z,
      rot = o.north ? 0 : p.yaw - Math.PI;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, w);
    plate(g, C, C, 105 * k, k);
    g.save();
    g.beginPath();
    g.arc(C, C, R, 0, 7);
    g.clip();
    g.fillStyle = '#b0d9e9';
    g.fillRect(0, 0, w, w);
    g.translate(X, Y);
    g.rotate(rot);
    g.scale(s, s);
    g.translate(-p.x, -p.z);
    const rad = (R * 1.32) / s;
    this.art.base(g, s, [p.x - rad, p.z - rad, p.x + rad, p.z + rad], { wide: k, snow: o.snow });
    if (o.route) this.art.route(g, o.route, s, 5 * k);
    g.restore();
    const cs = Math.cos(rot),
      sn = Math.sin(rot),
      lim = R - 8 * k;
    /** Slides a point along the line of sight to the rim. */
    const rim = (ux, uy, r) => {
      const l = Math.hypot(ux, uy) || 1,
        e = Y - C,
        b = (uy / l) * e,
        t = -b + Math.sqrt(Math.max(0, b * b - e * e + r * r));
      return [X + (ux / l) * t, Y + (uy / l) * t];
    };
    for (const m of o.marks || []) {
      const dx = (m.x - p.x) * s,
        dz = (m.z - p.z) * s;
      let x = X + dx * cs - dz * sn,
        y = Y + dx * sn + dz * cs;
      if (Math.hypot(x - C, y - C) > lim) {
        if (!m.pin) continue;
        [x, y] = rim(x - X, y - Y, lim);
      }
      if (m.icon) this.art.plate(g, x, y, (m.small ? 8 : 10) * k, m.bg, m.icon, 1.5 * k);
      else {
        g.beginPath();
        g.arc(x, y, (m.r || 4) * k, 0, 7);
        g.fillStyle = m.c || '#fff';
        g.strokeStyle = INK;
        g.lineWidth = 1.7 * k;
        g.fill();
        g.stroke();
      }
    }
    this.art.arrow(g, X, Y, o.north ? Math.PI - p.yaw : 0, 9.5 * k);
    // north sits on the rim
    const a = rot - Math.PI / 2,
      nx = C + Math.cos(a) * 97 * k,
      ny = C + Math.sin(a) * 97 * k;
    g.beginPath();
    g.arc(nx, ny, 8.4 * k, 0, 7);
    g.fillStyle = INK;
    g.fill();
    g.fillStyle = '#fff';
    g.font = `700 ${11.5 * k}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('N', nx, ny + 0.6 * k);
  }
}
/** A dinner plate with a blue line around the left half of the rim and a red one around the right half. */
export function plate(g, x, y, r, k) {
  g.save();
  g.shadowColor = 'rgba(27,31,59,.5)';
  g.shadowBlur = 9 * k;
  g.shadowOffsetY = 3 * k;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = PAPER;
  g.fill();
  g.restore();
  g.lineWidth = 3.4 * k;
  for (const [c, a] of [
    ['#2a4fa3', Math.PI / 2],
    ['#c8352b', -Math.PI / 2],
  ]) {
    g.strokeStyle = c;
    g.beginPath();
    g.arc(x, y, r - 4.6 * k, a, a + Math.PI);
    g.stroke();
  }
}

/** Full-screen map with pan and zoom, spread out on the table. */
export class BigMap {
  constructor(canvas, art, on) {
    this.c = canvas;
    this.art = art;
    this.g = canvas.getContext('2d');
    this.on = on;
    this.x = 0;
    this.z = 0;
    this.s = 0.1;
    this.marks = [];
    this.sel = null;
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, mx: this.x, mz: this.z, moved: 0 };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) {
        const m = this.pick(e.offsetX, e.offsetY);
        canvas.style.cursor = m ? 'pointer' : 'grab';
        return;
      }
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      this.x = drag.mx - dx / this.s;
      this.z = drag.mz - dy / this.s;
      this._clamp();
      this.draw();
    });
    canvas.addEventListener('pointerup', (e) => {
      if (drag && drag.moved < 5) {
        const m = this.pick(e.offsetX, e.offsetY);
        if (m) this.select(m);
        else {
          const [x, z] = this.world(e.offsetX, e.offsetY),
            H = this.art.half;
          if (Math.abs(x) < H && Math.abs(z) < H) this.select({ kind: 'spot', name: 'Marked spot', x, z, icon: 'pin' });
        }
      }
      drag = null;
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom(Math.exp(-e.deltaY * 0.0014), e.offsetX, e.offsetY);
      },
      { passive: false },
    );
  }
  size() {
    const c = this.c,
      d = Math.min(2, devicePixelRatio || 1);
    this.w = c.clientWidth;
    this.h = c.clientHeight;
    if (c.width !== Math.round(this.w * d)) c.width = Math.round(this.w * d);
    if (c.height !== Math.round(this.h * d)) c.height = Math.round(this.h * d);
    this.d = d;
    this.min = Math.min(this.w, this.h) / (this.art.half * 2.16);
    if (this.s < this.min) this.s = this.min;
  }
  _clamp() {
    const H = this.art.half;
    this.x = clamp(this.x, -H, H);
    this.z = clamp(this.z, -H, H);
  }
  zoom(k, px = this.w / 2, py = this.h / 2) {
    const [x, z] = this.world(px, py);
    this.s = clamp(this.s * k, this.min, 1.4);
    this.x = x - (px - this.w / 2) / this.s;
    this.z = z - (py - this.h / 2) / this.s;
    this._clamp();
    this.draw();
  }
  world(px, py) {
    return [this.x + (px - this.w / 2) / this.s, this.z + (py - this.h / 2) / this.s];
  }
  screen(m) {
    return [(m.x - this.x) * this.s + this.w / 2, (m.z - this.z) * this.s + this.h / 2];
  }
  pick(px, py) {
    let b = null,
      bd = 17;
    for (const m of this.marks) {
      if (m.from > this.s) continue;
      const [x, y] = this.screen(m);
      const d = Math.hypot(x - px, y - py);
      if (d < bd) {
        bd = d;
        b = m;
      }
    }
    return b;
  }
  select(m) {
    this.sel = m;
    this.draw();
    this.on(m);
  }
  /** Moves the selection to the nearest sign in a direction, for keyboards and pads. */
  step(dx, dy) {
    const from = this.sel && this.marks.includes(this.sel) ? this.screen(this.sel) : [this.w / 2, this.h / 2];
    let b = null,
      bs = 1e9;
    for (const m of this.marks) {
      if (m === this.sel) continue;
      const [x, y] = this.screen(m);
      const ax = x - from[0],
        ay = y - from[1];
      const f = ax * dx + ay * dy;
      if (f < 4) continue;
      const s = f + Math.abs(ax * dy - ay * dx) * 2.4;
      if (s < bs) {
        bs = s;
        b = m;
      }
    }
    if (b) {
      this.sel = b;
      const [x, y] = this.screen(b);
      if (x < 60 || y < 60 || x > this.w - 60 || y > this.h - 60) {
        this.x = b.x;
        this.z = b.z;
        this._clamp();
      }
      this.draw();
      this.on(b);
    }
  }
  /** The tablecloth the map lies on. */
  _table(g) {
    const c = 27,
      mid = this.w / 2;
    g.fillStyle = PAPER;
    g.fillRect(0, 0, this.w, this.h);
    for (const [col, x0, x1] of [
      ['rgba(42,79,163,.42)', 0, mid],
      ['rgba(200,53,43,.42)', mid, this.w],
    ]) {
      g.save();
      g.beginPath();
      g.rect(x0, 0, x1 - x0, this.h);
      g.clip();
      g.fillStyle = col;
      for (let x = 0; x < this.w; x += c * 2) g.fillRect(x, 0, c, this.h);
      for (let y = 0; y < this.h; y += c * 2) g.fillRect(0, y, this.w, c);
      g.restore();
    }
  }
  draw(o = this.last || {}) {
    this.last = o;
    this.size();
    const g = this.g,
      d = this.d,
      s = this.s,
      H = this.art.half;
    g.setTransform(d, 0, 0, d, 0, 0);
    this._table(g);
    // the sheet with its white margin
    const [ex, ey] = this.screen({ x: -H, z: -H }),
      e = H * 2 * s,
      m0 = Math.min(26, 10 + e * 0.012);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 26;
    g.shadowOffsetY = 9;
    g.fillStyle = PAPER;
    g.fillRect(ex - m0, ey - m0, e + m0 * 2, e + m0 * 2);
    g.restore();
    g.save();
    g.beginPath();
    g.rect(ex, ey, e, e);
    g.clip();
    g.setTransform(d * s, 0, 0, d * s, (this.w / 2) * d, (this.h / 2) * d);
    g.translate(-this.x, -this.z);
    const rx = this.w / 2 / s,
      rz = this.h / 2 / s;
    this.art.base(g, s, [this.x - rx, this.z - rz, this.x + rx, this.z + rz], { wide: clamp(s * 6, 0.55, 1.5), snow: o.snow });
    if (o.route) this.art.route(g, o.route, s, 5);
    g.restore();
    g.setTransform(d, 0, 0, d, 0, 0);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(ex, ey, e, e);
    // letters and numbers of the grid, in the margin
    g.fillStyle = INK;
    g.font = `600 ${Math.min(14, m0 * 0.6)}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * e;
      for (const q of [-m0 / 2, e + m0 / 2]) {
        g.fillText('ABCDEFGH'[i], ex + a, ey + q);
        g.fillText(i + 1, ex + q, ey + a);
      }
    }
    for (const m of this.marks)
      if (m.ring) {
        const [x, y] = this.screen(m);
        g.beginPath();
        g.arc(x, y, m.ring * s, 0, 7);
        g.setLineDash([9, 7]);
        g.lineWidth = 3;
        g.strokeStyle = '#c8352b';
        g.stroke();
        g.setLineDash([]);
      }
    const taken = []; // [x0, y0, x1, y1] of everything a name should not cover
    for (const m of this.marks) {
      if (m.from > this.s && m !== this.sel) continue;
      const [x, y] = this.screen(m);
      if (x < -20 || y < -20 || x > this.w + 20 || y > this.h + 20) continue;
      const on = m === this.sel,
        r = on ? 19 : m.small ? 8.5 : 14;
      taken.push([x - r, y - r, x + r, y + r]);
      this.art.plate(g, x, y, r, on ? '#f2cf3c' : m.bg, m.icon, 2);
      if (m.done) {
        g.beginPath();
        g.arc(x + r * 0.85, y - r * 0.85, 5.5, 0, 7);
        g.fillStyle = '#2f7d4f';
        g.strokeStyle = INK;
        g.fill();
        g.stroke();
      }
    }
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    for (const t of o.names || []) {
      const [x, y0] = this.screen(t);
      if (x < -90 || y0 < -60 || x > this.w + 90 || y0 > this.h + 90) continue;
      g.font = `600 ${t.big ? 22 : 17}px ${FONT}`;
      let y = y0;
      if (!t.big) {
        // the nearest free spot above or below the town
        const w = g.measureText(t.name).width / 2 + 3,
          dn = t.note ? 20 : 5,
          clash = (q) => taken.reduce((n, b) => n + (b[0] < x + w && b[2] > x - w && b[1] < q + dn && b[3] > q - 15 ? 1 : 0), 0);
        let best = 1e9;
        for (const o of [25, 33, 41, 49, 57, 65, -34, 73, -42, 81, -50, -58, 89, -66]) {
          const n = clash(y0 - o) * 100 + Math.abs(o);
          if (n < best) {
            best = n;
            y = y0 - o;
          }
          if (n < 100) break;
        }
        taken.push([x - w, y - 15, x + w, y + dn]);
      }
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(251,251,247,.94)';
      g.strokeText(t.name, x, y);
      g.fillStyle = INK;
      g.fillText(t.name, x, y);
      if (t.note) {
        g.font = '600 13px "Jost", system-ui, sans-serif';
        g.lineWidth = 4;
        g.strokeText(t.note, x, y + 16);
        g.fillText(t.note, x, y + 16);
      }
    }
    if (this.sel && this.sel.kind === 'spot') {
      const [x, y] = this.screen(this.sel);
      drawIcon(g, 'pin', x, y - 16, 36);
    }
    if (o.me) {
      const [x, y] = this.screen(o.me);
      this.art.arrow(g, x, y, Math.PI - o.me.yaw, 13);
    }
    this._legend(g, o);
  }
  /** Scale bar and compass, printed in the lower corner of the view. */
  _legend(g, o) {
    const mi = o.units === 'mph',
      unit = mi ? 1609.34 : 1000;
    let len = unit * 2;
    while (len * this.s > 210) len /= 2;
    const w = len * this.s,
      x = this.w - w - 70,
      y = this.h - 30;
    g.save();
    g.fillStyle = 'rgba(251,251,247,.94)';
    g.beginPath();
    g.roundRect(x - 18, y - 32, w + 78, 50, 4);
    g.fill();
    g.fillStyle = INK;
    g.fillRect(x, y, w / 2, 6);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(x, y, w, 6);
    g.font = '600 13px "Jost", system-ui, sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    const v = len / unit;
    g.fillText(`${v >= 1 ? v : v === 0.5 ? '½' : v === 0.25 ? '¼' : v} ${mi ? (v > 1 ? 'miles' : 'mile') : 'km'}`, x, y - 9);
    // north
    const cx = x + w + 34,
      cy = y - 7;
    g.beginPath();
    g.moveTo(cx, cy - 17);
    g.lineTo(cx + 7, cy + 9);
    g.lineTo(cx, cy + 4);
    g.closePath();
    g.fillStyle = '#c8352b';
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx, cy - 17);
    g.lineTo(cx - 7, cy + 9);
    g.lineTo(cx, cy + 4);
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
    g.stroke();
    g.restore();
  }
}
