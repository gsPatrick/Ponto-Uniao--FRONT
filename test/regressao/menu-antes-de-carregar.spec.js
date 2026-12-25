/**
 * 25/12/2026: com o menu recolhido, o pé dele aparecia aberto e com o nome do exemplo, e só depois se ajeitava.
 * Causa: a largura esperava o React, e o nome vinha dos dados de exemplo até os do aparelho chegarem.
 * Aqui o JavaScript da página não chega: fica à vista só o primeiro quadro.
 */
import { abrir, cru as test, expect, guardar, test as tela } from "../apoio/tela.js";

const DADOS = { autonomo: ["ajustes", { apelido: "Patrick" }], empresa: ["ajustes.empresa", { nome: "Loja do Patrick" }] };
for (const area of ["autonomo", "empresa"]) for (const menu of ["recolhido", "aberto"]) {
  test(`${area}, menu ${menu}: o primeiro quadro já tem a largura certa e nenhum nome de exemplo`, async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 760 });
    await page.route(/_next\/static\/chunks\//, (r) => r.abort());
    await guardar(page, { local: { menu, [DADOS[area][0]]: DADOS[area][1] } });
    await page.goto(`/${area}`, { waitUntil: "load" });
    const pe = page.getByRole("button", { name: "Sua conta", exact: true });
    await expect(pe).toBeVisible();
    const [largura, trilho] = await page.evaluate(() => [document.querySelector('button[aria-label="Sua conta"]').getBoundingClientRect().right, document.getElementById("menu").getBoundingClientRect().right]);
    expect(largura).toBeLessThanOrEqual(trilho);
    await expect(pe.locator("strong")).toBeHidden(); await expect(pe.locator("svg").last()).toBeHidden();
    if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/antes-${area}-${menu}.png` });
  });
}
tela("menu recolhido: depois de carregar, o nome é o da pessoa, e a aba abre e fecha o pé junto", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 760 });
  await guardar(page, { local: { menu: "recolhido", ajustes: { apelido: "Patrick", aceite: "0.2" } } });
  await abrir(page, "/autonomo");
  const pe = page.getByRole("button", { name: /^Patrick, / }), nome = pe.locator("strong");
  await expect(pe).toBeVisible(); await expect(nome).toHaveCSS("opacity", "1");
  const opaco = () => nome.evaluate((el) => getComputedStyle(el.parentElement).opacity);
  expect(await opaco()).toBe("0");
  await page.getByRole("button", { name: "Abrir menu" }).click(); await expect.poll(opaco).toBe("1");
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/aba-aberta.png` });
  await page.getByRole("button", { name: "Fechar menu" }).click(); await expect.poll(opaco).toBe("0");
});
