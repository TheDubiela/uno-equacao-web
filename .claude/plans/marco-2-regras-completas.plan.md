# Plan: Marco 2 — Regras completas

**Source PRD**: `.claude/prds/uno-equacao-web.prd.md`
**Selected Milestone**: 2 — Regras completas
**Complexity**: Large

## Summary
Completa as regras do manual na versão web: as 10 cartas roxas entram no Monte de Ação, os jogadores podem interromper com "Equação!" quando a equação muda, quem fica com 1 carta verde precisa anunciar "Última!", e o aluno pode ligar um limite de 10 segundos por jogada. Tudo continua no motor puro de `src/engine/`, com as jogadas fora da vez (interrupção, "Última!" e denúncia) modeladas como ações comuns, para servirem ao modo online.

## Requirements Restatement
- **Cartas roxas** (`docs/regras.md` §1, §4.3): 4 Inverte Sinal, 2 Pula, 2 Inverte o Sentido, 2 Compra 2, embaralhadas no Monte de Ação.
  - Inverte Sinal troca o sinal do a ou do b da mesa (o jogador escolhe).
  - Compra 2 acumula: quem recebe pode responder com outro Compra 2; senão compra o total acumulado.
- **Interrupção** (§5): depois de Trocar ou Inverte Sinal, qualquer outro jogador com a solução pode descartá-la fora da vez; vale o primeiro acerto. A janela fecha na próxima jogada da vez.
- **"Última!"** (§6): quem fica com 1 verde anuncia; se esquecer e for denunciado antes da próxima jogada, compra 2 verdes.
- **Limite de tempo opcional** (§4): desligado por padrão; ao estourar, o aluno compra 1 verde e passa a vez.
- **Bots** (§9): tempo de reação, chance de esquecer "Última!" e estratégia com cartas especiais por dificuldade.

## Decisions taken in this plan (to be recorded in `docs/regras.md`)
1. **Quem compra as cartas acumuladas do Compra 2 perde a vez**, como no Uno. O manual não dizia; sem isso, o Compra 2 quase não tem efeito.
2. **Enquanto há Compra 2 pendente**, as únicas jogadas válidas são responder com outro Compra 2 ou comprar as cartas acumuladas.
3. **Quem mudou a equação não pode interromper a própria jogada.** Um jogador que erra a interrupção recebe a punição normal e não pode tentar de novo na mesma janela.
4. **A interrupção não muda de quem é a vez.**
5. **O jogador pode anunciar "Última!" junto com a jogada que o deixa com 1 carta** (os bots fazem assim), ou logo depois dela, enquanto ninguém o denunciou.
6. **Na interface, a vez do próximo bot espera a janela de reação** (o maior tempo de reação da dificuldade) depois de cada mudança de equação. Assim o aluno sempre tem chance de interromper.
7. **Estratégia dos bots com cartas especiais:**
   - Fácil joga a especial assim que tem uma.
   - Médio usa quando não tem outra jogada boa.
   - Difícil guarda Pula e Compra 2 para quando o próximo jogador está com 2 verdes ou menos.
   - No Inverte Sinal, tanto faz trocar o sinal do a ou do b: os dois dão a mesma nova solução (−x). Os bots trocam o do b.

## Patterns to Mirror
| Category | Source | Pattern |
|---|---|---|
| Ações | `src/engine/game.js` `validate` + `applyAction` | Toda regra nova é uma ação `{ type, playerId, … }`; validação devolve um motivo, nunca lança |
| Eventos | `src/engine/game.js` `events.push({ type, playerId, … })` | Cada efeito gera um evento descrito em `src/ui/format.js` |
| Bots | `src/bots/bot.js` `chooseAction` com `try…` encadeados | Uma função pequena por preferência de jogada |
| Testes | `tests/game.test.js` `scenario()` | Montar a mesa conhecida e citar a seção de `docs/regras.md` no nome do teste |

## Files to Change
| File | Action | Why |
|---|---|---|
| `src/engine/decks.js` | UPDATE | `purpleDeck()` com as 10 cartas roxas |
| `src/engine/game.js` | UPDATE | Mesa com sinal invertido, ações `special`, `claim`, `announce-last`, `denounce`; Compra 2 acumulado; janelas de interrupção e de "Última!" |
| `src/bots/difficulty.js` | UPDATE | Estratégia de especiais por nível |
| `src/bots/bot.js` | UPDATE | Especiais, resposta ao Compra 2, anúncio de "Última!" |
| `src/bots/reactions.js` | CREATE | `chooseClaim` e `chooseDenounce`: reações fora da vez |
| `src/ui/app.js` | UPDATE | Agenda reações dos bots, espera da janela, limite de tempo |
| `src/ui/render.js` | UPDATE | Cartas roxas, escolha a/b do Inverte Sinal, avisos de interrupção, Compra 2 e "Última!", cronômetro |
| `src/ui/format.js` | UPDATE | Textos dos novos eventos |
| `src/ui/styles.css` | UPDATE | Cor roxa, avisos, cronômetro |
| `index.html` | UPDATE | Opção de limite de tempo; regras de "Como jogar" |
| `tests/*.test.js` | UPDATE/CREATE | Um teste por regra nova; `tests/reactions.test.js` |
| `docs/regras.md`, `README.md`, PRD | UPDATE | Decisões acima e estado do marco |

## Tasks
1. **Cartas roxas no baralho** — `purpleDeck()`; Monte de Ação com A+B+D; total de 90 cartas. Validate: `node --test tests/decks.test.js tests/game.test.js`.
2. **Mesa com sinal** — a mesa guarda carta e sinal; `tableValues(state)` usado por solução, bots e tela. Validate: testes de solução após inverter.
3. **Ação `special`** — Inverte Sinal (alvo a/b), Pula, Inverte o Sentido, Compra 2 acumulado e compra obrigatória. Validate: um teste por carta.
4. **Interrupção** — janela aberta por Trocar/Inverte Sinal; ação `claim`; acerto, erro e fechamento na próxima jogada. Validate: testes de §5 e decisões 3–4.
5. **"Última!"** — `callLast` nas jogadas, ação `announce-last`, ação `denounce` e janela até a próxima jogada. Validate: testes de §6 e decisão 5.
6. **Bots** — especiais por dificuldade, resposta ao Compra 2, `chooseClaim`, `chooseDenounce`, esquecer "Última!". Validate: 1.000 partidas só de bots, incluindo reações, terminam com contagem de cartas constante.
7. **Interface** — cartas roxas, avisos, botões "Última!" e "Denunciar", janela de reação, limite de tempo. Validate: partida completa num navegador automático em tela de celular, sem erros no console.
8. **Documentação** — regras, README e PRD. Validate: links corretos.

## Validation
```bash
node --test
node scripts/simulate.js 1000
```
Mais uma partida completa num navegador automático (390 px de largura), sem erros no console.

## Risks
| Risk | Likelihood | Mitigation |
|---|---|---|
| Reações fora da vez criam condições de corrida na interface | Alta | O motor valida cada ação contra o estado atual; ação atrasada e inválida é descartada sem efeito |
| Janela de reação deixa o jogo lento no Fácil | Média | A janela só abre quando a equação muda; medir na simulação e no navegador |
| Compra 2 acumulado faz partidas longas | Média | Medir com `simulate.js`; ajustar a estratégia dos bots se preciso |
| Regras novas quebram o marco 1 | Média | Todos os testes do marco 1 continuam rodando |

## Acceptance
- [x] All tasks complete
- [x] `node --test` passa (81 testes)
- [x] 1.000 partidas simuladas terminam, com 90 cartas o tempo todo
- [x] Partida completa no navegador sem erros no console (automática, 390 px; falta o teste do aluno)
- [x] Motor de jogo não importa nada de `src/ui/`
