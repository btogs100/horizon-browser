// Radio stations. Each one is a recipe for the procedural sequencer in audio/music.js.
export default {
  stations: [
    {
      id: 'porch',
      name: 'Front Porch 88',
      style: 'grass',
      bpm: 122,
      key: 55,
      note: 'Banjos, fiddles and nobody in a hurry to stop',
    },
    {
      id: 'alpenglow',
      name: 'Alpenglow',
      style: 'night',
      bpm: 104,
      key: 50,
      note: 'Slow synths for the last light on the peaks',
    },
    { id: 'gravel', name: 'Gravel AM', style: 'twang', bpm: 152, key: 52, note: 'Truck-stop guitars with the reverb left on' },
    { id: 'campfire', name: 'Campfire', style: 'ember', bpm: 74, key: 57, note: 'Quiet songs for parked cars and falling snow' },
  ],
  race: { style: 'chase', bpm: 138, key: 52 },
  menu: { style: 'lodge', bpm: 92, key: 55 },
};
