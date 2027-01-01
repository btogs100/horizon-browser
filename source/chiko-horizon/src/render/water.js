// Sea, rivers and lakes. Depth comes from the world heightmap, so shallows, foam and shore blending need no extra pass.
import * as THREE from 'three';
import { U, SKY_GLSL } from './shared.js';

const FS = /* glsl */ `
precision highp sampler2D; varying vec3 vP; varying vec2 vFlow; varying float vLake; uniform highp sampler2D uHeight; uniform sampler2D uNoise, uNightMap; uniform vec3 uDeep, uShal; uniform float uHi; ${SKY_GLSL}
float gh(vec2 p) { vec2 g = clamp((p - uWorld.x) / uWorld.z, vec2(0.0), vec2(uWorld.w - 1.001)); ivec2 i = ivec2(g); vec2 f = fract(g); return mix(mix(texelFetch(uHeight, i, 0).r, texelFetch(uHeight, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(uHeight, i + ivec2(0, 1), 0).r, texelFetch(uHeight, i + ivec2(1, 1), 0).r, f.x), f.y); }
vec2 wv(vec2 p, vec2 d, float t) { vec2 a = texture2D(uNoise, p / 23.0 + d * t * .013).rb, b = texture2D(uNoise, p / 9.0 - d.yx * t * .021 + .4).rb, c = texture2D(uNoise, p / 71.0 + d * t * .006).rb; return (a + b * .7 + c * .9 - 1.3); }
void main() {
  vec3 V = vP - uCam; float dist = length(V); V /= dist; vec2 lim = abs(vP.xz) - uWorld.y * .5; bool inside = max(lim.x, lim.y) < 0.0; bool still = vLake > .5 && dot(vFlow, vFlow) < .05; float bed = inside ? gh(vP.xz) : -30.0; float depth = max(vP.y - bed, 0.0); if (inside && depth <= 0.0 && dist < 900.0) discard;
  vec2 dir = still ? normalize(uWind.xy + 1e-4) * .3 : vLake > .5 ? vFlow : normalize(uWind.xy + 1e-4); vec2 e = vec2(.55, 0.0); float amp = (still ? .13 + uWind.z * .22 : vLake > .5 ? .5 : .55 + uWind.z * .5) * (1.0 - smoothstep(200.0, 2600.0, dist) * .72); vec2 w0 = wv(vP.xz, dir, uTime * (still ? .9 : vLake > .5 ? 4.0 : 1.6)); vec2 n2 = w0; if (uHi > .5 && dist < 260.0) n2 += (texture2D(uNoise, vP.xz / 3.1 + dir * uTime * .05).rb - .5) * .8 * (1.0 - dist / 260.0); vec3 N = normalize(vec3(n2.x * amp * .34, 1.0, n2.y * amp * .34));
  float mu = max(dot(-V, N), 0.0); float F = (.02 + .98 * pow(1.0 - mu, 5.0)) * (vLake > 1.5 && vLake < 2.5 ? .5 : 1.0); vec3 R = reflect(V, N); R.y = abs(R.y); vec3 sky = skyBase(normalize(R + vec3(0.0, .04, 0.0))); float d2 = depth / max(-V.y, .16); vec3 sun = uSunCol * .16 * max(uSunDir.y, 0.0) + uAmbS * .32; vec3 shc = still ? mix(uShal, vec3(.10, .13, .07), .35) : vLake > .5 ? mix(uShal, vec3(.13, .15, .10), .6) : uShal; vec3 dpc = uDeep; if (vLake > 1.2 && vLake < 1.5) { shc = vec3(.30, .17, .075); dpc = vec3(.13, .066, .026); } if (vLake > 3.5) { shc = vec3(.30, .42, .09); dpc = vec3(.13, .23, .04); } else if (vLake > 2.5) { shc = vec3(.27, .66, .62); dpc = vec3(.06, .33, .37); } else if (vLake > 1.5) { shc = mix(vec3(.86, .25, .31), vec3(.95, .46, .42), texture2D(uNoise, vP.xz / 90.0).r); dpc = shc; } vec3 body = mix(shc, dpc, 1.0 - exp(-depth * .19)) * sun; float a = 1.0 - exp(-d2 * .62); vec3 c = mix(body, sky, F);
  float sp = pow(max(dot(R, uSunDir), 0.0), 340.0) * step(0.0, uSunDir.y); c += uSunCol * sp * 1.5 * (1.0 - uFog.w); c += pow(texture2D(uNightMap, (vP.xz + N.xz * 40.0 - uWorld.x) / uWorld.y).rgb, vec3(2.0)) * uNight * 6.0 * F;
  if (vLake < .5) { float s = depth / 1.15; float ph = uTime * .42 + texture2D(uNoise, vP.xz / 160.0).r * 9.0; float b = fract(s * .62 + ph); float foamN = texture2D(uNoise, vP.xz / 6.5 + dir * uTime * .02).g; float fm = smoothstep(.72, 1.0, b) * smoothstep(3.4, .4, depth) + smoothstep(.42, .0, depth) * .9; fm *= smoothstep(.36, .7, foamN + fm * .28); float caps = smoothstep(.74, .92, texture2D(uNoise, vP.xz / 31.0 + dir * uTime * .018).g * (.7 + uWind.z * .38)) * smoothstep(4.0, 12.0, depth) * (1.0 - smoothstep(300.0, 1400.0, dist)); fm = clamp(fm + caps * .55, 0.0, 1.0); c = mix(c, (uSunCol * .2 * max(uSunDir.y, .05) + uAmbS * .5) * .8, fm * .9); a = max(a, fm); }
  else if (!still) { float r = smoothstep(.62, .85, texture2D(uNoise, vP.xz / 4.5 - dir * uTime * .16).g + smoothstep(.7, .0, depth) * .25); c = mix(c, uAmbS * .4 + uSunCol * .1, r * .4); }
  if (vLake > 1.5) a = max(a, vLake > 3.5 ? .9 : vLake > 2.5 ? .7 : .86); else if (vLake > 1.2) a = max(a, .82); a = max(a * smoothstep(0.0, .22, depth), 0.0); if (dist > 900.0) a = 1.0; vec4 fg = airFog(vP); c = mix(c, fg.rgb, fg.a); gl_FragColor = vec4(c, mix(a, 1.0, fg.a * .6));
}`;
export class Water {
  constructor(scene, data, palette, q, sea = true) {
    this.uni = {
      ...U,
      uDeep: { value: new THREE.Color(palette.water?.deep || '#0b3a52') },
      uShal: { value: new THREE.Color(palette.water?.shallow || '#2ba39b') },
      uHi: { value: q.water ?? 1 },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uni,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader:
        'attribute vec3 aFlow; varying vec3 vP; varying vec2 vFlow; varying float vLake; uniform vec3 uCam; void main() { vec3 p = position; if (aFlow.z < .5) { p.xz += floor(uCam.xz / 64.0) * 64.0; } vP = p; vFlow = aFlow.xy; vLake = aFlow.z; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: FS,
    });
    const P = [],
      F = [],
      I = [];
    const rings = [0, 60, 140, 300, 700, 1600, 3600, 8000, 20000],
      seg = 48;
    for (const r of rings)
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        P.push(Math.cos(a) * r, 0, Math.sin(a) * r);
        F.push(0, 0, 0);
      }
    for (let k = 0; k < (sea ? rings.length - 1 : 0); k++)
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg,
          a = k * seg + i,
          b = k * seg + j,
          c = a + seg,
          d = b + seg;
        I.push(a, b, c, b, d, c);
      }
    for (const r of data.rivers.filter((q) => !q.dry)) {
      const w = r.width * 0.5 + 9,
        n = r.pts.length;
      let base = P.length / 3;
      for (let i = 0; i < n; i++) {
        const p = r.pts[i],
          a = r.pts[Math.max(0, i - 1)],
          b = r.pts[Math.min(n - 1, i + 1)];
        const dx = b[0] - a[0],
          dz = b[2] - a[2],
          l = Math.hypot(dx, dz) || 1;
        for (const s of [-1, -0.33, 0.33, 1]) {
          P.push(p[0] - (dz / l) * w * s, Math.max(p[1], 0.03), p[2] + (dx / l) * w * s);
          F.push(-dx / l, -dz / l, r.tint === 'gravy' ? 1.3 : 1);
        }
      }
      for (let i = 0; i < n - 1; i++)
        for (let k = 0; k < 3; k++) {
          const a = base + i * 4 + k;
          I.push(a, a + 1, a + 4, a + 4, a + 1, a + 5);
        }
      // a spring: the river starts round, where its bed does
      const p = r.pts[0],
        q = r.pts[1],
        l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1,
        dx = (q[0] - p[0]) / l,
        dz = (q[2] - p[2]) / l;
      base = P.length / 3;
      P.push(p[0], Math.max(p[1], 0.03), p[2]);
      F.push(0.1, 0, r.tint === 'gravy' ? 1.3 : 1);
      for (let i = 0; i <= 10; i++) {
        const h = (i / 10) * Math.PI,
          c = Math.cos(h) * w,
          s = Math.sin(h) * w;
        P.push(p[0] + dz * c - dx * s, Math.max(p[1], 0.03), p[2] - dx * c - dz * s);
        F.push(0.1, 0, r.tint === 'gravy' ? 1.3 : 1);
      }
      for (let i = 0; i < 10; i++) I.push(base, base + 1 + i, base + 2 + i);
    }
    for (const f of [...(palette.pools || []), ...(data.lakes || []).filter((l) => !l.frozen && !l.dry)]) {
      const b = P.length / 3;
      P.push(f.x, f.y, f.z);
      // 1 = ordinary lake, 2 = pink with salt, 3 = milky and turquoise, 4 = pea soup
      const kind = { pink: 2, milk: 3, pea: 4 }[f.tint] || 1;
      F.push(0.1, 0, kind);
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const p = Math.cos(a) * (f.rx || f.r) * (f.rx ? 1.26 : 1),
          q = Math.sin(a) * (f.rz || f.r) * (f.rx ? 1.26 : 1),
          c = Math.cos(f.rot || 0),
          s = Math.sin(f.rot || 0);
        P.push(f.x + p * c - q * s, f.y, f.z + p * s + q * c);
        F.push(0.1, 0, kind);
      }
      for (let i = 0; i < 24; i++) I.push(b, b + 2 + i, b + 1 + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 3));
    g.setIndex(I);
    this.mat.side = THREE.DoubleSide;
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 950;
    scene.add(this.mesh);
  }
}
