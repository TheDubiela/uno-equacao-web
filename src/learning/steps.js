// Resolução passo a passo de ax + b = 0, do jeito que o aluno faz no caderno.
// Funções puras com frações exatas; a interface só mostra as linhas.

import { fromDivision, toFractionString, toDecimalString } from '../engine/fraction.js';
import { formatEquation, formatCoefficient } from './notation.js';

const MINUS = '−';

const number = (n) => (n < 0 ? `${MINUS}${Math.abs(n)}` : `${n}`);
const inParens = (text) => (text.startsWith(MINUS) || text.includes('/') ? `(${text})` : text);

function result(x) {
  const fraction = toFractionString(x);
  return x.d === 1 ? `x = ${fraction}` : `x = ${fraction} = ${toDecimalString(x)}`;
}

/** Linhas da resolução: [{ math: '2x = 8', hint: 'explicação' }, ...]. */
export function solutionSteps(a, b) {
  const x = fromDivision(-b, a);
  const steps = [
    { math: formatEquation(a, b), hint: 'Equação da mesa.' },
    {
      math: `${formatCoefficient(a)} = ${number(-b)}`,
      hint: b === 0
        ? 'Não há número para passar para o outro lado.'
        : `O ${number(b)} passa para o outro lado do = com o sinal trocado.`,
    },
  ];
  if (a === 1) return steps;
  if (a === -1) {
    steps.push({ math: result(x), hint: 'Trocamos o sinal dos dois lados para ficar com x positivo.' });
    return steps;
  }
  steps.push({
    math: `x = ${number(-b)} ÷ ${inParens(number(a))}`,
    hint: `O ${number(a)} que multiplica o x passa dividindo.`,
  });
  steps.push({
    math: result(x),
    hint: x.d === 1 ? 'Resultado da divisão.' : 'A divisão não é exata: fica a fração simplificada e o decimal, como na carta.',
  });
  return steps;
}

/** Substitui x na equação: { math: '2 · 3 − 8 = −2', correct: false }. */
export function checkCard(a, b, x) {
  const value = fromDivision(a * x.n + b * x.d, x.d);
  const sign = b < 0 ? MINUS : '+';
  const math = `${number(a)} · ${inParens(toFractionString(x))} ${sign} ${Math.abs(b)} = ${toFractionString(value)}`;
  return { math, correct: value.n === 0 };
}
