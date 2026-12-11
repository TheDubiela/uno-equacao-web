// Frações exatas com inteiros, para comparar soluções sem erro de arredondamento.
// Uma fração é um objeto simples { n, d }, serializável em JSON, com d > 0 e
// n/d na forma irredutível.

const MINUS = '−'; // sinal de menos tipográfico, como nas cartas físicas

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

export function frac(n, d = 1) {
  if (!Number.isInteger(n) || !Number.isInteger(d)) {
    throw new TypeError(`frac espera inteiros, recebeu ${n}/${d}`);
  }
  if (d === 0) throw new RangeError('denominador zero');
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  const num = (sign * n) / g;
  return { n: num === 0 ? 0 : num, d: Math.abs(d) / g };
}

/** numerador/denominador, por exemplo x = -b/a → fromDivision(-b, a). */
export function fromDivision(numerator, denominator) {
  return frac(numerator, denominator);
}

export function neg(f) {
  return frac(-f.n, f.d);
}

export function equals(a, b) {
  return a.n === b.n && a.d === b.d;
}

export function toFractionString(f) {
  const sign = f.n < 0 ? MINUS : '';
  const abs = Math.abs(f.n);
  return f.d === 1 ? `${sign}${abs}` : `${sign}${abs}/${f.d}`;
}

export function toDecimalString(f) {
  const sign = f.n < 0 ? MINUS : '';
  return `${sign}${(Math.abs(f.n) / f.d).toFixed(2).replace('.', ',')}`;
}
