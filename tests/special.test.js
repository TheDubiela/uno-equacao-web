import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, solution, currentPlayer, tableValues } from '../src/engine/game.js';
import { frac, equals } from '../src/engine/fraction.js';
import { scenario, purple, red } from './helpers.js';

function play(s, action) {
  const r = applyAction(s, action);
  assert.equal(r.ok, true, r.reason);
  return r;
}

test('Inverte Sinal no b troca o sinal e a solução vira −x (regras §1, D)', () => {
  const s = scenario();
  s.players[0].action = [purple('INV', 'invert')];
  const r = play(s, { type: 'special', playerId: 'p0', cardId: 'INV', target: 'b' });
  assert.deepEqual(tableValues(r.state), { a: 2, b: 8 });
  assert.ok(equals(solution(r.state), frac(-4)));
  assert.equal(r.state.actionDiscard.at(-1).id, 'INV');
  assert.equal(currentPlayer(r.state).id, 'p1');
});

test('Inverte Sinal no a também dá −x', () => {
  const s = scenario();
  s.players[0].action = [purple('INV', 'invert')];
  const r = play(s, { type: 'special', playerId: 'p0', cardId: 'INV', target: 'a' });
  assert.deepEqual(tableValues(r.state), { a: -2, b: -8 });
  assert.ok(equals(solution(r.state), frac(-4)));
});

test('Inverte Sinal exige escolher a ou b', () => {
  const s = scenario();
  s.players[0].action = [purple('INV', 'invert')];
  assert.equal(applyAction(s, { type: 'special', playerId: 'p0', cardId: 'INV' }).reason, 'invalid-target');
});

test('trocar a carta da mesa desfaz o sinal invertido daquele termo', () => {
  const s = scenario();
  s.players[0].action = [purple('INV', 'invert')];
  let r = play(s, { type: 'special', playerId: 'p0', cardId: 'INV', target: 'b' });
  const st = structuredClone(r.state);
  st.players[1].action = [red('R4', 4)];
  r = play(st, { type: 'swap', playerId: 'p1', cardId: 'R4' });
  assert.deepEqual(tableValues(r.state), { a: 2, b: 4 });
});

test('Pula: o próximo jogador perde a vez (regras §1, D)', () => {
  const s = scenario();
  s.players[0].action = [purple('SK', 'skip')];
  const r = play(s, { type: 'special', playerId: 'p0', cardId: 'SK' });
  assert.equal(currentPlayer(r.state).id, 'p2');
});

test('Inverte o Sentido: a ordem dos turnos muda (regras §1, D)', () => {
  const s = scenario();
  s.players[0].action = [purple('RV', 'reverse')];
  const r = play(s, { type: 'special', playerId: 'p0', cardId: 'RV' });
  assert.equal(r.state.direction, -1);
  assert.equal(currentPlayer(r.state).id, 'p2');
});

test('Compra 2: o próximo compra 2 verdes e perde a vez (regras §1, D; decisão 1)', () => {
  const s = scenario();
  s.players[0].action = [purple('D2', 'draw2')];
  let r = play(s, { type: 'special', playerId: 'p0', cardId: 'D2' });
  assert.equal(r.state.pendingDraw, 2);
  assert.equal(currentPlayer(r.state).id, 'p1');
  r = play(r.state, { type: 'draw', playerId: 'p1', pile: 'green' });
  assert.equal(r.state.players[1].green.length, 4);
  assert.equal(r.state.pendingDraw, 0);
  assert.equal(currentPlayer(r.state).id, 'p2');
});

test('Compra 2 acumula quando o próximo responde com outro Compra 2', () => {
  const s = scenario();
  s.players[0].action = [purple('D2a', 'draw2')];
  s.players[1].action = [purple('D2b', 'draw2')];
  let r = play(s, { type: 'special', playerId: 'p0', cardId: 'D2a' });
  r = play(r.state, { type: 'special', playerId: 'p1', cardId: 'D2b' });
  assert.equal(r.state.pendingDraw, 4);
  r = play(r.state, { type: 'draw', playerId: 'p2', pile: 'green' });
  assert.equal(r.state.players[2].green.length, 6);
});

test('com Compra 2 pendente, só vale responder ou comprar verde (decisão 2)', () => {
  const s = scenario();
  s.players[0].action = [purple('D2', 'draw2')];
  const r = play(s, { type: 'special', playerId: 'p0', cardId: 'D2' });
  const st = structuredClone(r.state);
  st.players[1].action = [red('R4', 4), purple('SK', 'skip')];
  const card = st.players[1].green[0].id;
  assert.equal(applyAction(st, { type: 'resolve', playerId: 'p1', cardId: card }).reason, 'must-answer-draw2');
  assert.equal(applyAction(st, { type: 'swap', playerId: 'p1', cardId: 'R4' }).reason, 'must-answer-draw2');
  assert.equal(applyAction(st, { type: 'special', playerId: 'p1', cardId: 'SK' }).reason, 'must-answer-draw2');
  assert.equal(applyAction(st, { type: 'draw', playerId: 'p1', pile: 'action' }).reason, 'must-answer-draw2');
});

test('carta roxa não serve para Trocar', () => {
  const s = scenario();
  s.players[0].action = [purple('SK', 'skip')];
  assert.equal(applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'SK' }).reason, 'not-a-term-card');
});

test('carta azul ou vermelha não serve como especial', () => {
  const s = scenario();
  s.players[0].action = [red('R4', 4)];
  assert.equal(applyAction(s, { type: 'special', playerId: 'p0', cardId: 'R4' }).reason, 'not-a-special-card');
});
