// Visual das cartas: arte das cartas físicas ou desenho simples (cor e texto).
// A escolha vale na tela inicial e no Menu da partida, e fica salva no aparelho.

const STORAGE_KEY = 'uno-equacao:card-style';
const STYLES = ['art', 'simple'];

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return STYLES.includes(saved) ? saved : 'art';
  } catch {
    return 'art';
  }
}

function save(style) {
  try {
    localStorage.setItem(STORAGE_KEY, style);
  } catch {
    // Sem armazenamento (modo privado etc.): a escolha vale só nesta visita.
  }
}

export function setupCardStyle() {
  const radios = [...document.querySelectorAll('input[name="card-style"]')];
  const menuToggle = document.getElementById('simple-cards');

  function apply(style) {
    document.body.classList.toggle('cards-simple', style === 'simple');
    radios.forEach((radio) => { radio.checked = radio.value === style; });
    menuToggle.checked = style === 'simple';
    save(style);
  }

  radios.forEach((radio) => radio.addEventListener('change', () => apply(radio.value)));
  menuToggle.addEventListener('change', () => apply(menuToggle.checked ? 'simple' : 'art'));
  apply(load());
}
