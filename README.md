# Uno-Equação Web

Versão web do **Uno-Equação**, um jogo de cartas inspirado no Uno para treinar equações do 1º grau (ax + b = 0), criado como atividade desplugada para alunos do 9º ano.

Nesta versão, o aluno joga sozinho contra 2 ou 3 bots, direto no navegador.

> 🚧 Marco 1 (partida básica) implementado: Resolver, Trocar com combo e Comprar. Cartas especiais, "Equação!" e "Última!" chegam no marco 2.

## Como jogar

1. Escolha quantos bots e a dificuldade (Fácil, Médio ou Difícil).
2. Na sua vez, faça uma jogada:
   - **Resolver:** toque na carta verde com a solução da equação da mesa.
   - **Trocar:** toque numa carta azul (a) ou vermelha (b) para trocar a da mesa. Se tiver a solução da nova equação, toque nela para descartar junto (combo).
   - **Comprar:** compre uma carta verde ou de ação.
3. Errou o descarte? A carta volta e você compra 1 verde.
4. Vence quem ficar sem cartas verdes primeiro.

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
src/ui/       interface no navegador
tests/        testes de cada regra de docs/regras.md
scripts/      simulação de partidas
```

O motor de regras não conhece a interface nem o relógio: toda jogada é uma ação simples aplicada ao estado por `applyAction`. Isso permite reaproveitar as mesmas regras num futuro modo online.

## Documentos

- [Requisitos (PRD)](.claude/prds/uno-equacao-web.prd.md) — problema, público, escopo e marcos.
- [Regras do jogo](docs/regras.md) — especificação funcional das regras.
- [Plano do marco 1](.claude/plans/marco-1-partida-basica.plan.md)
- [Cartas para imprimir (PDF, frente e verso)](material/)

## Créditos

Jogo original criado por Emanuel Müller Bueno e João Vitor Dubiela, na disciplina de Informática na Educação.
