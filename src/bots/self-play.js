// Partida completa só entre bots, com reações fora da vez. Usada nos testes e
// na simulação de duração (scripts/simulate.js).

import { createGame, applyAction, currentPlayer } from '../engine/game.js';
import { createRng, shuffle } from '../engine/rng.js';
import { chooseAction } from './bot.js';
import { chooseClaim, chooseDenounce } from './reactions.js';

export const MAX_STEPS = 5000;

/**
 * Joga até alguém vencer. onState(state) é chamado após cada ação aplicada.
 * Devolve { state, turns, steps }.
 */
export function playBotGame({ playerCount, difficulty, seed, onState = () => {} }) {
  const players = Array.from({ length: playerCount }, (_, i) => ({ id: `b${i}`, name: `Bot ${i}`, isBot: true }));
  const rng = createRng(seed);
  const game = { state: createGame({ players, seed }), steps: 0 };

  const apply = (action) => {
    const result = applyAction(game.state, action);
    if (!result.ok) throw new Error(`jogada inválida (${result.reason}): ${JSON.stringify(action)}`);
    game.state = result.state;
    game.steps += 1;
    onState(game.state);
  };

  while (!game.state.winner) {
    if (game.steps > MAX_STEPS) throw new Error(`partida ${seed} não terminou`);
    apply(chooseAction(game.state, currentPlayer(game.state).id, difficulty, rng));
    reactOutOfTurn(game, rng, difficulty, apply);
  }
  return { state: game.state, turns: game.state.turn, steps: game.steps };
}

/** Cada bot, em ordem aleatória, tenta interromper e depois denunciar. */
function reactOutOfTurn(game, rng, difficulty, apply) {
  const order = shuffle(game.state.players.map((p) => p.id), rng);
  for (const botId of order) {
    if (game.state.winner) return;
    const claim = chooseClaim(game.state, botId, difficulty, rng);
    if (claim) apply(claim);
  }
  for (const botId of order) {
    if (game.state.winner) return;
    const denounce = chooseDenounce(game.state, botId);
    if (denounce) apply(denounce);
  }
}
