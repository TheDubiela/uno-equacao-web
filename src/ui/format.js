// Textos e formatação exibidos ao aluno. Funções puras, sem DOM, testáveis no Node.

import { toFractionString } from '../engine/fraction.js';
import { formatSigned } from '../learning/notation.js';

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);

/** 0,75 → '75%'; sem dado → '—'. */
export function formatPercent(ratio) {
  return ratio == null ? '—' : `${Math.round(ratio * 100)}%`;
}

/** Duração de uma partida em minutos, arredondada. */
export function formatDuration(ms) {
  const minutes = Math.round(ms / 60_000);
  return minutes < 1 ? '< 1 min' : `${minutes} min`;
}

const TERM_NAME = { A: 'a', B: 'b' };
const PILE_NAME = { green: 'uma carta verde', action: 'uma carta de ação' };
export const SPECIAL_NAMES = {
  invert: 'Inverte Sinal', skip: 'Pula', reverse: 'Inverte o Sentido', draw2: 'Compra 2',
};

function describeDraw(e, who) {
  if (e.pile === 'green' && e.amount > 1) return `${who} comprou ${e.amount} cartas verdes.`;
  return `${who} comprou ${PILE_NAME[e.pile]}.`;
}

function describeSpecial(e, who) {
  if (e.kind === 'invert') return `${who} inverteu o sinal do ${e.target}.`;
  return `${who} jogou ${SPECIAL_NAMES[e.kind]}.`;
}

const DESCRIBERS = {
  resolved: (e, who) => `${who} descartou ${toFractionString(e.card.value)}${e.correct ? ' e acertou.' : ', mas errou.'}`,
  penalty: (e, who) => `${who} comprou ${e.amount} carta verde de punição.`,
  swapped: (e, who) => `${who} trocou o ${TERM_NAME[e.card.color]} de ${formatSigned(e.replaced.value)} para ${formatSigned(e.card.value)}.`,
  drew: describeDraw,
  special: describeSpecial,
  claimed: (e, who) => (e.correct
    ? `${who} disse "Equação!" e descartou ${toFractionString(e.card.value)}.`
    : `${who} disse "Equação!" com ${toFractionString(e.card.value)}, mas errou.`),
  'announced-last': (e, who) => `${who}: "Última!"`,
  denounced: (e, who, names) => `${who} percebeu que ${names[e.targetId]} esqueceu o "Última!": +${e.amount} cartas verdes.`,
  win: (e, who) => `${who} venceu a partida!`,
};

/** Frase curta para o histórico da partida. names: { playerId: nome }. */
export function describeEvent(event, names) {
  const describe = DESCRIBERS[event.type];
  return describe ? describe(event, names[event.playerId], names) : '';
}
