// A mesa: barra do topo, feltro com os bots sentados em volta, equação no centro,
// montes de compra, descarte e a faixa com a última jogada.

import { currentPlayer, canDrawAction, tableValues } from '../engine/game.js';
import { escapeHtml } from './format.js';
import { formatEquation, formatSigned } from '../learning/notation.js';
import { cardHtml, backHtml } from './cards-view.js';
import { backFan, seatSlots, discardTilt } from './layout.js';

const DISCARD_SHOWN = 3;
const LOG_LINES = 6;

export function renderTopbar({ state, humanId, difficultyLabel, myTurn, timeLimit }) {
  const player = currentPlayer(state);
  let turn = `Vez de <b>${escapeHtml(player.name)}</b>`;
  if (state.winner) turn = 'Fim de partida';
  else if (myTurn) turn = '<b>Sua vez</b>';
  const clock = myTurn && timeLimit ? '<span id="countdown" class="topbar__clock"></span>' : '';
  return `
    <header class="topbar">
      <span class="topbar__turn ${player.id === humanId ? 'topbar__turn--me' : ''}">${turn}${clock}</span>
      <span class="topbar__level">Bots: ${escapeHtml(difficultyLabel)}</span>
      <button class="topbar__menu" data-open="menu" aria-label="Abrir menu">☰ Menu</button>
    </header>`;
}

/** `overlay`: avisos e escolhas do aluno, que aparecem sobre a borda de baixo da mesa. */
export function renderFelt(ctx, overlay) {
  const { state, humanId } = ctx;
  const bots = state.players.filter((p) => p.id !== humanId);
  const slots = seatSlots(bots.length);
  const seats = bots.map((bot, i) => renderSeat(bot, slots[i], ctx)).join('');
  return `
    <section class="felt felt--${bots.length}" aria-label="Mesa">
      <div class="felt__ring felt__ring--${state.direction === 1 ? 'cw' : 'ccw'}"
        aria-label="Sentido do jogo: ${state.direction === 1 ? 'horário' : 'anti-horário'}"></div>
      ${seats}
      <div class="felt__center">
        ${renderEquation(ctx)}
        ${renderPiles(ctx)}
      </div>
      ${renderTicker(ctx)}
      ${overlay}
    </section>`;
}

function renderSeat(bot, slot, { state }) {
  const active = !state.winner && currentPlayer(state).id === bot.id;
  const backs = backFan(bot.green.length)
    .map((deg) => backHtml('C', `--deg:${deg}deg`))
    .join('');
  const bubble = bot.calledLast ? '<span class="seat__bubble">Última!</span>' : '';
  return `
    <div class="seat seat--${slot} ${active ? 'seat--active' : ''}" data-seat="${bot.id}"
      aria-label="${escapeHtml(bot.name)}: ${bot.green.length} verdes, ${bot.action.length} de ação">
      ${bubble}
      <span class="seat__avatar">${escapeHtml(bot.name.replace('Bot ', '').charAt(0))}</span>
      <span class="seat__name">${escapeHtml(bot.name)}</span>
      <span class="seat__hand">
        ${backs}
        <span class="seat__count seat__count--green" title="cartas verdes">${bot.green.length}</span>
        <span class="seat__count seat__count--action" title="cartas de ação">${bot.action.length}</span>
      </span>
    </div>`;
}

function renderEquation({ state }) {
  const { a, b } = tableValues(state);
  const term = (slot) => {
    const card = state.table[slot];
    const inverted = state.table.signs[slot] === -1;
    const value = card.value * state.table.signs[slot];
    return cardHtml(card, {
      extraClass: `card--table card--table-${slot}`,
      badge: inverted ? '<span class="card__badge" title="sinal invertido pelo Inverte Sinal">±</span>' : '',
      label: `Mesa, ${slot} = ${formatSigned(value)}${inverted ? ' (sinal invertido)' : ''}`,
    });
  };
  return `
    <div class="felt__equation">
      <div class="felt__terms">${term('a')}${term('b')}</div>
      <p class="plaque" aria-live="polite">${formatEquation(a, b)}</p>
    </div>`;
}

function renderPiles({ state, myTurn, mustAnswerDraw2 }) {
  const greenLabel = mustAnswerDraw2 ? `Comprar ${state.pendingDraw}` : 'Comprar';
  const canAction = myTurn && !mustAnswerDraw2 && canDrawAction(state);
  return `
    <div class="felt__piles">
      ${renderStack('green', ['C', 'C', 'C'], state.greenPile.length, greenLabel, myTurn)}
      ${renderDiscard(state)}
      ${renderStack('action', ['A', 'B', 'D'], state.actionPile.length, 'Comprar', canAction)}
    </div>`;
}

function renderStack(pile, colors, count, label, enabled) {
  const name = pile === 'green' ? 'verde' : 'de ação';
  const backs = count === 0 ? '<span class="stack__empty"></span>' : colors.map((c) => backHtml(c)).join('');
  return `
    <button class="stack stack--${pile} ${enabled ? 'stack--ready' : ''}" data-action="draw" data-pile="${pile}"
      data-source="${pile}" ${enabled ? '' : 'disabled'} aria-label="${label} carta ${name} (${count} no monte)">
      <span class="stack__cards">${backs}</span>
      <span class="stack__label">${label}</span>
      <span class="stack__count">${count}</span>
    </button>`;
}

function renderDiscard(state) {
  const cards = state.greenDiscard.slice(-DISCARD_SHOWN)
    .map((card) => cardHtml(card, { extraClass: 'card--discard', style: `--deg:${discardTilt(card.id)}deg` }))
    .join('');
  return `
    <div class="discard" aria-label="Descarte">
      <span class="discard__cards">${cards}</span>
      <span class="stack__label">Descarte</span>
    </div>`;
}

function renderTicker({ log, logOpen }) {
  const lines = log.slice(-LOG_LINES).reverse();
  const older = logOpen
    ? `<ol class="ticker__older">${lines.slice(1).reverse().map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ol>`
    : '';
  return `
    <div class="ticker ${logOpen ? 'ticker--open' : ''}">
      ${older}
      <button class="ticker__last" data-action="toggle-log" aria-expanded="${logOpen}"
        aria-label="Última jogada (toque para ver as anteriores)" aria-live="polite">${escapeHtml(lines[0] ?? '')}</button>
    </div>`;
}
