// Roda partidas só entre bots e mostra quantas jogadas elas duram.
// Uso: node scripts/simulate.js [partidas]

import { playBotGame } from '../src/bots/self-play.js';
import { DIFFICULTIES } from '../src/bots/difficulty.js';

const SECONDS_PER_TURN = 10; // estimativa para um aluno pensando e jogando
const PLAYER_COUNTS = [3, 4];

function percentile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

function summarize(turns) {
  const sorted = [...turns].sort((x, y) => x - y);
  const mean = sorted.reduce((sum, t) => sum + t, 0) / sorted.length;
  return { mean, median: percentile(sorted, 0.5), p90: percentile(sorted, 0.9) };
}

const games = Number(process.argv[2] ?? 1000);
console.log(`${games} partidas por configuração (jogadas da vez; interrupções e denúncias não contam)\n`);
console.log('jogadores  dificuldade  média  mediana  90%   ~minutos (média)');
for (const playerCount of PLAYER_COUNTS) {
  for (const difficulty of Object.values(DIFFICULTIES)) {
    const turns = Array.from({ length: games }, (_, seed) => playBotGame({ playerCount, difficulty, seed }).turns);
    const { mean, median, p90 } = summarize(turns);
    const minutes = (mean * SECONDS_PER_TURN) / 60;
    console.log(
      `${String(playerCount).padEnd(10)} ${difficulty.label.padEnd(12)} ${mean.toFixed(0).padStart(5)} `
      + `${String(median).padStart(8)} ${String(p90).padStart(5)}   ${minutes.toFixed(0)}`,
    );
  }
}
