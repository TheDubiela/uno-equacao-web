import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solutionSteps, checkCard } from '../src/learning/steps.js';
import { frac } from '../src/engine/fraction.js';

const lines = (a, b) => solutionSteps(a, b).map((step) => step.math);

test('solução inteira: isola o x e divide', () => {
  assert.deepEqual(lines(2, -8), ['2x − 8 = 0', '2x = 8', 'x = 8 ÷ 2', 'x = 4']);
});

test('fração: simplifica e mostra o decimal, como na carta', () => {
  assert.deepEqual(lines(4, 10), ['4x + 10 = 0', '4x = −10', 'x = −10 ÷ 4', 'x = −5/2 = −2,50']);
});

test('divisor negativo vai entre parênteses', () => {
  assert.deepEqual(lines(-2, 5), ['−2x + 5 = 0', '−2x = −5', 'x = −5 ÷ (−2)', 'x = 5/2 = 2,50']);
});

test('a = 1: o x já fica sozinho, sem divisão', () => {
  assert.deepEqual(lines(1, 20), ['x + 20 = 0', 'x = −20']);
});

test('a = −1: troca o sinal dos dois lados', () => {
  assert.deepEqual(lines(-1, -1), ['−x − 1 = 0', '−x = 1', 'x = −1']);
});

test('b = 0: a solução é zero', () => {
  assert.deepEqual(lines(2, 0), ['2x + 0 = 0', '2x = 0', 'x = 0 ÷ 2', 'x = 0']);
});

test('todo passo tem uma explicação', () => {
  for (const step of solutionSteps(4, 10)) assert.ok(step.hint.length > 0);
});

test('conferência de uma carta errada', () => {
  assert.deepEqual(checkCard(2, -8, frac(3)), { math: '2 · 3 − 8 = −2', correct: false });
});

test('conferência com fração e valor negativo entre parênteses', () => {
  assert.deepEqual(checkCard(4, 10, frac(-5, 2)), { math: '4 · (−5/2) + 10 = 0', correct: true });
  assert.deepEqual(checkCard(-2, 5, frac(1, 2)), { math: '−2 · (1/2) + 5 = 4', correct: false });
});
