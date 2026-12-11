// Textos e formatação exibidos ao aluno. Funções puras, sem DOM, testáveis no Node.

import { toFractionString } from '../engine/fraction.js';

const MINUS = '−';

export function formatSigned(value) {
  return value < 0 ? `${MINUS}${Math.abs(value)}` : `+${value}`;
}

function formatCoefficient(a) {
  if (a === 1) return 'x';
  if (a === -1) return `${MINUS}x`;
  return `${a < 0 ? MINUS : ''}${Math.abs(a)}x`;
}

export function formatEquation(a, b) {
  const sign = b < 0 ? MINUS : '+';
  return `${formatCoefficient(a)} ${sign} ${Math.abs(b)} = 0`;
}

const TERM_NAME = { A: 'a', B: 'b' };
const PILE_NAME = { green: 'uma carta verde', action: 'uma carta de ação' };

const DESCRIBERS = {
  resolved: (e, who) => `${who} descartou ${toFractionString(e.card.value)}${e.correct ? ' e acertou.' : ', mas errou.'}`,
  penalty: (e, who) => `${who} comprou ${e.amount} carta verde de punição.`,
  swapped: (e, who) => `${who} trocou o ${TERM_NAME[e.card.color]} de ${formatSigned(e.replaced.value)} para ${formatSigned(e.card.value)}.`,
  drew: (e, who) => `${who} comprou ${PILE_NAME[e.pile]}.`,
  win: (e, who) => `${who} venceu a partida!`,
};

/** Frase curta para o histórico da partida. names: { playerId: nome }. */
export function describeEvent(event, names) {
  const describe = DESCRIBERS[event.type];
  return describe ? describe(event, names[event.playerId]) : '';
}
