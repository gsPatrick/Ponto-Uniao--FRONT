/** 25/12/2026, achado da J: dentro de um cartão, a busca tinha a cor do cartão e não parecia um campo. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comTema, conferirTema, expect, largura, parada, publicarRegras, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

/** No navegador: de cada busca à vista, a cor do campo, a do que está atrás e o contraste da borda com o que está atrás. */
function buscas() {
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number), claro = (c) => { const [r, g, b] = rgb(c).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const fundo = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (rgb(c)[3] !== 0) return c; } return "rgb(255, 255, 255)"; };
  return [...document.querySelectorAll('input[type="search"]')].filter((e) => e.checkVisibility()).map((e) => {
    const atras = fundo(e.parentElement), sombra = getComputedStyle(e).boxShadow, borda = sombra === "none" ? null : sombra.match(/rgba?\([^)]+\)/)[0], [a, b] = borda ? [claro(borda), claro(atras)].sort((x, y) => y - x) : [0, 0];
    return { nome: e.placeholder, igual: getComputedStyle(e).backgroundColor === atras, noCartao: !!borda, contraste: borda ? (a + 0.05) / (b + 0.05) : 0 };
  });
}
const conferir = async (page, onde, quantas = 1) => {
  await parada(page); const lista = await page.evaluate(buscas); expect(lista.length, onde).toBeGreaterThanOrEqual(quantas);
  for (const b of lista) { expect(b.igual, `${onde}, ${b.nome}: a cor do campo é a do fundo`).toBe(false); if (b.noCartao) expect(b.contraste, `${onde}, ${b.nome}: borda`).toBeGreaterThanOrEqual(3); }
  return lista;
};
for (const tema of ["claro", "escuro"]) test(`buscas da empresa com muitos dados, ${tema}: o campo se separa do fundo`, async ({ page }) => {
  test.setTimeout(240_000); await comTema(page, tema); await comVolume(page, "empresa", "extremo"); await conferirTema(page, tema);
  for (const tela of ["/empresa/faturas?aba=saldo", "/empresa/conta?aba=cobranca"]) {
    await abrir(page, tela);
    for (const w of [320, 768, 1470, 2560]) { await largura(page, w); const [b] = await conferir(page, `${tela} ${w}`); expect([b.nome, b.noCartao]).toEqual(["Buscar unidade", true]); expect(await page.evaluate(defeitos), `${tela} ${w}`).toEqual([]); }
    await largura(page, 1470); if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/busca-${tela.split("=")[1]}-${tema}.png` });
  }
  for (const tela of ["/empresa/missoes", "/empresa/conta?aba=unidades", "/empresa/conta?aba=gestores", "/empresa/conta?aba=pessoas", "/empresa/documentos", "/empresa/configuracoes", "/empresa/regras"]) { await abrir(page, tela); await conferir(page, tela); }
  await abrir(page, "/empresa/nova"); await page.getByRole("button", { name: /Ver todas/ }).first().click(); await expect(page.getByRole("dialog")).toBeVisible(); await conferir(page, "escolher função");
  await publicarRegras(page, { BILLING: true }); await abrir(page, "/empresa/faturas?aba=fatura"); const termos = page.getByRole("button", { name: "Li e aceito" }); if (await termos.isVisible()) { await termos.click(); await expect(termos).toHaveCount(0); } await page.locator('main li button').filter({ hasText: /R\$/ }).first().click();
  const folha = page.getByRole("dialog"); await expect(folha).toBeVisible(); const porMissao = folha.getByRole("button", { name: /Miss/ }).or(folha.getByRole("tab", { name: /Miss/ })).first();
  if (await porMissao.count()) await porMissao.click(); if (await folha.locator('input[type="search"]').count()) await conferir(page, "folha da fatura");
});
/** De cada campo à vista: contraste da cor do campo com o fundo, e o da linha em volta. */
function campos() {
  const nums = (c) => (c.match(/[\d.]+/g) || []).map(Number), luz = (c) => { const [r, g, b] = nums(c).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contra = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const fundo = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (nums(c)[3] !== 0) return c; } return "rgb(255, 255, 255)"; };
  return [...document.querySelectorAll('main select, main input:not([type="radio"], [type="checkbox"], [type="file"]), main textarea')].filter((e) => e.checkVisibility() && !e.closest(".sr-only") && e.offsetWidth > 20).flatMap((e) => {
    const c = getComputedStyle(e), atras = fundo(e.parentElement), cor = nums(c.backgroundColor)[3] === 0 ? atras : c.backgroundColor;
    const linha = parseFloat(c.borderTopWidth) > 0 ? c.borderTopColor : c.boxShadow === "none" ? "" : c.boxShadow.match(/rgba?\([^)]+\)/)[0];
    return contra(cor, atras) >= 1.08 || (linha && contra(linha, atras) >= 3) ? [] : [`${e.getAttribute("aria-label") || e.placeholder || e.id || e.tagName}: ${contra(cor, atras).toFixed(2)}`];
  });
}
for (const tema of ["claro", "escuro"]) test(`campos da empresa, ${tema}: nenhum tem a cor do fundo`, async ({ page }) => {
  await comTema(page, tema); await abrir(page, "/empresa/conta?aba=gestores"); await conferirTema(page, tema);
  for (const tela of ["/empresa/conta?aba=gestores", "/empresa/conta?aba=cobranca", "/empresa/conta", "/empresa/faturas?aba=saldo", "/empresa/faturas?aba=gastos", "/empresa/faturas?aba=estornos", "/empresa/missoes", "/empresa/missoes?aba=encerradas", "/empresa/nova", "/empresa/configuracoes"]) {
    await abrir(page, tela); await parada(page); expect(await page.evaluate(campos), tela).toEqual([]);
  }
  await abrir(page, "/empresa/conta?aba=gestores"); await expect(page.locator("main select").first()).toBeVisible();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/gestores-${tema}.png` });
});
test("Início da empresa: sino, foto e seletor de unidades no mesmo eixo", async ({ page }) => {
  await abrir(page, "/empresa"); const meio = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
  for (const w of [1470, 1600, 1920, 2560]) { await largura(page, w); const [a, b] = [await meio(page.getByRole("button", { name: /^Avisos/ }).filter({ visible: true }).first()), await meio(page.getByRole("group", { name: "Unidade", exact: true }).or(page.getByRole("radiogroup", { name: "Unidade", exact: true })).first())]; expect(Math.abs(a - b), `${w}`).toBeLessThanOrEqual(1.5); }
});
test("LGPD da empresa: favoritos e quem ela não recebe aparecem uma vez só", async ({ page }) => {
  await abrir(page, "/empresa/documentos?aba=lgpd"); await expect(page.getByText("Favoritos e quem a empresa não recebe")).toHaveCount(1); await expect(page.getByText("Favoritos e bloqueados")).toHaveCount(0);
});
