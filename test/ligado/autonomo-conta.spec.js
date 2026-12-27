/** Perfil, Documentos e Configurações do autônomo com a API de verdade: cada chave e botão, recarregando depois. FRENTE=f2 node test/ligado.mjs ligado/autonomo-conta.spec.js */
import { readFileSync } from "node:fs";
import { codigoDe, entrar, expect, pedir, SENHA, test } from "../apoio/ligado.js";
import { abrir, base, botao, foi, folha, negou, outra, PDF, ve } from "../apoio/gestos.js";

const LONGE = { timeout: 60_000 }, equipe = (browser) => outra(browser, "equipe@exemplo.com", "admin"), quem = async (eq, nome) => (await eq.pede("GET", `/equipe/contas?area=autonomo&busca=${encodeURIComponent(nome)}`)).itens[0].id;
const opcao = (page, nome) => folha(page).getByRole("group", { name: nome }).getByRole("button").first();
test.describe.configure({ mode: "default" }); test.setTimeout(300_000);

test("perfil: apelido, experiência, transporte, contato de emergência e celular com código", async ({ page }) => {
  await entrar(page, "faz-perfil@exemplo.com"); await abrir(page, "/perfil"); await botao(page, "Preencher").click(); await opcao(page, "Experiência").click(); const did = folha(page).getByRole("group", { name: "Experiência" }).getByRole("button"); await did.nth(1).click(); await folha(page).getByRole("group", { name: "Transporte" }).getByRole("button").first().click();
  await foi(page, "PATCH", /autonomo\/perfil$/, () => botao(folha(page), "Salvar", true).click()); let s = (await base(page)).settings; expect(s.experiencias.length).toBeGreaterThan(0); expect(s.transporte).toBeTruthy();
  for (const [linha, valor, campo, quer] of [[/^Como quer ser chamado/, "Yayá", "apelido", "Yayá"], [/^Nome.*Quem avisar/s, "Rosa Matos", "contatoNome", "Rosa Matos"], [/^Celular dessa pessoa/, "11987654321", "contatoTelefone", /98765-?4321/]]) {
    await botao(page, linha).click(); await folha(page).locator("input").first().fill(valor); await foi(page, "PATCH", /autonomo\/perfil$/, () => botao(folha(page), "Salvar", true).click()); s = (await base(page)).settings; quer instanceof RegExp ? expect(s[campo]).toMatch(quer) : expect(s[campo]).toBe(quer); await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await botao(page, /^Celular(?! dessa)/).click(); await folha(page).locator('input[type="tel"]').first().fill("11976543210"); await folha(page).getByLabel("Sua senha", { exact: true }).fill(SENHA); await foi(page, "POST", /conta\/contato$/, () => botao(folha(page), "Continuar").click());
  await folha(page).locator("input").first().pressSequentially(await codigoDe("faz-perfil@exemplo.com")); await foi(page, "POST", /contato\/confirmar/, () => botao(folha(page), "Confirmar").click());
  await page.reload(); await expect(ve(page.getByText("Rosa Matos"))).toBeVisible(LONGE); await expect(ve(page.getByText(/97654-3210/))).toBeVisible(); await abrir(page, ""); await expect(ve(page.getByRole("heading", { name: "Oi, Yayá." }))).toBeVisible();
});
test("perfil: conclui um curso, contesta a nota e retira", async ({ page }) => {
  await entrar(page, "faz-perfil@exemplo.com"); await abrir(page, "/perfil?aba=cursos"); const botaoCurso = page.getByRole("button", { name: /^(Fazer curso|Fazer curso,)/ }).filter({ visible: true }).first(); await botaoCurso.click();
  for (const c of await folha(page).getByRole("checkbox").all()) await c.press("Space"); await foi(page, "POST", /cursos\/.*\/concluir$/, () => botao(folha(page), "Concluir curso").click()); await page.reload(); await expect(ve(page.getByRole("button", { name: /^Rever curso/ }))).toBeVisible(LONGE); expect((await base(page)).worker.trainings.length).toBe(1);
  await page.context().clearCookies(); await entrar(page, "faz-ganhos@exemplo.com"); await abrir(page, "/perfil?aba=reputacao"); await botao(page, /^Contestar a avaliação/).click(); await opcao(page, "Motivo").click(); await folha(page).locator("textarea").fill("Eu cheguei no horário."); await foi(page, "POST", /avaliacoes\/.*\/contestacao$/, () => botao(folha(page), "Enviar", true).click());
  await page.reload(); await expect(botao(page, "Em análise. Retirar")).toBeVisible(LONGE); await foi(page, "DELETE", /avaliacoes\/.*\/contestacao$/, () => botao(page, "Em análise. Retirar").click()); expect((await base(page)).settings.notasContestadas).toEqual([]);
});
test("documento extra: a equipe pede, recusa e aceita, e a tela acompanha", async ({ page, browser }) => {
  await entrar(page, "faz-documento@exemplo.com"); const eq = await equipe(browser), eu = await quem(eq, "Vera Campos"), manda = async () => { await page.locator('#pedido input[type="file"]').first().setInputFiles(PDF); await foi(page, "POST", /documentos\/[^/]+\/confirmar$/, () => botao(page.locator("#pedido"), /^Enviar para análise/).click()); };
  await eq.pede("POST", `/equipe/contas/${eu}/documentos`, { documento: "Comprovante de endereço", motivo: "O endereço do cadastro mudou." }); await abrir(page, "/documentos"); await expect(ve(page.getByRole("heading", { name: "Precisamos de um documento" }))).toBeVisible(LONGE); await expect(ve(page.getByText("O endereço do cadastro mudou."))).toBeVisible(); await manda();
  await page.reload(); await expect(ve(page.getByRole("heading", { name: "Documento em análise" }))).toBeVisible(LONGE); const fila = async () => (await eq.pede("GET", "/equipe/documentos?busca=Vera")).itens[0];
  await eq.pede("POST", `/equipe/documentos/${(await fila()).id}/decisao`, { decisao: "recusar", motivo: "A imagem está cortada, envie outra." }); await expect(ve(page.getByRole("heading", { name: "Precisamos de outro envio" }))).toBeVisible({ timeout: 30_000 }); await expect(ve(page.getByText("A imagem está cortada, envie outra."))).toBeVisible(); await manda();
  await eq.pede("POST", `/equipe/documentos/${(await fila()).id}/decisao`, { decisao: "aprovar" }); await expect(page.locator("#pedido")).toHaveCount(0, { timeout: 30_000 }); expect((await base(page)).settings.docPedido).toBeNull(); await eq.fecha();
});
test("termos novos: lê, aceita, e o aceite fica em Documentos", async ({ page }) => {
  await entrar(page, "faz-termos@exemplo.com"); await abrir(page, ""); const t = page.getByRole("dialog", { name: "Os termos mudaram" }); await expect(t).toBeVisible(); await botao(t, "Não aceito agora").click(); await botao(page.getByRole("dialog"), "Voltar aos termos").click(); await foi(page, "POST", /termos\/aceite$/, () => botao(t, "Li e aceito").click());
  await page.reload(); await expect(ve(page.locator("h1"))).toBeVisible(LONGE); await expect(t).toHaveCount(0); const { aceite, aceites } = (await base(page)).settings; expect(aceites[0].versao).toBe(aceite);
});
/** Fora daqui: duas etapas, com teste próprio, e "Avisos neste aparelho", que pede a permissão do aparelho e não é preferência da conta. */
test("configurações: cada chave e cada escolha grava na API e volta depois de recarregar", async ({ page }) => {
  await entrar(page, "faz-ajustes@exemplo.com"); const vistas = [];
  for (const topico of ["seguranca", "avisos", "aplicativo", "privacidade", "armazenamento"]) {
    await abrir(page, `/configuracoes?topico=${topico}`); const painel = page.locator("section[aria-label]").filter({ visible: true }).last(), chaves = painel.getByRole("switch"), espera = [];
    for (let i = 0; i < await chaves.count(); i++) { const c = chaves.nth(i), nome = (await c.innerText() || await c.getAttribute("aria-label") || "").split("\n")[0]; if (/duas etapas|Avisos neste aparelho/i.test(nome)) continue; const antes = await c.getAttribute("aria-checked"); console.log(`${topico}: ${nome}`); await foi(page, "PATCH", /conta\/preferencias$/, () => c.click()); espera.push([nome, antes === "true" ? "false" : "true"]); vistas.push(nome); }
    for (const s of await painel.locator("select").all()) { const ops = await s.locator("option").evaluateAll((l) => l.map((o) => o.value)), novo = ops.at(-1) === await s.inputValue() ? ops[0] : ops.at(-1); await foi(page, "PATCH", /conta\/preferencias$/, () => s.selectOption(novo)); espera.push([s, novo]); vistas.push(topico); }
    await page.reload(); await expect(painel).toBeVisible(LONGE);
    for (const [q, v] of espera) typeof q === "string" ? await expect(ve(painel.getByRole("switch").filter({ hasText: q })), `${topico}: ${q}`).toHaveAttribute("aria-checked", v, LONGE) : await expect(q).toHaveValue(v, LONGE);
  }
  console.log(`Chaves e escolhas conferidas: ${vistas.length}. ${vistas.join(", ")}`); expect(vistas.length).toBeGreaterThan(12);
  await abrir(page, "/configuracoes?topico=armazenamento"); await foi(page, "POST", /preferencias\/restaurar$/, () => botao(page, /^Restaurar/).click()); const s = (await base(page)).settings; for (const k of ["silencio", "economia", "ocultar"]) expect(s[k] ?? false, k).toBe(false); await page.reload(); await expect(ve(page.getByRole("switch", { name: /Economizar internet/ }))).toHaveAttribute("aria-checked", "false", LONGE);
  // Nota do aplicativo e cópia dos dados.
  await abrir(page, "/configuracoes?topico=sobre"); const f = ve(page.locator("form").filter({ hasText: "O que você acha do aplicativo?" })); await f.getByRole("button", { name: /^5 / }).click(); await f.locator("textarea").fill("Simples de usar."); await foi(page, "PUT", /app\/nota$/, () => f.getByRole("button", { name: "Salvar avaliação" }).click()); await page.reload(); await expect(ve(page.locator("form").filter({ hasText: "O que você acha do aplicativo?" })).locator("textarea")).toHaveValue("Simples de usar.", LONGE);
  await abrir(page, "/configuracoes?topico=privacidade"); const d = page.waitForEvent("download"); await botao(page, /^Baixar/).click(); expect(readFileSync(await (await d).path()).length).toBeGreaterThan(200);
});
test("Documentos, o que você autoriza: as duas chaves gravam e voltam", async ({ page }) => {
  await entrar(page, "faz-documento@exemplo.com"); await abrir(page, "/documentos?aba=lgpd");
  for (const nome of ["Receber novidades", "Ajudar a melhorar o aplicativo"]) { const c = ve(page.getByRole("switch", { name: nome })), antes = await c.getAttribute("aria-checked"); await foi(page, "PATCH", /conta\/preferencias$/, () => c.click()); await page.reload(); await expect(c).toHaveAttribute("aria-checked", antes === "true" ? "false" : "true", { timeout: 60_000 }); }
});
test("aparência: tema, menu, texto e contraste seguem a conta em outro aparelho", async ({ page, browser }) => {
  await entrar(page, "faz-ajustes@exemplo.com"); await abrir(page, "/configuracoes?topico=personalizacao"); const escolhe = (campo, valor) => foi(page, "PATCH", /conta\/preferencias$/, () => page.locator("label").filter({ has: page.locator(`input[name="${campo}"][value="${valor}"]`) }).click());
  await escolhe("tema", "tarde"); await escolhe("texto", "maior"); await abrir(page, "/configuracoes?topico=acessibilidade"); await foi(page, "PATCH", /conta\/preferencias$/, () => ve(page.getByRole("switch", { name: /Alto contraste/ })).click());
  expect((await base(page)).settings).toMatchObject({ tema: "tarde", texto: "maior", contraste: "alto" }); const o = await outra(browser, "faz-ajustes@exemplo.com", "autonomo"); await abrir(o.page, ""); const html = o.page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "tarde"); await expect(html).toHaveAttribute("data-texto", "maior"); await expect(html).toHaveAttribute("data-contraste", "alto"); await o.fecha();
  await abrir(page, "/configuracoes?topico=armazenamento"); await foi(page, "POST", /preferencias\/restaurar$/, () => botao(page, /^Restaurar/).click()); await expect(page.locator("html")).toHaveAttribute("data-theme", "encontro"); await expect.poll(async () => (await base(page)).settings.tema ?? "encontro").toBe("encontro"); await page.reload(); await expect(page.locator("html")).toHaveAttribute("data-theme", "encontro");
});
test("entrar com o rosto: liga em Segurança, sai, entra sem senha e remove", async ({ page }) => {
  // O leitor é imitado pelo navegador de teste: a chave, a assinatura e a conferência da API são de verdade.
  const cdp = await page.context().newCDPSession(page); await cdp.send("WebAuthn.enable"); await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await entrar(page, "faz-lista@exemplo.com"); await abrir(page, "/configuracoes?topico=seguranca"); const parte = page.locator('[data-item="biometria"]').filter({ visible: true }).first();
  await foi(page, "POST", /conta\/biometria$/, () => parte.getByRole("button", { name: "Ligar", exact: true }).click()); await page.reload(); await expect(parte.getByRole("listitem")).toHaveCount(1, { timeout: 60_000 });
  await page.context().clearCookies(); await page.evaluate(() => localStorage.removeItem("ponto.sessao.autonomo")); const entrou = page.waitForResponse((r) => /acesso\/biometria$/.test(new URL(r.url()).pathname), { timeout: 60_000 });
  await page.goto("/entrar?etapa=entrar"); const rosto = page.getByRole("button", { name: /rosto|digital|Touch ID|Face ID/ }).filter({ visible: true }).first(); if (await rosto.isVisible({ timeout: 5000 }).catch(() => false)) await rosto.click();
  expect((await entrou).status()).toBe(200); await expect(page.getByText("Você entrou como faz-lista@exemplo.com.")).toBeVisible({ timeout: 30_000 }); await abrir(page, "/configuracoes?topico=seguranca"); await foi(page, "DELETE", /conta\/biometria\//, () => parte.getByRole("button", { name: /^Remover/ }).click());
  await page.reload(); await expect(parte.getByRole("button", { name: "Ligar", exact: true })).toBeVisible({ timeout: 60_000 }); await expect(parte.getByRole("listitem")).toHaveCount(0);
});
test.describe("recusas de propósito", () => { test.use({ recusas: /40[13]|409|422/ });
test("duas etapas e aparelhos conectados: senha errada, liga, encerra um, encerra todos e desliga", async ({ page, browser }) => {
  const email = "faz-aparelhos@exemplo.com", fora = async (o) => (await pedir(o.page, "GET", "/autonomo/base", undefined, "autonomo")).status; await entrar(page, email); const [a, b, c] = [await outra(browser, email, "autonomo"), await outra(browser, email, "autonomo"), await outra(browser, email, "autonomo")];
  await abrir(page, "/configuracoes?topico=seguranca"); const chave = ve(page.getByRole("switch", { name: /duas etapas/ })); await chave.click(); await folha(page).getByLabel("Sua senha", { exact: true }).fill("errada-de-proposito"); await negou(page, "POST", /conta\/duas-etapas$/, () => botao(folha(page), "Ligar", true).click());
  await folha(page).getByLabel("Sua senha", { exact: true }).fill(SENHA); await foi(page, "POST", /conta\/duas-etapas$/, () => botao(folha(page), "Ligar", true).click()); await page.reload(); await expect(chave).toHaveAttribute("aria-checked", "true", LONGE);
  const sai = page.getByRole("button", { name: /^Desconectar/ }).filter({ visible: true }); await expect(sai.first()).toBeVisible(LONGE); const n = await sai.count(); expect(n).toBeGreaterThanOrEqual(2); await foi(page, "DELETE", /conta\/sessoes\//, () => sai.first().click()); await expect(sai).toHaveCount(n - 1);
  await foi(page, "DELETE", /conta\/sessoes$/, () => botao(page, "Sair de todos os outros").click()); await expect(sai).toHaveCount(0); for (const o of [a, b, c]) expect(await fora(o)).toBe(401); expect((await pedir(page, "GET", "/autonomo/base", undefined, "autonomo")).status).toBe(200);
  await chave.click(); await folha(page).getByLabel("Sua senha", { exact: true }).fill(SENHA); await foi(page, "DELETE", /conta\/duas-etapas$/, () => botao(folha(page), "Desligar", true).click()); for (const o of [a, b, c]) await o.fecha();
});
test("excluir a conta: com pendência diz qual, senha errada explica, e sem pendência acaba", async ({ page }) => {
  await entrar(page, "faz-ganhos@exemplo.com"); await abrir(page, "/configuracoes?topico=privacidade"); await botao(page, /^Excluir/).click(); await expect(folha(page).getByText("Você tem valor a receber.", { exact: false })).toBeVisible(); await expect(folha(page).getByRole("button", { name: "Excluir de vez" })).toHaveCount(0);
  await page.context().clearCookies(); await entrar(page, "faz-sai@exemplo.com"); await abrir(page, "/configuracoes?topico=privacidade"); await botao(page, /^Excluir/).click(); const f = folha(page); await f.getByLabel(/^Para confirmar, escreva/).fill("EXCLUIR"); await f.getByLabel("Sua senha", { exact: true }).fill("errada-de-proposito"); await negou(page, "POST", /conta\/excluir$/, () => botao(f, "Excluir de vez").click());
  await f.getByLabel("Sua senha", { exact: true }).fill(SENHA); await foi(page, "POST", /conta\/excluir$/, () => botao(f, "Excluir de vez").click()); await page.waitForURL("**/entrar**", LONGE); expect((await pedir(page, "POST", "/acesso/entrar", { email: "faz-sai@exemplo.com", senha: SENHA })).status).toBe(401);
});
});
/** 403 do canal: conta desativada não recebe o que muda ao vivo. */
test.describe("conta desativada", () => { test.use({ recusas: /403.*eventos/ });
test("conta desativada: vê o motivo, pede a revisão, a equipe aceita e a conta volta", async ({ page, browser }) => {
  await entrar(page, "suspensa@exemplo.com"); await abrir(page, ""); await expect(ve(page.getByRole("heading", { name: "Sua conta está desativada" }))).toBeVisible(LONGE); await botao(page, "Pedir revisão").click(); await folha(page).locator("textarea").fill("Resolvi o problema do cadastro."); await foi(page, "POST", /conta\/revisao$/, () => botao(folha(page), "Enviar", true).click());
  await page.reload(); await expect(botao(page, "Abrir conversa")).toBeVisible(LONGE); const eq = await equipe(browser), r = (await eq.pede("GET", "/equipe/pedidos?busca=Couto")).itens[0]; await eq.pede("POST", `/equipe/revisoes/${r.id}/decisao`, { aceita: true, resposta: "Conferimos, a conta voltou." });
  await expect(ve(page.getByRole("heading", { name: /^Oi, Sílvio/ }))).toBeVisible({ timeout: 90_000 }); await eq.fecha(); // sem canal ao vivo, a tela pergunta de minuto em minuto
});
});
test("sino: os avisos chegam, marcar guarda como vistos, e continua lido em outro aparelho", async ({ page, browser }) => {
  await entrar(page, "autonomo-comum@exemplo.com"); await abrir(page, ""); const sino = ve(page.getByRole("button", { name: /^Avisos/ })); await expect(sino).toHaveAccessibleName(/novo/); await sino.click(); await expect(folha(page).getByRole("listitem").first()).toBeVisible(); await foi(page, "POST", /avisos\/lidos$/, () => folha(page).getByRole("button", { name: /^Marcar (todos|como visto)$/ }).first().click());
  await page.reload(); await expect(sino).toHaveAccessibleName("Avisos", LONGE); const o = await outra(browser, "autonomo-comum@exemplo.com", "autonomo"); await abrir(o.page, ""); await expect(ve(o.page.getByRole("button", { name: /^Avisos/ }))).toHaveAccessibleName("Avisos", LONGE); await o.fecha();
});
