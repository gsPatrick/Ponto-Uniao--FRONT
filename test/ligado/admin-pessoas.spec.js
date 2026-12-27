/** Admin, pessoas e ajustes, com a API de verdade: cada página abre sem exemplo, e cada ação vale depois de recarregar. FRENTE=f5 node test/ligado.mjs ligado/admin-pessoas.spec.js */
import { entrar, expect, pedir, SENHA, test } from "../apoio/ligado.js";
import { cabe } from "../apoio/tela.js";
import { QUEBRADO } from "../apoio/volumes.js";

const FOTOS = process.env.FOTOS, folha = (page) => page.getByRole("dialog").last(), linha = (page, texto) => page.locator("main").getByRole("listitem").filter({ hasText: texto }).first();
const botao = (page, name) => folha(page).getByRole("button", { name, exact: true });
const abrir = async (page, tela) => { await page.goto(tela); await expect(page.locator("h1").filter({ visible: true }).first(), tela).toBeVisible({ timeout: 60_000 }); };
const inteira = async (page, tela, nome) => { const t = await page.locator("body").innerText(); expect.soft(t, tela).not.toMatch(QUEBRADO); expect.soft(t, tela).not.toMatch(/Esta tela não abriu|demonstração|Marina Alves/i); await cabe(page); if (FOTOS) await page.screenshot({ path: `${FOTOS}/ligado-f5-${nome}.png` }); };
const PAGINAS = [["/admin/pessoas", "Ana Ribeiro"], ["/admin/empresas", "Mercado Modelo"], ["/admin/cursos", "Caixa na prática"], ["/admin/comunidade", "Alguém conhece"], ["/admin/dicas", "Leve água"], ["/admin/registro", ""], ["/admin/configuracoes", ""]];
const TOPICOS = ["taxas", "funcoes", "pagamentos", "prazos", "faltas", "pontuacao", "documentos", "listas", "comunidade", "cursos", "dicas", "seguro", "contatos", "textos", "emails", "avisos", "termos", "automatico", "donos", "historico"];
test("cada página abre com os dados da API, no celular e no computador", async ({ page }) => {
  test.setTimeout(300_000); await entrar(page, "admin@exemplo.com");
  for (const [w, h] of [[390, 844], [1440, 900]]) { await page.setViewportSize({ width: w, height: h }); for (const [tela, texto] of PAGINAS) { await abrir(page, tela); if (texto) await expect(page.locator("main").getByText(texto).first(), tela).toBeVisible(); await inteira(page, tela, `${tela.split("/").at(-1)}-${w}`); } }
});
test("cada tópico de Sistema abre com os valores da API", async ({ page }) => {
  test.setTimeout(400_000); await entrar(page, "admin@exemplo.com"); await page.setViewportSize({ width: 390, height: 844 }); await abrir(page, "/admin/sistema");
  const lista = await page.evaluate(() => [...document.querySelectorAll('a[href*="topico="]')].map((a) => new URL(a.href).searchParams.get("topico"))), ids = [...new Set(lista.length ? lista : TOPICOS)]; expect(ids.length).toBeGreaterThan(15);
  for (const id of ids) { await abrir(page, `/admin/sistema?topico=${id}`); await inteira(page, id, `sistema-${id}`); }
});
test("pessoa: ficha, dados completos, desativar e reativar", async ({ page }) => {
  test.setTimeout(180_000); await entrar(page, "admin@exemplo.com"); await abrir(page, "/admin/pessoas"); await page.getByRole("searchbox").fill("Tadeu Moreira"); await linha(page, "Tadeu Moreira").getByRole("button").click();
  await botao(page, "Ver dados").click(); await expect(folha(page)).toContainText("529.982.247-25"); await inteira(page, "ficha", "ficha-pessoa");
  await botao(page, "Desativar conta").click(); await botao(page, "A pessoa pediu").click(); await botao(page, "Desativar conta").click(); await expect(botao(page, "Reativar conta")).toBeVisible({ timeout: 20_000 });
  await page.reload(); await expect(botao(page, "Trocar chave Pix")).toBeVisible({ timeout: 60_000 }); await botao(page, "Reativar conta").click(); await folha(page).getByRole("group").getByRole("button").first().click(); await botao(page, "Reativar conta").click(); await expect(botao(page, "Desativar conta")).toBeVisible({ timeout: 20_000 });
});
test("empresa: bloquear, liberar e encerrar quem pediu, depois de devolver o saldo", async ({ page }) => {
  test.setTimeout(180_000); await entrar(page, "admin@exemplo.com"); await abrir(page, "/admin/empresas"); await linha(page, "Padaria do Bairro").getByRole("button").click();
  await botao(page, "Bloquear empresa").click(); await botao(page, "Endereço da loja em análise").click(); await botao(page, "Bloquear empresa").click(); await botao(page, "Liberar empresa").click({ timeout: 20_000 }); await folha(page).getByRole("group").getByRole("button").first().click(); await botao(page, "Liberar empresa").click(); await expect(botao(page, "Bloquear empresa")).toBeVisible({ timeout: 20_000 });
  await abrir(page, "/admin/empresas"); await linha(page, "Loja que vai fechar").getByRole("button").click(); await expect(folha(page)).toContainText("Tem saldo para devolver"); await inteira(page, "ficha", "ficha-empresa");
  await botao(page, "Devolvi o saldo, encerrar").click(); await folha(page).getByRole("textbox", { name: "Número do comprovante" }).fill("E123"); await botao(page, "Confirmar e encerrar").click(); await expect(folha(page)).toContainText("Empresa encerrada", { timeout: 20_000 });
});
test("cursos, Comunidade e dicas: marcar quem veio, tirar do ar e publicar", async ({ page }) => {
  test.setTimeout(180_000); await entrar(page, "equipe@exemplo.com"); await abrir(page, "/admin/cursos?aba=marcar"); await linha(page, "Padaria do começo").getByRole("button").click(); await botao(page, "Marcar quem veio").click(); await botao(page, "Todas concluíram").click(); await folha(page).getByRole("button", { name: /^Salvar \d+ marcas?/ }).click();
  await expect.poll(async () => (await pedir(page, "GET", "/equipe/turmas?situacao=todas&pessoas=sim", undefined, "admin")).corpo.itens.find((t) => t.name.startsWith("Padaria")).people.map((p) => p.stage).join(), { timeout: 20_000 }).toBe("concluiu,concluiu");
  await abrir(page, "/admin/comunidade?tipo=denuncia"); await linha(page, "Vendo celular").getByRole("button").click(); await botao(page, "Tirar do ar").click(); await folha(page).getByRole("group").getByRole("button").first().click(); await botao(page, "Tirar do ar").click();
  await expect.poll(async () => (await pedir(page, "GET", "/equipe/comunidade/fila?filtro=fora", undefined, "admin")).corpo.itens.some((x) => x.texto?.startsWith("Vendo celular")), { timeout: 20_000 }).toBe(true);
  await abrir(page, "/admin/dicas"); await linha(page, "Leve água").getByRole("button").click(); await botao(page, "Publicar no mural").click(); await folha(page).getByRole("group").getByRole("button").first().click(); await botao(page, "Publicar").click();
  await expect.poll(async () => (await pedir(page, "GET", "/equipe/dicas?situacao=publicada", undefined, "admin")).corpo.itens.some((x) => x.texto.startsWith("Leve água")), { timeout: 20_000 }).toBe(true);
});
test("Configurações: o nome e um aviso vão para a API e continuam depois de recarregar", async ({ page }) => {
  await entrar(page, "equipe@exemplo.com"); await abrir(page, "/admin/configuracoes?topico=avisos"); const chave = page.getByRole("switch").filter({ visible: true }).first(), antes = await chave.getAttribute("aria-checked");
  const foi = page.waitForResponse((r) => r.url().includes("/conta/preferencias") && r.request().method() === "PATCH"); await chave.click(); expect((await foi).status()).toBe(200);
  await page.reload(); await expect(page.getByRole("switch").filter({ visible: true }).first()).toHaveAttribute("aria-checked", antes === "true" ? "false" : "true", { timeout: 60_000 });
});
test("quem não é dono não vê os donos nem o pagamento automático", async ({ page }) => { await entrar(page, "equipe@exemplo.com"); for (const id of ["donos", "automatico"]) { await abrir(page, `/admin/sistema?topico=${id}`); await expect(page.getByText("Só um dono abre esta parte")).toBeVisible(); } });
test.describe("texto e histórico", () => { test("mudar um contato com a senha aparece no site e volta pelo Histórico", async ({ page }) => {
  test.setTimeout(180_000); await entrar(page, "admin@exemplo.com"); await abrir(page, "/admin/sistema?topico=contatos"); await page.getByRole("textbox", { name: "Horário de atendimento" }).fill("Todo dia, das 8h às 20h"); await page.getByRole("button", { name: "Conferir", exact: true }).click();
  await folha(page).getByRole("group").getByRole("button").first().click(); await folha(page).getByLabel("Sua senha").fill(SENHA); await folha(page).getByRole("button", { name: /^Salvar/ }).click();
  const horario = async () => (await pedir(page, "GET", "/config")).corpo.contatos.horario; await expect.poll(horario, { timeout: 20_000 }).toBe("Todo dia, das 8h às 20h");
  await abrir(page, "/admin/sistema?topico=historico"); await page.getByRole("button", { name: /^Voltar ao que era antes: Horário/ }).click(); await folha(page).getByRole("group").getByRole("button").first().click(); await folha(page).getByLabel("Sua senha").fill(SENHA); await botao(page, "Voltar ao de antes").click(); await expect.poll(horario, { timeout: 20_000 }).toBe("");
}); });
