// Motor de regras do Uno-Equação (docs/regras.md).
//
// O estado é um objeto simples, serializável em JSON. Toda mudança passa por
// applyAction(state, action), que nunca altera o estado recebido e devolve
// { ok, state, events } ou { ok: false, reason, state } para jogadas inválidas.
// O motor não conhece interface, relógio nem rede: isso permite usar o mesmo
// código no modo contra bots e, no futuro, num servidor online.

import { blueDeck, redDeck, greenDeck } from './decks.js';
import { fromDivision, equals } from './fraction.js';
import { createRng, shuffle } from './rng.js';

export const INITIAL_GREEN = 5;
export const INITIAL_ACTION = 3;

export function createGame({ players, seed = Date.now() }) {
  if (!players || players.length < 2) throw new Error('são necessários pelo menos 2 jogadores');
  const rng = createRng(seed);

  const blue = shuffle(blueDeck(), rng);
  const red = shuffle(redDeck(), rng);
  const table = { a: blue.pop(), b: red.pop() };
  const actionPile = shuffle([...blue, ...red], rng);
  const greenPile = shuffle(greenDeck(), rng);

  const seats = players.map((p) => ({
    id: p.id,
    name: p.name,
    isBot: Boolean(p.isBot),
    green: [],
    action: [],
  }));
  for (const seat of seats) {
    for (let i = 0; i < INITIAL_GREEN; i += 1) seat.green.push(greenPile.pop());
    for (let i = 0; i < INITIAL_ACTION; i += 1) seat.action.push(actionPile.pop());
  }

  return {
    seed,
    rng: rng.state,
    players: seats,
    current: Math.floor(rng.next() * seats.length),
    direction: 1,
    table,
    greenPile,
    greenDiscard: [],
    actionPile,
    actionDiscard: [],
    winner: null,
    turn: 1,
  };
}

/** Solução da equação da mesa: ax + b = 0 → x = -b/a. */
export function solution(state) {
  return solutionFor(state.table.a.value, state.table.b.value);
}

export function solutionFor(a, b) {
  return fromDivision(-b, a);
}

export function currentPlayer(state) {
  return state.players[state.current];
}

export function findPlayer(state, playerId) {
  return state.players.find((p) => p.id === playerId);
}

/** Total de cartas no jogo; deve ser sempre 80. */
export function countCards(state) {
  return 2
    + state.greenPile.length + state.greenDiscard.length
    + state.actionPile.length + state.actionDiscard.length
    + state.players.reduce((sum, p) => sum + p.green.length + p.action.length, 0);
}

/** Pode comprar uma carta de ação (há cartas no monte ou no descarte)? */
export function canDrawAction(state) {
  return state.actionPile.length + state.actionDiscard.length > 0;
}

const fail = (state, reason) => ({ ok: false, reason, state });

function validate(state, action) {
  if (state.winner) return 'game-over';
  const player = currentPlayer(state);
  if (!action || action.playerId !== player.id) return 'not-your-turn';
  switch (action.type) {
    case 'resolve':
      if (!player.green.some((c) => c.id === action.cardId)) return 'card-not-in-hand';
      return null;
    case 'swap':
      if (!player.action.some((c) => c.id === action.cardId)) return 'card-not-in-hand';
      if (action.comboCardId != null && !player.green.some((c) => c.id === action.comboCardId)) {
        return 'card-not-in-hand';
      }
      return null;
    case 'draw':
      if (action.pile === 'green') return null;
      if (action.pile === 'action') return canDrawAction(state) ? null : 'pile-empty';
      return 'unknown-pile';
    default:
      return 'unknown-action';
  }
}

export function applyAction(state, action) {
  const reason = validate(state, action);
  if (reason) return fail(state, reason);

  const s = structuredClone(state);
  const rng = createRng(s.rng);
  const player = currentPlayer(s);
  const events = [];

  switch (action.type) {
    case 'resolve':
      discardGreen(s, player, action.cardId, rng, events);
      break;
    case 'swap': {
      const card = takeFrom(player.action, action.cardId);
      const slot = card.color === 'A' ? 'a' : 'b';
      const old = s.table[slot];
      s.table[slot] = card;
      s.actionDiscard.push(old);
      events.push({ type: 'swapped', playerId: player.id, card, replaced: old, solution: solution(s) });
      if (action.comboCardId != null) discardGreen(s, player, action.comboCardId, rng, events);
      break;
    }
    case 'draw': {
      const card = action.pile === 'green' ? drawGreen(s, rng) : drawAction(s, rng);
      if (card) (card.color === 'C' ? player.green : player.action).push(card);
      events.push({ type: 'drew', playerId: player.id, pile: action.pile, received: Boolean(card) });
      break;
    }
    default:
      break;
  }

  if (player.green.length === 0) {
    s.winner = player.id;
    events.push({ type: 'win', playerId: player.id });
  } else {
    s.current = (s.current + s.direction + s.players.length) % s.players.length;
    s.turn += 1;
  }
  s.rng = rng.state;
  return { ok: true, state: s, events };
}

function takeFrom(hand, cardId) {
  const i = hand.findIndex((c) => c.id === cardId);
  return hand.splice(i, 1)[0];
}

function discardGreen(s, player, cardId, rng, events) {
  const card = player.green.find((c) => c.id === cardId);
  const expected = solution(s);
  const correct = equals(card.value, expected);
  events.push({ type: 'resolved', playerId: player.id, card, correct, expected });
  if (correct) {
    s.greenDiscard.push(takeFrom(player.green, cardId));
  } else {
    // regras §6: a carta volta para a mão e o jogador compra 1 verde
    const penalty = drawGreen(s, rng);
    if (penalty) player.green.push(penalty);
    events.push({ type: 'penalty', playerId: player.id, amount: penalty ? 1 : 0 });
  }
}

function drawGreen(s, rng) {
  if (s.greenPile.length === 0 && s.greenDiscard.length > 0) {
    s.greenPile = shuffle(s.greenDiscard, rng);
    s.greenDiscard = [];
  }
  return s.greenPile.pop() ?? null;
}

function drawAction(s, rng) {
  if (s.actionPile.length === 0 && s.actionDiscard.length > 0) {
    s.actionPile = shuffle(s.actionDiscard, rng);
    s.actionDiscard = [];
  }
  return s.actionPile.pop() ?? null;
}
