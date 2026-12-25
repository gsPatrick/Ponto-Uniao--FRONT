/** Nada passa da tela, nada fica cortado e nenhum nome quebra no meio, de 320 a 2560 px, claro e escuro. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, abrirTela, comTema, conferirTema, expect, test } from "../apoio/tela.js";
import { PARTES, TELAS, temasDe } from "../apoio/telas-do-site.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560];

async function conferir(page) {
  const ruins = {};
  for (const w of LARGURAS) {
    await page.setViewportSize({ width: w, height: w < 800 ? 844 : 900 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const achados = await page.evaluate(defeitos);
    if (achados.length) ruins[w] = achados;
  }
  expect(ruins).toEqual({});
}
for (const tela of [...Object.values(TELAS).flat(), ...PARTES]) for (const tema of temasDe(tela)) {
  test(`${tela} cabe em todas as larguras, tema ${tema}`, async ({ page }) => {
    await comTema(page, tema);
    await abrirTela(page, tela);
    if (tema === "escuro") await conferirTema(page, tema);
    await conferir(page);
  });
}
for (const tema of ["claro", "escuro"]) test(`a folha da carteira de trabalho cabe em todas as larguras, tema ${tema}`, async ({ page }) => {
  await comTema(page, tema);
  await abrir(page, "/autonomo/perfil?aba=cursos");
  await page.getByRole("button", { name: "Enviar carteira" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await conferirTema(page, tema);
  await conferir(page);
});
