// Reações dos bots fora da vez: interromper com "Equação!" e denunciar quem
// esqueceu o "Última!". Funções puras; o tempo de reação fica na interface.

import { findPlayer, solution, canClaim } from '../engine/game.js';
import { findGreen, pickWithMistake, withCallLast } from './hand.js';

export function chooseClaim(state, botId, difficulty, rng) {
  if (!canClaim(state, botId)) return null;
  const bot = findPlayer(state, botId);
  const answer = findGreen(bot, solution(state));
  if (!answer) return null;
  const action = { type: 'claim', playerId: botId, cardId: pickWithMistake(bot, answer, difficulty, rng).id };
  return withCallLast(action, bot, difficulty, rng);
}

export function chooseDenounce(state, botId) {
  const target = state.lastRisk;
  if (!target || target === botId || state.winner) return null;
  return { type: 'denounce', playerId: botId, targetId: target };
}
