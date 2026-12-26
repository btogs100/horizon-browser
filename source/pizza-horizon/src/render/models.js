// Loads a compressed .glb and returns its meshes by node name, as plain float geometry in model space.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

async function bytes(url) {
  if (!url.startsWith('data:')) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`could not load ${url} (${r.status})`);
    return r.arrayBuffer();
  }
  // Single-file builds carry the model inside the page. Decoding by hand works even where data: requests are blocked.
  const s = atob(url.slice(url.indexOf(',') + 1));
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  if (!url.startsWith('data:application/gzip')) return b.buffer;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

let decoder;
/** The WebAssembly decoder is much faster; the plain JS one covers pages whose security policy forbids WebAssembly. */
async function getDecoder() {
  if (decoder) return decoder;
  try {
    const m = await import('meshoptimizer/decoder');
    await m.MeshoptDecoder.ready;
    if (!m.MeshoptDecoder.supported) throw new Error('no wasm');
    decoder = m.MeshoptDecoder;
  } catch (e) {
    const m = await import('../vendor/meshopt-decoder-js.js');
    decoder = m.MeshoptDecoder;
  }
  return decoder;
}

/** @returns {Promise<Map<string, {geo: THREE.BufferGeometry, data: object}>>} */
export async function loadModels(url) {
  const [buf, dec] = await Promise.all([bytes(url), getDecoder()]);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(dec);
  const gltf = await new Promise((ok, no) => loader.parse(buf, '', ok, no));
  const out = new Map();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.geometry,
      n = src.attributes.position.count,
      p = new Float32Array(n * 3),
      v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(o.matrixWorld);
      p[i * 3] = v.x;
      p[i * 3 + 1] = v.y;
      p[i * 3 + 2] = v.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', src.attributes.normal);
    if (src.attributes.color) g.setAttribute('color', src.attributes.color);
    if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv);
    g.setIndex(src.index);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    out.set(o.name, { geo: g, data: o.userData || {} });
  });
  return out;
}
