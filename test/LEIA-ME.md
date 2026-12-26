# Testes do site
O padrão do projeto está em `Maturacao/15-padrao-de-testes.md`. Aqui, só o uso.

## Rodar
| Comando | O que faz |
|---|---|
| `npm test` | Sem navegador: `unidade`, `regressao` e `contrato`. Poucos segundos |
| `npm run test:telas` | Fluxos e abertura de todas as telas |
| `npm run test:regressao` | Os erros antigos, com e sem navegador |
| `npm run test:visual` | Vazamento e texto cortado, de 320 a 2560 px, claro e escuro |
| `npm run test:acessibilidade` | Regras WCAG 2.2 AA |
| `npm run test:tudo` | Tudo acima |
| `npm run test:provas` | Desfaz cada correção em uma cópia do site e confere que o teste de tela falha |

Os testes com navegador usam o Chrome do computador e o site em `http://localhost:3010` (`npm run dev`). Outro endereço local: `SITE_URL`. Menos janelas: `TESTE_PARTES=1`.
Com alguém editando o código, acrescente `-- --congelar`: o teste abre um site só dele, de uma cópia só com o que o Git guardaria, nas portas 9800 a 9803. Use sempre na bateria oficial.
Só um navegador de testes roda por vez no computador. Se já houver um aberto, a rodada avisa e espera a vez, na ordem de chegada.
Rodada travada não segura a fila: com 7 minutos sem nenhuma saída, ela encerra o que abriu e termina com erro. Se nem isso conseguir, quem espera passa depois de 9. Script próprio que abre navegador usa `esperarVez()` e põe um limite de tempo nele mesmo.

Se o Chrome abrir e não responder, só ele é trocado, uma vez, e o resumo avisa. Nenhum teste é repetido.
Com menos de 4 GB livres no disco, nada roda. No fim, perfis e capturas da rodada são apagados; para ver a imagem de uma falha, acrescente `-- --manter`.

### Com a API
- `node test/navegador.mjs --com-api respostas/arquivo.spec.js`: o site ligado, e a API de mentira responde o que o teste mandar (`apoio/api-de-mentira.js`).
- `FRENTE=f1 node test/ligado.mjs ligado/arquivo.spec.js`: site e API de verdade, com banco e portas próprios.
- Contas, portas e exemplos: `Maturacao/paginas/BASE-DA-INTEGRACAO.md`.

## Onde pôr
- Conta ou regra: `unidade/` ou `regressao/`, com nome `.test.js`.
- Precisa de navegador: `telas/<área>/`, `regressao/`, `visual/`, com nome `.spec.js`.
- Tela com a API: `respostas/` (cada resposta possível) e `ligado/` (a API de verdade).
- Tela nova: uma linha em `apoio/telas-do-site.js`. Sem ela, `npm test` falha.

## Escrever
- Importe `test` e `expect` de `apoio/tela.js`: a página já vem com o relógio parado em 09/12/2026, 10h, e o teste falha se houver erro no console.
- `guardar(page, {...})` põe os dados antes de abrir. `problema(page, "servidor")` faz a próxima ação falhar. `publicarRegras(page, {...})` troca uma regra em outra aba.
- Tema: `comTema(page, "escuro")` antes de abrir. O site não segue o tema do sistema. Nas telas com login, `abrirTela` confere que chegou na tela pedida.
- `simular(page, "empresa", /^Nome do caso/)` liga um caso do Simular. `cru`, no lugar de `test`, abre sem relógio parado e sem conferir o console.
- **Três volumes**: `comVolume(page, area, "zero" | "comum" | "extremo")`, em `apoio/volumes.js`. O extremo é o "Muitos dados" de Simular. `visual/volumes.spec.js` passa por todas as telas, `folhas.spec.js` abre cada folha com um toque, e `situacoes.spec.js` liga cada caso de Simular: caso novo entra na lista dele.
- O teste não vê feiura. Para olhar: `FOTOS=/pasta npm run test:visual -- --congelar` guarda cada tela em 390 e 1470 px, clara e escura.
- Medida de tela: chame `parada(page)` antes, para a animação de abertura terminar.
- Ache pelo que a pessoa vê: papel, nome e texto. Não use classe de CSS.
- Espere a condição (`await expect(...)`), nunca um tempo fixo.
- Regressão começa com um comentário: o que acontecia, a data e a causa. A de tela ganha uma linha em `regressao/provas.mjs`.
