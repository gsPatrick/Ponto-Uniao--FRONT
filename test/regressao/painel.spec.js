/** Painel da equipe: erros de 25/12/2026, da frente G (Maturacao/paridade/g-regressao.md). */
import { abrir, abrirTela, cabe, expect, test } from "../apoio/tela.js";

// O número lido em voz alta dentro das abas alargava a página até 649 px.
for (const tela of ["/equipe/dinheiro", "/equipe/missoes", "/equipe/regras"]) test(`${tela} mede 390 px no celular`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirTela(page, tela);
  await cabe(page);
});
// A senha errada era lida como sessão vencida, e nada aparecia.
test("senha errada no painel diz isso e deixa tentar de novo", async ({ page }) => {
  await abrir(page, "/equipe/entrar");
  await page.getByLabel("E-mail").fill("equipe@exemplo.com");
  await page.getByLabel("Senha", { exact: true }).fill("errada123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("E-mail ou senha incorretos.").first()).toBeVisible();
  await page.getByLabel("Senha", { exact: true }).fill("outra-senha");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/equipe");
});
