import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITS, createRoom } from '../app/room.js';

const line = () => { const got = []; return { got, send: text => got.push(JSON.parse(text)), last: type => got.filter(m => m.type === type).at(-1) }; };
const join = (room, name) => { const l = line(); room.enter(l); room.receive(l, JSON.stringify({ type: 'join', name, color: 2, shape: 1 })); return l; };
const say = (room, l, text) => room.receive(l, JSON.stringify({ type: 'say', text }));

test('a message reaches everyone, the sender too', () => {
  const room = createRoom();
  const a = join(room, 'Asha'), b = join(room, 'Ben');
  say(room, a, 'Hello');
  for (const l of [a, b]) assert.equal(l.last('message').text, 'Hello');
  assert.equal(b.last('message').from.name, 'Asha');
});

test('nobody can speak in another name', () => {
  const room = createRoom();
  const a = join(room, 'Asha');
  room.receive(a, JSON.stringify({ type: 'say', text: 'Hi', from: { name: 'Ben' }, name: 'Ben' }));
  assert.equal(a.last('message').from.name, 'Asha');
});

test('you must join before you can talk, and hear nothing before that', () => {
  const room = createRoom();
  const a = join(room, 'Asha'), quiet = line();
  room.enter(quiet);
  say(room, quiet, 'Boo');
  say(room, a, 'Hello');
  assert.equal(a.got.filter(m => m.type === 'message').length, 1);
  assert.deepEqual(quiet.got, []);
});

test('names and messages are trimmed and shortened, and empty ones are refused', () => {
  const room = createRoom();
  const a = join(room, '  A' + 'a'.repeat(50));
  assert.equal(room.present()[0].name.length, LIMITS.name);
  say(room, a, '   ');
  assert.equal(a.last('message'), undefined);
  say(room, a, 'x'.repeat(900));
  assert.equal(a.last('message').text.length, LIMITS.text);
  assert.equal(join(room, '   ').last('problem').text, 'Please pick a name.');
});

test('someone sending too fast is slowed down, then allowed again', () => {
  let time = 0;
  const room = createRoom({ now: () => time });
  const a = join(room, 'Asha');
  for (let i = 0; i < LIMITS.burst + 3; i++) say(room, a, `m${i}`);
  assert.equal(a.got.filter(m => m.type === 'message').length, LIMITS.burst);
  assert.ok(a.last('problem'));
  time += LIMITS.perMs + 1;
  say(room, a, 'later');
  assert.equal(a.last('message').text, 'later');
});

test('new people get the recent messages', () => {
  const room = createRoom();
  say(room, join(room, 'Asha'), 'Before you came');
  assert.equal(join(room, 'Ben').last('welcome').history[0].text, 'Before you came');
});

test('everyone hears when someone leaves', () => {
  const room = createRoom();
  const a = join(room, 'Asha'), b = join(room, 'Ben');
  room.leave(b);
  assert.equal(a.last('left').name, 'Ben');
  assert.equal(room.present().length, 1);
});

test('broken or unknown messages are ignored', () => {
  const room = createRoom();
  const a = join(room, 'Asha');
  const before = a.got.length;
  for (const bad of ['', '{', 'null', '7', '{"type":"constructor"}', '{"type":"toString"}', '{"type":"say","text":{}}']) room.receive(a, bad);
  assert.equal(a.got.length, before);
});

test('a full room turns people away', () => {
  const room = createRoom();
  for (let i = 0; i < LIMITS.people; i++) assert.ok(room.enter(line()));
  assert.equal(room.enter(line()), false);
});
