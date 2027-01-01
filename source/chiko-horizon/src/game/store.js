// The save file: one plain object, kept in localStorage, exportable as text.
import { hashString, clamp } from '../core/math.js';
import { DEFAULT_LIVERY, factoryLivery } from './liveries.js';
import { SERIES, SLUG } from '../brand.js';

export const VERSION = 1;
/** Every entry of the series has its own save; settings are shared. */
const PREFIX = SLUG + '.',
  SETTINGS = PREFIX + 'settings';
export const DEFAULT_SETTINGS = {
  gfx: { preset: 'auto', custom: {}, autoScale: true, fps: false, dpr: 1 },
  audio: { master: 0.8, engine: 0.8, fx: 0.8, music: 0.55, voice: false, station: 'publichouse' },
  drive: {
    difficulty: 'normal',
    steer: 1,
    tcs: 1,
    abs: 1,
    esc: 0.6,
    drift: 0.6,
    auto: true,
    damage: 'light',
    line: 'brake',
    gates: false,
    snowTires: true,
    sens: 1,
    dead: 0.1,
    rumble: true,
  },
  view: { units: 'kmh', camera: 'chase', minimap: 'turn', hud: 1 },
  access: { colorblind: 'none', subtitles: true, motion: false, text: 1, contrast: false },
  net: { peerjs: '', open: false, listed: true, bump: true, tags: true, fill: true, bumpRace: true, no: 0, last: '' },
  keys: null,
};
const merge = (a, b) => {
  const o = Array.isArray(a) ? [...a] : { ...a };
  for (const k in b)
    o[k] =
      b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k];
  return o;
};
/** Settings as they were saved, over the defaults. What has the wrong shape is left out, so a strange file cannot break the game. */
const fit = (a, b) => {
  const o = { ...a };
  for (const k in b) {
    const d = a[k],
      v = b[k],
      plain = !!v && typeof v === 'object' && !Array.isArray(v);
    if (d === undefined) {
      if (!plain) o[k] = v; // from another version
    } else if (d === null || (typeof d === 'object' && !Object.keys(d).length)) {
      if (plain || v === d) o[k] = v;
    } else if (typeof d === 'object') {
      if (plain) o[k] = fit(d, v);
    } else if (typeof v === typeof d) o[k] = v;
  }
  return o;
};

export function newProfile(entry, now = Date.now()) {
  return {
    v: VERSION,
    entry: entry.id,
    created: now,
    saved: now,
    name: 'Driver',
    credits: entry.start.credits,
    xp: 0,
    cars: [],
    car: null,
    parts: {},
    cosmetics: [],
    horn: 'normal',
    suit: '#d3341f',
    smoke: 'normal',
    results: {},
    found: { landmarks: [], boards: [], stands: [], cars: [] },
    /** The loyalty card: legends beaten, rumors heard, and which season was chosen after the last race. */
    story: { beaten: [], met: [], rumors: [], done: false, season: '' },
    stats: {
      dist: 0,
      drift: 0,
      air: 0,
      top: 0,
      races: 0,
      wins: 0,
      podiums: 0,
      spins: 0,
      smashed: 0,
      near: 0,
      border: 0,
      played: 0,
      bought: 0,
      sold: 0,
    },
    wheel: { last: '', count: 0 },
    claims: {},
    streak: { week: '', n: 0, paid: false },
    market: null,
    hints: {},
    hour: entry.start.hour,
    weather: 'clear',
    pos: null,
  };
}
/** Number of the tips a player has seen. Raise it when returning players should hear some news (`news` in the entry). */
export const TIPS = 1;
export const newCar = (car, got = 'dealer', paid = car.price, i = 0) => ({
  uid: car.id + '-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
  id: car.id,
  upgrades: {},
  tune: {},
  livery: factoryLivery(car, i),
  odo: 0,
  got,
  paid,
});

/** Repairs or rejects data from outside. Never trusts numbers, ids or shapes. */
export function cleanProfile(raw, entry) {
  if (!raw || typeof raw !== 'object' || raw.v == null) throw new Error(`This is not a ${SERIES} save file.`);
  if (raw.v > VERSION) throw new Error('This save comes from a newer version of the game.');
  if (raw.entry !== entry.id) throw new Error('This save belongs to another game of the series.');
  const p = merge(newProfile(entry), raw);
  const num = (v, d, lo = 0, hi = 1e12) => (Number.isFinite(+v) ? clamp(+v, lo, hi) : d);
  p.credits = Math.floor(num(p.credits, entry.start.credits));
  p.xp = Math.floor(num(p.xp, 0));
  const ids = new Set(entry.cars.map((c) => c.id));
  const seen = new Set();
  const car = (c) => {
    if (!c || !ids.has(c.id)) return null;
    const up = {};
    for (const k of ['engine', 'tires', 'suspension', 'aero', 'brakes', 'weight'])
      up[k] = Math.floor(num(c.upgrades?.[k], 0, 0, 3));
    let uid = String(c.uid || c.id).slice(0, 60);
    while (seen.has(uid)) uid += 'x';
    seen.add(uid);
    const L = c.livery || {};
    const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
    return {
      uid,
      id: c.id,
      upgrades: up,
      tune: c.tune && typeof c.tune === 'object' ? { ...c.tune } : {},
      livery: {
        ...DEFAULT_LIVERY,
        ...L,
        paint: hex(L.paint, DEFAULT_LIVERY.paint),
        c1: hex(L.c1, '#f1e6cc'),
        c2: hex(L.c2, '#2b1a10'),
        rim: L.rim ? hex(L.rim, null) : null,
        decals: Array.isArray(L.decals) ? L.decals.slice(0, 24) : [],
      },
      odo: num(c.odo, 0),
      got: String(c.got || ''),
      paid: num(c.paid, 0),
    };
  };
  p.cars = (Array.isArray(raw.cars) ? raw.cars : []).map(car).filter(Boolean);
  if (p.market) {
    if (!Array.isArray(p.market.listings)) p.market = null;
    else {
      p.market.listings = p.market.listings.filter(
        (l) => l && ids.has(l.id) && Number.isFinite(l.ends) && Number.isFinite(l.start),
      );
      for (const l of p.market.listings)
        if (l.me) {
          l.rec = car(l.rec);
        }
      p.market.listings = p.market.listings.filter((l) => !l.me || l.rec);
      if (!Array.isArray(p.market.sales)) p.market.sales = [];
    }
  }
  if (!p.cars.some((c) => c.uid === p.car)) p.car = p.cars[0]?.uid || null;
  for (const k of ['landmarks', 'boards', 'stands', 'cars'])
    p.found[k] = Array.isArray(p.found[k]) ? [...new Set(p.found[k].map(String))] : [];
  if (!Array.isArray(p.cosmetics)) p.cosmetics = [];
  for (const k of ['beaten', 'met', 'rumors'])
    p.story[k] = Array.isArray(p.story?.[k]) ? [...new Set(p.story[k].map(String))] : [];
  p.story.done = !!p.story.done;
  p.story.season = String(p.story.season || '');
  return p;
}

export class Store {
  constructor(entry, storage) {
    this.entry = entry;
    this.key = PREFIX + entry.id;
    this.backup = this.key + '.backup';
    this.st = storage;
    this.p = null;
    this.settings = merge(DEFAULT_SETTINGS, {});
    this.ok = true;
    this.dirty = false;
    try {
      const k = PREFIX + 'test';
      this.st.setItem(k, '1');
      this.st.removeItem(k);
    } catch (e) {
      this.ok = false;
    }
  }
  _read(k) {
    try {
      return this.st.getItem(k);
    } catch (e) {
      return null;
    }
  }
  /** Loads the save. Falls back to the backup copy when the main one is damaged. */
  load() {
    let shared = null;
    try {
      shared = JSON.parse(this._read(SETTINGS) || 'null');
    } catch (e) {
      /* the copy inside the save is used instead */
    }
    if (shared) this.settings = fit(DEFAULT_SETTINGS, shared);
    for (const k of [this.key, this.backup]) {
      const t = this._read(k);
      if (!t) continue;
      try {
        const o = JSON.parse(t);
        if (o.settings && !shared) this.settings = fit(DEFAULT_SETTINGS, o.settings);
        if (o.profile) {
          this.p = cleanProfile(o.profile, this.entry);
          return true;
        }
        if (k === this.key && !o.profile) return false;
      } catch (e) {
        this.damaged = true;
        try {
          this.st.setItem(this.key + '.damaged', t); // kept, in case somebody can still read it
        } catch (e2) {
          /* storage is full or blocked */
        }
      }
    }
    return false;
  }
  create() {
    this.p = newProfile(this.entry);
    return this.p;
  }
  save() {
    this.dirty = false;
    if (this.p) this.p.saved = Date.now();
    const t = JSON.stringify({ profile: this.p, settings: this.settings });
    try {
      const old = this.st.getItem(this.key);
      if (old && this.p && Date.now() - (this.bk || 0) > 12e4) {
        this.st.setItem(this.backup, old);
        this.bk = Date.now();
      }
      this.st.setItem(this.key, t);
      this.st.setItem(SETTINGS, JSON.stringify(this.settings));
      this.ok = true;
      return true;
    } catch (e) {
      this.ok = false;
      return false;
    }
  }
  wipe() {
    this.p = null;
    try {
      this.st.removeItem(this.key);
      this.st.removeItem(this.backup);
    } catch (e) {
      /* storage is blocked */
    }
  }
  /** Text of a save file. `sum` catches files that were cut off or edited by accident. */
  export() {
    const body = { game: SERIES, profile: this.p, settings: this.settings };
    return JSON.stringify({ ...body, sum: hashString(JSON.stringify(body)).toString(16) }, null, 1);
  }
  import(text) {
    let o;
    try {
      o = JSON.parse(text);
    } catch (e) {
      throw new Error('The file could not be read. It may be cut off.');
    }
    if (o.game !== SERIES) throw new Error(`This is not a ${SERIES} save file.`);
    const { sum, ...body } = o;
    if (sum && hashString(JSON.stringify(body)).toString(16) !== sum)
      throw new Error('The save file is damaged: its checksum does not match.');
    const p = cleanProfile(o.profile, this.entry);
    this.p = p;
    if (o.settings) {
      const { peerjs, open } = this.settings.net;
      this.settings = fit(DEFAULT_SETTINGS, o.settings);
      Object.assign(this.settings.net, { peerjs, open }); // a file does not decide which server we talk to, or who may join us
    }
    this.save();
    return p;
  }
}
