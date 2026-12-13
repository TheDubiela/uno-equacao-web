import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blueDeck, redDeck, greenDeck, purpleDeck } from '../src/engine/decks.js';
import { fromDivision, equals } from '../src/engine/fraction.js';

test('baralho A (azul) tem 16 cartas: ±1, ±2, ±4, ±5, duas de cada (regras §1)', () => {
  const deck = blueDeck();
  assert.equal(deck.length, 16);
  assert.deepEqual(
    [...new Set(deck.map((c) => c.value))].sort((x, y) => x - y),
    [-5, -4, -2, -1, 1, 2, 4, 5],
  );
  for (const v of [-5, -4, -2, -1, 1, 2, 4, 5]) {
    assert.equal(deck.filter((c) => c.value === v).length, 2);
  }
  assert.ok(deck.every((c) => c.color === 'A'));
});

test('baralho B (vermelho) tem as 24 cartas do manual (regras §1)', () => {
  const values = redDeck().map((c) => c.value).sort((x, y) => x - y);
  assert.deepEqual(values, [
    -20, -20, -16, -16, -10, -10, -8, -8, -5, -4, -2, -1,
    1, 1, 2, 2, 4, 4, 5, 5, 8, 10, 16, 20,
  ]);
});

test('baralho C (verde) tem 40 cartas simétricas (regras §1)', () => {
  const deck = greenDeck();
  assert.equal(deck.length, 40);
  const pos = deck.filter((c) => c.value.n > 0);
  const negs = deck.filter((c) => c.value.n < 0);
  assert.equal(pos.length, 20);
  assert.equal(negs.length, 20);
  for (const p of pos) {
    assert.ok(negs.some((m) => m.value.n === -p.value.n && m.value.d === p.value.d));
  }
});

test('toda combinação de azul e vermelho tem solução no verde (regras §1)', () => {
  const green = greenDeck();
  for (const a of blueDeck()) {
    for (const b of redDeck()) {
      const x = fromDivision(-b.value, a.value);
      assert.ok(green.some((g) => equals(g.value, x)), `sem solução para a=${a.value}, b=${b.value}`);
    }
  }
});

test('cada carta tem id único', () => {
  const all = [...blueDeck(), ...redDeck(), ...greenDeck()];
  assert.equal(new Set(all.map((c) => c.id)).size, all.length);
});

test('baralho D (roxo) tem 4 Inverte Sinal, 2 Pula, 2 Inverte o Sentido e 2 Compra 2 (regras §1)', () => {
  const deck = purpleDeck();
  assert.equal(deck.length, 10);
  assert.ok(deck.every((c) => c.color === 'D'));
  const count = (kind) => deck.filter((c) => c.kind === kind).length;
  assert.equal(count('invert'), 4);
  assert.equal(count('skip'), 2);
  assert.equal(count('reverse'), 2);
  assert.equal(count('draw2'), 2);
  assert.equal(new Set(deck.map((c) => c.id)).size, 10);
});
