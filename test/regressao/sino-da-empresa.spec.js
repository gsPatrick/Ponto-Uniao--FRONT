/** 25/12/2026. Com o sino desligado, a folha de avisos da empresa não dizia isso, e o que já tinha sido lido voltava como novo. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comTema, expect, guardar, largura, parada, test } from "../apoio/tela.js";

const ajustes = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ajustes.empresa")));
const abrirAvisos = (page) => page.getByRole("button", { name: /^Avisos/ }).filter({ visible: true }).first().click();
for (const tema of ["claro", "escuro"]) test(`sino desligado, tema ${tema}: a folha diz isso, oferece ligar e guarda os já lidos`, async ({ page }) => {
  await comTema(page, tema); await guardar(page, { local: { "ajustes.empresa": { canalApp: false, lidos: ["antigo"] } } });
  await abrir(page, "/empresa"); await abrirAvisos(page); await expect(page.getByText("O sino está desligado.")).toBeVisible();
  expect((await ajustes(page)).lidos).toContain("antigo");
  for (const w of [320, 768, 1470, 2560]) { await largura(page, w); await parada(page); expect(await page.evaluate(defeitos)).toEqual([]); }
  await page.getByRole("button", { name: "Ligar o sino" }).click(); await expect(page.getByText("O sino está desligado.")).toHaveCount(0); expect((await ajustes(page)).canalApp).toBe(true);
});
test("sino ligado: a folha não fala em ligar", async ({ page }) => { await abrir(page, "/empresa"); await abrirAvisos(page); await expect(page.getByRole("heading", { name: "Avisos" })).toBeVisible(); await expect(page.getByText("O sino está desligado.")).toHaveCount(0); });
