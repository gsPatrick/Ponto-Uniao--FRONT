/** 25/12/2026. Missão mais hora extra passando de 24 horas: "8h às 9h" virava 1 hora. A tela pede o dia da saída. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comDados, comTema, dados, expect, guardar, parada, test } from "../apoio/tela.js";

/** Terminou há pouco: começou anteontem às 8h, com 23h30 e mais 1h30 de extra. O relógio está em 09/12, 10h. */
const longa = (d) => {
  const base = d.missions.find((m) => m.company === "modelo");
  d.missions = [{ ...base, id: "longa", role: "caixa", date: "2026-12-07", start: 8, hours: 23.5, seats: 1, rate: 20, canceled: false, people: [{ id: "p1", name: "Lia Souza", status: "presente", in: 8, hoursOk: false, rating: 0, extra: { stage: "aceita", hours: 1.5 } }] }];
};
test("missão de 25 horas: a loja escolhe o dia da saída, e a tela mostra as 25", async ({ page }) => {
  await guardar(page, {}); await abrir(page, "/empresa/missoes"); await comDados(page, longa); await abrir(page, "/empresa/missoes?missao=longa");
  const folha = page.locator("form").filter({ has: page.getByLabel("Saída", { exact: true }) }).first();
  await page.getByRole("button", { name: "Resolver, Lia Souza" }).click();
  await folha.getByLabel("Entrada").fill("08:00"); await folha.getByLabel("Saída", { exact: true }).fill("09:00");
  await folha.getByRole("button", { name: /Salvar horários/ }).click(); await expect(folha.getByText("Escolha o dia da saída.")).toBeVisible();
  await folha.getByText("Ter, 08/12").click(); await expect(folha.getByText(/25 horas, R\$\s500,00/)).toBeVisible();
  await folha.getByRole("button", { name: /Salvar horários/ }).click();
  await expect.poll(async () => (await dados(page)).missions[0].people[0].value).toBe(500);
});
for (const tema of ["claro", "escuro"]) test(`o dia da saída cabe de 320 a 2560 px, tema ${tema}`, async ({ page }) => {
  await comTema(page, tema); await abrir(page, "/empresa/missoes"); await comDados(page, longa); const ruins = {};
  // A folha é outra peça no celular e no computador: cada largura abre de novo.
  for (const width of [320, 390, 768, 1024, 1470, 2560]) {
    await page.setViewportSize({ width, height: 844 }); await abrir(page, "/empresa/missoes?missao=longa");
    await page.getByRole("button", { name: "Resolver, Lia Souza" }).click(); await page.getByLabel("Saída", { exact: true }).fill("09:00"); await expect(page.getByRole("group", { name: "Dia da saída" })).toBeVisible();
    await parada(page); const achados = await page.evaluate(defeitos); if (achados.length) ruins[width] = achados;
  }
  expect(ruins).toEqual({});
});
