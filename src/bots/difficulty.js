// Parâmetros dos 3 níveis de bot (docs/regras.md §9). Valores iniciais, a
// ajustar depois dos testes com alunos. Os tempos são em milissegundos e
// usados pela interface; o motor não conhece relógio.
//

export const DIFFICULTIES = {
  facil: {
    id: 'facil',
    label: 'Fácil',
    thinkMs: [4000, 6000],
    reactionMs: [6000, 8000],
    errorChance: 0.2,
    forgetLastChance: 0.5,
    comboChance: 0.5,
    specialPolicy: 'eager',
  },
  medio: {
    id: 'medio',
    label: 'Médio',
    thinkMs: [2000, 4000],
    reactionMs: [3000, 5000],
    errorChance: 0.08,
    forgetLastChance: 0.2,
    comboChance: 1,
    specialPolicy: 'fallback',
  },
  dificil: {
    id: 'dificil',
    label: 'Difícil',
    thinkMs: [1000, 2000],
    reactionMs: [1500, 2500],
    errorChance: 0,
    forgetLastChance: 0.05,
    comboChance: 1,
    specialPolicy: 'strategic',
  },
};

/**
 * Como cada nível usa as cartas especiais (regras §9):
 * - eager: joga qualquer especial assim que tem uma;
 * - fallback: joga quando não tem jogada melhor;
 * - strategic: guarda Pula e Compra 2 para quando o próximo está perto de vencer.
 */
export const SPECIAL_POLICIES = {
  eager: { eager: true, attacks: false, fallbackKinds: ['invert', 'skip', 'reverse', 'draw2'] },
  fallback: { eager: false, attacks: false, fallbackKinds: ['invert', 'skip', 'reverse', 'draw2'] },
  strategic: { eager: false, attacks: true, fallbackKinds: ['invert', 'reverse'] },
};

/** Maior tempo de reação do nível: quanto a vez do próximo bot espera após uma mudança de equação. */
export function reactionWindowMs(difficulty) {
  return difficulty.reactionMs[1];
}

/** Sorteia um tempo dentro do intervalo [min, max]. */
export function pickDelay([min, max], random = Math.random) {
  return Math.round(min + random() * (max - min));
}
