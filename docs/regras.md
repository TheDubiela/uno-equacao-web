# Regras do Uno-Equação (referência para a versão web)

Esta é a especificação funcional das regras, tirada do manual do jogo físico. A versão web deve seguir exatamente estas regras. Pontos marcados com **[web]** são decisões específicas da versão digital, e pontos marcados com **[aberto]** ainda precisam de decisão.

> Ao mudar uma regra aqui, atualize também o texto para o aluno no diálogo "Regras" do `index.html`.

## 1. Baralhos

### A — Azul (coeficiente a), 16 cartas
−5, −4, −2, −1, +1, +2, +4, +5 — duas de cada.

### B — Vermelho (termo b), 24 cartas
+1, +1, +2, +2, +4, +4, +5, +5, +8, +10, +16, +20,
−1, −2, −4, −5, −8, −8, −10, −10, −16, −16, −20, −20.

### C — Verde (solução x), 40 cartas
Positivos: 1/5, 1/4, 2/5, 1/2, 4/5, 1, 1, 5/4, 8/5, 2, 2, 5/2, 16/5, 4, 4, 5, 8, 10, 16, 20.
Negativos: os mesmos 20 valores com sinal trocado.

Toda combinação de uma carta azul com uma vermelha tem solução x = −b/a presente no baralho verde.

### D — Roxo (cartas especiais), 10 cartas
| Carta | Qtd | Efeito |
|---|---|---|
| Inverte Sinal | 4 | Troca o sinal do a **ou** do b da mesa (o jogador escolhe). A solução vira −x. |
| Pula | 2 | O próximo jogador perde a vez. |
| Inverte o Sentido | 2 | A ordem dos turnos muda de direção. |
| Compra 2 | 2 | O próximo jogador compra 2 cartas verdes, a não ser que responda com outro Compra 2; nesse caso o seguinte compra 4 (acumula). **[web]** Quem compra as cartas acumuladas perde a vez. Enquanto há Compra 2 pendente, as únicas jogadas válidas são responder com outro Compra 2 ou comprar. |

## 2. Preparação

1. Tire uma carta azul e uma vermelha ao acaso e coloque-as na mesa: essa é a equação inicial ax + b = 0.
2. Embaralhe juntas as cartas restantes de A, B e D: esse é o **Monte de Ação**.
3. Embaralhe o baralho C: esse é o **Monte Verde**.
4. Cada jogador recebe 5 cartas verdes e 3 cartas do Monte de Ação.
5. **[web]** Partida de 1 pessoa contra 2 ou 3 bots (o aluno escolhe). Quem começa é sorteado.

## 3. Objetivo

Vence quem primeiro ficar sem cartas verdes. Cartas de ação que sobrarem na mão não contam.

## 4. Turno

Na sua vez, o jogador faz **uma** destas jogadas, dentro do tempo limite de 10 s. **[web]** O limite é opcional e vem desligado; o aluno liga nas configurações da partida. Se o tempo acabar, o jogador compra 1 carta e passa a vez.

1. **Resolver** — descarta a carta verde igual à solução da equação da mesa.
2. **Trocar** — joga uma carta azul ou vermelha da mão por cima da carta de mesma cor na mesa e anuncia a nova equação. Se tiver a solução da nova equação, pode descartá-la na mesma jogada (combo).
3. **Especial** — joga uma carta roxa.
4. **Comprar** — compra 1 carta (verde ou do Monte de Ação, à escolha) e passa a vez. É a única jogada possível quando nenhuma outra é.

Depois da jogada, a vez passa ao próximo jogador no sentido atual.

## 5. Interrupção ("Equação!")

Sempre que a equação da mesa mudar (por Trocar ou Inverte Sinal), qualquer outro jogador que tiver a solução pode descartá-la imediatamente, fora da sua vez. Depois disso o jogo continua normalmente com o próximo jogador depois de quem tinha a vez.

- **[web]** Abre-se uma janela de reação após cada mudança de equação. Cada bot que tem a solução interrompe depois do seu tempo de reação, que depende da dificuldade (seção 9). Se o aluno tiver a solução, ele pode interromper antes do bot mais rápido.
- **[web]** Se mais de um jogador puder interromper, vale quem reagir primeiro.
- **[web]** Quem mudou a equação não pode interromper a própria jogada. Quem erra a interrupção recebe a punição normal (§6) e não pode tentar de novo na mesma janela.
- **[web]** A janela fecha na próxima jogada da vez. Para o aluno ter chance de reagir, a vez do próximo bot espera o maior tempo de reação da dificuldade.

## 6. Validação e punições

- Descarte errado: a carta volta para a mão e o jogador compra 1 carta verde de punição.
- **[web]** O jogo valida automaticamente; ao errar, mostra a resolução passo a passo (ex.: 2x − 8 = 0 → 2x = 8 → x = 4).
- Ao ficar com 1 carta verde, o jogador deve anunciar "Última!". Se esquecer e for pego antes da próxima jogada, compra 2 cartas verdes. **[web]** Botão "Última!" para o aluno; bots anunciam sozinhos, com chance de esquecer que depende da dificuldade (seção 9). O aluno pode denunciar um bot que esqueceu, e um bot pode denunciar o aluno. O anúncio pode ser feito junto com a jogada que deixa o jogador com 1 carta ou logo depois dela, enquanto ninguém o denunciou; a denúncia só vale até a próxima jogada da vez.

## 7. Montes vazios

- Monte Verde vazio: embaralhe as cartas verdes descartadas para formar um novo monte.
- Monte de Ação vazio: embaralhe as cartas de ação descartadas, deixando na mesa só as duas cartas da equação atual.

## 8. Exibição das cartas verdes

**[web]** Como nas cartas físicas, cada carta verde mostra o valor em fração e em decimal com duas casas, por exemplo 5/2 e 2,50, ou −1/5 e −0,20. Valores inteiros aparecem só como inteiro (4, −16).

## 9. Dificuldade dos bots

**[web]** Valores iniciais, a ajustar depois dos testes com alunos. A dificuldade vale para todos os bots da partida.

| | Fácil | Médio | Difícil |
|---|---|---|---|
| Tempo para jogar na sua vez | 4–6 s | 2–4 s | 1–2 s |
| Tempo de reação para "Equação!" | 6–8 s | 3–5 s | 1,5–2,5 s |
| Chance de errar um descarte | 20% | 8% | 0% |
| Chance de esquecer "Última!" | 50% | 20% | 5% |
| Usa Trocar para fazer combo | Às vezes | Sempre que puder | Sempre que puder |
| Estratégia com cartas especiais | Joga assim que pode | Joga quando não tem outra jogada | Guarda Pula e Compra 2 para quem está com menos cartas |

## 10. Exemplo de jogada

Mesa: a = 2, b = −8 → 2x − 8 = 0 → x = 4.

1. Aluno 1 não tem x = 4, mas tem o vermelho +4 e o verde −2. Troca o −8 por +4 → 2x + 4 = 0 → x = −2, e descarta seu −2 (combo).
2. A equação mudou: o Aluno 3 tem outro −2 e interrompe com "Equação!".
3. Aluno 2 joga Inverte Sinal no b → 2x − 4 = 0 → x = 2. O Aluno 4 tem x = 2 e interrompe.
4. A vez segue para o Aluno 3.
