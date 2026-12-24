import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { createRoom } from '../app/room.js';

const FILES = fileURLToPath(new URL('../app', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'"
};

/** The page and the chat share one server and one port. */
export function createApp({ heartbeatMs = 30_000 } = {}) {
  const room = createRoom();

  const http = createServer(async (req, res) => {
    const reply = (code, text) => res.writeHead(code, { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8' }).end(text);
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(405, 'Only GET is allowed.');
    let path;
    try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return reply(400, 'Bad address.'); }
    if (path === '/health') return reply(200, 'ok');
    const file = normalize(join(FILES, path.endsWith('/') ? path + 'index.html' : path));
    const type = TYPES[extname(file)];
    if (!file.startsWith(FILES + sep) || !type) return reply(404, 'Not found.');
    try { if (!(await stat(file)).isFile()) throw new Error(); } catch { return reply(404, 'Not found.'); }
    res.writeHead(200, { ...HEADERS, 'Content-Type': type });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });

  // The upgrade from a web request to an open line happens at /ws.
  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 4096 });
  wss.on('connection', line => {
    line.alive = true;
    line.on('pong', () => { line.alive = true; });
    line.on('error', () => line.terminate());
    if (!room.enter(line)) return line.close(1013, 'full');
    line.on('message', data => room.receive(line, data.toString()));
    line.on('close', () => room.leave(line));
  });

  // Lines can die silently, for example when a laptop sleeps. Anyone who misses a heartbeat is removed.
  const heartbeat = setInterval(() => {
    for (const line of wss.clients) {
      if (!line.alive) { line.terminate(); continue; }
      line.alive = false;
      line.ping();
    }
  }, heartbeatMs);

  return {
    listen: port => new Promise(done => http.listen(port, () => done(http.address().port))),
    close: () => new Promise(done => { clearInterval(heartbeat); for (const line of wss.clients) line.terminate(); wss.close(() => http.close(() => done())); })
  };
}
