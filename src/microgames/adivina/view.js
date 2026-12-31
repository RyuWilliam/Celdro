// Vista del microjuego Adivina el personaje (solo navegador).
import { esc, renderHtml } from '../../ui/dom.js';

function charName(view, id) {
  return view.characters.find((c) => c.id === id)?.name ?? id;
}

function traitLabel(view, id) {
  return view.traits.find((t) => t.id === id)?.label ?? id;
}

function pickHtml(view) {
  if (view.mySecret === null) {
    return `
      <p class="hint">Elige en secreto el personaje que tu rival tendrá que adivinar:</p>
      <div class="char-grid">
        ${view.characters
          .map((c) => `<button class="char-card" data-pick="${c.id}">${esc(c.name)}</button>`)
          .join('')}
      </div>
    `;
  }
  return `
    <div class="bubble">🤫 Tu personaje secreto es <b>${esc(charName(view, view.mySecret))}</b>.</div>
    <p class="waiting-line">Esperando a que tu rival elija el suyo…</p>
  `;
}

function logHtml(view) {
  const entries = view.log.slice(-6);
  if (entries.length === 0) return '';
  const items = entries.map((entry) => {
    const who = entry.by === view.playerId ? 'Tú' : 'Rival';
    if (entry.type === 'ask') {
      return `<li>${who} preguntó «${esc(traitLabel(view, entry.trait))}» → <b>${entry.answer ? 'Sí' : 'No'}</b></li>`;
    }
    const cls = entry.correct ? 'good' : 'bad';
    return `<li class="${cls}">${who} adivinó ${esc(charName(view, entry.characterId))} → ${entry.correct ? '¡correcto!' : 'fallo'}</li>`;
  });
  return `<ul class="log">${items.join('')}</ul>`;
}

function askingHtml(view) {
  const playing = view.phase === 'asking';
  const myTurn = playing && view.isMyTurn;

  let turnLine;
  if (!playing) {
    turnLine = `<div class="bubble big">${view.iWon ? '🎉 ¡Has adivinado su personaje!' : '😅 Tu rival adivinó el tuyo.'}</div>`;
  } else if (myTurn) {
    turnLine = '<p class="progress">👉 Es tu turno: pregunta o adivina.</p>';
  } else {
    turnLine = '<p class="waiting-line">⏳ Tu rival está pensando su pregunta…</p>';
  }

  const reveal =
    view.phase === 'done'
      ? `<p class="hint">Tu personaje era <b>${esc(charName(view, view.mySecret))}</b> · El de tu rival era <b>${esc(charName(view, view.opponentSecret))}</b>.</p>`
      : `<span class="secret-chip">🤫 Tu personaje: ${esc(charName(view, view.mySecret))}</span>`;

  const questions = myTurn
    ? `<h3 class="section-label">Pregunta</h3>
      <div class="trait-list">
        ${view.traits
          .map((t) => `<button class="btn btn-small btn-question" data-ask="${t.id}">${esc(t.label)}</button>`)
          .join('')}
      </div>`
    : '';

  const guess = myTurn
    ? `<form class="guess-form" data-guess-form>
        <select class="input" name="character" data-focus-id="adivina-${view.playerId}-guess">
          ${view.characters
            .map(
              (c) =>
                `<option value="${c.id}" ${view.myCandidates[0] === c.id ? 'selected' : ''}>${esc(c.name)}</option>`,
            )
            .join('')}
        </select>
        <button class="btn btn-primary" type="submit">Adivinar</button>
      </form>`
    : '';

  const board = `
    <h3 class="section-label">Tu tablero <span class="hint">(toca para descartar)</span></h3>
    <div class="char-grid">
      ${view.characters
        .map((c) => {
          const active = view.myCandidates.includes(c.id);
          return `<button class="char-card ${active ? '' : 'out'}" data-toggle="${c.id}" aria-pressed="${active}">${esc(c.name)}</button>`;
        })
        .join('')}
    </div>
  `;

  return `${turnLine}${reveal}${questions}${guess}${logHtml(view)}${board}`;
}

export function render(root, view, act) {
  if (view.phase === 'pick') {
    renderHtml(root, pickHtml(view));
    root.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => act({ type: 'pick', characterId: btn.dataset.pick }));
    });
    return;
  }

  renderHtml(root, askingHtml(view));

  root.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () =>
      act({ type: 'toggleCandidate', characterId: btn.dataset.toggle }),
    );
  });
  root.querySelectorAll('[data-ask]').forEach((btn) => {
    btn.addEventListener('click', () => act({ type: 'ask', trait: btn.dataset.ask }));
  });
  const guessForm = root.querySelector('[data-guess-form]');
  if (guessForm) {
    guessForm.addEventListener('submit', (event) => {
      event.preventDefault();
      act({ type: 'guess', characterId: new FormData(guessForm).get('character') });
    });
  }
}
