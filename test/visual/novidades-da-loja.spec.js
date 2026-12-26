/** O que nasceu em 25/12/2026 sem ninguém olhar: valor da hora aberto, regras por função, função criada no painel e o dia da saída. Zero, comum e extremo. */
import { ROLES } from "../../lib/missions.js";
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, comDados, comTema, expect, guardar, largura, parada, publicarRegras, reagiu, test } from "../apoio/tela.js";
import { comVolume, QUEBRADO, texto, VOLUMES } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560];
const NOME = "Atendimento especializado em frios, laticínios e panificação"; // 60 letras
const TODAS = { BOOK_AHEAD: 30, ROW_MAX: 1, ROW_REST: 30, ROW_SCOPE: "empresa", CONFIRM_FROM: 72, CONFIRM_UNTIL: 24, CANCEL_UNTIL: 48, PAUSE_DAYS: [1, 7, 30], TOLERANCE: 0.5, EXTRA_MAX: 12, COMPANY_FEE: 12.75, RATE_KIND: "sugerido", RATE_MIN: 15.55, RATE_MAX: 9999.99, BONUS: [0, 10, 25, 50, 100], HOURS_MIN: 1, HOURS_MAX: 24, SEATS_MAX: 300, MIN_RATING: [0, 4, 4.5, 4.9] };
const funcoes = { zero: { ROLES }, comum: { ROLES: ROLES.map((r) => (r.id === "limpeza" ? { ...r, rules: { COMPANY_FEE: 7, CANCEL_UNTIL: 5 } } : r)) }, extremo: { ROLES: [...ROLES.map((r) => ({ ...r, rules: TODAS })), { id: "nova-1", name: NOME, rate: 9999.99, text: texto(300), rules: TODAS }] } };
const rascunho = (roleId) => ({ sessao: { "empresa.rascunho": { roleId, unit: "Centro", days: ["2026-12-11"], start: 8, hours: 4, seats: 1 } } });

/** prepara: refaz o que a troca de largura desmonta. No celular, o painel ao lado da lista vira folha, e o formulário aberto fecha. */
async function conferir(page, nome, prepara) {
  await parada(page); expect.soft(await page.locator("body").innerText(), nome).not.toMatch(QUEBRADO);
  const antes = page.viewportSize(), ruins = {};
  for (const w of LARGURAS) {
    await largura(page, w); await prepara?.();
    const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados;
  }
  await fotografar(page, `novo ${nome}`, { prepara }); await page.setViewportSize(antes);
  expect.soft(ruins, nome).toEqual({});
}
for (const tipo of ["minimo", "sugerido"]) for (const volume of VOLUMES) test(`valor da hora ${tipo}, ${volume}`, async ({ page }) => {
  await comTema(page, "claro"); await comVolume(page, "empresa", volume);
  if (volume === "comum") await guardar(page, rascunho("caixa"));
  await abrir(page, "/empresa/nova"); await publicarRegras(page, { RATE_KIND: tipo, RATE_MIN: 15, RATE_MAX: volume === "extremo" ? 9999.99 : 40 }); await abrir(page, "/empresa/nova");
  await page.getByRole("button", { name: /^Operador de caixa/ }).first().click();
  const campo = page.getByLabel("Valor da hora, em reais"); await expect(campo).toBeVisible();
  if (volume === "extremo") await campo.fill("9999,99");
  await conferir(page, `valor ${tipo} ${volume}`);
  await campo.fill("9"); await campo.blur(); await conferir(page, `valor ${tipo} ${volume} recusado`);
});
for (const area of ["empresa", "autonomo"]) for (const volume of ["comum", "extremo"]) test(`Regras por função, ${area}, ${volume}`, async ({ page }) => {
  await comTema(page, "claro"); await abrir(page, `/${area}/regras`); await publicarRegras(page, funcoes[volume]);
  await abrir(page, `/${area}/regras?assunto=por-funcao`); await expect(page.getByText(/Algumas funções têm regras próprias/).filter({ visible: true }).first()).toBeVisible();
  await conferir(page, `regras por funcao ${area} ${volume}`);
});
test("sem exceção nenhuma, Regras não oferece o assunto por função", async ({ page }) => {
  for (const area of ["empresa", "autonomo"]) { await abrir(page, `/${area}/regras?assunto=por-funcao`); await expect(page.getByText("Regras por função")).toHaveCount(0); }
});
test("função criada no painel, com nome no limite: publicar, missões, cursos e lista de funções", async ({ page }) => {
  test.setTimeout(180_000);
  await comTema(page, "claro"); await abrir(page, "/empresa"); await publicarRegras(page, funcoes.extremo);
  await comDados(page, (d) => { d.missions = d.missions.map((m) => ({ ...m, role: "nova-1" })); });
  for (const tela of ["/empresa", "/empresa/missoes", "/empresa/nova", "/autonomo", "/autonomo/missoes", "/autonomo/ganhos?aba=analise", "/autonomo/perfil?aba=cursos"]) { await abrir(page, tela); await conferir(page, `funcao nova ${tela}`); }
  await abrir(page, "/empresa/nova"); await page.getByRole("button", { name: /Ver todas/ }).first().click(); await expect(page.getByRole("dialog").getByText(NOME)).toBeVisible();
  await conferir(page, "funcao nova folha ver todas");
});
/** Começou anteontem às 8h e passa de 24 horas: a hora da saída cabe em dois dias. */
const longa = (d, longo) => {
  const base = d.missions.find((m) => m.company === "modelo");
  const pessoa = { id: "p1", name: longo || "Lia Souza", status: "presente", in: 8, hoursOk: false, rating: 0, extra: { stage: "aceita", hours: 1.5 } };
  const m = { ...base, id: "longa", role: "caixa", date: "2026-12-07", start: 8, hours: 23.5, seats: 1, rate: 20, canceled: false };
  d.missions = [{ ...m, people: [pessoa] }, { ...m, id: "minha", company: "outra", place: longo || "Empório Exemplo", unit: "", people: [{ ...pessoa, id: "voce", name: d.worker.name }] }];
};
for (const volume of ["comum", "extremo"]) test(`Dia da saída, na loja e no autônomo, ${volume}`, async ({ page }) => {
  await comTema(page, "claro"); await abrir(page, "/empresa/missoes"); await comDados(page, longa, volume === "extremo" ? "WolfeschlegelsteinhausenbergerdorffvoralternwarengewissenhafS" : "");
  await abrir(page, "/empresa/missoes?missao=longa"); const dia = page.getByRole("group", { name: "Dia da saída" });
  const formulario = async () => {
    await expect(page.getByRole("button", { name: /^Resolver/ }).or(dia).filter({ visible: true }).first()).toBeVisible();
    if (!(await dia.isVisible())) { await page.getByRole("button", { name: /^Resolver/ }).filter({ visible: true }).first().click(); await page.getByLabel("Saída", { exact: true }).fill("09:00"); }
    await expect(dia).toBeVisible(); await dia.scrollIntoViewIfNeeded(); await parada(page);
  };
  await formulario(); await conferir(page, `dia da saida loja ${volume}`, formulario);
  await abrir(page, "/autonomo"); await page.getByRole("button", { name: "Informar horários" }).first().click(); await page.getByLabel("Saí às").fill("09:00");
  await expect(page.getByRole("dialog").getByRole("group", { name: "Dia da saída" })).toBeVisible(); await conferir(page, `dia da saida autonomo ${volume}`);
});
