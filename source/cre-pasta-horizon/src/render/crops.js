// The crops around the camera as real plants: lavender, wheat, sunflowers and vines, in the same rows that the ground shader paints
// for the distance. Built in 32 m tiles, only where a field is (see world/fields.js).
import * as THREE from 'three';
import { enhance } from './shared.js';
import { Collector, A } from './plants.js';
import { CROPS, Fields } from '../world/fields.js';
import { clamp, hash2i } from '../core/math.js';

const T = 32;
/** How each crop is drawn: cards in the row's own frame (x runs along the row), and how far out it is drawn compared to the setting. */
const KINDS = {
  lavender: {
    reach: 1,
    size: [0.86, 1.12],
    make(m) {
      for (let k = 0; k < 3; k++) {
        const a = k * 1.047 + 0.2;
        m.card(
          [0, -0.05, 0],
          [0, 1, 0],
          [Math.cos(a), 0, Math.sin(a)],
          A.lavender,
          1.32,
          0.76,
          [1.06, 1.06, 1],
          0.55,
          [0, -1.5, 0],
          0,
        );
      }
    },
  },
  wheat: {
    reach: 0.62,
    size: [0.88, 1.1],
    make(m) {
      for (let k = 0; k < 2; k++) {
        const a = k * 1.5 + 0.4;
        m.card([0, -0.04, 0], [0, 1, 0], [Math.cos(a), 0, Math.sin(a)], A.wheat, 1.5, 0.92, [1, 1, 1], 0.6, null, 0, [0, 1, 0]);
      }
    },
  },
  sunflower: {
    reach: 0.82,
    size: [0.86, 1.14],
    east: true, // the heads all look toward the morning
    make(m) {
      m.card([0, -0.05, 0], [0.12, 0.99, 0], [0, 0, 1], A.sunflower, 1.12, 1.78, [1, 1, 1], 0.32, null, 0, [0.5, 0.85, 0]);
      m.card([0, -0.05, 0], [0, 1, 0], [0.8, 0, 0.6], A.sunflower, 1.0, 1.6, [0.82, 0.86, 0.8], 0.32, null, 0, [0, 1, 0]);
    },
  },
  vine: {
    reach: 1,
    size: [0.95, 1.06],
    make(m) {
      for (const s of [-1, 1])
        m.card([0, 0.42, s * 0.13], [0, 0.98, s * 0.2], [1, 0, 0], A.vine, 1.62, 1.16, [1, 1, 1], 0.22, null, 0, [
          0,
          0.72,
          s * 0.7,
        ]);
      m.card([0.1, 0.45, 0], [0, 1, 0], [0.25, 0, 0.97], A.vine, 0.82, 1.1, [0.86, 0.9, 0.84], 0.22, null, 0, [0, 1, 0]);
      m.tube(
        [
          [0, -0.1, 0],
          [0.05, 0.3, 0.02],
          [0, 0.62, 0],
        ],
        [0.045, 0.035, 0.03],
        3,
        A.bark,
        [0.75, 0.68, 0.6],
      );
      m.tube(
        [
          [0.62, -0.1, 0],
          [0.62, 1.55, 0],
        ],
        [0.035, 0.03],
        3,
        A.pale,
        [0.82, 0.76, 0.68],
      );
    },
  },
};

const V_PARS = /* glsl */ `attribute vec4 iPos; attribute vec4 iRow; attribute vec4 aCol; varying vec4 vC; varying vec2 vPuv; uniform float uTime, uReach; uniform vec4 uWind, uPlayer; uniform vec3 uCam;`;
const V_XF = /* glsl */ `{ vec3 p = transformed * iPos.w; p = vec3(p.x * iRow.x - p.z * iRow.y, p.y, p.x * iRow.y + p.z * iRow.x); float d = distance(iPos.xz, uCam.xz), f = 1.0 - smoothstep(uReach * .78, uReach, d); p.y *= f; float g = sin(uTime * 1.9 + iPos.x * .17 + iPos.z * .13) * .5 + sin(uTime * 4.3 + iPos.z * .5 + iRow.z * 6.0) * .22; p.xz += uWind.xy * aCol.w * uWind.z * (.35 + g) * .55 * f; vec2 dp = iPos.xz - uPlayer.xz; float dl = length(dp), push = (1.0 - smoothstep(1.0, 2.5, dl)) * step(abs(uPlayer.y - iPos.y), 3.0) * step(.01, aCol.w); p.y *= 1.0 - push * .78; p.xz += dp / max(dl, .1) * push * .55 * min(p.y + .4, 1.0); if (f <= 0.0) p *= 0.0; transformed = p + iPos.xyz; vC = vec4(aCol.rgb * mix(vec3(.84, .9, .86), vec3(1.16, 1.08, 1.06), iRow.z) * iRow.w, 1.0); vPuv = uv; }`;

export class Crops {
  constructor(scene, atlas, data, reach) {
    this.d = data;
    this.fields = new Fields(data);
    this.reach = reach;
    this.tiles = new Map();
    this.kinds = CROPS.map((c, id) => {
      const K = c && KINDS[c.id];
      if (!K) return null;
      const m = new Collector();
      K.make(m);
      const g = new THREE.InstancedBufferGeometry(),
        src = m.geo(),
        r = reach * K.reach,
        cap = Math.ceil((Math.PI * (r + T) ** 2) / (c.sp * c.st));
      for (const k of ['position', 'normal', 'uv', 'aCol']) g.setAttribute(k, src.attributes[k]);
      g.setIndex(src.index);
      const pos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage),
        row = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iPos', pos);
      g.setAttribute('iRow', row);
      g.instanceCount = 0;
      const mat = enhance(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
        uniforms: { uAtlas: { value: atlas }, uReach: { value: r } },
        vPars: V_PARS,
        vNormal:
          'objectNormal = vec3(objectNormal.x * iRow.x - objectNormal.z * iRow.y, objectNormal.y, objectNormal.x * iRow.y + objectNormal.z * iRow.x);',
        vTransform: V_XF,
        fPars: 'uniform sampler2D uAtlas, uNoise; varying vec4 vC; varying vec2 vPuv;',
        fMap: 'vec4 tx = texture2D(uAtlas, vPuv); if (tx.a < .38) discard; vec3 lc = tx.rgb / max(tx.a, .01); diffuseColor.rgb = lc * lc * vC.rgb * mix(1.0, .72, uWet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .96), thingSnow(vWPos.y) * .55 * step(.35, texture2D(uNoise, vWPos.xz * .9).b));',
        fNormal: 'if (!gl_FrontFacing) normal = -normal;',
        key: 'crop',
      });
      const me = new THREE.Mesh(g, mat);
      me.frustumCulled = false;
      me.receiveShadow = true;
      me.renderOrder = 13;
      me.visible = false;
      scene.add(me);
      return { ...K, c, id, g, pos, row, cap, r, me };
    });
    this.lx = this.lz = 1e9;
  }
  h(x, z) {
    const { n, cell, origin: o, H } = this.d,
      u = clamp((x - o) / cell, 0, n - 1.001),
      v = clamp((z - o) / cell, 0, n - 1.001),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      k = j * n + i;
    return f + g < 1
      ? H[k] + (H[k + 1] - H[k]) * f + (H[k + n] - H[k]) * g
      : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - f) + (H[k + 1] - H[k + n + 1]) * (1 - g);
  }
  /** Plants of one tile, as { crop id: Float32Array of [x, y, z, size, cos, sin, seed, light] }. */
  _tile(i, j) {
    const F = this.fields,
      o = this.d.origin,
      x0 = o + i * T,
      z0 = o + j * T,
      out = {},
      seen = new Set();
    for (let b = 0; b <= 4; b++)
      for (let a = 0; a <= 4; a++) {
        const k = F.at(x0 + a * 8, z0 + b * 8) * 4,
          K = this.kinds[F.f[k]];
        if (!K) continue;
        const an = F.f[k + 1],
          sh = F.f[k + 2],
          key = F.f[k] + (an << 8) + (sh << 16);
        if (seen.has(key)) continue;
        seen.add(key);
        const c = Math.cos((an / 255) * Math.PI),
          s = Math.sin((an / 255) * Math.PI),
          mx = x0 + T / 2,
          mz = z0 + T / 2,
          u0 = mx * c + mz * s,
          v0 = -mx * s + mz * c,
          { sp, st } = K.c,
          L = (out[K.id] ||= []);
        for (let v = Math.ceil((v0 - T * 0.71) / sp); v <= (v0 + T * 0.71) / sp; v++)
          for (let u = Math.ceil((u0 - T * 0.71) / st); u <= (u0 + T * 0.71) / st; u++) {
            const q = hash2i(u, v, 11),
              uu = (u + 0.5 + (K.c.id === 'vine' ? 0 : (q - 0.5) * 0.5)) * st,
              vv = (v + 0.5) * sp + (K.c.id === 'vine' ? 0 : (hash2i(v, u, 7) - 0.5) * 0.24),
              x = uu * c - vv * s,
              z = uu * s + vv * c;
            if (x < x0 || z < z0 || x >= x0 + T || z >= z0 + T || q > 0.965) continue;
            const t = F.at(x, z) * 4;
            if (F.f[t] !== K.id || F.f[t + 1] !== an || F.f[t + 2] !== sh || F.cover(x, z) < 0.5) continue;
            const size = K.size[0] + (K.size[1] - K.size[0]) * hash2i(u, v, 5);
            if (K.east)
              L.push(x, this.h(x, z), z, size, Math.cos((q - 0.5) * 0.5), Math.sin((q - 0.5) * 0.5), q, 0.94 + (sh / 255) * 0.12);
            else if (K.c.id === 'vine') L.push(x, this.h(x, z), z, size, c, s, q, 0.94 + (sh / 255) * 0.12);
            else L.push(x, this.h(x, z), z, size, Math.cos(q * 40), Math.sin(q * 40), q, 0.94 + (sh / 255) * 0.12);
          }
      }
    for (const k of Object.keys(out)) out[k] = out[k].length ? new Float32Array(out[k]) : null;
    return out;
  }
  update(_dt, cam) {
    const p = cam.position,
      moved = Math.hypot(p.x - this.lx, p.z - this.lz);
    if (moved < 6 && !this.todo) return;
    const first = moved > 200;
    this.lx = p.x;
    this.lz = p.z;
    const o = this.d.origin,
      R = this.reach,
      near = [];
    for (let j = Math.floor((p.z - R - o) / T); j <= (p.z + R - o) / T; j++)
      for (let i = Math.floor((p.x - R - o) / T); i <= (p.x + R - o) / T; i++) {
        const dx = Math.max(o + i * T - p.x, 0, p.x - o - (i + 1) * T),
          dz = Math.max(o + j * T - p.z, 0, p.z - o - (j + 1) * T),
          d = Math.hypot(dx, dz);
        if (d < R) near.push([d, i, j]);
      }
    near.sort((a, b) => a[0] - b[0]);
    let budget = first ? 1e9 : 3;
    this.todo = false;
    for (const K of this.kinds) if (K) K.n = 0;
    for (const [d, i, j] of near) {
      const key = i * 4096 + j;
      let t = this.tiles.get(key);
      if (!t) {
        if (budget-- <= 0) {
          this.todo = true;
          continue;
        }
        this.tiles.set(key, (t = this._tile(i, j)));
      }
      for (const id of Object.keys(t)) {
        const K = this.kinds[id],
          a = t[id];
        if (!a || d > K.r) continue;
        const n = Math.min(a.length / 8, K.cap - K.n);
        for (let q = 0; q < n; q++) {
          const w = (K.n + q) * 4;
          K.pos.array.set(a.subarray(q * 8, q * 8 + 4), w);
          K.row.array.set(a.subarray(q * 8 + 4, q * 8 + 8), w);
        }
        K.n += n;
      }
    }
    if (this.tiles.size > 700)
      for (const k of this.tiles.keys()) {
        if (this.tiles.size < 400) break;
        this.tiles.delete(k);
      }
    for (const K of this.kinds) {
      if (!K) continue;
      K.g.instanceCount = K.n;
      K.me.visible = K.n > 0;
      if (!K.n) continue;
      for (const a of [K.pos, K.row]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, K.n * 4);
        a.needsUpdate = true;
      }
    }
  }
}
