// Preferências do jogador, escolhidas na tela inicial e no Menu e salvas no aparelho.

const PREFIX = 'uno-equacao:';

function load(key, values, fallback) {
  try {
    const saved = localStorage.getItem(PREFIX + key);
    return values.includes(saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // Sem armazenamento (modo privado etc.): a escolha vale só nesta visita.
  }
}

/**
 * Liga uma preferência aos controles marcados com data-pref="<key>":
 * botões de opção (radio) usam o próprio value; caixas de marcar valem `checkedValue`.
 */
function bindPreference({ key, values, fallback, checkedValue, onChange = () => {} }) {
  const inputs = [...document.querySelectorAll(`input[data-pref="${key}"]`)];
  const uncheckedValue = values.find((v) => v !== checkedValue);
  let current;

  const valueOf = (input) => {
    if (input.type === 'radio') return input.value;
    return input.checked ? checkedValue : uncheckedValue;
  };

  function apply(value) {
    current = value;
    for (const input of inputs) {
      input.checked = input.type === 'radio' ? input.value === value : value === checkedValue;
    }
    save(key, value);
    onChange(value);
  }

  inputs.forEach((input) => input.addEventListener('change', () => apply(valueOf(input))));
  apply(load(key, values, fallback));
  return () => current;
}

export function setupPreferences() {
  bindPreference({
    key: 'card-style',
    values: ['art', 'simple'],
    fallback: 'art',
    checkedValue: 'simple',
    onChange: (style) => document.body.classList.toggle('cards-simple', style === 'simple'),
  });
  const showSteps = bindPreference({ key: 'show-steps', values: ['on', 'off'], fallback: 'on', checkedValue: 'on' });
  return { showSteps: () => showSteps() === 'on' };
}
