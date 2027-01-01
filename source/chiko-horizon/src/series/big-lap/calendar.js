// The week around the island, Sunday first. Each day has a theme that decides which events it prefers, at what hour and in what
// weather. sides: from which side of the card the three events of the day come.
export default {
  slots: ['Morning', 'Arvo', 'After dark'],
  days: [
    {
      name: 'Slow Cooker Sunday',
      note: 'Short events with a very long lunch in the middle. The lunch is the main event.',
      pick: (e) => e.tier <= 2 && e.ref < 130,
      hours: [9.5, 16.8, 18.8],
    },
    {
      name: 'Bin Night Monday',
      note: 'Everything has to be at the curb by six, and the ibises are already waiting.',
      pick: (e) => e.type === 'clock' || e.type === 'sprint',
      hours: [8.2, 12.6, 17.4],
    },
    {
      name: 'Dust Up Tuesday',
      note: 'Windows closed, mud flaps on. The pavement has the day off.',
      pick: (e) => e.type === 'cross' || e.dirt,
      hours: [7.8, 12.2, 17],
      weather: ['clear', 'dust', 'clear', 'clear'],
    },
    {
      name: 'Both Ways Wednesday',
      note: 'One race clockwise, one race counterclockwise, and one to find out where everybody went.',
      sides: ['left', 'right', null],
      hours: [10, 14, 20.6],
    },
    {
      name: 'Late Shopping Thursday',
      note: 'The shops are open until nine, the streets are lit, and nobody is shopping.',
      pick: (e) => e.type === 'street' || e.type === 'circuit',
      hours: [20.4, 21.8, 23.2],
    },
    {
      name: 'Knock-off Friday',
      note: 'High Heat. Bring something quick, and an esky for afterward.',
      pick: (e) => e.heat >= 560,
      hours: [15.6, 18, 21],
    },
    {
      name: 'Long Weekend Saturday',
      note: 'Long roads, open windows, and someone in the back who is asking how long it still takes.',
      pick: (e) => e.type === 'sprint' || e.type === 'circuit' || e.ref > 180,
      hours: [9.2, 13, 17.6],
      weather: ['clear', 'clear', 'buster', 'storm'],
    },
  ],
};
