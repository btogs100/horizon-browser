// The road up the mountain: which town is next, who is waiting there, which gates are up and how far the snow has come down.
// All names and numbers come from the entry (story, people.champions, places.gates, places.finds).
import { TYPES } from './courses.js';

export class Story {
  constructor(game) {
    this.g = game;
  }
  get s() {
    return this.g.p?.story || { beaten: [], met: [], rumors: [], done: false, season: 'fall' };
  }
  get data() {
    return this.g.entry.story;
  }
  get champs() {
    return this.g.entry.people.champions;
  }
  champ(id) {
    const P = this.g.entry.people;
    return this.champs.find((c) => c.id === id) || (P.boss.id === id ? P.boss : null);
  }
  /** Roads are open for everybody in a convoy, and for people who switched the gates off in the settings. */
  get free() {
    return !!this.g.settings.drive.gates || !!this.g.convoys?.on;
  }
  /** Number of the last chapter, the one with the final race. */
  get top() {
    return this.data.chapters.length;
  }
  /** The chapter being played: 1 to `top`, and one more once the last race has been won. */
  get chapter() {
    const s = this.s;
    if (s.done) return this.top + 1;
    let n = 1;
    for (const c of this.champs) {
      if (!s.beaten.includes(c.id)) break;
      n = c.chapter + 1;
    }
    return n;
  }
  /** Last chapter with events one can drive to. */
  get reach() {
    return this.free ? this.top + 1 : this.chapter;
  }
  events(chapter) {
    return this.g.entry.events.filter((e) => e.chapter === chapter && !TYPES[e.type].story && !e.finale);
  }
  podiums(chapter) {
    return this.events(chapter).filter((e) => this.g.p.results[e.id]?.podium).length;
  }
  /** Does this champion want to race? */
  ready(id) {
    const c = this.champ(id);
    if (!c?.chapter) return false;
    if (this.s.beaten.includes(id)) return true;
    return (this.free || c.chapter <= this.chapter) && this.podiums(c.chapter) >= this.data.need;
  }
  open(ev) {
    if (ev.type === 'duel') return this.ready(ev.champ);
    if (ev.finale) return this.chapter >= this.top;
    if (ev.chapter > this.top) return this.s.done;
    return (ev.chapter ?? 1) <= this.reach;
  }
  /** Why an event is not open yet, in a few words. */
  why(ev) {
    if (this.open(ev)) return '';
    if (ev.type === 'duel') {
      const c = this.champ(ev.champ),
        left = this.data.need - this.podiums(c.chapter);
      if (c.chapter > this.reach) return `Opens with the road to ${c.town}`;
      return left === 1 ? `One more podium around ${c.town}` : `${left} podiums around ${c.town} first`;
    }
    if (ev.finale) return this.data.words.final;
    if (ev.chapter > this.top) return `After ${this.data.name}`;
    return `Opens with the road to ${this.data.chapters[ev.chapter - 1].name}`;
  }
  /** What to do next: { title, text, ev } for the menu and the first line on the map. */
  next() {
    const D = this.data,
      n = this.chapter;
    if (n > this.top) return { ...D.words.after, ev: null, chapter: this.top };
    const c = D.chapters[n - 1];
    if (n === this.top) {
      const ev = this.g.entry.events.find((e) => e.id === D.finale);
      return { title: D.name, text: D.words.last, ev, chapter: n };
    }
    const k = this.champs.find((q) => q.chapter === n),
      ev = this.g.entry.events.find((e) => e.champ === k.id),
      have = Math.min(D.need, this.podiums(n));
    if (this.ready(k.id))
      return {
        title: `Race ${k.name}`,
        text: `Beat ${k.name.split(' ')[0]}, and the gate on the way out of ${c.name} goes up.`,
        ev,
        chapter: n,
        champ: k,
      };
    return {
      title: `Get noticed in ${c.name}`,
      text: `Finish on the podium in ${D.need} event${D.need === 1 ? '' : 's'} around ${c.name}, and ${k.name} will want to race you.`,
      have,
      need: D.need,
      chapter: n,
      champ: k,
      ev: null,
    };
  }
  /** Height of the snow line in world meters. */
  snow() {
    const D = this.data,
      s = this.s;
    if (this.g.convoys?.on && Number.isFinite(this.g.convoys.snow)) return this.g.convoys.snow;
    if (s.done) return (D.seasons.find((q) => q.id === s.season) || D.seasons[0]).snow;
    return D.chapters[Math.min(this.top, this.chapter) - 1].snow;
  }
  /** Brings gates, snow and hidden cars in line with the save. */
  sync(now = true) {
    const w = this.g.w;
    if (!w) return;
    const s = this.s;
    w.places.setGates(new Set(s.beaten), this.free || s.done, now);
    w.engine.sky.setSnowLine(this.snow(), now, 6);
    for (const f of w.places.finds) {
      const got = this.g.p?.found.cars.includes(f.id);
      if (got && !f.got) w.places.reveal(f, true);
    }
  }
  /** Is there a barrier that is down on every road between this point and the fair? */
  cutOff(x, z) {
    const w = this.g.w,
      F = w.places.festival,
      bars = new Map(w.places.gates.filter((g) => !g.open).map((g) => [g.edge, g.at]));
    return !!F && bars.size > 0 && !w.engine.roads.joined(F.x, F.z, x, z, bars);
  }
  /** Called after every event. Returns what changed: { champ, opened, ready, finale, rumors }. */
  finished(ev, win, good) {
    const s = this.s,
      out = {};
    if (ev.type === 'duel' && win && !s.beaten.includes(ev.champ)) {
      s.beaten.push(ev.champ);
      out.champ = this.champ(ev.champ);
      out.opened = this.g.w.places.gates.filter((q) => q.by === ev.champ);
    }
    if (ev.finale && win && !s.done) {
      s.done = true;
      out.finale = true;
    }
    if (good) {
      for (const c of this.champs)
        if (!s.beaten.includes(c.id) && !s.met.includes(c.id) && this.ready(c.id)) {
          s.met.push(c.id);
          out.ready = c;
        }
    }
    out.rumors = this.listen();
    return out;
  }
  /** Rumors about hidden cars come with the first good result in a chapter. */
  listen() {
    const s = this.s,
      L = [];
    for (const f of this.g.entry.places.finds || [])
      if (
        !s.rumors.includes(f.id) &&
        !this.g.p.found.cars.includes(f.id) &&
        f.chapter <= this.reach &&
        this.podiums(f.chapter) >= 1
      ) {
        s.rumors.push(f.id);
        L.push(f);
      }
    return L;
  }
  /** Who is on the grid of a champion's race or of the last race. */
  cast(ev) {
    const P = this.g.entry.people;
    if (ev.type === 'duel') return [{ ...this.champ(ev.champ), boost: 6 }];
    if (ev.finale)
      return [{ ...P.boss, boost: 14, edge: 0.012 }, ...[...this.champs].reverse().map((c, i) => ({ ...c, boost: 4 - i * 5 }))];
    return null;
  }
}
