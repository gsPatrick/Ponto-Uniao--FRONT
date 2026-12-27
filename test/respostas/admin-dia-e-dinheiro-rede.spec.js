/**
 * As 16 páginas do dia a dia e do dinheiro, ligadas, com o que a rede pode responder: node test/navegador.mjs --com-api respostas/admin-dia-e-dinheiro-rede.spec.js
 * 1) sem dados; 2) cada campo do primeiro item ausente, nulo, novo ou enorme; 3) lista que falhou, demorou, veio quebrada ou foi recusada; 4) arquivo ausente, vencido e trocado por uma página da rede.
 * As respostas em apoio/respostas/painel.json saíram da API de verdade: GRAVAR=... FRENTE=f4 node test/ligado.mjs ligado/admin-dia-e-dinheiro.spec.js
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { caminhos, demora, desconhecida, enorme, fingirApi, NAO_E_JSON, nulo, recusa, semCampo, SEM_REDE, VAZIA } from "../apoio/api-de-mentira.js";
import { cabe, cru, expect, quieta } from "../apoio/tela.js";

const GRAVADO = JSON.parse(readFileSync(join(process.cwd(), "test/apoio/respostas/painel.json"), "utf8"));
const RUIM = /Algo saiu do lugar|undefined|NaN|\[object|Invalid Date|Application error|Unhandled|\bnull\b|Documento de exemplo|Comprovante de exemplo/;
const test = cru.extend({ page: async ({ page }, usar) => { const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.erros = erros; await page.setViewportSize({ width: 390, height: 844 }); await usar(page); expect(erros, "a página deu erro").toEqual([]); } });
/** página e as listas principais dela. */
const PAGINAS = {
  "/admin": ["/equipe/filas", "/equipe/agenda", "/equipe/painel", "/equipe/dinheiro/caixa", "/equipe/dinheiro/repasses/semana", "/equipe/dinheiro/ganho", "/equipe/auditoria", "/equipe/missoes"],
  "/admin/cadastros": ["/equipe/cadastros"], "/admin/documentos": ["/equipe/documentos", "/equipe/carteiras"], "/admin/verificacao": ["/equipe/alertas"], "/admin/verificacao?aba=gestores": ["/equipe/vinculos"], "/admin/missoes": ["/equipe/missoes"],
  "/admin/missoes/decidir": ["/equipe/missoes/horas", "/equipe/missoes/negadas", "/equipe/missoes/suspensoes"], "/admin/missoes/decidir?aba=faltas": ["/equipe/missoes/faltas"], "/admin/suporte": ["/equipe/pedidos"], "/admin/notas": ["/equipe/avaliacoes"], "/admin/camisetas": ["/equipe/camisetas"],
  "/admin/pix": ["/equipe/dinheiro/repasses"], "/admin/retidos": ["/equipe/dinheiro/retidos"], "/admin/contestacoes": ["/equipe/dinheiro/contestacoes"], "/admin/recargas": ["/equipe/dinheiro/recargas"], "/admin/saldos": ["/equipe/dinheiro/saldos"], "/admin/faturas": ["/equipe/dinheiro/faturas"], "/admin/ganho": ["/equipe/dinheiro/ganho"],
};
/** Responde o que foi gravado; estrago: { caminho, mudar(corpo) }, ou troca a resposta inteira. */
async function montar(page, { onde = [], mudar, trocar } = {}) {
  const api = await fingirApi(page, "admin"), rotas = new Map(); let estrago = { onde, mudar, trocar };
  for (const [k, corpo] of Object.entries(GRAVADO)) { const [pedido, busca = ""] = k.split("?"); if (!rotas.has(pedido)) rotas.set(pedido, new Map()); rotas.get(pedido).set(new URLSearchParams(busca).toString(), corpo); }
  const responder = (pedido, por) => (feito) => {
    const caminho = pedido.split(" ")[1], bate = estrago.onde.includes(caminho); if (bate && estrago.trocar) return estrago.trocar;
    const corpo = structuredClone(por.get(new URLSearchParams(feito.busca).toString()) ?? (Array.isArray([...por.values()][0]?.itens) ? { itens: [], total: 0, proximo: null } : [...por.values()][0]));
    if (bate) estrago.mudar?.(corpo); return { corpo };
  };
  for (const [pedido, por] of rotas) if (pedido !== "GET /config") api.quando(pedido, responder(pedido, por));
  return { api, estragar: (e) => { estrago = { onde: [], ...e }; } };
}
const abrir = async (page, tela) => { await page.goto(tela); await expect(page.locator("h1").filter({ visible: true }).first(), tela).toBeVisible({ timeout: 60_000 }); await quieta(page); };
const olhar = async (page) => (await page.locator("body").innerText()).match(RUIM)?.[0] ?? page.erros.splice(0)[0] ?? "";
const zerar = (v) => { if (Array.isArray(v)) { v.length = 0; return; } for (const k of Object.keys(v ?? {})) if (typeof v[k] === "number") v[k] = 0; else if (v[k] && typeof v[k] === "object") zerar(v[k]); };

for (const [tela, listas] of Object.entries(PAGINAS)) {
  test(`${tela}: sem nenhum dado`, async ({ page }) => { await montar(page, { onde: [...new Set([...listas, "/equipe/filas", "/equipe/agenda"])], mudar: zerar }); await abrir(page, tela); expect(await olhar(page)).toBe(""); await cabe(page); });
  test(`${tela}: cada campo ausente, nulo, novo ou enorme`, async ({ page }) => {
    test.setTimeout(400_000); const { estragar } = await montar(page), ruins = [];
    for (const lista of listas) {
      const chave = Object.keys(GRAVADO).find((k) => k.split("?")[0] === `GET ${lista}` && (GRAVADO[k].itens?.length || !GRAVADO[k].itens)); if (!chave) { ruins.push(`${lista}: nada gravado`); continue; }
      const todos = caminhos(GRAVADO[chave]).filter((c) => !/^(proximo|total)$|\.id$/.test(c)), texto = (c) => typeof c.split(".").reduce((o, k) => o?.[k], GRAVADO[chave]) === "string";
      // Um tipo de estrago por vez, em todos os campos de baixo juntos; se quebrar, um por um para achar qual.
      const folhas = todos.filter((c) => !todos.some((d) => d.startsWith(`${c}.`)));
      for (const [nome, fazer, quais] of [["ausente", semCampo, folhas], ["nulo", nulo, folhas], ["grupo ausente", semCampo, todos.filter((c) => !folhas.includes(c) && !/^itens(\.0)?$/.test(c))], ["novo", desconhecida, folhas.filter(texto)], ["enorme", enorme, folhas.filter((c) => texto(c) && /nome|name|texto|text|motivo|assunto|place|unit|loja|pessoa|nota/i.test(c))]]) {
        const tentar = async (cs) => { estragar({ onde: [lista], mudar: (b) => { for (const c of cs) fazer(c)(b); } }); await abrir(page, tela); const l = page.locator("main").getByRole("listitem").getByRole("button").first(); if (tela !== "/admin" && await l.count()) { await l.click(); await quieta(page); } return olhar(page); };
        if (!quais.length || !(await tentar(quais))) { if (nome === "enorme") await cabe(page); continue; }
        for (const c of quais) { const r = await tentar([c]); if (r) ruins.push(`${lista} ${c} ${nome}: ${r}`); if (ruins.length > 12) break; }
      }
    }
    expect(ruins).toEqual([]);
  });
  test(`${tela}: a lista falha, é recusada, demora ou vem quebrada`, async ({ page }) => {
    test.setTimeout(200_000); const { estragar } = await montar(page), ruins = [], principal = listas[0];
    for (const [nome, r] of Object.entries({ "500": recusa("interno"), "503": recusa("fora-do-ar"), "sem rede": SEM_REDE, vazia: VAZIA, "não é JSON": NAO_E_JSON, "403": recusa("sem-permissao"), "404": recusa("nao-existe"), itens: { corpo: { itens: null } }, demora: demora(1500, { corpo: { itens: [], total: 0, proximo: null } }) })) {
      estragar({ onde: [principal], trocar: r }); const veio = nome === "demora" && page.waitForResponse((x) => new URL(x.url()).pathname.endsWith(principal.split("?")[0])); await page.goto(tela); await veio; await quieta(page);
      const t = await page.locator("body").innerText(), q = await olhar(page); if (q) ruins.push(`${nome}: ${q}`); if (/^(500|503|sem rede|vazia|não é JSON)$/.test(nome) && !/não abriu|Tentar de novo|Tente de novo|conexão/i.test(t)) ruins.push(`${nome}: não diz o que houve: ${t.slice(0, 160)}`);
    }
    estragar({}); await abrir(page, tela); expect(await olhar(page)).toBe(""); expect(ruins).toEqual([]);
  });
}
test("arquivo: vencido busca outro endereço; ausente e trocado dizem que não abriu; nunca o exemplo", async ({ page }) => {
  const { api } = await montar(page), folha = page.getByRole("dialog").last(), png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const abrirDoc = async () => { await abrir(page, "/admin/cadastros"); await page.locator("main").getByRole("listitem").filter({ hasText: "Nina Prado" }).getByRole("button").first().click(); await folha.getByRole("button", { name: "Abrir documentos", exact: true }).click(); };
  const buscas = []; await page.route("**/api/v1/arquivos/*/conteudo", (r) => { buscas.push(new URL(r.request().url()).pathname); return buscas.length === 1 ? r.fulfill({ status: 404, contentType: "application/json", body: '{"error":"nao-existe","message":"Não existe."}' }) : r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(png, "base64") }); });
  await abrirDoc(); await expect(folha.locator("img[src^=blob]").first()).toBeVisible(); /* em desenvolvimento o React monta duas vezes: duas buscas ao abrir e uma depois de reler */ await quieta(page); expect(buscas.filter((u) => u === buscas[0]).length, "duas ao abrir e uma com o endereço novo").toBe(3); expect(api.pedidos("GET /equipe/cadastros/:id").length, "releu o cadastro uma vez").toBe(2);
  for (const resposta of [{ status: 404, contentType: "application/json", body: '{"error":"nao-existe","message":"x"}' }, { status: 503, contentType: "application/json", body: "{}" }, { status: 200, contentType: "text/html", body: "<html>Entre na rede</html>" }, { status: 200, contentType: "image/jpeg", body: "isto não é uma foto" }]) {
    await page.unroute("**/api/v1/arquivos/*/conteudo"); await page.route("**/api/v1/arquivos/*/conteudo", (r) => r.fulfill(resposta)); await abrirDoc();
    await expect(folha.getByText("Este arquivo não abriu")).toBeVisible(); await expect(folha.locator("img[src^=data]")).toHaveCount(0); expect(await olhar(page)).toBe("");
  }
  await page.unroute("**/api/v1/arquivos/*/conteudo"); await page.route("**/api/v1/arquivos/*/conteudo", (r) => r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(png, "base64") }));
  await folha.getByRole("button", { name: "Tentar de novo", exact: true }).click(); await expect(folha.locator("img[src^=blob]").first()).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toMatch(/arquivos\//);
});
