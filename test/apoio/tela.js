/** Base dos testes de tela: relógio controlado, dados de exemplo novos e falha se a página der erro no console. */
import { test as base, expect } from "@playwright/test";
import { FIRST_RULES } from "../../lib/rules.js";
import { VERSAO } from "../../lib/regras-texto/textos/meta.js";
import { irPara } from "./ir.mjs";
import { navegadorPronto } from "./navegador-pronto.mjs";
import { FALHA_DE_FORA, LEVA_A, RASCUNHOS } from "./telas-do-site.js";

export const AGORA = "2026-12-09T10:00:00-03:00"; // quarta-feira, longe de virada de dia e feriado
/** Como quem já leu e aceitou os termos na porta. O teste da própria porta apaga com `semAceite`. */
export const jaAceitou = (page) => page.addInitScript((v) => { if (!sessionStorage.getItem("teste.sem-aceite")) localStorage.setItem("ponto.termos", v); for (const a of ["autonomo", "empresa", "admin"]) localStorage.setItem(`ponto.codigo-depois.${a}`, "1"); }, VERSAO); // e já viu o convite do código
export const semAceite = (page) => page.evaluate(() => { sessionStorage.setItem("teste.sem-aceite", "1"); localStorage.removeItem("ponto.termos"); });
/** Só o navegador conferido, sem relógio parado nem cobrança de console: para quem impede os arquivos da página de chegar. */
export const cru = base.extend({
  browser: [async ({ browser, playwright }, usar) => {
    const pronto = await navegadorPronto(browser, () => playwright.chromium.launch());
    await usar(pronto);
    if (pronto !== browser) await pronto.close();
  }, { scope: "worker" }],
});
export const test = cru.extend({
  page: async ({ page }, usar) => {
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !FALHA_DE_FORA.test(m.text())) erros.push(m.text().slice(0, 400)); });
    await jaAceitou(page);
    await page.clock.install({ time: new Date(AGORA) });
    await usar(page);
    expect(erros, "a página deu erro no console").toEqual([]);
  },
});
export { expect };
/** Abre e espera a tela pronta: título à vista e letras carregadas. A falta do h1 é cobrada em acessibilidade/titulo.spec.js. */
export async function abrir(page, caminho) {
  await irPara(page, caminho);
  await expect(page.locator("h1,h2").filter({ visible: true }).first()).toBeVisible({ timeout: 45_000 });
  await page.evaluate(() => document.fonts.ready.then(() => {}));
}
/** Espera as animações que têm fim. No meio delas, cor e largura ainda são de passagem. */
export const parada = (page) => expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().endTime !== Infinity).length)).toBe(0);
/** Guarda cada aviso do rodapé desde já. Devolve a lista: um aviso que apareceu e sumiu também conta. */
export async function avisosDe(page) {
  await page.evaluate(() => { window.avisosDoTeste = []; window.addEventListener("aviso", (e) => window.avisosDoTeste.push(e.detail)); });
  return async () => { await reagiu(page); return page.evaluate(() => window.avisosDoTeste); };
}
/** Espera a tela terminar de reagir. Sem isto, "o aviso não apareceu" passa só porque foi conferido cedo demais. */
export const reagiu = (page) => page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); }));
/** Troca a largura e só volta com ela valendo. Dois quadros podem passar antes de a janela mudar, e a medida sairia com a letra da largura velha. */
export async function largura(page, w) {
  await page.setViewportSize({ width: w, height: w < 800 ? 844 : 900 });
  await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(w); await reagiu(page); await parada(page);
}
/** Tema salvo como em Configurações. A preferência do sistema não basta: o site só olha para ela quando a escolha é "auto". */
export async function comTema(page, tema) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await guardar(page, { local: { tema: tema === "escuro" ? "tarde" : "encontro" } });
}
/** Sem isto, um teste do escuro pode passar olhando a tela clara. */
export const conferirTema = (page, tema) => expect(page.locator("html")).toHaveAttribute("data-theme", tema === "escuro" ? "tarde" : "encontro");
/** Abre a área do admin, como quem já passou pela entrada. */
export const noAdmin = (page) => guardar(page, { local: { "ponto.sessao.admin": "1" } });
/** Abre uma tela da lista e exige chegar nela: parar no login também tem título, e o teste passaria sem ver a tela. */
export async function abrirTela(page, tela) {
  if (tela.startsWith("/admin")) await noAdmin(page);
  if (RASCUNHOS[tela]) await guardar(page, { sessao: RASCUNHOS[tela] });
  await abrir(page, tela);
  await expect.poll(() => new URL(page.url()).pathname).toBe((LEVA_A[tela] ?? tela).split("?")[0]);
  await parada(page);
}
/** Faz a próxima ação falhar, como a tela Simular: "mudou", "servidor", "limite", "sessao"... Vazio volta ao normal. */
export const problema = (page, id) => page.evaluate((v) => (v ? sessionStorage.setItem("ponto.problema", v) : sessionStorage.removeItem("ponto.problema")), id);
/** Troca os dados de exemplo antes de a página abrir de novo. `mudar` roda no navegador. */
export async function comDados(page, mudar, arg) {
  await page.evaluate(([fonte, a]) => { const d = JSON.parse(localStorage.getItem("ponto.demo")); new Function("d", "a", `(${fonte})(d, a)`)(d, a); localStorage.setItem("ponto.demo", JSON.stringify(d)); }, [mudar.toString(), arg]);
  await page.reload();
  await expect(page.locator("h1").filter({ visible: true }).first()).toBeVisible({ timeout: 45_000 });
}
export const dados = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ponto.demo")));
/**
 * Dados no lugar antes de a página abrir pela primeira vez. local e sessao: { chave: valor }.
 * Objeto junta com o que já existe na área: guardar(page, { local: { "ajustes.empresa": { nome: "..." } } }).
 */
let vez = 0;
export const guardar = (page, { local = {}, sessao = {} }) => page.addInitScript(([l, s, marca]) => {
  if (sessionStorage.getItem(marca)) return; // recarregar mantém o que a pessoa fez
  sessionStorage.setItem(marca, "sim");
  for (const [lugar, dados] of [[localStorage, l], [sessionStorage, s]]) for (const [k, v] of Object.entries(dados)) lugar.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
}, [local, sessao, `teste.guardado.${vez += 1}`]);
const versoes = new WeakMap();
/** Outra aba publica uma versão das regras, como o painel. A aba do teste recebe o aviso do navegador. */
export async function publicarRegras(page, values) {
  // O painel sempre grava o valor de antes: sem ele, a tela não teria o que comparar.
  const lista = versoes.get(page) ?? [], antes = Object.assign({}, FIRST_RULES, ...lista.map((v) => v.values)), atual = { ...antes, ...values };
  lista.push({ version: lista.length + 2, values: atual, mudou: Object.keys(values).map((regra) => ({ regra, antes: antes[regra], depois: values[regra] })), em: new Date(Date.parse(AGORA) + lista.length * 6e4).toISOString(), por: "Equipe Secreta", motivo: "Motivo Secreto" });
  versoes.set(page, lista);
  const aba = await page.context().newPage();
  await aba.goto("/sw.js");
  await aba.evaluate((v) => localStorage.setItem("ponto.regras", JSON.stringify(v)), lista);
  await aba.close();
}
/** Liga uma situação da folha Simular, pelo nome que aparece nela. */
export async function simular(page, area, ...nomes) {
  await abrir(page, `/${area}/configuracoes?topico=armazenamento`);
  await page.locator('[data-item="simular"]').getByRole("button").filter({ visible: true }).first().click();
  for (const nome of nomes) await page.getByRole("dialog").getByRole("switch", { name: nome }).click();
}
/** Arrasta o ponto até uma parte do caminho e solta. 1 é até o fim. */
export async function arrastarPonto(page, nome, parte = 1) {
  const ponto = page.getByRole("button", { name: nome }).filter({ visible: true });
  await ponto.scrollIntoViewIfNeeded();
  const [p, pista] = [await ponto.boundingBox(), await ponto.locator("..").boundingBox()], y = p.y + p.height / 2, x = p.x + p.width / 2;
  const fim = x + (pista.width - p.width - 12) * parte;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(fim, y, { steps: 12 }); await page.mouse.up();
}
/** A tela parou de mudar: tem texto, nada ocupado, e duas leituras seguidas iguais. No lugar de esperar um tempo fixo. */
export async function quieta(page) {
  let antes = null;
  await expect.poll(async () => {
    const [texto, ocupados] = await page.evaluate(() => [document.body.innerText, document.querySelectorAll("main [aria-busy=true]").length]), igual = texto === antes; antes = texto;
    return igual && !!texto.trim() && !ocupados;
  }, { intervals: [200, 300, 400], timeout: 30_000 }).toBe(true);
}
/** Nada passa da borda da tela. Mede contra a largura pedida: innerWidth pode crescer junto com a página. */
export const cabe = (page) => expect.poll(() => page.evaluate((w) => document.documentElement.scrollWidth - w, page.viewportSize().width)).toBeLessThanOrEqual(0);
