// Histórico de partidas salvo no aparelho (localStorage), do mais antigo ao mais recente.
// Sem armazenamento disponível o jogo funciona igual, só não guarda o progresso.

const STORAGE_KEY = 'uno-equacao:history';
const MAX_RECORDS = 50;

const isRecord = (r) => r && typeof r === 'object'
  && typeof r.finished === 'boolean' && Number.isFinite(r.solved) && Number.isFinite(r.wrong);

export function loadHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(data) ? data.filter(isRecord) : [];
  } catch {
    return [];
  }
}

export function addToHistory(record) {
  const history = [...loadHistory(), record].slice(-MAX_RECORDS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Sem armazenamento: o progresso não fica salvo.
  }
  return history;
}

export function clearHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nada a apagar.
  }
}
