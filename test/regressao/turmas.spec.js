/** Turmas presenciais, carteira recusada e conta em verificação: 25/12/2026, frente C (Maturacao/paridade/c-regressao.md). As frases ainda podem mudar: aqui valem os botões e o que fica guardado. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, avisosDe, comTema, conferirTema, expect, guardar, parada, problema, simular, test } from "../apoio/tela.js";

const CURSOS = "/autonomo/perfil?aba=cursos", FRAUDE = /fraude|falsific|adulter/i;
/** Os cursos abrem na parte online: as turmas ficam na outra. */
const turmas = async (page) => { await abrir(page, CURSOS); const b = page.getByRole("button", { name: "Presenciais", exact: true }); await b.click(); await expect(b).toHaveAttribute("aria-pressed", "true"); };
const quero = (page) => page.getByRole("button", { name: /^Quero participar/ }), sair = (page) => page.getByRole("button", { name: /^Cancelar inscrição,/ });

// Último lugar levado por outra pessoa: a tela não pode dizer que a inscrição foi feita.
test("se os lugares acabam na hora, a inscrição não aparece como feita", async ({ page }) => {
  await simular(page, "autonomo", /^Muitas turmas/); await turmas(page);
  await expect(quero(page).first()).toBeVisible(); const dentro = await sair(page).count();
  const avisos = await avisosDe(page); await problema(page, "mudou"); await quero(page).first().click();
  await expect(page.getByRole("alert").filter({ hasText: /lugares/ })).toBeVisible();
  expect(await avisos()).toEqual([]); await expect(sair(page)).toHaveCount(dentro);
});
// Sair com falha fechava a folha como se tivesse dado certo.
test("entrar e sair da turma: a falha deixa a folha aberta, e sair devolve o lugar", async ({ page }) => {
  await simular(page, "autonomo", /^Muitas turmas/); await turmas(page);
  await expect(quero(page).first()).toBeVisible();
  const antes = await quero(page).count(), dentro = await sair(page).count();
  await quero(page).first().click(); await expect(sair(page)).toHaveCount(dentro + 1); await sair(page).first().click();
  const folha = page.getByRole("dialog"), confirmar = folha.getByRole("button", { name: "Cancelar inscrição", exact: true });
  await problema(page, "mudou"); await confirmar.click();
  await expect(folha.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible(); await expect(sair(page)).toHaveCount(dentro + 1);
  await problema(page, ""); await confirmar.click();
  await expect(folha).toHaveCount(0); await expect(sair(page)).toHaveCount(dentro); await expect(quero(page)).toHaveCount(antes);
});
// A equipe suspeitou do documento: a pessoa lê que a conta está em verificação, e nunca do que se desconfia.
test("em verificação, só o suporte resolve, e a suspeita não aparece em lugar nenhum", async ({ page }) => {
  await guardar(page, { local: { ajustes: { verificacao: true, carteira: { situacao: "recusada", funcoes: ["padaria"], aceitas: [], liberadas: [], suporte: true, motivo: "Precisamos conferir a sua carteira.", enviada: "2026-12-08", ate: "2026-12-11" } } } });
  await abrir(page, CURSOS);
  await expect(page.getByRole("button", { name: /Enviar de novo/ })).toHaveCount(0); await expect(page.locator("main").getByRole("link", { name: /suporte/i }).first()).toBeVisible();
  for (const tela of [CURSOS, "/autonomo", "/autonomo/missoes"]) {
    await abrir(page, tela); await expect(page.locator("main")).toContainText(/\S/);
    expect(await page.locator("body").innerText(), tela).not.toMatch(FRAUDE);
  }
  await expect(page.getByText(/em verificação/).first()).toBeVisible();
});
const CARTOES = { "Inscrito em turmas": 6, "Muitas turmas": 6, "Nenhuma turma": 0 }; // seis por página
// Turmas lado a lado: na tela larga, as da mesma linha começam e terminam juntas.
for (const nome of Object.keys(CARTOES)) for (const tema of ["claro", "escuro"]) test(`${nome}: nada cortado e cartões alinhados, tema ${tema}`, async ({ page }) => {
  await comTema(page, tema); await simular(page, "autonomo", new RegExp(`^${nome}`)); await turmas(page);
  if (tema === "escuro") await conferirTema(page, tema);
  await expect(page.locator("li:has(> h3):has(> dl)")).toHaveCount(CARTOES[nome]);
  const ruins = {};
  for (const w of [320, 390, 768, 1024, 1470, 2560]) {
    await page.setViewportSize({ width: w, height: 900 }); await parada(page);
    const tortos = await page.evaluate(() => {
      const itens = [...document.querySelectorAll("li")].filter((li) => li.querySelector(":scope > h3") && li.querySelector(":scope > dl")).map((li) => li.getBoundingClientRect());
      return Object.values(Object.groupBy(itens, (r) => Math.round(r.top))).filter((l) => ["bottom", "width"].some((k) => new Set(l.map((r) => Math.round(r[k]))).size > 1)).map((l) => `linha torta: ${l.map((r) => [r.left, r.top, r.width, r.height].map(Math.round).join(" ")).join(" | ")}`);
    });
    const achados = [...await page.evaluate(defeitos), ...tortos]; if (achados.length) ruins[w] = achados;
  }
  expect(ruins).toEqual({});
});
