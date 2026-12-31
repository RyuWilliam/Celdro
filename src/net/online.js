// Conexión online: WebSocket contra una sala de PartyServer (Cloudflare).
// El servidor asigna a cada conexión su jugador ('p1' o 'p2'), así que el
// cliente solo manda acciones y recibe el estado de la sesión.
import { PARTY_HOST } from '../config.js';

const MAX_RETRIES = 4;

// ?party=localhost:8787 permite probar en local contra `npm run dev:party`.
function resolveHost() {
  const override = new URLSearchParams(location.search).get('party');
  return override || PARTY_HOST;
}

export function isOnlineAvailable() {
  return resolveHost() !== '';
}

export function connectOnline(code, handlers = {}) {
  const host = resolveHost();
  const scheme = /^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'ws' : 'wss';
  const url = `${scheme}://${host}/parties/main/${encodeURIComponent(code)}`;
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
