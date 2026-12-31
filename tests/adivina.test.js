import { test } from 'node:test';
import assert from 'node:assert/strict';
import adivina, { CHARACTERS, TRAITS } from '../src/microgames/adivina/rules.js';

function picked(p1 = 'pikachu', p2 = 'vader', round = 1) {
  let state = adivina.createState(['p1', 'p2'], { round });
  state = adivina.applyAction(state, 'p1', { type: 'pick', characterId: p1 });
  state = adivina.applyAction(state, 'p2', { type: 'pick', characterId: p2 });
  return state;
}

test('todos los personajes se distinguen entre sí con las preguntas disponibles', () => {
  const seen = new Set();
  for (const character of CHARACTERS) {
    const key = TRAITS.map((t) => String(character.traits[t.id])).join(',');
    assert.equal(seen.has(key), false, `${character.name} repite combinación de rasgos`);
    seen.add(key);
  }
});

test('cada jugador elige su personaje en secreto y no se puede cambiar', () => {
  let state = adivina.createState(['p1', 'p2'], { round: 1 });
  state = adivina.applyAction(state, 'p1', { type: 'pick', characterId: 'pikachu' });
  assert.equal(state.phase, 'pick');
  assert.equal(adivina.getView(state, 'p2').mySecret, null);
  assert.equal(adivina.getView(state, 'p2').opponentPicked, true);
  assert.equal(adivina.applyAction(state, 'p1', { type: 'pick', characterId: 'shrek' }), state);

  state = adivina.applyAction(state, 'p2', { type: 'pick', characterId: 'vader' });
  assert.equal(state.phase, 'asking');
  assert.equal(state.turn, 'p1');
});

test('el secreto del rival no se ve hasta que termina la partida', () => {
  const state = picked();
  assert.equal(adivina.getView(state, 'p1').opponentSecret, null);
});

test('preguntar responde según el personaje del rival y pasa el turno', () => {
  const state = picked('pikachu', 'vader');
  // El personaje de p2 es Darth Vader: no es de dibujos animados.
  const next = adivina.applyAction(state, 'p1', { type: 'ask', trait: 'cartoon' });
  assert.equal(next.turn, 'p2');
  assert.deepEqual(next.log.at(-1), { type: 'ask', by: 'p1', trait: 'cartoon', answer: false });

  // No es el turno de p1.
  assert.equal(adivina.applyAction(next, 'p1', { type: 'ask', trait: 'human' }), next);
});

test('descartar candidatos solo cambia el tablero propio', () => {
  const state = picked();
  const next = adivina.applyAction(state, 'p1', { type: 'toggleCandidate', characterId: 'shrek' });
  assert.equal(next.candidates.p1.includes('shrek'), false);
  assert.equal(next.candidates.p2.includes('shrek'), true);
  // Y se puede volver a activar.
  const back = adivina.applyAction(next, 'p1', { type: 'toggleCandidate', characterId: 'shrek' });
  assert.equal(back.candidates.p1.includes('shrek'), true);
});

test('adivinar bien gana; adivinar mal pasa el turno', () => {
  const state = picked('pikachu', 'vader');
  const wrong = adivina.applyAction(state, 'p1', { type: 'guess', characterId: 'shrek' });
  assert.equal(wrong.phase, 'asking');
  assert.equal(wrong.turn, 'p2');
  assert.equal(adivina.getResult(wrong), null);

  // Ahora le toca a p2 (su rival es Pikachu).
  const right = adivina.applyAction(wrong, 'p2', { type: 'guess', characterId: 'pikachu' });
  assert.equal(right.phase, 'done');
  assert.equal(adivina.getResult(right), 'p2');
  assert.equal(adivina.getView(right, 'p2').iWon, true);
  assert.equal(adivina.getView(right, 'p2').opponentSecret, 'pikachu');
});
