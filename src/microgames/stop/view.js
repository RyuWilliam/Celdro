// Vista del microjuego Stop (solo navegador).
import { esc, renderHtml } from '../../ui/dom.js';

function wordMark(value) {
  if (value === true) return '✅';
  if (value === false) return '❌';
  return '⏳';
}

function writingHtml(view) {
  return `
    <div class="stop-letter-wrap">
      <span class="stop-letter" title="Letra de esta ronda">${esc(view.letter)}</span>
      <span class="hint">Escribe una palabra de cada categoría que empiece por esta letra. Cuando alguien pulse STOP se congela el tablero de los dos.</span>
    </div>
    <div class="stop-grid">
      ${view.categories
        .map(
          ({ id, label }) => `
        <label class="stop-row">
          <span class="stop-cat">${esc(label)}</span>
          <input class="input" type="text" maxlength="40" autocomplete="off" spellcheck="false"
            data-preserve-value="1" data-focus-id="stop-${view.playerId}-${id}" data-cat="${id}"
            value="${esc(view.myWords[id])}" placeholder="Con ${esc(view.letter)}…">
        </label>`,
        )
        .join('')}
    </div>
    <button class="btn btn-stop" data-stop>¡STOP!</button>
  `;
}

function myWordsHtml(view) {
  const items = view.categories
    .filter(({ id }) => view.myWords[id].trim() !== '')
    .map(({ id, label }) => {
      const verdict = view.verdictsOnMe[id];
      const cls = verdict === true ? 'ok' : verdict === false ? 'bad' : '';
      const mark =
        verdict === null
          ? '<span class="word-mark pending">esperando…</span>'
          : `<span class="word-mark">${wordMark(verdict)}</span>`;
      return `<li class="word-item ${cls}">
        <span class="word-cat">${esc(label)}</span>
        <span class="word-text">${esc(view.myWords[id].trim())}</span>${mark}
      </li>`;
    });
  if (items.length === 0) return '<p class="hint">No escribiste ninguna palabra.</p>';
  return `<ul class="word-list">${items.join('')}</ul>`;
}

function opponentWordsHtml(view, interactive) {
  const items = view.categories
    .filter(({ id }) => view.opponentWords[id].trim() !== '')
    .map(({ id, label }) => {
      const verdict = view.myVerdicts[id];
      const cls = verdict === true ? 'ok' : verdict === false ? 'bad' : '';
      let mark;
      if (verdict !== null) mark = `<span class="word-mark">${wordMark(verdict)}</span>`;
      else if (interactive) {
        mark = `<span class="judge-btns">
          <button class="btn btn-small btn-ok" data-judge="${id}" data-valid="1">Vale</button>
          <button class="btn btn-small btn-bad" data-judge="${id}" data-valid="0">No vale</button>
        </span>`;
      } else mark = '<span class="word-mark pending">⏳</span>';
      return `<li class="word-item ${cls}">
        <span class="word-cat">${esc(label)}</span>
        <span class="word-text">${esc(view.opponentWords[id].trim())}</span>${mark}
      </li>`;
    });
  if (items.length === 0) return '<p class="hint">Tu rival no escribió ninguna palabra.</p>';
  return `<ul class="word-list">${items.join('')}</ul>`;
}

function validatingHtml(view) {
  const stopLine =
    view.stoppedBy === view.playerId
      ? 'Tú pulsaste STOP: el tablero queda congelado.'
      : 'Tu rival pulsó STOP: el tablero queda congelado.';
  const status =
    view.pendingJudgement > 0
      ? '👉 Te toca validar las palabras de tu rival.'
      : 'Ya validaste todo. Esperando a que tu rival termine…';
  return `
    <p class="hint">${stopLine} Ahora cada uno dice si valen las palabras del otro.</p>
    <p class="progress">${status}</p>
    <h3 class="section-label">Tus palabras</h3>
    ${myWordsHtml(view)}
    <h3 class="section-label">Palabras de tu rival</h3>
    ${opponentWordsHtml(view, true)}
  `;
}

function doneHtml(view) {
  return `
    <div class="stop-scores">
      <div class="score-box ${view.result === view.playerId ? 'win' : ''}">
        <span class="score-label">Tú</span>
        <span class="score-num">${view.scores[view.playerId]}</span>
      </div>
      <span class="score-vs">vs</span>
      <div class="score-box ${view.result === view.opponentId ? 'win' : ''}">
        <span class="score-label">Rival</span>
        <span class="score-num">${view.scores[view.opponentId]}</span>
      </div>
    </div>
    <h3 class="section-label">Tus palabras</h3>
    ${myWordsHtml(view)}
    <h3 class="section-label">Palabras de tu rival</h3>
    ${opponentWordsHtml(view, false)}
  `;
}

export function render(root, view, act) {
  if (view.phase === 'writing') {
    renderHtml(root, writingHtml(view));
    root.querySelectorAll('input[data-cat]').forEach((input) => {
      input.addEventListener('input', () =>
        act({ type: 'setWord', category: input.dataset.cat, value: input.value }),
      );
    });
    root.querySelector('[data-stop]').addEventListener('click', () => act({ type: 'stop' }));
    return;
  }

  if (view.phase === 'validating') {
    renderHtml(root, validatingHtml(view));
    root.querySelectorAll('[data-judge]').forEach((btn) => {
      btn.addEventListener('click', () =>
        act({
          type: 'judge',
          owner: view.opponentId,
          category: btn.dataset.judge,
          valid: btn.dataset.valid === '1',
        }),
      );
    });
    return;
  }

  renderHtml(root, doneHtml(view));
}
