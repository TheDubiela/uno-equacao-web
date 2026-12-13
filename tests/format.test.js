import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  describeEvent, formatPercent, formatDuration,
} from '../src/ui/format.js';
import { formatEquation, formatSigned } from '../src/learning/notation.js';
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

test('descreve os eventos do marco 2', () => {
  const n = { p0: 'Você', p1: 'Bot 1', p2: 'Bot 2' };
  assert.equal(
    describeEvent({ type: 'claimed', playerId: 'p2', correct: true, card: { value: frac(-2) } }, n),
    'Bot 2 disse "Equação!" e descartou −2.',
  );
  assert.equal(
    describeEvent({ type: 'claimed', playerId: 'p0', correct: false, card: { value: frac(5, 2) } }, n),
    'Você disse "Equação!" com 5/2, mas errou.',
  );
  assert.equal(describeEvent({ type: 'special', playerId: 'p1', kind: 'invert', target: 'b' }, n), 'Bot 1 inverteu o sinal do b.');
  assert.equal(describeEvent({ type: 'special', playerId: 'p1', kind: 'skip' }, n), 'Bot 1 jogou Pula.');
  assert.equal(describeEvent({ type: 'special', playerId: 'p1', kind: 'reverse' }, n), 'Bot 1 jogou Inverte o Sentido.');
  assert.equal(describeEvent({ type: 'special', playerId: 'p1', kind: 'draw2' }, n), 'Bot 1 jogou Compra 2.');
  assert.equal(describeEvent({ type: 'inverted', playerId: 'p1', target: 'b' }, n), '');
  assert.equal(describeEvent({ type: 'announced-last', playerId: 'p1' }, n), 'Bot 1: "Última!"');
  assert.equal(
    describeEvent({ type: 'denounced', playerId: 'p2', targetId: 'p0', amount: 2 }, n),
    'Bot 2 percebeu que Você esqueceu o "Última!": +2 cartas verdes.',
  );
  assert.equal(describeEvent({ type: 'drew', playerId: 'p1', pile: 'green', amount: 4 }, n), 'Bot 1 comprou 4 cartas verdes.');
  assert.equal(describeEvent({ type: 'drew', playerId: 'p1', pile: 'green', amount: 1 }, n), 'Bot 1 comprou uma carta verde.');
});

test('porcentagem e duração', () => {
  assert.equal(formatPercent(0.754), '75%');
  assert.equal(formatPercent(null), '—');
  assert.equal(formatDuration(20_000), '< 1 min');
  assert.equal(formatDuration(17.6 * 60_000), '18 min');
});
