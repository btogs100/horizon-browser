// Every sound effect in the game, synthesized once at start-up. No samples.
import { noise, brown, svf, env, mix, norm, seamless, tone, osc, add, gain, drive, buf, mtof } from './dsp.js';
import { rng } from '../core/math.js';
const ex = (k) => (t) => Math.exp(-t * k);
const ad = (a, d) => (t) => (t < a ? t / a : Math.exp(-(t - a) * d));
/** Something struck: a few partials [ratio, loudness, decay] that do not quite fit together. */
const strike = (sec, sr, f, P) => {
  const o = buf(sec, sr);
  for (const [k, a, d] of P) mix(o, env(tone(sec, sr, f * k), ex(d), sr), 0, a);
  return o;
};
/** A plucked string (Karplus and Strong): a burst of noise going around in a loop that gets duller. */
const pluck = (sec, sr, f, seed = 1, damp = 0.996) => {
  const o = buf(sec, sr),
    n = Math.max(2, Math.round(sr / f)),
    R = rng(seed),
    ring = Float32Array.from({ length: n }, () => R() * 2 - 1);
  for (let i = 0; i < o.length; i++) {
    const a = i % n,
      b = (i + 1) % n;
    o[i] = ring[a];
    ring[a] = (ring[a] + ring[b]) * 0.5 * damp;
  }
  return o;
};
/** Two reeds that are a little out of tune with each other: an accordion. */
const reed = (sec, sr, f) =>
  svf(
    add(gain(osc(sec, sr, f * 0.9965, 'square', 0.32), 0.5), gain(osc(sec, sr, f * 1.0035, 'square', 0.28), 0.5)),
    'lp',
    3600,
    0.8,
    sr,
  );
const GLASS = [
  [1, 1, 9],
  [2.32, 0.55, 13],
  [4.25, 0.3, 20],
  [6.63, 0.14, 30],
];

export const SFX = {
  // the festival from outside: accordions, machinery, and several hundred people with their mouths full
  midway: (sr) => {
    const T = 12,
      o = gain(svf(brown(T, sr, 160), 'bp', 260, 0.6, sr), 0.5),
      R = rng(161),
      beat = T / 24,
      TUNE = [0, 3, 7, 12, 10, 8, 7, 8, 7, 5, 3, 2, 3, 7, 10, 8, 5, 2, 3, 0, -1, 0, 7, 0];
    TUNE.forEach((k, i) => {
      const at = Math.floor(i * beat * sr),
        pipe = (n, len, g) =>
          mix(
            o,
            env(
              add(tone(len, sr, mtof(n), 'saw'), gain(tone(len, sr, mtof(n) * 2.004, 'tri'), 0.5)),
              (t) => Math.min(1, t * 40) * Math.min(1, (len - t) * 16),
              sr,
            ),
            at,
            g,
          );
      pipe(72 + k, beat * 0.86, 0.09);
      if (i % 3 === 0) pipe(48 + [0, 0, 7, 0, 5, 7, 7, 0][i / 3], beat * 0.9, 0.12);
      else for (const n of [60, 64, 67]) pipe(n + ([0, 0, -1, 0, 0, -1, -1, 0][Math.floor(i / 3)] || 0), beat * 0.35, 0.035);
    });
    for (let k = 0; k < 46; k++) {
      // voices: not one word of it can be understood
      const len = 0.12 + R() * 0.34,
        f = 130 + R() * 260;
      mix(
        o,
        env(
          svf(
            osc(len, sr, (t) => f * (1 + 0.16 * Math.sin(t * 9 + k)), 'saw'),
            'bp',
            500 + R() * 1300,
            3,
            sr,
          ),
          (t) => Math.sin(Math.min(1, t / len) * 3.14),
          sr,
        ),
        Math.floor(R() * (T - 0.6) * sr),
        0.1 + R() * 0.16,
      );
    }
    for (const [t, len] of [
      [1.6, 2.4],
      [7.4, 2.9],
    ])
      // the ride goes over the top
      mix(
        o,
        env(
          svf(noise(len, sr, 162), 'bp', (q) => 300 + 900 * Math.sin((q / len) * 3.14), 1.2, sr),
          (q) => Math.sin(Math.min(1, q / len) * 3.14) ** 2 * (0.7 + 0.3 * Math.sin(q * 70)),
          sr,
        ),
        Math.floor(t * sr),
        0.6,
      );
    return norm(seamless(svf(o, 'lp', 3400, 0.7, sr), 0.4, sr), 0.6);
  },
  // people on a ride, at the moment at which they remember that they do not like rides
  scream: (sr) => {
    const o = buf(2.2, sr),
      R = rng(170);
    for (let k = 0; k < 7; k++) {
      const len = 0.8 + R() * 0.9,
        f = 420 + R() * 520,
        x = osc(len, sr, (t) => f * (1 + 0.5 * Math.sin(Math.min(1, t / len) * 2.6)) + 12 * Math.sin(t * 60 + k), 'saw');
      mix(
        o,
        env(
          add(svf(x.slice(), 'bp', 950 + R() * 400, 4, sr), gain(svf(x, 'bp', 2700 + R() * 600, 5, sr), 0.7)),
          (t) => Math.min(1, t * 9) * Math.min(1, (len - t) * 4),
          sr,
        ),
        Math.floor(R() * 0.45 * sr),
        0.3,
      );
    }
    return norm(o, 0.5);
  },
  // a firework, heard from the ground
  boom: (sr) => {
    const o = env(
        add(
          tone(1.8, sr, (t) => 92 * Math.exp(-t * 5) + 38),
          gain(svf(brown(1.8, sr, 171), 'lp', 520, 0.8, sr), 1.5),
        ),
        ad(0.003, 5),
        sr,
      ),
      R = rng(172);
    for (let k = 0; k < 70; k++)
      mix(
        o,
        env(svf(noise(0.02, sr, 180 + (k % 9)), 'hp', 2600, 0.8, sr), ex(200), sr),
        Math.floor((0.35 + R() * 1.25) * sr),
        0.24 * R() * (1 - k / 90),
      );
    return norm(o, 0.85);
  },
  // loops
  squeal: (sr) => {
    const a = tone(1.7, sr, (t) => 860 + Math.sin(t * 31) * 26 + Math.sin(t * 83) * 14, 'saw'),
      b = tone(1.7, sr, (t) => 1130 + Math.sin(t * 27 + 1) * 30, 'saw'),
      n = svf(noise(1.7, sr, 3), 'bp', 1000, 3, sr);
    return norm(seamless(svf(add(gain(a, 0.35), gain(b, 0.25), gain(n, 1.4)), 'bp', 1050, 1.6, sr), 0.2, sr), 0.7);
  },
  gravel: (sr) => {
    const o = svf(noise(2.2, sr, 4), 'bp', 900, 0.8, sr),
      R = rng(6);
    for (let k = 0; k < 340; k++)
      mix(
        o,
        env(svf(noise(0.018, sr, k + 9), 'bp', 1400 + R() * 2600, 3, sr), ex(240), sr),
        Math.floor(R() * o.length * 0.98),
        0.9 + R() * 1.6,
      );
    return norm(seamless(o, 0.25, sr), 0.75);
  },
  road: (sr) => norm(seamless(svf(brown(2.4, sr, 5), 'lp', 420, 0.7, sr), 0.3, sr), 0.8),
  wind: (sr) =>
    norm(
      seamless(
        add(
          svf(noise(3.2, sr, 7), 'bp', (t) => 520 + 160 * Math.sin(t * 1.96), 0.8, sr),
          gain(svf(noise(3.2, sr, 8), 'bp', 1700, 0.7, sr), 0.28),
        ),
        0.4,
        sr,
      ),
      0.7,
    ),
  rain: (sr) => {
    const o = gain(svf(noise(3, sr, 9), 'hp', 1800, 0.7, sr), 0.3),
      R = rng(4);
    for (let k = 0; k < 520; k++)
      mix(o, env(tone(0.012, sr, 1800 + R() * 3600), ex(420), sr), Math.floor(R() * o.length * 0.99), 0.12 + R() * 0.3);
    return norm(seamless(o, 0.3, sr), 0.6);
  },
  scrape: (sr) =>
    norm(
      seamless(
        add(
          svf(noise(1.4, sr, 11), 'bp', 2300, 1.3, sr),
          gain(svf(noise(1.4, sr, 12), 'bp', 620, 4, sr), 1.4),
          gain(
            tone(1.4, sr, (t) => 1450 + 90 * Math.sin(t * 47), 'saw'),
            0.1,
          ),
        ),
        0.15,
        sr,
      ),
      0.7,
    ),
  crickets: (sr) => {
    const o = buf(4, sr),
      R = rng(14);
    for (let v = 0; v < 5; v++) {
      const f = 3900 + R() * 900,
        r = 0.42 + R() * 0.3;
      for (let t = R() * r; t < 3.8; t += r)
        for (let k = 0; k < 3; k++)
          mix(
            o,
            env(tone(0.03, sr, f), (q) => Math.sin(Math.min(1, q / 0.03) * 3.14), sr),
            Math.floor((t + k * 0.045) * sr),
            0.1 + v * 0.02,
          );
    }
    return norm(seamless(o, 0.3, sr), 0.4);
  },
  birds: (sr) => {
    const o = buf(9, sr),
      R = rng(17);
    for (let k = 0; k < 17; k++) {
      const t0 = R() * 8,
        f = 2100 + R() * 2200,
        n = 2 + Math.floor(R() * 5),
        up = (R() < 0.5 ? 1 : -1) * (2500 + R() * 6500);
      for (let i = 0; i < n; i++)
        mix(
          o,
          env(
            tone(0.09, sr, (t) => f + up * t + Math.sin(t * 160) * 180),
            (t) => Math.sin(Math.min(1, t / 0.09) * 3.14),
            sr,
          ),
          Math.floor((t0 + i * 0.13) * sr),
          0.12 + R() * 0.2,
        );
    }
    return norm(seamless(o, 0.5, sr), 0.4);
  },
  crowd: (sr) => {
    const o = buf(4, sr);
    for (let v = 0; v < 26; v++) {
      const R = rng(60 + v),
        f = 170 + R() * 260;
      mix(
        o,
        svf(
          env(
            tone(4, sr, (t) => f * (1 + 0.05 * Math.sin(t * 2 + v) + 0.02 * Math.sin(t * 37 + v)), 'saw'),
            (t) => 0.5 + 0.5 * Math.sin(t * (0.9 + v * 0.13) + v),
            sr,
          ),
          'bp',
          700 + (v % 5) * 260,
          2,
          sr,
        ),
        0,
        0.12,
      );
    }
    mix(o, svf(noise(4, sr, 19), 'bp', 1300, 0.8, sr), 0, 0.35);
    return norm(seamless(o, 0.4, sr), 0.6);
  },
  spool: (sr) => norm(seamless(add(tone(1, sr, 3100), gain(svf(noise(1, sr, 21), 'bp', 3100, 9, sr), 1.2)), 0.1, sr), 0.4),
  // soft crunch of packed snow
  snow: (sr) => {
    const o = gain(svf(noise(2.4, sr, 61), 'lp', 520, 0.7, sr), 0.9),
      R = rng(62);
    for (let k = 0; k < 420; k++)
      mix(
        o,
        env(svf(noise(0.03, sr, 70 + k), 'bp', 380 + R() * 900, 2.2, sr), (t) => Math.sin(Math.min(1, t / 0.03) * 3.14), sr),
        Math.floor(R() * o.length * 0.98),
        0.5 + R() * 1.3,
      );
    return norm(seamless(o, 0.3, sr), 0.75);
  },
  // wind over a bare ridge: slow gusts with a moan in them
  gale: (sr) => {
    const g = (t) => 0.45 + 0.35 * Math.sin(t * 0.785) + 0.2 * Math.sin(t * 2.356 + 1);
    return norm(
      seamless(
        add(
          env(
            svf(brown(9, sr, 63), 'bp', (t) => 260 + 150 * g(t), 0.9, sr),
            g,
            sr,
          ),
          gain(
            env(
              svf(noise(9, sr, 64), 'bp', (t) => 520 + 380 * g(t), 7, sr),
              (t) => g(t) * g(t),
              sr,
            ),
            0.5,
          ),
        ),
        1,
        sr,
      ),
      0.7,
    );
  },
  // cicadas: thousands of tiny ratchets that breathe together
  cicadas: (sr) => {
    const o = buf(6, sr);
    for (const [f, rate, slow, seed, g] of [
      [4700, 172, 0.5, 71, 1],
      [6100, 143, 0.66, 72, 0.7],
      [5300, 196, 0.33, 73, 0.55],
    ])
      mix(
        o,
        env(
          svf(noise(6, sr, seed), 'bp', f, 5, sr),
          (t) =>
            Math.pow(0.5 + 0.5 * Math.sin(t * rate * 6.2832), 3) *
            (0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(t * slow * 6.2832 + seed), 1.5)),
          sr,
        ),
        0,
        g,
      );
    return norm(seamless(o, 0.4, sr), 0.4);
  },
  // the sea: one wave comes in while the last one is still leaving
  sea: (sr) => {
    const o = buf(10, sr);
    for (const [at, len, f, seed] of [
      [0, 5.4, 760, 81],
      [2.9, 5.8, 620, 82],
      [5.7, 4.3, 880, 83],
    ])
      mix(
        o,
        env(
          svf(noise(len, sr, seed), 'lp', (t) => f * (0.45 + 1.2 * Math.exp(-(((t - len * 0.42) / (len * 0.2)) ** 2))), 0.7, sr),
          (t) => Math.exp(-(((t - len * 0.46) / (len * 0.22)) ** 2)),
          sr,
        ),
        Math.floor(at * sr),
        1,
      );
    mix(o, svf(brown(10, sr, 84), 'lp', 240, 0.7, sr), 0, 0.35);
    return norm(seamless(o, 0.8, sr), 0.6);
  },
  // an outboard motor that has never been serviced; played faster as the boat gets going
  outboard: (sr) => {
    const a = tone(1.6, sr, 62.5, 'saw'),
      b = tone(1.6, sr, 125, 'square'),
      n = env(svf(noise(1.6, sr, 85), 'bp', 700, 0.8, sr), (t) => 0.5 + 0.5 * Math.sin(t * 62.5 * 6.2832), sr);
    return norm(seamless(svf(drive(add(gain(a, 0.9), gain(b, 0.25), gain(n, 0.9)), 1.8), 'lp', 1900, 0.8, sr), 0.1, sr), 0.7);
  },
  // two tons of cheese on asphalt
  rumble: (sr) => {
    const o = env(svf(brown(2, sr, 86), 'lp', 190, 0.9, sr), (t) => 0.75 + 0.25 * Math.sin(t * 3.1416 * 2), sr);
    for (const [t, g] of [
      [0.1, 1],
      [0.62, 0.55],
      [1.1, 0.9],
      [1.62, 0.5],
    ])
      mix(
        o,
        env(
          tone(0.32, sr, (q) => 74 * Math.exp(-q * 7) + 38),
          ad(0.01, 12),
          sr,
        ),
        Math.floor(t * sr),
        g * 0.9,
      );
    return norm(seamless(o, 0.2, sr), 0.85);
  },
  // one-shots
  // a church bell: hum, prime, minor third, fifth, octave and what rings above them
  bell: (sr) =>
    norm(
      add(
        strike(5, sr, 233, [
          [0.5, 0.7, 0.55],
          [1, 1, 0.9],
          [1.19, 0.75, 1.3],
          [1.5, 0.4, 1.8],
          [2, 0.8, 1.6],
          [2.74, 0.3, 3],
          [3.01, 0.25, 3.4],
          [4.16, 0.16, 5],
        ]),
        gain(env(svf(noise(0.08, sr, 87), 'bp', 1500, 1.5, sr), ex(60), sr), 0.6),
      ),
      0.75,
    ),
  gull: (sr) => {
    const o = buf(2.3, sr);
    for (const [at, len, f] of [
      [0, 0.52, 1250],
      [0.62, 0.34, 1330],
      [1.02, 0.3, 1290],
      [1.38, 0.28, 1240],
    ])
      mix(
        o,
        env(
          svf(
            osc(len, sr, (t) => f * (1 + 0.32 * Math.sin(Math.min(1, t / len) * 3.1416)) + 26 * Math.sin(t * 170), 'saw'),
            'bp',
            2300,
            1.6,
            sr,
          ),
          (t) => Math.pow(Math.max(0, Math.sin(Math.min(1, t / len) * 3.1415)), 0.7),
          sr,
        ),
        Math.floor(at * sr),
        0.6,
      );
    return norm(o, 0.5);
  },
  // horns to win at the griddle
  accordion: (sr) => {
    const o = buf(1.5, sr);
    for (const [t, len, notes] of [
      [0, 0.15, [76]],
      [0.15, 0.15, [79]],
      [0.3, 0.15, [83]],
      [0.45, 0.95, [84, 79, 76, 60]],
    ])
      for (const n of notes)
        mix(
          o,
          env(reed(len, sr, mtof(n)), (q) => Math.min(1, q * 45) * Math.min(1, (len - q) * 16), sr),
          Math.floor(t * sr),
          0.4,
        );
    return norm(o, 0.65);
  },
  tenor: (sr) => {
    const f = (t) =>
        mtof(t < 0.32 ? 62 + t * 3 : t < 0.42 ? 63 + (t - 0.32) * 40 : 67) * (1 + 0.016 * Math.min(1, t * 2) * Math.sin(t * 35)),
      v = add(osc(1.9, sr, f, 'saw'), gain(noise(1.9, sr, 88), 0.05)),
      o = buf(1.9, sr);
    for (const [q, r, g] of [
      [520, 6, 1],
      [930, 7, 0.75],
      [2650, 9, 0.5],
      [3100, 9, 0.35],
    ])
      mix(o, svf(Float32Array.from(v), 'bp', q, r, sr), 0, g);
    return norm(
      env(o, (t) => Math.min(1, t * 14) * Math.min(1, (1.9 - t) * 5), sr),
      0.7,
    );
  },
  cowbell: (sr) => {
    const o = buf(1.5, sr);
    for (const [t, g] of [
      [0, 1],
      [0.24, 0.7],
      [0.42, 0.9],
      [0.72, 1],
    ])
      mix(
        o,
        env(svf(add(tone(0.6, sr, 562, 'square'), gain(tone(0.6, sr, 846, 'square'), 0.8)), 'bp', 1150, 1.6, sr), ex(9), sr),
        Math.floor(t * sr),
        g * 0.6,
      );
    return norm(o, 0.65);
  },
  // the countdown is played on a frying pan
  beep: (sr) =>
    norm(
      strike(0.5, sr, 830, [
        [1, 1, 11],
        [1.72, 0.6, 15],
        [2.61, 0.35, 22],
        [0.5, 0.4, 16],
      ]),
      0.6,
    ),
  go: (sr) =>
    norm(
      add(
        strike(1.2, sr, 640, [
          [1, 1, 4.5],
          [1.66, 0.7, 6],
          [2.43, 0.5, 8],
          [3.7, 0.3, 11],
        ]),
        ...[72, 76, 79].map((n) =>
          gain(
            env(reed(0.7, sr, mtof(n)), (t) => Math.min(1, t * 60) * Math.min(1, (0.7 - t) * 6), sr),
            0.4,
          ),
        ),
      ),
      0.65,
    ),
  // a checkpoint is two glasses touching
  gate: (sr) => {
    const o = strike(0.7, sr, 1870, GLASS);
    mix(o, strike(0.65, sr, 2230, GLASS), Math.floor(0.035 * sr), 0.8);
    return norm(o, 0.5);
  },
  lap: (sr) => {
    const o = buf(1.2, sr);
    [1568, 1976, 2349, 3136].forEach((f, i) => mix(o, strike(0.9, sr, f, GLASS), Math.floor(i * 0.085 * sr), 0.6));
    return norm(o, 0.55);
  },
  win: (sr) => {
    const o = buf(3, sr);
    for (const [t, len, notes] of [
      [0, 0.13, [67, 72]],
      [0.14, 0.13, [71, 74]],
      [0.28, 0.13, [72, 76]],
      [0.42, 0.26, [76, 79]],
      [0.7, 0.13, [74, 77]],
      [0.84, 0.13, [76, 79]],
      [0.98, 0.26, [79, 83]],
      [1.26, 1.5, [84, 79, 76, 72]],
    ])
      for (const n of notes)
        mix(
          o,
          env(reed(len, sr, mtof(n)), (q) => Math.min(1, q * 60) * Math.min(1, (len - q) * (len > 1 ? 2.2 : 22)), sr),
          Math.floor(t * sr),
          0.3,
        );
    for (const [t, n] of [
      [0, 48],
      [0.42, 55],
      [0.98, 43],
      [1.26, 48],
    ])
      mix(o, pluck(1.4, sr, mtof(n), n, 0.997), Math.floor(t * sr), 0.5);
    return norm(o, 0.7);
  },
  lose: (sr) => {
    const o = buf(1.7, sr);
    for (const [t, len, n] of [
      [0, 0.24, 67],
      [0.26, 0.24, 66],
      [0.52, 0.24, 65],
      [0.78, 0.8, 64],
    ])
      mix(
        o,
        env(
          reed(len, sr, mtof(n) * (n === 64 ? 0.995 : 1)),
          (q) => Math.min(1, q * 40) * Math.min(1, (len - q) * 6) * (1 - (n === 64 ? 0.35 * (0.5 + 0.5 * Math.sin(q * 38)) : 0)),
          sr,
        ),
        Math.floor(t * sr),
        0.4,
      );
    return norm(o, 0.5);
  },
  // a mandolin that has seen something
  find: (sr) => {
    const o = buf(2.4, sr);
    [
      [0, 69],
      [0.09, 73],
      [0.18, 76],
      [0.27, 81],
    ].forEach(([t, n]) => mix(o, pluck(1.6, sr, mtof(n), n, 0.994), Math.floor(t * sr), 0.5));
    for (let k = 0; k < 14; k++)
      mix(
        o,
        pluck(0.5, sr, mtof(85), 40 + k, 0.99),
        Math.floor((0.42 + k * 0.075) * sr),
        0.42 * Math.sin(((k + 1) / 15) * 3.1416),
      );
    return norm(o, 0.6);
  },
  hit1: (sr) =>
    norm(
      drive(
        add(
          env(svf(noise(0.6, sr, 23), 'lp', 1500, 0.8, sr), ex(12), sr),
          env(
            tone(0.4, sr, (t) => 95 * Math.exp(-t * 6) + 42),
            ex(9),
            sr,
          ),
          gain(env(tone(0.5, sr, 520, 'square'), ex(26), sr), 0.18),
        ),
        1.8,
      ),
      0.95,
    ),
  hit2: (sr) => {
    const o = env(svf(noise(0.8, sr, 24), 'bp', 900, 0.7, sr), ex(9), sr),
      R = rng(25);
    for (let k = 0; k < 16; k++)
      mix(o, env(tone(0.16, sr, 900 + R() * 3400, 'tri'), ex(28), sr), Math.floor(R() * 0.32 * sr), 0.25 * R());
    mix(
      o,
      env(
        tone(0.4, sr, (t) => 130 * Math.exp(-t * 9) + 40),
        ex(10),
        sr,
      ),
      0,
      1,
    );
    return norm(drive(o, 1.7), 0.95);
  },
  bump: (sr) =>
    norm(
      add(
        env(
          tone(0.25, sr, (t) => 120 * Math.exp(-t * 12) + 50),
          ex(16),
          sr,
        ),
        env(svf(noise(0.12, sr, 26), 'lp', 700, 0.8, sr), ex(34), sr),
      ),
      0.8,
    ),
  wood: (sr) => {
    const o = buf(0.9, sr),
      R = rng(27);
    for (let k = 0; k < 14; k++)
      mix(
        o,
        env(svf(noise(0.09, sr, 90 + k), 'bp', 500 + R() * 1700, 5, sr), ex(46), sr),
        Math.floor(Math.pow(R(), 1.6) * 0.42 * sr),
        0.5 + R(),
      );
    return norm(drive(o, 1.6), 0.9);
  },
  leaves: (sr) => norm(env(svf(noise(0.5, sr, 28), 'bp', 3300, 0.8, sr), ad(0.03, 9), sr), 0.45),
  splash: (sr) =>
    norm(
      env(
        svf(noise(0.9, sr, 29), 'bp', (t) => 2600 * Math.exp(-t * 2.4) + 500, 0.8, sr),
        ad(0.02, 5),
        sr,
      ),
      0.6,
    ),
  blowoff: (sr) =>
    norm(
      env(
        add(
          svf(noise(0.42, sr, 30), 'bp', (t) => 4200 - t * 5200, 1.6, sr),
          gain(svf(noise(0.42, sr, 31), 'hp', 3200, 0.7, sr), 0.4),
        ),
        (t) => ad(0.012, 9)(t) * (0.75 + 0.25 * Math.sin(t * 170)),
        sr,
      ),
      0.5,
    ),
  pop: (sr) =>
    norm(
      drive(
        env(
          add(
            svf(noise(0.16, sr, 32), 'lp', 1900, 0.9, sr),
            tone(0.16, sr, (t) => 170 * Math.exp(-t * 20) + 60),
          ),
          ex(34),
          sr,
        ),
        2.6,
      ),
      0.8,
    ),
  shift: (sr) => norm(env(svf(noise(0.07, sr, 33), 'bp', 1500, 1.6, sr), ex(70), sr), 0.35),
  thunder: (sr) =>
    norm(
      env(
        add(
          svf(brown(4.5, sr, 34), 'lp', (t) => 260 * Math.exp(-t * 0.4) + 60, 0.7, sr),
          gain(env(svf(noise(0.5, sr, 35), 'lp', 2600, 0.7, sr), ex(9), sr), 0.4),
        ),
        (t) => Math.min(1, t * 22) * Math.exp(-t * 0.85) * (0.65 + 0.35 * Math.sin(t * 9) * Math.sin(t * 5.1)),
        sr,
      ),
      0.9,
    ),
  horn: (sr) =>
    norm(
      env(
        svf(add(tone(0.55, sr, 370, 'saw'), tone(0.55, sr, 466, 'saw')), 'lp', 2300, 0.8, sr),
        (t) => Math.min(1, t * 60) * Math.min(1, (0.55 - t) * 30),
        sr,
      ),
      0.6,
    ),
  hornOld: (sr) =>
    norm(
      env(
        svf(
          tone(0.5, sr, (t) => 300 + 40 * Math.min(1, t * 14), 'square'),
          'bp',
          800,
          1.4,
          sr,
        ),
        (t) => Math.min(1, t * 40) * Math.min(1, (0.5 - t) * 24),
        sr,
      ),
      0.6,
    ),
  hornBus: (sr) =>
    norm(
      env(
        svf(add(tone(0.9, sr, 233, 'saw'), tone(0.9, sr, 277, 'saw'), tone(0.9, sr, 349, 'saw')), 'lp', 1500, 0.8, sr),
        (t) => Math.min(1, t * 30) * Math.min(1, (0.9 - t) * 14),
        sr,
      ),
      0.65,
    ),
  coin: (sr) => {
    const o = buf(0.6, sr);
    [
      [0, 88],
      [0.06, 93],
    ].forEach(([t, n]) =>
      mix(o, env(add(tone(0.5, sr, mtof(n)), gain(tone(0.5, sr, mtof(n) * 2.41), 0.3)), ex(10), sr), Math.floor(t * sr), 0.5),
    );
    return norm(o, 0.45);
  },
  click: (sr) =>
    norm(env(add(tone(0.05, sr, 900, 'tri'), gain(svf(noise(0.05, sr, 37), 'bp', 2600, 2, sr), 0.6)), ex(90), sr), 0.35),
  hover: (sr) => norm(env(tone(0.035, sr, 1300, 'tri'), ex(120), sr), 0.14),
  back: (sr) =>
    norm(
      env(
        tone(0.1, sr, (t) => 700 - t * 2600, 'tri'),
        ex(36),
        sr,
      ),
      0.32,
    ),
  tick: (sr) => norm(env(add(svf(noise(0.03, sr, 38), 'bp', 3000, 3, sr), tone(0.03, sr, 1900, 'tri')), ex(150), sr), 0.45),
  warn: (sr) =>
    norm(
      env(
        svf(
          tone(0.34, sr, (t) => (t % 0.17 < 0.085 ? 440 : 370), 'square'),
          'lp',
          1500,
          0.8,
          sr,
        ),
        (t) => Math.min(1, t * 90) * Math.min(1, (0.34 - t) * 40),
        sr,
      ),
      0.4,
    ),
  shutter: (sr) => {
    const o = buf(0.2, sr);
    for (const t of [0, 0.075]) mix(o, env(svf(noise(0.05, sr, 39), 'bp', 3400, 1.2, sr), ex(110), sr), Math.floor(t * sr), 1);
    return norm(o, 0.5);
  },
  repair: (sr) => {
    const o = buf(0.9, sr);
    for (let k = 0; k < 7; k++)
      mix(o, env(svf(noise(0.05, sr, 40 + k), 'bp', 2500, 3, sr), ex(80), sr), Math.floor(k * 0.075 * sr), 0.7);
    mix(o, env(tone(0.4, sr, mtof(79), 'tri'), ex(9), sr), Math.floor(0.55 * sr), 0.4);
    return norm(o, 0.5);
  },
  step: (sr) => norm(env(svf(noise(0.06, sr, 50), 'lp', 900, 0.8, sr), ex(60), sr), 0.3),
};
export const LOOPS = new Set([
  'midway',
  'squeal',
  'gravel',
  'road',
  'wind',
  'rain',
  'scrape',
  'snow',
  'gale',
  'outboard',
  'rumble',
  'cicadas',
  'sea',
  'crickets',
  'birds',
  'crowd',
  'spool',
]);
