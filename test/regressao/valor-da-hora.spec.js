/** Publicar com o valor da hora que o painel libera e com regras próprias por função. Pedidos do dono em 25/12/2026. */
import { ROLES } from "../../lib/missions.js";
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comTema, conferirTema, dados, expect, guardar, largura, parada, publicarRegras, test } from "../apoio/tela.js";

const RASCUNHO = { roleId: "caixa", unit: "Centro", days: ["2026-12-11"], start: 8, hours: 4, seats: 1 };
const comRascunho = (page, extra = {}, ajustes = {}) => guardar(page, { sessao: { "empresa.rascunho": { ...RASCUNHO, ...extra } }, local: { "ajustes.empresa": ajustes } });
const campo = (page) => page.getByLabel("Valor da hora, em reais");
const publicar = (page) => page.getByRole("button", { name: "Publicar", exact: true }).filter({ visible: true }).click();
const funcao = (id, mais) => ({ ROLES: ROLES.map((r) => (r.id === id ? { ...r, ...mais } : r)) });

test("valor fixo não abre campo; no mínimo, o piso fica perto e o valor escolhido é o cobrado", async ({ page }) => {
  await comRascunho(page); await abrir(page, "/empresa/nova");
  await expect(page.getByRole("heading", { name: "Adicional por hora" })).toBeVisible(); await expect(campo(page)).toHaveCount(0);
  await publicarRegras(page, { RATE_KIND: "minimo", RATE_MAX: 40 });
  await expect(campo(page)).toHaveValue("20"); await expect(page.getByText(/O mínimo é R\$\s20,00 por hora\. O máximo é R\$\s40,00 por hora\./)).toBeVisible();
  await campo(page).fill("15"); await expect(page.getByText(/O valor mínimo desta função é R\$\s20,00 por hora\./).first()).toBeVisible();
  const antes = (await dados(page)).missions.length; await publicar(page); await expect(page.getByRole("heading", { name: /no ar/ })).toHaveCount(0); expect((await dados(page)).missions).toHaveLength(antes);
  await campo(page).fill("25,50"); await expect(page.locator("aside").getByText(/R\$\s25,50/)).toBeVisible();
  await publicar(page); await expect(page.getByRole("heading", { name: /no ar/ })).toBeVisible();
  const nova = (await dados(page)).missions.at(-1); expect([nova.rate, nova.baseRate, nova.rateKind]).toEqual([25.5, 25.5, "minimo"]);
});
test("a função com regra própria muda o limite de horas, a taxa e os adicionais, e a tela conta", async ({ page }) => {
  await comRascunho(page, { hours: 8, seats: 6 }); await abrir(page, "/empresa/nova");
  await publicarRegras(page, funcao("limpeza", { rules: { HOURS_MAX: 5, SEATS_MAX: 3, COMPANY_FEE: 7, BONUS: [0, 30] } }));
  await expect(page.locator("aside").getByText(/Taxa do Ponto União, 10%/)).toBeVisible();
  await page.getByRole("button", { name: /^Limpeza/ }).click();
  await expect(page.getByText(/Mudamos o horário ou o número de pessoas/)).toBeVisible(); await expect(page.getByText(/5 horas é o máximo por missão/)).toBeVisible();
  await expect(page.locator("aside").getByText(/Taxa do Ponto União, 7%/)).toBeVisible(); await expect(page.getByText("+30%", { exact: true })).toBeVisible(); await expect(page.getByText("+50%", { exact: true })).toHaveCount(0);
});
test("modelo salvo com outro valor avisa a mudança e usa o de agora", async ({ page }) => {
  await comRascunho(page, {}, { modelos: [{ id: 1, roleId: "caixa", unit: "Centro", start: 8, hours: 4, seats: 1, notes: "", seen: 18 }] }); await abrir(page, "/empresa/nova");
  await page.getByRole("button", { name: /Usar um modelo/ }).click(); await page.getByRole("dialog").getByRole("button", { name: /Operador de caixa/ }).first().click();
  await expect(page.getByRole("alert").getByText(/O valor da hora mudou de R\$\s18,00 para R\$\s20,00/)).toBeVisible();
});
// A função criada no painel não tinha desenho, e a tela de publicar caía.
test("função criada no painel aparece em publicar, com nome, valor e texto, sem derrubar a tela", async ({ page }) => {
  await comRascunho(page); await abrir(page, "/empresa/nova");
  await publicarRegras(page, { ROLES: [...ROLES, { id: "sushi", name: "Sushi", rate: 31, text: "Montar as bandejas do balcão." }] }); await page.reload();
  await page.getByRole("button", { name: /Ver todas/ }).first().click(); await page.getByRole("dialog").getByRole("button", { name: /Sushi/ }).click();
  await expect(page.locator("aside").getByRole("heading", { name: "Sushi" })).toBeVisible();
  await page.getByRole("button", { name: "Ver como aparece" }).click(); await expect(page.getByRole("dialog").getByText("Montar as bandejas do balcão.")).toBeVisible();
});
test("Regras da empresa explica o tipo que vale e as exceções; o autônomo nunca vê a taxa da empresa", async ({ page }) => {
  await guardar(page, {}); await abrir(page, "/empresa/regras?assunto=publicar"); await expect(page.getByText(/É o da função, igual para todas as empresas/).first()).toBeVisible();
  await publicarRegras(page, { RATE_KIND: "minimo", ...funcao("limpeza", { rules: { COMPANY_FEE: 7, CANCEL_UNTIL: 5 } }) });
  await expect(page.getByText(/Você pode pagar mais, nunca menos/).first()).toBeVisible();
  await abrir(page, "/empresa/regras?assunto=por-funcao"); await expect(page.getByText(/Taxa do Ponto União: 7%\./).first()).toBeVisible();
  await abrir(page, "/autonomo/regras?assunto=por-funcao"); await expect(page.getByText(/Cancelar sem falta, antes do início: 5 horas\./).first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/Taxa do Ponto União|7%/);
});
for (const tema of ["claro", "escuro"]) test(`publicar com o valor aberto e as regras por função cabem de 320 a 2560 px, tema ${tema}`, async ({ page }) => {
  await comTema(page, tema); await comRascunho(page); await abrir(page, "/empresa/nova");
  await publicarRegras(page, { RATE_KIND: "sugerido", RATE_MIN: 15, RATE_MAX: 1000, ...funcao("limpeza", { rules: { HOURS_MAX: 10, COMPANY_FEE: 7, CANCEL_UNTIL: 5, BONUS: [0, 10, 30] } }) });
  const ruins = {};
  for (const [tela, espera] of [["/empresa/nova", campo(page)], ["/empresa/regras?assunto=por-funcao", page.getByText(/Taxa do Ponto União: 7%\./).first()]]) {
    await abrir(page, tela); await expect(espera).toBeVisible(); await conferirTema(page, tema); await parada(page);
    if (tela.endsWith("nova")) await campo(page).fill("9");
    for (const width of [320, 390, 768, 1024, 1470, 2560]) {
      await largura(page, width);
      const achados = await page.evaluate(defeitos); if (achados.length) ruins[`${tela} ${width}`] = achados;
      if (process.env.TESTE_FOTOS) await page.screenshot({ path: `${process.env.TESTE_FOTOS}/d-${tema}-${tela.slice(9, 13)}-${width}.png`, fullPage: true });
    }
  }
  expect(ruins).toEqual({});
});
