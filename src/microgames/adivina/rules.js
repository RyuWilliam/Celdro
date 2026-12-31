// ADIVINA EL PERSONAJE: cada jugador elige en secreto un personaje del mismo
// tablero. Por turnos se hacen preguntas de sí/no (¿lleva gafas? ¿tiene
// poderes?...) y cada uno va descartando candidatos en su tablero. Gana quien
// adivina primero el personaje del rival.
//
// Plantilla: el catálogo de personajes y preguntas es fácil de ampliar;
// las reglas finas (preguntas libres, empates, etc.) se afinan más adelante.
import { otherPlayer, PLAYERS } from '../../game/race.js';

export const TRAITS = [
  { id: 'glasses', label: '¿Lleva gafas?' },
  { id: 'powers', label: '¿Tiene poderes?' },
  { id: 'human', label: '¿Es humano/a?' },
  { id: 'villain', label: '¿Es villano/a?' },
  { id: 'cartoon', label: '¿Es de dibujos animados?' },
  { id: 'female', label: '¿Es mujer?' },
];

// Cada personaje tiene una combinación única de rasgos para que se pueda
// distinguir de todos los demás con las preguntas disponibles.
export const CHARACTERS = [
  { id: 'harry', name: 'Harry Potter', traits: { glasses: true, powers: true, human: true, villain: false, cartoon: false, female: false } },
  { id: 'hermione', name: 'Hermione Granger', traits: { glasses: false, powers: true, human: true, villain: false, cartoon: false, female: true } },
  { id: 'superman', name: 'Superman', traits: { glasses: false, powers: true, human: false, villain: false, cartoon: false, female: false } },
  { id: 'batman', name: 'Batman', traits: { glasses: false, powers: false, human: true, villain: false, cartoon: false, female: false } },
  { id: 'joker', name: 'El Joker', traits: { glasses: false, powers: false, human: true, villain: true, cartoon: false, female: false } },
  { id: 'thanos', name: 'Thanos', traits: { glasses: false, powers: true, human: false, villain: true, cartoon: false, female: false } },
  { id: 'mario', name: 'Mario', traits: { glasses: false, powers: true, human: true, villain: false, cartoon: true, female: false } },
  { id: 'bowser', name: 'Bowser', traits: { glasses: false, powers: true, human: false, villain: true, cartoon: true, female: false } },
  { id: 'pikachu', name: 'Pikachu', traits: { glasses: false, powers: true, human: false, villain: false, cartoon: true, female: false } },
  { id: 'elsa', name: 'Elsa', traits: { glasses: false, powers: true, human: true, villain: false, cartoon: true, female: true } },
  { id: 'shrek', name: 'Shrek', traits: { glasses: false, powers: false, human: false, villain: false, cartoon: true, female: false } },
  { id: 'vader', name: 'Darth Vader', traits: { glasses: false, powers: true, human: true, villain: true, cartoon: false, female: false } },
];

const CHARACTER_IDS = CHARACTERS.map((c) => c.id);
const TRAIT_IDS = TRAITS.map((t) => t.id);

function character(id) {
  return CHARACTERS.find((c) => c.id === id) ?? null;
}

function createState(players = PLAYERS) {
  return {
    phase: 'pick', // pick -> asking -> done
    secrets: { p1: null, p2: null },
    turn: 'p1',
    candidates: { p1: [...CHARACTER_IDS], p2: [...CHARACTER_IDS] },
    log: [], // { type: 'ask', by, trait, answer } | { type: 'guess', by, characterId, correct }
    result: null,
  };
}

function applyAction(state, playerId, action) {
  if (!PLAYERS.includes(playerId) || !action) return state;

  if (action.type === 'pick' && state.phase === 'pick') {
    if (state.secrets[playerId] !== null) return state;
    if (!CHARACTER_IDS.includes(action.characterId)) return state;
    const secrets = { ...state.secrets, [playerId]: action.characterId };
    const bothPicked = secrets.p1 !== null && secrets.p2 !== null;
    return {
      ...state,
      secrets,
      phase: bothPicked ? 'asking' : 'pick',
      turn: 'p1',
    };
  }

  if (state.phase !== 'asking') return state;
  const opponent = otherPlayer(playerId);

  if (action.type === 'ask' && state.turn === playerId) {
    if (!TRAIT_IDS.includes(action.trait)) return state;
    const opponentSecret = character(state.secrets[opponent]);
    const answer = opponentSecret.traits[action.trait] === true;
    return {
      ...state,
      turn: opponent,
      log: [...state.log, { type: 'ask', by: playerId, trait: action.trait, answer }],
    };
  }

  // Descartar candidatos es un tablero privado: se puede hacer en cualquier momento.
  if (action.type === 'toggleCandidate') {
    if (!CHARACTER_IDS.includes(action.characterId)) return state;
    const current = state.candidates[playerId];
    const candidates = current.includes(action.characterId)
      ? current.filter((id) => id !== action.characterId)
      : [...current, action.characterId];
    return {
      ...state,
      candidates: { ...state.candidates, [playerId]: candidates },
    };
  }

  if (action.type === 'guess' && state.turn === playerId) {
    if (!CHARACTER_IDS.includes(action.characterId)) return state;
    const correct = state.secrets[opponent] === action.characterId;
    const entry = { type: 'guess', by: playerId, characterId: action.characterId, correct };
    return {
      ...state,
      log: [...state.log, entry],
      turn: correct ? state.turn : opponent,
      phase: correct ? 'done' : 'asking',
      result: correct ? playerId : state.result,
    };
  }

  return state;
}

function getView(state, playerId) {
  const opponent = otherPlayer(playerId);
  const finished = state.phase === 'done';
  return {
    playerId,
    opponentId: opponent,
    phase: state.phase,
    characters: CHARACTERS,
    traits: TRAITS,
    mySecret: state.secrets[playerId],
    opponentPicked: state.secrets[opponent] !== null,
    // El secreto del rival solo se revela al terminar.
    opponentSecret: finished ? state.secrets[opponent] : null,
    turn: state.turn,
    isMyTurn: state.turn === playerId,
    myCandidates: state.candidates[playerId],
    log: state.log,
    result: state.result,
    iWon: state.result === playerId,
  };
}

function getResult(state) {
  return state.result;
}

export default {
  id: 'adivina',
  title: 'Adivina el personaje',
  description: 'Pregunta sí o no, descarta candidatos y adivina antes que tu rival.',
  createState,
  getView,
  applyAction,
  getResult,
};
