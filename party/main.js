// Servidor de salas de Celdro para PartyKit.
// Cada código de sala es una "room" con su propio CeldroServer.
// Mensajes cliente -> servidor: { type: 'action', action }
// Mensajes servidor -> cliente:
//   { type: 'welcome', you, session, players }
//   { type: 'state', session, players }
//   { type: 'full' }
import { Room } from './room.js';

export default class CeldroServer {
  constructor(room) {
    this.room = room;
    this.game = new Room();
  }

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

  onMessage(message, sender) {
    let parsed;
    try {
      parsed = JSON.parse(message);
    } catch {
      return;
    }
    if (parsed?.type !== 'action') return;
    const updated = this.game.handleAction(sender.id, parsed.action);
    if (updated) this.broadcastState();
  }

  onClose(connection) {
    this.game.leave(connection.id);
    this.broadcastState();
  }

  broadcastState() {
    this.room.broadcast(
      JSON.stringify({
        type: 'state',
        session: this.game.session,
        players: this.game.players,
      }),
    );
  }
}

// El nombre de la party por defecto es "main": /parties/main/<codigo-de-sala>.
