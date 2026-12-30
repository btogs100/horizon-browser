// Turns an entry's place data into props, lights, colliders, moving machines and discoverable spots.
import { PROP_INFO } from '../render/props.js';
import { carpet } from '../render/carpet.js';
import { Noodle } from '../render/noodle.js';
import { KIND } from '../render/fx.js';
import { Machine, Lift } from './movers.js';
import { borderOf } from './border.js';
import { decodeTrails } from './world.js';
import * as THREE from 'three';
const D = Math.PI / 180;
/** Colors of flags as they look on screen: the prop shader squares what it gets. */
const dye = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
/** How far a prop is sunk into the ground so that uneven terrain never shows a gap under it. */
const SINK = {
  mas: 0.3,
  casale: 0.3,
  customs: 0.25,
  cellar: 0.2,
  boathouse: 0.2,
  lavshed: 0.2,
  abbey: 0.35,
  chateau: 0.35,
  mill: 0.3,
  whisk: 0.3,
  egg: 0.2,
  fonduehut: 0.25,
  tiramisu: 0.25,
  cheesetower: 0.3,
  fork: 0.2,
  meatball: 0.2,
  floating: 0.1,
  broth: 0.3,
  colander: 0.15,
  baguette: 0.2,
  saltpile: 0.3,
  gstation: 0.3,
  crane: 0.25,
  boules: 0.15,
  cheesewheels: 0.05,
};
/** Lamps some props bring along: [dx, dz, radius, r, g, b, strength]. */
const GLOW = {
  crepestand: [0, 1.6, 9, 1, 0.76, 0.42, 0.8],
  pastashack: [0, 2.4, 10, 1, 0.66, 0.32, 0.85],
  stallfr: [0, 0, 11, 1, 0.78, 0.46, 0.6],
  stallit: [0, 0, 11, 1, 0.7, 0.38, 0.6],
  banquetfr: [0, 0, 7, 1, 0.78, 0.44, 0.55],
  banquetit: [0, 0, 7, 1, 0.7, 0.36, 0.55],
  longtable: [0, 0, 8, 1, 0.74, 0.4, 0.6],
  kiosk: [0, 0, 18, 1, 0.72, 0.38, 0.6],
  gate: [0, 0, 16, 1, 0.74, 0.44, 0.7],
  bulbs: [0, 0, 16, 1, 0.74, 0.42, 0.7],
  church: [0, 13, 22, 1, 0.76, 0.44, 0.6],
  campanile: [0, 12, 22, 1, 0.74, 0.42, 0.6],
  customs: [0, 6, 17, 1, 0.8, 0.5, 0.7],
  toll: [0, 0, 26, 0.8, 1, 0.86, 0.7],
  mas: [0, 8, 18, 1, 0.74, 0.42, 0.5],
  casale: [0, 8, 18, 1, 0.7, 0.36, 0.5],
  gstation: [0, 5, 16, 1, 0.82, 0.54, 0.8],
  cellar: [2.4, 8, 11, 1, 0.72, 0.36, 0.6],
  boathouse: [2, 7, 11, 1, 0.8, 0.5, 0.6],
  lavshed: [0, 7, 11, 1, 0.76, 0.46, 0.6],
  whisk: [0, 0, 44, 1, 0.94, 0.78, 0.7],
  abbey: [0, 15, 20, 1, 0.72, 0.4, 0.5],
  mill: [0, 7, 15, 1, 0.74, 0.42, 0.6],
  egg: [0, 8, 20, 1, 0.8, 0.44, 0.7],
  fonduehut: [0, 8, 21, 1, 0.7, 0.34, 0.9],
  chateau: [0, 10, 30, 1, 0.74, 0.42, 0.7],
  baguette: [0, 10, 22, 1, 0.8, 0.5, 0.6],
  pan: [0, 0, 16, 1, 0.72, 0.38, 0.5],
  sugar: [0, 0, 15, 0.9, 0.92, 1, 0.5],
  cowbell: [0, 0, 13, 1, 0.76, 0.4, 0.5],
  cheesetower: [0, 0, 26, 1, 0.8, 0.4, 0.7],
  colander: [0, 0, 36, 1, 0.86, 0.6, 0.8],
  fork: [0, 0, 20, 1, 0.72, 0.36, 0.7],
  crane: [0, 5, 20, 0.95, 0.95, 1, 0.6],
  grissini: [0, 0, 16, 1, 0.74, 0.4, 0.5],
  tiramisu: [0, 12, 26, 1, 0.74, 0.42, 0.8],
  trabocco: [0, 0, 16, 1, 0.7, 0.36, 0.8],
  oilfountain: [0, 0, 14, 1, 0.84, 0.3, 0.5],
  broth: [0, 0, 18, 1, 0.68, 0.28, 0.8],
  pennetube: [0, 0, 14, 1, 0.8, 0.44, 0.5],
  meatball: [0, 0, 20, 1, 0.62, 0.32, 0.7],
  floating: [0, 0, 20, 1, 0.9, 0.7, 0.6],
};
/** Steam and smoke: [dx, dy, dz, puffs a second, size]. */
const VENTS = {
  crepestand: [[-0.95, 1.8, 0.25, 1.4, 0.5]],
  pastashack: [[-0.6, 2.2, 1.2, 1.8, 0.6]],
  fonduehut: [[0.6, 10, 0, 4, 1.3]],
  egg: [[0, 16, 0, 1.6, 1.1]],
  broth: [
    [0, 2.8, -4.6, 3, 1.5],
    [-4.6, 1.9, 0.4, 2, 1.2],
    [4, 1.7, 0.9, 2, 1.2],
    [-0.6, 0.9, 5.2, 2, 1.3],
  ],
};
/** Props with a turning part: [prop, height of the hub, how far in front of the middle]. */
const ROTOR = { mill: ['sails', 11, 4.7] };

export class Places {
  constructor(engine, props, towns, solids, places, baked) {
    this.e = engine;
    this.props = props;
    this.solids = solids;
    this.data = places;
    this.border = borderOf(engine.entry.region);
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
      const y = (o.y ?? G.height(x, z, null)) - (SINK[type] || 0) * s;
      const p = props.add(type, { ...o, x, y, z, yaw: yaw * D, s });
      if (!o.ghost) this._solid(p);
      const c = Math.cos(p.yaw),
        n = Math.sin(p.yaw),
        g = GLOW[type];
      if (g) lights.push([x + (g[0] * c + g[1] * n) * s, z + (-g[0] * n + g[1] * c) * s, g[2] * s, g[3], g[4], g[5], g[6]]);
      if (ROTOR[type])
        this.spin.push({
          kind: 'rotor',
          p: props.add(ROTOR[type][0], { dyn: true, yaw: p.yaw, s }),
          base: p,
          h: ROTOR[type][1],
          out: ROTOR[type][2],
          k: this.spin.length,
        });
      for (const [a, h, b, rate, size] of VENTS[type] || [])
        this.vents.push({ x: x + (a * c + b * n) * s, y: y + h * s, z: z + (-a * n + b * c) * s, rate, size: size * s });
      return p;
    };
    this.put = put;
    for (const l of places.landmarks) {
      const [x, z, yaw] = baked.landmarks[l.id];
      const y = G.height(x, z) - (l.sink || 0);
      const L = { ...l, x, y, z, yaw, side: this.side(x, z) };
      this.landmarks.push(L);
      const c = Math.cos(yaw * D),
        s = Math.sin(yaw * D);
      for (const [type, dx, dz, dy, sc] of l.props || []) {
        const px = x + dx * c + dz * s,
          pz = z - dx * s + dz * c;
        put(type, px, pz, yaw + dy, sc, { y: l.sink != null ? y : l.sea != null ? l.sea : G.height(px, pz), key: l.id });
      }
    }
    /** Bell towers, each with a pitch of its own. */
    this.churches = [];
    for (const [id, T] of Object.entries(towns.byId)) this.town(id, T);
    const F = places.festival;
    if (F) this.fair(F, lights);
    for (const [x, z, yaw] of baked.boards) {
      const p = put('board', x, z, yaw, 1.15, { ghost: 1 });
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
    if (this.border) this.line(R, G);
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
        p: props.add('sailboat', { x, z, y: 0, yaw: 0, dyn: true }),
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
    towns.addLights(lights);
    engine.systems.push(this);
  }
  /** The country at a spot, or null where there is only one. */
  side(x, z) {
    return this.border ? this.border.side(x, z) : null;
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
    if (sp.church) {
      const [x, z, y, rot, size] = sp.church;
      this.churches.push({ x, z, y, rate: 0.84 + (this.churches.length % 4) * 0.09 });
      this.put(this.kit(x, z).church, x, z, -rot / D, Math.min(1.15, size / 27), { y });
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
  /** The festival ground: stalls, stage, big wheel, flags, balloons. */
  fair(F, lights) {
    const { put, props } = this,
      G = this.e.ground;
    this.festival = F;
    for (const [type, x, z, yaw, s] of F.props) {
      let X = x,
        Z = z,
        Y = yaw;
      const q = { ...G.roads.query(x, z, null, {}) };
      if (yaw === 'road') {
        if (q.e) {
          const p = G.roads.at(q.e, q.e.s[q.i] + q.t * (q.e.s[q.i + 1] - q.e.s[q.i]), {});
          X = p.x;
          Z = p.z;
          // gates show their front to people on their way in
          Y = Math.atan2(p.tx, p.tz) / D;
          if (p.tx * (F.x - X) + p.tz * (F.z - Z) > 0) Y += 180;
        }
      } else
        for (let k = 0; k < 24; k++) {
          const w = G.roads.query(X, Z, null, {});
          const need = (w.e ? w.e.half : 0) + 3.5 + (PROP_INFO[type]?.r || 1.5);
          if (!w.e || w.d > need) break;
          const m = w.lat >= 0 ? 1 : -1;
          X += -w.e.tz[w.i] * m * 2;
          Z += w.e.tx[w.i] * m * 2;
        }
      const p = put(type, X, Z, Y, s, { fest: 1 });
      if (type === 'wheelbase') this.ferris(p);
      if (type === 'stage') {
        const c = Math.cos(p.yaw),
          n = Math.sin(p.yaw);
        for (const [a, r, g, b] of [
          [-9, 0.35, 0.5, 1],
          [0, 1, 0.8, 0.4],
          [9, 1, 0.35, 0.25],
        ])
          lights.push([X + a * c - 13 * n, Z - a * n - 13 * c, 22, r, g, b, 0.95]);
        this.stage = [X, p.y, Z];
      }
    }
    const [fx, fz, fr, n] = F.flags.ring;
    const tint = (x, z, i) => {
      const L = F.flags[this.side(x, z)] || F.flags.colors;
      return dye(L[i % L.length]);
    };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        x = fx + Math.cos(a) * fr,
        z = fz + Math.sin(a) * fr * (F.flags.squash || 0.8);
      const q = G.roads.query(x, z, null, {});
      if (q.e && q.d < q.e.half + 2.5) continue;
      put('flag', x, z, 30, 1.15, { tint: tint(x, z, i) });
    }
    (F.flags.at || []).forEach(([x, z], i) => put('flag', x, z, 30, 1, { tint: tint(x, z, i >> 1) }));
    if (F.carpet) this.e.scene.add((this.carpet = carpet(F.carpet, G)));
    F.balloons.forEach(([x, z, h], i) => {
      const y = G.height(x, z) + h;
      for (const type of ['balloon', 'basket'])
        this.spin.push({ kind: 'float', p: props.add(type, { x, y, z, dyn: true, s: 1.05 }), x, y, z, k: i });
    });
  }
  /** Farmhouses in the fields, and what stands around in the yard. */
  farms(baked) {
    for (const [x, z, yaw, kind] of baked.farms || []) {
      const c = Math.cos(yaw * D),
        s = Math.sin(yaw * D),
        K = this.kit(x, z);
      const at = (type, dx, dz, dy = 0, k = 1) => this.put(type, x + dx * c + dz * s, z - dx * s + dz * c, yaw + dy, k);
      at(K.farm, 0, 0);
      at('bale', -9, 9, 12);
      at('bale', -10.6, 7.6, -30);
      if (kind === 0) at('barrels', 5, 9.4, 14);
      if (kind === 1) at('crates', 4.6, 8.6, -12);
      if (kind === 2) at(K.table, 5, 9.6, 30);
      if (kind === 3) {
        at('bale', 9.6, 10, 50);
        at('barrels', 6.4, 8.8, 0);
      }
    }
  }
  /** The border: the noodle itself, stones beside it, and a sign wherever a road changes countries. */
  line(R, G) {
    const B = this.border;
    this.noodle = new Noodle(this.e, B, this.solids);
    const dry = (x, z) => G.waterAt(x, z) < G.terrain(x, z) - 0.2;
    const inTown = (q) => q.e && q.e.town && q.d < q.e.half + 60;
    let run = 60;
    const L = B.line;
    for (let i = 1; i < L.length; i++) {
      run += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
      if (run < 96) continue;
      const dx = L[i][0] - L[i - 1][0],
        dz = L[i][1] - L[i - 1][1],
        l = Math.hypot(dx, dz) || 1,
        x = L[i][0] + (dz / l) * 1.5,
        z = L[i][1] - (dx / l) * 1.5;
      if (Math.abs(x) > 4090 || Math.abs(z) > 4090 || !dry(x, z)) continue;
      const q = R.query(x, z, null, {});
      if (q.e && (q.d < q.e.half + 2 || inTown(q))) continue;
      const F = this.data.festival?.clear;
      if (F && Math.hypot(x - F[0], z - F[1]) < F[2]) continue;
      run = 0;
      // blue faces west, red faces east
      this.put('stone', x, z, Math.atan2(dx, dz) / D, 1);
    }
    /** Where roads change countries: { x, y, z, road, from, to } seen in the direction of the road. */
    this.crossings = [];
    const baked = this.e.entry.baked,
      trails = baked?.trails ? Object.values(decodeTrails(baked)) : [],
      inTheWay = (x, z) => trails.some((t) => t.some((p) => Math.hypot(p[0] - x, p[2] - z) < 11));
    for (const e of R.edges) {
      if (e.cls === 'runway' || e.town) continue;
      let was = B.side(e.x[0], e.z[0]);
      for (let i = 1; i < e.n; i++) {
        const now = B.side(e.x[i], e.z[i]);
        if (now === was) continue;
        this.crossings.push({ x: e.x[i], y: e.y[i], z: e.z[i], road: e.name, from: was, to: now });
        for (const sd of [1, -1]) {
          // on the right-hand side, a little before the line, facing whoever is about to cross it
          const to = sd > 0 ? now : was,
            s = e.s[i] - sd * 9;
          if (s < 4 || s > e.len - 4) continue;
          const p = R.at(e, s, {}),
            o = e.half + 2.3,
            x = p.x - p.tz * o * sd,
            z = p.z + p.tx * o * sd,
            q = R.query(x, z, p.y, {});
          if (e.br[p.i] || (q.e && q.d < q.e.half + 1)) continue;
          const y = G.height(x, z, p.y);
          if (Math.abs(y - p.y) > 2.2 || inTheWay(x, z)) continue;
          this.put(this.data.kit[to].welcome, x, z, Math.atan2(-p.tx * sd, -p.tz * sd) / D, 1, { y });
        }
        was = now;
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
        if (Math.abs(y - e.y[i]) > 1.6) continue;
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
  ferris(base) {
    const ring = this.props.add('wheelring', { x: base.x, y: base.y + 17, z: base.z, yaw: base.yaw, dyn: true });
    const cars = [];
    for (let i = 0; i < 16; i++) cars.push(this.props.add('gondola', { x: 0, y: 0, z: 0, yaw: base.yaw, dyn: true }));
    this.spin.push({ kind: 'ferris', ring, cars, base });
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
      } else {
        const a = this.t * 0.12;
        s.ring.roll = a;
        const c = Math.cos(b.yaw),
          n = Math.sin(b.yaw);
        s.cars.forEach((g, i) => {
          const k = a + (i / 16) * 6.2832;
          const x = Math.cos(k) * 14.5;
          g.x = b.x + x * c;
          g.z = b.z - x * n;
          g.y = b.y + 17 + Math.sin(k) * 14.5;
        });
      }
    }
    for (const m of this.machines) m.update(dt, eye, fx);
    this.lift?.update(dt, eye);
    this.noodle?.update(eye);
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
