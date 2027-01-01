// Everybody who plays at the festival, written in code. Every station is a style function that writes eight bars at a time;
// melodies come from seeded motifs, so a theme returns when its section returns. All music is original and generated.
import { rng } from '../core/math.js';
import { buf, svf, env, mix, tone, noise, osc, add, gain, drive, mtof, TAU } from './dsp.js';

const ad = (a, d) => (t) => (t < a ? t / a : Math.exp(-(t - a) * d)),
  gate = (a, len, r) => (t) => (t < a ? t / a : t < len ? 1 : Math.max(0, 1 - (t - len) / r));
const MIN = [0, 2, 3, 5, 7, 8, 10],
  HARM = [0, 2, 3, 5, 7, 8, 11],
  SWING = [0, 2, 3, 5, 6, 7, 9, 11],
  MAJ = [0, 2, 4, 5, 7, 9, 11],
  PEN = [0, 2, 4, 7, 9],
  BLUES = [0, 3, 5, 7, 10],
  MIXO = [0, 2, 4, 5, 7, 9, 10];

class Band {
  constructor(bpm, bars, sr, beats = 4, tail = 2.4) {
    this.sr = sr;
    this.spb = 60 / bpm;
    this.bars = bars;
    this.dur = bars * beats * this.spb;
    const n = Math.round((this.dur + tail) * sr);
    this.L = new Float32Array(n);
    this.R = new Float32Array(n);
    this.S = new Float32Array(n);
    this.sw = 0;
    this.c = new Map();
  }
  /** Beat to sample position; swing delays every second eighth note. */
  pos(b) {
    const f = b * 2,
      i = Math.floor(f),
      d = f - i;
    let t = b;
    if (this.sw) t = (i + (i % 2 ? this.sw * (1 - d) : this.sw * d)) / 2 + d / 2;
    return Math.round(t * this.spb * this.sr);
  }
  play(x, b, g = 1, pan = 0, send = 0) {
    const at = this.pos(b);
    const l = g * Math.cos((pan + 1) * 0.7854) * 1.3,
      r = g * Math.sin((pan + 1) * 0.7854) * 1.3;
    const n = Math.min(x.length, this.L.length - at);
    for (let i = Math.max(0, -at); i < n; i++) {
      const v = x[i];
      this.L[at + i] += v * l;
      this.R[at + i] += v * r;
      if (send) this.S[at + i] += v * g * send;
    }
  }
  /** Caches an instrument sound so that repeated notes cost nothing. */
  get(k, f) {
    let v = this.c.get(k);
    if (!v) this.c.set(k, (v = f()));
    return v;
  }
  // --- floor, hands and brushes
  kick(b, g = 1, d = 0.3, hi = 120) {
    this.play(
      this.get(`k${d}${hi}`, () =>
        drive(
          add(
            env(
              tone(d, this.sr, (t) => 47 + hi * Math.exp(-t * 34)),
              (t) => Math.exp(-t * (2.2 / d)) * Math.min(1, (d - t) * 60),
              this.sr,
            ),
            gain(env(noise(0.02, this.sr, 1), ad(0.0005, 260), this.sr), 0.2),
          ),
          1.5,
        ),
      ),
      b,
      g * 0.84,
    );
  }
  snare(b, g = 1, d = 0.2, f = 185, send = 0.12) {
    this.play(
      this.get(`s${d}${f}`, () =>
        add(
          env(svf(noise(d, this.sr, 2), 'bp', 2600, 0.6, this.sr), ad(0.001, 3.6 / d), this.sr),
          gain(
            env(
              tone(0.12, this.sr, (t) => f + 90 * Math.exp(-t * 60)),
              ad(0.001, 26),
              this.sr,
            ),
            0.7,
          ),
        ),
      ),
      b,
      g * 0.6,
      0.04,
      send,
    );
  }
  clap(b, g = 1) {
    this.play(
      this.get('clap', () => {
        const o = buf(0.24, this.sr);
        for (const [t, a] of [
          [0, 0.7],
          [0.009, 0.8],
          [0.019, 0.7],
          [0.027, 0.9],
        ])
          mix(
            o,
            env(
              svf(noise(0.2, this.sr, 3 + t * 1000), 'bp', 1250 + t * 9000, 1.1, this.sr),
              ad(0.001, t > 0.025 ? 24 : 110),
              this.sr,
            ),
            Math.round(t * this.sr),
            a,
          );
        return o;
      }),
      b,
      g * 0.62,
      -0.05,
      0.26,
    );
  }
  hat(b, g = 1, open = 0, pan = 0.22) {
    this.play(
      this.get(`h${open}`, () =>
        env(svf(noise(open ? 0.3 : 0.06, this.sr, 4), 'hp', 7200, 0.8, this.sr), ad(0.0008, open ? 13 : 85), this.sr),
      ),
      b,
      g * 0.3,
      pan,
    );
  }
  brush(b, g = 1, long = 0, pan = 0.12) {
    this.play(
      this.get(`br${long}`, () => {
        const d = long ? 0.34 : 0.1;
        return add(
          env(
            svf(noise(d, this.sr, 33), 'bp', 3600, 0.55, this.sr),
            long ? (t) => Math.sin(Math.min(1, t / d) * 3.14) * 0.8 : ad(0.006, 34),
            this.sr,
          ),
          gain(env(tone(d, this.sr, 190), ad(0.001, 34), this.sr), long ? 0 : 0.35),
        );
      }),
      b,
      g * 0.42,
      pan,
      0.08,
    );
  }
  tom(b, f, g = 1, pan = 0) {
    this.play(
      this.get('t' + f, () =>
        add(
          env(
            tone(0.34, this.sr, (t) => f * (1 + 0.3 * Math.exp(-t * 34))),
            ad(0.001, 10),
            this.sr,
          ),
          gain(env(svf(noise(0.08, this.sr, 8), 'bp', 1500, 1, this.sr), ad(0.0005, 60), this.sr), 0.3),
        ),
      ),
      b,
      g * 0.55,
      pan,
      0.2,
    );
  }
  // --- strings
  bass(b, n, d, g = 1, cut = 1500) {
    this.play(
      this.get(`b${n}${d.toFixed(2)}${cut}`, () => {
        const s = d * this.spb,
          f = mtof(n);
        const x = svf(
          add(osc(s + 0.06, this.sr, f), gain(osc(s + 0.06, this.sr, f * 1.006), 0.7), gain(tone(s + 0.06, this.sr, f), 0.7)),
          'lp',
          (t) => 230 + cut * Math.exp(-t * 13),
          1.4,
          this.sr,
        );
        return drive(env(x, gate(0.004, s * 0.92, 0.05), this.sr), 1.1);
      }),
      b,
      g * 0.55,
    );
  }
  /** Upright bass, plucked with a thumb. */
  upright(b, n, d, g = 1) {
    this.play(
      this.get(`u${n}${d.toFixed(2)}`, () => {
        const s = d * this.spb,
          f = mtof(n),
          fr = (t) => f * (1 + 0.012 * Math.exp(-t * 30));
        return drive(
          env(
            add(
              gain(tone(s + 0.08, this.sr, fr), 1),
              gain(
                env(
                  tone(s + 0.08, this.sr, (t) => fr(t) * 2),
                  ad(0.002, 5),
                  this.sr,
                ),
                0.5,
              ),
              gain(
                env(
                  tone(s + 0.08, this.sr, (t) => fr(t) * 3),
                  ad(0.002, 9),
                  this.sr,
                ),
                0.26,
              ),
              gain(env(svf(noise(0.06, this.sr, 35), 'bp', 780, 1.4, this.sr), ad(0.0006, 60), this.sr), 0.5),
            ),
            (t) => Math.min(1, t * 220) * Math.exp(-t * 2.1) * Math.min(1, Math.max(0, (s + 0.08 - t) * 16)),
            this.sr,
          ),
          1.15,
        );
      }),
      b,
      g * 0.6,
      0.02,
      0.05,
    );
  }
  /** Plucked string (Karplus-Strong). */
  _string(n, s, bright, damp, seed = 100) {
    // the averaging filter hands back half a sample, the all-pass filter makes up the rest of the period
    const N = this.sr / mtof(n) + 0.5,
      m = Math.floor(N - 0.2),
      fr = (1 - (N - m)) / (1 + (N - m));
    const line = noise(m / this.sr + 0.001, this.sr, seed + n);
    let q = 0;
    for (let i = 0; i < line.length; i++) {
      q += (line[i] - q) * bright;
      line[i] = q;
    }
    const pk = Math.floor(m * 0.17),
      l2 = line.slice();
    for (let i = 0; i < m; i++) line[i] = l2[i] - l2[(i + pk) % m] * 0.8;
    const o = buf(s, this.sr);
    let i0 = 0,
      last = 0,
      ap = 0;
    for (let i = 0; i < o.length; i++) {
      const v = line[i0],
        w = line[(i0 + 1) % m],
        lp = (v + w) * 0.5 * damp,
        y = fr * lp + last - fr * ap;
      last = lp;
      ap = y;
      o[i] = v;
      line[i0] = y;
      i0 = (i0 + 1) % m;
    }
    return o;
  }
  pluck(b, n, d, g = 1, { pan = 0, send = 0.2, bright = 0.5, dr = 0, damp = 0.996, trem = 0 } = {}) {
    this.play(
      this.get(`p${n}${d.toFixed(2)}${bright}${dr}${damp}${trem}`, () => {
        const s = d * this.spb + 0.12,
          o = env(this._string(n, s, bright, damp), gate(0.001, s - 0.12, 0.12), this.sr);
        if (trem) env(o, (t) => 1 - trem * (0.5 + 0.5 * Math.sin(t * 40)), this.sr);
        return dr ? drive(gain(o, dr), 1) : o;
      }),
      b,
      g * 0.6,
      pan,
      send,
    );
  }
  /** Short dry guitar chord: the snare drum of a band without a drummer. */
  chop(b, notes, g = 1, pan = 0.38) {
    this.play(
      this.get(`ch${notes.join()}`, () => {
        const o = buf(0.16, this.sr);
        notes.forEach((n, k) =>
          mix(
            o,
            env(this._string(n, 0.13, 0.95, 0.955, 500 + k), ad(0.0006, 26), this.sr),
            Math.round(k * 0.0035 * this.sr),
            0.8,
          ),
        );
        return o;
      }),
      b,
      g * 0.44,
      pan,
      0.08,
    );
  }
  strum(b, notes, d, g = 1, o = {}) {
    notes.forEach((n, k) =>
      this.pluck(b + k * 0.018, n, d, g * (1 - k * 0.06), { bright: 0.42, damp: 0.9955, send: 0.14, ...o }),
    );
  }
  /** Bowed string with a wooden body. */
  violin(b, n, d, g = 1, pan = 0.2, send = 0.26) {
    this.play(
      this.get(`f${n}${d.toFixed(2)}`, () => {
        const s = d * this.spb,
          f = mtof(n),
          fq = (t) => f * (1 - 0.028 * Math.exp(-t * 26) + 0.0065 * Math.sin(t * 35.5) * Math.min(1, Math.max(0, t - 0.14) * 7));
        const x = add(
            osc(s + 0.1, this.sr, fq),
            gain(
              osc(s + 0.1, this.sr, (t) => fq(t) * 1.0035),
              0.5,
            ),
          ),
          n1 = svf(noise(s + 0.1, this.sr, 37), 'bp', 2600, 0.8, this.sr);
        return env(
          add(
            gain(svf(x.slice(), 'bp', 480, 1.6, this.sr), 0.9),
            gain(svf(x.slice(), 'bp', 1250, 1.9, this.sr), 0.85),
            gain(svf(x, 'bp', 3000, 1.7, this.sr), 0.5),
            gain(n1, 0.07),
          ),
          (t) => gate(0.035, s, 0.08)(t) * (0.82 + 0.18 * Math.sin(Math.min(1, t / Math.max(0.1, s)) * 3.14)),
          this.sr,
        );
      }),
      b,
      g * 0.3,
      pan,
      send,
    );
  }
  /** Somebody whistling with their hands in their pockets. */
  lips(b, n, d, g = 1, from = n) {
    this.play(
      this.get(`l${n}${d.toFixed(2)}${from}`, () => {
        const s = d * this.spb,
          f0 = mtof(from),
          f1 = mtof(n),
          fq = (t) =>
            (f1 + (f0 - f1) * Math.exp(-t * 30)) * (1 + 0.007 * Math.sin(t * 34) * Math.min(1, Math.max(0, t - 0.16) * 6));
        return env(
          add(tone(s + 0.12, this.sr, fq), gain(svf(noise(s + 0.12, this.sr, 39), 'bp', f1, 14, this.sr), 0.5)),
          gate(0.045, s, 0.11),
          this.sr,
        );
      }),
      b,
      g * 0.13,
      0.08,
      0.36,
    );
  }
  /** Loud guitar: root, fifth and octave through a small, angry amplifier. */
  power(b, n, d, g = 1, mute = 0) {
    this.play(
      this.get(`x${n}${d.toFixed(2)}${mute}`, () => {
        const s = d * this.spb,
          f = mtof(n);
        const x = add(
          osc(s + 0.06, this.sr, f),
          osc(s + 0.06, this.sr, f * 1.4983),
          gain(osc(s + 0.06, this.sr, f * 2.004), 0.7),
        );
        env(x, mute ? ad(0.002, 15) : (t) => Math.min(1, t * 400) * Math.exp(-t * 0.8), this.sr);
        return env(
          svf(svf(drive(x, 2.6), 'lp', mute ? 1500 : 2700, 0.9, this.sr), 'hp', 110, 0.7, this.sr),
          gate(0.002, s, 0.05),
          this.sr,
        );
      }),
      b,
      g * 0.16,
      -0.26,
      0.07,
    );
  }
  /** Mandolin: two strings per note, and the note repeated for as long as it has to last. */
  mando(b, n, d, g = 1, pan = -0.28, trem = 1) {
    const x = this.get(`md${n}`, () => {
      const s = 0.42,
        a = this._string(n, s, 0.8, 0.99, 700),
        c = this._string(n + 0.07, s, 0.84, 0.989, 731);
      return env(add(gain(a, 0.7), gain(c, 0.6)), (t) => Math.min(1, t * 900) * Math.min(1, Math.max(0, (s - t) * 14)), this.sr);
    });
    if (!trem || d < 0.85 * Math.max(1, 0.45 / this.spb)) return this.play(x, b, g * 0.58, pan, 0.26);
    const st = 1 / Math.max(2, Math.round(this.spb / 0.078));
    for (let t = 0, k = 0; t < d - st * 0.6; t += st, k++)
      this.play(x, b + t, g * (k ? 0.24 + 0.2 * Math.sin((t / d) * Math.PI) : 0.5) * (k % 2 ? 0.84 : 1), pan, 0.26);
  }
  // --- reeds, brass and voices
  /** Accordion: three reeds that do not quite agree. */
  squeeze(b, n, d, g = 1, pan = -0.1, soft = 0) {
    this.play(
      this.get(`a${n}${d.toFixed(2)}${soft}`, () => {
        const s = d * this.spb,
          f = mtof(n),
          T = s + 0.09,
          x = add(
            osc(T, this.sr, f, 'sq', 0.28),
            gain(osc(T, this.sr, f * 1.0058, 'sq', 0.31, 0.3), 0.9),
            gain(osc(T, this.sr, f * 0.9946, 'sq', 0.26, 0.6), 0.9),
            gain(osc(T, this.sr, f * 2.003, 'saw', 0.5, 0.1), soft ? 0.1 : 0.32),
          ),
          body = svf(x.slice(), 'bp', 1250, 1.1, this.sr);
        svf(x, 'lp', soft ? 1500 : (t) => 2300 + 1500 * Math.min(1, t * 9), 0.7, this.sr);
        return env(
          add(gain(x, 0.62), gain(body, soft ? 0.3 : 0.6)),
          (t) => gate(soft ? 0.09 : 0.024, s, 0.075)(t) * (0.84 + 0.16 * Math.sin(Math.min(1, t / Math.max(0.1, s)) * 3.14)),
          this.sr,
        );
      }),
      b,
      g * 0.19,
      pan,
      0.24,
    );
  }
  /** Clarinet: hollow, close, and able to slide into a note. */
  reed(b, n, d, g = 1, pan = 0.22, from = n) {
    this.play(
      this.get(`c${n}${d.toFixed(2)}${from}`, () => {
        const s = d * this.spb,
          f1 = mtof(n),
          f0 = mtof(from),
          T = s + 0.08,
          fq = (t) =>
            (f1 + (f0 - f1) * Math.exp(-t * 34)) * (1 + 0.005 * Math.sin(t * 32) * Math.min(1, Math.max(0, t - 0.22) * 5)),
          x = add(osc(T, this.sr, fq, 'sq', 0.5), gain(tone(T, this.sr, fq), 0.55));
        svf(x, 'lp', (t) => f1 * 2 + 1100 * Math.min(1, t * 14), 0.8, this.sr);
        return env(
          add(x, gain(svf(noise(T, this.sr, 41), 'bp', 2600, 1.2, this.sr), 0.05)),
          (t) => gate(0.026, s, 0.06)(t) * (0.8 + 0.2 * Math.sin(Math.min(1, t / Math.max(0.1, s)) * 3.14)),
          this.sr,
        );
      }),
      b,
      g * 0.4,
      pan,
      0.26,
    );
  }
  /** Trumpet with a mute in it. `fall` lets go of the pitch at the end. */
  brass(b, n, d, g = 1, pan = 0.32, fall = 0) {
    this.play(
      this.get(`t${n}${d.toFixed(2)}${fall}`, () => {
        const s = d * this.spb,
          f = mtof(n),
          T = s + 0.08,
          fq = (t) =>
            f *
            (1 - 0.035 * Math.exp(-t * 42) + 0.006 * Math.sin(t * 33) * Math.min(1, Math.max(0, t - 0.2) * 5)) *
            (fall && t > s * 0.55 ? 1 - (t - s * 0.55) * fall : 1),
          x = add(
            osc(T, this.sr, fq),
            gain(
              osc(T, this.sr, (t) => fq(t) * 1.003),
              0.5,
            ),
          );
        return env(
          drive(
            add(
              gain(svf(x.slice(), 'bp', 1500, 1.5, this.sr), 1.2),
              gain(svf(x.slice(), 'bp', 3100, 2.2, this.sr), 0.5),
              gain(svf(x, 'lp', 700, 0.8, this.sr), 0.22),
            ),
            1.3,
          ),
          (t) => gate(0.016, s, 0.06)(t) * (0.66 + 0.34 * Math.exp(-t * 7)),
          this.sr,
        );
      }),
      b,
      g * 0.3,
      pan,
      0.24,
    );
  }
  /** Somebody singing without having learned the words. v = a, o or u. */
  voice(b, n, d, g = 1, v = 'a', pan = 0) {
    this.play(
      this.get(`v${n}${d.toFixed(2)}${v}`, () => {
        const F = { a: [820, 1180, 2900], o: [470, 820, 2800], u: [340, 720, 2650] }[v],
          s = d * this.spb,
          f = mtof(n),
          T = s + 0.1,
          fq = (t) => f * (1 - 0.03 * Math.exp(-t * 28) + 0.0085 * Math.sin(t * 34) * Math.min(1, Math.max(0, t - 0.16) * 6)),
          x = add(
            osc(T, this.sr, fq, 'sq', 0.2),
            gain(
              osc(T, this.sr, (t) => fq(t) * 1.006, 'sq', 0.24, 0.4),
              0.7,
            ),
            gain(noise(T, this.sr, 42), 0.05),
          ),
          open = (t) => 0.5 + 0.5 * Math.min(1, t * 24); // lips part: every note begins with something like a p
        return env(
          add(
            gain(
              svf(x.slice(), 'bp', (t) => F[0] * open(t), 5, this.sr),
              1,
            ),
            gain(
              svf(x.slice(), 'bp', (t) => F[1] * open(t), 6, this.sr),
              0.7,
            ),
            gain(svf(x.slice(), 'bp', F[2], 8, this.sr), 0.24),
            gain(svf(x, 'lp', 420, 0.8, this.sr), 0.2),
          ),
          gate(0.018, s, 0.08),
          this.sr,
        );
      }),
      b,
      g * 0.105,
      pan,
      0.3,
    );
  }
  /** Electric guitar with everything turned up, one string at a time. `from` is where the finger comes from. */
  axe(b, n, d, g = 1, from = n, pan = 0.24) {
    this.play(
      this.get(`ax${n}${d.toFixed(2)}${from}`, () => {
        const s = d * this.spb,
          f1 = mtof(n),
          f0 = mtof(from),
          T = s + 0.1,
          fq = (t) =>
            (f1 + (f0 - f1) * Math.exp(-t * 24)) * (1 + 0.009 * Math.sin(t * 37) * Math.min(1, Math.max(0, t - 0.18) * 6)),
          x = add(
            osc(T, this.sr, fq),
            gain(
              osc(T, this.sr, (t) => fq(t) * 1.004, 'sq', 0.4),
              0.6,
            ),
          );
        env(x, (t) => Math.min(1, t * 500) * (0.55 + 0.45 * Math.exp(-t * 1.6)), this.sr);
        const y = drive(x, 3.4);
        return env(
          add(svf(y.slice(), 'bp', 1350, 0.9, this.sr), gain(svf(y, 'lp', 2900, 0.8, this.sr), 0.42)),
          gate(0.004, s, 0.09),
          this.sr,
        );
      }),
      b,
      g * 0.21,
      pan,
      0.26,
    );
  }
  /** Lap steel: a note that is always on its way to another one. */
  steel(b, n, d, g = 1, from = n - 2, pan = -0.16) {
    this.play(
      this.get(`st${n}${d.toFixed(2)}${from}`, () => {
        const s = d * this.spb,
          f1 = mtof(n),
          f0 = mtof(from),
          T = s + 0.4,
          fq = (t) =>
            (f0 + (f1 - f0) * (1 - Math.exp(-t * 17))) * (1 + 0.009 * Math.sin(t * 33) * Math.min(1, Math.max(0, t - 0.2) * 4)),
          x = add(
            tone(T, this.sr, fq, 'tri'),
            gain(osc(T, this.sr, fq), 0.42),
            gain(
              tone(T, this.sr, (t) => fq(t) * 2.001),
              0.34,
            ),
          );
        return env(
          svf(x, 'lp', (t) => 700 + 2100 * Math.exp(-t * 2.6), 0.9, this.sr),
          (t) => gate(0.02, s, 0.36)(t) * Math.exp(-t * 0.55),
          this.sr,
        );
      }),
      b,
      g * 0.3,
      pan,
      0.4,
    );
  }
  /** Tin whistle, with a flick of the finger at the front of a note. */
  tin(b, n, d, g = 1, pan = 0.26, flick = 0) {
    this.play(
      this.get(`tw${n}${d.toFixed(2)}${flick}`, () => {
        const s = d * this.spb,
          f = mtof(n),
          T = s + 0.06,
          fq = (t) =>
            f * (flick && t < 0.034 ? 1.125 : 1) * (1 + 0.004 * Math.sin(t * 38) * Math.min(1, Math.max(0, t - 0.16) * 6));
        return env(
          add(
            tone(T, this.sr, fq),
            gain(
              tone(T, this.sr, (t) => fq(t) * 2),
              0.3,
            ),
            gain(svf(noise(T, this.sr, 51), 'bp', f * 1.01, 9, this.sr), 0.55),
          ),
          gate(0.014, s * 0.94, 0.045),
          this.sr,
        );
      }),
      b,
      g * 0.15,
      pan,
      0.3,
    );
  }
  /** Tenor saxophone from the back of the stage. */
  sax(b, n, d, g = 1, from = n, pan = 0.3) {
    this.play(
      this.get(`sx${n}${d.toFixed(2)}${from}`, () => {
        const s = d * this.spb,
          f1 = mtof(n),
          f0 = mtof(from),
          T = s + 0.08,
          fq = (t) =>
            (f1 + (f0 - f1) * Math.exp(-t * 30)) * (1 + 0.008 * Math.sin(t * 33) * Math.min(1, Math.max(0, t - 0.2) * 5)),
          x = add(osc(T, this.sr, fq), gain(osc(T, this.sr, fq, 'sq', 0.3), 0.5), gain(noise(T, this.sr, 52), 0.05));
        // a growl, because the room is loud
        env(x, (t) => 0.86 + 0.14 * Math.sin(t * 190), this.sr);
        return env(
          drive(
            add(
              gain(svf(x.slice(), 'bp', 620, 1.6, this.sr), 1),
              gain(svf(x.slice(), 'bp', 1450, 2, this.sr), 0.8),
              gain(svf(x, 'bp', 2700, 2.2, this.sr), 0.36),
            ),
            1.4,
          ),
          (t) => gate(0.02, s, 0.07)(t) * (0.76 + 0.24 * Math.exp(-t * 5)),
          this.sr,
        );
      }),
      b,
      g * 0.27,
      pan,
      0.24,
    );
  }
  // --- small things to hit
  /** Lagerphone: a broom handle covered in bottle caps, brought down on the floor of a pub. */
  lager(b, g = 1, stomp = 1, pan = -0.18) {
    this.play(
      this.get(`lg${stomp}`, () => {
        const o = buf(0.26, this.sr),
          R = rng(61);
        for (let i = 0; i < 16; i++)
          mix(
            o,
            env(svf(noise(0.05, this.sr, 62 + i), 'bp', 4200 + R() * 4600, 6, this.sr), ad(0.0006, 70 + R() * 60), this.sr),
            Math.round((0.002 + R() ** 1.6 * 0.09) * this.sr),
            0.5 + R() * 0.7,
          );
        if (stomp)
          mix(
            o,
            env(
              tone(0.16, this.sr, (t) => 74 + 60 * Math.exp(-t * 60)),
              ad(0.001, 24),
              this.sr,
            ),
            0,
            1.3,
          );
        return o;
      }),
      b,
      g * 0.36,
      pan,
      0.08,
    );
  }
  /** The roof of the shed, joining in. */
  iron(b, g = 1, k = 0, pan = 0.4) {
    this.play(
      this.get(`ir${k}`, () => {
        const T = 0.3,
          l = [1, 1.51, 2.27, 3.19].map((q, i) =>
            gain(env(tone(T, this.sr, (k ? 470 : 610) * q), ad(0.0008, 15 + i * 9), this.sr), 0.6 / (i + 1)),
          );
        return add(
          ...l,
          gain(env(svf(noise(T, this.sr, 63), 'bp', k ? 2100 : 3000, 1.4, this.sr), ad(0.0006, 42), this.sr), 0.9),
        );
      }),
      b,
      g * 0.24,
      pan,
      0.42,
    );
  }
  /** One wave: it comes in, thinks about it, and goes out again. */
  surf(b, d, g = 1, pan = 0) {
    this.play(
      this.get(`wv${d}`, () => {
        const s = d * this.spb;
        return env(
          svf(noise(s, this.sr, 64), 'lp', (t) => 500 + 2600 * Math.exp(-(((t / s - 0.4) * 4.4) ** 2)), 0.6, this.sr),
          (t) => (t < s * 0.42 ? (t / (s * 0.42)) ** 2.2 : Math.exp(-((t / s - 0.42) * 5.4))) * Math.min(1, (s - t) * 6),
          this.sr,
        );
      }),
      b,
      g * 0.12,
      pan,
      0.2,
    );
  }
  /** Tape echo: fn(beats later, loudness, side) for every time it comes back. */
  echo(n, step, fade, fn) {
    for (let k = 0; k < n; k++) fn(k * step, fade ** k, k % 2 ? 0.55 : -0.45);
  }
  /** Tambourine: jingles, and with a hard stroke also the skin. */
  tamb(b, g = 1, long = 0, pan = 0.34) {
    this.play(
      this.get(`tb${long}`, () => {
        const d = long ? 0.2 : 0.09;
        return add(
          env(svf(noise(d, this.sr, 43), 'hp', 6400, 0.8, this.sr), ad(0.001, long ? 17 : 48), this.sr),
          gain(env(svf(noise(d, this.sr, 44), 'bp', 8900, 7, this.sr), ad(0.001, long ? 12 : 30), this.sr), 1.6),
          gain(
            env(
              tone(d, this.sr, (t) => 210 + 60 * Math.exp(-t * 40)),
              ad(0.001, 34),
              this.sr,
            ),
            long ? 0 : 0.55,
          ),
        );
      }),
      b,
      g * 0.16,
      pan,
      0.1,
    );
  }
  rim(b, g = 1, pan = -0.24) {
    this.play(
      this.get('rim', () =>
        add(
          env(svf(noise(0.03, this.sr, 34), 'bp', 2300, 4, this.sr), ad(0.0004, 140), this.sr),
          gain(env(tone(0.04, this.sr, 1720, 'tri'), ad(0.0004, 120), this.sr), 0.6),
        ),
      ),
      b,
      g * 0.5,
      pan,
      0.16,
    );
  }
  /** The bell off a cow that has gone dancing. */
  cow(b, g = 1, pan = 0.3) {
    this.play(
      this.get('cow', () =>
        env(
          svf(add(osc(0.2, this.sr, 562, 'sq'), gain(osc(0.2, this.sr, 845, 'sq'), 0.8)), 'bp', 1900, 1.1, this.sr),
          (t) => Math.min(1, t * 900) * (0.4 * Math.exp(-t * 60) + 0.6 * Math.exp(-t * 17)),
          this.sr,
        ),
      ),
      b,
      g * 0.3,
      pan,
      0.1,
    );
  }
  /** Electronic drum that falls down the stairs. */
  zap(b, g = 1, f = 760, pan = 0) {
    this.play(
      this.get(`z${f}`, () =>
        env(
          tone(0.34, this.sr, (t) => 90 + f * Math.exp(-t * 15)),
          ad(0.001, 9),
          this.sr,
        ),
      ),
      b,
      g * 0.34,
      pan,
      0.4,
    );
  }
  // --- electricity
  pad(b, notes, d, g = 1, cut = 900) {
    this.play(
      this.get(`q${notes.join()}${d}${cut}`, () => {
        const s = d * this.spb;
        const l = [];
        notes.forEach((n, k) => {
          const f = mtof(n);
          l.push(osc(s + 0.7, this.sr, f * 0.996, 'saw', 0.5, k * 0.13), osc(s + 0.7, this.sr, f * 1.005, 'saw', 0.5, k * 0.31));
        });
        return env(
          svf(add(...l), 'lp', (t) => cut * (0.7 + 0.5 * Math.sin((t / s) * 3.14)), 0.8, this.sr),
          gate(0.35, s, 0.65),
          this.sr,
        );
      }),
      b,
      g * 0.06,
      0,
      0.34,
    );
  }
  /** Strings from a machine that has once stood next to a violin. */
  bow(b, notes, d, g = 1, cut = 3000) {
    this.play(
      this.get(`w${notes.join()}${d}${cut}`, () => {
        const s = d * this.spb,
          T = s + 0.4,
          l = [];
        notes.forEach((n, k) => {
          const f = mtof(n);
          for (const [q, m] of [
            [0.9945, 1],
            [1.0062, 1],
            [2.003, 0.4],
          ])
            l.push(
              gain(
                osc(T, this.sr, (t) => f * q * (1 + 0.003 * Math.sin(t * 36 + k)), 'saw', 0.5, (k * 0.37 + q) % 1),
                m,
              ),
            );
        });
        return env(svf(svf(add(...l), 'lp', cut, 0.7, this.sr), 'hp', 240, 0.7, this.sr), gate(0.06, s, 0.34), this.sr);
      }),
      b,
      g * 0.055,
      0,
      0.4,
    );
  }
  /** Short synthesizer pluck. */
  zip(b, n, g = 1, pan = 0, cut = 3400) {
    this.play(
      this.get(`y${n}${cut}`, () =>
        env(
          svf(
            add(osc(0.3, this.sr, mtof(n)), gain(osc(0.3, this.sr, mtof(n) * 1.007, 'saw', 0.5, 0.4), 0.7)),
            'lp',
            (t) => 380 + cut * Math.exp(-t * 17),
            2.2,
            this.sr,
          ),
          (t) => Math.min(1, t * 700) * Math.exp(-t * 11) * Math.min(1, (0.3 - t) * 30),
          this.sr,
        ),
      ),
      b,
      g * 0.27,
      pan,
      0.3,
    );
  }
  /** Synthesizer lead with a lot of feeling and very little budget. */
  lead(b, n, d, g = 1, from = n, pan = 0.06) {
    this.play(
      this.get(`g${n}${d.toFixed(2)}${from}`, () => {
        const s = d * this.spb,
          f1 = mtof(n),
          f0 = mtof(from),
          T = s + 0.2,
          fq = (t) =>
            (f1 + (f0 - f1) * Math.exp(-t * 26)) * (1 + 0.007 * Math.sin(t * 36) * Math.min(1, Math.max(0, t - 0.2) * 5));
        return env(
          svf(
            add(
              osc(T, this.sr, fq, 'sq', 0.42),
              gain(
                osc(T, this.sr, (t) => fq(t) * 1.008),
                0.7,
              ),
              gain(
                osc(T, this.sr, (t) => fq(t) * 0.5, 'sq', 0.5),
                0.3,
              ),
            ),
            'lp',
            (t) => 1300 + 2100 * Math.exp(-t * 5),
            1.2,
            this.sr,
          ),
          (t) => gate(0.012, s, 0.18)(t) * (0.78 + 0.22 * Math.exp(-t * 5)),
          this.sr,
        );
      }),
      b,
      g * 0.25,
      pan,
      0.42,
    );
  }
  /** Combo organ with a shaky leg. */
  organ(b, notes, d, g = 1, pan = -0.34) {
    this.play(
      this.get(`o${notes.join()}${d.toFixed(2)}`, () => {
        const s = d * this.spb,
          T = s + 0.05,
          l = [];
        for (const n of notes) {
          const fq = (t) => mtof(n) * (1 + 0.0055 * Math.sin(t * 40));
          l.push(
            osc(T, this.sr, fq, 'sq', 0.5),
            gain(
              osc(T, this.sr, (t) => fq(t) * 2, 'sq', 0.5),
              0.5,
            ),
            gain(
              tone(T, this.sr, (t) => fq(t) * 3),
              0.3,
            ),
          );
        }
        return env(svf(add(...l), 'lp', 2700, 0.8, this.sr), gate(0.006, s, 0.04), this.sr);
      }),
      b,
      g * 0.05,
      pan,
      0.14,
    );
  }
  /** Soft glass bell. */
  glass(b, n, g = 1, pan = 0, dec = 3.2) {
    this.play(
      this.get(`e${n}${dec}`, () => {
        const s = 1.5,
          f = mtof(n),
          o = buf(s, this.sr);
        for (let i = 0; i < o.length; i++) {
          const t = i / this.sr;
          o[i] =
            Math.sin(TAU * f * t + Math.sin(TAU * f * 3.005 * t) * 0.9 * Math.exp(-t * 9)) *
            Math.exp(-t * dec) *
            Math.min(1, t * 400) *
            Math.min(1, (s - t) * 5);
        }
        return o;
      }),
      b,
      g * 0.17,
      pan,
      0.36,
    );
  }
  /** A record that has been played at a lot of parties. */
  crackle(g = 1) {
    const R = rng(12),
      n = this.dur * 5;
    for (let i = 0; i < n; i++) {
      const at = Math.floor(R() * this.dur * this.sr),
        v = (R() - 0.5) * g * (R() < 0.08 ? 0.7 : 0.12),
        len = 10 + Math.floor(R() * 50),
        p = 0.4 + R() * 0.6;
      for (let j = 0; j < len; j++) {
        const q = v * Math.exp((-j * 5) / len) * (R() * 2 - 1);
        this.L[at + j] += q;
        this.R[at + j] += q * p;
      }
    }
  }
  /** Reverb (four crossed delays), gentle glue and ceiling. */
  done(level = 1, wet = 0.5, len = 0.78) {
    const S = this.S,
      sr = this.sr,
      D = [0.0297, 0.0371, 0.0411, 0.0437].map((t) => Math.round(t * sr * 1.35)),
      B = D.map((d) => new Float32Array(d)),
      I = [0, 0, 0, 0],
      F = [0, 0, 0, 0],
      v = [0, 0, 0, 0];
    const pre = Math.round(0.018 * sr);
    for (let i = 0; i < S.length; i++) {
      const x = i >= pre ? S[i - pre] : 0;
      for (let k = 0; k < 4; k++) {
        F[k] += (B[k][I[k]] - F[k]) * 0.42;
        v[k] = F[k];
      }
      const s = (v[0] + v[1] + v[2] + v[3]) * 0.5;
      for (let k = 0; k < 4; k++) {
        B[k][I[k]] = x * 0.5 + (v[k] - s) * -len;
        I[k] = (I[k] + 1) % D[k];
      }
      this.L[i] += (v[0] + v[2]) * wet;
      this.R[i] += (v[1] + v[3]) * wet;
    }
    for (const c of [this.L, this.R]) for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * level) * 0.92;
    return { L: this.L, R: this.R, dur: this.dur, sr };
  }
}

/** chord: semitones above the key. Returns the chord tones as midi notes near a center. */
const near = (key, ch, c) =>
  ch
    .map((x) => {
      let n = key + x;
      while (n < c - 6) n += 12;
      while (n > c + 6) n -= 12;
      return n;
    })
    .sort((a, b) => a - b);
/** Writes an eight-bar melody: motif, answer, lift, resolution. rh = rhythms, each a list of [beat, length] over two bars. */
export function melody(seed, key, scale, chords, rh, lo, hi, beats = 4) {
  const R = rng(seed),
    S = [];
  for (let n = lo; n <= hi; n++) if (scale.includes((((n - key) % 12) + 12) % 12)) S.push(n);
  const snap = (n, ch) => {
    const t = S.filter((q) => ch.some((c) => (q - key - c) % 12 === 0)); // chord tones outside the scale are left to the chords
    return t.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a), t[0] ?? S[0]);
  };
  /** A semitone beside a chord tone, which is fine in passing and sour when it lasts. */
  const rubs = (n, ch) => {
    const q = ch.map((c) => (((n - key - c) % 12) + 12) % 12);
    return !q.includes(0) && (q.includes(1) || q.includes(11));
  };
  const step = (n, k) => {
    let i = S.reduce((a, q, j) => (Math.abs(q - n) < Math.abs(S[a] - n) ? j : a), 0) + k;
    if (i < 0) i = -i;
    if (i >= S.length) i = 2 * S.length - 2 - i;
    return S[Math.max(0, Math.min(S.length - 1, i))];
  };
  const mk = () => {
    const r = R.pick(rh);
    let dir = R() < 0.5 ? 1 : -1;
    return r.map(([b, d], i) => {
      if (R() < 0.34) dir = -dir;
      const k = i === 0 ? 0 : R() < 0.72 ? dir : R() < 0.6 ? dir * 2 : R() < 0.5 ? dir * 3 : 0;
      if (Math.abs(k) > 1) dir = -dir;
      return [b, d, k];
    });
  };
  const A = mk(),
    B = mk();
  const out = [];
  const mid = (lo + hi) / 2;
  const bar = (b) => chords[Math.floor(b / beats + 1e-3) % 8],
    strong = beats === 3 ? 3 : 2;
  [
    [A, 0, mid - 2],
    [A, 2, mid],
    [B, 4, mid + 4],
    [A, 6, mid - 1],
  ].forEach(([m, first, c], ph) => {
    const at = first * beats;
    let n = snap(c, bar(at));
    m.forEach(([b, d, k], i) => {
      n = step(n, k);
      const ch = bar(at + b);
      if (((b + 1e-3) % strong < 0.01 && d >= 0.3) || (d >= 0.45 && rubs(n, ch))) n = snap(n, ch);
      const last = i === m.length - 1;
      if (last && ph === 3) n = snap(mid - 3, [0]);
      out.push({ b: at + b, d: last ? Math.max(d, 1) : d, n, v: 0.82 + ((b + 1e-3) % 1 < 0.01 ? 0.18 : 0) - R() * 0.1 });
    });
  });
  return out;
}
/** Rhythm in shorthand: "1 .5 .5 r1 2" are lengths in beats, r is a rest. Two bars each. `unit` 1/3 counts in triplets. */
const rh = (L, unit = 1) =>
  L.map((s) => {
    const o = [];
    let b = 0;
    for (const w of s.split(' ')) {
      const r = w[0] === 'r',
        d = parseFloat(r ? w.slice(1) : w) * unit;
      if (!r) o.push([b, d]);
      b += d;
    }
    return o;
  });
// chords of the major key, then of the minor one
const I = [0, 4, 7],
  I7 = [0, 4, 7, 11],
  II7 = [2, 5, 9, 12],
  III7 = [4, 7, 11, 14],
  IV7 = [5, 9, 12, 16],
  V7 = [7, 11, 14, 17],
  VI7 = [9, 12, 16, 19],
  i_ = [0, 3, 7],
  i6 = [0, 3, 7, 9],
  iv = [5, 8, 12],
  iv6 = [5, 8, 12, 14],
  bIII = [3, 7, 10],
  bVI = [8, 12, 15],
  bVI7 = [8, 12, 15, 18],
  bVII = [10, 14, 17],
  IV = [5, 9, 12],
  V = [7, 11, 14],
  vi = [9, 12, 16],
  v_ = [7, 10, 14],
  i7 = [0, 3, 7, 10],
  iv7 = [5, 8, 12, 15],
  bVI9 = [8, 12, 15, 19];
const FORM = ['A', 'A2', 'B', 'A', 'br', 'C', 'B', 'A2'];
/** The root of a chord in the bass register. */
const root = (K, ch, lo = 28) => {
  let n = K + ch[0];
  while (n >= lo + 12) n -= 12;
  while (n < lo) n += 12;
  return n;
};
/** The next lower tone of the scale that sounds sweet under n: a third, or a fourth where there is none. */
const under = (n, K, S) => [3, 4, 5].map((d) => n - d).find((q) => S.includes((((q - K) % 12) + 12) % 12)) ?? n - 12;

const STYLES = {
  /** A band, a pub, a carpet. The drummer hits everything as if it owed him money. */
  pub(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br',
      R = rng(`${seed}riff${sec[0]}`);
    const CH = {
      A: [I, I, bVII, IV, I, I, bVII, IV],
      A2: [I, bVII, IV, I, I, bVII, V, V],
      B: [IV, IV, I, I, bVII, IV, V, V],
      C: [vi, IV, I, V, vi, IV, bVII, V],
      br: [I, I, I, I, IV, IV, V, V],
    }[sec];
    /** [beat, length, damped with the hand] */
    const RIFF = R.pick([
      [
        [0, 0.9, 0],
        [1, 0.5, 1],
        [1.5, 0.45, 0],
        [2, 0.5, 1],
        [2.5, 0.9, 0],
        [3.5, 0.45, 0],
      ],
      [
        [0, 0.5, 1],
        [0.5, 0.5, 1],
        [1, 0.9, 0],
        [2, 0.5, 1],
        [2.5, 0.45, 0],
        [3, 0.9, 0],
      ],
      [
        [0, 1.4, 0],
        [1.5, 0.45, 0],
        [2, 0.45, 1],
        [2.5, 1.4, 0],
      ],
    ]);
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r0 = root(K, ch, 33),
        band = !(intro && bar < 4) && !(br && bar < 4);
      if (band) {
        for (const [q, g] of [[0, 1], [1.5, 0.6], [2, 0.95], ...(bar % 2 ? [[2.5, 0.7]] : [])]) T.kick(b0 + q, g, 0.26, 130);
        for (const q of [1, 3]) {
          T.snare(b0 + q, 1.05, 0.26, 178, 0.34);
          T.clap(b0 + q, sec === 'B' ? 0.6 : 0.2);
        }
        for (let q = 0; q < 8; q++) T.hat(b0 + q * 0.5, q % 2 ? 0.6 : 0.95, sec === 'B' || sec === 'C' ? 1 : 0, 0.24);
        if (bar === 7) [200, 200, 160, 160, 120, 120, 96, 96].forEach((f, k) => T.tom(b0 + 2 + k * 0.25, f, 0.8, 0.5 - k * 0.14));
      } else {
        // sticks, then hands
        for (let q = 0; q < 4; q++) br ? T.clap(b0 + q, q % 2 ? 0.9 : 0.36) : T.rim(b0 + q, 0.8);
        if (br) for (const q of [0, 1.5, 2]) T.kick(b0 + q, 0.9, 0.3, 120);
      }
      if (!(intro && bar < 4))
        for (let q = 0; q < 8; q++)
          T.bass(b0 + q * 0.5, bar % 4 === 3 && q > 5 ? r0 + (q === 6 ? 7 : 5) : r0, 0.44, q % 2 ? 0.74 : 0.95, 1100);
      if (!br || bar > 3)
        for (const [q, d, m] of RIFF) {
          T.power(b0 + q, r0 + 12, d, 1.05, m);
          if (!m) T.pluck(b0 + q, r0 + 24, d, 0.34, { pan: 0.42, bright: 0.8, dr: 2.6, damp: 0.994, send: 0.14 });
        }
      if (sec === 'C') T.organ(b0, near(K, ch, 64), 3.8, 1.25, 0.36);
    }
    if (intro) return;
    const RH = rh(['.5 .5 1 .5 .5 1 1 1 2', 'r.5 .5 .5 .5 1 1 .5 .5 1 2', '1.5 .5 1 1 .5 .5 1 2', '.5 .5 .5 .5 1 1 r1 1 2']);
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, sec === 'A' ? BLUES : MIXO, CH, RH, K + 14, K + 30)) {
      const from = last === null ? n.n : Math.max(n.n - 3, Math.min(n.n + 3, last));
      if (br) {
        if (n.b >= 16) T.voice(n.b, n.n - 7, n.d * 0.9, n.v * 0.9, 'o', -0.2);
      } else if (sec === 'B') {
        // the part that everybody knows
        for (const [q, g, p] of [
          [0, 1, -0.3],
          [-12, 0.8, 0.1],
          [-5, 0.5, 0.4],
        ])
          T.voice(n.b, n.n + q, n.d * 0.86, n.v * g, n.d > 0.9 ? 'o' : 'a', p);
      } else if (sec === 'C') T.sax(n.b, n.n - 5, n.d * 0.92, n.v * 1.2, from - 5);
      else T.axe(n.b, n.n, n.d * 0.94, n.v * 1.05, from);
      last = n.n;
    }
  },
  /** Reverb, sunscreen and one very wet guitar, picked as fast as a wrist allows. */
  surf(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [i_, i_, bVII, bVII, bVI, bVI, V7, V7],
      A2: [i_, i_, iv, iv, bVI, V7, i_, i_],
      B: [bIII, bIII, bVII, bVII, iv, i_, V7, V7],
      C: [iv, iv, i_, i_, iv, iv, V7, V7],
      br: [i_, i_, i_, i_, bVI, bVI, V7, V7],
    }[sec];
    /** One wet note; long ones are picked again and again. */
    const wet = (b, n, d, g, low = 0) => {
      const p = { pan: 0.16, bright: 0.86, dr: 1.9, damp: low ? 0.9972 : 0.9955, send: 0.85 };
      if (d < 0.95) return T.pluck(b, n, d + 0.2, g, p);
      const st = 0.25;
      for (let t = 0, k = 0; t < d - 0.05; t += st, k++)
        T.pluck(b + t, n, 0.42, g * (k ? 0.52 + 0.3 * Math.sin((t / d) * Math.PI) : 1) * (k % 2 ? 0.86 : 1), p);
    };
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r0 = root(K, ch, 30),
        band = !(intro && bar < 4) && !(br && bar < 6);
      if (band) {
        T.kick(b0, 0.95, 0.22, 110);
        T.kick(b0 + 2, 0.85, 0.22, 110);
        T.kick(b0 + 2.5, 0.6, 0.22, 110);
        for (const [q, g] of [
          [1, 0.8],
          [1.5, 0.62],
          [3, 0.9],
        ])
          T.snare(b0 + q, g, 0.16, 210, 0.3);
        for (let q = 0; q < 8; q++) T.hat(b0 + q * 0.5, q % 2 ? 0.36 : 0.62, 0, -0.3);
        if (bar % 4 === 3)
          for (let k = 0; k < 6; k++) T.tom(b0 + 2.5 + k * 0.25, [196, 196, 158, 158, 122, 100][k], 0.8, 0.5 - k * 0.2);
      } else {
        if (bar % 2 === 0) T.surf(b0, 8, 1.5, bar % 4 ? 0.4 : -0.4);
        for (let k = 0; k < 8; k++) T.tom(b0 + k * 0.5, k % 4 === 3 ? 150 : 98, k % 4 === 0 ? 0.6 : 0.36, k % 2 ? 0.3 : -0.3);
      }
      if (!(intro && bar < 2))
        for (let q = 0; q < 8; q++)
          T.bass(b0 + q * 0.5, [r0, r0, r0 + 7, r0 + 7, r0 + 12, r0 + 12, r0 + 7, r0 + 7][q], 0.4, q % 2 ? 0.62 : 0.86, 820);
      const m = near(K, ch, 64);
      if (band) for (const q of [0.5, 1.5, 2.5, 3.5]) T.chop(b0 + q, m, 0.6, -0.4);
      if (sec === 'C' || sec === 'B') T.organ(b0, m, 3.8, 0.9, -0.36);
    }
    if (intro) {
      // down the whole neck, once
      const run = [24, 23, 20, 19, 17, 15, 12, 11, 8, 7, 5, 3, 0];
      run.forEach((k, j) => {
        wet(16 + j * 0.5, K + k, 0.5, 0.95, 1);
        wet(16.25 + j * 0.5, K + k, 0.3, 0.55, 1);
      });
      wet(24, K, 3.5, 1, 1);
      wet(28, K - 5 + 12, 3.8, 0.9, 1);
      return;
    }
    const RH = rh(['1.5 .5 1 1 1 1 2', '.5 .5 .5 .5 1 1 1.5 .5 2', '1 .5 .5 2 1 1 2', 'r.5 .5 .5 .5 1 1 .5 .5 1 2']);
    for (const n of melody(`${seed}${sec[0]}`, K, sec === 'B' ? MIN : HARM, CH, RH, K + 7, K + 23)) {
      if (br) {
        if (n.b >= 8 && n.b < 26) T.echo(3, 0.75, 0.5, (t, g) => wet(n.b + t, n.n - 7, Math.min(0.6, n.d), n.v * 0.8 * g, 1));
      } else if (sec === 'C') {
        T.sax(n.b, n.n, n.d * 0.9, n.v * 1.1, n.n - 1, 0.28);
      } else {
        wet(n.b, n.n, n.d, n.v * 1.05);
        if (sec === 'B') T.steel(n.b, under(n.n, K, MIN), n.d, n.v * 0.55, n.n - 7, -0.4);
      }
    }
  },
  /** The second stage at two in the morning. The kick drum is in charge, the roof is on percussion. */
  dance(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br',
      R = rng(`${seed}line${sec[0]}`);
    const CH = {
      A: [i7, i7, i7, i7, bVI9, bVI9, bVII, bVII],
      A2: [i7, i7, bVI9, bVI9, iv7, iv7, bVII, bVII],
      B: [bVI9, bVII, i7, i7, bVI9, bVII, bIII, V7],
      C: [iv7, iv7, i7, i7, bVI9, bVI9, V7, V7],
      br: [bVI9, bVI9, bVII, bVII, i7, i7, V7, V7],
    }[sec];
    // sixteen steps of bass, the same for eight bars
    const LINE = R.pick([
      [1, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 3, 0, 1, 0, 2],
      [1, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 3, 0, 2, 0],
      [1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 0, 3, 1, 0],
    ]);
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r0 = root(K, ch, 29),
        beat = !(br && bar < 7),
        full = beat && !(intro && bar < 4);
      if (beat)
        for (let q = 0; q < 4; q++) {
          T.kick(b0 + q, 0.95, 0.27, 170);
          if (!intro || bar > 1) T.hat(b0 + q + 0.5, 1.2, 1, 0.14);
          if (q % 2 && full) {
            T.clap(b0 + q, 1.15);
            T.snare(b0 + q, 0.34, 0.16, 220, 0.2);
          }
        }
      if (full)
        for (let q = 0; q < 16; q++) {
          if (q % 2) T.hat(b0 + q * 0.25, q % 4 === 3 ? 0.75 : 0.45, 0, q % 8 < 4 ? 0.4 : -0.4);
          if ([3, 6, 11, 14].includes(q))
            T.iron(b0 + q * 0.25, q === 6 || q === 14 ? 1.3 : 0.85, q % 4 === 3 ? 1 : 0, q % 8 < 4 ? -0.5 : 0.5);
        }
      if (br) {
        // hands up, and then the snare drum runs up the stairs
        T.pad(b0, near(K, ch, 60), 4, 1.7, 900 + bar * 380);
        if (bar > 3)
          for (let k = 0; k < (bar > 5 ? 16 : 8); k++)
            T.snare(b0 + k * (bar > 5 ? 0.25 : 0.5), 0.12 + ((bar - 4) * 4 + k * (bar > 5 ? 0.25 : 0.5)) * 0.032, 0.1, 230, 0.2);
      }
      if (!br && !(intro && bar < 6))
        LINE.forEach((k, q) => {
          if (k) T.bass(b0 + q * 0.25, r0 + [0, 0, 12, 7][k], 0.23, k === 1 ? 0.84 : 0.66, 2400);
        });
      const m = near(K, ch, 65);
      if (full && sec !== 'B')
        for (const q of [0.75, 1.5, 2.75, 3.5]) for (const n of m) T.zip(b0 + q, n, 0.62, q > 2 ? 0.34 : -0.34, 3400);
      if (sec === 'B' || sec === 'C') {
        T.pad(b0, m, 4, 1, 1500);
        for (const q of [0, 0.75, 1.5, 2.5, 3.25]) T.organ(b0 + q, m, 0.24, 1.1, 0.3);
      }
    }
    if (intro) return;
    const RH = rh([
      '.75 .75 .5 1 1 .75 .75 .5 2',
      'r.5 .5 .5 .5 r1 1 r.5 .5 1 2',
      '1.5 1.5 1 .75 .75 .5 2',
      '.5 r.5 .5 r.5 .5 .5 1 1 1 2',
    ]);
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, MIN, CH, RH, K + 19, K + 34)) {
      if (sec === 'A') {
        // two syllables, cut out of somebody who was passing by
        if (n.b % 8 < 6)
          T.echo(2, 0.75, 0.42, (t, g, p) =>
            T.voice(n.b + t, n.n - 12, Math.min(0.3, n.d * 0.5), n.v * g, n.n % 2 ? 'a' : 'u', p * 0.6),
          );
      } else if (sec === 'B') {
        T.lead(n.b, n.n, n.d * 0.9, n.v * 0.72, last === null ? n.n : last);
        T.voice(n.b, n.n - 12, n.d * 0.9, n.v * 0.9, 'o', -0.14);
      } else if (br) T.echo(3, 0.75, 0.55, (t, g, p) => T.glass(n.b + t, n.n, n.v * 0.8 * g, p, 3));
      else T.echo(2, 0.5, 0.4, (t, g, p) => T.zip(n.b + t, n.n, n.v * 0.9 * g, p * 0.5, 3600));
      last = n.n;
    }
  },
  /** Bass for people in hammocks. Everything happens on the third beat, and then it happens again further away. */
  dub(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br',
      R = rng(`${seed}bass${sec[0]}`);
    T.sw = 0.24;
    const CH = {
      A: [i_, i_, iv, iv, i_, i_, bVII, bVII],
      A2: [i_, bVII, i_, bVII, bVI, bVII, i_, i_],
      B: [bVI, bVI, bIII, bIII, iv, iv, v_, v_],
      C: [iv, iv, i_, i_, bVI, bVII, i_, i_],
      br: [i_, i_, i_, i_, i_, i_, bVII, bVII],
    }[sec];
    /** [beat, step above the root, length] */
    const LINE = R.pick([
      [
        [0, 0, 0.9],
        [1, 0, 0.4],
        [1.5, 3, 0.4],
        [2, 7, 0.9],
        [3.5, 5, 0.4],
      ],
      [
        [0.5, 0, 0.4],
        [1, 0, 0.9],
        [2, 10, 0.45],
        [2.5, 7, 0.9],
        [3.5, 12, 0.4],
      ],
      [
        [0, 0, 1.4],
        [1.5, 7, 0.4],
        [2, 5, 0.45],
        [2.5, 3, 0.45],
        [3, 0, 0.9],
      ],
    ]);
    if (intro) for (const b of [0, 16]) T.surf(b, 14, 1.2, b ? 0.3 : -0.3);
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r0 = root(K, ch, 29),
        m = near(K, ch, 63),
        dry = !(br && bar % 4 > 1);
      if (!(intro && bar < 2)) {
        T.kick(b0 + 2, 1, 0.36, 90);
        T.rim(b0 + 2, 0.9, 0);
        if (dry) T.snare(b0 + 2, 0.3, 0.2, 170, 0.5);
        for (let q = 0; q < 8; q++) T.hat(b0 + q * 0.5, q % 2 ? 0.5 : 0.3, q === 7 ? 1 : 0, 0.3);
        if (bar % 4 === 3) T.echo(4, 0.75, 0.6, (t, g, p) => T.rim(b0 + 3 + t, 0.8 * g, p));
      }
      if (!(intro && bar < 4))
        for (const [q, k, d] of LINE) T.bass(b0 + q, r0 + (ch[1] - ch[0] === 4 && k === 3 ? 4 : k), d, 1.15, 420);
      // the skank; in the break it falls into the echo and does not come back
      if (dry) for (const q of [1, 3]) T.chop(b0 + q, m, 0.95, -0.34);
      else if (bar % 4 === 2) T.echo(8, 0.75, 0.78, (t, g, p) => T.chop(b0 + 1 + t, m, 1.1 * g, p));
      for (const q of [0.5, 1.5, 2.5, 3.5]) if (!br) T.organ(b0 + q, m, 0.2, 0.9, 0.34);
      if (bar % 8 === 5 && !intro) T.echo(3, 1.5, 0.5, (t, g, p) => T.zap(b0 + 2.5 + t, 0.5 * g, 900, p));
    }
    if (intro) return;
    const RH = rh(['1 1 r1 1 1.5 .5 2', 'r1 .5 .5 1 1 2 2', '1.5 .5 2 r1 1 2', '.5 .5 1 2 1 1 2']);
    for (const n of melody(`${seed}${sec[0]}`, K, MIN, CH, RH, K + 14, K + 28)) {
      if (br && n.b > 14) continue;
      if (sec === 'C')
        T.echo(3, 0.75, 0.42, (t, g, p) => T.brass(n.b + t, n.n - 5, n.d * (t ? 0.6 : 0.9), n.v * 0.95 * g, t ? p : 0.24));
      else if (sec === 'B') T.steel(n.b, n.n, n.d * 1.05, n.v * 1.1, n.n - 2, -0.2);
      // a melodica, which is an accordion for people without luggage
      else T.echo(3, 0.75, 0.4, (t, g, p) => T.squeeze(n.b + t, n.n, n.d * (t ? 0.5 : 0.86), n.v * 1.25 * g, t ? p : 0.06, 1));
    }
  },
  /** Race day: a woolshed dance with a drum kit under it and a loud guitar next to it. */
  bushband(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [I, I, IV, I, I, IV, V, I],
      A2: [I, vi, IV, V, I, vi, V, I],
      B: [vi, vi, IV, I, vi, IV, V, V],
      C: [IV, I, V, I, IV, I, V, V],
      br: [vi, vi, IV, IV, I, I, V, V],
    }[sec];
    const banjo = (b, n, g) => T.pluck(b, n, 0.42, g, { pan: -0.4, bright: 0.95, damp: 0.982, send: 0.1 });
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r0 = root(K, ch, 33),
        m = near(K, ch, 62),
        full = !(intro && bar < 4) && !(br && bar < 4);
      // the floor
      for (let q = 0; q < 4; q++) T.lager(b0 + q, q % 2 ? 0.95 : 0.7, q % 2 ? 0 : 1);
      if (full) {
        for (let q = 0; q < 4; q++) {
          T.kick(b0 + q, q % 2 ? 0.66 : 0.96, 0.22, 140);
          T.snare(b0 + q + 0.5, 0.6, 0.14, 205, 0.12);
        }
        for (let q = 0; q < 16; q++) if (q % 4 !== 2) T.brush(b0 + q * 0.25, q % 2 ? 0.3 : 0.5, 0, 0.2);
        for (const q of [1, 3]) T.clap(b0 + q, sec === 'B' ? 0.6 : 0.24);
        if (bar === 7) [190, 190, 150, 150, 118, 118, 96, 96].forEach((f, k) => T.tom(b0 + 2 + k * 0.25, f, 0.8, 0.5 - k * 0.14));
      } else if (br && bar === 3) for (let k = 0; k < 16; k++) T.snare(b0 + k * 0.25, 0.14 + k * 0.04, 0.12, 210, 0.12);
      if (full || bar > 1) {
        for (let q = 0; q < 4; q++) T.bass(b0 + q, q % 2 ? r0 + 7 - (r0 > 38 ? 12 : 0) : r0, 0.62, q % 2 ? 0.8 : 1, 1300);
        for (const q of [0.5, 1.5, 2.5, 3.5]) T.chop(b0 + q, m, 0.8, 0.4);
      }
      // the roll of a banjo: thumb, index, middle, for ever
      if (!br)
        for (let q = 0; q < 8; q++)
          banjo(b0 + q * 0.5, [m[0], m[1], m[2], m[1] + 12, m[2], m[1], m[0] + 12, m[2]][q], q % 4 === 0 ? 0.62 : 0.4);
      if (full && (sec === 'B' || sec === 'C' || bar > 5)) {
        T.power(b0, r0 + (r0 < 36 ? 12 : 0), 1.4, 0.95);
        T.power(b0 + 1.5, r0 + (r0 < 36 ? 12 : 0), 0.45, 0.8, 1);
        T.power(b0 + 2, r0 + (r0 < 36 ? 12 : 0), 1.8, 0.95);
      }
    }
    if (intro) {
      [7, 9, 11, 12, 11, 9, 7, 4, 7, 9, 11, 14, 16, 14, 12, 11].forEach((k, j) =>
        T.violin(16 + j * 0.5, K + k, 0.44, 1.5, 0.12, 0.14),
      );
      [12, 11, 9, 7, 9, 11, 12, 14].forEach((k, j) => T.violin(24 + j * 0.5, K + k, 0.44, 1.5, 0.12, 0.14));
      T.violin(28, K + 16, 1.9, 1.5, 0.12, 0.2);
      T.violin(30, K + 14, 1.9, 1.5, 0.12, 0.2);
      return;
    }
    const RH = rh([
      '.5 .5 .5 .5 .5 .5 .5 .5 .5 .5 .5 .5 1 1',
      '1 .5 .5 .5 .5 .5 .5 .5 .5 .5 .5 1 1',
      '.5 .5 1 .5 .5 1 .5 .5 .5 .5 .5 .5 1',
      '.5 .5 .5 .5 1 .5 .5 .5 .5 1 1 1',
    ]);
    for (const n of melody(`${seed}${sec[0]}`, K, sec === 'A' ? MAJ : PEN, CH, RH, K + 9, K + 26)) {
      if (br) {
        if (n.b < 16) T.tin(n.b, n.n + 12, n.d * 0.9, n.v * 1.1, 0.1, n.d > 0.6);
        else T.violin(n.b, n.n, n.d * 0.88, n.v * 1.4, 0.16, 0.18);
        continue;
      }
      if (sec === 'A') {
        T.violin(n.b, n.n, n.d * 0.86, n.v * 1.6, 0.16, 0.16);
        T.squeeze(n.b, n.n - 12, n.d * 0.82, n.v * 0.7, -0.3);
      } else if (sec === 'A2') {
        T.squeeze(n.b, n.n, n.d * 0.84, n.v * 1.3, -0.12);
        T.tin(n.b, n.n + 12, n.d * 0.84, n.v * 0.9, 0.34, n.d > 0.6);
      } else if (sec === 'B') {
        if (n.d >= 0.9 || n.b % 1 < 0.01) {
          T.voice(n.b, n.n - 12, Math.max(0.6, n.d * 0.9), n.v * 1.2, n.n % 2 ? 'a' : 'o', -0.24);
          T.voice(n.b, under(n.n, K, MAJ) - 12, Math.max(0.6, n.d * 0.9), n.v * 0.8, 'o', 0.3);
        }
        T.violin(n.b, n.n, n.d * 0.86, n.v * 0.9, 0.3, 0.16);
      } else {
        T.tin(n.b, n.n + 12, n.d * 0.86, n.v * 1.3, 0.2, n.d > 0.6);
        T.violin(n.b, under(n.n, K, MAJ), n.d * 0.86, n.v * 1, -0.2, 0.16);
      }
    }
  },
  /** The lounge of a motel with a palm tree in it: soft drums, a guitar with nylon strings, and a lap steel that has seen things. */
  lounge(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [I7, I7, VI7, VI7, II7, V7, I7, V7],
      A2: [I7, III7, IV7, iv6, I7, VI7, II7, V7],
      B: [IV7, IV7, III7, VI7, II7, II7, V7, V7],
      C: [VI7, II7, V7, I7, IV7, iv6, II7, V7],
      br: [IV7, III7, II7, I7, IV7, III7, II7, V7],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r0 = root(K, ch, 30),
        m = near(K, ch, 61),
        soft = intro && bar < 4;
      for (const [q, k, d] of [
        [0, 0, 1.3],
        [1.5, 7, 0.45],
        [2, 7, 1.3],
        [3.5, 0, 0.45],
      ])
        T.upright(b0 + q, r0 + (k && r0 > 36 ? k - 12 : k), d, q % 2 ? 0.36 : 0.48);
      // the guitar speaks Portuguese, but only a little
      for (const q of bar % 2 ? [0, 1, 2.5, 3] : [0.5, 1.5, 3, 3.5])
        T.strum(b0 + q, m, 0.42, 0.42, { pan: -0.32, bright: 0.34, damp: 0.99, send: 0.16 });
      if (!soft) {
        for (let q = 0; q < 8; q++) T.brush(b0 + q * 0.5, q % 2 ? 0.3 : 0.4, 0, 0.28);
        for (const q of bar % 2 ? [1, 2.5] : [0, 1.5, 3]) T.rim(b0 + q, 0.5);
        T.kick(b0, 0.24, 0.24, 80);
        T.kick(b0 + 2, 0.22, 0.24, 80);
      }
      if (sec === 'B' || br) T.bow(b0, near(K, ch, 67), 3.9, 0.55, 1700);
      if (sec !== 'A') m.slice(0, 3).forEach((n, k) => T.glass(b0 + 2 + k * 0.5, n + 12, 0.36, 0.36 - k * 0.36, 2.6));
    }
    if (intro) return;
    const RH = rh(['1.5 .5 1 1 2 2', '1 1 1.5 .5 1.5 .5 2', 'r1 .5 .5 1 1 1.5 .5 2', '2 1 1 1 1 2']);
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, sec === 'B' ? MAJ : PEN, CH, RH, K + 7, K + 22)) {
      if (sec === 'A' || sec === 'A2') {
        T.steel(n.b, n.n, n.d * 1.04, n.v * 0.86, last === null ? n.n - 2 : Math.max(n.n - 5, Math.min(n.n + 5, last)));
        if (sec === 'A2' && n.d >= 1) T.steel(n.b, under(n.n, K, MAJ), n.d, n.v * 0.55, n.n - 6, 0.3);
      } else if (sec === 'C') T.lips(n.b, n.n + 12, n.d * 0.94, n.v * 1.15, last === null ? n.n + 12 : last + 12);
      else T.glass(n.b, n.n + 12, n.v, n.b % 2 ? 0.3 : -0.3, 2);
      last = n.n;
    }
  },
};
const LEVEL = { pub: 0.74, surf: 0.78, dance: 0.82, dub: 0.94, bushband: 0.66, lounge: 1.12 },
  WET = { pub: 0.3, surf: 0.8, dance: 0.42, dub: 0.6, bushband: 0.3, lounge: 0.46 };
/** Renders eight bars. index counts blocks since the station was switched on. */
export function renderBlock({ style, bpm, key }, index, seed = 1, sr = 32000) {
  const T = new Band(bpm, 8, sr);
  const song = Math.floor(index / (FORM.length + 1)),
    i = index % (FORM.length + 1);
  const K = key + [0, 2, -3, 5, -1][song % 5];
  const o = { key: K, seed: `${style}${seed}${song}`, intro: i === 0 };
  STYLES[style](T, i === 0 ? 'A' : FORM[i - 1], o);
  return T.done(LEVEL[style], WET[style], style === 'surf' || style === 'dub' ? 0.84 : 0.76);
}
