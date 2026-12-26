/**
 * 26/12/2026. O que a API pode mandar e o aplicativo de hoje ainda não conhece: uma situação nova, criada depois que a pessoa abriu a tela.
 * Antes, uma palavra desconhecida em qualquer um destes lugares derrubava a página inteira. Causa: a tela procurava o texto pela situação e usava o que não achou.
 */
import { abrir, abrirTela, comDados, expect, guardar, simular, test } from "../apoio/tela.js";

test("valor retido em uma situação nova: a tela abre e trata como em análise", async ({ page }) => {
  await simular(page, "autonomo", /^Valor retido/); await comDados(page, (d) => { d.holds[0].stage = "situacao-nova"; });
  await abrirTela(page, "/autonomo/ganhos"); await page.getByRole("main").getByRole("button", { name: /Ver e contestar|Acompanhar|Ver motivo/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Em análise"); await expect(page.getByRole("dialog")).toContainText("O que acontece agora");
});
// O Início já não escolhe para o destaque uma situação que não conhece: aqui a prova é só que ele abre. A saída neutra de WorkerNow é uma segunda proteção.
test("missão de hoje em uma situação nova: o Início abre", async ({ page }) => {
  await abrir(page, "/autonomo"); await comDados(page, (d) => { for (const m of d.missions) for (const p of m.people) if (p.id === "voce" && ["confirmada", "presente", "reservada"].includes(p.status)) p.status = "situacao-nova"; });
  await expect(page.getByRole("main")).toContainText("Pix");
});
test("carteira de trabalho em uma situação nova: a aba Cursos abre e diz que está em análise", async ({ page }) => {
  await guardar(page, { local: { ajustes: { carteira: { situacao: "situacao-nova", funcoes: ["padaria"], aceitas: [], liberadas: [], motivo: "", enviada: "2026-12-08", ate: "2026-12-11" } } } });
  await abrirTela(page, "/autonomo/perfil?aba=cursos"); await expect(page.getByText("Carteira em análise")).toBeVisible();
});
test("turma em uma situação nova: a lista abre", async ({ page }) => {
  await guardar(page, { local: { ajustes: { turmas: [{ id: "t1", name: "Padaria", text: "Aula com prática.", curso: "", place: "Rua Exemplo, 1", how: "", when: "", date: "2026-12-20", start: 9, hours: 3, seats: 5, canceled: false, reason: "", changedAt: "", people: [{ id: "voce", name: "Eu", stage: "situacao-nova", on: "2026-12-08", at: "", ruleVersion: 1 }] }] } } });
  await abrirTela(page, "/autonomo/perfil?aba=cursos"); await page.getByRole("button", { name: "Presenciais", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Padaria" })).toBeVisible();
});
// 26/12/2026: função que a equipe desligou continuava na conta de funções, na lista de Cursos e na folha da carteira. Quem a escolhia recebia "Escolha a função.".
// Causa: estas telas usavam a lista inteira, e a API só aceita as ligadas.
test("função desligada pela equipe não entra em Cursos, na carteira nem na conta de funções", async ({ page }) => {
  await abrirTela(page, "/autonomo/perfil?aba=cursos"); const lista = page.locator("#funcoes");
  await expect(lista).toContainText("Padaria"); const total = await lista.locator("li").count();
  const { FIRST_ROLES } = await import("../../lib/missions.js"), values = { ROLES: FIRST_ROLES.map((r) => (r.id === "padaria" ? { ...r, inactive: true } : r)) };
  await page.evaluate((v) => localStorage.setItem("ponto.regras", JSON.stringify([{ version: 2, values: v, mudou: [], em: "2026-12-09T12:00:00Z", por: "Equipe", motivo: "teste" }])), values);
  await page.reload(); await expect(lista.locator("li")).toHaveCount(total - 1); await expect(lista).not.toContainText("Padaria");
  await expect(page.getByRole("heading", { name: new RegExp(`de ${total - 1} funções liberadas`) })).toBeVisible();
  await page.getByRole("button", { name: "Enviar carteira" }).click(); await expect(page.getByRole("dialog").getByText("Padaria", { exact: true })).toHaveCount(0);
});
