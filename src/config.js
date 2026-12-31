// Configuración de la parte online.
//
// PARTY_HOST es el host público del servidor de salas (Cloudflare Workers con
// PartyServer), sin "wss://". Se obtiene al desplegar con
// `npm run deploy:party` (algo como celdro.<subdominio>.workers.dev) y se
// rellena aquí. Si está vacío, la web funciona en modo local y el botón de
// salas aparece desactivado.
//
// Para probar en local contra `npm run dev:party`: añade ?party=localhost:8787
// a la URL (funciona aunque PARTY_HOST esté vacío).
export const PARTY_HOST = 'celdro.ryuwilliam.workers.dev';
