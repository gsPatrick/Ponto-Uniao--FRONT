/** Quem usa leitor de tela pula de título em título: no celular, toda tela diz onde a pessoa está, com um h1 só. */
import { abrirTela, expect, test } from "../apoio/tela.js";
import { PARTES, TELAS } from "../apoio/telas-do-site.js";

const TOPICOS = ["autonomo", "empresa"].flatMap((a) => ["armazenamento", "privacidade", "ajuda"].map((t) => `/${a}/configuracoes?topico=${t}`));
for (const tela of [...Object.values(TELAS).flat(), ...PARTES, ...TOPICOS]) test(`${tela} tem um título principal no celular`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirTela(page, tela);
  // getByRole só conta o que o leitor de tela alcança.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});
