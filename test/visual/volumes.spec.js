/** As áreas do autônomo e da empresa sem nada e com o máximo de tudo. Os dados comuns ficam em larguras.spec.js. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrirTela, comTema, expect, guardar, largura, test } from "../apoio/tela.js";
import { PARTES, TELAS } from "../apoio/telas-do-site.js";
import { comVolume, QUEBRADO, VOLUMES } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560];
const MAIS = {
  autonomo: ["/autonomo/missoes?aba=minhas", "/autonomo/missoes?aba=salvas"],
  empresa: ["/empresa/missoes?aba=conferir", "/empresa/faturas?aba=saldo", ...["unidades", "gestores", "pessoas", "cobranca"].map((a) => `/empresa/conta?aba=${a}`)],
};
for (const area of ["autonomo", "empresa"]) for (const volume of VOLUMES) for (const tela of [...TELAS[area], ...PARTES.filter((p) => p.startsWith(`/${area}`)), ...MAIS[area]]) {
  // No comum, larguras.spec.js já mede: aqui, só as abas que faltam lá e as fotos.
  if (volume === "comum" && !process.env.FOTOS && !MAIS[area].includes(tela)) continue;
  test(`${tela}, ${volume}: cabe em todas as larguras e não mostra texto quebrado`, async ({ page }) => {
    await comTema(page, "claro");
    await comVolume(page, area, volume);
    await abrirTela(page, tela);
    expect.soft(await page.locator("body").innerText()).not.toMatch(QUEBRADO);
    const ruins = {};
    for (const w of LARGURAS) {
      await largura(page, w);
      const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados;
    }
    await fotografar(page, `${tela} ${volume}`);
    expect(ruins).toEqual({});
  });
}

// O admin escolhe o volume em Simular: as mesmas quatro situações, nos dois temas.
for (const tela of ["/admin", "/admin/pix", "/admin/retidos", "/admin/contestacoes", "/admin/recargas", "/admin/saldos", "/admin/faturas", "/admin/ganho", "/admin/missoes", "/admin/missoes/decidir", "/admin/cadastros", "/admin/documentos", "/admin/verificacao", "/admin/verificacao?aba=gestores", "/admin/pessoas", "/admin/empresas", "/admin/cursos", "/admin/suporte", "/admin/notas", "/admin/camisetas", "/admin/comunidade", "/admin/dicas", "/admin/registro", "/admin/uso"]) for (const volume of ["novo", "poucos", "comum", "muitos"]) for (const tema of ["claro", "escuro"]) test(`${tela}, ${volume}, ${tema}: cabe em todas as larguras e não mostra texto quebrado`, async ({ page }) => {
  await comTema(page, tema); await guardar(page, { local: { "ajustes.admin": { volume } } }); await abrirTela(page, tela);
  expect.soft(await page.locator("body").innerText()).not.toMatch(QUEBRADO);
  const ruins = {};
  for (const w of LARGURAS) { await largura(page, w); const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados; }
  await fotografar(page, `${tela} ${volume} ${tema}`); expect(ruins).toEqual({});
});
