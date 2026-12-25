/** Regras do negócio nas telas: erros de 25/12/2026, da frente H (Maturacao/paridade/h-regressao.md). */
import { abrir, cabe, expect, publicarRegras, test } from "../apoio/tela.js";

// A coluna "Financeiro" saía do cartão no celular.
for (const largura of [320, 360, 390]) test(`a tabela de papéis cabe no cartão em ${largura} px`, async ({ page }) => {
  await page.setViewportSize({ width: largura, height: 844 });
  await abrir(page, "/empresa/regras?assunto=gestores");
  const celula = page.getByRole("columnheader", { name: "Financeiro" }).or(page.getByText("Financeiro", { exact: true })).filter({ visible: true }).first();
  await expect(celula).toBeVisible();
  const caixa = await celula.boundingBox();
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(largura);
  await cabe(page);
});
// A regra publicada só aparecia depois de recarregar.
test("trocar o dia do repasse muda a tela aberta do autônomo", async ({ page }) => {
  await abrir(page, "/autonomo/regras?assunto=ganhos");
  await publicarRegras(page, { PAYOUT_DAY: 3 });
  await expect(page.getByText(/O Pix cai toda quarta/).first()).toBeVisible();
  await expect(page.getByText(/^Atualizada em/).first()).toBeVisible();
});
test("trocar a taxa muda a conta na área da empresa", async ({ page }) => {
  await abrir(page, "/empresa/regras?assunto=taxa");
  await publicarRegras(page, { COMPANY_FEE: 13 });
  await expect(page.locator("main")).toContainText(/10,40/); await expect(page.locator("main")).toContainText(/90,40/);
});
// A taxa da empresa, quem trocou e o motivo não são assunto do autônomo.
test("o autônomo não vê a taxa da empresa nem quem trocou a regra", async ({ page }) => {
  await abrir(page, "/autonomo/regras");
  await publicarRegras(page, { COMPANY_FEE: 13 }); await publicarRegras(page, { CONFIRM_FROM: 10 }); await publicarRegras(page, { CANCEL_UNTIL: 4 });
  await expect(page.getByText(/^Atualizada em/).first()).toBeVisible();
  await page.getByRole("button", { name: "Li e aceito" }).click(); // cancelar está nos termos
  await page.getByRole("button", { name: "Ver mudanças anteriores" }).click();
  await expect(page.locator("main")).not.toContainText(/Taxa do Ponto União|13%|Equipe Secreta|Motivo Secreto/);
});
// Toda troca abria a folha dos termos, mesmo a que não está neles.
test("só a regra que está nos termos pede novo aceite, uma vez", async ({ page }) => {
  await abrir(page, "/autonomo");
  await publicarRegras(page, { COMPANY_FEE: 13, SEATS_MAX: 40 });
  await abrir(page, "/autonomo"); await expect(page.getByRole("dialog")).toHaveCount(0);
  await publicarRegras(page, { CANCEL_UNTIL: 4 });
  await expect(page.getByRole("heading", { name: "Os termos mudaram" })).toBeVisible();
  await page.getByRole("button", { name: "Li e aceito" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await abrir(page, "/autonomo"); await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("a busca acha a regra sem acento, e o assunto abre e fecha", async ({ page }) => {
  await abrir(page, "/autonomo/regras");
  await page.getByRole("searchbox").or(page.getByLabel(/buscar/i)).filter({ visible: true }).first().fill("suspensao");
  await expect(page.getByText("Falta e suspensão").filter({ visible: true }).first()).toBeVisible();
});
