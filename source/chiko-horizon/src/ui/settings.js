// Settings: graphics, driving, controls, sound, accessibility and the save file.
import { h, btn, clear, field, range, seg, toggle } from './dom.js';
import { PRESETS } from '../render/quality.js';
import { ACTIONS, keyName, padName } from '../game/input.js';
import { CAMERAS, cameraId } from '../game/camera.js';
import { DIFFICULTY } from '../game/economy.js';
import { SLUG } from '../brand.js';
import { saveFile } from './savefile.js';
import LICENSES from '../../LICENSES.md?raw';

/** The license texts as plain text, without the Markdown marks. */
const LEGAL = LICENSES.slice(LICENSES.indexOf('### three.js'))
  .replace(/^#+ /gm, '')
  .replace(/^```\n/gm, '');

const SUBS = [
  ['gfx', 'Graphics'],
  ['drive', 'Driving'],
  ['keys', 'Controls'],
  ['audio', 'Sound'],
  ['access', 'Accessibility'],
  ['save', 'Save file'],
];
const opt = (o) => Object.entries(o).map(([id, name]) => ({ id, name }));
export class SettingsView {
  constructor(hub) {
    this.hub = hub;
    this.g = hub.g;
    this.tab = 'gfx';
  }
  draw(room) {
    this.room = room;
    clear(room);
    const col = h('div', { class: 'col grow' });
    const nav = h(
      'div',
      { class: 'items', role: 'tablist', 'aria-label': 'Settings', style: 'flex:0 0 13rem' },
      SUBS.map(([k, n]) =>
        h(
          'button',
          {
            class: 'item',
            type: 'button',
            role: 'tab',
            'aria-selected': String(k === this.tab),
            onclick: () => {
              this.tab = k;
              this.draw(room);
              room.querySelector('[role="tab"][aria-selected="true"]').focus();
            },
          },
          h('b', {}, n),
        ),
      ),
    );
    this.box = h('div', { class: 'scroll grow plain', style: 'max-width:46rem' });
    col.append(this.box);
    room.append(nav, col);
    this[`_${this.tab}`](this.box);
    if (!room.contains(document.activeElement))
      requestAnimationFrame(() => nav.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true }));
  }
  redraw() {
    const s = this.box.scrollTop;
    clear(this.box);
    this[`_${this.tab}`](this.box);
    this.box.scrollTop = s;
  }
  ch(part) {
    this.g.applySettings(part);
  }
  _gfx(b) {
    const S = this.g.settings.gfx,
      G = this.g;
    const cur = S.preset === 'auto' ? G.autoPreset : S.preset;
    const q = { ...PRESETS[cur], ...S.custom };
    const set = (k, v) => {
      S.custom = { ...S.custom, [k]: v };
      this.ch('gfx');
    };
    b.append(
      field(
        'Preset',
        seg(
          [{ id: 'auto', name: 'Automatic' }, ...Object.entries(PRESETS).map(([id, p]) => ({ id, name: p.label }))],
          S.preset,
          (v) => {
            S.preset = v;
            S.custom = {};
            this.ch('gfx');
            this.redraw();
          },
          'Preset',
        ),
        S.preset === 'auto'
          ? `Chosen for this computer: ${PRESETS[cur].label}`
          : 'Low suits older laptops, Ultra wants a strong graphics card',
      ),
    );
    if (G.needsReload())
      b.append(
        h(
          'div',
          {
            class: 'row',
            style:
              'background:var(--batter);color:var(--ink);border-radius:.3rem;padding:.6rem .9rem;margin:.6rem 0;font-weight:600',
          },
          h('span', { class: 'grow' }, 'Textures and plant detail change after a restart. Everything else has changed already.'),
          btn(
            'Restart now',
            () => {
              G.store.save();
              location.reload();
            },
            { cls: 'small cal' },
          ),
        ),
      );
    b.append(
      field(
        'Keep it smooth',
        toggle(
          S.autoScale,
          (v) => {
            S.autoScale = v;
            this.ch('gfx');
          },
          'Keep it smooth',
        ),
        'Lowers the resolution for a moment when the picture starts to stutter',
      ),
      field('Resolution', range(q.res, { min: 0.5, max: 1, step: 0.05, label: 'Resolution', on: (v) => set('res', v) })),
      field(
        'Sharp screens',
        seg(
          [
            { id: 1, name: 'Standard' },
            { id: 1.5, name: 'Sharper' },
            { id: 2, name: 'Full' },
          ],
          S.dpr,
          (v) => {
            S.dpr = v;
            this.ch('gfx');
          },
          'Sharp screens',
        ),
        'Uses more pixels on high-density displays',
      ),
      field(
        'Smooth edges',
        seg(
          [
            { id: 0, name: 'Fast' },
            { id: 2, name: '2×' },
            { id: 4, name: '4×' },
          ],
          q.msaa,
          (v) => set('msaa', v),
          'Smooth edges',
        ),
      ),
      field(
        'Shadow distance',
        range(q.shadowFar, {
          min: 60,
          max: 320,
          step: 10,
          fmt: (v) => `${v} m`,
          label: 'Shadow distance',
          on: (v) => set('shadowFar', v),
        }),
      ),
      field(
        'Plants',
        range(q.density, { min: 0.3, max: 1, step: 0.05, label: 'Plants', on: (v) => set('density', v) }),
        'How many trees, shrubs and flowers grow',
      ),
      field(
        'Detailed plants up to',
        range(q.plantNear, {
          min: 30,
          max: 180,
          step: 5,
          fmt: (v) => `${v} m`,
          label: 'Detailed plants up to',
          on: (v) => set('plantNear', v),
        }),
      ),
      field(
        'Traffic',
        range(q.traffic, { min: 0, max: 30, step: 1, fmt: (v) => `${v} cars`, label: 'Traffic', on: (v) => set('traffic', v) }),
      ),
      field(
        'People',
        range(q.peds, { min: 0, max: 70, step: 2, fmt: (v) => String(v), label: 'People', on: (v) => set('peds', v) }),
      ),
      field(
        'Glow',
        toggle(q.bloom, (v) => set('bloom', v), 'Glow'),
      ),
      field(
        'Speed blur',
        toggle(q.blur, (v) => set('blur', v), 'Speed blur'),
      ),
      field(
        'Show frame rate',
        toggle(
          S.fps,
          (v) => {
            S.fps = v;
            this.ch('gfx');
          },
          'Show frame rate',
        ),
      ),
    );
  }
  _drive(b) {
    const S = this.g.settings.drive,
      V = this.g.settings.view;
    const lv = (k, label, note, max = 1) =>
      field(
        label,
        range(S[k], {
          min: 0,
          max,
          step: 0.1,
          fmt: (v) => (v < 0.05 ? 'Off' : `${Math.round((v / max) * 100)}%`),
          label,
          on: (v) => {
            S[k] = v;
            this.ch('drive');
          },
        }),
        note,
      );
    const all = [S.steer, S.tcs, S.abs, S.esc, S.drift].some((v) => v > 0.05);
    const key = keyName(this.g.input.map.camera.keys.find(Boolean));
    b.append(
      field(
        'View',
        seg(
          CAMERAS,
          cameraId(V.camera),
          (v) => {
            V.camera = v;
            this.ch('view');
          },
          'View',
        ),
        `While driving, press ${key} for the next view, or 1 to ${CAMERAS.length} to go straight to one`,
      ),
      field(
        'Driving assists',
        toggle(
          all,
          (v) => {
            Object.assign(
              S,
              v ? { steer: 1, tcs: 1, abs: 1, esc: 0.6, drift: 0.6 } : { steer: 0, tcs: 0, abs: 0, esc: 0, drift: 0 },
            );
            this.ch('drive');
            this.redraw();
          },
          'Driving assists',
        ),
        'One switch for everything below',
      ),
      lv('steer', 'Steering help', 'Keeps the front tires at the angle where they grip'),
      lv('tcs', 'Traction control', 'Tames wheelspin'),
      lv('abs', 'Anti-lock brakes', 'Stops the wheels locking under braking'),
      lv('esc', 'Stability control', 'Catches slides before they become spins'),
      lv('drift', 'Drift assist', 'Holds a slide once you start one on purpose'),
      field(
        'Gearbox',
        seg(
          [
            { id: true, name: 'Automatic' },
            { id: false, name: 'Manual' },
          ],
          S.auto,
          (v) => {
            S.auto = v;
            this.ch('drive');
          },
          'Gearbox',
        ),
      ),
      field(
        'Snow tires',
        seg(
          [
            { id: true, name: 'By themselves' },
            { id: false, name: 'I fit them' },
          ],
          S.snowTires,
          (v) => {
            S.snowTires = v;
            this.ch('drive');
          },
          'Snow tires',
        ),
        'The crew can fit them before snowy events and whenever you drive above the snow line',
      ),
      field(
        'Events',
        seg(
          [
            { id: false, name: 'Page by page' },
            { id: true, name: 'All open' },
          ],
          S.gates,
          (v) => {
            S.gates = v;
            this.ch('gates');
          },
          'Events',
        ),
        'With everything open you can enter the events of every town from the start',
      ),
      field(
        'Damage',
        seg(
          opt({ off: 'None', look: 'Looks only', light: 'Light', full: 'Full' }),
          S.damage,
          (v) => {
            S.damage = v;
            this.ch('drive');
          },
          'Damage',
        ),
        'Light and Full also affect the engine, steering and suspension',
      ),
      field(
        'Arrows on the road',
        seg(
          opt({ off: 'Off', brake: 'Braking only', full: 'Whole line' }),
          S.line,
          (v) => {
            S.line = v;
            this.ch('drive');
          },
          'Arrows on the road',
        ),
        'During events',
      ),
      field(
        'Rivals',
        seg(
          DIFFICULTY.map((d) => ({ id: d.id, name: d.name, note: d.note })),
          S.difficulty,
          (v) => {
            S.difficulty = v;
            this.ch('drive');
          },
          'Rivals',
        ),
        DIFFICULTY.find((d) => d.id === S.difficulty).note,
      ),
      field(
        'Units',
        seg(
          opt({ mph: 'Miles and feet', kmh: 'Kilometers and meters' }),
          V.units,
          (v) => {
            V.units = v;
            this.ch('view');
          },
          'Units',
        ),
      ),
      field(
        'Corner map',
        seg(
          opt({ turn: 'Turns with the car', north: 'North up', off: 'Off' }),
          V.minimap,
          (v) => {
            V.minimap = v;
            this.ch('view');
          },
          'Corner map',
        ),
      ),
    );
  }
  _keys(b) {
    const I = this.g.input,
      S = this.g.settings.drive;
    const wait = (el, cap) => {
      el.classList.add('wait');
      el.textContent = 'Press…';
      I.capture = cap;
    };
    b.append(
      h(
        'p',
        { style: 'margin-bottom:.6rem' },
        'Choose a slot, then press the new key or button. Esc clears the slot. Drag with the mouse, or use the right stick, to look around.',
      ),
      h(
        'table',
        {},
        h('thead', {}, h('tr', {}, h('th', {}, 'Action'), h('th', {}, 'Key'), h('th', {}, 'Second key'), h('th', {}, 'Gamepad'))),
        h(
          'tbody',
          {},
          ACTIONS.map((a) => {
            const m = I.map[a.id];
            const K = (i) => {
              const e = h(
                'button',
                {
                  class: 'key',
                  type: 'button',
                  'aria-label': `${a.name}, key ${i + 1}: ${keyName(m.keys[i])}`,
                  onclick: () =>
                    wait(e, {
                      kind: 'key',
                      done: (c) => {
                        if (c || a.id !== 'pause') I.bind(a.id, i, c);
                        this.ch('keys');
                        this.redraw();
                      },
                    }),
                },
                keyName(m.keys[i]),
              );
              return e;
            };
            const P = h(
              'button',
              {
                class: 'key',
                type: 'button',
                'aria-label': `${a.name}, gamepad: ${padName(m.pad)}`,
                onclick: () => {
                  if (!I.pad)
                    return this.hub.ui.toast('No gamepad found', 'Connect one and press any of its buttons, then try again.', {
                      icon: 'gamepad',
                    });
                  wait(P, {
                    kind: 'pad',
                    done: (c) => {
                      I.bindPad(a.id, c);
                      this.ch('keys');
                      this.redraw();
                    },
                  });
                },
              },
              padName(m.pad),
            );
            return h('tr', {}, h('td', {}, a.name), h('td', {}, K(0)), h('td', {}, K(1)), h('td', {}, P));
          }),
        ),
      ),
      h(
        'div',
        { style: 'margin:1rem 0' },
        btn(
          'Back to the default controls',
          () => {
            I.reset();
            this.ch('keys');
            this.redraw();
          },
          { cls: 'cal small' },
        ),
      ),
      field(
        'Stick sensitivity',
        range(S.sens, {
          min: 0.4,
          max: 1.4,
          step: 0.05,
          label: 'Stick sensitivity',
          on: (v) => {
            S.sens = v;
            this.ch('drive');
          },
        }),
      ),
      field(
        'Stick dead zone',
        range(S.dead, {
          min: 0,
          max: 0.35,
          step: 0.01,
          label: 'Stick dead zone',
          on: (v) => {
            S.dead = v;
            this.ch('drive');
          },
        }),
      ),
      field(
        'Vibration',
        toggle(
          S.rumble,
          (v) => {
            S.rumble = v;
            this.ch('drive');
          },
          'Vibration',
        ),
      ),
    );
  }
  _audio(b) {
    const S = this.g.settings.audio,
      G = this.g;
    const lv = (k, label) =>
      field(
        label,
        range(S[k], {
          min: 0,
          max: 1,
          step: 0.05,
          label,
          on: (v) => {
            S[k] = v;
            this.ch('audio');
          },
        }),
      );
    b.append(
      lv('master', 'Everything'),
      lv('engine', 'Engines'),
      lv('fx', 'Tires, wind and effects'),
      lv('music', 'Music'),
      field(
        'Radio station',
        seg(
          [...G.entry.music.stations.map((s) => ({ id: s.id, name: s.name, note: s.note })), { id: 'off', name: 'Off' }],
          S.station,
          (v) => {
            S.station = v;
            this.ch('audio');
          },
          'Radio station',
        ),
        'All music is generated while you play',
      ),
      field(
        `${G.entry.people.host} speaks`,
        toggle(
          S.voice,
          (v) => {
            S.voice = v;
            this.ch('audio');
            if (v) G.audio.say('welcome', {}, true);
          },
          'Spoken host',
        ),
        'Uses the voice built into your browser',
      ),
    );
  }
  _access(b) {
    const S = this.g.settings.access;
    const set = (k) => (v) => {
      S[k] = v;
      this.ch('access');
    };
    b.append(
      field(
        'Color vision',
        seg(
          opt({ none: 'Standard', protan: 'Protan', deutan: 'Deutan', tritan: 'Tritan' }),
          S.colorblind,
          set('colorblind'),
          'Color vision',
        ),
        'Shifts colors that are hard to tell apart. The driving line, map routes and Heat classes switch to a blue scale',
      ),
      field('Subtitles', toggle(S.subtitles, set('subtitles'), 'Subtitles'), 'Everything the radio host says'),
      field(
        'Reduced motion',
        toggle(S.motion, set('motion'), 'Reduced motion'),
        'No camera shake, speed blur or widening view; the wheel stops quickly',
      ),
      field('Text size', range(S.text, { min: 0.85, max: 1.4, step: 0.05, label: 'Text size', on: set('text') })),
      field('High contrast', toggle(S.contrast, set('contrast'), 'High contrast'), 'Plain white panels and heavier outlines'),
    );
  }
  _save(b) {
    const G = this.g,
      p = G.store.p,
      ui = this.hub.ui;
    if (!p) {
      b.append(
        h('p', {}, 'There is no game in progress. You can import a save file.'),
        h(
          'div',
          { style: 'margin-top:1rem' },
          btn('Import a save file', () => ui.importSave(), { icon: 'upload' }),
        ),
      );
      return;
    }
    b.append(
      h(
        'p',
        {},
        G.store.ok
          ? 'The game saves by itself in this browser. Export a copy to move to another computer or to keep it safe.'
          : 'This browser is not letting the game keep a save. Export a copy before you close the page.',
      ),
      h(
        'p',
        { class: 'muted', style: 'margin:.3rem 0 1rem' },
        `${p.name}, ${p.cars.length} ${p.cars.length === 1 ? 'car' : 'cars'}, playing since ${new Date(p.created).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`,
      ),
      h(
        'div',
        { class: 'row', style: 'flex-wrap:wrap;gap:.8rem' },
        btn(
          'Export to a file',
          async () => {
            G.store.save();
            const r = await saveFile(`${SLUG}-save.json`, G.store.export(), 'application/json');
            if (r === 'saved') ui.toast('Save file exported', `${SLUG}-save.json`, { icon: 'download', kind: 'good' });
            if (r === 'failed')
              ui.toast('This page cannot save files', 'Use "Copy as text" instead.', { kind: 'bad', icon: 'help' });
          },
          { icon: 'download' },
        ),
        btn(
          'Copy as text',
          async () => {
            const t = G.store.export();
            try {
              await navigator.clipboard.writeText(t);
              ui.toast('Copied', 'Paste it somewhere safe.', { icon: 'copy', kind: 'good' });
            } catch (e) {
              const a = h('textarea', {
                class: 'text',
                rows: '8',
                readonly: true,
                style: 'width:100%;font-size:.85rem',
                'aria-label': 'Save file text',
              });
              a.value = t;
              ui.dialog({ title: 'Copy this text', body: a, actions: [{ label: 'Done' }] });
              requestAnimationFrame(() => a.select());
            }
          },
          { cls: 'cal', icon: 'copy' },
        ),
        btn('Import a save file', () => ui.importSave(), { cls: 'cal', icon: 'upload' }),
      ),
      h(
        'div',
        { style: 'margin-top:2.2rem' },
        btn(
          'Erase everything',
          () =>
            ui.confirm(
              'Erase your progress?',
              'Cars, credits, discoveries and settings on this computer will be gone. This cannot be undone.',
              'Erase everything',
              () => {
                G.store.wipe();
                location.reload();
              },
            ),
          { cls: 'red small', icon: 'trash' },
        ),
      ),
    );
  }
}
export function creditsBody(G) {
  const p = (...t) => h('p', { style: 'margin-bottom:.7rem' }, ...t);
  return h(
    'div',
    {},
    p(
      `${G.entry.title} is an original game. Its cars, places, characters, music and artwork were made for it. Any likeness to a real car, brand or town is unintended.`,
    ),
    p(
      'The first word of its name is a nod to the Chiko Roll, a snack and a registered trademark of Simplot Australia. They have nothing to do with this game, and nothing of theirs is in it.',
    ),
    h('h3', {}, 'Made with'),
    h(
      'dl',
      { class: 'kv', style: 'margin:.3rem 0 1rem' },
      [
        ['three.js', 'MIT, three.js authors'],
        ['meshoptimizer decoder', 'MIT, Arseny Kapoulkine and Jasper St. Pierre'],
        ['PeerJS and its parts', 'MIT, BSD and ISC, Michelle Bu, Eric Zhang and others'],
        ['Bowlby One typeface', 'SIL Open Font License, Vernon Adams'],
        ['Archivo Narrow typeface', 'SIL Open Font License, The Archivo Narrow Project Authors'],
      ].map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]),
    ),
    p(
      'Models are built from code and stored as compressed glTF. Textures, sound effects, engines and music are generated by the game itself. No samples and no downloaded models were used.',
    ),
    h('details', { class: 'legal' }, h('summary', {}, 'License texts'), h('pre', { tabindex: 0 }, LEGAL)),
  );
}
