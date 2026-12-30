// The border itself: one very long noodle, lying across fields and hills the way it landed. On roads it is painted on instead,
// and where the long table stands it runs down the middle of the table.
import * as THREE from 'three';
import { enhance } from './shared.js';
import { clamp, lerp, smooth } from '../core/math.js';

const STEP = 1.25,
  SEG = 8,
  THICK = 0.3,
  /** Samples in one piece of mesh. */
  PIECE = 340,
  FAR = 1900;

/** Sideways wiggle in meters, `s` meters along the line. */
const wiggle = (s) => Math.sin(s * 0.62) * 0.5 + Math.sin(s * 0.171 + 1.3) * 1.15;

export class Noodle {
  constructor(engine, border, _solids) {
    this.e = engine;
    this.pieces = [];
    const G = engine.ground,
      table = engine.entry.places.festival?.table;
    this.table = table;
    this.mat = enhance(new THREE.MeshStandardMaterial({ color: '#f0cb62', roughness: 0.42, metalness: 0 }), {
      key: 'noodle',
      // from far away it is drawn a little thicker, so that the line stays in sight
      vTransform: `{ vec3 w_ = (modelMatrix * vec4(position, 1.0)).xyz; float d_ = distance(w_, uCam); transformed += normal * clamp(d_ * 0.0011 - 0.12, 0.0, 0.9); transformed.y += clamp(d_ * 0.0008 - 0.12, 0.0, 0.8); }`,
      vPars: 'uniform vec3 uCam;',
    });
    this.paint = enhance(
      new THREE.MeshLambertMaterial({
        color: '#ffffff',
        vertexColors: true,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
      }),
      { key: 'noodlepaint' },
    );
    const lines = [{ pts: border.line, closed: false }];
    for (const q of border.islands) {
      const pts = [];
      for (let i = 0; i <= 96; i++)
        pts.push([q.x + Math.cos((i / 96) * 6.28318) * q.r, q.z + Math.sin((i / 96) * 6.28318) * q.r]);
      lines.push({ pts, closed: true });
    }
    for (const l of lines) this._lay(l, G, table);
  }
  /** Follows one line and cuts it into runs of tube and runs of paint. */
  _lay({ pts, closed }, G, T) {
    const total = pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
    let run = null,
      kind = 0,
      s = 0,
      next = 0;
    const flush = () => {
      if (run && run.length > 2) kind === 1 ? this._tube(run) : kind === 2 && this._stripe(run);
      run = null;
    };
    const R = G.roads,
      q = {};
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i],
        [bx, bz] = pts[i + 1],
        l = Math.hypot(bx - ax, bz - az);
      if (l < 1e-6) continue;
      const tx = (bx - ax) / l,
        tz = (bz - az) / l;
      while (next < s + l) {
        const f = (next - s) / l;
        let x = lerp(ax, bx, f),
          z = lerp(az, bz, f);
        // on the table: 1, on the ground: 0
        const on = T && Math.abs(x - T.x) < 8 ? smooth(T.z0 - 3, T.z0, z) * smooth(T.z1 + 3, T.z1, z) : 0;
        const w = wiggle(next) * (closed ? 0.8 : 1) * lerp(1, 0.17, on);
        x -= tz * w;
        z += tx * w;
        next += STEP * lerp(1, 0.6, on);
        if (Math.abs(x) > 4600 || Math.abs(z) > 4600) {
          flush();
          continue;
        }
        const g = G.terrain(x, z),
          wet = G.waterAt(x, z) > g - 0.05 || g < 0.4;
        let k = wet ? 0 : 1,
          y = g;
        if (!wet) {
          R.query(x, z, null, q);
          const e = q.e;
          if (e && q.d < e.half + 0.5) {
            y = G.height(x, z, null);
            // under a bridge the noodle stays on the ground
            if (e.br[q.i] && y - g > 2.5) y = g;
            else k = 2;
          }
        }
        if (k !== kind) {
          // carry on from the last point, so that paint and noodle meet
          const last = run?.at(-1);
          flush();
          if (last && kind && k) run = [[...last]];
          kind = k;
        }
        if (k) {
          (run || (run = [])).push([x, y + (on ? T.h * on : 0), z, on]);
          if (run.length > PIECE) {
            const last = run.at(-1),
              prev = run.at(-2);
            flush();
            run = [prev, last];
          }
        }
      }
      s += l;
    }
    void total;
    flush();
  }
  _add(geo, mat, run) {
    const m = new THREE.Mesh(geo, mat);
    geo.computeBoundingSphere();
    m.matrixAutoUpdate = false;
    m.receiveShadow = true;
    this.e.scene.add(m);
    const a = run[0],
      b = run.at(-1);
    this.pieces.push({ m, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, r: geo.boundingSphere.radius });
    return m;
  }
  _tube(P) {
    const n = P.length,
      pos = new Float32Array(n * SEG * 3),
      nor = new Float32Array(n * SEG * 3),
      idx = [];
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
        sx = -(b[2] - a[2]) / l,
        sz = (b[0] - a[0]) / l,
        end = i === 0 || i === n - 1 ? 0.5 : 1,
        r = lerp(THICK, 0.1, P[i][3]) * end;
      for (let k = 0; k < SEG; k++) {
        const c = (k / SEG) * Math.PI * 2,
          u = Math.cos(c),
          v = Math.sin(c),
          o = (i * SEG + k) * 3;
        // a little flat, the way pasta settles
        pos[o] = P[i][0] + sx * u * r * 1.12;
        pos[o + 1] = P[i][1] + r * 0.62 + v * r * 0.92;
        pos[o + 2] = P[i][2] + sz * u * r * 1.12;
        nor[o] = sx * u;
        nor[o + 1] = v;
        nor[o + 2] = sz * u;
        if (i < n - 1) {
          const p = i * SEG + k,
            q = i * SEG + ((k + 1) % SEG);
          idx.push(p, p + SEG, q, q, p + SEG, q + SEG);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(idx);
    this._add(g, this.mat, P).castShadow = false;
  }
  /** Painted on the road: a darker edge, the noodle, and a light along its middle. */
  _stripe(P) {
    const n = P.length,
      pos = [],
      col = [],
      idx = [];
    const rows = [
      [-0.46, 0.62, 0.42, 0.1],
      [-0.36, 0.86, 0.62, 0.17],
      [-0.1, 0.98, 0.83, 0.4],
      [0.12, 0.98, 0.83, 0.4],
      [0.36, 0.86, 0.62, 0.17],
      [0.46, 0.62, 0.42, 0.1],
    ];
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
        sx = -(b[2] - a[2]) / l,
        sz = (b[0] - a[0]) / l;
      for (const [o, r, g, bl] of rows) {
        pos.push(P[i][0] + sx * o, P[i][1] + 0.03, P[i][2] + sz * o);
        col.push(r * r, g * g, bl * bl);
      }
      if (i)
        for (let k = 0; k < rows.length - 1; k++) {
          const p = (i - 1) * rows.length + k,
            q = p + rows.length;
          idx.push(p, p + 1, q, q, p + 1, q + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // whichever way the ribbon runs, it faces the sky
    const N = g.attributes.normal;
    if (N.getY(0) < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      g.setIndex(idx);
      g.computeVertexNormals();
    }
    this._add(g, this.paint, P).renderOrder = 3;
  }
  update(eye) {
    if (this.ex !== undefined && Math.hypot(this.ex - eye.x, this.ez - eye.z) < 12) return;
    this.ex = eye.x;
    this.ez = eye.z;
    for (const p of this.pieces) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z) - p.r;
      p.m.visible = d < (p.m.material === this.paint ? 700 : clamp(FAR, 600, 4000));
    }
  }
}
