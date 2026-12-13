import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction } from '../src/engine/game.js';
import { scenario, green } from './helpers.js';

function play(s, action) {
  const r = applyAction(s, action);
  assert.equal(r.ok, true, r.reason);
  return r.state;
}

/** p0 tem 4 (a solução) e mais uma carta: ao resolver fica com 1. */
function nearLast() {
  const s = scenario();
  s.players[0].green = [green('p0-4', 4), green('p0-20', 20)];
  return s;
}

test('ficar com 1 verde sem anunciar abre a chance de denúncia (regras §6)', () => {
  const s = play(nearLast(), { type: 'resolve', playerId: 'p0', cardId: 'p0-4' });
  assert.equal(s.lastRisk, 'p0');
  assert.equal(s.players[0].calledLast, false);
});

test('anunciar junto com a jogada protege o jogador (decisão 5)', () => {
  const s = play(nearLast(), { type: 'resolve', playerId: 'p0', cardId: 'p0-4', callLast: true });
  assert.equal(s.lastRisk, null);
  assert.equal(s.players[0].calledLast, true);
});

test('anunciar logo depois da jogada também protege (decisão 5)', () => {
  let s = play(nearLast(), { type: 'resolve', playerId: 'p0', cardId: 'p0-4' });
  s = play(s, { type: 'announce-last', playerId: 'p0' });
  assert.equal(s.lastRisk, null);
  assert.equal(applyAction(s, { type: 'denounce', playerId: 'p1', targetId: 'p0' }).reason, 'nothing-to-denounce');
});

test('denunciado antes da próxima jogada: compra 2 verdes (regras §6)', () => {
  let s = play(nearLast(), { type: 'resolve', playerId: 'p0', cardId: 'p0-4' });
  const r = applyAction(s, { type: 'denounce', playerId: 'p2', targetId: 'p0' });
  assert.equal(r.ok, true);
  s = r.state;
  assert.equal(s.players[0].green.length, 3);
  assert.equal(s.lastRisk, null);
  assert.ok(r.events.some((e) => e.type === 'denounced' && e.targetId === 'p0'));
});

test('depois da próxima jogada não dá mais para denunciar (regras §6)', () => {
  let s = play(nearLast(), { type: 'resolve', playerId: 'p0', cardId: 'p0-4' });
  s = play(s, { type: 'draw', playerId: 'p1', pile: 'green' });
  assert.equal(s.lastRisk, null);
  assert.equal(applyAction(s, { type: 'denounce', playerId: 'p2', targetId: 'p0' }).reason, 'nothing-to-denounce');
});

test('ninguém denuncia a si mesmo', () => {
  const s = play(nearLast(), { type: 'resolve', playerId: 'p0', cardId: 'p0-4' });
  assert.equal(applyAction(s, { type: 'denounce', playerId: 'p0', targetId: 'p0' }).reason, 'nothing-to-denounce');
});

test('só anuncia quem tem exatamente 1 verde', () => {
  assert.equal(applyAction(nearLast(), { type: 'announce-last', playerId: 'p0' }).reason, 'not-on-last-card');
});

test('o anúncio vale até o jogador voltar a ter mais de 1 verde', () => {
  let s = play(nearLast(), { type: 'resolve', playerId: 'p0', cardId: 'p0-4', callLast: true });
  s = play(s, { type: 'draw', playerId: 'p1', pile: 'green' });
  s = play(s, { type: 'draw', playerId: 'p2', pile: 'green' });
  s = play(s, { type: 'draw', playerId: 'p0', pile: 'green' });
  assert.equal(s.players[0].calledLast, false);
});
