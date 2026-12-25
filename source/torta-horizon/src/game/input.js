// Keyboard and gamepad input with remappable actions.
export const ACTIONS = [
  { id: 'throttle', name: 'Accelerate', keys: ['KeyW', 'ArrowUp'], pad: 'b7' },
  { id: 'brake', name: 'Brake / reverse', keys: ['KeyS', 'ArrowDown'], pad: 'b6' },
  { id: 'left', name: 'Steer left', keys: ['KeyA', 'ArrowLeft'], pad: 'a0-' },
  { id: 'right', name: 'Steer right', keys: ['KeyD', 'ArrowRight'], pad: 'a0+' },
  { id: 'hand', name: 'Handbrake', keys: ['Space'], pad: 'b0' },
  { id: 'gearUp', name: 'Gear up', keys: ['KeyE'], pad: 'b5' },
  { id: 'gearDown', name: 'Gear down', keys: ['KeyQ'], pad: 'b4' },
  { id: 'camera', name: 'Next view', keys: ['KeyC'], pad: 'b3' },
  { id: 'cameraBack', name: 'Previous view', keys: ['KeyV'], pad: null },
  { id: 'back', name: 'Look back', keys: ['KeyB'], pad: 'b11' },
  { id: 'reset', name: 'Back on the road', keys: ['KeyR'], pad: 'b2' },
  { id: 'horn', name: 'Horn', keys: ['KeyH'], pad: 'b10' },
  { id: 'use', name: 'Interact / start event', keys: ['KeyF', 'Enter'], pad: 'b1' },
  { id: 'lights', name: 'Headlights', keys: ['KeyL'], pad: 'b13' },
  { id: 'radio', name: 'Next radio station', keys: ['KeyN'], pad: 'b15' },
  { id: 'talk', name: 'Quick message to the convoy', keys: ['KeyT'], pad: 'b14' },
  { id: 'map', name: 'Map', keys: ['KeyM', 'Tab'], pad: 'b8' },
  { id: 'photo', name: 'Photo mode', keys: ['KeyP'], pad: 'b12' },
  { id: 'pause', name: 'Menu', keys: ['Escape'], pad: 'b9' },
];
export const KEY_NAMES = {
  Space: 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Escape: 'Esc',
  Enter: 'Enter',
  Tab: 'Tab',
  ShiftLeft: 'L Shift',
  ShiftRight: 'R Shift',
  ControlLeft: 'L Ctrl',
  ControlRight: 'R Ctrl',
  AltLeft: 'L Alt',
  AltRight: 'R Alt',
  Backspace: 'Backspace',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  Backslash: '\\',
};
export const keyName = (c) => (c ? KEY_NAMES[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ') : '–');
const PAD = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'View',
  'Menu',
  'L3',
  'R3',
  'D-pad ↑',
  'D-pad ↓',
  'D-pad ←',
  'D-pad →',
  'Home',
];
export const padName = (p) =>
  !p
    ? '–'
    : p[0] === 'b'
      ? PAD[+p.slice(1)] || 'Button ' + p.slice(1)
      : ['Left stick', 'Left stick', 'Right stick', 'Right stick'][+p[1]] +
        ' ' +
        (p[1] % 2 ? (p[2] === '-' ? '↑' : '↓') : p[2] === '-' ? '←' : '→');

export class Input {
  constructor(target = window) {
    this.map = {};
    this.reset();
    this.down = new Set();
    this.val = {};
    this.edge = new Set();
    this.num = 0;
    this.prevPad = {};
    this.pad = null;
    this.dead = 0.1;
    this.sens = 1;
    this.device = 'keys';
    this.capture = null;
    this.enabled = true;
    this.look = [0, 0];
    this.drag = null;
    this.rumbleOn = true;
    this.menu = null;
    this.navT = 0;
    this.axisHeld = {};
    target.addEventListener(
      'keydown',
      (e) => {
        if (this.capture) {
          e.preventDefault();
          e.stopPropagation();
          if (this.capture.kind === 'key') {
            const f = this.capture.done;
            this.capture = null;
            f(e.code === 'Escape' ? null : e.code);
          }
          return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        const typing = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'range' && t.type !== 'checkbox';
        if (typing) return;
        this.device = 'keys';
        if (!e.repeat) {
          this.down.add(e.code);
          let used = false;
          for (const a of ACTIONS)
            if (this.map[a.id].keys.includes(e.code)) {
              this.edge.add(a.id);
              used = true;
            }
          const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
          if (n && !used) this.num = +n[1];
        }
        if (this.menu && this.menu(e)) {
          e.preventDefault();
          return;
        }
        if (!this.menu && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
          e.preventDefault();
      },
      true,
    );
    target.addEventListener('keyup', (e) => this.down.delete(e.code), true);
    target.addEventListener('blur', () => this.down.clear());
    document.addEventListener('visibilitychange', () => this.down.clear());
  }
  /** Dragging the picture with the mouse looks around, like the right stick. */
  dragOn(el) {
    let id = null;
    const lim = (v) => Math.max(-1, Math.min(1, v));
    el.addEventListener('pointerdown', (e) => {
      id = e.pointerId;
      this.drag = [0, 0];
      el.setPointerCapture?.(id);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || !this.drag) return;
      this.drag[0] = lim(this.drag[0] - e.movementX / 300);
      this.drag[1] = lim(this.drag[1] - e.movementY / 240);
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
      el.addEventListener(n, () => {
        id = this.drag = null;
      });
  }
  reset() {
    for (const a of ACTIONS) this.map[a.id] = { keys: [...a.keys], pad: a.pad };
  }
  load(m) {
    if (!m) return;
    const old = ACTIONS.filter((a) => m[a.id]);
    for (const a of old)
      this.map[a.id] = {
        keys: [...(Array.isArray(m[a.id].keys) ? m[a.id].keys : a.keys)],
        pad: m[a.id].pad === undefined ? a.pad : m[a.id].pad,
      };
    // actions that came later than this save do not touch the keys the player has given to others
    const taken = new Set(old.flatMap((a) => [...this.map[a.id].keys, this.map[a.id].pad]));
    for (const a of ACTIONS)
      if (!m[a.id]) this.map[a.id] = { keys: a.keys.filter((k) => !taken.has(k)), pad: taken.has(a.pad) ? null : a.pad };
  }
  save() {
    return JSON.parse(JSON.stringify(this.map));
  }
  /** Gives an action a new key; whichever action had that key loses it. */
  bind(id, slot, code) {
    for (const k in this.map)
      this.map[k].keys = this.map[k].keys.map((c, i) => (c === code && !(k === id && i === slot) ? null : c));
    this.map[id].keys[slot] = code;
  }
  bindPad(id, code) {
    for (const k in this.map) if (this.map[k].pad === code) this.map[k].pad = null;
    this.map[id].pad = code;
  }
  _padValue(p, code) {
    if (!code) return 0;
    const i = parseInt(code.slice(1), 10);
    if (code[0] === 'b') return p.buttons[i]?.value || (p.buttons[i]?.pressed ? 1 : 0) || 0;
    const v = p.axes[i] || 0,
      s = code.endsWith('-') ? -v : v;
    return s > this.dead ? Math.min(1, (s - this.dead) / (0.97 - this.dead)) : 0;
  }
  update(dt) {
    let pad = null;
    try {
      for (const p of navigator.getGamepads?.() || []) if (p && p.connected && (!pad || p.mapping === 'standard')) pad = p;
    } catch (e) {
      /* the page may not be allowed to read gamepads */
    }
    this.pad = pad;
    if (pad && this.capture?.kind === 'pad') {
      let hit = null;
      pad.buttons.forEach((b, i) => {
        if (b.pressed && !this.prevPad['b' + i]) hit = 'b' + i;
      });
      if (!hit)
        pad.axes.forEach((v, i) => {
          if (Math.abs(v) > 0.7) hit = `a${i}${v < 0 ? '-' : '+'}`;
        });
      pad.buttons.forEach((b, i) => {
        this.prevPad['b' + i] = b.pressed;
      });
      if (hit) {
        const f = this.capture.done;
        this.capture = null;
        f(hit);
        this.swallow = 0.25;
      }
      return;
    }
    if (this.swallow > 0) {
      this.swallow -= dt;
      if (pad)
        pad.buttons.forEach((b, i) => {
          this.prevPad['b' + i] = b.pressed;
        });
      return;
    }
    for (const a of ACTIONS) {
      const m = this.map[a.id];
      let v = 0;
      for (const k of m.keys) if (k && this.down.has(k)) v = 1;
      if (pad) {
        const pv = this._padValue(pad, m.pad);
        const was = this.axisHeld[a.id];
        if (pv > 0.5 && !was) {
          this.edge.add(a.id);
          this.device = 'pad';
        }
        this.axisHeld[a.id] = pv > 0.45;
        if (pv > 0.12) this.device = 'pad';
        if (pv > v) v = pv;
      }
      this.val[a.id] = v;
    }
    this.look[0] = this.drag?.[0] ?? 0;
    this.look[1] = this.drag?.[1] ?? 0;
    if (pad) {
      const f = (i) => {
        const v = pad.axes[i] || 0;
        return Math.abs(v) > 0.16 ? v : 0;
      };
      if (!this.drag) this.look = [-f(2), -f(3)];
      this._padNav(pad, dt);
    }
  }
  /** Turns the pad into menu keys while a menu is open. */
  _padNav(pad, dt) {
    const b = (i) => pad.buttons[i]?.pressed;
    const x = pad.axes[0] || 0,
      y = pad.axes[1] || 0;
    const s = {
      ArrowUp: b(12) || y < -0.55,
      ArrowDown: b(13) || y > 0.55,
      ArrowLeft: b(14) || x < -0.55,
      ArrowRight: b(15) || x > 0.55,
      Enter: b(0),
      Escape: b(1),
      PageUp: b(4),
      PageDown: b(5),
      KeyX: b(2),
      KeyY: b(3),
    };
    this.navT -= dt;
    for (const k in s) {
      const was = this.prevPad[k];
      if (s[k] && (!was || (k.startsWith('Arrow') && this.navT <= 0))) {
        this.navT = was ? 0.11 : 0.36;
        if (this.menu) this.menu({ code: k, pad: true, preventDefault() {}, target: document.activeElement });
      }
      this.prevPad[k] = s[k];
    }
  }
  get(id) {
    return this.enabled ? this.val[id] || 0 : 0;
  }
  /** True once per press. */
  hit(id) {
    if (!this.edge.has(id)) return false;
    this.edge.delete(id);
    return this.enabled;
  }
  /** The number key pressed since the last call, or 0. Keys that a player gave to an action do not count. */
  number() {
    const n = this.num;
    this.num = 0;
    return this.enabled ? n : 0;
  }
  flush() {
    this.edge.clear();
    this.num = 0;
  }
  /** Fills a vehicle input record. */
  drive(o) {
    const l = this.get('left'),
      r = this.get('right');
    const raw = l - r;
    const an = this.device === 'pad';
    o.steer = an ? Math.sign(raw) * Math.pow(Math.abs(raw), 1.45) * Math.min(1, 0.55 + 0.45 * this.sens) : raw;
    o.analog = an;
    o.throttle = this.get('throttle');
    o.brake = this.get('brake');
    o.hand = this.get('hand');
    if (this.hit('gearUp')) o.gearUp = true;
    if (this.hit('gearDown')) o.gearDown = true;
    return o;
  }
  rumble(strong, weak, ms) {
    if (!this.rumbleOn || !this.pad || this.device !== 'pad') return;
    try {
      this.pad.vibrationActuator
        ?.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })
        .catch(() => {});
    } catch (e) {
      /* not supported */
    }
  }
}
