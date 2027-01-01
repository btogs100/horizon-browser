// Takes finished models out of props.glb, so that the festival can show hundreds of them: here they get a third level of detail.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Mesh } from './kit.mjs';

/** @returns { id: Mesh } */
export async function fromProps(file, ids) {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }),
    doc = await io.read(file),
    out = {};
  for (const node of doc.getRoot().listNodes()) {
    const id = ids.find((q) => node.getName() === `${q}_0`);
    if (!id) continue;
    const m = (out[id] = new Mesh()),
      prim = node.getMesh().listPrimitives()[0],
      [pos, nor, col, uv] = ['POSITION', 'NORMAL', 'COLOR_0', 'TEXCOORD_0'].map((a) => prim.getAttribute(a)),
      // positions are packed; the node holds the way back
      W = node.getWorldMatrix(),
      e = [];
    for (let k = 0; k < pos.getCount(); k++) {
      const [x, y, z] = pos.getElement(k, e);
      const p = [0, 1, 2].map((i) => W[i] * x + W[4 + i] * y + W[8 + i] * z + W[12 + i]),
        n = nor.getElement(k, []),
        l = Math.hypot(...n) || 1,
        c = col.getElement(k, []);
      m.vert(
        p,
        n.map((q) => q / l),
        [c[0] ** 2, c[1] ** 2, c[2] ** 2],
        uv.getElement(k, []).slice(0, 2),
      );
    }
    m.i = [...prim.getIndices().getArray()];
  }
  for (const id of ids) if (!out[id]) throw new Error(`${id} is not in ${file}`);
  return out;
}
