// Parâmetros dos 3 níveis de bot (docs/regras.md §9). Valores iniciais, a
// ajustar depois dos testes com alunos. Os tempos são em milissegundos e
// usados pela interface; o motor não conhece relógio.
//
// Campos do marco 2 (reactionMs, forgetLastChance) já ficam registrados aqui.

export const DIFFICULTIES = {
  facil: {
    id: 'facil',
    label: 'Fácil',
    thinkMs: [4000, 6000],
    reactionMs: [6000, 8000],
    errorChance: 0.2,
    forgetLastChance: 0.5,
    comboChance: 0.5,
  },
  medio: {
    id: 'medio',
    label: 'Médio',
    thinkMs: [2000, 4000],
    reactionMs: [3000, 5000],
    errorChance: 0.08,
    forgetLastChance: 0.2,
    comboChance: 1,
  },
  dificil: {
    id: 'dificil',
    label: 'Difícil',
    thinkMs: [1000, 2000],
    reactionMs: [1500, 2500],
    errorChance: 0,
    forgetLastChance: 0.05,
    comboChance: 1,
  },
};

/** Sorteia um tempo dentro do intervalo [min, max]. */
export function pickDelay([min, max], random = Math.random) {
  return Math.round(min + random() * (max - min));
}
