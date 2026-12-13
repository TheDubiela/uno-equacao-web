// Notação das equações como o aluno escreve: sinal de menos tipográfico, 2x − 8 = 0.

const MINUS = '−';

export function formatSigned(value) {
  return value < 0 ? `${MINUS}${Math.abs(value)}` : `+${value}`;
}

export function formatCoefficient(a) {
  if (a === 1) return 'x';
  if (a === -1) return `${MINUS}x`;
  return `${a < 0 ? MINUS : ''}${Math.abs(a)}x`;
}

export function formatEquation(a, b) {
  const sign = b < 0 ? MINUS : '+';
  return `${formatCoefficient(a)} ${sign} ${Math.abs(b)} = 0`;
}
