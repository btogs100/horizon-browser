// Radio stations. Each one is a recipe for the procedural sequencer in audio/music.js.
export default {
  stations: [
    {
      id: 'sombra',
      name: 'Radio Sombra FM',
      style: 'cumbia',
      bpm: 98,
      key: 57,
      note: 'Cumbia with the bass turned the right way up',
    },
    { id: 'neon', name: 'Noche Neón', style: 'synth', bpm: 112, key: 52, note: 'Synths for empty coast roads' },
    { id: 'polvo', name: 'Polvo y Cuerda', style: 'surf', bpm: 146, key: 52, note: 'Desert guitars, maximum spring reverb' },
    { id: 'calma', name: 'Calma', style: 'lofi', bpm: 78, key: 60, note: 'For parked cars and long shadows' },
  ],
  race: { style: 'race', bpm: 128, key: 50 },
  menu: { style: 'menu', bpm: 88, key: 57 },
};
