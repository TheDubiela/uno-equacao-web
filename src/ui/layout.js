// Geometria da mesa: leques, lugares dos bots e cartas tortas no descarte.
// Funções puras; o CSS transforma esses números em posição e rotação.

/** A partir desta quantidade, a mão vira uma fileira com rolagem lateral. */
export const HAND_SCROLL_FROM = 13;
const BACKS_SHOWN = 5;
const BACK_FAN_DEG = 40;
const DISCARD_TILT_DEG = 14;

/** Posição de cada carta no leque, de −0,5 (esquerda) a 0,5 (direita). */
const spread = (count) => Array.from({ length: count }, (_, i) => (count === 1 ? 0 : i / (count - 1) - 0.5));

export function handFan(count) {
  const scroll = count >= HAND_SCROLL_FROM;
  return { scroll, positions: scroll ? Array(count).fill(0) : spread(count) };
}

/** Ângulos dos versos desenhados no lugar de um bot. */
export function backFan(count) {
  return spread(Math.min(count, BACKS_SHOWN)).map((t) => Math.round(t * BACK_FAN_DEG));
}

/** Lugares dos bots em sentido horário: quem joga depois de você senta à esquerda. */
export function seatSlots(botCount) {
  const slots = { 1: ['top'], 2: ['top-left', 'top-right'], 3: ['left', 'top', 'right'] };
  return slots[botCount];
}

/** Inclinação de uma carta no descarte, sempre a mesma para a mesma carta. */
export function discardTilt(cardId) {
  let hash = 0;
  for (const ch of cardId) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return (hash % (2 * DISCARD_TILT_DEG + 1)) - DISCARD_TILT_DEG;
}
