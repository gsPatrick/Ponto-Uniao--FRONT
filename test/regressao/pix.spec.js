/** 25/12/2026: a página de Pix do admin, do Início até marcar como feito. */
import { abrir, comTema, expect, guardar, largura, noAdmin, test } from "../apoio/tela.js";

const linhas = (page) => page.getByRole("region", { name: "Lista de Pix" }).getByRole("listitem");
const muitos = (page) => guardar(page, { local: { "ajustes.admin": { volume: "muitos" } } });
test("do Início para o filtro certo, com o mesmo total, e marcar muda os dois e o menu", async ({ page }) => {
  const menu = (h) => page.locator("#menu").locator(`a[href='${h}']`).filter({ visible: true, hasText: /\d/ });
  await noAdmin(page); await largura(page, 1470); await abrir(page, "/admin");
  const linha = page.locator("main").getByRole("link", { name: /^Antecipações.*pedido/ }), quantos = async (h) => Number((await menu(h).innerText()).match(/\d+/)[0]), antes = await quantos("/admin"), pix = await quantos("/admin/pix"); await expect(linha).toContainText("544,88"); await linha.click(); await expect(page).toHaveURL(/pix\?tipo=antecipacao/);
  await expect(page.getByRole("button", { name: "Antecipação 3" })).toHaveAttribute("aria-pressed", "true"); await expect(page.getByRole("region", { name: "Resumo" })).toContainText("544,88"); await expect(linhas(page)).toHaveCount(3);
  await page.getByRole("checkbox", { name: /Igor Ramos/ }).check({ force: true }); await page.getByRole("button", { name: "Marcar como feitos" }).click();
  const folha = page.getByRole("dialog"); await expect(folha).toContainText("Igor Ramos"); await expect(folha).toContainText("R$ 278,32"); await folha.getByRole("button", { name: "Sim, já fiz" }).click();
  await expect(folha).toBeHidden(); await expect(linhas(page)).toHaveCount(2); expect([await quantos("/admin"), await quantos("/admin/pix")]).toEqual([antes - 1, pix - 1]);
  await menu("/admin").click(); await expect(page.locator("main").getByRole("link", { name: /^Antecipações.*pedido/ })).toContainText("266,56"); await expect(page.locator("main")).toContainText("Marcou o Pix como feito");
});
test("chave trocada: o botão só libera depois de conferir, e a chave inteira pede um toque", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/pix?tipo=chave"); await linhas(page).getByRole("button").click();
  const folha = page.getByRole("dialog"); await expect(folha).toContainText("A anterior era •••4725"); await expect(folha).toContainText("•••1004"); await folha.getByRole("button", { name: "Ver chave" }).click(); await expect(folha).toContainText("(11) 90000-1004"); await expect(folha.getByRole("button", { name: "Copiar chave" })).toBeVisible();
  await folha.getByRole("button", { name: "Marcar como feito" }).click(); const sim = page.getByRole("dialog").getByRole("button", { name: "Sim, já fiz" }); await expect(sim).toBeDisabled();
  await page.getByText(/Conferi a chave de Rita Campos/).click(); await sim.click(); await expect(page.getByText("Nenhum Pix deste tipo agora.")).toBeVisible();
});
test("devolvido vai para Falharam e volta para a fila", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/pix?aba=feitos"); await linhas(page).first().getByRole("button").click();
  const folha = page.getByRole("dialog"); await folha.getByRole("button", { name: "O banco devolveu" }).click(); const manda = folha.getByRole("button", { name: "Registrar devolução" }); await expect(manda).toBeDisabled();
  await folha.getByLabel("O que o banco informou").fill("Conta encerrada"); await manda.click(); await expect(folha).toBeHidden();
  await page.getByRole("button", { name: "Falharam" }).click(); await expect(linhas(page)).toHaveCount(2); await linhas(page).filter({ hasText: "Conta encerrada" }).getByRole("button").click(); await page.getByRole("dialog").getByRole("button", { name: "Mandar de novo" }).click(); await expect(linhas(page)).toHaveCount(1);
});
test("outra pessoa marcou antes: diz isso, e a lista não muda", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/pix?tipo=antecipacao"); await page.evaluate(() => sessionStorage.setItem("ponto.problema", "mudou")); await linhas(page).first().getByRole("button").click();
  await page.getByRole("dialog").getByRole("button", { name: "Marcar como feito" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Sim, já fiz" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Outra pessoa da equipe já marcou este Pix"); await page.keyboard.press("Escape"); await expect(linhas(page)).toHaveCount(3);
});
for (const tema of ["claro", "escuro"]) test(`muitos Pix, tema ${tema}: busca, páginas, escolha e barra cabem do celular ao ultrawide`, async ({ page }) => {
  await comTema(page, tema); await noAdmin(page); await muitos(page); await abrir(page, "/admin/pix");
  for (const w of [320, 390, 820, 1180, 1470, 2560]) { await largura(page, w); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w}`).toBeLessThanOrEqual(0); expect(await page.locator("main b, main strong").evaluateAll((l) => l.filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)), `${w}`).toEqual([]); }
  await page.getByText(/^Escolher os 280/).click(); const barra = page.getByRole("region", { name: "Escolhidos" });
  for (const w of [320, 820, 1470]) { await largura(page, w); await expect(barra.getByRole("button")).toBeInViewport({ ratio: 1 }); }
  await barra.getByRole("button").click(); await expect(page.getByRole("dialog")).toContainText(/Faltam \d+ chaves para conferir/); await expect(page.getByRole("button", { name: "Sim, já fiz os 280" })).toBeDisabled(); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toBeHidden(); // com a folha aberta, a busca atrás dela não recebe texto
  await page.getByRole("searchbox").fill("ninguem assim"); await expect(page.getByText("Nada com “ninguem assim” aqui.")).toBeVisible(); await page.getByRole("button", { name: "Limpar busca" }).click(); await expect(linhas(page)).toHaveCount(12);
});
test("Pix parado: a busca o mostra sem caixa de escolher, e o dono assume com senha e motivo", async ({ page }) => {
  await noAdmin(page); await muitos(page); await abrir(page, "/admin/pix?tipo=parados"); await expect(linhas(page)).toHaveCount(8); await expect(linhas(page).getByRole("checkbox")).toHaveCount(0);
  await linhas(page).filter({ hasText: "Passou do limite do banco" }).first().getByRole("button").click(); const folha = page.getByRole("dialog"); await folha.getByRole("button", { name: "Pagar à mão" }).click();
  await folha.getByLabel("Motivo").fill("Limite baixo hoje"); await folha.getByLabel("Sua senha").fill("12345678"); await folha.getByRole("button", { name: "Pagar à mão" }).click(); await expect(linhas(page)).toHaveCount(7);
});
test("primeiro dia: nada para fazer, sem filtro e sem planilha vazia", async ({ page }) => {
  await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { volume: "novo" } } }); await abrir(page, "/admin/pix"); await expect(page.getByText(/^Nenhum Pix para fazer/)).toBeVisible(); await expect(page.getByRole("button", { name: /planilha/ })).toHaveCount(0);
});
test("a planilha baixa com a chave escondida", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/pix"); const [arquivo] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar planilha" }).click()]);
  const texto = (await import("node:fs")).readFileSync(await arquivo.path(), "utf8"); expect(texto.split("\r\n")).toHaveLength(33); expect(texto).toContain("•••"); expect(texto).not.toMatch(/90000-/);
});
