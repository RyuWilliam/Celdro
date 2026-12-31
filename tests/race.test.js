import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TRACK_LENGTH,
  WIN_STEP,
  DRAW_STEP,
  createRace,
  applyResult,
} from '../src/game/race.js';

test('la carrera empieza con los dos jugadores en la salida', () => {
  const race = createRace();
  assert.deepEqual(race.positions, { p1: 0, p2: 0 });
  assert.equal(race.winner, null);
  assert.equal(race.roundsPlayed, 0);
});

test('quien gana la ronda avanza 2 casillas', () => {
  const race = applyResult(createRace(), 'p1');
  assert.deepEqual(race.positions, { p1: WIN_STEP, p2: 0 });
  assert.equal(race.roundsPlayed, 1);
});

test('en empate avanzan 1 casilla los dos', () => {
  const race = applyResult(createRace(), 'draw');
  assert.deepEqual(race.positions, { p1: DRAW_STEP, p2: DRAW_STEP });
});

test('un resultado inválido no cambia nada', () => {
  const start = createRace();
  assert.equal(applyResult(start, 'nadie'), start);
  assert.equal(applyResult(start, null), start);
});

test('la posición se queda en la meta aunque el salto se pase', () => {
  let race = { positions: { p1: TRACK_LENGTH - 1, p2: 0 }, roundsPlayed: 3, winner: null };
  race = applyResult(race, 'p1');
  assert.equal(race.positions.p1, TRACK_LENGTH);
  assert.equal(race.winner, 'p1');
});

test('se gana al llegar a la casilla 20', () => {
  let race = createRace();
  for (let i = 0; i < 9; i++) race = applyResult(race, 'p2');
  assert.equal(race.positions.p2, 18);
  assert.equal(race.winner, null);
  race = applyResult(race, 'p2');
  assert.equal(race.positions.p2, 20);
  assert.equal(race.winner, 'p2');
});

test('si los dos llegan a la meta en el mismo empate, la carrera queda empatada', () => {
  let race = { positions: { p1: 19, p2: 19 }, roundsPlayed: 10, winner: null };
  race = applyResult(race, 'draw');
  assert.deepEqual(race.positions, { p1: 20, p2: 20 });
  assert.equal(race.winner, 'tie');
});

test('cuando la carrera termina ya no se aplican más rondas', () => {
  let race = createRace();
  for (let i = 0; i < 10; i++) race = applyResult(race, 'p1');
  assert.equal(race.winner, 'p1');
  assert.equal(applyResult(race, 'p2'), race);
});
