// O service worker guarda os arquivos do jogo para funcionar sem internet.
// Este teste falha se a lista em sw.js ou a versão em src/version.js estiverem
// desatualizadas: rode `npm run build:offline` antes de publicar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { offlineFiles, offlineVersion, swBlock, versionModule } from '../scripts/build-offline.js';

const files = offlineFiles();

test('a lista inclui o necessário para jogar', () => {
  for (const file of ['./', './index.html', './manifest.webmanifest', './src/ui/app.js', './src/engine/game.js',
    './src/ui/styles.css', './assets/cards/backs/C.webp', './assets/icons/icon-192.png', './src/version.js']) {
    assert.ok(files.includes(file), `falta ${file}`);
  }
});

test('a lista deixa de fora PDFs, testes, documentação e o próprio service worker', () => {
  const blocked = /material\/|tests\/|docs\/|scripts\/|\.claude\/|\.pdf$|\/sw\.js$|\.md$/;
  assert.deepEqual(files.filter((f) => blocked.test(f)), []);
});

test('a versão muda quando um arquivo do jogo muda', () => {
  const read = (file) => `conteúdo de ${file}`;
  const changed = (file) => (file === './src/engine/game.js' ? 'outro conteúdo' : read(file));
  assert.notEqual(offlineVersion(files, read), offlineVersion(files, changed));
});

test('sw.js e src/version.js estão atualizados (rode npm run build:offline)', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes(swBlock()), 'lista desatualizada em sw.js');
  const version = readFileSync(new URL('../src/version.js', import.meta.url), 'utf8');
  assert.equal(version, versionModule());
});
