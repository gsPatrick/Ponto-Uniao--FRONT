/** 26/12/2026: o que as páginas do dia a dia e do dinheiro do admin mostravam errado com respostas possíveis da API. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, expect, guardar, largura, noAdmin, test } from "../apoio/tela.js";

/** O exemplo só guarda mudança com a data do dia: entra depois de a página abrir, como se outra aba tivesse mudado. */
const por = (page, assunto, id, campos) => page.evaluate(([a, i, c]) => { const s = JSON.parse(localStorage.getItem("ponto.admin")); s.mudou = { [a]: { [i]: c } }; localStorage.setItem("ponto.admin", JSON.stringify(s)); window.dispatchEvent(new StorageEvent("storage", { key: "ponto.admin" })); }, [assunto, id, campos]);
const folha = (page) => page.getByRole("dialog");
test("recarga que a empresa cancelou diz Cancelada, não Conferida", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/recargas?aba=conferidas&abrir=passada-0"); await por(page, "recargas", "passada-0", { fase: "cancelada" });
  await expect(folha(page)).toContainText("Cancelada"); await expect(folha(page)).not.toContainText("Conferida");
});
test("contestação sem as horas da missão mostra o valor, sem conta quebrada", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/contestacoes?abrir=contestacoes-0"); await por(page, "contestacoes", "contestacoes-0", { hours: 0 }); await folha(page).getByRole("button", { name: "Tem razão, pagar a diferença" }).click();
  await expect(folha(page)).not.toContainText(/NaN|∞|Infinity|Uma hora desta missão/); await expect(folha(page).getByRole("button", { name: /^Pagar mais R\$/ })).toBeVisible();
});
test("motivo que já termina em ponto não ganha outro", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/retidos?abrir=retidos-0"); await por(page, "retidos", "retidos-0", { motivo: "O horário não bateu." });
  await expect(folha(page)).toContainText("O horário não bateu."); await expect(folha(page)).not.toContainText("bateu..");
});
test("tipo de chave Pix que a tela não conhece mostra só Chave Pix", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/pix?abrir=pix-0"); await por(page, "pix", "pix-0", { pixTipo: null }); await expect(folha(page)).toContainText("Chave Pix"); await expect(folha(page)).not.toContainText(/undefined|Chave Pix,/);
});
/** O Início contava também a missão que já começou, em que ninguém mais entra: 33 lá e 23 em Missões, no mesmo dia. */
test("Início e Missões dizem o mesmo número de missões com lugar", async ({ page }) => {
  await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { volume: "muitos" } } }); await abrir(page, "/admin"); const [, inicio] = (await page.locator("body").innerText()).match(/(\d+) com lugar vazio/);
  await abrir(page, "/admin/missoes"); await expect(page.getByRole("button", { name: `Com lugar aberto ${inicio}` })).toBeVisible();
});
/** O nome do tamanho é da equipe e vai até 60 letras. Sem quebrar, empurrava a linha para fora do celular. */
test("camiseta com nome de tamanho comprido cabe no celular", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/camisetas"); await por(page, "atendimento", "camisetas-0", { tamanho: "Baby look feminina extra grande com manga comprida e gola alta" }); await expect(page.getByText(/Baby look feminina/)).toBeVisible();
  for (const w of [320, 390, 1470]) { await largura(page, w); expect(await page.evaluate(defeitos), `largura ${w}`).toEqual([]); }
});
/** Sem banco no meio, ninguém conseguia marcar a fatura como paga. */
test("fatura: a equipe vê quem avisou que pagou, responde que não chegou e depois confirma", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/faturas"); await page.locator("main li button").first().click(); await expect(page).toHaveURL(/abrir=/); const id = new URL(page.url()).searchParams.get("abrir");
  await expect(folha(page).getByRole("button", { name: "Não chegou" })).toHaveCount(0);
  await por(page, "faturas", id, { informadaEm: "2026-12-26T12:00:00.000Z", informadaPor: "Sônia Prates" }); await expect(folha(page)).toContainText("Sônia Prates avisou");
  await folha(page).getByRole("button", { name: "Não chegou" }).click(); await folha(page).getByRole("button", { name: "Não achamos o Pix no extrato" }).click(); await folha(page).getByRole("button", { name: "Avisar a empresa" }).click(); await expect(page.getByText("A empresa foi avisada.").first()).toBeVisible();
  await abrir(page, `/admin/faturas?abrir=${id}`); await folha(page).getByRole("button", { name: "O dinheiro chegou" }).click();
  await folha(page).getByRole("button", { name: "Marcar como paga" }).click(); await expect(page.getByText("Fatura paga. A empresa foi avisada.").first()).toBeVisible();
});
