// Turns an entry's place data into props, lights, colliders, moving machines and discoverable spots.
import { PROP_INFO } from '../render/props.js';
import { carpet } from '../render/carpet.js';
import { KIND } from '../render/fx.js';
import { Train, Lift, Gate } from './movers.js';
import * as THREE from 'three';
const D = Math.PI / 180;
/** How far a prop is sunk into the ground so that uneven terrain never shows a gap under it. */
const SINK = {
  nightcap: 0.3,
  headframe: 0.3,
  lodge: 0.2,
  gus: 0.15,
  silos: 0.1,
  barn: 0.25,
  shed: 0.15,
  bigtable: 0.4,
  depot: 0.12,
  turbine: 0.2,
  kettle: 0.15,
  moose: 0.3,
  ghosthut: 0.2,
  watertower: 0.15,
  icehut: 0.02,
};
/** Lamps some props bring along: [dx, dz, radius, r, g, b, strength]. */
const GLOW = {
  stand: [0, 1.6, 9, 1, 0.68, 0.32, 0.8],
  tent: [0, 0, 15, 1, 0.72, 0.38, 0.75],
  kiosk: [0, 0, 18, 1, 0.68, 0.34, 0.6],
  fountain: [0, 0, 16, 1, 0.5, 0.18, 0.95],
  gate: [0, 0, 16, 1, 0.7, 0.4, 0.7],
  bulbs: [0, 0, 16, 1, 0.7, 0.4, 0.7],
  church: [0, 13, 22, 1, 0.74, 0.42, 0.6],
  nightcap: [-6, 5, 16, 1, 0.6, 0.3, 0.6],
  kettle: [0, 0, 18, 1, 0.55, 0.25, 0.5],
  nickel: [0, 4, 12, 0.9, 0.95, 1, 0.8],
  mare: [0, 3, 17, 1, 0.3, 0.22, 1],
  lodge: [0, 12, 34, 1, 0.66, 0.34, 0.9],
  lastslice: [0, 6, 26, 1, 0.55, 0.22, 1],
  gstation: [0, 5, 16, 1, 0.8, 0.5, 0.8],
  icehut: [2.4, 0, 8, 1, 0.66, 0.3, 0.7],
  barn: [2.6, 10, 12, 1, 0.72, 0.36, 0.6],
  depot: [0, 6, 18, 1, 0.74, 0.4, 0.8],
  gus: [0, 4, 24, 0.9, 1, 0.7, 0.4],
};

export class Places {
  constructor(engine, props, towns, solids, places, baked) {
    this.e = engine;
    this.props = props;
    this.solids = solids;
    this.data = places;
    this.landmarks = [];
    this.boards = [];
    this.stands = [];
    this.spin = [];
    this.vents = [];
    this.gates = [];
    this.finds = [];
    this.signals = [];
    this.t = 0;
    const G = engine.ground,
      R = engine.roads,
      lights = [];
    const put = (type, x, z, yaw, s = 1, o = {}) => {
      const y = (o.y ?? G.height(x, z, null)) - (SINK[type] || 0) * s;
      const p = props.add(type, { ...o, x, y, z, yaw: yaw * D, s });
      if (!o.ghost) this._solid(p);
      const g = GLOW[type];
      if (g) {
        const c = Math.cos(p.yaw),
          n = Math.sin(p.yaw);
        lights.push([x + (g[0] * c + g[1] * n) * s, z + (-g[0] * n + g[1] * c) * s, g[2] * s, g[3], g[4], g[5], g[6]]);
      }
      if (type === 'turbine')
        this.spin.push({ kind: 'rotor', p: props.add('rotor', { dyn: true, yaw: p.yaw }), base: p, k: this.spin.length });
      if (type === 'kettle')
        this.vents.push({ x: x + 4.6 * Math.cos(p.yaw), y: y + 7.4, z: z - 4.6 * Math.sin(p.yaw), rate: 7, size: 1.7 });
      if (type === 'lodge')
        this.vents.push({ x: x + 6 * Math.cos(p.yaw), y: y + 19, z: z - 6 * Math.sin(p.yaw), rate: 3, size: 1.2 });
      if (type === 'lastslice') this.vents.push({ x, y: y + 12.6, z, rate: 5, size: 1.3 });
      return p;
    };
    this.put = put;
    for (const l of places.landmarks) {
      const b = baked.landmarks[l.id];
      const [x, z, yaw] = b;
      const y = G.height(x, z) - (l.sink || 0);
      const L = { ...l, x, y, z, yaw };
      this.landmarks.push(L);
      const c = Math.cos(yaw * D),
        s = Math.sin(yaw * D);
      for (const [type, dx, dz, dy, sc] of l.props || []) {
        const px = x + dx * c + dz * s,
          pz = z - dx * s + dz * c;
        put(type, px, pz, yaw + dy, sc, { y: l.sink != null ? y : G.height(px, pz), key: l.id });
      }
    }
    for (const [id, T] of Object.entries(towns.byId)) this.town(id, T);
    const F = places.festival;
    if (F) this.fair(F, lights);
    for (const [x, z, yaw] of baked.boards) {
      const p = put('board', x, z, yaw, 1.15, { ghost: 1 });
      this.boards.push({ id: 'b' + this.boards.length, x, y: p.y, z, p, got: false });
    }
    for (const [x, z, yaw, name] of baked.stands) {
      const p = put('stand', x, z, yaw, 1.05);
      put('flag', x + Math.cos(yaw * D) * 5, z - Math.sin(yaw * D) * 5, yaw, 0.8, { tint: new THREE.Color('#b8402c') });
      put('table', x + Math.cos(yaw * D) * -5.6, z - Math.sin(yaw * D) * -5.6, yaw + 20);
      this.stands.push({ id: 's' + this.stands.length, name, x, y: p.y, z, yaw, p });
      this.vents.push({ x: x + 1.2 * Math.cos(yaw * D), y: p.y + 3.6, z: z - 1.2 * Math.sin(yaw * D), rate: 1.6, size: 0.6 });
    }
    this.farms(baked);
    for (const [x, z, yaw] of baked.billboards || []) put('billboard', x, z, yaw, 1);
    if (places.rail) this.railway(places.rail, baked, R, G);
    if (places.lift) this.lift = new Lift(this, places.lift, G, engine);
    for (const g of places.gates || []) this.gates.push(new Gate(this, g, R, G));
    for (const f of places.finds || []) {
      const [x, z, yaw] = baked.finds[f.id],
        c = Math.cos(yaw * D),
        s = Math.sin(yaw * D);
      put(f.house, x, z, yaw, 1);
      // the car waits in front of the open door, under its tarp
      const d = f.house === 'barn' ? 12.2 : 8,
        o = f.house === 'barn' ? 0 : 0,
        tx = x + s * d + c * o,
        tz = z + c * d - s * o,
        y = G.height(tx, tz);
      const tarp = props.add('tarp', { x: tx, y: y - 0.02, z: tz, yaw: yaw * D, s: 1.06 });
      this.finds.push({ ...f, x: tx, y, z: tz, yaw: yaw * D, tarp, got: false, fly: 0 });
    }
    this.chevrons();
    towns.addLights(lights);
    engine.systems.push(this);
  }
  town(id, T) {
    const sp = T.spots;
    if (sp.church) {
      const [x, z, y, rot, size] = sp.church;
      this.put('church', x, z, -rot / D, Math.min(1.15, size / 27), { y });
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
          Y = Math.atan2(p.tx, p.tz) / D;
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
          [-9, 1, 0.45, 0.25],
          [0, 1, 0.75, 0.35],
          [9, 0.4, 0.75, 1],
        ])
          lights.push([X + a * c - 13 * n, Z - a * n - 13 * c, 22, r, g, b, 0.95]);
        this.stage = [X, p.y, Z];
      }
    }
    const [fx, fz, fr, n] = F.flags.ring;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        x = fx + Math.cos(a) * fr,
        z = fz + Math.sin(a) * fr * 0.8;
      const q = G.roads.query(x, z, null, {});
      if (q.e && q.d < q.e.half + 2.5) continue;
      put('flag', x, z, 30, 1.15, { tint: new THREE.Color(F.flags.colors[i % F.flags.colors.length]) });
    }
    (F.flags.at || []).forEach(([x, z], i) =>
      put('flag', x, z, 30, 1, { tint: new THREE.Color(F.flags.colors[(i >> 1) % F.flags.colors.length]) }),
    );
    if (F.carpet) this.e.scene.add((this.carpet = carpet(F.carpet, G)));
    F.balloons.forEach(([x, z, h], i) => {
      const y = G.height(x, z) + h;
      for (const type of ['balloon', 'basket'])
        this.spin.push({ kind: 'float', p: props.add(type, { x, y, z, dyn: true, s: 1.05 }), x, y, z, k: i });
    });
  }
  /** Farmyards beside the plains roads, and the fences that go with them. */
  farms(baked) {
    const { put } = this;
    for (const [x, z, yaw, kind] of baked.farms || []) {
      const c = Math.cos(yaw * D),
        s = Math.sin(yaw * D),
        at = (type, dx, dz, dy = 0, k = 1) => put(type, x + dx * c + dz * s, z - dx * s + dz * c, yaw + dy, k);
      at('barn', 0, 0);
      at('bale', -8, 7, 12);
      at('bale', -9.4, 5.4, -30);
      if (kind === 0) at('watertower', -15, -6, 0, 0.7);
      if (kind === 1) at('silos', 20, -10, 20, 0.52);
      if (kind === 2) {
        at('pumpkins', 7, 10, 0);
        at('pumpkins', 9, 12, 80);
        at('table', 5, 13, 30);
      }
      if (kind === 3) {
        at('bale', 9, 11, 50);
        at('watertower', 17, 6, 30, 0.6);
      }
    }
    for (const [x, z, yaw] of baked.fences || []) put('fence', x, z, yaw);
  }
  /** Track side: stations, level crossings with flashing lights, and the train itself. */
  railway(rail, baked, R, G) {
    for (const [x, z, yaw, id, d] of (baked.stations || []).filter(Boolean)) {
      const e = R.edges.find((q) => q.id === id);
      this.put('depot', x, z, yaw, 1, { y: R.at(e, d, {}).y });
    }
    this.train = new Train(this, rail, R, baked.stations || []);
    for (const e of R.edges) {
      if (e.cls === 'rail' || e.cls === 'runway' || e.town) continue;
      for (const c of R.crossings || []) {
        const [cx, cz] = c;
        for (let i = 1; i < e.n; i++) {
          if (Math.hypot(e.x[i] - cx, e.z[i] - cz) > 3) continue;
          const s0 = e.s[i],
            track = this.train.track.nearest(cx, cz).s,
            sig = { x: cx, z: cz, y: e.y[i], e, s: s0, track, on: false, posts: [] };
          for (const sd of [1, -1]) {
            // one signal on the right-hand side of each approach
            const p = R.at(e, s0 - sd * 8.5, {}),
              o = e.half + 1.3,
              x = p.x - p.tz * o * sd,
              z = p.z + p.tx * o * sd;
            sig.posts.push(
              this.put('crossing', x, z, Math.atan2(-p.tx * sd, -p.tz * sd) / D, 1, {
                y: Math.max(G.height(x, z, p.y), p.y - 0.5),
              }),
            );
          }
          this.signals.push(sig);
          break;
        }
      }
    }
  }
  /** Warning boards on the outside of sharp bends. */
  chevrons() {
    const R = this.e.roads,
      G = this.e.ground;
    for (const e of R.edges) {
      if (e.town || e.cls === 'runway' || e.cls === 'rail') continue;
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
        this.put('chevron', x, z, Math.atan2(e.tz[i] * sd, -e.tx[i] * sd) / D, 1, { y });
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
  /** Opens or shuts the road gates. `beaten` holds the ids of the champions who have been beaten. */
  setGates(beaten, all = false, now = true) {
    for (const g of this.gates) if (g.open !== (all || beaten.has(g.by)) || now) g.set(all || beaten.has(g.by), now);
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
        if (far > 6000) continue;
        const c = Math.cos(b.yaw),
          n = Math.sin(b.yaw);
        s.p.x = b.x + 2.9 * n * b.s;
        s.p.z = b.z + 2.9 * c * b.s;
        s.p.y = b.y + 35 * b.s;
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
    this.train?.update(dt, eye, fx);
    this.lift?.update(dt, eye);
    for (const g of this.gates) g.update(dt, eye, fx, this.t);
    for (const s of this.signals) {
      const eta = this.train.eta(s.track);
      s.on = eta < 9;
      s.busy = eta < 5.5;
      const d = Math.hypot(s.x - eye.x, s.z - eye.z);
      if (s.on && !s.was && d < 900) this.train.whistle();
      s.was = s.on;
      if (s.on && fx && d < 600)
        s.posts.forEach((p) => {
          const c = Math.cos(p.yaw),
            n = Math.sin(p.yaw),
            sd = Math.floor(this.t * 2.2) % 2 ? 0.55 : -0.55;
          fx.flares.push(p.x + sd * c + 0.35 * n, p.y + 2.55, p.z - sd * n + 0.35 * c, 1, 0.1, 0.05, 1.1, 1.4, n, 0, c);
        });
    }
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
