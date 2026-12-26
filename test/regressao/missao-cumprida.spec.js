/** 25/12/2026: no cartão de missão cumprida, recibo e avaliação dividiam uma coluna estreita, com metade do cartão vazia, e menos de um minuto virava "0 horas". */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comDados, expect, largura, parada, test } from "../apoio/tela.js";

const terminar = (d, minutos) => {
  const minhas = d.missions.filter((m) => m.people?.some((p) => p.id === "voce" && ["reservada", "confirmada"].includes(p.status)));
  const m = minhas.sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))[0], eu = m.people.find((p) => p.id === "voce");
  Object.assign(eu, { status: "finalizada", in: m.start, out: m.start + minutos / 60 });
};
const caixa = (l) => l.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, fim: r.right, base: r.bottom }; });

test("missão cumprida: avaliação ao lado do recibo quando cabe, embaixo quando não cabe, e o nome da função inteiro", async ({ page }) => {
  test.setTimeout(120_000);
  await abrir(page, "/autonomo"); await comDados(page, terminar, 0.3);
  const cartao = page.getByLabel("Sua missão"), recibo = cartao.locator("dl").first(), nota = cartao.locator("form");
  await expect(cartao).toContainText("0 min"); await expect(cartao).not.toContainText("0 horas");
  for (const w of [320, 390, 768, 1024, 1200, 1470, 1920, 2560]) {
    await largura(page, w); await parada(page);
    const [a, b] = [await caixa(recibo), await caixa(nota)];
    if (w >= 1470) expect(b.x, `${w} px: lado a lado`).toBeGreaterThan(a.fim); else expect(b.y, `${w} px: embaixo`).toBeGreaterThan(a.base);
    const linhas = await cartao.locator("h2").evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
    expect(linhas, `${w} px: "Reposição" em uma linha`).toBe(1);
    expect(await page.evaluate(defeitos), `${w} px`).toEqual([]);
    if (process.env.CAPTURAS) await cartao.screenshot({ path: `${process.env.CAPTURAS}/cumprida-${w}.png` });
  }
});
test("missão cumprida: enviar sem estrela avisa, e com estrela conclui", async ({ page }) => {
  await abrir(page, "/autonomo"); await comDados(page, terminar, 240);
  const cartao = page.getByLabel("Sua missão");
  await cartao.getByRole("button", { name: "Enviar avaliação" }).click(); await expect(cartao.getByRole("alert")).toContainText("Escolha de 1 a 5 estrelas");
  await cartao.getByRole("button", { name: /^5 de 5/ }).click(); await cartao.getByRole("button", { name: "Tudo organizado" }).click();
  await expect(cartao.getByLabel("Comentário")).toHaveValue("Tudo organizado.");
  await cartao.getByRole("button", { name: "Enviar avaliação" }).click(); await expect(page.getByText("Avaliação enviada. Obrigado!")).toBeVisible();
});
