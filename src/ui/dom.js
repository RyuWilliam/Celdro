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

// Sustituye el HTML de `root` conservando el foco (y la posición del cursor)
// del input que tuviera el atributo data-focus-id. Así se puede volver a
// pintar todo en cada cambio de estado sin que se corte lo que se escribe.
export function renderHtml(root, html) {
  const active = document.activeElement;
  let focus = null;
  if (active && root.contains(active) && active.dataset.focusId) {
    focus = { id: active.dataset.focusId, start: null, end: null };
    try {
      focus.start = active.selectionStart;
      focus.end = active.selectionEnd;
    } catch {
      // Hay inputs (number, checkbox...) que no tienen selección de texto.
    }
  }

  root.innerHTML = html;

  if (focus) {
    const el = root.querySelector(`[data-focus-id="${CSS.escape(focus.id)}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      if (focus.start !== null && typeof el.setSelectionRange === 'function') {
        try {
          el.setSelectionRange(focus.start, focus.end);
        } catch {
          // Inputs numéricos no admiten setSelectionRange.
        }
      }
    }
  }
}
