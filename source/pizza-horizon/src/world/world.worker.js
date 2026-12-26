// The world builder in a thread of its own, so that driving never waits for it.
import { createBuilder } from './builder.js';
const handle = createBuilder((m, transfer) => self.postMessage(m, transfer));
self.onmessage = (e) => handle(e.data);
