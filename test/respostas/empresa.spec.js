/**
 * As telas da empresa com respostas que elas não esperam, sem a API no ar: node test/navegador.mjs --com-api respostas/empresa.spec.js
 * 1) cada campo da base nulo, faltando, enorme ou com uma situação nova; 2) toda falha ao ler a base; 3) listas vazias; 4) cada papel e cada empresa que não pode publicar.
 * empresa-cheia.json é a resposta da API de verdade, em banco de teste, com o que a gravada não tem: toda situação de pessoa, fatura vencida, contestação,
 * recarga aberta, convite, modelo, pedido ao suporte e uma unidade já removida.
 */
import { readFileSync } from "node:fs";
import { caminhos, desconhecida, enorme, fingirApi, listasVazias, nulo, semCampo, TODAS } from "../apoio/api-de-mentira.js";
import { abrir, cabe, cru, expect } from "../apoio/tela.js";

const CHEIA = JSON.parse(readFileSync("test/respostas/empresa-cheia.json", "utf8"));
/** A falha de um pedido aparece no console, e aqui ela é de propósito. Erro da página, não: esse reprova. */
const test = cru.extend({ page: async ({ page }, usar) => {
  const erros = []; page.erros = erros; page.on("pageerror", (e) => erros.push(`${e.message} ${(e.stack ?? "").split("\n").slice(1, 3).map((l) => l.trim().replace(/\(.*\/|\)|\?[^:]*/g, "")).join(" < ")}`));
  await page.clock.install({ time: new Date(CHEIA.agora) }); await usar(page);
  expect(erros, "a página deu erro").toEqual([]);
} });

const TELAS = ["", "/missoes", "/missoes?aba=conferir", "/missoes?aba=encerradas", "/nova", "/faturas", "/faturas?aba=fatura", "/faturas?aba=saldo", "/faturas?aba=gastos", "/faturas?aba=estornos",
  "/conta", "/conta?aba=unidades", "/conta?aba=gestores", "/conta?aba=pessoas", "/conta?aba=cobranca", "/documentos", "/documentos?aba=dados", "/documentos?aba=lgpd", "/regras", "/configuracoes"];
const QUEBROU = /Algo saiu do lugar|undefined|NaN|\[object|Invalid Date|Application error|Unhandled/;
/** O número interno de uma unidade ou pessoa nunca aparece para ninguém. */
const INTERNO = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/;
/** De quem é a base e a própria versão dela: quem estraga isto é a falha de leitura, testada à parte. */
const FORA = /^(conta|versao|partes|agora|configVersao|regrasVersao)(\.|$)/;
const SITUACAO = /(status|stage|situacao|state|estado|modo|kind|tipo|role|roleId|papel|reason|fase|segmento|pagamento)$/;

async function abrirCheia(page) {
  const api = await fingirApi(page, "empresa");
  api.base((b) => { for (const k of Object.keys(b)) delete b[k]; Object.assign(b, structuredClone(CHEIA)); });
  return api;
}
/** Lê a base de novo com o estrago e espera a tela redesenhar. Devolve o que há de errado, ou "". A tela que caiu não lê mais: isso também é erro. */
async function reler(page, api) {
  const antes = api.pedidos("GET /empresa/base").length;
  await page.evaluate(() => window.dispatchEvent(new Event("procurar")));
  await expect.poll(() => api.pedidos("GET /empresa/base").length, { timeout: 5000 }).toBeGreaterThan(antes).catch(() => {});
  if (api.pedidos("GET /empresa/base").length === antes) return "a tela parou de ler";
  await page.evaluate(() => new Promise((r) => { setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 60); }));
  if (page.erros.length) return page.erros.splice(0)[0];
  if (!(await page.locator("h1").filter({ visible: true }).count())) return "sem título";
  return (await page.locator("body").innerText()).match(QUEBROU)?.[0] ?? "";
}
for (const tela of TELAS) test(`/empresa${tela}: nenhum campo estranho da base derruba a tela`, async ({ page }) => {
  test.setTimeout(300_000);
  const api = await abrirCheia(page), limpa = api.agora(), todos = caminhos(limpa).filter((c) => !FORA.test(c)), ruins = [];
  const volta = () => api.base((b) => { for (const k of Object.keys(b)) delete b[k]; Object.assign(b, structuredClone(limpa)); });
  await abrir(page, `/empresa${tela}`);
  const inteira = await page.locator("body").innerText(); expect(inteira).not.toMatch(QUEBROU); expect(inteira).not.toMatch(INTERNO);
  const tentar = async (nome, estrago, lista) => {
    volta(); api.base((b) => lista.forEach((c) => estrago(c)(b)));
    const erro = await reler(page, api);
    if (!erro) return;
    volta(); await abrir(page, `/empresa${tela}`); page.erros.length = 0;
    if (lista.length === 1) { ruins.push(`${nome} ${lista[0]}: ${erro}`); return; }
    const meio = Math.ceil(lista.length / 2);
    for (const parte of [lista.slice(0, meio), lista.slice(meio)]) await tentar(nome, estrago, parte);
  };
  // Juntos só os do mesmo nível: estragar a lista inteira esconderia o estrago de dentro dela.
  const niveis = Map.groupBy(todos, (c) => c.split(".").length).values(), textos = todos.filter((c) => typeof c.split(".").reduce((o, k) => o?.[k], limpa) === "string" && !/(^|\.)(id|date|day|data|on|em|at|startsAt|opensOn|ate|until|due|key|vencimento|last|\w+Em)$/i.test(c));
  for (const nivel of niveis) for (const [nome, estrago] of [["nulo em", nulo], ["sem", semCampo]]) await tentar(nome, estrago, nivel);
  await tentar("situação nova em", desconhecida, textos.filter((c) => SITUACAO.test(c)));
  await tentar("texto enorme em", enorme, textos.filter((c) => !SITUACAO.test(c)));
  expect(ruins).toEqual([]);
});
test("todas as listas vazias: as telas abrem, explicam o vazio e cabem", async ({ page }) => {
  test.setTimeout(240_000);
  const api = await abrirCheia(page); api.base(listasVazias);
  for (const tela of TELAS) { await abrir(page, `/empresa${tela}`); expect.soft(await page.locator("body").innerText(), tela).not.toMatch(QUEBROU); await cabe(page); }
});
const SAI = new Set(["nao-entrou"]);
for (const [nome, resposta] of Object.entries(TODAS)) if (!SAI.has(nome)) test(`falha ao ler a base (${nome}): a tela diz que não abriu, com saída, e volta quando a API volta`, async ({ page }) => {
  const api = await abrirCheia(page), boa = api.agora(); api.quando("GET /empresa/base", resposta);
  await abrir(page, "/empresa/faturas");
  const main = page.getByRole("main"); await expect(main).toContainText("Esta tela não abriu"); await expect(main).not.toContainText(/R\$/); // sem dado, nenhum valor inventado
  api.quando("GET /empresa/base", () => ({ corpo: { ...boa, partes: undefined, versao: "voltou" } }));
  await main.getByRole("button", { name: /Tentar de novo/ }).click(); await expect(main).toContainText("Saldo total");
});

/** Cada papel com a resposta que a API manda a ele, e cada motivo de não poder publicar. */
for (const papel of ["gerente", "financeiro"]) test(`papel ${papel}: todas as telas abrem com o que a API manda a ele`, async ({ page }) => {
  test.setTimeout(240_000);
  const api = await abrirCheia(page);
  api.base((b) => {
    b.settings.gestores.find((g) => g.id === b.settings.quem).papel = papel;
    if (papel === "gerente") { Object.assign(b.company, { moves: [], recargas: [], invoices: [] }); Object.assign(b.numeros, { gastoMes: null, gastoPorMes: [] }); for (const k of ["limite", "emailFatura", "pagamento", "pedido", "separar"]) delete b.settings[k]; b.settings.contestadas = []; }
    else for (const m of b.missions) delete m.code;
  });
  for (const tela of TELAS) { await abrir(page, `/empresa${tela}`); const texto = await page.locator("body").innerText(); expect.soft(texto, tela).not.toMatch(QUEBROU); expect.soft(texto, tela).not.toMatch(INTERNO); await cabe(page); }
});
const TEXTO = "Para publicar ou aumentar lugares, falta uma procuração aprovada. Fale com o suporte para saber o que fazer.";
const PARADAS = {
  desativada: [{ conta: "desativada", contaMotivo: "Pedido da empresa." }, /A conta da\s+empresa\s+está desativada/], encerrando: [{ encerramentoPedidoEm: CHEIA.agora }, "A empresa está sendo encerrada"],
  bloqueada: [{ conta: "bloqueada", contaMotivo: "Cadastro em conferência.", contaOrigem: "equipe" }, "A nossa equipe bloqueou a conta"], verificacao: [{ verificacao: true }, "A conta da empresa está em verificação"],
  procuracao: [{ semProcuracao: { estado: "suporte", texto: TEXTO } }, TEXTO],
};
for (const [nome, [settings, diz]] of Object.entries(PARADAS)) test(`empresa que não pode publicar (${nome}): a tela diz por quê e não oferece publicar`, async ({ page }) => {
  const api = await abrirCheia(page); api.base((b) => Object.assign(b.settings, settings));
  await abrir(page, "/empresa/nova"); await expect(page.getByRole("main")).toContainText(diz); await expect(page.getByRole("main").getByRole("button", { name: /^Publicar/ })).toHaveCount(0);
  await abrir(page, "/empresa"); expect(await page.locator("body").innerText()).not.toMatch(QUEBROU); await expect(page.getByRole("main").getByRole("link", { name: /^Publicar missão/ })).toHaveCount(0);
});
