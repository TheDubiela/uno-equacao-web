// Ajudantes de mão usados pelas decisões dos bots.

import { equals } from '../engine/fraction.js';

export function findGreen(player, value) {
  return player.green.find((c) => equals(c.value, value));
}

export function pickRandom(list, rng) {
  return list[Math.floor(rng.next() * list.length)];
}

/** Devolve a carta certa ou, com a chance de erro da dificuldade, uma errada. */
export function pickWithMistake(player, right, difficulty, rng) {
  const wrong = player.green.filter((c) => !equals(c.value, right.value));
  if (wrong.length && rng.next() < difficulty.errorChance) return pickRandom(wrong, rng);
  return right;
}

/**
 * Marca "Última!" numa jogada que deixa o bot com 1 verde, a menos que ele
 * esqueça (chance da dificuldade).
 */
export function withCallLast(action, player, difficulty, rng) {
  const leavesOne = player.green.length === 2;
  if (leavesOne && rng.next() >= difficulty.forgetLastChance) return { ...action, callLast: true };
  return action;
}
