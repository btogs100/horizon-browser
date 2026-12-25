// Photo mode: the world holds still, the camera does not.
import { h, btn, field, range, seg, clear } from './dom.js';
import { FILTERS } from '../render/post.js';
import { clamp } from '../core/math.js';
import { SLUG } from '../brand.js';
import { saveFile } from './savefile.js';

export class Photo {
  constructor(game) {
    this.g = game;
    this.on = false;
  }
  open() {
    const G = this.g,
      E = G.w.engine,
      c = E.camera;
    this.on = true;
    this.keep = { fov: c.fov, near: c.near, hour: E.hour, filter: E.post.filter, exp: 1 };
    this.x = c.position.x;
    this.y = c.position.y;
    this.z = c.position.z;
    const d = c.getWorldDirection(c.position.clone());
    this.yaw = Math.atan2(d.x, d.z);
    this.pitch = Math.asin(clamp(d.y, -1, 1));
    this.roll = 0;
    this.fov = 44;
    this.dof = 0;
    const p = G.w.player;
    this.focus = p ? Math.hypot(p.rx - this.x, p.ry - this.y, p.rz - this.z) : 10;
    this.expo = 1;
    E.post.depth(true);
    G.w.view.hideInside = null;
    if (c.near !== 0.3) {
      c.near = 0.3;
    }
    const panel = h('div', { class: 'photo' }),
      drag = h('div', { style: 'position:absolute;inset:0;cursor:grab;touch-action:none' });
    const el = h('div', { style: 'position:absolute;inset:0' }, drag, panel);
    this.el = el;
    const F = Object.entries(FILTERS).map(([id, f]) => ({ id, name: f.name }));
    const wx = Object.entries(G.entry.palette.weather).map(([id, w]) => ({ id, name: w.name }));
    const deg = (v) => `${Math.round(v)}°`;
    const hh = (v) => `${Math.floor(v)}:${String(Math.floor((v % 1) * 60)).padStart(2, '0')}`;
    const fl = h('div', {
      class: 'tiles',
      role: 'radiogroup',
      'aria-label': 'Filter',
      style: 'grid-template-columns:repeat(2,1fr)',
    });
    const df = () =>
      clear(fl).append(
        ...F.map((f) =>
          h(
            'button',
            {
              class: 'tile',
              type: 'button',
              role: 'radio',
              style: E.post.filter === f.id ? 'background:var(--ink);color:var(--cal)' : 'background:rgba(34,20,23,.1)',
              'aria-checked': String(E.post.filter === f.id),
              onclick: () => {
                E.post.filter = f.id;
                df();
                fl.querySelector('[aria-checked="true"]').focus();
              },
            },
            f.name,
          ),
        ),
      );
    df();
    panel.append(
      h(
        'div',
        { class: 'board scroll', style: 'margin:0' },
        h('h2', { class: 'sign', style: 'font-size:1.7rem' }, 'Photo mode'),
        h(
          'p',
          { style: 'margin:.2rem 0 .7rem' },
          G.input.device === 'pad'
            ? 'Left stick moves, right stick looks, triggers go up and down.'
            : 'Drag to look, W A S D to move, E and Q for up and down, H hides this panel.',
        ),
        fl,
        h('hr'),
        field(
          'Lens',
          range(this.fov, {
            min: 14,
            max: 95,
            step: 1,
            fmt: deg,
            label: 'Lens',
            on: (v) => {
              this.fov = v;
            },
          }),
        ),
        field(
          'Tilt',
          range(0, {
            min: -45,
            max: 45,
            step: 1,
            fmt: deg,
            label: 'Tilt',
            on: (v) => {
              this.roll = v;
            },
          }),
        ),
        field(
          'Brightness',
          range(1, {
            min: 0.4,
            max: 2,
            step: 0.05,
            label: 'Brightness',
            on: (v) => {
              this.expo = v;
            },
          }),
        ),
        field(
          'Background blur',
          range(0, {
            min: 0,
            max: 1,
            step: 0.05,
            label: 'Background blur',
            on: (v) => {
              this.dof = v;
            },
          }),
        ),
        field(
          'Focus',
          range(clamp(this.focus, 1, 80), {
            min: 1,
            max: 80,
            step: 0.5,
            fmt: (v) => `${v} m`,
            label: 'Focus distance',
            on: (v) => {
              this.focus = v;
            },
          }),
        ),
        field(
          'Time of day',
          range(E.hour, {
            min: 0,
            max: 23.9,
            step: 0.1,
            fmt: hh,
            label: 'Time of day',
            on: (v) => {
              E.hour = v;
              E.sky.envT = -99;
            },
          }),
        ),
        field(
          'Weather',
          seg(
            wx,
            E.sky.weather,
            (v) => {
              E.sky.setWeather(v, true);
              E.sky.envT = -99;
            },
            'Weather',
          ),
        ),
        h(
          'div',
          { class: 'row', style: 'margin-top:1rem;flex-wrap:wrap' },
          btn('Save picture', () => this.save(), { cls: 'red', icon: 'camera', 'data-first': '1' }),
          btn('Done', () => G.photoDone(), { cls: 'cal' }),
        ),
      ),
    );
    let d0 = null;
    drag.addEventListener('pointerdown', (e) => {
      d0 = [e.clientX, e.clientY];
      drag.setPointerCapture(e.pointerId);
    });
    drag.addEventListener('pointermove', (e) => {
      if (!d0) return;
      const k = this.fov / 700;
      this.yaw += (e.clientX - d0[0]) * k;
      this.pitch = clamp(this.pitch + (e.clientY - d0[1]) * k, -1.5, 1.5);
      d0 = [e.clientX, e.clientY];
    });
    drag.addEventListener('pointerup', () => {
      d0 = null;
    });
    drag.addEventListener(
      'wheel',
      (e) => {
        this.fov = clamp(this.fov * Math.exp(e.deltaY * 0.0008), 14, 95);
      },
      { passive: true },
    );
    drag.addEventListener('dblclick', () => panel.classList.toggle('hide'));
    this.L = G.ui.open(el, { back: () => G.photoDone() });
    this.L.key = (e) => {
      if (e.code === 'KeyH' || e.code === 'KeyY') {
        panel.classList.toggle('hide');
        return true;
      }
      return /^Key[WASDQE]$/.test(e.code);
    };
  }
  update(dt) {
    const G = this.g,
      I = G.input,
      E = G.w.engine,
      c = E.camera;
    const k = (q) => (I.down.has(q) ? 1 : 0);
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type === 'text';
    let f = 0,
      s = 0,
      u = 0;
    if (!typing) {
      f = k('KeyW') - k('KeyS');
      s = k('KeyA') - k('KeyD');
      u = k('KeyE') - k('KeyQ');
    }
    const p = I.pad;
    if (p) {
      const a = (i) => (Math.abs(p.axes[i] || 0) > 0.18 ? p.axes[i] : 0);
      f -= a(1);
      s -= a(0);
      this.yaw -= a(2) * dt * 1.6;
      this.pitch = clamp(this.pitch - a(3) * dt * 1.2, -1.5, 1.5);
      u += (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0);
    }
    const v = (I.down.has('ShiftLeft') ? 16 : 5) * dt;
    const sy = Math.sin(this.yaw),
      cy = Math.cos(this.yaw),
      cp = Math.cos(this.pitch),
      sp = Math.sin(this.pitch);
    this.x += (sy * cp * f + cy * s) * v;
    this.z += (cy * cp * f - sy * s) * v;
    this.y += (sp * f + u) * v;
    const o = G.w.player;
    if (o) {
      const dx = this.x - o.rx,
        dz = this.z - o.rz,
        d = Math.hypot(dx, dz);
      if (d > 70) {
        this.x = o.rx + (dx / d) * 70;
        this.z = o.rz + (dz / d) * 70;
      }
    }
    this.y = clamp(this.y, E.ground.height(this.x, this.z, this.y) + 0.12, (o?.ry || 0) + 60);
    c.position.set(this.x, this.y, this.z);
    c.up.set(0, 1, 0);
    c.lookAt(this.x + sy * cp, this.y + sp, this.z + cy * cp);
    c.rotateZ((-this.roll * Math.PI) / 180);
    if (c.fov !== this.fov) {
      c.fov = this.fov;
      c.updateProjectionMatrix();
    }
    E.post.dof.a = this.dof * 0.75;
    E.post.dof.f = this.focus;
    E.post.boost = this.expo;
  }
  save() {
    const G = this.g,
      E = G.w.engine,
      el = E.renderer.domElement;
    const w = E.post.w,
      H = E.post.h,
      sc = E.post.scale;
    const k = Math.max(1, Math.min(2, 1920 / w));
    E.renderer.setSize(Math.round(w * k), Math.round(H * k), false);
    E.post.scale = 1;
    E.post.setSize(Math.round(w * k), Math.round(H * k));
    E.render();
    const done = () => {
      E.renderer.setSize(w, H, false);
      E.post.scale = sc;
      E.post.setSize(w, H);
      E.render();
    };
    try {
      el.toBlob(
        async (b) => {
          done();
          G.audio.play('shutter', { ui: 1 });
          const r = b && (await saveFile(`${SLUG}-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.jpg`, b));
          if (r === 'saved') G.ui.toast('Picture saved', 'Look in your downloads folder.', { icon: 'camera', kind: 'good' });
          if (!b || r === 'failed')
            G.ui.toast('The picture could not be saved', 'This page may not be allowed to save files.', {
              kind: 'bad',
              icon: 'camera',
            });
        },
        'image/jpeg',
        0.93,
      );
    } catch (e) {
      done();
      G.ui.toast('The picture could not be saved', 'This page may not be allowed to save files.', {
        kind: 'bad',
        icon: 'camera',
      });
    }
  }
  close() {
    const E = this.g.w.engine,
      k = this.keep;
    this.on = false;
    E.post.depth(false);
    E.post.dof.a = 0;
    E.post.boost = 1;
    E.post.filter = 'none';
    E.hour = k.hour;
    E.sky.envT = -99;
    this.g.ui.close(this.L);
    this.g.w.cam.cut();
  }
}
