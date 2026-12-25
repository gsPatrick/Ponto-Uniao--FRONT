/**
 * 25/12/2026: no computador, o título dos termos ficava cortado embaixo e só aparecia rolando.
 * Causa: a folha inteira rolava, e a coluna da esquerda esticava até a altura do texto.
 */
import { abrir, expect, guardar, test } from "../apoio/tela.js";

const inteiro = (page) => page.evaluate(() => {
  const folha = document.querySelector("dialog[open]"), f = folha.getBoundingClientRect();
  const dentro = (el) => { const c = el.getBoundingClientRect(); return c.top >= f.top && c.bottom <= f.bottom + 1; };
  const cabeca = folha.querySelector("header");
  return { titulo: dentro(cabeca.querySelector("h2")), versao: dentro(cabeca.querySelector("p")), simbolo: dentro(cabeca.querySelector("svg")), topo: cabeca.querySelector("h2").getBoundingClientRect().top, folhaRola: folha.scrollHeight > folha.clientHeight + 1 };
});
for (const [area, width, height] of [["autonomo", 1470, 760], ["empresa", 1470, 760], ["autonomo", 1024, 600], ["autonomo", 844, 390], ["autonomo", 2560, 1300]]) {
  test(`${area} ${width}x${height}: o título dos termos fica inteiro e parado; só o texto rola`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await guardar(page, { local: { [area === "empresa" ? "ajustes.empresa" : "ajustes"]: { aceite: "0.1" } } });
    await abrir(page, `/${area}`);
    await expect(page.getByRole("heading", { name: "Os termos mudaram" })).toBeVisible();
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
    const antes = await inteiro(page);
    expect(antes).toMatchObject({ titulo: true, versao: true, simbolo: true, folhaRola: false });
    await page.getByRole("region", { name: "O que mudou nos termos" }).evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(page.getByRole("button", { name: "Li e aceito" })).toBeInViewport({ ratio: 1 });
    expect((await inteiro(page)).topo).toBe(antes.topo);
    if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/termos-${area}-${width}.png` });
  });
}
test("celular: a folha inteira rola até o aceite", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await guardar(page, { local: { ajustes: { aceite: "0.1" } } });
  await abrir(page, "/autonomo");
  const aceito = page.getByRole("button", { name: "Li e aceito" });
  await aceito.scrollIntoViewIfNeeded(); await expect(aceito).toBeInViewport({ ratio: 1 });
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/termos-390.png` });
});
