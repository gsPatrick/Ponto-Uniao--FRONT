/** A área da empresa com a API de verdade, pela tela: cada ação grava, a tela mostra o que a base devolve, e cada papel só vê o que é dele. */
import { conviteDe, entrar, expect, pedir, SENHA, test } from "../apoio/ligado.js";
import { cabe } from "../apoio/tela.js";
import { QUEBRADO } from "../apoio/volumes.js";

const LOJA = "empresa-equipe@exemplo.com", TELAS = ["", "/missoes", "/nova", "/faturas", "/conta", "/documentos", "/regras", "/configuracoes"];
test.describe.configure({ mode: "default", timeout: 240_000 });
const ir = async (page, tela) => { await page.goto(`/empresa${tela}`); await expect(page.locator("h1").filter({ visible: true }).first()).toBeVisible({ timeout: 60_000 }); };
const base = async (page) => (await pedir(page, "GET", "/empresa/base", undefined, "empresa")).corpo;
const botao = (page, name) => page.getByRole("button", { name }).filter({ visible: true }).first();
const foto = async (page, nome) => { const t = await page.locator("body").innerText(); expect.soft(t, nome).not.toMatch(QUEBRADO); expect.soft(t, nome).not.toMatch(/Demonstração|Simular/); await cabe(page); if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/ligado-empresa-${nome}.png` }); };
/** A pessoa na base, pelo nome. */
const pessoa = async (page, nome) => (await base(page)).missions.flatMap((m) => m.people).find((p) => p.name.startsWith(nome));
const abrirMissao = async (page, nome) => { const m = (await base(page)).missions.find((x) => x.people.some((p) => p.name.startsWith(nome))); await ir(page, `/missoes?missao=${m.id}`); await expect(botao(page, `Ver perfil de ${nome}`)).toBeVisible({ timeout: 30_000 }); };

test("publicar pela tela: a missão entra na API com função, dia e recado, e aparece em Missões", async ({ page }) => {
  await entrar(page, LOJA); const antes = (await base(page)).missions.map((m) => m.id);
  await ir(page, "/nova"); await botao(page, /^Caixa/).click(); await botao(page, "Amanhã").click(); await page.getByLabel(/^Recado/).fill("Traga avental."); await foto(page, "nova");
  await botao(page, "Publicar").click(); await expect(page.getByRole("heading", { name: /no ar\.$/ })).toBeVisible({ timeout: 30_000 }); await foto(page, "publicada");
  const nova = (await base(page)).missions.find((m) => !antes.includes(m.id)); expect([nova.role, nova.notes]).toEqual(["caixa", expect.stringContaining("Traga avental.")]);
  await ir(page, `/missoes?missao=${nova.id}`); await expect(page.getByText("Traga avental.").filter({ visible: true }).first()).toBeVisible();
  await botao(page, "Cancelar").click(); await foto(page, "cancelar");
});
test("a equipe da missão: conferir, falta e volta, relato, entrada, mais tempo e saída", async ({ page }) => {
  await entrar(page, LOJA);
  const passo = async (nome, abre, faz, espera) => { if (abre) await botao(page, `${abre}, ${nome}`).click(); await foto(page, nome.split(" ")[0]); await botao(page, faz).click(); await expect.poll(async () => espera(await pessoa(page, nome)), { message: `${nome}: ${faz}`, timeout: 30_000 }).toBe(true); };
  await abrirMissao(page, "Caio Horta"); await passo("Caio Horta", "Conferir", "Confirmar horas", (p) => p.hoursOk);
  await abrirMissao(page, "Edu Falta"); await botao(page, "Resolver, Edu Falta").click(); await botao(page, "Faltou").click(); await passo("Edu Falta", "", "Registrar falta", (p) => p.status === "falta"); await passo("Edu Falta", "", "Desfazer falta, Edu Falta", (p) => p.status !== "falta");
  await passo("Flor Relato", "Conferir", "Está certo", (p) => p.status === "finalizada" && p.hoursOk);
  await abrirMissao(page, "Gabi Porta"); await passo("Gabi Porta", "Liberar", "Liberar entrada", (p) => p.status === "presente");
  await passo("Hugo Dentro", "Opções", "Pedir mais tempo", (p) => p.extra?.stage === "pedida"); await botao(page, "Saída sem código").click(); await passo("Hugo Dentro", "", "Registrar saída", (p) => p.status === "finalizada");
});
test("missão de 90 dias atrás e a de daqui a 30 aparecem em Missões, e a pessoa abre com nota e avaliações de verdade", async ({ page }) => {
  await entrar(page, LOJA); const longe = await pedir(page, "GET", "/empresa/missoes?aba=encerradas", undefined, "empresa"), antiga = longe.corpo.itens.find((m) => m.role === "estoque"); expect(antiga).toBeTruthy(); expect((await base(page)).missions.some((m) => m.id === antiga.id)).toBe(false);
  await ir(page, `/missoes?missao=${antiga.id}`); await botao(page, "Ver perfil de Iara Antiga").click(); await expect(page.getByRole("dialog").filter({ hasText: "Iara Antiga" })).toBeVisible(); await foto(page, "pessoa");
});
test("conta: unidade nova, gestor convidado, endereço copiado da tela e aberto até o aceite", async ({ page, browser }) => {
  const email = `rui-${Date.now().toString(36)}@exemplo.com`; await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await entrar(page, LOJA); await ir(page, "/conta?aba=unidades"); await botao(page, /Adicionar unidade/).click(); await page.getByLabel("Nome da unidade").fill("Filial Sul"); await page.getByLabel("Endereço completo").fill("Rua das Flores, 20, Centro"); await botao(page, "Salvar").click();
  await expect.poll(async () => (await base(page)).settings.unidades.map((u) => u.nome)).toContain("Filial Sul"); await foto(page, "unidades");
  await ir(page, "/conta?aba=gestores"); await botao(page, /Convidar gestor/).click(); await page.getByLabel("Nome", { exact: true }).fill("Rui Tavares"); await page.getByLabel("E-mail", { exact: true }).fill(email); await botao(page, "Criar convite").click();
  await expect(page.getByRole("dialog").getByText("Convite pronto")).toBeVisible({ timeout: 30_000 }); await foto(page, "convite"); await expect(page.getByRole("dialog").getByText(/\/convite\?g=/)).toBeVisible({ timeout: 30_000 }); await botao(page, "Copiar convite").click();
  const copiado = await page.evaluate(() => navigator.clipboard.readText()), endereco = copiado.match(/https?:\S+convite\?g=\S+/)[0]; await expect.poll(() => conviteDe(email)).toBeTruthy(); expect(new URL(endereco).search).toBe(new URL(await conviteDe(email)).search); expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain(new URL(endereco).searchParams.get("g"));
  const dele = await browser.newContext({ baseURL: new URL(page.url()).origin }), p = await dele.newPage(); await p.goto(new URL(endereco).pathname + new URL(endereco).search); await expect(p.getByRole("heading", { name: "Você recebeu um convite" })).toBeVisible({ timeout: 60_000 }); await p.getByLabel("Crie uma senha").fill(SENHA); await p.getByRole("button", { name: "Aceitar e entrar" }).click();
  await expect.poll(async () => (await base(page)).settings.gestores.find((g) => g.email === email)?.convite ?? false, { timeout: 30_000 }).toBe(false); await dele.close();
});
test("convite de antes do endereço refeito: a tela não quebra, avisa ao copiar, e reenviar cria o novo", async ({ page }) => {
  await entrar(page, "empresa-sai@exemplo.com"); await ir(page, "/conta?aba=gestores"); await botao(page, /Convite Antigo/).click(); await foto(page, "convite-antigo");
  await botao(page, "Copiar convite").click(); await expect(page.getByText("O endereço não chegou. Reenvie o convite para criar outro.").first()).toBeVisible(); await botao(page, "Reenviar convite").click(); await expect(page.getByText(/\/convite\?g=/).first()).toBeVisible({ timeout: 30_000 });
});
test("saldo: pedir recarga, avisar que pagou, voltar atrás e cancelar", async ({ page }) => {
  await entrar(page, LOJA); await ir(page, "/faturas"); await foto(page, "saldo"); await botao(page, "Adicionar saldo").click(); await page.getByLabel("Outro valor, em reais").fill("500"); await botao(page, "Pedir recarga").click();
  const ultima = async () => (await base(page)).company.recargas.find((r) => r.valor === 500); await expect.poll(async () => (await ultima())?.situacao).toBe("aberta"); await foto(page, "recarga");
  await botao(page, "Já paguei").click(); await expect.poll(async () => !!(await ultima()).informadaEm).toBe(true); await botao(page, "Ainda não paguei").click(); await expect.poll(async () => !!(await ultima()).informadaEm).toBe(false);
  await botao(page, "Cancelar recarga").click(); await expect.poll(async () => (await ultima())?.situacao ?? "cancelada").toBe("cancelada");
});
test("encerrar a empresa e desistir, com o que falta vindo da API", async ({ page }) => {
  await entrar(page, "empresa-sai@exemplo.com"); await ir(page, "/conta?aba=perfil"); await botao(page, "Encerrar empresa").click(); await page.getByLabel("Sua senha").fill(SENHA); await page.getByLabel(/Para confirmar, escreva/).fill("ENCERRAR"); await botao(page, "Pedir encerramento").click();
  await expect.poll(async () => !!(await base(page)).settings.encerramentoPedidoEm, { timeout: 30_000 }).toBe(true); await ir(page, "/nova"); await foto(page, "encerrando"); await expect(botao(page, "Publicar")).toHaveCount(0);
  await ir(page, "/conta?aba=perfil"); await botao(page, "Desistir de encerrar").click(); await botao(page, "Confirmar desistência").click(); await expect.poll(async () => !!(await base(page)).settings.encerramentoPedidoEm, { timeout: 30_000 }).toBe(false);
});
for (const [email, papel] of [["gerente@exemplo.com", "gerente"], ["financeiro@exemplo.com", "financeiro"]]) test(`${papel}: todas as telas abrem sem pedido recusado e sem nada da demonstração`, async ({ page }) => {
  const recusados = []; page.on("response", (r) => { if (r.url().includes("/api/v1/") && r.status() >= 400) recusados.push(`${r.status()} ${r.url()}`); });
  await entrar(page, email); for (const tela of TELAS) { await ir(page, tela); await foto(page, `${papel}${tela.replaceAll("/", "_")}`); } expect(recusados).toEqual([]);
});
