// Bolt-on scenery for specific cars: signs, awnings, canopies, loads, and parts that several cars share.
import { Mesh, box, cyl, sphere, lathe, tube, extrude, patch, spline, xf, lerp, rgb } from './kit.mjs';
import { C, LAMP, buildWheel } from './car.mjs';

const PI = Math.PI,
  HP = PI / 2;
/** Noodles wound around a fork, standing on y = 0. */
export function twirl(r0 = 0.3, h = 0.34, turns = 5, th = 0.036, col = '#efcd72') {
  const p = [],
    n = Math.round(turns * 18);
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      a = f * turns * PI * 2,
      r = lerp(r0, r0 * 0.34, f ** 1.3) * (1 + 0.05 * Math.sin(i * 1.3));
    p.push([Math.sin(a) * r, 0.03 + f * h + 0.012 * Math.sin(i * 2.2), Math.cos(a) * r]);
  }
  return new Mesh().add(tube(p, th, 6).paint(col, 0.5, 0));
}
/** A fork, tines up, handle down; the tips of the tines are at y = l. */
export function fork(l = 1, r = 0.018, col = '#d5d9dd') {
  const m = new Mesh(),
    w = l * 0.075,
    P = (q, k = 1) => m.add(tube(q, r * k, 6).paint(col, 0.22, 0.9));
  P(
    [
      [0, 0, 0],
      [0, l * 0.62, 0],
    ],
    1.25,
  );
  P(
    spline(
      [
        [-w * 1.5, l * 0.82, 0],
        [-w * 1.4, l * 0.71, 0],
        [0, l * 0.63, 0],
        [w * 1.4, l * 0.71, 0],
        [w * 1.5, l * 0.82, 0],
      ],
      14,
    ),
    1.1,
  );
  for (const x of [-1.5, -0.5, 0.5, 1.5])
    P(
      [
        [x * w, l * (Math.abs(x) > 1 ? 0.8 : 0.71), 0],
        [x * w, l, 0],
      ],
      0.85,
    );
  return m;
}
/** A crepe folded in four, point down, with strawberries along the top. */
export function folded(r = 0.6) {
  const m = new Mesh(),
    arc = [];
  for (let i = 0; i <= 10; i++) {
    const a = PI * 0.25 + (i / 10) * HP;
    arc.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let k = 0; k < 4; k++)
    m.add(
      extrude([[0, 0], ...arc.map(([x, y]) => [x * (1 - k * 0.03), y * (1 - k * 0.03)])], -0.02, 0.02).paint(
        k % 2 ? '#e3b768' : '#d6a452',
        0.7,
        0,
      ),
      xf({ t: [0, 0, -0.05 + k * 0.035] }),
    );
  for (const x of [-0.26, 0, 0.26])
    m.add(
      sphere(r * 0.12, 10, 7).paint('#c8352b', 0.4, 0),
      xf({ t: [x * r * 1.3, r * (1.04 - Math.abs(x) * 0.42), 0], s: [1, 1.2, 1] }),
    );
  return m;
}
/** A wooden barrel lying along z. */
export function barrel(r = 0.26, l = 0.7) {
  const m = new Mesh(),
    p = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    p.push([(t - 0.5) * l, r * (0.84 + 0.16 * Math.sin(t * PI))]);
  }
  const turn = { pt: (q) => [q[1], q[2], q[0]], dir: (n) => [n[1], n[2], n[0]] };
  m.add(lathe(p, 16, 60).paint('#8a5a33', 0.8, 0), turn);
  for (const t of [0.12, 0.34, 0.66, 0.88])
    m.add(
      lathe(
        [
          [(t - 0.5) * l - 0.02, r * (0.86 + 0.16 * Math.sin(t * PI))],
          [(t - 0.5) * l + 0.02, r * (0.86 + 0.16 * Math.sin(t * PI))],
        ],
        16,
        60,
      ).paint('#3a3c40', 0.5, 0.6),
      turn,
    );
  for (const s of [1, -1])
    m.add(cyl(r * 0.84, 0.02, 16, r * 0.84, 'z').paint('#a8733f', 0.85, 0), xf({ t: [0, 0, s * (l / 2 - 0.01)] }));
  return m;
}

export function addExtras(d, b) {
  const { paint, trim, lamps, glass, shell: S, house: H } = b;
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
  const views = { side: S.side, top: S.top, front: S.front, rear: S.rear, hside: H?.side, htop: H?.top };
  // tablecloth checks: white, tint, and full color where two stripes cross
  for (const k of d.checks || []) {
    const cells = [0, 1, 2].map(() => new Mesh()),
      nx = k.nx,
      ny = k.ny;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const x0 = lerp(k.x0, k.x1, i / nx),
          x1 = lerp(k.x0, k.x1, (i + 1) / nx),
          y0 = lerp(k.y0, k.y1, j / ny),
          y1 = lerp(k.y0, k.y1, (j + 1) / ny);
        if (k.skip?.((x0 + x1) / 2, (y0 + y1) / 2)) continue;
        cells[(i % 2) + (j % 2)].add(
          patch(
            views[k.v],
            [
              [x1, y1],
              [x0, y1],
              [x0, y0],
              [x1, y0],
            ],
            { step: 0.12, off: k.off ?? 0.006, tol: 0.003 },
          ),
        );
      }
    ['#f8f7f2', k.tint, k.c].forEach((col, i) => {
      const m = cells[i];
      T1(k.one < 0 ? new Mesh().add(m.mirrorX()) : k.one ? m : both(m), col, k.rough ?? 0.45);
    });
  }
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
  const roofY = (x, z) => H.top(x, z).p[1];
  if (d.extra === 'pasta') {
    // lunch, served on the roof
    const z = d.signZ ?? 0,
      y = roofY(0, z);
    T1(new Mesh().add(cyl(0.05, 0.22, 12), xf({ t: [0, y + 0.08, z] })), '#2a2c30', 0.5);
    T1(new Mesh().add(cyl(0.34, 0.04, 26, 0.54), xf({ t: [0, y + 0.21, z] })), '#fbfaf4', 0.3);
    T1(new Mesh().add(cyl(0.545, 0.025, 26, 0.545), xf({ t: [0, y + 0.235, z] })), '#c8352b', 0.4);
    trim.add(twirl(0.4, 0.42, 6, 0.042), xf({ t: [0, y + 0.22, z] }));
    T1(new Mesh().add(sphere(0.2, 16, 10), xf({ t: [0, y + 0.66, z], s: [1, 0.55, 1] })), '#c8352b', 0.3);
    for (const [q, w] of [
      [0.13, 0.04],
      [-0.12, 0.1],
      [0.02, -0.13],
    ])
      T1(new Mesh().add(sphere(0.1, 12, 8), xf({ t: [q, y + 0.74, z + w] })), '#6b3a20', 0.9);
    trim.add(fork(1.25, 0.022), xf({ t: [0.12, y + 1.62, z - 0.1], r: [PI - 0.16, 0, 0.18] }));
  }
  if (d.extra === 'crepe') {
    const z = d.signZ ?? 0,
      y = roofY(0, z);
    T1(new Mesh().add(box(0.9, 0.07, 0.3, 0.02), xf({ t: [0, y + 0.02, z] })), '#23203a', 0.5);
    trim.add(folded(0.78), xf({ t: [0, y - 0.02, z], r: [0.12, 0, 0] }));
  }
  if (d.canopy) {
    // four poles, a striped cloth with a fringe, and a breeze
    const { z0, z1, w, y, c = '#2c51a6' } = d.canopy,
      n = 9;
    for (const z of [z0 - 0.04, z1 + 0.04])
      T1(
        both(
          tube(
            [
              [w - 0.05, S.top(w - 0.05, z).p[1] - 0.03, z],
              [w - 0.07, y - 0.04, z],
            ],
            0.014,
            7,
          ),
        ),
        C.chrome,
        0.12,
        1,
      );
    for (let i = 0; i < n; i++) {
      const xa = lerp(-w, w, i / n),
        xb = lerp(-w, w, (i + 1) / n),
        o = new Mesh(),
        at = (x) => y + 0.09 * (1 - (x / w) ** 2);
      const rows = [
        [z0 + 0.03, -0.11],
        [z0, 0],
        [lerp(z0, z1, 0.33), 0.025],
        [lerp(z0, z1, 0.66), 0.02],
        [z1, 0],
        [z1 - 0.03, -0.11],
      ].map(([z, e]) => [xa, xb].map((x) => o.vert([x, at(x) + e, z], [0, 1, 0])));
      for (let k = 0; k < rows.length - 1; k++) {
        o.quad(rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]);
        o.i.push(rows[k][0], rows[k + 1][1], rows[k][1], rows[k][0], rows[k + 1][0], rows[k + 1][1]);
      }
      o.smooth(50);
      T1(o, i % 2 ? '#fbfaf4' : c, 0.9);
    }
    for (const s of [1, -1])
      for (let i = 0; i < 15; i++) {
        const za = lerp(z0, z1, i / 15),
          zb = lerp(z0, z1, (i + 1) / 15),
          o = new Mesh(),
          v = [
            [s * w, y, za],
            [s * w, y, zb],
            [s * (w + 0.008), y - 0.075, zb],
            [s * (w + 0.012), y - 0.125, (za + zb) / 2],
            [s * (w + 0.008), y - 0.075, za],
          ].map((p) => o.vert(p, [s, 0, 0]));
        for (const [a, e, f] of [
          [0, 1, 2],
          [0, 2, 4],
          [2, 3, 4],
        ])
          o.i.push(v[a], v[e], v[f], v[a], v[f], v[e]);
        T1(o, i % 2 ? '#fbfaf4' : c, 0.9);
      }
  }
  if (d.extra === 'barrels' && d.bed) {
    const h = d.bed,
      y0 = S.deck((h.z0 + h.z1) / 2) - h.depth,
      z = (h.z0 + h.z1) / 2;
    for (const [x, k, q] of [
      [0.32, 0, 0.18],
      [-0.32, 0, 0.18],
      [0.32, 0, -0.56],
      [-0.32, 0, -0.56],
      [0, 1, -0.18],
    ])
      trim.add(barrel(0.29, 0.7), xf({ t: [x, y0 + 0.31 + k * 0.48, z + 0.18 + q] }));
  }
  if (d.extra === 'casks') {
    // a flatbed of wine, chocked and roped
    T1(new Mesh().add(box(2.06, 0.12, 4.2, 0.01), xf({ t: [0, 1.12, -1.36] })), '#8a5a33', 0.85);
    for (const z of [0.66, -3.38]) T1(new Mesh().add(box(2.0, 0.5, 0.06, 0.01), xf({ t: [0, 1.42, z] })), '#6b3f22', 0.8);
    for (let i = 0; i < 4; i++) for (const x of [0.5, -0.5]) trim.add(barrel(0.46, 0.92), xf({ t: [x, 1.64, 0.1 - i * 1.0] }));
    for (let i = 0; i < 3; i++) trim.add(barrel(0.46, 0.92), xf({ t: [0, 2.42, -0.4 - i * 1.0] }));
    for (const z of [-0.4, -1.4, -2.4])
      T1(
        tube(
          spline(
            [
              [1.02, 1.2, z],
              [0.98, 1.9, z],
              [0.42, 2.8, z],
              [0, 2.9, z],
              [-0.42, 2.8, z],
              [-0.98, 1.9, z],
              [-1.02, 1.2, z],
            ],
            26,
          ),
          0.016,
          6,
        ),
        '#d8c79a',
        0.9,
      );
  }
  if (d.extra === 'furniture') {
    // everything from the flea market that did not fit inside
    const y = (z) => roofY(0.3, z) + 0.12,
      wood = '#8a5a33',
      leg = (x, a, b, z) =>
        T1(
          tube(
            [
              [x, a, z],
              [x, b, z],
            ],
            0.016,
            6,
          ),
          wood,
          0.8,
        ),
      chair = (x, z, r) => {
        const m = new Mesh(),
          P = (o, c) => m.add(o.paint(c, 0.8, 0));
        P(new Mesh().add(box(0.4, 0.05, 0.4, 0.015), xf({ t: [0, 0.22, 0] })), '#c8352b');
        for (const a of [0.17, -0.17])
          for (const b of [0.17, -0.17])
            P(
              tube(
                [
                  [a, 0, b],
                  [a, 0.22, b],
                ],
                0.018,
                6,
              ),
              wood,
            );
        for (const a of [0.17, -0.17])
          P(
            tube(
              [
                [a, 0.22, -0.18],
                [a, 0.62, -0.22],
              ],
              0.018,
              6,
            ),
            wood,
          );
        for (const q of [0.4, 0.5, 0.6])
          P(
            tube(
              [
                [0.17, q, -0.2],
                [-0.17, q, -0.2],
              ],
              0.014,
              6,
            ),
            wood,
          );
        trim.add(m, xf({ t: [x, y(z), z], r }));
      };
    chair(0.28, -0.4, [PI, 0.4, 0]);
    chair(-0.3, -1.0, [0, -0.5, 0]);
    T1(new Mesh().add(box(0.95, 0.05, 0.62, 0.02), xf({ t: [0, y(-1.75) + 0.36, -1.75] })), '#a8733f', 0.6);
    for (const a of [0.42, -0.42]) for (const b of [-1.5, -2.0]) leg(a, y(-1.75) + 0.02, y(-1.75) + 0.36, b);
    // a standard lamp, tied down badly
    T1(
      tube(
        [
          [-0.46, y(-0.2), -0.1],
          [-0.1, y(-0.2) + 0.1, -1.4],
        ],
        0.018,
        7,
      ),
      '#c49a45',
      0.3,
      0.8,
    );
    T1(
      new Mesh().add(cyl(0.12, 0.24, 16, 0.2, 'z'), xf({ t: [-0.04, y(-0.2) + 0.13, -1.5], r: [0, PI + 0.27, 0] })),
      '#efe6cf',
      0.8,
    );
    // and a clock that has stopped at lunch time
    T1(new Mesh().add(box(0.3, 0.16, 0.9, 0.03), xf({ t: [0.2, y(-1.7) + 0.47, -1.75], r: [0, 0.3, 0] })), '#6b3f22', 0.5);
    T1(new Mesh().add(cyl(0.11, 0.02, 20), xf({ t: [0.31, y(-1.7) + 0.56, -1.42] })), '#fbfaf4', 0.3);
  }
  if (d.rack) {
    const { z0, z1, w, n = 5, up = 0.1, c = C.chrome } = d.rack,
      q = c === C.chrome ? [0.12, 1] : [0.5, 0.3];
    T1(
      both(
        tube(
          spline(
            [
              [w, roofY(w, z0) - 0.01, z0],
              [w, roofY(w, z0) + up, z0 - 0.1],
              [w, roofY(w, (z0 + z1) / 2) + up, (z0 + z1) / 2],
              [w, roofY(w, z1) + up, z1 + 0.1],
              [w, roofY(w, z1) - 0.01, z1],
            ],
            22,
          ),
          0.014,
          7,
        ),
      ),
      c,
      ...q,
    );
    for (let i = 0; i < n; i++) {
      const z = lerp(z0 - 0.14, z1 + 0.14, i / (n - 1));
      T1(
        tube(
          [
            [w, roofY(w, z) + up, z],
            [0, roofY(0, z) + up * 0.7 + 0.02, z],
            [-w, roofY(w, z) + up, z],
          ],
          0.011,
          6,
        ),
        c,
        ...q,
      );
    }
  }
  for (const q of d.balls || [])
    T1(
      q.one
        ? new Mesh().add(sphere(q.r, 16, 11), xf({ t: q.t, s: q.s }))
        : both(new Mesh().add(sphere(q.r, 16, 11), xf({ t: q.t, s: q.s }))),
      q.c,
      q.k ?? 0.5,
      q.m ?? 0,
    );
  if (d.beacon) {
    const [x, z] = d.beacon,
      y = roofY(x, z);
    T1(new Mesh().add(cyl(0.085, 0.03, 16, 0.075), xf({ t: [x, y + 0.01, z] })), '#1b1c1e', 0.5);
    lamp(
      new Mesh().add(
        lathe(
          [
            [0, 0.066],
            [0.08, 0.062],
            [0.115, 0.036],
            [0.122, 1e-3],
          ],
          16,
          60,
        ),
        { pt: (p) => [x + p[1], y + 0.025 + p[0], z + p[2]], dir: (n) => [n[1], n[0], n[2]], flip: true },
      ),
      'drl',
      '#4a7dff',
    );
  }
  if (d.noodle) {
    // the border runs right through this car, from the nose to the tail
    const p = [],
      { z0, z1, r = 0.045 } = d.noodle,
      n = 200;
    for (let i = 0; i <= n; i++) {
      const z = lerp(z0, z1, i / n),
        x = Math.sin(i * 0.19) * 0.045 + Math.sin(i * 0.06) * 0.035,
        yb = S.top(x, z).p[1],
        yh = H && z < H.z0 - 0.02 && z > H.z1 + 0.02 ? H.top(x, z).p[1] : -9;
      p.push([x, Math.max(yb, yh) + r * 0.7, z]);
    }
    T1(tube(p, r, 8), '#efcd72', 0.4);
  }
  if (d.forkWing) {
    // two forks hold the wing up
    const w = d.forkWing;
    for (const s of [1, -1]) {
      const y = S.top(w.x, w.z).p[1] - 0.03;
      trim.add(fork(w.y - y + 0.03, 0.016), xf({ t: [s * w.x, y, w.z], r: [-0.06, 0, 0] }));
    }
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
      T1(o, i % 2 ? '#fbfaf4' : a.col || '#c8352b', 0.9);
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
