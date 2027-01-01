// Loads an entry and wires engine, towns, props, cars, traffic and people into one drivable place.
import { Engine } from '../render/engine.js';
import { Towns } from '../render/towns.js';
import { Props } from '../render/props.js';
import { Places } from '../world/places.js';
import { Parts } from '../world/parts.js';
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
    progress(0.82, 'Untangling the fly strips');
    w.towns = new Towns(E);
    const [cars, props, people] = await models;
    progress(0.88, 'Hosing the dust off the utes');
    await wait(0);
    w.assets = new CarAssets(cars, people, E.q);
    w.view = new CarView(E, w.assets);
    w.fx = new Fx(E);
    w.view.flares = w.fx.flares;
    while (!w.towns.ready) await wait(8);
    progress(0.93, 'Counting the emus');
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
    w.sim.movers = w.places.machines.flatMap((m) => m.boxes);
    w.places.machines.forEach((m) => (m.fx = w.fx));
    w.cam = new Cam(E.camera, E.ground, w.view);
    w.cam.solids = S;
    const parked = w.towns.list.flatMap((t) => t.spots.parked);
    // the car meet by the festival entrance: [x, z, yaw, car, livery]
    for (const [x, z, yaw, id, team] of w.places.fair?.cars || []) {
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
    w.traffic.parts = new Parts(entry.region);
    w.traffic.hand = entry.region.drive === 'left' ? -1 : 1;
    w.people = new People(E, people);
    for (const t of w.towns.list) w.people.addPaths(t.id, t.paths, t.y + 0.14);
    if (w.places.fair) w.people.addPaths('fair', w.places.fair.walks, w.places.fair.y);
    w._crowds();
    // the fair is full, and the animals look up when a car comes
    const F = entry.places.festival;
    w.people.busy = (x, z) => (Math.hypot(x - F.x, z - F.z) < 290 ? 3 : 1);
    if (w.places.wildlife) w.places.wildlife.threats = w.people.threats;
    w.carById = Object.fromEntries(entry.cars.map((c) => [c.id, c]));
    progress(0.97, 'Turning on the pie warmer');
    return w;
  }
  /** Everybody at the fair who stands, sits or dances on the spot. */
  _crowds() {
    for (const L of this.places.fair?.crowds || []) this.people.addCrowd(L);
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
