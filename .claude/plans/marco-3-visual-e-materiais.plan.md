# Plan: Marco 3 — Visual e materiais

**Source PRD**: `.claude/prds/uno-equacao-web.prd.md`
**Selected Milestone**: 3 — Visual e materiais
**Complexity**: Medium

## Summary
As cartas na tela passam a usar a mesma arte das cartas físicas, frente e verso, recortada dos PDFs de `material/` e salva em versões leves para o celular. A tela inicial e a partida ganham um menu com **Regras** (lidas sem sair do jogo) e **Baixar cartas** (os 4 PDFs para imprimir). O motor de regras não muda.

## Requirements Restatement
- **Arte das cartas** (PRD, marco 3): frente das cartas azuis, vermelhas, verdes e roxas e verso dos 4 baralhos iguais às cartas físicas, legíveis no celular.
- **Regras no menu**: disponíveis na tela inicial e durante a partida, em linguagem de aluno, sem perder a partida em andamento.
- **Baixar cartas**: os 4 PDFs frente e verso (A4), com o tamanho de cada arquivo.
- **Restrição**: o jogo continua leve; imagens reduzidas no jogo, PDFs baixados só quando o aluno pede.

## Decisions taken in this plan
1. **Uma imagem por valor, não por carta.** Cartas iguais (ex.: os dois +5 azuis) usam o mesmo arquivo. São cerca de 70 imagens de frente mais 4 versos.
2. **Formato WebP, com cerca de 3× o tamanho exibido.** A carta aparece com cerca de 64 × 90 px na tela, então a imagem fica com 200 × 282 px, nítida em telas de celular de alta densidade. Meta: menos de 1,5 MB para todas as imagens.
3. **As imagens são geradas por um script a partir dos PDFs** e ficam versionadas em `assets/cards/`. Assim o site continua sem etapa de build; o script só roda de novo se a arte mudar.
4. **Inverte Sinal na mesa:** a carta física não muda quando o sinal é invertido. A carta da mesa ganha um selo "±" e a equação escrita embaixo continua sendo a referência.
5. **Abrir as regras durante a partida pausa o jogo** (bots e cronômetro param) até o aluno fechar.
6. **Se uma imagem não carregar**, a carta volta a ser desenhada como hoje (cor e texto), então o jogo nunca fica sem carta.
7. **Os adversários aparecem com o verso das cartas** no lugar dos quadradinhos coloridos, mantendo o número de cartas visível.

## Patterns to Mirror
| Category | Source | Pattern |
|---|---|---|
| Lógica pura testável | `src/ui/format.js` | Mapeamento carta → arquivo de imagem como função pura em `src/ui/card-images.js`, testada no Node |
| Renderização | `src/ui/render.js` `renderGreenCard`, `renderHandActionCard` | Cartas continuam como `<button>` com `data-action` e `aria-label`; só o conteúdo visual muda |
| Ações da interface | `src/ui/app.js` `HANDLERS` | Novos botões de menu entram como novas entradas em `HANDLERS` |
| Scripts | `scripts/simulate.js` | Ferramenta de manutenção em `scripts/`, sem dependências além do que já existe no ambiente |

## Files to Change
| File | Action | Why |
|---|---|---|
| `scripts/build-card-images.py` | CREATE | Renderiza os PDFs, recorta cada carta pela grade da página, reduz e salva em WebP |
| `assets/cards/**` | CREATE | Imagens geradas (frentes por valor e 4 versos) |
| `src/ui/card-images.js` | CREATE | `cardImage(card)` e `backImage(color)`: caminho do arquivo de cada carta |
| `tests/card-images.test.js` | CREATE | Toda carta dos 4 baralhos tem um arquivo existente; nomes únicos por valor |
| `src/ui/render.js` | UPDATE | Cartas com imagem, selo "±" na mesa, versos nos adversários, menu |
| `src/ui/app.js` | UPDATE | Menu, pausa ao abrir as regras, fallback de imagem |
| `src/ui/styles.css` | UPDATE | Proporção das cartas, diálogos de regras e downloads |
| `index.html` | UPDATE | Botões "Regras" e "Baixar cartas"; diálogos com as regras para o aluno e a lista de PDFs |
| `README.md`, PRD | UPDATE | Estado do marco e como regenerar as imagens |

## Tasks
1. **Script de imagens** — renderizar cada página de frente dos PDFs, recortar as cartas pela grade conhecida (3 × 3 por página), reduzir para 200 × 282 px e salvar uma imagem por valor; recortar um verso de cada baralho. A ordem das cartas no PDF é a ordem de `src/engine/decks.js`.
   **Validate**: uma folha de contato com todas as imagens e o valor esperado ao lado, conferida visualmente; tamanho total abaixo de 1,5 MB.
2. **Mapeamento carta → imagem** — `cardImage(card)` gera o nome a partir da cor e do valor (ex.: `C/-16_5.webp`, `D/invert.webp`).
   **Validate**: `node --test tests/card-images.test.js` confere que cada carta de `decks.js` aponta para um arquivo que existe.
3. **Cartas com arte na tela** — mão, mesa (com selo "±" quando invertida), adversários com verso; fallback para o desenho atual se a imagem falhar.
   **Validate**: partida no navegador automático em 390 px; capturas de tela da mão, da mesa e da mesa com sinal invertido.
4. **Menu: Regras** — diálogo com as regras para o aluno, na tela inicial e na partida; abrir pausa o jogo, fechar retoma.
   **Validate**: no navegador, abrir as regras durante a vez de um bot e conferir que nenhum bot joga até fechar.
5. **Menu: Baixar cartas** — diálogo com os 4 PDFs, cor do baralho e tamanho do arquivo.
   **Validate**: os 4 links respondem 200 no servidor local.
6. **Documentação** — README (como regenerar as imagens) e PRD.
   **Validate**: links do README abrem os arquivos corretos.

## Validation
```bash
python3 scripts/build-card-images.py   # gera assets/cards/
node --test
python3 -m http.server 8000            # partida manual no celular
```

## Risks
| Risk | Likelihood | Mitigation |
|---|---|---|
| Ordem das cartas no PDF diferente da esperada (imagem errada para um valor) | Média | Folha de contato conferida carta a carta antes de usar |
| Texto da carta pequeno demais no celular | Média | Imagem em 3× e carta um pouco maior na mão; o valor continua no `aria-label` |
| Carta da mesa com sinal invertido confunde | Média | Selo "±" visível e a equação escrita como referência |
| Imagens deixam o jogo pesado | Baixa | WebP reduzido; meta de 1,5 MB no total |
| Regras para o aluno ficam diferentes de `docs/regras.md` | Média | Texto do aluno escrito a partir de `docs/regras.md`, com aviso no topo de `docs/regras.md` para atualizar os dois juntos |

## Acceptance
- [x] All tasks complete
- [x] `node --test` passa
- [x] Todas as cartas dos 4 baralhos aparecem com a arte certa (folha de contato conferida)
- [x] Regras e downloads acessíveis na tela inicial e durante a partida
- [x] Partida completa no navegador sem erros no console
