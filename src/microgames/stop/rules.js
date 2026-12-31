// STOP: aparece una letra, cada jugador escribe una palabra por categoría y
// quien pulsa STOP primero congela el tablero. Después cada uno valida las
// palabras del rival y gana quien tenga más palabras válidas.
import { otherPlayer, PLAYERS } from '../../game/race.js';

export const CATEGORIES = [
  { id: 'city', label: 'Ciudad' },
  { id: 'name', label: 'Nombre' },
  { id: 'food', label: 'Comida' },
  { id: 'color', label: 'Color' },
  { id: 'object', label: 'Objeto' },
  { id: 'animal', label: 'Animal' },
];

// Letras habituales en el juego del STOP (sin las muy difíciles).
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'V'];

const MAX_WORD_LENGTH = 40;

function emptyWords() {
  return Object.fromEntries(CATEGORIES.map((c) => [c.id, '']));
}

function emptyVerdicts() {
  return Object.fromEntries(CATEGORIES.map((c) => [c.id, null]));
}

function isCategory(id) {
  return CATEGORIES.some((c) => c.id === id);
}

function allJudged(state) {
  for (const owner of PLAYERS) {
    for (const { id } of CATEGORIES) {
      const word = state.words[owner][id].trim();
      if (word !== '' && state.verdicts[owner][id] === null) return false;
    }
  }
  return true;
}

function finish(state) {
  const scores = { p1: 0, p2: 0 };
  for (const owner of PLAYERS) {
    for (const { id } of CATEGORIES) {
      if (state.words[owner][id].trim() !== '' && state.verdicts[owner][id] === true) {
        scores[owner] += 1;
      }
    }
  }
  let result = 'draw';
  if (scores.p1 > scores.p2) result = 'p1';
  else if (scores.p2 > scores.p1) result = 'p2';
  return { ...state, phase: 'done', scores, result };
}

function createState(players = PLAYERS, context = {}) {
  const random = context.random ?? Math.random;
  const letter = LETTERS[Math.floor(random() * LETTERS.length)];
  return {
    phase: 'writing',
    letter,
    words: { p1: emptyWords(), p2: emptyWords() },
    stoppedBy: null,
    verdicts: { p1: emptyVerdicts(), p2: emptyVerdicts() },
    scores: null,
    result: null,
  };
}

function applyAction(state, playerId, action) {
  if (!PLAYERS.includes(playerId) || !action) return state;

  if (action.type === 'setWord' && state.phase === 'writing') {
    if (!isCategory(action.category)) return state;
    const value = String(action.value ?? '').slice(0, MAX_WORD_LENGTH);
    if (state.words[playerId][action.category] === value) return state;
    return {
      ...state,
      words: {
        ...state.words,
        [playerId]: { ...state.words[playerId], [action.category]: value },
      },
    };
  }

  if (action.type === 'stop' && state.phase === 'writing') {
    return { ...state, phase: 'validating', stoppedBy: playerId };
  }

  if (action.type === 'judge' && state.phase === 'validating') {
    // Cada jugador solo puede validar las palabras del rival.
    const owner = otherPlayer(playerId);
    if (action.owner !== owner || !isCategory(action.category)) return state;
    if (typeof action.valid !== 'boolean') return state;
    if (state.words[owner][action.category].trim() === '') return state;
    if (state.verdicts[owner][action.category] !== null) return state;

    const next = {
      ...state,
      verdicts: {
        ...state.verdicts,
        [owner]: { ...state.verdicts[owner], [action.category]: action.valid },
      },
    };
    return allJudged(next) ? finish(next) : next;
  }

  return state;
}

function getView(state, playerId) {
  const opponent = otherPlayer(playerId);
  const pendingJudgement = CATEGORIES.filter(
    ({ id }) =>
      state.words[opponent][id].trim() !== '' && state.verdicts[opponent][id] === null,
  ).length;

  return {
    playerId,
    opponentId: opponent,
    phase: state.phase,
    letter: state.letter,
    categories: CATEGORIES,
    stoppedBy: state.stoppedBy,
    myWords: state.words[playerId],
    // Las palabras del rival no se ven hasta que alguien pulsa STOP.
    opponentWords: state.phase === 'writing' ? null : state.words[opponent],
    // Lo que yo he marcado sobre las palabras del rival.
    myVerdicts: state.verdicts[opponent],
    // Lo que el rival ha marcado sobre mis palabras.
    verdictsOnMe: state.verdicts[playerId],
    pendingJudgement,
    scores: state.scores,
    result: state.result,
  };
}

function getResult(state) {
  return state.result;
}

export default {
  id: 'stop',
  title: 'Stop',
  description: 'Una letra y seis categorías. ¡El primero en pulsar STOP congela el tablero!',
  createState,
  getView,
  applyAction,
  getResult,
};
