/** Pagamento automático, passo a passo, com a API de verdade e a Efí de mentira de test/apoio/efi-falsa.js, neste computador. FRENTE=f8 node test/ligado.mjs ligado/admin-efi.spec.js --workers=1 */
import { entrar, expect, pedir, SENHA, test } from "../apoio/ligado.js";

const folha = (page) => page.getByRole("dialog").last(), AUTO = "/admin/sistema?topico=automatico";
test.use({ recusas: /400|409|422/ });
test("dados, certificado, teste, começar a usar e respostas: grava por etapas, nunca mostra o segredo e não liga sozinho", async ({ page }) => {
  test.setTimeout(180_000); const c = await (await fetch(`${process.env.APOIO_URL}/efi`, { method: "POST" })).json(); await entrar(page, "admin@exemplo.com"); await page.goto(AUTO);
  const confirmar = async (nome) => { await folha(page).getByLabel("Sua senha").fill(SENHA); await folha(page).getByRole("button", { name: nome, exact: true }).click(); };
  await page.getByRole("button", { name: /^(Preencher|Trocar os dados)$/ }).click({ timeout: 60_000 }); await expect(folha(page)).not.toContainText("Demonstração");
  await folha(page).getByLabel("Client ID").fill(c.clientId); await folha(page).getByLabel("Client Secret").fill(c.clientSecret); await folha(page).getByLabel("Chave Pix da conta Efí").fill(c.chavePix); await folha(page).getByLabel("Chave Pix da sua comissão").fill("comissao@exemplo.com"); await confirmar("Salvar");
  await expect(page.getByText("Client ID •••1111")).toBeVisible({ timeout: 20_000 }); await expect(page.getByRole("button", { name: "Testar agora" })).toBeDisabled();
  await page.getByRole("button", { name: "Enviar arquivo" }).click(); const arquivo = (buffer) => folha(page).locator("input[type=file]").setInputFiles({ name: "efi.p12", mimeType: "application/x-pkcs12", buffer });
  await arquivo(Buffer.from("nada")); await confirmar("Enviar"); await expect(folha(page).getByRole("alert")).toContainText("Não deu para abrir o certificado"); await arquivo(Buffer.from(c.certificado, "base64")); await confirmar("Enviar");
  await expect(page.getByText("Certificado guardado")).toBeVisible({ timeout: 20_000 }); await expect(page.getByText("R$ 0,01")).toBeVisible(); await page.getByRole("button", { name: "Testar agora" }).click(); await expect(page.getByText(/^Funcionou em/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Começar a usar estes dados" }).click(); await confirmar("Começar a usar"); await expect(page.getByRole("button", { name: "Pedir os avisos da Efí de novo" })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Registrar a resposta: Advogado" }).click(); await folha(page).getByRole("button", { name: "Sim", exact: true }).click(); await folha(page).getByLabel("O que foi respondido").fill("Resposta inventada para o teste."); await confirmar("Salvar"); await expect(page.getByText(/Advogado: sim, em/)).toBeVisible({ timeout: 20_000 });
  const { corpo } = await pedir(page, "GET", "/equipe/gateway", undefined, "admin"); expect(corpo.automatico).toBe(false); expect(corpo.credenciais.find((x) => x.situacao === "ativa").completa).toBe(true); expect(JSON.stringify(corpo)).not.toContain(c.clientSecret);
  await expect(page.getByText("Desligado: você confere cada recarga e faz cada Pix.")).toBeVisible();
});
