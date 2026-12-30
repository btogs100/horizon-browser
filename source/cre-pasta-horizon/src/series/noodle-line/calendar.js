// The week along the Noodle Line, Sunday first. Each day has a theme that decides which events it prefers, at what hour and in what
// weather. sides: from which country the three events of the day come.
export default {
  slots: ['Morning', 'Afternoon', 'After dark'],
  days: [
    {
      name: 'Long Lunch Sunday',
      note: 'Short events with a very long break in the middle. The break is the main event.',
      pick: (e) => e.tier <= 2 && e.ref < 130,
      hours: [9.5, 16.8, 18.8],
    },
    {
      name: 'Market Monday',
      note: 'Everything has to be somewhere by noon, and most of it is still in the oven.',
      pick: (e) => e.type === 'clock' || e.type === 'sprint',
      hours: [8.2, 12.6, 17.4],
    },
    {
      name: 'Truffle Tuesday',
      note: 'Noses down, mud flaps on. The pavement has the day off.',
      pick: (e) => e.type === 'cross' || e.dirt,
      hours: [7.8, 12.2, 17],
      weather: ['clear', 'mist', 'storm', 'clear'],
    },
    {
      name: 'Both Sides Wednesday',
      note: 'One race in France, one race in Italy, and one to settle the argument.',
      sides: ['fr', 'it', null],
      hours: [10, 14, 20.6],
    },
    {
      name: 'Night Market Thursday',
      note: 'String lights, narrow streets, and a smell of onions around every corner.',
      pick: (e) => e.type === 'street' || e.type === 'circuit',
      hours: [20.4, 21.8, 23.2],
    },
    {
      name: 'Spicy Friday',
      note: 'High Heat. Bring something quick and a glass of milk.',
      pick: (e) => e.heat >= 560,
      hours: [15.6, 18, 21],
    },
    {
      name: 'Grand Tour Saturday',
      note: 'Long roads, open windows, and a picnic that will not survive the corners.',
      pick: (e) => e.type === 'sprint' || e.type === 'circuit' || e.ref > 180,
      hours: [9.2, 13, 17.6],
      weather: ['clear', 'clear', 'mistral', 'sirocco'],
    },
  ],
};
