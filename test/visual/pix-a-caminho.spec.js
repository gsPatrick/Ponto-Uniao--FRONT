/** 25/12/2026. "Mais R$ ... a caminho" com o maior valor que a tela pode receber: cabe em Ganhos e no Extrato, de 320 a 2560 px. */
import { join } from "node:path";
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comDados, expect, largura, parada, simular, test } from "../apoio/tela.js";

const PASTA = process.env.FOTOS || "";
test("o valor a caminho muito grande cabe em todas as larguras", async ({ page }) => {
  await simular(page, "autonomo", /^Pix a caminho/); await abrir(page, "/autonomo/ganhos");
  await comDados(page, (d) => { for (const p of d.paid) { p.fee = 0; p.items.forEach((i, n) => { i.pay = n ? 0 : p.situacao === "enviando" ? 99999999.99 : 88888888.88; }); } });
  const ruins = {};
  for (const tela of ["/autonomo/ganhos", "/autonomo/ganhos?aba=extrato"]) {
    await abrir(page, tela); await parada(page);
    await expect(page.getByText(/Mais R\$\s99\.999\.999,99.*a caminho/).filter({ visible: true }).first()).toBeVisible();
    for (const w of [320, 390, 768, 1024, 1470, 2560]) {
      await largura(page, w); const achados = await page.evaluate(defeitos); if (achados.length) ruins[`${tela} ${w}`] = achados;
      // A seta descia sozinha para uma linha só dela.
      if (w <= 390) expect.soft(await page.evaluate(() => [...document.querySelectorAll("main li > button > svg:last-child")].filter((s) => { const r = s.getBoundingClientRect(), b = s.parentElement.getBoundingClientRect(); return r.width && b.right - r.right > 20; }).length), `${tela} ${w}`).toBe(0);
      if (PASTA && w === 320) for (const tema of ["claro", "escuro"]) {
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema === "escuro" ? "tarde" : "encontro"); await parada(page);
        await page.screenshot({ animations: "disabled", fullPage: true, path: join(PASTA, `caminho-${tela.includes("extrato") ? "extrato" : "ganhos"}-320-${tema}.png`) });
      }
    }
  }
  expect(ruins).toEqual({});
});
