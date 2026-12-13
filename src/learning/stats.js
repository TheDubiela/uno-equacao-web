// Estatísticas do aluno calculadas a partir dos eventos do motor. Funções puras.

const COMPARED_GAMES = 5;

const EMPTY = { solved: 0, wrong: 0, claimsWon: 0, greenDrawn: 0, penaltyCards: 0 };

const COUNTERS = {
  resolved: (stats, e) => countDiscard(stats, e),
  claimed: (stats, e) => {
    countDiscard(stats, e);
    if (e.correct) stats.claimsWon += 1;
  },
  drew: (stats, e) => {
    if (e.pile === 'green') stats.greenDrawn += e.amount;
  },
  penalty: (stats, e) => {
    stats.penaltyCards += e.amount;
  },
};

function countDiscard(stats, e) {
  if (e.correct) stats.solved += 1;
  else stats.wrong += 1;
}

const ratio = (solved, wrong) => (solved + wrong === 0 ? null : solved / (solved + wrong));

/** Resumo de uma partida para o jogador `playerId`. */
export function matchStats(events, playerId) {
  const stats = { ...EMPTY };
  for (const e of events) {
    if (e.type === 'denounced' && e.targetId === playerId) stats.penaltyCards += e.amount;
    if (e.playerId === playerId) COUNTERS[e.type]?.(stats, e);
  }
  return { ...stats, accuracy: ratio(stats.solved, stats.wrong) };
}

/** 1 = menos cartas verdes; quem tem a mesma quantidade fica na mesma colocação. */
export function placement(state, playerId) {
  const mine = state.players.find((p) => p.id === playerId).green.length;
  return 1 + state.players.filter((p) => p.green.length < mine).length;
}

function accuracyOf(records) {
  const solved = records.reduce((sum, r) => sum + r.solved, 0);
  const wrong = records.reduce((sum, r) => sum + r.wrong, 0);
  return ratio(solved, wrong);
}

/**
 * Evolução entre partidas (histórico da mais antiga para a mais recente).
 * Compara as primeiras com as últimas partidas concluídas: até 5 de cada lado,
 * sem repetir partidas quando há poucas.
 */
export function progressSummary(history) {
  const finished = history.filter((r) => r.finished);
  const comparedGames = Math.min(COMPARED_GAMES, Math.floor(finished.length / 2));
  return {
    started: history.length,
    finished: finished.length,
    wins: finished.filter((r) => r.won).length,
    comparedGames,
    firstAccuracy: comparedGames ? accuracyOf(finished.slice(0, comparedGames)) : null,
    recentAccuracy: comparedGames ? accuracyOf(finished.slice(-comparedGames)) : null,
  };
}
