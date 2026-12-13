// Liga o motor, os bots e a tela. É a única parte que conhece o DOM e o relógio.

import { createGame, applyAction, currentPlayer, findPlayer } from '../engine/game.js';
import { chooseAction } from '../bots/bot.js';
import { chooseClaim, chooseDenounce } from '../bots/reactions.js';
import { DIFFICULTIES, pickDelay, reactionWindowMs } from '../bots/difficulty.js';
import { renderGame, renderCountdown } from './render.js';
import { describeEvent } from './format.js';
import { setupDialogs } from './dialogs.js';
import { setupCardStyle } from './card-style.js';

const HUMAN = { id: 'voce', name: 'Você', isBot: false };
const BOT_NAMES = ['Bot Ana', 'Bot Beto', 'Bot Caio'];
const TURN_LIMIT_MS = 10_000;
const COUNTDOWN_TICK_MS = 250;
const browserRandom = { next: Math.random };

const setupScreen = document.getElementById('setup');
const gameScreen = document.getElementById('game');

const session = {
  state: null,
  difficulty: null,
  timeLimit: false,
  selection: null,
  log: [],
  timers: [],
  countdown: null,
  deadline: null,
  paused: false,
  remainingOnPause: null,
};

const dialogs = setupDialogs({ onFirstOpen: pause, onAllClosed: resume });
setupCardStyle();

// ---------------------------------------------------------------- ciclo da partida

function startGame({ botCount, difficultyId, timeLimit }) {
  const bots = BOT_NAMES.slice(0, botCount).map((name, i) => ({ id: `bot${i + 1}`, name, isBot: true }));
  session.state = createGame({ players: [HUMAN, ...bots], seed: Date.now() });
  session.difficulty = DIFFICULTIES[difficultyId];
  session.timeLimit = timeLimit;
  session.selection = null;
  session.deadline = null;
  session.log = [`Partida começou. ${currentPlayer(session.state).name} começa.`];
  setupScreen.hidden = true;
  gameScreen.hidden = false;
  update();
}

function showSetup() {
  clearTimers();
  session.state = null;
  gameScreen.hidden = true;
  gameScreen.replaceChildren();
  setupScreen.hidden = false;
}

const inGame = () => Boolean(session.state) && !session.state.winner;

/** Abrir um diálogo durante a partida para bots e cronômetro (decisão 5 do plano do marco 3). */
function pause() {
  if (!inGame()) return;
  session.paused = true;
  session.remainingOnPause = session.deadline ? session.deadline - Date.now() : null;
  clearTimers();
}

function resume() {
  if (!session.paused) return;
  session.paused = false;
  if (session.remainingOnPause != null) session.deadline = Date.now() + session.remainingOnPause;
  session.remainingOnPause = null;
  if (inGame()) scheduleTimers();
}

/** Aplica uma ação; ações atrasadas que já não valem são ignoradas. */
function dispatch(action) {
  if (!action) return;
  const result = applyAction(session.state, action);
  if (!result.ok) return;
  const previousTurn = session.state.turn;
  session.state = result.state;
  session.selection = null;
  if (session.state.turn !== previousTurn) session.deadline = null;
  session.log.push(...result.events.map((event) => describeEvent(event, playerNames())).filter(Boolean));
  update();
}

function update() {
  renderGame(gameScreen, {
    state: session.state,
    humanId: HUMAN.id,
    difficultyLabel: session.difficulty.label,
    selection: session.selection,
    log: session.log,
    timeLimit: session.timeLimit,
  });
  scheduleTimers();
}

// ---------------------------------------------------------------- tempo

function clearTimers() {
  session.timers.forEach(clearTimeout);
  session.timers = [];
  clearInterval(session.countdown);
  session.countdown = null;
}

function later(ms, fn) {
  session.timers.push(setTimeout(fn, ms));
}

function scheduleTimers() {
  clearTimers();
  if (session.state.winner || session.paused) return;
  scheduleBotReactions();
  if (currentPlayer(session.state).isBot) scheduleBotTurn();
  else if (session.timeLimit) scheduleTurnLimit();
}

function scheduleBotTurn() {
  const { state, difficulty } = session;
  const waitForReactions = state.claimWindow || state.lastRisk ? reactionWindowMs(difficulty) : 0;
  later(pickDelay(difficulty.thinkMs) + waitForReactions, () => {
    dispatch(chooseAction(session.state, currentPlayer(session.state).id, difficulty, browserRandom));
  });
}

function scheduleBotReactions() {
  const { state, difficulty } = session;
  for (const bot of state.players.filter((p) => p.isBot)) {
    const reacts = chooseClaim(state, bot.id, difficulty, browserRandom) || chooseDenounce(state, bot.id);
    if (!reacts) continue;
    later(pickDelay(difficulty.reactionMs), () => {
      dispatch(chooseClaim(session.state, bot.id, difficulty, browserRandom) ?? chooseDenounce(session.state, bot.id));
    });
  }
}

function scheduleTurnLimit() {
  session.deadline ??= Date.now() + TURN_LIMIT_MS;
  const tick = () => {
    const left = session.deadline - Date.now();
    if (left <= 0) {
      dispatch({ type: 'draw', playerId: HUMAN.id, pile: 'green' });
      return;
    }
    renderCountdown(gameScreen, Math.ceil(left / 1000));
  };
  tick();
  session.countdown = setInterval(tick, COUNTDOWN_TICK_MS);
}

function playerNames() {
  return Object.fromEntries(session.state.players.map((p) => [p.id, p.name]));
}

// ---------------------------------------------------------------- ações do aluno

function playGreen(cardId) {
  const { selection, state } = session;
  if (selection?.kind === 'swap') {
    dispatch({ type: 'swap', playerId: HUMAN.id, cardId: selection.cardId, comboCardId: cardId });
  } else if (currentPlayer(state).id === HUMAN.id) {
    dispatch({ type: 'resolve', playerId: HUMAN.id, cardId });
  } else {
    dispatch({ type: 'claim', playerId: HUMAN.id, cardId });
  }
}

function selectActionCard(cardId) {
  const card = findPlayer(session.state, HUMAN.id).action.find((c) => c.id === cardId);
  if (card.color === 'D' && card.kind !== 'invert') {
    dispatch({ type: 'special', playerId: HUMAN.id, cardId });
    return;
  }
  const kind = card.color === 'D' ? 'invert' : 'swap';
  session.selection = session.selection?.cardId === cardId ? null : { kind, cardId };
  update();
}

const HANDLERS = {
  'play-green': (button) => playGreen(button.dataset.card),
  'select-action': (button) => selectActionCard(button.dataset.card),
  'swap-confirm': () => dispatch({ type: 'swap', playerId: HUMAN.id, cardId: session.selection.cardId }),
  invert: (button) => dispatch({
    type: 'special', playerId: HUMAN.id, cardId: session.selection.cardId, target: button.dataset.target,
  }),
  'cancel-selection': () => {
    session.selection = null;
    update();
  },
  draw: (button) => dispatch({ type: 'draw', playerId: HUMAN.id, pile: button.dataset.pile }),
  'announce-last': () => dispatch({ type: 'announce-last', playerId: HUMAN.id }),
  denounce: (button) => dispatch({ type: 'denounce', playerId: HUMAN.id, targetId: button.dataset.target }),
  'new-game': showSetup,
};

document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-action="quit"]')) return;
  dialogs.closeAll();
  showSetup();
});

// Se a arte de uma carta não carregar, a carta volta a ser desenhada com cor e texto.
gameScreen.addEventListener('error', (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  image.closest('.card--art')?.classList.remove('card--art');
  image.remove();
}, true);

gameScreen.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  HANDLERS[button.dataset.action]?.(button);
});

document.getElementById('setup-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  startGame({
    botCount: Number(form.get('bots')),
    difficultyId: form.get('difficulty'),
    timeLimit: form.get('time-limit') === 'on',
  });
});
