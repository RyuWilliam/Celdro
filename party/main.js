// Servidor de salas de Celdro para Cloudflare Workers + Durable Objects
// (PartyServer). Cada código de sala es una "room" con su propio CeldroServer.
//
// La URL es /parties/main/<codigo-de-sala>: el binding `Main` de
// wrangler.jsonc se convierte en el namespace "main".
//
// Mensajes cliente -> servidor: { type: 'action', action }
// Mensajes servidor -> cliente:
//   { type: 'welcome', you, session, players }
//   { type: 'state', session, players }
//   { type: 'full' }
import { routePartykitRequest, Server } from 'partyserver';
import { Room } from './room.js';

export class CeldroServer extends Server {
  constructor(ctx, env) {
    super(ctx, env);
    this.game = new Room();
  }

  // Sin hibernación: el estado de la partida vive en memoria mientras haya
  // jugadores conectados. Si la sala queda vacía, Room reinicia la sesión.
  onConnect(connection) {
    const seat = this.game.join(connection.id);
    if (!seat.ok) {
      connection.send(JSON.stringify({ type: 'full' }));
      connection.close(4001, 'Sala llena');
      return;
    }
    connection.send(
      JSON.stringify({
        type: 'welcome',
        you: seat.playerId,
        session: this.game.session,
        players: this.game.players,
      }),
    );
    this.broadcastState();
  }

  onMessage(connection, message) {
    let parsed;
    try {
      parsed = JSON.parse(message);
    } catch {
      return;
    }
    if (parsed?.type !== 'action') return;
    const updated = this.game.handleAction(connection.id, parsed.action);
    if (updated) this.broadcastState();
  }

  onClose(connection) {
    this.game.leave(connection.id);
    this.broadcastState();
  }

  broadcastState() {
    this.broadcast(
      JSON.stringify({
        type: 'state',
        session: this.game.session,
        players: this.game.players,
      }),
    );
  }
}

export default {
  async fetch(request, env) {
    const routed = await routePartykitRequest(request, env);
    return routed || new Response('Not Found', { status: 404 });
  },
};
