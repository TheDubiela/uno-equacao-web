// Desenha a partida a partir do estado. Só produz HTML: os cliques são tratados
// em app.js, pelos atributos data-action.

import {
  solution, currentPlayer, canClaim, tableValues, findPlayer,
} from '../engine/game.js';
import { toFractionString } from '../engine/fraction.js';
import { escapeHtml } from './format.js';
import { formatEquation } from '../learning/notation.js';
import { renderTopbar, renderFelt } from './table-view.js';
import { renderStrip, renderHand } from './hand-view.js';

/**
 * view: { state, humanId, difficultyLabel, selection: { kind: 'swap'|'invert', cardId } | null,
 *         log, logOpen, timeLimit: boolean, resultStats: html das estatísticas (só no fim) }
 */
export function renderGame(root, view) {
  const ctx = buildContext(view);
  root.innerHTML = [
    renderTopbar(ctx),
    renderFelt(ctx, renderStrip(ctx)),
    renderHand(ctx),
    ctx.state.winner ? renderResult(ctx) : '',
  ].join('');
}

/** Atualiza só o cronômetro, sem redesenhar a tela. */
export function renderCountdown(root, secondsLeft) {
  const el = root.querySelector('#countdown');
  if (el) el.textContent = ` · ⏱ ${secondsLeft}s`;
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

function renderResult({ state, humanId, resultStats }) {
  const won = state.winner === humanId;
  const winner = findPlayer(state, state.winner);
  const { a, b } = tableValues(state);
  return `
    <div class="result" role="dialog" aria-modal="true">
      <div class="result__box">
        <h2>${won ? 'Você venceu! 🎉' : `${escapeHtml(winner.name)} venceu`}</h2>
        <p>A última equação era ${formatEquation(a, b)}, com x = ${toFractionString(solution(state))}.</p>
        ${resultStats}
        <button class="button button--primary" data-action="new-game">Jogar de novo</button>
      </div>
    </div>`;
}
