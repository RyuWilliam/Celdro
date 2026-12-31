import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession, applySessionAction, pickMicrogameId } from '../src/game/session.js';
import { createRace } from '../src/game/race.js';
import { MICROGAME_IDS } from '../src/microgames/rules.js';
import mentiroso from '../src/microgames/mentiroso/rules.js';
import stop from '../src/microgames/stop/rules.js';

test('elegir microjuego al azar no repite el anterior si hay más de uno', () => {
  const ids = ['a', 'b', 'c'];
  // random() = 0: sin anterior elige el primero; con anterior 'a' elige el primero distinto.
  assert.equal(pickMicrogameId(ids, null, () => 0), 'a');
  assert.equal(pickMicrogameId(ids, 'a', () => 0), 'b');
  assert.equal(pickMicrogameId(['solo'], 'solo', () => 0), 'solo');
  assert.equal(pickMicrogameId([], null, () => 0), null);
});

test('la sesión arranca en la ronda 1 con un microjuego del registro', () => {
  const session = createSession(() => 0);
  assert.equal(session.phase, 'round');
  assert.equal(session.round, 1);
  assert.equal(session.microgameId, MICROGAME_IDS[0]);
  assert.equal(session.microgameState.phase, 'writing');
  assert.deepEqual(session.race.positions, { p1: 0, p2: 0 });
});

test('una acción inválida del microjuego no cambia la sesión', () => {
  const session = createSession(() => 0);
  // Validar palabras no tiene sentido mientras se está escribiendo.
  const invalid = { type: 'microgame', action: { type: 'judge', owner: 'p1', category: 'city', valid: true } };
  assert.equal(applySessionAction(session, 'p1', invalid), session);
  assert.equal(applySessionAction(session, 'p1', { type: 'microgame', action: { type: 'bogus' } }), session);
  assert.equal(applySessionAction(session, 'p1', { type: 'nextRound' }), session);
});

test('cuando el microjuego termina, el ganador avanza 2 y se queda esperando la siguiente ronda', () => {
  const session = {
    phase: 'round',
    round: 1,
    race: createRace(),
    microgameId: 'mentiroso',
    microgameState: mentiroso.createState(['p1', 'p2'], { round: 1 }),
    lastRound: null,
  };
  const send = (s, player, action) => applySessionAction(s, player, { type: 'microgame', action });

  let next = session;
  next = send(next, 'p1', { type: 'claim', topic: 'superhéroes', count: 1 });
  assert.equal(next.phase, 'round');
  next = send(next, 'p2', { type: 'challenge' });
  next = send(next, 'p1', { type: 'addItem', text: 'Thor' });
  assert.equal(next.phase, 'round');
  next = send(next, 'p2', { type: 'judge', index: 0, valid: true });

  assert.equal(next.phase, 'roundEnd');
  assert.deepEqual(next.race.positions, { p1: 2, p2: 0 });
  assert.deepEqual(next.lastRound, { round: 1, microgameId: 'mentiroso', result: 'p1' });
  assert.equal(applySessionAction(next, 'p1', { type: 'microgame', action: { type: 'x' } }), next);
});

test('tras ver el resultado, nextRound arranca otra ronda con otro microjuego', () => {
  let session = {
    phase: 'round',
    round: 1,
    race: createRace(),
    microgameId: 'mentiroso',
    microgameState: mentiroso.createState(['p1', 'p2'], { round: 1 }),
    lastRound: null,
  };
  const send = (s, player, action) => applySessionAction(s, player, { type: 'microgame', action });
  session = send(session, 'p1', { type: 'claim', topic: 'superhéroes', count: 1 });
  session = send(session, 'p2', { type: 'challenge' });
  session = send(session, 'p1', { type: 'addItem', text: 'Thor' });
  session = send(session, 'p2', { type: 'judge', index: 0, valid: true });
  assert.equal(session.phase, 'roundEnd');

  // random() = 0 elige el primer microjuego distinto de 'mentiroso'.
  const next = applySessionAction(session, 'p2', { type: 'nextRound' }, () => 0);
  assert.equal(next.phase, 'round');
  assert.equal(next.round, 2);
  assert.notEqual(next.microgameId, 'mentiroso');
  assert.equal(next.microgameState.phase, 'writing');
  assert.deepEqual(next.race.positions, { p1: 2, p2: 0 });
});

test('en empate avanzan 1 los dos', () => {
  const letter = 'M';
  let microgameState = stop.createState(['p1', 'p2'], {
    round: 1,
    random: () => 0.4,
  });
  // Fijamos una letra conocida para que el estado sea predecible.
  microgameState = { ...microgameState, letter };
  let session = {
    phase: 'round',
    round: 1,
    race: createRace(),
    microgameId: 'stop',
    microgameState,
    lastRound: null,
  };
  const send = (s, player, action) => applySessionAction(s, player, { type: 'microgame', action });
  session = send(session, 'p1', { type: 'setWord', category: 'city', value: 'Madrid' });
  session = send(session, 'p2', { type: 'setWord', category: 'city', value: 'Málaga' });
  session = send(session, 'p1', { type: 'stop' });
  session = send(session, 'p2', { type: 'judge', owner: 'p1', category: 'city', valid: true });
  session = send(session, 'p1', { type: 'judge', owner: 'p2', category: 'city', valid: true });

  assert.equal(session.phase, 'roundEnd');
  assert.equal(session.lastRound.result, 'draw');
  assert.deepEqual(session.race.positions, { p1: 1, p2: 1 });
});

test('al llegar a la meta la sesión pasa a gameOver y ya no hay más rondas', () => {
  let session = {
    phase: 'round',
    round: 10,
    race: { positions: { p1: 18, p2: 6 }, roundsPlayed: 9, winner: null },
    microgameId: 'mentiroso',
    microgameState: mentiroso.createState(['p1', 'p2'], { round: 10 }),
    lastRound: null,
  };
  const send = (s, player, action) => applySessionAction(s, player, { type: 'microgame', action });
  // En la ronda 10 el retador es p2; gana p1 al pillarle mintiendo.
  session = send(session, 'p2', { type: 'claim', topic: 'planetas', count: 1 });
  session = send(session, 'p1', { type: 'challenge' });
  session = send(session, 'p2', { type: 'addItem', text: 'Plutón' });
  session = send(session, 'p1', { type: 'judge', index: 0, valid: false });

  assert.equal(session.phase, 'gameOver');
  assert.equal(session.race.winner, 'p1');
  assert.equal(session.race.positions.p1, 20);
  assert.equal(applySessionAction(session, 'p1', { type: 'nextRound' }), session);
});
