/** 25/12/2026, com muitos dados: Antecipar oferecia missões de R$ 0,00, a barra do limite não mostrava o que passou, e o resumo de Publicar escondia a última linha. */
import { abrir, expect, guardar, largura, parada, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

test("Antecipar com muitos dados: nenhuma missão de R$ 0,00 na escolha", async ({ page }) => {
  await comVolume(page, "autonomo", "extremo"); await abrir(page, "/autonomo/ganhos");
  await page.getByRole("button", { name: /^Antecipar/ }).filter({ visible: true }).first().click();
  const itens = page.getByRole("dialog", { name: "Antecipar" }).locator("label"); await expect(itens.first()).toBeVisible();
  expect((await itens.allInnerTexts()).filter((t) => /R\$\s0,00/.test(t))).toEqual([]);
});
test("limite do mês passado: a barra mostra em outra cor o que passou", async ({ page }) => {
  await comVolume(page, "empresa", "extremo"); await abrir(page, "/empresa/conta?aba=cobranca");
  await expect(page.getByText(/^Passou .* do limite/).filter({ visible: true }).first()).toBeVisible(); await parada(page);
  const [atras, frente] = await page.evaluate(() => { const p = [...document.querySelectorAll("p")].find((e) => /^Passou .* do limite/.test(e.textContent) && e.offsetParent); return [...p.previousElementSibling.querySelectorAll("i")].map((i) => ({ w: i.getBoundingClientRect().width, cor: getComputedStyle(i).backgroundColor })); });
  expect(atras.w - frente.w, "largura do que passou").toBeGreaterThan(8); expect(atras.cor).not.toBe(frente.cor);
});
test("resumo de Publicar acima do limite: a última linha aparece sem rolar em 1470 por 900", async ({ page }) => {
  await guardar(page, { local: { "ajustes.empresa": { limite: "100" } }, sessao: { "empresa.rascunho": { roleId: "caixa", unit: "Centro", start: 8, hours: 6, seats: 4, days: ["2026-12-28"] } } });
  await abrir(page, "/empresa/nova"); await largura(page, 1470); await parada(page);
  const resumo = page.locator('aside[aria-label="Resumo"]'); await expect(resumo).toContainText("do limite da empresa");
  expect(await resumo.locator("> div").first().evaluate((e) => e.scrollHeight - e.clientHeight), "altura escondida").toBeLessThanOrEqual(1);
});
