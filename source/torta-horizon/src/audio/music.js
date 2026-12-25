// A small band that lives in code. Every station is a style function that writes eight bars at a time;
// melodies come from seeded motifs, so a theme returns when its section returns. All music is original and generated.
import { rng } from '../core/math.js';
import { buf, svf, env, mix, tone, noise, osc, add, gain, drive, mtof, TAU } from './dsp.js';

const ad = (a, d) => (t) => (t < a ? t / a : Math.exp(-(t - a) * d)),
  gate = (a, len, r) => (t) => (t < a ? t / a : t < len ? 1 : Math.max(0, 1 - (t - len) / r));
const MIN = [0, 2, 3, 5, 7, 8, 10],
  HARM = [0, 2, 3, 5, 7, 8, 11],
  PHD = [0, 1, 4, 5, 7, 8, 10];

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
    this.R0 = rng(5);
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
  // --- drums
  kick(b, g = 1, d = 0.32, hi = 150) {
    this.play(
      this.get(`k${d}${hi}`, () =>
        drive(
          add(
            env(
              tone(d, this.sr, (t) => 46 + hi * Math.exp(-t * 34)),
              (t) => Math.exp(-t * (2.2 / d)) * Math.min(1, (d - t) * 60),
              this.sr,
            ),
            gain(env(noise(0.02, this.sr, 1), ad(0.0005, 260), this.sr), 0.25),
          ),
          1.5,
        ),
      ),
      b,
      g * 0.86,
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
        for (const t of [0, 0.011, 0.023])
          mix(
            o,
            env(svf(noise(0.2, this.sr, 3), 'bp', 1500, 1.2, this.sr), ad(0.001, t > 0.02 ? 22 : 120), this.sr),
            Math.round(t * this.sr),
            0.8,
          );
        return o;
      }),
      b,
      g * 0.7,
      -0.05,
      0.22,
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
  shaker(b, g = 1) {
    this.play(
      this.get('sh', () => env(svf(noise(0.09, this.sr, 5), 'bp', 6200, 1, this.sr), ad(0.018, 48), this.sr)),
      b,
      g * 0.42,
      -0.3,
    );
  }
  scraper(b, g = 1, long = 0) {
    this.play(
      this.get(`g${long}`, () => {
        const d = long ? 0.15 : 0.065;
        return env(
          svf(noise(d, this.sr, 6), 'bp', 4300, 1.7, this.sr),
          (t) =>
            Math.min(1, t * 300) *
            Math.exp(-t * (long ? 11 : 26)) *
            (0.35 + 0.65 * Math.pow(Math.abs(Math.sin(t * (long ? 520 : 640))), 0.7)),
          this.sr,
        );
      }),
      b,
      g * 0.62,
      0.34,
    );
  }
  conga(b, k, g = 1) {
    this.play(
      this.get('c' + k, () => {
        const f = { lo: 172, hi: 262, slap: 330 }[k];
        return add(
          env(
            tone(0.3, this.sr, (t) => f * (1 + 0.18 * Math.exp(-t * 60))),
            ad(0.001, k === 'slap' ? 34 : 13),
            this.sr,
          ),
          gain(
            env(svf(noise(0.05, this.sr, 7), 'bp', k === 'slap' ? 2600 : 1300, 1.2, this.sr), ad(0.0005, 90), this.sr),
            k === 'slap' ? 1.2 : 0.35,
          ),
        );
      }),
      b,
      g * 0.5,
      -0.32,
      0.1,
    );
  }
  bell(b, g = 1) {
    this.play(
      this.get('cb', () =>
        svf(
          env(add(osc(0.16, this.sr, 562, 'sq'), gain(osc(0.16, this.sr, 845, 'sq'), 0.8)), ad(0.001, 26), this.sr),
          'bp',
          900,
          1.6,
          this.sr,
        ),
      ),
      b,
      g * 0.26,
      0.4,
      0.05,
    );
  }
  timbal(b, f, g = 1) {
    this.play(
      this.get('t' + f, () =>
        add(
          env(
            tone(0.26, this.sr, (t) => f * (1 + 0.25 * Math.exp(-t * 40)), 'tri'),
            ad(0.001, 15),
            this.sr,
          ),
          gain(env(svf(noise(0.12, this.sr, 8), 'bp', 3200, 1, this.sr), ad(0.0005, 45), this.sr), 0.35),
        ),
      ),
      b,
      g * 0.5,
      0.28,
      0.16,
    );
  }
  // --- pitched
  bass(b, n, d, g = 1, k = 'round') {
    this.play(
      this.get(`b${n}${d.toFixed(2)}${k}`, () => {
        const s = d * this.spb,
          f = mtof(n);
        const x =
          k === 'round'
            ? add(
                gain(tone(s + 0.06, this.sr, f), 0.9),
                gain(tone(s + 0.06, this.sr, f, 'tri'), 0.5),
                gain(env(tone(0.05, this.sr, f * 4), ad(0.001, 60), this.sr), 0.4),
              )
            : svf(
                add(
                  osc(s + 0.06, this.sr, f),
                  gain(osc(s + 0.06, this.sr, f * 1.006), 0.7),
                  gain(tone(s + 0.06, this.sr, f), 0.7),
                ),
                'lp',
                (t) => 240 + (k === 'pluck' ? 1700 * Math.exp(-t * 13) : 720),
                1.4,
                this.sr,
              );
        return drive(env(x, gate(0.004, s * 0.92, 0.05), this.sr), 1.1);
      }),
      b,
      g * 0.55,
    );
  }
  reed(b, n, d, g = 1, pan = -0.12, send = 0.16) {
    this.play(
      this.get(`r${n}${d.toFixed(2)}`, () => {
        const s = d * this.spb,
          f = mtof(n);
        const x = add(
          osc(s + 0.08, this.sr, f * 0.9965, 'sq', 0.32),
          gain(osc(s + 0.08, this.sr, f * 1.0045, 'sq', 0.3), 0.9),
          gain(osc(s + 0.08, this.sr, f * 2.002, 'sq', 0.4), 0.28),
        );
        return env(
          svf(x, 'lp', Math.min(5200, 1500 + f * 2.4), 0.8, this.sr),
          (t) => gate(0.018, s, 0.07)(t) * (1 + 0.06 * Math.sin(t * 36)),
          this.sr,
        );
      }),
      b,
      g * 0.17,
      pan,
      send,
    );
  }
  marimba(b, n, g = 1, pan = 0.25) {
    this.play(
      this.get('m' + n, () => {
        const f = mtof(n);
        return add(
          env(tone(0.7, this.sr, f), ad(0.002, 7 + f / 220), this.sr),
          gain(env(tone(0.2, this.sr, f * 3.93), ad(0.001, 34), this.sr), 0.35),
          gain(env(noise(0.012, this.sr, 9), ad(0.0005, 300), this.sr), 0.12),
        );
      }),
      b,
      g * 0.4,
      pan,
      0.2,
    );
  }
  /** Plucked string (Karplus-Strong). */
  pluck(b, n, d, g = 1, { pan = 0, send = 0.2, bright = 0.5, dr = 0, damp = 0.996 } = {}) {
    this.play(
      this.get(`p${n}${d.toFixed(2)}${bright}${dr}${damp}`, () => {
        const s = d * this.spb + 0.12,
          f = mtof(n),
          N = this.sr / f,
          m = Math.floor(N - 0.5),
          fr = N - 0.5 - m;
        const line = noise(m / this.sr + 0.001, this.sr, 100 + n);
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
            w = line[(i0 + 1) % m];
          const lp = (v + w) * 0.5 * damp;
          const y = fr * lp + last - fr * ap;
          last = lp;
          ap = y;
          o[i] = v;
          line[i0] = y;
          i0 = (i0 + 1) % m;
        }
        const e = env(o, gate(0.001, s - 0.12, 0.12), this.sr);
        return dr ? drive(gain(e, dr), 1) : e;
      }),
      b,
      g * 0.6,
      pan,
      send,
    );
  }
  rhodes(b, n, d, g = 1, pan = 0) {
    this.play(
      this.get(`e${n}${d.toFixed(2)}`, () => {
        const s = d * this.spb + 0.3,
          f = mtof(n),
          o = buf(s, this.sr);
        for (let i = 0; i < o.length; i++) {
          const t = i / this.sr;
          o[i] =
            Math.sin(
              TAU * f * t +
                Math.sin(TAU * f * t) * 1.5 * Math.exp(-t * 3) +
                Math.sin(TAU * f * 14 * t) * 0.16 * Math.exp(-t * 22),
            ) *
            Math.exp(-t * 1.25) *
            Math.min(1, t * 260) *
            Math.min(1, (s - t) * 6) *
            (1 + 0.1 * Math.sin(t * 28));
        }
        return o;
      }),
      b,
      g * 0.2,
      pan,
      0.18,
    );
  }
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
  synth(b, n, d, g = 1, { pan = 0, cut = 1800, q = 1.8, send = 0.22, shape = 'sq', dec = 9 } = {}) {
    this.play(
      this.get(`y${n}${d.toFixed(2)}${cut}${shape}${dec}`, () => {
        const s = d * this.spb,
          f = mtof(n);
        const vib = (t) => f * (1 + 0.004 * Math.sin(t * 34) * Math.min(1, t * 3));
        return env(
          svf(
            add(
              osc(s + 0.1, this.sr, vib, shape, 0.42),
              gain(
                osc(s + 0.1, this.sr, (t) => vib(t) * 1.007, 'saw'),
                0.6,
              ),
            ),
            'lp',
            (t) => cut * (0.35 + Math.exp(-t * dec)),
            q,
            this.sr,
          ),
          gate(0.004, s, 0.09),
          this.sr,
        );
      }),
      b,
      g * 0.16,
      pan,
      send,
    );
  }
  brass(b, n, d, g = 1, pan = 0.1) {
    this.play(
      this.get(`z${n}${d.toFixed(2)}`, () => {
        const s = d * this.spb,
          f = mtof(n);
        const fq = (t) => f * (1 - 0.035 * Math.exp(-t * 55) + 0.006 * Math.sin(t * 35) * Math.min(1, Math.max(0, t - 0.16) * 6));
        return env(
          svf(
            add(
              osc(s + 0.08, this.sr, fq),
              gain(
                osc(s + 0.08, this.sr, (t) => fq(t) * 1.004),
                0.7,
              ),
            ),
            'lp',
            (t) => 700 + (1500 + f * 2.6) * Math.min(1, t * 24) * (0.55 + 0.45 * Math.exp(-t * 5)),
            1.1,
            this.sr,
          ),
          gate(0.014, s, 0.06),
          this.sr,
        );
      }),
      b,
      g * 0.2,
      pan,
      0.24,
    );
  }
  crackle(g = 1) {
    const R = rng(12),
      n = this.dur * 9;
    for (let i = 0; i < n; i++) {
      const at = Math.floor(R() * this.dur * this.sr),
        v = (R() - 0.5) * g * (R() < 0.06 ? 0.5 : 0.13);
      for (let j = 0; j < 14; j++) {
        const q = v * Math.exp(-j / 3) * (j % 2 ? -1 : 1);
        this.L[at + j] += q;
        this.R[at + j] += q * 0.7;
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
      F = [0, 0, 0, 0];
    const pre = Math.round(0.018 * sr);
    for (let i = 0; i < S.length; i++) {
      const x = i >= pre ? S[i - pre] : 0;
      const v = [0, 1, 2, 3].map((k) => {
        F[k] += (B[k][I[k]] - F[k]) * 0.42;
        return F[k];
      });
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
const i_ = [0, 3, 7],
  iv = [5, 8, 12],
  V = [7, 11, 14, 17],
  VI = [8, 12, 15],
  VII = [10, 14, 17],
  III = [3, 7, 10];
const FORM = ['A', 'A2', 'B', 'A', 'br', 'C', 'B', 'A2'];

const STYLES = {
  cumbia(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [i_, i_, V, V, i_, i_, V, i_],
      A2: [i_, i_, V, V, i_, i_, V, i_],
      B: [iv, iv, i_, i_, V, V, i_, i_],
      C: [VI, VII, i_, i_, VI, VII, V, V],
      br: [i_, i_, iv, iv, V, V, i_, V],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar],
        nx = CH[(bar + 1) % 8],
        fill = bar === 7;
      const full = !(br && bar < 4) && !(intro && bar < 2);
      for (let q = 0; q < 4; q++) {
        const b = b0 + q;
        if (full) T.kick(b, q % 2 ? 0.62 : 0.95, 0.26, 120);
        T.scraper(b, 0.95, 1);
        T.scraper(b + 0.5, 0.55);
        T.scraper(b + 0.75, 0.72);
        if (full && (sec === 'B' || sec === 'C')) T.bell(b, q % 2 ? 0.6 : 0.95);
        if (!br) T.reedStab(b + 0.5, near(K, ch, 64), 0.28, 0.75);
      }
      if (full) {
        T.clap(b0 + 1, 0.5);
        T.clap(b0 + 3, 0.55);
      }
      for (const [q, k, g] of [
        [0, 'hi', 0.4],
        [0.5, 'hi', 0.3],
        [1, 'slap', 0.8],
        [1.5, 'hi', 0.35],
        [2, 'hi', 0.42],
        [2.5, 'hi', 0.3],
        [3, 'lo', 0.85],
        [3.5, 'lo', 0.75],
      ])
        T.conga(b0 + q, k, g * (fill && q >= 2 ? 0.3 : 0.8));
      if (fill)
        for (const [q, f] of [
          [2, 320],
          [2.5, 320],
          [2.75, 320],
          [3, 250],
          [3.25, 250],
          [3.5, 250],
          [3.75, 200],
        ])
          T.timbal(b0 + q, f, 0.8);
      const r = K - 24 + ch[0] - (ch[0] > 7 ? 12 : 0),
        f = r + 7,
        up = r + 12,
        ap = K - 24 + nx[0] - (nx[0] > 7 ? 12 : 0);
      if (full || bar % 2 === 0) {
        T.bass(b0, r, 0.85, 1);
        T.bass(b0 + 1, f, 0.42, 0.85);
        T.bass(b0 + 1.5, up, 0.42, 0.8);
        T.bass(b0 + 2, r, 0.85, 0.95);
        T.bass(b0 + 3, f, 0.42, 0.85);
        T.bass(b0 + 3.5, ap + (ap > r ? -1 : ap < r ? 1 : 7), 0.42, 0.8);
      }
      if (sec === 'A2' || br)
        for (let q = 0; q < 8; q++) {
          const m = near(K, ch, 76);
          T.marimba(b0 + q * 0.5, m[[0, 1, 2, 1, 0, 2, 1, 2][q] % m.length], q % 2 ? 0.45 : 0.62);
        }
      if (sec === 'C' || br) T.pad(b0, near(K, ch, 60), 4, 0.8, 1100);
    }
    if (intro) return;
    const RH = [
      [
        [0, 0.5],
        [0.5, 0.5],
        [1, 0.5],
        [1.5, 0.5],
        [2, 1],
        [3.5, 0.5],
        [4, 0.5],
        [4.5, 0.5],
        [5, 1],
        [6, 1.5],
      ],
      [
        [0.5, 0.5],
        [1, 0.5],
        [1.5, 1],
        [2.5, 0.5],
        [3, 0.5],
        [3.5, 0.5],
        [4, 1.5],
        [6, 0.5],
        [6.5, 0.5],
        [7, 0.75],
      ],
      [
        [0, 1],
        [1, 0.5],
        [1.5, 0.5],
        [2, 0.5],
        [2.5, 0.5],
        [3, 1],
        [4, 1],
        [5, 0.5],
        [5.5, 0.5],
        [6, 1.25],
      ],
    ];
    const m = melody(`${seed}${sec[0]}`, K, HARM, CH, RH, sec === 'B' ? K + 9 : K + 5, sec === 'B' ? K + 24 : K + 20);
    if (br) return;
    for (const n of m) {
      if (sec === 'B' || sec === 'C') {
        T.brass(n.b, n.n - 12 + (sec === 'C' ? 0 : 0), n.d * 0.92, n.v);
        if (n.d >= 1) T.brass(n.b, n.n - 12 + (n.n % 2 ? 3 : 4), n.d * 0.92, n.v * 0.5, -0.25);
      } else {
        T.reed(n.b, n.n, n.d * 0.9, n.v * 1.25, 0.08, 0.2);
        if (sec === 'A2') T.reed(n.b, n.n + 12, n.d * 0.9, n.v * 0.35, 0.3, 0.25);
      }
    }
  },
  synth(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [i_, i_, VI, VI, III, III, VII, VII],
      A2: [i_, i_, VI, VI, III, III, VII, VII],
      B: [iv, iv, VI, VI, i_, i_, VII, VII],
      C: [VI, VI, VII, VII, i_, i_, III, VII],
      br: [i_, i_, i_, i_, VI, VI, VII, VII],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar];
      const dr = !(br && bar < 6) && !(intro && bar < 4);
      if (dr)
        for (let q = 0; q < 4; q++) {
          T.kick(b0 + q, 0.95, 0.3, 170);
          T.hat(b0 + q + 0.5, 0.95, 1);
          T.hat(b0 + q, 0.5);
          T.hat(b0 + q + 0.25, 0.32);
          T.hat(b0 + q + 0.75, 0.36);
          if (q % 2) {
            T.snare(b0 + q, 0.95, 0.24, 175, 0.5);
            T.clap(b0 + q, 0.35);
          }
        }
      if (bar === 7 && dr) for (let k = 0; k < 4; k++) T.snare(b0 + 3 + k * 0.25, 0.4 + k * 0.15, 0.2, 200 - k * 14, 0.3);
      const r = K - 12 + ch[0] - (ch[0] > 4 ? 12 : 0);
      for (let q = 0; q < 8; q++)
        if (!(br && bar < 2)) T.bass(b0 + q * 0.5, q % 4 === 3 ? r + 12 : r, 0.44, q % 2 ? 0.75 : 0.9, 'pluck');
      if (bar % 2 === 0) T.pad(b0, near(K, ch, 64), 8, 1.15, br ? 1500 : 950);
      const m = [...near(K, ch, 72), ...near(K, ch, 84)];
      if (sec !== 'C')
        for (let q = 0; q < 16; q++)
          T.synth(
            b0 + q * 0.25,
            m[[0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 2, 3, 1, 2, 0, 1][q] % m.length],
            0.2,
            q % 4 === 0 ? 0.5 : 0.34,
            { pan: q % 2 ? 0.45 : -0.45, cut: br ? 900 + bar * 260 : 1500, dec: 16, send: 0.3 },
          );
    }
    if (intro || br) return;
    const RH = [
      [
        [0, 1.5],
        [1.5, 0.5],
        [2, 1],
        [3, 1],
        [4, 2.5],
        [6.5, 0.5],
        [7, 1],
      ],
      [
        [0, 0.75],
        [0.75, 0.75],
        [1.5, 1.5],
        [3, 1],
        [4, 0.75],
        [4.75, 0.75],
        [5.5, 2],
      ],
      [
        [0, 3],
        [3, 0.5],
        [3.5, 0.5],
        [4, 3],
      ],
    ];
    if (sec !== 'A')
      for (const n of melody(`${seed}${sec[0]}`, K, MIN, CH, RH, K + 12, K + 29)) {
        T.synth(n.b, n.n, n.d * 0.95, n.v * 0.95, { cut: 3000, dec: 2.4, shape: 'saw', send: 0.42, q: 1.2 });
        T.synth(n.b + 0.75, n.n, n.d * 0.6, n.v * 0.28, { cut: 1700, dec: 4, shape: 'saw', pan: 0.6, send: 0.5 });
      }
  },
  surf(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br',
      I = [0, 4, 7],
      b2 = [1, 5, 8],
      b3 = [3, 7, 10],
      am = [5, 8, 12];
    const CH = {
      A: [I, I, b2, b2, b3, b2, I, I],
      A2: [I, I, b2, b2, b3, b2, I, I],
      B: [am, am, I, I, b3, b2, I, I],
      C: [am, b3, b2, I, am, b3, b2, I],
      br: [I, I, I, I, b2, b2, I, I],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar];
      if (!(intro && bar < 2)) {
        for (const q of [0, 2, 2.5]) if (!(br && q)) T.kick(b0 + q, 0.85, 0.2, 110);
        if (!br || bar > 3) {
          T.snare(b0 + 1, 0.8, 0.16, 210, 0.2);
          T.snare(b0 + 1.5, 0.45, 0.13, 210, 0.15);
          T.snare(b0 + 3, 0.85, 0.16, 210, 0.2);
        }
        for (let q = 0; q < 8; q++) T.hat(b0 + q * 0.5, q % 2 ? 0.35 : 0.6, 0, 0.3);
        if (bar % 4 === 3) for (let k = 0; k < 6; k++) T.timbal(b0 + 2.5 + k * 0.25, [300, 300, 240, 240, 180, 180][k], 0.75);
      }
      const r = K - 12 + ch[0];
      for (let q = 0; q < 8; q++) T.bass(b0 + q * 0.5, r + [0, 0, 7, 7, 12, 12, 7, 7][q], 0.42, q % 2 ? 0.7 : 0.88);
      const n = near(K, ch, 59);
      for (const [q, g] of [
        [1, 0.55],
        [1.5, 0.4],
        [3, 0.6],
        [3.5, 0.4],
      ])
        n.forEach((x, k) => T.pluck(b0 + q + k * 0.012, x, 0.4, g * 0.6, { pan: -0.42, bright: 0.72, send: 0.35, damp: 0.985 }));
    }
    const lead = (n, b, d, g) => {
      const q = 0.25;
      if (d >= 0.75)
        for (let t = 0; t < d - 0.02; t += q)
          T.pluck(b + t, n, q * 1.15, g * (t ? 0.72 : 1), { pan: 0.16, bright: 0.8, dr: 2.1, send: 0.7, damp: 0.994 });
      else T.pluck(b, n, d, g, { pan: 0.16, bright: 0.8, dr: 2.1, send: 0.7, damp: 0.994 });
    };
    if (intro) {
      for (let k = 0; k < 16; k++)
        lead(K + 24 - [0, 2, 4, 5, 7, 8, 11, 12, 14, 16, 17, 19, 20, 23, 24, 24][k], 16 + k * 0.5, 0.45, 0.8);
      return;
    }
    if (br) {
      for (let k = 0; k < 8; k++) lead(K + 12 + [0, 1, 4, 1, 5, 4, 1, 0][k], 16 + k * 2, 1.9, 0.8);
      return;
    }
    const RH = [
      [
        [0, 0.5],
        [0.5, 0.5],
        [1, 0.5],
        [1.5, 0.5],
        [2, 1],
        [3, 1],
        [4, 0.5],
        [4.5, 0.5],
        [5, 1],
        [6, 2],
      ],
      [
        [0, 1],
        [1, 0.5],
        [1.5, 0.5],
        [2, 1],
        [3, 0.5],
        [3.5, 0.5],
        [4, 1.5],
        [5.5, 0.5],
        [6, 2],
      ],
      [
        [0, 2],
        [2, 0.5],
        [2.5, 0.5],
        [3, 1],
        [4, 2],
        [6, 0.5],
        [6.5, 0.5],
        [7, 1],
      ],
    ];
    for (const n of melody(`${seed}${sec[0]}`, K, PHD, CH, RH, K + 10, K + 26)) lead(n.n, n.b, n.d, n.v);
  },
  lofi(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    T.sw = 0.17;
    const ii = [2, 5, 9, 12, 16],
      V7 = [7, 11, 14, 17, 21],
      I7 = [0, 4, 7, 11, 14],
      vi = [9, 12, 16, 19, 23],
      IV = [5, 9, 12, 16, 19],
      iii = [4, 7, 11, 14];
    const CH = {
      A: [ii, V7, I7, vi, ii, V7, I7, I7],
      A2: [ii, V7, I7, vi, ii, V7, I7, I7],
      B: [IV, iii, ii, I7, IV, iii, ii, V7],
      C: [vi, ii, V7, I7, vi, ii, V7, V7],
      br: [ii, V7, I7, vi, IV, iii, ii, V7],
    }[sec];
    T.crackle(0.5);
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar];
      const n = near(K, ch.slice(1), 62);
      n.forEach((x, k) => {
        T.rhodes(b0 + k * 0.02, x, 2.3, 0.85, (k - 1.5) * 0.14);
        T.rhodes(b0 + 2.5 + k * 0.015, x, 1.2, 0.55, (k - 1.5) * 0.14);
      });
      const r = K - 24 + (ch[0] > 7 ? ch[0] - 12 : ch[0]);
      T.bass(b0, r, 1.4, 0.95);
      T.bass(b0 + 2.5, r + (bar % 2 ? 7 : 12), 0.45, 0.7);
      T.bass(b0 + 3, r, 0.8, 0.8);
      if (!(intro && bar < 2) && !(br && bar < 4)) {
        T.kick(b0, 0.8, 0.28, 90);
        T.kick(b0 + 2.5, 0.62, 0.28, 90);
        if (bar % 2) T.kick(b0 + 1.5, 0.4, 0.24, 90);
        T.snare(b0 + 1, 0.55, 0.17, 165, 0.14);
        T.snare(b0 + 3, 0.58, 0.17, 165, 0.14);
        for (let q = 0; q < 8; q++) T.hat(b0 + q * 0.5, q % 2 ? 0.24 : 0.42);
        T.shaker(b0 + 3.5, 0.4);
      }
    }
    if (intro) return;
    const RH = [
      [
        [0.5, 0.5],
        [1, 1],
        [2.5, 0.5],
        [3, 1],
        [5, 0.5],
        [5.5, 1.5],
      ],
      [
        [0, 1.5],
        [1.5, 0.5],
        [2, 1.5],
        [4.5, 0.5],
        [5, 0.5],
        [5.5, 1.5],
      ],
      [
        [1, 0.5],
        [1.5, 0.5],
        [2, 2],
        [5, 1],
        [6, 1.5],
      ],
    ];
    for (const n of melody(`${seed}${sec[0]}`, K, [0, 2, 4, 7, 9], CH, RH, K + 7, K + 23))
      T.pluck(n.b, n.n, n.d + 0.7, n.v * 0.72, { pan: 0.22, bright: 0.34, send: 0.4 });
  },
  race(T, sec, o) {
    const { key: K, seed, intro } = o,
      br = sec === 'br';
    const CH = {
      A: [i_, i_, VI, VII, i_, i_, iv, V],
      A2: [i_, i_, VI, VII, i_, i_, iv, V],
      B: [iv, iv, i_, i_, VI, VII, V, V],
      C: [i_, VII, VI, V, i_, VII, VI, V],
      br: [i_, i_, i_, i_, V, V, V, V],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar];
      const dr = !(br && bar < 4);
      for (let q = 0; q < 4; q++) {
        if (dr) T.kick(b0 + q, 1, 0.24, 180);
        if (q % 2 && dr) {
          T.snare(b0 + q, 0.9, 0.18, 195, 0.18);
          T.clap(b0 + q, 0.5);
        }
        T.hat(b0 + q + 0.5, 0.8, 1);
        T.scraper(b0 + q, 0.6, 1);
        T.scraper(b0 + q + 0.5, 0.45);
        T.scraper(b0 + q + 0.75, 0.6);
      }
      if (br && bar > 5) for (let k = 0; k < 16; k++) T.snare(b0 + k * 0.25, 0.25 + ((bar - 6) * 16 + k) * 0.02, 0.12, 210, 0.12);
      if (bar % 4 === 3)
        for (const [q, f] of [
          [2.5, 330],
          [2.75, 330],
          [3, 260],
          [3.25, 260],
          [3.5, 200],
          [3.75, 200],
        ])
          T.timbal(b0 + q, f, 0.85);
      const r = K - 12 + ch[0] - (ch[0] > 4 ? 12 : 0);
      for (let q = 0; q < 16; q++)
        if (q % 4) T.bass(b0 + q * 0.25, q % 8 === 7 ? r + 12 : r, 0.21, q % 4 === 2 ? 0.95 : 0.72, 'pluck');
      const st = near(K, ch, 66);
      for (const q of [0, 0.75, 1.5, 2.5, 3.25])
        st.forEach((x, k) => T.synth(b0 + q, x, 0.22, 0.62, { pan: (k - 1) * 0.4, cut: 2300, dec: 13 }));
      if (sec === 'C') T.pad(b0, near(K, ch, 60), 4, 1, 1400);
    }
    if (intro) return;
    const RH = [
      [
        [0, 0.5],
        [0.75, 0.5],
        [1.5, 0.5],
        [2, 1],
        [3.5, 0.5],
        [4, 0.5],
        [4.75, 0.5],
        [5.5, 0.5],
        [6, 1.5],
      ],
      [
        [0, 0.25],
        [0.25, 0.25],
        [0.5, 0.5],
        [1, 1],
        [2.5, 0.5],
        [3, 1],
        [4, 0.25],
        [4.25, 0.25],
        [4.5, 0.5],
        [5, 1],
        [6.5, 1.25],
      ],
      [
        [0, 1.5],
        [1.5, 0.5],
        [2, 0.75],
        [2.75, 0.75],
        [3.5, 0.5],
        [4, 2],
        [6, 0.5],
        [6.5, 0.5],
        [7, 0.75],
      ],
    ];
    for (const n of melody(`${seed}${sec[0]}`, K, HARM, CH, RH, K + 7, K + 22)) {
      if (br && n.b < 16) continue;
      if (sec === 'A') T.reed(n.b, n.n + 12, n.d * 0.9, n.v * 1.2, 0.12, 0.2);
      else {
        T.brass(n.b, n.n, n.d * 0.9, n.v * 1.05);
        T.brass(n.b, n.n - 12, n.d * 0.9, n.v * 0.6, -0.3);
      }
    }
  },
  menu(T, sec, o) {
    const { key: K, seed, intro } = o;
    const CH = {
      A: [i_, iv, VII, III, VI, iv, V, i_],
      A2: [i_, iv, VII, III, VI, iv, V, i_],
      B: [VI, VII, i_, i_, iv, V, i_, i_],
      C: [iv, VII, III, VI, iv, V, i_, V],
      br: [i_, i_, iv, iv, VI, VI, V, V],
    }[sec];
    for (let bar = 0; bar < 8; bar++) {
      const b0 = bar * 4,
        ch = CH[bar];
      for (let q = 0; q < 8; q++) {
        T.shaker(b0 + q * 0.5, q % 2 ? 0.75 : 0.42);
      }
      if (!intro || bar > 3) {
        T.kick(b0, 0.55, 0.26, 80);
        T.kick(b0 + 2, 0.45, 0.26, 80);
        T.conga(b0 + 1, 'slap', 0.4);
        T.conga(b0 + 3, 'lo', 0.5);
        T.conga(b0 + 3.5, 'lo', 0.4);
      }
      const m = near(K, ch, 76),
        l = near(K, ch, 64);
      for (const [q, k] of [
        [0, 0],
        [0.75, 1],
        [1.5, 2],
        [2, 1],
        [2.75, 2],
        [3.5, 0],
      ]) {
        T.marimba(b0 + q, m[k % m.length], 0.6, 0.3);
        if (q % 1 === 0) T.marimba(b0 + q, l[0], 0.42, -0.2);
      }
      const r = K - 24 + ch[0] - (ch[0] > 7 ? 12 : 0);
      T.bass(b0, r, 1.3, 0.85);
      T.bass(b0 + 1.5, r + 7, 0.45, 0.7);
      T.bass(b0 + 2, r, 1, 0.8);
      T.bass(b0 + 3.5, r + 7, 0.42, 0.65);
      T.pad(b0, near(K, ch, 60), 4, 0.65, 800);
    }
    if (intro) return;
    const RH = [
      [
        [0.5, 0.5],
        [1, 1],
        [2.5, 0.5],
        [3, 1],
        [4, 1.5],
        [6, 1.5],
      ],
      [
        [0, 1.5],
        [1.5, 0.5],
        [2, 1.5],
        [4, 0.75],
        [4.75, 0.75],
        [5.5, 1.5],
      ],
    ];
    for (const n of melody(`${seed}${sec[0]}`, K, MIN, CH, RH, K + 6, K + 21)) {
      if (sec === 'B') T.reed(n.b, n.n, n.d, n.v * 0.85);
      else T.pluck(n.b, n.n, n.d + 0.4, n.v * 0.8, { pan: 0.12, bright: 0.42, send: 0.35 });
    }
  },
};
Band.prototype.reedStab = function (b, notes, d, g) {
  notes.slice(0, 3).forEach((n, k) => this.reed(b, n, d, g * 0.62, -0.3 + k * 0.12, 0.1));
};
const LEVEL = { cumbia: 0.92, synth: 0.95, surf: 0.9, lofi: 1.12, race: 0.92, menu: 1.05 },
  WET = { cumbia: 0.42, synth: 0.6, surf: 0.85, lofi: 0.5, race: 0.4, menu: 0.55 };
/** Renders eight bars. index counts blocks since the station was switched on. */
export function renderBlock({ style, bpm, key }, index, seed = 1, sr = 32000) {
  const T = new Band(bpm, 8, sr);
  const song = Math.floor(index / (FORM.length + 1)),
    i = index % (FORM.length + 1);
  const K = key + [0, 3, -2, 5, 2][song % 5];
  const o = { key: K, seed: `${style}${seed}${song}`, intro: i === 0 };
  STYLES[style](T, i === 0 ? 'A' : FORM[i - 1], o);
  return T.done(LEVEL[style], WET[style], style === 'surf' ? 0.84 : 0.76);
}
