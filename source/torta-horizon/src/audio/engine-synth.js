// Renders engine loops from first principles: exhaust pulses, one per firing cylinder, pushed through pipe resonances.
// Pure JS, so it can run in a worker or in a test. Each loop is recorded at a fixed rpm and repeats without a click.
import { rng } from '../core/math.js';

/** fire: crank angles (degrees within 720) of each ignition. pipe: exhaust length in ms. body: resonances [Hz, Q, gain]. */
export const ENGINES = {
  twin: {
    fire: [0, 360],
    pipe: 7.5,
    body: [
      [95, 3, 1],
      [310, 3, 0.7],
      [950, 2, 0.25],
    ],
    rasp: 0.35,
    thump: 1.1,
    whine: 0.05,
    bright: 0.45,
  },
  triple: {
    fire: [0, 240, 480],
    pipe: 5.4,
    body: [
      [120, 3, 0.9],
      [420, 3.5, 0.9],
      [1500, 2, 0.4],
    ],
    rasp: 0.55,
    thump: 0.8,
    whine: 0.08,
    bright: 0.65,
  },
  four: {
    fire: [0, 180, 360, 540],
    pipe: 4.6,
    body: [
      [140, 3, 0.8],
      [520, 3.5, 0.9],
      [1700, 2.2, 0.45],
    ],
    rasp: 0.5,
    thump: 0.75,
    whine: 0.07,
    bright: 0.65,
  },
  boxer: {
    fire: [0, 165, 360, 525],
    pipe: 6.6,
    body: [
      [105, 3, 1],
      [360, 3, 0.9],
      [1200, 2, 0.3],
    ],
    rasp: 0.5,
    thump: 1.05,
    whine: 0.04,
    bright: 0.5,
  },
  boxer6: {
    fire: [0, 122, 240, 362, 480, 602],
    pipe: 4.8,
    body: [
      [135, 3, 0.8],
      [480, 3.6, 1],
      [2000, 2.4, 0.5],
    ],
    rasp: 0.5,
    thump: 0.75,
    whine: 0.09,
    bright: 0.72,
  },
  // uneven company: five pulses in two turns, the warble that made gravel stages famous
  five: {
    fire: [0, 144, 288, 432, 576],
    skew: [1, 0.9, 1.06, 0.88, 1.02],
    pipe: 5.2,
    body: [
      [128, 3, 0.95],
      [455, 3.8, 1],
      [1650, 2.3, 0.5],
    ],
    rasp: 0.6,
    thump: 0.85,
    whine: 0.1,
    bright: 0.68,
  },
  six: {
    fire: [0, 120, 240, 360, 480, 600],
    pipe: 4.2,
    body: [
      [160, 3, 0.7],
      [610, 4, 1],
      [2100, 2.4, 0.5],
    ],
    rasp: 0.42,
    thump: 0.6,
    whine: 0.08,
    bright: 0.75,
  },
  v8: {
    fire: [0, 90, 180, 270, 360, 450, 540, 630],
    skew: [1, 0.72, 0.95, 1.05, 0.7, 1, 0.82, 1.08],
    bank: [0, 1, 0, 0, 1, 0, 1, 1],
    pipe: 7.8,
    body: [
      [88, 3.2, 1.25],
      [255, 3, 1],
      [900, 2, 0.35],
    ],
    rasp: 0.45,
    thump: 1.25,
    whine: 0.03,
    bright: 0.45,
  },
  // the same V8 with a supercharger singing on top
  v8s: {
    fire: [0, 90, 180, 270, 360, 450, 540, 630],
    skew: [1, 0.74, 0.96, 1.05, 0.72, 1, 0.84, 1.07],
    bank: [0, 1, 0, 0, 1, 0, 1, 1],
    pipe: 6.9,
    body: [
      [94, 3.2, 1.2],
      [285, 3, 1],
      [1150, 2, 0.45],
    ],
    rasp: 0.52,
    thump: 1.2,
    whine: 0.03,
    bright: 0.55,
    blower: 0.42,
  },
  v8t: {
    fire: [0, 90, 180, 270, 360, 450, 540, 630],
    pipe: 3.6,
    body: [
      [150, 3, 0.8],
      [700, 3.6, 1],
      [2400, 2.4, 0.6],
    ],
    rasp: 0.5,
    thump: 0.7,
    whine: 0.12,
    bright: 0.85,
  },
  v10: {
    fire: [0, 72, 144, 216, 288, 360, 432, 504, 576, 648],
    pipe: 3.2,
    body: [
      [190, 3, 0.6],
      [880, 4, 1],
      [2800, 2.4, 0.7],
    ],
    rasp: 0.4,
    thump: 0.5,
    whine: 0.12,
    bright: 0.95,
  },
  v12: {
    fire: Array.from({ length: 12 }, (_, i) => i * 60),
    pipe: 2.9,
    body: [
      [210, 3, 0.5],
      [980, 4, 1],
      [3100, 2.4, 0.75],
    ],
    rasp: 0.34,
    thump: 0.45,
    whine: 0.14,
    bright: 1,
  },
  diesel: {
    fire: [0, 180, 360, 540],
    pipe: 8.5,
    body: [
      [80, 3, 1.1],
      [240, 3, 0.9],
      [1900, 3, 0.35],
    ],
    rasp: 0.3,
    thump: 1.1,
    whine: 0.06,
    bright: 0.38,
    clatter: 0.5,
  },
  ev: { ev: true },
};
const POINTS = [0.13, 0.26, 0.42, 0.6, 0.8, 1];

/** Two-pole band-pass, run in place and added to `out`. */
function resonate(x, out, f, q, g, sr) {
  const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr,
    a = Math.sin(w) / (2 * q),
    c = Math.cos(w),
    b0 = a / (1 + a),
    a1 = (-2 * c) / (1 + a),
    a2 = (1 - a) / (1 + a);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const y = b0 * (v - x2) - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    out[i] += y * g * q * 0.9;
  }
}

/** @returns {{ rpm: number, on: Float32Array, off: Float32Array }[]} loops from idle to redline, on and off the throttle */
export function renderEngine(type, redline, idle, sr = 32000) {
  const E = ENGINES[type] || ENGINES.four;
  const out = [];
  for (const pt of POINTS) {
    const rpm = Math.round(Math.max(idle || 0, redline * pt));
    if (out.length && rpm - out[out.length - 1].rpm < 250) continue;
    const cyc = 120 / rpm;
    const n = Math.max(2, Math.round(0.72 / cyc));
    const len = Math.round(n * cyc * sr);
    const loop = { rpm };
    for (const load of [1, 0]) {
      const N = len * 2,
        x = new Float32Array(N),
        y = new Float32Array(N);
      const R = rng(`${type}${rpm}${load}`);
      const real = len / n; // samples per engine cycle, exactly periodic
      if (E.ev) {
        const f0 = (rpm / 60) * 6;
        const k0 = Math.max(1, Math.round((f0 * len) / sr));
        for (let i = 0; i < N; i++) {
          const p = (i / len) * 6.2831853 * k0;
          y[i] =
            (Math.sin(p) * 0.35 +
              Math.sin(p * 2 + 0.4) * 0.2 +
              Math.sin(p * 5 + 1) * 0.12 * (0.4 + pt) +
              Math.sin(p * 11) * 0.05 * pt) *
            (load ? 1 : 0.55);
        }
      } else {
        E.fire.forEach((deg, c) => {
          const sk = (E.skew?.[c] ?? 1) * (0.94 + R() * 0.12);
          for (let k = 0; k < n; k++) {
            const amp = sk * (0.93 + R() * 0.14) * (load ? 1 : 0.42);
            const jit = (R() - 0.5) * real * (load ? 0.004 : 0.01);
            const s0 = (k + deg / 720) * real + jit;
            const width = real * (0.055 + 0.02 / Math.max(0.25, pt)) * (load ? 1 : 1.3);
            const seed = Math.floor(R() * 1e6);
            for (let rep = 0; rep < 2; rep++) {
              const st = Math.floor(s0 + rep * len + len) % N;
              let ns = seed;
              for (let j = 0; j < width * 5; j++) {
                const t = j / width;
                const env = t < 0.25 ? t * 4 : Math.exp(-(t - 0.25) * 1.5);
                ns = (ns * 16807) % 2147483647;
                const noise = ns / 1073741823.5 - 1;
                const v = amp * (env * (1 - t * 0.55) * E.thump + noise * env * E.rasp * (0.35 + pt * 0.75) * (load ? 1 : 0.5));
                x[(st + j) % N] += v;
              }
            }
          }
        });
        // waveguide: the pulse bounces inside the exhaust; crossplane banks have pipes of different length
        const d = Math.round((E.pipe / 1000) * sr),
          g = -0.46;
        for (let i = d; i < N; i++) x[i] += x[i - d] * g * 0.7;
        let lp = 0;
        const kLp = Math.min(0.95, 0.12 + E.bright * 0.5 * (0.45 + pt * 0.8) * (load ? 1 : 0.55));
        for (let i = 0; i < N; i++) {
          lp += (x[i] - lp) * kLp;
          x[i] = lp;
        }
        for (const [f, q, a] of E.body) resonate(x, y, f * (0.92 + pt * 0.16), q, a * (f > 800 ? 0.35 + pt : 1), sr);
        for (let i = 0; i < N; i++) y[i] += x[i] * 0.38;
        if (E.clatter) {
          const c = new Float32Array(N);
          E.fire.forEach((deg) => {
            for (let k = 0; k < n * 2; k++) {
              const st = Math.floor((k + deg / 720 + 0.012) * real) % N;
              for (let j = 0; j < 90; j++) c[(st + j) % N] += (R() - 0.5) * Math.exp(-j / 18) * E.clatter;
            }
          });
          resonate(c, y, 2300, 2.2, 0.55, sr);
        }
        const kw = Math.max(1, Math.round(((rpm / 60) * 21 * len) / sr));
        for (let i = 0; i < N; i++) y[i] += Math.sin((i / len) * 6.2831853 * kw) * E.whine * 0.16 * pt;
        if (E.blower) {
          // rotors turn with the crank: a chord that climbs with the revs, loud only while the engine pulls
          let e = 0;
          for (let i = 0; i < N; i++) e += y[i] * y[i];
          const kb = Math.max(1, Math.round(((rpm / 60) * 10.5 * len) / sr)),
            a = Math.sqrt(e / N) * E.blower * (0.35 + pt * 0.65) * (load ? 1 : 0.3);
          for (let i = 0; i < N; i++) {
            const p = (i / len) * 6.2831853 * kb;
            y[i] += (Math.sin(p) + Math.sin(p * 2 + 0.6) * 0.42 + Math.sin(p * 3 + 1.1) * 0.16) * a;
          }
        }
      }
      {
        let l1 = 0;
        const kl = 1 - Math.exp((-2 * Math.PI * 170) / sr);
        for (let i = 0; i < N; i++) {
          l1 += (y[i] - l1) * kl;
          y[i] -= l1 * 0.62;
        }
      } // tame the lowest octave so that laptop speakers get something to do
      const o = new Float32Array(len);
      let m = 0,
        dc = 0;
      for (let i = 0; i < len; i++) dc += y[len + i];
      dc /= len;
      for (let i = 0; i < len; i++) {
        o[i] = y[len + i] - dc;
        m += o[i] * o[i];
      }
      const rms = Math.sqrt(m / len) || 1,
        k = (load ? 0.2 : 0.13) / rms;
      for (let i = 0; i < len; i++) o[i] = Math.tanh(o[i] * k * (load ? 1.9 : 1.2)) * 0.62;
      loop[load ? 'on' : 'off'] = o;
    }
    out.push(loop);
  }
  return out;
}
