// Lógica de una sala de dos jugadores. Sin dependencias de Cloudflare/PartyServer para
// poder probarla con `npm test`; el servidor (party/main.js) solo la envuelve.
import { createSession, applySessionAction } from '../src/game/session.js';

export const PLAYERS = ['p1', 'p2'];

export class Room {
  constructor(random = Math.random) {
    this.random = random;
    this.session = createSession(random);
    this.seats = new Map(); // id de conexión -> 'p1' | 'p2'
  }

  get players() {
    return this.seats.size;
  }

  playerIdOf(connectionId) {
    return this.seats.get(connectionId) ?? null;
  }

  // Devuelve { ok: true, playerId } o { ok: false, reason: 'full' }.
  join(connectionId) {
    const existing = this.seats.get(connectionId);
    if (existing) return { ok: true, playerId: existing };
    const taken = new Set(this.seats.values());
    const free = PLAYERS.find((playerId) => !taken.has(playerId));
    if (!free) return { ok: false, reason: 'full' };
    this.seats.set(connectionId, free);
    return { ok: true, playerId: free };
  }

  // Devuelve cuántos jugadores quedan. Si se va el último, la sala se
  // reinicia para la próxima partida (aquí se juega en vivo, sin persistencia).
  leave(connectionId) {
    this.seats.delete(connectionId);
    if (this.seats.size === 0) {
      this.session = createSession(this.random);
    }
    return this.players;
  }

  // Aplica una acción de sesión enviada por esa conexión.
  // Devuelve la sesión nueva, o null si la acción no cambia nada.
  handleAction(connectionId, action) {
    const playerId = this.playerIdOf(connectionId);
    if (!playerId || !action) return null;
    const next = applySessionAction(this.session, playerId, action, this.random);
    if (next === this.session) return null;
    this.session = next;
    return this.session;
  }
}
