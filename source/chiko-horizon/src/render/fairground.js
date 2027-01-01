// What the visitors of the fair walk on: wood chips, lawn, planks, straw and one very large painted sun. Drawn in meters, with worn edges.
import * as THREE from 'three';
import { enhance, NOISE_GLSL } from './shared.js';

/** Kinds of ground. */
export const FLOOR = { chips: 1, lawn: 2, planks: 3, sun: 4, straw: 5, dust: 6, stripes: 7 };
/**
 * @param patches [{ kind, u0, v0, u1, v1, soft, at }] in the directions of the fair. soft = meters over which the edge wears off.
 * @param town the fair, for its place and turn. @param y height of the ground
 */
export function fairground(patches, town, y) {
  const pos = [],
    uv = [],
    box = [],
    kind = [],
    idx = [],
    c = Math.cos(town.rot),
    s = Math.sin(town.rot);
  patches.forEach((p, i) => {
    const o = pos.length / 3;
    for (const [u, v] of [
      [p.u0, p.v0],
      [p.u1, p.v0],
      [p.u1, p.v1],
      [p.u0, p.v1],
    ]) {
      pos.push(town.x + u * c - v * s, y + 0.035 + i * 0.0006, town.z + u * s + v * c);
      uv.push(u - (p.at?.[0] ?? 0), v - (p.at?.[1] ?? 0));
      const hu = (p.u1 - p.u0) / 2,
        hv = (p.v1 - p.v0) / 2;
      box.push(u - (p.u0 + p.u1) / 2, v - (p.v0 + p.v1) / 2, hu, hv);
      kind.push(p.kind, p.soft ?? 2.4);
    }
    idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('aP', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(box, 4));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 2));
  g.setIndex(idx);
  const mat = enhance(
    new THREE.MeshLambertMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }),
    {
      vPars: 'attribute vec2 aP, aK; attribute vec4 aB; varying vec2 vP, vK; varying vec4 vB;',
      vTransform: 'vP = aP; vK = aK; vB = aB;',
      fPars: `varying vec2 vP, vK; varying vec4 vB; ${NOISE_GLSL}`,
      fColor: /* glsl */ `
      vec2 q = vP; float n1 = vnoise(q * .23), n2 = vnoise(q * 1.7), n3 = vnoise(q * 9.0), px = max(fwidth(q.x), fwidth(q.y)), near = clamp(1.0 - px * 3.0, 0.0, 1.0); vec3 col = vec3(.5); float wear = 0.0;
      if (vK.x < 1.5) { vec2 r = mat2(.8, .6, -.6, .8) * q; float ch = vnoise(vec2(r.x * 14.0, r.y * 42.0)) * .6 + vnoise(vec2(q.x * 40.0, q.y * 13.0)) * .4; col = mix(vec3(.34, .19, .085), vec3(.62, .4, .2), mix(.5, ch, near)) * (.82 + n1 * .34); wear = .12; }
      else if (vK.x < 2.5) { float m = step(.5, fract(q.x / 4.2)); col = mix(vec3(.085, .19, .045), vec3(.12, .25, .06), m) * (.75 + n1 * .4 + (n3 - .5) * .5 * near); col = mix(col, vec3(.42, .26, .12), smoothstep(.56, .82, n1 * .6 + n2 * .45)); wear = .2; }
      else if (vK.x < 3.5) { float i = floor(q.y / .3), h = h11(i * 3.7), e = abs(fract(q.y / .3) - .5) * 2.0; col = mix(vec3(.3, .17, .085), vec3(.44, .27, .14), h) * (.8 + .3 * vnoise(vec2(q.x * .9 + h * 30.0, q.y * 9.0))); col *= 1.0 - smoothstep(.86, .98, e) * .6 * near; col *= 1.0 - step(.985, fract(q.x / 3.0 + h * 3.0)) * .5 * near; wear = .02; }
      else if (vK.x < 4.5) { float r = length(q), a = atan(q.x, -q.y), k = floor(a / 6.2831853 * 24.0 + .5), w = abs(fract(a / 6.2831853 * 24.0 + .5) - .5) * 2.0; vec3 cr = vec3(.6, .5, .34), pk = vec3(.52, .1, .2), gd = vec3(.62, .29, .025); float odd = mod(k + 24.0, 2.0); col = mix(cr, mod(k + 24.0, 4.0) < 1.5 ? pk : gd, 1.0 - odd); float ring = step(9.4, r) * step(r, 10.6) + step(20.6, r) * step(r, 21.2); col = mix(col, vec3(.05, .09, .2), ring); if (r > 21.2) col = mix(mod(floor(q.x / 1.6) + floor(q.y / 1.6), 2.0) < .5 ? cr : vec3(.05, .09, .2), col, smoothstep(26.0, 24.0, r) * 0.0); if (r > 23.6) discard; col *= .84 + n1 * .24; wear = .32; }
      else if (vK.x < 5.5) { vec2 r = mat2(.5, .87, -.87, .5) * q; float ch = vnoise(vec2(r.x * 5.0, r.y * 48.0)) * .5 + vnoise(vec2(q.x * 46.0, q.y * 6.0)) * .5; col = mix(vec3(.5, .33, .1), vec3(.86, .66, .3), mix(.5, ch, near)) * (.85 + n1 * .25); wear = .3; }
      else if (vK.x < 6.5) { col = mix(vec3(.52, .3, .17), vec3(.66, .42, .26), n1) * (.9 + n2 * .14); wear = .36; }
      else { float m = step(.5, fract(q.x / 5.0)); col = mix(vec3(.46, .04, .035), vec3(.6, .5, .36), m) * (.8 + n1 * .3); wear = .34; }
      vec2 d = vB.zw - abs(vB.xy); float edge = min(d.x, d.y) + (n2 - .5) * vK.y * .9 + (n3 - .5) * .5; float al = smoothstep(0.0, max(.12, vK.y * .5), edge); al *= 1.0 - smoothstep(1.0 - wear, 1.0 - wear * .35, n1 * .55 + n2 * .3 + n3 * .22) * .85;
      diffuseColor.rgb = col * mix(1.0, .55, uWet); diffuseColor.a = al;`,
      key: 'fairground',
    },
  );
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.renderOrder = 4;
  m.frustumCulled = false;
  return m;
}
