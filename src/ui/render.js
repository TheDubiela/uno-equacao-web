// Desenha a partida a partir do estado. Só produz HTML: os cliques são tratados
// em app.js, pelos atributos data-action.

import { solution, currentPlayer, canDrawAction } from '../engine/game.js';
import { toFractionString, toDecimalString } from '../engine/fraction.js';
import { formatEquation, formatSigned } from './format.js';

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);

const LOG_LINES = 6;

/**
 * view: { state, humanId, difficultyLabel, selectedSwapId, log }
 */
export function renderGame(root, view) {
  const { state, humanId } = view;
  const human = state.players.find((p) => p.id === humanId);
  const myTurn = !state.winner && currentPlayer(state).id === humanId;
  const swapCard = human.action.find((c) => c.id === view.selectedSwapId) ?? null;

  root.innerHTML = [
    renderStatus(state, humanId, view.difficultyLabel),
    renderOpponents(state, humanId),
    renderTable(state, swapCard),
    renderHand(human, myTurn, swapCard),
    renderControls(state, myTurn, swapCard),
    renderLog(view.log),
    state.winner ? renderResult(state, humanId) : '',
  ].join('');
}

function renderStatus(state, humanId, difficultyLabel) {
  const player = currentPlayer(state);
  const text = state.winner ? 'Fim de partida' : player.id === humanId ? 'Sua vez' : `Vez de ${player.name}`;
  return `
    <header class="status">
      <span class="status__turn ${player.id === humanId ? 'status__turn--me' : ''}">${escapeHtml(text)}</span>
      <span class="status__difficulty">Bots: ${escapeHtml(difficultyLabel)}</span>
    </header>`;
}

function renderOpponents(state, humanId) {
  const items = state.players
    .filter((p) => p.id !== humanId)
    .map((p) => `
      <li class="opponent ${currentPlayer(state).id === p.id && !state.winner ? 'opponent--active' : ''}">
        <span class="opponent__name">${escapeHtml(p.name)}</span>
        <span class="opponent__count opponent__count--green" title="cartas verdes">${p.green.length}</span>
        <span class="opponent__count opponent__count--action" title="cartas de ação">${p.action.length}</span>
      </li>`)
    .join('');
  return `<ul class="opponents" aria-label="Adversários">${items}</ul>`;
}

function renderTable(state, swapCard) {
  const preview = swapCard
    ? `<p class="table__preview">Nova equação: <strong>${formatEquation(...termsAfterSwap(state, swapCard))}</strong></p>`
    : '';
  return `
    <section class="table" aria-label="Mesa">
      <div class="table__cards">
        ${renderActionCard(state.table.a)}
        ${renderActionCard(state.table.b)}
      </div>
      <p class="table__equation" aria-live="polite">${formatEquation(state.table.a.value, state.table.b.value)}</p>
      ${preview}
      <p class="table__piles">Monte verde: ${state.greenPile.length} · Monte de ação: ${state.actionPile.length}</p>
    </section>`;
}

function renderHand(human, myTurn, swapCard) {
  const greens = human.green
    .map((card) => renderGreenCard(card, { action: 'play-green', disabled: !myTurn }))
    .join('');
  const actions = human.action
    .map((card) => renderActionCard(card, {
      action: 'select-swap', disabled: !myTurn, selected: card.id === swapCard?.id,
    }))
    .join('');
  return `
    <section class="hand" aria-label="Sua mão">
      <h2 class="hand__title">Suas cartas verdes (${human.green.length})</h2>
      <div class="hand__cards">${greens}</div>
      <h2 class="hand__title">Suas cartas de ação</h2>
      <div class="hand__cards">${actions || '<p class="hand__empty">Nenhuma</p>'}</div>
    </section>`;
}

function renderControls(state, myTurn, swapCard) {
  if (swapCard) {
    return `
      <section class="controls controls--swap">
        <p>Toque numa carta verde para trocar e descartar junto (combo), ou:</p>
        <button class="button button--primary" data-action="swap-confirm">Trocar sem descartar</button>
        <button class="button" data-action="swap-cancel">Cancelar</button>
      </section>`;
  }
  const disabled = (extra = false) => (!myTurn || extra ? 'disabled' : '');
  return `
    <section class="controls">
      <button class="button button--green" data-action="draw" data-pile="green" ${disabled()}>Comprar verde</button>
      <button class="button" data-action="draw" data-pile="action" ${disabled(!canDrawAction(state))}>Comprar ação</button>
    </section>`;
}

function renderLog(log) {
  const lines = log.slice(-LOG_LINES).reverse().map((line) => `<li>${escapeHtml(line)}</li>`).join('');
  return `<ol class="log" aria-label="Últimas jogadas" aria-live="polite">${lines}</ol>`;
}

function renderResult(state, humanId) {
  const won = state.winner === humanId;
  const winner = state.players.find((p) => p.id === state.winner);
  return `
    <div class="result" role="dialog" aria-modal="true">
      <div class="result__box">
        <h2>${won ? 'Você venceu! 🎉' : `${escapeHtml(winner.name)} venceu`}</h2>
        <p>A última equação era ${formatEquation(state.table.a.value, state.table.b.value)}, com x = ${toFractionString(solution(state))}.</p>
        <button class="button button--primary" data-action="new-game">Jogar de novo</button>
      </div>
    </div>`;
}

function renderGreenCard(card, { action, disabled }) {
  const isInteger = card.value.d === 1;
  return `
    <button class="card card--green" data-action="${action}" data-card="${card.id}" ${disabled ? 'disabled' : ''}
      aria-label="Carta verde ${toFractionString(card.value)}">
      <span class="card__main">${toFractionString(card.value)}</span>
      ${isInteger ? '' : `<span class="card__sub">${toDecimalString(card.value)}</span>`}
    </button>`;
}

function renderActionCard(card, options = null) {
  const color = card.color === 'A' ? 'blue' : 'red';
  const term = card.color === 'A' ? 'a' : 'b';
  const content = `<span class="card__term">${term}</span><span class="card__main">${formatSigned(card.value)}</span>`;
  if (!options) return `<div class="card card--${color} card--table">${content}</div>`;
  return `
    <button class="card card--${color} ${options.selected ? 'card--selected' : ''}" data-action="${options.action}"
      data-card="${card.id}" ${options.disabled ? 'disabled' : ''} aria-pressed="${options.selected}"
      aria-label="Carta ${term} ${formatSigned(card.value)}">${content}</button>`;
}

function termsAfterSwap(state, card) {
  return [
    card.color === 'A' ? card.value : state.table.a.value,
    card.color === 'B' ? card.value : state.table.b.value,
  ];
}

