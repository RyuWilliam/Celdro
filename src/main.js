// Arranque e interfaz de Celdro.
// Dos modos:
//   - local:  los dos jugadores comparten pantalla (dos paneles).
//   - online: cada uno en su casa, conectados a la misma sala (PartyServer).
import { createLocalConnection } from './net/local.js';
import { connectOnline, isOnlineAvailable } from './net/online.js';
import { getRules } from './microgames/rules.js';
import { getViewRenderer } from './microgames/views.js';
import { renderHtml, esc, captureFocus, restoreFocus } from './ui/dom.js';
import { TRACK_LENGTH } from './game/race.js';

const appRoot = document.getElementById('app');

const PLAYER_INFO = {
  p1: { label: 'Jugador 1', emoji: '🦊' },
  p2: { label: 'Jugador 2', emoji: '🐼' },
};

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_LENGTH = 4;

function generateRoomCode(length = CODE_LENGTH) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

function playerName(playerId) {
  const info = PLAYER_INFO[playerId];
  return info ? `${info.label} ${info.emoji}` : '';
}

const app = {
  screen: 'home', // 'home' | 'game'
  mode: 'local', // 'local' | 'online'
  connection: null, // { send(playerId, action), close() }
  socket: null, // conexión online (si mode === 'online')
  session: null,
  you: null, // 'p1' | 'p2' en online; null en local
  online: { code: '', status: 'idle', players: 0, started: false, reconnecting: false, error: '' },
  homeError: '',
  joinCode: '',
  copied: false,
};

let scrolledLeader = null;

// ---------------------------------------------------------------------------
// Entrada / salida de partidas
// ---------------------------------------------------------------------------

function cleanup() {
  if (app.socket) {
    app.socket.close();
    app.socket = null;
  }
  app.connection = null;
  scrolledLeader = null;
}

function setUrlRoom(code) {
  // Conserva otros parámetros de la URL (por ejemplo ?party=... en pruebas locales).
  const params = new URLSearchParams(location.search);
  if (code) params.set('sala', code);
  else params.delete('sala');
  const query = params.toString();
  history.replaceState(null, '', query ? `${location.pathname}?${query}` : location.pathname);
}

function startLocal() {
  cleanup();
  const connection = createLocalConnection();
  app.screen = 'game';
  app.mode = 'local';
  app.you = null;
  app.session = connection.getSession();
  app.online = { code: '', status: 'idle', players: 2, started: true, reconnecting: false, error: '' };
  app.connection = {
    send: (playerId, action) => connection.send(playerId, action),
    close: () => {},
  };
  connection.subscribe((session) => {
    app.session = session;
    render();
  });
  setUrlRoom('');
  render();
}

let onlineSeq = 0;

function startOnline(code) {
  cleanup();
  const connectionId = ++onlineSeq;
  app.screen = 'game';
  app.mode = 'online';
  app.you = null;
  app.session = null;
  app.copied = false;
  app.online = {
    code,
    status: 'connecting',
    players: 0,
    started: false,
    reconnecting: false,
    error: '',
    connectionId,
  };
  setUrlRoom(code);
  render();

  // Las llamadas de la conexión anterior (si las hay) se ignoran.
  const isCurrent = () => app.mode === 'online' && app.online.connectionId === connectionId;

  const socket = connectOnline(code, {
    onStatus(status) {
      if (!isCurrent()) return;
      if (status === 'reconnecting') {
        app.online.reconnecting = true;
        render();
      } else if (status === 'connecting' || status === 'open') {
        app.online.reconnecting = false;
        render();
      } else if (status === 'closed') {
        app.online.reconnecting = false;
        if (!app.online.error) app.online.error = 'No se pudo conectar con la sala.';
        render();
      }
    },
    onWelcome(message) {
      if (!isCurrent()) return;
      app.you = message.you;
      app.session = message.session;
      app.online.players = message.players;
      app.online.status = 'ready';
      app.online.reconnecting = false;
      if (message.players >= 2) app.online.started = true;
      render();
    },
    onState(message) {
      if (!isCurrent()) return;
      app.session = message.session;
      app.online.players = message.players;
      app.online.status = 'ready';
      app.online.reconnecting = false;
      if (message.players >= 2) app.online.started = true;
      render();
    },
    onError(message) {
      if (!isCurrent()) return;
      app.online.error = message;
      render();
    },
  });
  app.socket = socket;
  app.connection = {
    send: (_playerId, action) => socket.send(action),
    close: () => socket.close(),
  };
}

function leaveGame() {
  cleanup();
  app.screen = 'home';
  app.mode = 'local';
  app.session = null;
  app.you = null;
  app.homeError = '';
  setUrlRoom('');
  render();
}

// ---------------------------------------------------------------------------
// Pantalla de inicio
// ---------------------------------------------------------------------------

function renderHome() {
  const online = isOnlineAvailable();
  const disabled = online ? '' : 'disabled';
  renderHtml(
    appRoot,
    `
    <main class="home">
      <header class="hero">
        <div class="hero-tokens"><span>🦊</span><span class="hero-flag">🏁</span><span>🐼</span></div>
        <h1 class="logo">Celdro</h1>
        <p class="tagline">Una carrera de microjuegos para dos.</p>
        <ul class="rules-pills">
          <li>🏆 Ganas la ronda: <b>+2</b></li>
          <li>🤝 Empate: <b>+1</b> a cada uno</li>
          <li>🚩 Meta: <b>casilla 20</b></li>
        </ul>
      </header>

      <div class="home-cards">
        <section class="card">
          <h2>🛋️ Jugar en esta pantalla</h2>
          <p class="muted">Para probar o jugar codo con codo: cada jugador usa su lado.</p>
          <button class="btn btn-primary btn-big" data-click="playLocal">Jugar aquí</button>
        </section>

        <section class="card">
          <h2>💌 Jugar a distancia</h2>
          <p class="muted">Crea una sala y pásale el código o el enlace a tu rival. Los dos tenéis que estar conectados a la vez.</p>
          <div class="online-actions">
            <button class="btn btn-big" data-click="createRoom" ${disabled}>Crear sala</button>
            <form class="join-form" data-form="join">
              <input class="input code-input" data-focus-id="join-code" maxlength="${CODE_LENGTH}"
                placeholder="CÓDIGO" autocomplete="off" autocapitalize="characters" spellcheck="false"
                value="${esc(app.joinCode)}">
              <button class="btn btn-big" type="submit" ${disabled}>Unirse</button>
            </form>
          </div>
          ${online ? '' : '<p class="hint">El servidor de salas todavía no está desplegado.</p>'}
          ${app.homeError ? `<p class="error">${esc(app.homeError)}</p>` : ''}
        </section>
      </div>
    </main>
  `,
  );
  bindHome();
}

function bindHome() {
  appRoot.querySelector('[data-click="playLocal"]').addEventListener('click', () => {
    app.homeError = '';
    startLocal();
  });

  const createButton = appRoot.querySelector('[data-click="createRoom"]');
  if (createButton && !createButton.disabled) {
    createButton.addEventListener('click', () => {
      app.homeError = '';
      startOnline(generateRoomCode());
    });
  }

  const codeInput = appRoot.querySelector('.code-input');
  codeInput.addEventListener('input', () => {
    app.joinCode = codeInput.value.toUpperCase();
    codeInput.value = app.joinCode;
  });

  appRoot.querySelector('[data-form="join"]').addEventListener('submit', (event) => {
    event.preventDefault();
    const code = codeInput.value.trim().toUpperCase();
    if (code.length !== CODE_LENGTH) {
      app.homeError = `El código tiene ${CODE_LENGTH} letras.`;
      render();
      return;
    }
    app.homeError = '';
    startOnline(code);
  });
}

// ---------------------------------------------------------------------------
// Pantalla de juego
// ---------------------------------------------------------------------------

function render() {
  if (app.screen === 'home') {
    renderHome();
    return;
  }
  if (app.mode === 'online') {
    if (app.online.error) {
      renderOnlineMessage('😵', 'No se pudo entrar a la sala', app.online.error);
      return;
    }
    if (!app.session) {
      renderOnlineMessage('📡', `Conectando con la sala ${app.online.code}…`, 'Un momento…');
      return;
    }
    if (app.online.players < 2 && !app.online.started) {
      renderLobby();
      return;
    }
  }
  renderGame();
}

function renderOnlineMessage(emoji, title, text) {
  renderHtml(
    appRoot,
    `
    <main class="lobby">
      <div class="card lobby-card">
        <div class="lobby-emoji">${emoji}</div>
        <h2>${esc(title)}</h2>
        <p class="muted">${esc(text)}</p>
        <button class="btn btn-primary" data-click="leave">Volver al inicio</button>
      </div>
    </main>
  `,
  );
  appRoot.querySelector('[data-click="leave"]').addEventListener('click', leaveGame);
}

function shareLink(code) {
  return `${location.origin}${location.pathname}?sala=${code}`;
}

function renderLobby() {
  const code = app.online.code;
  const statusText = app.online.reconnecting
    ? 'Reconectando…'
    : app.online.players < 2
      ? 'Esperando a que se una tu rival…'
      : '¡Ya está!';
  renderHtml(
    appRoot,
    `
    <main class="lobby">
      <div class="card lobby-card">
        <p class="eyebrow">Sala</p>
        <div class="room-code">${esc(code)}</div>
        <p class="muted">Pásale este código o el enlace a tu rival. Los dos tenéis que estar conectados a la vez.</p>
        <div class="share-row">
          <code class="share-link">${esc(shareLink(code))}</code>
          <button class="btn btn-small" data-click="copyLink">${app.copied ? '¡Copiado!' : 'Copiar enlace'}</button>
        </div>
        <p class="waiting"><span class="dot"></span>${esc(statusText)}</p>
        <button class="btn btn-ghost" data-click="leave">← Volver al inicio</button>
      </div>
    </main>
  `,
  );
  appRoot.querySelector('[data-click="leave"]').addEventListener('click', leaveGame);
  appRoot.querySelector('[data-click="copyLink"]').addEventListener('click', copyRoomLink);
}

async function copyRoomLink() {
  const link = shareLink(app.online.code);
  try {
    await navigator.clipboard.writeText(link);
    app.copied = true;
  } catch {
    // Sin permiso de portapapeles: el enlace se ve en pantalla para copiarlo a mano.
    app.copied = false;
  }
  render();
}

function tokensAt(session, position) {
  const tokens = [];
  for (const playerId of ['p1', 'p2']) {
    if (session.race.positions[playerId] === position) {
      tokens.push(
        `<span class="token token-${playerId}" title="${esc(playerName(playerId))}">${PLAYER_INFO[playerId].emoji}</span>`,
      );
    }
  }
  return tokens.join('');
}

function bannerHtml(session) {
  if (session.phase === 'roundEnd') {
    const { round, microgameId, result } = session.lastRound;
    const title =
      result === 'draw'
        ? '🤝 ¡Empate! Los dos avanzáis 1 casilla.'
        : `🎉 ¡Ronda ${round} para ${esc(playerName(result))}! Avanza 2 casillas.`;
    return `
      <section class="banner banner-round">
        <p class="banner-title">${title}</p>
        <p class="banner-sub">Ronda ${round} · ${esc(getRules(microgameId).title)}</p>
        <button class="btn btn-primary btn-big" data-click="nextRound">Siguiente ronda →</button>
      </section>
    `;
  }
  if (session.phase === 'gameOver') {
    const winner = session.race.winner;
    const title =
      winner === 'tie'
        ? '🤝 ¡Empate final! Los dos habéis llegado a la meta.'
        : `🏆 ¡${esc(playerName(winner))} gana la carrera!`;
    const button =
      app.mode === 'local'
        ? '<button class="btn btn-primary btn-big" data-click="restart">Jugar otra vez</button>'
        : '<button class="btn btn-primary btn-big" data-click="leave">Volver al inicio</button>';
    return `
      <section class="banner banner-final">
        <p class="banner-title">${title}</p>
        <p class="banner-sub">${session.race.roundsPlayed} rondas jugadas</p>
        ${button}
      </section>
    `;
  }
  return '';
}

function panelsHtml(session) {
  const rules = getRules(session.microgameId);
  const intro = `
    <section class="round-intro">
      <h2 class="round-title">${esc(rules.title)}</h2>
      <p class="muted">${esc(rules.description)}</p>
    </section>
  `;
  if (app.mode === 'local') {
    const panel = (playerId) => `
      <div class="panel panel-${playerId}">
        <div class="panel-head">
          <span class="panel-name">${PLAYER_INFO[playerId].emoji} ${esc(PLAYER_INFO[playerId].label)}</span>
        </div>
        <div class="panel-body" data-panel="${playerId}"></div>
      </div>
    `;
    return `${intro}<section class="plays plays-local">${panel('p1')}${panel('p2')}</section>`;
  }
  const me = app.you ?? 'p1';
  return `${intro}
    <section class="plays plays-online">
      <div class="panel panel-${me}">
        <div class="panel-head">
          <span class="panel-name">Tú · ${PLAYER_INFO[me].emoji} ${esc(PLAYER_INFO[me].label)}</span>
        </div>
        <div class="panel-body" data-panel="you"></div>
      </div>
    </section>`;
}

function renderGame() {
  const session = app.session;
  const rules = getRules(session.microgameId);
  const { positions } = session.race;

  const cells = [
    `<div class="cell start" data-cell="0"><span class="cell-num">Salida</span><div class="cell-tokens">${tokensAt(session, 0)}</div></div>`,
  ];
  for (let i = 1; i <= TRACK_LENGTH; i += 1) {
    const classes = ['cell'];
    if (i === TRACK_LENGTH) classes.push('meta');
    if (i % 5 === 0 && i !== TRACK_LENGTH) classes.push('checkpoint');
    cells.push(
      `<div class="${classes.join(' ')}" data-cell="${i}"><span class="cell-num">${i === TRACK_LENGTH ? '🏁' : i}</span><div class="cell-tokens">${tokensAt(session, i)}</div></div>`,
    );
  }

  const notices = [];
  if (app.mode === 'online' && app.online.reconnecting) {
    notices.push('<div class="notice">🔄 Reconectando con la sala…</div>');
  } else if (app.mode === 'online' && app.online.started && app.online.players < 2) {
    notices.push('<div class="notice">⚠️ Tu rival se ha desconectado. Esperando a que vuelva…</div>');
  }

  const modePill =
    app.mode === 'online'
      ? `<span class="pill">Sala ${esc(app.online.code)}</span>
         <span class="pill">Tú: ${PLAYER_INFO[app.you]?.emoji ?? ''} ${esc(PLAYER_INFO[app.you]?.label ?? '')}</span>`
      : '<span class="pill">Modo local · 2 jugadores en esta pantalla</span>';

  // La interfaz se repinta entera (incluidos los paneles, que se montan
  // después); guardamos el foco antes y lo devolvemos al terminar.
  const focus = captureFocus(appRoot);
  renderHtml(
    appRoot,
    `
    <main class="game">
      <header class="topbar">
        <button class="btn btn-ghost btn-small" data-click="leave">← Salir</button>
        <div class="topbar-center">${modePill}</div>
      </header>
      ${notices.join('')}

      <section class="track-card">
        <div class="scoreboard">
          <div class="score-player p1">${PLAYER_INFO.p1.emoji} ${esc(PLAYER_INFO.p1.label)} <b>${positions.p1}</b><span class="pos-total">/20</span></div>
          <div class="round-badge">Ronda ${session.round}</div>
          <div class="score-player p2"><b>${positions.p2}</b><span class="pos-total">/20</span> ${esc(PLAYER_INFO.p2.label)} ${PLAYER_INFO.p2.emoji}</div>
        </div>
        <div class="track" data-track>${cells.join('')}</div>
      </section>

      ${bannerHtml(session)}
      ${session.phase === 'round' ? panelsHtml(session) : ''}
    </main>
  `,
  );

  bindGame();
  mountPanels(session);
  restoreFocus(appRoot, focus);
  scrollTrackToLeader(session);
}

function bindGame() {
  appRoot.querySelectorAll('[data-click]').forEach((el) => {
    el.addEventListener('click', () => onGameClick(el.dataset.click));
  });
}

function onGameClick(name) {
  if (name === 'leave') return leaveGame();
  if (name === 'restart') return startLocal();
  if (name === 'nextRound') return app.connection?.send('p1', { type: 'nextRound' });
  return undefined;
}

function mountPanels(session) {
  if (session.phase !== 'round') return;
  const rules = getRules(session.microgameId);
  const renderView = getViewRenderer(session.microgameId);
  if (!renderView) return;

  const targets =
    app.mode === 'local'
      ? [
          ['p1', 'p1'],
          ['p2', 'p2'],
        ]
      : [['you', app.you]];

  for (const [panelName, playerId] of targets) {
    const panelEl = appRoot.querySelector(`[data-panel="${panelName}"]`);
    if (!panelEl || !playerId) continue;
    const view = rules.getView(session.microgameState, playerId);
    renderView(panelEl, view, (action) => {
      app.connection?.send(playerId, { type: 'microgame', action });
    });
  }
}

// Mantiene visible la ficha que va en cabeza (sobre todo en móvil, donde la
// pista se desplaza en horizontal).
function scrollTrackToLeader(session) {
  const track = appRoot.querySelector('[data-track]');
  if (!track) return;
  const leader = Math.max(session.race.positions.p1, session.race.positions.p2);
  if (scrolledLeader === leader) return;
  scrolledLeader = leader;
  const cell = track.querySelector(`[data-cell="${leader}"]`);
  if (!cell) return;
  const left = cell.offsetLeft - track.clientWidth / 2 + cell.offsetWidth / 2;
  track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------

// Si la URL trae ?sala=CODE (enlace compartido), entramos directos a la sala.
const roomFromUrl = new URLSearchParams(location.search).get('sala');
if (roomFromUrl) {
  const code = roomFromUrl.trim().toUpperCase().slice(0, CODE_LENGTH);
  if (isOnlineAvailable() && code.length === CODE_LENGTH) {
    startOnline(code);
  } else {
    app.joinCode = code;
    render();
  }
} else {
  render();
}
