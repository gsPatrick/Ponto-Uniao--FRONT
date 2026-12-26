/**
 * 25/12/2026: a Ajuda mostrava "(00) 00000-0000, número de exemplo", e o encarregado aparecia como "a definir".
 * Causa: os contatos eram fixos no código, com um exemplo no lugar do vazio. Agora o vazio some, e a equipe troca o resto.
 */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comTema, conferirTema, expect, guardar, test } from "../apoio/tela.js";

const COMUM = {
  contatos: { whatsapp: "5511988887777", telefone: "08001234567", email: "ajuda@pontouniao.com.br", horario: "Segunda a sexta, das 9h às 18h", endereco: "Rua das Flores, 100, Centro, São Paulo", redes: [{ rede: "instagram", url: "https://instagram.com/ponto" }] },
  privacidade: { encarregado: "Lia Prado", email: "dados@pontouniao.com.br" },
};
const MAXIMO = {
  contatos: { whatsapp: "5511988887777", telefone: "11988887777", email: `${"a".repeat(64)}@${"empresa".repeat(8)}.com.br`, horario: "Segunda a sexta, das 9h às 18h. Sábado, das 9h às 13h. Domingo e feriado, fechado", endereco: "Avenida ".repeat(25).trim(), redes: ["instagram", "facebook", "linkedin", "youtube", "tiktok", "x"].map((rede) => ({ rede, url: `https://${rede}.com/ponto` })) },
  privacidade: { encarregado: "Maximiliano ".repeat(6) + "Albuque", email: `${"b".repeat(64)}@${"empresa".repeat(8)}.com.br` },
};
const VAZIO = { contatos: { whatsappMensagem: "" }, privacidade: {} };
const LARGURAS = [320, 390, 768, 1024, 1470, 2560];
const EXEMPLO = /\(00\)|número de exemplo|a definir/i;
const com = (page, config) => guardar(page, { local: { "ponto.config": config } });
const itens = (page) => page.locator("[data-item]").filter({ visible: true }).evaluateAll((l) => l.map((e) => e.dataset.item));
async function cabeEmTodas(page) {
  const ruins = {};
  for (const w of LARGURAS) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    // O e-mail de 128 letras só cabe quebrado. O título Configurações, com o tópico aberto no celular, fica só para o leitor de tela.
    const achados = (await page.evaluate(defeitos)).filter((d) => !/^palavra partida: "([^"]*(aaa|bbb|empresa)[^"]*|com|Configurações)"$/.test(d)); if (achados.length) ruins[w] = achados;
  }
  expect(ruins).toEqual({});
}
async function suspensa(page) {
  await abrir(page, "/entrar?etapa=entrar");
  await page.getByLabel("E-mail").fill("suspensa@exemplo.com");
  await page.getByLabel("Senha", { exact: true }).fill("senha12345");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByText(/Sua conta foi inativada/)).toBeVisible();
}

for (const area of ["autonomo", "empresa"]) {
  test(`${area}, Ajuda sem contatos: só o suporte do aplicativo, sem botão morto nem exemplo`, async ({ page }) => {
    await com(page, VAZIO); await abrir(page, `/${area}/configuracoes?topico=ajuda`);
    expect(await itens(page)).toEqual(["regras", "duvidas", "suporte"]);
    await expect(page.locator("body")).not.toContainText(EXEMPLO);
    await page.locator('[data-item="suporte"]').getByRole("button").click();
    await expect(page.getByRole("dialog", { name: "Falar com o suporte" })).toBeVisible();
  });
  test(`${area}, Ajuda com contatos: cada um abre o caminho certo`, async ({ page }) => {
    await com(page, COMUM); await abrir(page, `/${area}/configuracoes?topico=ajuda`);
    const link = (id) => page.locator(`[data-item="${id}"] a`);
    await expect(link("whats")).toHaveAttribute("href", `https://wa.me/5511988887777?text=${encodeURIComponent("Oi! Preciso de ajuda com o Ponto União.")}`);
    await expect(link("telefone")).toHaveAttribute("href", "tel:08001234567"); await expect(page.locator('[data-item="telefone"]')).toContainText("0800 123 4567");
    await expect(link("email")).toHaveAttribute("href", "mailto:ajuda@pontouniao.com.br");
    await expect(link("rede-0")).toHaveAttribute("href", "https://instagram.com/ponto");
    await expect(page.locator('[data-item="horario"]')).toContainText("das 9h às 18h"); await expect(page.locator('[data-item="endereco"]')).toContainText("Rua das Flores");
  });
  test(`${area}, encarregado: vazio leva ao pedido, preenchido mostra nome e e-mail`, async ({ page }) => {
    await abrir(page, `/${area}/documentos?aba=lgpd`);
    const quadro = page.locator("section").filter({ has: page.getByRole("heading", { name: "Encarregado pelos dados" }) }).last();
    await expect(quadro).toContainText("O encarregado ainda não foi informado. Faça o pedido por aqui."); await expect(quadro).not.toContainText(EXEMPLO);
    await quadro.getByRole("button", { name: "Fazer um pedido" }).click(); await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0);
    // Outra aba preenche, e esta muda sozinha.
    const aba = await page.context().newPage(); await aba.goto("/sw.js");
    await aba.evaluate((v) => localStorage.setItem("ponto.config", JSON.stringify(v)), COMUM); await aba.close();
    await expect(quadro).toContainText("Lia Prado"); await expect(quadro.getByRole("link", { name: "dados@pontouniao.com.br" })).toHaveAttribute("href", "mailto:dados@pontouniao.com.br");
    await expect(quadro.getByRole("button")).toHaveCount(0);
  });
  for (const tema of ["claro", "escuro"]) test(`${area}: contatos no tamanho máximo cabem em todas as larguras, tema ${tema}`, async ({ page }) => {
    await comTema(page, tema); await com(page, MAXIMO);
    await abrir(page, `/${area}/configuracoes?topico=ajuda`); await conferirTema(page, tema);
    expect(await itens(page)).toHaveLength(14); await cabeEmTodas(page);
    await page.setViewportSize({ width: 320, height: 900 });
    await expect.poll(async () => (await page.locator('[data-item="regras"]').boundingBox()).height, "o endereço longo não estica as outras linhas").toBeLessThan(110);
    await expect(page.locator('[data-item="email"] span:has(> strong)')).toHaveCSS("hyphens", "none");
    const botao = page.getByRole("region", { name: "Pedidos de suporte" }).getByRole("button", { name: "Falar com o suporte" });
    expect(await botao.evaluate((b) => b.scrollWidth - b.clientWidth), "o botão inteiro cabe em 320 px").toBeLessThanOrEqual(0);
    await abrir(page, `/${area}/documentos?aba=lgpd`); await expect(page.locator("body")).toContainText("Maximiliano"); await cabeEmTodas(page);
  });
}
test("conta suspensa na entrada, sem contatos: só a mensagem", async ({ page }) => {
  await suspensa(page);
  await expect(page.locator('a[href^="https://wa.me"], a[href^="tel:"], a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(EXEMPLO);
});
for (const tema of ["claro", "escuro"]) test(`conta suspensa na entrada, com contatos: WhatsApp, telefone e e-mail cabem na tela, tema ${tema}`, async ({ page }) => {
  await comTema(page, tema); await com(page, MAXIMO); await suspensa(page); await conferirTema(page, tema);
  await expect(page.getByRole("link", { name: /Falar pelo WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\/5511988887777\?text=/);
  await expect(page.getByRole("link", { name: "Ligar para (11) 98888-7777" })).toHaveAttribute("href", "tel:+5511988887777");
  await expect(page.getByRole("link", { name: /^Escrever para a+@/ })).toBeVisible(); await cabeEmTodas(page);
});
test("emergência: a troca da equipe chega à folha, e a primeira pintura não dá erro", async ({ page }) => {
  await com(page, { suporte: { emergencia: [{ id: "samu", name: "Socorro", text: "Teste.", number: "192" }] } });
  await abrir(page, "/autonomo"); await page.getByRole("button", { name: /emergência/i }).filter({ visible: true }).first().click();
  const folha = page.getByRole("dialog", { name: "Emergência" }); await expect(folha).toContainText("Socorro"); await expect(folha).not.toContainText("Bombeiros");
});
test("o crédito de quem desenvolveu aparece no rodapé, e nenhuma configuração o tira ou muda", async ({ page }) => {
  const outro = { nome: "Outro", url: "https://outro.com" };
  const pedidos = [null, { ...MAXIMO, empresa: { razao: "Outra", rodape: "", papel: "", credito: "", desenvolvidoPor: "Outro" }, credito: outro, rodape: { credito: outro }, site: { rodape: { credito: "" } } }];
  await abrir(page, "/"); // compila a página: o pedido direto tem prazo curto
  const html = await (await page.request.get("/")).text(); expect(html).toMatch(/Desenvolvido por[\s\S]{0,200}https:\/\/codebypatrick\.dev[\s\S]{0,80}Patrick\.Developer/);
  for (const config of pedidos) {
    if (config) await page.evaluate((v) => localStorage.setItem("ponto.config", JSON.stringify(v)), config);
    await abrir(page, "/");
    const credito = page.locator("footer").getByRole("link", { name: /^Patrick\.Developer/ });
    await credito.scrollIntoViewIfNeeded(); await expect(credito).toBeVisible(); await expect(credito).toHaveAttribute("href", "https://codebypatrick.dev");
    await expect(page.locator("footer")).toContainText("Desenvolvido por Patrick.Developer"); await expect(page.locator("footer")).not.toContainText("Outro");
  }
});
test("termos e privacidade: vazio continua marcado como minuta, e o que a equipe preenche entra na hora, com versão nova", async ({ page }) => {
  await abrir(page, "/termos");
  await expect(page.locator("main")).toContainText("Estes termos valem entre você e razão social, CNPJ número"); await expect(page.locator("main")).toContainText("Dúvidas e reclamações: pelo suporte do aplicativo.");
  await expect(page.getByText(/^Versão 0\.\d+, de/)).toBeVisible();
  const aba = await page.context().newPage(); await aba.goto("/sw.js");
  await aba.evaluate(([c, d]) => { localStorage.setItem("ponto.config.donos", JSON.stringify(d)); localStorage.setItem("ponto.config", JSON.stringify(c)); },
    [{ ...COMUM, versao: "2", empresa: { razao: "Ponto Ltda.", cnpj: "12345678000190", endereco: "Rua das Flores, 100" } }, [{ versao: 2, em: "2026-12-09T10:00:00-03:00", antes: { razao: "", cnpj: "" }, depois: { razao: "Ponto Ltda.", cnpj: "12345678000190" } }]]);
  await aba.close();
  await expect(page.locator("main")).toContainText("Estes termos valem entre você e Ponto Ltda., CNPJ 12.345.678/0001-90, com sede em Rua das Flores, 100");
  await expect(page.locator("main")).toContainText("Dúvidas e reclamações: pelo WhatsApp (11) 98888-7777, pelo telefone 0800 123 4567 ou pelo e-mail ajuda@pontouniao.com.br");
  await expect(page.getByText(/^Versão 0\.\d+-2, de 9 de dezembro de 2026/)).toBeVisible();
  await abrir(page, "/privacidade"); await expect(page.locator("main")).toContainText("Encarregado pelos dados: Lia Prado, no e-mail dados@pontouniao.com.br");
});
for (const area of ["autonomo", "empresa"]) test(`${area}: razão social trocada pede novo aceite com a área aberta; contato trocado não pede`, async ({ page }) => {
  await abrir(page, `/${area}`);
  const mudar = async (config, donos) => { const aba = await page.context().newPage(); await aba.goto("/sw.js"); await aba.evaluate(([c, d]) => { localStorage.setItem("ponto.config.donos", JSON.stringify(d)); localStorage.setItem("ponto.config", JSON.stringify(c)); }, [config, donos]); await aba.close(); };
  await mudar({ ...COMUM, versao: "2" }, []); await page.clock.runFor(5000);
  await expect(page.getByRole("heading", { name: "Os termos mudaram" })).toHaveCount(0);
  await mudar({ ...COMUM, versao: "3", empresa: { razao: "Ponto Ltda.", cnpj: "12345678000190" } }, [{ versao: 3, em: "2026-12-09T10:00:00-03:00", antes: { razao: "", cnpj: "" }, depois: { razao: "Ponto Ltda.", cnpj: "12345678000190" } }]);
  const folha = page.getByRole("dialog", { name: "Os termos mudaram" });
  await expect(folha).toContainText("Agora está escrito: Ponto Ltda., CNPJ 12.345.678/0001-90.");
  await folha.getByRole("button", { name: "Li e aceito" }).click(); await expect(page.getByRole("dialog")).toHaveCount(0);
});
// 25/12/2026: o e-mail comprido do encarregado alargava a coluna, e o texto inteiro saía cortado no celular. A página esconde o que passa, e a largura dela não acusava.
for (const tela of ["/termos", "/privacidade", "/conta-propria"]) test(`${tela}: com os dados no tamanho máximo, nenhuma linha passa da tela`, async ({ page }) => {
  await com(page, { ...MAXIMO, empresa: { razao: "Cooperativa Intermediadora ".repeat(4).trim(), cnpj: "12345678000190", endereco: "Avenida ".repeat(25).trim() } });
  await abrir(page, tela);
  for (const width of LARGURAS) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate((w) => [...document.querySelectorAll("main section p, main section li, main section h2")].filter((e) => e.getBoundingClientRect().right > w).map((e) => e.textContent.slice(0, 40)), width), `${width} px`).toEqual([]);
  }
});
