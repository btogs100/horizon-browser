// Turns an entry's place data into props, lights, colliders, moving machines and discoverable spots.
import * as THREE from 'three';
import { PROP_INFO, infoOf } from './prop-info.js';
import { KIND } from '../render/fx.js';
import { U } from '../render/shared.js';
import { Machine, Lift } from './movers.js';
import { Parts } from './parts.js';
import { Fair } from './fair.js';
import { Wildlife } from './wildlife.js';
const D = Math.PI / 180;
/** Colors of flags as they look on screen: the prop shader squares what it gets. */
const dye = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
/** Colors for things that come in many: whoever sets one down without saying which gets one by its place. */
const PAINT = ['#f4f1e8', '#b23a2c', '#2f5f8a', '#d9a21b', '#4f6f55', '#8c9196', '#e8702a', '#7fb9d6', '#c9b48a', '#3f8f8a'].map(
    dye,
  ),
  CLOTH = ['#d9537c', '#e8a62c', '#3fa7a5', '#c7352a', '#5f8060', '#7fb9d6', '#e8702a', '#f3c931'].map(dye),
  ANY = {};
for (const k of ['pute', 'pwagon', 'p4wd', 'pvan', 'container', 'semi', 'letterbox', 'racedunny']) ANY[k] = PAINT;
for (const k of [
  'eating',
  'tent',
  'swag',
  'belltent',
  'caravan',
  'stall',
  'chikostand',
  'sizzle',
  'gazebo',
  'bunting',
  'bar',
  'truckice',
  'truckcoffee',
  'truckpie',
  'longtable',
  'marquee',
  'loo',
])
  ANY[k] = CLOTH;

export class Places {
  constructor(engine, props, towns, solids, places, baked) {
    this.e = engine;
    this.props = props;
    this.solids = solids;
    this.data = places;
    this.parts = new Parts(engine.entry.region);
    this.landmarks = [];
    this.boards = [];
    this.stands = [];
    this.spin = [];
    this.vents = [];
    this.finds = [];
    this.machines = [];
    this.t = 0;
    const G = engine.ground,
      R = engine.roads,
      lights = [];
    const put = (type, x, z, yaw, s = 1, o = {}) => {
      if (type === 'flag' && !o.tint) o = { ...o, tint: dye(this.kit(x, z).flag) };
      else if (ANY[type] && !o.tint) o = { ...o, tint: ANY[type][Math.abs(Math.round(x * 3.7 + z * 1.3)) % ANY[type].length] };
      const I = infoOf(type),
        y = (o.y ?? G.height(x, z, null)) - (I.sink || 0) * s;
      const p = props.add(type, { ...o, x, y, z, yaw: yaw * D, s });
      if (!o.ghost) this._solid(p);
      const c = Math.cos(p.yaw),
        n = Math.sin(p.yaw);
      for (const g of I.glow || [])
        lights.push([x + (g[0] * c + g[1] * n) * s, z + (-g[0] * n + g[1] * c) * s, g[2] * s, g[3], g[4], g[5], g[6]]);
      if (I.rotor)
        this.spin.push({
          kind: 'rotor',
          p: props.add(I.rotor[0], { dyn: true, yaw: p.yaw, s }),
          base: p,
          h: I.rotor[1],
          out: I.rotor[2],
          k: this.spin.length,
        });
      for (const [a, h, b, rate, size] of I.vents || [])
        this.vents.push({ x: x + (a * c + b * n) * s, y: y + h * s, z: z + (-a * n + b * c) * s, rate, size: size * s });
      return p;
    };
    this.put = put;
    for (const l of places.landmarks) {
      const [x, z, yaw] = baked.landmarks[l.id];
      const y = l.float ? Math.max(G.height(x, z), G.waterAt(x, z)) : (l.sea ?? G.height(x, z)) - (l.sink || 0);
      const L = { ...l, x, y, z, yaw, side: this.side(x, z) };
      this.landmarks.push(L);
      const c = Math.cos(yaw * D),
        s = Math.sin(yaw * D);
      for (const [type, dx, dz, dy, sc] of l.props || []) {
        const px = x + dx * c + dz * s,
          pz = z - dx * s + dz * c;
        put(type, px, pz, yaw + dy, sc, { y: l.sink != null || l.float || l.sea != null ? y : G.height(px, pz), key: l.id });
      }
    }
    /** Bell towers, each with a pitch of its own. */
    this.churches = [];
    for (const [id, T] of Object.entries(towns.byId)) this.town(id, T);
    const F = places.festival;
    if (F) {
      this.festival = F;
      // a region may have a festival without a fairground: then it is a parking space and a good mood
      if (Fair.ground(engine.entry.region)) {
        this.fair = new Fair(this, F, lights);
        this.stage = this.fair.stageAt;
      }
    }
    for (const [x, z, yaw] of baked.boards) {
      const p = put('binchicken', x, z, yaw, 1.15, { ghost: 1 });
      this.boards.push({ id: 'b' + this.boards.length, x, y: p.y, z, p, got: false, side: this.side(x, z) });
    }
    for (const [x, z, yaw, name] of baked.stands) {
      const K = this.kit(x, z),
        c = Math.cos(yaw * D),
        s = Math.sin(yaw * D);
      const p = put(K.stand, x, z, yaw, K.standSize || 1);
      put('flag', x + c * 5, z - s * 5, yaw, 0.8, { tint: dye(K.flag) });
      put(K.table, x - c * 5.6, z + s * 5.6, yaw + 20);
      this.stands.push({ id: 's' + this.stands.length, name, x, y: p.y, z, yaw, p, side: this.side(x, z), kind: K.dish });
    }
    this.farms(baked);
    for (const [x, z, yaw] of baked.billboards || []) put('billboard', x, z, yaw, 1);
    if (places.lift) this.lift = new Lift(this, places.lift, G, engine);
    for (const m of places.machines || []) this.machines.push(new Machine(this, m, G, R));
    for (const [type, x, z, yaw, s = 1] of places.boats || [])
      this.spin.push({
        kind: 'boat',
        p: props.add(type, { x, z, y: 0, yaw: yaw * D, dyn: true, s }),
        x,
        z,
        yaw: yaw * D,
        y: Math.max(0, G.waterAt(x, z)),
        k: this.spin.length,
      });
    for (const [x, z, rx, rz, speed = 1] of places.sails || [])
      this.spin.push({
        kind: 'sail',
        p: props.add('yacht', { x, z, y: 0, yaw: 0, dyn: true }),
        x,
        z,
        rx,
        rz,
        speed,
        y: Math.max(0, G.waterAt(x, z)),
        k: this.spin.length,
      });
    for (const f of places.finds || []) {
      const [x, z, yaw] = baked.finds[f.id];
      put(f.house, x, z, yaw, 1);
      // the car waits in front of the open door, under its tarp
      const d = PROP_INFO[f.house].door,
        tx = x + Math.sin(yaw * D) * d,
        tz = z + Math.cos(yaw * D) * d,
        y = G.height(tx, tz);
      const tarp = props.add('tarp', { x: tx, y: y - 0.02, z: tz, yaw: yaw * D, s: 1.06 });
      this.finds.push({ ...f, x: tx, y, z: tz, yaw: yaw * D, tarp, got: false, fly: 0 });
    }
    this.chevrons();
    this.signs();
    if (baked.herds) this.wildlife = new Wildlife(this, baked.herds, this.fair?.pens);
    towns.addLights(lights);
    engine.systems.push(this);
  }
  /** The country at a spot, or null where there is only one. */
  side(x, z) {
    return this.parts.at(x, z);
  }
  /** Props that differ from country to country. */
  kit(x, z) {
    const K = this.data.kit;
    return K[this.side(x, z)] || K.any || Object.values(K)[0];
  }
  machine(id) {
    return this.machines.find((m) => m.id === id);
  }
  town(id, T) {
    const sp = T.spots;
    const hall = this.data.halls?.[id] ?? this.kit(T.x, T.z).church;
    if (sp.church && hall) {
      const [x, z, y, rot, size] = sp.church;
      this.churches.push({ x, z, y, rate: 0.84 + (this.churches.length % 4) * 0.09 });
      this.put(hall, x, z, -rot / D, Math.min(1.15, size / 27), { y });
    }
    if (sp.plaza) {
      const [x, z, y, rot, size] = sp.plaza,
        c = Math.cos(rot),
        s = Math.sin(rot),
        lim = size - 2;
      for (const [type, u, v, yaw, k] of this.data.plazas?.[id] || []) {
        if (Math.abs(u) > lim || Math.abs(v) > lim) continue;
        this.put(type, x + u * c - v * s, z + u * s + v * c, yaw - rot / D, k, { y: y - 0.02 });
      }
    }
  }
  /** Farmhouses in the fields, and what stands around in the yard. */
  farms(baked) {
    for (const [x, z, yaw, kind] of baked.farms || []) {
      const c = Math.cos(yaw * D),
        s = Math.sin(yaw * D),
        K = this.kit(x, z);
      const at = (type, dx, dz, dy = 0, k = 1) => this.put(type, x + dx * c + dz * s, z - dx * s + dz * c, yaw + dy, k);
      at(K.farm, 0, 0);
      at('windmill', -17, -6, 40);
      at('letterbox', 7, 17, 0);
      if (kind === 0) {
        at('pute', 11, 7, 70);
        at('bale', -9, 11, 12);
        at('bale', -10.6, 9.4, -30);
      }
      if (kind === 1) {
        at('shearshed', 17, -9, -30);
        at('p4wd', -9, 9, 100);
      }
      if (kind === 2) {
        at(K.table, 6, 10, 30);
        at('pwagon', 12, 5, 20);
      }
      if (kind === 3) {
        at('watertank', -8, -10);
        at('caravan', 13, -5, 70);
        at('campfire', 8, 11);
      }
    }
  }
  /** Is this on one of the off-road courses? */
  onTrack(x, z, m = 10) {
    for (const t of Object.values(this.e.trails || {})) for (const p of t) if (Math.hypot(p[0] - x, p[2] - z) < m) return true;
    return false;
  }
  /** Distance marks along the lap and yellow diamonds that warn of whoever crosses the road here. They stand on the side people drive on. */
  signs() {
    const R = this.e.roads,
      G = this.e.ground,
      sd = this.e.entry.region.drive === 'left' ? -1 : 1,
      beasts = ['signroo', 'signemu', 'signwombat', 'signroo', 'signcamel'];
    let n = 0;
    for (const e of R.edges) {
      if (e.town || e.cls === 'runway' || e.len < 260) continue;
      const lap = /Big Lap/.test(e.name || '');
      let next = 90 + (((e.i ?? n) * 37) % 160);
      for (let i = 6; i < e.n - 6; i++) {
        if (e.s[i] < next || e.len - e.s[i] < 60) continue;
        // every other one is meant for the people coming the other way
        const way = n % 2 ? -1 : 1,
          o = e.half + 1.7,
          x = e.x[i] - e.tz[i] * o * sd * way,
          z = e.z[i] + e.tx[i] * o * sd * way,
          q = R.query(x, z, e.y[i], {});
        if (e.br[i] || (q.e && q.d < q.e.half + 1) || this.onTrack(x, z)) continue;
        const y = G.height(x, z, e.y[i]);
        if (Math.abs(y - e.y[i]) > 1.4 || G.waterAt(x, z) > y - 0.2) continue;
        next = e.s[i] + (lap ? 520 : 940);
        const wild = beasts[(x < -900 && z < 900 ? 4 : 0) || (n >> 1) % 4];
        this.put(lap && n % 3 ? 'lapmark' : wild, x, z, Math.atan2(-e.tx[i] * way, -e.tz[i] * way) / D, 1, { y });
        n++;
      }
    }
  }
  /** Warning boards on the outside of sharp bends. */
  chevrons() {
    const R = this.e.roads,
      G = this.e.ground;
    for (const e of R.edges) {
      if (e.town || e.cls === 'runway') continue;
      let last = -99;
      for (let i = 6; i < e.n - 6; i++) {
        const k = e.curv[i];
        if (Math.abs(k) < 0.0115 || e.s[i] - last < 11 || e.s[i] < 46 || e.len - e.s[i] < 46 || e.br[i]) continue;
        const sd = k > 0 ? -1 : 1;
        const o = e.half + 1.5,
          x = e.x[i] - e.tz[i] * o * sd,
          z = e.z[i] + e.tx[i] * o * sd;
        const q = R.query(x, z, e.y[i], {});
        if (q.e && q.d < q.e.half + 1) continue;
        const y = G.height(x, z, e.y[i]);
        if (Math.abs(y - e.y[i]) > 1.6 || this.onTrack(x, z)) continue;
        last = e.s[i];
        this.put(this.kit(x, z).bend, x, z, Math.atan2(e.tz[i] * sd, -e.tx[i] * sd) / D, 1, { y });
      }
    }
  }
  _solid(p) {
    const I = PROP_INFO[p.type];
    if (!I) return;
    const s = p.s,
      S = this.solids,
      c = Math.cos(p.yaw),
      n = Math.sin(p.yaw);
    p.solids = [];
    const y0 = p.y - 1,
      y1 = p.y + (I.h || 1) * s;
    if (I.knock) {
      p.solids.push(S.box(p.x, p.z, I.hx * s, (I.hz ?? 0.24) * s, -p.yaw, y0, y1, { knock: I.knock, prop: p }));
      return;
    }
    if (I.r) p.solids.push(S.circle(p.x, p.z, I.r * s, y0, y1, { prop: p }));
    for (const [bx, bz, r] of I.circles || [])
      p.solids.push(S.circle(p.x + (bx * c + bz * n) * s, p.z + (-bx * n + bz * c) * s, r * s, y0, y1, { prop: p }));
    for (const [bx, bz, hx, hz] of I.boxes || [])
      p.solids.push(
        S.box(p.x + (bx * c + bz * n) * s, p.z + (-bx * n + bz * c) * s, hx * s, hz * s, -p.yaw, y0, y1, { prop: p }),
      );
  }
  /** Pulls the tarp off a hidden car. */
  reveal(f, now = false) {
    f.got = true;
    if (!f.tarp) return;
    if (now) {
      this.props.remove(f.tarp);
      f.tarp = null;
    } else {
      f.fly = 0.001;
      f.tarp.dyn = true;
      this.props.moving.add(f.tarp);
    }
  }
  update(dt, cam) {
    this.t += dt;
    const eye = cam.position,
      fx = this.fx,
      wind = this.e.sky?.wind || [0, 0];
    const gust = 0.5 + Math.min(1.1, Math.hypot(wind[0], wind[1]) * 0.14);
    for (const s of this.spin) {
      const b = s.base || s;
      const far = Math.hypot(b.x - eye.x, b.z - eye.z);
      if (s.kind === 'rotor') {
        s.a = (s.a ?? s.k * 0.7) + dt * gust * (0.9 + (s.k % 3) * 0.08);
        if (far > 4200) continue;
        const c = Math.cos(b.yaw),
          n = Math.sin(b.yaw);
        s.p.x = b.x + s.out * n * b.s;
        s.p.z = b.z + s.out * c * b.s;
        s.p.y = b.y + s.h * b.s;
        s.p.roll = -s.a;
        continue;
      }
      if (far > 3400) continue;
      if (s.kind === 'float') {
        const t = this.t * 0.09 + s.k * 1.7;
        s.p.x = s.x + Math.sin(t) * 14;
        s.p.z = s.z + Math.cos(t * 0.8) * 11;
        s.p.y = s.y + Math.sin(t * 2.1) * 3.5;
        s.p.yaw = t * 0.4;
      } else if (s.kind === 'boat') {
        if (far > 1000) continue;
        const t = this.t * 1.1 + s.k * 2.3;
        s.p.y = s.y + 0.04 + Math.sin(t) * 0.08;
        s.p.yaw = s.yaw + Math.sin(t * 0.31) * 0.1;
        s.p.roll = Math.sin(t * 0.83) * 0.06;
        s.p.pitch = Math.cos(t * 0.67) * 0.03;
      } else if (s.kind === 'sail') {
        // once around the bay, leaning away from the wind
        const t = (this.t * 2.4 * s.speed) / (s.rx + s.rz) + s.k * 1.9,
          dx = -Math.sin(t) * s.rx,
          dz = Math.cos(t) * s.rz;
        s.p.x = s.x + Math.cos(t) * s.rx;
        s.p.z = s.z + Math.sin(t) * s.rz;
        s.p.y = s.y + 0.05 + Math.sin(this.t * 0.9 + s.k) * 0.08;
        s.p.yaw = Math.atan2(dx, dz);
        s.p.roll = 0.16 + Math.sin(this.t * 0.6 + s.k) * 0.04;
      }
    }
    for (const m of this.machines) m.update(dt, eye, fx);
    this.lift?.update(dt, eye);
    this.fair?.update(dt, eye, U.uNight.value);
    for (const f of this.finds) {
      if (!f.fly || !f.tarp) continue;
      f.fly += dt;
      const t = f.fly;
      f.tarp.y = f.y + t * t * 3.2;
      f.tarp.x = f.x - Math.sin(f.yaw) * t * 4.5;
      f.tarp.z = f.z - Math.cos(f.yaw) * t * 4.5;
      f.tarp.pitch = -t * 1.3;
      f.tarp.roll = Math.sin(t * 5) * 0.2;
      f.tarp.s = 1.06 * Math.max(0.02, 1 - Math.max(0, t - 0.9) * 1.4);
      if (t > 1.6) {
        this.props.remove(f.tarp);
        f.tarp = null;
      }
    }
    if (fx && dt > 0)
      for (const v of this.vents) {
        const d2 = (v.x - eye.x) ** 2 + (v.z - eye.z) ** 2;
        if (d2 > 420 * 420) continue;
        v.acc = (v.acc || 0) + dt * v.rate;
        while (v.acc > 1) {
          v.acc--;
          const g = 0.82 + Math.random() * 0.12;
          fx.part.emit(
            KIND.smoke,
            v.x,
            v.y,
            v.z,
            wind[0] * 0.35 + (Math.random() - 0.5) * 0.5,
            1.5 + Math.random() * 0.8,
            wind[1] * 0.35 + (Math.random() - 0.5) * 0.5,
            3 + Math.random() * 2,
            v.size * 0.35,
            v.size * 2.2,
            g,
            g,
            g,
            0.24,
            0.5,
          );
        }
      }
  }
}
