/** O autônomo com a API de verdade: as 11 páginas nos três volumes e cada ação, da tela até a resposta. FRENTE=f2 node test/ligado.mjs ligado/autonomo.spec.js */
import { codigoDe, entrar, expect, SENHA, test } from "../apoio/ligado.js";
import { abrir, base, botao, foi, folha, PDF, ve } from "../apoio/gestos.js";
import { cabe, quieta } from "../apoio/tela.js";
import { QUEBRADO } from "../apoio/volumes.js";

const TELAS = ["", "/missoes", "/missoes?aba=minhas", "/missoes?aba=salvas", "/ganhos", "/ganhos?aba=extrato", "/ganhos?aba=analise", "/ganhos?aba=gastos", "/perfil", "/perfil?aba=reputacao", "/perfil?aba=cursos", "/perfil?aba=agenda",
  "/documentos", "/documentos?aba=dados", "/documentos?aba=lgpd", "/camiseta", "/comunidade", "/regras", "/pausa", "/configuracoes", "/configuracoes?topico=ajuda"];
const png = async (page) => ({ name: "foto.png", mimeType: "image/png", buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 500 } }) });
const foto = (page, nome) => process.env.FOTOS && page.screenshot({ path: `${process.env.FOTOS}/f2-${nome}.png` });
test.setTimeout(240_000);

for (const volume of ["zero", "comum", "extremo"]) test(`${volume}: as 11 páginas e as abas abrem com os dados da API, sem texto de demonstração`, async ({ page }) => {
  test.setTimeout(400_000);
  await entrar(page, `autonomo-${volume}@exemplo.com`);
  // A conta extrema nunca aceitou os termos: a folha cobre a área, e o aceite vale depois de recarregar.
  if (volume === "extremo") {
    const termos = page.getByRole("dialog", { name: "Os termos mudaram" }); await abrir(page, ""); await expect(termos).toBeVisible(); await foto(page, "termos");
    await botao(termos, "Li e aceito").click(); await expect(termos).toHaveCount(0); await expect.poll(async () => { const { aceite, termos: t } = (await base(page)).settings; return aceite === t.versao; }).toBe(true); await page.reload(); await quieta(page);
  }
  for (const tela of TELAS) {
    await abrir(page, tela); await quieta(page); await expect(page.getByRole("dialog", { name: "Os termos mudaram" }), tela).toHaveCount(0);
    const texto = await page.locator("body").innerText();
    expect.soft(texto, tela).not.toMatch(QUEBRADO); expect.soft(texto, tela).not.toMatch(/Demonstração|de exemplo|Simular|Marina Alves/); await cabe(page);
    await foto(page, `${volume}${tela.replace(/\W/g, "_")}`);
  }
});

test("missões: salva, reserva com a regra lida, aparece em Minhas e cancela", async ({ page }) => {
  await entrar(page, "dia-faz@exemplo.com");
  const livre = (await base(page)).missions.filter((m) => m.seats === 5 && !m.people.some((p) => p.id === "voce"))[0];
  await abrir(page, "/missoes"); await foi(page, "PUT", /autonomo\/salvas\//, () => ve(page.getByRole("button", { name: /^Salvar,/ })).click());
  await page.reload(); await expect(ve(page.getByRole("button", { name: /^Tirar dos salvos/ }))).toBeVisible({ timeout: 60_000 });
  await foi(page, "DELETE", /autonomo\/salvas\//, () => ve(page.getByRole("button", { name: /^Tirar dos salvos/ })).click());
  await abrir(page, `/missoes?missao=${livre.id}`);
  const ponto = ve(page.getByRole("button", { name: /^Arraste para reservar/ })); await ponto.focus();
  await foi(page, "POST", /reserva$/, () => page.keyboard.press("Enter")); await expect(page.getByText(/^Reservad?a/).first()).toBeVisible();
  await abrir(page, `/missoes?aba=minhas&missao=${livre.id}`); await botao(page, /^Cancelar reserva/).click(); await foto(page, "cancelar");
  await foi(page, "DELETE", /reserva$/, () => botao(page, "Sim, cancelar").click());
  expect((await base(page)).missions.find((m) => m.id === livre.id).people.some((p) => p.id === "voce")).toBe(false);
});
test.describe("recusa de propósito", () => { test.use({ recusas: /status of 4\d\d.*codigo/ });
test("dia da missão: check-in com o código, código errado diz por quê", async ({ page }) => {
  await entrar(page, "dia-entra@exemplo.com"); await abrir(page, ""); await botao(page, "Fazer check-in").click();
  await folha(page).locator("input").first().pressSequentially("654321"); await expect(folha(page)).toContainText(/código/i); await foto(page, "codigo-errado");
  await foi(page, "POST", /entrada$/, async () => { await expect(folha(page).locator("input").first()).toHaveValue(""); await folha(page).locator("input").first().pressSequentially("123456"); });
  await expect(page.getByText("Fazer check-out").first()).toBeVisible();
});
});
test("dia da missão: check-out com o código", async ({ page }) => {
  await entrar(page, "dia-sai@exemplo.com"); await abrir(page, ""); await botao(page, "Fazer check-out").click();
  await foi(page, "POST", /saida$/, () => folha(page).locator("input").first().pressSequentially("123456"));
});
test("esqueceu o check-out: informa os horários e a loja recebe", async ({ page }) => {
  await entrar(page, "dia-horas@exemplo.com"); await abrir(page, ""); await botao(page, "Informar horários").click(); await foto(page, "horarios");
  await folha(page).getByRole("group", { name: "Motivo" }).getByRole("button").first().click();
  await foi(page, "POST", /horarios$/, () => botao(folha(page), "Enviar horários").click());
});
test("suspensa: justifica a falta e retira", async ({ page }) => {
  await entrar(page, "dia-pausa@exemplo.com"); await abrir(page, "/pausa"); await expect(page.getByRole("heading", { name: "Suas reservas estão suspensas" })).toBeVisible();
  await botao(page, /Justificar/).click(); await folha(page).getByRole("group", { name: "Motivo" }).getByRole("button").first().click(); await folha(page).locator("textarea").fill("Fiquei sem ônibus naquele dia.");
  await foi(page, "PUT", /justificativa/, () => botao(folha(page), "Enviar", true).click()); await page.reload(); await foto(page, "justificada");
  await foi(page, "DELETE", /justificativa/, () => botao(page, /Retirar/).click());
});
test("ganhos: lança e apaga um gasto, contesta, retira e antecipa", async ({ page }) => {
  await entrar(page, "autonomo-comum@exemplo.com"); await abrir(page, "/ganhos");
  await abrir(page, "/ganhos?aba=gastos"); await botao(page, "Anotar gasto").click();
  await folha(page).getByLabel("Valor").fill("8,50"); await folha(page).getByRole("group", { name: "Tipo de gasto" }).getByRole("button").first().click(); await folha(page).getByLabel("Descrição, se quiser").fill("ônibus de ida");
  await foi(page, "POST", /gastos/, () => botao(folha(page), "Salvar", true).click()); await page.reload(); await botao(page, "Editar ônibus de ida").click(); await folha(page).getByLabel("Valor").fill("9,20"); await foi(page, "PATCH", /gastos\//, () => botao(folha(page), "Salvar", true).click());
  await page.reload(); await expect.poll(async () => (await base(page)).settings.gastos[0]?.valor, { timeout: 60_000 }).toBe(9.2); await botao(page, "Editar ônibus de ida").click();
  await foi(page, "DELETE", /gastos\//, () => botao(folha(page), "Apagar gasto").click());
  await abrir(page, "/ganhos?aba=extrato"); await botao(page, "Contestar um valor").click(); await foto(page, "contestar");
  await folha(page).locator("label").filter({ has: page.locator("input[name=missao]") }).first().click(); await folha(page).getByRole("group", { name: "Motivo" }).getByRole("button").first().click();
  await foi(page, "POST", /contestac/, () => botao(folha(page), "Enviar", true).click()); await page.reload();
  await foi(page, "DELETE", /contestac/, () => botao(page, /Retirar/).click());
  await abrir(page, "/ganhos"); await botao(page, /^(Antecipar|Receber agora)/).click(); const ponto = folha(page).getByRole("button", { name: /^Arraste para antecipar/ }); await ponto.focus();
  await foi(page, "POST", /antecipa/, () => page.keyboard.press("Enter")); await expect(page.getByRole("heading", { name: "Pedido feito" })).toBeVisible(); await foto(page, "antecipado");
});
test("ganhos: a chave Pix nova vale com a senha", async ({ page }) => {
  await entrar(page, "duas@exemplo.com", "autonomo"); await abrir(page, "/ganhos"); await botao(page, /Trocar|Cadastrar/).click();
  await folha(page).getByLabel("E-mail", { exact: false }).first().fill("duas@exemplo.com"); await folha(page).getByLabel("Sua senha", { exact: true }).fill(SENHA); await foto(page, "chave");
  await foi(page, "PUT", /pix/, () => botao(folha(page), "Salvar", true).click());
});
test("perfil: apresentação, foto, dias, e-mail com código, carteira e turma", async ({ page }) => {
  await entrar(page, "dia-faz@exemplo.com"); await abrir(page, "/perfil");
  await botao(page, "Preencher").click(); await folha(page).locator("textarea").first().fill("Trabalho com caixa há dois anos."); await foi(page, "PATCH", /autonomo\/perfil/, () => botao(folha(page), "Salvar", true).click()); await page.reload(); await expect(page.getByText("Trabalho com caixa há dois anos.").first()).toBeVisible({ timeout: 60_000 });
  await botao(page, "Adicionar foto").click(); await folha(page).locator('input[type="file"]').first().setInputFiles(await png(page)); await foi(page, "PUT", /conta\/foto/, () => botao(folha(page), "Salvar foto").click());
  await expect.poll(async () => (await base(page)).settings.foto).toBeTruthy(); await foto(page, "com-foto");
  await page.reload(); await abrir(page, "/perfil"); await botao(page, "Ajustar foto").click(); await botao(folha(page), "Aproximar").click(); await foi(page, "PATCH", /conta\/foto$/, () => botao(folha(page), "Salvar foto").click()); expect((await base(page)).settings.fotoCorte.z).toBeGreaterThan(1);
  await abrir(page, "/perfil"); await botao(page, "Remover", true).click(); await foi(page, "DELETE", /conta\/foto/, () => botao(page, "Confirmar remoção").click());
  await abrir(page, "/perfil?aba=agenda");
  const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); await ve(page.getByLabel("De", { exact: true })).fill(dia(40)); await ve(page.getByLabel("Até", { exact: true })).fill(dia(42));
  await foi(page, "PUT", /autonomo\/agenda/, () => botao(page, "Marcar", true).click()); await page.reload(); await expect(ve(page.getByRole("button", { name: /^Liberar / }))).toBeVisible({ timeout: 60_000 }); expect((await base(page)).settings.bloqueados).toHaveLength(3); await foi(page, "PUT", /autonomo\/agenda/, () => botao(page, /^Liberar /).click());
  await abrir(page, "/perfil"); await botao(page, /^E-mail/).click(); await folha(page).locator('input[type="email"]').fill("dia-novo@exemplo.com"); await folha(page).getByLabel("Sua senha", { exact: true }).fill(SENHA); await foi(page, "POST", /conta\/contato$/, () => botao(folha(page), "Continuar").click());
  await folha(page).locator("input").first().pressSequentially(await codigoDe("dia-novo@exemplo.com")); await foi(page, "POST", /contato\/confirmar/, () => botao(folha(page), "Confirmar").click());
  await abrir(page, "/perfil?aba=cursos"); await botao(page, "Presenciais", true).click(); await foi(page, "POST", /inscricao$/, () => botao(page, /^Quero participar/).click());
  await botao(page, /^Cancelar inscrição/).click(); await foi(page, "DELETE", /inscricao$/, () => botao(folha(page), "Cancelar inscrição").click());
  await abrir(page, "/perfil?aba=cursos"); await botao(page, "Enviar carteira").click(); await folha(page).locator('input[type="file"]').first().setInputFiles(PDF); await folha(page).getByRole("checkbox").first().check({ force: true }); await foto(page, "carteira");
  await foi(page, "POST", /carteira\/confirmar/, () => botao(folha(page), "Enviar para análise").click());
});
test("documentos: envia um documento que falta", async ({ page }) => {
  await entrar(page, "dia-faz@exemplo.com"); await abrir(page, "/documentos"); await foto(page, "documentos");
  const falta = (await base(page)).settings.documentos, id = Object.keys(falta).find((k) => falta[k] === "falta"); expect(id).toBeTruthy();
  const linha = ve(page.locator("main li button").filter({ hasText: /Falta|Não enviado|Envie/i })); await linha.click(); await foi(page, "POST", /documentos\/[^/]+\/confirmar/, () => folha(page).locator('input[type="file"]').setInputFiles(PDF));
  await expect.poll(async () => Object.values((await base(page)).settings.documentos)).toContain("analise"); await foto(page, "documento-enviado");
});
test("LGPD: pede e retira", async ({ page }) => {
  await entrar(page, "dia-faz@exemplo.com"); await abrir(page, "/documentos?aba=lgpd"); await botao(page, "Fazer um pedido").click(); await foto(page, "lgpd");
  await folha(page).getByRole("group", { name: "Tipo de pedido" }).getByRole("button").first().click(); await folha(page).locator("textarea").fill("Quero saber quais dados vocês têm.").catch(() => {});
  await foi(page, "POST", /lgpd\/pedidos$/, () => botao(folha(page), "Registrar pedido").click()); await foi(page, "DELETE", /lgpd\/pedidos\//, () => botao(page, /Retirar/).click());
});
test("camiseta: pede para retirar e cancela", async ({ page }) => {
  await entrar(page, "dia-faz@exemplo.com"); await abrir(page, "/camiseta"); await botao(page, "M", true).click(); await botao(page, /Retirar|retirada/i).click().catch(() => {});
  await foi(page, "POST", /camiseta$/, () => botao(page, "Pedir camiseta").click()); await foto(page, "camiseta"); await foi(page, "DELETE", /camiseta$/, () => botao(page, "Cancelar pedido").click());
});
test("ajuda: abre pedido com anexo, conversa, encerra e não responde sozinha", async ({ page }) => {
  await page.clock.install(); await entrar(page, "dia-pausa@exemplo.com"); await page.goto("/autonomo/configuracoes?topico=ajuda"); await botao(page, /^Falar com o suporte/).click(); await botao(folha(page), "Pagamento").click();
  await folha(page).getByRole("textbox").fill("O Pix não chegou, segue o extrato."); await foi(page, "PUT", /arquivos|anexos/, () => folha(page).locator('input[type="file"]').setInputFiles(PDF));
  await expect(folha(page).getByRole("progressbar")).toHaveCount(0); await foi(page, "POST", /suporte\/pedidos$/, () => botao(folha(page), "Enviar", true).click());
  await botao(page, /^Pagamento/).click(); const conversa = folha(page); await foto(page, "conversa"); await conversa.getByRole("textbox").fill("Já conferi no banco."); await foi(page, "POST", /mensagens$/, () => botao(conversa, /^Enviar/).click());
  await page.clock.fastForward(20_000); const id = (await base(page)).settings.chamados[0];
  expect(id.conversa.filter((m) => m.de !== "voce")).toEqual([]);
  await foi(page, "PATCH", /suporte\/pedidos\//, () => botao(conversa, "Já resolvi, encerrar pedido").click());
});
test("seguro: registra o acidente", async ({ page }) => {
  await entrar(page, "autonomo-comum@exemplo.com"); await abrir(page, "/perfil"); await botao(page, /seguro/i).click(); await botao(page, "Registrar um acidente").click(); await ve(page.locator("textarea")).fill("Escorreguei na entrada da loja e machuquei a mão."); await foi(page, "POST", /seguro\/pedidos/, () => botao(page, "Registrar pedido").click());
});

test.describe("recusa de propósito", () => { test.use({ recusas: /400 .*autonomo\/perfil/ });
test("endereço: a conta que só tinha a linha abre a folha, e os campos separados gravam e voltam iguais", async ({ page }) => {
  // As contas do teste nascem como as antigas: só a linha pronta.
  await entrar(page, "faz-perfil@exemplo.com"); const antes = (await base(page)).settings; expect(antes.endereco).toBe("Rua Exemplo, 10, Centro"); expect(antes.enderecoPartes?.rua || "").toBe("");
  const abre = async () => { await abrir(page, "/perfil"); await page.locator('[data-item="endereco"]').getByRole("button").first().click(); await expect(folha(page).getByRole("heading", { name: "Endereço" })).toBeVisible(); };
  const campo = (nome) => folha(page).getByLabel(nome, { exact: true }), tem = async (o) => { for (const [nome, valor] of Object.entries(o)) await expect(campo(nome), nome).toHaveValue(valor); };
  await abre(); await tem({ CEP: "01001-000", Rua: "Rua Exemplo", "Número": "10", Bairro: "Centro" }); await expect(folha(page).getByRole("alert")).toHaveCount(0); await foto(page, "endereco-antigo");
  await campo("Rua").fill("Rua das Flores"); await campo("Número").fill("25"); await campo("Complemento").fill("Casa 2"); await campo("Bairro").fill("Sé"); await expect(campo("Cidade")).toHaveValue("São Paulo"); await expect(campo("Estado")).toHaveValue("SP");
  await foi(page, "PATCH", /autonomo\/perfil$/, () => botao(folha(page), "Salvar", true).click()); await expect(folha(page)).toHaveCount(0);
  expect((await base(page)).settings).toMatchObject({ endereco: "Rua das Flores, 25, Casa 2, Sé, São Paulo, SP", enderecoPartes: { rua: "Rua das Flores", numero: "25", complemento: "Casa 2", bairro: "Sé", cidade: "São Paulo", uf: "SP" } });
  await page.reload(); await abre(); await tem({ CEP: "01001-000", Rua: "Rua das Flores", "Número": "25", Complemento: "Casa 2", Bairro: "Sé", Cidade: "São Paulo", Estado: "SP" }); await foto(page, "endereco-novo");
  // A recusa: a API não aceita, a folha fica com o que foi escrito e diz o motivo.
  await campo("Número").fill("26"); await page.route("**/autonomo/perfil", (r) => (r.request().method() === "PATCH" ? r.continue({ postData: JSON.stringify({ enderecoPartes: { rua: "" } }) }) : r.continue()));
  await botao(folha(page), "Salvar", true).click(); await expect(folha(page).getByRole("alert").first()).toBeVisible(); await expect(campo("Número")).toHaveValue("26");
});
});
