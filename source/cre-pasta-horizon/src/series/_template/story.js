// The story of Practice Island: two pages, two cooks, one last race. Add chapters and champions as the region grows.
// A chapter opens when everything in `after` has been won. `kind: 'final'` is the last race, `kind: 'after'` whatever comes behind it.
export default {
  name: 'The Practice Table',
  /** The two sides of the border, in the order in which the recipe page shows them. */
  sides: {
    fr: { name: 'Westland', half: 'The western half', hello: 'Welcome to Westland' },
    it: { name: 'Eastland', half: 'The eastern half', hello: 'Welcome to Eastland' },
  },
  chapters: [
    {
      id: 'west',
      side: 'fr',
      town: 'practice',
      name: 'Practice',
      after: [],
      page: 'The first page',
      text: 'One town and one cook.',
      recipe: ['Copy the folder', 'Change the numbers'],
    },
    {
      id: 'east',
      side: 'it',
      town: 'practice',
      name: 'The Far Side',
      after: [],
      page: 'The second page',
      text: 'No town at all, but a nice road.',
      recipe: ['Bake the roads', 'Drive there'],
    },
    { id: 'table', kind: 'final', after: ['west', 'east'], name: 'The Practice Table', text: 'Both cooks.', recipe: ['Serve'] },
  ],
  intro: [
    'This island is here for practice. It has one town, two countries and a handful of events.',
    'Copy the folder and start changing things.',
  ],
  ending: {
    title: 'That was everything',
    first: 'Well driven, {name}.',
    boss: 'Everybody claps.',
    after: 'Now build the real one.',
  },
  words: {
    road: 'Two pages, two cooks.',
    open: 'Both pages are here.',
    final: 'After both pages',
    last: 'The last race is ready.',
    wait: 'Opens when both pages are here.',
    won: 'You won the practice race.',
    after: { title: 'That was the practice race', text: 'Now build the real one.' },
    dessert: 'After the last race',
  },
  /** Podiums around a town before its cook wants to race. */
  need: 1,
  finale: 'over',
  /** Height of the snow line after 0, 1, 2 pages. */
  snow: [900, 900, 900],
  seasons: [{ id: 'summer', name: 'Summer', snow: 900, note: 'No snow at all.' }],
};
