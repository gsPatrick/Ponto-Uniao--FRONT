/** Admin, dia a dia e dinheiro, com a API de verdade. FRENTE=f4 node test/ligado.mjs ligado/admin-dia-e-dinheiro.spec.js. As contas: Ponto-Uniao--API/test/ligado/dia-e-dinheiro.js */
import { writeFileSync } from "node:fs";
import { entrar, expect, pedir, test } from "../apoio/ligado.js";
import { cabe, quieta } from "../apoio/tela.js";
import { QUEBRADO } from "../apoio/volumes.js";

const FOTOS = process.env.FOTOS;
const folha = (page) => page.getByRole("dialog").last(), linha = (page, texto) => page.locator("main").getByRole("listitem").filter({ hasText: texto }).first(), botao = (page, name) => folha(page).getByRole("button", { name, exact: true });
const abrir = async (page, tela) => { await page.goto(tela); await expect(page.locator("h1").filter({ visible: true }).first(), tela).toBeVisible({ timeout: 60_000 }); };
const inteira = async (page, tela, nome) => {
  const t = await page.locator("body").innerText(); expect.soft(t, tela).not.toMatch(QUEBRADO); expect.soft(t, tela).not.toMatch(/Esta tela não abriu|demonstração|Documento de exemplo|Comprovante de exemplo|Marina Alves/i); await cabe(page);
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/ligado-f4-${nome}.png` });
};
const PAGINAS = [["/admin", "", "inicio"], ["/admin/cadastros", "Nina Prado"], ["/admin/documentos", "Caio Torres"], ["/admin/verificacao", "Ana Paiva"], ["/admin/missoes", "Mercado Sol"], ["/admin/missoes/decidir", "Mercado Sol", "decidir"], ["/admin/suporte", "Ana Paiva"], ["/admin/notas", "Ana Paiva"], ["/admin/camisetas", "Rita Lopes"], ["/admin/pix", "Bia Reis"], ["/admin/retidos", "Ana Paiva"], ["/admin/contestacoes", "Ana Paiva"], ["/admin/recargas", "Mercado Sol"], ["/admin/saldos", "Empório da Vila"], ["/admin/faturas", "Mercado Sol"], ["/admin/ganho", ""]];
test.use({ recusas: /40[34].*(conteudo|comprovante)/ }); // o arquivo que sumiu é de propósito

for (const [w, h] of [[390, 844], [1440, 900]]) test(`as 16 páginas abrem com os dados da API, em ${w}`, async ({ page }) => {
  test.setTimeout(400_000); await entrar(page, "admin@exemplo.com"); await page.setViewportSize({ width: w, height: h });
  for (const [tela, texto, nome] of PAGINAS) { await abrir(page, tela); if (texto) await expect.soft(page.locator("main").getByText(texto).first(), tela).toBeVisible({ timeout: 15_000 }); await quieta(page); await inteira(page, tela, `${nome ?? tela.split("/").at(-1)}-${w}`); }
});
/** GRAVAR=caminho guarda o que a API respondeu, para respostas/admin-dia-e-dinheiro-rede.spec.js. Rode com --workers=1. */
const gravar = (page) => {
  const tudo = {}; if (!process.env.GRAVAR) return () => {};
  page.on("response", async (r) => { const u = new URL(r.url()), q = r.request(); if (!u.pathname.startsWith("/api/v1/") || !/json/.test(r.headers()["content-type"] ?? "") || !r.ok()) return; tudo[`${q.method()} ${u.pathname.slice(7)}${u.search}`] = await r.json().catch(() => null); });
  return () => writeFileSync(process.env.GRAVAR, `${JSON.stringify(tudo, null, 1)}\n`);
};
test("a primeira linha de cada página abre a folha", async ({ page }) => {
  const guardar = gravar(page); test.setTimeout(400_000); await entrar(page, "admin@exemplo.com"); await page.setViewportSize({ width: 390, height: 844 });
  for (const [tela, texto, nome] of PAGINAS.filter(([, t]) => t)) { await abrir(page, tela); await linha(page, texto).getByRole("button").first().click(); await expect.soft(folha(page), tela).toBeVisible(); await quieta(page); await inteira(page, `folha de ${tela}`, `folha-${nome ?? tela.split("/").at(-1)}`); }
  await abrir(page, "/admin"); await quieta(page); await abrir(page, "/admin/ganho"); await quieta(page); if (process.env.GRAVAR) { await abrir(page, "/admin/cadastros"); await linha(page, "Nina Prado").getByRole("button").first().click(); await botao(page, "Abrir documentos").click(); await quieta(page); } // o cadastro por extenso, para o teste de arquivo
  guardar();
});
test("os números do Início, do menu e das filas são os da API", async ({ page }) => {
  test.setTimeout(200_000); await entrar(page, "admin@exemplo.com"); await abrir(page, "/admin"); const { filas } = (await pedir(page, "GET", "/equipe/filas", undefined, "admin")).corpo;
  const lista = async (tela) => { await abrir(page, tela); await quieta(page); return page.locator("main").getByRole("listitem").count(); };
  for (const [tela, n] of [["/admin/cadastros", filas.cadastros.quantos + filas.revisoes.quantos], ["/admin/recargas", filas.recargas.quantos], ["/admin/camisetas", filas.camisetas.quantos], ["/admin/notas", filas.avaliacoes.quantos], ["/admin/retidos", filas.retidos.quantos]]) expect.soft(await lista(tela), tela).toBe(n);
});
test("arquivo de verdade: foto em pé, deitada, enorme, PDF, par e o que sumiu", async ({ page }) => {
  test.setTimeout(300_000); await entrar(page, "admin@exemplo.com"); await page.setViewportSize({ width: 390, height: 844 });
  const inteiraNaMoldura = async () => { const img = folha(page).locator("img[src^=blob]").first(); await expect(img).toBeVisible({ timeout: 20_000 }); await expect.poll(() => img.evaluate((e) => e.naturalWidth)).toBeGreaterThan(0); };
  await abrir(page, "/admin/cadastros"); await linha(page, "Nina Prado").getByRole("button").first().click(); await botao(page, "Abrir documentos").click(); await inteiraNaMoldura();
  const abas = folha(page).getByRole("group", { name: "Documentos enviados" }).getByRole("button"); for (let i = 0; i < await abas.count(); i++) { await abas.nth(i).click(); await inteiraNaMoldura(); await inteira(page, "arquivo", `arquivo-${i}`); }
  await folha(page).getByRole("button", { name: /Ver grande/ }).click(); await expect(folha(page).locator("img[src^=blob]")).toBeVisible(); await inteira(page, "arquivo grande", "arquivo-grande");
  await abrir(page, "/admin/documentos"); await linha(page, "Caio Torres").getByRole("button").first().click(); await botao(page, "Abrir documento").click(); await inteiraNaMoldura(); await expect(folha(page).getByText("PDF", { exact: true })).toBeVisible(); await inteira(page, "par", "arquivo-par");
  await folha(page).getByRole("button", { name: /PDF/ }).click(); await quieta(page); await inteira(page, "pdf grande", "arquivo-pdf-grande");
  await abrir(page, "/admin/documentos"); await linha(page, "Rita Lopes").getByRole("button").first().click(); await botao(page, "Abrir documento").click(); await expect(folha(page).getByText("Este arquivo não abriu")).toBeVisible({ timeout: 20_000 }); await expect(botao(page, "Tentar de novo")).toBeVisible(); await inteira(page, "sumiu", "arquivo-sumiu");
});
