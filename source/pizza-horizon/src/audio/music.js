// The county band, written in code. Every station is a style function that writes eight bars at a time;
// melodies come from seeded motifs, so a theme returns when its section returns. All music is original and generated.
import { rng } from '../core/math.js';
import { buf, svf, env, mix, tone, noise, osc, add, gain, drive, mtof, TAU } from './dsp.js';

const ad = (a, d) => (t) => (t < a ? t / a : Math.exp(-(t - a) * d)),
  gate = (a, len, r) => (t) => (t < a ? t / a : t < len ? 1 : Math.max(0, 1 - (t - len) / r));
const MIN = [0, 2, 3, 5, 7, 8, 10],
  MAJ = [0, 2, 4, 5, 7, 9, 11],
  PEN = [0, 2, 4, 7, 9],
  TWANG = [0, 2, 3, 4, 7, 9, 10],
  DARK = [0, 2, 3, 5, 7, 10];

class Band {
  constructor(bpm, bars, sr, tail = 2.4) {
    this.sr = sr;
    this.spb = 60 / bpm;
    this.bars = bars;
    this.dur = bars * 4 * this.spb;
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
  /** Boots on a wooden floor. */
  stomp(b, g = 1) {
    this.play(
      this.get('st', () =>
        drive(
          add(
            env(
              tone(0.34, this.sr, (t) => 52 + 44 * Math.exp(-t * 26)),
              ad(0.002, 11),
              this.sr,
            ),
            gain(env(svf(noise(0.12, this.sr, 31), 'bp', 420, 1.6, this.sr), ad(0.0008, 46), this.sr), 1.1),
            gain(env(svf(noise(0.05, this.sr, 32), 'bp', 1500, 1.2, this.sr), ad(0.0005, 120), this.sr), 0.35),
          ),
          1.5,
        ),
      ),
      b,
      g * 0.8,
      -0.04,
      0.16,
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
  spoons(b, g = 1) {
    this.play(
      this.get('sp', () =>
        add(
          env(svf(noise(0.03, this.sr, 34), 'bp', 2500, 5, this.sr), ad(0.0004, 150), this.sr),
          gain(env(tone(0.03, this.sr, 2350, 'tri'), ad(0.0004, 170), this.sr), 0.5),
        ),
      ),
      b,
      g * 0.5,
      0.42,
      0.12,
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
  /** Steel strings over a drum head: all attack, hardly any tail. */
  banjo(b, n, g = 1, pan = -0.3, d = 0.5) {
    this.play(
      this.get(`j${n}${d}`, () => {
        const s = Math.max(0.24, d * this.spb),
          x = this._string(n, s, 0.92, 0.986, 300),
          body = svf(x.slice(), 'bp', Math.min(2400, 700 + mtof(n) * 1.2), 1.1, this.sr);
        return env(
          add(
            gain(x, 0.45),
            gain(body, 1.5),
            gain(env(svf(noise(0.02, this.sr, 36), 'bp', 1900, 1.4, this.sr), ad(0.0004, 220), this.sr), 0.5),
          ),
          (t) => Math.min(1, t * 900) * Math.min(1, Math.max(0, (s - t) * 26)),
          this.sr,
        );
      }),
      b,
      g * 0.5,
      pan,
      0.1,
    );
  }
  /** Muted mandolin chord on the off-beat: the snare drum of a band without a drummer. */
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
  fiddle(b, n, d, g = 1, pan = 0.2, send = 0.26) {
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
  /** Pedal steel: slides into every note and never really lets go. */
  steel(b, n, d, g = 1, from = n - 2, pan = 0.24) {
    this.play(
      this.get(`w${n}${d.toFixed(2)}${from}`, () => {
        const s = d * this.spb,
          f0 = mtof(from),
          f1 = mtof(n),
          fq = (t) =>
            (f1 + (f0 - f1) * Math.exp(-t * 13)) * (1 + 0.0055 * Math.sin(t * 31) * Math.min(1, Math.max(0, t - 0.3) * 3));
        return env(
          add(
            tone(s + 0.5, this.sr, fq),
            gain(
              tone(s + 0.5, this.sr, (t) => fq(t) * 2),
              0.34,
            ),
            gain(
              tone(s + 0.5, this.sr, (t) => fq(t) * 3.003),
              0.14,
            ),
            gain(
              tone(s + 0.5, this.sr, (t) => fq(t) * 1.004, 'tri'),
              0.3,
            ),
          ),
          (t) => Math.min(1, t * 9) * (t < s ? 1 : Math.exp(-(t - s) * 9)) * Math.exp(-t * 0.35),
          this.sr,
        );
      }),
      b,
      g * 0.15,
      pan,
      0.5,
    );
  }
  harp(b, n, d, g = 1, pan = -0.16) {
    this.play(
      this.get(`h${n}${d.toFixed(2)}`, () => {
        const s = d * this.spb,
          f = mtof(n),
          fq = (t) => f * (1 - 0.022 * Math.exp(-t * 22));
        const x = add(
          osc(s + 0.08, this.sr, fq, 'sq', 0.3),
          gain(
            osc(s + 0.08, this.sr, (t) => fq(t) * 1.004, 'sq', 0.42),
            0.7,
          ),
          gain(noise(s + 0.08, this.sr, 38), 0.05),
        );
        return env(
          svf(x, 'bp', (t) => 700 + f * 1.4 + 500 * Math.sin(Math.min(1, t * 5) * 1.57), 0.8, this.sr),
          (t) => gate(0.03, s, 0.08)(t) * (1 - 0.16 * (0.5 + 0.5 * Math.sin(t * 33)) * Math.min(1, t * 3)),
          this.sr,
        );
      }),
      b,
      g * 0.2,
      pan,
      0.3,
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
  /** Pops and hisses of a small fire. */
  fire(g = 1) {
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
export function melody(seed, key, scale, chords, rh, lo, hi) {
  const R = rng(seed),
    S = [];
  for (let n = lo; n <= hi; n++) if (scale.includes((((n - key) % 12) + 12) % 12)) S.push(n);
  const snap = (n, ch) => {
    const t = S.filter((q) => ch.some((c) => (q - key - c) % 12 === 0));
    return t.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a), t[0] ?? S[0]);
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
  [
    [A, 0, mid - 2],
    [A, 8, mid],
    [B, 16, mid + 4],
    [A, 24, mid - 1],
  ].forEach(([m, at, c], ph) => {
    let n = snap(c, chords[Math.floor(at / 4) % 8]);
    m.forEach(([b, d, k], i) => {
      const ch = chords[Math.floor((at + b) / 4) % 8];
      n = step(n, k);
      if (b % 2 === 0 && d >= 0.5) n = snap(n, ch);
      const last = i === m.length - 1;
      if (last && ph === 3) n = snap(mid - 3, [0]);
      out.push({ b: at + b, d: last ? Math.max(d, 1) : d, n, v: 0.82 + (b % 1 === 0 ? 0.18 : 0) - R() * 0.1 });
    });
  });
  return out;
}
/** Rhythm in shorthand: "1 .5 .5 r1 2" are lengths in beats, r is a rest. Two bars each. */
const rh = (...L) =>
  L.map((s) => {
    const o = [];
    let b = 0;
    for (const w of s.split(' ')) {
      const r = w[0] === 'r',
        d = parseFloat(r ? w.slice(1) : w);
      if (!r) o.push([b, d]);
      b += d;
    }
    return o;
  });
// chords of the major key, then of the minor one
const I = [0, 4, 7],
  II = [2, 5, 9],
  III = [4, 7, 11],
  IV = [5, 9, 12],
  V = [7, 11, 14],
  VI = [9, 12, 16],
  F7 = [10, 14, 17],
  i_ = [0, 3, 7],
  iv = [5, 8, 12],
  v_ = [7, 10, 14],
  bIII = [3, 7, 10],
  bVI = [8, 12, 15],
  bVII = [10, 14, 17];
const FORM = ['A', 'A2', 'B', 'A', 'br', 'C', 'B', 'A2'];
/** The root of a chord in the bass register. */
const root = (K, ch, lo = 28) => {
  let n = K + ch[0];
  while (n >= lo + 12) n -= 12;
  while (n < lo) n += 12;
  return n;
};

const STYLES = {
  /** Bluegrass: rolling banjo, thumping bass, mandolin on the off-beat, and the fiddle when it gets excited. */
  grass(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [I, I, IV, I, I, I, V, I],
      A2: [I, IV, I, V, I, IV, V, I],
      B: [VI, VI, IV, I, VI, VI, V, V],
      C: [IV, IV, I, I, V, V, I, I],
      br: [I, I, I, I, IV, IV, V, V],
    }[sec];
    const ROLL = [
      [0, 1, 2, 3, 0, 1, 2, 3, 1, 2, 3, 0, 1, 2, 3, 1],
      [2, 1, 0, 3, 2, 1, 0, 3, 2, 3, 1, 0, 2, 1, 3, 0],
      [0, 2, 1, 3, 0, 2, 1, 3, 0, 2, 3, 1, 0, 2, 1, 3],
    ];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        nx = CH[(bar + 1) % 8],
        band = !(intro && bar < 4) && !(br && bar < 4);
      const m = near(K, ch, 60),
        roll = ROLL[(bar + sec.length) % 3];
      for (let q = 0; q < 16; q++) {
        const k = roll[q];
        T.banjo(
          b0 + q * 0.25,
          k === 3 ? K + 12 : m[k],
          (q % 4 === 0 ? 0.9 : q % 2 ? 0.5 : 0.66) * (sec === 'A' || br || intro ? 1 : 0.62),
        );
      }
      const r = root(K, ch, 31),
        f = r + 7 > 43 ? r - 5 : r + 7;
      if (band || bar % 2 === 0) {
        T.upright(b0, r, 0.9, 1);
        T.upright(b0 + 2, f, 0.9, 0.92);
        if (bar % 4 === 3) {
          const t = root(K, nx, 31);
          T.upright(b0 + 3, t + (t > r ? -2 : 2), 0.45, 0.8);
          T.upright(b0 + 3.5, t + (t > r ? -1 : 1), 0.45, 0.8);
        }
      }
      const c = near(K, ch, 70);
      if (band)
        for (const [q, g] of [
          [1, 0.95],
          [3, 1],
          [1.5, 0.28],
          [3.5, 0.34],
        ])
          T.chop(b0 + q, c, g);
      if (!intro || bar > 1) {
        T.stomp(b0, 0.5);
        T.stomp(b0 + 2, 0.42);
      }
      if (br && bar > 1) {
        T.clap(b0 + 1, 0.6);
        T.clap(b0 + 3, 0.65);
      }
      if (sec === 'C' || sec === 'B')
        for (const q of [0.5, 0.75, 1.5, 2.5, 2.75, 3.5]) T.spoons(b0 + q, q % 1 === 0.75 ? 0.32 : 0.5);
    }
    if (intro) return;
    const RH = rh(
      '.5 .5 .5 .5 1 1 .5 .5 1 2',
      '1 .5 .5 .5 .5 1 .5 .5 .5 .5 1.5',
      'r.5 .5 .5 .5 1 .5 .5 1 .5 .5 1.5',
      '1.5 .5 1 1 .5 .5 .5 .5 1.5',
    );
    const M = melody(
      `${seed}${sec[0]}`,
      K,
      sec === 'B' ? MAJ : PEN,
      CH,
      RH,
      K + (sec === 'B' ? 12 : 9),
      K + (sec === 'B' ? 28 : 24),
    );
    for (const n of M) {
      if (br && n.b < 8) continue;
      if (sec === 'A') {
        T.banjo(n.b, n.n, n.v * 1.25, -0.18, Math.max(0.5, n.d));
        if (n.d >= 1) T.banjo(n.b + 0.25, n.n, n.v * 0.6, -0.18);
      } else if (sec === 'C')
        for (let t = 0; t < n.d - 0.05; t += 0.25)
          T.pluck(n.b + t, n.n, 0.24, n.v * (t ? 0.42 : 0.62), { pan: 0.36, bright: 0.86, damp: 0.988, send: 0.16 });
      else {
        T.fiddle(n.b, n.n, n.d * 0.94, n.v);
        if (n.d >= 1 && sec === 'B')
          T.fiddle(n.b, n.n - (MAJ.includes((((n.n - 4 - K) % 12) + 12) % 12) ? 4 : 3), n.d * 0.94, n.v * 0.45, 0.42);
      }
    }
  },
  /** The last light on the peaks: slow drums, glass, a wide pad and a pedal steel that slides between the stars. */
  night(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const n9 = [0, 3, 7, 14],
      s7 = [8, 12, 15, 19],
      t7 = [3, 7, 10, 14],
      v9 = [10, 14, 17, 21],
      f7 = [5, 8, 12, 15];
    const CH = {
      A: [n9, n9, s7, s7, t7, t7, v9, v9],
      A2: [n9, n9, s7, s7, t7, t7, v9, v9],
      B: [f7, f7, n9, n9, s7, s7, v9, v9],
      C: [s7, v9, n9, n9, s7, v9, t7, v9],
      br: [n9, n9, n9, n9, s7, s7, v9, v9],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        dr = !(br && bar < 6) && !(intro && bar < 4);
      if (dr) {
        T.kick(b0, 0.95, 0.36, 130);
        T.kick(b0 + 2.5, 0.55, 0.3, 130);
        if (bar % 2) T.kick(b0 + 3.5, 0.45, 0.3, 130);
        T.snare(b0 + 2, 0.85, 0.3, 160, 0.75);
        for (let q = 0; q < 8; q++) T.hat(b0 + q * 0.5, q % 2 ? 0.5 : 0.75, 0, q % 4 < 2 ? 0.3 : -0.3);
        if (bar % 4 === 3) [150, 150, 118, 92].forEach((f, k) => T.tom(b0 + 3 + k * 0.25, f, 0.6 + k * 0.08, 0.5 - k * 0.3));
      }
      const r = root(K, ch, 33);
      if (!(br && bar < 2)) {
        T.bass(b0, r, 1.9, 0.85, 700);
        T.bass(b0 + 2.5, r, 0.45, 0.6, 700);
        T.bass(b0 + 3, r + (bar % 2 ? 7 : 12), 0.9, 0.62, 700);
      }
      if (bar % 2 === 0) T.pad(b0, near(K, ch, 62), 8, 1.2, br ? 2100 : 1550);
      const m = [...near(K, ch, 74), ...near(K, ch, 86)];
      if (sec !== 'C' || bar % 2)
        for (let q = 0; q < 8; q++)
          T.glass(
            b0 + q * 0.5,
            m[[0, 2, 4, 1, 5, 3, 2, 4][(q + bar * 3) % 8] % m.length],
            q % 2 ? 0.52 : 0.76,
            q % 2 ? 0.5 : -0.5,
          );
    }
    if (intro || br) return;
    const RH = rh('r1 1 1.5 .5 2 2', '2 1 1 r.5 .5 1 2', 'r.5 1.5 1 1 3 1', '3 1 2 1 1');
    let last = null;
    if (sec !== 'A')
      for (const n of melody(`${seed}${sec[0]}`, K, MIN, CH, RH, K + 14, K + 29)) {
        T.steel(n.b, n.n, n.d * 0.96, n.v * 1.1, last === null ? n.n - 2 : Math.max(n.n - 5, Math.min(n.n + 5, last)));
        if (n.d >= 2)
          T.steel(n.b, n.n + (MIN.includes((((n.n + 4 - K) % 12) + 12) % 12) ? 4 : 3), n.d * 0.96, n.v * 0.5, n.n, 0.5);
        last = n.n;
      }
  },
  /** Truck-stop country: train beat, walking bass, and a low guitar with too much tremolo. */
  twang(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [I, I, IV, I, V, IV, I, V],
      A2: [I, I, IV, I, V, IV, I, I],
      B: [IV, IV, I, I, IV, IV, V, V],
      C: [VI, IV, I, I, VI, IV, V, V],
      br: [I, F7, IV, I, I, F7, V, V],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        nx = CH[(bar + 1) % 8];
      if (!(intro && bar < 2) && !(br && bar % 4 > 1 && bar < 4)) {
        for (let q = 0; q < 16; q++) T.brush(b0 + q * 0.25, [0.42, 0.24, 0.34, 0.3, 0.95, 0.24, 0.36, 0.3][q % 8], 0, 0.14);
        T.kick(b0, 0.7, 0.24, 90);
        T.kick(b0 + 2, 0.62, 0.24, 90);
        if (bar % 4 === 3) for (let k = 0; k < 4; k++) T.snare(b0 + 3 + k * 0.25, 0.3 + k * 0.12, 0.13, 205, 0.14);
      }
      const r = root(K, ch, 28),
        t = root(K, nx, 28);
      const walk = bar % 2 ? [r, r + 4, r + 7, t + (t > r ? -1 : 1)] : [r, r + 4, r + 7, r + 9];
      walk.forEach((n, q) => T.upright(b0 + q, n, 0.85, q % 2 ? 0.82 : 0.95));
      const c = near(K, ch, 64);
      for (const q of [0.5, 1.5, 2.5, 3.5])
        c.slice(1).forEach((n, k) =>
          T.pluck(b0 + q + k * 0.01, n, 0.24, 0.34, { pan: -0.44, bright: 0.78, damp: 0.982, send: 0.24 }),
        );
      if (br || sec === 'C') T.strum(b0, near(K, ch, 56), 3.6, 0.42, { pan: -0.2, trem: 0.7, bright: 0.6, send: 0.6 });
    }
    const lead = (n, b, d, g) =>
      T.pluck(b, n, d + 0.2, g, { pan: 0.18, bright: 0.74, dr: 1.9, damp: 0.9965, send: 0.55, trem: d >= 1 ? 0.35 : 0 });
    if (intro) {
      [0, 4, 7, 9, 10, 9, 7, 4, 0, 4, 7, 9, 10, 12, 10, 9].forEach((s, k) => lead(K - 12 + s, 8 + k * 0.5, 0.45, 0.85));
      [7, 7, 9, 10, 11, 12].forEach((s, k) => lead(K - 12 + s, 24 + k * (k < 4 ? 0.5 : 1), k < 4 ? 0.45 : 1.6, 0.9));
      return;
    }
    if (br) {
      [0, 10, 7, 4, 5, 9, 7, 4].forEach((s, k) => lead(K + s, k * 2, 1.8, 0.85));
      return;
    }
    const RH = rh(
      '.5 .5 .5 .5 1 1 .5 .5 1 2',
      'r.5 .5 1 .5 .5 1 1 .5 .5 2',
      '1 .5 .5 1.5 .5 1 .5 .5 2',
      '.5 .5 1 .5 .5 1 r1 1 2',
    );
    for (const n of melody(`${seed}${sec[0]}`, K, TWANG, CH, RH, K - 3, K + 15)) {
      lead(n.n, n.b, n.d, n.v);
      if (sec === 'B') T.steel(n.b, n.n + 12, n.d * 0.9, n.v * 0.55, n.n + 10, -0.3);
    }
  },
  /** One guitar, one harmonica, one small fire. */
  ember(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [I, VI, IV, V, I, VI, IV, I],
      A2: [I, VI, IV, V, I, VI, IV, I],
      B: [IV, V, III, VI, IV, V, I, I],
      C: [II, IV, I, V, II, IV, V, V],
      br: [VI, IV, I, V, VI, IV, V, V],
    }[sec];
    T.fire(0.42);
    const w = (b) => 0.012 * Math.sin(b * 2.7); // nobody plays in perfect time next to a fire
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r = root(K, ch, 38),
        m = near(K, ch, 62);
      T.pluck(b0 + w(b0), r, 1.9, 0.82, { bright: 0.34, send: 0.14, damp: 0.9975 });
      T.pluck(b0 + 1 + w(b0 + 1), r + 7, 0.95, 0.46, { bright: 0.32, send: 0.14, damp: 0.997 });
      T.pluck(b0 + 2 + w(b0 + 2), r + 12, 1.9, 0.6, { bright: 0.34, send: 0.14, damp: 0.9975 });
      T.pluck(b0 + 3 + w(b0 + 3), r + 7, 0.95, 0.44, { bright: 0.32, send: 0.14, damp: 0.997 });
      [
        [0.5, 1],
        [1.5, 2],
        [2.5, 1],
        [3, 2],
        [3.5, 0],
      ].forEach(([q, k]) =>
        T.pluck(b0 + q + w(b0 + q), m[k] + (k === 2 && bar % 2 ? 0 : 0), 1.2, 0.5, {
          pan: 0.16,
          bright: 0.44,
          send: 0.26,
          damp: 0.9965,
        }),
      );
      if (sec === 'B' || sec === 'C') T.pad(b0, near(K, ch, 57), 4, 0.42, 620);
    }
    if (intro) return;
    const RH = rh('r1 1 1.5 .5 2 r2', '1.5 .5 1 1 2.5 r1.5', 'r.5 .5 1 2 1 1 2', '2 1 1 3 r1');
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, PEN, CH, RH, K + 7, K + 22)) {
      if (sec === 'A' || br)
        T.pluck(n.b + w(n.b), n.n + 5 - 5, n.d + 0.8, n.v * 0.66, { pan: -0.14, bright: 0.52, send: 0.32, damp: 0.9972 });
      else if (sec === 'C') T.steel(n.b, n.n, n.d, n.v * 0.8, last ?? n.n - 2);
      else T.harp(n.b, n.n, n.d * 0.95, n.v * 0.8);
      last = n.n;
    }
  },
  /** Race day: boots, claps, a loud guitar and a banjo that has had too much coffee. */
  chase(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [i_, i_, bVII, i_, i_, i_, bVI, bVII],
      A2: [i_, i_, bVII, i_, i_, i_, bVI, bVII],
      B: [bVI, bVII, i_, i_, bVI, bVII, bIII, bVII],
      C: [iv, iv, i_, i_, bVI, bVI, v_, v_],
      br: [i_, i_, i_, i_, bVI, bVI, bVII, bVII],
    }[sec];
    const RIFF = [
      [0, 0.7, 0],
      [0.75, 0.2, 1],
      [1.5, 0.45, 0],
      [2, 0.2, 1],
      [2.5, 0.45, 0],
      [3, 0.2, 1],
      [3.5, 0.45, 0],
    ];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        full = !(br && bar < 4) && !(intro && bar < 4);
      for (let q = 0; q < 4; q++) {
        T.stomp(b0 + q, q % 2 ? 0.7 : 1);
        if (q % 2) T.clap(b0 + q, full ? 0.85 : 1);
        if (full) {
          T.kick(b0 + q, 0.8, 0.22, 150);
          T.hat(b0 + q + 0.5, 0.75, 1);
          if (q % 2) T.snare(b0 + q, 0.85, 0.18, 195, 0.18);
        }
      }
      if (full && bar % 4 === 3)
        [170, 170, 132, 132, 100, 100].forEach((f, k) => T.tom(b0 + 2.5 + k * 0.25, f, 0.75, 0.5 - k * 0.2));
      if (br && bar > 5) for (let k = 0; k < 16; k++) T.snare(b0 + k * 0.25, 0.2 + ((bar - 6) * 16 + k) * 0.022, 0.12, 210, 0.12);
      const m = near(K, ch, 64),
        d = K + 12;
      if (sec !== 'B' || bar % 2)
        for (let q = 0; q < 16; q++) {
          const k = [0, 1, 2, 3, 0, 1, 2, 3, 1, 2, 3, 0, 2, 1, 3, 1][q];
          T.banjo(b0 + q * 0.25, k === 3 ? d : m[k], q % 4 === 0 ? 0.86 : 0.55, -0.38);
        }
      const r = root(K, ch, 28);
      if (full || bar > 5)
        for (let q = 0; q < 8; q++) T.bass(b0 + q * 0.5, q % 4 === 3 ? r + 12 : r, 0.42, q % 2 ? 0.75 : 0.92, 1500);
      if (full) for (const [q, l, mute] of RIFF) T.power(b0 + q, r + 12, l, 0.9, mute);
    }
    if (intro) return;
    const RH = rh(
      '.5 .5 .5 .5 .5 .5 1 .5 .5 1 2',
      '.75 .75 .5 1 1 .75 .75 .5 2',
      '1 .5 .5 1 1 .5 .5 .5 .5 2',
      '.5 .25 .25 .5 .5 1 1 .5 .25 .25 .5 .5 2',
    );
    for (const n of melody(`${seed}${sec[0]}`, K, DARK, CH, RH, K + 12, K + 28)) {
      if (br && n.b < 8) continue;
      if (sec === 'A') {
        T.banjo(n.b, n.n, n.v * 1.4, 0.1, Math.max(0.5, n.d));
        T.pluck(n.b, n.n - 12, n.d + 0.1, n.v * 0.7, { pan: 0.24, bright: 0.72, dr: 2.2, send: 0.2 });
      } else {
        T.fiddle(n.b, n.n, n.d * 0.92, n.v * 1.25, 0.16, 0.2);
        if (sec !== 'A2') T.fiddle(n.b, n.n - 12, n.d * 0.92, n.v * 0.6, -0.34, 0.2);
      }
    }
  },
  /** The lodge: a guitar by the fireplace, brushes, and somebody whistling. */
  lodge(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    T.sw = 0.14;
    const CH = {
      A: [I, IV, I, V, VI, IV, V, I],
      A2: [I, IV, I, V, VI, IV, V, I],
      B: [IV, I, II, V, IV, I, V, V],
      C: [VI, III, IV, I, VI, III, II, V],
      br: [IV, IV, I, I, II, II, V, V],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        r = root(K, ch, 31),
        m = near(K, ch, 62);
      T.upright(b0, r, 1.4, 0.56);
      T.upright(b0 + 2, r + 7 > 43 ? r - 5 : r + 7, 1.3, 0.5);
      if (bar % 2) T.upright(b0 + 3.5, root(K, CH[(bar + 1) % 8], 31) + 2, 0.4, 0.36);
      if (!intro || bar > 1) {
        T.brush(b0, 0.5, 1, -0.1);
        T.brush(b0 + 1, 0.62);
        T.brush(b0 + 2, 0.5, 1, 0.1);
        T.brush(b0 + 3, 0.66);
        T.brush(b0 + 3.5, 0.26);
        T.stomp(b0, 0.26);
        T.stomp(b0 + 2, 0.2);
      }
      [
        [0.5, 1],
        [1, 2],
        [1.5, 0],
        [2.5, 1],
        [3, 2],
        [3.5, 1],
      ].forEach(([q, k]) =>
        T.pluck(b0 + q, m[k], 0.9, q % 1 ? 0.54 : 0.64, { pan: -0.24, bright: 0.46, send: 0.22, damp: 0.9958 }),
      );
      if (sec === 'C' || br) T.pad(b0, near(K, ch, 58), 4, 0.36, 700);
    }
    if (intro) return;
    const RH = rh('r.5 .5 1 .5 .5 1 1.5 .5 2', '1 .5 .5 1 1 2 r2', 'r1 .5 .5 1 1 .5 .5 3', '1.5 .5 1.5 .5 2.5 r1.5');
    let last = null;
    for (const n of melody(`${seed}${sec[0]}`, K, PEN, CH, RH, K + 12, K + 26)) {
      if (sec === 'B') T.fiddle(n.b, n.n, n.d * 0.95, n.v * 0.62, 0.22, 0.34);
      else if (sec === 'C' || br) T.pluck(n.b, n.n, n.d + 0.4, n.v * 0.62, { pan: 0.2, bright: 0.66, send: 0.3, damp: 0.994 });
      else T.lips(n.b, n.n + 12, n.d * 0.94, n.v, last === null ? n.n + 12 : last + 12);
      last = n.n;
    }
  },
};
const LEVEL = { grass: 0.98, night: 0.92, twang: 0.95, ember: 1.9, chase: 0.72, lodge: 1.35 },
  WET = { grass: 0.34, night: 0.72, twang: 0.62, ember: 0.52, chase: 0.36, lodge: 0.5 };
/** Renders eight bars. index counts blocks since the station was switched on. */
export function renderBlock({ style, bpm, key }, index, seed = 1, sr = 32000) {
  const T = new Band(bpm, 8, sr);
  const song = Math.floor(index / (FORM.length + 1)),
    i = index % (FORM.length + 1);
  const K = key + [0, 2, -3, 5, -1][song % 5];
  const o = { key: K, seed: `${style}${seed}${song}`, intro: i === 0 };
  STYLES[style](T, i === 0 ? 'A' : FORM[i - 1], o);
  return T.done(LEVEL[style], WET[style], style === 'night' ? 0.84 : 0.76);
}
