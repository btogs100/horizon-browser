// Entry point. ?entry=<id> picks another entry of the series; ?bench=1 runs the streaming benchmark (&seconds=60, &fixed=1, &draw=0).
import './ui/style.css';
import { loadEntry } from './series/index.js';
import { Game } from './game/game.js';

const q = new URLSearchParams(location.search);
const entry = await loadEntry(q.get('entry') || undefined);
document.title = entry.title;
const game = new Game(document.getElementById('view'), entry);
window.__pizza = game; // handy in the console, and used by the automated tests
game.manual = q.has('manual');
try {
  await game.boot();
  if (q.has('bench'))
    (await import('./game/bench.js')).bench(game, {
      seconds: +q.get('seconds') || 150,
      fixed: q.has('fixed'),
      draw: q.get('draw') !== '0',
    });
} catch (e) {
  console.error(e);
  game.ui.fatal('The game could not start', String(e?.message || e));
}
