// How much snow lies where. The drawing code and the driving model read the same numbers, so what looks slippery is slippery.
// `line` is the altitude (world meters) above which snow stays; `fresh` (0..1) is what is falling right now and lies everywhere.
import { smooth, clamp } from '../core/math.js';

/** The snow line wanders up and down by this many meters from place to place. */
export const SNOW_WANDER = 70;
export const OFF = 5000; // a snow line this high means: no snow

/** Snow on open ground, 0..1. `off` and `bare` come from the snow map (0..255). */
export const groundSnow = (h, off, bare, line, fresh) =>
  Math.max(smooth(-30, 40, h - line + (off / 127.5 - 1) * SNOW_WANDER), fresh) * (1 - bare / 255);
/** Snow that is left on a road after the plow, 0..1. */
export const roadSnow = (h, off, line, fresh) =>
  Math.max(0.88 * smooth(15, 170, h - line + (off / 127.5 - 1) * SNOW_WANDER), 0.92 * smooth(0.25, 1, fresh));

export const SNOW_GLSL = /* glsl */ `
uniform sampler2D uSnowMap; uniform vec4 uSnow;
/** x = snow line, y = fresh snow. Map: r = wander, g = ice, b = bare rock. */
float groundSnow(float y, vec4 m) { return max(smoothstep(-30.0, 40.0, y - uSnow.x + (m.r * 2.0 - 1.0) * ${SNOW_WANDER.toFixed(1)}), uSnow.y) * (1.0 - m.b); }
float roadSnow(float y, vec4 m) { return max(.88 * smoothstep(15.0, 170.0, y - uSnow.x + (m.r * 2.0 - 1.0) * ${SNOW_WANDER.toFixed(1)}), .92 * smoothstep(.25, 1.0, uSnow.y)); }
/** Snow on roofs, crates and car-sized things: simply by height. */
float thingSnow(float y) { return max(smoothstep(-25.0, 35.0, y - uSnow.x), uSnow.y); }`;

/** Builds the snow map for a region: RGBA, one texel per ground-cover cell. Green marks ice, or the crust of a dry salt lake. */
export function buildSnowMap(region, sn, o, N, height, lakes) {
  const m = new Uint8Array(sn * sn * 4);
  const slices = (region.features || []).filter((f) => f.type === 'slice'),
    buttes = (region.features || []).filter((f) => f.type === 'butte');
  for (let j = 0; j < sn; j++)
    for (let i = 0; i < sn; i++) {
      const x = o + i * 8,
        z = o + j * 8,
        k = (j * sn + i) * 4;
      m[k] = clamp(127.5 + 127.5 * (N.fbm(x * 0.0021, z * 0.0021, 4) * 1.15 + N.n(x * 0.017, z * 0.017) * 0.22), 0, 255);
      let bare = 0;
      for (const f of slices) {
        const c = Math.cos(f.face || 0),
          s = Math.sin(f.face || 0),
          dx = x - f.x,
          dz = z - f.z,
          u = dx * c + dz * s,
          v = -dx * s + dz * c;
        if (u < 0) continue;
        const w = N.n(x * 0.03, z * 0.03) * 0.16;
        for (const [a, b, r] of f.toppings || []) bare = Math.max(bare, 1 - smooth(0.84, 1.06, Math.hypot(u - a, v - b) / r + w));
        const q = v / f.half,
          cu = (u - f.front - 120 * (1 - q * q)) / 96;
        if (Math.abs(cu) < 1.2 && Math.abs(q) < 1) bare = Math.max(bare, 0.92 * (1 - smooth(0.72, 1.1, Math.abs(cu) + w)));
      }
      m[k + 2] = bare * 255;
      // alpha: how plain the rock is. Buttes are made of something darker, see render/terrain.js
      let dark = 0;
      for (const f of buttes) dark = Math.max(dark, 1 - smooth(f.s * 1.5, f.s * 1.5 + 60, Math.hypot(x - f.x, z - f.z)));
      m[k + 3] = 255 - dark * 255;
    }
  for (const l of lakes || []) {
    if (!l.frozen && !l.dry) continue;
    const a = Math.max(0, Math.floor((l.x - l.r - o) / 8)),
      b = Math.min(sn - 1, Math.ceil((l.x + l.r - o) / 8)),
      c = Math.max(0, Math.floor((l.z - l.r - o) / 8)),
      d = Math.min(sn - 1, Math.ceil((l.z + l.r - o) / 8));
    for (let j = c; j <= d; j++)
      for (let i = a; i <= b; i++) {
        let flat = 0;
        for (const [p, q] of [
          [0, 0],
          [4, 0],
          [-4, 0],
          [0, 4],
          [0, -4],
        ])
          if (Math.abs(height(o + i * 8 + p, o + j * 8 + q) - l.y) < 0.12) flat++;
        m[(j * sn + i) * 4 + 1] = (flat / 5) * 255;
      }
  }
  return m;
}
