// Decisão de jogada dos bots. Função pura: recebe o estado, a dificuldade e um
// gerador aleatório ({ next(): número em [0,1) }) e devolve uma ação para
// applyAction. Quanto tempo o bot "pensa" é responsabilidade da interface.
//
// Ordem de preferência:
//   1. Resolver, se tiver a solução da mesa.
//   2. Trocar fazendo combo.
//   3. Comprar carta de ação, enquanto tiver poucas.
//   4. Trocar sem combo, para mudar a equação e não deixar a mesa parada.
//   5. Comprar verde.

import { findPlayer, solution, solutionFor, canDrawAction } from '../engine/game.js';
import { equals } from '../engine/fraction.js';

const ACTION_HAND_TARGET = 3;

export function chooseAction(state, botId, difficulty, rng) {
  const bot = findPlayer(state, botId);
  return tryResolve(state, bot, difficulty, rng)
    ?? tryCombo(state, bot, difficulty, rng)
    ?? tryDrawAction(state, bot)
    ?? trySwapToChangeEquation(state, bot, rng)
    ?? { type: 'draw', playerId: bot.id, pile: 'green' };
}

function tryResolve(state, bot, difficulty, rng) {
  const answer = findGreen(bot, solution(state));
  if (!answer) return null;
  return { type: 'resolve', playerId: bot.id, cardId: pickWithMistake(bot, answer, difficulty, rng).id };
}

function tryCombo(state, bot, difficulty, rng) {
  if (rng.next() >= difficulty.comboChance) return null;
  for (const card of bot.action) {
    const combo = findGreen(bot, solutionAfterSwap(state, card));
    if (combo) {
      return {
        type: 'swap',
        playerId: bot.id,
        cardId: card.id,
        comboCardId: pickWithMistake(bot, combo, difficulty, rng).id,
      };
    }
  }
  return null;
}

function tryDrawAction(state, bot) {
  if (bot.action.length >= ACTION_HAND_TARGET || !canDrawAction(state)) return null;
  return { type: 'draw', playerId: bot.id, pile: 'action' };
}

function trySwapToChangeEquation(state, bot, rng) {
  const changing = bot.action.filter((card) => card.value !== tableCardFor(state, card).value);
  if (changing.length === 0) return null;
  return { type: 'swap', playerId: bot.id, cardId: pickRandom(changing, rng).id };
}

function tableCardFor(state, card) {
  return card.color === 'A' ? state.table.a : state.table.b;
}

function solutionAfterSwap(state, card) {
  const a = card.color === 'A' ? card.value : state.table.a.value;
  const b = card.color === 'B' ? card.value : state.table.b.value;
  return solutionFor(a, b);
}

function findGreen(player, value) {
  return player.green.find((c) => equals(c.value, value));
}

/** Devolve a carta certa ou, com a chance de erro da dificuldade, uma errada. */
function pickWithMistake(player, right, difficulty, rng) {
  const wrong = player.green.filter((c) => !equals(c.value, right.value));
  if (wrong.length && rng.next() < difficulty.errorChance) return pickRandom(wrong, rng);
  return right;
}

function pickRandom(list, rng) {
  return list[Math.floor(rng.next() * list.length)];
}
