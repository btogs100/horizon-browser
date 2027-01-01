// What the visitors of the festival walk on: lawn, wood chips, straw, cobbles, tiles, a dance floor, and one very large picture painted on
// the ground. Drawn in meters, with worn edges.
import * as THREE from 'three';
import { enhance, NOISE_GLSL } from './shared.js';

/** Kinds of ground. */
export const FLOOR = {
  chips: 1,
  lawn: 2,
  planks: 3,
  straw: 4,
  dust: 5,
  stripes: 6,
  cobble: 7,
  gravel: 8,
  check: 9,
  tiles: 10,
  blooms: 11,
  asphalt: 12,
  flower: 13,
  quilt: 14,
  plate: 15,
  ginghamb: 16,
  ginghamr: 17,
};
const GLSL = /* glsl */ `
vec3 fairFloor(float kind, vec2 q, float n1, float n2, float n3, float near, float px, out float wear) {
  vec3 col = vec3(.5); wear = .1;
  if (kind < 1.5) { vec2 r = mat2(.8, .6, -.6, .8) * q; float ch = vnoise(vec2(r.x * 14.0, r.y * 42.0)) * .6 + vnoise(vec2(q.x * 40.0, q.y * 13.0)) * .4; col = mix(vec3(.34, .19, .085), vec3(.62, .4, .2), mix(.5, ch, near)) * (.82 + n1 * .34); wear = .12; }
  else if (kind < 2.5) { float m = step(.5, fract(q.x / 4.2)); col = mix(vec3(.115, .168, .045), vec3(.155, .215, .062), m) * (.75 + n1 * .4 + (n3 - .5) * .5 * near); col = mix(col, vec3(.42, .28, .14), smoothstep(.6, .86, n1 * .6 + n2 * .45)); wear = .2; }
  else if (kind < 3.5) { float i = floor(q.y / .3), h = h11(i * 3.7), e = abs(fract(q.y / .3) - .5) * 2.0; col = mix(vec3(.3, .17, .085), vec3(.44, .27, .14), h) * (.8 + .3 * vnoise(vec2(q.x * .9 + h * 30.0, q.y * 9.0))); col *= 1.0 - smoothstep(.86, .98, e) * .6 * near; col *= 1.0 - step(.985, fract(q.x / 3.0 + h * 3.0)) * .5 * near; wear = .02; }
  else if (kind < 4.5) { vec2 r = mat2(.5, .87, -.87, .5) * q; float ch = vnoise(vec2(r.x * 5.0, r.y * 48.0)) * .5 + vnoise(vec2(q.x * 46.0, q.y * 6.0)) * .5; col = mix(vec3(.5, .33, .1), vec3(.86, .66, .3), mix(.5, ch, near)) * (.85 + n1 * .25); wear = .3; }
  else if (kind < 5.5) { col = mix(vec3(.5, .33, .2), vec3(.64, .45, .29), n1) * (.9 + n2 * .14); wear = .36; }
  else if (kind < 6.5) { float m = step(.5, fract(q.x / 5.0)); col = mix(uFloorA, uFloorB, m) * (.8 + n1 * .3); wear = .3; }
  else if (kind < 7.5) { vec2 g = q / vec2(.2, .14); g.x += mod(floor(g.y), 2.0) * .5; vec2 c = floor(g), f = abs(fract(g) - .5) * 2.0; float h = h21(c), e = max(f.x, f.y); vec3 s = mix(vec3(.25, .2, .155), vec3(.43, .345, .26), h); s = mix(s, vec3(.44, .25, .165), step(.8, h21(c + 3.7)) * .8); col = mix(mix(vec3(.33, .265, .2), s, near), vec3(.15, .115, .085), smoothstep(.7, .98, e) * near) * (.84 + n1 * .3); wear = .04; }
  else if (kind < 8.5) { float ch = vnoise(q * 24.0) * .55 + vnoise(q * 57.0) * .45; col = mix(vec3(.335, .262, .185), vec3(.52, .425, .31), mix(.5, ch, near)) * (.84 + n1 * .26); wear = .16; }
  else if (kind < 9.5) { vec2 g = q / 2.4, c = floor(g), f = abs(fract(g) - .5) * 2.0; float m = mod(c.x + c.y, 2.0); col = mix(uFloorA, uFloorB, m) * (.84 + .2 * vnoise(q * vec2(.6, 1.9) + h21(c) * 20.0)); col *= 1.0 - smoothstep(1.0 - .05 - px * .8, 1.0, max(f.x, f.y)) * .45 * near; wear = .03; }
  else if (kind < 10.5) { vec2 r = mat2(.7071, .7071, -.7071, .7071) * q / .62, c = floor(r), f = abs(fract(r) - .5) * 2.0; float h = h21(c); col = mix(vec3(.5, .2, .105), vec3(.66, .32, .18), h); vec2 k = abs(fract(r + .5) - .5); float in_ = step(k.x + k.y, .2); col = mix(col, uFloorA, in_ * near); col = mix(col, vec3(.55, .46, .34), smoothstep(.9, .97, max(f.x, f.y)) * (1.0 - in_) * near) * (.84 + n1 * .28); wear = .03; }
  else if (kind < 11.5) { vec2 g = q / .42; g.x += mod(floor(g.y), 2.0) * .5; vec2 c = floor(g), o = fract(g) - .5 - (h22(c) - .5) * .5; float h = h21(c + 9.1), r = length(o), head = smoothstep(.4, .32, r); vec3 f = mix(uFloorA, uFloorB, step(.55, h)) * (.66 + .5 * smoothstep(.36, .05, r) + .1 * sin(atan(o.y, o.x) * 9.0)); vec3 leaf = mix(vec3(.05, .12, .025), vec3(.11, .21, .05), n3); col = mix(mix(leaf, mix(uFloorA, uFloorB, .45) * .8, .66), mix(leaf, f, head), near) * (.84 + n1 * .3); wear = .05; }
  else if (kind < 12.5) { col = vec3(.085, .083, .085) * (.8 + n1 * .4 + (n3 - .5) * .4 * near); wear = .08; }
  else if (kind < 13.5) { float r = length(q), a = atan(q.x, -q.y) / 6.2831853, R = 23.0; if (r > R + .6) discard; float w1 = abs(fract(a * 16.0) - .5) * 2.0, w2 = abs(fract(a * 16.0 + .5) - .5) * 2.0, w3 = abs(fract(a * 8.0) - .5) * 2.0; vec3 cr = vec3(.72, .62, .44), rd = vec3(.56, .055, .035), ye = vec3(.72, .38, .035), te = vec3(.014, .19, .175), pk = vec3(.66, .1, .23), gn = vec3(.2, .33, .04);
    col = cr; float p1 = 20.6 - w1 * w1 * 6.4, p2 = 17.4 - w2 * w2 * 5.6, p3 = 11.0 - w3 * w3 * 4.6; if (r < p1) col = mod(floor(a * 16.0 + 16.0), 2.0) < .5 ? rd : pk; if (r < p1 - 1.5) col = ye; if (r < p2) col = te; if (r < p2 - 1.4) col = gn; if (r < p3) col = cr; if (r < p3 - .8) col = rd; if (r < p3 - 2.2) col = ye; if (r < 4.6) col = te; if (r < 3.4) col = cr; float dot_ = length(vec2(abs(fract(a * 32.0) - .5) * 6.2831853 * 21.9 / 32.0, r - 21.9)); if (r > 20.9) col = mix(te, ye, step(dot_, .52)); col *= .84 + n1 * .24; wear = .2; }
  else if (kind < 14.5) { vec3 cr = vec3(.72, .64, .5), rd = vec3(.44, .07, .045), gd = vec3(.66, .36, .06), gn = vec3(.045, .15, .115), bl = vec3(.13, .28, .4); vec2 b = q / 6.0, c = floor(b), f = fract(b) - .5; vec2 ac = abs(c + .5); float k = max(ac.x, ac.y); if (k > 4.0) discard; vec2 m = (c + .5) * sign(vec2(1.0)); float up = step(0.0, f.x * sign(m.x) + f.y * sign(m.y)), dn = step(0.0, f.x * sign(m.x) - f.y * sign(m.y));
    if (k < 1.0) col = mix(gd, rd, up); else if (k < 2.0) { if (ac.x > 1.0 && ac.y > 1.0) col = mix(gd, cr, up); else col = mix(rd, cr, step(.5, ac.x > ac.y ? up : up)); } else if (k < 3.0) { if (ac.x > 2.0 && ac.y > 2.0) col = gn; else if (min(ac.x, ac.y) < 1.0) col = mix(ac.x > ac.y ? mix(rd, cr, 1.0 - dn) : mix(cr, rd, 1.0 - dn), gd, 0.0); else col = mix(cr, bl, up); } else col = mod(c.x + c.y, 2.0) < .5 ? gn : gd;
    vec2 e = abs(f) * 2.0; col *= 1.0 - smoothstep(.97, .99, max(e.x, e.y)) * .35 * near; col *= .84 + n1 * .24; wear = .2; }
  else if (kind < 15.5) { float r = length(q), a = atan(q.x, -q.y) / 6.2831853; if (r > 23.6) discard; vec3 wh = vec3(.78, .76, .68), bl = vec3(.03, .09, .34), ye = vec3(.74, .48, .08), gn = vec3(.055, .25, .1), rd = vec3(.56, .055, .035); col = wh; float w = abs(fract(a * 24.0) - .5) * 2.0, v = abs(fract(a * 12.0) - .5) * 2.0;
    if (r > 22.6) col = bl; else if (r > 21.9) col = ye; else if (r > 16.6) { float k = (r - 19.2) / 2.4, pet = smoothstep(.1, .0, abs(k) + w * .95 - .86); col = mix(wh, mod(floor(a * 24.0 + 24.0), 2.0) < .5 ? bl : gn, pet); float ber = length(vec2(v * 6.2831853 * 19.2 / 24.0, r - 19.2)); col = mix(col, rd, step(ber, .55)); } else if (r > 15.9) col = bl; else if (r > 15.4) col = ye; else if (r > 8.2) { float s = sin(a * 6.2831853 * 6.0 + r * .9); col = mix(wh, bl, smoothstep(.72, .8, s)); col = mix(col, gn, smoothstep(.72, .8, -s) * .9); } else if (r > 7.5) col = ye; else if (r > 7.0) col = bl; else { float p = 6.0 - v * v * 3.4; col = r < p ? ye : wh; if (r < p - 1.0) col = rd; if (r < 1.9) col = bl; }
    col *= .86 + n1 * .2; wear = .12; }
  else { vec2 g = mod(floor(q / .9), 2.0), t = abs(fract(q * 5.0) - .5) * 2.0; vec3 c = kind < 16.5 ? vec3(.035, .1, .36) : vec3(.56, .045, .03); col = mix(vec3(.76, .73, .64), c, mix((g.x + g.y) * .5, .5, clamp(px * .6 - .2, 0.0, .85))) * (.9 + (t.x * t.y - .25) * .22 * near) * (.84 + n1 * .24); wear = .1; }
  return col;
}`;
/**
 * @param patches [{ kind, u0, v0, u1, v1, soft, at }] in the directions of the festival. soft = meters over which the edge wears off.
 * @param T { x, z, rot } place and turn of the festival. @param y height of the ground. @param colors two linear colors of the painted kinds
 */
export function fairground(patches, T, y, colors) {
  const pos = [],
    uv = [],
    box = [],
    kind = [],
    idx = [],
    c = Math.cos(T.rot),
    s = Math.sin(T.rot);
  patches.forEach((p, i) => {
    const o = pos.length / 3;
    for (const [u, v] of [
      [p.u0, p.v0],
      [p.u1, p.v0],
      [p.u1, p.v1],
      [p.u0, p.v1],
    ]) {
      pos.push(T.x + u * c - v * s, y + 0.035 + i * 0.0006, T.z + u * s + v * c);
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
      uniforms: { uFloorA: { value: new THREE.Vector3(...colors[0]) }, uFloorB: { value: new THREE.Vector3(...colors[1]) } },
      fPars: `varying vec2 vP, vK; varying vec4 vB; uniform vec3 uFloorA, uFloorB; ${NOISE_GLSL}${GLSL}`,
      fColor: /* glsl */ `
      vec2 q = vP; float n1 = vnoise(q * .23), n2 = vnoise(q * 1.7), n3 = vnoise(q * 9.0), px = max(fwidth(q.x), fwidth(q.y)), near = clamp(1.0 - px * 3.0, 0.0, 1.0), wear; vec3 col = fairFloor(vK.x, q, n1, n2, n3, near, px, wear);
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
