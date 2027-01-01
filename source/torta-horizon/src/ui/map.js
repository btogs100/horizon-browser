// The painted map: a relief picture of the region with roads, signs and the route. Used for the corner map and the full-screen one.
import { drawIcon } from './icons.js';
import { tint } from './vision.js';
import { clamp, lerp, sat } from '../core/math.js';
const ROAD = {
  highway: ['#f5b82e', 3.4],
  road: ['#fbf6ea', 2.3],
  street: ['#fbf6ea', 1.5],
  cobble: ['#fbf6ea', 1.5],
  dirt: ['#d9a56b', 1.6],
  runway: ['#cfd3d4', 5],
};

export class MapArt {
  constructor(engine) {
    this.e = engine;
    this.half = engine.entry.region.size / 2;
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
  }
  /** Shaded relief at 8 m per pixel, painted once. */
  relief() {
    if (this.img) return this.img;
    const { data, entry } = this.e,
      N = 1024,
      n = data.n,
      H = data.H,
      B = data.splatB,
      A = data.splatA,
      sn = data.splatN;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d'),
      im = g.createImageData(N, N),
      D = im.data;
    const k = n / N,
      sk = sn / N;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = Math.min(n - 2, i * k) | 0,
          b = Math.min(n - 2, j * k) | 0,
          q = b * n + a;
        const h = H[q];
        const o = (j * N + i) * 4;
        let r, gg, bb;
        if (h < 0) {
          const d = sat(-h / 26);
          r = lerp(74, 20, d);
          gg = lerp(170, 82, d);
          bb = lerp(172, 118, d);
          if (h > -1.6) {
            r = 235;
            gg = 226;
            bb = 196;
          }
        } else {
          const s = ((Math.min(sn - 1, j * sk) | 0) * sn + (Math.min(sn - 1, i * sk) | 0)) * 4;
          const sand = A[s] / 255,
            des = A[s + 1] / 255,
            dry = A[s + 2] / 255,
            grass = A[s + 3] / 255,
            jun = B[s] / 255,
            alp = B[s + 1] / 255;
          const w = Math.max(0.001, sand + des + dry + grass + jun + alp);
          const mix = (x, y, z, u, v, t) => (x * sand + y * des + z * dry + u * grass + v * jun + t * alp) / w;
          r = mix(240, 221, 214, 168, 84, 176);
          gg = mix(222, 156, 194, 182, 132, 178);
          bb = mix(178, 104, 132, 98, 66, 142);
          const hi = sat((h - 260) / 420);
          r = lerp(r, 205, hi);
          gg = lerp(gg, 198, hi);
          bb = lerp(bb, 186, hi);
          const st = 2,
            x1 = H[b * n + Math.min(n - 1, a + st)],
            y1 = H[Math.min(n - 1, b + st) * n + a];
          const sh = clamp(1 + (h - x1) * 0.028 + (h - y1) * 0.032, 0.62, 1.3);
          r *= sh;
          gg *= sh;
          bb *= sh;
        }
        D[o] = r;
        D[o + 1] = gg;
        D[o + 2] = bb;
        D[o + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    g.setTransform(N / (this.half * 2), 0, 0, N / (this.half * 2), N / 2, N / 2);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#4aaaac';
    for (const r of data.rivers) {
      g.lineWidth = r.width * 1.5;
      g.beginPath();
      r.pts.forEach((p, i) => (i ? g.lineTo(p[0], p[2]) : g.moveTo(p[0], p[2])));
      g.stroke();
    }
    for (const t of entry.region.towns || []) {
      g.save();
      g.translate(t.x, t.z);
      g.rotate(t.rot);
      g.fillStyle = 'rgba(214,96,60,.5)';
      g.fillRect(t.cols[0] - 6, t.rows[0] - 6, t.cols.at(-1) - t.cols[0] + 12, t.rows.at(-1) - t.rows[0] + 12);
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
    return (this.img = c);
  }
  /** Draws land and roads. s = pixels per meter. The context must already be centered on (cx, cz) in world meters. */
  base(g, s, box, { relief = true, wide = 1, dim = 1 } = {}) {
    const H = this.half;
    if (relief) {
      g.globalAlpha = dim;
      g.imageSmoothingEnabled = true;
      g.drawImage(this.relief(), -H, -H, H * 2, H * 2);
      g.globalAlpha = 1;
    }
    g.lineCap = g.lineJoin = 'round';
    const L = this.paths.filter((p) => p.b[2] > box[0] && p.b[0] < box[2] && p.b[3] > box[1] && p.b[1] < box[3]);
    const wd = (p) => Math.max((ROAD[p.e.cls][1] * wide) / s, p.e.half * 1.7);
    for (const p of L) {
      g.strokeStyle = 'rgba(34,20,23,.75)';
      g.lineWidth = wd(p) + (2.2 * wide) / s;
      g.stroke(p.path);
    }
    for (const p of L) {
      g.strokeStyle = ROAD[p.e.cls][0];
      g.lineWidth = wd(p);
      if (p.e.cls === 'dirt') g.setLineDash([14, 9]);
      g.stroke(p.path);
      g.setLineDash([]);
    }
  }
  route(g, pts, s, w = 5) {
    if (!pts || pts.length < 2) return;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)));
    g.strokeStyle = tint.casing;
    g.lineWidth = (w + 3) / s;
    g.stroke();
    g.strokeStyle = tint.route;
    g.lineWidth = w / s;
    g.stroke();
  }
  arrow(g, x, y, a, r, fill = '#f5b82e') {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r * 0.72, r * 0.8);
    g.lineTo(0, r * 0.42);
    g.lineTo(-r * 0.72, r * 0.8);
    g.closePath();
    g.fillStyle = fill;
    g.strokeStyle = '#221417';
    g.lineWidth = r * 0.24;
    g.lineJoin = 'round';
    g.stroke();
    g.fill();
    g.restore();
  }
  /** Small drawing of a course for the event sheet. */
  course(canvas, course, dpr = 2) {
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
    this.base(g, s, [cx - w / s, cz - h / s, cx + w / s, cz + h / s], { wide: 0.6, dim: 0.85 });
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
}

/** Corner map while driving. It turns with the car unless the player prefers north up. */
export class MiniMap {
  constructor(canvas, art) {
    this.c = canvas;
    this.art = art;
    this.g = canvas.getContext('2d');
    this.z = 0.42;
  }
  draw(p, o) {
    const c = this.c,
      r = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (!r) return;
    if (c.width !== r) c.width = c.height = r;
    const g = this.g,
      R = r / 2;
    const want = lerp(0.5, 0.24, sat(p.speed / 70)) * (r / 185);
    this.z += (want - this.z) * 0.06;
    const s = this.z;
    const rot = o.north ? 0 : p.yaw - Math.PI;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, r, r);
    g.save();
    g.beginPath();
    g.arc(R, R, R - 3, 0, 7);
    g.clip();
    g.fillStyle = '#2f8f98';
    g.fillRect(0, 0, r, r);
    g.translate(R, R * (o.north ? 1 : 1.22));
    g.rotate(rot);
    g.scale(s, s);
    g.translate(-p.x, -p.z);
    const rad = (R * 1.7) / s;
    this.art.base(g, s, [p.x - rad, p.z - rad, p.x + rad, p.z + rad], { wide: r / 185, dim: 0.9 });
    if (o.route) this.art.route(g, o.route, s, 5 * (r / 185));
    g.restore();
    const cs = Math.cos(rot),
      sn = Math.sin(rot),
      Y = R * (o.north ? 1 : 1.22);
    const pos = (x, z) => {
      const dx = (x - p.x) * s,
        dz = (z - p.z) * s;
      return [R + dx * cs - dz * sn, Y + dx * sn + dz * cs];
    };
    const k = r / 185;
    for (const m of o.marks || []) {
      let [x, y] = pos(m.x, m.z);
      const dx = x - R,
        dy = y - R,
        d = Math.hypot(dx, dy),
        lim = R - 11 * k;
      if (d > lim) {
        if (!m.pin) continue;
        x = R + (dx / d) * lim;
        y = R + (dy / d) * lim;
      }
      if (m.icon) {
        g.beginPath();
        g.arc(x, y, 9.5 * k, 0, 7);
        g.fillStyle = m.bg || '#fbf6ea';
        g.strokeStyle = '#221417';
        g.lineWidth = 1.6 * k;
        g.fill();
        g.stroke();
        drawIcon(g, m.icon, x, y, 14 * k);
      } else {
        g.beginPath();
        g.arc(x, y, (m.r || 4) * k, 0, 7);
        g.fillStyle = m.c || '#fff';
        g.strokeStyle = '#221417';
        g.lineWidth = 1.6 * k;
        g.fill();
        g.stroke();
      }
    }
    this.art.arrow(g, R, Y, o.north ? Math.PI - p.yaw : 0, 9.5 * k);
    g.beginPath();
    g.arc(R, R, R - 3, 0, 7);
    g.lineWidth = 4 * k;
    g.strokeStyle = '#221417';
    g.stroke();
    g.lineWidth = 1.6 * k;
    g.strokeStyle = '#fbf6ea';
    g.stroke();
    if (!o.north) {
      const a = rot - Math.PI / 2;
      g.fillStyle = '#d23b26';
      g.beginPath();
      g.arc(R + Math.cos(a) * (R - 9 * k), R + Math.sin(a) * (R - 9 * k), 7.5 * k, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.font = `700 ${11 * k}px "Barlow Condensed", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('N', R + Math.cos(a) * (R - 9 * k), R + Math.sin(a) * (R - 9 * k) + 0.5);
    }
  }
}

/** Full-screen map with pan and zoom. */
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
          const [x, z] = this.world(e.offsetX, e.offsetY);
          this.select({ kind: 'spot', name: 'Marked spot', x, z, icon: 'pin' });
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
    this.min = Math.min(this.w, this.h) / (this.art.half * 2.05);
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
  draw(o = this.last || {}) {
    this.last = o;
    this.size();
    const g = this.g,
      d = this.d,
      s = this.s;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#145276'; // the deep sea of the relief picture
    g.fillRect(0, 0, this.w, this.h);
    g.setTransform(d * s, 0, 0, d * s, (this.w / 2) * d, (this.h / 2) * d);
    g.translate(-this.x, -this.z);
    const rx = this.w / 2 / s,
      rz = this.h / 2 / s;
    this.art.base(g, s, [this.x - rx, this.z - rz, this.x + rx, this.z + rz], { wide: clamp(s * 6, 0.55, 1.5) });
    if (o.route) this.art.route(g, o.route, s, 5);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.textAlign = 'center';
    g.lineJoin = 'round';
    for (const t of o.names || []) {
      const [x, y] = this.screen(t);
      g.font = `${t.big ? 23 : 17}px Shrikhand, Georgia, serif`;
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(34,20,23,.85)';
      g.strokeText(t.name, x, y);
      g.fillStyle = '#fbf6ea';
      g.fillText(t.name, x, y);
    }
    for (const m of this.marks) {
      const [x, y] = this.screen(m);
      if (x < -20 || y < -20 || x > this.w + 20 || y > this.h + 20) continue;
      const on = m === this.sel,
        r = on ? 19 : m.small ? 8.5 : 14;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = on ? '#f5b82e' : m.bg || '#fbf6ea';
      g.strokeStyle = '#221417';
      g.lineWidth = 2.2;
      g.fill();
      g.stroke();
      drawIcon(g, m.icon, x, y, r * 1.45);
      if (m.done) {
        g.beginPath();
        g.arc(x + r * 0.75, y - r * 0.75, 5.5, 0, 7);
        g.fillStyle = '#44701f';
        g.fill();
        g.stroke();
      }
    }
    if (this.sel && this.sel.kind === 'spot') {
      const [x, y] = this.screen(this.sel);
      drawIcon(g, 'pin', x, y - 16, 36);
    }
    if (o.me) {
      const [x, y] = this.screen(o.me);
      this.art.arrow(g, x, y, Math.PI - o.me.yaw, 14, '#f5b82e');
    }
  }
}
