# Plan: Marco 1 — Partida básica

**Source PRD**: `.claude/prds/uno-equacao-web.prd.md`
**Selected Milestone**: 1 — Partida básica
**Complexity**: Medium

## Summary
O aluno abre o jogo no navegador, escolhe 2 ou 3 bots e a dificuldade, e joga uma partida inteira usando Resolver, Trocar (com combo) e Comprar, até alguém ficar sem cartas verdes. As regras ficam num motor de jogo puro, separado da interface, para que o modo online (marco 5) reaproveite o mesmo motor sem reescrita.

## Requirements Restatement
- Preparação conforme `docs/regras.md` §2, mas o Monte de Ação tem só cartas azuis e vermelhas (as roxas entram no marco 2).
- Jogadas da vez: Resolver, Trocar (com combo opcional) e Comprar (verde ou de ação).
- Descarte errado: carta volta e o jogador compra 1 verde (§6). Incluído já aqui porque sem isso o aluno pode acertar no chute, o que anula o objetivo do jogo.
- Montes vazios são reembaralhados (§7), porque partidas longas esgotam o Monte Verde.
- Vence quem fica sem cartas verdes primeiro.
- Bots com os 3 níveis de dificuldade nos itens que já existem neste marco: tempo para jogar, chance de errar e uso de Trocar para combo (§9).
- Cartas verdes mostram fração e decimal (§8).
- **Fica para o marco 2**: cartas roxas, interrupção "Equação!", "Última!" e limite de tempo opcional.

## Constraints
- Sem dependências de npm: a instalação de pacotes está bloqueada neste ambiente e o jogo deve rodar direto no GitHub Pages. Usamos JavaScript moderno com ES modules no navegador e o executor de testes embutido do Node 22 (`node --test`).
- Sem etapa de build: os arquivos em `src/` são servidos como estão.

## Patterns to Mirror
O repositório só tem documentação; não existe código para usar como modelo. Os padrões abaixo são definidos neste marco e passam a valer para os próximos:

| Category | Source | Pattern |
|---|---|---|
| Naming | — (novo) | Arquivos em kebab-case (`game-state.js`); funções e variáveis em camelCase; identificadores em inglês, textos da interface em português |
| Errors | — (novo) | O motor nunca lança exceção por jogada inválida: `applyAction` devolve `{ ok: false, reason }` e o estado não muda. Exceções só para erro de programação |
| Data | — (novo) | Estado do jogo é um objeto simples serializável em JSON; toda mudança passa por `applyAction(state, action)`, que devolve um novo estado. Sorteio com gerador pseudoaleatório com semente, guardado no estado |
| Tests | — (novo) | `tests/*.test.js` com `node:test` e `node:assert/strict`; um teste por regra de `docs/regras.md`, citando a seção |

## Files to Change
| File | Action | Why |
|---|---|---|
| `src/engine/fraction.js` | CREATE | Frações exatas (soma, sinal, igualdade, formatação "5/2" e "2,50"), sem ponto flutuante |
| `src/engine/decks.js` | CREATE | Composição exata dos baralhos A, B e C (§1) |
| `src/engine/rng.js` | CREATE | Gerador pseudoaleatório com semente e embaralhamento |
| `src/engine/game.js` | CREATE | `createGame(options)`, `applyAction(state, action)`, `legalActions(state, playerId)`, `solution(state)`, regras de fim de jogo e reembaralho |
| `src/bots/bot.js` | CREATE | Decide a próxima ação de um bot a partir do estado e da dificuldade (sem tempo; o tempo fica na interface) |
| `src/bots/difficulty.js` | CREATE | Parâmetros dos 3 níveis (§9) |
| `src/ui/app.js` | CREATE | Liga motor, bots e tela; agenda as jogadas dos bots com o tempo da dificuldade |
| `src/ui/render.js` | CREATE | Desenha mesa, mãos, montes e mensagens a partir do estado |
| `src/ui/styles.css` | CREATE | Layout responsivo, cores dos baralhos iguais às cartas físicas |
| `index.html` | CREATE | Tela inicial (número de bots, dificuldade) e área do jogo |
| `tests/fraction.test.js` | CREATE | Testes das frações |
| `tests/decks.test.js` | CREATE | Contagem e valores dos baralhos; toda combinação a×b tem solução no verde |
| `tests/game.test.js` | CREATE | Preparação, Resolver, Trocar, combo, Comprar, erro, reembaralho, vitória |
| `tests/bot.test.js` | CREATE | Bot só escolhe ações legais; 1.000 partidas só de bots terminam |
| `scripts/simulate.js` | CREATE | Roda N partidas só de bots e imprime duração média, para conferir o tempo de partida do PRD |
| `package.json` | CREATE | Só `"type": "module"` e os scripts `test` e `simulate` (sem dependências) |
| `README.md` | UPDATE | Como rodar localmente e rodar os testes |
| `.claude/prds/uno-equacao-web.prd.md` | UPDATE | Marco 1 → in-progress, link para este plano |

## Tasks
Implementação test-first (skill `tdd-workflow`): para cada tarefa, escrever o teste, vê-lo falhar, implementar, vê-lo passar.

### Task 1: Base do projeto
- **Action**: criar `package.json`, estrutura de pastas e um teste vazio que roda.
- **Validate**: `node --test` sai com código 0.

### Task 2: Frações
- **Action**: `Fraction` imutável com numerador/denominador inteiros simplificados; `fromDivision(-b, a)`, `neg`, `equals`, `toFractionString`, `toDecimalString` (vírgula, 2 casas).
- **Validate**: `node --test tests/fraction.test.js` — inclui −16/5 → "−16/5" e "−3,20"; 4 → "4".

### Task 3: Baralhos
- **Action**: listas exatas de §1 com ids únicos por carta (`A-01`, `C-37`…).
- **Validate**: `node --test tests/decks.test.js` — 16/24/40 cartas; para todo par a×b, −b/a existe no verde.

### Task 4: Preparação e estado
- **Action**: `createGame({ players, seed })` com equação inicial, Monte de Ação, Monte Verde, 5 verdes + 3 de ação por jogador, primeiro jogador sorteado.
- **Validate**: testes de contagem total de cartas (nenhuma criada ou perdida) e mesma semente = mesma partida.

### Task 5: Jogadas
- **Action**: `applyAction` para `resolve`, `swap` (com `comboCardId` opcional) e `draw` (`pile: "green" | "action"`); erro de descarte aplica punição; avança a vez; detecta vencedor; reembaralha montes vazios.
- **Validate**: `node --test tests/game.test.js`, com um teste por regra citando a seção de `docs/regras.md`; invariante de contagem de cartas checada após cada ação.

### Task 6: Bots
- **Action**: `chooseAction(state, botId, difficulty, rng)` usando os parâmetros de §9 que existem neste marco (chance de erro, uso de combo).
- **Validate**: `node --test tests/bot.test.js` e `node scripts/simulate.js 1000` — todas as partidas terminam; imprime média de jogadas.

### Task 7: Interface
- **Action**: tela inicial, mesa com a equação em destaque, mão do aluno (verdes com fração e decimal, azuis e vermelhas), botões das jogadas, mensagens dos bots, tela de vitória/derrota. Bots jogam com atraso conforme dificuldade.
- **Validate**: abrir `index.html` num servidor estático, jogar uma partida até o fim no celular e no computador; verificar no console do navegador que não há erros.

### Task 8: Documentação
- **Action**: atualizar README (como jogar, como rodar testes) e marcar o marco no PRD.
- **Validate**: links do README abrem os arquivos corretos.

## Validation
```bash
node --test                      # todos os testes
node scripts/simulate.js 1000    # partidas só de bots terminam; média de jogadas
python3 -m http.server 8000      # servir e jogar manualmente em http://localhost:8000
```

## Risks
| Risk | Likelihood | Mitigation |
|---|---|---|
| Erros de arredondamento ao comparar soluções | Média | Frações exatas com inteiros, nunca `Number` com casas decimais |
| Partida trava (ninguém consegue jogar e montes vazios) | Baixa | Comprar sempre é legal; reembaralho; teste de 1.000 partidas |
| Motor misturado com a interface dificulta o online | Média | Motor sem acesso a DOM nem relógio; ações serializáveis; revisão no fim do marco |
| Interface pesada para celular | Baixa | Sem bibliotecas; CSS responsivo; testar em tela pequena |
| Combo e Trocar confusos para o aluno | Média | Ao escolher Trocar, a interface mostra a nova equação antes de confirmar |

## Acceptance
- [ ] All tasks complete
- [ ] `node --test` passa
- [ ] 1.000 partidas simuladas terminam
- [ ] Uma partida manual completa no celular, sem erros no console
- [ ] Motor de jogo não importa nada de `src/ui/`
