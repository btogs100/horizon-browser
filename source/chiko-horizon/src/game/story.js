// The loyalty card: which stamps can be had on which side of it, who keeps them, and how far the snow has come down.
// All names and numbers come from the entry (story, people.champions, places.finds).
import { TYPES } from './courses.js';

const NONE = { beaten: [], met: [], rumors: [], done: false, season: '' };
export class Story {
  constructor(game) {
    this.g = game;
  }
  get s() {
    return this.g.p?.story || NONE;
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
  /** The chapter with this id. */
  ch(id) {
    return this.data.chapters.find((c) => c.id === id);
  }
  /** The chapters that are stamps on the card, all of them or those of one side. */
  pages(side = null) {
    return this.data.chapters.filter((c) => !c.kind && (!side || c.side === side));
  }
  /** Who keeps the stamp of this chapter. */
  legend(id) {
    return this.champs.find((c) => c.chapter === id) || null;
  }
  /** Everything is open for everybody in a convoy, and for people who said so in the settings. */
  get free() {
    return !!this.g.settings.drive.gates || !!this.g.convoys?.on;
  }
  won(id) {
    const c = this.ch(id);
    if (c.kind === 'final') return this.s.done;
    if (c.kind) return false;
    return this.s.beaten.includes(this.legend(id).id);
  }
  /** Stamps won so far, on both sides of the card or on one of them. */
  count(side = null) {
    return this.pages(side).filter((c) => this.won(c.id)).length;
  }
  /** Has everything been won that this chapter waits for? */
  due(id) {
    return this.ch(id).after.every((k) => this.won(k));
  }
  /** Can the events of this chapter be driven? The last race has to be earned, whatever the settings say. */
  opened(id) {
    const c = this.ch(id);
    return this.due(id) || (!c.kind && this.free);
  }
  events(id) {
    return this.g.entry.events.filter((e) => e.chapter === id && !TYPES[e.type].story && !e.finale);
  }
  podiums(id) {
    return this.events(id).filter((e) => this.g.p.results[e.id]?.podium).length;
  }
  /** Does this legend want to race? */
  ready(id) {
    const c = this.champ(id);
    if (!c?.chapter) return false;
    if (this.s.beaten.includes(id)) return true;
    return this.opened(c.chapter) && this.podiums(c.chapter) >= this.data.need;
  }
  open(ev) {
    if (ev.type === 'duel') return this.ready(ev.champ);
    return !ev.chapter || this.opened(ev.chapter);
  }
  /** Why an event is not open yet, in a few words. */
  why(ev) {
    if (this.open(ev)) return '';
    const c = this.ch(ev.chapter);
    if (c.kind === 'final') return this.data.words.final;
    if (c.kind) return this.data.words.dessert;
    if (!this.opened(c.id)) return `Opens with the stamp from ${this.ch(c.after[0]).name}`;
    const left = this.data.need - this.podiums(c.id);
    return left === 1 ? `One more podium around ${c.name}` : `${left} podiums around ${c.name} first`;
  }
  /**
   * What to do next. While the card is not full this is one step per side that still has empty boxes, afterwards the last race, and
   * then seconds: [{ chapter, side, champ, title, text, have, need, ready, ev }].
   */
  steps() {
    const D = this.data,
      E = this.g.entry.events,
      out = [];
    if (this.s.done) return [{ chapter: D.chapters.find((c) => c.kind === 'after'), side: null, ...D.words.after, ev: null }];
    for (const side of Object.keys(D.sides)) {
      const c = this.pages(side).find((q) => !this.won(q.id) && this.due(q.id));
      if (!c) continue;
      const k = this.legend(c.id),
        ready = this.ready(k.id);
      out.push({
        chapter: c,
        side,
        champ: k,
        have: Math.min(D.need, this.podiums(c.id)),
        need: D.need,
        ready,
        ev: ready ? E.find((e) => e.champ === k.id) : null,
        title: ready ? `Race ${k.name}` : `Get noticed around ${c.name}`,
        text: ready
          ? `${k.name.split(' ')[0]} has the stamp called “${c.page}”. Win, and it lands on your card.`
          : `Finish on the podium in ${D.need} event${D.need === 1 ? '' : 's'} around ${c.name}, and ${k.name} will want to race you.`,
      });
    }
    if (out.length) return out;
    return [
      {
        chapter: D.chapters.find((c) => c.kind === 'final'),
        side: null,
        champ: this.g.entry.people.boss,
        title: D.name,
        text: D.words.last,
        ready: true,
        ev: E.find((e) => e.id === D.finale),
      },
    ];
  }
  /** The one step to point at first: a legend who is waiting, otherwise the side that has got further, otherwise where the player is. */
  next(side = null) {
    const L = this.steps(),
      f = (q) => (q.ready ? 8 : 0) + (q.have || 0) * 2 + (q.side === side ? 1 : 0);
    return [...L].sort((a, b) => f(b) - f(a))[0];
  }
  /** Height of the snow line in world meters. */
  snow() {
    const D = this.data,
      s = this.s;
    if (this.g.convoys?.on && Number.isFinite(this.g.convoys.snow)) return this.g.convoys.snow;
    if (s.done) return (D.seasons.find((q) => q.id === s.season) || D.seasons[0]).snow;
    return D.snow[Math.min(D.snow.length - 1, this.count())];
  }
  /** Brings snow and hidden cars in line with the save. */
  sync(now = true) {
    const w = this.g.w;
    if (!w) return;
    w.engine.sky.setSnowLine(this.snow(), now, 6);
    for (const f of w.places.finds) if (this.g.p?.found.cars.includes(f.id) && !f.got) w.places.reveal(f, true);
  }
  /** Called after every event. Returns what changed: { champ, page, half, whole, opened, ready, finale, rumors }. */
  finished(ev, win, good) {
    const s = this.s,
      out = {},
      shut = this.data.chapters.filter((c) => !this.due(c.id));
    if (ev.type === 'duel' && win && !s.beaten.includes(ev.champ)) {
      s.beaten.push(ev.champ);
      out.champ = this.champ(ev.champ);
      out.page = this.ch(ev.chapter);
      const side = out.page.side;
      out.half = this.count(side) === this.pages(side).length ? side : null;
      out.whole = this.count() === this.pages().length;
    }
    if (ev.finale && win && !s.done) {
      s.done = true;
      out.finale = true;
    }
    out.opened = shut.filter((c) => this.due(c.id));
    if (good)
      for (const c of this.champs)
        if (!s.beaten.includes(c.id) && !s.met.includes(c.id) && this.ready(c.id)) {
          s.met.push(c.id);
          out.ready = c;
        }
    out.rumors = this.listen();
    return out;
  }
  /** Rumors about hidden cars come with the first good result around a town. */
  listen() {
    const s = this.s,
      L = [];
    for (const f of this.g.entry.places.finds || [])
      if (
        !s.rumors.includes(f.id) &&
        !this.g.p.found.cars.includes(f.id) &&
        this.opened(f.chapter) &&
        this.podiums(f.chapter) >= 1
      ) {
        s.rumors.push(f.id);
        L.push(f);
      }
    return L;
  }
  /** Who is on the grid of a legend's race or of the last race. */
  cast(ev) {
    const P = this.g.entry.people;
    if (ev.type === 'duel') return [{ ...this.champ(ev.champ), boost: 6 }];
    if (!ev.finale) return null;
    // those who came last in the story start in front, one from each side in turn
    const step = (c) => this.pages(c.side).findIndex((q) => q.id === c.chapter),
      L = [...this.champs].sort((a, b) => step(b) - step(a));
    return [{ ...P.boss, boost: 14, edge: 0.012 }, ...L.map((c, i) => ({ ...c, boost: 4 - i * 4 }))];
  }
}
