// Registro de vistas de microjuegos (solo navegador).
import { render as renderStop } from './stop/view.js';
import { render as renderMentiroso } from './mentiroso/view.js';
import { render as renderAdivina } from './adivina/view.js';

export const VIEW_BY_ID = {
  stop: renderStop,
  mentiroso: renderMentiroso,
  adivina: renderAdivina,
};

export function getViewRenderer(id) {
  return VIEW_BY_ID[id] ?? null;
}
