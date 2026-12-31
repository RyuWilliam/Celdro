import { test } from 'node:test';
import assert from 'node:assert/strict';
import stop, { LETTERS, CATEGORIES } from '../src/microgames/stop/rules.js';

const word = (type, category, value) => ({ type, category, value });

function stateWithLetter(letter = 'M') {
  const index = LETTERS.indexOf(letter);
  return stop.createState(['p1', 'p2'], { round: 1, random: () => index / LETTERS.length });
}

function fill(state, player, words) {
  let next = state;
  for (const { id } of CATEGORIES) {
    next = stop.applyAction(next, player, word('setWord', id, words[id] ?? ''));
  }
  return next;
}

test('empieza escribiendo con una letra del juego', () => {
  const state = stateWithLetter('M');
  assert.equal(state.phase, 'writing');
  assert.equal(state.letter, 'M');
});

test('cada jugador escribe solo en sus propias palabras', () => {
  let state = stateWithLetter();
  state = fill(state, 'p1', { city: 'Madrid' });
  assert.equal(state.words.p1.city, 'Madrid');
  assert.equal(state.words.p2.city, '');
});

test('las palabras del rival no se ven hasta que alguien pulsa STOP', () => {
  let state = stateWithLetter();
  state = fill(state, 'p1', { city: 'Madrid' });
  assert.equal(stop.getView(state, 'p2').opponentWords, null);

  state = stop.applyAction(state, 'p1', { type: 'stop' });
  assert.equal(state.phase, 'validating');
  assert.equal(state.stoppedBy, 'p1');
  assert.equal(stop.getView(state, 'p2').opponentWords.city, 'Madrid');
});

test('tras pulsar STOP ya no se pueden cambiar las palabras', () => {
  let state = stop.applyAction(stateWithLetter(), 'p1', { type: 'stop' });
  const next = stop.applyAction(state, 'p1', word('setWord', 'city', 'Madrid'));
  assert.equal(next, state);
});

test('cada uno valida las palabras del rival y gana quien tenga más válidas', () => {
  let state = stateWithLetter();
  state = fill(state, 'p1', { city: 'Madrid', name: 'Manuel', food: 'Manzana' });
  state = fill(state, 'p2', { city: 'Málaga', name: 'Marta', food: 'Meloja' });
  state = stop.applyAction(state, 'p2', { type: 'stop' });

  // p2 valida las palabras de p1: todas buenas.
  for (const { id } of CATEGORIES) {
    if (state.words.p1[id] === '') continue;
    state = stop.applyAction(state, 'p2', { type: 'judge', owner: 'p1', category: id, valid: true });
  }
  assert.equal(state.phase, 'validating');

  // p1 valida las de p2: la comida no vale.
  for (const { id } of CATEGORIES) {
    if (state.words.p2[id] === '') continue;
    state = stop.applyAction(state, 'p1', {
      type: 'judge',
      owner: 'p2',
      category: id,
      valid: id !== 'food',
    });
  }

  assert.equal(state.phase, 'done');
  assert.deepEqual(state.scores, { p1: 3, p2: 2 });
  assert.equal(stop.getResult(state), 'p1');
});

test('si empatan a palabras válidas el resultado es empate', () => {
  let state = stateWithLetter();
  state = fill(state, 'p1', { city: 'Madrid' });
  state = fill(state, 'p2', { city: 'Málaga' });
  state = stop.applyAction(state, 'p1', { type: 'stop' });
  state = stop.applyAction(state, 'p2', { type: 'judge', owner: 'p1', category: 'city', valid: true });
  state = stop.applyAction(state, 'p1', { type: 'judge', owner: 'p2', category: 'city', valid: true });
  assert.equal(stop.getResult(state), 'draw');
  assert.deepEqual(state.scores, { p1: 1, p2: 1 });
});

test('no se puede validar las palabras propias', () => {
  let state = fill(stateWithLetter(), 'p1', { city: 'Madrid' });
  state = stop.applyAction(state, 'p1', { type: 'stop' });
  const next = stop.applyAction(state, 'p1', { type: 'judge', owner: 'p1', category: 'city', valid: true });
  assert.equal(next, state);
});
