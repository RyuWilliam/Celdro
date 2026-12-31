import { test } from 'node:test';
import assert from 'node:assert/strict';
import mentiroso from '../src/microgames/mentiroso/rules.js';

const claim = (topic, count) => ({ type: 'claim', topic, count });

test('el rol de retador se alterna entre rondas', () => {
  assert.equal(mentiroso.createState(['p1', 'p2'], { round: 1 }).claimant, 'p1');
  assert.equal(mentiroso.createState(['p1', 'p2'], { round: 2 }).claimant, 'p2');
});

test('solo el retador puede hacer la afirmación y debe ser válida', () => {
  const state = mentiroso.createState(['p1', 'p2'], { round: 1 });
  assert.equal(mentiroso.applyAction(state, 'p2', claim('superhéroes', 3)), state);
  assert.equal(mentiroso.applyAction(state, 'p1', claim('', 3)), state);
  assert.equal(mentiroso.applyAction(state, 'p1', claim('superhéroes', 0)), state);
  assert.equal(mentiroso.applyAction(state, 'p1', claim('superhéroes', 99)), state);

  const next = mentiroso.applyAction(state, 'p1', claim('superhéroes', 3));
  assert.equal(next.phase, 'challenge');
  assert.deepEqual(next.claim, { topic: 'superhéroes', count: 3 });
});

test('el rival dice mentiroso y el retador lista las N cosas', () => {
  let state = mentiroso.applyAction(
    mentiroso.createState(['p1', 'p2'], { round: 1 }),
    'p1',
    claim('superhéroes', 2),
  );
  assert.equal(mentiroso.applyAction(state, 'p1', { type: 'challenge' }), state);
  state = mentiroso.applyAction(state, 'p2', { type: 'challenge' });
  assert.equal(state.phase, 'listing');

  // Solo el retador añade elementos.
  assert.equal(mentiroso.applyAction(state, 'p2', { type: 'addItem', text: 'Iron Man' }), state);

  state = mentiroso.applyAction(state, 'p1', { type: 'addItem', text: 'Iron Man' });
  assert.equal(state.phase, 'listing');
  state = mentiroso.applyAction(state, 'p1', { type: 'addItem', text: 'Thor' });
  assert.equal(state.phase, 'validating');
  assert.deepEqual(state.items, ['Iron Man', 'Thor']);
  assert.deepEqual(state.verdicts, [null, null]);
});

test('si todas las palabras valen gana el retador; si una falla, gana el rival', () => {
  const base = () => {
    let state = mentiroso.createState(['p1', 'p2'], { round: 1 });
    state = mentiroso.applyAction(state, 'p1', claim('superhéroes', 2));
    state = mentiroso.applyAction(state, 'p2', { type: 'challenge' });
    state = mentiroso.applyAction(state, 'p1', { type: 'addItem', text: 'Iron Man' });
    return mentiroso.applyAction(state, 'p1', { type: 'addItem', text: 'Thor' });
  };

  let good = mentiroso.applyAction(base(), 'p2', { type: 'judge', index: 0, valid: true });
  assert.equal(good.phase, 'validating');
  good = mentiroso.applyAction(good, 'p2', { type: 'judge', index: 1, valid: true });
  assert.equal(mentiroso.getResult(good), 'p1');

  let bad = mentiroso.applyAction(base(), 'p2', { type: 'judge', index: 0, valid: true });
  bad = mentiroso.applyAction(bad, 'p2', { type: 'judge', index: 1, valid: false });
  assert.equal(mentiroso.getResult(bad), 'p2');
});

test('el retador no puede validar sus propias palabras', () => {
  let state = mentiroso.createState(['p1', 'p2'], { round: 1 });
  state = mentiroso.applyAction(state, 'p1', claim('superhéroes', 1));
  state = mentiroso.applyAction(state, 'p2', { type: 'challenge' });
  state = mentiroso.applyAction(state, 'p1', { type: 'addItem', text: 'Thor' });
  assert.equal(mentiroso.applyAction(state, 'p1', { type: 'judge', index: 0, valid: true }), state);
});
