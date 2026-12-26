/** Achados do dono em 25/12/2026, na área da empresa: aba do navegador, avisos repetidos em Publicar e saldo zero em vermelho. */
import { abrir, expect, guardar, publicarRegras, simular, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

test("a aba do navegador diz o mesmo que o título: Saldo ou Saldo e faturas", async ({ page }) => {
  await abrir(page, "/empresa/faturas");
  await expect(page).toHaveTitle(`${await page.locator("h1").innerText()} | Ponto União`);
  await publicarRegras(page, { BILLING: true }); await page.reload();
  await expect(page.locator("h1")).toHaveText(/faturas/i);
  await expect(page).toHaveTitle(`${await page.locator("h1").innerText()} | Ponto União`);
});
test("em verificação, Publicar diz isso uma vez só; no Início, a faixa continua", async ({ page }) => {
  await simular(page, "empresa", /^Empresa em verificação/);
  const aviso = page.getByText("A conta da empresa está em verificação", { exact: false }).filter({ visible: true });
  await abrir(page, "/empresa/nova"); await expect(aviso).toHaveCount(1);
  await abrir(page, "/empresa"); await expect(aviso.first()).toBeVisible();
});
test("saldo zero só fica vermelho em quem já recarregou", async ({ page }) => {
  const cores = () => page.locator("li b").filter({ hasText: /^R\$\s0,00$/ }).evaluateAll((l) => [...new Set(l.map((e) => getComputedStyle(e).color === getComputedStyle(e.closest("li")).color))]);
  await guardar(page, { local: {} }); await comVolume(page, "empresa", "zero");
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("ajustes.empresa")); s.unidades = [{ id: "Centro", nome: "Centro", cep: "", endereco: "Rua Exemplo, 100", chegada: "" }]; localStorage.setItem("ajustes.empresa", JSON.stringify(s)); });
  await abrir(page, "/empresa/faturas?aba=saldo"); await expect(page.getByText("Sem saldo", { exact: false }).first()).toBeVisible();
  expect(await cores()).toEqual([true]);
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("ponto.demo")); d.company.moves = [{ id: "r", unit: "Centro", kind: "recarga", value: 100, by: "Sônia", at: "2026-12-01T10:00", text: "Pix" }]; localStorage.setItem("ponto.demo", JSON.stringify(d)); });
  await page.reload(); await expect(page.getByText(/Última recarga/)).toBeVisible();
  expect(await cores()).toEqual([false]);
});
