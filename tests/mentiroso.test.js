import { test } from 'node:test';
import assert from 'node:assert/strict';
import mentiroso from '../src/microgames/mentiroso/rules.js';

const claim = (topic, count) => ({ type: 'claim', topic, count });
const raise = (count) => ({ type: 'raise', count });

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

test('el rival puede subir la apuesta y pasa a ser el retador', () => {
  let state = mentiroso.createState(['p1', 'p2'], { round: 1 });
  state = mentiroso.applyAction(state, 'p1', claim('superhéroes', 3));

  // Quien afirmó no puede subir su propia apuesta.
  assert.equal(mentiroso.applyAction(state, 'p1', raise(5)), state);
  // Solo vale un número entero mayor y como máximo 20.
  assert.equal(mentiroso.applyAction(state, 'p2', raise(2)), state);
  assert.equal(mentiroso.applyAction(state, 'p2', raise(3)), state);
  assert.equal(mentiroso.applyAction(state, 'p2', raise(4.5)), state);
  assert.equal(mentiroso.applyAction(state, 'p2', raise(21)), state);

  state = mentiroso.applyAction(state, 'p2', raise(5));
  assert.equal(state.phase, 'challenge');
  assert.equal(state.claimant, 'p2');
  assert.deepEqual(state.claim, { topic: 'superhéroes', count: 5 });

  // Ahora el turno de subir es de p1; p2 ya no puede.
  assert.equal(mentiroso.applyAction(state, 'p2', raise(6)), state);
  state = mentiroso.applyAction(state, 'p1', raise(7));
  assert.equal(state.claimant, 'p1');
  assert.deepEqual(state.claim, { topic: 'superhéroes', count: 7 });
  assert.equal(mentiroso.getResult(state), null);

  const viewP1 = mentiroso.getView(state, 'p1');
  assert.equal(viewP1.maxItems, 20);
  assert.equal(mentiroso.getView(state, 'p2').isClaimant, false);
});

test('al llegar a 20 ya no se puede subir; toca retar', () => {
  let state = mentiroso.createState(['p1', 'p2'], { round: 1 });
  state = mentiroso.applyAction(state, 'p1', claim('planetas', 19));
  assert.equal(mentiroso.applyAction(state, 'p2', raise(21)), state);

  state = mentiroso.applyAction(state, 'p2', raise(20));
  assert.equal(state.claim.count, 20);
  assert.equal(state.claimant, 'p2');
  assert.equal(mentiroso.applyAction(state, 'p1', raise(20)), state);

  state = mentiroso.applyAction(state, 'p1', { type: 'challenge' });
  assert.equal(state.phase, 'listing');
  // Ahora p2 es quien debe demostrar y p1 quien valida.
  assert.equal(mentiroso.applyAction(state, 'p1', { type: 'addItem', text: 'Marte' }), state);
  for (let i = 0; i < 20; i++) {
    state = mentiroso.applyAction(state, 'p2', { type: 'addItem', text: `Planeta ${i}` });
  }
  assert.equal(state.phase, 'validating');
  for (let i = 0; i < 20; i++) {
    state = mentiroso.applyAction(state, 'p1', { type: 'judge', index: i, valid: true });
  }
  assert.equal(mentiroso.getResult(state), 'p2');
});

test('tras subir, quien reta valida al último retador y gana si el otro falla', () => {
  let state = mentiroso.createState(['p1', 'p2'], { round: 1 });
  state = mentiroso.applyAction(state, 'p1', claim('superhéroes', 1));
  state = mentiroso.applyAction(state, 'p2', raise(2));
  state = mentiroso.applyAction(state, 'p1', { type: 'challenge' });

  assert.equal(mentiroso.applyAction(state, 'p1', { type: 'addItem', text: 'Thor' }), state);
  state = mentiroso.applyAction(state, 'p2', { type: 'addItem', text: 'Thor' });
  state = mentiroso.applyAction(state, 'p2', { type: 'addItem', text: 'Loki' });
  assert.equal(state.phase, 'validating');

  // p1 retó, así que p1 valida las palabras de p2.
  assert.equal(mentiroso.applyAction(state, 'p2', { type: 'judge', index: 0, valid: true }), state);
  state = mentiroso.applyAction(state, 'p1', { type: 'judge', index: 0, valid: true });
  state = mentiroso.applyAction(state, 'p1', { type: 'judge', index: 1, valid: false });
  assert.equal(mentiroso.getResult(state), 'p1');
});
