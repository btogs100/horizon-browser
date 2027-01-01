// The folded trail map: contour lines, woodland tint, roads, rails and the ropeway on paper that has been in a back pocket.
// One painting serves the corner map, the full-screen map and the small course drawings.
import { drawIcon } from './icons.js';
import { tint } from './vision.js';
import { overLake } from '../world/terrain.js';
import { decodeTrails } from '../world/world.js';
import { clamp, lerp, sat } from '../core/math.js';

/** fill, casing, width in pixels at normal zoom */
const ROAD = {
  highway: ['#c9482e', '#4a2114', 3.3],
  road: ['#fffaf0', '#5b4632', 2.3],
  street: ['#fffaf0', '#7a6248', 1.4],
  cobble: ['#fffaf0', '#7a6248', 1.4],
  dirt: ['#fffaf0', '#8a5a34', 1.5],
  runway: ['#c9cbc2', '#5b5a52', 5],
  rail: ['#33251d', '#33251d', 1.3],
};
const INK = '#2b1a10',
  PAPER = '#f1ecd9';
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
      cf = (alt.scale * FEET) / 200, // contour every 200 feet, a bold one every 1,000
      c0 = ((alt.base - alt.y0 * alt.scale) * FEET) / 200;
    const gold = this.region.biomes.goldwood?.areas?.[0];
    const lakes = data.lakes || [],
      sea = !!this.region.coast;
    const step = (this.half * 2) / N;
    for (let j = 0; j < N; j++) {
      const b = Math.min(n - 2, (j * n) / N) | 0,
        sj = (Math.min(sn - 1, (j * sn) / N) | 0) * sn,
        wz = -this.half + (j + 0.5) * step;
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
        let r = (sand * 241 + des * 236 + dry * 243 + grass * 224 + duff * 201 + alp * 229) / w,
          gg = (sand * 221 + des * 193 + dry * 233 + grass * 231 + duff * 219 + alp * 230) / w,
          bb = (sand * 168 + des * 160 + dry * 198 + grass * 190 + duff * 176 + alp * 222) / w;
        if (gold && h > 180) {
          // the aspens are the whole point of October
          const u = (-this.half + (i + 0.5) * step - gold.x) / gold.rx,
            v = (wz - gold.z) / gold.rz,
            k = sat((1.12 - Math.sqrt(u * u + v * v)) * 3.2) * 0.72;
          if (k > 0) {
            r = lerp(r, 240, k);
            gg = lerp(gg, 209, k);
            bb = lerp(bb, 120, k);
          }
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
            r += (166 - r) * k;
            gg += (112 - gg) * k;
            bb += (64 - bb) * k;
          }
        }
        if (sea && h < 1) {
          const k = sat(1 - h) * 0.9;
          r = lerp(r, 159, k);
          gg = lerp(gg, 203, k);
          bb = lerp(bb, 214, k);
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
          if (H[q] > l.y + (l.frozen ? 0.25 : -0.05)) continue;
          const o = (j * N + i) * 4,
            hatch = l.frozen && (i + j) % 11 < 2;
          D[o] = l.frozen ? (hatch ? 150 : 226) : 142;
          D[o + 1] = l.frozen ? (hatch ? 190 : 238) : 192;
          D[o + 2] = l.frozen ? (hatch ? 214 : 243) : 216;
        }
    }
    g.putImageData(im, 0, 0);
    const S = N / (this.half * 2);
    g.setTransform(S, 0, 0, S, N / 2, N / 2);
    g.lineCap = g.lineJoin = 'round';
    for (const [col, k] of [
      ['#4c86ab', 1.35],
      ['#8fc0da', 0.92],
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
      g.fillStyle = 'rgba(214,132,104,.42)';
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
    g.strokeStyle = 'rgba(96,70,44,.8)';
    g.lineWidth = 6;
    g.setLineDash([4, 15]);
    for (const p of this.trails) g.stroke(p);
    g.setLineDash([]);
    if (this.lift) {
      const [ax, az] = this.lift.from,
        [bx, bz] = this.lift.to,
        L = Math.hypot(bx - ax, bz - az);
      g.strokeStyle = g.fillStyle = '#33251d';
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
    // folds: every second one bends the other way
    const W = this.half * 2;
    const fold = (at, across, k) => {
      for (const [d, col] of [
        [k * 60, 'rgba(70,48,24,.13)'],
        [-k * 60, 'rgba(255,255,250,.26)'],
      ]) {
        const q = across ? g.createLinearGradient(0, at, 0, at + d) : g.createLinearGradient(at, 0, at + d, 0);
        q.addColorStop(0, col);
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        across ? g.fillRect(-this.half, Math.min(at, at + d), W, 60) : g.fillRect(Math.min(at, at + d), -this.half, 60, W);
      }
    };
    for (let k = 1; k < 6; k++) fold(-this.half + (W * k) / 6, false, k % 2 ? 1 : -1);
    for (let k = 1; k < 4; k++) fold(-this.half + (W * k) / 4, true, k % 2 ? 1 : -1);
    return (this.img = c);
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
  base(g, s, box, { wide = 1, dim = 1, snow = 1e9 } = {}) {
    const H = this.half;
    g.globalAlpha = dim;
    g.imageSmoothingEnabled = true;
    g.drawImage(this.relief(), -H, -H, H * 2, H * 2);
    if (snow < 1200) g.drawImage(this.snow(snow), -H, -H, H * 2, H * 2);
    g.globalAlpha = 1;
    g.lineCap = g.lineJoin = 'round';
    const L = this.paths.filter((p) => p.b[2] > box[0] && p.b[0] < box[2] && p.b[3] > box[1] && p.b[1] < box[3]);
    const wd = (p) => Math.max((ROAD[p.e.cls][2] * wide) / s, p.e.cls === 'rail' ? 2.6 : p.e.half * 1.7);
    for (const p of L) {
      if (p.e.cls === 'rail') continue;
      g.strokeStyle = p.e.shut ? 'rgba(120,98,76,.7)' : ROAD[p.e.cls][1];
      g.lineWidth = wd(p) + (2 * wide) / s;
      g.stroke(p.path);
    }
    for (const p of L) {
      const k = p.e.cls;
      g.strokeStyle = p.e.shut ? '#cbbda3' : ROAD[k][0];
      g.lineWidth = wd(p);
      if (k === 'dirt') {
        g.lineCap = 'butt';
        g.setLineDash([22, 13]);
      }
      g.stroke(p.path);
      if (k === 'dirt') {
        g.setLineDash([]);
        g.lineCap = 'round';
      }
      if (k === 'rail') {
        g.lineCap = 'butt';
        g.lineWidth = wd(p) * 4.4;
        g.setLineDash([Math.max(1.6, (0.9 * wide) / s), Math.max(13, (5 * wide) / s)]);
        g.stroke(p.path);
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
  arrow(g, x, y, a, r, fill = '#e3a53a') {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r * 0.74, r * 0.78);
    g.lineTo(0, r * 0.4);
    g.lineTo(-r * 0.74, r * 0.78);
    g.closePath();
    g.fillStyle = fill;
    g.strokeStyle = INK;
    g.lineWidth = r * 0.3;
    g.lineJoin = 'round';
    g.stroke();
    g.fill();
    g.restore();
  }
  /** A trail marker: a small diamond plate with a drawing on it. */
  plate(g, x, y, r, bg = '#fffaf0', name = null, line = 1.8) {
    g.save();
    g.translate(x, y);
    g.rotate(Math.PI / 4);
    const q = r * 0.86;
    g.beginPath();
    g.roundRect(-q, -q, q * 2, q * 2, q * 0.34);
    g.fillStyle = bg;
    g.strokeStyle = INK;
    g.lineWidth = line;
    g.fill();
    g.stroke();
    g.restore();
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
    g.fillStyle = '#a9bd8a';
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
    g.font = '600 13px "National Park", system-ui, sans-serif';
    const hiAt = Y.indexOf(Math.max(...Y)),
      put = (i, txt) => {
        const m = g.measureText(txt).width;
        g.fillText(txt, clamp(px(i) - m / 2, 3, w - m - 3), Math.max(12, py(Y[i]) - 7));
      };
    put(0, name(Y[0]));
    if (hiAt > n * 0.2) put(hiAt, name(Y[hiAt]));
  }
}

/** Corner map while driving: a piece of the folded map, clipped to the dashboard. It turns with the car unless the player prefers north up. */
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
      w = Math.round(c.clientWidth * q),
      h = Math.round(c.clientHeight * q);
    if (!w) return;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const g = this.g,
      k = w / 188,
      b = 5 * k,
      X = w / 2,
      Y = h * (o.north ? 0.5 : 0.7);
    const want = lerp(0.5, 0.23, sat(p.speed / 70)) * k;
    this.z += (want - this.z) * 0.06;
    const s = this.z,
      rot = o.north ? 0 : p.yaw - Math.PI;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(b, b, w - b * 2, h - b * 2);
    g.clip();
    g.fillStyle = '#d9d2ba';
    g.fillRect(0, 0, w, h);
    g.translate(X, Y);
    g.rotate(rot);
    g.scale(s, s);
    g.translate(-p.x, -p.z);
    const rad = Math.hypot(w * 0.55, h * 0.75) / s;
    this.art.base(g, s, [p.x - rad, p.z - rad, p.x + rad, p.z + rad], { wide: k, snow: o.snow });
    if (o.route) this.art.route(g, o.route, s, 5 * k);
    g.restore();
    const cs = Math.cos(rot),
      sn = Math.sin(rot);
    const lx = w / 2 - 14 * k,
      top = 15 * k,
      bot = h - 15 * k;
    for (const m of o.marks || []) {
      const dx = (m.x - p.x) * s,
        dz = (m.z - p.z) * s;
      let x = X + dx * cs - dz * sn,
        y = Y + dx * sn + dz * cs;
      const out = Math.abs(x - X) > lx || y < top || y > bot;
      if (out) {
        if (!m.pin) continue;
        // slide along the line of sight to the edge of the paper
        const ux = x - X,
          uy = y - Y,
          t = Math.min(Math.abs(ux) > 1 ? lx / Math.abs(ux) : 1e9, uy < -1 ? (Y - top) / -uy : uy > 1 ? (bot - Y) / uy : 1e9);
        x = X + ux * t;
        y = Y + uy * t;
      }
      if (m.ring) {
        g.save();
        g.beginPath();
        g.rect(b, b, w - b * 2, h - b * 2);
        g.clip();
        g.beginPath();
        g.arc(X + dx * cs - dz * sn, Y + dx * sn + dz * cs, m.ring * s, 0, 7);
        g.setLineDash([7 * k, 5 * k]);
        g.lineWidth = 2.4 * k;
        g.strokeStyle = '#b8402c';
        g.stroke();
        g.restore();
      }
      if (m.icon) this.art.plate(g, x, y, 10 * k, m.bg, m.icon, 1.5 * k);
      else {
        g.beginPath();
        g.arc(x, y, (m.r || 4) * k, 0, 7);
        g.fillStyle = m.c || '#fff';
        g.strokeStyle = INK;
        g.lineWidth = 1.6 * k;
        g.fill();
        g.stroke();
      }
    }
    this.art.arrow(g, X, Y, o.north ? Math.PI - p.yaw : 0, 10 * k);
    // the crease in the middle, and the edge of the sheet
    const cr = g.createLinearGradient(w * 0.5 - 12 * k, 0, w * 0.5 + 12 * k, 0);
    cr.addColorStop(0, 'rgba(70,48,24,0)');
    cr.addColorStop(0.49, 'rgba(70,48,24,.14)');
    cr.addColorStop(0.51, 'rgba(255,255,250,.3)');
    cr.addColorStop(1, 'rgba(255,255,250,0)');
    g.fillStyle = cr;
    g.fillRect(w * 0.5 - 12 * k, 0, 24 * k, h);
    g.strokeStyle = 'rgba(91,70,50,.85)';
    g.lineWidth = 1.2 * k;
    g.strokeRect(b, b, w - b * 2, h - b * 2);
    if (!o.north) {
      const a = rot - Math.PI / 2,
        ux = Math.cos(a),
        uy = Math.sin(a),
        cy = h / 2,
        t = Math.min(
          Math.abs(ux) > 0.01 ? (w / 2 - 13 * k) / Math.abs(ux) : 1e9,
          Math.abs(uy) > 0.01 ? (h / 2 - 13 * k) / Math.abs(uy) : 1e9,
        ),
        x = X + ux * t,
        y = cy + uy * t;
      g.beginPath();
      g.arc(x, y, 8 * k, 0, 7);
      g.fillStyle = '#2f5a4f';
      g.fill();
      g.fillStyle = '#fffaf0';
      g.font = `800 ${11.5 * k}px "National Park", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('N', x, y + 0.6 * k);
    }
  }
}

/** Full-screen map with pan and zoom, spread out on the tailgate. */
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
  /** The boards the map lies on. */
  _table(g) {
    g.fillStyle = '#4a3526';
    g.fillRect(0, 0, this.w, this.h);
    for (let y = 0, i = 0; y < this.h; y += 92, i++) {
      g.fillStyle = i % 2 ? 'rgba(20,10,4,.16)' : 'rgba(255,220,170,.035)';
      g.fillRect(0, y, this.w, 92);
      g.fillStyle = 'rgba(12,6,2,.5)';
      g.fillRect(0, y, this.w, 2);
      const x = ((i * 397) % 900) + 120;
      g.fillRect(x, y, 2, 92);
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
    g.strokeStyle = '#5b4632';
    g.lineWidth = 1.5;
    g.strokeRect(ex, ey, e, e);
    for (const m of this.marks)
      if (m.ring) {
        const [x, y] = this.screen(m);
        g.beginPath();
        g.arc(x, y, m.ring * s, 0, 7);
        g.setLineDash([9, 7]);
        g.lineWidth = 3;
        g.strokeStyle = '#b8402c';
        g.stroke();
        g.setLineDash([]);
      }
    for (const m of this.marks) {
      if (m.from > this.s && m !== this.sel) continue;
      const [x, y] = this.screen(m);
      if (x < -20 || y < -20 || x > this.w + 20 || y > this.h + 20) continue;
      const on = m === this.sel,
        r = on ? 19 : m.small ? 8.5 : 14;
      this.art.plate(g, x, y, r, on ? '#e3a53a' : m.bg, m.icon, 2.2);
      if (m.done) {
        g.beginPath();
        g.arc(x + r * 0.85, y - r * 0.85, 5.5, 0, 7);
        g.fillStyle = '#4f7a2a';
        g.strokeStyle = INK;
        g.fill();
        g.stroke();
      }
    }
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    for (const t of o.names || []) {
      const [x, y0] = this.screen(t),
        y = y0 - (t.big ? 0 : 25);
      g.font = `800 ${t.big ? 21 : 16}px "National Park", system-ui, sans-serif`;
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(241,236,217,.92)';
      g.strokeText(t.name, x, y);
      g.fillStyle = INK;
      g.fillText(t.name, x, y);
      if (t.note) {
        g.font = '600 13px "National Park", system-ui, sans-serif';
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
      this.art.arrow(g, x, y, Math.PI - o.me.yaw, 14, '#e3a53a');
    }
    this._legend(g, o);
  }
  /** Scale bar and compass, printed in the lower corner of the view. */
  _legend(g, o) {
    const mi = o.units !== 'km/h',
      unit = mi ? 1609.34 : 1000;
    let len = unit * 2;
    while (len * this.s > 210) len /= 2;
    const w = len * this.s,
      x = this.w - w - 70,
      y = this.h - 30;
    g.save();
    g.fillStyle = 'rgba(241,236,217,.93)';
    g.beginPath();
    g.roundRect(x - 18, y - 32, w + 78, 50, 4);
    g.fill();
    g.fillStyle = INK;
    g.fillRect(x, y, w / 2, 6);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(x, y, w, 6);
    g.font = '600 13px "National Park", system-ui, sans-serif';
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
    g.fillStyle = '#b8402c';
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx, cy - 17);
    g.lineTo(cx - 7, cy + 9);
    g.lineTo(cx, cy + 4);
    g.closePath();
    g.fillStyle = '#fffaf0';
    g.fill();
    g.stroke();
    g.restore();
  }
}
