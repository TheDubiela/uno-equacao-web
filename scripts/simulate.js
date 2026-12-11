// Roda partidas só entre bots e mostra quantas jogadas elas duram.
// Uso: node scripts/simulate.js [partidas]

import { createGame, applyAction, currentPlayer } from '../src/engine/game.js';
import { chooseAction } from '../src/bots/bot.js';
import { DIFFICULTIES } from '../src/bots/difficulty.js';
import { createRng } from '../src/engine/rng.js';

const SECONDS_PER_TURN = 10; // estimativa para um aluno pensando e jogando
const PLAYER_COUNTS = [3, 4];

function playGame(playerCount, difficulty, seed) {
  const players = Array.from({ length: playerCount }, (_, i) => ({ id: `b${i}`, name: `Bot ${i}`, isBot: true }));
  const rng = createRng(seed);
  let state = createGame({ players, seed });
  while (!state.winner) {
    state = applyAction(state, chooseAction(state, currentPlayer(state).id, difficulty, rng)).state;
  }
  return state.turn;
}

function percentile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

const games = Number(process.argv[2] ?? 1000);
console.log(`${games} partidas por configuração\n`);
console.log('jogadores  dificuldade  média  mediana  90%   ~minutos (média)');
for (const count of PLAYER_COUNTS) {
  for (const difficulty of Object.values(DIFFICULTIES)) {
    const turns = Array.from({ length: games }, (_, seed) => playGame(count, difficulty, seed)).sort((x, y) => x - y);
    const mean = turns.reduce((sum, t) => sum + t, 0) / turns.length;
    const minutes = (mean * SECONDS_PER_TURN) / 60;
    console.log(
      `${String(count).padEnd(10)} ${difficulty.label.padEnd(12)} ${mean.toFixed(0).padStart(5)} `
      + `${String(percentile(turns, 0.5)).padStart(8)} ${String(percentile(turns, 0.9)).padStart(5)}   ${minutes.toFixed(0)}`,
    );
  }
}
