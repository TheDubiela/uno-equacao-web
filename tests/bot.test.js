import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, applyAction, currentPlayer, solution } from '../src/engine/game.js';
import { chooseAction } from '../src/bots/bot.js';
import { DIFFICULTIES } from '../src/bots/difficulty.js';
import { createRng } from '../src/engine/rng.js';
import { frac, equals } from '../src/engine/fraction.js';

const PLAYERS = [
  { id: 'b0', name: 'Bot 0', isBot: true },
  { id: 'b1', name: 'Bot 1', isBot: true },
  { id: 'b2', name: 'Bot 2', isBot: true },
];

test('existem os 3 níveis de dificuldade (regras §9)', () => {
  assert.deepEqual(Object.keys(DIFFICULTIES), ['facil', 'medio', 'dificil']);
  assert.equal(DIFFICULTIES.dificil.errorChance, 0);
  assert.ok(DIFFICULTIES.facil.errorChance > DIFFICULTIES.medio.errorChance);
});

function scenario() {
  const s = structuredClone(createGame({ players: PLAYERS, seed: 1 }));
  s.current = 0;
  s.table.a = { id: 'TA', color: 'A', value: 2 };
  s.table.b = { id: 'TB', color: 'B', value: -8 };
  return s;
}

test('bot difícil resolve quando tem a solução', () => {
  const s = scenario();
  s.players[0].green = [{ id: 'g4', color: 'C', value: frac(4) }, { id: 'g1', color: 'C', value: frac(1) }];
  const a = chooseAction(s, 'b0', DIFFICULTIES.dificil, createRng(1));
  assert.deepEqual(a, { type: 'resolve', playerId: 'b0', cardId: 'g4' });
});

test('bot difícil usa Trocar para fazer combo', () => {
  const s = scenario();
  s.players[0].green = [{ id: 'gm2', color: 'C', value: frac(-2) }];
  s.players[0].action = [{ id: 'B4', color: 'B', value: 4 }];
  const a = chooseAction(s, 'b0', DIFFICULTIES.dificil, createRng(1));
  assert.deepEqual(a, { type: 'swap', playerId: 'b0', cardId: 'B4', comboCardId: 'gm2' });
});

test('sem jogada útil, o bot compra', () => {
  const s = scenario();
  s.players[0].green = [{ id: 'g20', color: 'C', value: frac(20) }];
  s.players[0].action = [{ id: 'B1', color: 'B', value: 1 }];
  const a = chooseAction(s, 'b0', DIFFICULTIES.dificil, createRng(1));
  assert.equal(a.type, 'draw');
});

test('sem combo e com a mão de ação cheia, o bot troca por um valor diferente do da mesa', () => {
  const s = scenario();
  s.players[0].green = [{ id: 'g20', color: 'C', value: frac(20) }];
  s.players[0].action = [
    { id: 'A2', color: 'A', value: 2 },
    { id: 'B-8', color: 'B', value: -8 },
    { id: 'B1', color: 'B', value: 1 },
  ];
  for (let seed = 0; seed < 50; seed += 1) {
    const a = chooseAction(s, 'b0', DIFFICULTIES.dificil, createRng(seed));
    assert.deepEqual(a, { type: 'swap', playerId: 'b0', cardId: 'B1' });
  }
});

test('bot fácil às vezes erra o descarte', () => {
  const s = scenario();
  s.players[0].green = [{ id: 'g4', color: 'C', value: frac(4) }, { id: 'g1', color: 'C', value: frac(1) }];
  const rng = createRng(5);
  let wrong = 0;
  for (let i = 0; i < 500; i += 1) {
    const a = chooseAction(s, 'b0', DIFFICULTIES.facil, rng);
    if (a.type === 'resolve' && a.cardId === 'g1') wrong += 1;
  }
  assert.ok(wrong > 50 && wrong < 150, `erros: ${wrong}`);
});

test('bots só escolhem jogadas válidas e 1.000 partidas terminam', () => {
  for (let g = 0; g < 1000; g += 1) {
    const level = Object.values(DIFFICULTIES)[g % 3];
    const rng = createRng(g);
    let s = createGame({ players: PLAYERS, seed: g });
    let steps = 0;
    while (!s.winner) {
      const me = currentPlayer(s);
      const r = applyAction(s, chooseAction(s, me.id, level, rng));
      assert.equal(r.ok, true, r.reason);
      s = r.state;
      steps += 1;
      assert.ok(steps < 5000, `partida ${g} não terminou`);
    }
  }
});

test('o combo escolhido é de fato a solução da nova equação', () => {
  const s = scenario();
  s.players[0].green = [{ id: 'gm2', color: 'C', value: frac(-2) }];
  s.players[0].action = [{ id: 'B4', color: 'B', value: 4 }];
  const a = chooseAction(s, 'b0', DIFFICULTIES.dificil, createRng(1));
  const r = applyAction(s, a);
  assert.ok(equals(solution(r.state), frac(-2)));
  assert.equal(r.state.players[0].green.length, 0);
});
