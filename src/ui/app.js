// Liga o motor, os bots e a tela. É a única parte que conhece o DOM e o relógio.

import { createGame, applyAction, currentPlayer } from '../engine/game.js';
import { chooseAction } from '../bots/bot.js';
import { DIFFICULTIES, pickDelay } from '../bots/difficulty.js';
import { renderGame } from './render.js';
import { describeEvent } from './format.js';

const HUMAN = { id: 'voce', name: 'Você', isBot: false };
const BOT_NAMES = ['Bot Ana', 'Bot Beto', 'Bot Caio'];
const browserRandom = { next: Math.random };

const setupScreen = document.getElementById('setup');
const gameScreen = document.getElementById('game');

const session = {
  state: null,
  difficulty: null,
  selectedSwapId: null,
  log: [],
  botTimer: null,
};

function startGame(botCount, difficultyId) {
  clearTimeout(session.botTimer);
  const bots = BOT_NAMES.slice(0, botCount).map((name, i) => ({ id: `bot${i + 1}`, name, isBot: true }));
  session.state = createGame({ players: [HUMAN, ...bots], seed: Date.now() });
  session.difficulty = DIFFICULTIES[difficultyId];
  session.selectedSwapId = null;
  session.log = [`Partida começou. ${currentPlayer(session.state).name} começa.`];
  setupScreen.hidden = true;
  gameScreen.hidden = false;
  update();
}

function showSetup() {
  clearTimeout(session.botTimer);
  gameScreen.hidden = true;
  setupScreen.hidden = false;
}

function dispatch(action) {
  const result = applyAction(session.state, action);
  if (!result.ok) return;
  session.state = result.state;
  session.selectedSwapId = null;
  session.log.push(...result.events.map((event) => describeEvent(event, playerNames())).filter(Boolean));
  update();
}

function update() {
  renderGame(gameScreen, {
    state: session.state,
    humanId: HUMAN.id,
    difficultyLabel: session.difficulty.label,
    selectedSwapId: session.selectedSwapId,
    log: session.log,
  });
  scheduleBotTurn();
}

function scheduleBotTurn() {
  clearTimeout(session.botTimer);
  const { state, difficulty } = session;
  if (state.winner || !currentPlayer(state).isBot) return;
  session.botTimer = setTimeout(() => {
    dispatch(chooseAction(state, currentPlayer(state).id, difficulty, browserRandom));
  }, pickDelay(difficulty.thinkMs));
}

function playerNames() {
  return Object.fromEntries(session.state.players.map((p) => [p.id, p.name]));
}

const HANDLERS = {
  'play-green': (cardId) => (session.selectedSwapId
    ? dispatch({ type: 'swap', playerId: HUMAN.id, cardId: session.selectedSwapId, comboCardId: cardId })
    : dispatch({ type: 'resolve', playerId: HUMAN.id, cardId })),
  'select-swap': (cardId) => {
    session.selectedSwapId = session.selectedSwapId === cardId ? null : cardId;
    update();
  },
  'swap-confirm': () => dispatch({ type: 'swap', playerId: HUMAN.id, cardId: session.selectedSwapId }),
  'swap-cancel': () => {
    session.selectedSwapId = null;
    update();
  },
  draw: (_cardId, button) => dispatch({ type: 'draw', playerId: HUMAN.id, pile: button.dataset.pile }),
  'new-game': showSetup,
};

gameScreen.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  HANDLERS[button.dataset.action]?.(button.dataset.card, button);
});

document.getElementById('setup-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  startGame(Number(form.get('bots')), form.get('difficulty'));
});
