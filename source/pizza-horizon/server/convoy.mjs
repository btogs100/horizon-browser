#!/usr/bin/env node
// The convoy relay. It passes small messages between the members of a convoy, keeps nothing, and hands out the built game too,
// so that one command is enough for friends to play together:
//
//   npm run build:single
//   npm run convoy
//
// Options, as environment variables:
//   PORT=8480             port to listen on
//   HOST=0.0.0.0          address to listen on (127.0.0.1 = this computer only)
//   ORIGINS=https://a.b   web pages from other addresses that may connect, separated by commas (* = any)
//   TLS_CERT, TLS_KEY     files of a certificate, to serve https and wss directly
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { WebSocketServer } from 'ws';

const MAX = {
  clients: 500,
  perAddress: 40,
  rooms: 4, // channels one client may be in
  seats: 12, // members of one convoy channel; the game itself stops at eight
  lobby: 500,
  message: 6144, // bytes of one message
  own: 4096, // bytes of the object a member keeps on a channel
  rate: 70, // messages a second, with bursts of twice that
};
const GRACE = 8000, // how long a member who lost the line keeps the seat
  BEAT = 15000;
const NAME = /^[a-z0-9][a-z0-9_.-]{0,47}$/,
  LOBBY = 'lobby';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

/** Starts a relay. files: folder of the built game to hand out, or null. Returns { port, rooms, close }. */
export function relay({
  port = 8480,
  host = '0.0.0.0',
  origins = [],
  files = null,
  tls = null,
  limits = {},
  grace = GRACE,
} = {}) {
  const lim = { ...MAX, ...limits },
    rooms = new Map(), // name -> Map(id -> member)
    clients = new Set(),
    root = files && fs.realpathSync(files);
  const page = (q, r) => {
    if (q.method !== 'GET' && q.method !== 'HEAD') return r.writeHead(405).end();
    let name = '/';
    try {
      name = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    } catch (e) {
      return r.writeHead(400).end();
    }
    if (name.endsWith('/')) name += 'index.html';
    const file = root && path.join(root, path.normalize(name));
    if (!file || !file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      r.writeHead(root ? 404 : 200, { 'content-type': 'text/plain; charset=utf-8' });
      return r.end(
        root
          ? 'Not here.\n'
          : 'The convoy relay is running. Build the game with "npm run build:single" to have it served here too.\n',
      );
    }
    r.writeHead(200, {
      'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
      'content-length': fs.statSync(file).size,
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    if (q.method === 'HEAD') return r.end();
    fs.createReadStream(file).pipe(r);
  };
  const server = tls ? https.createServer(tls, page) : http.createServer(page);
  let at = null; // where friends on the same network find the game
  /** This computer, or a web server in front of the relay. */
  const near = (ip) => /^(::1|(::ffff:)?127\.)/.test(ip);
  server.on('clientError', (e, s) => s.destroy());

  /** Pages from this server, from this computer, and from a file on disk may connect. Others only when they are on the list. */
  const welcome = (q) => {
    const o = q.headers.origin;
    if (!o || o === 'null' || o === 'file://' || origins.includes('*') || origins.includes(o)) return true;
    try {
      const u = new URL(o);
      return u.host === q.headers.host || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
    } catch (e) {
      return false;
    }
  };
  const wss = new WebSocketServer({
    server,
    path: '/convoy',
    maxPayload: lim.message,
    perMessageDeflate: false,
    verifyClient: ({ req }) => {
      const ip = req.socket.remoteAddress || '';
      return (
        welcome(req) &&
        clients.size < lim.clients &&
        (near(ip) || [...clients].filter((c) => c.ip === ip).length < lim.perAddress)
      );
    },
  });
  const say = (c, m) => {
    if (c.ws.readyState === 1 && c.ws.bufferedAmount < 1e6) c.ws.send(m);
  };
  const tell = (room, from, m) => {
    const t = JSON.stringify(m);
    for (const [id, p] of rooms.get(room) || []) if (id !== from && p.client) say(p.client, t);
  };
  const leave = (room, id) => {
    const R = rooms.get(room),
      p = R?.get(id);
    if (!p) return;
    clearTimeout(p.gone);
    R.delete(id);
    if (R.size) tell(room, id, ['gone', room, id]);
    else rooms.delete(room);
  };
  /** Only plain, small objects are kept. */
  const fits = (o) => o && typeof o === 'object' && !Array.isArray(o) && Buffer.byteLength(JSON.stringify(o)) <= lim.own;
  const merge = (a, b) => {
    const o = { ...a };
    for (const k of Object.keys(b)) b[k] === null ? delete o[k] : (o[k] = b[k]);
    return o;
  };

  wss.on('connection', (ws, req) => {
    const c = { ws, ip: req.socket.remoteAddress, id: null, rooms: new Set(), alive: true, budget: lim.rate * 2, at: Date.now() };
    clients.add(c);
    ws.on('pong', () => {
      c.alive = true;
    });
    ws.on('error', () => ws.terminate());
    ws.on('message', (raw, binary) => {
      const now = Date.now();
      c.budget = Math.min(lim.rate * 2, c.budget + ((now - c.at) / 1000) * lim.rate);
      c.at = now;
      if (--c.budget < 0) return c.budget < -lim.rate * 10 ? ws.terminate() : undefined;
      let m;
      try {
        m = JSON.parse(raw);
      } catch (e) {
        return ws.terminate();
      }
      if (binary || !Array.isArray(m)) return ws.terminate();
      const [what, a, b] = m;
      if (!c.id) {
        if (what !== 'hi' || typeof b !== 'string' || b.length < 16 || b.length > 64) return ws.terminate();
        c.id = createHash('sha256').update(b).digest('hex').slice(0, 12); // the key stays private, the name derived from it is public
        for (const o of clients)
          if (o !== c && o.id === c.id) {
            o.replaced = true;
            o.ws.terminate();
          }
        // the player whose computer runs this gets to know the address that friends can use
        return say(c, JSON.stringify(['hi', c.id, near(c.ip) && root ? at : null]));
      }
      if (typeof a !== 'string' || !NAME.test(a)) return;
      if (what === 'join') {
        const R = rooms.get(a) || new Map(),
          old = R.get(c.id);
        if (!old && (c.rooms.size >= lim.rooms || R.size >= (a === LOBBY ? lim.lobby : lim.seats)))
          return say(c, JSON.stringify(['no', a, 'full']));
        clearTimeout(old?.gone);
        const p = { client: c, data: fits(b) ? merge({}, b) : {} };
        R.set(c.id, p);
        rooms.set(a, R);
        c.rooms.add(a);
        say(c, JSON.stringify(['room', a, [...R].filter(([id]) => id !== c.id).map(([id, q]) => [id, q.data])]));
        tell(a, c.id, ['set', a, c.id, p.data]);
      } else if (what === 'set') {
        const p = rooms.get(a)?.get(c.id);
        if (!p || !b || typeof b !== 'object' || Array.isArray(b)) return;
        const next = merge(p.data, b);
        if (!fits(next)) return;
        p.data = next;
        if (a !== LOBBY) return tell(a, c.id, ['set', a, c.id, b]);
        // everybody hears the lobby, so nobody gets to chatter there: twice a second at most
        p.news = { ...p.news, ...b };
        p.late ||= setTimeout(
          () => {
            p.late = null;
            if (rooms.get(a)?.get(c.id) === p) tell(a, c.id, ['set', a, c.id, p.news]);
            p.news = null;
          },
          Math.max(0, (p.said || 0) + 500 - now),
        );
        p.said = Math.max(now, (p.said || 0) + 500);
      } else if (what === 'leave') {
        c.rooms.delete(a);
        leave(a, c.id);
      }
    });
    ws.on('close', (code) => {
      clients.delete(c);
      if (c.replaced) return;
      for (const r of c.rooms) {
        const p = rooms.get(r)?.get(c.id);
        if (p?.client !== c) continue;
        p.client = null;
        // a closed page is gone at once; a broken line gets a moment to come back
        if (code === 1000 || code === 1001) leave(r, c.id);
        else p.gone = setTimeout(() => leave(r, c.id), grace);
      }
    });
  });
  const beat = setInterval(() => {
    for (const c of clients) {
      if (!c.alive) {
        c.ws.terminate();
        continue;
      }
      c.alive = false;
      c.ws.ping();
    }
  }, BEAT);
  beat.unref();
  return new Promise((ok, no) => {
    server.once('error', no);
    server.listen(port, host, () => {
      const lan = host === '0.0.0.0' ? addresses()[0] : host;
      at = lan && !near(lan) ? `${tls ? 'https' : 'http'}://${lan}:${server.address().port}/` : null;
      ok({
        port: server.address().port,
        rooms,
        clients,
        close: () => {
          clearInterval(beat);
          for (const R of rooms.values()) for (const p of R.values()) clearTimeout(p.gone);
          for (const c of clients) c.ws.terminate();
          wss.close();
          return new Promise((r) => {
            server.close(r);
            server.closeAllConnections();
          });
        },
      });
    });
  });
}
/** Addresses of this computer on its networks. */
const addresses = () =>
  Object.values(os.networkInterfaces())
    .flat()
    .filter((n) => n.family === 'IPv4' && !n.internal)
    .map((n) => n.address);

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(import.meta.filename)) {
  const E = process.env,
    here = path.resolve(import.meta.dirname, '..');
  const files =
    ['dist-single', 'dist'].map((d) => path.join(here, d)).find((d) => fs.existsSync(path.join(d, 'index.html'))) || null;
  const tls = E.TLS_CERT && E.TLS_KEY ? { cert: fs.readFileSync(E.TLS_CERT), key: fs.readFileSync(E.TLS_KEY) } : null;
  const origins = (E.ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  try {
    const host = E.HOST || '0.0.0.0',
      r = await relay({ port: +(E.PORT || 8480), host, origins, files, tls });
    const at = (h) => `${tls ? 'https' : 'http'}://${h}:${r.port}/`;
    console.log(
      files
        ? 'The game and the convoy relay are running.'
        : 'The convoy relay is running. "npm run build:single" adds the game to it.',
    );
    console.log(`  On this computer:   ${at('localhost')}`);
    if (host === '0.0.0.0') for (const a of addresses()) console.log(`  For your friends:   ${at(a)}   (same network)`);
    console.log('Stop it with Ctrl+C.');
  } catch (e) {
    console.error(
      e.code === 'EADDRINUSE'
        ? `Port ${E.PORT || 8480} is already in use. Pick another one: PORT=8481 npm run convoy`
        : e.message,
    );
    process.exit(1);
  }
}
