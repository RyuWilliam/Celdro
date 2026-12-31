import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../party/room.js';
import mentiroso from '../src/microgames/mentiroso/rules.js';

function mentirosoRoom() {
  const room = new Room(() => 0);
  room.session = {
    phase: 'round',
    round: 1,
    race: { positions: { p1: 0, p2: 0 }, roundsPlayed: 0, winner: null },
    microgameId: 'mentiroso',
    microgameState: mentiroso.createState(['p1', 'p2'], { round: 1 }),
    lastRound: null,
  };
  return room;
}

test('la sala asigna p1 al primero que entra y p2 al segundo', () => {
  const room = new Room(() => 0);
  assert.deepEqual(room.join('conn-a'), { ok: true, playerId: 'p1' });
  assert.equal(room.players, 1);
  assert.deepEqual(room.join('conn-b'), { ok: true, playerId: 'p2' });
  assert.equal(room.players, 2);
  assert.equal(room.playerIdOf('conn-a'), 'p1');
  assert.equal(room.playerIdOf('conn-b'), 'p2');
});

test('un tercer jugador se encuentra la sala llena', () => {
  const room = new Room(() => 0);
  room.join('a');
  room.join('b');
  assert.deepEqual(room.join('c'), { ok: false, reason: 'full' });
  assert.equal(room.players, 2);
});

test('reconectar con el mismo id mantiene su asiento', () => {
  const room = new Room(() => 0);
  room.join('a');
  room.join('b');
  assert.deepEqual(room.join('a'), { ok: true, playerId: 'p1' });
  assert.equal(room.players, 2);
});

test('si alguien se va, su asiento queda libre para que vuelva', () => {
  const room = new Room(() => 0);
  room.join('a');
  room.join('b');
  assert.equal(room.leave('b'), 1);
  assert.deepEqual(room.join('b2'), { ok: true, playerId: 'p2' });
});

test('cuando se va el último jugador la sala empieza partida nueva', () => {
  const room = new Room(() => 0);
  room.join('a');
  room.join('b');
  const before = room.session;
  room.leave('a');
  assert.equal(room.session, before);
  room.leave('b');
  assert.notEqual(room.session, before);
  assert.equal(room.session.round, 1);
  assert.equal(room.session.race.roundsPlayed, 0);
});

test('las acciones usan el asiento de la conexión, no lo que diga el cliente', () => {
  const room = mentirosoRoom();
  room.join('a'); // p1
  room.join('b'); // p2

  // 'b' es p2: no es el retador de la ronda 1, su afirmación se ignora.
  assert.equal(room.handleAction('b', { type: 'microgame', action: { type: 'claim', topic: 'x', count: 2 } }), null);

  const next = room.handleAction('a', { type: 'microgame', action: { type: 'claim', topic: 'superhéroes', count: 1 } });
  assert.equal(next.phase, 'round');
  assert.equal(next.microgameState.phase, 'challenge');

  // Una conexión sin asiento no puede actuar.
  assert.equal(room.handleAction('intruso', { type: 'nextRound' }), null);
});

test('la partida completa se juega a través de la sala', () => {
  const room = mentirosoRoom();
  room.join('a');
  room.join('b');
  const send = (conn, action) => room.handleAction(conn, { type: 'microgame', action });
  send('a', { type: 'claim', topic: 'superhéroes', count: 1 });
  send('b', { type: 'challenge' });
  send('a', { type: 'addItem', text: 'Thor' });
  const afterJudge = send('b', { type: 'judge', index: 0, valid: true });
  assert.equal(afterJudge.phase, 'roundEnd');
  assert.deepEqual(afterJudge.race.positions, { p1: 2, p2: 0 });
  assert.deepEqual(afterJudge.lastRound, { round: 1, microgameId: 'mentiroso', result: 'p1' });
});
