# Celdro

Carrera de 20 casillas para dos jugadores. En cada ronda sale al azar un
microjuego de trivia; quien gana avanza 2 casillas (si hay empate, 1 cada uno)
y quien llega a la casilla 20 gana la carrera.

Se juega en **modo local** (dos en la misma pantalla) o **a distancia** en
salas de dos jugadores en vivo (PartyKit), compartiendo un enlace.

👉 Jugar: https://ryuwilliam.github.io/Celdro/

## Microjuegos

- **Stop** — letra aleatoria y 6 categorías; cualquiera pulsa STOP y luego
  cada uno valida las palabras del rival.
- **Mentiroso** — un jugador afirma que puede decir N cosas de un tema, el
  rival dice «¡Mentiroso!» y valida cada palabra. (Plantilla)
- **Adivina el personaje** — cada uno elige un personaje secreto, se hacen
  preguntas de sí/no por turnos y hay que adivinar. (Plantilla)

Las reglas detalladas de las plantillas se irán afinando.

## Desarrollo

```bash
npm start        # servidor local en http://localhost:8080
npm test         # pruebas (node --test)
```

Sin dependencias ni build en el frontend: HTML, CSS y JavaScript vanilla con
módulos ES. Las reglas son funciones puras y serializables (JSON), así que
corren igual en el navegador, en las pruebas y en el servidor de salas.

Para añadir un microjuego o seguir las convenciones del proyecto, mira
`AGENTS.md` y las skills en `.opencode/skills/`.

## Despliegue

- **Web**: cada push a `main` que pasa `npm test` publica automáticamente en
  GitHub Pages (`.github/workflows/deploy.yml`, ~20 s).
- **Salas (PartyKit)**:

  ```bash
  npx partykit login          # una sola vez (abre el navegador)
  npm run deploy:party        # despliega party/
  ```

  Al terminar, pon el host que imprime PartyKit (algo como
  `celdro.<usuario>.partykit.dev`) en `src/config.js` (`PARTY_HOST`) y haz
  push. Hasta entonces el botón de salas aparece desactivado.

Para probar las salas en local contra `npx partykit dev`: abre la web con
`?party=localhost:1999` (por ejemplo `http://localhost:8080/?party=localhost:1999`).

## Estructura

```
index.html               página única
styles.css               estilos
src/
  main.js                interfaz: inicio, sala, tablero y paneles de juego
  config.js              PARTY_HOST (servidor de salas)
  game/                  lógica pura de la carrera y de la sesión
  microgames/            contrato, registro y microjuegos (reglas + vista)
  net/                   transporte local y transporte online (WebSocket)
  ui/                    utilidades de DOM (escapado, render con foco)
party/                   servidor de salas PartyKit
tests/                   pruebas
.github/workflows/       CI y despliegue a GitHub Pages
```
