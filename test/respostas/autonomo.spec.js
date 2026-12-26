/**
 * As telas do autônomo com respostas que elas não esperam, sem a API no ar: node test/navegador.mjs --com-api respostas/autonomo.spec.js
 * 1) cada campo da base nulo, faltando, enorme ou com uma situação nova; 2) toda falha ao ler a base; 3) listas vazias.
 */
import { caminhos, desconhecida, enorme, fingirApi, listasVazias, nulo, semCampo, TODAS } from "../apoio/api-de-mentira.js";
import { abrir, AGORA, cabe, cru, expect } from "../apoio/tela.js";

/** A falha de um pedido aparece no console, e aqui ela é de propósito. Erro da página, não: esse reprova. */
const test = cru.extend({ page: async ({ page }, usar) => {
  const erros = []; page.erros = erros; page.on("pageerror", (e) => erros.push(`${e.message} ${(e.stack ?? "").split("\n").slice(1, 5).map((l) => l.trim().replace(/^at |https?:\/\/[^/]+/g, "")).join(" < ")}`));
  await page.clock.install({ time: new Date(AGORA) }); await usar(page);
  expect(erros, "a página deu erro").toEqual([]);
} });

const TELAS = ["", "/missoes", "/missoes?aba=minhas", "/missoes?aba=salvas", "/ganhos", "/ganhos?aba=extrato", "/ganhos?aba=analise", "/ganhos?aba=gastos", "/perfil", "/perfil?aba=reputacao", "/perfil?aba=cursos", "/perfil?aba=agenda",
  "/documentos", "/documentos?aba=dados", "/documentos?aba=lgpd", "/camiseta", "/comunidade", "/regras", "/pausa", "/configuracoes"];
const QUEBROU = /Algo saiu do lugar|undefined|NaN|\[object|Invalid Date|Application error|Unhandled/;
/** De quem é a base e a própria versão dela: quem estraga isto é a falha de leitura, testada à parte. */
const FORA = /^(conta|versao|partes|agora|configVersao)(\.|$)/;
/** O que tem uma lista fechada de valores e pode ganhar um novo depois que a pessoa abriu o aplicativo. */
const SITUACAO = /(status|stage|situacao|estado|modo|kind|tipo|role|reason)$/;

/** Lê a base de novo com o estrago e espera a tela redesenhar. Devolve o que há de errado, ou "". */
async function reler(page, api) {
  const antes = api.pedidos("GET /autonomo/base").length;
  await page.evaluate(() => window.dispatchEvent(new Event("procurar")));
  const leu = await expect.poll(() => api.pedidos("GET /autonomo/base").length, { timeout: 6000 }).toBeGreaterThan(antes).then(() => true, () => false);
  if (!leu) return `a tela morreu: ${page.erros.splice(0)[0] ?? ""}`;
  await page.evaluate(() => new Promise((r) => { setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 60); }));
  if (page.erros.length) return page.erros.splice(0)[0];
  if (!(await page.locator("h1").filter({ visible: true }).count())) return "sem título";
  return (await page.locator("body").innerText()).match(QUEBROU)?.[0] ?? "";
}
for (const tela of TELAS) test(`/autonomo${tela}: nenhum campo estranho da base derruba a tela`, async ({ page }) => {
  test.setTimeout(300_000);
  const api = await fingirApi(page), limpa = api.agora(), todos = caminhos(limpa).filter((c) => !FORA.test(c)), ruins = [];
  const volta = () => api.base((b) => { for (const k of Object.keys(b)) delete b[k]; Object.assign(b, structuredClone(limpa)); });
  await abrir(page, `/autonomo${tela}`);
  const tentar = async (nome, estrago, lista) => {
    volta(); api.base((b) => lista.forEach((c) => estrago(c)(b)));
    const erro = await reler(page, api);
    if (!erro) return;
    if (lista.length === 1) { ruins.push(`${nome} ${lista[0]}: ${erro}`); volta(); await page.evaluate(() => localStorage.removeItem("ponto.base.autonomo")).catch(() => {}); await abrir(page, `/autonomo${tela}`); page.erros.length = 0; return; }
    const meio = Math.ceil(lista.length / 2);
    for (const parte of [lista.slice(0, meio), lista.slice(meio)]) await tentar(nome, estrago, parte);
  };
  // Juntos só os do mesmo nível: estragar a lista inteira esconderia o estrago de dentro dela.
  const niveis = Map.groupBy(todos, (c) => c.split(".").length).values(), textos = todos.filter((c) => typeof c.split(".").reduce((o, k) => o?.[k], limpa) === "string" && !/(^|\.)(id|date|day|data|on|em|at|startsAt|opensOn|ate|until|due)$/i.test(c));
  for (const nivel of niveis) for (const [nome, estrago] of [["nulo em", nulo], ["sem", semCampo]]) await tentar(nome, estrago, nivel);
  await tentar("situação nova em", desconhecida, textos.filter((c) => SITUACAO.test(c)));
  await tentar("texto enorme em", enorme, textos.filter((c) => !SITUACAO.test(c)));
  expect(ruins).toEqual([]);
});
test("todas as listas vazias: as telas abrem, explicam o vazio e cabem", async ({ page }) => {
  test.setTimeout(240_000);
  const api = await fingirApi(page); api.base(listasVazias);
  for (const tela of TELAS) { await abrir(page, `/autonomo${tela}`); expect.soft(await page.locator("body").innerText(), tela).not.toMatch(QUEBROU); await cabe(page); }
});
const SAI = new Set(["nao-entrou"]);
for (const [nome, resposta] of Object.entries(TODAS)) if (!SAI.has(nome)) test(`falha ao ler a base (${nome}): a tela diz que não abriu, com saída, e volta quando a API volta`, async ({ page }) => {
  const api = await fingirApi(page), boa = api.agora(); api.quando("GET /autonomo/base", resposta);
  await abrir(page, "/autonomo/ganhos");
  const main = page.getByRole("main"); await expect(main).toContainText("Esta tela não abriu"); await expect(main).not.toContainText(/R\$/); // sem dado, nenhum valor inventado
  api.quando("GET /autonomo/base", () => ({ corpo: { ...boa, partes: undefined, versao: "voltou" } }));
  await main.getByRole("button", { name: /Tentar de novo/ }).click(); await expect(main).toContainText("Próximo Pix");
});
