// Streaming benchmark: drives a loop across the region by itself and reports frame times.
import { Driver, AI_ASSISTS } from './driver.js';
import { TIPS, newCar } from './store.js';
import { h } from '../ui/dom.js';
const LAP =
  'fest aeroN dunesJ sbW sbE salarS salarN ears puenteB puenteA canyonN colorada highDesert rimJ passTop nubarron.e nubarron.w northPass musgo hojaverde.e hojaverde.w jungleW capeJ velamar.n velamar.e valleyW candelina.w candelina.s fest'.split(
    ' ',
  );
/** Summary of a list of frame times in milliseconds. */
export function summary(ms) {
  const s = [...ms].sort((a, b) => a - b),
    n = s.length,
    at = (p) => s[Math.min(n - 1, Math.floor(n * p))];
  return {
    frames: n,
    average: s.reduce((a, b) => a + b, 0) / n,
    median: at(0.5),
    p95: at(0.95),
    p99: at(0.99),
    worst: s[n - 1],
    over33: s.filter((v) => v > 33.4).length,
  };
}
const LINE = (F) =>
  `${F.average.toFixed(1)} ms average, ${F.p99.toFixed(1)} ms at the 99th percentile, ${F.worst.toFixed(1)} ms worst`;
/**
 * Drives the lap and measures. Normally it runs in real time. With `fixed` it steps 1/60 s per frame however long a frame takes,
 * which gives comparable script times on machines that cannot draw the game at full speed. `draw: false` goes one step further and
 * skips the draw calls themselves; everything else, uploads included, still happens.
 */
export async function bench(game, { route = LAP, seconds = 150, car = 'grantour', fixed = false, draw = true } = {}) {
  if (!game.store.p) game.store.create();
  const w = game.w,
    E = w.engine;
  if (!game.p.cars.length) {
    game.p.cars.push(newCar(game.entry.cars.find((c) => c.id === car) || game.entry.cars[0]));
    game.p.car = game.p.cars[0].uid;
  }
  game.store.save = () => true;
  game.p.hints.done = TIPS;
  const ids = route.filter((n) => E.roads.nodes.has(n));
  const pts = E.roads.route(ids.length > 1 ? ids : game.entry.events[0].route);
  const a = pts[2],
    b = pts[4];
  game.p.pos = { x: a.x, y: a.y + 1, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
  await game.enter();
  const P = w.player;
  Object.assign(P.veh.assists, AI_ASSISTS);
  P.veh.damageScale = 0;
  P.driver = new Driver(P.veh, { pts, closed: false }, { skill: 0.95 });
  const wall = [],
    script = [],
    stream = [],
    sim = [];
  let last = 0,
    hole = 1e9,
    calls = 0,
    tris = 0,
    top = 0,
    km = 0,
    chunks0 = E.stats.chunks;
  if (!draw) {
    const gl = E.renderer.getContext();
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) gl[k] = () => {};
  }
  const f0 = game.frame.bind(game);
  const step = (dt) => {
    const O = [...w.sim.cars.map((c) => c.veh), ...w.traffic.cars.map((c) => c.b)];
    Object.assign(P.input, P.driver.update(Math.max(dt, 1e-3), O));
    if (P.driver.needsReset) {
      const q = P.driver.trk.at(P.driver.s + 4);
      w.sim.place(P, q.x, q.z, Math.atan2(q.tx, q.tz), q.y);
      P.driver.hint = null;
      P.driver.backs = P.driver.stuck = 0;
    }
    const t = performance.now();
    f0(dt);
    const e = performance.now();
    script.push(e - t);
    stream.push(E.stats.load);
    if (last) wall.push(t - last);
    last = t;
    sim.push(dt);
    km += (P.veh.speed * dt) / 1000;
    top = Math.max(top, P.veh.speed);
    if (E.queue.length) hole = Math.min(hole, E.queue[0][0]); // nearest piece of scenery that is still missing
    calls = Math.max(calls, E.renderer.info.render.calls);
    tris = Math.max(tris, E.renderer.info.render.triangles);
  };
  if (fixed) {
    game.manual = true;
    game.loop = () => {};
    const n = seconds * 60;
    const ch = new MessageChannel();
    for (let i = 0; i < n; i++) {
      step(1 / 60);
      await new Promise((r) => {
        ch.port1.onmessage = r;
        ch.port2.postMessage(0);
      });
    }
  } else {
    game.frame = step;
    await new Promise((r) => setTimeout(r, seconds * 1000));
    game.frame = f0;
  }
  P.driver = null;
  const cut = (l) => summary(l.slice(30));
  const r = {
    mode: (fixed ? 'fixed step' : 'real time') + (draw ? '' : ', draw calls skipped'),
    preset: game.loadedPreset,
    resolution: [E.post.rt.width, E.post.rt.height],
    gpu: game.gpu,
    frame: cut(wall),
    script: cut(script),
    streaming: cut(stream),
    chunks: E.stats.chunks - chunks0,
    nearestMissing: hole > 1e8 ? null : Math.round(hole),
    drawCalls: calls,
    triangles: tris,
    km: +km.toFixed(1),
    topSpeed: Math.round(top * 3.6),
    seconds: Math.round(sim.reduce((q, v) => q + v, 0)),
  };
  console.log('bench ' + JSON.stringify(r));
  const rows = [
    ['Graphics', game.gpu],
    ['Preset', `${r.preset}, ${r.resolution.join(' × ')}`],
    ['Drive', `${r.km} km in ${r.seconds} s, up to ${r.topSpeed} km/h`],
    fixed ? null : ['Frame time', `${LINE(r.frame)} (${Math.round(1000 / r.frame.average)} fps)`],
    fixed ? null : ['Frames slower than 33 ms', `${r.frame.over33} of ${r.frame.frames}`],
    ['Script time', LINE(r.script)],
    ['World streaming', `${LINE(r.streaming)}, ${r.chunks} chunks loaded`],
    ['Busiest view', `${r.drawCalls} draw calls, ${(r.triangles / 1e6).toFixed(2)} million triangles`],
  ].filter(Boolean);
  game.ui.dialog({
    title: 'Benchmark',
    color: 'var(--cobalto)',
    wide: true,
    body: h(
      'dl',
      { class: 'kv' },
      rows.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]),
    ),
    actions: [{ label: 'Close' }],
  });
  return r;
}
