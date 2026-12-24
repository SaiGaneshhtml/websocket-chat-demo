import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { request } from 'node:http';
import { WebSocket } from 'ws';
import { createApp } from '../server/app.js';

let app, port;
before(async () => { app = createApp({ heartbeatMs: 100 }); port = await app.listen(0); });
after(() => app.close());

const next = (socket, type) => new Promise(done => socket.on('message', raw => { const m = JSON.parse(raw); if (m.type === type) done(m); }));
async function person(name) {
  const socket = new WebSocket(`ws://localhost:${port}/ws`);
  await new Promise(done => socket.once('open', done));
  const welcome = next(socket, 'welcome');
  socket.send(JSON.stringify({ type: 'join', name }));
  await welcome;
  return socket;
}

test('two real connections can talk, and the text arrives exactly as typed', async () => {
  const [a, b] = [await person('Asha'), await person('Ben')];
  const heard = next(b, 'message');
  a.send(JSON.stringify({ type: 'say', text: '<img src=x onerror=alert(1)>' }));
  assert.equal((await heard).text, '<img src=x onerror=alert(1)>');
  const left = next(a, 'left');
  b.close();
  assert.equal((await left).name, 'Ben');
  a.close();
});

test('the server answers a ping, so the page can measure the delay', async () => {
  const a = await person('Asha');
  const pong = next(a, 'pong');
  a.send(JSON.stringify({ type: 'ping', t: 42 }));
  assert.equal((await pong).t, 42);
  a.close();
});

test('serves the page, and nothing outside its folder', async () => {
  const get = path => new Promise((done, fail) => request({ port, path }, res => { let body = ''; res.on('data', d => { body += d; }).on('end', () => done({ status: res.statusCode, body })); }).on('error', fail).end());
  assert.match((await get('/')).body, /<!doctype html>/i);
  assert.equal((await get('/health')).body, 'ok');
  for (const path of ['/../server/index.js', '/..%2fserver%2findex.js', '/%2e%2e/server/package.json', '/nope.js', '/%']) assert.notEqual((await get(path)).status, 200, path);
});
