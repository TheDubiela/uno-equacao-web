import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  frac, fromDivision, neg, equals, toFractionString, toDecimalString,
} from '../src/engine/fraction.js';

test('simplifica e normaliza o sinal no numerador', () => {
  assert.deepEqual(frac(4, 8), { n: 1, d: 2 });
  assert.deepEqual(frac(3, -6), { n: -1, d: 2 });
  assert.deepEqual(frac(-4, -2), { n: 2, d: 1 });
  assert.deepEqual(frac(0, -5), { n: 0, d: 1 });
});

test('denominador zero é erro de programação', () => {
  assert.throws(() => frac(1, 0));
});

test('fromDivision calcula x = -b/a', () => {
  // 2x - 8 = 0 -> x = 4
  assert.ok(equals(fromDivision(8, 2), frac(4)));
  // -5x + 16 = 0 -> x = 16/5
  assert.ok(equals(fromDivision(-16, -5), frac(16, 5)));
});

test('neg troca o sinal', () => {
  assert.deepEqual(neg(frac(5, 2)), { n: -5, d: 2 });
  assert.deepEqual(neg(frac(0)), { n: 0, d: 1 });
});

test('equals compara valores, não forma', () => {
  assert.ok(equals(frac(2, 4), frac(1, 2)));
  assert.ok(!equals(frac(1, 2), frac(-1, 2)));
});

test('formata fração com sinal de menos tipográfico (regras §8)', () => {
  assert.equal(toFractionString(frac(5, 2)), '5/2');
  assert.equal(toFractionString(frac(-16, 5)), '−16/5');
  assert.equal(toFractionString(frac(4)), '4');
  assert.equal(toFractionString(frac(-20)), '−20');
});

test('formata decimal com vírgula e duas casas (regras §8)', () => {
  assert.equal(toDecimalString(frac(5, 2)), '2,50');
  assert.equal(toDecimalString(frac(-1, 5)), '−0,20');
  assert.equal(toDecimalString(frac(-16, 5)), '−3,20');
  assert.equal(toDecimalString(frac(1, 4)), '0,25');
  assert.equal(toDecimalString(frac(4)), '4,00');
});
