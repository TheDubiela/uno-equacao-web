// HTML das telas de aprendizado: "Vamos conferir", estatísticas da partida e "Meu progresso".
// Só monta texto; quem abre e fecha os diálogos é app.js.

import { toFractionString } from '../engine/fraction.js';
import { solutionSteps, checkCard } from '../learning/steps.js';
import { escapeHtml, formatPercent, formatDuration } from './format.js';

const RECENT_GAMES = 10;

/** Conteúdo do "Vamos conferir" para um descarte errado (evento resolved/claimed). */
export function mistakeHtml(event) {
  const { a, b } = event.equation;
  const played = toFractionString(event.card.value);
  const check = checkCard(a, b, event.card.value);
  const steps = solutionSteps(a, b).map((step) => `
    <li><span class="steps__math">${step.math}</span><span class="steps__hint">${escapeHtml(step.hint)}</span></li>`);
  return `
    <p>Você jogou <strong>${played}</strong>, mas não era a solução.</p>
    <p class="mistake__check">Conferindo: <span class="steps__math">${check.math}</span>, e precisava dar 0.</p>
    <h3>Como resolver</h3>
    <ol class="steps">${steps.join('')}</ol>
    <p class="mistake__penalty">A carta voltou para a sua mão e você comprou 1 carta verde.</p>`;
}

/** Linhas de estatísticas da partida para o diálogo de resultado. */
export function matchStatsHtml({ stats, placement, durationMs }) {
  const rows = [
    ['Colocação', `${placement}º lugar`],
    ['Equações resolvidas', stats.solved],
    ['Acerto', `${formatPercent(stats.accuracy)} (${stats.solved} de ${stats.solved + stats.wrong})`],
    ['"Equação!" ganhos', stats.claimsWon],
    ['Cartas verdes compradas', `${stats.greenDrawn} + ${stats.penaltyCards} de punição`],
    ['Duração', formatDuration(durationMs)],
  ];
  return `<dl class="stats">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}

function resultLabel(record) {
  if (!record.finished) return 'Saiu';
  return record.won ? 'Venceu' : `${record.placement}º lugar`;
}

const dateLabel = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

/** Conteúdo do "Meu progresso". `summary` vem de progressSummary(history). */
export function progressHtml(history, summary) {
  if (history.length === 0) {
    return '<p>Você ainda não terminou nenhuma partida. Jogue uma e volte aqui!</p>';
  }
  const comparison = summary.comparedGames
    ? `<p class="progress__compare">Acerto nas ${summary.comparedGames} primeiras partidas: <strong>${formatPercent(summary.firstAccuracy)}</strong><br>
       Acerto nas ${summary.comparedGames} mais recentes: <strong>${formatPercent(summary.recentAccuracy)}</strong></p>`
    : '<p class="progress__compare">Termine mais uma partida para comparar sua evolução.</p>';
  const rows = history.slice(-RECENT_GAMES).reverse().map((r) => `
    <tr>
      <td>${dateLabel(r.date)}</td>
      <td>${escapeHtml(r.difficultyLabel)}</td>
      <td>${resultLabel(r)}</td>
      <td>${r.solved}/${r.solved + r.wrong}</td>
      <td>${formatDuration(r.durationMs)}</td>
    </tr>`);
  return `
    <p>Partidas terminadas: <strong>${summary.finished}</strong> de ${summary.started} · Vitórias: <strong>${summary.wins}</strong></p>
    ${comparison}
    <table class="progress__table">
      <thead><tr><th>Data</th><th>Bots</th><th>Resultado</th><th>Acertos</th><th>Tempo</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>
    <button class="button button--danger button--small" data-action="clear-progress">Apagar progresso</button>`;
}
