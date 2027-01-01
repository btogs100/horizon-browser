// Townsfolk, the seated driver and the steering wheel -> people.glb. Usage: node tools/models/people.mjs <entry-folder>
// People: uv.x = body part (0 torso, 1 head, 2 left leg, 3 right leg, 4 left arm, 5 right arm), uv.y = color slot (0 skin, 1 top, 2 trousers, 3 hair or hat, 4 shoes, 5 accent).
import path from 'node:path';
import { Mesh, box, cyl, sphere, tube, xf, circle } from './kit.mjs';
import { bakeAO, simplifyMesh, writer } from './build.mjs';
const entry = process.argv[2] || 'big-lap';
const src = path.resolve(import.meta.dirname, '../../src/series', entry);
const W = writer();
/** o: legs 'shorts', 'long' or 'skirt', top 'tee' or 'singlet', hat 'akubra', 'cap', 'bucket', 'bun' or 'long', plus bag, esky, socks. */
const person = (o) => {
  const m = new Mesh();
  const A = (g, part, slot, t) => {
    g.paint('#ffffff', (part + 0.5) / 8, (slot + 0.5) / 8);
    m.add(g, t ? xf(t) : null);
  };
  const singlet = o.top === 'singlet';
  A(cyl(0.155, 0.3, 9, singlet ? 0.17 : 0.2), 0, 1, { t: [0, 1.29, 0], s: [1, 1, 0.68] });
  A(cyl(o.legs === 'skirt' ? 0.19 : 0.15, 0.26, 9, 0.155), 0, 1, { t: [0, 1.03, 0], s: [1, 1, 0.74] });
  A(cyl(0.05, 0.1, 7), 1, 0, { t: [0, 1.48, 0] });
  A(sphere(0.115, 10, 8), 1, 0, { t: [0, 1.62, 0.01], s: [0.92, 1.15, 1] });
  A(sphere(0.205, 9, 6, 1.55, 3.14159), 0, singlet ? 0 : 1, { t: [0, 1.36, 0], r: [0, 0, Math.PI / 2], s: [0.62, 1, 0.66] });
  if (singlet) for (const s of [1, -1]) A(box(0.05, 0.2, 0.2, 0.01), 0, 1, { t: [s * 0.09, 1.41, 0] });
  for (const s of [1, -1]) {
    const p = s > 0 ? 2 : 3,
      q = s > 0 ? 4 : 5;
    if (o.legs === 'skirt') A(cyl(0.07, 0.46, 7, 0.06), p, 0, { t: [s * 0.085, 0.3, 0] });
    else {
      A(cyl(o.legs === 'shorts' ? 0.092 : 0.068, 0.46, 7, 0.09), p, 2, { t: [s * 0.088, o.legs === 'shorts' ? 0.74 : 0.7, 0] });
      A(cyl(0.05, 0.5, 7, 0.064), p, o.legs === 'shorts' ? 0 : 2, { t: [s * 0.088, 0.29, 0] });
      if (o.socks) A(cyl(0.058, 0.26, 7, 0.064), p, 5, { t: [s * 0.088, 0.19, 0] });
    }
    A(box(0.095, o.thongs ? 0.03 : 0.075, 0.24, 0.012), p, o.thongs ? 5 : 4, { t: [s * 0.088, o.thongs ? 0.016 : 0.04, 0.04] });
    A(cyl(0.046, 0.3, 7, 0.056), q, singlet ? 0 : 1, { t: [s * 0.235, 1.24, 0] });
    A(cyl(0.036, 0.28, 6, 0.043), q, 0, { t: [s * 0.245, 0.96, 0.02] });
    A(sphere(0.045, 6, 5), q, 0, { t: [s * 0.245, 0.8, 0.03] });
  }
  if (o.legs === 'skirt') A(cyl(0.3, 0.56, 11, 0.16), 0, 5, { t: [0, 0.72, 0] });
  if (o.hat === 'akubra') {
    // wide brim, bent up at the sides
    A(cyl(0.27, 0.022, 14), 1, 3, { t: [0, 1.7, 0.01], s: [0.86, 1, 1.1] });
    for (const s of [1, -1]) A(box(0.05, 0.05, 0.3, 0.02), 1, 3, { t: [s * 0.215, 1.72, 0.01], r: [0, 0, s * 0.6] });
    A(cyl(0.125, 0.14, 10, 0.098), 1, 3, { t: [0, 1.77, 0], s: [0.92, 1, 1.12] });
    A(cyl(0.129, 0.034, 10), 1, 5, { t: [0, 1.725, 0], s: [0.92, 1, 1.12] });
  } else if (o.hat === 'cap') {
    A(sphere(0.125, 9, 6, 1.5, 3.14159), 1, 5, { t: [0, 1.64, 0], r: [0, 0, Math.PI / 2] });
    A(box(0.17, 0.018, 0.14, 0.01), 1, 5, { t: [0, 1.67, 0.14] });
  } else if (o.hat === 'bucket') {
    A(cyl(0.215, 0.07, 12, 0.13), 1, 5, { t: [0, 1.69, 0] });
    A(cyl(0.13, 0.09, 10, 0.105), 1, 5, { t: [0, 1.76, 0] });
  } else {
    A(sphere(0.128, 9, 7, 1.15, 3.14159), 1, 3, { t: [0, 1.63, -0.018], r: [-0.35, 0, Math.PI / 2] });
    if (o.hat === 'bun') {
      A(sphere(0.062, 7, 5), 1, 3, { t: [0, 1.74, -0.075] });
      A(box(0.19, 0.036, 0.03, 0.01), 1, 4, { t: [0, 1.64, 0.115] });
    } else if (o.hat === 'long') A(box(0.2, 0.3, 0.07, 0.03), 1, 3, { t: [0, 1.52, -0.095] });
  }
  if (o.bag) A(box(0.26, 0.34, 0.14, 0.04), 0, 5, { t: [0.0, 1.2, -0.19] });
  if (o.esky) {
    A(box(0.3, 0.2, 0.2, 0.02), 4, 5, { t: [0.27, 0.62, 0.03] });
    A(box(0.32, 0.05, 0.22, 0.02), 4, 0, { t: [0.27, 0.74, 0.03] });
  }
  return m;
};
/** A person of forty-eight triangles, for everybody who is only a dot in the crowd. */
const dot = (o) => {
  const m = new Mesh();
  const A = (w, h, d, part, slot, t) => {
    const g = box(w, h, d);
    g.paint('#ffffff', (part + 0.5) / 8, (slot + 0.5) / 8);
    m.add(g, xf({ t }));
  };
  A(0.34, 0.54, 0.22, 0, 1, [0, 1.17, 0]);
  A(
    o.hat === 'akubra' ? 0.3 : 0.2,
    0.28,
    o.hat === 'akubra' ? 0.3 : 0.2,
    1,
    o.hat === 'cap' || o.hat === 'bucket' ? 5 : 3,
    [0, 1.66, 0],
  );
  if (o.legs === 'skirt') A(0.44, 0.5, 0.4, 0, 5, [0, 0.7, 0]);
  else A(0.34, 0.5, 0.2, 0, 2, [0, 0.7, 0]);
  A(0.24, 0.46, 0.14, 0, o.legs === 'long' ? 2 : 0, [0, 0.23, 0]);
  const strip = (mesh) => {
    // nobody sees the soles
    const i = [];
    for (let k = 0; k < mesh.i.length; k += 3)
      if (!(mesh.n[mesh.i[k] * 3 + 1] < -0.9)) i.push(mesh.i[k], mesh.i[k + 1], mesh.i[k + 2]);
    mesh.i = i;
    return mesh;
  };
  return strip(m);
};
const put = (id, m, o = null, ao = true) => {
  if (ao) bakeAO([m], [], { rays: 28, dist: 0.5, floor: false });
  W.put(`${id}_0`, m, 'people');
  let l1 = null,
    l2 = null;
  if (o) {
    W.put(`${id}_1`, (l1 = simplifyMesh(m, 0.2, 0.06)), 'people');
    W.put(`${id}_2`, (l2 = dot(o)), 'people');
  }
  console.log(id, m.i.length / 3, l1 ? l1.i.length / 3 : '', l2 ? l2.i.length / 3 : '');
};
for (const [id, o] of Object.entries({
  pedA: { hat: 'akubra', legs: 'long' },
  pedB: { hat: 'long', legs: 'skirt', top: 'singlet' },
  pedC: { hat: 'cap', legs: 'shorts', top: 'singlet', thongs: true, esky: true },
  pedD: { hat: 'bucket', legs: 'shorts', bag: true, thongs: true },
  pedE: { hat: 'bun', legs: 'shorts', socks: true },
}))
  put(id, person(o), o);
{
  // seated driver. uv.y slots reuse the same meaning; the car renderer tints slot 1 with the team color
  const m = new Mesh();
  const A = (g, slot, t) => {
    g.paint('#ffffff', 0.06, (slot + 0.5) / 8);
    m.add(g, t ? xf(t) : null);
  };
  A(cyl(0.15, 0.5, 10, 0.2), 1, { t: [0, 0.29, -0.03], r: [-0.18, 0, 0], s: [1, 1, 0.66] });
  A(sphere(0.205, 10, 6, 1.5, 3.14159), 1, { t: [0, 0.52, -0.08], r: [0, 0, Math.PI / 2], s: [0.55, 1, 0.66] });
  A(sphere(0.142, 14, 10), 3, { t: [0, 0.75, -0.05], s: [0.95, 1.08, 1.12] });
  A(box(0.2, 0.085, 0.09, 0.03), 4, { t: [0, 0.765, 0.085] });
  A(box(0.03, 0.02, 0.24, 0.008), 5, { t: [0, 0.9, -0.05] });
  for (const s of [1, -1]) {
    A(
      tube(
        [
          [s * 0.2, 0.5, -0.05],
          [s * 0.27, 0.34, 0.12],
          [s * 0.16, 0.4, 0.36],
        ],
        0.048,
        7,
      ),
      1,
    );
    A(sphere(0.05, 7, 5), 4, { t: [s * 0.16, 0.41, 0.38] });
    A(
      tube(
        [
          [s * 0.1, 0.06, 0.02],
          [s * 0.12, 0.14, 0.4],
          [s * 0.11, -0.12, 0.66],
        ],
        0.075,
        7,
      ),
      2,
    );
  }
  put('driver', m);
}
{
  // steering wheel, facing the driver (-z), radius 0.18
  const m = new Mesh();
  const A = (g, c, r, k, t) => {
    g.paint(c, r, k);
    m.add(g, t ? xf(t) : null);
  };
  A(
    tube(
      circle(0, 0, 0.178, 28).map((p) => [p[0], p[1], 0]),
      0.0155,
      8,
      true,
    ),
    '#1b1a1c',
    0.7,
    0,
  );
  A(cyl(0.05, 0.05, 14, 0.042, 'z'), '#26252a', 0.5, 0, { t: [0, -0.005, 0.01] });
  for (const a of [0, Math.PI, -Math.PI / 2])
    A(box(0.13, 0.028, 0.012, 0.004), '#8b8f94', 0.35, 0.9, {
      t: [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.008],
      r: [0, 0, a],
    });
  A(box(0.035, 0.014, 0.018, 0.003), '#d8412f', 0.6, 0, { t: [0, 0.178, 0] });
  A(cyl(0.022, 0.2, 8, 0.022, 'z'), '#26252a', 0.5, 0, { t: [0, 0, 0.12] });
  put('swheel', m);
}
const size = await W.save(path.join(src, 'assets/people.glb'));
console.log(`people.glb ${(size / 1024).toFixed(0)} KB`);
