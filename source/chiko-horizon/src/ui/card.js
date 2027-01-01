// The loyalty card: three boxes for each way around the island, and the seventh one, which is on Nan. The same card lies in the menu and on
// the counter when a stamp comes down on it.
import { h } from './dom.js';
import { portrait, stamp } from './scenery.js';

/** How crooked each stamp landed. */
const TURN = { w1: -9, w2: 7, w3: -4, e1: 11, e2: -7, e3: 5, nan: -8 };
/**
 * pick: (chapter) => properties of its box, which then is a button. fresh: the chapter whose stamp has just been earned.
 * Without `pick` the card is a picture.
 */
export function loyaltyCard(G, { pick = null, fresh = null } = {}) {
  const S = G.story,
    D = S.data,
    fin = D.chapters.find((c) => c.kind === 'final');
  const box = (c) => {
    const last = c === fin,
      who = last ? G.entry.people.boss : S.legend(c.id),
      won = S.won(c.id),
      shut = last ? !S.due(c.id) : !S.opened(c.id),
      ready = !won && (last ? !shut : S.ready(who.id)),
      note = won
        ? last
          ? 'It is on her'
          : `From ${who.name}`
        : shut
          ? last
            ? D.words.final
            : `After ${S.ch(c.after[0]).name}`
          : ready
            ? 'Wants to race you'
            : `${Math.min(D.need, S.podiums(c.id))} of ${D.need} podiums`;
    return h(
      pick ? 'button' : 'div',
      {
        class: `box ${last ? 'seven' : ''} ${won ? 'won' : ''} ${shut ? 'shut' : ''} ${c === fresh ? 'new' : ''}`,
        style: { '--turn': `${TURN[c.id]}deg` },
        ...(pick ? pick(c) : {}),
      },
      h('div', { class: 'face' }, portrait(who.id)),
      won ? stamp(c.id) : null,
      h('b', {}, last ? (won ? 'The seventh stamp' : 'See Nan') : won ? c.page : who.name),
      h('span', { class: 's' }, note),
      ready ? h('span', { class: 'call' }, 'Race') : null,
    );
  };
  return h(
    'div',
    pick
      ? { class: 'loyal', role: 'tablist', 'aria-label': 'Boxes of the loyalty card' }
      : { class: 'loyal', role: 'img', 'aria-label': `Loyalty card, ${S.count()} of ${S.pages().length} stamps` },
    Object.entries(D.sides).map(([side, q]) => [h('h3', {}, q.name, h('span', {}, q.way)), S.pages(side).map(box)]),
    box(fin),
  );
}
