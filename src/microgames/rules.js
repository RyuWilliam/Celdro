// Registro de microjuegos activos (solo reglas puras, sin DOM).
// Para añadir uno nuevo: crea su carpeta con rules.js, impórtalo aquí y
// añade su vista en views.js.
import stop from './stop/rules.js';
import mentiroso from './mentiroso/rules.js';
import adivina from './adivina/rules.js';

export const RULES_LIST = [stop, mentiroso, adivina];

export const RULES_BY_ID = Object.fromEntries(RULES_LIST.map((r) => [r.id, r]));

export const MICROGAME_IDS = RULES_LIST.map((r) => r.id);

export function getRules(id) {
  return RULES_BY_ID[id] ?? null;
}
