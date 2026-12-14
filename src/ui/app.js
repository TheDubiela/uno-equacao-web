// Liga o motor, os bots e a tela. É a única parte que conhece o DOM e o relógio.

import { createGame, applyAction, currentPlayer, findPlayer } from '../engine/game.js';
import { chooseAction } from '../bots/bot.js';
import { chooseClaim, chooseDenounce } from '../bots/reactions.js';
import { DIFFICULTIES, pickDelay, reactionWindowMs } from '../bots/difficulty.js';
import { renderGame, renderCountdown } from './render.js';
import { captureLayout, animateChanges } from './animations.js';
import { describeEvent } from './format.js';
import { setupDialogs } from './dialogs.js';
import { setupPreferences } from './preferences.js';
import { matchStats, placement, progressSummary } from '../learning/stats.js';
import { loadHistory, addToHistory, clearHistory } from './history.js';
import { mistakeHtml, matchStatsHtml, progressHtml } from './learning-view.js';
import { setupUpdates } from './updates.js';
import { feedbackMailto } from './feedback.js';
import { VERSION } from '../version.js';
import { blueDeck, redDeck, greenDeck, purpleDeck } from '../engine/decks.js';
import { cardImage, backImage } from './card-images.js';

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
  logOpen: false,
  timers: [],
  countdown: null,
  deadline: null,
  paused: false,
  remainingOnPause: null,
  events: [],
  startedAt: null,
  endedAt: null,
};

const preferences = setupPreferences();
const DIALOG_CONTENT = {
  progress: () => renderProgress(),
  about: () => { document.getElementById('app-version').textContent = VERSION; },
  downloads: () => { document.getElementById('downloads-offline').hidden = navigator.onLine; },
};
const dialogs = setupDialogs({
  onFirstOpen: pause,
  onAllClosed: resume,
  onOpen: (id) => DIALOG_CONTENT[id]?.(),
});

// ---------------------------------------------------------------- ciclo da partida

function startGame({ botCount, difficultyId, timeLimit }) {
  const bots = BOT_NAMES.slice(0, botCount).map((name, i) => ({ id: `bot${i + 1}`, name, isBot: true }));
  session.state = createGame({ players: [HUMAN, ...bots], seed: Date.now() });
  session.difficulty = DIFFICULTIES[difficultyId];
  session.timeLimit = timeLimit;
  session.selection = null;
  session.deadline = null;
  session.events = [];
  session.logOpen = false;
  session.startedAt = Date.now();
  session.endedAt = null;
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
  const before = captureLayout(gameScreen);
  const previousTurn = session.state.turn;
  session.state = result.state;
  session.selection = null;
  if (session.state.turn !== previousTurn) session.deadline = null;
  session.events.push(...result.events);
  session.log.push(...result.events.map((event) => describeEvent(event, playerNames())).filter(Boolean));
  if (session.state.winner) finishGame();
  showMistake(result.events);
  update();
  animateChanges(gameScreen, before, result.events, HUMAN.id);
}

// ---------------------------------------------------------------- aprendizado

const isHumanMistake = (e) => (e.type === 'resolved' || e.type === 'claimed') && e.playerId === HUMAN.id && !e.correct;

/** Abre "Vamos conferir" (que pausa a partida) quando o aluno erra um descarte. */
function showMistake(events) {
  const mistake = events.find(isHumanMistake);
  if (!mistake || !preferences.showSteps() || session.state.winner) return;
  document.getElementById('mistake-body').innerHTML = mistakeHtml(mistake);
  dialogs.open('mistake');
}

function matchResult() {
  return {
    stats: matchStats(session.events, HUMAN.id),
    placement: placement(session.state, HUMAN.id),
    durationMs: (session.endedAt ?? Date.now()) - session.startedAt,
  };
}

function recordMatch(finished) {
  const { stats, placement: place, durationMs } = matchResult();
  addToHistory({
    date: new Date(session.startedAt).toISOString(),
    difficultyLabel: session.difficulty.label,
    bots: session.state.players.length - 1,
    finished,
    won: session.state.winner === HUMAN.id,
    placement: place,
    solved: stats.solved,
    wrong: stats.wrong,
    claimsWon: stats.claimsWon,
    durationMs,
  });
}

function finishGame() {
  session.endedAt = Date.now();
  recordMatch(true);
}

function quitGame() {
  if (inGame()) recordMatch(false);
  dialogs.closeAll();
  showSetup();
}

function renderProgress() {
  const history = loadHistory();
  document.getElementById('progress-body').innerHTML = progressHtml(history, progressSummary(history));
}

function clearProgress() {
  if (!window.confirm('Apagar todo o seu progresso salvo neste aparelho?')) return;
  clearHistory();
  renderProgress();
}

/** Redesenha a tela e reagenda bots e cronômetro. */
function update() {
  redraw();
  scheduleTimers();
}

/** Só redesenha: escolher uma carta ou abrir o registro não mexe no tempo dos bots. */
function redraw() {
  renderGame(gameScreen, {
    state: session.state,
    humanId: HUMAN.id,
    difficultyLabel: session.difficulty.label,
    selection: session.selection,
    log: session.log,
    logOpen: session.logOpen,
    timeLimit: session.timeLimit,
    resultStats: session.state.winner ? matchStatsHtml(matchResult()) : '',
  });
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
  redraw();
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
    redraw();
  },
  'toggle-log': () => {
    session.logOpen = !session.logOpen;
    redraw();
  },
  draw: (button) => dispatch({ type: 'draw', playerId: HUMAN.id, pile: button.dataset.pile }),
  'announce-last': () => dispatch({ type: 'announce-last', playerId: HUMAN.id }),
  denounce: (button) => dispatch({ type: 'denounce', playerId: HUMAN.id, targetId: button.dataset.target }),
  'new-game': showSetup,
};

// Ações dentro dos diálogos, que ficam fora da tela da partida.
const DIALOG_ACTIONS = {
  quit: quitGame,
  'clear-progress': clearProgress,
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('dialog [data-action]');
  if (button) DIALOG_ACTIONS[button.dataset.action]?.();
});

// Se a arte de uma carta não carregar, a carta volta a ser desenhada com cor e texto.
gameScreen.addEventListener('error', (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  image.closest('.card--art')?.classList.remove('card--art');
  image.closest('.back')?.classList.add('back--plain');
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

// ---------------------------------------------------------------- publicação

setupUpdates();

document.getElementById('feedback-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  window.location.href = feedbackMailto({ kind: form.get('kind'), message: form.get('message'), version: VERSION });
  event.target.reset();
  event.target.closest('dialog').close();
});

/** Carrega a arte das cartas enquanto o aluno está na tela inicial. */
function preloadCardArt() {
  const decks = [blueDeck(), redDeck(), greenDeck(), purpleDeck()];
  const paths = new Set([...decks.flat().map(cardImage), ...['A', 'B', 'C', 'D'].map(backImage)]);
  paths.forEach((src) => { new Image().src = src; });
}

(window.requestIdleCallback ?? ((fn) => setTimeout(fn, 500)))(preloadCardArt);
