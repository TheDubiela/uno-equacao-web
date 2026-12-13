import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, applyAction, solution, currentPlayer, countCards, tableValues,
} from '../src/engine/game.js';
import { frac, equals } from '../src/engine/fraction.js';

const PLAYERS = [
  { id: 'p0', name: 'Você', isBot: false },
  { id: 'p1', name: 'Bot 1', isBot: true },
  { id: 'p2', name: 'Bot 2', isBot: true },
];
const TOTAL = 16 + 24 + 40 + 10;

function newGame(seed = 42) {
  return createGame({ players: PLAYERS, seed });
}

/** Monta uma situação conhecida: mesa a=2, b=-8 (x=4), vez do p0. */
function scenario() {
  const s = structuredClone(newGame());
  s.current = 0;
  const g = (n, d = 1) => ({ id: `T-${n}-${d}-${Math.random()}`, color: 'C', value: frac(n, d) });
  s.table.a = { id: 'TA', color: 'A', value: 2 };
  s.table.b = { id: 'TB', color: 'B', value: -8 };
  s.players[0].green = [g(4), g(-2), g(5, 2)];
  s.players[0].action = [{ id: 'HB4', color: 'B', value: 4 }, { id: 'HA1', color: 'A', value: -1 }];
  // as cartas criadas só valem para testes de regra, não para o invariante de contagem
  return s;
}

test('preparação: equação na mesa, 5 verdes e 3 de ação por jogador (regras §2)', () => {
  const s = newGame();
  assert.equal(s.table.a.color, 'A');
  assert.equal(s.table.b.color, 'B');
  for (const p of s.players) {
    assert.equal(p.green.length, 5);
    assert.equal(p.action.length, 3);
    assert.ok(p.green.every((c) => c.color === 'C'));
    assert.ok(p.action.every((c) => ['A', 'B', 'D'].includes(c.color)));
  }
  assert.equal(s.greenPile.length, 40 - 15);
  assert.equal(s.actionPile.length, 16 + 24 + 10 - 2 - 9);
  assert.equal(countCards(s), TOTAL);
  assert.equal(s.winner, null);
});

test('mesma semente gera a mesma partida', () => {
  assert.deepEqual(newGame(7), newGame(7));
  assert.notDeepEqual(newGame(7), newGame(8));
});

test('solution calcula x = -b/a da mesa', () => {
  assert.ok(equals(solution(scenario()), frac(4)));
});

test('Resolver com a carta certa descarta e passa a vez (regras §4.1)', () => {
  const s = scenario();
  const card = s.players[0].green.find((c) => equals(c.value, frac(4)));
  const r = applyAction(s, { type: 'resolve', playerId: 'p0', cardId: card.id });
  assert.equal(r.ok, true);
  assert.equal(r.state.players[0].green.length, 2);
  assert.equal(r.state.greenDiscard.at(-1).id, card.id);
  assert.equal(currentPlayer(r.state).id, 'p1');
  assert.ok(r.events.some((e) => e.type === 'resolved' && e.correct));
});

test('Resolver com a carta errada: carta volta e compra 1 verde (regras §6)', () => {
  const s = scenario();
  const card = s.players[0].green.find((c) => equals(c.value, frac(-2)));
  const r = applyAction(s, { type: 'resolve', playerId: 'p0', cardId: card.id });
  assert.equal(r.ok, true);
  assert.equal(r.state.players[0].green.length, 4);
  assert.ok(r.state.players[0].green.some((c) => c.id === card.id));
  assert.ok(r.events.some((e) => e.type === 'resolved' && !e.correct));
  assert.ok(r.events.some((e) => e.type === 'penalty'));
  assert.equal(currentPlayer(r.state).id, 'p1');
});

test('Trocar substitui a carta da mesma cor e passa a vez (regras §4.2)', () => {
  const s = scenario();
  const r = applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'HB4' });
  assert.equal(r.ok, true);
  assert.equal(r.state.table.b.value, 4);
  assert.equal(r.state.actionDiscard.at(-1).id, 'TB');
  assert.ok(equals(solution(r.state), frac(-2)));
  assert.equal(r.state.players[0].green.length, 3);
  assert.equal(currentPlayer(r.state).id, 'p1');
});

test('Trocar com combo certo descarta a solução da nova equação (regras §4.2)', () => {
  const s = scenario();
  const combo = s.players[0].green.find((c) => equals(c.value, frac(-2)));
  const r = applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'HB4', comboCardId: combo.id });
  assert.equal(r.ok, true);
  assert.equal(r.state.players[0].green.length, 2);
  assert.ok(!r.state.players[0].green.some((c) => c.id === combo.id));
});

test('Trocar com combo errado aplica a punição', () => {
  const s = scenario();
  const combo = s.players[0].green.find((c) => equals(c.value, frac(4)));
  const r = applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'HB4', comboCardId: combo.id });
  assert.equal(r.ok, true);
  assert.equal(r.state.players[0].green.length, 4);
  assert.ok(r.events.some((e) => e.type === 'penalty'));
});

test('Trocar com carta azul muda o coeficiente a', () => {
  const s = scenario();
  const r = applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'HA1' });
  assert.equal(r.state.table.a.value, -1);
  assert.ok(equals(solution(r.state), frac(-8)));
});

test('Comprar verde ou de ação e passar a vez (regras §4.4)', () => {
  const s = newGame();
  const me = currentPlayer(s);
  const r1 = applyAction(s, { type: 'draw', playerId: me.id, pile: 'green' });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.players[s.current].green.length, 6);
  assert.notEqual(currentPlayer(r1.state).id, me.id);
  const r2 = applyAction(s, { type: 'draw', playerId: me.id, pile: 'action' });
  assert.equal(r2.state.players[s.current].action.length, 4);
});

test('jogada fora da vez é recusada sem mudar o estado', () => {
  const s = scenario();
  const r = applyAction(s, { type: 'draw', playerId: 'p1', pile: 'green' });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-your-turn');
  assert.equal(r.state, s);
});

test('carta que não está na mão é recusada', () => {
  const s = scenario();
  assert.equal(applyAction(s, { type: 'resolve', playerId: 'p0', cardId: 'nope' }).reason, 'card-not-in-hand');
  assert.equal(applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'nope' }).reason, 'card-not-in-hand');
});

test('trocar exige carta azul ou vermelha', () => {
  const s = scenario();
  const green = s.players[0].green[0];
  assert.equal(applyAction(s, { type: 'swap', playerId: 'p0', cardId: green.id }).reason, 'card-not-in-hand');
});

test('applyAction não altera o estado recebido', () => {
  const s = scenario();
  const before = structuredClone(s);
  applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'HB4' });
  assert.deepEqual(s, before);
});

test('quem descarta a última verde vence e o jogo para (regras §3)', () => {
  const s = scenario();
  s.players[0].green = s.players[0].green.filter((c) => equals(c.value, frac(4)));
  const r = applyAction(s, { type: 'resolve', playerId: 'p0', cardId: s.players[0].green[0].id });
  assert.equal(r.state.winner, 'p0');
  assert.ok(r.events.some((e) => e.type === 'win'));
  const after = applyAction(r.state, { type: 'draw', playerId: currentPlayer(r.state).id, pile: 'green' });
  assert.equal(after.reason, 'game-over');
});

test('Monte Verde vazio é reembaralhado a partir do descarte (regras §7)', () => {
  const s = structuredClone(newGame());
  s.greenDiscard = s.greenPile;
  s.greenPile = [];
  const me = currentPlayer(s);
  const r = applyAction(s, { type: 'draw', playerId: me.id, pile: 'green' });
  assert.equal(r.ok, true);
  assert.equal(r.state.greenDiscard.length, 0);
  assert.equal(r.state.greenPile.length, 24);
  assert.equal(countCards(r.state), TOTAL);
});

test('Monte de Ação vazio é reembaralhado a partir do descarte (regras §7)', () => {
  const s = structuredClone(newGame());
  s.actionDiscard = s.actionPile;
  s.actionPile = [];
  const me = currentPlayer(s);
  const r = applyAction(s, { type: 'draw', playerId: me.id, pile: 'action' });
  assert.equal(r.ok, true);
  assert.equal(r.state.actionPile.length, 38);
  assert.equal(countCards(r.state), TOTAL);
});

test('sem nenhuma carta de ação disponível, comprar de ação é recusado', () => {
  const s = structuredClone(newGame());
  s.actionPile = [];
  s.actionDiscard = [];
  const me = currentPlayer(s);
  assert.equal(applyAction(s, { type: 'draw', playerId: me.id, pile: 'action' }).reason, 'pile-empty');
});

test('nenhuma carta é criada ou perdida ao longo de muitas jogadas', () => {
  let s = newGame(3);
  for (let i = 0; i < 300 && !s.winner; i += 1) {
    const me = currentPlayer(s);
    const action = i % 3 === 0 && me.action.length
      ? { type: 'swap', playerId: me.id, cardId: me.action[0].id }
      : i % 3 === 1
        ? { type: 'resolve', playerId: me.id, cardId: me.green[0].id }
        : { type: 'draw', playerId: me.id, pile: i % 2 ? 'green' : 'action' };
    const r = applyAction(s, action);
    if (r.ok) s = r.state;
    else s = applyAction(s, { type: 'draw', playerId: me.id, pile: 'green' }).state;
    assert.equal(countCards(s), TOTAL);
  }
});
