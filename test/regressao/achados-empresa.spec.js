/** 25/12/2026, achados da frente J: estorno com motivo longo virava título enorme, botões dos termos cortados e espaço maior depois do aviso de bloqueio. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comDados, expect, guardar, largura, parada, test } from "../apoio/tela.js";
import { texto } from "../apoio/volumes.js";

const MOTIVO = texto(500);
test("estorno com motivo de 500 letras: título curto, e o motivo inteiro no corpo", async ({ page }) => {
  await abrir(page, "/empresa"); await comDados(page, (d, a) => { const v = d.company.moves.find((m) => m.kind === "estorno"); d.company.moves = [{ ...v, id: "e1", text: a, detail: "" }, ...d.company.moves]; }, MOTIVO);
  for (const [aba, titulo] of [["estornos", "Outro motivo"], ["", "Estorno"]]) {
    await abrir(page, `/empresa/faturas${aba && `?aba=${aba}`}`);
    const item = page.locator("li").filter({ hasText: MOTIVO.slice(0, 200) }).first(); await expect(item.locator("strong").first()).toHaveText(titulo); await expect(item).toContainText(MOTIVO.replace(/\.$/, ""));
    for (const w of [320, 1470]) { await largura(page, w); await parada(page); expect(await page.evaluate(defeitos)).toEqual([]); }
  }
});
for (const [area, width, height] of [["empresa", 1470, 760], ["autonomo", 844, 390]]) test(`termos ${area} ${width}x${height}: os botões aparecem sem rolar, também em "Não aceito agora"`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await guardar(page, { local: { [area === "empresa" ? "ajustes.empresa" : "ajustes"]: { aceite: "0.1" } } }); await abrir(page, `/${area}`);
  for (const nome of ["Li e aceito", "Não aceito agora"]) await expect(page.getByRole("button", { name: nome })).toBeInViewport({ ratio: 1 });
  if (process.env.CAPTURAS) { await parada(page); await page.screenshot({ path: `${process.env.CAPTURAS}/termos-botoes-${width}.png` }); }
  await page.getByRole("button", { name: "Não aceito agora" }).click(); await expect(page.getByRole("button", { name: "Sair da conta" })).toBeInViewport({ ratio: 1 });
});
test("Início da empresa bloqueada: o espaço depois do aviso é o mesmo dos outros avisos", async ({ page }) => {
  await guardar(page, { local: { "ajustes.empresa": { conta: "bloqueada", contaOrigem: "equipe", contaMotivo: "" } } }); await abrir(page, "/empresa"); await parada(page);
  const sobra = await page.getByText("Publicar está bloqueado").evaluate((el) => { const faixa = el.closest("button"); return faixa.nextElementSibling.getBoundingClientRect().top - faixa.getBoundingClientRect().bottom; });
  expect(Math.round(sobra)).toBe(10);
});
for (const area of ["empresa", "autonomo"]) test(`busca de Missões ${area}: a dica cabe a partir de 360 px e em 320 termina em reticências`, async ({ page }) => {
  await abrir(page, `/${area}/missoes`); const campo = page.locator('input[type="search"]').first();
  for (const w of [360, 375, 390]) {
    await largura(page, w); await parada(page);
    const folga = await campo.evaluate((el) => {
      const s = getComputedStyle(el), c = document.createElement("canvas").getContext("2d"); c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - c.measureText(el.placeholder).width;
    });
    expect(folga, `${w} px`).toBeGreaterThanOrEqual(0);
  }
  await largura(page, 320); expect(await campo.evaluate((el) => getComputedStyle(el).textOverflow)).toBe("ellipsis");
});
