// Registra o service worker (jogo sem internet) e avisa quando há versão nova.
// O aviso fica na tela inicial: quem está no meio de uma partida só o vê ao
// terminar, então atualizar nunca interrompe um jogo.

export function setupUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const banner = document.getElementById('update-banner');
  // Só recarrega depois que o aluno pede: na primeira visita o service worker
  // também assume a página (controllerchange), e isso não pode reiniciar o jogo.
  let updateRequested = false;

  const offer = (worker) => {
    banner.hidden = false;
    banner.querySelector('button').onclick = () => {
      updateRequested = true;
      worker.postMessage('skip-waiting');
    };
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!updateRequested) return;
    updateRequested = false;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('sw.js');
      // Na primeira visita não há versão antiga: nada a oferecer.
      if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
        });
      });
    } catch {
      // Sem service worker o jogo funciona igual, só não fica disponível offline.
    }
  });
}
