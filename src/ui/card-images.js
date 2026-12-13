// Caminho da imagem de cada carta (arte das cartas físicas, em assets/cards/).
// Cartas de mesmo valor compartilham o arquivo. Os arquivos são gerados por
// scripts/build-card-images.py a partir dos PDFs de material/.

const BASE = 'assets/cards';

const signed = (n) => (n < 0 ? `m${-n}` : `p${n}`);

export function cardImage(card) {
  switch (card.color) {
    case 'A':
    case 'B':
      return `${BASE}/${card.color}/${signed(card.value)}.webp`;
    case 'C': {
      const { n, d } = card.value;
      return `${BASE}/C/${signed(n)}${d === 1 ? '' : `_${d}`}.webp`;
    }
    case 'D':
      return `${BASE}/D/${card.kind}.webp`;
    default:
      throw new Error(`cor de carta desconhecida: ${card.color}`);
  }
}

export function backImage(color) {
  return `${BASE}/backs/${color}.webp`;
}
