/** 26/12/2026: a empresa pode dizer por que cancelou, sem ser obrigada, e o admin vê o dia com gente sem check-in. */
import { salvar, topico } from "../apoio/sistema.js";
import { abrir, comTema, dados, expect, guardar, largura, noAdmin, test } from "../apoio/tela.js";

// Do celular ao computador a folha vira painel e reabre: cada grupo começa do zero.
const LARGURAS = { celular: [390, 320, 768], computador: [1470, 2560] };
/** Abre uma missão futura, sem ninguém dentro, e a confirmação de cancelar. */
async function cancelar(page) {
  await abrir(page, "/empresa/missoes"); const m = (await dados(page)).missions.filter((x) => !x.canceled && x.date > "2026-12-09" && !x.people.some((p) => p.in != null)).sort((a, b) => a.date.localeCompare(b.date))[0];
  await abrir(page, `/empresa/missoes?missao=${m.id}`); await page.getByRole("button", { name: "Cancelar", exact: true }).filter({ visible: true }).click(); await expect(motivos(page)).toBeVisible(); return m.id;
}
const uma = async (page, id) => (await dados(page)).missions.find((x) => x.id === id);
const motivos = (page) => page.getByRole("group", { name: "Motivo, opcional" }), sim = (page) => page.getByRole("button", { name: "Sim, cancelar" });
test("cancelar missão: sem motivo passa, e tocar de novo tira a escolha", async ({ page }) => {
  await guardar(page, { local: { "sessao.empresa": "1" } }); const id = await cancelar(page), b = motivos(page).getByRole("button", { name: "Publiquei errado" });
  await b.click(); await expect(b).toHaveAttribute("aria-pressed", "true"); await b.click(); await expect(b).toHaveAttribute("aria-pressed", "false"); await sim(page).click(); await expect.poll(async () => (await uma(page, id)).canceled).toBe(true); expect((await uma(page, id)).cancelReason).toBeUndefined();
});
for (const onde of ["celular", "computador"]) for (const tema of ["claro", "escuro"]) test(`cancelar missão: Outro abre o campo, guarda o motivo e cabe, ${onde}, ${tema}`, async ({ page }) => {
  await comTema(page, tema); await largura(page, LARGURAS[onde][0]); await guardar(page, { local: { "sessao.empresa": "1" } }); const id = await cancelar(page); await motivos(page).getByRole("button", { name: "Outro", exact: true }).click(); const campo = page.getByRole("textbox", { name: "Conte em poucas palavras" });
  for (const w of LARGURAS[onde]) { await largura(page, w); await expect(campo).toBeVisible(); const c = await motivos(page).evaluate((g) => { const p = g.parentElement.parentElement; return p.scrollWidth - p.clientWidth; }); expect(c, `largura ${w}`).toBeLessThanOrEqual(1); }
  await campo.fill("O estoque chegou antes"); await sim(page).click(); await expect.poll(async () => (await uma(page, id)).cancelReason).toBe("O estoque chegou antes");
});
test("admin, dez da manhã: quem não chegou aparece primeiro, na soma e na ficha", async ({ page }) => {
  await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { volume: "comum" } } }); await abrir(page, "/admin/missoes"); const lista = page.getByRole("region", { name: "Lista de missões" }).getByRole("listitem");
  await expect(page.getByRole("region", { name: "Resumo" })).toContainText(/\d+ agora, \d+ pessoas? sem check-in/); await expect(lista.first()).toContainText("sem check-in há"); await page.getByRole("button", { name: /^Sem check-in/ }).click(); await expect(lista.first()).toContainText(/cheg(ou|aram)/); await lista.first().getByRole("button").click();
  await expect(page.getByRole("dialog")).toContainText("Acontecendo agora"); await expect(page.getByRole("dialog")).toContainText("Sem check-in há");
  await abrir(page, "/admin/missoes?aba=passadas&tipo=canceladas"); await lista.first().getByRole("button").click(); await expect(page.getByRole("dialog")).toContainText("Por que a loja cancelou");
});
// 26/12/2026: a tela comparava com a palavra "Outro". Renomeado em Sistema, o campo de escrever não abria mais.
test("cancelar missão: Outro com outro nome ainda abre o campo e guarda o que a empresa escreveu", async ({ page }) => {
  await topico(page, "listas"); await page.getByRole("button", { name: /^Cancelar uma missão/ }).click(); const folha = page.getByRole("dialog"); await folha.getByRole("button", { name: /^Outro/ }).first().click();
  await folha.getByLabel("Nome", { exact: true }).fill("Nenhum desses"); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0); await salvar(page);
  await guardar(page, { local: { "sessao.empresa": "1" } }); const id = await cancelar(page); await motivos(page).getByRole("button", { name: "Nenhum desses" }).click();
  await page.getByRole("textbox", { name: "Conte em poucas palavras" }).fill("O estoque chegou antes"); await sim(page).click(); await expect.poll(async () => (await uma(page, id)).cancelReason).toBe("O estoque chegou antes");
});
