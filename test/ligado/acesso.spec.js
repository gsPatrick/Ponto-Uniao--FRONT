/** Acesso e cadastro com a API de verdade, do começo ao fim, pela tela: criar conta, confirmar, preencher, enviar, ser aprovado, abrir a área, convidar e entrar. */
import { imagem as retrato } from "../apoio/imagem.js";
import { codigoDe, conviteDe, entrar, expect, pedir, SENHA, test } from "../apoio/ligado.js";
import { cabe, parada, quieta } from "../apoio/tela.js";
import { QUEBRADO } from "../apoio/volumes.js";

const marca = Date.now().toString(36), titulo = (page, name) => expect(page.getByRole("heading", { name })).toBeVisible({ timeout: 60_000 });
const foto = async (page, nome) => { await expect(page.locator("main[class*=cover]")).toHaveCount(0, { timeout: 30_000 }); await quieta(page); await parada(page); const t = await page.locator("body").innerText(); expect.soft(t, nome).not.toMatch(QUEBRADO); expect.soft(t, nome).not.toContain("Demonstração"); await cabe(page); if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/ligado-acesso-${nome}.png`, fullPage: true }); };
const continuar = async (page, etapa) => { await foto(page, new URL(page.url()).searchParams.get("etapa") ?? "primeira"); await page.getByRole("button", { name: "Continuar" }).click(); await expect.poll(() => new URL(page.url()).searchParams.get("etapa"), { timeout: 30_000 }).toBe(etapa); };
const digitar = async (page, email) => { await titulo(page, "Digite o código"); await expect.poll(() => codigoDe(email)).toMatch(/^\d{6}$/); await page.locator("form input").first().pressSequentially(await codigoDe(email)); };
const imagem = async (page) => ({ name: "foto.png", mimeType: "image/png", buffer: await retrato(page) });
const mandar = async (page, i, arquivo) => { await page.locator('input[type="file"]:not([capture])').nth(i).setInputFiles(arquivo); };
/** A equipe decide pelo pedido de verdade, em outra janela. */
async function decidir(browser, page, email, corpo) {
  // A equipe entra uma vez só: cada entrada pede um código, e a API espera 30 segundos entre dois.
  if (!page.equipe) { const outra = await browser.newContext({ baseURL: new URL(page.url()).origin }); page.equipe = await outra.newPage(); await entrar(page.equipe, "admin@exemplo.com"); }
  const p = page.equipe;
  const lista = await pedir(p, "GET", "/equipe/cadastros", undefined, "admin"), item = (lista.corpo.itens ?? lista.corpo.cadastros ?? lista.corpo).find((x) => x.email === email); expect(item, JSON.stringify(lista.corpo).slice(0, 300)).toBeTruthy();
  const r = await pedir(p, "POST", `/equipe/cadastros/${item.id}/decisao`, corpo, "admin"); expect(r.status, JSON.stringify(r.corpo)).toBe(200);
}
async function criar(page, tipo, email, preencher) {
  await page.goto(`/entrar?etapa=cadastro${tipo === "empresa" ? "&tipo=empresa" : ""}`); await titulo(page, "Criar conta"); await preencher(); await page.locator("#new-email").fill(email); await page.locator("#new-password").fill(SENHA);
  for (const c of await page.getByRole("checkbox").all()) await c.check({ force: true });
  await expect(page.getByText("Conferindo...")).toBeHidden({ timeout: 30_000 }); await foto(page, `criar-${tipo}`); await page.getByRole("button", { name: "Criar conta" }).last().click(); await digitar(page, email);
}

// Em ordem, e o da tela primeiro: a API espera 30 segundos entre dois códigos da mesma conta, e só `entrar`, do apoio, sabe esperar.
test.describe.configure({ mode: "default" });
test.describe("recusas da entrada", () => { test.use({ recusas: /40[13] .*acesso\/entrar/ });
test("um login só: a área sai do papel, e nada na tela pública conta que existe conta de admin", async ({ page }) => {
  test.setTimeout(180_000); const login = async (email, senha = SENHA) => { await page.goto("/entrar?etapa=entrar"); await page.getByLabel("E-mail").fill(email); await page.getByLabel("Senha", { exact: true }).fill(senha); await page.getByRole("button", { name: "Entrar", exact: true }).last().click(); };
  await login("duas@exemplo.com"); await titulo(page, "Qual conta?"); await foto(page, "qual-conta"); await page.getByRole("button", { name: "Quero trabalhar" }).click(); await expect(page.getByText("Você entrou como duas@exemplo.com.")).toBeVisible();
  const recusa = async (email, senha) => { await login(email, senha); const a = page.locator("form [role=alert]").first(); await expect(a).toBeVisible(); return a.innerText(); };
  expect(await recusa("admin@exemplo.com", "senha-errada-1")).toBe(await recusa("ninguem-aqui@exemplo.com", "senha-errada-1")); await recusa("sem-empresa@exemplo.com").then((t) => expect(t).toContain("Você não tem mais acesso a esta empresa."));
  await login("admin@exemplo.com"); await titulo(page, "Digite o código"); expect(await page.locator("body").innerText()).not.toMatch(/equipe|painel|dono/i); await page.locator("form input").first().pressSequentially(await codigoDe("admin@exemplo.com")); await expect(page.getByText("Você entrou como admin@exemplo.com.")).toBeVisible();
  await page.getByRole("button").filter({ hasText: /área|Abrir|Entrar/ }).last().click(); await page.waitForURL(/\/admin$/, { timeout: 60_000 });
});
});
test("autônomo: cria a conta, preenche as sete etapas, corrige o que a equipe pediu e abre a área", async ({ page, browser }) => {
  test.setTimeout(300_000); const email = `nova-${marca}@exemplo.com`;
  await criar(page, "autonomo", email, async () => { await page.getByLabel("Seu nome").fill("Clara Nogueira"); await page.getByLabel("CPF").fill("168.995.350-09"); });
  await page.waitForURL("**/cadastro", { timeout: 60_000 }); await titulo(page, "Seus dados"); await expect(page.getByLabel("Nome completo")).toHaveValue("Clara Nogueira"); await expect(page.getByText("•••.995.350-••")).toBeVisible();
  await page.getByLabel("Data de nascimento").fill("10/05/1995"); await page.getByLabel("Celular", { exact: true }).fill("(11) 90000-0000"); await page.getByRole("textbox", { name: "Nome da mãe" }).fill("Marta Nogueira"); await continuar(page, "endereco");
  await page.getByLabel("CEP").fill("01001-000"); await expect(page.getByLabel("Cidade")).toHaveValue("São Paulo"); await page.getByLabel("Número").fill("10"); await continuar(page, "documento");
  // O mesmo rascunho, dentro do aplicativo.
  await page.goto("/autonomo/cadastro?etapa=dados"); await titulo(page, "Seus dados"); await expect(page.getByLabel("Nome completo")).toHaveValue("Clara Nogueira"); await foto(page, "app-dados"); await page.goto("/cadastro?etapa=documento"); await titulo(page, "Documento");
  await page.reload(); await titulo(page, "Documento"); const f = await imagem(page); await mandar(page, 0, f); await mandar(page, 1, f); await expect(page.getByText("Enviada.")).toHaveCount(2, { timeout: 30_000 }); await continuar(page, "selfie");
  await mandar(page, 0, f); await expect(page.getByText("Enviada.")).toBeVisible({ timeout: 30_000 }); await continuar(page, "trabalho"); await continuar(page, "recebimento"); await continuar(page, "revisao");
  await page.getByRole("checkbox").check({ force: true }); await foto(page, "revisao"); await page.getByRole("button", { name: /Enviar cadastro/ }).click(); await titulo(page, "Recebemos seu cadastro"); await foto(page, "analise");
  await decidir(browser, page, email, { decisao: "corrigir", motivo: "Falta pouco, veja abaixo.", corrigir: ["selfie"], motivos: { selfie: "Ficou escura." } });
  await page.evaluate(() => window.dispatchEvent(new Event("procurar"))); await titulo(page, "Falta só uma foto"); await expect(page.getByText("Falta pouco, veja abaixo.")).toBeVisible(); await foto(page, "corrigir"); await page.getByRole("button", { name: "Corrigir", exact: true }).click(); await titulo(page, "Agora, uma selfie"); await mandar(page, 0, f); await expect(page.getByText("Enviada.")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(page.getByText("Pronto para enviar.")).toBeVisible(); await foto(page, "corrigido");
  await page.getByRole("button", { name: "Enviar foto" }).click(); await titulo(page, "Recebemos seu cadastro"); await decidir(browser, page, email, { decisao: "aprovar" }); await page.reload(); await foto(page, "aprovado");
  await page.getByRole("button", { name: "Abrir minha área" }).click(); await page.waitForURL(/\/autonomo$/, { timeout: 60_000 }); await expect(page.locator("h1").filter({ visible: true }).first()).toBeVisible({ timeout: 60_000 }); await foto(page, "area");
});
test("empresa: a Receita preenche, o rascunho continua em outro aparelho, e quem foi convidado entra pelo convite", async ({ page, browser }) => {
  test.setTimeout(300_000); const email = `loja-${marca}@exemplo.com`, convidado = `gestor-${marca}@exemplo.com`;
  await criar(page, "empresa", email, async () => { await page.getByLabel("CNPJ").fill("11.444.777/0001-61"); await expect(page.getByLabel("Nome da empresa")).toHaveValue("Mercado Modelo", { timeout: 30_000 }); });
  await page.waitForURL("**/cadastro/empresa", { timeout: 60_000 }); await titulo(page, "Sobre a empresa"); await page.getByLabel("Telefone").fill("(11) 3000-0000"); await page.getByRole("button", { name: "Mercado", exact: true }).click(); await continuar(page, "responsavel");
  const outro = await browser.newContext({ baseURL: new URL(page.url()).origin }), p2 = await outro.newPage(); await p2.goto("/entrar?etapa=entrar"); await p2.getByLabel("E-mail").fill(email); await p2.getByLabel("Senha", { exact: true }).fill(SENHA); await p2.getByRole("button", { name: "Entrar", exact: true }).last().click(); await expect(p2.getByText("Falta terminar seu cadastro.")).toBeVisible({ timeout: 30_000 }); await p2.waitForURL("**/cadastro/empresa", { timeout: 60_000 }); await titulo(p2, "Quem responde por ela"); await outro.close();
  await page.getByLabel("Nome completo").fill("Sônia Prates"); await page.getByLabel("CPF").fill("529.982.247-25"); await page.getByLabel("Celular", { exact: true }).fill("(11) 90000-0000"); await continuar(page, "documentos"); expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toMatch(/529\.982/);
  const f = await imagem(page); for (const i of [0, 1, 2]) await mandar(page, i, f); await expect(page.locator("form").getByText("Enviando...")).toHaveCount(0, { timeout: 30_000 }); await continuar(page, "unidade");
  await page.getByLabel("Nome da unidade").fill("Centro"); await page.getByLabel("Número").fill("100"); await continuar(page, "equipe"); await page.getByLabel("Nome", { exact: true }).fill("Rui Tavares"); await page.getByLabel("E-mail").fill(convidado); await page.getByRole("button", { name: "Adicionar pessoa" }).click(); await continuar(page, "cobranca"); await continuar(page, "revisao");
  await page.getByRole("checkbox").check({ force: true }); await page.getByRole("button", { name: /Enviar cadastro/ }).click(); await titulo(page, "Recebemos seu cadastro"); await decidir(browser, page, email, { decisao: "aprovar" }); await page.reload(); await page.getByRole("button", { name: "Abrir minha área" }).click(); await page.waitForURL((u) => u.pathname === "/empresa", { timeout: 60_000 }); await foto(page, "area-empresa");
  await expect.poll(() => conviteDe(convidado), { timeout: 30_000 }).toBeTruthy(); const dele = await browser.newContext({ baseURL: new URL(page.url()).origin, viewport: { width: 390, height: 844 } }), p3 = await dele.newPage(), endereco = await conviteDe(convidado);
  await p3.goto(endereco); await titulo(p3, "Você recebeu um convite"); await foto(p3, "convite"); await p3.getByLabel("Seu nome").fill("Rui Tavares"); await p3.getByLabel("Crie uma senha").fill(SENHA); await p3.getByRole("button", { name: "Aceitar e entrar" }).click(); await expect(p3.getByText(/^Rui, você entrou em/)).toBeVisible({ timeout: 30_000 });
  await p3.goto(endereco); await titulo(p3, "Este convite já foi usado"); await dele.close();
});
test("esqueci a senha: e-mail sem conta responde igual, e a senha nova entra", async ({ page }) => {
  const pedirCodigo = async (email) => { await page.goto("/entrar?etapa=esqueci"); await page.getByLabel("E-mail da conta").fill(email); await page.getByRole("button", { name: "Enviar código" }).click(); };
  await pedirCodigo("ninguem-aqui@exemplo.com"); await titulo(page, "Digite o código"); await pedirCodigo("equipe@exemplo.com"); await digitar(page, "equipe@exemplo.com"); await titulo(page, "Crie outra senha");
  await page.getByLabel("Nova senha").fill(SENHA); await page.getByLabel("Repita a senha").fill(SENHA); await page.getByRole("button", { name: "Salvar senha" }).click(); await expect(page.getByText("Sua senha foi trocada.")).toBeVisible();
});
test("aplicativo do autônomo: a porta entra direto na área dele, mesmo com duas contas", async ({ page }) => {
  await page.goto("/autonomo/entrar?etapa=entrar"); await titulo(page, "Bom te ver"); await foto(page, "app-entrar");
  await page.getByLabel("E-mail").fill("duas@exemplo.com"); await page.getByLabel("Senha", { exact: true }).fill(SENHA); await page.getByRole("button", { name: "Entrar", exact: true }).last().click();
  await expect(page.getByText("Você entrou como duas@exemplo.com.")).toBeVisible(); await foto(page, "app-entrou"); await page.getByRole("button").filter({ hasText: /área|Abrir|Entrar/ }).last().click();
  await page.waitForURL(/\/autonomo$/, { timeout: 60_000 }); await expect(page.locator("h1").filter({ visible: true }).first()).toBeVisible({ timeout: 60_000 });
});
