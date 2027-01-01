// Plants: procedural models in two detail levels, baked billboards for the distance, and a grass carpet. The species are drawn in flora.js.
import * as THREE from 'three';
import { U, enhance, depthMat, NOISE_GLSL } from './shared.js';
import { SNOW_GLSL } from '../world/snow.js';
import { PLANT_IDS, PLANTS, CHUNK } from '../world/scatter.js';
import { rng } from '../core/math.js';
import { A, CELL_GLSL, Collector, MAKE, paintAtlas } from './flora.js';

const V_INST = /* glsl */ `attribute vec4 iPos; attribute vec4 iMeta; attribute vec4 aCol; varying vec4 vC; varying float vFade; varying vec2 vPuv; varying float vRock; uniform float uTime; uniform vec4 uWind; uniform vec3 uCam; uniform vec2 uLod; uniform vec4 uPlayer;`;
const V_XF = /* glsl */ `{ float a = iMeta.y * 6.2831853; float c = cos(a), s = sin(a); vec3 p = transformed * iPos.w; p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); vec3 wp = p + iPos.xyz; float g = sin(uTime * 1.7 + iPos.x * .13 + iPos.z * .11) * .5 + sin(uTime * 3.9 + iPos.z * .3 + p.y) * .22; float w = aCol.w * uWind.z * iPos.w; wp.xz += uWind.xy * w * (.35 + g) * .9; wp.y -= w * abs(g) * .12; wp += vec3(sin(uTime * 7.0 + wp.x * 3.0), sin(uTime * 6.0 + wp.z * 3.0), cos(uTime * 6.5 + wp.y * 3.0)) * aCol.w * .018 * (.4 + uWind.z); vec2 dp = wp.xz - uPlayer.xz; float dl = length(dp); if (iPos.w * uLod.y < 0.0 && dl < 2.6) wp.xz += dp / max(dl, .1) * (2.6 - dl) * .5 * step(abs(uPlayer.y - wp.y), 3.0); transformed = wp; float d = distance(iPos.xz, uCam.xz); vFade = 1.0 - smoothstep(uLod.x * .93, uLod.x, d); vC = vec4(aCol.rgb * mix(vec3(.92, .98, .84), vec3(1.42, 1.24, 1.04), iMeta.z), 1.0); vPuv = uv; vRock = iMeta.w; }`;
const V_NRM = `{ float a = iMeta.y * 6.2831853; float c = cos(a), s = sin(a); objectNormal = vec3(objectNormal.x * c - objectNormal.z * s, objectNormal.y, objectNormal.x * s + objectNormal.z * c); }`;

export class Plants {
  constructor(scene, renderer, q) {
    this.q = q;
    this.scene = scene;
    this.half = 4096;
    this.atlas = paintAtlas();
    this.chunks = new Map();
    this.sp = PLANT_IDS.map((id, k) => {
      const mk = (hi) => {
        const m = new Collector();
        MAKE[id](m, rng(100 + k * 7), hi);
        return m.geo();
      };
      const L0 = mk(true),
        L1 = mk(false);
      L0.computeBoundingBox();
      const b = L0.boundingBox;
      const w = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.04,
        h = b.max.y * 1.02;
      return { id, k, L0, L1, w, h, y0: Math.min(0, b.min.y) };
    });
    const f = (fade) => ({
      fPars: `uniform sampler2D uAtlas, uNoise; varying vec4 vC; varying float vFade; varying vec2 vPuv; varying float vRock; ${NOISE_GLSL}`,
      fMap: `vec4 tx = texture2D(uAtlas, vPuv); if (tx.a < ${fade ? '.42' : '.3'}) discard; vec3 lc = tx.rgb / max(tx.a, .01); lc *= lc; diffuseColor.rgb = lc * vC.rgb; float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vFade < ig) discard; if (vRock > .5) { float n1 = texture2D(uNoise, vWPos.xz * .11 + vWPos.y * .17).r, n2 = texture2D(uNoise, vWPos.xy * .6 + vWPos.z * .4).b; vec3 rc = mix(vec3(.32, .26, .20), vec3(.64, .55, .43), n1); if (vRock > 1.5) rc = mix(vec3(.25, .075, .04), vec3(.62, .25, .13), n1); diffuseColor.rgb = rc * (.7 + n2 * .55) * vC.rgb; } diffuseColor.rgb *= mix(1.0, .72, uWet); { float ps = thingSnow(vWPos.y); if (ps > .01) { float up = (vec4(normalize(vNormal), 0.0) * viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .96), ps * smoothstep(.3, .82, up + (texture2D(uNoise, vWPos.xz * .9 + vWPos.y * .7).b - .5) * 1.5) * .84); } }`,
      fNormal: 'if (!gl_FrontFacing) normal = -normal; ',
    });
    this.uni = (x, y = 1) => ({ uAtlas: { value: this.atlas }, uLod: { value: new THREE.Vector2(x, y) } });
    const near = q.plantNear;
    const mat = (lod) => {
      const u = this.uni(lod, 1);
      const m = enhance(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
        uniforms: u,
        vPars: V_INST,
        vNormal: V_NRM,
        vTransform: V_XF,
        ...f(true),
        fLight: '',
        key: 'plant',
      });
      m.userData.u = u;
      return m;
    };
    this.m0 = mat(near * 0.45);
    this.m1 = mat(near);
    this.dm = depthMat({ vPars: V_INST, vTransform: V_XF, uniforms: this.uni(near, 1) });
    this.dm.onBeforeCompile = ((old) => (s, r) => {
      old(s, r);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uAtlas; varying vec2 vPuv;')
        .replace('#include <map_fragment>', 'if (texture2D(uAtlas, vPuv).a < .42) discard;');
    })(this.dm.onBeforeCompile);
    this.pool = this.sp.map((s) =>
      [s.L0, s.L1].map((g, l) => {
        const cap = l ? 900 : 260;
        const ig = new THREE.InstancedBufferGeometry();
        for (const k of ['position', 'normal', 'uv', 'aCol']) ig.setAttribute(k, g.attributes[k]);
        ig.setIndex(g.index);
        const ip = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage),
          im = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
        ig.setAttribute('iPos', ip);
        ig.setAttribute('iMeta', im);
        ig.instanceCount = 0;
        const me = new THREE.Mesh(ig, l ? this.m1 : this.m0);
        me.frustumCulled = false;
        me.castShadow = true;
        me.receiveShadow = true;
        me.customDepthMaterial = this.dm;
        me.renderOrder = 12;
        scene.add(me);
        return { me, ip, im, cap, n: 0 };
      }),
    );
    this._bake(renderer, q.impostor);
    this.nearC = null;
    this.lx = 1e9;
    this.lz = 1e9;
  }
  _bake(renderer, S) {
    // photograph every plant from four sides into a color and a normal atlas
    const C = 8,
      rows = Math.ceil((this.sp.length * 4) / C);
    const mk = () =>
      new THREE.WebGLRenderTarget(C * S, rows * S, {
        type: THREE.UnsignedByteType,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
        anisotropy: 4,
      });
    const A0 = mk(),
      N0 = mk();
    const mat = (nrm) =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { t: { value: this.atlas }, uR: { value: 0 } },
        vertexShader:
          'attribute vec4 aCol; varying vec2 u; varying vec3 n; varying vec3 c; varying vec3 p; void main() { u = uv; n = normalize(mat3(modelViewMatrix) * normal); c = aCol.rgb; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D t; uniform float uR; varying vec2 u; varying vec3 n; varying vec3 c; varying vec3 p; void main() { vec4 x = texture2D(t, u); if (x.a < .35) discard; vec3 l = x.rgb / x.a; l *= l; if (uR > .5) l = vec3(.47, .44, .38) * (.8 + .3 * sin(p.x * 9.0) * sin(p.y * 7.0 + p.z * 5.0)); vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; ${nrm ? 'gl_FragColor = vec4(m * .5 + .5, 1.0);' : 'gl_FragColor = vec4(sqrt(l * c), 1.0);'} }`,
      });
    const mc = mat(false),
      mn = mat(true);
    const sc = new THREE.Scene(),
      me = new THREE.Mesh(this.sp[0].L0, mc);
    sc.add(me);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, 0, 0.1, 100);
    const old = renderer.getRenderTarget(),
      oc = renderer.autoClear,
      cc = new THREE.Color();
    renderer.getClearColor(cc);
    const ca = renderer.getClearAlpha();
    renderer.autoClear = false;
    for (const [rt, m, c] of [
      [A0, mc, 0x38451f],
      [N0, mn, 0x8080ff],
    ]) {
      renderer.setRenderTarget(rt);
      rt.scissorTest = false;
      rt.viewport.set(0, 0, C * S, rows * S);
      renderer.setClearColor(c, 0);
      renderer.clear();
      me.material = m;
      for (const s of this.sp)
        for (let v = 0; v < 4; v++) {
          const i = s.k * 4 + v;
          me.geometry = s.L0;
          m.uniforms.uR.value = s.id === 'rock' ? 1 : 0;
          me.rotation.y = (v * Math.PI) / 2;
          cam.left = -s.w;
          cam.right = s.w;
          cam.top = s.h;
          cam.bottom = 0;
          cam.position.set(0, 0, 40);
          cam.updateProjectionMatrix();
          rt.viewport.set((i % C) * S, Math.floor(i / C) * S, S, S);
          rt.scissor.copy(rt.viewport);
          rt.scissorTest = true;
          renderer.setRenderTarget(rt);
          if (v === 3 && s.k === this.sp.length - 1) rt.texture.generateMipmaps = true;
          else rt.texture.generateMipmaps = false;
          renderer.render(sc, cam);
        }
    }
    renderer.setRenderTarget(old);
    renderer.autoClear = oc;
    renderer.setClearColor(cc, ca);
    mc.dispose();
    mn.dispose();
    const dims = this.sp.map((s) => new THREE.Vector4(s.w, s.h, PLANTS[s.id].near ? 1 : 0, s.id === 'rock' ? 1 : 0));
    while (dims.length < 28) dims.push(new THREE.Vector4());
    this.iu = {
      uIA: { value: A0.texture },
      uIN: { value: N0.texture },
      uDim: { value: dims },
      uGrid2: { value: new THREE.Vector2(C, rows) },
      uLodI: { value: new THREE.Vector3(this.q.plantNear, this.q.plantFar, this.q.density) },
    };
    this.im = enhance(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
      uniforms: this.iu,
      vPars:
        'attribute vec4 iPos; attribute vec4 iMeta; uniform vec4 uDim[28]; uniform vec2 uGrid2; uniform vec3 uLodI, uCam; uniform float uTime; uniform vec4 uWind; varying vec2 vIuv; varying float vFade, vTint; varying vec3 vRt, vFc;',
      vTransform: `{ int sp = int(iMeta.x * 255.0 + .5); vec4 D = uDim[sp]; vec2 to = uCam.xz - iPos.xz; float d = length(to); to /= max(d, .01); float farK = D.z > .5 ? .22 : 1.0; float keep = step(iMeta.w, uLodI.z * mix(1.0, .5, smoothstep(uLodI.y * .3, uLodI.y * .75, d))); float grow = mix(1.0, 1.32, smoothstep(uLodI.y * .3, uLodI.y * .75, d)); vFade = smoothstep(uLodI.x * .93, uLodI.x, d) * (1.0 - smoothstep(uLodI.y * farK * .86, uLodI.y * farK, d)) * keep; vec3 r = vec3(to.y, 0.0, -to.x); vRt = r; vFc = vec3(to.x, 0.0, to.y); float s = iPos.w * grow; vec2 q = position.xy; float sway = q.y * uWind.z * (sin(uTime * 1.7 + iPos.x * .13 + iPos.z * .11) * .5 + .3) * .22 * s * (1.0 - D.w); vec3 wp = iPos.xyz + r * q.x * D.x * s + vec3(0.0, q.y * D.y * s, 0.0) + vec3(uWind.x, 0.0, uWind.y) * sway; if (vFade <= 0.0) wp = vec3(0.0, -1e5, 0.0); transformed = wp; float ang = atan(to.x, to.y) - iMeta.y * 6.2831853 * -1.0; float vw = mod(floor(-ang / 1.5707963 + .5), 4.0); float id = float(sp) * 4.0 + vw; vIuv = (vec2(mod(id, uGrid2.x), floor(id / uGrid2.x)) + vec2(q.x * .5 + .5, q.y) * .985 + .0075) / uGrid2; vTint = iMeta.z; }`,
      fPars: 'uniform sampler2D uIA, uIN, uNoise; varying vec2 vIuv; varying float vFade, vTint; varying vec3 vRt, vFc;',
      fMap: `vec4 ic = texture2D(uIA, vIuv); if (ic.a < .34) discard; float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vFade < 1.0 - ig && vFade < .999) discard; vec3 lc = ic.rgb / max(ic.a, .4); diffuseColor.rgb = lc * lc * mix(vec3(.92, .98, .84), vec3(1.42, 1.24, 1.04), vTint) * mix(1.0, .72, uWet) * .96; { float ps = thingSnow(vWPos.y); if (ps > .01) { float up = texture2D(uIN, vIuv).y * 2.0 - 1.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .95), ps * smoothstep(.1, .8, up + (texture2D(uNoise, vIuv * 9.0).b - .5) * 1.2) * .74); } }`,
      fNormal:
        'vec3 inn = texture2D(uIN, vIuv).xyz * 2.0 - 1.0; normal = normalize((viewMatrix * vec4(normalize(vRt * inn.x + vec3(0.0, 1.0, 0.0) * (inn.y + .25) + vFc * inn.z), 0.0)).xyz);',
      key: 'impostor',
    });
    this.quad = new THREE.BufferGeometry();
    this.quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    this.quad.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    this.quad.setIndex([0, 1, 2, 0, 2, 3]);
    this.imp = [A0, N0];
    this.canopy = new THREE.WebGLRenderTarget(2048, 2048, {
      type: THREE.UnsignedByteType,
      format: THREE.RedFormat,
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    U.uCanopy.value = this.canopy.texture;
    this.cScene = new THREE.Scene();
    this.cMat = new THREE.ShaderMaterial({
      uniforms: { uDim: this.iu.uDim, uWorld: U.uWorld },
      vertexShader:
        'attribute vec4 iPos; attribute vec4 iMeta; uniform vec4 uDim[28], uWorld; varying vec2 v; varying float k; void main() { vec4 D = uDim[int(iMeta.x * 255.0 + .5)]; v = vec2(position.x, position.y * 2.0 - 1.0); float r = max(D.x * iPos.w * .95, 1.6); k = D.z > .5 ? .35 : clamp(D.y * iPos.w * .22, .25, .95); vec2 p = (iPos.xz + v * (r + 2.5) - uWorld.x) / uWorld.y * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }',
      fragmentShader:
        'varying vec2 v; varying float k; void main() { float d = 1.0 - length(v); if (d < 0.0) discard; gl_FragColor = vec4(smoothstep(0.0, .62, d) * k); }',
      blending: THREE.CustomBlending,
      blendEquation: THREE.MaxEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      side: THREE.DoubleSide,
    });
    this.cMesh = new THREE.Mesh(this.quad, this.cMat);
    this.cMesh.frustumCulled = false;
    this.cScene.add(this.cMesh);
    this.cCam = new THREE.Camera();
    this.cDone = new Set();
    this.r = renderer;
    const o2 = renderer.getRenderTarget();
    renderer.setRenderTarget(this.canopy);
    const c2 = new THREE.Color();
    renderer.getClearColor(c2);
    const a2 = renderer.getClearAlpha();
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.setClearColor(c2, a2);
    renderer.setRenderTarget(o2);
  }
  _shade(key, geo) {
    if (this.cDone.has(key)) return;
    this.cDone.add(key);
    const r = this.r,
      o = r.getRenderTarget(),
      ac = r.autoClear;
    r.autoClear = false;
    this.cMesh.geometry = geo;
    r.setRenderTarget(this.canopy);
    r.render(this.cScene, this.cCam);
    r.setRenderTarget(o);
    r.autoClear = ac;
  }
  addChunk(key, c) {
    if (!c.n) {
      this.chunks.set(key, { ...c, me: null });
      return;
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', this.quad.attributes.position);
    g.setAttribute('normal', this.quad.attributes.normal);
    g.setIndex(this.quad.index);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(c.inst, 4));
    g.setAttribute('iMeta', new THREE.InstancedBufferAttribute(c.meta, 4, true));
    g.instanceCount = Math.max(1, Math.floor(c.n * this.q.density));
    const x0 = c.x0,
      z0 = c.z0;
    g.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(x0 + CHUNK / 2, (c.lo + c.hi) / 2 + 6, z0 + CHUNK / 2),
      Math.hypot(CHUNK / 2, CHUNK / 2, (c.hi - c.lo) / 2 + 14),
    );
    const me = new THREE.Mesh(g, this.im);
    me.renderOrder = 30;
    me.matrixAutoUpdate = false;
    this.scene.add(me);
    this.chunks.set(key, { ...c, me });
    this.lx = 1e9;
    this._shade(key, g);
  }
  removeChunk(key) {
    const c = this.chunks.get(key);
    if (!c) return;
    if (c.me) {
      this.scene.remove(c.me);
      c.me.geometry.dispose();
    }
    this.chunks.delete(key);
    this.lx = 1e9;
  }
  /** Plants with a trunk (or a body worth driving over) near a point: [{x, y, z, r, id, c, i}]. */
  around(x, z, rad, out = []) {
    out.length = 0;
    const half = this.half;
    const a0 = Math.floor((x - rad + half) / CHUNK),
      a1 = Math.floor((x + rad + half) / CHUNK),
      b0 = Math.floor((z - rad + half) / CHUNK),
      b1 = Math.floor((z + rad + half) / CHUNK);
    for (let b = b0; b <= b1; b++)
      for (let a = a0; a <= a1; a++) {
        const c = this.chunks.get(a + ',' + b);
        if (!c || !c.n) continue;
        if (!c.grid) {
          c.grid = new Map();
          for (let i = 0; i < c.n; i++) {
            const g = ((c.inst[i * 4 + 2] - c.z0) >> 4) * 16 + ((c.inst[i * 4] - c.x0) >> 4);
            let l = c.grid.get(g);
            if (!l) c.grid.set(g, (l = []));
            l.push(i);
          }
        }
        const n = Math.floor(c.n * this.q.density);
        const i0 = Math.max(0, (x - rad - c.x0) >> 4),
          i1 = Math.min(15, (x + rad - c.x0) >> 4),
          j0 = Math.max(0, (z - rad - c.z0) >> 4),
          j1 = Math.min(15, (z + rad - c.z0) >> 4);
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const l = c.grid.get(j * 16 + i);
            if (l)
              for (const k of l) {
                const s = c.inst[k * 4 + 3];
                if (!s || k >= n) continue;
                const id = PLANT_IDS[c.meta[k * 4]],
                  P = PLANTS[id];
                out.push({ x: c.inst[k * 4], y: c.inst[k * 4 + 1], z: c.inst[k * 4 + 2], r: P.col * s, s, id, c, i: k });
              }
          }
      }
    return out;
  }
  /** Flattens one small plant. It comes back when its chunk is loaded again. */
  crush(c, i) {
    c.inst[i * 4 + 3] = 0;
    if (c.me) {
      const a = c.me.geometry.attributes.iPos;
      a.addUpdateRange(i * 4, 4);
      a.needsUpdate = true;
    }
    this.lx = 1e9;
  }
  /** Refills the detailed instance pools around the camera. Called every frame, works only after ~4 m of movement. */
  update(cam, region) {
    const p = cam.position;
    if (Math.hypot(p.x - this.lx, p.z - this.lz) < 4) return;
    this.lx = p.x;
    this.lz = p.z;
    const near = this.q.plantNear + 6,
      n2 = near * near,
      m2 = (this.q.plantNear * 0.45) ** 2;
    for (const s of this.pool) for (const l of s) l.n = 0;
    const dens = this.q.density;
    const strata = region.strataAt;
    for (const c of this.chunks.values()) {
      if (!c.n) continue;
      const dx = Math.max(c.x0 - p.x, 0, p.x - c.x0 - CHUNK),
        dz = Math.max(c.z0 - p.z, 0, p.z - c.z0 - CHUNK);
      if (dx * dx + dz * dz > n2) continue;
      const I = c.inst,
        M = c.meta,
        N = Math.floor(c.n * dens);
      for (let i = 0; i < N; i++) {
        const x = I[i * 4] - p.x,
          z = I[i * 4 + 2] - p.z,
          d2 = x * x + z * z;
        if (d2 > n2) continue;
        if (!I[i * 4 + 3]) continue;
        const k = M[i * 4],
          P = this.pool[k];
        const put = (l) => {
          if (l.n >= l.cap) return;
          const a = l.n * 4;
          l.ip.array[a] = I[i * 4];
          l.ip.array[a + 1] = I[i * 4 + 1];
          l.ip.array[a + 2] = I[i * 4 + 2];
          l.ip.array[a + 3] = I[i * 4 + 3];
          l.im.array[a] = k;
          l.im.array[a + 1] = M[i * 4 + 1] / 255;
          l.im.array[a + 2] = M[i * 4 + 2] / 255;
          l.im.array[a + 3] = PLANT_IDS[k] === 'rock' ? (strata && strata(I[i * 4], I[i * 4 + 2]) > 0.5 ? 2 : 1) : 0;
          l.n++;
        };
        if (d2 < m2 * 1.0) put(P[0]);
        else put(P[1]);
      }
    }
    for (const s of this.pool)
      for (const l of s) {
        l.me.geometry.instanceCount = l.n;
        l.me.visible = l.n > 0;
        if (l.n) {
          l.ip.clearUpdateRanges();
          l.im.clearUpdateRanges();
          l.ip.addUpdateRange(0, l.n * 4);
          l.im.addUpdateRange(0, l.n * 4);
          l.ip.needsUpdate = l.im.needsUpdate = true;
        }
      }
  }
}

/** Grass tufts on a grid that wraps around the camera; height, color and density are read from the world textures. */
export class Grass {
  constructor(scene, atlas, count, radius = 62) {
    this.r = radius;
    const n = Math.floor(Math.sqrt(count));
    this.n = n;
    const g = new THREE.InstancedBufferGeometry();
    const P = [],
      N = [],
      T = [],
      I = [];
    for (let k = 0; k < 2; k++) {
      const a = k * 1.6 + 0.3,
        c = Math.cos(a),
        s = Math.sin(a),
        b = P.length / 3;
      for (const [x, y] of [
        [-0.5, 0],
        [0.5, 0],
        [0.5, 1],
        [-0.5, 1],
      ]) {
        P.push(x * c, y, x * s);
        N.push(0, 1, 0);
        T.push(x + 0.5, y);
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    g.setIndex(I);
    const id = new Float32Array(n * n * 2);
    for (let i = 0; i < n * n; i++) {
      id[i * 2] = i % n;
      id[i * 2 + 1] = Math.floor(i / n);
    }
    g.setAttribute('iId', new THREE.InstancedBufferAttribute(id, 2));
    g.instanceCount = n * n;
    this.mat = enhance(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
      uniforms: { uAtlas: { value: atlas }, uGr: { value: new THREE.Vector3(n, (radius * 2) / n, radius) } },
      vPars: `attribute vec2 iId; uniform highp sampler2D uHeight; uniform sampler2D uNrm, uSplatA, uSplatB, uNoise, uFields; ${SNOW_GLSL} uniform vec4 uWorld, uWind, uPlayer; uniform vec3 uCam, uGr; uniform float uTime; varying vec2 vPuv; varying float vF, vDry; varying vec3 vGt; ${NOISE_GLSL} ${CELL_GLSL} float gH(vec2 p) { vec2 g = clamp((p - uWorld.x) / uWorld.z, vec2(0.0), vec2(uWorld.w - 1.001)); ivec2 i = ivec2(g); vec2 f = fract(g); float a = texelFetch(uHeight, i, 0).r, b = texelFetch(uHeight, i + ivec2(1, 0), 0).r, c = texelFetch(uHeight, i + ivec2(0, 1), 0).r, d = texelFetch(uHeight, i + ivec2(1, 1), 0).r; return f.x + f.y < 1.0 ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }`,
      vTransform: `{ float n = uGr.x, st = uGr.y; vec2 base = floor(uCam.xz / st); vec2 id = mod(iId - base, n); vec2 cell = base - n * .5 + id; vec2 h = h22(cell); vec2 p = (cell + h) * st; vec2 uvw = (p - uWorld.x) / uWorld.y; float dist = distance(p, uCam.xz); vec4 nm = textureLod(uNrm, uvw, 0.0), sa = textureLod(uSplatA, uvw, 0.0), sb = textureLod(uSplatB, uvw, 0.0); float green = sa.a + sb.r * .22, dry = sa.b + sb.g * .3 + sa.r * .06; float dens = green + dry; vec3 h3 = h32(cell + 9.7); float y = gH(p); float ok = step(h3.x, dens * .95) * step(nm.b, .06) * step(.7, y); vec2 nn = (nm.xy * 255.0 - 128.0) / 127.0; ok *= step(dot(nn, nn), .16); vec4 smp = textureLod(uSnowMap, uvw, 0.0); ok *= step(smp.g, .3) * step(textureLod(uFields, uvw + .5 / 1024.0, 0.0).a, .3); float gsn = groundSnow(y, smp); ok *= 1.0 - step(.9, gsn) * .8; vF = (1.0 - smoothstep(uGr.z * .62, uGr.z * .97, dist)) * ok; float s = mix(.30, .72, h3.y) * mix(1.05, .95, green) * (1.0 - gsn * .55); vec3 q = transformed * vec3(s * 1.5, s, s * 1.5); float a = h3.z * 6.283; q.xz = vec2(q.x * cos(a) - q.z * sin(a), q.x * sin(a) + q.z * cos(a)); float g = sin(uTime * 2.1 + p.x * .21 + p.y * .17) * .5 + sin(uTime * 5.3 + p.x * .9) * .2; q.xz += uWind.xy * uv.y * uv.y * uWind.z * (.35 + g) * s * .9; vec2 dp = p - uPlayer.xz; float dl = length(dp); float push = (1.0 - smoothstep(.9, 2.3, dl)) * uv.y; q.y *= 1.0 - push * .75; q.xz += dp / max(dl, .1) * push * .45; if (vF < .02) q *= 0.0; transformed = vec3(p.x, y - .03, p.y) + q * mix(.35, 1.0, smoothstep(0.0, .3, vF)); vDry = step(green, dry * (.6 + h3.y)); int cidx = vDry > .5 ? ${A.dry} : ${A.green}; vPuv = cellUV(cidx, uv); float mvv = textureLod(uNoise, p * .017, 0.0).g; vGt = mix(vec3(.5), vec3(1.12), uv.y) * mix(.8, 1.15, mvv) * mix(vec3(1.0), vec3(1.12, 1.0, .82), h3.y); objectNormal = vec3(nn.x, 1.0, nn.y); }`,
      fPars: 'uniform sampler2D uAtlas; varying vec2 vPuv; varying float vF, vDry; varying vec3 vGt;',
      fMap: 'vec4 tx = texture2D(uAtlas, vPuv); if (tx.a < .36 || vF < .02) discard; vec3 lc = tx.rgb / max(tx.a, .01); diffuseColor.rgb = lc * lc * vGt * mix(1.0, .7, uWet);',
      fNormal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
      key: 'grass',
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 14;
    scene.add(this.mesh);
  }
}
