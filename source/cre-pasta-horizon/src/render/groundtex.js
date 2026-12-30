// Ground textures, painted on the GPU at load time: 15 tiling layers of albedo + height and normal + roughness.
import * as THREE from 'three';
import { NOISE_GLSL, blit, passMat } from './shared.js';

export const GROUND = {
  sand: 0,
  desert: 1,
  dry: 2,
  grass: 3,
  duff: 4,
  alpine: 5,
  rock: 6,
  redrock: 7,
  asphalt: 8,
  cobble: 9,
  slab: 10,
  dirt: 11,
  snow: 12,
  ice: 13,
  ballast: 14,
};
const N = 15;

const PAINT = /* glsl */ `
varying vec2 vUv; uniform float uL; ${NOISE_GLSL}
vec3 C(float r, float g, float b) { return vec3(r, g, b); }
void main() {
  vec2 p = vUv; float h = 0.5; vec3 c = vec3(0.5); int L = int(uL + 0.5); float n1 = pfbm(p * 4., 4., 6), n2 = pfbm(p * 16. + 3.7, 16., 5), n3 = pn(p * 128., 128.), gr = h21(floor(p * 1024.));
  if (L == 0) { // sand: wind ripples and grain
    float w = pfbm(p * 3., 3., 4); float r = sin((p.y * 26. + w * 5.5 + pn(p * 6., 6.) * 1.2) * 6.2831); h = .5 + r * .16 * (.55 + n1) + n2 * .25 + (gr - .5) * .05; c = mix(C(.60,.47,.30), C(.80,.68,.48), clamp(h + n1 * .4, 0., 1.)); c *= .94 + gr * .1; vec3 q = pw(p * 24., 24., 1.); c = mix(c, C(.42,.34,.25), smoothstep(.09, .05, q.x) * step(.82, q.z) * .8);
  } else if (L == 1) { // pale, stony soil between the herbs: clay, chalk and chips of limestone
    vec3 q = pw(p * 7. + n1 * .7, 7., .95); float crack = smoothstep(.0, .06, q.y - q.x); vec3 s = pw(p * 40., 40., 1.), t = pw(p * 90., 90., 1.); float peb = smoothstep(.36, .12, s.x) * step(.62, s.z), chip = smoothstep(.4, .14, t.x) * step(.6, t.z); h = .42 + crack * .05 + n2 * .34 + peb * .32 + chip * .1; c = mix(C(.36,.255,.155), C(.62,.49,.335), clamp(.5 + n1 * 1.1 + n2 * 1.0, 0., 1.)); c *= mix(.82, 1., crack); c = mix(c, mix(C(.56,.50,.41), C(.82,.77,.67), t.z), chip * .6); c = mix(c, mix(C(.58,.53,.45), C(.86,.82,.73), s.z), peb * .9); c = mix(c, C(.27,.27,.12), smoothstep(.12, .4, pfbm(p * 6. + 2., 6., 4)) * .45); c *= .93 + gr * .1;
  } else if (L == 2) { // grass in high summer: straw-gold stems with green still at the roots
    vec2 q = p * vec2(120., 15.); float st = pn(q + n1 * 7., 120.) + .6 * pn(p.yx * vec2(130., 18.) + n2 * 6., 130.); float cl = pfbm(p * 7., 7., 4); h = .45 + st * .42 + cl * .35; c = mix(C(.27,.205,.075), C(.64,.505,.235), clamp(.5 + st * .8 + cl * .6, 0., 1.)); c = mix(c, C(.44,.345,.205), smoothstep(.12, -.22, cl) * .5); c = mix(c, C(.26,.285,.09), smoothstep(.08, .4, pfbm(p * 5. + 9., 5., 3)) * .6);
  } else if (L == 3) { // meadow: fresh green, clover, and small white flowers
    float st = pn(p * vec2(140., 30.) + n1 * 9., 140.) + .7 * pn(p.yx * vec2(120., 26.) + n2 * 8. + 3., 120.); float cl = pfbm(p * 8., 8., 4); h = .5 + st * .4 + cl * .3; c = mix(C(.10,.125,.04), C(.325,.375,.14), clamp(.46 + st * .95 + cl * .9, 0., 1.)); c = mix(c, C(.50,.45,.20), smoothstep(-.05, .36, n1) * .55); vec3 q = pw(p * 30., 30., 1.); c = mix(c, C(.85,.83,.72), smoothstep(.09, .045, q.x) * step(.92, q.z));
  } else if (L == 4) { // under the trees: brown leaves, moss and burrs
    float nd = pn(p * vec2(150., 34.) + n1 * 12., 150.) + pn(p.yx * vec2(140., 30.) + n2 * 9. + 5., 140.); vec3 cc = mix(C(.12,.085,.045), C(.29,.205,.11), clamp(.5 + nd * .7 + n2, 0., 1.)); float hh = .3 + nd * .16; for (int k = 0; k < 3; k++) { float fk = float(k), pr = 26. + fk * 9.; vec3 q = pw(p * pr + fk * 3.3 + n2 * .3, pr, 1.); float leaf = smoothstep(.32, .22, q.x) * step(.46 + .12 * fk - n1 * .5, q.z); vec3 lc = mix(C(.36,.235,.11), C(.50,.345,.17), fract(q.z * 7.)); lc = mix(lc, C(.26,.30,.09), step(.72, fract(q.z * 13.))); cc = mix(cc, lc * (.74 + .4 * smoothstep(.28, .02, q.x)), leaf); hh = max(hh, leaf * (.52 + fk * .06)); } h = .2 + hh * .8 + n2 * .16; c = mix(cc, C(.13,.19,.05), smoothstep(.06, .36, n1) * .7);
  } else if (L == 5) { // alpine gravel and ash
    vec3 a = pw(p * 22., 22., 1.), b = pw(p * 56., 56., 1.); float s1 = smoothstep(.5, .1, a.x) * step(.45, a.z), s2 = smoothstep(.5, .15, b.x); h = .3 + s1 * .4 + s2 * .18 + n2 * .3; c = mix(C(.17,.155,.14), C(.40,.375,.345), clamp(.3 + s1 * .5 * a.z + s2 * .3 * b.z + n1 * .6, 0., 1.)); c *= .92 + gr * .12;
  } else if (L == 6 || L == 7) { // rock: folded layers and fractures
    float w = pfbm(p * 5., 5., 5); float f1 = 1. - abs(pfbm(p * vec2(3., 6.) + w * 1.3, 6., 6)) * 2.6; vec3 q = pw(p * vec2(7.) + w * .9, 7., 1.); float cr = smoothstep(.0, .07, q.y - q.x); h = .3 + f1 * .42 + cr * .16 + n2 * .28; float v = clamp(.45 + (f1 - .6) * .8 + n2 * .8 + (q.z - .5) * .25, 0., 1.); c = L == 6 ? mix(C(.25,.23,.20), C(.62,.58,.51), v) : mix(C(.50,.45,.36), C(.93,.89,.80), v); c *= mix(.76, 1., cr) * (.95 + gr * .07); if (L == 6) c = mix(c, C(.24,.28,.14), smoothstep(.12, .38, n1) * .4);
  } else if (L == 8) { // asphalt: aggregate, tar, faint wear
    vec3 a = pw(p * 90., 90., 1.); float s = smoothstep(.55, .2, a.x); h = .45 + s * .22 * a.z + n2 * .16 + (gr - .5) * .08; c = vec3(mix(.085, .21, clamp(s * a.z * .8 + .25 + n1 * .5, 0., 1.))) * C(1.02, 1., .97); vec3 q = pw(p * 3. + pfbm(p * 12., 12., 3) * .8, 3., 1.); float cr = smoothstep(.012, .0, q.y - q.x) * smoothstep(-.05, .3, n1); c *= 1. - cr * .55; h -= cr * .2; c *= .9 + gr * .2;
  } else if (L == 9) { // river-stone cobbles set in sand
    vec2 g = p * 14.; g.x += mod(floor(g.y), 2.) * .5; vec3 q = pw(p * 15., 15., .62); float d = q.y - q.x; float st = smoothstep(.04, .3, d); h = .12 + st * .62 * (.8 + q.z * .3) + n2 * .16; c = mix(C(.17,.15,.12), mix(C(.29,.27,.25), C(.52,.46,.39), q.z), st); c *= .86 + n2 * .5 + gr * .06;
  } else if (L == 10) { // clay and stone paving
    vec2 g = p * 8.; float row = floor(g.y); g.x += mod(row, 2.) * .5; vec2 f = fract(g), id = mod(floor(g), 8.); vec2 e = min(f, 1. - f); float m = smoothstep(.012, .05, min(e.x, e.y)); float r = h21(id + 3.1); h = .3 + m * .3 + n2 * .16 + r * .05; c = mix(C(.22,.19,.16), mix(C(.45,.37,.30), C(.58,.50,.41), r), m); c *= .84 + n1 * .5 + n2 * .35 + gr * .05;
  } else if (L == 11) { // white road: rolled limestone gravel, dusty in summer
    vec3 s = pw(p * 34., 34., 1.); float peb = smoothstep(.36, .1, s.x) * step(.74, s.z); h = .42 + n2 * .4 + peb * .28 + n1 * .2; c = mix(C(.36,.30,.22), C(.64,.565,.45), clamp(.5 + n1 * 1.0 + n2 * 1.1, 0., 1.)); vec3 s2 = pw(p * 80., 80., 1.); float p2 = smoothstep(.4, .1, s2.x) * step(.5, s2.z); c = mix(c, mix(C(.36,.32,.27), C(.68,.63,.54), s2.z), p2 * .6); h += p2 * .12; c = mix(c, C(.72,.68,.60), peb * .8); c *= .92 + gr * .12;
  } else if (L == 12) { // wind-packed snow
    float w = pfbm(p * 3., 3., 4), d = pfbm(p * vec2(5., 14.) + w * 2.2, 14., 5); h = .5 + d * .5 + n2 * .16 + w * .3; c = mix(C(.74,.80,.90), C(.95,.965,.985), clamp(.52 + d * 1.0 + n2 * .6, 0., 1.)); c += (step(.985, gr) * .1); c *= .97 + gr * .035;
  } else if (L == 13) { // lake ice: dark glass, white seams, trapped bubbles, swept snow
    float w = pfbm(p * 4., 4., 5); vec3 q = pw(p * 5. + w * .55, 5., 1.), q2 = pw(p * 13. + w * .9 + 2., 13., 1.); float cr = smoothstep(.035, .0, q.y - q.x) + smoothstep(.018, .0, q2.y - q2.x) * .55; vec3 b = pw(p * 60., 60., 1.); float bub = smoothstep(.2, .1, b.x) * step(.9, b.z) * smoothstep(-.05, .2, n1); h = .5 + cr * .06 + n2 * .03; c = mix(C(.10,.20,.27), C(.27,.42,.50), clamp(.5 + w * 1.5, 0., 1.)); c = mix(c, C(.80,.88,.93), clamp(cr * .8 + bub * .7, 0., 1.)); float sw = smoothstep(.08, .34, pfbm(p * vec2(3., 7.) + 4., 7., 4)); c = mix(c, C(.86,.91,.95), sw * .8); h += sw * .1;
  } else if (L == 14) { // railway ballast: broken gray stone
    vec3 a = pw(p * 26., 26., 1.), b = pw(p * 58., 58., 1.); float e = a.y - a.x; h = .25 + smoothstep(0., .3, e) * .5 + b.z * .1; c = mix(C(.13,.12,.115), mix(C(.27,.255,.245), C(.52,.49,.46), a.z), smoothstep(.02, .22, e)); c *= .84 + n2 * .5 + gr * .14; c = mix(c, C(.36,.25,.17), smoothstep(.1, .4, n1) * .4);
  }
  gl_FragColor = vec4(max(c, 0.), clamp(h, 0., 1.));
}`;

export function makeGround(renderer, size) {
  const opt = {
    type: THREE.HalfFloatType,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    depthBuffer: false,
  };
  const tmp = new THREE.WebGLRenderTarget(size, size, opt);
  const arr = () => {
    const t = new THREE.WebGLArrayRenderTarget(size, size, N, {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearMipmapLinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      generateMipmaps: false,
      depthBuffer: false,
    });
    t.texture.anisotropy = 8;
    return t;
  };
  const A = arr(),
    B = arr();
  const paint = passMat(PAINT, { uL: { value: 0 } });
  const copy = passMat(
    'varying vec2 vUv; uniform sampler2D t; void main() { vec4 c = texture2D(t, vUv); gl_FragColor = vec4(sqrt(c.rgb), c.a); }',
    { t: { value: tmp.texture } },
  );
  const nrm = passMat(
    `varying vec2 vUv; uniform sampler2D t; uniform float px, k, rough; float H(vec2 o) { return texture2D(t, vUv + o * px).a; } void main() { float c = H(vec2(0)); vec2 d = vec2(H(vec2(1, 0)) - H(vec2(-1, 0)), H(vec2(0, 1)) - H(vec2(0, -1))) * k; vec3 n = normalize(vec3(-d, 1.)); float ao = clamp(1. - (H(vec2(3, 0)) + H(vec2(-3, 0)) + H(vec2(0, 3)) + H(vec2(0, -3)) - 4. * c) * 1.1, .35, 1.); gl_FragColor = vec4(n.xy * .5 + .5, clamp(rough + (c - .5) * .25, 0., 1.), ao); }`,
    { t: { value: tmp.texture }, px: { value: 1 / size }, k: { value: 1 }, rough: { value: 0.9 } },
  );
  const K = [2.6, 4.2, 4.2, 4.2, 5, 5, 7, 7, 2.6, 6, 4, 4, 2.4, 1.2, 7],
    R = [0.95, 0.95, 1, 1, 0.9, 0.95, 0.88, 0.9, 0.86, 0.72, 0.8, 0.95, 0.9, 0.3, 0.95];
  for (let i = 0; i < N; i++) {
    const last = i === N - 1;
    A.texture.generateMipmaps = B.texture.generateMipmaps = last;
    paint.uniforms.uL.value = i;
    blit(renderer, paint, tmp);
    blit(renderer, copy, A, i);
    nrm.uniforms.k.value = (K[i] * size) / 1024;
    nrm.uniforms.rough.value = R[i];
    blit(renderer, nrm, B, i);
  }
  paint.dispose();
  copy.dispose();
  nrm.dispose();
  tmp.dispose();
  return {
    albedo: A.texture,
    normal: B.texture,
    dispose() {
      A.dispose();
      B.dispose();
    },
  };
}

/** Small tiling noise: r = soft fbm, g = billowy cloud, b = fine, a = Worley. */
export function makeNoise(renderer, size = 512) {
  const t = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.UnsignedByteType,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
  });
  const m = passMat(
    `varying vec2 vUv; ${NOISE_GLSL} void main() { vec2 p = vUv; float a = pfbm(p * 6., 6., 7) * .9 + .5; float w = 0., am = .55, pr = 6.; for (int i = 0; i < 4; i++) { w += am * (1. - pw(p * pr, pr, 1.).x); am *= .5; pr *= 2.; } float cl = clamp(w * 1.15 - .28 + (a - .5) * .8, 0., 1.); gl_FragColor = vec4(a, cl, pfbm(p * 40., 40., 4) + .5, 1. - pw(p * 16., 16., 1.).x); }`,
  );
  blit(renderer, m, t);
  m.dispose();
  t.texture.anisotropy = 4;
  return t.texture;
}
