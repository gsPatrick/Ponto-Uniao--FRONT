/** 26/12/2026: cursos, dicas, seguro e donos em Sistema; a Efí do primeiro passo até ligar e desligar; e o que muda aqui aparecendo para as pessoas e as empresas. */
import { fotografar } from "../apoio/fotos.js";
import { naFolha, salvar, TECNICO, topico } from "../apoio/sistema.js";
import { abrir, arrastarPonto, expect, guardar, test } from "../apoio/tela.js";

const SENHA = "certa1234", visivel = (l) => l.filter({ visible: true }).first();
const escrever = async (onde, nome, texto) => { await onde.getByRole("button", { name: new RegExp(`^${nome}: `) }).click(); await onde.getByRole("textbox", { name: nome, exact: true }).fill(texto); await onde.getByRole("button", { name: "Pronto", exact: true }).first().click(); };
const naEmpresa = (page) => guardar(page, { local: { "ponto.sessao.empresa": "1" } });

test("curso: mudar o texto e criar um; quem trabalha vê", async ({ page }) => {
  await topico(page, "cursos"); await page.getByRole("button", { name: /^Operador de caixa/ }).click(); const folha = page.getByRole("dialog");
  await escrever(folha, "Cuidado 1", "Conte o troco com a loja antes de abrir."); await naFolha(page); await fotografar(page, "sistema-folha-curso"); await expect(folha.getByText(/não sai da lista/)).toBeVisible();
  await folha.getByRole("button", { name: "Pronto", exact: true }).last().click(); await expect(folha).toHaveCount(0);
  await page.getByRole("button", { name: "Criar curso" }).click(); await expect(folha.getByRole("button", { name: "Criar curso" })).toBeDisabled(); await folha.getByLabel("Nome do curso").fill("Atender bem"); await escrever(folha, "Cuidado 1", "Olhe para a pessoa ao falar."); await folha.getByRole("button", { name: "Criar curso" }).click(); await expect(folha).toHaveCount(0); await salvar(page);
  await abrir(page, "/autonomo/perfil?aba=cursos"); await visivel(page.getByRole("button", { name: /^Atender bem/ })).click(); await expect(folha).toContainText("Olhe para a pessoa ao falar."); await page.keyboard.press("Escape"); await expect(folha).toHaveCount(0);
  await visivel(page.getByRole("button", { name: /curso, Operador de caixa/ })).click(); await expect(folha).toContainText("Conte o troco com a loja antes de abrir.");
});
test("função que pede curso só salva depois de o curso existir", async ({ page }) => {
  await topico(page, "funcoes"); const folha = page.getByRole("dialog"); await page.getByRole("button", { name: "Criar função" }).click(); await folha.getByLabel("Nome da função").fill("Cafeteria"); await folha.getByRole("button", { name: "Criar função" }).click(); await expect(folha).toHaveCount(0);
  await page.getByRole("button", { name: /^Cafeteria/ }).click(); await folha.getByRole("switch", { name: "Pede curso" }).click(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0);
  await expect(page.getByText(/Crie antes o curso de Cafeteria/).first()).toBeVisible(); await expect(page.getByRole("button", { name: "Conferir", exact: true })).toBeDisabled();
});
test("seguro: não diz que vale sem os dados; com eles, a pessoa vê o contrato", async ({ page }) => {
  await topico(page, "seguro"); await page.getByRole("switch", { name: "O seguro está valendo" }).click(); await expect(page.getByText(/preencha a seguradora/).first()).toBeVisible(); await expect(page.getByRole("button", { name: "Conferir", exact: true })).toBeDisabled();
  for (const [nome, valor] of [["Seguradora", "Exemplo Seguros"], ["Valores", "Conforme o contrato"], ["Contato", "Pelo suporte"]]) await page.getByLabel(nome, { exact: true }).fill(valor);
  await page.getByRole("button", { name: "Aumentar: Vale antes da missão" }).click(); await fotografar(page, "sistema-seguro-valendo", { altura: 4200 }); await salvar(page);
  await abrir(page, "/autonomo/perfil"); await visivel(page.getByRole("button", { name: /seguro/i })).click(); const folha = page.getByRole("dialog"); await expect(folha).toContainText("Exemplo Seguros"); await expect(folha).not.toContainText(/não está valendo|exemplo\. Vale/); expect(await folha.innerText()).not.toMatch(TECNICO); await naFolha(page); await fotografar(page, "autonomo-seguro-valendo");
});
test("imagem do seguro: a equipe escolhe, a pessoa vê, e tirar some; arquivo que não é foto é recusado", async ({ page }) => {
  await topico(page, "seguro"); await page.getByRole("switch", { name: "O seguro está valendo" }).click(); for (const [nome, valor] of [["Seguradora", "Exemplo Seguros"], ["Valores", "Conforme o contrato"], ["Contato", "Pelo suporte"]]) await page.getByLabel(nome, { exact: true }).fill(valor);
  const cartao = page.getByRole("group", { name: "Imagem do seguro" }), campo = cartao.locator('input[type="file"]:not([capture])');
  await page.setViewportSize({ width: 900, height: 600 }); const foto = await page.screenshot(); await page.setViewportSize({ width: 390, height: 844 }); // menor que 400 é recusada
  await campo.setInputFiles({ name: "falsa.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<svg onload=alert(1)>") }); await expect(cartao.getByRole("alert")).toBeVisible(); await expect(cartao.locator("img")).toHaveCount(0);
  await campo.setInputFiles({ name: "cartao.png", mimeType: "image/png", buffer: foto }); await expect(cartao.locator("img")).toBeVisible();
  for (const w of [320, 768, 2560, 390]) { await page.setViewportSize({ width: w, height: 900 }); await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `largura ${w}`).toBeLessThanOrEqual(0); } await cartao.scrollIntoViewIfNeeded(); await fotografar(page, "sistema-seguro-imagem", { altura: 4200 }); await salvar(page);
  const folha = page.getByRole("dialog"), imagem = folha.getByAltText("Cartão ou folha do seguro"), ver = async () => { await abrir(page, "/autonomo/perfil"); await visivel(page.getByRole("button", { name: /seguro/i })).click(); await expect(folha).toContainText("Exemplo Seguros"); };
  await ver(); await imagem.scrollIntoViewIfNeeded(); expect(await imagem.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true); await naFolha(page); await fotografar(page, "autonomo-seguro-imagem");
  await topico(page, "seguro"); await page.getByRole("button", { name: "Tirar a imagem" }).click(); await salvar(page); await ver(); await expect(imagem).toHaveCount(0);
});
test("dica da equipe: escrever uma, tirar outra, e o mural muda", async ({ page }) => {
  await topico(page, "comunidade"); const folha = page.getByRole("dialog"); await page.getByRole("button", { name: "Escrever uma dica" }).click(); await folha.getByLabel("Título").fill("Leve um lanche"); await escrever(folha, "Texto da dica", "A pausa é curta, e a fila da lanchonete não."); await naFolha(page); await fotografar(page, "sistema-folha-dica"); await folha.getByRole("button", { name: "Pôr no mural" }).click(); await expect(folha).toHaveCount(0);
  await page.getByRole("button", { name: /^Descubra a entrada antes/ }).click(); await folha.getByRole("button", { name: "Tirar esta dica" }).click(); await expect(folha).toHaveCount(0); await expect(page.getByRole("link", { name: /as pessoas mandaram/ })).toHaveAttribute("href", "/admin/dicas"); await salvar(page);
  await abrir(page, "/autonomo/comunidade?aba=dicas"); await expect(page.getByRole("heading", { name: "Leve um lanche" })).toBeVisible(); await expect(page.getByRole("heading", { name: "Descubra a entrada antes" })).toHaveCount(0);
});
test("donos: senha certa, o último não sai, e quem sai perde o pagamento automático", async ({ page }) => {
  await topico(page, "donos"); const folha = page.getByRole("dialog"), dar = page.getByRole("button", { name: "Tornar dono: financeiro@exemplo.com" }); await expect(page.getByText(/É o único/)).toBeVisible(); await expect(page.getByRole("button", { name: /^Tirar de dono/ })).toHaveCount(0); await expect(page.getByRole("button", { name: /antigo@exemplo/ })).toHaveCount(0);
  await dar.click(); await naFolha(page); await fotografar(page, "sistema-folha-dono"); await folha.getByLabel("Sua senha").fill("errada123"); await folha.getByRole("button", { name: "Tornar dono" }).click(); await expect(folha.getByRole("alert").first()).toContainText("Senha incorreta");
  // 26/12/2026: salva a troca, a folha virava "Tirar de dono" enquanto fechava.
  await page.evaluate(() => { window.virou = false; new MutationObserver(() => { if (document.querySelector("dialog")?.textContent.includes("Tirar de dono")) window.virou = true; }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
  await folha.getByLabel("Sua senha").fill(SENHA); await folha.getByRole("button", { name: "Tornar dono" }).click(); await expect(folha).toHaveCount(0); expect(await page.evaluate(() => window.virou)).toBe(false);
  await page.getByRole("button", { name: "Tirar de dono: admin@exemplo.com" }).click(); await expect(folha).toContainText("Só outro dono pode colocar você de volta"); await folha.getByLabel("Sua senha").fill(SENHA); await folha.getByRole("button", { name: "Tirar de dono" }).click(); await expect(folha).toHaveCount(0);
  await expect(page.getByText("Só um dono abre esta parte")).toBeVisible(); await abrir(page, "/admin/sistema?topico=automatico"); await expect(page.getByText("Só um dono abre esta parte")).toBeVisible(); await expect(page.getByRole("button", { name: "Preencher" })).toHaveCount(0);
});
test("Efí do começo ao fim: teste que falha, teste certo, três respostas, ligar com senha e desligar", async ({ page }) => {
  const fora = []; page.on("request", (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) fora.push(r.url()); });
  await topico(page, "automatico"); const folha = page.getByRole("dialog"), testar = page.getByRole("button", { name: "Testar agora" }), chave = page.getByRole("switch", { name: "Pagamento automático" }); await expect(testar).toBeDisabled();
  const dados = async (botao, id) => { await page.getByRole("button", { name: botao }).click(); await folha.getByLabel("Client ID").fill(id); await folha.getByLabel("Client Secret").fill("segredo-falso-2222"); await folha.getByLabel("Chave Pix da conta Efí").fill("pix@exemplo.com"); await folha.getByLabel("Sua senha").fill(SENHA); await folha.getByRole("button", { name: "Salvar", exact: true }).click(); await expect(folha).toHaveCount(0); };
  const arquivo = async (nome) => { await folha.locator("input[type=file]").setInputFiles({ name: nome, mimeType: "application/x-pkcs12", buffer: Buffer.from("arquivo falso") }); await folha.getByLabel("Sua senha").fill(SENHA); await folha.getByRole("button", { name: "Enviar", exact: true }).click(); };
  await dados("Preencher", "cliente-erro"); await page.getByRole("button", { name: "Enviar arquivo" }).click(); await arquivo("foto.png"); await expect(folha.getByRole("alert").first()).toContainText("termina em .p12"); await fotografar(page, "sistema-folha-certificado"); await arquivo("certificado-falso.p12"); await expect(folha).toHaveCount(0);
  await testar.click(); await expect(page.getByText(/A Efí não aceitou os dados/)).toBeVisible(); await expect(page.getByText("Testar a conexão").last()).toBeVisible(); await fotografar(page, "sistema-efi-falhou");
  await dados("Trocar os dados", "cliente-1111"); await expect(page.getByText(/não aceitou os dados/)).toHaveCount(0); await testar.click(); await expect(page.getByText(/^Funcionou em/)).toBeVisible();
  for (const nome of ["Advogado", "Contador", "Efí"]) { await expect(chave).toHaveCount(0); await page.getByRole("button", { name: `Registrar a resposta: ${nome}` }).click(); await folha.getByRole("button", { name: "Sim", exact: true }).click(); await folha.getByLabel("Sua senha").fill(SENHA); await folha.getByRole("button", { name: "Salvar", exact: true }).click(); await expect(folha).toHaveCount(0); }
  await chave.click(); await page.getByRole("button", { name: "Conferir", exact: true }).click(); await folha.getByRole("button", { name: "Ajuste do negócio" }).click(); await expect(folha.getByRole("button", { name: "Salvar", exact: true })).toBeDisabled(); await fotografar(page, "sistema-folha-ligar"); await folha.getByLabel("Sua senha").fill("errada123"); await folha.getByRole("button", { name: "Salvar", exact: true }).click(); await expect(folha.getByRole("alert").first()).toContainText("Senha incorreta"); await page.keyboard.press("Escape"); await expect(folha).toHaveCount(0);
  await salvar(page, "Ajuste do negócio", SENHA); await expect(page.getByText(/^Ligado: a Efí recebe/)).toBeVisible(); await fotografar(page, "sistema-efi-ligada", { altura: 3000 });
  await chave.click(); await salvar(page, "Corrigir um engano", SENHA); await expect(page.getByText(/^Desligado: você confere/)).toBeVisible();
  const guardado = await page.evaluate(() => JSON.stringify({ ...localStorage })); expect(guardado).not.toContain("segredo-falso"); expect(guardado).not.toContain("arquivo falso"); expect(fora).toEqual([]);
});
test("quem trabalha: a antecipação feita fica com a taxa antiga, a nova usa a de agora, e o Pix marcado não muda de dia", async ({ page }) => {
  const folha = page.getByRole("dialog"), antecipar = async (mudou) => { await abrir(page, "/autonomo/ganhos"); if (mudou) { await expect(page.getByRole("button", { name: "Li e aceito" })).toBeVisible(); await expect(folha).toContainText("4%"); await page.getByRole("button", { name: "Li e aceito" }).click(); await expect(folha).toHaveCount(0); } await visivel(page.getByRole("button", { name: "Antecipar" })).click(); };
  await antecipar(); await expect(folha.getByText("Custo (2%)")).toBeVisible(); const caixas = folha.getByRole("checkbox"), quantas = await caixas.count(); expect(quantas).toBeGreaterThan(1); for (let i = 1; i < quantas; i++) await folha.locator("label").filter({ has: page.getByRole("checkbox") }).nth(i).click();
  await arrastarPonto(page, /^Arraste para antecipar/); await expect(folha.getByRole("button", { name: "Voltar para Ganhos" })).toBeVisible(); await folha.getByRole("button", { name: "Voltar para Ganhos" }).click(); await expect(folha).toHaveCount(0);
  const proximo = visivel(page.getByRole("heading", { name: /^Próximo Pix/ })), dia = await proximo.innerText();
  await topico(page, "repasse"); const mais = page.getByRole("button", { name: "Aumentar: Taxa da antecipação" }); for (let i = 0; i < 4; i++) await mais.click(); await visivel(page.getByRole("group", { name: "Dia do Pix" }).getByRole("button", { name: /quarta/i })).click(); await salvar(page);
  await antecipar(true); await expect(folha.getByText("Custo (4%)")).toBeVisible(); await page.keyboard.press("Escape"); await expect(folha).toHaveCount(0); expect(await proximo.innerText()).toBe(dia);
  await abrir(page, "/autonomo/ganhos?aba=extrato"); await visivel(page.getByRole("button", { name: /^Pix antecipado Hoje/ })).click(); await expect(folha.getByText("Custo de antecipar (2%)")).toBeVisible();
  await abrir(page, "/autonomo/regras"); await expect(page.locator("main")).toContainText(/quarta/i);
});
test("empresa: a missão que já existia fica com a taxa antiga, e a nova usa a de agora", async ({ page }) => {
  await naEmpresa(page); await abrir(page, "/empresa"); const id = await page.evaluate(() => JSON.parse(localStorage.getItem("ponto.demo")).missions.find((m) => m.company === "modelo" && m.taxa && !m.canceled && m.date > "2026-12-09" && m.people?.length)?.id); expect(id).toBeTruthy();
  const linha = async () => { await abrir(page, `/empresa/missoes?missao=${id}`); return visivel(page.getByText(/por hora, mais R\$/)).innerText(); }, antes = await linha();
  await topico(page, "taxas"); const mais = page.getByRole("button", { name: "Aumentar: Taxa da empresa" }); for (let i = 0; i < 4; i++) await mais.click(); await salvar(page);
  expect(await linha()).toBe(antes); await abrir(page, "/empresa/regras?assunto=taxa"); await expect(page.locator("main")).toContainText("12%");
});
test("motivos de cancelar a missão: a empresa vê os de agora, o Outro não desliga, e sem lista ainda cancela", async ({ page }) => {
  await topico(page, "listas"); await page.getByRole("button", { name: /^Cancelar uma missão/ }).click(); const folha = page.getByRole("dialog"); await naFolha(page); await fotografar(page, "sistema-folha-cancelar"); await expect(folha.getByText("Sempre ligado")).toHaveCount(1);
  while (await folha.getByRole("switch", { checked: true }).count()) await folha.getByRole("switch", { checked: true }).first().click();
  await folha.getByRole("button", { name: "Pôr mais um" }).click(); await folha.getByLabel("Nome").fill("Falta de energia"); await folha.getByRole("button", { name: "Pôr na lista" }).click(); await folha.getByRole("button", { name: "Pronto", exact: true }).click(); await expect(folha).toHaveCount(0); await salvar(page);
  await naEmpresa(page); await abrir(page, "/empresa/missoes"); const lista = () => page.evaluate(() => JSON.parse(localStorage.getItem("ponto.demo")).missions);
  const futuras = (await lista()).filter((m) => m.company === "modelo" && !m.canceled && m.date > "2026-12-09" && !m.people.some((p) => p.in != null)).sort((a, b) => a.date.localeCompare(b.date)), grupo = page.getByRole("group", { name: "Motivo, opcional" });
  const pedir = async (id) => { await abrir(page, `/empresa/missoes?missao=${id}`); await visivel(page.getByRole("button", { name: "Cancelar", exact: true })).click(); await expect(page.getByRole("button", { name: "Sim, cancelar" })).toBeVisible(); };
  await pedir(futuras[0].id); await expect(grupo.getByRole("button")).toHaveText(["Outro", "Falta de energia"]); await grupo.getByRole("button", { name: "Falta de energia" }).click(); await page.getByRole("button", { name: "Sim, cancelar" }).click(); await expect.poll(async () => (await lista()).find((m) => m.id === futuras[0].id).cancelReason).toBe("Falta de energia");
  await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("ponto.config")); c.motivos.cancelamento = []; localStorage.setItem("ponto.config", JSON.stringify(c)); });
  await pedir(futuras[1].id); await expect(grupo).toHaveCount(0); await page.getByRole("button", { name: "Sim, cancelar" }).click(); await expect.poll(async () => (await lista()).find((m) => m.id === futuras[1].id).canceled).toBe(true);
});
