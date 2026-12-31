// MENTIROSO: por turnos, un jugador afirma que puede decir N cosas de un tema
// ("puedo decir 10 superhéroes de Marvel"). El rival puede subir la apuesta
// (decir que puede decir más, sobre el mismo tema) o decir "¡Mentiroso!".
// Tras una subida, el papel de retador pasa a quien subió y el otro puede
// volver a subir (siempre un número mayor, hasta 20) o retar.
// Cuando alguien dice "¡Mentiroso!", el retador actual debe demostrarlo
// listando las N cosas, una por una. El rival valida cada una: si todas
// valen gana el retador; si falla una, gana el rival.
import { otherPlayer, PLAYERS } from '../../game/race.js';

export const MIN_ITEMS = 1;
export const MAX_ITEMS = 20;
const MAX_TOPIC_LENGTH = 80;
const MAX_ITEM_LENGTH = 60;

function createState(players = PLAYERS, context = {}) {
  const round = context.round ?? 1;
  // El rol de retador se alterna entre rondas.
  const claimant = round % 2 === 1 ? players[0] : players[1];
  return {
    phase: 'claim', // claim -> challenge -> listing -> validating -> done
    claimant,
    claim: null, // { topic: string, count: number }
    items: [],
    verdicts: [], // null | boolean, uno por cada elemento de items
    result: null,
  };
}

function applyAction(state, playerId, action) {
  if (!PLAYERS.includes(playerId) || !action) return state;
  const isClaimant = playerId === state.claimant;

  if (action.type === 'claim' && state.phase === 'claim' && isClaimant) {
    const topic = String(action.topic ?? '').trim().slice(0, MAX_TOPIC_LENGTH);
    const count = Number(action.count);
    if (topic === '') return state;
    if (!Number.isInteger(count) || count < MIN_ITEMS || count > MAX_ITEMS) return state;
    return { ...state, phase: 'challenge', claim: { topic, count } };
  }

  if (action.type === 'raise' && state.phase === 'challenge' && !isClaimant) {
    const count = Number(action.count);
    if (!Number.isInteger(count)) return state;
    if (count <= state.claim.count || count > MAX_ITEMS) return state;
    // Quien sube la apuesta pasa a ser el retador que tendría que demostrarla.
    return { ...state, claimant: playerId, claim: { ...state.claim, count } };
  }

  if (action.type === 'challenge' && state.phase === 'challenge' && !isClaimant) {
    return { ...state, phase: 'listing' };
  }

  if (action.type === 'addItem' && state.phase === 'listing' && isClaimant) {
    if (state.items.length >= state.claim.count) return state;
    const text = String(action.text ?? '').trim().slice(0, MAX_ITEM_LENGTH);
    if (text === '') return state;
    const items = [...state.items, text];
    if (items.length < state.claim.count) return { ...state, items };
    return { ...state, items, phase: 'validating', verdicts: items.map(() => null) };
  }

  if (action.type === 'judge' && state.phase === 'validating' && !isClaimant) {
    const index = Number(action.index);
    if (!Number.isInteger(index) || index < 0 || index >= state.items.length) return state;
    if (state.verdicts[index] !== null) return state;
    if (typeof action.valid !== 'boolean') return state;

    const verdicts = state.verdicts.map((v, i) => (i === index ? action.valid : v));
    if (verdicts.some((v) => v === null)) return { ...state, verdicts };

    const allValid = verdicts.every(Boolean);
    const result = allValid ? state.claimant : otherPlayer(state.claimant);
    return { ...state, verdicts, phase: 'done', result };
  }

  return state;
}

function getView(state, playerId) {
  return {
    playerId,
    opponentId: otherPlayer(playerId),
    phase: state.phase,
    claimant: state.claimant,
    isClaimant: playerId === state.claimant,
    claim: state.claim,
    items: state.items,
    verdicts: state.verdicts,
    itemsLeft: state.claim ? state.claim.count - state.items.length : 0,
    maxItems: MAX_ITEMS,
    result: state.result,
  };
}

function getResult(state) {
  return state.result;
}

export default {
  id: 'mentiroso',
  title: 'Mentiroso',
  description: 'Afirma que puedes decir N cosas de un tema… ¡y demuéstralo si te dicen mentiroso!',
  createState,
  getView,
  applyAction,
  getResult,
};
