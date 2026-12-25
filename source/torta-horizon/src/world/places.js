// Turns an entry's place data into props, lights, colliders and discoverable spots.
import { PROP_INFO } from '../render/props.js';
import { carpet } from '../render/carpet.js';
import * as THREE from 'three';
const D = Math.PI / 180;

export class Places {
  constructor(engine, props, towns, solids, places, baked) {
    this.e = engine;
    this.props = props;
    this.solids = solids;
    this.landmarks = [];
    this.boards = [];
    this.stands = [];
    this.spin = [];
    this.t = 0;
    const G = engine.ground,
      lights = [];
    const put = (type, x, z, yaw, s = 1, o = {}) => {
      const y = o.y ?? G.height(x, z, null);
      const p = props.add(type, { x, y, z, yaw: yaw * D, s, ...o });
      if (!o.ghost) this._solid(p);
      return p;
    };
    this.put = put;
    for (const l of places.landmarks) {
      const b = baked.landmarks[l.id];
      const [x, z, yaw] = b;
      let y = G.height(x, z);
      if (y < 0) y = -(l.sink || 0);
      else y -= l.sink || 0;
      const L = { ...l, x, y, z, yaw };
      this.landmarks.push(L);
      const c = Math.cos(yaw * D),
        s = Math.sin(yaw * D);
      for (const [type, dx, dz, dy, sc] of l.props || []) {
        const px = x + dx * c + dz * s,
          pz = z - dx * s + dz * c;
        const h = l.sink != null ? y : G.height(px, pz);
        put(type, px, pz, yaw + dy, sc, {
          y: h - ({ temple: 1.2, lighthouse: 0.5, dish: 0.4, kiosk: 0.35, hut: 0.1 }[type] || 0),
          key: l.id,
        });
        if (type === 'lighthouse') {
          lights.push([px, pz, 34, 1, 0.85, 0.55, 0.7]);
          this.beam = [px, h + 25, pz];
        }
        if (type === 'kiosk' || type === 'hut') lights.push([px, pz, 18, 1, 0.65, 0.3, 0.6]);
        if (type === 'temple') lights.push([px, pz, 44, 1, 0.5, 0.2, 0.5]);
        if (type === 'bigtorta') lights.push([px, pz, 30, 1, 0.72, 0.36, 1]);
      }
    }
    for (const [id, T] of Object.entries(towns.byId)) this.town(id, T, lights);
    const F = places.festival;
    if (F) {
      this.festival = F;
      for (const [type, x, z, yaw, s] of F.props) {
        let X = x,
          Z = z,
          Y = yaw;
        if (yaw === 'road') {
          const q = G.roads.query(x, z, null, {});
          if (q.e) {
            const p = G.roads.at(q.e, q.e.s[q.i] + q.t * (q.e.s[q.i + 1] - q.e.s[q.i]), {});
            X = p.x;
            Z = p.z;
            Y = Math.atan2(p.tx, p.tz) / D;
          }
        } else
          for (let k = 0; k < 24; k++) {
            const q = G.roads.query(X, Z, null, {});
            const need = (q.e ? q.e.half : 0) + 3.5 + (PROP_INFO[type]?.r || 1.5);
            if (!q.e || q.d > need) break;
            const m = q.lat >= 0 ? 1 : -1;
            X += -q.e.tz[q.i] * m * 2;
            Z += q.e.tx[q.i] * m * 2;
          }
        const p = put(type, X, Z, Y, s, { fest: 1 });
        if (type === 'wheelbase') this.ferris(p);
        if (type === 'tent') lights.push([X, Z, 15, 1, 0.7, 0.36, 0.75]);
        if (type === 'stand') lights.push([X, Z, 9, 1, 0.7, 0.35, 0.8]);
        if (type === 'stage') {
          for (const [a, r, g, b] of [
            [-9, 1, 0.35, 0.5],
            [0, 1, 0.75, 0.35],
            [9, 0.3, 0.85, 0.8],
          ])
            lights.push([X + a, Z - 13, 22, r, g, b, 0.95]);
          this.stage = [X, p.y, Z];
        }
        if (type === 'gate' || type === 'papel') lights.push([X, Z, 16, 1, 0.7, 0.4, 0.7]);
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
      if (F.carpet) engine.scene.add((this.carpet = carpet(F.carpet, G)));
      F.balloons.forEach(([x, z, h], i) => {
        const y = G.height(x, z) + h;
        for (const type of ['balloon', 'basket'])
          this.spin.push({ kind: 'float', p: props.add(type, { x, y, z, dyn: true, s: 1.05 }), x, y, z, k: i });
      });
    }
    for (const [x, z, yaw] of baked.boards) {
      const p = put('board', x, z, yaw, 1.15, { ghost: 1 });
      this.boards.push({ id: 'b' + this.boards.length, x, y: p.y, z, p, got: false });
    }
    for (const [x, z, yaw, name] of baked.stands) {
      const p = put('stand', x, z, yaw, 1.1);
      put('flag', x + Math.cos(yaw * D) * 3.4, z - Math.sin(yaw * D) * 3.4, yaw, 0.8, { tint: new THREE.Color('#f2b134') });
      lights.push([x, z, 13, 1, 0.72, 0.36, 0.95]);
      this.stands.push({ id: 's' + this.stands.length, name, x, y: p.y, z, yaw, p });
    }
    for (const [type, x, z, yaw, s] of baked.shore) put(type, x, z, yaw, s, { y: G.height(x, z) - (type === 'boat' ? 0.05 : 0) });
    this.chevrons();
    towns.addLights(lights);
    engine.systems.push(this);
  }
  town(id, T, lights) {
    const sp = T.spots;
    if (sp.church) {
      const [x, z, y, rot, size] = sp.church;
      const s = Math.min(1.12, size / 44);
      this.put('church', x, z, -rot / D, s, { y });
      lights.push([x, z, 30 * s, 1, 0.72, 0.4, 0.7]);
    }
    if (sp.plaza) {
      const [x, z, y] = sp.plaza;
      this.put('kiosk', x, z, 0, 0.92, { y: y - 0.02 });
      for (const [a, b] of [
        [17, 0],
        [-17, 0],
      ])
        this.put('fountain', x + a, z + b, 0, 1, { y: y - 0.02 });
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
        const yaw = Math.atan2(e.tz[i] * sd, -e.tx[i] * sd) / D;
        this.put('chevron', x, z, yaw + (k > 0 ? 180 : 0) + (k > 0 ? 180 : 0), 1, { y });
      }
    }
  }
  _solid(p) {
    const I = PROP_INFO[p.type];
    if (!I) return;
    const s = p.s,
      S = this.solids;
    p.solids = [];
    const y0 = p.y - 1,
      y1 = p.y + (I.h || 1) * s;
    if (I.knock) {
      p.solids.push(S.box(p.x, p.z, I.hx * s, 0.24 * s, -p.yaw, y0, y1, { knock: I.knock, prop: p }));
      return;
    }
    if (I.r) p.solids.push(S.circle(p.x, p.z, I.r * s, y0, y1, { prop: p }));
    for (const [bx, bz, hx, hz] of I.boxes || []) {
      const c = Math.cos(p.yaw),
        n = Math.sin(p.yaw);
      p.solids.push(
        S.box(p.x + (bx * c + bz * n) * s, p.z + (-bx * n + bz * c) * s, hx * s, hz * s, -p.yaw, y0, y1, { prop: p }),
      );
    }
    if (p.type === 'arch') {
      const c = Math.cos(p.yaw),
        n = Math.sin(p.yaw);
      for (const sd of [1, -1])
        S.circle(p.x + sd * 19.5 * s * c, p.z - sd * 19.5 * s * n, 7.8 * s, p.y - 8, p.y + 14 * s, { prop: p });
    }
  }
  ferris(base) {
    const ring = this.props.add('wheelring', { x: base.x, y: base.y + 17, z: base.z, yaw: base.yaw, dyn: true });
    const cars = [];
    for (let i = 0; i < 16; i++) cars.push(this.props.add('gondola', { x: 0, y: 0, z: 0, yaw: base.yaw, dyn: true }));
    this.spin.push({ kind: 'ferris', ring, cars, base });
  }
  update(dt, cam) {
    this.t += dt;
    for (const s of this.spin) {
      const b = s.base || s;
      if (Math.hypot(b.x - cam.position.x, b.z - cam.position.z) > 3400) continue;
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
  }
}
