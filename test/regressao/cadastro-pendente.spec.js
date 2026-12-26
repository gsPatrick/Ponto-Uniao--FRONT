/** 26/12/2026: outro rascunho foi gravado por cima de hooks/useDraft.js. As quatro páginas de cadastro pararam de abrir, e quem não tinha terminado o cadastro entrava na área. */
import { expect, guardar, test } from "../apoio/tela.js";

const CASOS = [
  ["autonomo", "ponto.cadastro", "/cadastro", { status: "dados", nome: "Marina Alves", email: "marina@exemplo.com" }],
  ["empresa", "ponto.cadastro.empresa", "/cadastro/empresa", { status: "dados", email: "loja@exemplo.com", nome: "Mercado Modelo" }],
];
for (const [area, chave, destino, dados] of CASOS) test(`${area}: quem não terminou o cadastro volta para ele, em vez de entrar na área`, async ({ page }) => {
  await guardar(page, { sessao: { [chave]: dados } });
  await page.goto(`/${area}`);
  await expect(page).toHaveURL(new RegExp(`${destino}/?$`));
  await expect(page.locator("h1,h2").filter({ visible: true }).first()).toBeVisible();
});
