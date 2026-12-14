// Movimento das cartas depois de cada jogada. O estado já mudou: aqui só se anima
// a tela nova a partir das posições antigas (técnica FLIP), sem atrasar o jogo.
// Usa as propriedades `translate` e `scale`, que se somam à rotação das cartas.

import { backImage } from './card-images.js';

const DURATION_MS = 380;
const BUBBLE_MS = 1400;
const MAX_GHOSTS = 3;
const GHOST_STAGGER_MS = 70;
const EASING = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
const BUBBLE_HALF_WIDTH_PX = 50;

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Posição de cada carta na tela antes de redesenhar. */
export function captureLayout(root) {
  const rects = new Map();
  for (const el of root.querySelectorAll('[data-flip]')) rects.set(el.dataset.flip, el.getBoundingClientRect());
  return rects;
}

/** Anima a tela recém-desenhada a partir das posições de antes e dos eventos da jogada. */
export function animateChanges(root, before, events, humanId) {
  if (reduceMotion()) return;
  const places = placesOn(root);
  const origins = originsFor(events, humanId, places);
  for (const el of root.querySelectorAll('[data-flip]')) {
    const id = el.dataset.flip;
    const from = before.get(id) ?? (el.closest('.hand') ? origins.handDraw : origins.byCard.get(id));
    if (from) flyFrom(el, from);
  }
  origins.ghosts.forEach((ghost, i) => flyBack(ghost, i * GHOST_STAGGER_MS));
  origins.bubbles.forEach(showBubble);
  origins.mistakes.forEach((cardId) => shake(root.querySelector(`.hand [data-flip="${cardId}"]`)));
}

function placesOn(root) {
  const rectOf = (selector) => root.querySelector(selector)?.getBoundingClientRect() ?? null;
  return {
    seat: (playerId) => rectOf(`[data-seat="${playerId}"]`),
    pile: (pile) => rectOf(`[data-source="${pile}"] .stack__cards`),
  };
}

/** De onde vem cada carta nova, e quais efeitos extras a jogada pede. */
function originsFor(events, humanId, places) {
  const result = { byCard: new Map(), handDraw: null, ghosts: [], bubbles: [], mistakes: [] };
  const fromPlayer = (playerId) => (playerId === humanId ? null : places.seat(playerId));

  for (const e of events) {
    if (e.card && ['resolved', 'claimed', 'swapped'].includes(e.type)) {
      const seat = fromPlayer(e.playerId);
      if (seat) result.byCard.set(e.card.id, seat);
    }
    if ((e.type === 'resolved' || e.type === 'claimed') && !e.correct && e.playerId === humanId) {
      result.mistakes.push(e.card.id);
    }
    if (e.type === 'claimed' && e.correct) result.bubbles.push({ at: places.seat(e.playerId), text: 'Equação!' });
    if (e.type === 'announced-last' && e.playerId === humanId) result.bubbles.push({ at: places.seat(humanId), text: 'Última!' });

    const drawn = drawOf(e);
    if (!drawn) continue;
    if (drawn.playerId === humanId) {
      result.handDraw = places.pile(drawn.pile);
    } else {
      for (let i = 0; i < Math.min(drawn.amount, MAX_GHOSTS); i++) {
        result.ghosts.push({ color: drawn.pile === 'green' ? 'C' : 'A', from: places.pile(drawn.pile), to: places.seat(drawn.playerId) });
      }
    }
  }
  return result;
}

/** Compras normais, punições e denúncias, todas no mesmo formato. */
function drawOf(e) {
  if (e.type === 'drew') return { playerId: e.playerId, pile: e.pile, amount: e.amount };
  if (e.type === 'penalty') return { playerId: e.playerId, pile: 'green', amount: e.amount };
  if (e.type === 'denounced') return { playerId: e.targetId, pile: 'green', amount: e.amount };
  return null;
}

function flyFrom(el, from) {
  const to = el.getBoundingClientRect();
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  if (Math.hypot(dx, dy) < 2) return;
  const scale = to.width ? from.width / to.width : 1;
  el.animate(
    [{ translate: `${dx}px ${dy}px`, scale: `${scale}` }, { translate: '0 0', scale: '1' }],
    { duration: DURATION_MS, easing: EASING },
  );
}

/** Verso que voa do monte até o lugar de um bot. */
function flyBack({ color, from, to }, delay) {
  if (!from || !to) return;
  const ghost = document.createElement('span');
  ghost.className = `back back--${color} flying`;
  ghost.innerHTML = `<img src="${backImage(color)}" alt="">`;
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px` });
  document.body.append(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  ghost.animate(
    [{ translate: '0 0', scale: '1', opacity: 1 }, { translate: `${dx}px ${dy}px`, scale: '0.5', opacity: 0.2 }],
    { duration: DURATION_MS, delay, easing: EASING, fill: 'backwards' },
  ).finished.finally(() => ghost.remove());
}

/** Balão de fala rápido ("Equação!", "Última!") sobre o lugar de quem falou. */
function showBubble({ at, text }) {
  if (!at) return;
  const bubble = document.createElement('span');
  bubble.className = 'bubble flying';
  bubble.textContent = text;
  const center = at.left + at.width / 2;
  const left = Math.min(Math.max(center, BUBBLE_HALF_WIDTH_PX), window.innerWidth - BUBBLE_HALF_WIDTH_PX);
  Object.assign(bubble.style, { left: `${left}px`, top: `${at.top - 6}px`, translate: '-50% 0' });
  document.body.append(bubble);
  bubble.animate(
    [{ opacity: 0, scale: '0.6' }, { opacity: 1, scale: '1', offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
    { duration: BUBBLE_MS, easing: 'ease-out' },
  ).finished.finally(() => bubble.remove());
}

/** Carta errada balança na mão antes de ficar parada. */
function shake(el) {
  el?.animate(
    [{ translate: '0 0' }, { translate: '-8px 0' }, { translate: '8px 0' }, { translate: '-5px 0' }, { translate: '0 0' }],
    { duration: 360, easing: 'ease-in-out' },
  );
}
