import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchStats, placement, progressSummary } from '../src/learning/stats.js';
import { scenario } from './helpers.js';

const card = { id: 'X', color: 'C', value: { n: 1, d: 1 } };
const discard = (type, playerId, correct) => ({ type, playerId, card, correct });

test('conta acertos, erros, "Equação!" e compras só do jogador pedido', () => {
  const events = [
    discard('resolved', 'p0', true),
    discard('resolved', 'p0', false),
    { type: 'penalty', playerId: 'p0', amount: 1 },
    discard('claimed', 'p0', true),
    discard('claimed', 'p0', false),
    { type: 'penalty', playerId: 'p0', amount: 1 },
    { type: 'drew', playerId: 'p0', pile: 'green', amount: 2 },
    { type: 'drew', playerId: 'p0', pile: 'action', amount: 1 },
    { type: 'denounced', playerId: 'p1', targetId: 'p0', amount: 2 },
    discard('resolved', 'p1', true),
    { type: 'drew', playerId: 'p1', pile: 'green', amount: 1 },
  ];
  assert.deepEqual(matchStats(events, 'p0'), {
    solved: 2, wrong: 2, accuracy: 0.5, claimsWon: 1, greenDrawn: 2, penaltyCards: 4,
  });
});

test('sem descartes, o acerto fica indefinido', () => {
  assert.equal(matchStats([], 'p0').accuracy, null);
});

test('colocação pelo número de cartas verdes que sobraram', () => {
  const s = scenario();
  s.players[0].green = [];
  s.players[1].green = [1, 2, 3];
  s.players[2].green = [1];
  assert.equal(placement(s, 'p0'), 1);
  assert.equal(placement(s, 'p2'), 2);
  assert.equal(placement(s, 'p1'), 3);
});

test('empate na quantidade de verdes divide a colocação', () => {
  const s = scenario();
  s.players[0].green = [];
  s.players[1].green = [1];
  s.players[2].green = [1];
  assert.equal(placement(s, 'p1'), 2);
  assert.equal(placement(s, 'p2'), 2);
});

const record = (solved, wrong, extra = {}) => ({
  finished: true, won: false, solved, wrong, durationMs: 60_000, ...extra,
});

test('progresso: totais e comparação das primeiras com as últimas partidas', () => {
  const history = [
    record(1, 3), record(2, 2), record(2, 2), record(3, 1), record(3, 1),
    record(4, 0, { won: true }), record(4, 0), record(5, 0, { won: true }), record(5, 0), record(4, 0),
    { finished: false, won: false, solved: 0, wrong: 5, durationMs: 1000 },
  ];
  const summary = progressSummary(history);
  assert.equal(summary.started, 11);
  assert.equal(summary.finished, 10);
  assert.equal(summary.wins, 2);
  assert.equal(summary.comparedGames, 5);
  assert.equal(summary.firstAccuracy, 11 / 20);
  assert.equal(summary.recentAccuracy, 1);
});

test('progresso com poucas partidas compara metade com metade', () => {
  const summary = progressSummary([record(1, 1), record(3, 1), record(2, 0)]);
  assert.equal(summary.comparedGames, 1);
  assert.equal(summary.firstAccuracy, 0.5);
  assert.equal(summary.recentAccuracy, 1);
});

test('progresso sem partidas concluídas não compara', () => {
  const summary = progressSummary([]);
  assert.equal(summary.comparedGames, 0);
  assert.equal(summary.firstAccuracy, null);
});
