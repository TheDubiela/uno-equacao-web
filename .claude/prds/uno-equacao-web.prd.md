# Uno-Equação Web

## Problem
Alunos do 9º ano praticam equações do 1º grau (ax + b = 0) principalmente em listas de exercícios, que são repetitivas e não dão retorno imediato. O Uno-Equação físico resolve isso em sala, mas exige o kit de cartas e um grupo de 3 a 4 pessoas, então o aluno não consegue praticar sozinho em casa.

## Evidence
- O jogo físico foi testado com pessoas. O problema encontrado foi de dinâmica (muito tempo passando a vez), e foi resolvido com as regras atuais do manual.
- Que alunos vão usar uma versão web para treinar sozinhos: Assumption — needs validation via protótipo testado com alunos do 9º ano.
- Que jogar contra bots ensina tanto quanto jogar em grupo: Assumption — needs validation via comparação de acertos antes/depois em uma turma.

## Users
- **Primary**: aluno do 9º ano que quer treinar equações do 1º grau sozinho, fora da aula, no celular ou no computador.
- **Secondary**: professor que indica o jogo como tarefa de casa ou revisão.
- **Not for**: partidas em grupo presencial com o kit físico (o jogo de cartas continua sendo a versão de sala); alunos que ainda não viram equações do 1º grau.

## Hypothesis
We believe **uma versão web do Uno-Equação, jogada contra bots e com correção imediata** will **fazer o aluno resolver muitas equações por sessão sem perceber como exercício** for **alunos do 9º ano treinando sozinhos**.
We'll know we're right when **alunos jogam partidas completas por vontade própria e a taxa de acerto nos descartes sobe ao longo das partidas** (metas abaixo).

## Success Metrics
| Metric | Target | How measured |
|---|---|---|
| Partidas concluídas (não abandonadas) | TBD — needs validation via teste com alunos | Contador local no navegador |
| Equações resolvidas por partida | TBD — needs validation via teste com alunos | Contador local |
| Taxa de acerto nos descartes, 1ª partida vs 5ª | Subir (valor TBD) | Estatísticas locais do jogador |
| Duração média de uma partida | 10–20 min | Tempo registrado localmente |

## Scope
**MVP** — Uma pessoa joga uma partida completa contra 2 ou 3 bots, no navegador (celular e computador), seguindo as regras do manual atual (ver `docs/regras.md`): Resolver, Trocar, cartas especiais, interrupção com "Equação!", punição por erro e "Última!". O jogo confere cada descarte e, quando o aluno erra, mostra a resolução passo a passo da equação. Funciona sem login e sem servidor, publicado de forma gratuita.

**Out of scope**
- Partidas online com cada jogador no seu aparelho — próximo passo depois do MVP; o MVP precisa ser construído de forma que isso possa ser adicionado sem reescrever as regras.
- Vários jogadores revezando o mesmo aparelho — não é o uso de treino individual.
- Contas, login e ranking entre alunos — exige servidor e dados pessoais de menores.
- Painel do professor — sem demanda confirmada.
- Outros tipos de equação (2º grau, sistemas) — fora do conteúdo do jogo físico.
- Outros idiomas além do português.

## Delivery Milestones
<!-- Status: pending | in-progress | complete -->

| # | Milestone | Outcome | Status | Plan |
|---|---|---|---|---|
| 1 | Partida básica | O aluno joga uma partida inteira contra bots usando Resolver, Trocar e Comprar, e vence ou perde | pending | — |
| 2 | Regras completas | Cartas especiais, interrupção "Equação!", "Última!" e punições funcionam como no manual | pending | — |
| 3 | Aprendizado | Ao errar, o aluno vê a resolução passo a passo; ao fim, vê suas estatísticas da partida | pending | — |
| 4 | Publicação | O jogo está no ar num link público, jogável no celular | pending | — |
| 5 | Online (futuro) | Amigos jogam juntos, cada um no seu aparelho | pending | — |

## Open Questions
- [ ] Os bots devem ter níveis de dificuldade (velocidade e acerto)? Quantos?
- [ ] O limite de 10 segundos por jogada vale no treino individual, ou deve ser opcional?
- [ ] Como funciona a interrupção "Equação!" contra bots: quanto tempo o aluno tem para reagir antes de um bot interromper?
- [ ] As frações aparecem como fração (5/2), decimal (2,5) ou os dois, como nas cartas físicas?
- [ ] O professor precisa de algum jeito de ver o progresso do aluno, mesmo sem login?
- [ ] O visual deve reaproveitar a arte das cartas físicas?

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Bots rápidos demais tornam a interrupção frustrante | Alta | Alto | Tempo de reação dos bots configurável; começar lento |
| Partidas longas demais para treino (cartas acumulam) | Média | Médio | Opção de partida curta (menos cartas iniciais ou limite de tempo) |
| Sem regras online pensadas, o modo online exige reescrever o jogo | Média | Alto | Regras do jogo separadas da interface desde o marco 1 |
| Aluno joga "no chute" sem fazer a conta | Média | Alto | Punição por erro e exibição da resolução passo a passo |

---
*Status: DRAFT — requirements only. Implementation planning pending via /plan.*
