/** 25/12/2026: Missões, Para decidir e Turmas do admin, do clique à decisão, com as folhas em todas as larguras. */
import { abrir, expect, guardar, largura, noAdmin, test } from "../apoio/tela.js";

const linhas = (page, nome) => page.getByRole("region", { name: nome }).getByRole("listitem"), folhaDe = (page) => page.getByRole("dialog");
const muitos = (page) => guardar(page, { local: { "ajustes.admin": { volume: "muitos" } } });
const cabe = async (page) => { for (const w of [320, 390, 820, 1470, 2560]) { await largura(page, w); expect(await folhaDe(page).evaluate((d) => Math.max(...[d, ...d.querySelectorAll("*")].filter((e) => getComputedStyle(e).overflowX !== "visible" && !e.matches("input, .sr-only")).map((e) => e.scrollWidth - e.clientWidth))), `largura ${w}`).toBeLessThanOrEqual(1); } };

test("missões: busca, ficha com a taxa e o caso da pessoa", async ({ page }) => {
  await noAdmin(page); await muitos(page); await abrir(page, "/admin/missoes?aba=passadas&tipo=faltas"); const lista = linhas(page, "Lista de missões"); await lista.first().getByRole("button").click();
  await expect(folhaDe(page)).toContainText("Taxa por pessoa"); await cabe(page); await folhaDe(page).getByRole("button", { name: /Ver caso/ }).first().click(); await expect(page).toHaveURL(/decidir\?aba=faltas&abrir=/); await expect(folhaDe(page)).toContainText("Desfazer a falta");
  await abrir(page, "/admin/missoes"); await page.getByRole("searchbox").fill("zzz nada"); await expect(lista).toHaveCount(0);
});
test("horas: outro horário refaz a conta, e a decisão sai da lista e do menu", async ({ page }) => {
  await noAdmin(page); await muitos(page); await largura(page, 1470); await abrir(page, "/admin/missoes/decidir?tipo=horas"); const folha = folhaDe(page), filtro = page.getByRole("button", { name: /^Horas \d+/ }), antes = Number((await filtro.innerText()).match(/\d+/)[0]);
  await linhas(page, "Lista de casos").first().getByRole("button").click(); await folha.getByRole("button", { name: "Outro horário" }).click(); await expect(folha).toContainText("Como fica o valor");
  const confirmar = folha.getByRole("button", { name: "Confirmar decisão" }); await expect(confirmar).toBeDisabled(); await folha.getByRole("button", { name: "Os registros mostram este horário" }).click(); await expect(folha).toContainText("não dá para voltar atrás"); await cabe(page); await largura(page, 1470);
  await confirmar.click(); await expect(folha).toBeHidden(); await expect(filtro).toContainText(String(antes - 1)); await page.getByRole("button", { name: "Decididos" }).click(); await expect(linhas(page, "Lista de casos").first()).toContainText("Valeu outro horário");
});
test("entrada negada vira falta com a suspensão avisada antes, e dá para desfazer", async ({ page }) => {
  await noAdmin(page); await muitos(page); await abrir(page, "/admin/missoes/decidir?tipo=entrada"); const folha = folhaDe(page); await linhas(page, "Lista de casos").first().getByRole("button").click();
  await folha.getByRole("button", { name: "Conta como falta", exact: true }).click(); await folha.getByRole("button", { name: "A pessoa não mostrou que esteve na loja" }).click(); await expect(folha).toContainText(/fica sem reservar por \d+/); await folha.getByRole("button", { name: "Confirmar decisão" }).click(); await expect(folha).toBeHidden();
  await page.getByRole("button", { name: "Faltas", exact: true }).click(); await linhas(page, "Lista de faltas").first().getByRole("button").click(); await folha.getByRole("button", { name: "Desfazer a falta" }).click(); await expect(folha).toContainText("Volta a pagar o lugar"); await cabe(page);
  await folha.getByRole("button", { name: "A loja marcou a pessoa errada" }).click(); await folha.getByRole("button", { name: "Desfazer a falta" }).click(); await expect(folha).toBeHidden();
});
test("turma: criar com poucos toques, cancelar com motivo", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/cursos"); const folha = folhaDe(page), lista = linhas(page, "Lista de turmas"), n = await lista.count(); await page.getByRole("button", { name: "Criar turma" }).click();
  const criar = folha.getByRole("button", { name: "Criar turma" }); await criar.click(); await expect(folha.getByRole("alert").first()).toBeVisible(); await folha.getByRole("textbox", { name: "Nome da turma" }).fill("Turma do teste"); await folha.getByRole("button", { name: "Próximo mês" }).click(); await folha.getByRole("button", { name: /^15\b|\b15 de/ }).first().click(); await cabe(page);
  await criar.click(); await expect(folha).toBeHidden(); await expect(lista).toHaveCount(n + 1); await lista.filter({ hasText: "Turma do teste" }).getByRole("button").click(); await folha.getByRole("button", { name: "Cancelar a turma" }).click(); await folha.getByRole("button", { name: "O instrutor não pode ir neste dia" }).click(); await folha.getByRole("button", { name: "Cancelar a turma" }).click(); await expect(folha).toBeHidden(); await expect(lista).toHaveCount(n);
});
test("chamada: todas concluíram, diz o que libera e sai da lista de marcar", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/cursos?aba=marcar"); const folha = folhaDe(page); await linhas(page, "Lista de turmas").first().getByRole("button").click(); await folha.getByRole("button", { name: "Marcar quem veio" }).click();
  await folha.getByRole("button", { name: "Todas concluíram" }).click(); await expect(folha).toContainText("curso concluído"); await cabe(page); await folha.getByRole("button", { name: /^Salvar \d+ marcas?/ }).click(); await expect(page.getByRole("button", { name: "Marcar", exact: true })).toBeVisible();
});
test("missões: as horas do gráfico não encostam no celular, em qualquer hora do dia", async ({ page }) => {
  await noAdmin(page); await muitos(page); await page.setViewportSize({ width: 390, height: 844 }); await abrir(page, "/admin/missoes"); const horas = page.locator("main ol li"); await expect(horas.first()).toBeAttached();
  const juntas = await horas.evaluateAll((l) => { const c = l.flatMap((x) => [...x.classList]).find((k) => /now/.test(k)); if (!c || l.length < 13) return ["gráfico sem a hora de agora"]; return l.flatMap((_, h) => { l.forEach((x, i) => x.classList.toggle(c, i === h)); const s = l.map((x) => x.querySelector("span")).filter((x) => getComputedStyle(x).visibility === "visible").map((x) => x.getBoundingClientRect()); return s.some((r, i) => i && r.left < s[i - 1].right + 2) ? [h] : []; }); });
  expect(juntas).toEqual([]);
});
