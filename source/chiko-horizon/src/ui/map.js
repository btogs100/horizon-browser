// The road map from the glove box: red earth, yellow highways, a dashed line for every track that somebody once got through, two creases and a
// coffee ring. One painting serves the corner map, the full-screen map and the small course drawings.
import { drawIcon } from './icons.js';
import { tint } from './vision.js';
import { overLake } from '../world/terrain.js';
import { decodeTrails } from '../world/world.js';
import { clamp, lerp, sat } from '../core/math.js';

/** fill, casing, width in pixels at normal zoom */
const ROAD = {
  highway: ['#ffc02e', '#5a3410', 4],
  road: ['#fffdf4', '#6d5748', 2.4],
  street: ['#fffdf4', '#8a7566', 1.4],
  cobble: ['#fffdf4', '#8a7566', 1.4],
  dirt: ['#fffdf4', '#9a5f38', 1.5],
  runway: ['#dcdcd4', '#7a7468', 5],
};
/** Fields as they look from a crop duster: cane, wheat, canola, vines, stubble, orchards. */
const CROP = [null, [170, 206, 120], [244, 218, 130], [250, 226, 60], [176, 200, 130], [236, 214, 160], [190, 210, 140]];
/** Where the names of the parts are printed: x, z, height of the letters, tilt. */
const NAMES = {
  middle: [-120, -330, 250, -0.05],
  left: [-2700, -60, 230, -1.1],
  top: [-640, -2360, 190, 0.02],
  right: [2560, -330, 210, 1.16],
  bottom: [1560, 1330, 210, 0.1],
};
const INK = '#2b1d1a',
  PAPER = '#fffdf4',
  SEA = [140, 201, 218],
  FONT = '"Archivo Narrow", "Arial Narrow", sans-serif';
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
    this.sea = `rgb(${SEA.join()})`;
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
        let r = (sand * 248 + des * 234 + dry * 243 + grass * 211 + duff * 166 + alp * 232) / w,
          gg = (sand * 229 + des * 172 + dry * 224 + grass * 224 + duff * 197 + alp * 230) / w,
          bb = (sand * 168 + des * 130 + dry * 172 + grass * 160 + duff * 142 + alp * 218) / w;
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
            r += (156 - r) * k;
            gg += (98 - gg) * k;
            bb += (62 - bb) * k;
          }
        }
        if (sea && h < 1) {
          const k = sat(1 - h) * 0.96,
            deep = sat(-h / 26);
          r = lerp(r, 196 + deep * (SEA[0] - 196), k);
          gg = lerp(gg, 231 + deep * (SEA[1] - 231), k);
          bb = lerp(bb, 226 + deep * (SEA[2] - 226), k);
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
            c = l.dry
              ? (i + j) % 7 && (i - j) % 7
                ? [250, 246, 240]
                : [196, 216, 226]
              : { pink: [240, 160, 182], pea: [160, 192, 112], gravy: [170, 122, 82], milk: [170, 222, 222] }[l.tint] || [
                  140, 201, 218,
                ];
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
      ['#4a8ca8', 1.35],
      ['#a8dbe6', 0.92],
    ])
      for (const r of data.rivers) {
        // a river without water is a dashed line, on paper too
        g.setLineDash(r.dry ? [44, 30] : []);
        g.lineCap = r.dry ? 'butt' : 'round';
        g.strokeStyle = r.dry ? '#6f9fb0' : col;
        g.lineWidth = r.dry ? 8 : r.width * k;
        g.beginPath();
        r.pts.forEach((p, i) => (i ? g.lineTo(p[0], p[2]) : g.moveTo(p[0], p[2])));
        g.stroke();
      }
    g.setLineDash([]);
    g.lineCap = 'round';
    for (const t of entry.region.towns || []) {
      g.save();
      g.translate(t.x, t.z);
      g.rotate(t.rot);
      g.fillStyle = t.kind === 'fair' ? 'rgba(239,127,152,.75)' : 'rgba(96,72,64,.34)';
      g.fillRect(t.cols[0] - 14, t.rows[0] - 14, t.cols.at(-1) - t.cols[0] + 28, t.rows.at(-1) - t.rows[0] + 28);
      g.restore();
    }
    g.strokeStyle = 'rgba(122,58,28,.9)';
    g.lineWidth = 6;
    g.setLineDash([16, 13]);
    for (const p of this.trails) g.stroke(p);
    g.setLineDash([]);
    // the grid that every road atlas has
    g.strokeStyle = 'rgba(29,90,130,.2)';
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
    this._print(g);
    return (this.img = c);
  }
  /** What the printer put on top, and what happened to the sheet afterwards. */
  _print(g) {
    const H = this.half;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const p of this.region.parts || []) {
      const q = NAMES[p.id];
      if (!q) continue;
      g.save();
      g.translate(q[0], q[1]);
      g.rotate(q[3]);
      g.font = `${q[2]}px "Bowlby One", "Arial Black", sans-serif`;
      g.fillStyle = 'rgba(122,40,20,.25)';
      g.fillText(p.name.replace(/^the /, 'The '), 0, 0);
      g.restore();
    }
    // the island in the corner, and what one of its people did to this map with a red pen
    const f = (this.region.parts || []).find((p) => p.id === 'forgot');
    if (f) {
      const [x, z, rx, rz] = f.oval;
      g.strokeStyle = g.fillStyle = 'rgba(205,38,24,.85)';
      g.lineWidth = 15;
      g.beginPath();
      for (let i = 0; i <= 66; i++) {
        const a = -2.2 + i * 0.1,
          k = 1.06 + i * 0.0014 + Math.sin(i * 0.5) * 0.012;
        g.lineTo(x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k);
      }
      g.stroke();
      g.save();
      g.translate(x - 1330, z + 330);
      g.rotate(-0.09);
      g.transform(1, 0, -0.24, 1, 0, 0);
      g.font = `700 150px ${FONT}`;
      g.fillText('You forgot this bit.', 0, -80);
      g.fillText('Again.', 60, 80);
      g.restore();
      g.beginPath();
      g.moveTo(x - 850, z + 260);
      g.quadraticCurveTo(x - 760, z + 280, x - 700, z + 190);
      g.moveTo(x - 768, z + 200);
      g.lineTo(x - 694, z + 180);
      g.lineTo(x - 688, z + 262);
      g.stroke();
    }
    // somebody put a cup down
    g.strokeStyle = 'rgba(104,58,24,.34)';
    for (const [x, z, r, w, a, b] of [
      [-2900, 2950, 330, 40, 0.5, 5.6],
      [-2904, 2946, 308, 14, 1.6, 7.4],
      [-2896, 2954, 346, 9, 3.4, 6.2],
    ]) {
      g.lineWidth = w;
      g.beginPath();
      g.arc(x, z, r, a, b);
      g.stroke();
    }
    // creases, where it was folded the wrong way
    for (const [k, up] of [
      [-0.5, 1],
      [0, 0],
      [0.5, 1],
    ])
      for (const v of k ? [1] : [1, 0]) {
        const a = k * H,
          q = v ? g.createLinearGradient(a - 70, 0, a + 70, 0) : g.createLinearGradient(0, a - 70, 0, a + 70),
          d = up ? ['rgba(60,40,30,.16)', 'rgba(255,255,255,.3)'] : ['rgba(255,255,255,.3)', 'rgba(60,40,30,.16)'];
        q.addColorStop(0, 'rgba(255,255,255,0)');
        q.addColorStop(0.47, d[0]);
        q.addColorStop(0.53, d[1]);
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        v ? g.fillRect(a - 70, -H, 140, H * 2) : g.fillRect(-H, a - 70, H * 2, 140);
      }
  }
  /** The Big Lap in yellow, for the story. pts: [{ x, z }, ...]; w: pixels. */
  lap(g, pts, s, w) {
    const p = new Path2D();
    pts.forEach((q, i) => (i ? p.lineTo(q.x, q.z) : p.moveTo(q.x, q.z)));
    g.lineCap = g.lineJoin = 'round';
    for (const [c, k] of [
      [INK, 1.5],
      ['#f5b21c', 1],
      ['#fff1b8', 0.28],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = (w * k) / s;
      g.stroke(p);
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
  base(g, s, box, { wide = 1, dim = 1, snow = 1e9 } = {}) {
    const H = this.half;
    g.globalAlpha = dim;
    g.imageSmoothingEnabled = true;
    g.drawImage(this.relief(), -H, -H, H * 2, H * 2);
    if (snow < 1200) g.drawImage(this.snow(snow), -H, -H, H * 2, H * 2);
    g.globalAlpha = 1;
    g.lineCap = g.lineJoin = 'round';
    const L = this.paths.filter((p) => p.b[2] > box[0] && p.b[0] < box[2] && p.b[3] > box[1] && p.b[1] < box[3]);
    const wd = (p) => Math.max((ROAD[p.e.cls][2] * wide) / s, p.e.half * 1.7);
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
  arrow(g, x, y, a, r, fill = '#d3341f') {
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
  /** A marker: a small road sign with a drawing on it. */
  plate(g, x, y, r, bg = PAPER, name = null, line = 1.8) {
    const q = r * 0.94;
    g.beginPath();
    g.roundRect(x - q, y - q, q * 2, q * 2, r * 0.36);
    g.fillStyle = bg || PAPER;
    g.strokeStyle = INK;
    g.lineWidth = line;
    g.fill();
    g.stroke();
    if (name) drawIcon(g, name, x, y, r * 1.56);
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
    g.fillStyle = this.sea;
    g.fillRect(0, 0, canvas.width, canvas.height);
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
    g.fillStyle = '#e2a878';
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
    g.font = `700 14px ${FONT}`;
    const hiAt = Y.indexOf(Math.max(...Y)),
      put = (i, txt) => {
        const m = g.measureText(txt).width;
        g.fillText(txt, clamp(px(i) - m / 2, 3, w - m - 3), Math.max(12, py(Y[i]) - 7));
      };
    put(0, name(Y[0]));
    if (hiAt > n * 0.2) put(hiAt, name(Y[hiAt]));
  }
}

/** Corner map while driving, in the frame of a road sign. It turns with the car unless the player prefers north up. */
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
      k = w / 234,
      m = 13 * k, // from the edge of the canvas to the map
      X = w / 2,
      Y = o.north ? h / 2 : h * 0.66;
    const want = lerp(0.52, 0.24, sat(p.speed / 70)) * k;
    this.z += (want - this.z) * 0.06;
    const s = this.z,
      rot = o.north ? 0 : p.yaw - Math.PI;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    sign(g, 3 * k, 2 * k, w - 6 * k, h - 7 * k, k);
    g.save();
    g.beginPath();
    g.roundRect(m, m, w - m * 2, h - m * 2 - 2 * k, 7 * k);
    g.clip();
    g.fillStyle = this.art.sea;
    g.fillRect(0, 0, w, h);
    g.translate(X, Y);
    g.rotate(rot);
    g.scale(s, s);
    g.translate(-p.x, -p.z);
    const rad = Math.hypot(w / 2, Y) / s;
    this.art.base(g, s, [p.x - rad, p.z - rad, p.x + rad, p.z + rad], { wide: k, snow: o.snow });
    if (o.route) this.art.route(g, o.route, s, 5 * k);
    g.restore();
    const cs = Math.cos(rot),
      sn = Math.sin(rot);
    /** Where the line of sight from (x, y) leaves the frame, `e` pixels inside its edge. */
    const rim = (x, y, ux, uy, e) => {
      const l = Math.hypot(ux, uy) || 1,
        dx = ux / l,
        dy = uy / l,
        t = Math.min(
          dx > 1e-4 ? (w - e - x) / dx : dx < -1e-4 ? (e - x) / dx : 1e9,
          dy > 1e-4 ? (h - e - y) / dy : dy < -1e-4 ? (e - y) / dy : 1e9,
        );
      return [x + dx * t, y + dy * t];
    };
    const e = m + 8 * k;
    for (const q of o.marks || []) {
      const dx = (q.x - p.x) * s,
        dz = (q.z - p.z) * s;
      let x = X + dx * cs - dz * sn,
        y = Y + dx * sn + dz * cs;
      if (x < e || y < e || x > w - e || y > h - e) {
        if (!q.pin) continue;
        [x, y] = rim(X, Y, x - X, y - Y, e);
      }
      if (q.icon) this.art.plate(g, x, y, (q.small ? 8 : 10) * k, q.bg, q.icon, 1.5 * k);
      else {
        g.beginPath();
        g.arc(x, y, (q.r || 4) * k, 0, 7);
        g.fillStyle = q.c || '#fff';
        g.strokeStyle = INK;
        g.lineWidth = 1.7 * k;
        g.fill();
        g.stroke();
      }
    }
    this.art.arrow(g, X, Y, o.north ? Math.PI - p.yaw : 0, 9.5 * k);
    // north sits on the frame
    const a = rot - Math.PI / 2,
      [nx, ny] = rim(w / 2, h / 2, Math.cos(a), Math.sin(a), 11 * k);
    g.beginPath();
    g.arc(nx, ny, 8.6 * k, 0, 7);
    g.fillStyle = INK;
    g.fill();
    g.fillStyle = PAPER;
    g.font = `700 ${12.5 * k}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('N', nx, ny + 0.6 * k);
  }
}
/** The yellow sheet of a warning sign with its black line. */
export function sign(g, x, y, w, h, k, col = '#f7c22e') {
  g.save();
  g.shadowColor = 'rgba(24,14,18,.55)';
  g.shadowBlur = 8 * k;
  g.shadowOffsetY = 3 * k;
  g.beginPath();
  g.roundRect(x, y, w, h, 14 * k);
  g.fillStyle = col;
  g.fill();
  g.restore();
  g.beginPath();
  g.roundRect(x + 4.2 * k, y + 4.2 * k, w - 8.4 * k, h - 8.4 * k, 11 * k);
  g.strokeStyle = INK;
  g.lineWidth = 2.6 * k;
  g.stroke();
}

/** Full-screen map with pan and zoom, spread out on the hood of a car. */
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
  /** The hood the map lies on: green paint, some sky in it. */
  _table(g) {
    g.fillStyle = '#2f6b4f';
    g.fillRect(0, 0, this.w, this.h);
    const q = g.createLinearGradient(0, 0, this.w * 0.6, this.h);
    for (const [t, a] of [
      [0, 0.34],
      [0.2, 0.05],
      [0.34, 0.28],
      [0.4, 0.02],
      [0.7, 0],
      [1, 0.16],
    ])
      q.addColorStop(t, `rgba(255,255,255,${a})`);
    g.fillStyle = q;
    g.fillRect(0, 0, this.w, this.h);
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
    g.font = `700 ${Math.min(15, m0 * 0.62)}px ${FONT}`;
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
        g.strokeStyle = '#d3341f';
        g.stroke();
        g.setLineDash([]);
      }
    const taken = [], // [x0, y0, x1, y1] of everything a name should not cover
      signs = [],
      names = [];
    for (const m of this.marks) {
      if (m.from > this.s && m !== this.sel) continue;
      const [x, y] = this.screen(m);
      if (x < -20 || y < -20 || x > this.w + 20 || y > this.h + 20) continue;
      const r = m === this.sel ? 19 : m.small ? 8.5 : 14;
      taken.push([x - r, y - r, x + r, y + r]);
      signs.push([m, x, y, r]);
    }
    for (const t of o.names || []) {
      const [x, y0] = this.screen(t);
      if (x < -90 || y0 < -60 || x > this.w + 90 || y0 > this.h + 90) continue;
      let y = y0;
      if (!t.big) {
        // the nearest free spot above or below the town
        g.font = `700 18px ${FONT}`;
        const w = g.measureText(t.name).width / 2 + 3,
          dn = t.note ? 20 : 5,
          clash = (q) => taken.reduce((n, b) => n + (b[0] < x + w && b[2] > x - w && b[1] < q + dn && b[3] > q - 15 ? 1 : 0), 0);
        let best = 1e9;
        for (const o of [25, 33, 41, 49, 57, 65, -34, 73, -42, 81, -50, -58, 89, -66, 97, -74, 105, -82, -90, 113, -98]) {
          const n = clash(y0 - o) * 100 + Math.abs(o);
          if (n < best) {
            best = n;
            y = y0 - o;
          }
          if (n < 100) break;
        }
        taken.push([x - w, y - 15, x + w, y + dn]);
        // a name that had to move away stays tied to its town
        const to = y < y0 ? y + dn : y - 15;
        if (Math.abs(to - y0) > 24)
          for (const [lw, c] of [
            [4.5, 'rgba(255,253,244,.95)'],
            [1.8, INK],
          ]) {
            g.beginPath();
            g.moveTo(x, y0);
            g.lineTo(x, to);
            g.lineWidth = lw;
            g.strokeStyle = c;
            g.stroke();
          }
      }
      names.push([t, x, y]);
    }
    for (const [m, x, y, r] of signs) {
      this.art.plate(g, x, y, r, m === this.sel ? '#f5b21c' : m.bg, m.icon, 2);
      if (m.done) {
        g.beginPath();
        g.arc(x + r * 0.85, y - r * 0.85, 5.5, 0, 7);
        g.fillStyle = '#2f6b4f';
        g.strokeStyle = INK;
        g.fill();
        g.stroke();
      }
    }
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    for (const [t, x, y] of names) {
      g.font = `700 ${t.big ? 23 : 18}px ${FONT}`;
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(255,253,244,.95)';
      g.strokeText(t.name, x, y);
      g.fillStyle = INK;
      g.fillText(t.name, x, y);
      if (t.note) {
        g.font = `700 14px ${FONT}`;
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
    g.fillStyle = 'rgba(255,253,244,.95)';
    g.beginPath();
    g.roundRect(x - 18, y - 32, w + 78, 50, 4);
    g.fill();
    g.fillStyle = INK;
    g.fillRect(x, y, w / 2, 6);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(x, y, w, 6);
    g.font = `700 14px ${FONT}`;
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
    g.fillStyle = '#d3341f';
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
