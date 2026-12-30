// Loads an entry and wires engine, towns, props, cars, traffic and people into one drivable place.
import { Engine } from '../render/engine.js';
import { Towns } from '../render/towns.js';
import { Props } from '../render/props.js';
import { Places } from '../world/places.js';
import { borderOf } from '../world/border.js';
import { Colliders } from '../world/colliders.js';
import { loadModels } from '../render/models.js';
import { CarAssets, CarView } from '../render/cars.js';
import { Fx } from '../render/fx.js';
import { People } from '../render/people.js';
import { Sim } from './sim.js';
import { Traffic } from './traffic.js';
import { Cam } from './camera.js';
import { deriveSpec } from '../vehicle/physics.js';
import { U } from '../render/shared.js';
import { rng, damp } from '../core/math.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export class World {
  static async load(canvas, entry, gfx, progress = () => {}) {
    const w = new World();
    w.entry = entry;
    const E = (w.engine = new Engine(canvas, entry, gfx));
    const models = Promise.all([loadModels(entry.assets.cars), loadModels(entry.assets.props), loadModels(entry.assets.people)]);
    models.catch(() => {});
    await E.load((p, m) => progress(p * 0.8, m));
    progress(0.82, 'Opening the shutters');
    w.towns = new Towns(E);
    const [cars, props, people] = await models;
    progress(0.88, 'Polishing the fenders');
    await wait(0);
    w.assets = new CarAssets(cars, people, E.q);
    w.view = new CarView(E, w.assets);
    w.fx = new Fx(E);
    w.view.flares = w.fx.flares;
    while (!w.towns.ready) await wait(8);
    progress(0.93, 'Laying the long table');
    await wait(0);
    const S = (w.solids = new Colliders());
    for (const [x, z, hx, hz, rot, y0, y1, pole] of w.towns.colliders)
      pole ? S.circle(x, z, hx, y0, y1) : S.box(x, z, hx, hz, rot, y0, y1);
    for (const [x0, z0, x1, z1, y0, y1] of E.walls) S.wall(x0, z0, x1, z1, y0, y1);
    w.props = new Props(E, props);
    w.places = new Places(E, w.props, w.towns, S, entry.places, entry.placesBaked);
    w.sim = new Sim({ ground: E.ground, solids: S, plants: E.plants, props: w.props, view: w.view, fx: w.fx });
    w.sim.cam = E.camera;
    w.places.fx = w.fx;
    w.sim.movers = w.places.machines.map((m) => m.box);
    w.cam = new Cam(E.camera, E.ground, w.view);
    w.cam.solids = S;
    const parked = w.towns.list.flatMap((t) => t.spots.parked);
    // the car meet by the festival entrance: [x, z, yaw, car, livery]
    for (const [x, z, yaw, id, team] of entry.places.festival?.cars || []) {
      const c = entry.cars.find((q) => q.id === id);
      if (c)
        parked.push([
          x,
          z,
          (yaw * Math.PI) / 180,
          { model: c.model, mass: c.phys.mass, paints: c.paints.slice(0, 1), look: { wrap: team ?? -1, dirt: 0, hero: false } },
        ]);
    }
    w.traffic = new Traffic({
      roads: E.roads,
      ground: E.ground,
      view: w.view,
      assets: w.assets,
      roster: entry.traffic,
      parked,
      count: E.q.traffic,
      fx: w.fx,
    });
    w.sim.traffic = w.traffic;
    w.traffic.border = borderOf(entry.region);
    w.people = new People(E, people);
    for (const t of w.towns.list) w.people.addPaths(t.id, t.paths, t.y + 0.14);
    const F = entry.places.festival;
    if (F?.walks) w.people.addPaths('festival', F.walks, E.ground.height(F.x, F.z));
    w._crowds();
    w.carById = Object.fromEntries(entry.cars.map((c) => [c.id, c]));
    progress(0.97, 'Tuning the accordion');
    return w;
  }
  /** The festival audience: rows in front of the stage and small groups around the stands. */
  _crowds() {
    const P = this.places,
      G = this.engine.ground,
      R = rng(41);
    const L = [];
    if (P.stage) {
      const [sx, , sz] = P.stage;
      for (let i = 0; i < 150; i++) {
        const x = sx + R.range(-17, 17),
          z = sz - 11 - Math.pow(R(), 1.3) * 24;
        L.push({
          x,
          z,
          y: G.height(x, z),
          yaw: Math.atan2(sx - x, sz - z) + R.range(-0.3, 0.3),
          act: R() < 0.55 ? 2 : R() < 0.5 ? 1 : 0,
        });
      }
    }
    this.people.addCrowd(L);
    // lunch: guests on both benches of the long table, in groups short enough to be left out when they are far away
    const T = P.festival?.table;
    if (T)
      for (let a = T.z0; a < T.z1; a += 36) {
        const seats = [];
        for (let z = a + 0.5; z < Math.min(T.z1, a + 36); z++)
          for (const s of [1, -1]) {
            if (R() < 0.2) continue;
            const x = T.x + s * 1.6;
            seats.push({ x, z, y: G.height(x, z), yaw: (-s * Math.PI) / 2, act: R() < 0.2 ? 5 : 4 });
          }
        this.people.addCrowd(R.shuffle(seats));
      }
    const M = [];
    // nobody stands in the middle of the avenue
    const c = P.festival?.carpet,
      road = (x, z) => {
        if (!c) return false;
        const a = (c[2] * Math.PI) / 180;
        return Math.abs(-(x - c[0]) * Math.cos(a) + (z - c[1]) * Math.sin(a)) < 11;
      };
    for (const p of this.props.all)
      if (p.fest && (p.type === 'stand' || p.type === 'tent'))
        for (let i = 0; i < 5; i++) {
          const a = R() * 6.28,
            d = R.range(p.type === 'tent' ? 5.4 : 2.6, 8);
          const x = p.x + Math.sin(a) * d,
            z = p.z + Math.cos(a) * d;
          if (road(x, z)) continue;
          M.push({ x, z, y: G.height(x, z), yaw: R() * 6.28, act: R() < 0.15 ? 1 : 0 });
        }
    this.people.addCrowd(M);
  }
  /** `snow`: the crew has swapped the road tires for snow tires. */
  spec(rec, snow = false) {
    const car = this.carById[rec.id];
    return deriveSpec(car, { upgrades: rec.upgrades, tune: snow ? { ...rec.tune, tireType: 'snow' } : rec.tune });
  }
  /** Moves the camera somewhere new and waits until the surroundings are in place. */
  async settle(x, z, y = null) {
    const c = this.engine.camera;
    c.position.set(x, (y ?? this.engine.ground.height(x, z)) + 3, z);
    c.updateMatrixWorld();
    await this.engine.settle(c);
    this.towns.settle(c);
    this.props.dirty = true;
    U.uFogY.value = Math.max(0, this.engine.ground.height(x, z));
  }
  /** One frame of the living world. `slow` scales time for photo mode and pauses. */
  update(dt, realDt = dt) {
    const E = this.engine,
      S = this.sim;
    S.wetness = U.uWet.value;
    S.rain = U.uRain.value;
    S.wind = E.sky.wind;
    if (dt > 0) {
      this.traffic.lights = this.lights = damp(
        this.lights ?? 0,
        U.uNight.value > 0.25 || U.uRain.value > 0.4 || U.uFog.value.w > 0.4 ? 1 : 0,
        4,
        dt,
      );
      this.traffic.wet = S.wetness;
      S.step(dt);
      this.traffic.update(dt, E.camera, S);
      const T = this.people.threats;
      T.length = 0;
      for (const c of S.cars) T.push(c.veh);
      for (const c of this.traffic.cars) if (c.state === 'loose') T.push(c.b);
    }
    if (this.follow) this.follow(realDt);
    const p = this.player?.veh;
    if (p) U.uPlayer.value.set(p.x, p.y, p.z, 1);
    const eye = E.camera.position;
    U.uFogY.value = damp(U.uFogY.value, Math.max(0, E.ground.height(eye.x, eye.z)), 0.7, realDt);
    E.update(dt, realDt);
    E.render();
  }
}
