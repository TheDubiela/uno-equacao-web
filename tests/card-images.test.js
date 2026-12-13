import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cardImage, backImage } from '../src/ui/card-images.js';
import { blueDeck, redDeck, greenDeck, purpleDeck } from '../src/engine/decks.js';
import { frac } from '../src/engine/fraction.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ALL = [...blueDeck(), ...redDeck(), ...greenDeck(), ...purpleDeck()];

test('nomes de arquivo por cor e valor', () => {
  assert.equal(cardImage({ color: 'A', value: -5 }), 'assets/cards/A/m5.webp');
  assert.equal(cardImage({ color: 'B', value: 20 }), 'assets/cards/B/p20.webp');
  assert.equal(cardImage({ color: 'C', value: frac(-16, 5) }), 'assets/cards/C/m16_5.webp');
  assert.equal(cardImage({ color: 'C', value: frac(4) }), 'assets/cards/C/p4.webp');
  assert.equal(cardImage({ color: 'D', kind: 'draw2' }), 'assets/cards/D/draw2.webp');
  assert.equal(backImage('C'), 'assets/cards/backs/C.webp');
});

test('cartas de mesmo valor usam a mesma imagem; valores diferentes, imagens diferentes', () => {
  const byPath = new Map();
  for (const card of ALL) {
    const key = card.color === 'D' ? card.kind : JSON.stringify(card.value);
    const path = cardImage(card);
    if (byPath.has(path)) assert.equal(byPath.get(path), `${card.color}${key}`);
    byPath.set(path, `${card.color}${key}`);
  }
});

test('toda carta dos 4 baralhos e todo verso têm um arquivo de imagem', () => {
  for (const card of ALL) assert.ok(existsSync(ROOT + cardImage(card)), `falta ${cardImage(card)}`);
  for (const color of ['A', 'B', 'C', 'D']) assert.ok(existsSync(ROOT + backImage(color)), `falta verso ${color}`);
});
