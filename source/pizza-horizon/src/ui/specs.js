// The plate under a car in the showroom: name, Heat and performance measured by a quick test drive of its physics.
import { h } from './dom.js';
import { ratingOf } from '../game/economy.js';
import { deriveSpec } from '../vehicle/physics.js';
import { testDrive } from '../game/testdrive.js';

const c01 = (v) => Math.max(0.02, Math.min(1, v));
/** label, share of the bar, text, is a bigger number better? */
const ROWS = (mph) => [
  ['Top speed', (t) => t.top / 115, (t) => `${Math.round(t.top * (mph ? 2.237 : 3.6))} ${mph ? 'mph' : 'km/h'}`],
  [mph ? '0 to 62' : '0 to 100', (t) => 1 - (t.t100 - 2) / 14, (t) => `${t.t100.toFixed(1)} s`],
  ['Braking', (t) => 1 - (t.stop - 24) / 30, (t) => `${Math.round(t.stop)} m`],
  ['Cornering', (t) => (t.lat - 0.75) / 0.85, (t) => `${t.lat.toFixed(2)} g`],
  ['Off-road', (t) => t.off, (t) => `${Math.round(t.off * 100)}`],
];
/** `next` is the same car after a change; the plate then shows what the change would do. */
export function specPlate(hub, car, rec, next = null) {
  const A = testDrive(deriveSpec(car, rec)),
    B = next ? testDrive(deriveSpec(car, next)) : A,
    r0 = ratingOf(car, rec),
    r1 = next ? ratingOf(car, next) : r0;
  return h(
    'div',
    { class: 'plate' },
    h(
      'div',
      { class: 'head' },
      h('h2', {}, `${car.maker} ${car.name}`),
      h('span', { class: 'grow' }, `${car.kind}, ${car.year}`),
      hub.heat(car, next || rec),
      r1 !== r0 ? h('span', { class: `was ${r1 > r0 ? 'up' : 'down'} num` }, `from ${r0}`) : null,
    ),
    h(
      'div',
      { class: 'gauges' },
      ROWS(hub.g.settings.view.units === 'mph').map(([name, share, text]) => {
        const a = c01(share(A)),
          b = c01(share(B)),
          moved = text(A) !== text(B);
        return h(
          'div',
          {},
          h('span', {}, name),
          h('b', { class: 'num' }, text(B)),
          h(
            'div',
            { class: 'bar' },
            h('i', { style: `width:${Math.min(a, b) * 100}%` }),
            moved
              ? h('u', { class: b < a ? 'neg' : '', style: `left:${Math.min(a, b) * 100}%;width:${Math.abs(b - a) * 100}%` })
              : null,
          ),
          h('small', { class: `num was ${b > a ? 'up' : 'down'}` }, moved ? `from ${text(A)}` : ''),
        );
      }),
    ),
  );
}
