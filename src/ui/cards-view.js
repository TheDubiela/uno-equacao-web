// HTML de uma carta, usado na mesa, no descarte e na mão.
// Cada carta traz a arte física e, por baixo, o desenho simples (cor e texto):
// o CSS mostra um ou outro conforme a preferência, ou se a imagem falhar.

import { toFractionString, toDecimalString } from '../engine/fraction.js';
import { escapeHtml, SPECIAL_NAMES } from './format.js';
import { formatSigned } from '../learning/notation.js';
import { cardImage, backImage } from './card-images.js';

const SPECIAL_SYMBOLS = { invert: '±', skip: '⊘', reverse: '⇄', draw2: '+2' };
const COLOR_CLASS = { A: 'blue', B: 'red', C: 'green', D: 'purple' };
const TERM = { A: 'a', B: 'b' };

/** Arte da carta física; se a imagem falhar, app.js remove card--art e o texto aparece. */
function art(card) {
  return `<img class="card__art" src="${cardImage(card)}" alt="" draggable="false">`;
}

function simpleFace(card) {
  if (card.color === 'C') {
    const decimal = card.value.d === 1 ? '' : `<span class="card__sub">${toDecimalString(card.value)}</span>`;
    return `<span class="card__main">${toFractionString(card.value)}</span>${decimal}`;
  }
  if (card.color === 'D') {
    return `<span class="card__main">${SPECIAL_SYMBOLS[card.kind]}</span><span class="card__sub">${SPECIAL_NAMES[card.kind]}</span>`;
  }
  return `<span class="card__term">${TERM[card.color]}</span><span class="card__main">${formatSigned(card.value)}</span>`;
}

/** Nome da carta para leitores de tela. */
export function cardLabel(card) {
  if (card.color === 'C') return `Carta verde ${toFractionString(card.value)}`;
  if (card.color === 'D') return `Carta ${SPECIAL_NAMES[card.kind]}`;
  return `Carta ${TERM[card.color]} ${formatSigned(card.value)}`;
}

/**
 * Carta como botão (na mão) ou figura (na mesa).
 * options: { action, disabled, selected, extraClass, badge, label, style }
 */
export function cardHtml(card, options = {}) {
  const { action, disabled = false, selected = false, extraClass = '', badge = '', style = '' } = options;
  const label = escapeHtml(options.label ?? cardLabel(card));
  const classes = `card card--${COLOR_CLASS[card.color]} card--art ${selected ? 'card--selected' : ''} ${extraClass}`;
  const inner = `${art(card)}${simpleFace(card)}${badge}`;
  const common = `class="${classes}" data-flip="${card.id}" style="${style}"`;
  if (!action) return `<div ${common} role="img" aria-label="${label}">${inner}</div>`;
  return `
    <button ${common} data-action="${action}" data-card="${card.id}" ${disabled ? 'disabled' : ''}
      ${action === 'select-action' ? `aria-pressed="${selected}"` : ''} aria-label="${label}">${inner}</button>`;
}

/** Verso de uma carta (montes e mão dos bots). */
export function backHtml(color, style = '') {
  return `<span class="back back--${color}" style="${style}"><img src="${backImage(color)}" alt="" draggable="false"></span>`;
}
