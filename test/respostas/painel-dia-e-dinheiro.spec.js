/**
 * As páginas do dia a dia e do dinheiro do admin com o que elas não esperam: node test/navegador.mjs --congelar respostas/painel-dia-e-dinheiro.spec.js
 * 1) cada campo de um item zerado, enorme ou com uma situação nova, na lista e com a folha aberta; 2) cada ação recusada de todo jeito: diz o que houve, dá a saída e não perde o que foi escolhido.
 * As páginas ainda leem o exemplo: o estrago entra pelo que muda nele (services/admin/store.js), que é o formato que a tela lê com ou sem a API.
 */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, AGORA, cru, expect, guardar, largura, noAdmin, problema } from "../apoio/tela.js";

/** Recusa de propósito aparece no console; erro da página reprova. */
const test = cru.extend({ page: async ({ page }, usar) => {
  const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.erros = erros;
  await page.clock.install({ time: new Date(AGORA) }); await usar(page); expect(erros, "a página deu erro").toEqual([]);
} });
const QUEBROU = /Algo saiu do lugar|undefined|NaN|\[object|Invalid Date|Application error|Unhandled|\bnull\b/;
const GRANDE = "Responsabilidade do estabelecimento, sem reconhecimento. ".repeat(11).trim(), T = "", N = 0, L = [];
/** rota, assunto e id em services/admin/store.js, e o valor neutro de cada campo. situacao: campos com lista fechada de valores, que podem ganhar um novo. */
const TELAS = [
  ["/admin/pix", "pix", "pix-0", { nome: T, foto: T, motivo: T, total: N, fee: N, missoes: N, items: L, pixTipo: T, chave: T, voltou: N, taxaVoltou: N, retido: N, alerta: null, ate: null, espera: null }, ["pixTipo", "tipo", "modo"]],
  ["/admin/pix?aba=falharam", "pix", "pix-32", { motivo: T, pixTipo: T, items: L, date: null }, ["pixTipo"]],
  ["/admin/pix?aba=feitos", "pix", "pix-33", { motivo: T, pixTipo: T, items: L, pagoEm: null }, ["pixTipo"]],
  ["/admin/recargas", "recargas", "recargas-0", { nome: T, valor: N, recebido: null, motivo: T, por: T, informadaEm: null, comprovante: null }, ["comprovante"]],
  ["/admin/recargas?aba=conferidas", "recargas", "passada-0", { nome: T, valor: N, recebido: null, motivo: T, por: T, informadaEm: null, conferidaEm: null, comprovante: null }, ["fase"]],
  ["/admin/faturas", "faturas", "faturasVencidas-0", { nome: T, total: N, left: N, notaFiscal: T, pagaEm: null }, []],
  ["/admin/faturas?aba=pagas", "faturas", "paga-0", { nome: T, total: N, notaFiscal: T, pagaEm: null }, []],
  ["/admin/retidos", "retidos", "retidos-0", { nome: T, valor: N, motivo: T, texto: T }, ["situacao"]],
  ["/admin/contestacoes", "contestacoes", "contestacoes-0", { de: T, loja: T, role: T, hours: N, valor: N, motivo: T, texto: T }, ["situacao"]],
  ["/admin/contestacoes?aba=fechados", "contestacoes", "contestacao-fim-1", { de: T, resposta: T, credito: null, hours: N }, ["situacao"]],
  ["/admin/cadastros", "cadastros", "cadastros-0", { nome: T, foto: T, cidade: T, docs: L, funcoes: L }, []],
  ["/admin/documentos", "cadastros", "documentos-0", { nome: T, foto: T, name: T, quem: T }, ["doc"]],
  ["/admin/verificacao", "cadastros", "alertas-0", { nome: T, foto: T, docNome: T, nota: T, funcoes: L, decisaoNota: T }, ["origem", "doc"]],
  ["/admin/verificacao?aba=gestores", "cadastros", "vinculos-0", { nome: T, email: T, papel: T, vinculo: T }, ["procuracao", "papel"]],
  ["/admin/missoes/decidir", "horas", "horas-0", { nome: T, place: T, unit: T }, []],
  ["/admin/missoes/decidir", "negadas", "negadas-0", { nome: T, place: T, unit: T, vez: 1 }, []],
  ["/admin/suporte", "atendimento", "suporte-0", { nome: T, foto: T, assunto: T, texto: T, conversa: L, anexos: L, onde: T }, ["situacao", "grupo"]],
  ["/admin/notas", "atendimento", "nota", { nome: T, pessoa: T, loja: T, motivo: T, texto: T, name: T }, ["quem"]],
  ["/admin/camisetas", "atendimento", "camisetas-0", { nome: T, foto: T, tamanho: T, endereco: T, motivo: T }, ["modo"]],
];
const situar = (page, assunto, id, patch) => page.evaluate(([a, i, p]) => {
  const s = JSON.parse(localStorage.getItem("ponto.admin")); s.mudou = p ? { [a]: { [i]: p } } : {};
  localStorage.setItem("ponto.admin", JSON.stringify(s)); window.dispatchEvent(new StorageEvent("storage", { key: "ponto.admin" }));
}, [assunto, id, patch]);
const olhar = async (page) => { await page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); })); return (await page.locator("body").innerText()).match(QUEBROU)?.[0] ?? page.erros.splice(0)[0] ?? ""; };

for (const [rota, assunto, id, campos, situacoes] of TELAS) test(`${rota}, ${id}: nenhum campo estranho derruba a lista nem a folha`, async ({ page }) => {
  test.setTimeout(180_000); await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { volume: id === "nota" ? "muitos" : "comum" } } }); await largura(page, 390);
  const alvo = id === "nota" ? "avaliacoes-0" : id, junto = rota.includes("?") ? "&" : "?", ruins = [];
  const tentativas = [...Object.entries(campos).map(([k, v]) => ["vazio", k, v]), ...Object.entries(campos).filter(([, v]) => v === T).map(([k]) => ["enorme", k, k === "foto" ? "/nao-existe.webp" : k === "tamanho" ? GRANDE.slice(0, 60) : GRANDE]), ...situacoes.map((k) => ["situação nova", k, k === "comprovante" ? { tipo: "x/novo" } : "novidade"])];
  for (const folha of [false, true]) {
    const ir = () => abrir(page, folha ? `${rota}${junto}abrir=${alvo}` : rota); await ir(); if (folha) await expect(page.getByRole("dialog")).toBeVisible();
    for (const [nome, k, v] of tentativas) {
      await situar(page, assunto, alvo, { [k]: v }); let erro = await olhar(page);
      if (!erro && nome === "enorme") erro = (await page.evaluate(defeitos)).join("; ");
      if (erro) { ruins.push(`${folha ? "folha" : "lista"}, ${k} ${nome}: ${erro}`); await situar(page, assunto, alvo, null); await ir(); }
    }
    await situar(page, assunto, alvo, null);
  }
  expect(ruins).toEqual([]);
});

const folhaDe = (page) => page.getByRole("dialog"), botao = (page, nome) => folhaDe(page).getByRole("button", { name: nome, exact: typeof nome === "string" });
const tocar = (...nomes) => async (page) => { for (const n of nomes) await botao(page, n).first().click(); };
const semCodigo = async (page) => { await tocar("O dinheiro chegou")(page); await folhaDe(page).getByText("Meu banco não mostra o código").click(); };
/** rota já com o item aberto, o caminho até a confirmação e o botão que confirma. */
const ACOES = [
  ["marcar um Pix", "/admin/pix?abrir=pix-0", tocar("Marcar como feito"), "Sim, já fiz"],
  ["ver a chave", "/admin/pix?abrir=pix-0", tocar(), "Ver chave"],
  ["registrar devolução", "/admin/pix?aba=feitos&abrir=pix-33", async (p) => { await tocar("O banco devolveu")(p); await folhaDe(p).getByLabel("O que o banco informou").fill("Conta encerrada"); }, "Registrar devolução"],
  ["mandar de novo", "/admin/pix?aba=falharam&abrir=pix-32", tocar(), "Mandar de novo"],
  ["confirmar recarga", "/admin/recargas?abrir=recargas-0", semCodigo, /^Pôr R\$/],
  ["recusar recarga", "/admin/recargas?abrir=recargas-0", tocar("Não chegou", "Não achamos o Pix no extrato"), "Recusar recarga"],
  ["ver comprovante", "/admin/recargas?abrir=recargas-0", tocar(), "Ver comprovante"],
  ["pôr saldo", "/admin/saldos?abrir=u0", tocar("Pôr saldo", "Cortesia do Ponto União"), /^Pôr R\$/],
  ["bloquear empresa", "/admin/faturas?abrir=faturasVencidas-0", async (p) => { await tocar("Bloquear empresa agora")(p); await folhaDe(p).getByRole("group").getByRole("button").first().click(); }, "Bloquear empresa"],
  ["anotar nota fiscal", "/admin/faturas?abrir=faturasVencidas-0", async (p) => { await tocar("Anotar nota fiscal")(p); await folhaDe(p).getByLabel("Número da nota fiscal").fill("123"); }, "Guardar"],
  ["liberar valor", "/admin/retidos?abrir=retidos-0", tocar("Pagar tudo"), /^Liberar R\$/],
  ["descontar", "/admin/retidos?abrir=retidos-0", tocar("Descontar uma parte", "Combinado com a pessoa"), /^Descontar R\$/],
  ["aceitar contestação", "/admin/contestacoes?abrir=contestacoes-0", tocar("Tem razão, pagar a diferença", "O valor por hora estava errado"), /^Pagar mais R\$/],
  ["negar contestação", "/admin/contestacoes?abrir=contestacoes-0", tocar("O valor está certo", "O valor é o que foi publicado na missão"), "Negar"],
  ["abrir documentos do cadastro", "/admin/cadastros?abrir=cadastros-0", tocar(), "Abrir documentos"],
  ["aprovar cadastro", "/admin/cadastros?abrir=cadastros-0", tocar("Abrir documentos", "Aprovar"), "Aprovar"],
  ["não aprovar cadastro", "/admin/cadastros?abrir=cadastros-0", async (p) => { await tocar("Abrir documentos", "Não aprovar")(p); await folhaDe(p).getByRole("group", { name: "Por quê?" }).getByRole("button").first().click(); }, "Não aprovar"],
  ["aprovar documento", "/admin/documentos?abrir=documentos-0", tocar("Abrir documento", "Aprovar"), "Aprovar"],
  ["pedir outro", "/admin/documentos?abrir=documentos-0", async (p) => { await tocar("Abrir documento", "Pedir outro")(p); await folhaDe(p).getByRole("group", { name: /O que houve/ }).getByRole("button").first().click(); }, "Pedir outro"],
  ["liberar da verificação", "/admin/verificacao?abrir=alertas-0", async (p) => { await tocar("Abrir documento", "Está tudo certo, liberar")(p); await folhaDe(p).getByRole("group", { name: "Como você conferiu?" }).getByRole("button").first().click(); }, "Liberar"],
  ["decidir horas", "/admin/missoes/decidir?abrir=horas-0", tocar("Horário da pessoa", "O check-in confirma o horário da pessoa"), "Confirmar decisão"],
  ["entrada negada", "/admin/missoes/decidir?abrir=negadas-0", tocar("Não conta como falta", "O lugar já estava ocupado"), "Confirmar decisão"],
  ["encerrar pedido", "/admin/suporte?abrir=suporte-0", tocar("Encerrar pedido"), "Encerrar pedido"],
  ["separar camiseta", "/admin/camisetas?abrir=camisetas-0", tocar(), /^Marcar como|separad/i],
];
const SAIDA = { mudou: /Ver como ficou|Senha incorreta|Tentar de novo|já foi encerrado/, servidor: "Tentar de novo", permissao: "Você não tem permissão para isso.", limite: /Tente de novo em \d+ s/, "sem-rede": "Tentar de novo" };
for (const [nome, rota, caminho, confirma] of ACOES) test(`${nome}: recusada de todo jeito, diz o que houve e a saída, e depois dá certo`, async ({ page, context }) => {
  test.setTimeout(150_000); await noAdmin(page); await largura(page, 390); await abrir(page, rota); await expect(folhaDe(page)).toBeVisible(); await caminho(page);
  const sim = botao(page, confirma).last();
  for (const [id, saida] of Object.entries(SAIDA)) {
    if (id === "sem-rede") await context.setOffline(true); else await problema(page, id);
    await sim.click(); await page.clock.runFor(1500); const aviso = folhaDe(page).getByRole("alert").filter({ visible: true }).last();
    await expect(aviso, id).toContainText(saida); expect((await aviso.innerText()).length, id).toBeGreaterThan(30); await expect(sim, `${id}: o botão continua ali`).toBeVisible(); expect(await page.evaluate(defeitos), id).toEqual([]);
    if (id === "sem-rede") await context.setOffline(false); else await problema(page, "");
    if (id === "limite") await page.clock.runFor(31000);
  }
  await problema(page, "sessao"); await sim.click(); await page.clock.runFor(1500); await expect(page.getByText(/Entre de novo|Entrar de novo/).first()).toBeVisible();
});
test("a mesma ação tocada duas vezes grava uma vez só", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/recargas?abrir=recargas-0"); await semCodigo(page); await botao(page, /^Pôr R\$/).dblclick(); await expect(folhaDe(page)).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ponto.admin")).acoes.filter((a) => a.acao === "recarga.confirmar").length)).toBe(1);
});
/** O Início, o menu e a agenda somam tudo: um item estranho em qualquer fila não pode derrubar os três. */
test("/admin: um campo estranho em qualquer fila não derruba o Início", async ({ page }) => {
  test.setTimeout(180_000); await noAdmin(page); await largura(page, 390); await abrir(page, "/admin"); const ruins = [];
  for (const [, assunto, id, campos, situacoes] of TELAS.filter(([, , i]) => i !== "nota")) for (const [k, v] of [...Object.entries(campos), ...Object.entries(campos).filter(([, x]) => x === T).map(([c]) => [c, c === "tamanho" ? GRANDE.slice(0, 60) : GRANDE]), ...situacoes.map((c) => [c, "novidade"])]) {
    if (k === "foto") continue; await situar(page, assunto, id, { [k]: v }); const erro = await olhar(page) || (typeof v === "string" && v.length > 50 ? (await page.evaluate(defeitos)).join("; ") : "");
    if (erro) { ruins.push(`${id}, ${k}: ${erro}`); await situar(page, assunto, id, null); await abrir(page, "/admin"); }
  }
  expect(ruins).toEqual([]);
});
