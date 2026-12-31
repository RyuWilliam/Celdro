# Celdro — guía para agentes

Carrera de 20 casillas para dos jugadores. En cada ronda sale al azar un
microjuego de trivia; quien gana avanza 2 casillas, en empate avanzan 1 los
dos, y quien llega a la casilla 20 gana. Se juega en modo local (dos en la
misma pantalla) o a distancia con salas (PartyServer en Cloudflare).

## Reglas del proyecto

- **Código en inglés, interfaz y textos de juego en español.**
- **Commits pequeños**: un cambio lógico por commit, mensaje en inglés con
  Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `ci:`, `refactor:`),
  imperativo y en minúscula. Ver la skill `commit-pequeno`.
- **Pruebas siempre en verde**: `npm test` antes de cada commit. Cada regla de
  juego nueva o cambiada lleva su prueba en `tests/`.
- **Sin dependencias en el frontend**: HTML + CSS + JavaScript vanilla con
  módulos ES. No añadir frameworks ni paso de build.
- **Las reglas de juego son puras y serializables** (JSON): nada de DOM ni
  clases dentro de `rules.js` o `src/game/`. Así corren igual en el navegador,
  en las pruebas y en el servidor de salas.
- **La interfaz se redibuja entera** en cada cambio de estado con
  `renderHtml` (src/ui/dom.js), que conserva el foco de los inputs.

## Comandos

```bash
npm start                # servidor local en http://localhost:8080 (scripts/serve.js)
npm test                 # node --test (descubre tests/*.test.js)
npm run dev:party        # servidor de salas local en http://localhost:8787 (wrangler dev)
npm run deploy:party     # despliega party/ en Cloudflare Workers (requiere wrangler login)
```

## Arquitectura

```
index.html, styles.css     página única (se publica tal cual en GitHub Pages)
src/
  main.js                  interfaz: inicio, sala, tablero, paneles de juego
  config.js                PARTY_HOST (host público del Worker de salas)
  game/
    race.js                reglas de la carrera: posiciones, +2 / +1, meta 20
    session.js             sesión = carrera + ronda actual; acciones nextRound
  microgames/
    contract.js            contrato documentado que cumple cada microjuego
    rules.js               registro de reglas (sin DOM)
    views.js               registro de vistas (navegador)
    stop/                  reglas + vista
    mentiroso/             reglas + vista  (plantilla)
    adivina/               reglas + vista  (plantilla)
  net/
    local.js               conexión local en memoria
    online.js              conexión WebSocket al servidor de salas
  ui/dom.js                esc(), renderHtml()
party/                     servidor de salas PartyServer (una sala = un Durable Object)
tests/                     pruebas de reglas, sesión y sala
```

### Flujo de datos

1. Un jugador hace una acción en su panel → `connection.send(playerId, action)`.
2. La sesión (`applySessionAction`) la pasa al microjuego en curso
   (`rules.applyAction`), que devuelve un estado nuevo o el mismo si no es válida.
3. Si `rules.getResult` devuelve `'p1' | 'p2' | 'draw'`, la carrera avanza y la
   sesión pasa a `roundEnd` (o `gameOver` si alguien llegó a 20).
4. Se vuelve a pintar el estado. En local los dos paneles se pintan desde el
   mismo estado con `rules.getView(state, jugador)`; en online el servidor
   reenvía la sesión a los dos clientes.

### Contrato de microjuego

Ver `src/microgames/contract.js`. Resumen: cada carpeta
`src/microgames/<id>/` tiene `rules.js` (puro) y `view.js` (DOM), y se registra
en `rules.js` y `views.js`. `getView(state, playerId)` solo devuelve lo que ese
jugador puede ver. Para añadir uno nuevo usa la skill `nuevo-microjuego`.

### CI / CD

- `.github/workflows/ci.yml`: en cada push a `main` y en PRs corre `npm test` y
  `node --check` sobre `src/`.
- `.github/workflows/deploy.yml`: en cada push a `main` que pasa las pruebas,
  publica `index.html`, `styles.css` y `src/` en GitHub Pages
  (https://ryuwilliam.github.io/Celdro/). El proceso tarda ~20-25 s.
- `party/` se despliega aparte con `npm run deploy:party` (`wrangler deploy` a
  la cuenta de Cloudflare; configuración en `wrangler.jsonc`). El host que
  imprime se pone en `PARTY_HOST` (`src/config.js`).

### Reglas de juego actuales

- Meta: casilla 20. Ganador de ronda: +2. Empate: +1 cada uno. Si ambos llegan
  a 20 en el mismo empate, la carrera queda empatada (`tie`).
- El microjuego de cada ronda es aleatorio y nunca repite el anterior.
- **Stop**: letra aleatoria (sin K, Q, W, X, Y, Z), 6 categorías (ciudad,
  nombre, comida, color, objeto, animal). Cualquiera pulsa STOP y se congela
  el tablero; cada uno valida las palabras del rival; gana quien tenga más
  palabras válidas.
- **Mentiroso**: por rondas alternas, un jugador afirma que puede decir N
  cosas de un tema; el rival puede subir el número (siempre mayor, hasta 20,
  mismo tema) pasando a ser el nuevo retador, o decir «¡Mentiroso!». El
  retador actual lista las N cosas y el otro valida cada una; si todas valen
  gana el retador, si falla alguna gana quien retó.
- **Adivina el personaje** (plantilla): cada uno elige un personaje secreto del
  mismo catálogo (12 personajes, 6 rasgos); por turnos se hacen preguntas de
  sí/no y cada uno descarta candidatos en su tablero; adivinar bien gana y
  adivinar mal pasa el turno. Pendiente de afinar: preguntas libres, catálogo.
