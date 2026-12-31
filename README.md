# Celdro

Carrera de 20 casillas para dos jugadores. En cada ronda sale al azar un
microjuego de trivia; quien gana avanza 2 casillas (si hay empate, 1 cada uno)
y quien llega a la casilla 20 gana la carrera.

Se juega en **modo local** (dos en la misma pantalla) o **a distancia** en
salas de dos jugadores en vivo (Cloudflare Workers + PartyServer), compartiendo un enlace.

👉 Jugar: https://ryuwilliam.github.io/Celdro/

## Microjuegos

- **Stop** — letra aleatoria y 6 categorías; cualquiera pulsa STOP y luego
  cada uno valida las palabras del rival.
- **Mentiroso** — un jugador afirma que puede decir N cosas de un tema; el
  rival puede subir el número (hasta 20) o decir «¡Mentiroso!» y validar cada
  palabra. Si todas valen gana quien las dijo; si falla alguna, gana quien retó.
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
- **Salas (PartyServer / Cloudflare)**:

  ```bash
  npx wrangler login          # una sola vez (abre el navegador)
  npm run deploy:party        # despliega party/ y wrangler.jsonc en Cloudflare Workers
  ```

  El servidor de salas es un Worker con Durable Objects (PartyServer) en tu
  propia cuenta de Cloudflare (el plan gratuito basta). Al desplegar, copia el
  host que imprime `wrangler` (algo como `celdro.<subdominio>.workers.dev`)
  en `src/config.js` (`PARTY_HOST`) y haz push. Hasta entonces el botón de
  salas aparece desactivado.

Para probar las salas en local con `npm run dev:party` (wrangler dev en el
puerto 8787): abre la web con `?party=localhost:8787` (por ejemplo
`http://localhost:8080/?party=localhost:8787`).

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
party/                   servidor de salas PartyServer (Cloudflare Workers)
wrangler.jsonc           configuración de Cloudflare Workers / Durable Objects
tests/                   pruebas
.github/workflows/       CI y despliegue a GitHub Pages
```
