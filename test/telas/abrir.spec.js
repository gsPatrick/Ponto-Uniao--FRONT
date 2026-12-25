/** Toda tela abre com título, sem erro no console e sem texto quebrado. */
import { abrirTela, expect, test } from "../apoio/tela.js";
import { TELAS } from "../apoio/telas-do-site.js";

const QUEBRADO = /undefined|NaN|\[object|Invalid Date|\{\w+\}|R\$ ?-?$/m;
for (const [area, telas] of Object.entries(TELAS)) for (const tela of telas) {
  test(`${area}: ${tela} abre inteira`, async ({ page }) => {
    await abrirTela(page, tela);
    const texto = await page.locator("body").innerText();
    expect(texto).not.toMatch(QUEBRADO);
    if (area === "autonomo") expect(texto, "o autônomo nunca vê a taxa da empresa").not.toMatch(/taxa do ponto uni|10%/i);
  });
}
