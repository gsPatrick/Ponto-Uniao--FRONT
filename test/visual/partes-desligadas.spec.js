/** Cada parte que a equipe desliga, sozinha e todas juntas, no autônomo: some dos atalhos, não deixa buraco, e o que já foi pedido termina. Zero, comum e extremo. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, comTema, expect, guardar, largura, parada, publicarRegras, simular, test } from "../apoio/tela.js";
import { comVolume, QUEBRADO, VOLUMES } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560];
const TODAS = { COMMUNITY: false, SHIRT: false, INSURANCE: false, COURSES: false, CLASSES: false, ADVANCE: false };
const PERFIL = "/autonomo/perfil", CURSOS = "/autonomo/perfil?aba=cursos", CAMISETA = "/autonomo/camiseta", GANHOS = "/autonomo/ganhos", REGRAS = "/autonomo/regras";
const atalho = (page, nome) => page.getByRole("main").getByRole("listitem").filter({ has: page.locator("svg") }).filter({ hasText: new RegExp(`^${nome}$`) });
const texto = (page) => page.locator("body").innerText();

async function conferir(page, nome) {
  await parada(page); expect.soft(await texto(page), nome).not.toMatch(QUEBRADO);
  const antes = page.viewportSize(), ruins = {};
  for (const w of LARGURAS) { await largura(page, w); const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados; }
  await fotografar(page, `parte ${nome}`); await largura(page, antes.width);
  expect.soft(ruins, nome).toEqual({});
}
/** Os atalhos do Perfil enchem todas as linhas: nenhuma fica com um lugar vazio. */
const semBuraco = (page) => page.evaluate(() => {
  const ul = [...document.querySelectorAll("main ul")].find((l) => /Minhas missões/.test(l.textContent)), caixa = ul.getBoundingClientRect(), linhas = {};
  for (const li of ul.children) { const r = li.getBoundingClientRect(); linhas[Math.round(r.top)] = Math.max(linhas[Math.round(r.top)] ?? 0, r.right); }
  return Object.values(linhas).filter((fim) => caixa.right - fim > 4).length;
});
async function comPartes(page, valores, volume = "comum") {
  await comTema(page, "claro"); await comVolume(page, "autonomo", volume);
  await abrir(page, PERFIL); await publicarRegras(page, valores);
}

for (const [regra, nome] of [["COMMUNITY", "Comunidade"], ["SHIRT", "Camiseta"], ["INSURANCE", "Seguro de acidentes"]]) test(`${nome} desligada: o atalho some, sem buraco`, async ({ page }) => {
  await comTema(page, "claro"); await abrir(page, PERFIL); await expect(atalho(page, nome)).toHaveCount(1);
  await publicarRegras(page, { [regra]: false }); await expect(atalho(page, nome)).toHaveCount(0); // com a tela aberta, sem recarregar
  for (const w of LARGURAS) { await largura(page, w); expect.soft(await semBuraco(page), `${w}`).toBe(0); }
  await conferir(page, `sem ${nome}, perfil`);
});
test("Camiseta desligada: o endereço direto explica; pedido em andamento continua e não vira outro", async ({ page }) => {
  await comPartes(page, { SHIRT: false }); await abrir(page, CAMISETA);
  await expect(page.getByText("Esta parte não está disponível agora.")).toBeVisible(); await expect(page.getByRole("button", { name: "Pedir camiseta" })).toHaveCount(0);
  await conferir(page, "camiseta desligada");
  await guardar(page, { local: { ajustes: { camiseta: { tamanho: "M", modo: "retirada", estado: "separada", em: "2026-12-07" } } } });
  await abrir(page, CAMISETA); await expect(page.getByText("Seu pedido")).toBeVisible(); await conferir(page, "camiseta desligada com pedido");
  await page.getByRole("button", { name: "Simular próxima etapa" }).click(); await page.getByRole("button", { name: "Simular próxima etapa" }).click();
  await expect(page.getByText("Camiseta entregue")).toBeVisible(); await expect(page.getByRole("button", { name: "Fazer outro pedido" })).toHaveCount(0);
});
test("Cursos online desligados: ficam os presenciais, sem a escolha de tipo", async ({ page }) => {
  await comPartes(page, { COURSES: false, ROLES: (await import("../../lib/missions.js")).ROLES.map(({ training: _, ...r }) => r) }); await abrir(page, CURSOS);
  await expect(page.getByRole("group", { name: "Tipo de curso" })).toHaveCount(0); await expect(page.getByRole("button", { name: /^Quero participar/ }).first()).toBeVisible();
  expect(await texto(page)).not.toMatch(/Faça um curso|Fazer curso/); await conferir(page, "sem cursos online");
});
test("Presenciais desligados: quem já entrou vê a turma e pode sair; as outras somem", async ({ page }) => {
  await comTema(page, "claro"); await abrir(page, CURSOS); await publicarRegras(page, { CLASSES: false });
  await expect(page.getByRole("group", { name: "Tipo de curso" })).toHaveCount(0); await conferir(page, "sem presenciais");
  await publicarRegras(page, { CLASSES: true }); await simular(page, "autonomo", /^Inscrito em turmas/); await publicarRegras(page, { CLASSES: false });
  await abrir(page, CURSOS); await page.getByRole("button", { name: "Presenciais" }).click();
  await expect(page.getByRole("button", { name: /^Cancelar inscrição/ }).first()).toBeVisible(); await expect(page.getByRole("button", { name: /^Quero participar/ })).toHaveCount(0);
  await conferir(page, "sem presenciais, inscrito");
});
test("Antecipação desligada: o botão, a dúvida e o assunto das Regras somem", async ({ page }) => {
  await comPartes(page, { ADVANCE: false }); await abrir(page, GANHOS);
  await expect(page.getByRole("button", { name: "Antecipar" })).toHaveCount(0); await conferir(page, "sem antecipar, ganhos");
  await abrir(page, `${GANHOS}?aba=extrato`); await expect(page.getByText("Antecipar tem taxa?")).toHaveCount(0);
  await abrir(page, REGRAS); await expect(page.getByLabel("Mudanças nas regras")).toContainText("agora desligado"); // a mudança é contada aqui e no aviso dos termos, e o assunto some
  expect((await page.getByRole("main").innerText()).replace(await page.getByLabel("Mudanças nas regras").innerText(), "")).not.toMatch(/antecip/i);
});
test("Antecipação desligada com a folha aberta: recusa com explicação, e nada é pedido", async ({ page }) => {
  await abrir(page, GANHOS); await page.getByRole("button", { name: "Antecipar" }).click();
  await publicarRegras(page, { ADVANCE: false }); await page.getByRole("button", { name: /^Arraste para antecipar/ }).press("Enter");
  await expect(page.getByRole("dialog").getByText("Esta parte está desligada no momento.")).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ponto.demo")).advances?.length ?? 0)).toBe(0);
});
for (const volume of VOLUMES) test(`todas desligadas, ${volume}`, async ({ page }) => {
  await comPartes(page, { ...TODAS, ROLES: (await import("../../lib/missions.js")).ROLES.map(({ training: _, ...r }) => r) }, volume);
  await abrir(page, PERFIL); for (const nome of ["Comunidade", "Camiseta", "Seguro de acidentes", "Vida"]) await expect(atalho(page, nome)).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Partes do Perfil" }).getByRole("button")).toHaveCount(3); expect(await semBuraco(page)).toBe(0); await conferir(page, `todas, perfil ${volume}`);
  await abrir(page, CURSOS); await expect(page.getByText("Os cursos não estão disponíveis agora.")).toBeVisible(); await conferir(page, `todas, cursos ${volume}`);
  await abrir(page, GANHOS); await conferir(page, `todas, ganhos ${volume}`);
  await abrir(page, `${GANHOS}?aba=extrato`); await conferir(page, `todas, extrato ${volume}`);
  await abrir(page, `${REGRAS}?assunto=treinamento`); await conferir(page, `todas, regras ${volume}`);
});
