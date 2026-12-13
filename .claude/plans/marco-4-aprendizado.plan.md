# Plan: Marco 4 — Aprendizado

**Source PRD**: `.claude/prds/uno-equacao-web.prd.md`
**Selected Milestone**: 4 — Aprendizado
**Complexity**: Medium

## Summary
O jogo passa a ensinar, não só a conferir. Quando o aluno descarta uma carta verde errada, a partida pausa e mostra a resolução passo a passo daquela equação, junto com a conferência da carta que ele jogou. No fim da partida, o aluno vê as estatísticas dela (equações resolvidas, acertos, tempo). As partidas ficam guardadas no aparelho, e uma tela "Meu progresso" mostra a evolução entre elas. Isso também cria os contadores locais que o PRD usa como métricas de sucesso.

## Requirements Restatement
- **Passo a passo ao errar** (PRD, marco 4 e risco "aluno joga no chute"): toda vez que o aluno erra um descarte, seja na própria vez, num combo ou num "Equação!", ele vê como resolver a equação que estava na mesa.
- **Estatísticas da partida** (PRD, marco 4): ao fim, um resumo do desempenho do aluno.
- **Métricas locais** (PRD, Success Metrics): partidas iniciadas e concluídas, equações resolvidas por partida, taxa de acerto ao longo das partidas e duração. Tudo fica no navegador, sem login e sem servidor.

## Decisions taken in this plan
1. **O erro pausa a partida.** Um diálogo "Vamos conferir" abre com o passo a passo, e os bots e o cronômetro param até o aluno tocar em "Entendi". Usa a mesma pausa das Regras. A punição (comprar 1 verde) continua valendo.
2. **O passo a passo segue a forma do manual**, com a equação efetiva da mesa (já com o Inverte Sinal aplicado):
   `2x − 8 = 0` → `2x = 8` → `x = 8 ÷ 2` → `x = 4`.
   Quando a solução é fração, mostra a simplificação e o decimal, como na carta (`x = −10 ÷ 4 = −5/2 = −2,50`). Quando a = 1 ou a = −1, pula o passo da divisão trivial e explica a troca de sinal.
3. **A conferência da carta jogada** aparece antes: "Você jogou 3. Conferindo: 2 · 3 − 8 = −2, e não 0." Isso mostra por que estava errado, não só qual era a resposta.
4. **Uma opção para desligar o passo a passo** fica no Menu e na tela inicial, ligada por padrão e salva no aparelho como o visual das cartas. Com a opção desligada, o erro só aparece no registro, como hoje.
5. **O motor passa a informar a equação no evento de descarte** (`equation: {a, b}` nos eventos `resolved` e `claimed`). A equação de um combo é a nova, depois da troca, e a interface não precisa reconstruí-la.
6. **As estatísticas são calculadas a partir dos eventos da partida** por uma função pura, testada no Node, sem depender da interface.
7. **O histórico fica no `localStorage`**, com as últimas 50 partidas (resumo, não a partida inteira). Se o armazenamento não estiver disponível, o jogo funciona igual, só não guarda o progresso. Sair no meio conta como partida iniciada e não concluída.
8. **"Meu progresso"** (tela inicial e Menu) mostra:
   - total de partidas concluídas e vitórias;
   - taxa de acerto das 5 primeiras partidas comparada com a das 5 mais recentes;
   - uma lista das últimas partidas (data, dificuldade, resultado, acertos e duração);
   - um botão "Apagar progresso", com confirmação.

## Estatísticas da partida (o que o aluno vê no fim)
| Item | Como conta |
|---|---|
| Equações resolvidas | Descartes certos (na vez, no combo e no "Equação!") |
| Acerto | certos ÷ (certos + errados), em % |
| "Equação!" ganhos | Interrupções certas |
| Cartas compradas | Verdes compradas, separando as de punição |
| Duração | Do início até a vitória de alguém |
| Resultado | Vitória ou colocação pelo número de verdes restantes |

## Patterns to Mirror
| Category | Source | Pattern |
|---|---|---|
| Lógica pura | `src/engine/fraction.js`, `src/ui/format.js` | Passo a passo e estatísticas como funções puras em `src/learning/`, com testes no Node |
| Frações | `src/engine/fraction.js` | Usar `fromDivision`, `toFractionString` e `toDecimalString`; nada de números de ponto flutuante |
| Eventos | `src/engine/game.js` `discardGreen` | Novo campo no evento existente, sem novo tipo de evento |
| Diálogos e pausa | `src/ui/dialogs.js` | Novo diálogo `<dialog>` no `index.html`, aberto por `dialogs.open(id)` |
| Preferência salva | `src/ui/card-style.js` | Mesmo padrão de `localStorage` com `try/catch` |

## Files to Change
| File | Action | Why |
|---|---|---|
| `src/engine/game.js` | UPDATE | `equation` nos eventos `resolved` e `claimed` |
| `tests/game.test.js` | UPDATE | Evento traz a equação efetiva, inclusive com sinal invertido e em combo |
| `src/learning/steps.js` | CREATE | `solutionSteps(a, b)` e `checkCard(a, b, x)`: linhas do passo a passo |
| `tests/steps.test.js` | CREATE | Inteiro, fração que simplifica, fração negativa, a = ±1, b = 0 |
| `src/learning/stats.js` | CREATE | `matchStats(events, playerId)` e `progressSummary(history)` |
| `tests/stats.test.js` | CREATE | Contagens a partir de uma lista de eventos; comparação das 5 primeiras com as 5 últimas |
| `src/ui/history.js` | CREATE | Ler, gravar (máximo de 50) e apagar o histórico no `localStorage` |
| `src/ui/app.js` | UPDATE | Guardar os eventos da partida, abrir "Vamos conferir" quando o aluno erra, gravar o histórico no fim ou ao sair |
| `src/ui/render.js` | UPDATE | Estatísticas no diálogo de resultado |
| `index.html` | UPDATE | Diálogos "Vamos conferir" e "Meu progresso"; opção do passo a passo |
| `src/ui/styles.css` | UPDATE | Passo a passo legível no celular; tabela do progresso |
| `README.md`, PRD | UPDATE | Estado do marco |

## Tasks
1. **Equação no evento de descarte** — test-first no motor.
   **Validate**: `node --test`, e a simulação de 1.000 partidas continua com 90 cartas.
2. **Passo a passo** — `solutionSteps` e `checkCard` com frações exatas.
   **Validate**: testes com 2x − 8 = 0, 4x + 10 = 0 (−5/2 = −2,50), −x − 1 = 0, x + 20 = 0 e 2x + 0 = 0.
3. **Estatísticas e progresso** — `matchStats` e `progressSummary`.
   **Validate**: testes com eventos montados à mão, incluindo erros em combo e "Equação!".
4. **Diálogo "Vamos conferir"** — abre quando o aluno erra e pausa a partida; opção para desligar.
   **Validate**: no navegador, descartar uma carta errada de propósito, conferir os passos na tela e que nenhum bot joga até tocar em "Entendi".
5. **Fim de partida e "Meu progresso"** — estatísticas no resultado, histórico salvo, tela de progresso e "Apagar progresso".
   **Validate**: no navegador, jogar 2 partidas, sair de uma terceira no meio, conferir os contadores e que recarregar a página mantém o histórico.
6. **Documentação** — README e PRD.

## Risks
| Risk | Mitigation |
|---|---|
| O diálogo de erro interrompe demais quem joga rápido | Opção para desligar; a punição continua igual |
| Estatísticas erradas por contar eventos de outros jogadores | `matchStats` filtra pelo id do jogador, com teste de partida com bots |
| Histórico corrompido no `localStorage` | Leitura com validação; se o dado for inválido, começa do zero |

## Acceptance Criteria
- [ ] All tasks complete
- [ ] `node --test` passa
- [ ] Todo erro do aluno mostra o passo a passo da equação certa (inclusive com Inverte Sinal e em combo)
- [ ] O fim da partida mostra as estatísticas, e o "Meu progresso" sobrevive a recarregar a página
- [ ] Partida completa no navegador sem erros no console
