/** Início da empresa: ao dar a última nota, o cartão ficava quase vazio, com a marca apagada solta à esquerda. */
import { abrirTela, comDados, expect, test } from "../apoio/tela.js";

/** Dá nota a até n pessoas que terminaram; as outras saem da fila. */
function notas(d, n) {
  let dadas = 0;
  for (const p of d.missions.flatMap((m) => m.people)) {
    p.rating = 0; p.ratingText = "";
    if (p.status !== "finalizada") continue;
    if (dadas < n) { dadas += 1; p.rating = 5; p.ratingText = "Trabalho cuidadoso."; } else p.gone = true;
  }
}
const preparar = async (page, n) => { await abrirTela(page, "/empresa"); await comDados(page, notas, n); await abrirTela(page, "/empresa"); };

for (const largura of [320, 390, 820, 1470, 2560]) {
  test(`com tudo avaliado, as últimas notas continuam à vista em ${largura} px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });
    await preparar(page, 99);
    const cartao = page.locator("section", { has: page.getByRole("heading", { name: "Tudo avaliado" }) }).last();
    await expect(cartao.getByRole("listitem")).toHaveCount(3);
    await expect(cartao.getByRole("img", { name: "5 de 5 estrelas" })).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await cartao.getByRole("button").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
}
test("sem nenhuma nota dada, o cartão não diz que está tudo avaliado, e a marca fica no meio", async ({ page }) => {
  await preparar(page, 0);
  await expect(page.getByRole("heading", { name: "Tudo avaliado" })).toHaveCount(0);
  const cartao = page.locator("section", { has: page.getByRole("heading", { name: "Avaliações", exact: true }) }).last();
  const [fora, marca] = await Promise.all([cartao.boundingBox(), cartao.locator("svg").first().boundingBox()]);
  expect(Math.abs(fora.x + fora.width / 2 - marca.x - marca.width / 2)).toBeLessThan(3);
});
