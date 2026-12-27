/** Entrar, criar conta, código e senha nova: cada resposta da API aparece com o motivo, a tela continua de pé e dá para tentar de novo. */
import { abrir, cabe, expect } from "../apoio/tela.js";
import { demora, enorme, fingirApi, recusa, test, TODAS } from "../apoio/api-de-mentira.js";
import { QUEBRADO } from "../apoio/volumes.js";

const FORA = { dentro: false }, SENHA = "senha-de-teste-1", CPF = "529.982.247-25", EU = { tipo: "autonomo", email: "ana@exemplo.com", situacao: "ativa", destino: "area", nome: "Ana" };
const RECEITA = { razao: "Mercado Modelo Ltda.", fantasia: "Mercado Modelo", atividade: "Mercado", ativa: true, situacao: "ATIVA", endereco: { cep: "01001000", rua: "Praça da Sé", numero: "1", complemento: "", bairro: "Sé", cidade: "São Paulo", uf: "SP" } };
const texto = (page) => page.locator("body").innerText();
const falhou = async (page, nome) => { await expect(page.locator("form [role=alert]").filter({ visible: true }).first(), nome).toHaveText(/\S/); expect.soft(await texto(page), nome).not.toMatch(QUEBRADO); await cabe(page); };
/** Vazia e código novo mudam por endpoint: 200 sem corpo é aceite para quem não devolve nada. */
const FALHAS = Object.entries(TODAS), SO_ERROS = FALHAS.filter(([n]) => !["vazia", "não é JSON"].includes(n));

for (const porta of ["/entrar", "/autonomo/entrar", "/empresa/entrar"]) test(`${porta}: toda recusa da entrada é dita, o e-mail fica, e tentar de novo entra`, async ({ page }) => {
  test.setTimeout(180_000);
  const api = await fingirApi(page, "autonomo", FORA); await abrir(page, `${porta}?etapa=entrar`);
  await page.getByLabel("E-mail").fill("ana@exemplo.com"); await page.getByLabel("Senha", { exact: true }).fill(SENHA);
  const entrar = page.getByRole("button", { name: "Entrar", exact: true }).last();
  for (const [nome, r] of [...FALHAS, ["senha incorreta", recusa("senha-incorreta", 401, "E-mail ou senha incorretos.")], ["suspensa", recusa("conta-suspensa", 403, "Sua conta foi inativada a seu pedido e está em análise. Fale com o suporte.")], ["sem empresa", recusa("sem-empresa", 403, "Você não tem mais acesso a esta empresa.")], ["área nova", { corpo: { ...EU, tipo: "parceiro" } }], ["texto enorme", recusa("nao-permitido", 422, "Um motivo muito comprido. ".repeat(30))]]) {
    api.quando("POST /acesso/entrar", r); await entrar.click(); await falhou(page, nome); await expect(page.getByLabel("E-mail")).toHaveValue("ana@exemplo.com"); expect(new URL(page.url()).pathname).toBe(porta);
  }
  api.quando("POST /acesso/entrar", demora(1500, { corpo: porta.includes("empresa") ? { ...EU, tipo: "empresa" } : EU })); await entrar.click(); await expect(page.getByText("Você entrou como ana@exemplo.com.")).toBeVisible();
  expect(api.pedidos("POST /acesso/entrar").at(-1).corpo).toEqual({ email: "ana@exemplo.com", senha: SENHA, ...(porta !== "/entrar" && { tipo: porta.split("/")[1] }) });
});
test("a mesma senha em duas contas pergunta qual, e a do admin pede o código sem dizer de quem é", async ({ page }) => {
  const api = await fingirApi(page, "autonomo", FORA); await abrir(page, "/entrar?etapa=entrar");
  await page.getByLabel("E-mail").fill("ana@exemplo.com"); await page.getByLabel("Senha", { exact: true }).fill(SENHA);
  api.quando("POST /acesso/entrar", ({ corpo }) => ({ corpo: corpo.tipo ? { duasEtapas: true } : { escolher: ["autonomo", "empresa"] } }));
  await page.getByRole("button", { name: "Entrar", exact: true }).last().click(); await expect(page.getByRole("heading", { name: "Qual conta?" })).toBeVisible();
  await page.getByRole("button", { name: "Minha empresa" }).click(); await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible();
  expect(await texto(page)).not.toMatch(/admin|equipe|painel/i); expect(api.pedidos("POST /acesso/entrar").at(-1).corpo.tipo).toBe("empresa");
});
test("código: cada recusa limpa os números, diz o motivo e aceita outro; reenviar também fala", async ({ page }) => {
  test.setTimeout(180_000);
  const api = await fingirApi(page, "autonomo", FORA); api.quando("POST /acesso/entrar", { corpo: { duasEtapas: true } }); await abrir(page, "/entrar?etapa=entrar");
  await page.getByLabel("E-mail").fill("ana@exemplo.com"); await page.getByLabel("Senha", { exact: true }).fill(SENHA); await page.getByRole("button", { name: "Entrar", exact: true }).last().click();
  await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible(); const caixa = page.locator("form input").first();
  for (const [nome, r] of [...FALHAS, ["incorreto", recusa("codigo-incorreto", 400, "Código incorreto. Confira os números e tente de novo.")], ["vencido", recusa("codigo-venceu", 410, "Este código não vale mais. Peça outro.")], ["ocupado", recusa("cpf-ocupado", 409, "Este CPF já tem conta.")]]) {
    api.quando("POST /acesso/codigo/conferir", r); await caixa.pressSequentially("123456"); await falhou(page, nome); await expect(caixa).toHaveValue("");
  }
  await page.clock.runFor(32_000); api.quando("POST /acesso/codigo", recusa("muitas-tentativas", 429, "Espere um pouco para pedir outro código.")); await page.getByRole("button", { name: "Reenviar código" }).click(); await expect(page.getByText("Espere um pouco para pedir outro código.")).toBeVisible();
  api.quando("POST /acesso/codigo", { corpo: { reenviarEm: 30 } }); await page.clock.runFor(5_000); await page.getByRole("button", { name: "Reenviar código" }).click(); await expect(page.getByText("Enviamos outro código. Só o mais novo vale.")).toBeVisible();
  api.quando("POST /acesso/codigo/conferir", { corpo: { ...EU, tipo: "equipe" } }); await caixa.pressSequentially("123456"); await expect(page.getByText("Você entrou como ana@exemplo.com.")).toBeVisible();
});
test("senha nova: pedir, conferir e trocar dizem cada recusa; passe vencido oferece outro código", async ({ page }) => {
  test.setTimeout(180_000);
  const api = await fingirApi(page, "autonomo", FORA); await abrir(page, "/entrar?etapa=esqueci"); await page.getByLabel("E-mail da conta").fill("ana@exemplo.com");
  for (const [nome, r] of SO_ERROS) { api.quando("POST /acesso/codigo", r); await page.getByRole("button", { name: "Enviar código" }).click(); await falhou(page, nome); }
  api.quando("POST /acesso/codigo", { corpo: { reenviarEm: 30 } }); await page.getByRole("button", { name: "Enviar código" }).click(); await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible();
  api.quando("POST /acesso/codigo/conferir", { corpo: { permissao: "p".repeat(30) } }); await page.locator("form input").first().pressSequentially("123456"); await expect(page.getByRole("heading", { name: "Crie outra senha" })).toBeVisible();
  await page.getByLabel("Nova senha").fill(SENHA); await page.getByLabel("Repita a senha").fill(SENHA);
  for (const [nome, r] of SO_ERROS) { api.quando("POST /acesso/senha", r); await page.getByRole("button", { name: "Salvar senha" }).click(); await falhou(page, nome); }
  api.quando("POST /acesso/senha", recusa("permissao-venceu", 410, "O tempo acabou. Peça um código novo.")); await page.getByRole("button", { name: "Salvar senha" }).click(); await expect(page.getByRole("button", { name: "Pedir outro código" })).toBeVisible();
  api.quando("POST /acesso/senha", { status: 204 }); await page.getByRole("button", { name: "Salvar senha" }).click(); await expect(page.getByText("Sua senha foi trocada.")).toBeVisible(); expect(api.pedidos("POST /acesso/senha").at(-1).corpo).toEqual({ permissao: "p".repeat(30), senha: SENHA });
});
test("criar conta de autônomo: a conferência do CPF e o envio dizem cada recusa", async ({ page }) => {
  test.setTimeout(240_000);
  const api = await fingirApi(page, "autonomo", FORA); api.quando("POST /acesso/cpf", { status: 204 }); await abrir(page, "/entrar?etapa=cadastro");
  const cpf = page.getByLabel("CPF"); await page.getByLabel("Seu nome").fill("Ana Souza");
  for (const r of [recusa("cpf-ocupado", 409, "Este CPF já tem conta."), recusa("conta-suspensa", 409, "A conta deste CPF está suspensa. Para resolver, fale com o suporte."), recusa("interno")]) { api.quando("POST /acesso/cpf", r); await cpf.fill(""); await cpf.fill(CPF); await expect(page.getByText(r.corpo.message).first()).toBeVisible(); await cabe(page); }
  api.quando("POST /acesso/cpf", { status: 204 }); await cpf.fill(""); await cpf.fill(CPF); await page.locator("#new-email").fill("ana@exemplo.com"); await page.locator("#new-password").fill(SENHA);
  // O envio espera a conferência do CPF: a quarta, com o número aceito.
  await expect.poll(() => api.pedidos("POST /acesso/cpf").length).toBeGreaterThanOrEqual(4); await expect(page.getByText("Conferindo...")).toBeHidden();
  for (const c of await page.getByRole("checkbox").all()) await c.check({ force: true });
  for (const [nome, r] of [...SO_ERROS, ["termos", recusa("dado-invalido", 400, "Os termos mudaram. Leia a versão nova.", { campo: "aceite" })]]) { api.quando("POST /acesso/cadastro", r); await page.getByRole("button", { name: "Criar conta" }).last().click(); await falhou(page, nome); }
  await expect(page.getByRole("button", { name: "Abrir a versão nova" })).toBeVisible();
  api.quando("POST /acesso/cadastro", recusa("email-ocupado", 409, "Este e-mail já tem conta. Entre ou recupere a senha.", { campo: "email" })); await page.getByRole("button", { name: "Criar conta" }).last().click(); await expect(page.getByRole("button", { name: "Recuperar senha" })).toBeVisible();
  await page.locator("#new-email").fill("ana2@exemplo.com"); api.quando("POST /acesso/cadastro", { status: 201, corpo: { reenviarEm: 30 } }); await page.getByRole("button", { name: "Criar conta" }).last().click(); await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible();
  const { aceite, ...enviado } = api.pedidos("POST /acesso/cadastro").at(-1).corpo; expect(enviado).toEqual({ tipo: "autonomo", nome: "Ana Souza", email: "ana2@exemplo.com", senha: SENHA, cpf: CPF }); expect(aceite).toMatch(/^\d/);
});
test("criar conta de empresa: Receita completa, com nulos, enorme e fora do ar", async ({ page }) => {
  const api = await fingirApi(page, "empresa", FORA); api.quando("POST /acesso/cnpj", { corpo: RECEITA }); await abrir(page, "/entrar?etapa=cadastro&tipo=empresa");
  const cnpj = page.getByLabel("CNPJ"), de = async (r) => { api.quando("POST /acesso/cnpj", r); await cnpj.fill(""); await cnpj.fill("11.444.777/0001-61"); };
  await de({ corpo: RECEITA }); await expect(page.getByLabel("Nome da empresa")).toHaveValue("Mercado Modelo");
  // 26/12/2026: ao trocar o CNPJ, o nome da empresa de antes ficava. O que a pessoa escreveu continua.
  await de({ corpo: { ...RECEITA, fantasia: "Outra Loja" } }); await expect(page.getByLabel("Nome da empresa")).toHaveValue("Outra Loja"); await page.getByLabel("Nome da empresa").fill("Loja da Sônia"); await de({ corpo: RECEITA }); await expect(page.getByText("Mercado Modelo Ltda.").first()).toBeVisible(); await expect(page.getByLabel("Nome da empresa")).toHaveValue("Loja da Sônia");
  for (const corpo of [{ ...RECEITA, fantasia: null, atividade: null, endereco: null }, (() => { const c = structuredClone(RECEITA); for (const k of ["razao", "atividade", "endereco.rua"]) enorme(k, 300)(c); return c; })()]) { await de({ corpo }); await expect(page.getByText(corpo.razao.slice(0, 20)).first()).toBeVisible(); expect.soft(await texto(page)).not.toMatch(QUEBRADO); await cabe(page); }
  for (const r of [recusa("fora-do-ar", 502), TODAS.vazia]) { await de(r); await expect(page.getByText("A consulta está fora do ar. Escreva o nome.")).toBeVisible(); }
  for (const r of [recusa("nao-existe", 404, "A Receita não tem este CNPJ. Confira os números."), recusa("empresa-inativa", 422, "Na Receita, esta empresa está BAIXADA."), recusa("cnpj-ocupado", 409, "Este CNPJ já tem conta.")]) { await de(r); await expect(page.getByText(r.corpo.message).first()).toBeVisible(); }
});
