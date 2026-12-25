// The festival week, Sunday first. Each day has a theme that decides which events it prefers, at what hour and in what weather.
export default {
  slots: ['Mañana', 'Mediodía', 'Noche'],
  days: [
    {
      name: 'Domingo de Siesta',
      note: 'Slow Sunday: short events, soft light.',
      pick: (e) => e.tier <= 2 && e.ref < 200,
      hours: [8.5, 17.5, 19],
    },
    {
      name: 'Lunes de Lodo',
      note: 'Dirt under the nails.',
      pick: (e) => e.type === 'cross' || e.id === 'fiebre',
      hours: [7.5, 12, 16.5],
      weather: ['clear', 'rain', 'dust'],
    },
    {
      name: 'Martes de Curvas',
      note: 'Point to point, preferably sideways.',
      pick: (e) => e.type === 'sprint',
      hours: [9, 14, 18.2],
    },
    {
      name: 'Miércoles de Medio',
      note: 'Halfway through the week, half a sandwich in hand.',
      hours: [10, 12.5, 20.5],
    },
    {
      name: 'Jueves Nocturno',
      note: 'Neon, lamplight and long shadows.',
      pick: (e) => e.type === 'street' || e.type === 'circuit',
      hours: [20.5, 22, 23.5],
    },
    { name: 'Viernes de Fuego', note: 'High Heat. Bring something quick.', pick: (e) => e.heat >= 560, hours: [16, 18, 21] },
    {
      name: 'Sábado Largo',
      note: 'Laps, laps, laps.',
      pick: (e) => e.type === 'circuit' || e.ref > 180,
      hours: [9.5, 13, 17],
    },
  ],
};
