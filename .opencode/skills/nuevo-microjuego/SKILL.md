---
name: nuevo-microjuego
description: Añadir o modificar un microjuego de Celdro (reglas puras, vista, registro, pruebas). Úsala cuando se pida crear un microjuego nuevo, cambiar las reglas de uno existente o ampliar categorías, personajes o preguntas de un microjuego.
---

# Añadir un microjuego a Celdro

Cada microjuego vive en `src/microgames/<id>/` con dos archivos y se registra
en dos sitios. La lógica es pura (sin DOM) porque se ejecuta en el navegador,
en las pruebas y en el servidor de salas.

## 1. Crear `src/microgames/<id>/rules.js`

Copia el de `stop/` como referencia y respeta el contrato de
`src/microgames/contract.js`:

```js
import { otherPlayer, PLAYERS } from '../../game/race.js';

function createState(players = PLAYERS, context = {}) {
  // context = { round (empieza en 1), random (opcional, para pruebas) }
  return { phase: 'start', /* ...solo datos JSON... */ };
}

function applyAction(state, playerId, action) {
  // Puro: devuelve un estado NUEVO o el mismo `state` si la acción no es válida
  // (fase incorrecta, no es su turno, datos inválidos...). Nunca mutar.
  return state;
}

function getView(state, playerId) {
  // Solo lo que ESE jugador puede ver. Incluir siempre playerId y opponentId.
  return { playerId, opponentId: otherPlayer(playerId), /* ... */ };
}

function getResult(state) {
  // 'p1' | 'p2' | 'draw' mientras se juega, null al terminar.
  return state.result;
}

export default {
  id: '<id>',
  title: 'Título en español',
  description: 'Una línea en español explicando de qué va.',
  createState,
  getView,
  applyAction,
  getResult,
};
```

Convenciones:

- `state` es JSON puro. Usa fases (`phase`) para los pasos del juego en vez de
  temporizadores o estado en el DOM.
- Las acciones son `{ type: '...', ...datos }`. Todo texto que venga del
  usuario se recorta y se limita de longitud (`slice`).
- Si un jugador hace trampa (validar sus propias palabras, actuar fuera de
  turno, fase equivocada), `applyAction` devuelve `state` sin cambios.
- El estado puede guardar secretos; `getView` los oculta (ver `adivina`).
- El azar se toma de `context.random ?? Math.random` para poder fijarlo en
  las pruebas. Los datos del juego (categorías, personajes, letras...) son
  constantes exportadas al principio del archivo para que sean fáciles de
  ampliar.

## 2. Crear `src/microgames/<id>/view.js`

```js
import { esc, renderHtml } from '../../ui/dom.js';

export function render(root, view, act) {
  // Pinta el HTML según view.phase y luego engancha los eventos.
  renderHtml(root, `<button class="btn btn-primary" data-go>Acción</button>`);
  root.querySelector('[data-go]').addEventListener('click', () => act({ type: 'go' }));
}
```

Convenciones:

- `esc(...)` para TODO texto dinámico. Clases CSS reutilizables: `btn`,
  `btn-primary`, `btn-small`, `btn-ok`, `btn-bad`, `input`, `bubble`, `hint`,
  `progress`, `waiting-line`, `word-list`, `word-item`, `char-grid`,
  `char-card`, `panel-body`…
- En local los dos paneles se repintan a la vez: los inputs deben llevar
  `data-focus-id="<juego>-${view.playerId}-<campo>"` para conservar el foco y
  el cursor.
- Los formularios usan `submit` + `preventDefault()` y leen con `FormData`.
- Si una acción del servidor depende de una respuesta inmediata, no la hagas:
  todo pasa por `act(...)`.

## 3. Registrarlo

- `src/microgames/rules.js`: importa `rules.js` y añádelo a `RULES_LIST`.
- `src/microgames/views.js`: importa `render` de `view.js` y añádelo a
  `VIEW_BY_ID` con el mismo id.

No hace falta tocar `main.js`, `session.js` ni la carrera: el registro basta
para que entre en la rotación aleatoria y en ambos modos de juego.

## 4. Estilos

Si necesitas estilos propios, añádelos a `styles.css` en una sección
`/* <id> */` y reutiliza las variables (`--p1`, `--p2`, `--accent`, `--ok`,
`--bad`, `--radius`…).

## 5. Pruebas

Crea `tests/<id>.test.js` con `node:test` + `node:assert/strict` cubriendo:

- Camino feliz hasta `phase: 'done'` y `getResult(state)`.
- qué pasa en empate (si puede haberlo),
- acciones inválidas (fuera de turno, fase incorrecta, datos basura) que
  devuelven el mismo estado,
- que `getView` no filtra secretos.

Ejecuta `npm test` y luego haz un commit pequeño (ver skill `commit-pequeno`).

## 6. Comprobarlo en el navegador

`npm start` y abre http://localhost:8080. Para forzar que salga tu microjuego
puedes reducir temporalmente `RULES_LIST` en `src/microgames/rules.js` (no
lo commitees) o jugar varias rondas en modo local.
