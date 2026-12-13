// Motor de regras do Uno-Equação (docs/regras.md).
//
// O estado é um objeto simples, serializável em JSON. Toda mudança passa por
// applyAction(state, action), que nunca altera o estado recebido e devolve
// { ok, state, events } ou { ok: false, reason, state } para jogadas inválidas.
// O motor não conhece interface, relógio nem rede: isso permite usar o mesmo
// código no modo contra bots e, no futuro, num servidor online.
//
// Ações da vez:      resolve, swap, special, draw
// Ações fora da vez: claim ("Equação!"), announce-last ("Última!"), denounce

import { blueDeck, redDeck, greenDeck, purpleDeck } from './decks.js';
import { fromDivision, equals } from './fraction.js';
import { createRng, shuffle } from './rng.js';

export const INITIAL_GREEN = 5;
export const INITIAL_ACTION = 3;
export const DRAW2_AMOUNT = 2;
export const FORGOT_LAST_PENALTY = 2;

const TURN_ACTIONS = new Set(['resolve', 'swap', 'special', 'draw']);
const TERM_COLORS = { A: 'a', B: 'b' };

// ---------------------------------------------------------------- criação

export function createGame({ players, seed = Date.now() }) {
  if (!players || players.length < 2) throw new Error('são necessários pelo menos 2 jogadores');
  const rng = createRng(seed);

  const blue = shuffle(blueDeck(), rng);
  const red = shuffle(redDeck(), rng);
  const table = { a: blue.pop(), b: red.pop(), signs: { a: 1, b: 1 } };
  const actionPile = shuffle([...blue, ...red, ...purpleDeck()], rng);
  const greenPile = shuffle(greenDeck(), rng);

  const seats = players.map((p) => ({
    id: p.id, name: p.name, isBot: Boolean(p.isBot), green: [], action: [], calledLast: false,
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
    pendingDraw: 0,
    claimWindow: null,
    lastRisk: null,
    winner: null,
    turn: 1,
  };
}

// ---------------------------------------------------------------- consultas

/** Valores efetivos de a e b na mesa, já com os sinais invertidos. */
export function tableValues(state) {
  const signs = state.table.signs ?? { a: 1, b: 1 };
  return { a: state.table.a.value * signs.a, b: state.table.b.value * signs.b };
}

/** Solução da equação da mesa: ax + b = 0 → x = -b/a. */
export function solution(state) {
  const { a, b } = tableValues(state);
  return solutionFor(a, b);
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

/** Jogador que joga depois do atual, no sentido atual. */
export function nextPlayer(state) {
  return state.players[stepIndex(state, 1)];
}

/** Total de cartas no jogo; deve ser sempre 90. */
export function countCards(state) {
  return 2
    + state.greenPile.length + state.greenDiscard.length
    + state.actionPile.length + state.actionDiscard.length
    + state.players.reduce((sum, p) => sum + p.green.length + p.action.length, 0);
}

export function canDrawAction(state) {
  return state.actionPile.length + state.actionDiscard.length > 0;
}

/** O jogador pode interromper agora com "Equação!"? */
export function canClaim(state, playerId) {
  return claimRejection(state, playerId) === null;
}

// ---------------------------------------------------------------- validação

function validate(state, action) {
  if (state.winner) return 'game-over';
  if (!action) return 'unknown-action';
  if (TURN_ACTIONS.has(action.type)) return validateTurnAction(state, action);
  switch (action.type) {
    case 'claim': return claimRejection(state, action.playerId)
      ?? (hasCard(findPlayer(state, action.playerId).green, action.cardId) ? null : 'card-not-in-hand');
    case 'announce-last': return validateAnnounce(state, action);
    case 'denounce': return validateDenounce(state, action);
    default: return 'unknown-action';
  }
}

function validateTurnAction(state, action) {
  const player = currentPlayer(state);
  if (action.playerId !== player.id) return 'not-your-turn';
  if (state.pendingDraw > 0 && !answersDraw2(player, action)) return 'must-answer-draw2';
  switch (action.type) {
    case 'resolve':
      return hasCard(player.green, action.cardId) ? null : 'card-not-in-hand';
    case 'swap': {
      const card = player.action.find((c) => c.id === action.cardId);
      if (!card) return 'card-not-in-hand';
      if (!TERM_COLORS[card.color]) return 'not-a-term-card';
      if (action.comboCardId != null && !hasCard(player.green, action.comboCardId)) return 'card-not-in-hand';
      return null;
    }
    case 'special': {
      const card = player.action.find((c) => c.id === action.cardId);
      if (!card) return 'card-not-in-hand';
      if (card.color !== 'D') return 'not-a-special-card';
      if (card.kind === 'invert' && !['a', 'b'].includes(action.target)) return 'invalid-target';
      return null;
    }
    case 'draw':
      if (action.pile === 'green') return null;
      if (action.pile === 'action') return canDrawAction(state) ? null : 'pile-empty';
      return 'unknown-pile';
    default:
      return 'unknown-action';
  }
}

function answersDraw2(player, action) {
  if (action.type === 'draw') return action.pile === 'green';
  if (action.type !== 'special') return false;
  return player.action.find((c) => c.id === action.cardId)?.kind === 'draw2';
}

function claimRejection(state, playerId) {
  const window = state.claimWindow;
  if (state.winner) return 'game-over';
  if (!window) return 'no-claim-window';
  if (!findPlayer(state, playerId)) return 'unknown-player';
  if (window.changerId === playerId) return 'cannot-claim-own-change';
  if (window.blocked.includes(playerId)) return 'already-tried';
  return null;
}

function validateAnnounce(state, action) {
  const player = findPlayer(state, action.playerId);
  if (!player) return 'unknown-player';
  if (player.green.length !== 1 || player.calledLast) return 'not-on-last-card';
  return null;
}

function validateDenounce(state, action) {
  if (!findPlayer(state, action.playerId)) return 'unknown-player';
  if (!state.lastRisk || state.lastRisk !== action.targetId || action.playerId === action.targetId) {
    return 'nothing-to-denounce';
  }
  return null;
}

const hasCard = (hand, cardId) => hand.some((c) => c.id === cardId);

// ---------------------------------------------------------------- aplicação

export function applyAction(state, action) {
  const reason = validate(state, action);
  if (reason) return { ok: false, reason, state };

  const s = structuredClone(state);
  const ctx = { s, rng: createRng(s.rng), events: [] };
  const handler = HANDLERS[action.type];
  handler(ctx, action);
  s.rng = ctx.rng.state;
  return { ok: true, state: s, events: ctx.events };
}

const HANDLERS = {
  resolve: (ctx, action) => turn(ctx, action, (player) => {
    discardGreen(ctx, player, action.cardId, 'resolved');
    advance(ctx.s, 1);
  }),
  swap: (ctx, action) => turn(ctx, action, (player) => {
    const card = takeFrom(player.action, action.cardId);
    const slot = TERM_COLORS[card.color];
    const replaced = ctx.s.table[slot];
    const changed = replaced.value * ctx.s.table.signs[slot] !== card.value;
    ctx.s.table[slot] = card;
    ctx.s.table.signs[slot] = 1;
    ctx.s.actionDiscard.push(replaced);
    ctx.events.push({ type: 'swapped', playerId: player.id, card, replaced, solution: solution(ctx.s) });
    if (action.comboCardId != null) discardGreen(ctx, player, action.comboCardId, 'resolved');
    if (changed) openClaimWindow(ctx.s, player.id);
    advance(ctx.s, 1);
  }),
  special: (ctx, action) => turn(ctx, action, (player) => {
    const card = takeFrom(player.action, action.cardId);
    ctx.s.actionDiscard.push(card);
    ctx.events.push({ type: 'special', playerId: player.id, kind: card.kind, target: action.target });
    SPECIAL_EFFECTS[card.kind](ctx, player, action);
  }),
  draw: (ctx, action) => turn(ctx, action, (player) => {
    if (action.pile === 'green') drawGreenCards(ctx, player, Math.max(1, ctx.s.pendingDraw));
    else drawActionCard(ctx, player);
    ctx.s.pendingDraw = 0;
    advance(ctx.s, 1);
  }),
  claim: (ctx, action) => {
    const player = findPlayer(ctx.s, action.playerId);
    const correct = discardGreen(ctx, player, action.cardId, 'claimed');
    if (correct) ctx.s.claimWindow = null;
    else ctx.s.claimWindow.blocked.push(player.id);
    afterGreenChange(ctx, player, action.callLast);
  },
  'announce-last': (ctx, action) => {
    const player = findPlayer(ctx.s, action.playerId);
    player.calledLast = true;
    if (ctx.s.lastRisk === player.id) ctx.s.lastRisk = null;
    ctx.events.push({ type: 'announced-last', playerId: player.id });
  },
  denounce: (ctx, action) => {
    const target = findPlayer(ctx.s, action.targetId);
    ctx.s.lastRisk = null;
    drawGreenCards(ctx, target, FORGOT_LAST_PENALTY, false);
    ctx.events.push({ type: 'denounced', playerId: action.playerId, targetId: target.id, amount: FORGOT_LAST_PENALTY });
    afterGreenChange(ctx, target, false);
  },
};

const SPECIAL_EFFECTS = {
  invert: (ctx, player, action) => {
    ctx.s.table.signs[action.target] *= -1;
    ctx.events.push({ type: 'inverted', playerId: player.id, target: action.target, solution: solution(ctx.s) });
    openClaimWindow(ctx.s, player.id);
    advance(ctx.s, 1);
  },
  skip: (ctx) => advance(ctx.s, 2),
  reverse: (ctx) => {
    ctx.s.direction *= -1;
    advance(ctx.s, 1);
  },
  draw2: (ctx) => {
    ctx.s.pendingDraw += DRAW2_AMOUNT;
    advance(ctx.s, 1);
  },
};

/**
 * Estrutura comum das jogadas da vez: a jogada fecha as janelas de
 * interrupção e de denúncia abertas pela jogada anterior (regras §5 e §6).
 */
function turn(ctx, action, play) {
  const player = currentPlayer(ctx.s);
  ctx.s.claimWindow = null;
  ctx.s.lastRisk = null;
  play(player);
  afterGreenChange(ctx, player, action.callLast);
  if (!ctx.s.winner) ctx.s.turn += 1;
}

function advance(s, steps) {
  s.current = stepIndex(s, steps);
}

function stepIndex(s, steps) {
  const n = s.players.length;
  return (((s.current + s.direction * steps) % n) + n) % n;
}

function openClaimWindow(s, changerId) {
  s.claimWindow = { changerId, blocked: [] };
}

/** Vitória e "Última!" sempre que a quantidade de verdes de alguém muda. */
function afterGreenChange(ctx, player, callLast) {
  const { s, events } = ctx;
  if (player.green.length === 0 && !s.winner) {
    s.winner = player.id;
    events.push({ type: 'win', playerId: player.id });
    return;
  }
  if (player.green.length !== 1) {
    player.calledLast = false;
    if (s.lastRisk === player.id) s.lastRisk = null;
    return;
  }
  if (callLast && !player.calledLast) {
    player.calledLast = true;
    events.push({ type: 'announced-last', playerId: player.id });
  }
  if (!player.calledLast) s.lastRisk = player.id;
}

function takeFrom(hand, cardId) {
  const i = hand.findIndex((c) => c.id === cardId);
  return hand.splice(i, 1)[0];
}

/** Descarta (se certo) ou aplica a punição (se errado). Devolve se acertou. */
function discardGreen(ctx, player, cardId, eventType) {
  const card = player.green.find((c) => c.id === cardId);
  const equation = tableValues(ctx.s);
  const expected = solutionFor(equation.a, equation.b);
  const correct = equals(card.value, expected);
  ctx.events.push({ type: eventType, playerId: player.id, card, correct, expected, equation });
  if (correct) {
    ctx.s.greenDiscard.push(takeFrom(player.green, cardId));
  } else {
    // regras §6: a carta volta para a mão e o jogador compra 1 verde
    const received = drawGreenCards(ctx, player, 1, false);
    ctx.events.push({ type: 'penalty', playerId: player.id, amount: received });
  }
  return correct;
}

function drawGreenCards(ctx, player, amount, announce = true) {
  let received = 0;
  for (let i = 0; i < amount; i += 1) {
    const card = takeTop(ctx, 'greenPile', 'greenDiscard');
    if (!card) break;
    player.green.push(card);
    received += 1;
  }
  if (announce) ctx.events.push({ type: 'drew', playerId: player.id, pile: 'green', amount: received });
  return received;
}

function drawActionCard(ctx, player) {
  const card = takeTop(ctx, 'actionPile', 'actionDiscard');
  if (card) player.action.push(card);
  ctx.events.push({ type: 'drew', playerId: player.id, pile: 'action', amount: card ? 1 : 0 });
}

/** Tira a carta do topo do monte; se vazio, reembaralha o descarte (regras §7). */
function takeTop(ctx, pileKey, discardKey) {
  const { s, rng } = ctx;
  if (s[pileKey].length === 0 && s[discardKey].length > 0) {
    s[pileKey] = shuffle(s[discardKey], rng);
    s[discardKey] = [];
  }
  return s[pileKey].pop() ?? null;
}
