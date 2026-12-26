// Bolt-on scenery for specific cars, plus the sand buggy, which is a tub and a tube frame rather than a lofted shell.
import { Mesh, box, cyl, lathe, tube, extrude, spline, xf, lerp, rgb } from './kit.mjs';
import { C, LAMP, buildWheel } from './car.mjs';

export function pizza(r = 0.5, gap = 0.8, seg = 40) {
  const m = new Mesh(),
    a0 = gap / 2,
    a1 = Math.PI * 2 - gap / 2,
    disc = (y, R, col, rough) => {
      const o = new Mesh(),
        c = o.vert([0, y, 0], [0, 1, 0]),
        e = [];
      for (let i = 0; i <= seg; i++) {
        const a = lerp(a0, a1, i / seg);
        e.push(o.vert([Math.cos(a) * R, y - 0.012 * (R / r), Math.sin(a) * R], [0, 1, 0]));
      }
      for (let i = 0; i < seg; i++) o.tri(c, e[i + 1], e[i]);
      m.add(o.paint(col, rough, 0));
    };
  const P = [];
  for (let i = 0; i <= seg; i++) {
    const a = lerp(a0, a1, i / seg),
      k = r * (1 + 0.012 * Math.sin(i * 2.7));
    P.push([Math.cos(a) * k, 0.03, Math.sin(a) * k]);
  }
  m.add(tube(P, r * 0.085, 8).paint('#c98a43', 0.75, 0));
  disc(r * 0.085, r * 0.97, '#eebc4c', 0.5);
  const side = new Mesh();
  for (const a of [a0, a1]) {
    const v = [
      [0, 0],
      [Math.cos(a) * r, 0],
      [Math.cos(a) * r, r * 0.08],
      [0, r * 0.085],
    ].map(([x, y], i) => side.vert([x, y, i === 1 || i === 2 ? Math.sin(a) * r : 0], [0, 0, 1]));
    side.quad(...v);
    side.quad(v[3], v[2], v[1], v[0]);
  }
  m.add(side.smooth(20).paint('#c23a2b', 0.6, 0));
  [
    [0.3, 1.2],
    [0.62, 0.8],
    [0.66, 1.7],
    [0.68, 2.6],
    [0.34, 2.7],
    [0.62, 3.5],
    [0.3, 4.1],
    [0.66, 4.4],
    [0.64, 5.3],
    [0.32, 5.3],
  ].forEach(([q, a], i) => {
    m.add(
      new Mesh()
        .add(cyl(r * 0.115, 0.014, 14), xf({ t: [Math.cos(a) * q * r, r * 0.09, Math.sin(a) * q * r] }))
        .paint(i % 3 === 2 ? '#6b8a3a' : '#b3352a', 0.5, 0),
    );
  });
  return m;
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
  if (d.extra === 'pizza') {
    // the sign on the roof: a pizza on a pole, tipped forward so that people can see what is coming
    const y = b.house.top(0, -0.5).p[1];
    T1(new Mesh().add(cyl(0.05, 0.34, 12), xf({ t: [0, y + 0.14, -0.5] })), '#2a2c30', 0.5);
    T1(new Mesh().add(box(0.5, 0.06, 0.5, 0.02), xf({ t: [0, y + 0.02, -0.5] })), '#2a2c30', 0.6);
    trim.add(pizza(0.62, 0.86), xf({ t: [0, y + 0.42, -0.5], r: [0.62, 0, 0] }));
  }
  if (d.extra === 'hay' && d.bed) {
    const h = d.bed,
      y0 = S.deck((h.z0 + h.z1) / 2) - h.depth;
    [
      [0.36, 0, 0.3, 0],
      [-0.36, 0, 0.3, 0.04],
      [0.36, 0, 0.74, 0],
      [-0.36, 0, 0.74, -0.03],
      [0.0, 1, 0.52, 0.2],
    ].forEach(([x, k, t, a], i) => {
      const M = xf({ t: [x, y0 + 0.21 + k * 0.4, lerp(h.z0, h.z1, 1 - t)], r: [0, a, 0] }),
        q = new Mesh().add(box(0.66, 0.4, 0.82, 0.05), M);
      T1(q, i % 2 ? '#cfa24a' : '#d8b05a', 0.95);
      for (const z of [-0.2, 0.2])
        T1(
          new Mesh().add(
            box(0.675, 0.415, 0.02, 0.05),
            xf({ t: [x, y0 + 0.21 + k * 0.4, lerp(h.z0, h.z1, 1 - t) + z], r: [0, a, 0] }),
          ),
          '#8a5a2b',
          0.9,
        );
    });
  }
  if (d.extra === 'plow') {
    // the blade, its arms, and a bed full of road salt
    const z = d.zF + 0.62,
      w = 1.36,
      face = Array.from({ length: 11 }, (_, i) => {
        const a = lerp(-0.5, 0.95, i / 10);
        return [z - 0.3 + Math.cos(a) * 0.3, 0.12 + (i / 10) * 0.82];
      }),
      prof = [
        ...face,
        ...face
          .slice()
          .reverse()
          .map(([q, y]) => [q - 0.05, y]),
      ];
    T1(
      new Mesh().add(extrude(prof, -w, w), {
        pt: (p) => [p[2], p[1], p[0] + (p[2] / w) * 0.24],
        dir: (n) => [n[2], n[1], n[0]],
        flip: true,
      }),
      '#e3a53a',
      0.5,
      0.1,
    );
    T1(
      tube(
        [
          [-w, 0.14, z + 0.0 - 0.24],
          [w, 0.14, z + 0.24],
        ],
        0.035,
        8,
      ),
      '#6f7378',
      0.45,
      0.9,
    );
    T1(
      tube(
        [
          [-w, 0.94, z - 0.13 - 0.24],
          [w, 0.94, z - 0.13 + 0.24],
        ],
        0.03,
        8,
      ),
      '#1b1c1e',
      0.6,
    );
    for (const x of [-0.9, -0.3, 0.3, 0.9])
      T1(new Mesh().add(box(0.05, 0.7, 0.08, 0.01), xf({ t: [x, 0.5, z - 0.08 + (x / w) * 0.24] })), '#a8762a', 0.6);
    T1(
      both(
        tube(
          [
            [0.42, 0.6, d.zF - 0.1],
            [0.5, 0.4, z - 0.1],
          ],
          0.05,
          8,
        ),
      ),
      '#1b1c1e',
      0.6,
    );
    T1(
      tube(
        [
          [0, 0.98, d.zF - 0.02],
          [0, 0.72, z - 0.1],
        ],
        0.04,
        8,
      ),
      '#8f9499',
      0.3,
      0.9,
    );
    for (const s of [1, -1])
      T1(
        tube(
          [
            [s * w * 0.96, 0.94, z - 0.13 + s * 0.23],
            [s * w * 0.96, 1.4, z - 0.13 + s * 0.23],
          ],
          0.014,
          6,
        ),
        '#b8402c',
        0.6,
      );
    const h = d.bed,
      y1 = S.deck((h.z0 + h.z1) / 2),
      heap = new Mesh(),
      R = [];
    for (let i = 0; i <= 8; i++) {
      const r = [];
      for (let j = 0; j <= 10; j++) {
        const u = i / 8,
          v = j / 10,
          e = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        r.push(
          heap.vert(
            [
              lerp(-h.w + 0.03, h.w - 0.03, u),
              y1 - 0.2 + e * 0.42 + Math.sin(i * 3.1 + j * 1.7) * 0.025,
              lerp(h.z0 + 0.03, h.z1 - 0.03, v),
            ],
            [0, 1, 0],
          ),
        );
      }
      R.push(r);
    }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) heap.quad(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]);
    T1(heap.smooth(60), '#e4e6e2', 0.95);
    for (const s of [1, -1])
      lamp(
        new Mesh().add(cyl(0.07, 0.12, 14), xf({ t: [s * 0.36, b.house.top(0.36, -0.1).p[1] + 0.06, -0.1] })),
        'amber',
        '#ff9a2a',
      );
  }
  if (d.extra === 'logs') {
    T1(new Mesh().add(box(2.1, 0.12, 4.5, 0.01), xf({ t: [0, 1.14, -1.5] })), '#3a3c40', 0.7);
    for (const z of [0.3, -1.5, -3.3])
      for (const s of [1, -1]) T1(new Mesh().add(box(0.09, 1.5, 0.09, 0.01), xf({ t: [s * 1.0, 1.9, z] })), '#3a3c40', 0.7);
    const L = [
      [-0.68, 0],
      [-0.23, 0],
      [0.23, 0],
      [0.68, 0],
      [-0.46, 0.4],
      [0, 0.4],
      [0.46, 0.4],
      [-0.22, 0.79],
      [0.24, 0.8],
    ];
    L.forEach(([x, y], i) => {
      const r = 0.2 + ((i * 7) % 5) * 0.012,
        l = 4.3 + ((i * 3) % 4) * 0.12;
      T1(
        new Mesh().add(cyl(r, l, 9, r * 0.92, 'z'), xf({ t: [x, 1.42 + y, -1.5 + ((i * 5) % 3) * 0.06] })),
        ['#6b4a30', '#5b3f2a', '#7a573a'][i % 3],
        0.95,
      );
      for (const s of [1, -1])
        T1(
          new Mesh().add(
            cyl(r * 0.88, 0.02, 9, r * 0.84, 'z'),
            xf({ t: [x, 1.42 + y, -1.5 + ((i * 5) % 3) * 0.06 + (s * l) / 2] }),
          ),
          '#d8b27a',
          0.9,
        );
    });
  }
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
  if (d.spares)
    for (const q of d.spares)
      trim.add(buildWheel(d.wheelSpec, 1), xf({ t: q.t, r: q.r || [0, Math.PI / 2, 0], s: q.s || d.r * 0.95 }));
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
