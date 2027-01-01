// Builds cars.glb for an entry: geometry -> ambient occlusion -> LODs -> quantised, meshopt-compressed glTF.
// Usage: node tools/models/build.mjs <entry-folder> [only,these,ids] [output.glb]
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, dedup } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { buildCar, buildWheel } from './car.mjs';
import { addExtras, buildBuggy } from './extras.mjs';
import { Mesh, cyl, xf } from './kit.mjs';

const entry = process.argv[2] || 'timber-county',
  only = process.argv[3]?.split(',');
const root = path.resolve(import.meta.dirname, '../..');
const src = path.join(root, 'src/series', entry);
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

export function bakeAO(meshes, blockers = [], { rays = 40, dist = 1.3, floor = true } = {}) {
  // darkens creases, wheel wells and the underside
  const P = [],
    I = [];
  for (const m of [...meshes, ...blockers]) {
    const o = P.length / 3;
    for (const v of m.p) P.push(v);
    for (const k of m.i) I.push(k + o);
  }
  if (floor) {
    const o = P.length / 3;
    P.push(-6, 0, -6, 6, 0, -6, 6, 0, 6, -6, 0, 6);
    I.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setIndex(I);
  const bvh = new MeshBVH(g);
  const dirs = [];
  for (let i = 0; i < rays; i++) {
    const u = (i + 0.5) / rays,
      a = i * 2.39996,
      r = Math.sqrt(u);
    dirs.push([r * Math.cos(a), Math.sqrt(1 - u), r * Math.sin(a)]);
  }
  const ray = new THREE.Ray(),
    o = new THREE.Vector3(),
    n = new THREE.Vector3(),
    t = new THREE.Vector3(),
    b = new THREE.Vector3();
  for (const m of meshes) {
    m.ao = new Float32Array(m.count);
    const cache = new Map();
    for (let k = 0; k < m.count; k++) {
      const key =
        [0, 1, 2].map((q) => Math.round(m.p[k * 3 + q] * 250)).join() +
        '|' +
        [0, 1, 2].map((q) => Math.round(m.n[k * 3 + q] * 6)).join();
      if (cache.has(key)) {
        m.ao[k] = cache.get(key);
        continue;
      }
      n.set(m.n[k * 3], m.n[k * 3 + 1], m.n[k * 3 + 2]).normalize();
      t.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0)
        .cross(n)
        .normalize();
      b.crossVectors(n, t);
      // a panel can dip under the flat triangles of the body it lies on: start from above them
      o.set(m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]);
      for (let i = 0; i < 2; i++) {
        ray.origin.copy(o).addScaledVector(n, 0.003);
        ray.direction.copy(n);
        const h = bvh.raycastFirst(ray, THREE.DoubleSide);
        if (!h || h.distance > 0.03 || h.face.normal.dot(n) < 0.5) break;
        o.addScaledVector(n, h.distance + 0.004);
      }
      let s = 0;
      for (const d of dirs) {
        ray.direction.set(0, 0, 0).addScaledVector(t, d[0]).addScaledVector(n, d[1]).addScaledVector(b, d[2]).normalize();
        ray.origin.copy(o).addScaledVector(n, 0.012);
        const h = bvh.raycastFirst(ray, THREE.DoubleSide);
        s += !h || h.distance > dist ? 1 : (h.distance / dist) ** 0.6 * 0.85;
      }
      const v = Math.min(1, (s / dirs.length) * 1.12);
      cache.set(key, v);
      m.ao[k] = v;
    }
  }
  return meshes;
}
export function simplifyMesh(m, ratio, err, keep = 24) {
  // attribute-aware simplification on a welded copy
  if (m.count < keep) return m;
  const key = new Map(),
    map = new Uint32Array(m.count),
    P = [],
    N = [],
    src = [];
  for (let k = 0; k < m.count; k++) {
    const q =
      [0, 1, 2].map((a) => Math.round(m.p[k * 3 + a] * 5e3)).join() +
      '|' +
      [0, 1, 2].map((a) => Math.round(m.n[k * 3 + a] * 8)).join() +
      '|' +
      [0, 1, 2].map((a) => Math.round(m.c[k * 3 + a] * 40)).join() +
      '|' +
      Math.round(m.u[k * 2] * 40) +
      '|' +
      Math.round(m.u[k * 2 + 1] * 10);
    let i = key.get(q);
    if (i === undefined) {
      i = P.length / 3;
      key.set(q, i);
      P.push(m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]);
      N.push(m.n[k * 3], m.n[k * 3 + 1], m.n[k * 3 + 2], m.c[k * 3], m.c[k * 3 + 1], m.c[k * 3 + 2]);
      src.push(k);
    }
    map[k] = i;
  }
  const idx = new Uint32Array(m.i.length);
  for (let i = 0; i < idx.length; i++) idx[i] = map[m.i[i]];
  const [out] = MeshoptSimplifier.simplifyWithAttributes(
    idx,
    new Float32Array(P),
    3,
    new Float32Array(N),
    6,
    [0.35, 0.35, 0.35, 0.25, 0.25, 0.25],
    null,
    Math.floor((m.i.length * ratio) / 3) * 3,
    err,
    ['Prune'],
  );
  const o = new Mesh(),
    re = new Map();
  o.ao = [];
  for (const i of out) {
    let j = re.get(i);
    if (j === undefined) {
      const k = src[i];
      j = o.vert(
        m.p.slice(k * 3, k * 3 + 3),
        m.n.slice(k * 3, k * 3 + 3),
        m.c.slice(k * 3, k * 3 + 3),
        m.u.slice(k * 2, k * 2 + 2),
      );
      o.ao.push(m.ao ? m.ao[k] : 1);
      re.set(i, j);
    }
    o.i.push(j);
  }
  return o;
}
export function writer() {
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene('assets');
  const mats = {};
  const mat = (n) => (mats[n] ||= doc.createMaterial(n));
  const stats = {};
  const put = (name, m, material, extras) => {
    if (!m.i.length) return;
    const n = m.count,
      col = new Uint8Array(n * 4);
    for (let k = 0; k < n; k++) {
      for (let a = 0; a < 3; a++) col[k * 4 + a] = Math.round(Math.sqrt(Math.min(1, m.c[k * 3 + a])) * 255);
      col[k * 4 + 3] = Math.round(255 * (m.ao ? m.ao[k] : 1));
    }
    const acc = (arr, type, norm) => {
      const a = doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
      return norm ? a.setNormalized(true) : a;
    };
    const prim = doc
      .createPrimitive()
      .setMaterial(mat(material))
      .setIndices(acc(n < 65535 ? new Uint16Array(m.i) : new Uint32Array(m.i), 'SCALAR'))
      .setAttribute('POSITION', acc(new Float32Array(m.p), 'VEC3'))
      .setAttribute('NORMAL', acc(new Float32Array(m.n), 'VEC3'))
      .setAttribute('COLOR_0', acc(col, 'VEC4', true))
      .setAttribute('TEXCOORD_0', acc(new Float32Array(m.u), 'VEC2'));
    const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
    if (extras) node.setExtras(extras);
    scene.addChild(node);
    stats[name] = m.i.length / 3;
  };
  const save = async (file) => {
    await doc.transform(
      dedup(),
      meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 10 }),
    );
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
    const bin = await io.writeBinary(doc);
    fs.writeFileSync(file, bin);
    return bin.length;
  };
  return { put, save, stats };
}

if (process.argv[1] === import.meta.filename) {
  const { default: designs, wheels } = await import(path.join(src, 'car-designs.mjs'));
  const W = writer();
  const t0 = Date.now();
  let tot = 0;
  for (const [id, d] of Object.entries(designs)) {
    if (only && !only.includes(id)) continue;
    d.wheelSpec = wheels[d.wheel];
    const b = d.special === 'buggy' ? buildBuggy(d) : buildCar(d);
    if (!d.special) addExtras(d, b);
    const wp = b.wheelPos,
      blk = [];
    for (const s of [1, -1])
      for (const z of [wp.zf, wp.zr])
        blk.push(new Mesh().add(cyl(wp.r * 0.97, wp.w, 18, wp.r * 0.97, 'x'), xf({ t: [s * wp.x, wp.r, z] })));
    bakeAO([b.paint, b.trim, b.glass, b.lamps], blk);
    for (const k of ['paint', 'trim']) b[k] = simplifyMesh(b[k], 0.5, 0.0011);
    const tri = (m) => m.i.length / 3;
    const T0 = ['paint', 'trim', 'glass', 'lamps'].reduce((s, k) => s + tri(b[k]), 0);
    const meta = {
      wheel: { ...wp, type: d.wheel },
      driver: b.driver,
      cab: b.cab || undefined,
      top: d.top || undefined,
      stripe: d.stripe ? 1 : 0,
      bounds: d.special
        ? [0.93, 1.5, 1.8, -1.68]
        : [Math.max(...d.plan.map((p) => p[1])) + (d.flare ? Math.max(...d.flare) : 0), 0, d.zF + d.cap?.[0], d.zR - d.cap?.[1]],
    };
    W.put(`${id}_0_paint`, b.paint, 'paint', meta);
    W.put(`${id}_0_trim`, b.trim, 'trim');
    W.put(`${id}_0_glass`, b.glass, 'glass');
    W.put(`${id}_0_lamps`, b.lamps, 'lamps');
    const g1 = simplifyMesh(b.glass, 0.35, 0.02);
    const r1 = {};
    for (const k of ['paint', 'trim', 'lamps'])
      r1[k] = simplifyMesh(b[k], k === 'paint' ? 0.24 : 0.16, k === 'lamps' ? 0.02 : 0.012);
    W.put(`${id}_1_paint`, r1.paint, 'paint');
    W.put(`${id}_1_trim`, r1.trim, 'trim');
    W.put(`${id}_1_glass`, g1, 'glass');
    W.put(`${id}_1_lamps`, r1.lamps, 'lamps');
    const r2 = {};
    for (const k of ['paint', 'trim', 'glass', 'lamps']) r2[k] = simplifyMesh(b[k], k === 'paint' ? 0.035 : 0.02, 0.09);
    W.put(`${id}_2_paint`, r2.paint, 'paint');
    const t2 = new Mesh();
    t2.ao = [];
    for (const k of ['trim', 'glass']) {
      const m = r2[k];
      if (k === 'glass') m.paint('#0d1114', 0.12, 0.3);
      t2.add(m);
      t2.ao.push(...m.ao);
    }
    W.put(`${id}_2_trim`, t2, 'trim');
    W.put(`${id}_2_lamps`, r2.lamps, 'lamps');
    const s = (r) => Object.values(r).reduce((q, m) => q + tri(m), 0);
    console.log(
      id.padEnd(12),
      'LOD0',
      String(T0).padStart(6),
      'LOD1',
      String(s(r1) + tri(g1)).padStart(5),
      'LOD2',
      String(s(r2)).padStart(5),
      `${Date.now() - t0} ms`,
    );
    tot += T0;
  }
  for (const [id, w] of Object.entries(wheels)) {
    const a = buildWheel(w, 0),
      c = buildWheel(w, 1);
    bakeAO([a], [], { rays: 24, dist: 0.8, floor: false });
    bakeAO([c], [], { rays: 16, dist: 0.8, floor: false });
    const c2 = simplifyMesh(c, 0.5, 0.05);
    W.put(`wheel_${id}_0`, a, 'trim');
    W.put(`wheel_${id}_1`, c2, 'trim');
  }
  fs.mkdirSync(path.join(src, 'assets'), { recursive: true });
  const size = await W.save(process.argv[4] || path.join(src, 'assets/cars.glb'));
  console.log(`cars.glb ${(size / 1024).toFixed(0)} KB, ${tot} LOD0 triangles, ${Date.now() - t0} ms`);
}
