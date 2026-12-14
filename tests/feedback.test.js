import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedbackMailto, FEEDBACK_EMAIL } from '../src/ui/feedback.js';

const decode = (url) => Object.fromEntries(new URL(url).searchParams);

test('monta o e-mail com tipo no assunto, mensagem e versão do jogo', () => {
  const url = feedbackMailto({ kind: 'Sugestão', message: 'Poderia ter modo cronometrado & ranking?', version: 'abc123' });
  assert.ok(url.startsWith(`mailto:${FEEDBACK_EMAIL}?`));
  const { subject, body } = decode(url.replace('mailto:', 'mailto://x/'));
  assert.equal(subject, 'Uno-Equação: Sugestão');
  assert.match(body, /^Poderia ter modo cronometrado & ranking\?/);
  assert.match(body, /versão abc123/);
});

test('espaços sobrando na mensagem são removidos', () => {
  const { body } = decode(feedbackMailto({ kind: 'Problema', message: '  travou  \n', version: 'v' }).replace('mailto:', 'mailto://x/'));
  assert.match(body, /^travou\n/);
});
