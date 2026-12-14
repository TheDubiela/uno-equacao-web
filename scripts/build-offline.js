// Gera a lista de arquivos que o service worker guarda para o jogo funcionar
// sem internet, e a versão (calculada pelo conteúdo desses arquivos).
//
// Uso: npm run build:offline   (atualiza sw.js e src/version.js)
// Rode sempre que mudar algum arquivo do jogo; o teste tests/offline-files.test.js avisa se esquecer.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ENTRY_FILES = ['index.html', 'manifest.webmanifest'];
const FOLDERS = ['src', 'assets/cards', 'assets/icons'];
/** Gerado a partir da versão: não pode entrar no cálculo dela. */
const VERSION_FILE = './src/version.js';
const BEGIN = '// <offline-files>';
const END = '// </offline-files>';

function walk(folder) {
  return readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** Caminhos relativos ao jogo, como o service worker pede ao servidor. */
export function offlineFiles() {
  const files = [...ENTRY_FILES, ...FOLDERS.flatMap(walk)].map((path) => `./${path}`).sort();
  return ['./', ...files];
}

const readFromDisk = (file) => readFileSync(join(ROOT, file));

/** Muda sempre que algum arquivo guardado muda. */
export function offlineVersion(files = offlineFiles(), read = readFromDisk) {
  const hash = createHash('sha256');
  for (const file of files.filter((f) => f !== './' && f !== VERSION_FILE)) {
    hash.update(file).update('\0').update(read(file)).update('\0');
  }
  return hash.digest('hex').slice(0, 10);
}

/** Trecho de sw.js entre os marcadores. */
export function swBlock() {
  return [
    BEGIN,
    `const VERSION = '${offlineVersion()}';`,
    `const FILES = ${JSON.stringify(offlineFiles(), null, 2)};`,
    END,
  ].join('\n');
}

export function versionModule() {
  return `// Gerado por scripts/build-offline.js. Não edite à mão.\nexport const VERSION = '${offlineVersion()}';\n`;
}

function main() {
  // version.js entra na lista, mas não na versão: pode ser escrito antes do sw.js.
  writeFileSync(join(ROOT, VERSION_FILE), versionModule());
  const swPath = join(ROOT, 'sw.js');
  const sw = readFileSync(swPath, 'utf8');
  const start = sw.indexOf(BEGIN);
  const end = sw.indexOf(END) + END.length;
  writeFileSync(swPath, sw.slice(0, start) + swBlock() + sw.slice(end));
  console.log(`versão ${offlineVersion()}, ${offlineFiles().length} arquivos`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
