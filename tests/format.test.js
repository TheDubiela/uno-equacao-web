import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatEquation, formatSigned, describeEvent } from '../src/ui/format.js';
import { frac } from '../src/engine/fraction.js';

test('formata a equação como no manual', () => {
  assert.equal(formatEquation(2, -8), '2x − 8 = 0');
  assert.equal(formatEquation(-3, 12), '−3x + 12 = 0');
  assert.equal(formatEquation(1, 5), 'x + 5 = 0');
  assert.equal(formatEquation(-1, -1), '−x − 1 = 0');
});

test('formata valores de cartas azuis e vermelhas com sinal', () => {
  assert.equal(formatSigned(4), '+4');
  assert.equal(formatSigned(-20), '−20');
});

const names = { p0: 'Você', p1: 'Bot 1' };

test('descreve eventos em português', () => {
  assert.equal(
    describeEvent({ type: 'resolved', playerId: 'p1', correct: true, card: { value: frac(5, 2) } }, names),
    'Bot 1 descartou 5/2 e acertou.',
  );
  assert.equal(
    describeEvent({ type: 'resolved', playerId: 'p0', correct: false, card: { value: frac(4) } }, names),
    'Você descartou 4, mas errou.',
  );
  assert.equal(describeEvent({ type: 'penalty', playerId: 'p0', amount: 1 }, names), 'Você comprou 1 carta verde de punição.');
  assert.equal(
    describeEvent({ type: 'swapped', playerId: 'p1', card: { color: 'B', value: 4 }, replaced: { value: -8 } }, names),
    'Bot 1 trocou o b de −8 para +4.',
  );
  assert.equal(describeEvent({ type: 'drew', playerId: 'p1', pile: 'green' }, names), 'Bot 1 comprou uma carta verde.');
  assert.equal(describeEvent({ type: 'drew', playerId: 'p1', pile: 'action' }, names), 'Bot 1 comprou uma carta de ação.');
  assert.equal(describeEvent({ type: 'win', playerId: 'p0' }, names), 'Você venceu a partida!');
});
