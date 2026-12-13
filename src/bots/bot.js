// Decisão de jogada dos bots na sua vez. Função pura: recebe o estado, a
// dificuldade e um gerador aleatório ({ next(): número em [0,1) }) e devolve
// uma ação para applyAction. Quanto tempo o bot "pensa" é responsabilidade da
// interface. Reações fora da vez ficam em reactions.js.
//
// Ordem de preferência:
//   0. Com Compra 2 pendente: responder com outro Compra 2 ou comprar.
//   1. Resolver, se tiver a solução da mesa.
//   2. (Fácil) Jogar uma especial assim que tiver.
//   3. Trocar fazendo combo.
//   4. (Difícil) Pula ou Compra 2 quando o próximo está perto de vencer.
//   5. Especial como alternativa, conforme a dificuldade.
//   6. Comprar carta de ação, enquanto tiver poucas.
//   7. Trocar sem combo, para mudar a equação e não deixar a mesa parada.
//   8. Comprar verde.

import { findPlayer, nextPlayer, solution, solutionFor, tableValues, canDrawAction } from '../engine/game.js';
import { findGreen, pickRandom, pickWithMistake, withCallLast } from './hand.js';
import { SPECIAL_POLICIES } from './difficulty.js';

const ACTION_HAND_TARGET = 3;
const THREAT_GREEN_COUNT = 2;
const ATTACK_KINDS = ['skip', 'draw2'];

export function chooseAction(state, botId, difficulty, rng) {
  const bot = findPlayer(state, botId);
  if (state.pendingDraw > 0) return answerDraw2(bot);
  const policy = SPECIAL_POLICIES[difficulty.specialPolicy];
  return tryResolve(state, bot, difficulty, rng)
    ?? (policy.eager ? trySpecial(bot, policy.fallbackKinds, rng) : null)
    ?? tryCombo(state, bot, difficulty, rng)
    ?? (policy.attacks ? tryAttack(state, bot) : null)
    ?? trySpecial(bot, policy.fallbackKinds, rng)
    ?? tryDrawAction(state, bot)
    ?? trySwapToChangeEquation(state, bot, rng)
    ?? { type: 'draw', playerId: bot.id, pile: 'green' };
}

function answerDraw2(bot) {
  const draw2 = specialsOf(bot, ['draw2'])[0];
  if (draw2) return specialAction(bot, draw2);
  return { type: 'draw', playerId: bot.id, pile: 'green' };
}

function tryResolve(state, bot, difficulty, rng) {
  const answer = findGreen(bot, solution(state));
  if (!answer) return null;
  const action = { type: 'resolve', playerId: bot.id, cardId: pickWithMistake(bot, answer, difficulty, rng).id };
  return withCallLast(action, bot, difficulty, rng);
}

function tryCombo(state, bot, difficulty, rng) {
  if (rng.next() >= difficulty.comboChance) return null;
  for (const card of termCards(bot)) {
    const combo = findGreen(bot, solutionAfterSwap(state, card));
    if (combo) {
      const action = {
        type: 'swap', playerId: bot.id, cardId: card.id, comboCardId: pickWithMistake(bot, combo, difficulty, rng).id,
      };
      return withCallLast(action, bot, difficulty, rng);
    }
  }
  return null;
}

function tryAttack(state, bot) {
  if (nextPlayer(state).green.length > THREAT_GREEN_COUNT) return null;
  const card = specialsOf(bot, ATTACK_KINDS)[0];
  return card ? specialAction(bot, card) : null;
}

function trySpecial(bot, kinds, rng) {
  const options = specialsOf(bot, kinds);
  return options.length ? specialAction(bot, pickRandom(options, rng)) : null;
}

function tryDrawAction(state, bot) {
  if (bot.action.length >= ACTION_HAND_TARGET || !canDrawAction(state)) return null;
  return { type: 'draw', playerId: bot.id, pile: 'action' };
}

function trySwapToChangeEquation(state, bot, rng) {
  const values = tableValues(state);
  const changing = termCards(bot).filter((card) => card.value !== values[termOf(card)]);
  if (changing.length === 0) return null;
  return { type: 'swap', playerId: bot.id, cardId: pickRandom(changing, rng).id };
}

function specialAction(bot, card) {
  const action = { type: 'special', playerId: bot.id, cardId: card.id };
  // tanto faz inverter a ou b: a nova solução é −x nos dois casos
  return card.kind === 'invert' ? { ...action, target: 'b' } : action;
}

function solutionAfterSwap(state, card) {
  const values = { ...tableValues(state), [termOf(card)]: card.value };
  return solutionFor(values.a, values.b);
}

const termOf = (card) => (card.color === 'A' ? 'a' : 'b');
const termCards = (bot) => bot.action.filter((c) => c.color === 'A' || c.color === 'B');
const specialsOf = (bot, kinds) => bot.action.filter((c) => c.color === 'D' && kinds.includes(c.kind));
