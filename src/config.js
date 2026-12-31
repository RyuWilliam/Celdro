// Configuración de la parte online.
//
// PARTY_HOST es el host público del servidor de salas (PartyKit), sin
// "wss://". Se obtiene al desplegar con `npm run deploy:party` y se rellena
// aquí. Si está vacío, la web funciona en modo local y el botón de salas
// aparece desactivado.
//
// Para probar en local contra `npx partykit dev`: añade ?party=localhost:1999
// a la URL (funciona aunque PARTY_HOST esté vacío).
export const PARTY_HOST = '';
