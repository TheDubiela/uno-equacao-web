// Marco 4: o evento de descarte informa a equação efetiva da mesa naquele momento,
// para a interface mostrar o passo a passo sem reconstruir o estado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction } from '../src/engine/game.js';
import { scenario, green, red, purple } from './helpers.js';

const discardEvent = (events) => events.find((e) => e.type === 'resolved' || e.type === 'claimed');

test('descarte errado na vez traz a equação da mesa', () => {
  const s = scenario();
  s.players[0].green.push(green('X', 3));
  const { events } = applyAction(s, { type: 'resolve', playerId: 'p0', cardId: 'X' });
  assert.deepEqual(discardEvent(events).equation, { a: 2, b: -8 });
});

test('com Inverte Sinal, a equação do evento é a efetiva', () => {
  const s = scenario();
  s.table.signs.b = -1;
  s.players[0].green.push(green('X', -4));
  const { events } = applyAction(s, { type: 'resolve', playerId: 'p0', cardId: 'X' });
  assert.deepEqual(discardEvent(events).equation, { a: 2, b: 8 });
});

test('no combo, a equação do evento é a nova, depois da troca', () => {
  const s = scenario();
  s.players[0].action.push(red('R', -10));
  s.players[0].green.push(green('X', 7));
  const { events } = applyAction(s, { type: 'swap', playerId: 'p0', cardId: 'R', comboCardId: 'X' });
  assert.deepEqual(discardEvent(events).equation, { a: 2, b: -10 });
});

test('no "Equação!", a equação do evento é a que acabou de mudar', () => {
  let s = scenario();
  s.players[0].action.push(purple('I', 'invert'));
  s.players[1].green.push(green('Y', 1));
  s = applyAction(s, { type: 'special', playerId: 'p0', cardId: 'I', target: 'a' }).state;
  const { events } = applyAction(s, { type: 'claim', playerId: 'p1', cardId: 'Y' });
  assert.deepEqual(discardEvent(events).equation, { a: -2, b: -8 });
});
