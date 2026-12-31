// The convoy page: finding friends, seeing who is where, and calling everybody to a race.
import { h, ic, btn, clear, add, field, toggle } from './dom.js';
import { TYPES } from '../game/courses.js';
import { levelOf, TIER_LEVEL } from '../game/economy.js';
import { SEATS, CODE, cleanName } from '../net/codec.js';
import { away } from './hud.js';
import { keyName } from '../game/input.js';
import { HOME } from '../brand.js';

const DOING = {
  free: null,
  menu: 'In the menu',
  race: 'In an event',
  load: 'On the way to an event',
  photo: 'Taking a photo',
  away: 'Looking at something else',
};
const km = (C) => `${((C.closed ? C.len * C.laps : C.total) / 1000).toFixed(1)} km`;
export class ConvoyView {
  constructor(hub) {
    this.hub = hub;
    this.g = hub.g;
    this.form = { code: '', addr: null };
    this.ev = null;
  }
  get V() {
    return this.g.convoys;
  }
  draw(room) {
    const V = this.V;
    this.room = room;
    V.changed = () => this.redraw();
    this.hub.stop = () => {
      V.changed = () => {};
      this.room = null;
      V.rest();
    };
    this.hub.tickFn = () => this.tick();
    // the room of a hosted page is there anyway; a connection to other computers is only made when the player asks for it
    if (V.status === 'off' && !V.problem && !V.direct) V.open();
    this.redraw();
  }
  /** Draws the page again and puts focus, caret and scrolling back where they were. */
  redraw() {
    const R = this.room;
    if (!R?.isConnected) return;
    const a = document.activeElement,
      k = R.contains(a) ? a.dataset.k : null,
      caret = k && a.tagName === 'INPUT' ? [a.selectionStart, a.selectionEnd] : null,
      tops = [...R.querySelectorAll('[data-s]')].map((e) => [e.dataset.s, e.scrollTop]);
    this.live = [];
    clear(R);
    const left = h('div', { class: 'col scroll', 'data-s': 'l', style: 'flex:0 0 54%' }),
      right = h('div', { class: 'col grow board' });
    this.V.on ? this._inside(left, right) : this._outside(left, right);
    R.append(left, right);
    for (const [s, t] of tops) {
      const e = R.querySelector(`[data-s="${s}"]`);
      if (e) e.scrollTop = t;
    }
    if (!k) return;
    const b = R.querySelector(`[data-k="${CSS.escape(k)}"]`);
    b?.focus({ preventScroll: true });
    if (caret && b?.setSelectionRange) b.setSelectionRange(...caret);
  }
  /** Once a second: distances and countdowns, without touching anything else. */
  tick() {
    for (const f of this.live || []) f();
  }
  _text(make) {
    const e = h('span', { class: 'num' });
    const f = () => {
      const t = make();
      if (e.textContent !== t) e.textContent = t;
    };
    f();
    this.live.push(f);
    return e;
  }
  _name() {
    const G = this.g,
      p = G.p;
    const i = h('input', {
      class: 'text',
      maxlength: '18',
      value: p.name,
      placeholder: this.V.name(),
      'aria-label': 'Your name',
      'data-k': 'name',
      style: 'width:12rem',
      onchange: () => {
        p.name = i.value.trim() ? cleanName(i.value) : 'Piloto';
        G.store.dirty = true;
        this.V.c?.share();
        this.V._list();
        this.redraw();
      },
    });
    return field('Your name', i, 'The others see it over your car');
  }
  // --- alone
  _outside(left, right) {
    const V = this.V,
      S = this.g.settings.net,
      busy = V.busy || V.status === 'entering',
      stuck = V.status === 'off' && V.problem && (!V.direct || ['absent', 'unreachable', 'address'].includes(V.problem));
    const code = h('input', {
      class: 'text',
      maxlength: '14',
      value: this.form.code,
      placeholder: 'mole-417',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-label': 'Convoy code',
      'data-k': 'code',
      style: 'width:9.5rem',
      oninput: () => {
        this.form.code = code.value;
        go.disabled = !this._code() || busy;
      },
      onkeydown: (e) => {
        if (e.key === 'Enter' && this._code()) V.join(this._code());
      },
    });
    const go = btn('Join', () => V.join(this._code()), { cls: 'cal', off: !this._code() || busy, 'data-k': 'join' });
    add(left, [
      h('h2', {}, 'Drive together'),
      h(
        'p',
        { style: 'margin:.2rem 0 .9rem;max-width:38rem' },
        `Up to ${SEATS} of you share the roads, the weather and the time of day, and race each other in any event with rivals.`,
      ),
      stuck
        ? this._trouble()
        : [
            h(
              'div',
              { class: 'row', style: 'gap:1rem;margin-bottom:.9rem' },
              btn(busy ? 'One moment' : 'Start a convoy', () => V.join(), {
                cls: 'big',
                icon: 'convoy',
                off: busy,
                'data-k': 'start',
                'data-first': '1',
              }),
              !V.direct && V.link ? this._invite('cal') : null,
              busy && V.direct ? btn('Cancel', () => V.stop(), { cls: 'ghost', 'data-k': 'stop' }) : null,
              busy
                ? h('span', { role: 'status' }, 'Looking for the others')
                : V.status === 'looking'
                  ? h('span', {}, 'Looking for the connection')
                  : null,
            ),
            V.problem && V.problem !== 'lost'
              ? h('p', { role: 'alert', style: 'margin-bottom:.8rem;font-weight:700;max-width:36rem' }, V.trouble())
              : null,
            h(
              'div',
              { class: 'plain' },
              this._name(),
              V.direct
                ? field(
                    'Open to everyone',
                    this._set('open'),
                    'Puts your convoy on a list that all players of this game can read. Without it, friends need the link or the code',
                  )
                : field(
                    'Open to everyone here',
                    this._set('listed'),
                    'Lists your convoy for everybody who has this page open. Without it, friends need the code',
                  ),
            ),
            h('h3', { style: 'margin:1.1rem 0 .4rem' }, 'Join with a code'),
            h('div', { class: 'row' }, code, go),
            h('h3', { style: 'margin:1.1rem 0 .1rem' }, 'Open convoys'),
            this._open(busy),
          ],
    ]);
    add(right, this._help());
  }
  /** The list of open convoys. */
  _open(busy) {
    const V = this.V,
      L = V.listed(),
      note = (t) => h('p', { class: 'muted', style: 'margin:.2rem 0 .5rem;max-width:36rem' }, t);
    const items = h(
      'div',
      { class: 'items' },
      L.map((l) =>
        h(
          'div',
          { class: 'item' },
          ic('convoy', 2),
          h(
            'div',
            { class: 'grow' },
            h('b', {}, l.code),
            h(
              'span',
              { class: 's' },
              l.names.join(', ') + (l.drivers > l.names.length ? ` and ${l.drivers - l.names.length} more` : ''),
            ),
          ),
          h('span', { class: 'num' }, `${l.drivers} of ${SEATS}`),
          btn('Join', () => V.join(l.code), { cls: 'small', off: busy || l.drivers >= SEATS, 'data-k': 'j-' + l.code }),
        ),
      ),
    );
    if (!V.direct)
      return L.length
        ? items
        : h(
            'p',
            { class: 'muted' },
            V.link ? 'Nobody has opened one yet.' : 'They show up here as soon as there is a connection.',
          );
    return [
      V.found === 'silent'
        ? note('The list does not answer right now. Try again in a minute.')
        : !V.found
          ? note(
              'Convoys that anybody may join. The list is kept by one of their drivers, so reading it connects you with that player.',
            )
          : L.length
            ? items
            : note('Nobody has opened one right now.'),
      h(
        'div',
        { class: 'row', style: 'margin-top:.5rem' },
        btn(V.found ? 'Look again' : 'Look for open convoys', () => V.look(), { cls: 'cal', off: busy, 'data-k': 'look' }),
      ),
    ];
  }
  _code() {
    const c = this.form.code.trim().toLowerCase().replace(/\s+/g, '-');
    return CODE.test(c) ? c : null;
  }
  /** Why there is no connection, and what to do about it. */
  _trouble() {
    const V = this.V,
      text = (t) => h('p', { style: 'margin:.3rem 0 .9rem;max-width:36rem' }, t);
    if (!V.direct)
      return [
        h('h3', {}, 'You are playing alone on this page'),
        text(
          V.trouble() +
            (V.problem === 'absent'
              ? ' If you came through a public link, ask the owner to add you under Share. Then open the page again.'
              : ''),
        ),
        // the answer 'absent' stays the same until the page is loaded again
        V.problem === 'absent'
          ? null
          : h(
              'div',
              { class: 'row' },
              btn('Try again', () => V.open(), { cls: 'cal', 'data-k': 'again' }),
            ),
      ];
    if (V.problem === 'absent')
      return [
        h('h3', {}, 'This browser does not connect directly'),
        text(
          'Convoys use WebRTC to connect the players with each other, and it is switched off here. Look for it in the settings of the browser and of its extensions, or open the game in another browser.',
        ),
        h(
          'div',
          { class: 'row' },
          btn('Try again', () => V.open(), { cls: 'cal', 'data-k': 'again' }),
        ),
      ];
    this.form.addr ??= V.server;
    const go = () => V.open(i.value);
    const i = h('input', {
      class: 'text',
      value: this.form.addr,
      placeholder: '0.peerjs.com',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-label': 'Address of the PeerJS server',
      'data-k': 'addr',
      style: 'width:17rem',
      oninput: () => {
        this.form.addr = i.value;
      },
      onkeydown: (e) => {
        if (e.key === 'Enter') go();
      },
    });
    return [
      h('h3', {}, 'No connection'),
      text(V.trouble()),
      h('div', { class: 'row' }, i, btn('Try again', go, { cls: 'cal', 'data-k': 'again' })),
      h(
        'p',
        { class: 'muted', style: 'margin-top:.6rem;max-width:36rem' },
        'The server introduces the players to each other. Leave the field empty for the public one, or type the address of your own. Everybody in a convoy needs the same.',
      ),
    ];
  }
  _help() {
    const V = this.V,
      web = HOME.replace(/play\/$/, ''),
      P = (t, x) => [h('h3', { style: 'margin-top:.8rem' }, t), h('p', {}, x)];
    return h(
      'div',
      { class: 'scroll grow', 'data-s': 'r' },
      h('h2', {}, 'How it works'),
      P(
        'Bring your friends',
        V.direct
          ? 'Start a convoy and send them the link, or tell them the code. They play in their own browser, wherever they are.'
          : 'Share this page with them. Once they have it open and are signed in to Claude, they can join your convoy from the list, or with its code.',
      ),
      P(
        'Same road, same sky',
        'You see each other with your own cars and paint, on the map and with a name over the roof. Traffic and pedestrians are different for each of you.',
      ),
      P(
        'Race each other',
        'Anybody can call an event. Whoever joins within half a minute goes to the grid, and rivals fill the empty places if you like.',
      ),
      P(
        'Talk with your horn',
        `And with short messages: press ${keyName(this.g.input.map.talk.keys.find(Boolean))} while driving and pick one.`,
      ),
      V.direct
        ? P(
            'Straight to each other',
            'Your computers connect directly, with PeerJS, and nobody has to run a server. That also means that the others can find out your internet address (IP). Give the code to people you trust.',
          )
        : P(
            'With anybody else',
            h(
              'span',
              {},
              'On the web, friends connect directly, and nobody needs an account: ',
              h('a', { href: web, target: '_blank', rel: 'noopener', style: 'color:inherit' }, web.replace('https://', '')),
            ),
          ),
    );
  }
  // --- in a convoy
  _inside(left, right) {
    const G = this.g,
      V = this.V,
      U = this.hub.ui,
      code = V.c.code,
      people = V.people();
    const copy = async (text, what) => {
      try {
        await navigator.clipboard.writeText(text);
        U.toast(`${what} copied`, text, { icon: 'copy', kind: 'good' });
      } catch (e) {
        const a = h('input', { class: 'text', readonly: true, style: 'width:100%', 'aria-label': what });
        a.value = text;
        U.dialog({ title: 'Copy this', body: a, actions: [{ label: 'Done' }] });
        requestAnimationFrame(() => a.select());
      }
    };
    const link = V.address();
    const where = (q) => {
      const p = V.people().find((o) => o.id === q.id);
      if (!p) return '';
      if (p.same === false) return 'Another version of the game';
      return DOING[p.doing] || (p.dist == null ? '' : `${away(p.dist, G.settings.view.units)} away`);
    };
    const leave = (f) => () => {
      this.hub.leave();
      f();
    };
    add(left, [
      h('h2', {}, `Convoy ${code}`),
      h(
        'p',
        { style: 'margin:.2rem 0 .7rem' },
        people.length >= SEATS
          ? `${people.length} of ${SEATS} drivers. The convoy is full.`
          : people.length > 1
            ? `${people.length} of ${SEATS} drivers. Friends can join at any time.`
            : link
              ? 'You are the first one here. Send your friends the link, or tell them the code.'
              : 'You are the first one here. Tell your friends the code.',
      ),
      h(
        'div',
        { class: 'row', style: 'flex-wrap:wrap;margin-bottom:.9rem' },
        link ? btn('Copy link', () => copy(link, 'Link'), { icon: 'copy', 'data-k': 'link' }) : null,
        V.direct ? null : this._invite(''),
        btn('Copy code', () => copy(code, 'Code'), { cls: 'cal', icon: 'copy', 'data-k': 'copy' }),
        btn('Leave the convoy', () => V.leave(), { cls: 'ghost', 'data-k': 'leave' }),
      ),
      V.problem === 'lost'
        ? h(
            'p',
            { role: 'alert', style: 'font-weight:700;margin-bottom:.6rem' },
            'The connection is gone. Trying to get it back.',
          )
        : V.link?.deaf
          ? h(
              'p',
              { style: 'margin-bottom:.6rem;max-width:36rem' },
              'The PeerJS server does not answer at the moment. You can go on driving, but nobody new can join until it is back.',
            )
          : null,
      h(
        'div',
        { class: 'items' },
        people.map((q) =>
          h(
            'div',
            { class: 'item' },
            h('i', { class: 'who', style: { background: q.color } }),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, q.me ? `${q.name} (you)` : q.name),
              h(
                'span',
                { class: 's' },
                q.me
                  ? `${G.car().maker} ${G.car().name}`
                  : q.hidden
                    ? 'Hidden from your roads'
                    : q.car
                      ? `${q.car.maker} ${q.car.name}`
                      : '',
              ),
            ),
            q.me
              ? null
              : h(
                  'div',
                  { class: 'r' },
                  this._text(() => where(q)),
                ),
            q.me || q.same === false
              ? null
              : h(
                  'div',
                  { class: 'row', style: 'gap:.45rem' },
                  q.hidden || !q.at
                    ? null
                    : [
                        btn(
                          'Go there',
                          leave(() => V.visit(V.people().find((o) => o.id === q.id) || q)),
                          { cls: 'small', 'data-k': 'go-' + q.id },
                        ),
                        btn(
                          'Route',
                          leave(() => G.setRoute({ x: q.m.car.x, z: q.m.car.z, name: q.name })),
                          { cls: 'small cal', 'data-k': 'ro-' + q.id },
                        ),
                      ],
                  btn(q.hidden ? 'Show' : 'Hide', () => V.hide(q.m, !q.hidden), {
                    cls: 'small ghost',
                    title: q.hidden ? 'Bring this driver back' : 'Take this driver off your roads and ignore their messages',
                    'data-k': 'hi-' + q.id,
                  }),
                ),
          ),
        ),
      ),
      h(
        'div',
        { class: 'plain', style: 'margin-top:1.1rem' },
        this._name(),
        V.direct
          ? field(
              'Open to everyone',
              this._set('open', () => V._list()),
              'Puts this convoy on a list that all players of this game can read, so people you do not know can join',
            )
          : field(
              'Open to everyone here',
              this._set('listed', () => V._list()),
              'Shows this convoy in the list, so that nobody needs the code',
            ),
        field('Cars can touch', this._set('bump'), 'While driving around. Races have their own switch'),
        field('Names over the cars', this._set('tags')),
      ),
    ]);
    add(right, this._race());
  }
  _set(k, then = () => {}) {
    const S = this.g.settings.net;
    return toggle(
      S[k],
      (v) => {
        S[k] = v;
        this.g.store.dirty = true;
        then();
      },
      { listed: 'Open to everyone here', open: 'Open to everyone', bump: 'Cars can touch', tags: 'Names over the cars' }[k],
    );
  }
  /**
   * The host's own Share dialog, behind a button of ours. It is made once, because the host keeps hold of it, and stays hidden where the
   * host does not offer one (then it has a Share button of its own).
   */
  _invite(cls) {
    if (!this.inv) {
      let ctl = null,
        now = null;
      const label = h('span', {}, 'Invite people'),
        b = (this.inv = btn(label, () => ctl?.set({ open: !now?.open }), { icon: 'user', 'data-k': 'invite' }));
      b.hidden = true;
      window.claude
        .use('ui')
        .then((ui) =>
          ui?.share({
            at: b,
            change: (s) => {
              now = s;
              b.hidden = !s;
              if (!s) return;
              b.disabled = !!s.disabled;
              b.title = s.disabled || s.description || '';
              label.textContent = s.action === 'copy' || s.action === 'export' ? s.label : 'Invite people';
            },
          }),
        )
        .then((c) => {
          ctl = c;
        })
        .catch(() => {});
    }
    this.inv.className = `btn ${cls}`;
    return this.inv;
  }
  // --- races
  _race() {
    const G = this.g,
      V = this.V,
      C = V.c,
      S = G.settings.net;
    if (C.mine && !C.mine.grid) {
      const m = C.mine,
        a = C.answers(),
        row = (L, t) =>
          L.map((q) =>
            h(
              'div',
              { class: 'item' },
              h('i', { class: 'who', style: { background: q.color } }),
              h('b', { class: 'grow' }, q.name),
              h('span', {}, t),
            ),
          );
      return h(
        'div',
        { class: 'scroll grow', 'data-s': 'r' },
        h('h2', {}, 'Calling the convoy'),
        h(
          'p',
          { style: 'margin:.2rem 0 .8rem' },
          `${m.event.name}, ${TYPES[m.event.type].name.toLowerCase()}, ${km(G.course(m.event))}. `,
          this._text(() => `${Math.ceil(C.left())} s left.`),
        ),
        h('div', { class: 'items' }, row(a.yes, 'Joins'), row(a.open, 'No answer yet'), row(a.no, 'Not this time')),
        h(
          'div',
          { class: 'row', style: 'margin-top:1rem' },
          btn('Start now', () => C.go(), { cls: 'red', icon: 'flag', off: !a.yes.length, 'data-k': 'now' }),
          btn('Take it back', () => (C.cancel(), this.redraw()), { cls: 'cal', 'data-k': 'back' }),
        ),
      );
    }
    const q = V.calling();
    if (q)
      return h(
        'div',
        { class: 'scroll grow', 'data-s': 'r' },
        h('h2', {}, q.said ? 'You are in' : `${q.m.name} calls a race`),
        callFacts(G, q.call),
        h(
          'p',
          { style: 'margin:.7rem 0' },
          this._text(() => `${Math.ceil(C.left(q.m))} s left to answer.`),
        ),
        h(
          'div',
          { class: 'row' },
          q.said ? null : btn('Join the race', () => V.answer(q.m, true), { cls: 'red', icon: 'flag', 'data-k': 'yes' }),
          btn(q.said ? 'Changed my mind' : 'Not this time', () => V.answer(q.m, false), { cls: 'cal', 'data-k': 'no' }),
        ),
      );
    const lv = levelOf(G.p.xp).level,
      list = G.entry.events.filter((e) => TYPES[e.type].grid),
      friends = C.mates().length;
    this.ev = list.includes(this.ev) ? this.ev : list.find((e) => TIER_LEVEL[e.tier] <= lv);
    const T = TYPES[this.ev.type],
      seats = Math.max(0, T.grid - friends);
    return [
      h('h2', {}, 'Race together'),
      h(
        'p',
        { style: 'margin:.2rem 0 .5rem' },
        friends
          ? 'Pick an event and call everybody to the grid.'
          : 'As soon as a friend is here, you can call them to any of these.',
      ),
      h(
        'div',
        { class: 'items scroll grow', role: 'radiogroup', 'aria-label': 'Event', 'data-s': 'ev' },
        list.map((e) => {
          const lock = TIER_LEVEL[e.tier] > lv;
          return h(
            'button',
            {
              class: `item ${lock ? 'lock' : ''}`,
              type: 'button',
              role: 'radio',
              'aria-checked': String(e === this.ev),
              'aria-selected': String(e === this.ev),
              disabled: lock,
              'data-k': 'ev-' + e.id,
              onclick: () => {
                this.ev = e;
                this.redraw();
              },
            },
            ic(lock ? 'lock' : TYPES[e.type].icon, 1.9),
            h(
              'div',
              { class: 'grow' },
              h('b', {}, e.name),
              h(
                'span',
                { class: 's' },
                `${TYPES[e.type].name}, ${km(G.course(e))}${lock ? `, opens at level ${TIER_LEVEL[e.tier]}` : ''}`,
              ),
            ),
          );
        }),
      ),
      h(
        'div',
        { style: 'margin-top:.5rem' },
        field(
          'Rivals in the empty places',
          this._opt('fill', 'Rivals in the empty places'),
          seats ? `Up to ${seats} here` : null,
        ),
        field('Cars can touch', this._opt('bumpRace', 'Cars can touch in the race')),
      ),
      h(
        'div',
        { class: 'row', style: 'margin-top:.8rem' },
        btn('Call the convoy', () => V.call(this.ev, { fill: S.fill, bump: S.bumpRace }), {
          cls: 'red',
          icon: 'flag',
          off: !friends,
          'data-k': 'call',
        }),
      ),
    ];
  }
  _opt(k, label) {
    const S = this.g.settings.net;
    return toggle(
      S[k],
      (v) => {
        S[k] = v;
        this.g.store.dirty = true;
      },
      label,
    );
  }
}
/** What a call is about, as a small table. */
export function callFacts(G, c) {
  const C = G.course(c.event),
    hh = `${Math.floor(c.hour)}:${String(Math.round((c.hour % 1) * 60)).padStart(2, '0')}`,
    off = C.off && G.car().phys.offroad < 0.5;
  return h(
    'div',
    {},
    h(
      'dl',
      { class: 'kv', style: 'margin-top:.4rem' },
      h('dt', {}, 'Event'),
      h('dd', {}, `${c.event.name}, ${TYPES[c.event.type].name.toLowerCase()}`),
      h('dt', {}, 'Distance'),
      h('dd', { class: 'num' }, `${C.closed ? `${C.laps} ${C.laps === 1 ? 'lap' : 'laps'}, ` : ''}${km(C)}`),
      h('dt', {}, 'Conditions'),
      h('dd', {}, `${hh}, ${G.entry.palette.weather[c.weather].name.toLowerCase()}`),
      h('dt', {}, 'Rivals'),
      h('dd', {}, c.rivals ? 'In the empty places' : 'Only you and your friends'),
      h('dt', {}, 'Contact'),
      h('dd', {}, c.bump ? 'Cars can touch' : 'Cars pass through each other'),
    ),
    off
      ? h(
          'p',
          { style: 'margin-top:.6rem;color:var(--bad);font-weight:700' },
          'This course is off-road. A car with long suspension will have an easier day.',
        )
      : null,
  );
}
