/** 29/12/2026, pedido do cliente: os termos aparecem antes de entrar ou criar conta, e só segue quem aceita. */
import { abrir, cabe, expect, semAceite, test } from "../apoio/tela.js";

for (const [porta, textos] of [["/entrar", 3], ["/autonomo/entrar", 3], ["/empresa/entrar", 2]]) {
  test(`${porta}: não fecha com Esc, recusar não entra, aceitar entra e não pergunta de novo`, async ({ page }) => {
    await abrir(page, porta); await semAceite(page); await page.reload();
    const folha = page.getByRole("dialog"); await expect(folha.getByRole("heading", { name: "Antes de entrar" })).toBeVisible(); await expect(folha.getByRole("article")).toHaveCount(textos);
    for (let i = 0; i < 3; i++) await page.keyboard.press("Escape"); await expect(folha).toBeVisible(); await cabe(page);
    await folha.getByRole("button", { name: "Recusar" }).click(); await expect(folha.getByRole("heading", { name: "Sem aceitar, não dá para entrar" })).toBeVisible(); await expect(folha.getByRole("link", { name: "Ir para o site" })).toHaveCount(porta === "/entrar" ? 1 : 0);
    await folha.getByRole("button", { name: "Voltar aos termos" }).click(); await folha.getByRole("button", { name: "Li e aceito" }).click(); await expect(folha).toHaveCount(0);
    await page.reload(); await expect(page.locator("h1,h2").filter({ visible: true }).first()).toBeVisible(); await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}
