// The week in Timber County, Sunday first. Each day has a theme that decides which events it prefers, at what hour and in what weather.
export default {
  slots: ['Morning', 'Afternoon', 'After dark'],
  days: [
    {
      name: 'Slow Sunday',
      note: 'Short events and long shadows. Church first, then corners.',
      pick: (e) => e.tier <= 2 && e.ref < 150,
      hours: [9, 16.8, 18.4],
    },
    {
      name: 'Muddy Monday',
      note: 'The pavement has the day off.',
      pick: (e) => e.type === 'cross' || e.dirt,
      hours: [7.8, 12.2, 16.6],
      weather: ['clear', 'storm', 'chinook'],
    },
    {
      name: 'Uphill Tuesday',
      note: 'Whatever it is, it starts at the bottom.',
      pick: (e) => e.type === 'climb' || e.type === 'versus',
      hours: [9.4, 14, 18],
    },
    {
      name: 'Two-topping Wednesday',
      note: 'Half the week gone, half the pizza left.',
      hours: [10, 13, 20.6],
    },
    {
      name: 'Neon Thursday',
      note: 'Street lights, store fronts and very little parking.',
      pick: (e) => e.type === 'street' || e.type === 'circuit',
      hours: [20.4, 21.8, 23.2],
    },
    { name: 'Hot Friday', note: 'High Heat. Bring something quick.', pick: (e) => e.heat >= 560, hours: [15.6, 17.8, 21] },
    {
      name: 'Big Saturday',
      note: 'Long roads, big sky, packed lunch.',
      pick: (e) => e.type === 'sprint' || e.type === 'circuit' || e.ref > 180,
      hours: [9.2, 13, 17.2],
    },
  ],
};
