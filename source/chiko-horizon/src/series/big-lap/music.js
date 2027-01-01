// Radio stations. Each one is a recipe for the procedural sequencer in audio/music.js.
export default {
  stations: [
    {
      id: 'publichouse',
      name: 'Pub Rock 40 Degrees',
      style: 'pub',
      bpm: 132,
      key: 45,
      note: 'Loud guitars from a room with sticky carpet. The carpet is part of the sound',
    },
    {
      id: 'saltwater',
      name: 'Saltwater FM',
      style: 'surf',
      bpm: 158,
      key: 52,
      note: 'Reverb, sunscreen and one very wet guitar',
    },
    {
      id: 'shed',
      name: 'The Shed After Dark',
      style: 'dance',
      bpm: 126,
      key: 41,
      note: 'Live from the second stage. The roof is made of iron, and it joins in',
    },
    {
      id: 'verandah',
      name: 'Veranda Dub',
      style: 'dub',
      bpm: 78,
      key: 43,
      note: 'Bass for people in hammocks. Please do not get up',
    },
  ],
  race: { style: 'bushband', bpm: 164, key: 50 },
  menu: { style: 'lounge', bpm: 112, key: 53 },
};
