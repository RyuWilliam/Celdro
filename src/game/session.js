// Sesión de juego: carrera + ronda actual. Es el único sitio que mezcla la
// carrera con los microjuegos y es puro/serializable, así que se puede usar
// igual en el navegador (modo local) o en el servidor de salas (PartyServer).
import { PLAYERS, createRace, applyResult } from './race.js';
import { MICROGAME_IDS, getRules } from '../microgames/rules.js';

// Elige un microjuego al azar evitando repetir el de la ronda anterior
// (siempre que haya más de uno disponible).
export function pickMicrogameId(ids, previous = null, random = Math.random) {
  if (ids.length === 0) return null;
  const pool = ids.length > 1 ? ids.filter((id) => id !== previous) : ids;
  return pool[Math.floor(random() * pool.length)];
}

function startRound(session, random) {
  const microgameId = pickMicrogameId(MICROGAME_IDS, session.microgameId, random);
  const rules = getRules(microgameId);
  const round = session.round + 1;
  return {
    ...session,
    phase: 'round',
    round,
    microgameId,
    microgameState: rules.createState(PLAYERS, { round, random }),
  };
}

export function createSession(random = Math.random) {
  const empty = {
    phase: 'round',
    round: 0,
    race: createRace(),
    microgameId: null,
    microgameState: null,
    lastRound: null, // { round, microgameId, result }
  };
  return startRound(empty, random);
}

// Acciones de sesión:
//   { type: 'microgame', action }  -> una acción para el microjuego en curso
//   { type: 'nextRound' }          -> empieza la siguiente ronda tras ver el resultado
export function applySessionAction(session, playerId, action, random = Math.random) {
  if (!action) return session;

  if (action.type === 'microgame') {
    if (session.phase !== 'round' || !action.action) return session;
    const rules = getRules(session.microgameId);
    const nextState = rules.applyAction(session.microgameState, playerId, action.action);
    if (nextState === session.microgameState) return session;

    const result = rules.getResult(nextState);
    if (result === null) return { ...session, microgameState: nextState };

    const race = applyResult(session.race, result);
    return {
      ...session,
      race,
      microgameState: nextState,
      phase: race.winner !== null ? 'gameOver' : 'roundEnd',
      lastRound: { round: session.round, microgameId: session.microgameId, result },
    };
  }

  if (action.type === 'nextRound') {
    if (session.phase !== 'roundEnd') return session;
    return startRound({ ...session, microgameState: null }, random);
  }

  return session;
}
