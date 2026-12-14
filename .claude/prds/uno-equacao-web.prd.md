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
| Partidas concluídas (não abandonadas) | TBD — needs validation via teste com alunos | "Meu progresso": partidas terminadas de iniciadas |
| Equações resolvidas por partida | TBD — needs validation via teste com alunos | Contador local |
| Taxa de acerto nos descartes, 1ª partida vs 5ª | Subir (valor TBD) | "Meu progresso": acerto das primeiras vs mais recentes |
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
| 1 | Partida básica | O aluno joga uma partida inteira contra bots usando Resolver, Trocar e Comprar, e vence ou perde | complete | `.claude/plans/marco-1-partida-basica.plan.md` |
| 2 | Regras completas | Cartas especiais, interrupção "Equação!", "Última!" e punições funcionam como no manual | complete | `.claude/plans/marco-2-regras-completas.plan.md` |
| 3 | Visual e materiais | As cartas do jogo usam a mesma arte das cartas físicas, e o menu tem "Regras" (leitura no jogo) e "Baixar cartas" (PDFs para imprimir) | complete | `.claude/plans/marco-3-visual-e-materiais.plan.md` |
| 4 | Aprendizado | Ao errar, o aluno vê a resolução passo a passo; ao fim, vê suas estatísticas da partida | complete | `.claude/plans/marco-4-aprendizado.plan.md` |
| 5 | Mesa de jogo | A partida parece o jogo na mesa: bots sentados em volta, equação no centro, mão em leque e cartas que se movem | complete | `.claude/plans/marco-5-mesa.plan.md` |
| 6 | Publicação | O jogo está no ar num link público, instalável no celular e jogável sem internet | complete | `.claude/plans/marco-6-publicacao.plan.md` |
| 7 | Online (futuro) | Amigos jogam juntos, cada um no seu aparelho | pending | — |

### Marco 3 — Visual e materiais (requisitos)
- **Arte das cartas:** frente e verso das cartas no jogo iguais às cartas físicas dos 4 baralhos (azul, vermelho, verde e roxo), legíveis no celular. Fonte da arte: os PDFs em `material/`.
- **Regras no menu:** uma opção "Regras" na tela inicial e durante a partida, com as regras de `docs/regras.md` escritas para o aluno, sem sair do jogo.
- **Baixar cartas:** uma opção "Baixar cartas" com os 4 PDFs de impressão frente e verso (A4), para quem quiser jogar a versão física.
- **Restrição:** o jogo deve continuar leve no celular; as imagens usadas no jogo são versões reduzidas, e os PDFs só são baixados quando o aluno pede.

## Decisions
- [x] Os bots têm **3 níveis de dificuldade** (Fácil, Médio, Difícil), que mudam velocidade, acerto e estratégia. Valores iniciais em `docs/regras.md`, seção 9.
- [x] O limite de 10 segundos por jogada é **opcional** (desligado ou ligado nas configurações da partida).
- [x] A janela de reação da interrupção "Equação!" **depende da dificuldade dos bots**: quanto mais difícil, mais rápido o bot interrompe.
- [x] As cartas verdes mostram **fração e decimal**, como nas cartas físicas (ex.: 5/2 e 2,50).
- [x] O visual usa a **arte das cartas físicas**, com opção de desenho simples (marco 3).
- [x] Sugestões dos alunos chegam por **e-mail** (botão "Enviar sugestão" abre o app de e-mail com a mensagem pronta), sem servidor.
- [ ] Online: adiado. Avaliado sem servidor via WebRTC com pareamento por QR code (anfitrião roda as regras); risco de Wi-Fi escolar bloquear conexão entre aparelhos — começar por um teste de viabilidade quando for retomado.

## Open Questions
- [ ] Os valores iniciais de dificuldade dos bots são bons? — needs validation via teste com alunos.
- [ ] O professor precisa de algum jeito de ver o progresso do aluno, mesmo sem login?

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Bots rápidos demais tornam a interrupção frustrante | Alta | Alto | 3 níveis de dificuldade; o Fácil reage devagar |
| Partidas longas demais para treino (cartas acumulam) | Média | Médio | Simulação do marco 2: 15–19 min contra bots Médio/Difícil e 26–30 min contra o Fácil, para um aluno que joga bem. Se os testes confirmarem, opção de partida curta (menos cartas iniciais ou limite de tempo) |
| Sem regras online pensadas, o modo online exige reescrever o jogo | Média | Alto | Regras do jogo separadas da interface desde o marco 1 |
| Aluno joga "no chute" sem fazer a conta | Média | Alto | Punição por erro e exibição da resolução passo a passo |

---
*Status: DRAFT — requirements only. Implementation planning pending via /plan.*
