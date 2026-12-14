// Service worker: guarda os arquivos do jogo na primeira visita para funcionar
// sem internet. A lista e a versão abaixo são geradas por scripts/build-offline.js.
// Os PDFs para imprimir não são guardados: precisam de internet.

// <offline-files>
const VERSION = 'bcf4c98c66';
const FILES = [
  "./",
  "./assets/cards/A/m1.webp",
  "./assets/cards/A/m2.webp",
  "./assets/cards/A/m4.webp",
  "./assets/cards/A/m5.webp",
  "./assets/cards/A/p1.webp",
  "./assets/cards/A/p2.webp",
  "./assets/cards/A/p4.webp",
  "./assets/cards/A/p5.webp",
  "./assets/cards/B/m1.webp",
  "./assets/cards/B/m10.webp",
  "./assets/cards/B/m16.webp",
  "./assets/cards/B/m2.webp",
  "./assets/cards/B/m20.webp",
  "./assets/cards/B/m4.webp",
  "./assets/cards/B/m5.webp",
  "./assets/cards/B/m8.webp",
  "./assets/cards/B/p1.webp",
  "./assets/cards/B/p10.webp",
  "./assets/cards/B/p16.webp",
  "./assets/cards/B/p2.webp",
  "./assets/cards/B/p20.webp",
  "./assets/cards/B/p4.webp",
  "./assets/cards/B/p5.webp",
  "./assets/cards/B/p8.webp",
  "./assets/cards/C/m1.webp",
  "./assets/cards/C/m10.webp",
  "./assets/cards/C/m16.webp",
  "./assets/cards/C/m16_5.webp",
  "./assets/cards/C/m1_2.webp",
  "./assets/cards/C/m1_4.webp",
  "./assets/cards/C/m1_5.webp",
  "./assets/cards/C/m2.webp",
  "./assets/cards/C/m20.webp",
  "./assets/cards/C/m2_5.webp",
  "./assets/cards/C/m4.webp",
  "./assets/cards/C/m4_5.webp",
  "./assets/cards/C/m5.webp",
  "./assets/cards/C/m5_2.webp",
  "./assets/cards/C/m5_4.webp",
  "./assets/cards/C/m8.webp",
  "./assets/cards/C/m8_5.webp",
  "./assets/cards/C/p1.webp",
  "./assets/cards/C/p10.webp",
  "./assets/cards/C/p16.webp",
  "./assets/cards/C/p16_5.webp",
  "./assets/cards/C/p1_2.webp",
  "./assets/cards/C/p1_4.webp",
  "./assets/cards/C/p1_5.webp",
  "./assets/cards/C/p2.webp",
  "./assets/cards/C/p20.webp",
  "./assets/cards/C/p2_5.webp",
  "./assets/cards/C/p4.webp",
  "./assets/cards/C/p4_5.webp",
  "./assets/cards/C/p5.webp",
  "./assets/cards/C/p5_2.webp",
  "./assets/cards/C/p5_4.webp",
  "./assets/cards/C/p8.webp",
  "./assets/cards/C/p8_5.webp",
  "./assets/cards/D/draw2.webp",
  "./assets/cards/D/invert.webp",
  "./assets/cards/D/reverse.webp",
  "./assets/cards/D/skip.webp",
  "./assets/cards/backs/A.webp",
  "./assets/cards/backs/B.webp",
  "./assets/cards/backs/C.webp",
  "./assets/cards/backs/D.webp",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./index.html",
  "./manifest.webmanifest",
  "./src/bots/bot.js",
  "./src/bots/difficulty.js",
  "./src/bots/hand.js",
  "./src/bots/reactions.js",
  "./src/bots/self-play.js",
  "./src/engine/decks.js",
  "./src/engine/fraction.js",
  "./src/engine/game.js",
  "./src/engine/rng.js",
  "./src/learning/notation.js",
  "./src/learning/stats.js",
  "./src/learning/steps.js",
  "./src/ui/animations.js",
  "./src/ui/app.js",
  "./src/ui/card-images.js",
  "./src/ui/cards-view.js",
  "./src/ui/dialogs.js",
  "./src/ui/feedback.js",
  "./src/ui/format.js",
  "./src/ui/hand-view.js",
  "./src/ui/history.js",
  "./src/ui/layout.js",
  "./src/ui/learning-view.js",
  "./src/ui/preferences.js",
  "./src/ui/render.js",
  "./src/ui/styles.css",
  "./src/ui/table-view.js",
  "./src/ui/updates.js",
  "./src/version.js"
];
// </offline-files>

const CACHE = `uno-equacao-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('uno-equacao-') && name !== CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

// O aluno escolhe a hora de atualizar (aviso na tela inicial).
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request, { ignoreSearch: true })
      ?? (request.mode === 'navigate' ? await cache.match('./') : undefined);
    return cached ?? fetch(request);
  })());
});
