/** A base da integração, com a API de verdade: cada volume abre, ninguém vê o exemplo, e a sessão vencida leva à entrada. */
import { entrar, expect, pedir, test } from "../apoio/ligado.js";
import { cabe } from "../apoio/tela.js";
import { QUEBRADO } from "../apoio/volumes.js";

const EXEMPLO = /Marina Alves|marina@exemplo|Mercado Modelo Comércio/; // a pessoa e a loja da demonstração
const TELAS = { autonomo: ["/autonomo", "/autonomo/missoes", "/autonomo/ganhos", "/autonomo/perfil", "/autonomo/regras", "/autonomo/configuracoes"], empresa: ["/empresa", "/empresa/missoes", "/empresa/nova", "/empresa/faturas", "/empresa/conta", "/empresa/regras", "/empresa/configuracoes"] };
for (const area of ["autonomo", "empresa"]) for (const volume of ["zero", "comum", "extremo"]) test(`${area}, ${volume}: todas as telas principais abrem com os dados da API`, async ({ page }, info) => {
  test.setTimeout(240_000);
  await entrar(page, `${area}-${volume}@exemplo.com`);
  for (const tela of TELAS[area]) {
    // O servidor de teste monta cada tela na primeira visita, e o recarregar dele pode interromper esta ida.
    await expect(() => page.goto(tela)).toPass({ timeout: 60_000 });
    await expect(page.locator("h1").filter({ visible: true }).first(), tela).toBeVisible({ timeout: 60_000 });
    const texto = await page.locator("body").innerText();
    expect.soft(texto, tela).not.toMatch(QUEBRADO); expect.soft(texto, tela).not.toMatch(EXEMPLO); expect.soft(texto, tela).not.toContain("Esta tela não abriu");
    await cabe(page);
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/ligado-${area}-${volume}${tela.replaceAll("/", "_")}.png`, fullPage: volume !== "extremo" });
  }
});
test("preferência salva vai para a API e continua depois de recarregar", async ({ page }) => {
  await entrar(page, "autonomo-zero@exemplo.com");
  await page.goto("/autonomo/configuracoes?topico=avisos");
  const chave = page.getByRole("switch", { name: /Comprovante por e-mail/ }).filter({ visible: true }).first(); await expect(chave).toBeVisible({ timeout: 60_000 }); const antes = await chave.getAttribute("aria-checked");
  if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/ligado-preferencia.png` });
  const foi = page.waitForResponse((r) => r.url().includes("/conta/preferencias") && r.request().method() === "PATCH");
  await chave.click(); expect((await foi).status()).toBe(200);
  await page.reload();
  await expect(chave).toHaveAttribute("aria-checked", antes === "true" ? "false" : "true");
});
test.describe("sessão encerrada", () => { test.use({ recusas: /401 .*\/api\/v1\// });
test("sessão encerrada em outro lugar: a tela aberta avisa, e quem nunca entrou vai para a entrada", async ({ page, browser }) => {
  await entrar(page, "financeiro@exemplo.com");
  await page.goto("/empresa"); await expect(page.locator("h1").filter({ visible: true }).first()).toBeVisible({ timeout: 60_000 });
  await pedir(page, "POST", "/acesso/sair", {}, "empresa");
  await page.evaluate(() => window.dispatchEvent(new Event("procurar")));
  await expect(page.getByRole("dialog")).toBeVisible();
  const nova = await (await browser.newContext()).newPage();
  await nova.goto(new URL("/autonomo", page.url()).href); await nova.waitForURL("**/entrar**", { timeout: 60_000 });
  await nova.context().close();
});
});
