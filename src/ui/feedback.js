// Sugestões e problemas enviados pelo aluno. Sem servidor: o jogo abre o app de
// e-mail do aparelho com a mensagem pronta, e quem envia é a própria pessoa.

export const FEEDBACK_EMAIL = 'dubielajv@gmail.com';

/** Link mailto: com assunto e corpo já preenchidos. */
export function feedbackMailto({ kind, message, version }) {
  const subject = `Uno-Equação: ${kind}`;
  const body = `${message.trim()}\n\n— Enviado pelo Uno-Equação (versão ${version})`;
  const params = new URLSearchParams({ subject, body }).toString().replace(/\+/g, '%20');
  return `mailto:${FEEDBACK_EMAIL}?${params}`;
}
