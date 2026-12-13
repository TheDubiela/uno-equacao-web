import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction } from '../src/engine/game.js';
import { chooseAction } from '../src/bots/bot.js';
import { chooseClaim, chooseDenounce } from '../src/bots/reactions.js';
import { DIFFICULTIES } from '../src/bots/difficulty.js';
import { createRng } from '../src/engine/rng.js';
import { scenario, green, red, purple } from './helpers.js';

const hard = DIFFICULTIES.dificil;
const rng = () => createRng(1);

function play(s, action) {
  const r = applyAction(s, action);
  assert.equal(r.ok, true, r.reason);
  return r.state;
}

test('bot interrompe quando tem a solução da nova equação', () => {
  const s = scenario();
  s.players[0].action = [red('R4', 4)];
  s.players[2].green.push(green('p2-m2', -2));
  const st = play(s, { type: 'swap', playerId: 'p0', cardId: 'R4' });
  assert.deepEqual(chooseClaim(st, 'p2', hard, rng()), { type: 'claim', playerId: 'p2', cardId: 'p2-m2' });
  assert.equal(chooseClaim(st, 'p1', hard, rng()), null);
});

test('bot não interrompe sem janela aberta', () => {
  const s = scenario();
  s.players[2].green.push(green('p2-4', 4));
  assert.equal(chooseClaim(s, 'p2', hard, rng()), null);
});

test('bot denuncia quem esqueceu o "Última!", mas não a si mesmo', () => {
  const s = scenario();
  s.players[0].green = [green('p0-4', 4), green('p0-20', 20)];
  const st = play(s, { type: 'resolve', playerId: 'p0', cardId: 'p0-4' });
  assert.deepEqual(chooseDenounce(st, 'p1'), { type: 'denounce', playerId: 'p1', targetId: 'p0' });
  assert.equal(chooseDenounce(st, 'p0'), null);
});

test('bot difícil anuncia "Última!" ao ficar com 1 verde (quase sempre)', () => {
  const s = scenario();
  s.players[0].green = [green('p0-4', 4), green('p0-20', 20)];
  const generator = createRng(9);
  let called = 0;
  for (let i = 0; i < 200; i += 1) {
    if (chooseAction(s, 'p0', hard, generator).callLast) called += 1;
  }
  assert.ok(called > 180, `anunciou ${called} de 200`);
});

test('com Compra 2 pendente, o bot responde com Compra 2 se tiver', () => {
  const s = scenario();
  s.pendingDraw = 2;
  s.players[0].action = [red('R4', 4), purple('D2', 'draw2')];
  assert.deepEqual(chooseAction(s, 'p0', hard, rng()), { type: 'special', playerId: 'p0', cardId: 'D2' });
});

test('com Compra 2 pendente e sem resposta, o bot compra', () => {
  const s = scenario();
  s.pendingDraw = 2;
  s.players[0].green.push(green('p0-4', 4));
  assert.deepEqual(chooseAction(s, 'p0', hard, rng()), { type: 'draw', playerId: 'p0', pile: 'green' });
});

test('bot difícil guarda Pula enquanto o próximo tem muitas cartas e usa quando ele tem 2 ou menos', () => {
  const s = scenario();
  s.players[0].action = [purple('SK', 'skip')];
  s.players[1].green = [green('a', 1), green('b', 2), green('c', 5)];
  assert.notEqual(chooseAction(s, 'p0', hard, rng()).cardId, 'SK');
  s.players[1].green = [green('a', 1), green('b', 2)];
  assert.equal(chooseAction(s, 'p0', hard, rng()).cardId, 'SK');
});

test('bot fácil joga a especial assim que tem uma', () => {
  const s = scenario();
  s.players[0].action = [purple('SK', 'skip'), red('R4', 4)];
  s.players[0].green.push(green('p0-m2', -2)); // combo possível com R4
  assert.equal(chooseAction(s, 'p0', DIFFICULTIES.facil, createRng(3)).cardId, 'SK');
});

test('Inverte Sinal do bot sempre escolhe um termo', () => {
  const s = scenario();
  s.players[0].action = [purple('INV', 'invert')];
  const action = chooseAction(s, 'p0', DIFFICULTIES.medio, rng());
  assert.deepEqual(action, { type: 'special', playerId: 'p0', cardId: 'INV', target: 'b' });
});
