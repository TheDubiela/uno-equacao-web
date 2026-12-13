import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, currentPlayer } from '../src/engine/game.js';
import { scenario, green, red, purple } from './helpers.js';

function play(s, action) {
  const r = applyAction(s, action);
  assert.equal(r.ok, true, r.reason);
  return r.state;
}

/** p0 troca o b para +4: 2x + 4 = 0, x = −2. p2 tem o −2. */
function afterSwap() {
  const s = scenario();
  s.players[0].action = [red('R4', 4)];
  s.players[2].green.push(green('p2-m2', -2));
  s.players[1].green.push(green('p1-m2', -2));
  return play(s, { type: 'swap', playerId: 'p0', cardId: 'R4' });
}

test('trocar abre a janela de interrupção (regras §5)', () => {
  const s = afterSwap();
  assert.deepEqual(s.claimWindow, { changerId: 'p0', blocked: [] });
});

test('Inverte Sinal também abre a janela de interrupção (regras §5)', () => {
  const s = scenario();
  s.players[0].action = [purple('INV', 'invert')];
  const st = play(s, { type: 'special', playerId: 'p0', cardId: 'INV', target: 'b' });
  assert.equal(st.claimWindow.changerId, 'p0');
});

test('trocar por uma carta de mesmo valor não muda a equação nem abre a janela', () => {
  const s = scenario();
  s.players[0].action = [red('R-8', -8)];
  assert.equal(play(s, { type: 'swap', playerId: 'p0', cardId: 'R-8' }).claimWindow, null);
});

test('interrupção certa: descarta fora da vez e fecha a janela (regras §5; decisão 4)', () => {
  const s = afterSwap();
  const r = applyAction(s, { type: 'claim', playerId: 'p2', cardId: 'p2-m2' });
  assert.equal(r.ok, true);
  assert.ok(!r.state.players[2].green.some((c) => c.id === 'p2-m2'));
  assert.equal(r.state.claimWindow, null);
  assert.equal(currentPlayer(r.state).id, 'p1');
  assert.ok(r.events.some((e) => e.type === 'claimed' && e.correct));
});

test('vale só o primeiro acerto', () => {
  const s = play(afterSwap(), { type: 'claim', playerId: 'p2', cardId: 'p2-m2' });
  assert.equal(applyAction(s, { type: 'claim', playerId: 'p1', cardId: 'p1-m2' }).reason, 'no-claim-window');
});

test('quem mudou a equação não pode interromper a própria jogada (decisão 3)', () => {
  const s = structuredClone(afterSwap());
  s.players[0].green.push(green('p0-m2', -2));
  assert.equal(applyAction(s, { type: 'claim', playerId: 'p0', cardId: 'p0-m2' }).reason, 'cannot-claim-own-change');
});

test('interrupção errada: punição e não pode tentar de novo na mesma janela (regras §6; decisão 3)', () => {
  const s = afterSwap();
  const wrong = s.players[2].green[0].id;
  const r = applyAction(s, { type: 'claim', playerId: 'p2', cardId: wrong });
  assert.equal(r.ok, true);
  assert.equal(r.state.players[2].green.length, 4);
  assert.deepEqual(r.state.claimWindow.blocked, ['p2']);
  assert.equal(applyAction(r.state, { type: 'claim', playerId: 'p2', cardId: 'p2-m2' }).reason, 'already-tried');
  assert.equal(applyAction(r.state, { type: 'claim', playerId: 'p1', cardId: 'p1-m2' }).ok, true);
});

test('a próxima jogada da vez fecha a janela (regras §5)', () => {
  const s = play(afterSwap(), { type: 'draw', playerId: 'p1', pile: 'green' });
  assert.equal(s.claimWindow, null);
  assert.equal(applyAction(s, { type: 'claim', playerId: 'p2', cardId: 'p2-m2' }).reason, 'no-claim-window');
});

test('quem descarta a última verde numa interrupção vence (regras §3)', () => {
  const s = structuredClone(afterSwap());
  s.players[2].green = [green('p2-m2', -2)];
  const r = applyAction(s, { type: 'claim', playerId: 'p2', cardId: 'p2-m2' });
  assert.equal(r.state.winner, 'p2');
});
