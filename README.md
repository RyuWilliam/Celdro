# Celdro

Carrera por rondas para dos jugadores: en cada ronda se juega un microjuego de trivia al azar, el que gana avanza 2 casillas (si hay empate, 1 cada uno) y el primero en llegar a la casilla 20 gana.

## Desarrollo

```bash
npm start        # servidor local en http://localhost:8080
npm test         # pruebas (node --test)
```

## Estructura

```
index.html               página única
styles.css               estilos
src/
  main.js                arranque de la interfaz
  game/                  lógica pura de la carrera y de la sesión
  microgames/            contrato, registro y microjuegos (reglas + vista)
  net/                   transporte local y transporte online (PartyKit)
  ui/                    utilidades de DOM
party/                   servidor de salas PartyKit
tests/                   pruebas
.github/workflows/       CI y despliegue a GitHub Pages
```
