# Uno-Equação Web

Versão web do **Uno-Equação**, um jogo de cartas inspirado no Uno para treinar equações do 1º grau (ax + b = 0), criado como atividade desplugada para alunos do 9º ano.

Nesta versão, o aluno joga sozinho contra 2 ou 3 bots, direto no navegador.

> 🚧 Marcos 1 e 2 implementados: todas as regras do manual, incluindo cartas roxas, "Equação!" e "Última!". O visual com a arte das cartas físicas chega no marco 3.

## Como jogar

1. Escolha quantos bots e a dificuldade (Fácil, Médio ou Difícil).
2. Na sua vez, faça uma jogada:
   - **Resolver:** toque na carta verde com a solução da equação da mesa.
   - **Trocar:** toque numa carta azul (a) ou vermelha (b) para trocar a da mesa. Se tiver a solução da nova equação, toque nela para descartar junto (combo).
   - **Especial:** jogue uma carta roxa — Inverte Sinal, Pula, Inverte o Sentido ou Compra 2.
   - **Comprar:** toque no monte verde ou no monte de ação, no centro da mesa.
3. **"Equação!":** quando a equação mudar, se tiver a solução, toque nela mesmo fora da sua vez.
4. **"Última!":** ficou com 1 carta verde? Toque em "Última!" antes que alguém perceba, ou compre 2.
5. Errou o descarte? A carta volta, você compra 1 verde e o jogo mostra a resolução passo a passo (dá para desligar).
6. Vence quem ficar sem cartas verdes primeiro.

Dá para instalar o jogo no celular (menu do navegador → "Adicionar à tela inicial") e jogar sem internet depois da primeira visita.

Na tela inicial dá para ligar um limite de 10 segundos por jogada. Sugestões e problemas podem ser enviados pelo botão **💡 Enviar sugestão**, que abre o app de e-mail com a mensagem pronta. No fim de cada partida aparecem as suas estatísticas, e **Meu progresso** mostra a evolução entre as partidas (salvo só no aparelho, sem login).

## Rodar localmente

Não há dependências nem etapa de build. Com Python e Node 22 instalados:

```bash
npm start          # serve o jogo em http://localhost:8000
npm test           # roda os testes (node --test)
npm run simulate   # 1.000 partidas só entre bots, com a duração média
```

## Estrutura

```
src/engine/   regras do jogo (puras, sem interface): frações, baralhos, partida
src/bots/     decisão de jogada e níveis de dificuldade dos bots
src/learning/ passo a passo da resolução e estatísticas do aluno
src/ui/       interface no navegador: mesa (table-view), mão (hand-view), cartas, animações
tests/        testes de cada regra de docs/regras.md
scripts/      simulação de partidas e geração das imagens das cartas
assets/cards/ arte das cartas (WebP gerado a partir de material/)
material/     PDFs das cartas para imprimir
```

O motor de regras não conhece a interface nem o relógio: toda jogada é uma ação simples aplicada ao estado por `applyAction`. Isso permite reaproveitar as mesmas regras num futuro modo online.

### Publicar uma versão nova

O jogo é publicado pelo GitHub Pages direto da branch `main`. Ele funciona sem internet porque o `sw.js` guarda os arquivos no celular, e a lista desses arquivos tem uma versão calculada pelo conteúdo. Antes de cada commit que muda o jogo:

```bash
npm run build:offline   # atualiza a lista e a versão em sw.js e src/version.js
npm test                # falha se você esquecer o passo acima
```

Quem já abriu o jogo vê o aviso "Nova versão disponível" na tela inicial. Quem está no meio de uma partida só vê o aviso ao terminar.

### Ícones e prévia do link

Os ícones em `assets/icons/` saem da arte das cartas: `python3 scripts/build-icons.py`. A imagem da prévia (`assets/og-mesa.png`) é um print da mesa e só precisa mudar se o visual mudar.

### Imagens das cartas

O jogador escolhe o visual na tela inicial ou no Menu da partida: **Arte das cartas** (padrão) ou **Desenho simples** (cor e texto). A escolha fica salva no aparelho.

As imagens em `assets/cards/` são recortadas dos PDFs de `material/`. Se os PDFs mudarem, gere de novo (precisa de Python com Pillow e do `pdftoppm`):

```bash
python3 scripts/build-card-images.py          # recria assets/cards/
python3 scripts/build-card-images.py --sheet  # também cria card-sheet.png para conferir
```

Os nomes dos arquivos vêm de `src/ui/card-images.js`, a mesma função que o jogo usa.

## Documentos

- [Requisitos (PRD)](.claude/prds/uno-equacao-web.prd.md) — problema, público, escopo e marcos.
- [Regras do jogo](docs/regras.md) — especificação funcional das regras.
- [Plano do marco 1](.claude/plans/marco-1-partida-basica.plan.md)
- [Plano do marco 2](.claude/plans/marco-2-regras-completas.plan.md)
- [Plano do marco 3](.claude/plans/marco-3-visual-e-materiais.plan.md)
- [Plano do marco 4](.claude/plans/marco-4-aprendizado.plan.md)
- [Plano do marco 5](.claude/plans/marco-5-mesa.plan.md) e [esboço da mesa](docs/esboco-mesa.png)
- [Plano do marco 6](.claude/plans/marco-6-publicacao.plan.md)
- [Cartas para imprimir (PDF, frente e verso)](material/)

## Créditos

Jogo original criado por Emanuel Müller Bueno e João Vitor Dubiela, na disciplina de Informática na Educação.
