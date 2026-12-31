// Conexión local: los dos jugadores juegan en la misma pantalla y la sesión
// vive en memoria. Implementa la misma interfaz que la conexión online:
//   { mode, getSession(), subscribe(fn), send(playerId, action) }
import { createSession, applySessionAction } from '../game/session.js';

export function createLocalConnection(random = Math.random) {
  let session = createSession(random);
  const listeners = new Set();

  return {
    mode: 'local',

    getSession() {
      return session;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    send(playerId, action) {
      const next = applySessionAction(session, playerId, action);
      if (next === session) return;
      session = next;
      for (const listener of listeners) listener(session);
    },
  };
}
