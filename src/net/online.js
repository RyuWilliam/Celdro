// Conexión online: WebSocket contra una sala de PartyKit.
// El servidor asigna a cada conexión su jugador ('p1' o 'p2'), así que el
// cliente solo manda acciones y recibe el estado de la sesión.
import { PARTY_HOST } from '../config.js';

export const ONLINE_AVAILABLE = PARTY_HOST !== '';

const MAX_RETRIES = 4;

export function connectOnline(code, handlers = {}) {
  const url = `wss://${PARTY_HOST}/parties/main/${encodeURIComponent(code)}`;
  let socket = null;
  let stopped = false;
  let retries = 0;
  let retryTimer = null;

  function open() {
    handlers.onStatus?.('connecting');
    socket = new WebSocket(url);

    socket.onopen = () => {
      retries = 0;
      handlers.onStatus?.('open');
    };

    socket.onmessage = (event) => {
      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (message.type === 'welcome') handlers.onWelcome?.(message);
      else if (message.type === 'state') handlers.onState?.(message);
      else if (message.type === 'full') {
        stopped = true;
        handlers.onError?.('La sala ya está llena (solo caben dos jugadores).');
        socket.close();
      }
    };

    socket.onclose = () => {
      if (stopped) return;
      if (retries < MAX_RETRIES) {
        retries += 1;
        handlers.onStatus?.('reconnecting');
        retryTimer = setTimeout(open, 1000 * retries);
      } else {
        stopped = true;
        handlers.onStatus?.('closed');
      }
    };
  }

  open();

  return {
    send(action) {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'action', action }));
      }
    },
    close() {
      stopped = true;
      clearTimeout(retryTimer);
      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    },
  };
}
