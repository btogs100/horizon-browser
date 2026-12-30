// Uniforms and shader code shared by every material: sky color, aerial fog, ambient, wetness, town lights, wind.
import * as THREE from 'three';
import { SNOW_GLSL, OFF } from '../world/snow.js';

export const U = {
  uTime: { value: 0 },
  uCam: { value: new THREE.Vector3() },
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
  uSunCol: { value: new THREE.Color(1, 1, 1) },
  uLightDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
  uZen: { value: new THREE.Color(0.1, 0.25, 0.6) },
  uHor: { value: new THREE.Color(0.7, 0.75, 0.8) },
  uGlow: { value: new THREE.Color(1, 0.8, 0.5) },
  uAmbS: { value: new THREE.Color(1, 1, 1) },
  uAmbG: { value: new THREE.Color(0.4, 0.3, 0.2) },
  uFog: { value: new THREE.Vector4(0.00012, 0.0022, 0, 0) },
  /** Height that ground fog lies on; follows the camera, so there is fog in the mountains too. */
  uFogY: { value: 0 },
  uDust: { value: new THREE.Color(0.6, 0.45, 0.3) },
  uWet: { value: 0 },
  uNight: { value: 0 },
  uWind: { value: new THREE.Vector4(1, 0, 0.4, 0) },
  uRain: { value: 0 },
  /** x = altitude of the snow line, y = fresh snow on the ground (0..1). uFlakes = how hard it snows where the camera is. */
  uSnow: { value: new THREE.Vector4(OFF, 0, 0, 0) },
  uSnowMap: { value: null },
  uFlakes: { value: 0 },
  /** Distance at which single trees stop being drawn and the ground turns forest-colored. */
  uWoods: { value: 1900 },
  uHeight: { value: null },
  uNrm: { value: null },
  uSplatA: { value: null },
  uSplatB: { value: null },
  /** Crop, row direction, shade and cover of the fields, see world/fields.js. */
  uFields: { value: null },
  uNightMap: { value: null },
  uWorld: { value: new THREE.Vector4(-4096, 8192, 4, 2048) },
  uGA: { value: null },
  uGN: { value: null },
  uNoise: { value: null },
  uCanopy: { value: null },
  uPlayer: { value: new THREE.Vector4(0, 0, 0, 0) },
  uHP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
  uHD: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, 1)) },
};

export const SKY_GLSL = /* glsl */ `
uniform vec3 uSunDir, uSunCol, uZen, uHor, uGlow, uAmbS, uAmbG, uCam, uDust; uniform vec4 uFog, uWind, uWorld; uniform float uTime, uWet, uNight, uRain, uFogY;
vec3 skyBase(vec3 d) {
  float h = max(d.y, 0.0), mu = max(dot(d, uSunDir), 0.0);
  vec3 c = mix(uHor, uZen, 1.0 - exp(-h * 4.2)); c = mix(c, uZen * 0.86, smoothstep(0.35, 1.0, h) * 0.5);
  float g = pow(mu, 5.0) * 0.45 + pow(mu, 48.0) * 0.8; c += uGlow * g * exp(-h * 3.6);
  c = mix(c, uDust * (uHor.g + 0.12), uFog.z * exp(-h * 2.2)); return c;
}
/** Color a surface fades to at distance: the sky behind it, sampled just above the horizon. */
vec4 airFog(vec3 p) {
  vec3 v = p - uCam; float dist = length(v); v /= max(dist, 0.01); float k = uFog.y, a = exp(-max(uCam.y, 0.0) * k), dy = max(p.y, 0.0) - max(uCam.y, 0.0); float od = abs(dy) < 1.0 ? a : a * (1.0 - exp(-dy * k)) / (dy * k);
  float f = 1.0 - exp(-pow(dist * uFog.x * od, 1.18)); float low = exp(-max(p.y - uFogY - 2.0, 0.0) * 0.035) * uFog.w; f = max(f, low * (1.0 - exp(-dist * 0.0115))); return vec4(skyBase(normalize(vec3(v.x, max(v.y, 0.0) * 0.6 + 0.035, v.z))), clamp(f, 0.0, 1.0));
}
vec3 skyAmbient(vec3 n) { float t = n.y * 0.5 + 0.5; return mix(uAmbG, uAmbS, t) + uGlow * 0.16 * max(dot(n, normalize(vec3(uSunDir.x, 0.15, uSunDir.z))), 0.0); }
`;

const FRAG_COMMON = /* glsl */ `
varying vec3 vWPos;
${SKY_GLSL}
uniform highp sampler2D uHeight; uniform sampler2D uNightMap;
${SNOW_GLSL}
float groundY(vec2 xz) { ivec2 q = ivec2(clamp((xz - uWorld.x) / uWorld.z + 0.5, vec2(0.0), vec2(uWorld.w - 1.0))); return texelFetch(uHeight, q, 0).r; }
uniform vec4 uHP[4]; uniform vec3 uHD[4];
/** Headlamp beams of the four nearest cars. */
vec3 headLight(vec3 p, vec3 n) { vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { if (uHP[i].w < 0.01) continue; vec3 d = p - uHP[i].xyz; float l = length(d); if (l > 190.0) continue; d /= max(l, 0.1); float c = dot(d, uHD[i]); if (c < 0.74) continue; float k = smoothstep(0.75, 0.97, c) * 0.3 + smoothstep(0.93, 0.997, c), nd = dot(n, -d); s += vec3(1.0, 0.92, 0.78) * k * uHP[i].w * (smoothstep(-0.12, 0.05, nd) * 0.3 + 0.7 * max(nd, 0.0)) * smoothstep(0.0, 2.2, l) / (1.0 + l * 0.03 + l * l * 0.0012); } return s * 1.25 / (1.0 + s.r * 0.1); } // the ceiling keeps a queue of cars from burning out
vec3 townLight(vec3 p, vec3 n) { vec3 hl = headLight(p, n); if (uNight < 0.02) return hl; vec3 l = texture2D(uNightMap, (p.xz - uWorld.x) / uWorld.y).rgb; if (l.r + l.g + l.b < 0.004) return hl; float h = max(p.y - groundY(p.xz), 0.0); l *= l; l *= 21.0 / (1.0 + 2.4 * max(l.r, max(l.g, l.b))); return hl + l * uNight * exp(-h * h * 0.012) * (0.62 + 0.38 * n.y); }
`;

let compiled = 0;
/**
 * Adds the shared lighting model to a built-in material.
 * opts: { uniforms, vPars, vTransform (after begin_vertex), vNormal (after beginnormal_vertex), fPars, fMap (replaces map_fragment), fNormal (after normal maps), fLight (after lights), fEnd (before fog), ao, ambient: false, fog: false, defines }
 */
export function enhance(mat, o = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    let v = s.vertexShader,
      f = s.fragmentShader;
    v = v.replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\n${o.vPars || ''}`);
    if (o.vNormal) v = v.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vNormal}`);
    if (o.vTransform) v = v.replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vTransform}`);
    v = v.replace(
      '#include <fog_vertex>',
      `{ vec4 wp_ = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp_ = instanceMatrix * wp_;
      #endif
      vWPos = (modelMatrix * wp_).xyz; }`,
    );
    if (o.vProject) v = v.replace('#include <project_vertex>', o.vProject);
    f = f.replace('#include <common>', `#include <common>\n${FRAG_COMMON}\n${o.fPars || ''}`);
    if (o.fMap) f = f.replace('#include <map_fragment>', o.fMap);
    if (o.fColor) f = f.replace('#include <color_fragment>', o.fColor);
    if (o.fNormal) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.fNormal}`);
    if (o.fRough) f = f.replace('#include <roughnessmap_fragment>', o.fRough);
    if (o.fMetal) f = f.replace('#include <metalnessmap_fragment>', o.fMetal);
    if (o.fEmissive) f = f.replace('#include <emissivemap_fragment>', o.fEmissive);
    if (o.ambient !== false)
      f = f.replace(
        '#include <lights_fragment_maps>',
        `{ vec3 wN_ = inverseTransformDirection(geometryNormal, viewMatrix); irradiance += skyAmbient(wN_) * ${o.ao || '1.0'}; irradiance += townLight(vWPos, wN_) ; }\n#include <lights_fragment_maps>`,
      );
    else
      f = f.replace(
        '#include <lights_fragment_maps>',
        `{ vec3 wN_ = inverseTransformDirection(geometryNormal, viewMatrix); irradiance += townLight(vWPos, wN_); }\n#include <lights_fragment_maps>`,
      );
    if (o.fOut) f = f.replace('#include <opaque_fragment>', `${o.fOut}\n#include <opaque_fragment>`);
    f = f.replace(
      '#include <fog_fragment>',
      o.fog === false ? '' : '{ vec4 fg_ = airFog(vWPos); gl_FragColor.rgb = mix(gl_FragColor.rgb, fg_.rgb, fg_.a); }',
    );
    s.vertexShader = v;
    s.fragmentShader = f;
    mat.userData.shader = s;
    if (o.onShader) o.onShader(s);
  };
  if (o.defines) mat.defines = { ...(mat.defines || {}), ...o.defines };
  const key = o.key || `e${compiled++}`;
  mat.customProgramCacheKey = () => key;
  return mat;
}

/** Depth material that repeats a vertex transform, so that displaced or swaying geometry casts the right shadow. */
export function depthMat({ vPars = '', vTransform = '', map = null, alphaTest = 0, uniforms = {} } = {}) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${vPars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vTransform}`);
  };
  const k = 'd' + compiled++;
  m.customProgramCacheKey = () => k;
  return m;
}

export const NOISE_GLSL = /* glsl */ `
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float pn(vec2 p, float per) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 a = mod(i, per), b = mod(i + 1., per); vec2 g0 = h22(a) * 2. - 1., g1 = h22(vec2(b.x, a.y)) * 2. - 1., g2 = h22(vec2(a.x, b.y)) * 2. - 1., g3 = h22(b) * 2. - 1.; return mix(mix(dot(g0, f), dot(g1, f - vec2(1, 0)), u.x), mix(dot(g2, f - vec2(0, 1)), dot(g3, f - vec2(1, 1)), u.x), u.y); }
float pfbm(vec2 p, float per, int oct) { float s = 0., a = .5; for (int i = 0; i < 7; i++) { if (i >= oct) break; s += a * pn(p, per); p *= 2.; per *= 2.; a *= .5; } return s; }
/** Periodic Worley: x = nearest, y = second nearest, z = cell id. */
vec3 pw(vec2 p, float per, float jit) { vec2 n = floor(p), f = fract(p); float a = 8., b = 8., id = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), c = mod(n + g, per); vec2 r = g + mix(vec2(.5), h22(c), jit) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = h21(c + 7.3); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
`;

let quadScene, quadCam, quadMesh;
/** Runs a fragment shader over a render target once. */
export function blit(renderer, material, target, layer) {
  if (!quadScene) {
    quadScene = new THREE.Scene();
    quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    quadMesh = new THREE.Mesh(g);
    quadMesh.frustumCulled = false;
    quadScene.add(quadMesh);
  }
  quadMesh.material = material;
  const old = renderer.getRenderTarget();
  renderer.setRenderTarget(target, layer ?? 0);
  renderer.render(quadScene, quadCam);
  renderer.setRenderTarget(old);
}
export const quadVS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const passMat = (fs, uniforms = {}, extra = {}) =>
  new THREE.ShaderMaterial({
    vertexShader: quadVS,
    fragmentShader: fs,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    ...extra,
  });
