// Reglas de la carrera. Todo es puro y serializable (JSON) para poder
// ejecutarse igual en el navegador, en pruebas o en el servidor de salas.

export const PLAYERS = ['p1', 'p2'];
export const TRACK_LENGTH = 20;
export const WIN_STEP = 2; // casillas que avanza quien gana la ronda
export const DRAW_STEP = 1; // casillas que avanza cada uno si hay empate

export const RESULTS = ['p1', 'p2', 'draw'];

export function otherPlayer(playerId) {
  return playerId === 'p1' ? 'p2' : 'p1';
}

export function createRace() {
  return {
    positions: { p1: 0, p2: 0 },
    roundsPlayed: 0,
    winner: null, // 'p1' | 'p2' | 'tie' | null
  };
}

// Aplica el resultado de una ronda ('p1' | 'p2' | 'draw').
// Si la carrera ya terminó o el resultado no es válido, devuelve la misma carrera.
export function applyResult(race, result) {
  if (race.winner !== null || !RESULTS.includes(result)) return race;

  const positions = { ...race.positions };
  if (result === 'draw') {
    for (const player of PLAYERS) {
      positions[player] = Math.min(TRACK_LENGTH, positions[player] + DRAW_STEP);
    }
  } else {
    positions[result] = Math.min(TRACK_LENGTH, positions[result] + WIN_STEP);
  }

  const p1Done = positions.p1 >= TRACK_LENGTH;
  const p2Done = positions.p2 >= TRACK_LENGTH;
  let winner = null;
  if (p1Done && p2Done) winner = 'tie';
  else if (p1Done) winner = 'p1';
  else if (p2Done) winner = 'p2';

  return { positions, roundsPlayed: race.roundsPlayed + 1, winner };
}
