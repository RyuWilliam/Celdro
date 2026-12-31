// Vista del microjuego Mentiroso (solo navegador).
import { esc, renderHtml } from '../../ui/dom.js';

function claimSentence(claim) {
  return `Puedo decir ${claim.count} ${claim.topic}`;
}

function itemsHtml(view, interactive) {
  if (view.items.length === 0) return '';
  const items = view.items.map((text, index) => {
    const verdict = view.verdicts[index] ?? null;
    const cls = verdict === true ? 'ok' : verdict === false ? 'bad' : '';
    let mark = '';
    if (verdict === true) mark = '<span class="word-mark">✅</span>';
    else if (verdict === false) mark = '<span class="word-mark">❌</span>';
    else if (interactive) {
      mark = `<span class="judge-btns">
        <button class="btn btn-small btn-ok" data-judge="${index}" data-valid="1">Vale</button>
        <button class="btn btn-small btn-bad" data-judge="${index}" data-valid="0">No vale</button>
      </span>`;
    }
    return `<li class="word-item ${cls}">
      <span class="word-num">${index + 1}</span>
      <span class="word-text">${esc(text)}</span>${mark}
    </li>`;
  });
  return `<ol class="word-list">${items.join('')}</ol>`;
}

function claimHtml(view) {
  if (!view.isClaimant) {
    return '<p class="waiting-line">✍️ Tu rival está pensando qué afirmar…</p>';
  }
  return `
    <form class="claim-form" data-claim-form>
      <label class="field">
        <span>¿De qué puedes hablar?</span>
        <input class="input" type="text" name="topic" maxlength="80" required autocomplete="off"
          data-focus-id="mentiroso-${view.playerId}-topic" placeholder="superhéroes de Marvel">
      </label>
      <label class="field field-small">
        <span>¿Cuántos puedes decir?</span>
        <input class="input" type="number" name="count" min="1" max="20" required inputmode="numeric"
          data-focus-id="mentiroso-${view.playerId}-count" value="5">
      </label>
      <button class="btn btn-primary btn-big" type="submit">Afirmar</button>
    </form>
  `;
}

function challengeHtml(view) {
  const bubble = `<div class="bubble">«${esc(claimSentence(view.claim))}»</div>`;
  if (view.isClaimant) {
    return `${bubble}
      <p class="waiting-line">😏 Esperando a que tu rival diga «¡Mentiroso!» o suba el número…</p>`;
  }
  const min = view.claim.count + 1;
  const max = view.maxItems;
  const raiseBlock =
    min <= max
      ? `<form class="raise-form" data-raise-form>
          <label class="field field-small">
            <span>¿Puedes decir aún más? Sube el número (${min}–${max}):</span>
            <input class="input" type="number" name="count" min="${min}" max="${max}" value="${min}"
              required inputmode="numeric" data-focus-id="mentiroso-${view.playerId}-raise">
          </label>
          <button class="btn btn-big" type="submit">Subir número</button>
        </form>
        <p class="raise-or">…o</p>`
      : '<p class="hint">Ya está en el máximo: solo queda retar.</p>';
  return `${bubble}
    ${raiseBlock}
    <button class="btn btn-primary btn-big" data-challenge>¡Mentiroso!</button>
  `;
}

function listingHtml(view) {
  const bubble = `<div class="bubble">«${esc(claimSentence(view.claim))}»</div>`;
  const who = view.isClaimant ? 'Demuestra que puedes decirlo' : 'Tu rival está demostrando que puede decirlo';
  const progress = `<p class="progress">${who} · ${view.items.length}/${view.claim.count}</p>`;
  if (!view.isClaimant) {
    return `${bubble}${progress}${itemsHtml(view, false)}
      <p class="waiting-line">Esperando a que liste el resto…</p>`;
  }
  return `${bubble}${progress}${itemsHtml(view, false)}
    <form class="add-form" data-add-form>
      <input class="input" type="text" name="text" maxlength="60" required autocomplete="off"
        data-add-input data-focus-id="mentiroso-${view.playerId}-item"
        placeholder="${view.items.length === 0 ? 'Escribe el primero…' : 'Siguiente…'}">
      <button class="btn btn-primary" type="submit">Añadir</button>
    </form>
  `;
}

function validatingHtml(view) {
  const bubble = `<div class="bubble">«${esc(claimSentence(view.claim))}»</div>`;
  const intro = view.isClaimant
    ? '<p class="hint">Tu rival está validando tus palabras…</p>'
    : '<p class="progress">👉 Valida cada palabra: ¿vale o no vale?</p>';
  return `${bubble}${intro}${itemsHtml(view, !view.isClaimant)}`;
}

function doneHtml(view) {
  const allValid = view.verdicts.every(Boolean);
  return `<div class="bubble">«${esc(claimSentence(view.claim))}»</div>
    ${itemsHtml(view, false)}
    <p class="hint">${allValid ? 'Todas las palabras valían.' : 'Alguna palabra no valía.'}</p>`;
}

export function render(root, view, act) {
  if (view.phase === 'claim') {
    renderHtml(root, claimHtml(view));
    const form = root.querySelector('[data-claim-form]');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(form);
        act({
          type: 'claim',
          topic: String(data.get('topic') ?? ''),
          count: Number(data.get('count')),
        });
      });
    }
    return;
  }

  if (view.phase === 'challenge') {
    renderHtml(root, challengeHtml(view));
    const raiseForm = root.querySelector('[data-raise-form]');
    if (raiseForm) {
      raiseForm.addEventListener('submit', (event) => {
        event.preventDefault();
        act({ type: 'raise', count: Number(new FormData(raiseForm).get('count')) });
      });
    }
    const button = root.querySelector('[data-challenge]');
    if (button) button.addEventListener('click', () => act({ type: 'challenge' }));
    return;
  }

  if (view.phase === 'listing') {
    renderHtml(root, listingHtml(view));
    const form = root.querySelector('[data-add-form]');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        act({ type: 'addItem', text: String(new FormData(form).get('text') ?? '') });
      });
      // Tras añadir una palabra, el foco vuelve al input para escribir la siguiente.
      root.querySelector('[data-add-input]')?.focus();
    }
    return;
  }

  if (view.phase === 'validating') {
    renderHtml(root, validatingHtml(view));
    root.querySelectorAll('[data-judge]').forEach((btn) => {
      btn.addEventListener('click', () =>
        act({
          type: 'judge',
          index: Number(btn.dataset.judge),
          valid: btn.dataset.valid === '1',
        }),
      );
    });
    return;
  }

  renderHtml(root, doneHtml(view));
}
