/** Área do autônomo: erros de 24 e 25/12/2026, das frentes B e C (Maturacao/paridade/{b,c}-regressao.md). */
import { abrir, dados, expect, guardar, parada, problema, publicarRegras, reagiu, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

const visivel = (l) => l.filter({ visible: true }).first();
// 25/12/2026: com o sino desligado, os avisos obrigatórios nunca ficavam lidos. Causa: a leitura só era guardada com o sino ligado.
test("com o sino desligado, marcar os avisos guarda a leitura e não esquece a de antes", async ({ page }) => {
  await guardar(page, { local: { ajustes: { canalApp: false, lidos: ["lido-antes"] } } }); await abrir(page, "/autonomo");
  const lidos = () => page.evaluate(() => JSON.parse(localStorage.getItem("ajustes")).lidos);
  await visivel(page.getByRole("button", { name: /^Avisos/ })).click(); await page.getByRole("dialog").getByRole("button", { name: /^Marcar (todos|como visto)$/ }).first().click();
  await expect.poll(async () => (await lidos()).length).toBeGreaterThan(1); expect(await lidos()).toContain("lido-antes");
});
// Com o sino desligado, a folha dizia "Nenhum aviso", e a pessoa achava que estava tudo em dia.
test("com o sino desligado, a folha diz isso e oferece ligar", async ({ page }) => {
  await guardar(page, { local: { ajustes: { canalApp: false } } });
  await abrir(page, "/autonomo");
  await visivel(page.getByRole("button", { name: /^Avisos/ })).click();
  await expect(page.getByText("O sino está desligado.")).toBeVisible();
  await page.getByRole("button", { name: "Ligar o sino" }).click();
  await expect(page.getByText("O sino está desligado.")).toHaveCount(0);
});
// O cartão mostrava "null km" quando o endereço não era localizado.
test("sem distância, o cartão não mostra null nem espaço vazio", async ({ page }) => {
  await abrir(page, "/autonomo/missoes");
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("ponto.demo")); d.missions.forEach((m) => { m.km = null; }); localStorage.setItem("ponto.demo", JSON.stringify(d)); });
  await abrir(page, "/autonomo/missoes");
  await expect(page.locator("body")).not.toContainText(/null|NaN|undefined/);
});
// A tela usava uma conta que não importava, e caía em "Algo saiu do lugar".
test("depois de uma falta, a tela da suspensão abre com dia e hora do fim", async ({ page }) => {
  await abrir(page, "/autonomo/pausa");
  await page.getByRole("button", { name: "Simular suspensão" }).click();
  await expect(page.getByRole("heading", { name: "Suas reservas estão suspensas" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Justificar falta" })).toBeVisible();
  await expect(page.locator("body")).toContainText(/\d{1,2}h/);
  await expect(page.getByText("Algo saiu do lugar")).toHaveCount(0);
});
// Dizia "falta" e oferecia justificar a quem só não confirmou.
test("quem não confirmou a presença lê isso, sem falta e sem justificativa", async ({ page }) => {
  await abrir(page, "/autonomo/pausa");
  await page.getByRole("button", { name: "Simular suspensão" }).click();
  await expect(page.getByRole("heading", { name: "Suas reservas estão suspensas" })).toBeVisible();
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("ponto.demo")); d.pause = { ...d.pause, kind: "sem-confirmar", hours: 24 }; d.missions.find((m) => m.id === d.pause.mission).people = []; localStorage.setItem("ponto.demo", JSON.stringify(d)); });
  await abrir(page, "/autonomo/pausa");
  await expect(page.getByText(/Faltou confirmar a presença/).first()).toBeVisible();
  await expect(page.getByText(/Não conta como falta/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Justificar/ })).toHaveCount(0);
});
const antecipar = async (page) => { await abrir(page, "/autonomo/ganhos"); await visivel(page.getByRole("button", { name: "Antecipar" })).click(); return page.getByRole("button", { name: /^Arraste para antecipar/ }); };
const guardados = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ponto.demo")).advances?.length ?? 0);
// Festejava antes da resposta.
test("se a antecipação falha, nada é comemorado nem antecipado", async ({ page }) => {
  const ponto = await antecipar(page), antes = await guardados(page);
  await problema(page, "servidor");
  await ponto.press("Enter");
  await expect(page.getByRole("dialog").getByRole("alert").first()).toBeVisible(); await reagiu(page);
  await expect(page.getByText("Pedido feito")).toHaveCount(0);
  expect(await guardados(page)).toBe(antes);
  await expect(ponto).toBeEnabled();
});
// Com a folha aberta por dias, o pedido saía com um prazo que a pessoa não viu.
test("prazo que mudou com a folha aberta é mostrado antes de antecipar", async ({ page }) => {
  const ponto = await antecipar(page), antes = await guardados(page), prazo = page.getByRole("dialog").locator("dl").getByText("Cai até").locator("xpath=following-sibling::dd"), visto = await prazo.innerText();
  await page.clock.setSystemTime(new Date("2026-12-12T10:00:00-03:00"));
  await ponto.press("Enter");
  await expect(prazo).not.toHaveText(visto);
  expect(await guardados(page)).toBe(antes);
});
// A conta desativada mostrava botões que a API recusa.
test("com a conta desativada, os ganhos continuam à vista e nada se mexe", async ({ page }) => {
  await guardar(page, { local: { ajustes: { conta: "desativada", contaMotivo: "Motivo de exemplo." } } });
  for (const aba of ["", "?aba=extrato", "?aba=analise", "?aba=gastos"]) {
    await abrir(page, `/autonomo/ganhos${aba}`);
    for (const nome of ["Antecipar", /^Trocar chave/, /^Contestar/, /^Anotar gasto/]) await expect(page.getByRole("button", { name: nome, exact: true }).filter({ visible: true })).toHaveCount(0);
  }
});

const CARTEIRA = { situacao: "aceita", funcoes: ["caixa"], aceitas: ["caixa"], liberadas: ["caixa"], motivo: "", enviada: "2026-12-01", ate: "2026-12-04" };
// A foto da carteira ia para análise e voltava dias depois.
test("carteira de trabalho recusa foto na hora, sem enviar", async ({ page }) => {
  await abrir(page, "/autonomo/perfil?aba=cursos");
  await page.getByRole("button", { name: "Enviar carteira" }).click();
  const folha = page.getByRole("dialog");
  await folha.locator('input[type="file"]').first().setInputFiles({ name: "carteira.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") });
  await expect(folha.getByText("Aqui precisa ser o PDF, não uma foto.")).toBeVisible();
  await folha.getByRole("button", { name: "Enviar para análise" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ajustes") || "{}").carteira ?? null)).toBe(null);
});
// Trocar a carteira fechava a função sem avisar.
test("antes de trocar a carteira aceita, a folha diz qual função fecha", async ({ page }) => {
  await guardar(page, { local: { ajustes: { carteira: CARTEIRA } } });
  await abrir(page, "/autonomo/perfil?aba=cursos");
  await page.getByRole("button", { name: "Trocar carteira" }).click();
  await expect(page.getByRole("dialog").getByText(/fica fechada para novas reservas até a resposta/)).toBeVisible();
});
// Pedido feito hoje aparecia como "Pedido em hoje".
test("a camiseta pedida hoje mostra o dia", async ({ page }) => {
  await guardar(page, { local: { ajustes: { camiseta: { tamanho: "M", modo: "retirada", estado: "pedida", em: "2026-12-09" } } } });
  await abrir(page, "/autonomo/camiseta");
  await expect(page.getByText(/Pedido em 09\/12/).first()).toBeVisible();
});
// Quem lê com leitor de tela ouvia "1 estrelas".
test("avaliação de uma estrela é lida no singular", async ({ page }) => {
  await abrir(page, "/autonomo/perfil?aba=reputacao");
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("ponto.demo")); for (const m of d.missions) for (const p of m.people) if (p.id === "voce" && p.status === "finalizada") p.rating = 1; localStorage.setItem("ponto.demo", JSON.stringify(d)); });
  await abrir(page, "/autonomo/perfil?aba=reputacao");
  const nomes = await page.locator("body").evaluate((b) => [...b.querySelectorAll("[aria-label],.sr-only")].map((e) => e.getAttribute("aria-label") || e.textContent).join("\n"));
  expect(nomes).not.toMatch(/\b1 estrelas/);
});

// O campo aceitava 120 letras, e a API recusa acima de 80.
test("o e-mail para em 80 letras, como na API", async ({ page }) => {
  await abrir(page, "/autonomo/perfil");
  await page.getByRole("button", { name: /^E-mail/ }).click();
  const campo = page.getByRole("dialog").locator('input[type="email"]');
  await campo.click(); await campo.pressSequentially("a".repeat(100));
  await expect(campo).toHaveValue("a".repeat(80));
});
// O motivo da recusa antiga continuava na tela depois do pedido novo.
test("novo pedido de camiseta não carrega o motivo da recusa antiga", async ({ page }) => {
  const motivo = "Motivo antigo de exemplo.";
  await guardar(page, { local: { ajustes: { camiseta: { tamanho: "M", modo: "retirada", estado: "recusada", em: "2026-12-01", motivo } } } });
  await abrir(page, "/autonomo/camiseta");
  await expect(page.getByText(motivo)).toBeVisible();
  await page.getByRole("button", { name: "Fazer outro pedido" }).click();
  await page.getByText("G", { exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: /^Pedir/ }).click();
  await expect(page.getByText(/Tamanho G, .*Pedido em 09\/12/)).toBeVisible();
  await page.getByRole("button", { name: "Simular próxima etapa" }).click();
  await expect(page.getByText(motivo)).toHaveCount(0);
});
// A regra trocada com o detalhe aberto: reservava com um prazo que a pessoa não viu.
test("prazo de cancelar trocado com a missão aberta: não reserva, mostra o novo e pede o gesto de novo", async ({ page }) => {
  await abrir(page, "/autonomo/missoes");
  const livre = (await dados(page)).missions.find((m) => m.role === "caixa" && m.date === "2026-12-10" && m.start === 14), minha = async () => (await dados(page)).missions.find((m) => m.id === livre.id).people.some((p) => p.id === "voce");
  await abrir(page, `/autonomo/missoes?missao=${livre.id}`);
  const ponto = visivel(page.getByRole("button", { name: /^Arraste para reservar/ }));
  await expect(visivel(page.getByText("Dá para cancelar até 2 horas antes."))).toBeVisible();
  await publicarRegras(page, { CANCEL_UNTIL: 5 });
  await ponto.press("Enter");
  await expect(visivel(page.getByText(/As regras da reserva mudaram/))).toBeVisible(); expect(await minha()).toBe(false);
  await expect(visivel(page.getByText("Dá para cancelar até 5 horas antes."))).toBeVisible();
  await ponto.press("Enter");
  await expect.poll(minha).toBe(true);
});
// Código errado várias vezes, sem câmera: a pessoa ficava na porta da loja sem saída.
test("código errado não tranca a chegada: a tela diz que errou e aceita registrar sem código", async ({ page }) => {
  await abrir(page, "/autonomo");
  const id = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("ponto.demo")), m = d.missions.find((x) => x.company !== "modelo" && !x.canceled && !x.people.some((p) => p.id === "voce"));
    for (const x of d.missions) x.people = x.people.filter((p) => p.id !== "voce" || !["reservada", "confirmada", "presente"].includes(p.status));
    Object.assign(m, { date: "2026-12-09", start: 10.25, hours: 4, startsAt: "2026-12-09T13:15:00.000Z", code: "135790" }); m.people.push({ id: "voce", name: "Caio Nunes", status: "confirmada" });
    localStorage.setItem("ponto.demo", JSON.stringify(d)); return m.id;
  });
  const eu = async () => (await dados(page)).missions.find((m) => m.id === id).people.find((p) => p.id === "voce");
  await abrir(page, "/autonomo");
  await visivel(page.getByRole("button", { name: "Fazer check-in" })).click();
  const campo = page.getByRole("textbox", { name: "Código de 6 números" });
  for (let i = 0; i < 5; i++) {
    await campo.pressSequentially("000000");
    await expect(page.getByText("Código incorreto. Confira com a loja.")).toBeVisible();
    await expect(campo).toHaveValue(""); expect((await eu()).status).toBe("confirmada");
  }
  await page.getByRole("button", { name: "Não consegui o código" }).click();
  await page.getByRole("button", { name: "Registrar chegada sem código" }).click();
  await expect.poll(async () => (await eu()).status).toBe("presente");
});
// O texto do relato sumia quando o servidor recusava, com a pessoa machucada tendo que escrever tudo de novo.
test("relato de acidente recusado continua escrito", async ({ page }) => {
  await abrir(page, "/autonomo/perfil"); await visivel(page.getByRole("button", { name: /seguro/i })).click();
  await visivel(page.getByRole("button", { name: "Registrar um acidente" })).click();
  const relato = "Escorreguei no corredor do estoque e bati o joelho na prateleira.";
  await visivel(page.locator("textarea")).fill(relato);
  await problema(page, "mudou");
  await visivel(page.getByRole("button", { name: "Registrar pedido" })).click();
  await expect(visivel(page.getByRole("alert").filter({ hasText: /\S/ }))).toBeVisible();
  await expect(visivel(page.locator("textarea"))).toHaveValue(relato);
});
// Dizia que a foto foi salva antes da resposta.
test("se salvar a foto falha, a folha fica aberta com o erro e a foto não muda", async ({ page }) => {
  await abrir(page, "/autonomo/perfil");
  const foto = () => page.evaluate(() => JSON.parse(localStorage.getItem("ajustes") || "{}").foto || ""), antes = await foto();
  await visivel(page.getByRole("button", { name: /^(Ajustar|Adicionar) foto/ })).click();
  const folha = page.getByRole("dialog");
  await folha.locator('input[type="file"]:not([capture])').setInputFiles({ name: "rosto.png", mimeType: "image/png", buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 390 } }) });
  await problema(page, "servidor");
  await folha.getByRole("button", { name: "Salvar foto" }).click();
  await expect(folha.getByRole("alert").filter({ hasText: /\S/ }).first()).toBeVisible(); await reagiu(page);
  await expect(page.getByText("Foto salva")).toHaveCount(0); expect(await foto()).toBe(antes);
});
// 25/12/2026: "Nenhuma turma marcada" ficava colado no seletor Online/Presenciais.
test("sem turma, o vazio tem respiro depois do seletor", async ({ page }) => {
  await guardar(page, { local: { ajustes: { turmas: [] } } }); await abrir(page, "/autonomo/perfil?aba=cursos");
  await visivel(page.getByText("Presenciais", { exact: true })).click(); await parada(page); // o bloco entra deslizando
  const vazio = await visivel(page.getByRole("heading", { name: "Nenhuma turma marcada" })).locator("../..").boundingBox(), seletor = await visivel(page.getByLabel("Tipo de curso")).boundingBox();
  expect(vazio.y - (seletor.y + seletor.height)).toBeGreaterThanOrEqual(24);
});
// 25/12/2026: a lista curta esticava até o fim da coluna do lado e virava um cartão quase vazio.
for (const [rota, titulo] of [["/autonomo/ganhos?aba=extrato", "Extrato"], ["/autonomo/perfil?aba=reputacao", "Reputação"]]) test(`${titulo}: o cartão da esquerda termina onde o conteúdo termina`, async ({ page }) => {
  // Respostas longas da equipe deixam a coluna do lado mais alta que a lista.
  const resposta = "A loja confirmou o horário e a nota continua valendo. ".repeat(12);
  await guardar(page, { local: { ajustes: { notasContestadas: [1, 2, 3].map((n) => ({ id: `antiga-${n}`, role: "caixa", place: "Mercado Modelo", date: "2026-11-01", stars: 2, situacao: "negada", resposta })) } } });
  await page.setViewportSize({ width: 1470, height: 900 }); await abrir(page, rota); await reagiu(page);
  const sobra = await page.evaluate(() => {
    const lado = [...document.querySelectorAll("main div, main aside")].find((e) => /side/.test(e.className) && e.getBoundingClientRect().width > 200), cartao = [...lado.parentElement.children].filter((e) => e !== lado).at(-1);
    return cartao.getBoundingClientRect().bottom - Math.max(...[...cartao.children].map((e) => e.getBoundingClientRect().bottom));
  });
  expect(sobra).toBeLessThan(60);
});
// 25/12/2026, fotos das folhas: o botão de aplicar terminava 8 px antes do conteúdo, porque a margem negativa somava com a largura máxima da folha.
for (const largura of [390, 1470]) test(`Filtros, ${largura}: o botão de aplicar tem a largura do conteúdo`, async ({ page }) => {
  await page.setViewportSize({ width: largura, height: 844 }); await abrir(page, "/autonomo/missoes"); await visivel(page.getByRole("button", { name: /^Filtros/ })).click();
  await expect(page.getByRole("dialog")).toBeVisible(); await parada(page); // a folha entra deslizando
  const folha = page.getByRole("dialog"), botao = await folha.getByRole("button", { name: /^Ver \d+ miss/ }).boundingBox(), linha = await folha.getByRole("heading", { name: "Funções" }).locator("..").boundingBox();
  expect(Math.abs(botao.x - linha.x)).toBeLessThan(1); expect(Math.abs(botao.x + botao.width - linha.x - linha.width)).toBeLessThan(1);
});
test("Já pagas em páginas: uma linha só entre a lista e as páginas", async ({ page }) => {
  await abrir(page, "/autonomo/missoes?aba=minhas");
  const fim = page.locator("section").filter({ has: page.getByRole("heading", { name: "Já pagas" }) }).last(); await expect(fim.getByRole("button", { name: /próxima/i })).toBeVisible();
  expect(await fim.locator("li").filter({ hasText: "R$" }).last().evaluate((l) => getComputedStyle(l).borderBottomWidth)).toBe("0px");
});
test("sem celular guardado, a folha diz Adicionar e não diz que hoje é não informado", async ({ page }) => {
  await comVolume(page, "autonomo", "zero"); await abrir(page, "/autonomo/perfil");
  await page.getByRole("button", { name: /^Celular(?! dessa)/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Adicionar celular" })).toBeVisible(); await expect(page.getByRole("dialog")).not.toContainText("Hoje é");
});
