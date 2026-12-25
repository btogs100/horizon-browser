// Bolt-on scenery for specific cars, plus the sand buggy, which is a tub and a tube frame rather than a lofted shell.
import { Mesh, box, cyl, lathe, sphere, tube, extrude, roundPoly, spline, xf, lerp, rgb } from './kit.mjs';
import { C, LAMP, buildWheel } from './car.mjs';

export function torta(len = 1, seg = 26) {
  // a split roll, properly filled
  const m = new Mesh();
  const loaf = (y0, h, up, col, rough) => {
    const o = new Mesh(),
      rows = [];
    const N = 14;
    for (let i = 0; i <= N; i++) {
      const a = ((i / N) * Math.PI) / 2,
        r = Math.cos(a),
        y = Math.sin(a);
      const row = [];
      for (let j = 0; j < seg; j++) {
        const t = (j / seg) * Math.PI * 2;
        const c = Math.cos(t),
          s = Math.sin(t);
        const ex = Math.sign(c) * Math.abs(c) ** 0.82,
          ez = Math.sign(s) * Math.abs(s) ** 0.82;
        let yy = y0 + (up ? 1 : -1) * y * h;
        if (up) {
          const g = Math.abs((((ex * r * 0.5 + 0.5) * 3) % 1) - 0.5);
          yy -= 0.018 * Math.max(0, 1 - g * 9) * r;
        }
        row.push(o.vert([ex * r * 0.24, yy, ez * r * 0.5], [0, 1, 0]));
      }
      rows.push(row);
    }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < seg; j++) {
        const k = (j + 1) % seg;
        up
          ? o.quad(rows[i][j], rows[i + 1][j], rows[i + 1][k], rows[i][k])
          : o.quad(rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]);
      }
    o.smooth(70);
    m.add(o.paint(col, rough, 0));
  };
  loaf(0.0, 0.085, false, '#c98a43', 0.75);
  loaf(0.11, 0.13, true, '#d6964a', 0.6);
  const layer = (y, t, k, col, wav, rough = 0.6) => {
    const o = new Mesh(),
      N = 40,
      rows = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a),
        ex = Math.sign(c) * Math.abs(c) ** 0.8,
        ez = Math.sign(s) * Math.abs(s) ** 0.8,
        w = Math.sin(j * 2.4) * wav;
      rows.push(
        [
          [ex * 0.12, y + t, ez * 0.3],
          [ex * (0.24 + k), y + t + w, ez * (0.5 + k)],
          [ex * (0.24 + k), y + w, ez * (0.5 + k)],
          [ex * 0.12, y, ez * 0.3],
        ].map((p) => o.vert(p, [0, 1, 0])),
      );
    }
    for (let j = 0; j < N; j++)
      for (let k2 = 0; k2 < 3; k2++) {
        const q = (j + 1) % N;
        o.quad(rows[j][k2], rows[j][k2 + 1], rows[q][k2 + 1], rows[q][k2]);
        o.i.push(rows[j][k2], rows[q][k2 + 1], rows[j][k2 + 1], rows[j][k2], rows[q][k2], rows[q][k2 + 1]);
      }
    o.smooth(50);
    m.add(o.paint(col, rough, 0));
  };
  layer(0.004, 0.022, 0.012, '#7a4a25', 0.004);
  layer(0.03, 0.012, 0.03, '#f2c14e', 0.012, 0.45);
  layer(0.046, 0.022, 0.004, '#c8332b', 0.003, 0.3);
  layer(0.07, 0.014, 0.008, '#a9c46c', 0.004);
  layer(0.086, 0.01, 0.042, '#5f9e3a', 0.02);
  const o = new Mesh();
  return o.add(m, xf({ s: len }));
}

export function addExtras(d, b) {
  const { paint, trim, lamps, glass, shell: S } = b;
  const T1 = (m, c, r = 0.6, me = 0) => trim.add(m.paint(c, r, me));
  const lamp = (m, type, col) => {
    const c = rgb(col);
    for (let k = 0; k < m.count; k++) {
      m.c.splice(k * 3, 3, ...c);
      m.u[k * 2] = (LAMP[type] + 0.5) / 8;
      m.u[k * 2 + 1] = 0;
    }
    lamps.add(m);
  };
  const both = (m) => new Mesh().add(m).add(m.mirrorX());
  if (d.guards)
    for (const [zc, r, g] of [
      [S.axF, d.rF || d.r, d.guards.f || d.guards],
      [S.axR, d.r, d.guards.r || d.guards],
    ]) {
      // mudguards that follow a wheel standing in the open
      const o = new Mesh(),
        rows = [],
        w = g.w ?? d.tw * 1.2,
        x = d.track / 2 + (g.x ?? 0.02),
        R = r + (g.gap ?? 0.09);
      for (let i = 0; i <= 14; i++) {
        const a = lerp(g.a0 ?? 0.45, g.a1 ?? 2.5, i / 14),
          at = (q, k) => [q, r + Math.sin(a) * k, zc + Math.cos(a) * k];
        rows.push(
          [
            at(x - w / 2, R),
            at(x + w / 2, R),
            at(x + w / 2 + 0.012, R - 0.045),
            at(x + w / 2 - 0.01, R - 0.045),
            at(x + w / 2 - 0.022, R - 0.016),
            at(x - w / 2, R - 0.016),
          ].map((p) => o.vert(p, [0, 1, 0])),
        );
      }
      for (let i = 0; i < 14; i++)
        for (let k = 0; k < 6; k++) o.quad(rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % 6], rows[i][(k + 1) % 6]);
      for (const [q, s] of [
        [rows[0], 1],
        [rows[14], -1],
      ])
        for (let k = 1; k < 5; k++) s > 0 ? o.tri(q[0], q[k], q[k + 1]) : o.tri(q[0], q[k + 1], q[k]);
      o.smooth(35);
      g.paint ? paint.add(both(o)) : T1(both(o), g.col || '#1b1c1f', 0.7);
    }
  if (d.open && !d.open.none) {
    // wheels on arms: two wishbones, a damper and an upright on each corner
    const o = d.open === 1 ? {} : d.open,
      col = o.col || '#2a2c30';
    for (const [zc, r] of [
      [S.axF, d.rF || d.r],
      [S.axR, d.r],
    ]) {
      const hub = d.track / 2 - d.tw * 0.5 - 0.02,
        s = zc > 0 ? 1 : -1,
        on = (z, y0) => {
          const y = Math.max(y0, S.sill(z) + 0.035),
            p = S.side(z, y).p;
          return [Math.min(p[0], hub - 0.06) - 0.02, y, p[2]];
        };
      const hi = r + (o.up ?? 0.09),
        lo = Math.max(r - (o.low ?? 0.1), 0.1),
        w = o.w ?? 0.24;
      for (const k of [-1, 1]) {
        T1(both(tube([on(zc + k * w, hi), [hub, r + 0.08, zc]], o.r ?? 0.013, 6)), col, 0.45, 0.5);
        T1(both(tube([on(zc + k * w * 1.15, lo), [hub, r - 0.09, zc]], o.r ?? 0.013, 6)), col, 0.45, 0.5);
      }
      T1(both(tube([on(zc, r), [hub + 0.04, r, zc]], 0.02, 8)), '#8f9499', 0.4, 0.9);
      T1(both(new Mesh().add(box(0.05, 0.24, 0.08, 0.02), xf({ t: [hub, r, zc] }))), '#6c7075', 0.45, 0.8);
      if (o.spring) {
        const a = on(zc - s * 0.1, hi + (o.rise ?? 0.2)),
          b = [hub - 0.05, r - 0.04, zc - s * 0.04];
        T1(both(tube([a, b], 0.02, 8)), '#c9ccd0', 0.3, 0.9);
        T1(both(tube([a.map((v, i) => lerp(v, b[i], 0.12)), a.map((v, i) => lerp(v, b[i], 0.66))], 0.036, 10)), o.spring, 0.4);
      }
    }
  }
  for (const q of d.popups || []) {
    // headlamps that stand up out of the hood: a lid in body color with the lamps in its face
    const y = S.top(q.x, q.z - q.d * 0.5).p[1],
      n = q.n || 1;
    paint.add(both(new Mesh().add(box(q.w, q.h, q.d, 0.014), xf({ t: [q.x, y + q.h / 2 - 0.02, q.z - q.d / 2] }))));
    T1(both(new Mesh().add(box(q.w * 0.9, q.h * 0.72, 0.012, 0), xf({ t: [q.x, y + q.h * 0.46, q.z + 0.003] }))), '#0c0d10', 0.3);
    for (let i = 0; i < n; i++) {
      const w = (q.w * 0.84) / n,
        x = q.x + (i - (n - 1) / 2) * w;
      lamp(
        both(
          new Mesh().add(
            q.round ? cyl(q.h * 0.3, 0.014, 20, q.h * 0.3, 'z') : box(w * 0.92, q.h * 0.56, 0.014, 0),
            xf({ t: [x, y + q.h * 0.46, q.z + 0.01] }),
          ),
        ),
        'head',
        '#fff6e6',
      );
    }
  }
  if (d.extra === 'torta')
    (trim.add(torta(1.7), xf({ t: [0, 2.12, -0.85] })),
      T1(new Mesh().add(box(0.5, 0.1, 1.5, 0.03), xf({ t: [0, 1.98, -0.85] })), '#efe7d2'));
  if (d.awning) {
    const a = d.awning,
      n = 9;
    for (let i = 0; i < n; i++) {
      const z0 = lerp(a.z0, a.z1, i / n),
        z1 = lerp(a.z0, a.z1, (i + 1) / n),
        o = new Mesh(),
        rows = [];
      for (const [x, y] of [
        [0.8, a.y],
        [0.98, a.y + 0.01],
        [1.16, a.y - 0.05],
        [1.3, a.y - 0.14],
        [1.315, a.y - 0.24],
      ])
        rows.push([o.vert([x, y, z0], [0, 1, 0]), o.vert([x, y, z1], [0, 1, 0])]);
      for (let k = 0; k < 4; k++) {
        o.quad(rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]);
        o.i.push(rows[k][0], rows[k + 1][1], rows[k][1], rows[k][0], rows[k + 1][0], rows[k + 1][1]);
      }
      T1(o, i % 2 ? '#f3ead7' : '#c23a2b', 0.9);
    }
    T1(new Mesh().add(box(0.3, 0.03, 1.4, 0.01), xf({ t: [0.98, 1.14, (a.z0 + a.z1) / 2] })), '#8a5a33');
  }
  if (d.extra === 'spare' || d.extra === 'bedspare') {
    const w = buildWheel(d.wheelSpec, 1);
    if (d.extra === 'spare') {
      const M = xf({ t: [-0.1, 1.02, d.zR - 0.17], r: [0, Math.PI / 2, 0], s: d.r * 0.96 });
      trim.add(w, M);
      T1(new Mesh().add(cyl(0.05, 0.2, 10, 0.05, 'z'), xf({ t: [-0.1, 1.02, d.zR - 0.05] })), C.dark);
    } else for (const z of [-1.35, -1.95]) trim.add(w, xf({ t: [0, 1.24, z], r: [0, 0, Math.PI / 2], s: d.r * 0.95 }));
  }
  if (d.bed) {
    const h = d.bed,
      y1 = S.deck((h.z0 + h.z1) / 2),
      y0 = y1 - h.depth,
      w = h.w,
      o = new Mesh();
    const q = (p, n) => {
      const v = p.map((k) => o.vert(k, n));
      o.quad(...v);
      o.quad(v[0], v[3], v[2], v[1]);
    };
    q(
      [
        [w, y0, h.z0],
        [-w, y0, h.z0],
        [-w, y0, h.z1],
        [w, y0, h.z1],
      ],
      [0, 1, 0],
    );
    q(
      [
        [w, y0, h.z0],
        [w, y0, h.z1],
        [w, y1, h.z1],
        [w, y1, h.z0],
      ],
      [-1, 0, 0],
    );
    q(
      [
        [-w, y0, h.z1],
        [-w, y0, h.z0],
        [-w, y1, h.z0],
        [-w, y1, h.z1],
      ],
      [1, 0, 0],
    );
    q(
      [
        [w, y0, h.z1],
        [-w, y0, h.z1],
        [-w, y1, h.z1],
        [w, y1, h.z1],
      ],
      [0, 0, -1],
    );
    q(
      [
        [-w, y0, h.z0],
        [w, y0, h.z0],
        [w, y1, h.z0],
        [-w, y1, h.z0],
      ],
      [0, 0, 1],
    );
    T1(o, '#1d1e21', 0.85);
    for (let i = 0; i < 7; i++)
      T1(
        new Mesh().add(
          box(0.05, 0.02, h.z1 - h.z0 - 0.06, 0),
          xf({ t: [lerp(-w + 0.12, w - 0.12, i / 6), y0 + 0.012, (h.z0 + h.z1) / 2] }),
        ),
        '#2b2d31',
        0.7,
      );
  }
  if (d.extra === 'cactus') {
    // a potted passenger and a basket of bread
    const at = [-0.16, 0.6, -0.62],
      up = (m) =>
        new Mesh().add(m, { pt: (p) => [p[1] + at[0], p[0] + at[1], p[2] + at[2]], dir: (n) => [n[1], n[0], n[2]], flip: true });
    const turn = (pr, c, r = 0.8, seg = 16) => T1(up(lathe(pr, seg, 40)), c, r);
    turn(
      [
        [0, 1e-3],
        [0, 0.13],
        [0.24, 0.18],
        [0.25, 0.2],
        [0.3, 0.2],
        [0.3, 0.17],
        [0.26, 0.165],
        [0.26, 1e-3],
      ],
      '#b8562f',
    );
    turn(
      [
        [0.262, 0.16],
        [0.264, 1e-3],
      ],
      '#4a3323',
      0.95,
    );
    const green = '#4f8a4b',
      ribs = (path, r) => {
        const m = tube(
          spline(path, 14),
          Array.from({ length: 15 }, (_, i) => r * (i < 1 ? 0.8 : i > 13 ? 0.35 : i > 12 ? 0.75 : 1)),
          12,
        );
        for (let k = 0; k < m.count; k++) m.p[k * 3 + 1] += 0;
        return m;
      };
    T1(
      ribs(
        [
          [at[0], at[1] + 0.25, at[2]],
          [at[0], at[1] + 0.6, at[2]],
          [at[0], at[1] + 1.02, at[2]],
        ],
        0.105,
      ),
      green,
      0.7,
    );
    T1(
      ribs(
        [
          [at[0] + 0.05, at[1] + 0.52, at[2]],
          [at[0] + 0.24, at[1] + 0.54, at[2]],
          [at[0] + 0.27, at[1] + 0.82, at[2]],
        ],
        0.058,
      ),
      green,
      0.7,
    );
    T1(
      ribs(
        [
          [at[0] - 0.05, at[1] + 0.64, at[2]],
          [at[0] - 0.21, at[1] + 0.66, at[2]],
          [at[0] - 0.235, at[1] + 0.9, at[2]],
        ],
        0.052,
      ),
      green,
      0.7,
    );
    T1(new Mesh().add(sphere(0.05, 8, 6), xf({ t: [at[0], at[1] + 1.03, at[2]] })), '#e0457b', 0.7);
    T1(new Mesh().add(box(0.52, 0.2, 0.42, 0.03), xf({ t: [0.24, 0.7, -1.2] })), '#a9794a', 0.95);
    for (let i = 0; i < 7; i++)
      T1(
        new Mesh().add(
          sphere(0.085, 9, 6),
          xf({
            t: i < 6 ? [0.07 + (i % 3) * 0.17, 0.82, -1.3 + Math.floor(i / 3) * 0.17] : [0.16, 0.91, -1.21],
            s: [1, 0.72, 1.35],
          }),
        ),
        '#d6964a',
        0.6,
      );
  }
  if (d.extra === 'aguijon') {
    // a scorpion needs a tail: jointed, curled forward, with a light at the tip
    const P = spline(
      [
        [0, 0.9, -1.24],
        [0, 1.24, -1.6],
        [0, 1.72, -1.74],
        [0, 2.14, -1.6],
        [0, 2.3, -1.3],
        [0, 2.22, -1.08],
      ],
      13,
    );
    P.forEach((p, i) => {
      if (i === 13) return;
      const q = P[i + 1],
        a = Math.atan2(q[1] - p[1], q[2] - p[2]),
        r = lerp(0.075, 0.042, i / 13),
        l = Math.hypot(q[1] - p[1], q[2] - p[2]);
      const m = new Mesh().add(
        sphere(1, 10, 7),
        xf({ t: [0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], r: [-a, 0, 0], s: [r, r, l * 0.68] }),
      );
      i % 2 ? T1(m, '#17181b', 0.45) : paint.add(m);
    });
    const e = P[13];
    T1(
      new Mesh().add(cyl(0.022, 0.17, 8, 0.002, 'z'), xf({ t: [0, e[1] - 0.075, e[2] + 0.08], r: [0.8, 0, 0] })),
      '#e6e8ea',
      0.15,
      1,
    );
    lamp(new Mesh().add(sphere(0.046, 12, 8), xf({ t: [0, e[1], e[2]], s: [1, 1, 1.25] })), 'drl', '#ff5a1f');
  }
  if (d.extra === 'hotrod') {
    const B = (s, t, c, r = 0.4, m = 0.2, b = 0.01, rot = [0, 0, 0]) =>
      T1(new Mesh().add(box(...s, b), xf({ t, r: rot })), c, r, m);
    const zF = S.axF,
      rF = d.rF;
    for (const s of [1, -1]) B([0.055, 0.09, 1.2], [s * 0.27, 0.38, 1.12], '#17181b', 0.45, 0.3);
    // grille shell with its bars
    const shell = roundPoly(
      [
        [0.24, 0.46],
        [0.285, 0.98],
        [0.2, 1.13],
        [-0.2, 1.13],
        [-0.285, 0.98],
        [-0.24, 0.46],
      ],
      [0.05, 0.1, 0.12, 0.12, 0.1, 0.05],
      5,
    );
    const hole = roundPoly(
      [
        [0.19, 0.53],
        [0.225, 0.95],
        [0.16, 1.06],
        [-0.16, 1.06],
        [-0.225, 0.95],
        [-0.19, 0.53],
      ],
      [0.04, 0.09, 0.1, 0.1, 0.09, 0.04],
      5,
    );
    paint.add(extrude(shell, 1.6, 1.76, [hole]));
    T1(extrude(hole, 1.62, 1.7), '#0b0b0d', 0.8);
    for (let i = 0; i < 9; i++) {
      const x = -0.17 + i * 0.0425;
      B([0.011, 0.5 - Math.abs(x) * 0.35, 0.02], [x, 0.785 - Math.abs(x) * 0.12, 1.74], '#e6e8ea', 0.12, 1, 0.003);
    }
    T1(new Mesh().add(cyl(0.035, 0.05, 12), xf({ t: [0, 1.15, 1.68] })), '#e6e8ea', 0.12, 1);
    // the engine, out in the open like everything else
    B([0.34, 0.34, 0.6], [0, 0.6, 1.07], '#8c2f22', 0.5, 0.2, 0.03);
    for (const s of [1, -1]) {
      B([0.18, 0.16, 0.6], [s * 0.2, 0.79, 1.07], '#8f9499', 0.4, 0.8, 0.02, [0, 0, s * -0.75]);
      B([0.13, 0.07, 0.56], [s * 0.275, 0.87, 1.07], '#e6e8ea', 0.12, 1, 0.025, [0, 0, s * -0.75]);
      for (let i = 0; i < 4; i++)
        T1(
          tube(
            spline(
              [
                [s * 0.29, 0.73, 1.29 - i * 0.145],
                [s * 0.42, 0.7, 1.28 - i * 0.145],
                [s * 0.5, 0.56, 1.16 - i * 0.12],
                [s * 0.53, 0.42, 0.9 - i * 0.05],
              ],
              10,
            ),
            0.022,
            8,
          ),
          '#d8dade',
          0.15,
          1,
        );
      T1(
        tube(
          spline(
            [
              [s * 0.53, 0.41, 0.95],
              [s * 0.57, 0.36, 0.66],
              [s * 0.7, 0.3, 0.3],
              [s * 0.74, 0.28, -0.55],
            ],
            14,
          ),
          0.045,
          10,
        ),
        '#d8dade',
        0.15,
        1,
      );
      T1(new Mesh().add(cyl(0.036, 0.01, 12, 0.036, 'z'), xf({ t: [s * 0.74, 0.28, -0.555] })), '#0b0b0d', 0.9);
    }
    B([0.22, 0.12, 0.5], [0, 0.88, 1.05], '#a7abb0', 0.35, 0.9, 0.02);
    B([0.3, 0.19, 0.44], [0, 1.03, 1.05], '#d8dade', 0.2, 1, 0.07);
    for (let i = 0; i < 8; i++) B([0.31, 0.2, 0.012], [0, 1.03, 0.88 + i * 0.049], '#8f9499', 0.25, 1, 0.07);
    B([0.1, 0.44, 0.035], [0, 0.86, 1.4], '#141416', 0.85, 0, 0.012);
    for (const y of [0.7, 1.03])
      T1(new Mesh().add(cyl(0.075, 0.05, 16, 0.075, 'z'), xf({ t: [0, y, 1.41] })), '#d8dade', 0.15, 1);
    B([0.3, 0.1, 0.36], [0, 1.17, 1.04], '#d8dade', 0.15, 1, 0.045);
    for (const x of [-0.09, 0, 0.09])
      T1(new Mesh().add(cyl(0.038, 0.014, 14, 0.038, 'z'), xf({ t: [x, 1.175, 1.222] })), '#c1121f', 0.35, 0.3);
    // beam axles, front and rear
    T1(
      tube(
        spline(
          [
            [-0.66, rF, zF],
            [-0.5, rF - 0.07, zF],
            [0, rF - 0.08, zF],
            [0.5, rF - 0.07, zF],
            [0.66, rF, zF],
          ],
          18,
        ),
        0.028,
        8,
      ),
      '#d8dade',
      0.15,
      1,
    );
    T1(
      tube(
        spline(
          [
            [-0.42, rF - 0.03, zF + 0.01],
            [0, rF + 0.1, zF + 0.01],
            [0.42, rF - 0.03, zF + 0.01],
          ],
          12,
        ),
        0.02,
        6,
      ),
      '#2a2c30',
      0.5,
      0.4,
    );
    T1(
      both(
        tube(
          [
            [0.52, rF - 0.05, zF - 0.02],
            [0.36, 0.36, 0.56],
          ],
          0.014,
          6,
        ),
      ),
      '#d8dade',
      0.15,
      1,
    );
    T1(
      tube(
        [
          [-0.64, d.r, S.axR],
          [0.64, d.r, S.axR],
        ],
        0.045,
        10,
      ),
      '#2a2c30',
      0.5,
      0.4,
    );
    T1(new Mesh().add(sphere(0.14, 14, 9), xf({ t: [0, d.r, S.axR] })), '#8f9499', 0.35, 0.9);
    T1(
      both(
        tube(
          [
            [0.46, d.r - 0.06, S.axR],
            [0.34, 0.36, -0.5],
          ],
          0.018,
          6,
        ),
      ),
      '#2a2c30',
      0.5,
      0.4,
    );
  }
  if (d.spares)
    for (const q of d.spares)
      trim.add(buildWheel(d.wheelSpec, 1), xf({ t: q.t, r: q.r || [0, Math.PI / 2, 0], s: q.s || d.r * 0.95 }));
  if (d.extra === 'crates') {
    const zc = -1.2;
    T1(new Mesh().add(box(2.1, 0.09, 4.0, 0.01), xf({ t: [0, 1.14, zc] })), '#7a5532', 0.9);
    for (const s of [1, -1])
      for (let k = 0; k < 3; k++)
        T1(
          new Mesh().add(box(0.04, 0.15, 4.0, 0), xf({ t: [s * 1.03, 1.34 + k * 0.24, zc] })),
          k === 1 ? '#c23a2b' : '#9a6b3d',
          0.85,
        );
    for (const z of [-3.18, 0.78])
      for (let k = 0; k < 3; k++)
        T1(new Mesh().add(box(2.06, 0.15, 0.04, 0), xf({ t: [0, 1.34 + k * 0.24, z] })), '#9a6b3d', 0.85);
    const cols = ['#e07a28', '#7da63f', '#d43f2f', '#f1c04a'];
    let q = 0;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 0.66,
          z = zc - 1.55 + i * 0.77;
        T1(new Mesh().add(box(0.6, 0.4, 0.7, 0.01), xf({ t: [x, 1.4, z] })), '#b98a55', 0.9);
        for (let k = 0; k < 6; k++)
          T1(
            new Mesh().add(
              sphere(0.12, 6, 4),
              xf({ t: [x - 0.18 + (k % 3) * 0.18, 1.62 + (k % 2) * 0.03, z - 0.14 + Math.floor(k / 3) * 0.28] }),
            ),
            cols[q % 4],
            0.6,
          );
        q++;
      }
  }
  if (d.lightBar)
    for (const l of d.lightBar)
      for (let i = 0; i < l.n; i++) {
        const x = lerp(-l.x, l.x, i / (l.n - 1));
        T1(new Mesh().add(cyl(0.062, 0.06, 12, 0.07, 'z'), xf({ t: [x, l.y + 0.03, l.z] })), C.black, 0.4);
        lamp(new Mesh().add(cyl(0.056, 0.012, 12, 0.05, 'z'), xf({ t: [x, l.y + 0.03, l.z + 0.034] })), 'head', '#fff3dc');
        if (b.house && (i === 1 || i === l.n - 2)) {
          // two feet hold the bar up
          const y = b.house.top(x, l.z).p[1] - 0.01;
          if (l.y - y > 0.03)
            T1(new Mesh().add(box(0.03, l.y - y, 0.05, 0.004), xf({ t: [x, (y + l.y) / 2, l.z] })), C.black, 0.4);
        }
      }
  if (d.screen) {
    const s = d.screen,
      y0 = S.deck(s.z) - 0.02,
      P = [];
    for (let i = 0; i <= 12; i++) {
      const a = i / 12,
        x = lerp(-s.w, s.w, a);
      P.push([x, 1 - Math.abs(a * 2 - 1) ** 5]);
    }
    const at = (x, t) => [x * (1 - t * 0.08), y0 + s.h * t, s.z + 0.12 - (x / s.w) ** 2 * 0.16 - s.rake * s.h * t];
    const g = new Mesh(),
      rows = P.map(([x, e]) => [0, 0.5, 1].map((t) => g.vert(at(x, t * Math.max(0.05, e)), [0, 0.5, 0.86])));
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < 2; k++) g.quad(rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]);
    g.smooth(60);
    glass.add(g);
    T1(
      tube(
        P.map(([x, e]) => at(x, Math.max(0.0, e))),
        0.013,
        7,
      ),
      s.col || C.chrome,
      s.col ? 0.5 : 0.1,
      s.col ? 0 : 1,
    );
    T1(
      tube(
        P.map(([x]) => at(x, 0)),
        0.014,
        6,
      ),
      s.col || C.chrome,
      s.col ? 0.5 : 0.1,
      s.col ? 0 : 1,
    );
  }
  if (d.mudflaps)
    for (const s of [1, -1])
      for (const z of [S.axF - S.Ra - 0.05, S.axR - S.Ra - 0.05])
        T1(new Mesh().add(box(0.24, 0.24, 0.012, 0), xf({ t: [s * (d.track / 2), 0.25, z], r: [0.12, 0, 0] })), '#c4262b', 0.8);
}

export function buildBuggy(d) {
  const paint = new Mesh(),
    glass = new Mesh(),
    trim = new Mesh(),
    lamps = new Mesh();
  const T1 = (m, c, r = 0.6, me = 0) => trim.add(m.paint(c, r, me));
  const both = (m) => {
    const o = new Mesh();
    o.add(m);
    o.add(m.mirrorX());
    return o;
  };
  const pipe = (p, r = 0.026, c = null, n = 16) => {
    const m = tube(spline(p, n), r, 8);
    c ? T1(m, c, 0.35, 0.6) : paint.add(m);
  };
  const Z = [-0.62, -0.5, -0.2, 0.3, 0.7, 1.05, 1.35, 1.52],
    w = [0.5, 0.56, 0.6, 0.6, 0.55, 0.46, 0.34, 0.24],
    top = [0.62, 0.66, 0.6, 0.6, 0.68, 0.72, 0.66, 0.54],
    bot = [0.3, 0.26, 0.25, 0.25, 0.27, 0.32, 0.38, 0.44];
  const rows = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * (Z.length - 1),
      k = Math.min(Z.length - 2, Math.floor(t)),
      f = t - k;
    const s = f * f * (3 - 2 * f),
      z = lerp(Z[k], Z[k + 1], f),
      W = lerp(w[k], w[k + 1], s),
      H = lerp(top[k], top[k + 1], s),
      B = lerp(bot[k], bot[k + 1], s);
    const open = z > -0.52 && z < 0.72;
    const pts = open
      ? [
          [W * 0.7, B],
          [W * 0.95, B + 0.06],
          [W, (B + H) / 2],
          [W * 0.97, H - 0.02],
          [W * 0.9, H],
        ]
      : [
          [W * 0.7, B],
          [W * 0.95, B + 0.07],
          [W, (B + H) / 2],
          [W * 0.8, H - 0.03],
          [0, H + 0.04],
        ];
    rows.push({ z, p: spline(pts, 14) });
  }
  const hf = new Mesh();
  const R = rows.map((r) => r.p.map((q) => hf.vert([q[0], q[1], r.z], [1, 0, 0])));
  for (let i = 0; i < 40; i++) {
    if (rows[i].z > -0.52 !== rows[i + 1].z > -0.52 || rows[i].z < 0.72 !== rows[i + 1].z < 0.72) continue;
    for (let j = 0; j < 14; j++) {
      hf.quad(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]);
    }
  }
  hf.smooth(50);
  paint.add(both(hf));
  const inner = new Mesh();
  for (let i = 0; i < hf.i.length; i += 3) inner.i.push(hf.i[i], hf.i[i + 2], hf.i[i + 1]);
  inner.p = hf.p.map((v, i) => (i % 3 === 0 ? v * 0.985 : v));
  inner.n = hf.n.map((v) => -v);
  inner.c = hf.c.slice();
  inner.u = hf.u.slice();
  T1(both(inner), '#1a1b1d', 0.9);
  T1(new Mesh().add(box(1.0, 0.03, 2.0, 0), xf({ t: [0, 0.27, 0.25] })), '#1a1b1d', 0.9);
  for (const s of [1, -1]) {
    pipe([
      [0.56 * s, 0.6, 0.72],
      [0.55 * s, 0.98, 0.5],
      [0.48 * s, 1.36, 0.12],
      [0.46 * s, 1.44, -0.1],
      [0.46 * s, 1.44, -0.42],
    ]);
    pipe([
      [0.56 * s, 0.56, -0.52],
      [0.54 * s, 1.0, -0.5],
      [0.46 * s, 1.42, -0.42],
    ]);
    pipe([
      [0.46 * s, 1.42, -0.42],
      [0.44 * s, 1.02, -1.0],
      [0.38 * s, 0.62, -1.5],
    ]);
    pipe([
      [0.58 * s, 0.6, 0.72],
      [0.62 * s, 0.62, 0.1],
      [0.58 * s, 0.6, -0.5],
    ]);
    pipe([
      [0.38 * s, 0.62, -1.5],
      [0.46 * s, 0.4, -1.1],
      [0.52 * s, 0.32, -0.55],
    ]);
    pipe(
      [
        [0.3 * s, 0.42, 1.5],
        [0.36 * s, 0.6, 1.72],
        [0.2 * s, 0.66, 1.78],
        [0, 0.66, 1.79],
      ],
      0.022,
      '#c9ccd0',
    );
  }
  pipe([
    [0.48, 1.38, 0.1],
    [0, 1.41, 0.13],
    [-0.48, 1.38, 0.1],
  ]);
  pipe([
    [0.46, 1.43, -0.42],
    [0, 1.46, -0.42],
    [-0.46, 1.43, -0.42],
  ]);
  pipe(
    [
      [0.44, 1.02, -1.0],
      [-0.44, 1.02, -1.0],
    ],
    0.022,
  );
  pipe([
    [0.38, 0.62, -1.5],
    [0, 0.6, -1.56],
    [-0.38, 0.62, -1.5],
  ]);
  pipe(
    [
      [0.46, 1.42, -0.42],
      [-0.54, 0.62, -0.5],
    ],
    0.02,
  );
  pipe(
    [
      [0.55, 0.98, 0.5],
      [0, 1.0, 0.52],
      [-0.55, 0.98, 0.5],
    ],
    0.018,
  );
  // engine out in the open: a flat four with a fan shroud and a rude exhaust
  T1(new Mesh().add(box(0.42, 0.3, 0.42, 0.05), xf({ t: [0, 0.52, -1.16] })), '#6c7075', 0.45, 0.8);
  T1(both(new Mesh().add(box(0.24, 0.18, 0.4, 0.03), xf({ t: [0.32, 0.5, -1.16] }))), '#8f9499', 0.4, 0.9);
  for (let i = 0; i < 5; i++)
    T1(both(new Mesh().add(box(0.25, 0.2, 0.012, 0), xf({ t: [0.32, 0.5, -1.32 + i * 0.08] }))), '#54585d', 0.5, 0.8);
  T1(new Mesh().add(cyl(0.17, 0.12, 20, 0.15, 'z'), xf({ t: [0, 0.76, -1.08] })), '#d8dade', 0.2, 1);
  T1(new Mesh().add(cyl(0.05, 0.03, 12, 0.05, 'z'), xf({ t: [0, 0.76, -1.16] })), '#17181a');
  for (const s of [1, -1])
    T1(
      tube(
        spline(
          [
            [0.34 * s, 0.42, -1.3],
            [0.36 * s, 0.4, -1.52],
            [0.2 * s, 0.5, -1.62],
            [0.14 * s, 0.9, -1.66],
          ],
          16,
        ),
        0.034,
        9,
      ),
      '#c9ccd0',
      0.2,
      1,
    );
  T1(both(new Mesh().add(cyl(0.05, 0.12, 12), xf({ t: [0.16, 0.8, -1.16] }))), '#e6e8ea', 0.15, 1);
  for (const [z, r] of [
    [d.wb / 2, d.rF],
    [-d.wb / 2, d.r],
  ]) {
    T1(
      both(
        tube(
          [
            [0.2, r + 0.04, z],
            [d.track / 2 - 0.14, r, z],
          ],
          0.032,
          8,
        ),
      ),
      '#2a2c30',
      0.5,
    );
    T1(
      both(
        tube(
          [
            [0.3, r - 0.05, z + (z > 0 ? -0.28 : 0.3)],
            [d.track / 2 - 0.16, r - 0.03, z],
          ],
          0.024,
          8,
        ),
      ),
      '#2a2c30',
      0.5,
    );
    T1(
      both(
        tube(
          [
            [0.34, 0.86, z + (z > 0 ? -0.1 : 0.12)],
            [d.track / 2 - 0.22, r + 0.05, z],
          ],
          0.036,
          10,
        ),
      ),
      '#f2c14e',
      0.4,
    );
  }
  for (const s of [1, -1]) {
    const at = [0.3 * s, 0.84, 1.24];
    const rot = (m) =>
      new Mesh().add(new Mesh().add(m, { pt: (p) => [p[1], p[2], p[0]], dir: (n) => [n[1], n[2], n[0]] }), xf({ t: at }));
    T1(
      rot(
        lathe(
          [
            [-0.11, 0.03],
            [-0.06, 0.085],
            [0, 0.105],
            [0.02, 0.1],
          ],
          20,
          60,
        ),
      ),
      '#e6e8ea',
      0.1,
      1,
    );
    const l = rot(
      lathe(
        [
          [0.005, 0.094],
          [0.022, 0.05],
          [0.026, 1e-3],
        ],
        18,
        80,
      ),
    );
    const c = rgb('#fff1d6');
    for (let k = 0; k < l.count; k++) {
      l.c.splice(k * 3, 3, ...c);
      l.u[k * 2] = 0.5 / 8;
      l.u[k * 2 + 1] = 0;
    }
    lamps.add(l);
    T1(tube([[0.26 * s, 0.7, 1.16], at], 0.016, 6), '#2a2c30');
    const t = new Mesh().add(cyl(0.045, 0.03, 12, 0.045, 'z'), xf({ t: [0.34 * s, 0.68, -1.54] }));
    const rc = rgb('#ff2a1a');
    for (let k = 0; k < t.count; k++) {
      t.c.splice(k * 3, 3, ...rc);
      t.u[k * 2] = 1.5 / 8;
      t.u[k * 2 + 1] = 0;
    }
    lamps.add(t);
  }
  for (const s of [0.27, -0.27]) {
    T1(new Mesh().add(box(0.4, 0.1, 0.44, 0.04), xf({ t: [s, 0.36, 0.0], r: [-0.14, 0, 0] })), '#23232a', 0.95);
    T1(new Mesh().add(box(0.4, 0.62, 0.1, 0.04), xf({ t: [s, 0.68, -0.28], r: [-0.2, 0, 0] })), '#23232a', 0.95);
    T1(new Mesh().add(box(0.05, 0.5, 0.012, 0), xf({ t: [s + 0.09, 0.7, -0.215], r: [-0.2, 0, 0] })), '#c23a2b', 0.9);
  }
  T1(new Mesh().add(box(0.98, 0.14, 0.16, 0.04), xf({ t: [0, 0.68, 0.72] })), '#1c1d20', 0.8);
  T1(new Mesh().add(box(0.9, 0.018, 0.75, 0.005), xf({ t: [0, 1.47, -0.16] })), '#f3ead7', 0.7);
  return {
    paint,
    glass,
    trim,
    lamps,
    shell: null,
    wheelPos: { x: d.track / 2, zf: d.wb / 2, zr: -d.wb / 2, r: d.r, rF: d.rF, w: d.tw },
    driver: { x: 0.27, y: 0.43, z: 0.0, wheel: [0.27, 0.74, 0.46] },
  };
}
