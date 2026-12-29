/**
 * Para os testes com a API de verdade, em test/ligado/: FRENTE=f1 node test/ligado.mjs ligado/arquivo.spec.js
 *   await entrar(page, "autonomo-comum@exemplo.com"); await page.goto("/autonomo");
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cru, expect, jaAceitou } from "./tela.js";
import { FALHA_DE_FORA } from "./telas-do-site.js";

export const SENHA = "senha-de-teste-1";
const APOIO = process.env.APOIO_URL;
if (!APOIO) throw new Error("Rode com: FRENTE=f1 node test/ligado.mjs ligado/arquivo.spec.js");
export { expect };
/** Sem relógio parado: a hora é a mesma da API. A página não pode dar erro no console. `recusas`: as respostas de erro que aquele teste provoca de propósito, como /401.*acesso\/entrar/; o navegador escreve toda recusa ali. */
export const test = cru.extend({
  recusas: [null, { option: true }],
  page: async ({ page, recusas }, usar) => {
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !FALHA_DE_FORA.test(m.text())) erros.push(`${m.text().slice(0, 400)} ${m.location().url ?? ""}`.trim()); });
    await jaAceitou(page);
    await usar(page);
    expect(erros.filter((e) => !recusas?.test(e)), "a página deu erro no console").toEqual([]);
  },
});
const AREA = { autonomo: "autonomo", gestor: "empresa", empresa: "empresa", equipe: "admin", admin: "admin" };
const apoio = async (caminho, method = "POST") => (await fetch(APOIO + caminho, { method })).json();
/** O último código que a API mandou para o e-mail. */
export const codigoDe = async (email) => (await apoio(`/codigo?email=${encodeURIComponent(email)}`, "GET")).codigo;
/** O endereço do último convite mandado para o e-mail. */
export const conviteDe = async (email) => (await apoio(`/link?email=${encodeURIComponent(email)}`, "GET")).link;
/** Apaga tudo e refaz as contas. Os arquivos rodam juntos: só use em rodada de um arquivo só. */
export const refazer = () => apoio("/semear");
export const relogio = (em = "") => apoio(`/relogio?em=${encodeURIComponent(em)}`);
/** Pede direto à API, com a sessão da página. */
export async function pedir(page, method, caminho, corpo, area = "") {
  const r = await page.request.fetch(`/api/v1${caminho}`, { method, data: corpo, headers: { origin: test.info().project.use.baseURL, ...(area && { "X-Area": area === "admin" ? "equipe" : area }) } });
  return { status: r.status(), corpo: await r.json().catch(() => null) };
}
/** A equipe entra com duas etapas, e a API limita quantas vezes a mesma conta entra em seguida: a sessão dela serve para a rodada inteira. Uma que caiu não serve, e entra de novo. A pasta some com a rodada. */
const guardada = (email) => { const d = test.info().project.outputDir; mkdirSync(d, { recursive: true }); return join(d, `sessao-${email.replace(/\W/g, "-")}.json`); };
async function voltar(page, email) {
  const f = guardada(email); if (!existsSync(f)) return false;
  await page.context().addCookies(JSON.parse(readFileSync(f, "utf8")));
  const r = await pedir(page, "GET", "/equipe/eu", undefined, "admin"); if (r.status === 200) return true;
  await page.context().clearCookies(); return false;
}
const abrirArea = (page, area) => page.addInitScript((a) => { if (window !== window.top) return; if (!sessionStorage.getItem("teste.entrou")) { sessionStorage.setItem("teste.entrou", "1"); localStorage.setItem(`ponto.sessao.${a}`, "1"); } }, area);
/** Entra sem passar pela tela, como quem já tinha entrado. tipo: só para a conta que tem as duas áreas. */
export async function entrar(page, email, tipo) {
  if (await voltar(page, email)) { await abrirArea(page, "admin"); return "admin"; }
  const pedido = () => pedir(page, "POST", "/acesso/entrar", { email, senha: SENHA, ...(tipo && { tipo }) });
  // Dois testes entrando na mesma conta de duas etapas: a API só manda outro código depois de 30 segundos. É a regra dela: espera uma vez, porque cada pedido também gasta tentativa.
  const desde = Date.now(); let r = await pedido(); if (r.status === 429) await expect.poll(async () => { if (Date.now() - desde < 31_000) return 429; r = await pedido(); return r.status; }, { timeout: 70_000, intervals: [31_000] }).not.toBe(429);
  if (r.corpo?.duasEtapas) r = await pedir(page, "POST", "/acesso/codigo/conferir", { email, uso: "duasEtapas", code: await codigoDe(email) });
  if (r.status !== 200) throw new Error(`${email} não entrou: ${r.status} ${JSON.stringify(r.corpo)}`);
  const area = AREA[r.corpo.tipo];
  if (area === "admin") writeFileSync(guardada(email), JSON.stringify(await page.context().cookies()));
  await abrirArea(page, area);
  return area;
}
