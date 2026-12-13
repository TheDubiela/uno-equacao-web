// Diálogos do menu (Menu, Regras, Baixar cartas). Avisa quando o primeiro
// diálogo abre e quando o último fecha, para a partida pausar e retomar.

/** `onOpen(id)` roda antes de mostrar o diálogo, para preencher o conteúdo. */
export function setupDialogs({ onFirstOpen, onAllClosed, onOpen = () => {} }) {
  const dialogs = [...document.querySelectorAll('dialog')];
  const anyOpen = () => dialogs.some((d) => d.open);

  function open(id) {
    const dialog = document.getElementById(id);
    if (!dialog || dialog.open) return;
    if (!anyOpen()) onFirstOpen();
    onOpen(id);
    dialog.showModal();
  }

  function closeAll() {
    dialogs.filter((d) => d.open).forEach((d) => d.close());
  }

  for (const dialog of dialogs) {
    dialog.addEventListener('close', () => {
      if (!anyOpen()) onAllClosed();
    });
  }

  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open]');
    if (opener) open(opener.dataset.open);
    const closer = event.target.closest('[data-close]');
    if (closer) closer.closest('dialog')?.close();
  });

  return { open, closeAll };
}
