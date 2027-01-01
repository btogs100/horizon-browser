// The game itself: owns the save file and decides what happens next. Screens ask it to do things; it asks the world.
import { World } from './world.js';
import { Store, TIPS, newCar } from './store.js';
import { Input, keyName, padName } from './input.js';
import { Market } from './market.js';
import { Skills } from './skills.js';
import { Race } from './race.js';
import { buildCourse, TYPES } from './courses.js';
import { Story } from './story.js';
import { Driver, racingLine, speedProfile } from './driver.js';
import { partCost, dealerOffer, payout, levelOf, fmt } from './economy.js';
import { dayCard, dayKey } from './calendar.js';
import { pickSegment, award, SPIN_COST } from './wheel.js';
import { AudioSys } from '../audio/audio.js';
import { UI } from '../ui/ui.js';
import { Photo } from '../ui/photo.js';
import { MapArt } from '../ui/map.js';
import { tint, setVision } from '../ui/vision.js';
import { Showroom } from '../render/showroom.js';
import { Markers } from '../render/markers.js';
import { PRESETS } from '../render/quality.js';
import { KIND } from '../render/fx.js';
import { DEFAULT_LIVERY } from './liveries.js';
import { U } from '../render/shared.js';
import { clamp, sat, lerp, damp } from '../core/math.js';
import { CAMERAS, cameraId, inside } from './camera.js';
import { Convoys } from './convoys.js';
import { PHRASES } from '../net/codec.js';

const DAMAGE = { off: 0, look: 0.8, light: 0.55, full: 1.2 },
  CB = { none: 0, protan: 1, deutan: 2, tritan: 3 };
/** Seconds of real time per hour in the game. */
const HOUR = 62;

export class Game {
  constructor(canvas, entry) {
    this.canvas = canvas;
    this.entry = entry;
    let st = null;
    try {
      st = window.localStorage;
    } catch (e) {
      /* blocked */
    }
    this.store = new Store(
      entry,
      st || {
        getItem: () => null,
        setItem() {
          throw new Error('blocked');
        },
        removeItem() {},
      },
    );
    this.store.load();
    this.settings = this.store.settings;
    this.input = new Input();
    this.input.dragOn(canvas);
    this.input.load(this.settings.keys);
    this.state = 'boot';
    this.courses = new Map();
    this.skills = new Skills();
    this.scene3d = 'world';
    this.tSave = 0;
    this.stats = [];
    this.fpsT = 0;
    this.wx = 260;
    this.hintT = 0;
    this.lightMode = 'auto';
    this.convoys = new Convoys(this, HOUR);
    this.story = new Story(this);
    this.ui = new UI(this);
  }
  get p() {
    return this.store.p;
  }
  rec() {
    return this.p.cars.find((c) => c.uid === this.p.car) || this.p.cars[0];
  }
  car(r = this.rec()) {
    return this.entry.cars.find((c) => c.id === r.id);
  }
  course(ev) {
    if (!this.courses.has(ev.id)) this.courses.set(ev.id, buildCourse(ev, this.w.engine.roads, this.w.engine.trails));
    return this.courses.get(ev.id);
  }
  /** A cautious guess at what this computer can handle. The player can always choose. */
  _auto() {
    const c = document.createElement('canvas'),
      g = c.getContext('webgl2');
    if (!g) return null;
    let r = '';
    try {
      const x = g.getExtension('WEBGL_debug_renderer_info');
      r = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    } catch (e) {
      /* hidden by the browser */
    }
    g.getExtension('WEBGL_lose_context')?.loseContext();
    const cores = navigator.hardwareConcurrency || 4,
      mem = navigator.deviceMemory || 8;
    this.gpu = r;
    if (/swiftshader|llvmpipe|software|basic render/i.test(r)) return 'low';
    if (
      /(HD|UHD) Graphics( |$|\))|Mali|Adreno|PowerVR|GMA|Celeron|Radeon(\(TM\))? (R[2-5]|Vega [3-6])/i.test(r) ||
      cores <= 2 ||
      mem <= 4
    )
      return 'low';
    if (/RTX|RX [5-9]\d{3}|GTX 1[06]|Apple M[1-9]|Arc/i.test(r) && cores >= 6) return 'high';
    return 'medium';
  }
  async boot() {
    this.autoPreset = this._auto();
    if (!this.autoPreset)
      return this.ui.fatal(
        'WebGL2 is not available',
        'This game draws in 3D with WebGL2. Turn on hardware acceleration in your browser settings, or try an up-to-date Firefox or Chrome.',
      );
    const S = this.settings;
    this._look();
    this.ui.loading(0.01, 'Lighting the oven');
    await Promise.all(
      ['400 20px "Alfa Slab One"', '500 20px "National Park"', '600 20px "National Park"', '800 20px "National Park"'].map((f) =>
        document.fonts.load(f).catch(() => {}),
      ),
    );
    this.loadedPreset = S.gfx.preset === 'auto' ? this.autoPreset : S.gfx.preset;
    this.w = await World.load(
      this.canvas,
      this.entry,
      { preset: this.loadedPreset, custom: S.gfx.custom, autoScale: S.gfx.autoScale },
      (p, m) => this.ui.loading(p, m),
    );
    // light is quicker than sound, also at a festival
    if (this.w.places.fair)
      this.w.places.fair.onBurst = (x, y, z, at) => {
        const c = this.w.engine.camera.position,
          d = Math.hypot(x - c.x, y - c.y, z - c.z);
        if (d > 1300) return;
        setTimeout(
          () => this.audio.play('boom', { at: { x, y, z }, gain: 5, rate: 0.84 + Math.random() * 0.34 }),
          (at + d / 340) * 1000,
        );
      };
    const w = this.w,
      E = w.engine;
    this.ui.loading(0.98, 'Unfolding the map');
    await new Promise((r) => setTimeout(r, 20));
    this.art = new MapArt(E);
    this.art.relief();
    this.markers = new Markers(E, { mustard: '#f0b03a', teal: '#4fae98', tomato: '#f0603c' });
    this.showroom = new Showroom(E, w.assets, this.entry);
    this.audio = new AudioSys(this.entry, S.audio);
    this.audio.onLine = (a, b) => this.ui.subtitle(a, b);
    this.ui.build(this.art);
    this.photoMode = new Photo(this);
    w.follow = (dt) => this._camera(dt);
    w.sim.on = {
      hit: (c, e) => this._crash(c, e),
      knock: (c, o) => this._knock(c, o),
      crush: (c, t) => {
        if (c === w.player) this.audio.play('leaves', { gain: 0.35 });
      },
      pop: (c) => this.audio.play('pop', { at: c.veh, gain: c === w.player ? 0.9 : 0.7, rate: 0.85 + Math.random() * 0.3 }),
    };
    w.traffic.on = {
      honk: (c) => this.audio.play(c.r.model === 'bus' || c.r.model === 'hauler' ? 'hornBus' : 'hornOld', { at: c.b, gain: 0.8 }),
      hit: () => {},
      alarm: (c) => this.audio.play('horn', { at: c.b, gain: 0.6 }),
    };
    if (w.places.train)
      w.places.train.on = {
        whistle: (x, z) => {
          const c = E.camera.position,
            d = Math.hypot(x - c.x, z - c.z);
          if (d < 1500) this.audio.play('whistle', { at: { x, y: c.y, z }, gain: d < 200 ? 1 : 0.8 });
        },
      };
    w.people.onScare = (q) => {
      if (Math.random() < 0.4) this.audio.play('step', { at: q, gain: 0.7 });
    };
    E.sky.onThunder = () =>
      setTimeout(() => this.audio.play('thunder', { gain: 0.7, pan: Math.random() - 0.5 }), 500 + Math.random() * 1800);
    this.skills.on = {
      bank: (n) => this._xp(Math.round(n / 11), n),
      lost: () => this.ui.hud.say('Chain lost', 1.2),
      near: () => this.audio.play('hover', { gain: 0.9 }),
    };
    E.onContext = (s) => {
      if (s === 'lost') this.ui.fatal('The graphics driver stopped', 'Your progress is saved. Reload the page to carry on.');
    };
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.save();
        if (this.state === 'free' && !this.ui.layers.length && !this.ui.dead) this.openHub('fair');
      }
      this.convoys.seen();
    });
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => this.audio.start(), { capture: true });
    this.applySettings('all');
    await this.toTitle(true);
    this.ui.loaded();
    this.last = performance.now();
    if (!this.manual) requestAnimationFrame((t) => this.loop(t));
  }
  _look() {
    const A = this.settings.access,
      r = document.documentElement;
    r.style.setProperty('--text', String(A.text));
    setVision(A.colorblind);
    document.body.classList.toggle('large', A.text >= 1.25);
    document.body.classList.toggle('contrast', !!A.contrast);
    document.body.classList.toggle('calm', !!A.motion);
  }
  resize() {
    this.w.engine.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, this.settings.gfx.dpr || 1));
  }
  // --- settings
  needsReload() {
    const S = this.settings.gfx;
    const a = PRESETS[S.preset === 'auto' ? this.autoPreset : S.preset],
      b = PRESETS[this.loadedPreset];
    return (
      !!this.w &&
      (a.ground !== b.ground ||
        a.impostor !== b.impostor ||
        a.terrainGrid !== b.terrainGrid ||
        a.grass > 0 !== b.grass > 0 ||
        a.particles !== b.particles ||
        a.water !== b.water)
    );
  }
  applySettings(part) {
    const S = this.settings,
      w = this.w,
      all = part === 'all';
    if (all || part === 'access') {
      this._look();
      if (w) {
        w.engine.post.cb = CB[S.access.colorblind];
        w.cam.reduced = S.access.motion;
      }
    }
    if (w && (all || part === 'gfx' || part === 'access')) {
      const E = w.engine,
        q = E.q,
        t = { ...PRESETS[S.gfx.preset === 'auto' ? this.autoPreset : S.gfx.preset], ...S.gfx.custom };
      const keep = ['ground', 'impostor', 'terrainGrid', 'grass', 'particles', 'water', 'terrainShadow'];
      for (const k in t) if (!keep.includes(k)) q[k] = t[k];
      if (S.access.motion) q.blur = false;
      E.autoScale = S.gfx.autoScale;
      if (!E.autoScale) E.dyn = 1;
      const L = E.sky.light.shadow;
      if (L.mapSize.x !== q.shadow) {
        L.mapSize.set(q.shadow, q.shadow);
        L.map?.dispose();
        L.map = null;
      }
      L.camera.far = q.shadowFar;
      E.plants.iu.uLodI.value.set(q.plantNear, q.plantFar, q.density);
      E.plants.m0.userData.u.uLod.value.x = q.plantNear * 0.45;
      E.plants.m1.userData.u.uLod.value.x = q.plantNear;
      for (const c of E.plants.chunks.values()) if (c.me) c.me.geometry.instanceCount = Math.max(1, Math.floor(c.n * q.density));
      E.plants.lx = 1e9;
      w.traffic.max = q.traffic;
      w.people.max = q.peds;
      this.resize();
    }
    if (all || part === 'audio') {
      this.audio?.volumes(S.audio);
      if (this.audio && this.state === 'free' && !this.ui.hub?.L) this.audio.tune(S.audio.station);
    }
    if (all || part === 'drive') {
      const I = this.input,
        D = S.drive;
      I.sens = D.sens;
      I.dead = D.dead;
      I.rumbleOn = D.rumble;
      if (w?.player) {
        Object.assign(w.player.veh.assists, this.assists());
        w.player.veh.damageScale = DAMAGE[D.damage];
        if (D.damage === 'off') w.player.veh.repair();
      }
      if (w && this.p) {
        this.story.sync(this.state !== 'free');
        if (this.state === 'free') this.pins();
      }
    }
    if (part === 'gates' && w && this.p) {
      this.story.sync(false);
      this._tk = null;
    }
    if (part === 'keys') S.keys = this.input.save();
    if (!all) {
      this.store.dirty = true;
      clearTimeout(this.ss);
      this.ss = setTimeout(() => this.save(), 400);
    }
  }
  assists() {
    const D = this.settings.drive;
    return { steer: D.steer, tcs: D.tcs, abs: D.abs, esc: D.esc, drift: D.drift, auto: D.auto };
  }
  // --- moving between screens
  show3d(mode) {
    this.scene3d = mode;
  }
  async toTitle(first) {
    this.save();
    this.convoys.leave();
    this.race?.end();
    this.race = null;
    const w = this.w,
      E = w.engine;
    if (w.player) {
      w.sim.remove(w.player);
      w.player = null;
    }
    this.state = 'title';
    this.scene3d = 'world';
    this.ui.hud?.show(false);
    this.markers.hidden = true;
    this.markers.setGates(null, null);
    this.markers.setRibbon(null);
    this.route = null;
    E.hour = 17.3;
    E.sky.setWeather('clear', true);
    this.story.sync();
    E.sky.envT = -99;
    const [tx, tz] = this.entry.places.title.at;
    const go = async () => {
      this._poster(true);
      await w.settle(tx, tz);
    };
    if (first) {
      this.ui.loading(0.985, 'Setting the table');
      await go();
    } else await this.ui.curtain('Back to the start', go);
    E.plants.lx = 1e9;
    this.audio.music(this.entry.music.menu, 'menu');
    this.audio.hush();
    this.ui.title();
  }
  /** The car in the title picture: the player's own, or the first one on offer. */
  _poster(on) {
    const w = this.w;
    if (this.poster) w.view.remove(this.poster);
    this.poster = null;
    if (!on) return;
    const T = this.entry.places.title,
      r = this.p?.cars.length
        ? this.rec()
        : newCar(
            this.entry.cars.find((c) => c.id === this.entry.start.choices[0]),
            'first',
            0,
            0,
          ),
      h = w.view.add({ ...this._skin(r, this.car(r)), driver: false }),
      a = (T.turn * Math.PI) / 180,
      W = h.M.meta.wheel;
    h.x = T.at[0];
    h.z = T.at[1];
    h.y = w.engine.ground.height(h.x, h.z);
    h.R = [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
    h.wheels.forEach((q, i) => {
      q.y = i < 2 && W.rF ? W.rF : W.r;
      q.steer = i < 2 ? -0.3 : 0;
    });
    h.head = 1;
    this.poster = h;
  }
  newGame() {
    this.store.create();
    this.market = null;
    this.ui.closeAll();
    this.state = 'pick';
    this.ui.starter();
  }
  imported() {
    this.market = null;
    if (this.state === 'title') {
      this.ui.title();
    } else {
      this.ui.closeAll();
      this.ui.hub.L = null;
      this.toTitle();
    }
  }
  begin(id, paint) {
    const c = newCar(
      this.entry.cars.find((q) => q.id === id),
      'first',
      0,
      paint,
    );
    this.p.cars.push(c);
    this.p.car = c.uid;
    this.fresh = true;
    return this.enter();
  }
  continue() {
    return this.enter();
  }
  async enter() {
    this.ui.closeAll();
    this.scene3d = 'world';
    this.market = new Market(this.entry, this.p);
    this.tickMarket();
    const p = this.p,
      s = this.entry.start,
      o = p.pos && Number.isFinite(p.pos.x) ? p.pos : { x: s.x, z: s.z, yaw: (s.yaw * Math.PI) / 180 };
    await this.ui.curtain(this.entry.place, async () => {
      const w = this.w;
      w.engine.hour = p.hour ?? s.hour;
      w.engine.sky.setWeather(this.entry.palette.weather[p.weather] ? p.weather : 'clear', true);
      this._poster(false);
      this.story.sync();
      await w.settle(o.x, o.z, o.y ?? null);
      this._spawn(o);
      this._sites();
    });
    this.free();
    if (this.fresh) {
      this.fresh = false;
      this.tip = 0;
      this.state = 'dialog';
      this.ui.hud.show(false);
      this.ui.intro(() => {
        this.free();
        this.audio.say('welcome', {}, true);
      });
    }
    this.store.dirty = true;
    this.save();
  }
  /** Creates or replaces the player's car in the world. */
  _spawn(o) {
    const w = this.w,
      r = this.rec(),
      car = this.car(r);
    if (w.player) w.sim.remove(w.player);
    const look = this._skin(r, car);
    w.player = w.sim.add(w.spec(r, !!this.winter), look, {
      x: o.x,
      z: o.z,
      y: o.y ?? null,
      yaw: o.yaw || 0,
      kind: 'player',
      assists: this.assists(),
      cg: car.phys.cgH,
    });
    w.player.sound = car;
    w.player.veh.damageScale = DAMAGE[this.settings.drive.damage];
    w.cam.cut();
    this.audio.engineFor(car);
    this.skills.reset();
    this.skills.stats = this.p.stats;
    return w.player;
  }
  _skin(r, car) {
    const L = { ...DEFAULT_LIVERY, ...r.livery };
    const wrap = L.pattern !== 'none' || L.decals?.length ? 0 : -1;
    if (wrap === 0) this.w.assets.own.paint(0, this.w.assets.dims(car.model), L);
    return { model: car.model, paint: L.paint, finish: L.finish, wrap, hero: true, rim: L.rim || '#ffffff', suit: this.p?.suit };
  }
  applyLook() {
    const P = this.w.player;
    if (!P) return;
    this.w.view.restyle(P.view, this._skin(this.rec(), this.car()));
  }
  me() {
    const v = this.w.player?.veh;
    return v ? { x: v.x, z: v.z, yaw: v.yaw, speed: v.speed } : { x: 0, z: 0, yaw: 0, speed: 0 };
  }
  free() {
    this.showroom.rest();
    this.state = 'free';
    this.scene3d = 'world';
    this.race = null;
    this.ui.hud.show(true);
    this.markers.hidden = false;
    this.pins();
    this.input.menu = null;
    this.input.flush();
    this.audio.tune(this.settings.audio.station);
    this.wx = 200 + Math.random() * 200;
    this.convoys.sky();
    if (!this.fresh) this.convoys.invitation(); // a new player gets to know the place first
    this._stuck();
  }
  /** On the far side of a barrier, for example after a convoy has ended there: offer a way back, once. */
  _stuck() {
    const v = this.w.player?.veh,
      far = !!v && this.story.cutOff(v.x, v.z);
    if (!far || this.stuck) {
      this.stuck = far;
      return;
    }
    this.stuck = true;
    const F = this.w.places.festival;
    this.state = 'dialog';
    this.ui.hud.show(false);
    this.ui.dialog({
      title: 'This road is still closed',
      body: this.entry.story.words.stuck,
      onBack: () => this.resume(),
      actions: [
        {
          label: `Back to the ${this.entry.festival}`,
          cls: 'red',
          icon: 'fair',
          run: async () => {
            await this.travel({ x: F.park[0], z: F.park[1], yaw: (F.park[2] * Math.PI) / 180, name: F.name });
            this.resume();
          },
        },
        { label: 'Stay here', run: () => this.resume() },
      ],
    });
  }
  openHub(tab) {
    if (this.state === 'race') return this.pauseRace();
    if (this.state !== 'free') return;
    this.skills.hold();
    this.p.pos = this._pos();
    this.ui.hud.show(false);
    this.showroom.key = null;
    this.state = 'hub';
    this.ui.hub.open(tab);
  }
  hubClosed() {
    this.scene3d = 'world';
    if (this.state !== 'hub') return;
    if (this.w.player && this.dirtyCar) this._refit();
    this.free();
    this.save();
  }
  resume() {
    if (this.state === 'dialog') this.free();
  }
  _pos() {
    const v = this.w.player?.veh;
    return v ? { x: +v.x.toFixed(1), y: +v.y.toFixed(1), z: +v.z.toFixed(1), yaw: +v.yaw.toFixed(3) } : null;
  }
  save() {
    if (!this.p || !this.p.cars.length) {
      if (this.store.dirty) this.store.save();
      return;
    }
    if (this.w?.player && (this.state === 'free' || this.state === 'hub')) {
      this.p.pos = this._pos();
      this.p.hour = this.w.engine.hour;
      this.p.weather = this.w.engine.sky.weather;
    }
    this.store.save();
  }
  // --- cars
  switchCar(uid) {
    if (uid === this.p.car) return;
    this.p.car = uid;
    this.dirtyCar = true;
    this.store.dirty = true;
    this.audio.play('repair', { ui: 1 });
  }
  _refit() {
    this.dirtyCar = false;
    const o = this._pos();
    const v = this.w.player.veh;
    const d = { ...v.damage };
    const same = this.w.player.view.M.id === this.car().model;
    this._spawn({ x: o.x, z: o.z, y: o.y + 0.6, yaw: o.yaw });
    if (same) Object.assign(this.w.player.veh.damage, d);
  }
  /** Snow tires go on and come off by themselves, unless the player wants to do that in the garage. */
  _tires(on) {
    const r = this.rec();
    on = on && this.settings.drive.snowTires && (r.tune?.tireType || 'road') === 'road';
    if (!!this.winter === on) return false;
    this.winter = on;
    if (this.w.player) this.w.sim.respec(this.w.player, this.w.spec(r, on));
    return true;
  }
  /** Looks at the road once in a while: is it white here? */
  _winter(v, dt) {
    if ((this.tt2 = (this.tt2 || 0) + dt) < 0.4) return;
    const k = this.w.engine.ground.roadSnowAt(v.x, v.z, v.y);
    this.cold = Math.max(-6, Math.min(2, (this.cold ?? -6) + (k > 0.25 ? 1 : k < 0.04 ? -1 : 0) * this.tt2 * 1.6));
    this.tt2 = 0;
    if (!this.winter ? this.cold > 1 : this.cold < -4) {
      const on = !this.winter;
      if (this._tires(on)) this.ui.hud.say(on ? 'Snow tires on' : 'Snow tires off', 1.6);
      else this.cold = on ? 1 : -4;
    }
  }
  tuned(uid) {
    if (uid === this.p.car) this.dirtyCar = true;
    this.store.dirty = true;
  }
  painted(uid) {
    if (uid === this.p.car) this.dirtyCar = true;
    this.store.dirty = true;
  }
  buyNew(id, paint) {
    const c = this.entry.cars.find((q) => q.id === id);
    if (this.p.credits < c.price) return null;
    this.p.credits -= c.price;
    const r = newCar(c, 'dealer', c.price, paint);
    this.p.cars.push(r);
    this.p.stats.bought++;
    this.audio.play('coin', { ui: 1 });
    this.ui.toast(`${c.maker} ${c.name}`, 'It is in your garage.', { icon: 'car', kind: 'good' });
    this.store.dirty = true;
    this.save();
    return r;
  }
  sellToDealer(uid) {
    const r = this.p.cars.find((c) => c.uid === uid);
    if (!r || uid === this.p.car || this.p.cars.length < 2) return;
    const v = dealerOffer(this.car(r), r);
    this.p.cars = this.p.cars.filter((c) => c !== r);
    this.p.credits += v;
    this.p.stats.sold++;
    this.audio.play('coin', { ui: 1 });
    this.ui.toast('Sold', `${fmt(v)} credits.`, { icon: 'coin', kind: 'money' });
    this.save();
  }
  upgrade(uid, part) {
    const r = this.p.cars.find((c) => c.uid === uid),
      c = this.car(r),
      n = (r.upgrades[part] || 0) + 1;
    if (n > 3) return false;
    const k = `${part}:${n}`;
    if (this.p.parts[k] > 0) this.p.parts[k]--;
    else {
      const cost = partCost(c, part, n);
      if (this.p.credits < cost) {
        this.ui.toast('Not enough credits', `This part costs ${fmt(cost)}.`, { icon: 'coin', kind: 'bad' });
        this.audio.play('back', { ui: 1 });
        return false;
      }
      this.p.credits -= cost;
    }
    r.upgrades = { ...r.upgrades, [part]: n };
    this.audio.play('repair', { ui: 1 });
    this.tuned(uid);
    return true;
  }
  gotCar(rec) {
    const c = this.car(rec);
    this.ui.toast(`${c.maker} ${c.name}`, 'It is in your garage.', { icon: 'car', kind: 'good' });
  }
  tickMarket() {
    if (!this.market) return;
    this.market.tick();
    for (const m of this.market.take()) {
      this.ui.toast({ sold: 'Sold', won: 'You won an auction', back: 'No buyer this time', outbid: 'Outbid' }[m.kind], m.text, {
        icon: 'gavel',
        kind: m.kind === 'outbid' || m.kind === 'back' ? 'info' : 'good',
        sec: 6,
      });
      if (m.kind === 'sold') this.audio.say('sold');
      this.store.dirty = true;
    }
  }
  // --- prize wheel
  freeSpin() {
    return !!this.p && (this.p.wheel.last !== dayKey(new Date()) || this.p.wheel.extra > 0);
  }
  spin(free) {
    const p = this.p;
    if (free) {
      if (!this.freeSpin()) return null;
      const k = dayKey(new Date());
      if (p.wheel.last !== k) p.wheel.last = k;
      else p.wheel.extra--;
    } else {
      if (p.credits < SPIN_COST) return null;
      p.credits -= SPIN_COST;
    }
    p.wheel.count++;
    p.stats.spins++;
    const seg = pickSegment(this.rnd ? this.rnd() : Math.random());
    const w = award(p, seg, this.entry);
    if (w.car) {
      const c = this.entry.cars.find((q) => q.id === w.car);
      p.cars.push(newCar(c, 'wheel', 0, 0));
    }
    this.save();
    return { seg, finish: () => w };
  }
  // --- experience
  _xp(n, raw) {
    const a = levelOf(this.p.xp).level;
    this.p.xp += n;
    const b = levelOf(this.p.xp).level;
    if (raw) this.ui.hud.say(`+${fmt(n)} for toppings`, 1.4);
    if (b > a) this._level(b);
    this.store.dirty = true;
    return b > a ? b : 0;
  }
  _level(b) {
    const gift = 1500 + b * 500;
    this.p.credits += gift;
    this.audio.play('win', { ui: 1, gain: 0.7 });
    this.ui.toast(`Level ${b}`, `${fmt(gift)} credits from the fair.`, {
      icon: 'pepper',
      kind: 'good',
      sec: 6,
    });
    this.audio.say('level', { n: b });
  }
  // --- world: signs, discoveries, prompts
  _sites() {
    const A = this.w.places,
      f = this.p.found;
    for (const b of A.boards) {
      const got = f.boards.includes(b.id);
      if (got && !b.got) {
        this.w.props.remove(b.p);
        b.got = true;
      } else if (!got && b.got) {
        b.p = A.put('board', b.x, b.z, 0, 1.15, { ghost: 1 });
        b.got = false;
      }
    }
  }
  today() {
    const k = dayKey(new Date()) + this.story.reach;
    if (this._tk !== k) {
      this._tk = k;
      this._card = dayCard(this.entry, new Date(), this.story.reach);
    }
    return this._card;
  }
  slotFor(ev) {
    return this.today().slots.find((s) => s.event === ev) || null;
  }
  weekId() {
    const d = new Date();
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    return `${t.getUTCFullYear()}-${Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)}`;
  }
  pins() {
    const L = [],
      A = this.w.places,
      next = this.story.next().ev;
    for (const e of this.entry.events) {
      if (!this.story.open(e)) continue;
      const s = this.course(e).start,
        done = e.type === 'duel' && this.p.story.beaten.includes(e.champ),
        slot = this.slotFor(e);
      const hot = e === next || (slot && !this.p.claims[slot.id]);
      // events that start on the same spot stand side by side
      let k = 0;
      while (L.some((q) => Math.hypot(q.x - s.x - s.tz * k * 13, q.z - s.z + s.tx * k * 13) < 10)) k = k > 0 ? -k : -k + 1;
      L.push({
        x: s.x + s.tz * k * 13,
        y: s.y,
        z: s.z - s.tx * k * 13,
        icon: e.finale ? 'slice' : e.against === 'lift' ? 'lift' : TYPES[e.type].icon,
        hot,
        size: e === next ? 1.5 : hot ? 1.25 : done ? 0.85 : 1,
        far: e === next ? 1800 : hot ? 1100 : 650,
        ev: e,
      });
    }
    for (const s of A.stands) L.push({ x: s.x, y: s.y + 1, z: s.z, icon: 'slice', far: 420, size: 0.85 });
    const P = this.entry.places.festival.park;
    L.push({ x: P[0], y: this.w.engine.ground.height(P[0], P[1]), z: P[1], icon: 'fair', hot: 1, size: 1.4, far: 1800 });
    for (const f of A.finds)
      if (f.got && !this.p.found.cars.includes(f.id)) L.push({ x: f.x, y: f.y, z: f.z, icon: 'barn', hot: 1, size: 1, far: 300 });
    this.markers.setPins(L);
    this.pinList = L;
  }
  _prompt(v) {
    const A = this.w.places;
    let best = null,
      bd = 1e9;
    const near = (x, z, r) => {
      const d = Math.hypot(x - v.x, z - v.z);
      if (d < r && d < bd) {
        bd = d;
        return true;
      }
      return false;
    };
    if (v.speed < 24) {
      for (const q of this.pinList)
        if (q.ev && near(q.x, q.z, 17))
          best = {
            id: q.ev.id,
            title: q.ev.name,
            text: q.ev.champ ? `${this.story.champ(q.ev.champ).name} is waiting` : TYPES[q.ev.type].name,
            run: () => {
              this.state = 'dialog';
              this.skills.hold();
              this.ui.hud.prompt(null, this.input);
              this.ui.hub.eventDialog(q.ev, this.slotFor(q.ev));
            },
          };
      const P = this.entry.places.festival.park;
      if (near(P[0], P[1], 19))
        best = {
          id: 'fest',
          title: this.entry.festival,
          text: 'Events, garage, swap meet and Slice of Luck',
          run: () => {
            this._repair();
            this.openHub('fair');
          },
        };
      for (const s of A.stands)
        if (near(s.x, s.z, 13))
          best = {
            id: s.id,
            title: s.name,
            text: v.damage.body > 0.02 ? 'Stop for a bite and a free repair' : 'Stop for a bite',
            run: () => this._stand(s),
          };
    }
    if (!best)
      for (const g of A.gates)
        if (!g.open && near(g.x, g.z, 34)) {
          const c = this.story.champ(g.by);
          best = {
            id: 'gate-' + g.id,
            title: `${g.name} is closed`,
            text: `Beat ${c.name} in ${c.town} and the gate goes up`,
            run: () => this.openHub('trail'),
          };
        }
    this.use = best;
    this.ui.hud.prompt(best, this.input);
  }
  _repair() {
    const v = this.w.player.veh;
    if (v.damage.body > 0.01) this.audio.play('repair', { ui: 1 });
    v.repair();
    this.w.player.dirt = 0;
  }
  _stand(s) {
    this._repair();
    const f = this.p.found.stands;
    if (!f.includes(s.id)) {
      f.push(s.id);
      this.p.credits += 1500;
      this._xp(150);
      this.audio.play('find', { ui: 1 });
      this.ui.toast(
        s.name,
        `Pizza stand ${f.length} of ${this.w.places.stands.length}. 1,500 credits, and you can travel here from the map.`,
        { icon: 'slice', kind: 'good', sec: 6 },
      );
    } else this.ui.toast('Good as new', `One slice and a straight bumper from ${s.name}.`, { icon: 'slice' });
    this.audio.say('stand', {}, true);
    this.save();
  }
  _discover(v) {
    const A = this.w.places,
      f = this.p.found;
    // a car that has just been found stays where it was until nobody looks
    if (this.shown?.length && Math.hypot(this.shown[0].x - v.x, this.shown[0].z - v.z) > 260)
      this.w.view.remove(this.shown.shift().h);
    for (const l of A.landmarks)
      if (!f.landmarks.includes(l.id) && Math.hypot(l.x - v.x, l.z - v.z) < l.r) {
        f.landmarks.push(l.id);
        this.p.credits += l.reward;
        this._xp(300);
        this.audio.play('find', { ui: 1 });
        this.ui.toast(l.name, `Landmark ${f.landmarks.length} of ${A.landmarks.length}. ${fmt(l.reward)} credits.`, {
          icon: 'eye',
          kind: 'good',
          sec: 6.5,
        });
        this.audio.say('landmark', { name: l.name }, true);
        this.save();
      }
    for (const q of A.finds)
      if (!q.got && !f.cars.includes(q.id) && Math.hypot(q.x - v.x, q.z - v.z) < 11 && v.speed < 16) this._find(q);
    for (const b of A.boards)
      if (!b.got) {
        const dx = b.x - v.x,
          dz = b.z - v.z;
        if (dx * dx + dz * dz < 14 && Math.abs(b.y - v.y) < 3) {
          const lx = dx * v.R[0] + dz * v.R[6],
            lz = dx * v.R[2] + dz * v.R[8];
          if (Math.abs(lx) < v.hw + 1.2 && Math.abs(lz) < v.hl + 0.7) this._board(b, v);
        }
      }
  }
  /** Somebody left a car under a tarp. Now it is ours. */
  _find(q) {
    const c = this.entry.cars.find((k) => k.id === q.car),
      A = this.w.places;
    A.reveal(q);
    this.p.found.cars.push(q.id);
    const r = newCar(c, 'barn', 0, 0);
    this.p.cars.push(r);
    this._xp(600);
    this.audio.play('find', { ui: 1 });
    this.audio.say('find', {}, true);
    // the car itself stands there until the player drives off
    const h = this.w.view.add({ ...this._parked(r, c), driver: false }),
      W = h.M.meta.wheel;
    h.x = q.x;
    h.z = q.z;
    h.y = this.w.engine.ground.height(q.x, q.z);
    h.R = [Math.cos(q.yaw), 0, Math.sin(q.yaw), 0, 1, 0, -Math.sin(q.yaw), 0, Math.cos(q.yaw)];
    h.wheels.forEach((k, i) => {
      k.y = i < 2 && W.rF ? W.rF : W.r;
    });
    h.dirt = 0.8;
    h.head = 1; // it wakes up when the tarp comes off
    (this.shown ||= []).push({ h, x: q.x, z: q.z });
    this.save();
    setTimeout(
      () => {
        if (this.state !== 'free') return;
        this.state = 'dialog';
        this.skills.hold();
        this.ui.found(q, c, r, () => this.free());
      },
      this.fast ? 0 : 2100,
    );
  }
  /** How a parked car looks: factory paint, in the shared fleet materials. */
  _parked(r, car) {
    return { model: car.model, paint: r.livery.paint, finish: r.livery.finish, wrap: -1 };
  }
  _board(b, v) {
    b.got = true;
    this.w.props.remove(b.p);
    const P = this.w.fx.part;
    for (let i = 0; i < 34; i++) {
      const c = [
        [0.05, 0.16, 0.13],
        [0.86, 0.78, 0.6],
        [0.5, 0.07, 0.04],
      ][i % 3];
      P.emit(
        i % 4 ? KIND.confetti : KIND.clod,
        b.x + (Math.random() - 0.5) * 2,
        b.y + 0.8 + Math.random() * 1.4,
        b.z + (Math.random() - 0.5) * 2,
        v.vx * 0.5 + (Math.random() - 0.5) * 7,
        2 + Math.random() * 5,
        v.vz * 0.5 + (Math.random() - 0.5) * 7,
        1.6 + Math.random() * 1.6,
        0.16,
        0.13,
        ...c,
        1,
        0.8,
      );
    }
    const f = this.p.found.boards;
    f.push(b.id);
    const n = f.length,
      big = n % 10 === 0;
    const pay = big ? 6000 : 900;
    this.p.credits += pay;
    this._xp(90);
    this.skills.add('smash', 220, 'Barn quilt');
    this.audio.play('wood', { gain: 1 });
    this.ui.toast(`Barn quilt ${n} of ${this.w.places.boards.length}`, `${fmt(pay)} credits${big ? ' for a round ten' : ''}.`, {
      icon: 'board',
      kind: 'good',
    });
    if (n % 5 === 1) this.audio.say('board', { n });
    this.store.dirty = true;
  }
  // --- finding the way
  setRoute(t) {
    if (!t) {
      this.route = null;
      this.markers.setRibbon(null);
      return;
    }
    this.route = { t, pts: null, at: -9 };
    this._route();
    if (this.route?.pts) this.ui.toast('Route set', t.name, { icon: 'pin' });
  }
  _route() {
    const R = this.route,
      v = this.me(),
      N = this.w.engine.roads;
    const near = (x, z) => {
      const q = N.query(x, z, null, {});
      if (q.e) {
        const e = q.e,
          s = e.s[q.i] + q.t * (e.s[q.i + 1] - e.s[q.i]);
        return { e, s };
      }
      const n = N.nearestNode(x, z);
      return { n: n.id };
    };
    const a = near(v.x, v.z),
      b = near(R.t.x, R.t.z);
    const opt = (q) =>
      q.n
        ? [[q.n, 0, null]]
        : [
            [q.e.a, q.s, [q.e, q.s, 0]],
            [q.e.b, q.e.len - q.s, [q.e, q.s, q.e.len]],
          ];
    let best = null,
      bl = 1e12;
    const part = (e, s0, s1) => {
      const o = [],
        n = Math.max(1, Math.round(Math.abs(s1 - s0) / 12));
      for (let i = 0; i <= n; i++) {
        const p = N.at(e, s0 + ((s1 - s0) * i) / n, {});
        o.push({ x: p.x, y: p.y, z: p.z, half: e.half, surf: 0 });
      }
      return o;
    };
    if (a.e && a.e === b.e) best = part(a.e, a.s, b.s);
    else
      for (const [n0, d0, s0] of opt(a))
        for (const [n1, d1, s1] of opt(b)) {
          const p = N.path(n0, n1, { avoid: (e) => e.shut }) || N.path(n0, n1);
          if (!p) continue;
          const L = d0 + d1 + p.reduce((q, l) => q + l.e.len, 0);
          if (L < bl) {
            bl = L;
            const pts = [];
            if (s0) pts.push(...part(...s0));
            for (const { e, dir } of p) pts.push(...part(e, dir > 0 ? 0 : e.len, dir > 0 ? e.len : 0));
            if (s1) pts.push(...part(s1[0], s1[2], s1[1]));
            best = pts;
          }
        }
    if (!best || best.length < 2) {
      this.route = null;
      return;
    }
    const out = [best[0]];
    for (const p of best) if (Math.hypot(p.x - out.at(-1).x, p.z - out.at(-1).z) > 1.5) out.push(p);
    if (Math.hypot(R.t.x - out.at(-1).x, R.t.z - out.at(-1).z) > 6)
      out.push({ ...out.at(-1), x: R.t.x, z: R.t.z, y: this.w.engine.ground.height(R.t.x, R.t.z) });
    R.pts = out;
    R.i = 0;
    R.s = [0];
    for (let i = 1; i < out.length; i++) R.s.push(R.s[i - 1] + Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z));
    R.at = this.time || 0;
  }
  _follow(v, dt) {
    const R = this.route;
    if (!R?.pts || R.pts.length < 2) return;
    let b = R.i,
      bd = 1e18;
    for (let i = Math.max(0, R.i - 4); i < Math.min(R.pts.length, R.i + 14); i++) {
      const p = R.pts[i],
        d = (p.x - v.x) ** 2 + (p.z - v.z) ** 2;
      if (d < bd) {
        bd = d;
        b = i;
      }
    }
    R.i = b;
    if (Math.hypot(R.t.x - v.x, R.t.z - v.z) < 22) {
      this.ui.hud.say('You are here', 1.6);
      this.setRoute(null);
      return;
    }
    if (bd > 48 * 48 && this.time - R.at > 2.5) {
      this._route();
      return;
    }
    const P = R.pts,
      S = R.s;
    const at = (s) => {
      let i = R.i;
      s = clamp(s, 0, S.at(-1));
      while (i > 0 && S[i] > s) i--;
      while (i < P.length - 2 && S[i + 1] < s) i++;
      const t = clamp((s - S[i]) / Math.max(0.1, S[i + 1] - S[i]), 0, 1),
        a = P[i],
        c = P[i + 1] || a;
      const dx = c.x - a.x,
        dz = c.z - a.z,
        l = Math.hypot(dx, dz) || 1;
      return { x: lerp(a.x, c.x, t), y: lerp(a.y, c.y, t), z: lerp(a.z, c.z, t), tx: dx / l, tz: dz / l };
    };
    if ((this.rf = (this.rf || 0) + 1) % 3 === 0) {
      const from = S[R.i] + 9;
      if (from < S.at(-1) - 20) this.markers.setRibbon(at, from, { width: 0.75 });
      else this.markers.setRibbon(null);
    }
  }
  travelCost(t) {
    const v = this.me();
    return Math.round(clamp(Math.hypot(t.x - v.x, t.z - v.z) * 0.16, 100, 900) / 50) * 50;
  }
  async travel(t, cost = 0) {
    this.p.credits -= cost;
    await this.ui.curtain(t.name, async () => {
      const o = this._road(t.x, t.z, t.yaw);
      await this.w.settle(o.x, o.z, o.y);
      this.w.traffic.clear();
      this.w.sim.place(this.w.player, o.x, o.z, o.yaw, o.y);
      this.w.cam.cut();
    });
    this.setRoute(null);
    this.save();
  }
  /** Nearest sensible place on a road, facing along it. */
  _road(x, z, yaw = 0) {
    const { e, i } = this.w.engine.roads.nearest(x, z);
    let tx = e.tx[i],
      tz = e.tz[i];
    if (Math.cos(Math.atan2(tx, tz) - yaw) < 0) {
      tx = -tx;
      tz = -tz;
    }
    const o = e.half * 0.45;
    return { x: e.x[i] - tz * o, z: e.z[i] + tx * o, y: e.y[i], yaw: Math.atan2(tx, tz) };
  }
  recover() {
    const P = this.w.player,
      v = P.veh;
    const o = this.state === 'race' && this.race ? this.race.recover() : this._road(v.x, v.z, v.yaw);
    this.w.sim.place(P, o.x, o.z, o.yaw, o.y);
    this.w.cam.cut();
    this.skills.reset();
    this.audio.play('click', { ui: 1 });
    this.wetT = 0;
  }
  // --- events
  /** call: set when a convoy races together, see convoys.js. */
  async startEvent(ev, slot, call = null) {
    this.lastEv = [ev, slot];
    this.ui.hud.show(false);
    this.ui.hud.prompt(null, this.input);
    this.use = null;
    this.markers.setRibbon(null);
    this.setRoute(null);
    this.state = 'load';
    const w = this.w,
      C = this.course(ev),
      E = w.engine;
    if (this.dirtyCar) this._refit();
    this._tires(!!ev.snow);
    this.cold = ev.snow ? 2 : -6;
    this.audio.music(null, 'off');
    await this.ui.curtain(ev.name, async () => {
      if (this.race) {
        this.race.end();
        this.race = null;
      }
      E.hour = call ? call.hour : slot ? slot.hour : ev.hour;
      E.sky.setWeather(call ? call.weather : slot ? slot.weather : ev.weather || 'clear', true);
      E.sky.envT = -99;
      w.places.setGates(new Set(), true, true); // the marshals open every road for a race
      if (ev.finale) {
        // the snow starts at the top and comes down with the race
        E.sky.setSnowLine(this.story.snow(), true);
        E.sky.setSnowLine(180, false, 0.75);
      }
      w.people.walkers.length = 0;
      await w.settle(C.start.x, C.start.z, C.start.y);
      w.sim.wetness = U.uWet.value; // rivals plan their speed for the road as it is now
      this.race = new Race(w, ev, {
        course: C,
        difficulty: call ? call.difficulty : this.settings.drive.difficulty,
        on: this._raceEvents(),
        slot,
        cast: call ? null : this.story.cast(ev),
        ...(call && this.convoys.c?.race ? { seed: call.seed, convoy: this.convoys.race(call) } : {}),
      });
      this.race.setup(w.player);
      for (const r of this.race.runners) if (r.own) r.car.sound = this.entry.cars.find((c) => c.model === r.model);
      const v = w.player.veh,
        line = racingLine(C.pts, C.closed, 1.2 + v.spec.width / 2, 200),
        d = new Driver(
          v,
          { pts: C.pts, closed: C.closed },
          { skill: 0.94, offroad: C.off, wet: U.uWet.value, ground: E.ground, line },
        );
      const prof = d.prof;
      this.guide = { line, prof };
      w.cam.cut();
    });
    this.state = 'race';
    this.scene3d = 'world';
    this.ui.hud.show(true);
    this.markers.hidden = true;
    this.skills.reset();
    this.input.flush();
    this.input.menu = null;
    this.audio.music(this.entry.music.race, 'race');
    if (this.race.clock) this.ui.hud.say('Reach each checkpoint in time', 3);
    else if (ev.type === 'climb' && !call) this.ui.hud.say('One car at a time. Beat the posted times', 3);
    else if (ev.type === 'versus')
      this.ui.hud.say(
        ev.against === 'train' ? 'Be in Painted Mare before the train' : 'Be at the lodge before the golden cabin',
        3,
      );
    if (ev.finale && !call) this.audio.say('finale', {}, true);
    if (!call) return;
    if (this.convoys.c?.race) this.convoys.ready();
    else this.leaveRace(); // called off while we were on the way
  }
  /** A race with the convoy begins. The player may be on the road or in any menu. */
  convoyRace(call) {
    if (this.state === 'photo') this.photoDone();
    if (this.state === 'hub') this.ui.hub.leave();
    this.ui.closeAll();
    this.startEvent(call.event, this.slotFor(call.event), call);
  }
  /** The convoy is gone, or a race was called off before the start. */
  convoyOff() {
    if (this.race?.o.convoy && this.race.state === 'grid' && this.state === 'race') {
      this.ui.closeAll();
      this.leaveRace();
    }
  }
  _raceEvents() {
    const H = this.ui.hud,
      A = this.audio;
    return {
      count: (k) => {
        H.big(k, 0.85);
        A.play('beep', { ui: 1 });
      },
      go: () => {
        H.big('Go!', 0.9);
        A.play('go', { ui: 1 });
        if (!this.race.ev.finale) A.say('raceStart');
        this.convoys.started();
        this.input.rumble(0.3, 0.6, 250);
      },
      gate: (n, add) => {
        A.play('gate', { ui: 1 });
        if (add) H.say(`+${add.toFixed(1)} s`, 1.1);
      },
      lap: (t, n) => {
        A.play('lap', { ui: 1 });
        if (n < this.race.c.laps) H.say(n === this.race.c.laps - 1 ? 'Last lap' : `Lap ${n + 1}`, 1.6);
      },
      miss: () => H.say('Checkpoint missed. Turn back or reset', 2.6),
      beaten: (n) => {
        if (this.race.state === 'run') H.say(`${n} got there first`, 2.6);
      },
      finish: (r) => this._finished(r),
    };
  }
  _finished(r) {
    const p = this.p,
      R = this.race,
      ev = R.ev,
      slot = R.o.slot,
      key = ev.id,
      old = p.results[key] || { runs: 0 };
    const claim = slot && dayKey(new Date()) === slot.id.split(':')[0] && !p.claims[slot.id] && !r.failed;
    const convoy = !!R.o.convoy,
      full = !convoy || r.field >= 4; // places in a race of two or three do not go into the books
    if (convoy) this.convoys.finished();
    const one = TYPES[ev.type].alone && !convoy; // two at the line: only the first counts
    const good = r.failed
      ? false
      : ev.type === 'clock'
        ? r.medal > 0
        : one
          ? r.place === 1
          : full || !convoy
            ? r.place <= Math.min(3, r.field - 1)
            : r.place === 1 && r.field > 1;
    const win = ev.type === 'clock' ? r.medal === 3 : r.place === 1;
    const pay = r.failed
      ? { credits: 250, xp: 40, lines: [{ label: 'Thanks for coming', value: 250 }] }
      : payout(ev, {
          place: r.place,
          medal: r.medal,
          difficulty: R.runners.some((q) => q.own || String(q.key).startsWith('rival')) ? R.diff.id : 'normal',
          bonus: claim ? slot.bonus : 1,
          damage: r.damage,
          field: r.field,
          first: good && full && !old.podium,
          convoy,
        });
    p.credits += pay.credits;
    const lvl = this._xp(pay.xp);
    const record = !r.failed && (!old.best || r.time < old.best);
    p.results[key] = {
      runs: old.runs + 1,
      best: r.failed ? old.best : Math.min(old.best || 1e9, r.time),
      place: r.failed || ev.type === 'clock' || !full ? old.place : Math.min(old.place || 99, r.place),
      medal: Math.max(old.medal || 0, r.medal || 0),
      podium: old.podium || (good && full),
    };
    p.stats.races++;
    if (win) p.stats.wins++;
    if (good) p.stats.podiums++;
    if (claim) p.claims[slot.id] = 1;
    if (claim && win && full) {
      const wk = this.weekId();
      if (p.streak.week !== wk) p.streak = { week: wk, n: 0, paid: false };
      p.streak.n++;
      if (p.streak.n >= 3 && !p.streak.paid) {
        p.streak.paid = true;
        p.wheel.extra = (p.wheel.extra || 0) + 1;
        this.ui.toast('Three featured wins this week', 'An extra free slice of luck is waiting at the fair.', {
          icon: 'wheel',
          kind: 'good',
          sec: 7,
        });
      }
    }
    const news = this.story.finished(ev, win && !convoy, good && full);
    if (news.finale) {
      const c = this.entry.cars.find((q) => q.prize === 'finale');
      if (c && !p.cars.some((q) => q.id === c.id)) p.cars.push(newCar(c, 'prize', 0, 0));
    }
    this.news = news;
    this.save();
    this.audio.play(good ? 'win' : 'lose', { ui: 1 });
    this.audio.say(win ? 'win' : good ? 'podium' : 'lose', {}, true);
    this.ui.hud.say(
      r.failed
        ? 'Time is up'
        : ev.type === 'clock'
          ? ['Finished', 'Bronze', 'Silver', 'Gold'][r.medal]
          : `${r.place}${['th', 'st', 'nd', 'rd'][r.place] || 'th'} place`,
      2.2,
    );
    if (win && this.w.fx) {
      const v = this.w.player.veh,
        P = this.w.fx.part;
      for (let i = 0; i < 130; i++) {
        const c = [
          [0.5, 0.07, 0.04],
          [0.8, 0.4, 0.05],
          [0.05, 0.2, 0.16],
          [0.86, 0.78, 0.6],
          [0.2, 0.36, 0.5],
        ][i % 5];
        P.emit(
          KIND.confetti,
          v.x + v.vx * 0.7 + (Math.random() - 0.5) * 26,
          v.y + 5 + Math.random() * 6,
          v.z + v.vz * 0.7 + (Math.random() - 0.5) * 26,
          (Math.random() - 0.5) * 4,
          -Math.random() * 1.5,
          (Math.random() - 0.5) * 4,
          4 + Math.random() * 3,
          0.09,
          0.09,
          ...c,
          1,
          0.6,
        );
      }
    }
    this.resT = setTimeout(
      () => this._results(r, ev, pay, { level: lvl, record: record && old.runs > 0, convoy }),
      this.fast ? 0 : 2300,
    );
  }
  _results(r, ev, pay, extra) {
    if (!this.race) return;
    this.state = 'results';
    this.ui.hud.show(false);
    this.markers.setGates(null, null);
    this.markers.setRibbon(null);
    this.ui.results({ ...(extra.convoy ? this.race.result() : r), ev, place: r.place }, pay, extra);
  }
  leaveRace() {
    clearTimeout(this.resT);
    const P = this.w.player;
    this.auto = null;
    this.race?.end();
    this.race = null;
    P.veh.repair();
    P.dirt = 0;
    P.input.throttle = P.input.brake = P.input.hand = 0;
    this.markers.setGates(null, null);
    this.markers.setRibbon(null);
    if (!this.convoys.on) this.w.engine.sky.setWeather('clear');
    const news = this.news;
    this.news = null;
    // gates that have just been earned are still down when the player comes back, and go up in front of them
    this.story.sync();
    if (news?.opened?.length) for (const g of news.opened) g.set(false, true);
    this.w.cam.cut();
    this.free();
    if (news) this._news(news);
    this.convoys.raceOver();
    this.save();
  }
  /** What an event changed in the county: a gate goes up, a champion calls, a rumor makes the rounds. */
  _news(n) {
    if (n.finale) {
      this.state = 'dialog';
      this.ui.hud.show(false);
      this.audio.say('crown', {}, true);
      this.ui.ending(() => this.free());
      return;
    }
    const later = (sec, f) => setTimeout(() => this.p && f(), this.fast ? 0 : sec * 1000);
    if (n.champ) this._gateShow(n);
    const t0 = n.champ ? 9.5 : 1.2;
    if (n.ready)
      later(t0, () => {
        this.audio.say('challenge', { name: n.ready.name }, true);
        this.ui.toast(
          `${n.ready.name} wants to race`,
          `The sign with the crown near ${n.ready.town} is lit. It is on your map.`,
          { icon: 'crown', kind: 'good', sec: 8 },
        );
        this.pins();
      });
    (n.rumors || []).forEach((f, i) =>
      later(t0 + 7 + i * 8, () => {
        this.audio.say('rumor');
        this.ui.toast('A rumor about a hidden car', f.rumor, { icon: 'barn', kind: 'good', sec: 10 });
      }),
    );
  }
  /** Looks at the gate that is about to open, then hands the wheel back. */
  _gateShow(n) {
    const L = n.opened || [],
      g = L[0];
    const D = this.entry.story.chapters[n.champ.chapter]; // the one after
    const done = () => {
      for (const q of L) q.set(true, true);
      this.story.sync();
      this.pins();
      this.audio.say('gate', {}, true);
      this.ui.toast(D ? `The road to ${D.name} is open` : 'The road is open', `${n.champ.name}: “${n.champ.won}”`, {
        icon: 'crown',
        kind: 'good',
        sec: 10,
      });
    };
    if (!g || this.fast || this.settings.access.motion || this.convoys.on) return done();
    const w = this.w,
      P = w.player.veh,
      back = [P.x, P.z, P.y];
    this.state = 'show';
    this.ui.hud.show(false);
    this.markers.hidden = true;
    this.ui
      .curtain(g.name, async () => {
        await w.settle(g.x, g.z, g.y);
        this.shot = { t: 0, g };
      })
      .then(() => {
        setTimeout(() => {
          for (const q of L) q.set(true);
          this.audio.play('gate', { ui: 1 });
        }, 900);
        setTimeout(() => {
          this.ui
            .curtain(this.entry.place, async () => {
              this.shot = null;
              await w.settle(...back);
              w.cam.cut();
            })
            .then(() => {
              this.free();
              done();
            });
        }, 4300);
      });
  }
  again() {
    const [e, s] = this.lastEv;
    this.news = null;
    this.w.player.veh.repair();
    this.startEvent(e, s);
  }
  /** Once more with the convoy: says yes when somebody was faster to call it, calls everybody otherwise. */
  recall() {
    const [ev] = this.lastEv,
      V = this.convoys,
      S = this.settings.net;
    this.leaveRace();
    const q = V.calling();
    if (q?.call.event === ev) V.answer(q.m, true);
    else if (V.on) V.call(ev, { fill: S.fill, bump: S.bumpRace });
  }
  /** Hands the wheel to the computer until the event ends. For the automated tests: window.__pizza.autopilot() */
  autopilot(on = true) {
    this.auto = null;
    if (!on || !this.race) return;
    const C = this.race.c,
      d = new Driver(
        this.w.player.veh,
        { pts: C.pts, closed: C.closed },
        { skill: 1, offroad: C.off, wet: this.w.sim.wetness, ground: this.w.engine.ground },
      );
    this.auto = (dt) => {
      const o = d.update(Math.max(dt, 1e-3), [...this.w.sim.cars.map((c) => c.veh), ...this.w.traffic.cars.map((c) => c.b)]);
      if (d.needsReset) {
        this.recover();
        d.hint = null;
        d.backs = d.stuck = 0;
      }
      return { steer: o.steer, throttle: o.throttle, brake: o.brake, hand: 0 };
    };
  }
  pauseRace() {
    if (this.state !== 'race' || !this.race || this.race.state === 'done') return;
    if (this.race.o.convoy) return this._raceMenu();
    this.state = 'paused';
    const go = (f) => () => {
      this.state = 'race';
      f();
    };
    this.ui.dialog({
      title: this.race.ev.name,
      color: 'var(--pine)',
      body: h1('The clock is stopped.'),
      onBack: go(() => {}),
      actions: [
        { label: 'Carry on', run: go(() => {}) },
        { label: 'Last checkpoint', run: go(() => this.recover()) },
        { label: 'Start again', run: go(() => this.again()) },
        { label: 'Settings', keep: true, run: () => this.ui.hub.settings() },
        { label: 'Leave event', cls: 'red', run: go(() => this.leaveRace()) },
      ],
    });
  }
  /** Races with other people cannot be stopped, so this menu lies over the running race. */
  _raceMenu() {
    this.ui.dialog({
      title: this.race.ev.name,
      color: 'var(--pine)',
      body: h1('The race goes on while this is open.'),
      actions: [
        { label: 'Carry on' },
        ...(this.race.state === 'grid' ? [] : [{ label: 'Last checkpoint', run: () => this.state === 'race' && this.recover() }]),
        { label: 'Settings', keep: true, run: () => this.ui.hub.settings() },
        { label: 'Leave the race', cls: 'red', run: () => this.state === 'race' && this.leaveRace() },
      ],
    });
  }
  photo(after) {
    if (this.state !== 'free' && !(after && this.state === 'results')) return;
    this.photoFrom = this.state;
    this.state = 'photo';
    this.scene3d = 'world';
    this.skills.hold();
    this.ui.hud.show(false);
    this.markers.hidden = true;
    this.markers.setGates(null, null);
    this.markers.setRibbon(null);
    this.photoMode.open();
  }
  photoDone() {
    this.photoMode.close();
    if (this.photoFrom === 'results') this.leaveRace();
    else this.free();
  }
  // --- things that happen on the road
  _crash(c, e) {
    if (c !== this.w.player) {
      if (e.dv > 2.5) this.audio.play('hit1', { at: c.veh, gain: sat(e.dv / 9) });
      return;
    }
    const k = sat(e.dv / 11);
    if (e.dv > 1.1) this.audio.play(e.dv > 5 ? 'hit2' : 'hit1', { gain: 0.25 + k * 0.85, rate: 0.85 + Math.random() * 0.3 });
    this.w.cam.kick(k * 0.9);
    this.input.rumble(k, k * 0.6, 160 + k * 200);
    this.skills.crash(e.dv);
    if (e.dv > 9 && this.state === 'free') this.audio.say('crash');
  }
  _knock(c, o) {
    const t = o.prop.type;
    this.audio.play(t === 'cone' ? 'bump' : 'wood', { at: c.veh, gain: 0.8, rate: 0.9 + Math.random() * 0.4 });
    if (c === this.w.player) {
      this.p.stats.smashed++;
      this.skills.add('smash', t === 'bale' ? 70 : 40);
    }
  }
  /** The horn of any car. at: the car, for one that is not ours. */
  honk(kind, at = null) {
    const m = { whistle: 'whistle', rooster: 'rooster', elk: 'elk' };
    this.audio.play(m[kind] || 'horn', { gain: 0.8, ...(at ? { at } : {}) });
  }
  horn() {
    if (this.p.horn === 'normal' && this.car().tier < 2) this.audio.play('hornOld', { gain: 0.8 });
    else this.honk(this.p.horn);
    this.convoys.honk();
    for (const q of this.w.people.walkers) {
      const v = this.w.player.veh;
      if (q.jump <= 0 && Math.hypot(q.x - v.x, q.z - v.z) < 14) {
        q.act = 1;
        q.pause = 1.4;
        setTimeout(() => {
          q.act = 0;
        }, 1300);
      }
    }
  }
  _camera(dt) {
    const w = this.w,
      c = w.cam,
      P = w.player;
    const E = w.engine;
    if (this.state === 'photo') {
      this.photoMode.update(dt);
      return;
    }
    if (this.state === 'title' || (this.state === 'load' && !P)) {
      const T = this.entry.places.title,
        [x, z] = T.at;
      if (!this.settings.access.motion) this.tt = (this.tt || 0) + dt;
      c.orbit(0, x, w.engine.ground.height(x, z), z, {
        r: T.r,
        h: T.h,
        a: ((T.from + Math.sin((this.tt || 0) * 0.09) * T.sweep) * Math.PI) / 180,
        speed: 0,
        fov: 46,
        ty: T.aim,
      });
      E.camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.17, 0, innerWidth, innerHeight);
      this.vo = 1;
      return;
    }
    if (this.vo) {
      this.vo = 0;
      E.camera.clearViewOffset();
    }
    if (this.shot) {
      // a slow look at the gate from the shoulder
      const { g } = this.shot,
        t = (this.shot.t += dt),
        k = E.camera;
      const a = 15 - t * 1.1,
        b = 7.5 - t * 0.5;
      k.position.set(g.x - g.tx * a + g.tz * b, 0, g.z - g.tz * a - g.tx * b);
      k.position.y = Math.max(E.ground.height(k.position.x, k.position.z), g.y - 1) + 2.3 + t * 0.12;
      k.lookAt(g.x, g.y + 1.7 + t * 0.12, g.z);
      if (k.fov !== 44) {
        k.fov = 44;
        k.updateProjectionMatrix();
      }
      k.updateMatrixWorld();
      return;
    }
    if (!P) return;
    if (this.state === 'results') {
      c.orbit(dt, P.rx, P.ry, P.rz, { r: 7.2, h: 1.5, speed: 0.14, fov: 42, ty: 0.3 });
      E.camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.2, 0, innerWidth, innerHeight);
      this.vo = 1;
      return;
    }
    const I = this.input;
    c.mode = this.settings.view.camera = cameraId(this.settings.view.camera);
    c.update(dt, P, I.look, I.get('back') > 0.5);
  }
  /** Remembers the view the player just picked and names it. */
  _view(name) {
    this.settings.view.camera = this.w.cam.mode;
    this.ui.hud.say(name, 0.9);
    this.store.dirty = true;
  }
  // --- every frame
  loop(t) {
    requestAnimationFrame((q) => this.loop(q));
    const dt = Math.min(0.1, Math.max(0, (t - this.last) / 1000));
    this.last = t;
    this.frame(dt);
  }
  frame(dt) {
    this.time = (this.time || 0) + dt;
    const w = this.w,
      I = this.input,
      S = this.state;
    I.update(dt);
    const P = w.player,
      v = P?.veh;
    const live = S === 'free' || S === 'race' || S === 'results' || S === 'title' || S === 'dialog' || S === 'show';
    let sim = live ? dt : 0;
    if (S === 'dialog') sim = dt * 0.0;
    this._fps(dt);
    if (S === 'free' || S === 'race') {
      if (!this.ui.layers.length) {
        if (I.hit('pause')) this.talk ? this._talk(null) : S === 'race' ? this.pauseRace() : this.openHub('fair');
        else if (I.hit('map') && S === 'free') this.openHub('map');
        else if (I.hit('photo') && S === 'free') this.photo();
        if (I.hit('talk') && this.convoys.on) this._talk();
        const num = I.number();
        if (this.talk && num) this._talk(num - 1);
        else if (I.hit('camera')) this._view(w.cam.next());
        else if (I.hit('cameraBack')) this._view(w.cam.next(-1));
        else if (num && CAMERAS[num - 1]) this._view(w.cam.set(CAMERAS[num - 1].id));
        if (I.hit('reset') && this.race?.state !== 'grid') this.recover();
        if (I.hit('horn')) this.horn();
        if (I.hit('lights')) {
          this.lightMode = { auto: 'on', on: 'off', off: 'auto' }[this.lightMode];
          this.ui.hud.say(`Headlights ${this.lightMode === 'auto' ? 'automatic' : this.lightMode}`, 1);
        }
        if (I.hit('radio')) this._radio();
        if (I.hit('use')) {
          if (this.talk) this._talk(this.talk.at);
          else if (S === 'free' && this.card?.run) this.card.run();
          else if (S === 'free' && this.use) this.use.run();
        }
      }
      if (this.state !== S) sim = 0;
    }
    if (P && !P.driver && (S === 'free' || S === 'race')) {
      I.drive(P.input);
      // a menu over a running race takes the keys; the car rolls on
      if (this.ui.layers.length) P.input.steer = P.input.throttle = P.input.brake = P.input.hand = 0;
      if (this.auto) Object.assign(P.input, this.auto(dt, P));
    } else if (P && !P.driver) {
      P.input.throttle = 0;
      P.input.steer = 0;
      P.input.brake = S === 'free' || S === 'race' ? P.input.brake : 0;
    }
    if (this.race && (S === 'race' || S === 'results')) this._raceFrame(dt);
    const world = this.scene3d === 'world' && S !== 'hub' && S !== 'boot' && S !== 'load' && S !== 'pick';
    if (S !== 'race' && S !== 'photo' && world && sim)
      w.engine.hour = this.convoys.on && S === 'free' ? this.convoys.hour(w.engine.hour, sim) : (w.engine.hour + sim / HOUR) % 24;
    else if (S === 'race') w.engine.hour = (w.engine.hour + sim / (HOUR * 4)) % 24;
    if (P) {
      const on = this.lightMode === 'on' ? 1 : this.lightMode === 'off' ? 0 : (w.lights ?? 0);
      P.view.head = on;
      for (const c of w.sim.cars) if (c !== P && !c.remote) c.view.head = w.lights ?? 0;
      const E = w.engine.post;
      E.speed =
        this.settings.access.motion || S === 'photo'
          ? 0
          : damp(
              E.speed,
              S === 'free' || S === 'race' ? sat((v.speed - 34) / 62) * (inside(w.cam.mode) ? 0.05 : 0.1) : 0,
              5,
              dt || 0.016,
            );
    }
    this.convoys.frame(dt, world ? sim : 0);
    if (world) w.update(sim, dt);
    else if (this.scene3d === 'garage') this.showroom.render(dt, this.settings.access.motion);
    if (P && sim) this._after(P, v, sim, S);
    this._sound(dt, P, v, S);
    if (P && (S === 'free' || S === 'race')) this._hud(dt, v, S);
    this.tSave += dt;
    if (this.tSave > 20) {
      this.tSave = 0;
      if (this.p?.cars.length) {
        if (S === 'free') this.tickMarket();
        this.save();
      }
    }
  }
  _raceFrame(dt) {
    const R = this.race,
      w = this.w;
    R.update(dt);
    if (this.state === 'results' && R.o.convoy && (this.liveT = (this.liveT || 0) + dt) > 0.4) {
      this.liveT = 0;
      this.ui.liveRows?.(R.result().list);
    }
    if (!this.race || this.state !== 'race') return;
    if (R.state === 'grid' && R.count > 6.5) this.ui.hud.say('Waiting for the others', 0.4);
    const g = R.gate,
      n = R.c.gates[R.me.gate + 1];
    if (R.state !== 'done') this.markers.setGates(g || null, n || null);
    else this.markers.setGates(null, null);
    const mode = this.settings.drive.line;
    this.rf = (this.rf || 0) + 1;
    if (this.rf % 2 === 0 && this.guide) {
      if (mode === 'off' || R.state === 'done') this.markers.setRibbon(null);
      else {
        const { line, prof } = this.guide,
          T = R.c.trk,
          L = line;
        const v = w.player.veh;
        const at = (s) => {
          const p = T.at(s);
          const k = L[p.i],
            m = L[Math.min(L.length - 1, p.i + 1)];
          const L0 = T.s[p.i],
            L1 = T.s[Math.min(T.n - 1, p.i + 1)];
          const ss = T.closed ? ((s % T.len) + T.len) % T.len : s;
          p.off = lerp(k.off, m.off, clamp((ss - L0) / Math.max(0.1, L1 - L0), 0, 1));
          p.k = p.i;
          return p;
        };
        const sp = Math.max(8, v.speed);
        const s0 = R.me.loc.s;
        const brake = (s) => {
          const p = T.at(s);
          const need = prof[p.i];
          const d = Math.max(0, s - s0);
          const can = Math.sqrt(Math.max(0, sp * sp - 2 * v.spec.brakeG * 8.2 * d));
          return sat((sp - need) / (sp * 0.3)) * (can > need * 0.55 ? 1 : 0.4);
        };
        this.markers.setRibbon(at, s0 + 7 + sp * 0.12, {
          brake,
          onlyBrake: mode === 'brake',
          width: 0.62,
          cb: this.settings.access.colorblind === 'none' ? 0 : 1,
        });
      }
    }
  }
  _after(P, v, dt, S) {
    const p = this.p,
      dm = this.settings.drive.damage;
    if (dm === 'look') {
      v.damage.engine = v.damage.steering = v.damage.suspension = 0;
    }
    if (p && (S === 'free' || S === 'race')) {
      p.stats.dist += v.speed * dt;
      p.stats.played += dt;
      if (v.contacts > 2) p.stats.top = Math.max(p.stats.top, v.speed);
      this.rec().odo += v.speed * dt;
      const O = this._o || (this._o = []);
      O.length = 0;
      for (const c of this.w.sim.cars) if (c !== P) O.push(c.veh);
      for (const c of this.w.traffic.cars) O.push(c.b);
      if (this.race?.state !== 'grid') this.skills.update(dt, v, O);
      if (v.flip > 1.6 || v.inWater > 1.1) {
        this.wetT = (this.wetT || 0) + dt;
        if (this.wetT > 1.4) this.recover();
      } else this.wetT = 0;
      if (this.p.smoke !== 'normal') this._smoke(v, dt);
    }
    if (S !== 'free') return;
    this._winter(v, dt);
    this._discover(v);
    this._prompt(v);
    this._follow(v, dt);
    this._weather(dt);
    this._hints(dt, v);
  }
  _smoke(v, dt) {
    const c = { sunset: [0.98, 0.45, 0.2], alpine: [0.35, 0.68, 0.95] }[this.p.smoke];
    if (!c || v.slide < 0.35 || v.speed < 4) return;
    this.sm = (this.sm || 0) + dt * 40 * v.slide;
    while (this.sm > 1) {
      this.sm--;
      const w = v.wheels[2 + (Math.random() < 0.5 ? 0 : 1)];
      if (w.on)
        this.w.fx.part.emit(KIND.smoke, w.gx, w.gy + 0.1, w.gz, v.vx * 0.3, 0.8, v.vz * 0.3, 1.5, 0.25, 1.7, ...c, 0.4, 1.3);
    }
  }
  _weather(dt) {
    const E = this.w.engine;
    if (!this.convoys.weather()) return; // somebody else in the convoy looks after it
    this.wx -= dt;
    const nt = U.uNight.value > 0.5;
    if (nt && !this.wasN) this.audio.say('night');
    this.wasN = nt;
    if (this.wx > 0) return;
    const v = this.me(),
      y = this.w.engine.ground.height(v.x, v.z),
      snow = this.story.snow();
    // storms belong to the plains, snow and cloud to the high country, warm wind to everything in between
    const high = sat((y - snow + 260) / 260),
      low = v.x > 900 ? 1 : 0.4;
    const cur = E.sky.weather;
    const T =
      cur !== 'clear'
        ? [['clear', 1]]
        : [
            ['clear', 2.6],
            ['storm', 1.5 * low * (1 - high * 0.8)],
            ['snow', 2.6 * high],
            ['cloud', 0.4 + 0.9 * high],
            ['chinook', 0.9 * (1 - high * 0.6)],
          ];
    let r = Math.random() * T.reduce((a, b) => a + b[1], 0),
      k = 0;
    while ((r -= T[k][1]) > 0 && k < T.length - 1) k++;
    const id = T[k][0];
    if (id !== cur) {
      E.sky.setWeather(id);
      this.convoys.weather(id);
      if (id !== 'clear') this.audio.say(id);
    }
    this.wx = id === 'clear' ? 170 + Math.random() * 260 : 80 + Math.random() * 110;
  }
  /** First-minute tips, one at a time, in the words of the keys the player is actually using. */
  _hints(dt, v) {
    const H = this.p.hints;
    if (H.done === TIPS) return;
    this.hintT += dt;
    const pad = this.input.device === 'pad';
    const k = (id) => (pad ? padName(this.input.map[id].pad) : keyName(this.input.map[id].keys.find(Boolean)));
    const together = [
      'convoy',
      'Drive with friends',
      'The Convoy page in the menu puts up to eight of you on the same road.',
      'convoy',
    ];
    const L = [
      [
        3,
        'drive',
        'Welcome to ' + this.entry.place,
        pad
          ? `${k('throttle')} is the throttle, ${k('brake')} the brake, the left stick steers, ${k('hand')} is the handbrake.`
          : `${k('throttle')} ${k('left')} ${k('brake')} ${k('right')} drive the car. ${k('hand')} is the handbrake.`,
        'car',
      ],
      [
        16,
        'signs',
        'Wooden signs mark events',
        'A lit one pays a bonus today or belongs to a champion. Drive up to it to see more.',
        'fair',
      ],
      [
        34,
        'menu',
        `${k('pause')} opens the fair`,
        'Garage, swap meet, Slice of Luck, trail map and settings are all there.',
        'garage',
      ],
      [
        54,
        'look',
        `${k('camera')} goes through six views, ${k('reset')} puts you back on the road`,
        `${k('radio')} switches the radio, ${k('photo')} opens photo mode.`,
        'camera',
      ],
      [
        80,
        'find',
        'Leave the road now and then',
        `Barn quilts, pizza stands and ${this.entry.places.landmarks.length} landmarks are hidden out there. So are six forgotten cars.`,
        'eye',
      ],
      [
        108,
        'gates',
        'Some roads are still closed',
        'Every town on the way up has a champion. Beat them, and the gate behind them goes up.',
        'crown',
      ],
      [140, ...together],
    ];
    const n = L.find((l) => !H[l[1]]);
    if (!n) {
      H.done = TIPS;
      return;
    }
    if (this.hintT > n[0]) {
      H[n[1]] = 1;
      this.ui.toast(n[2], n[3], { icon: n[4], sec: 7.5 });
    }
  }
  _radio() {
    const S = this.entry.music.stations,
      A = this.settings.audio;
    const L = [...S.map((s) => s.id), 'off'];
    A.station = L[(L.indexOf(A.station) + 1) % L.length];
    const st = S.find((s) => s.id === A.station);
    this.ui.hud.station(st ? st.name : 'Radio off', st ? st.note : '');
    if (this.state === 'free') this.audio.tune(A.station);
    this.store.dirty = true;
  }
  _sound(dt, P, v, S) {
    const w = this.w,
      A = this.audio;
    if (!A.ready) return;
    if ((this.at = (this.at || 0) + 1) % 30 === 1) {
      const c = w.engine.camera.position;
      // thin, windy air above the trees
      this.high = sat((c.y - 380) / 320);
      const st = w.places.stage;
      this.crowdK = st ? sat(1.15 - Math.hypot(st[0] - c.x, st[2] - c.z) / 120) : 0;
      const F = w.places.fair?.T;
      this.fairD = F ? Math.hypot(c.x - F.x, c.z - F.z) : 1e4;
      if (this.race?.crowd) {
        const f = this.race.crowd.list[0];
        this.crowdK = Math.max(this.crowdK, sat(1.1 - Math.hypot(f.x - c.x, f.z - c.z) / 70));
      }
      this.town = this.entry.region.towns.some((t) => Math.hypot(t.x - c.x, t.z - c.z) < 420);
    }
    const quiet =
      S === 'hub' || S === 'photo' || S === 'paused' || S === 'load' || S === 'dialog' || S === 'pick' || S === 'boot';
    const cars = this._cars || (this._cars = []);
    cars.length = 0;
    if (!quiet) {
      for (const c of w.sim.cars)
        if (c.sound && c !== P)
          cars.push({ id: c.id, veh: c.veh, sound: c.sound, rpm: c.veh.rpm, load: c.input.throttle, vol: 1 });
      for (const c of w.traffic.cars)
        if (c.h.dist < 95) {
          const sound =
            TRAFFIC[c.r.model] ||
            (this._byModel ||= Object.fromEntries(this.entry.cars.map((q) => [q.model, q])))[c.r.model] ||
            TRAFFIC.parcel;
          cars.push({
            id: 't' + (c.sid ||= Math.random()),
            veh: c.b,
            sound,
            rpm: sound.engine === 'ev' ? 500 + Math.abs(c.v) * 330 : 1100 + ((Math.abs(c.v) * 260) % 2600),
            load: 0.4,
            vol: 0.55,
          });
        }
    }
    A.update(dt, {
      player: S === 'title' ? null : v,
      cars,
      cam: w.engine.camera,
      paused: quiet,
      menuMusic: S === 'hub' || S === 'pick',
      throttle: P?.input.throttle || 0,
      inside: (S === 'free' || S === 'race') && inside(w.cam.mode),
      high: this.high || 0,
      train: w.places.train && w.places.train.dist < 420 ? { at: w.places.train.cars[0].p, v: w.places.train.v } : null,
      bell: this._bell(),
      crowd: this.crowdK,
      fair: sat(1.45 - (this.fairD ?? 1e4) / 430),
      town: this.town,
      scrape: P?.scrapeT > 0 ? P.scrape : 0,
    });
  }
  /** The nearest level crossing with its lights on. */
  _bell() {
    const c = this.w.engine.camera.position;
    let b = null,
      bd = 190;
    for (const q of this.w.places.signals) {
      if (!q.on) continue;
      const d = Math.hypot(q.x - c.x, q.z - c.z);
      if (d < bd) {
        bd = d;
        b = q;
      }
    }
    return b;
  }
  _hud(dt, v, S) {
    const V = this.settings.view,
      R = this.race;
    const marks = this._m || (this._m = []);
    marks.length = 0;
    const P = this.w.player;
    if (S === 'free') {
      for (const q of this.pinList)
        if (Math.hypot(q.x - v.x, q.z - v.z) < 900)
          marks.push(
            q.ev
              ? { x: q.x, z: q.z, icon: q.icon, bg: q.hot ? '#f0b03a' : '#f1e6cc' }
              : { x: q.x, z: q.z, icon: q.icon, pin: q.icon === 'fair', bg: q.icon === 'fair' ? '#d9694a' : '#ecd9a8' },
          );
      if (this.route) marks.push({ x: this.route.t.x, z: this.route.t.z, icon: 'pin', pin: true });
      for (const q of this.w.places.gates)
        if (!q.open && Math.hypot(q.x - v.x, q.z - v.z) < 900) marks.push({ x: q.x, z: q.z, icon: 'lock', bg: '#c9c2b2' });
      const tr = this.w.places.train?.cars[0].p;
      if (tr && Math.hypot(tr.x - v.x, tr.z - v.z) < 1300) marks.push({ x: tr.x, z: tr.z, icon: 'train', bg: '#d8ccb0' });
      if (this.convoys.on)
        for (const m of this.convoys.c.mates()) if (m.car) marks.push({ x: m.car.x, z: m.car.z, c: m.color, r: 6, pin: true });
    } else if (R) {
      const g = R.gate;
      if (g) marks.push({ x: g.x, z: g.z, pin: true, c: '#f0b03a', r: 6 });
      if (R.machine) {
        const p = R.ev.against === 'train' ? R.machine.cars[0].p : R.machine.cabins[0].p;
        marks.push({ x: p.x, z: p.z, icon: R.ev.against === 'train' ? 'train' : 'lift', bg: '#f0b03a', pin: true });
      }
      for (const r of R.runners)
        if (!r.me && !r.out && r.veh) marks.push({ x: r.veh.x, z: r.veh.z, c: r.color || tint.rival, r: r.color ? 5.4 : 4.4 });
    }
    this.ui.hud.update(dt, {
      t: this.time,
      veh: v,
      units: V.units,
      race: R,
      skills: this.skills,
      fps: this.settings.gfx.fps ? this.fpsText : '',
      me: { x: P.rx, z: P.rz, yaw: v.yaw, speed: v.speed },
      alt: v.y,
      snow: this.w.engine.sky.snowLine,
      map: {
        north: V.minimap === 'north',
        off: V.minimap === 'off',
        marks,
        snow: this.w.engine.sky.snowLine,
        route: S === 'race' ? R?.c.pts : this.route?.pts,
      },
    });
    if (this.talk && (this.talk.t -= dt) <= 0) this._talk(null);
    if (this.convoys.on || this.hadConvoy) this._company(S);
    if (S === 'free' && (this.wt = (this.wt || 0) + dt) > 1) {
      this.wt = 0;
      const q = this.w.engine.roads.query(v.x, v.z, v.y, {});
      const t = this.entry.region.towns.find((k) => Math.hypot(k.x - v.x, k.z - v.z) < Math.hypot(k.cols.at(-1), k.rows.at(-1)));
      const n = t ? t.name : q.e && q.d < q.e.half + 2 ? q.e.name : null;
      if (n && n !== this.whereN) {
        this.whereN = n;
        this.ui.hud.place(n);
      }
    }
  }
  /** Friends on the driving display: names over their cars, the list in the corner, and calls to race. */
  _company(S) {
    const V = this.convoys,
      H = this.ui.hud;
    this.hadConvoy = V.on;
    H.tags(V.tags(), this.w.engine.camera, this.settings.view.units);
    if ((this.cf = (this.cf || 0) + 1) % 6) return;
    H.friends(V.on && S === 'free' ? V.people().filter((q) => !q.me) : [], this.settings.view.units);
    this.card = V.on && S === 'free' ? this._callCard() : null;
    H.call(this.card, this.input);
  }
  /** What the display says about a call to race, and what the "interact" key does about it. */
  _callCard() {
    const V = this.convoys,
      c = V.c.mine;
    const facts = (ev) => {
      const C = this.course(ev);
      return `${ev.name}, ${TYPES[ev.type].name.toLowerCase()}, ${((C.closed ? C.len * C.laps : C.total) / 1000).toFixed(1)} km`;
    };
    if (c && !c.grid) {
      const a = V.c.answers(),
        n = a.yes.length;
      return {
        title: 'You are calling a race',
        text: `${facts(c.event)}. ${n ? `${n} joined` : 'Nobody has joined yet'}${a.open.length ? `, ${a.open.length} still to answer` : ''}.`,
        act: n ? 'Start now' : null,
        left: V.c.left() / 30,
        run: n ? () => V.c.go() : null,
      };
    }
    const q = V.calling();
    if (!q) return null;
    return q.said
      ? { title: 'You are in', text: `${facts(q.call.event)}. Waiting for the others.`, left: q.left / 30, run: null }
      : {
          title: `${q.m.name} calls a race`,
          text: `${facts(q.call.event)}.`,
          act: 'Join',
          left: q.left / 30,
          run: () => V.answer(q.m, true),
        };
  }
  /** Quick messages: opens the list or moves on in it; a number sends that line; null closes. */
  _talk(i) {
    const H = this.ui.hud;
    if (i === undefined) this.talk = this.talk ? { at: (this.talk.at + 1) % PHRASES.length, t: 4 } : { at: 0, t: 5 };
    else {
      if (i !== null) this.convoys.say(i);
      this.talk = null;
    }
    H.phrases(this.talk ? PHRASES : null, this.talk?.at, this.input);
  }
  _fps(dt) {
    if (dt <= 0) return;
    this.stats.push(dt * 1000);
    if (this.stats.length > 240) this.stats.shift();
    this.fpsT += dt;
    if (this.fpsT > 0.5) {
      this.fpsT = 0;
      const L = this.stats.slice(-60);
      const m = L.reduce((a, b) => a + b, 0) / L.length;
      const E = this.w.engine;
      this.fpsText = `${Math.round(1000 / m)} fps, ${m.toFixed(1)} ms, worst ${Math.max(...L).toFixed(0)} ms, ${E.renderer.info.render.calls} calls, resolution ${Math.round(E.post.scale * 100)}%`;
      if (
        E.autoScale &&
        (E.dyn ?? 1) <= 0.56 &&
        m > 34 &&
        this.state === 'free' &&
        this.loadedPreset !== 'low' &&
        !this.nagged &&
        this.time > 25
      ) {
        this.nagged = true;
        this.ui.toast('This looks heavy for your computer', 'Settings, Graphics, Low will run more smoothly.', {
          icon: 'settings',
          sec: 9,
        });
      }
    }
  }
}
/** Sounds of the models that only drive in traffic; the others sound like the cars they are. */
const TRAFFIC = {
  parcel: { engine: 'four', phys: { redline: 6200, idle: 780 } },
  bus: { engine: 'diesel', phys: { redline: 3400, idle: 620 } },
  hauler: { engine: 'diesel', phys: { redline: 3200, idle: 600 } },
};
const h1 = (t) => {
  const p = document.createElement('p');
  p.textContent = t;
  return p;
};
