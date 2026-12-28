/** 26/12/2026: Sistema, no admin. Cada tópico cabe de 320 a 2560 px, e o que se troca ali vale na área das pessoas, das empresas e no site. */
import { fotografar } from "../apoio/fotos.js";
import { marcar, naFolha, porque, salvar, TECNICO, topico } from "../apoio/sistema.js";
import { abrir, cabe, comTema, expect, guardar, largura, test } from "../apoio/tela.js";

const TOPICOS = ["taxas", "repasse", "automatico", "funcoes", "missoes", "presenca", "seguidas", "documentos", "arquivos", "cursos", "seguro", "pontuacao", "comunidade", "avisos", "textos", "listas", "contatos", "prazos", "partes", "donos", "historico"];
for (const id of TOPICOS) test(`${id}: cabe em toda largura, sem nome técnico`, async ({ page }) => {
  await comTema(page, "claro"); await topico(page, id);
  for (const tema of ["encontro", "tarde"]) { await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema); for (const w of [320, 390, 820, 1470, 2560]) { await largura(page, w); await cabe(page); } }
  expect(await page.locator("main").innerText()).not.toMatch(TECNICO); await fotografar(page, `sistema-${id}`);
});
test("a taxa muda com um toque, a barra diz de e para, e a empresa vê a nova", async ({ page }) => {
  await topico(page, "taxas"); const mais = page.getByRole("button", { name: "Aumentar: Taxa da empresa" }); await mais.click(); await mais.click();
  await expect(page.getByText(/custa R\$\s111,00 para a empresa/)).toBeVisible(); await expect(page.getByText(/Antes: 10%/)).toBeVisible();
  await page.getByRole("button", { name: "Conferir", exact: true }).click(); await expect(page.getByRole("dialog")).toContainText(/10%[^]*11%/); await fotografar(page, "sistema-folha-salvar"); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0);
  await salvar(page); await guardar(page, { local: { "ponto.sessao.empresa": "1" } }); await abrir(page, "/empresa/regras?assunto=taxa"); await expect(page.locator("main")).toContainText("11%");
  await abrir(page, "/admin/sistema?topico=historico"); await expect(page.locator("main")).toContainText(/Taxa da empresa/); await page.getByRole("button", { name: /^Voltar ao que era antes/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Corrigir um engano" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Voltar ao de antes", exact: true }).click(); await expect(page.getByRole("dialog")).toHaveCount(0);
  await abrir(page, "/empresa/regras?assunto=taxa"); await expect(page.locator("main")).toContainText("10%");
});
test("função: valor próprio, volta ao geral e função nova aparece em Publicar", async ({ page }) => {
  await topico(page, "funcoes"); await page.getByRole("button", { name: /^Operador de caixa/ }).click(); const folha = page.getByRole("dialog");
  await folha.getByRole("button", { name: "Mudar só nesta função: Duração máxima" }).click(); await folha.getByRole("button", { name: "Diminuir: Duração máxima" }).click(); await expect(folha.getByText(/Voltar ao geral: 8\shoras/)).toBeVisible(); await naFolha(page); await fotografar(page, "sistema-folha-funcao");
  await folha.getByText(/Voltar ao geral: 8\shoras/).click(); await expect(folha.getByRole("button", { name: "Mudar só nesta função: Duração máxima" })).toBeVisible(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0);
  // 25/12/2026: em uma rodada, o botão da folha sumiu depois das fotos, e a causa não foi achada. O teste segue rígido e diz o que havia na tela.
  await marcar(page); await page.getByRole("button", { name: "Criar função" }).click(); await folha.getByLabel("Nome da função").fill("Cafeteria"); await fotografar(page, "sistema-folha-nova");
  await porque(page, () => folha.getByRole("button", { name: "Criar função" }).click()); await expect(folha).toHaveCount(0);
  await salvar(page); await guardar(page, { local: { "ponto.sessao.empresa": "1" } }); await abrir(page, "/empresa/nova"); await page.getByRole("button", { name: /^Ver todas/ }).first().click(); await expect(page.getByText("Cafeteria").filter({ visible: true }).first()).toBeVisible();
});
test("aviso: a etiqueta apagada volta por um botão, e sem ela não salva", async ({ page }) => {
  await topico(page, "avisos"); await page.getByPlaceholder("Buscar pelo nome ou pelo texto").fill("falta mantida"); await page.getByRole("button", { name: /^Falta mantida/ }).first().click(); const folha = page.getByRole("dialog"); await folha.getByRole("button", { name: /^Texto:/ }).click();
  const caixa = folha.getByRole("textbox", { name: "Texto" }); await expect(caixa.locator("[data-raw]")).toHaveCount(2); await fotografar(page, "sistema-folha-aviso"); await caixa.press("ControlOrMeta+a"); await caixa.press("Backspace"); await page.keyboard.type("Conferimos tudo."); await expect(folha.getByRole("alert").first()).toContainText("Falta “Motivo”");
  await folha.getByRole("button", { name: "Motivo", exact: true }).click(); await expect(caixa.locator("[data-raw='{motivo}']")).toHaveCount(1); await expect(folha.getByRole("alert")).toHaveCount(0);
  await folha.getByRole("button", { name: "Pronto", exact: true }).first().click(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0); await salvar(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ponto.conteudos")).valores)).toMatchObject({ [await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("ponto.conteudos")).valores)[0])]: { texto: expect.stringMatching(/^Conferimos tudo\. ?\{motivo\}/) } });
});
test("e-mail aparece como a pessoa recebe, e a folha cabe", async ({ page }) => {
  await topico(page, "avisos"); await page.getByRole("button", { name: "E-mails", exact: true }).click(); await page.getByPlaceholder("Buscar pelo nome ou pelo texto").fill("fatura do mês"); await page.getByRole("button", { name: /^Fatura do mês fechada/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Mercado Modelo"); expect(await page.getByRole("dialog").innerText()).not.toMatch(TECNICO); await naFolha(page); await fotografar(page, "sistema-folha-email");
});
test("dúvida trocada aparece no site; a taxa escrita à mão é recusada com explicação", async ({ page }) => {
  await topico(page, "textos"); await page.getByRole("button", { name: /^Dúvidas das empresas/ }).click(); const folha = page.getByRole("dialog"); await folha.getByRole("button", { name: "Pôr mais uma dúvida" }).click();
  await folha.getByRole("button", { name: /^Pergunta/ }).click(); await folha.getByRole("textbox", { name: "Pergunta" }).fill("Vocês atendem no feriado?"); await folha.getByRole("button", { name: "Pronto", exact: true }).click();
  await folha.getByRole("button", { name: /^Resposta/ }).click(); const resposta = folha.getByRole("textbox", { name: "Resposta" }); await resposta.fill("Sim, com taxa de 10%."); await expect(folha.getByRole("alert")).toContainText("A taxa muda no painel"); await resposta.fill("Sim, todos os dias.");
  await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await folha.getByRole("button", { name: "Pôr na lista" }).click(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0); await salvar(page);
  await abrir(page, "/"); await page.getByRole("button", { name: "Sou empresa" }).last().click(); await expect(page.getByText("Vocês atendem no feriado?")).toBeAttached();
});
test("termos: as partes que faltam ficam marcadas, e a folha cabe no celular", async ({ page }) => {
  await topico(page, "textos"); await largura(page, 320); await page.getByRole("button", { name: /^Termos de uso/ }).click(); await expect(page.getByRole("dialog").getByText(/^Falta preencher:/).first()).toBeVisible(); expect(await page.getByRole("dialog").innerText()).not.toMatch(TECNICO); await naFolha(page); await fotografar(page, "sistema-folha-termos");
});
test("lista e documento: desligar, abrir um e a folha caber", async ({ page }) => {
  await topico(page, "listas"); await page.getByRole("button", { name: /^Por que faltou/ }).click(); const folha = page.getByRole("dialog"); await naFolha(page); await fotografar(page, "sistema-folha-lista"); await folha.getByRole("switch").first().click(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0); await salvar(page);
  await abrir(page, "/admin/sistema?topico=documentos"); await page.getByRole("button", { name: /^Quem trabalha/ }).click(); await folha.getByRole("button", { name: /^Comprovante de endereço/ }).click(); await naFolha(page); await fotografar(page, "sistema-folha-documento");
});
test("WhatsApp: número errado não salva; o certo pede senha", async ({ page }) => {
  await topico(page, "contatos"); const zap = page.getByLabel("WhatsApp", { exact: true }); await zap.fill("119"); await expect(page.getByRole("alert").filter({ hasText: "Confira o WhatsApp" }).first()).toBeVisible(); await expect(page.getByRole("button", { name: "Conferir", exact: true })).toBeDisabled();
  await zap.fill("11987654321"); await expect(zap).toHaveValue("(11) 98765-4321"); await salvar(page, "Ajuste do negócio", "certa1234"); expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ponto.config")).contatos.whatsapp)).toBe("5511987654321");
});
test("Efí: não liga antes dos passos, e o segredo não volta para a tela", async ({ page }) => {
  await topico(page, "automatico"); await expect(page.getByRole("switch", { name: "Pagamento automático" })).toHaveCount(0); await expect(page.getByText("Registrar o “sim”: Advogado")).toBeVisible(); await page.getByRole("button", { name: "Preencher" }).click(); const folha = page.getByRole("dialog");
  await folha.getByLabel("Client ID").fill("cliente-1111"); await folha.getByLabel("Client Secret").fill("segredo-muito-2222"); await folha.getByLabel("Chave Pix da conta Efí").fill("pix@exemplo.com"); await fotografar(page, "sistema-folha-efi"); await folha.getByLabel("Sua senha").fill("certa1234"); await folha.getByRole("button", { name: "Salvar", exact: true }).click(); await expect(folha).toHaveCount(0);
  await expect(page.getByText(/Client ID •••1111/)).toBeVisible(); expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain("segredo-muito");
});
test("a busca acha pela palavra comum", async ({ page }) => {
  await largura(page, 1470); await topico(page, "taxas"); for (const [palavra, nome] of [["taxa", /Taxas e pagamentos/], ["falta", /Presença, faltas/], ["zap", /Contatos e empresa/], ["salario", /Funções e valores/]]) { await page.getByRole("searchbox").first().fill(palavra); await expect(page.getByText(nome).filter({ visible: true }).first()).toBeVisible(); }
});
test("motivos da equipe: o que muda aqui aparece ao decidir sobre a conta", async ({ page }) => {
  await topico(page, "listas"); await page.getByRole("button", { name: /^Bloquear uma empresa/ }).click(); const folha = page.getByRole("dialog"); await naFolha(page); await fotografar(page, "sistema-folha-motivos");
  await folha.getByRole("button", { name: "Pôr mais um" }).click(); const nome = folha.getByLabel("Nome", { exact: true }); await nome.fill("Curto"); await expect(folha.getByText(/pelo menos 10 letras/)).toBeVisible(); await expect(folha.getByRole("button", { name: "Pôr na lista" })).toBeDisabled();
  await nome.fill("A loja mudou de dono"); await folha.getByRole("button", { name: "Pôr na lista" }).click(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0); await salvar(page);
  await abrir(page, "/admin/empresas"); await page.locator("main li button").first().click(); await folha.getByRole("button", { name: "Bloquear empresa" }).click(); await expect(folha.getByRole("button", { name: "A loja mudou de dono" })).toBeVisible();
});
