# Plan: Marco 6 — Publicação

**Source PRD**: `.claude/prds/uno-equacao-web.prd.md`
**Selected Milestone**: 6 — Publicação
**Complexity**: Medium (nenhuma regra muda; é empacotamento, cache e acabamento)

## Summary
O jogo já está no ar pelo GitHub Pages. Este marco o transforma num aplicativo de verdade para a sala de aula:
- **dá para instalar** na tela inicial do celular, com ícone próprio e abrindo em tela cheia, sem barra do navegador;
- **funciona sem internet** depois da primeira visita, o que importa em escola com Wi-Fi ruim;
- **atualiza sozinho** quando sai uma versão nova, avisando o aluno.

Também entra o acabamento de algo público:
- uma prévia bonita quando o link é compartilhado no WhatsApp;
- uma tela "Sobre" com créditos;
- uma revisão de acessibilidade e de desempenho.

## Decisions taken in this plan
1. **Aplicativo web instalável (PWA)**: `manifest.webmanifest` com nome, cores da mesa, orientação retrato e ícones em 192 e 512 px. Também entram as tags para iPhone (ícone e tela cheia).
2. **Ícone do jogo**: gerado por script a partir da arte das cartas (o verso verde com o "C", sobre o feltro), em PNG, nos tamanhos do Android e do iPhone. Fica versionado em `assets/icons/`, como as imagens das cartas.
3. **Sem internet**: um service worker guarda na primeira visita tudo o que o jogo precisa (HTML, CSS, JS e as imagens das cartas, cerca de 500 KB).
   - Os **PDFs para imprimir não são guardados** (12 MB). Sem internet, o "Baixar cartas" avisa que precisa de conexão.
4. **Lista de arquivos e versão geradas por script**: `scripts/build-offline.js` gera a lista de arquivos do service worker e uma versão a partir do conteúdo deles. Um teste falha se a lista estiver desatualizada, então ninguém esquece de rodar o script antes de publicar. O jogo continua sem etapa de build: o script só roda quando os arquivos mudam.
5. **Atualização**: quando há versão nova, aparece um aviso "Nova versão disponível — Atualizar" na tela inicial. Se o aviso aparecer no meio de uma partida, a atualização espera a partida acabar, para não perder o jogo.
6. **Prévia do link**: título, descrição e uma imagem 1200 × 630 da mesa (tags Open Graph) para WhatsApp e redes. A imagem é gerada por print da própria mesa.
7. **"Sobre"**: no Menu e na tela inicial, com o que é o jogo, os créditos, o link do repositório e a versão. Os créditos são os do README: **Emanuel Müller Bueno e João Vitor Dubiela, disciplina de Informática na Educação**. Isso precisa da sua confirmação, porque vai ficar público.
8. **Acessibilidade e desempenho**: revisar contraste, rótulos e foco no teclado; carregar as imagens das cartas antes da partida começar; conferir a nota do Lighthouse (meta: 90 ou mais em desempenho, acessibilidade e boas práticas, e "instalável").
9. **Endereço**: continua `thedubiela.github.io/uno-equacao-web`. Um domínio próprio fica fora deste marco.

## Files to Change
| File | Action | Why |
|---|---|---|
| `manifest.webmanifest` | CREATE | Nome, ícones, cores, tela cheia, retrato |
| `scripts/build-icons.py` | CREATE | Ícones PNG a partir da arte das cartas |
| `assets/icons/*` | CREATE | Ícones gerados |
| `scripts/build-offline.js` | CREATE | Gera `src/offline-files.js` (lista de arquivos e versão) |
| `src/offline-files.js` | CREATE | Gerado; usado pelo service worker |
| `sw.js` | CREATE | Service worker: guarda os arquivos e responde sem internet |
| `tests/offline-files.test.js` | CREATE | A lista gerada bate com os arquivos do projeto e não inclui os PDFs |
| `src/ui/updates.js` | CREATE | Registra o service worker e mostra o aviso de versão nova sem interromper a partida |
| `src/ui/app.js` | UPDATE | Saber se há partida em andamento; carregar as imagens antes da partida |
| `index.html` | UPDATE | Manifest, ícones, tags do iPhone e Open Graph; diálogo "Sobre"; aviso de atualização; aviso de PDF sem internet |
| `assets/og-mesa.png` | CREATE | Imagem da prévia do link |
| `README.md`, PRD | UPDATE | Como publicar uma versão nova; estado do marco |

## Tasks
1. **Ícones e manifest.**
   **Validate**: o Chrome reconhece o jogo como instalável; prints dos ícones.
2. **Lista de arquivos e versão**, test-first.
   **Validate**: `node --test`.
3. **Service worker e jogo sem internet.**
   **Validate**: no navegador, abrir uma vez, cortar a rede e recarregar: a partida funciona inteira. "Baixar cartas" sem rede mostra o aviso.
4. **Aviso de versão nova.**
   **Validate**: mudar um arquivo, gerar a lista de novo e conferir o aviso na tela inicial, e que no meio de uma partida ele espera ela acabar.
5. **Prévia do link, "Sobre", acessibilidade e desempenho.**
   **Validate**: Lighthouse com 90 ou mais; foco pelo teclado passa por todos os botões.
6. **Documentação**: README com o passo a passo para publicar uma versão nova.

## Risks
| Risk | Mitigation |
|---|---|
| O aluno fica preso numa versão velha guardada no celular | Versão calculada pelo conteúdo, aviso de atualização e teste que impede publicar com a lista desatualizada |
| Atualizar no meio da partida apaga o jogo | A atualização espera a partida acabar |
| iPhone tem suporte parcial a PWA | Tags específicas do iPhone; o jogo continua funcionando normalmente no navegador |
| Os créditos ficam públicos sem confirmação | Confirmar com você antes de publicar |

## Acceptance Criteria
- [x] All tasks complete
- [x] `node --test` passa
- [x] Instalável no Android (Chrome) e adicionável à tela inicial no iPhone
- [x] Partida completa sem internet depois da primeira visita
- [x] Versão nova chega ao aluno sem interromper uma partida
- [ ] Lighthouse com 90 ou mais em desempenho, acessibilidade e boas práticas — o Lighthouse não está disponível no ambiente de desenvolvimento. As mesmas checagens foram feitas à mão: o Chrome não aponta nenhum erro de instalabilidade, todos os textos passam no contraste WCAG AA, todos os controles têm nome, o foco é visível pelo teclado e o jogo guarda 566 KB offline. Falta rodar o Lighthouse num navegador.
