// Montagem de situações conhecidas para os testes de regras.
import { createGame } from '../src/engine/game.js';
import { frac } from '../src/engine/fraction.js';

export const PLAYERS = [
  { id: 'p0', name: 'Você', isBot: false },
  { id: 'p1', name: 'Bot 1', isBot: true },
  { id: 'p2', name: 'Bot 2', isBot: true },
];

export const green = (id, n, d = 1) => ({ id, color: 'C', value: frac(n, d) });
export const blue = (id, value) => ({ id, color: 'A', value });
export const red = (id, value) => ({ id, color: 'B', value });
export const purple = (id, kind) => ({ id, color: 'D', kind });

/**
 * Mesa 2x − 8 = 0 (x = 4), vez do p0, e mãos vazias que cada teste preenche.
 * As cartas criadas aqui não contam para o invariante de 90 cartas.
 */
export function scenario() {
  const s = structuredClone(createGame({ players: PLAYERS, seed: 42 }));
  s.current = 0;
  s.table.a = blue('TA', 2);
  s.table.b = red('TB', -8);
  for (const p of s.players) {
    p.green = [green(`${p.id}-filler-1`, 20), green(`${p.id}-filler-2`, 16)];
    p.action = [];
  }
  return s;
}
