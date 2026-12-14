// A mão do aluno em leque e a faixa de avisos e escolhas logo acima dela.

import { findPlayer, tableValues } from '../engine/game.js';
import { escapeHtml } from './format.js';
import { formatEquation } from '../learning/notation.js';
import { cardHtml } from './cards-view.js';
import { handFan } from './layout.js';

// ---------------------------------------------------------------- faixa de avisos

export function renderStrip(ctx) {
  const items = [swapChoice(ctx), invertChoice(ctx), draw2Warning(ctx), claimHint(ctx), denounce(ctx)].filter(Boolean);
  return items.length ? `<div class="strip" aria-live="assertive">${items.join('')}</div>` : '';
}

function swapChoice({ state, selection, selectedCard }) {
  if (selection?.kind !== 'swap' || !selectedCard) return '';
  const { a, b } = tableValues(state);
  const next = selectedCard.color === 'A' ? [selectedCard.value, b] : [a, selectedCard.value];
  return notice('choice', `Nova equação: <strong>${formatEquation(...next)}</strong>. Toque numa verde para descartar junto, ou:`, `
    <button class="button button--primary" data-action="swap-confirm">Trocar</button>
    <button class="button" data-action="cancel-selection">Cancelar</button>`);
}

function invertChoice({ selection }) {
  if (selection?.kind !== 'invert') return '';
  return notice('choice', 'Inverter o sinal de qual termo?', `
    <button class="button button--blue" data-action="invert" data-target="a">Inverter a</button>
    <button class="button button--red" data-action="invert" data-target="b">Inverter b</button>
    <button class="button" data-action="cancel-selection">Cancelar</button>`);
}

function draw2Warning({ mustAnswerDraw2, state }) {
  if (!mustAnswerDraw2) return '';
  return notice('warning', `Compra 2! Responda com outro Compra 2 ou toque no monte verde para comprar ${state.pendingDraw}.`);
}

function claimHint({ canClaimNow }) {
  if (!canClaimNow) return '';
  return notice('claim', 'A equação mudou! Tem a solução? Toque nela: "Equação!"');
}

function denounce({ state, humanId }) {
  if (state.winner || !state.lastRisk || state.lastRisk === humanId) return '';
  const target = findPlayer(state, state.lastRisk);
  return notice('denounce', `${escapeHtml(target.name)} ficou com 1 carta e não disse "Última!".`, `
    <button class="button button--accent" data-action="denounce" data-target="${target.id}">Denunciar</button>`);
}

function notice(kind, text, actions = '') {
  const buttons = actions ? `<div class="notice__actions">${actions}</div>` : '';
  return `<div class="notice notice--${kind}"><p>${text}</p>${buttons}</div>`;
}

// ---------------------------------------------------------------- mão

export function renderHand({ human, state, myTurn, mustAnswerDraw2, canClaimNow, selection }) {
  const greensEnabled = (myTurn && !mustAnswerDraw2) || canClaimNow;
  const cards = [
    ...human.green.map((card) => ({ card, action: 'play-green', disabled: !greensEnabled })),
    ...human.action.map((card) => ({
      card,
      action: 'select-action',
      disabled: !myTurn || (mustAnswerDraw2 && card.kind !== 'draw2'),
    })),
  ];
  const fan = handFan(cards.length);
  const html = cards.map(({ card, action, disabled }, i) => cardHtml(card, {
    action,
    disabled,
    selected: card.id === selection?.cardId,
    extraClass: 'card--hand',
    style: `--t:${fan.positions[i]}`,
  })).join('');
  const lastButton = !state.winner && human.green.length === 1 && !human.calledLast
    ? '<button class="hand__last" data-action="announce-last">Última!</button>'
    : '';
  return `
    <section class="hand" aria-label="Sua mão" data-seat="${human.id}">
      <p class="hand__title">Suas cartas · ${human.green.length} verdes · ${human.action.length} de ação</p>
      ${lastButton}
      <div class="hand__fan ${fan.scroll ? 'hand__fan--scroll' : ''}" style="--n:${cards.length}">${html}</div>
    </section>`;
}
