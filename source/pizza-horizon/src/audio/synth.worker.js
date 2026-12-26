// Renders engine loops, sound effects and music away from the main thread.
import { renderBlock } from './music.js';
import { renderEngine } from './engine-synth.js';
import { SFX } from './sfx.js';
self.onmessage = (e) => {
  const m = e.data;
  if (m.t === 'music') {
    const b = renderBlock(m.recipe, m.index, m.seed, m.sr);
    self.postMessage({ t: 'music', id: m.id, index: m.index, L: b.L, R: b.R, dur: b.dur, sr: b.sr }, [b.L.buffer, b.R.buffer]);
  } else if (m.t === 'engine') {
    const loops = renderEngine(m.type, m.redline, m.idle, m.sr);
    self.postMessage(
      { t: 'engine', key: m.key, loops, sr: m.sr },
      loops.flatMap((l) => [l.on.buffer, l.off.buffer]),
    );
  } else if (m.t === 'sfx')
    for (const k of m.names || Object.keys(SFX)) {
      const x = SFX[k](m.sr);
      self.postMessage({ t: 'sfx', name: k, x, sr: m.sr }, [x.buffer]);
    }
};
