// Radio stations. Each one is a recipe for the procedural sequencer in audio/music.js.
export default {
  stations: [
    {
      id: 'moitie',
      name: 'Radio Moitié',
      style: 'moitie',
      bpm: 124,
      key: 50,
      note: 'Half accordion, half drum machine. The station sits right on the border',
    },
    {
      id: 'basilico',
      name: 'Discoteca Basilico',
      style: 'disco',
      bpm: 118,
      key: 45,
      note: 'Synthesizers from the Italian side, turned up to summer',
    },
    {
      id: 'riviera',
      name: 'Riviera Sel',
      style: 'riviera',
      bpm: 136,
      key: 52,
      note: 'Sunglasses music. It also works indoors',
    },
    {
      id: 'notturno',
      name: 'Radio Notturno',
      style: 'notturno',
      bpm: 92,
      key: 57,
      note: 'Mandolins for people who should be asleep by now',
    },
  ],
  race: { style: 'tarantella', bpm: 148, key: 50 },
  menu: { style: 'bistro', bpm: 152, key: 57 },
};
