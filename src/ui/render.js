// Desenha a partida a partir do estado. Só produz HTML: os cliques são tratados
// em app.js, pelos atributos data-action.

import {
  solution, currentPlayer, canDrawAction, canClaim, tableValues, findPlayer,
} from '../engine/game.js';
import { toFractionString, toDecimalString } from '../engine/fraction.js';
import { formatEquation, formatSigned, SPECIAL_NAMES } from './format.js';
import { cardImage, backImage } from './card-images.js';

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);

const LOG_LINES = 6;
const SPECIAL_SYMBOLS = { invert: '±', skip: '⊘', reverse: '⇄', draw2: '+2' };

/**
 * view: { state, humanId, difficultyLabel, selection: { kind: 'swap'|'invert', cardId } | null,
 *         log, timeLimit: boolean }
 */
export function renderGame(root, view) {
  const ctx = buildContext(view);
  root.innerHTML = [
    renderStatus(ctx),
    renderOpponents(ctx),
    renderTable(ctx),
    renderNotices(ctx),
    renderHand(ctx),
    renderControls(ctx),
    renderLog(view.log),
    ctx.state.winner ? renderResult(ctx) : '',
  ].join('');
}

/** Atualiza só o cronômetro, sem redesenhar a tela. */
export function renderCountdown(root, secondsLeft) {
  const el = root.querySelector('#countdown');
  if (el) el.textContent = `⏱ ${secondsLeft}s`;
}

function buildContext(view) {
  const { state, humanId, selection } = view;
  const human = findPlayer(state, humanId);
  const myTurn = !state.winner && currentPlayer(state).id === humanId;
  return {
    ...view,
    human,
    myTurn,
    mustAnswerDraw2: myTurn && state.pendingDraw > 0,
    canClaimNow: !myTurn && canClaim(state, humanId),
    selectedCard: selection ? human.action.find((c) => c.id === selection.cardId) ?? null : null,
  };
}

// ---------------------------------------------------------------- cabeçalho e mesa

function renderStatus({ state, humanId, difficultyLabel, myTurn, timeLimit }) {
  const player = currentPlayer(state);
  const text = state.winner ? 'Fim de partida' : myTurn ? 'Sua vez' : `Vez de ${player.name}`;
  const clock = myTurn && timeLimit ? '<span id="countdown" class="status__clock"></span>' : '';
  const direction = state.direction === 1 ? '↻' : '↺';
  return `
    <header class="status">
      <span class="status__turn ${player.id === humanId ? 'status__turn--me' : ''}">${escapeHtml(text)}${clock}</span>
      <span class="status__difficulty">${direction} Bots: ${escapeHtml(difficultyLabel)}</span>
      <button class="button button--small" data-open="menu" aria-label="Abrir menu">☰ Menu</button>
    </header>`;
}

function renderOpponents({ state, humanId }) {
  const items = state.players
    .filter((p) => p.id !== humanId)
    .map((p) => `
      <li class="opponent ${currentPlayer(state).id === p.id && !state.winner ? 'opponent--active' : ''}">
        <span class="opponent__name">${escapeHtml(p.name)}</span>
        ${renderPile('C', p.green.length, 'cartas verdes')}
        ${renderPile('A', p.action.length, 'cartas de ação')}
        ${p.calledLast ? '<span class="opponent__badge">Última!</span>' : ''}
      </li>`)
    .join('');
  return `<ul class="opponents" aria-label="Adversários">${items}</ul>`;
}

function renderTable({ state, selectedCard, selection }) {
  const { a, b } = tableValues(state);
  const preview = selection?.kind === 'swap' && selectedCard
    ? `<p class="table__preview">Nova equação: <strong>${formatEquation(...termsAfterSwap(state, selectedCard))}</strong></p>`
    : '';
  return `
    <section class="table" aria-label="Mesa">
      <div class="table__cards">
        ${renderPile('C', state.greenPile.length, 'Monte verde')}
        ${renderTermCard(state.table.a, state.table.signs.a === -1)}
        ${renderTermCard(state.table.b, state.table.signs.b === -1)}
        ${renderPile('A', state.actionPile.length, 'Monte de ação')}
      </div>
      <p class="table__equation" aria-live="polite">${formatEquation(a, b)}</p>
      ${preview}
    </section>`;
}

// ---------------------------------------------------------------- avisos

function renderNotices(ctx) {
  const notices = [
    noticeDraw2(ctx), noticeInvert(ctx), noticeClaim(ctx), noticeLastCard(ctx), noticeDenounce(ctx),
  ].filter(Boolean);
  return notices.length ? `<section class="notices" aria-live="assertive">${notices.join('')}</section>` : '';
}

function noticeDraw2({ mustAnswerDraw2, state }) {
  if (!mustAnswerDraw2) return '';
  return notice('warning', `Compra 2! Responda com outro Compra 2 ou compre ${state.pendingDraw} cartas verdes.`);
}

function noticeInvert({ selection }) {
  if (selection?.kind !== 'invert') return '';
  return notice('choice', 'Inverter o sinal de qual termo?', `
    <button class="button button--blue" data-action="invert" data-target="a">Inverter a</button>
    <button class="button button--red" data-action="invert" data-target="b">Inverter b</button>
    <button class="button" data-action="cancel-selection">Cancelar</button>`);
}

function noticeClaim({ canClaimNow }) {
  if (!canClaimNow) return '';
  return notice('claim', 'A equação mudou! Se você tem a solução, toque nela para dizer "Equação!".');
}

function noticeLastCard({ human, state }) {
  if (state.winner || human.green.length !== 1 || human.calledLast) return '';
  return notice('last', 'Você está com 1 carta verde!', `
    <button class="button button--accent" data-action="announce-last">Última!</button>`);
}

function noticeDenounce({ state, humanId }) {
  if (state.winner || !state.lastRisk || state.lastRisk === humanId) return '';
  const target = findPlayer(state, state.lastRisk);
  return notice('denounce', `${escapeHtml(target.name)} ficou com 1 carta e não disse "Última!".`, `
    <button class="button button--accent" data-action="denounce" data-target="${target.id}">Denunciar</button>`);
}

function notice(kind, text, actions = '') {
  const buttons = actions ? `<div class="notice__actions">${actions}</div>` : '';
  return `<div class="notice notice--${kind}"><p>${text}</p>${buttons}</div>`;
}

// ---------------------------------------------------------------- mão e controles

function renderHand({ human, myTurn, mustAnswerDraw2, canClaimNow, selection }) {
  const greensEnabled = (myTurn && !mustAnswerDraw2) || canClaimNow;
  const greens = human.green.map((card) => renderGreenCard(card, !greensEnabled)).join('');
  const actions = human.action
    .map((card) => renderHandActionCard(card, {
      disabled: !myTurn || (mustAnswerDraw2 && card.kind !== 'draw2'),
      selected: card.id === selection?.cardId,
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

function renderControls({ state, myTurn, mustAnswerDraw2, selection }) {
  if (selection?.kind === 'swap') {
    return `
      <section class="controls controls--swap">
        <p>Toque numa carta verde para trocar e descartar junto (combo), ou:</p>
        <button class="button button--primary" data-action="swap-confirm">Trocar sem descartar</button>
        <button class="button" data-action="cancel-selection">Cancelar</button>
      </section>`;
  }
  const greenLabel = mustAnswerDraw2 ? `Comprar ${state.pendingDraw} verdes` : 'Comprar verde';
  const disabled = (blocked) => (!myTurn || blocked ? 'disabled' : '');
  return `
    <section class="controls">
      <button class="button button--green" data-action="draw" data-pile="green" ${disabled(false)}>${greenLabel}</button>
      <button class="button" data-action="draw" data-pile="action" ${disabled(mustAnswerDraw2 || !canDrawAction(state))}>Comprar ação</button>
    </section>`;
}

function renderLog(log) {
  const lines = log.slice(-LOG_LINES).reverse().map((line) => `<li>${escapeHtml(line)}</li>`).join('');
  return `<ol class="log" aria-label="Últimas jogadas" aria-live="polite">${lines}</ol>`;
}

function renderResult({ state, humanId }) {
  const won = state.winner === humanId;
  const winner = findPlayer(state, state.winner);
  const { a, b } = tableValues(state);
  return `
    <div class="result" role="dialog" aria-modal="true">
      <div class="result__box">
        <h2>${won ? 'Você venceu! 🎉' : `${escapeHtml(winner.name)} venceu`}</h2>
        <p>A última equação era ${formatEquation(a, b)}, com x = ${toFractionString(solution(state))}.</p>
        <button class="button button--primary" data-action="new-game">Jogar de novo</button>
      </div>
    </div>`;
}

// ---------------------------------------------------------------- cartas

/** Arte da carta física; se a imagem falhar, app.js remove card--art e o texto aparece. */
function art(card) {
  return `<img class="card__art" src="${cardImage(card)}" alt="" draggable="false">`;
}

function renderGreenCard(card, disabled) {
  const isInteger = card.value.d === 1;
  return `
    <button class="card card--green card--art" data-action="play-green" data-card="${card.id}" ${disabled ? 'disabled' : ''}
      aria-label="Carta verde ${toFractionString(card.value)}">
      ${art(card)}
      <span class="card__main">${toFractionString(card.value)}</span>
      ${isInteger ? '' : `<span class="card__sub">${toDecimalString(card.value)}</span>`}
    </button>`;
}

function renderTermCard(card, inverted) {
  const { color, term } = termStyle(card);
  const badge = inverted
    ? '<span class="card__badge" title="sinal invertido pelo Inverte Sinal">±</span>'
    : '';
  const label = `Mesa, ${term} = ${formatSigned(card.value * (inverted ? -1 : 1))}${inverted ? ' (sinal invertido)' : ''}`;
  return `
    <div class="card card--${color} card--table card--art" role="img" aria-label="${label}">
      ${art(card)}${termContent(card, term)}${badge}
    </div>`;
}

function renderPile(color, count, label) {
  return `
    <span class="pile pile--${color}" title="${label}: ${count}" aria-label="${label}: ${count}">
      <img class="pile__back" src="${backImage(color)}" alt="">
      <span class="pile__count">${count}</span>
    </span>`;
}

function renderHandActionCard(card, { disabled, selected }) {
  const isSpecial = card.color === 'D';
  const color = isSpecial ? 'purple' : termStyle(card).color;
  const label = isSpecial ? SPECIAL_NAMES[card.kind] : `${termStyle(card).term} ${formatSigned(card.value)}`;
  const content = isSpecial
    ? `<span class="card__main">${SPECIAL_SYMBOLS[card.kind]}</span><span class="card__sub">${SPECIAL_NAMES[card.kind]}</span>`
    : termContent(card, termStyle(card).term);
  return `
    <button class="card card--${color} card--art ${selected ? 'card--selected' : ''}" data-action="select-action"
      data-card="${card.id}" ${disabled ? 'disabled' : ''} aria-pressed="${selected}"
      aria-label="Carta ${escapeHtml(label)}">${art(card)}${content}</button>`;
}

function termStyle(card) {
  return card.color === 'A' ? { color: 'blue', term: 'a' } : { color: 'red', term: 'b' };
}

function termContent(card, term) {
  return `<span class="card__term">${term}</span><span class="card__main">${formatSigned(card.value)}</span>`;
}

function termsAfterSwap(state, card) {
  const values = tableValues(state);
  return [card.color === 'A' ? card.value : values.a, card.color === 'B' ? card.value : values.b];
}
