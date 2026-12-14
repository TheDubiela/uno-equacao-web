# Plan: Marco 5 — Mesa de jogo

**Source PRD**: `.claude/prds/uno-equacao-web.prd.md`
**Selected Milestone**: 5 — Mesa de jogo
**Complexity**: Medium-Large (só interface; motor, bots e aprendizado não mudam)

## Summary
Hoje a partida aparece como uma lista de blocos: status, adversários, mesa, mão e botões. Este marco redesenha a tela para parecer o jogo na mesa de verdade:
- um tampo de feltro verde com borda de madeira;
- os bots sentados em volta, cada um com seu leque de cartas viradas;
- as cartas da equação no centro, com os montes de compra e de descarte ao lado;
- a sua mão aberta em leque, embaixo.

As jogadas ganham movimento: as cartas voam da mão para a mesa e do monte para a mão, e quem diz "Última!" ou "Equação!" ganha um balão de fala. O esboço aprovado é `docs/esboco-mesa.png`.

## Decisions taken in this plan
1. **Layout em retrato para celular** (390 px de largura como referência), que também funciona em tela larga. Mesa no meio, mão embaixo e barra fina no topo (de quem é a vez, cronômetro e Menu).
2. **Lugares na mesa**:
   - Com 3 bots: esquerda, topo e direita.
   - Com 2 bots: topo-esquerda e topo-direita.
   - Cada lugar tem um avatar com a inicial, o nome, um leque de versos (até 5 desenhados) e um contador.
   - A vez atual aparece com o avatar brilhando.
   - O "Última!" aparece num balão de fala ao lado do avatar.
3. **Centro da mesa**:
   - As duas cartas da equação (a e b), levemente tortas como numa mesa real, com o selo ± quando invertidas.
   - Embaixo delas, uma plaquinha estilo lousa com a equação escrita.
   - Abaixo, três pilhas: monte verde, descarte e monte de ação.
   - O descarte mostra as últimas cartas verdes jogadas, viradas para cima e espalhadas.
   - Um anel tracejado com a seta ↻ ou ↺ mostra o sentido do jogo.
4. **Comprar = tocar no monte**, como na mesa. Os botões "Comprar verde" e "Comprar ação" saem. Embaixo de cada monte fica um rótulo "Comprar", que só acende quando a compra é permitida. Quando há um Compra 2 pendente, o rótulo do monte verde vira "Comprar 4".
5. **Mão em leque**:
   - Verdes primeiro e cartas de ação depois.
   - As cartas se sobrepõem e o canto de cada uma (que já traz o valor, como a carta física) continua visível.
   - A carta selecionada sobe e ganha contorno amarelo.
   - Com muitas cartas (mais de 12), o leque passa a rolar para o lado em vez de espremer.
   - As cartas que não podem ser jogadas agora ficam levemente escurecidas, como já acontece hoje.
6. **Os avisos viram parte da mesa**:
   - Trocar ou cancelar, escolher a ou b do Inverte Sinal, Compra 2 pendente e Denunciar aparecem numa faixa logo acima da mão.
   - O botão "Última!" fica no canto da mão.
   - O registro da partida vira uma faixa de uma linha na borda da mesa, com a última jogada. As linhas anteriores aparecem ao tocar nela.
7. **Animações curtas** (cerca de 350 ms) com a API de animações do navegador:
   - carta da mão para a mesa ou para o descarte;
   - carta do monte para a mão de quem comprou;
   - carta voando para a mesa quando um bot joga;
   - carta errada voltando para a mão.
   As animações não atrasam o motor: o estado muda na hora e só a imagem acompanha. Quem ativou "reduzir movimento" no aparelho não vê animações.
8. **Os dois visuais continuam valendo**: "Arte das cartas" e "Desenho simples" usam a nova mesa. No simples, as cartas da mesa e da mão são desenhadas com cor e texto, como hoje.
9. **A tela inicial, os diálogos e o fim de partida** ganham o mesmo clima de madeira e feltro, mas sem mudar o conteúdo.
10. **Organização do código**: `render.js` hoje desenha tudo; ele passa a ser dividido em `table-view.js` (mesa, lugares e centro), `hand-view.js` (leque e faixa de ações) e `animations.js`. Os cálculos de posição dos leques ficam em funções puras, testadas no Node (`src/ui/layout.js`).

## Patterns to Mirror
| Category | Source | Pattern |
|---|---|---|
| Render | `src/ui/render.js` | HTML a partir do estado; cliques por `data-action` em app.js |
| Imagens | `src/ui/card-images.js` | `cardImage` e `backImage`, com o fallback de imagem quebrada |
| Preferências | `src/ui/preferences.js` | O "Desenho simples" continua pela classe `cards-simple` |
| Funções puras testáveis | `src/learning/*.js` | Geometria dos leques sem DOM, com teste |

## Files to Change
| File | Action | Why |
|---|---|---|
| `src/ui/layout.js` | CREATE | Posição e rotação de cada carta no leque; posição dos lugares por número de bots |
| `tests/layout.test.js` | CREATE | O leque cabe na largura, não espreme abaixo do mínimo, é simétrico, e os lugares mudam para 2 ou 3 bots |
| `src/ui/cards-view.js` | CREATE | HTML de uma carta (arte + desenho simples) e dos versos, usado na mesa e na mão |
| `src/ui/table-view.js` | CREATE | Mesa, lugares dos bots, centro (equação, plaquinha, montes, descarte), faixa da última jogada |
| `src/ui/hand-view.js` | CREATE | Leque da mão, faixa de ações, botão "Última!" |
| `src/ui/render.js` | UPDATE | Só monta a tela a partir das duas partes e do resultado |
| `src/ui/animations.js` | CREATE | Animações das cartas a partir dos eventos do motor |
| `src/ui/app.js` | UPDATE | Ação de compra pelo monte; chamar as animações com os eventos |
| `src/ui/styles.css` | UPDATE | Feltro, madeira, leques, balões e a nova tela inicial; separado em seções |
| `docs/esboco-mesa.png` | CREATE | Referência visual aprovada |
| `README.md`, PRD | UPDATE | Estado do marco |

## Tasks
1. **Geometria dos leques e lugares**, test-first.
   **Validate**: `node --test`.
2. **Mesa e lugares**: feltro, madeira, bots em volta, centro, montes clicáveis e descarte. Os testes de navegador antigos passam a usar os novos seletores.
   **Validate**: prints com 2 e 3 bots, com e sem Inverte Sinal.
3. **Mão em leque e faixa de ações**: seleção, combo, Inverte Sinal com escolha de a ou b, Compra 2 pendente e rolagem com muitas cartas.
   **Validate**: print com 5 cartas e com 20 cartas na mão.
4. **Animações**: jogar, comprar, carta do bot e erro; desligadas com "reduzir movimento".
   **Validate**: no navegador, sequência de prints durante uma jogada e sem erros no console.
5. **Tela inicial, diálogos e "Desenho simples"** no novo estilo.
   **Validate**: prints da tela inicial e de uma partida com o desenho simples.
6. **Verificação geral**: partida completa no navegador; "Equação!", "Última!", Denunciar, cronômetro, pausa pelos diálogos e "Vamos conferir" continuam funcionando.
   **Validate**: `node --test` e o roteiro de navegador dos marcos 2 a 4.

## Risks
| Risk | Mitigation |
|---|---|
| Celulares pequenos (360 × 640) ficam apertados | Testar também nesse tamanho; cartas da mesa e da mão diminuem conforme a altura da tela |
| Animações travam celulares fracos | Só `transform` e `opacity`, curtas, uma carta por vez, e desligadas com "reduzir movimento" |
| Com 20 cartas, os valores ficam escondidos | Leque com rolagem lateral acima de 12 cartas, e o canto de cada carta sempre visível |
| Tocar no monte para comprar não é óbvio | Rótulo "Comprar" embaixo do monte, que acende na sua vez, e explicação nas Regras |

## Acceptance Criteria
- [x] All tasks complete
- [x] `node --test` passa
- [x] A partida parece uma mesa: bots em volta, equação no centro, mão em leque
- [x] Todas as ações dos marcos 1 a 4 continuam funcionando no navegador, sem erros no console
- [x] Funciona em 390 × 844 e em 360 × 640
