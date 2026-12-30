// The band at the long table, written in code. Every station is a style function that writes eight bars at a time;
// melodies come from seeded motifs, so a theme returns when its section returns. All music is original and generated.
import { rng } from '../core/math.js';
import { buf, svf, env, mix, tone, noise, osc, add, gain, drive, mtof, TAU } from './dsp.js';

const ad = (a, d) => (t) => (t < a ? t / a : Math.exp(-(t - a) * d)),
  gate = (a, len, r) => (t) => (t < a ? t / a : t < len ? 1 : Math.max(0, 1 - (t - len) / r));
const MIN = [0, 2, 3, 5, 7, 8, 10],
  HARM = [0, 2, 3, 5, 7, 8, 11],
  SWING = [0, 2, 3, 5, 6, 7, 9, 11],
  MAJ = [0, 2, 4, 5, 7, 9, 11],
  PEN = [0, 2, 4, 7, 9];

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
  // --- small things to hit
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
  bVII = [10, 14, 17];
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
  /** Half dance hall, half drum machine: a walking bass, a pumping guitar and an accordion that refuses to leave. */
  moitie(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    T.sw = 0.32;
    const CH = {
      A: [i6, i6, bVI7, V7, i6, iv6, V7, i6],
      A2: [i6, iv6, i6, V7, i6, iv6, V7, i6],
      B: [iv6, iv6, i6, i6, bVI7, bVI7, V7, V7],
      C: [bIII, V7, i6, i6, iv6, i6, V7, V7],
      br: [i6, i6, i6, i6, iv6, iv6, V7, V7],
    }[sec];
    T.crackle(br || intro ? 0.2 : 0.09);
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        nx = CH[(bar + 1) % 8],
        dance = !(intro && bar < 4) && !(br && bar < 6);
      if (dance) {
        for (let q = 0; q < 4; q++) {
          T.kick(b0 + q, q ? 0.86 : 0.95, 0.27, 140);
          T.hat(b0 + q + 0.5, 0.8, 1, 0.2);
          T.hat(b0 + q, 0.34, 0, 0.26);
          if (q % 2) {
            T.snare(b0 + q, 0.55, 0.16, 200, 0.12);
            T.clap(b0 + q, 0.52);
          }
        }
        if (bar % 4 === 3)
          for (const [q, g] of [
            [2.5, 0.3],
            [3, 0.4],
            [3.25, 0.32],
            [3.5, 0.46],
            [3.75, 0.5],
          ])
            T.snare(b0 + q, g, 0.13, 210, 0.1);
      } else if (br && bar > 5)
        for (let k = 0; k < 8; k++) T.snare(b0 + k * 0.5, 0.18 + ((bar - 6) * 8 + k) * 0.032, 0.13, 210, 0.12);
      else if (br) for (const q of [1, 3]) T.rim(b0 + q, 0.7);
      // bass in quarter notes, always on its way to the next chord
      const r0 = root(K, ch, 29),
        t = root(K, nx, 29),
        up = t > r0 ? -1 : 1;
      if (!(intro && bar < 2))
        [r0, r0 + (ch[1] - ch[0]), r0 + 7, t + up].forEach((n, q) => T.upright(b0 + q, n, 0.82, q % 2 ? 0.52 : 0.62));
      // the pump: a light strum on one and three, a dry chop on two and four
      const m = near(K, ch, 60);
      for (const q of [0, 2]) T.strum(b0 + q, m, 0.34, 0.3, { pan: -0.38, bright: 0.74, damp: 0.98, send: 0.08 });
      for (const q of [1, 3]) T.chop(b0 + q, m, 0.86, -0.38);
      if (bar % 2) T.chop(b0 + 3.5, m, 0.3, -0.38);
      // the horn section, which is one trumpet with ambitions
      if (dance && !intro && (sec === 'A2' || sec === 'C') && bar % 2) {
        const c = near(K, ch, 72);
        for (const [q, d] of [
          [0.5, 0.3],
          [1.5, 0.3],
          [3, 0.7],
        ])
          for (const n of c.slice(0, 3)) T.brass(b0 + q, n, d, 0.46, 0.4, d > 0.5 ? 0.5 : 0);
      }
    }
    if (intro) {
      [0, 3, 7, 9, 7, 3].forEach((k, j) => T.squeeze(16 + j * 0.5, K + 12 + k, 0.45, 0.9));
      [11, 12, 14, 15, 14, 12, 11, 7].forEach((k, j) => T.squeeze(24 + j * (j < 6 ? 0.5 : 1), K + 12 + k, j < 6 ? 0.45 : 0.9, 1));
      return;
    }
    const RH = rh([
      '.5 .5 .5 .5 1 .5 .5 1.5 .5 2',
      'r.5 .5 .5 .5 .5 .5 1 .5 .5 .5 .5 2',
      '1 .5 .5 .5 1 .5 .5 .5 1 2',
      '.5 .5 1 .5 .5 1 .5 .5 .5 .5 2',
    ]);
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, sec === 'A' ? HARM : SWING, CH, RH, K + 10, K + 27)) {
      if (br && n.b < 8) continue;
      if (sec === 'A' || sec === 'B') {
        T.squeeze(n.b, n.n, n.d * 0.9, n.v * 1.1);
        if (n.d >= 1.5)
          [1, 0].forEach((k, j) =>
            T.squeeze(n.b + 0.5 + j * 0.25, n.n + (k ? (HARM.includes((n.n + 1 - K + 120) % 12) ? 1 : 2) : 0), 0.22, n.v * 0.6),
          );
        if (sec === 'B') T.brass(n.b, under(n.n, K, SWING), n.d * 0.85, n.v * 0.62);
      } else if (sec === 'C') T.violin(n.b, n.n, n.d * 0.92, n.v * 1.1, 0.2, 0.24);
      else T.reed(n.b, n.n, n.d * 0.9, n.v, 0.2, last === null ? n.n - 1 : n.b % 1 ? n.n : n.n - 1);
      last = n.n;
    }
  },
  /** Machines from the seaside: octaves in the bass, strings from a box, a lead with a lot of feeling. */
  disco(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [i_, i_, bVI, bVI, bIII, bIII, bVII, bVII],
      A2: [i_, i_, bVI, bVI, bIII, bIII, bVII, bVII],
      B: [bVI, bVII, i_, i_, bVI, bVII, bIII, V7],
      C: [iv, iv, i_, i_, bVI, bVI, V7, V7],
      br: [i_, i_, i_, i_, bVI, bVI, bVII, V7],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        drums = !(br && bar > 1 && bar < 6);
      if (drums)
        for (let q = 0; q < 4; q++) {
          T.kick(b0 + q, 0.95, 0.28, 150);
          if (!(intro && bar < 2)) T.hat(b0 + q + 0.5, 0.78, 1, 0.16);
          if (q % 2 && !(intro && bar < 4)) {
            T.snare(b0 + q, 0.72, 0.26, 176, 0.5);
            T.clap(b0 + q, 0.6);
          }
        }
      if (!intro || bar > 3)
        for (let q = 0; q < 16; q++) if (q % 4 !== 2) T.hat(b0 + q * 0.25, q % 2 ? 0.2 : 0.32, 0, q % 8 < 4 ? 0.34 : -0.34);
      if (bar % 4 === 3) [900, 760, 620, 460].forEach((f, k) => T.zap(b0 + 3 + k * 0.25, 0.7, f, 0.5 - k * 0.33));
      if (sec === 'C' || (sec === 'A2' && bar % 2)) for (const q of [0, 0.75, 1.5, 2.5, 3.25]) T.cow(b0 + q, 0.42);
      const r0 = root(K, ch, 31);
      if (!(br && bar < 2))
        for (let q = 0; q < 8; q++) T.bass(b0 + q * 0.5, q % 2 ? r0 + 12 : r0, 0.42, q % 2 ? 0.66 : 0.88, 1250);
      if (bar % 4 === 3) T.bass(b0 + 3.75, r0 + 10, 0.2, 0.5, 1250);
      if (!intro || bar > 3) T.bow(b0, near(K, ch, 64), 3.9, sec === 'B' ? 1.15 : 0.8, sec === 'B' ? 3400 : 2300);
      const m = [...near(K, ch, 69), ...near(K, ch, 81)];
      if (sec !== 'B')
        for (let q = 0; q < 16; q++)
          T.zip(
            b0 + q * 0.25,
            m[[0, 1, 2, 3, 4, 2, 1, 3][q % 8] % m.length],
            q % 4 === 0 ? 0.6 : 0.4,
            q % 2 ? 0.42 : -0.42,
            br ? 1100 + bar * 420 : 2800,
          );
    }
    if (intro) return;
    const RH = rh(['1.5 .5 1 1 1.5 .5 2', 'r.5 .5 1 1 1 .5 .5 1 2', '.5 .5 1 .5 .5 1 1 1 2', '2 1 1 1.5 .5 2']);
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, MIN, CH, RH, K + 14, K + 29)) {
      if (sec === 'B') {
        T.voice(n.b, n.n - 12, n.d * 0.92, n.v * 1.05, n.d >= 1.5 ? 'o' : 'a', -0.12);
        T.voice(n.b, under(n.n, K, MIN) - 12, n.d * 0.92, n.v * 0.6, n.d >= 1.5 ? 'o' : 'a', 0.3);
        if (n.d >= 1) T.lead(n.b, n.n, n.d * 0.9, n.v * 0.4);
      } else if (br) {
        if (n.b >= 8 && n.b < 24) T.glass(n.b, n.n, n.v * 0.9, n.b % 2 ? 0.4 : -0.4, 2.4);
      } else T.lead(n.b, n.n, n.d * 0.9, n.v * 0.95, last === null ? n.n : Math.max(n.n - 4, Math.min(n.n + 4, last)));
      last = n.n;
    }
  },
  /** Sunglasses music: a light beat, a shaky organ, a guitar with the tremolo on, and people going pa pa pa. */
  riviera(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [I7, VI7, II7, V7, I7, VI7, II7, V7],
      A2: [I7, III7, IV7, iv, I7, VI7, II7, V7],
      B: [IV7, iv, III7, VI7, II7, V7, I7, V7],
      C: [VI7, II7, V7, I7, VI7, II7, V7, V7],
      br: [I7, I7, IV7, IV7, I7, I7, II7, V7],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        nx = CH[(bar + 1) % 8],
        go = !(intro && bar < 4) && !(br && bar < 4);
      if (go) {
        T.kick(b0, 0.82, 0.22, 95);
        T.kick(b0 + 1.5, 0.5, 0.22, 95);
        T.kick(b0 + 2, 0.74, 0.22, 95);
        T.snare(b0 + 1, 0.6, 0.15, 205, 0.18);
        T.snare(b0 + 3, 0.66, 0.15, 205, 0.18);
        if (bar % 4 === 3)
          [2.5, 2.75, 3.25, 3.5, 3.75].forEach((q, k) => T.tom(b0 + q, [190, 190, 150, 120, 98][k], 0.62, 0.4 - k * 0.2));
      } else for (const q of bar % 2 ? [0.5, 2, 3] : [0, 1.5, 3]) T.rim(b0 + q, 0.8);
      for (let q = 0; q < 8; q++) T.tamb(b0 + q * 0.5, q % 4 === 2 ? 0.72 : q % 2 ? 0.26 : 0.4, q % 4 === 2 ? 1 : 0);
      const r0 = root(K, ch, 28),
        t = root(K, nx, 28);
      for (const [q, n, d, g] of [
        [0, r0, 1.4, 1],
        [1.5, r0 + 7, 0.45, 0.7],
        [2, r0 + 12, 0.9, 0.8],
        [3, r0 + 7, 0.45, 0.72],
        [3.5, t + (t > r0 ? -1 : 1), 0.42, 0.66],
      ])
        T.bass(b0 + q, n, d, g * 0.92, 620);
      const m = near(K, ch, 64);
      for (const q of [0.5, 1.5, 2.5, 3.5]) T.organ(b0 + q, m, 0.2, q === 2.5 ? 0.9 : 0.72);
      if (sec === 'B' || sec === 'C') T.bow(b0, near(K, ch, 69), 3.9, 0.62, 2400);
      const v = [...near(K, ch, 76)];
      if (sec === 'A2' || br)
        for (const [q, k] of [
          [0, 0],
          [0.5, 2],
          [1.5, 1],
          [2.5, 3],
        ])
          T.glass(b0 + q, v[k % v.length] + 12, 0.5, 0.36, 4);
    }
    const twang = (n, b, d, g) =>
      T.pluck(b, n, d + 0.25, g, { pan: 0.2, bright: 0.72, dr: 1.7, damp: 0.9966, send: 0.5, trem: d >= 1 ? 0.4 : 0 });
    if (intro) {
      [7, 11, 14, 11, 12, 9, 7, 4].forEach((k, j) => twang(K + k - 12, 16 + j, 0.9, 0.9));
      [7, 9, 11, 12, 14, 16, 17, 19].forEach((k, j) =>
        twang(K + k - 12, 24 + (j < 5 ? j : 4 + (j - 4) * 0.5), j < 4 ? 0.9 : j < 7 ? 0.45 : 2.4, 0.85),
      );
      return;
    }
    const RH = rh(['.5 .5 1 .5 .5 1 1.5 .5 2', 'r.5 .5 .5 .5 1 1 .5 .5 1 2', '1 .5 .5 1 1 .5 .5 1 2', '1.5 .5 .5 .5 1 1 1 2']);
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, sec === 'B' ? MAJ : PEN, CH, RH, K + 5, K + 21)) {
      if (br && n.b >= 16 && n.b < 24) continue;
      if (sec === 'A') twang(n.n, n.b, n.d, n.v * 0.95);
      else if (sec === 'C') T.lips(n.b, n.n + 12, n.d * 0.94, n.v * 1.25, last === null ? n.n + 12 : last + 12);
      else {
        T.voice(n.b, n.n, n.d * 0.72, n.v * 0.92, 'a', -0.16);
        T.voice(n.b, under(n.n, K, MAJ), n.d * 0.72, n.v * 0.62, 'a', 0.34);
        if (sec === 'B') twang(n.n, n.b, n.d, n.v * 0.4);
      }
      last = n.n;
    }
  },
  /** Three beats to the bar, one mandolin, and a window somebody forgot to close. Begins sad and ends in the major key. */
  notturno(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br',
      major = sec === 'B' || sec === 'C',
      II = [2, 6, 9];
    const CH = {
      A: [i_, i_, iv, iv, V7, V7, i_, i_],
      A2: [i_, bVI, iv, V7, i_, iv, V7, i_],
      B: [I, I, V7, V7, II7, V7, I, I],
      C: [IV7, IV7, I, I, II, II, V7, V7],
      br: [iv, iv, i_, i_, bVI, bVI, V7, V7],
    }[sec];
    const w = (b) => 0.014 * Math.sin(b * 2.3); // nobody plays in perfect time at one in the morning
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 3,
        ch = CH[bar],
        r0 = root(K, ch, 38),
        m = near(K, ch, 62);
      T.pluck(b0 + w(b0), r0, 2.7, 0.86, { bright: 0.28, send: 0.18, damp: 0.9977, pan: 0.1 });
      [0, 1, 2, 1, 0].forEach((k, q) =>
        T.pluck(b0 + 0.5 + q * 0.5 + w(b0 + q), m[k], 1.1, q === 1 || q === 3 ? 0.44 : 0.52, {
          pan: 0.18,
          bright: 0.34,
          send: 0.28,
          damp: 0.9968,
        }),
      );
      if (!intro) T.upright(b0, root(K, ch, 28), 2.4, 0.42);
      if (sec !== 'A' && !intro) T.pad(b0, near(K, ch, 57), 3, 0.5, 640);
      if (major) for (const q of [1, 2]) T.brush(b0 + q, 0.24, 0, 0.3);
    }
    if (intro) return;
    const S = major ? MAJ : HARM,
      RH = rh(['1 1 1 2 1', '1.5 .5 1 3', '.5 .5 1 1 2 1', '2 1 1.5 .5 1', 'r1 1 1 3']);
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, S, CH, RH, K + (major ? 10 : 7), K + (major ? 25 : 22), 3)) {
      const b = n.b + w(n.b);
      if (br) T.reed(b, n.n - 12, n.d * 0.96, n.v * 0.8, -0.16, last === null ? n.n - 13 : last - 12);
      else if (sec === 'C') T.squeeze(b, n.n, n.d * 0.95, n.v * 0.8, -0.14, 1);
      else {
        T.mando(b, n.n, n.d * 0.96, n.v * 0.95);
        if (sec === 'B' || (sec === 'A2' && n.d >= 1)) T.mando(b, under(n.n, K, S), n.d * 0.96, n.v * 0.52, 0.34);
      }
      last = n.n;
    }
  },
  /** Race day: a tarantella with a drum kit and a loud guitar behind it. Every beat is a triplet. */
  tarantella(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br',
      t3 = 1 / 3;
    const CH = {
      A: [i_, i_, iv, i_, V7, V7, i_, i_],
      A2: [i_, bVII, bVI, V7, i_, bVII, V7, i_],
      B: [bIII, bIII, bVII, bVII, iv, i_, V7, i_],
      C: [iv, iv, i_, i_, V7, V7, i_, V7],
      br: [i_, i_, iv, iv, i_, i_, V7, V7],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        full = !(intro && bar < 4) && !(br && bar < 4);
      for (let q = 0; q < 12; q++) T.tamb(b0 + q * t3, q % 3 === 0 ? 0.95 : q % 3 === 2 ? 0.5 : 0.34, q % 6 === 3 ? 1 : 0, 0.3);
      if (full)
        for (let q = 0; q < 4; q++) {
          T.kick(b0 + q, 0.92, 0.22, 150);
          if (q % 2 === 0) T.kick(b0 + q + 2 * t3, 0.5, 0.2, 150);
          if (q % 2) {
            T.snare(b0 + q, 0.9, 0.18, 195, 0.18);
            T.clap(b0 + q, 0.4);
          }
        }
      else for (const q of [0, 2]) T.kick(b0 + q, 0.8, 0.3, 110);
      if (full && bar % 4 === 3) [180, 180, 180, 140, 140, 104].forEach((f, k) => T.tom(b0 + 2 + k * t3, f, 0.72, 0.5 - k * 0.2));
      if (br && bar > 5) for (let k = 0; k < 12; k++) T.snare(b0 + k * t3, 0.2 + ((bar - 6) * 12 + k) * 0.028, 0.12, 210, 0.12);
      const r0 = root(K, ch, 28);
      if (full || bar > 5)
        for (let q = 0; q < 4; q++) {
          T.bass(b0 + q, q === 3 ? r0 + 7 : r0, 0.6, 0.94, 1500);
          T.bass(b0 + q + 2 * t3, q % 2 ? r0 + 12 : r0, 0.3, 0.72, 1500);
        }
      if (full)
        for (let q = 0; q < 4; q++) {
          const n = r0 + (r0 < 33 ? 12 : 0);
          T.power(b0 + q, n, q % 2 ? 0.6 : 0.3, 0.86, q % 2 ? 0 : 1);
          T.power(b0 + q + 2 * t3, n, 0.3, 0.7, 1);
        }
      const m = near(K, ch, 62);
      if (!full || sec === 'C')
        for (let q = 0; q < 4; q++)
          T.strum(b0 + q, m, 0.6, q % 2 ? 0.62 : 0.5, { pan: -0.36, bright: 0.7, damp: 0.985, send: 0.12 });
      if (sec === 'B') T.bow(b0, near(K, ch, 64), 3.9, 0.7, 2600);
    }
    if (intro) {
      [0, 3, 2, 0, -1, 0, 3, 2, 0, 7, 5, 3].forEach((k, j) => T.mando(16 + j * t3, K + 12 + k, t3, 1, -0.2, 0));
      [0, 3, 2, 0, -1, 0, 2, 3, 5, 7, 8, 11].forEach((k, j) => T.mando(24 + j * t3, K + 12 + k, t3, 1.05, -0.2, 0));
      T.mando(28, K + 24, 3.6, 1.1, -0.2);
      return;
    }
    const RH = rh(
      [
        '1 1 1 1 1 1 2 1 2 1 1 1 1 1 1 1 3 3',
        '2 1 2 1 1 1 1 3 2 1 1 1 1 3 3',
        '1 1 1 2 1 1 1 1 2 1 1 1 1 1 1 1 3 3',
        '3 1 1 1 2 1 3 3 1 1 1 3 3',
      ],
      t3,
    );
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, sec === 'B' ? MIN : HARM, CH, RH, K + 11, K + 27)) {
      if (br) {
        // an empty square, noon, and somebody who whistles
        if (n.d > 0.6) T.lips(n.b, n.n + 12, n.d * 0.95, n.v * 1.5, last === null ? n.n + 12 : last + 12);
        last = n.n;
        continue;
      }
      if (sec === 'A') {
        T.squeeze(n.b, n.n, n.d * 0.88, n.v * 1.35);
        T.mando(n.b, n.n + 12, n.d, n.v * 0.5, -0.34);
      } else if (sec === 'A2') {
        T.violin(n.b, n.n, n.d * 0.9, n.v * 1.5, 0.18, 0.2);
        T.squeeze(n.b, under(n.n, K, HARM), n.d * 0.88, n.v * 0.72, -0.34);
      } else if (sec === 'B') {
        T.brass(n.b, n.n, n.d * 0.88, n.v * 1.3, 0.1);
        T.brass(n.b, under(n.n, K, MIN), n.d * 0.88, n.v * 0.8, 0.42);
        T.squeeze(n.b, n.n - 12, n.d * 0.88, n.v * 0.7, -0.4);
      } else {
        T.reed(n.b, n.n, n.d * 0.9, n.v * 1.3, 0.24);
        T.mando(n.b, n.n, n.d, n.v * 0.8, -0.3);
      }
      last = n.n;
    }
  },
  /** The table outside: a waltz for accordion, a guitar that only knows oom-pah-pah, and brushes. */
  bistro(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br',
      II = [2, 6, 9, 12];
    const CH = {
      A: [i_, i_, V7, V7, V7, V7, i_, i_],
      A2: [i_, bVI, iv, V7, i_, iv, V7, i_],
      B: [bIII, bIII, bVII, bVII, bVII, bVII, bIII, V7],
      C: [iv, i_, V7, i_, iv, i_, II, V7],
      br: [bVI, bVI, bIII, bIII, iv, iv, V7, V7],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 3,
        ch = CH[bar],
        r0 = root(K, ch, 31),
        m = near(K, ch, 61);
      T.upright(b0, bar % 2 ? (r0 + 7 > 42 ? r0 - 5 : r0 + 7) : r0, 1.3, 0.78);
      for (const q of [1, 2]) {
        T.strum(b0 + q, m, 0.4, q === 1 ? 0.4 : 0.34, { pan: -0.34, bright: 0.6, damp: 0.986, send: 0.1 });
        if (!intro || bar > 3) T.brush(b0 + q, q === 1 ? 0.5 : 0.36, 0, 0.26);
      }
      if (!intro) T.brush(b0, 0.34, 1, -0.1);
      if (br || sec === 'C') m.slice(0, 3).forEach((n, k) => T.glass(b0 + k, n + 24, 0.4, 0.4 - k * 0.3, 3));
      if (sec === 'B') for (const n of near(K, ch, 57)) T.squeeze(b0, n, 2.8, 0.26, 0.3, 1);
    }
    if (intro) return;
    const RH = rh([
      '1 .5 .5 .5 .5 2 r1',
      '.5 .5 .5 .5 .5 .5 2 1',
      '1.5 .5 1 1 2',
      'r.5 .5 .5 .5 .5 .5 1 .5 .5 1',
      '1 1 1 1.5 .5 1',
    ]);
    let last = null;
    const S = sec === 'B' || br ? MIN : HARM;
    for (const n of melody(`${seed}${sec[0]}`, K, S, CH, RH, K + 10, K + 27, 3)) {
      if (sec === 'A' || sec === 'B') {
        // the little turn on long notes is what makes it a waltz from here
        if (n.d >= 1.5) {
          const up = [1, 2].find((q) => S.includes((n.n + q - K + 120) % 12)) || 2;
          T.squeeze(n.b, n.n, 0.3, n.v);
          T.squeeze(n.b + 1 / 3, n.n + up, 0.28, n.v * 0.8);
          T.squeeze(n.b + 2 / 3, n.n, n.d - 0.75, n.v * 0.95);
        } else T.squeeze(n.b, n.n, n.d * 0.9, n.v);
        if (sec === 'B') T.squeeze(n.b, under(n.n, K, S), n.d * 0.9, n.v * 0.55, 0.16);
      } else if (sec === 'C') T.violin(n.b, n.n, n.d * 0.94, n.v * 0.95, 0.2, 0.3);
      else if (br) T.mando(n.b, n.n, n.d * 0.95, n.v * 0.8);
      else T.reed(n.b, n.n, n.d * 0.92, n.v * 0.95, 0.18, last === null ? n.n : n.n - (n.b % 3 < 0.01 ? 1 : 0));
      last = n.n;
    }
  },
};
const LEVEL = { moitie: 0.95, disco: 0.86, riviera: 0.92, notturno: 1.4, tarantella: 0.76, bistro: 0.95 },
  WET = { moitie: 0.32, disco: 0.5, riviera: 0.5, notturno: 0.62, tarantella: 0.34, bistro: 0.42 },
  BEATS = { notturno: 3, bistro: 3 };
/** Renders eight bars. index counts blocks since the station was switched on. */
export function renderBlock({ style, bpm, key }, index, seed = 1, sr = 32000) {
  const T = new Band(bpm, 8, sr, BEATS[style]);
  const song = Math.floor(index / (FORM.length + 1)),
    i = index % (FORM.length + 1);
  const K = key + [0, 2, -3, 5, -1][song % 5];
  const o = { key: K, seed: `${style}${seed}${song}`, intro: i === 0 };
  STYLES[style](T, i === 0 ? 'A' : FORM[i - 1], o);
  return T.done(LEVEL[style], WET[style], style === 'notturno' ? 0.82 : 0.76);
}
