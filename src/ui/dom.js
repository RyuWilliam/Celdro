// Utilidades mínimas de DOM para pintar sin framework.

// Escapa texto para meterlo con seguridad dentro de HTML.
export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Guarda el foco (y la posición del cursor) del input activo dentro de `root`,
// identificado por su atributo data-focus-id. Devuelve null si no hay ninguno.
export function captureFocus(root) {
  const active = document.activeElement;
  if (!active || !root.contains(active) || !active.dataset.focusId) return null;
  const focus = { id: active.dataset.focusId, start: null, end: null, value: undefined };
  try {
    focus.start = active.selectionStart;
    focus.end = active.selectionEnd;
  } catch {
    // Hay inputs (number, checkbox...) que no tienen selección de texto.
  }
  // Los campos marcados con data-preserve-value (por ejemplo, las palabras del
  // Stop mientras se escribe online) conservan además lo que se está tecleando
  // aunque el servidor todavía no haya confirmado las últimas letras.
  if (active.dataset.preserveValue === '1' && 'value' in active) {
    focus.value = active.value;
  }
  return focus;
}

// Devuelve el foco guardado por captureFocus al elemento equivalente dentro de
// `root` (que debe existir ya en el DOM).
export function restoreFocus(root, focus) {
  if (!focus) return;
  const el = root.querySelector(`[data-focus-id="${CSS.escape(focus.id)}"]`);
  if (!el) return;
  if (focus.value !== undefined && 'value' in el) el.value = focus.value;
  el.focus({ preventScroll: true });
  if (focus.start !== null && typeof el.setSelectionRange === 'function') {
    try {
      el.setSelectionRange(focus.start, focus.end);
    } catch {
      // Inputs numéricos no admiten setSelectionRange.
    }
  }
}

// Sustituye el HTML de `root` conservando el foco (y la posición del cursor)
// del input que tuviera el atributo data-focus-id. Así se puede volver a
// pintar todo en cada cambio de estado sin que se corte lo que se escribe.
export function renderHtml(root, html) {
  const focus = captureFocus(root);
  root.innerHTML = html;
  restoreFocus(root, focus);
}
