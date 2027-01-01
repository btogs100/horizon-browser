// The story of Practice Island: two stamps, two legends, one last race. Add chapters and champions as the region grows.
// A chapter opens when everything in `after` has been won. `kind: 'final'` is the last race, `kind: 'after'` whatever comes behind it.
export default {
  name: 'The Practice Lap',
  /** The two sides of the card, in the order in which the card shows them. */
  sides: {
    left: { name: 'Westland', half: 'The left side of the card', way: 'Turn left' },
    right: { name: 'Eastland', half: 'The right side of the card', way: 'Turn right' },
  },
  chapters: [
    {
      id: 'west',
      side: 'left',
      town: 'practice',
      name: 'Practice',
      after: [],
      page: 'The first stamp',
      text: 'One town and one legend.',
      rules: ['Copy the folder', 'Change the numbers'],
    },
    {
      id: 'east',
      side: 'right',
      town: 'practice',
      name: 'The Far Side',
      after: [],
      page: 'The second stamp',
      text: 'No town at all, but a nice road.',
      rules: ['Bake the roads', 'Drive there'],
    },
    { id: 'last', kind: 'final', after: ['west', 'east'], name: 'The Practice Lap', text: 'Both legends.', rules: ['Serve'] },
  ],
  intro: [
    'This island is here for practice. It has one town, two parts and a handful of events.',
    'Copy the folder and start changing things.',
  ],
  ending: {
    title: 'That was everything',
    first: 'Well driven, {name}.',
    boss: 'Everybody claps.',
    after: 'Now build the real one.',
  },
  words: {
    road: 'Two stamps, two legends.',
    open: 'Both stamps are on the card.',
    final: 'After both stamps',
    last: 'The last race is ready.',
    wait: 'Opens when both stamps are on the card.',
    won: 'You won the practice race.',
    after: { title: 'That was the practice race', text: 'Now build the real one.' },
    dessert: 'After the last race',
  },
  /** Podiums around a town before its legend wants to race. */
  need: 1,
  finale: 'over',
  /** Height of the snow line after 0, 1, 2 stamps. */
  snow: [900, 900, 900],
  seasons: [{ id: 'dry', name: 'The Dry', snow: 900, note: 'No snow at all.' }],
};
