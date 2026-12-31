// Contrato que cumple cada microjuego.
//
// Cada microjuego vive en su carpeta (src/microgames/<id>/) y se divide en:
//
//   rules.js  -> lógica pura, sin DOM. Es la única parte que conoce el servidor
//                de salas y la que se prueba en tests/*.test.js.
//   view.js   -> dibuja la interfaz del microjuego (solo navegador).
//
// rules.js exporta por defecto un objeto con esta forma:
//
//   {
//     id: string,                 // identificador único, ej. 'stop'
//     title: string,              // nombre en español para la interfaz
//     description: string,        // una línea explicando de qué va
//     createState(players, context) -> state
//     getView(state, playerId) -> view
//     applyAction(state, playerId, action) -> state
//     getResult(state) -> 'p1' | 'p2' | 'draw' | null
//   }
//
// Reglas del contrato:
//
// - `state` es siempre JSON puro (nada de funciones, clases ni DOM) porque
//   viaja por la red y se guarda tal cual.
// - `createState` recibe `players` (normalmente ['p1', 'p2']) y `context`
//   con `{ round, random }`. `round` empieza en 1 y sirve para alternar
//   quién empieza. `random` permite fijar el azar en las pruebas.
// - `applyAction` es puro: devuelve un estado NUEVO o el mismo estado si la
//   acción no es válida (no es el turno de ese jugador, fase incorrecta...).
// - `getView` devuelve solo lo que ese jugador puede ver (para ocultar
//   información privada, como el personaje secreto de Adivina). Por
//   convención incluye `playerId` para que la vista sepa de quién es.
// - `getResult` devuelve el ganador de la ronda, o null si sigue en curso.
//   El avance de casillas lo decide la carrera (src/game/race.js): +2 al
//   ganador, +1 a cada uno si hay empate.
//
// view.js exporta:
//
//   export function render(root, view, act)
//
// `root` es el elemento donde pintar, `view` lo que devolvió getView y
// `act(action)` envía una acción del jugador dueño de ese panel.
//
// Para crear un microjuego nuevo: copia una carpeta existente, cámbiale el
// id, regístrala en src/microgames/rules.js y en src/microgames/views.js,
// y añade sus pruebas en tests/.
