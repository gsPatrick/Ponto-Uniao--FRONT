/** 25/12/2026: Suporte, notas, camisetas, dicas, Comunidade e Registro no painel, do clique ao Registro. */
import { abrir, expect, guardar, largura, noAdmin, test } from "../apoio/tela.js";

const linhas = (page, nome) => page.getByRole("region", { name: nome }).getByRole("listitem"), muitos = (page) => guardar(page, { local: { "ajustes.admin": JSON.stringify({ volume: "muitos" }) } });
const abrirLinha = async (page, nome, i = 0) => { await linhas(page, nome).nth(i).getByRole("button").first().click(); return page.getByRole("dialog"); };
test("responder: a resposta pronta entra no campo, o texto não se perde na falha nem ao fechar, e o Registro conta", async ({ page }) => {
  await noAdmin(page); await largura(page, 1470); await abrir(page, "/admin/registro"); // o site da rodada recarrega ao compilar uma tela pela primeira vez, e o clique no menu se perderia
  await abrir(page, "/admin/suporte?tipo=suporte"); const antes = await linhas(page, "Pedidos").count(); let folha = await abrirLinha(page, "Pedidos"); const campo = folha.getByLabel("Sua resposta");
  await expect(folha.getByRole("button", { name: "Enviar resposta" })).toBeDisabled(); await campo.fill("Bom dia, já vou olhar."); await folha.getByRole("button", { name: "Fechar" }).click(); await expect(folha).toBeHidden(); folha = await abrirLinha(page, "Pedidos"); await expect(campo).toHaveValue("Bom dia, já vou olhar.");
  await page.evaluate(() => sessionStorage.setItem("ponto.problema", "servidor")); await folha.getByRole("button", { name: "Enviar resposta" }).click(); await expect(folha).toContainText("O seu texto continua aqui."); await expect(campo).toHaveValue("Bom dia, já vou olhar.");
  await page.evaluate(() => sessionStorage.removeItem("ponto.problema")); await folha.getByRole("button", { name: "Enviar resposta" }).click(); await expect(folha.getByText("Bom dia, já vou olhar.").first()).toBeVisible(); await expect(campo).toHaveValue(""); await folha.getByRole("button", { name: "Fechar" }).click();
  await expect(linhas(page, "Pedidos")).toHaveCount(antes - 1); await expect(folha).toBeHidden(); await page.getByRole("link", { name: "Registro" }).first().click(); await expect(page).toHaveURL(/registro/); await expect(linhas(page, "Registro da equipe").first()).toContainText("respondeu o pedido");
});
test("acidente vem primeiro, e a nota mostra os dois lados e a média antes de confirmar", async ({ page }) => {
  await noAdmin(page); await muitos(page); await abrir(page, "/admin/suporte"); await expect(linhas(page, "Pedidos").first()).toContainText("Relato de acidente"); await page.getByRole("button", { name: "Ver acidentes" }).click(); await expect(page).toHaveURL(/tipo=acidente/);
  await abrir(page, "/admin/notas"); const folha = await abrirLinha(page, "Notas contestadas", 1); await expect(folha).toContainText("escreveu"); await expect(folha).toContainText("contestou"); await folha.getByRole("button", { name: "Retirar a nota" }).click(); await expect(folha).toContainText("Sem esta nota"); await expect(folha).toContainText("4,3");
  const sim = folha.getByRole("button", { name: "Retirar a nota" }); await expect(sim).toBeDisabled(); await folha.getByRole("button", { name: "O comentário ofende" }).click(); await sim.click(); await expect(folha).toBeHidden(); await page.getByText("Decididas", { exact: true }).click(); await expect(linhas(page, "Notas contestadas").filter({ hasText: "Nota retirada" }).first()).toBeVisible();
});
test("camisetas: várias de uma vez mudam de etapa", async ({ page }) => {
  await noAdmin(page); await muitos(page); await abrir(page, "/admin/camisetas"); const caixas = page.locator("label").filter({ hasText: /^Escolher a camiseta/ }); for (const i of [0, 1]) { await caixas.nth(i).click(); await expect(caixas.nth(i).getByRole("checkbox")).toBeChecked(); } await page.getByRole("button", { name: /^Marcar como/ }).click();
  const folha = page.getByRole("dialog"); await expect(folha).toContainText("Cada pessoa é avisada"); await folha.getByRole("button", { name: "Sim, marcar" }).click(); await expect(folha).toBeHidden(); await expect(page.getByText(/^Para separar\s?127$/)).toHaveCount(2);
});
test("Comunidade: tirar do ar pede motivo, e a pessoa não fica sabendo da denúncia; dica publicada vai para o mural", async ({ page }) => {
  await noAdmin(page); await muitos(page); await abrir(page, "/admin/comunidade?tipo=denuncia"); await linhas(page, "Publicações").filter({ hasText: "Denunciada" }).first().getByRole("button").click(); const folha = page.getByRole("dialog"); await folha.getByRole("button", { name: "Tirar do ar" }).click();
  await expect(folha).toContainText("sem saber de denúncia"); const sim = folha.getByRole("button", { name: "Tirar do ar" }); await expect(sim).toBeDisabled(); await folha.getByRole("group").getByRole("button").first().click(); await sim.click(); await expect(folha).toBeHidden(); await page.getByText("Fora do ar", { exact: true }).click(); await expect(linhas(page, "Publicações").first()).toContainText("Saiu");
  await abrir(page, "/admin/dicas"); await abrirLinha(page, "Dicas"); await folha.getByRole("button", { name: "Publicar no mural" }).click(); await folha.getByRole("button", { name: "Publicar", exact: true }).click(); await expect(folha).toBeHidden(); await page.getByText("No mural", { exact: true }).click(); await expect(linhas(page, "Dicas").first()).toBeVisible();
});
test("Registro: assunto e pessoa filtram, e o que não acha oferece ver tudo", async ({ page }) => {
  await noAdmin(page); await muitos(page); await abrir(page, "/admin/registro"); await page.getByLabel("Assunto").selectOption("pedidos"); await expect(page).toHaveURL(/tipo=pedidos/); await page.getByLabel("Quem fez").selectOption({ index: 2 }); await expect(linhas(page, "Registro da equipe").first()).toContainText(/^Sonia/i);
  await page.getByLabel("Quando").selectOption("dia"); await page.locator('input[type="date"]').fill("2020-01-01"); await page.getByRole("button", { name: "Ver tudo" }).click(); await expect(linhas(page, "Registro da equipe").first()).toBeVisible();
});
