/** 25/12/2026: em 1600 px, os atalhos do Início se encostavam, e "Emergência" passava da coluna. O cartão crescia com a palavra. */
import { abrir, expect, test } from "../apoio/tela.js";

for (const area of ["autonomo", "empresa"]) {
  test(`${area}: nenhum atalho passa do seu lugar, em nenhuma largura`, async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await abrir(page, `/${area}`);
    const nome = page.getByText("Emergência", { exact: true }).first();
    await expect(nome).toBeVisible();
    for (const width of [320, 390, 701, 1024, 1181, 1280, 1470, 1600, 1760, 1920, 2560]) {
      await page.setViewportSize({ width, height: 1000 });
      // A tela leva um instante para se rearrumar depois do salto de largura: vale como ela fica, não o meio do caminho.
      const fora = () => nome.evaluate((el) => [...el.closest("ul").children].flatMap((li) => {
        const lugar = li.getBoundingClientRect(), cartao = li.firstElementChild, c = cartao.getBoundingClientRect();
        return c.right > lugar.right + 1 || c.left < lugar.left - 1 || cartao.scrollWidth > cartao.clientWidth + 1 ? [li.innerText.split("\n")[0]] : [];
      }));
      await expect.poll(fora, { message: `${width} px` }).toEqual([]);
      if (process.env.CAPTURAS && [1181, 1600, 1920].includes(width)) await nome.evaluate((el) => el.scrollIntoView({ block: "center" })).then(() => page.screenshot({ path: `${process.env.CAPTURAS}/atalhos-${area}-${width}.png` }));
    }
  });
}
