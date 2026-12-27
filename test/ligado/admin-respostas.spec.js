/**
 * As 24 páginas do admin com respostas que a tela não espera, em cima dos dados da API de verdade: FRENTE=f8 node test/ligado.mjs ligado/admin-respostas.spec.js --workers=1
 * Todo pedido de leitura da página é estragado de uma vez: caiu, recusou, veio vazio, sem campo, com nulo, texto enorme e situação nova. Nada pode quebrar, mentir que está vazio nem passar da largura.
 */
import { defeitos } from "../apoio/defeitos.js";
import { entrar, expect } from "../apoio/ligado.js";
import { cru, quieta } from "../apoio/tela.js";

const test = cru.extend({ page: async ({ page }, usar) => { const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.erros = erros; await usar(page); } });
const RUIM = /Algo saiu do lugar|undefined|NaN|\[object|Invalid Date|Application error|Unhandled|\bnull\b/, DIZ = /não abriu|Tentar de novo|Tente de novo|conexão|Sem internet|Não deu/i;
const TOPICOS = ["taxas", "automatico", "funcoes", "textos", "avisos", "listas", "contatos", "donos", "historico"];
const PAGINAS = ["", "cadastros", "documentos", "verificacao", "verificacao?aba=gestores", "missoes", "missoes?aba=passadas", "missoes/decidir", "suporte", "notas", "camisetas", "pix", "pix?aba=feitos", "retidos", "contestacoes", "recargas", "saldos", "faturas", "ganho", "pessoas", "empresas", "cursos", "comunidade", "dicas", "registro", "configuracoes", ...TOPICOS.map((t) => `sistema?topico=${t}`)];
const ENORME = "Responsabilidade do estabelecimento, sem reconhecimento. ".repeat(6).trim();
/** Os ids e as datas ligam uma leitura à outra: trocá-los provaria outra coisa. */
const FIXO = /^(id|conta|contaId|chave|versao|tipo|area|competencia|mes)$|Id$/, DATA = /^\d{4}-\d\d/;
const mexer = (v, fn, k = "") => (Array.isArray(v) ? v.map((x) => mexer(x, fn, k)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([c, x]) => [c, mexer(x, fn, c)]).filter(([, x]) => x !== undefined)) : FIXO.test(k) ? v : fn(v, k));
const CORPO = {
  "campos nulos": (c) => mexer(c, () => null), "sem os campos": (c) => mexer(c, () => undefined),
  "textos enormes": (c) => mexer(c, (v, k) => (typeof v === "string" && v && !DATA.test(v) && /nome|name|texto|text|motivo|place|unit|assunto|cidade|razao|email|nota/i.test(k) ? ENORME : v)),
  "situação nova": (c) => mexer(c, (v, k) => (typeof v === "string" && /situacao|status|stage|etapa|fase|papel|origem|modo|acao/i.test(k) ? "novidade" : v)),
  "números zerados": (c) => mexer(c, (v) => (typeof v === "number" ? 0 : v)), "números negativos": (c) => mexer(c, (v) => (typeof v === "number" ? -1 : v)), "listas nulas": (c) => JSON.parse(JSON.stringify(c), (k, v) => (Array.isArray(v) ? null : v)),
};
/** Configurações é um índice fixo: o que ela lê é só o do menu, e cada assunto avisa quando não abre. */
const INTEIRA = { 500: { status: 500, json: { error: "interno", message: "Algo deu errado." } }, 503: { status: 503, body: "" }, "sem rede": null, vazia: { status: 200, json: {} }, nula: { status: 200, json: null }, "não é JSON": { status: 200, contentType: "text/html", body: "<html>Entre na rede</html>" } };

for (const pagina of PAGINAS) test(`/admin/${pagina}: nenhuma resposta estranha derruba, engana ou estoura a tela`, async ({ page }) => {
  test.setTimeout(240_000); await entrar(page, "admin@exemplo.com"); await page.setViewportSize({ width: 390, height: 844 });
  let modo = "", lidos = new Set(); const ruins = [], tela = `/admin/${pagina}`.replace(/\/$/, "");
  const andando = new Set(); page.on("request", (r) => /\/api\/v1\/equipe\//.test(r.url()) && andando.add(r)); for (const fim of ["requestfinished", "requestfailed"]) page.on(fim, (r) => andando.delete(r));
  page.on("framenavigated", (f) => f === page.mainFrame() && andando.clear());
  await page.route(/\/api\/v1\/equipe\/(?!eu(\?|$))/, async (rota) => {
    const r = rota.request(); if (r.method() !== "GET") return rota.continue(); lidos.add(new URL(r.url()).pathname);
    if (!modo) return rota.continue(); if (modo in INTEIRA) return INTEIRA[modo] ? rota.fulfill(INTEIRA[modo]) : rota.abort("internetdisconnected");
    const v = await rota.fetch(), c = await v.json().catch(() => null); return rota.fulfill({ status: v.status(), json: c && v.ok() ? CORPO[modo](c) : c });
  });
  const ver = async (nome) => {
    modo = nome; await page.goto(tela); await expect(page.locator("h1").filter({ visible: true }).first(), `${tela} ${nome}`).toBeVisible({ timeout: 60_000 }); await expect.poll(() => andando.size, { timeout: 60_000 }).toBe(0); await quieta(page);
    const t = await page.locator("body").innerText(), achou = t.match(RUIM); if (achou) ruins.push(`${nome}: ${t.slice(Math.max(0, achou.index - 60), achou.index + 40).replace(/\s+/g, " ")}`);
    if (!(nome in INTEIRA) && nome !== "listas nulas" && /Esta tela não abriu/.test(t)) ruins.push(`${nome}: a tela desistiu de abrir`); // certo quando nada chegou, ou quando a API diz que há itens e não os manda: "nenhuma missão" seria mentira
    for (const e of page.erros.splice(0)) ruins.push(`${nome}: erro na página, ${e.slice(0, 160)}`);
    if (nome in INTEIRA && lidos.size && pagina !== "configuracoes" && !/^(vazia|nula)$/.test(nome) && !DIZ.test(t)) ruins.push(`${nome}: não diz o que houve: ${t.replace(/\s+/g, " ").slice(-160)}`);
    if (nome === "textos enormes" || nome === "") for (const d of await page.evaluate(defeitos)) ruins.push(`${nome || "normal"}: ${d}`);
  };
  await ver(""); if (!lidos.size) test.info().annotations.push({ type: "sem leitura própria", description: tela });
  for (const nome of [...Object.keys(CORPO), ...Object.keys(INTEIRA)]) await ver(nome);
  await ver(""); expect.soft(ruins, tela).toEqual([]);
});
