// Composição exata dos baralhos do jogo físico (docs/regras.md §1).
import { frac } from './fraction.js';

const BLUE_VALUES = [-5, -4, -2, -1, 1, 2, 4, 5];

const RED_VALUES = [
  1, 1, 2, 2, 4, 4, 5, 5, 8, 10, 16, 20,
  -1, -2, -4, -5, -8, -8, -10, -10, -16, -16, -20, -20,
];

const GREEN_POSITIVE = [
  [1, 5], [1, 4], [2, 5], [1, 2], [4, 5], [1, 1], [1, 1], [5, 4], [8, 5], [2, 1],
  [2, 1], [5, 2], [16, 5], [4, 1], [4, 1], [5, 1], [8, 1], [10, 1], [16, 1], [20, 1],
];

const pad = (i) => String(i + 1).padStart(2, '0');

/** Baralho A: coeficiente a. */
export function blueDeck() {
  return BLUE_VALUES.flatMap((v) => [v, v]).map((value, i) => ({ id: `A-${pad(i)}`, color: 'A', value }));
}

/** Baralho B: termo independente b. */
export function redDeck() {
  return RED_VALUES.map((value, i) => ({ id: `B-${pad(i)}`, color: 'B', value }));
}

/** Baralho D: cartas especiais. */
export const SPECIAL_KINDS = ['invert', 'skip', 'reverse', 'draw2'];

const PURPLE_COUNTS = { invert: 4, skip: 2, reverse: 2, draw2: 2 };

export function purpleDeck() {
  return SPECIAL_KINDS
    .flatMap((kind) => Array.from({ length: PURPLE_COUNTS[kind] }, () => kind))
    .map((kind, i) => ({ id: `D-${pad(i)}`, color: 'D', kind }));
}

/** Baralho C: soluções x (frações). */
export function greenDeck() {
  const values = [
    ...GREEN_POSITIVE.map(([n, d]) => frac(n, d)),
    ...GREEN_POSITIVE.map(([n, d]) => frac(-n, d)),
  ];
  return values.map((value, i) => ({ id: `C-${pad(i)}`, color: 'C', value }));
}
