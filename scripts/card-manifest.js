// Imprime, em JSON, o arquivo de imagem de cada carta na ordem dos baralhos
// (a mesma ordem das cartas nos PDFs de material/). Usado por
// build-card-images.py, para que o nome dos arquivos tenha uma única fonte.

import { blueDeck, redDeck, greenDeck, purpleDeck } from '../src/engine/decks.js';
import { cardImage, backImage } from '../src/ui/card-images.js';
import { toFractionString } from '../src/engine/fraction.js';

const label = (card) => (card.color === 'C' ? toFractionString(card.value) : card.kind ?? String(card.value));

const decks = { A: blueDeck(), B: redDeck(), C: greenDeck(), D: purpleDeck() };
const manifest = Object.fromEntries(
  Object.entries(decks).map(([color, cards]) => [color, {
    back: backImage(color),
    cards: cards.map((card) => ({ path: cardImage(card), label: label(card) })),
  }]),
);
console.log(JSON.stringify(manifest, null, 2));
