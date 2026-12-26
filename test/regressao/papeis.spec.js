/** 25/12/2026. O nome da taxa trocado no painel aparece nas telas da empresa e nunca nas do trabalhador. O papel abre e cabe na tela. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, expect, parada, test } from "../apoio/tela.js";

const LONGO = "Taxa de serviço da plataforma por missão"; // 40 letras, o máximo do painel
const painel = (page) => page.evaluate((nomeDaTaxa) => localStorage.setItem("ponto.config", JSON.stringify({ versao: "2", empresa: { razao: "Ponto Teste Ltda.", nomeDaTaxa } })), LONGO);
for (const width of [320, 1470]) test(`nome da taxa no limite cabe em ${width} px, em gastos e no papel`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 }); await abrir(page, "/empresa/faturas?aba=gastos"); await painel(page);
  await abrir(page, "/empresa/faturas?aba=gastos"); await expect(page.getByText(LONGO).first()).toBeVisible(); await parada(page); expect(await page.evaluate(defeitos)).toEqual([]);
  await abrir(page, "/empresa/documentos"); await page.getByRole("button", { name: /Gastos de/ }).filter({ visible: true }).first().click();
  const folha = page.getByRole("dialog").filter({ hasText: LONGO }); await expect(folha).toBeVisible(); await parada(page); expect(await page.evaluate(defeitos)).toEqual([]);
  await abrir(page, "/autonomo/documentos"); await expect(page.getByRole("heading", { name: "Documentos e dados" })).toBeVisible(); await expect(page.locator("body")).not.toContainText(LONGO);
});
