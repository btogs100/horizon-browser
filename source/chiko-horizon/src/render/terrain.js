// CDLOD terrain: one instanced grid, displaced in the vertex shader from the world heightmap and morphed between levels.
import * as THREE from 'three';
import { enhance, depthMat } from './shared.js';

const V_PARS = /* glsl */ `
attribute vec4 aNode; uniform highp sampler2D uHeight; uniform sampler2D uNrm; uniform vec4 uWorld; uniform vec3 uCam; uniform float uGrid; uniform vec2 uMorph[8]; varying float vOuter;
float tH(vec2 p) { vec2 g = clamp((p - uWorld.x) / uWorld.z, vec2(0.0), vec2(uWorld.w - 1.001)); ivec2 i = ivec2(g); vec2 f = fract(g); ivec2 m = ivec2(int(uWorld.w) - 1); float a = texelFetch(uHeight, i, 0).r, b = texelFetch(uHeight, min(i + ivec2(1, 0), m), 0).r, c = texelFetch(uHeight, min(i + ivec2(0, 1), m), 0).r, d = texelFetch(uHeight, min(i + ivec2(1, 1), m), 0).r; return f.x + f.y < 1.0 ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }`;
const V_TRANS = /* glsl */ `
{ vec2 g = position.xz; vec2 wp = aNode.xy + g * aNode.z; int lv = int(aNode.w); vec2 mr = uMorph[lv]; float hh = tH(wp); float dc = distance(vec3(wp.x, hh, wp.y), uCam); float m = clamp((dc - mr.x) / (mr.y - mr.x), 0.0, 1.0); g -= fract(g * uGrid * 0.5) * 2.0 / uGrid * m; wp = aNode.xy + g * aNode.z; float cell = aNode.z / uGrid; float rd = cell > 4.5 || m > 0.0 ? textureLod(uNrm, (wp - uWorld.x) / uWorld.y, 0.0).b : 0.0; transformed = vec3(wp.x, tH(wp) - rd * (cell - 4.0 + m * cell) * 0.16, wp.y); }`;

export const TERRAIN_FRAG = /* glsl */ `
precision highp sampler2DArray; uniform sampler2DArray uGA, uGN; uniform sampler2D uNrm, uSplatA, uSplatB, uNoise, uCanopy; uniform highp sampler2D uFields; uniform float uWoods; varying float vOuter; vec3 tN; float tAO, tWet, tGloss, totalSpark; /** 1 = outback: sand and gravel are red. 0 = the coast, where the same ground is tan. */ float gRed = 1.0;
vec4 gA(float l, vec2 u, vec2 dx, vec2 dy) { vec4 c = textureGrad(uGA, vec3(u, l), dx, dy); return vec4(c.rgb * c.rgb, c.a); }
vec3 gN(float l, vec2 u, vec2 dx, vec2 dy) { vec4 c = textureGrad(uGN, vec3(u, l), dx, dy); return vec3(c.rg * 2.0 - 1.0, c.a); }
struct Lay { vec4 a; vec3 n; };
/** Soft shade under distant plants, slid along the sun direction. */
float canopy(vec2 P) { vec2 o = uSunDir.xz / max(uSunDir.y, .28) * 2.6; float a = texture2D(uCanopy, (P - uWorld.x) / uWorld.y).r, b = texture2D(uCanopy, (P + o - uWorld.x) / uWorld.y).r; return 1.0 - .30 * a - .52 * b; }
/** One crop, seen from above: color, and how high the plants stand (0..1) at this spot between the rows. */
vec4 crop(int id, vec2 P, vec2 dir, float shade, float dist, vec4 nz2) {
  float v = dot(P, vec2(-dir.y, dir.x)), u = dot(P, dir); float sp = id == 1 ? 1.7 : id == 2 ? 1.1 : id == 3 ? 1.2 : id == 4 ? 2.6 : .8; float w = fwidth(v) / sp; float t = smoothstep(.10, .40, w); float f = abs(fract(v / sp) - .5) * 2.0; float row = 1.0 - f; vec3 earth = mix(vec3(.30, .19, .11), vec3(.46, .32, .19), nz2.r); vec3 c; float h;
  if (id == 1) { float k = smoothstep(.12, .42, row + (nz2.b - .5) * .4); vec3 cane = mix(vec3(.075, .125, .022), vec3(.25, .335, .085), clamp(nz2.b * .9 + (row - .5) * .8, 0.0, 1.0)); cane = mix(cane, cane * vec3(1.25, 1.02, .8), shade * .7); c = mix(earth * .7, cane, mix(k, .88, t)); h = .4 + k * .6; }
  else if (id == 2) { float wv = sin(u * .09 + v * .05 + uTime * .9 + nz2.r * 5.0) * .5 + .5; vec3 gold = mix(vec3(.46, .29, .075), vec3(.80, .56, .20), clamp(nz2.b * .7 + wv * .3 + .1, 0.0, 1.0)); c = mix(gold * vec3(.86, .95, .75), gold, shade) * mix(mix(.72, 1.0, row), .9, t); h = .8 + row * .2; }
  else if (id == 3) { vec3 leaf = mix(vec3(.09, .15, .02), vec3(.22, .29, .05), nz2.b); vec3 bl = mix(vec3(.62, .46, .012), vec3(.88, .72, .04), clamp(nz2.b * .8 + nz2.r * .4, 0.0, 1.0)); c = mix(leaf, bl, mix(smoothstep(.1, .5, row + nz2.b * .5 - .1), .82, t)); h = .6 + row * .3; }
  else if (id == 4) { float k = smoothstep(.45, .7, row + (nz2.b - .5) * .25); vec3 leaf = mix(vec3(.06, .115, .02), vec3(.18, .27, .06), clamp(nz2.b * .8 + (row - .6), 0.0, 1.0)); vec3 mid = mix(earth * 1.05, vec3(.20, .21, .075), smoothstep(.35, .7, shade + (nz2.r - .5) * .4)); c = mix(mid, leaf, mix(k, .46, t)); h = k; }
  else if (id == 6) { c = mix(mix(vec3(.17, .20, .06), vec3(.40, .36, .15), nz2.b), earth, smoothstep(.45, .7, nz2.r + (row - .5) * .1)); h = 0.0; }
  else { c = mix(vec3(.42, .32, .15), vec3(.70, .55, .29), nz2.b) * mix(mix(.7, 1.05, row), .9, t); h = row * .3; }
  return vec4(c, h * (1.0 - t)); }
Lay layer(float l, vec2 p, vec2 dx, vec2 dy, float far) { Lay o; o.a = vec4(0.0); o.n = vec3(0.0, 0.0, 1.0); const float s1 = 1.0 / 3.6, s2 = 1.0 / 21.0; vec2 r = vec2(p.x * .82 - p.y * .57, p.x * .57 + p.y * .82); if (far < 1.0) { o.a = gA(l, p * s1, dx * s1, dy * s1); o.n = mix(gN(l, p * s1, dx * s1, dy * s1), vec3(0.0, 0.0, 1.0), far); } if (far > 0.0) { vec4 b = gA(l, r * s2, dx * s2, dy * s2); o.a = mix(o.a, b, far); } if (abs(l - 1.0) < .5 || abs(l - 11.0) < .5) { float q = dot(o.a.rgb, vec3(.5, .35, .15)); o.a.rgb = mix(q * vec3(1.62, 1.26, .86), o.a.rgb, gRed); } else if (l < .5) o.a.rgb *= mix(vec3(1.0), vec3(.94, .62, .42), gRed); return o; }`;

const F_MAP = /* glsl */ `
{ totalSpark = 0.0;
  vec2 P = vWPos.xz; vec2 wuv = (P - uWorld.x) / uWorld.y; vec4 nm = texture2D(uNrm, wuv + .5 / uWorld.w); vec3 N = vec3((nm.xy * 255.0 - 128.0) / 127.0, 0.0); N = vec3(N.x, sqrt(max(0.0, 1.0 - N.x * N.x - N.y * N.y)), N.y); float dist = distance(vWPos, uCam); float paved = nm.b;
#ifdef OUTER_LAND
  N = normalize(vLandN); paved = 0.0;
#endif
  vec4 sa = texture2D(uSplatA, wuv + .5 / 1024.0), sb = texture2D(uSplatB, wuv + .5 / 1024.0); vec2 dx = dFdx(P), dy = dFdy(P); float far = smoothstep(10.0, 62.0, dist); vec4 nz = texture2D(uNoise, P / 210.0), nz2 = texture2D(uNoise, P / 37.0);
  float w[6]; w[0] = sa.r; w[1] = sa.g; w[2] = sa.b; w[3] = sa.a; w[4] = sb.r; w[5] = sb.g; gRed = smoothstep(.2, .72, sb.b + (nz.r - .5) * .34 + (nz2.r - .5) * .12); float cocoa = 1.0 - texture2D(uSnowMap, wuv + .5 / 1024.0).a; float a1 = -1.0, a2 = -1.0; float i1 = 0.0, i2 = 0.0; for (int i = 0; i < 6; i++) { float v = w[i] * (.75 + .5 * nz2.r); if (v > a1) { a2 = a1; i2 = i1; a1 = v; i1 = float(i); } else if (v > a2) { a2 = v; i2 = float(i); } }
  Lay A = layer(i1, P, dx, dy, far); float k = a2 / max(a1 + a2, 1e-3); vec3 dn = A.n; vec3 c = A.a.rgb; if (k > .07) { Lay B = layer(i2, P, dx, dy, far); float t = smoothstep(.36, .64, k + (B.a.a - A.a.a) * .35 * (1.0 - far * .7)); c = mix(c, B.a.rgb, t); dn = mix(dn, B.n, t); }
  if (paved > .015) { Lay D = layer(11.0, P, dx, dy, far); float t = smoothstep(.02, .55, paved + (nz2.b - .5) * .3) * .9; c = mix(c, D.a.rgb, t); dn = mix(dn, D.n, t); }
  #ifndef OUTER_LAND
  float cov = texture2D(uFields, wuv + .5 / 1024.0).a; if (cov > .2) { ivec2 fi = ivec2(clamp(floor((P - uWorld.x) / 8.0 + .5), vec2(0.0), vec2(1023.0))); vec4 ft = texelFetch(uFields, fi, 0); int id = int(ft.r * 255.0 + .5); if (id > 0) { float an = ft.g * 3.14159265; vec2 dir = vec2(cos(an), sin(an)); vec4 cr = crop(id, P, dir, ft.b, dist, nz2); float e = smoothstep(.38, .56, cov + (nz2.r - .5) * .16) * (1.0 - smoothstep(.02, .2, paved)); c = mix(c, cr.rgb, e); float v = dot(P, vec2(-dir.y, dir.x)), sp = id == 1 ? 1.7 : id == 4 ? 2.6 : 1.3; float sl = sin(fract(v / sp) * 6.2831853) * (id == 1 || id == 4 ? .55 : .16) * smoothstep(.5, .12, fwidth(v) / sp) * e; dn = normalize(vec3(dn.xy + vec2(-dir.y, -dir.x) * sl, dn.z)); } }
  #endif
  // forest seen from far away: single trees are not drawn there, so the ground takes their color
  float woods = sb.r * smoothstep(700.0, 640.0, vWPos.y + (nz2.r - .5) * 60.0); if (vOuter > .5) woods = smoothstep(150.0, 280.0, vWPos.y) * smoothstep(700.0, 590.0, vWPos.y + (nz.r - .5) * 160.0) * smoothstep(900.0, 2200.0, -P.y); woods *= smoothstep(uWoods * .55, uWoods * 1.02, dist);
  float steep = 1.0 - N.y; float rk = smoothstep(.15, .30, steep + (nz2.r - .5) * .12 - sb.g * .05) * (1.0 - smoothstep(.0, .4, sa.r) * .9); float st = sb.b;
  if (rk > .01) { float l = st > .5 ? 7.0 : 6.0; vec3 an = abs(N); vec2 q = an.x > an.z ? vec2(P.y, vWPos.y) : vec2(P.x, vWPos.y); float fr = smoothstep(26.0, 120.0, dist); vec4 r = vec4(0.0); vec3 rn = vec3(0.0); for (int i = 0; i < 2; i++) { float wi = i == 0 ? 1.0 - fr : fr; if (wi < .01) continue; float rs = i == 0 ? 1.0 / 6.5 : 1.0 / 31.0; vec2 qx = dFdx(q) * rs, qy = dFdy(q) * rs; float lod = max(length(qx), length(qy)); if (lod > .5) { qx *= .5 / lod; qy *= .5 / lod; } r += gA(l, q * rs, qx, qy) * wi; rn += gN(l, q * rs, qx, qy) * wi; }
    if (st > .02) { float y = vWPos.y + (nz.r - .5) * 26.0 + nz2.r * 3.0; float b1 = texture2D(uNoise, vec2(.37, y / 46.0)).r, b2 = texture2D(uNoise, vec2(.71, y / 11.0)).b; vec3 band = mix(vec3(.66, .50, .46), vec3(1.12, 1.02, .92), smoothstep(.35, .68, b1)); band = mix(band, vec3(.52, .40, .40), smoothstep(.56, .7, b2) * .6); r.rgb = mix(r.rgb, r.rgb * band * 1.12, st); }
    if (cocoa > .02) { float lm = dot(r.rgb, vec3(.6, .3, .1)); vec3 ch = mix(vec3(.052, .022, .012), vec3(.23, .105, .055), clamp(lm * 1.9, 0.0, 1.0)); float jam = smoothstep(5.4, 3.4, abs(vWPos.y - 134.0 - (nz2.r - .5) * 7.0 - (nz.r - .5) * 6.0)); ch = mix(ch, vec3(.19, .012, .015) * (.6 + lm * 1.3), jam * .94); float fl = smoothstep(.63, .70, texture2D(uNoise, q / 2.6).b * .6 + texture2D(uNoise, q / 7.1).b * .4); ch = mix(ch, vec3(.86, .80, .70), fl * .85 * (1.0 - smoothstep(260.0, 900.0, dist) * .55)); r.rgb = mix(r.rgb, ch, cocoa); }
    float sk = texture2D(uNoise, vec2(q.x / 130.0, q.y / 420.0)).r * .6 + texture2D(uNoise, vec2(q.x / 34.0, q.y / 88.0)).r * .4; r.rgb *= mix(mix(.52, 1.16, smoothstep(.34, .66, sk)), 1.0, cocoa * .6); r.rgb = mix(r.rgb, vec3(.16, .175, .075), (1.0 - st * .8) * smoothstep(.52, .66, nz2.g * .5 + nz.r * .5) * smoothstep(.62, .3, steep) * smoothstep(680.0, 520.0, vWPos.y) * .7); c = mix(c, r.rgb * mix(.8, 1.05, r.a), rk); dn = mix(dn, vec3(rn.xy * .8, rn.z), rk); }
  if (cocoa > .02 && steep < .2) { float fl = smoothstep(.5, .64, texture2D(uNoise, P / 3.4).b * .55 + texture2D(uNoise, P / 11.0).b * .45); vec3 tp = mix(vec3(.17, .08, .045), vec3(.86, .80, .70), fl); c = mix(c, tp, cocoa * smoothstep(.2, .08, steep) * smoothstep(108.0, 128.0, vWPos.y) * .9); }
  if (woods > .01) { vec4 w1 = texture2D(uNoise, P / 64.0), w2 = texture2D(uNoise, P / 19.0); float cov = smoothstep(.28, .5, w1.r * .6 + w2.b * .5 + woods * .28) * woods; vec3 tree = mix(vec3(.036, .056, .034), vec3(.10, .128, .068), w2.r); float light = smoothstep(.50, .66, nz.g + (w1.b - .5) * .3); tree = mix(tree, mix(vec3(.075, .098, .042), vec3(.18, .205, .095), w2.r), light); c = mix(c, tree, cov * .92); }
  // snow on the peak, and the crust of the salt lake (green channel)
  vec4 sm = vOuter > .5 ? vec4(nz.r, 0.0, 0.0, 1.0) : texture2D(uSnowMap, wuv + .5 / 1024.0); float ice = vOuter > .5 ? 0.0 : smoothstep(.35, .6, sm.g); float sno = groundSnow(vWPos.y, sm) * smoothstep(.52, .30, steep + (nz2.r - .5) * .22); sno = smoothstep(.22, .74, sno + (nz2.b - .5) * .3 + (nz2.r - .5) * .22);
  if (ice > .01) { Lay I = layer(13.0, P * .62, dx * .62, dy * .62, far); c = mix(c, I.a.rgb, ice); dn = mix(dn, vec3(I.n.xy * .75, 1.0), ice); }
  float mv = nz.r * .6 + nz2.r * .4; c *= mix(mix(.78, 1.2, smoothstep(.25, .75, mv)), mix(.94, 1.04, mv), ice); c = mix(c, c * vec3(1.08, 1.0, .86), smoothstep(.45, .75, nz.g) * .5);
  if (sno > .004) { Lay S = layer(12.0, P, dx, dy, far); c = mix(c, S.a.rgb * mix(vec3(.93, .95, 1.0), vec3(1.0), smoothstep(.3, .7, nz.r)), sno); dn = mix(dn, S.n, sno); }
  float under = smoothstep(.25, -.6, vWPos.y); float shore = smoothstep(1.5, .1, vWPos.y) * (1.0 - under); tWet = max(uWet * (.55 + .45 * smoothstep(.6, .95, N.y)), max(shore * .85, sb.a * .35)) * (1.0 - sno * .85); c *= mix(1.0, mix(.55, .82, ice), tWet); if (under > 0.0) { float rf = smoothstep(-9.0, -5.5, vWPos.y) * smoothstep(-.9, -1.7, vWPos.y); if (rf > .01) { vec2 cell = floor(P / 1.5), h = vec2(fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453), fract(sin(dot(cell, vec2(39.346, 11.135))) * 24634.6345)); vec3 sp = h.x < .22 ? vec3(.85, .10, .34) : h.x < .42 ? vec3(.95, .62, .04) : h.x < .6 ? vec3(.10, .42, .72) : h.x < .78 ? vec3(.22, .60, .20) : vec3(.92, .28, .08); float cor = smoothstep(.46, .62, nz2.r + (nz.b - .5) * .4) * rf; c = mix(c, mix(vec3(.30, .20, .16), sp, step(length(fract(P / 1.5) - .5), .42) * step(.3, h.y)), cor * .85); } c = mix(c, c * vec3(.42, .72, .72), under); }
  c = mix(c, vec3(.045, .046, .05), paved * smoothstep(1500.0, 2300.0, dist)); vec3 T = normalize(vec3(1.0, 0.0, 0.0) - N * N.x), B2 = cross(T, N); tN = normalize(N + (T * dn.x - B2 * dn.y) * mix(1.0, .35, tWet * .5)); tAO = nm.a * mix(1.0, dn.z, 1.0 - far); if (vOuter < .5) { float cs = canopy(P); tAO *= mix(1.0, cs, .7); c *= mix(1.0, cs, smoothstep(40.0, 110.0, dist)); } tGloss = 0.0; if (ice > .01) { tWet = mix(tWet, uWet, ice); tGloss = ice * smoothstep(.35, .9, uWet) * .94; tAO = mix(tAO, 1.0, ice); if (dist < 40.0) { vec3 sv = normalize(vWPos - uCam); totalSpark += step(.9985, fract(sin(dot(floor(P * 90.0), vec2(12.9898, 78.233)) + floor(dot(sv.xz, vec2(37.0, 61.0)) * 3.0)) * 43758.5453)) * ice * step(.05, uSunDir.y) * (1.0 - dist / 40.0) * .5; } } if (sno > .5 && dist < 60.0) { vec3 sv = normalize(vWPos - uCam); float gl = step(.9982, fract(sin(dot(floor(P * 105.0), vec2(12.9898, 78.233)) + floor(dot(sv.xz, vec2(37.0, 61.0)) * 3.0)) * 43758.5453)); totalSpark = gl * sno * step(.05, uSunDir.y) * (1.0 - dist / 60.0) * .7; } diffuseColor.rgb = c;
}`;

/** Cheap sky + sun reflection for wet ground, shared by terrain, roads and paving. */
export const SPARK_OUT = /* glsl */ `outgoingLight += uSunCol * totalSpark * .35;`;
export const WET_OUT = /* glsl */ `{ if (tWet > .05) { vec3 V = normalize(vWPos - uCam), R = reflect(V, normalize(mix(tN, vec3(0.0, 1.0, 0.0), .75 * tGloss + .1))); float F = .03 + .75 * pow(clamp(1.0 - dot(-V, tN), 0.0, 1.0), 5.0); float g = tWet * mix(.35, 1.0, tGloss); outgoingLight += (skyBase(vec3(R.x, max(R.y, .02), R.z)) + townLight(vWPos, vec3(0.0, 1.0, 0.0)) * .25) * F * g; float sp = pow(max(dot(R, uSunDir), 0.0), mix(60.0, 380.0, tGloss)); outgoingLight += uSunCol * sp * g * .5 * step(.02, uSunDir.y); } }`;

export class TerrainView {
  constructor(scene, data, q) {
    this.data = data;
    this.size = data.n * data.cell;
    this.o = data.origin;
    this.grid = q.terrainGrid || 32;
    this.max = 400;
    const N = this.grid;
    const g = new THREE.InstancedBufferGeometry();
    const P = [],
      I = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push(i / N, 0, j / N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i,
          b = a + 1,
          c = a + N + 1,
          d = c + 1;
        I.push(a, c, b, b, c, d);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    g.setIndex(I);
    this.node = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aNode', this.node);
    g.instanceCount = 0;
    this.levels = [];
    let s = N * data.cell;
    while (s < this.size) {
      this.levels.push(s);
      s *= 2;
    }
    this.levels.push(s);
    const near = q.terrainNear || 1.55;
    this.range = this.levels.map((z) => z * near);
    this.uni = {
      uGrid: { value: N },
      uMorph: {
        value: Array.from(
          { length: 8 },
          (_, i) =>
            new THREE.Vector2(
              this.range[Math.min(i, this.range.length - 1)] * 0.72,
              this.range[Math.min(i, this.range.length - 1)] * 0.96,
            ),
        ),
      },
    };
    this.mat = enhance(new THREE.MeshLambertMaterial({ color: '#fff' }), {
      uniforms: this.uni,
      vPars: V_PARS,
      vTransform: V_TRANS + 'vOuter = 0.0;',
      fPars: TERRAIN_FRAG,
      fMap: F_MAP,
      fNormal: 'normal = normalize((viewMatrix * vec4(tN, 0.0)).xyz);',
      ao: 'tAO',
      fOut: SPARK_OUT + WET_OUT,
      key: 'terrain',
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = !!q.terrainShadow;
    if (q.terrainShadow) this.mesh.customDepthMaterial = depthMat({ vPars: V_PARS, vTransform: V_TRANS, uniforms: this.uni });
    this.mesh.renderOrder = 20;
    scene.add(this.mesh);
    this._minmax();
    this._outer(scene, data);
    this.fr = new THREE.Frustum();
    this.box = new THREE.Box3();
    this.m = new THREE.Matrix4();
  }
  _minmax() {
    // height bounds for every quadtree node, bottom-up
    const { H, n } = this.data,
      c0 = this.grid;
    this.mm = [];
    let k = Math.round(n / c0);
    let lo = new Float32Array(k * k),
      hi = new Float32Array(k * k);
    for (let j = 0; j < k; j++)
      for (let i = 0; i < k; i++) {
        let a = 1e9,
          b = -1e9;
        for (let y = j * c0; y <= Math.min(n - 1, (j + 1) * c0); y += 2)
          for (let x = i * c0; x <= Math.min(n - 1, (i + 1) * c0); x += 2) {
            const h = H[y * n + x];
            if (h < a) a = h;
            if (h > b) b = h;
          }
        lo[j * k + i] = a - 4;
        hi[j * k + i] = b + 4;
      }
    this.mm.push({ k, lo, hi });
    while (k > 1) {
      const p = this.mm[this.mm.length - 1],
        q = k >> 1;
      lo = new Float32Array(q * q);
      hi = new Float32Array(q * q);
      for (let j = 0; j < q; j++)
        for (let i = 0; i < q; i++) {
          const a = [j * 2 * k + i * 2, j * 2 * k + i * 2 + 1, (j * 2 + 1) * k + i * 2, (j * 2 + 1) * k + i * 2 + 1];
          lo[j * q + i] = Math.min(...a.map((z) => p.lo[z]));
          hi[j * q + i] = Math.max(...a.map((z) => p.hi[z]));
        }
      this.mm.push({ k: q, lo, hi });
      k = q;
    }
  }
  _outer(scene, d) {
    // hills and sea floor beyond the map edge
    const { net, h } = d.outer,
      n = net.length,
      P = [],
      I = [],
      id = new Map();
    const lim = this.size / 2;
    const vert = (i, j) => {
      const k = j * n + i;
      if (!id.has(k)) {
        const inside = Math.abs(net[i]) < lim - 8 && Math.abs(net[j]) < lim - 8;
        id.set(k, P.length / 3);
        P.push(net[i], h[k] - (inside ? 60 : 0), net[j]);
      }
      return id.get(k);
    };
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const x = (net[i] + net[i + 1]) / 2,
          z = (net[j] + net[j + 1]) / 2;
        if (Math.abs(x) < lim - 130 && Math.abs(z) < lim - 130) continue;
        const a = vert(i, j),
          b = vert(i + 1, j),
          c = vert(i, j + 1),
          e = vert(i + 1, j + 1);
        // fold every square along its flatter diagonal, so that a ridge stays a ridge
        const [ha, hb, hc, he] = [a, b, c, e].map((v) => P[v * 3 + 1]);
        if (Math.abs(ha - he) < Math.abs(hb - hc)) I.push(a, c, e, a, e, b);
        else I.push(a, c, b, b, c, e);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = enhance(new THREE.MeshLambertMaterial(), {
      vPars: 'varying float vOuter; varying vec3 vLandN;',
      vTransform: 'vOuter = 1.0; vLandN = normal;',
      fPars: '#define OUTER_LAND\nvarying vec3 vLandN;\n' + TERRAIN_FRAG,
      fMap: F_MAP,
      fNormal: 'normal = normalize((viewMatrix * vec4(tN, 0.0)).xyz);',
      ao: '1.0',
      key: 'terrainOuter',
    });
    this.outer = new THREE.Mesh(g, m);
    this.outer.renderOrder = 21;
    scene.add(this.outer);
  }
  update(cam) {
    this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const A = this.node.array;
    let c = 0;
    const L = this.levels.length - 1,
      p = cam.position,
      box = this.box,
      R = this.range;
    const visit = (l, i, j) => {
      const s = this.levels[l],
        x = this.o + i * s,
        z = this.o + j * s;
      const mm = this.mm[l];
      if (!mm) return;
      const lo = mm.lo[j * mm.k + i],
        hi = mm.hi[j * mm.k + i];
      box.min.set(x, lo, z);
      box.max.set(x + s, hi, z + s);
      if (!this.mesh.castShadow && !this.fr.intersectsBox(box)) return;
      const dx = Math.max(x - p.x, 0, p.x - x - s),
        dy = Math.max(lo - p.y, 0, p.y - hi),
        dz = Math.max(z - p.z, 0, p.z - z - s);
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (this.mesh.castShadow && d > 300 && !this.fr.intersectsBox(box)) return;
      if (l === 0 || d > R[l - 1]) {
        if (c < this.max) {
          A[c * 4] = x;
          A[c * 4 + 1] = z;
          A[c * 4 + 2] = s;
          A[c * 4 + 3] = l;
          c++;
        }
        return;
      }
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) visit(l - 1, i * 2 + a, j * 2 + b);
    };
    visit(L, 0, 0);
    this.mesh.geometry.instanceCount = c;
    this.node.needsUpdate = true;
    this.count = c;
  }
}
