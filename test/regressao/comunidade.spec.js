/**
 * 25/12/2026: a Comunidade passou a ser feita por quem trabalha. Entrar é escolha, e nada aparece sem a pessoa ligar.
 */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, expect, guardar, parada, publicarRegras, reagiu, test } from "../apoio/tela.js";

const TELA = "/autonomo/comunidade", LARGURAS = [320, 390, 768, 1024, 1100, 1470, 2560];
const com = async (page, pessoas, resto = {}, config) => { await guardar(page, { local: { ajustes: { mural: { pessoas }, ...resto }, ...(config && { "ponto.config": config }) } }); await abrir(page, TELA); };
const PERFIL = { nome: "Marina", lugar: "Lapa", apresentacao: "Gosto de padaria.", mostra: { foto: false, lugar: false, funcoes: false, conquistas: false, pontos: true } };
const DENTRO = { dentro: true, perfil: PERFIL };
const folha = (page) => page.getByRole("dialog");
const guardado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ajustes")).mural.pessoas);
const cabe = async (page) => { for (const width of LARGURAS) { await page.setViewportSize({ width, height: 900 }); await reagiu(page); await parada(page); expect((await page.evaluate(defeitos)).slice(0, 5), `${width} px`).toEqual([]); } };

test("quem não entrou lê, vê o aviso antes e só entra quando quer; só os pontos vêm ligados", async ({ page }) => {
  await com(page, {}); await expect(page.getByRole("article")).toHaveCount(4); await page.getByRole("button", { name: /^Dar um ponto para/ }).first().click();
  await expect(folha(page)).toContainText("As empresas não veem"); for (const s of await folha(page).getByRole("switch").all()) await expect(s).toHaveAttribute("aria-checked", String((await s.textContent()).includes("Pontos")));
  await folha(page).getByRole("button", { name: "Entrar na Comunidade" }).click(); await expect(folha(page)).toHaveCount(0); await expect(page.getByText("Seu perfil")).toBeVisible();
  const p = await guardado(page); expect(p.dentro).toBe(true); expect(Object.values(p.perfil.mostra)).toEqual([false, false, false, false, true]); expect(p.perfil.nome).not.toContain(" ");
});
test("publicar espera a equipe; com a aprovação desligada, aparece na hora; telefone não passa", async ({ page }) => {
  await com(page, DENTRO); const escrever = async (t) => { await page.getByRole("button", { name: /Conte alguma coisa/ }).click(); await folha(page).getByLabel("O que você quer contar?").fill(t); await folha(page).getByRole("button", { name: "Publicar" }).click(); };
  await escrever("Me liga (11) 98765-4321"); await expect(folha(page).getByRole("alert")).toContainText("Tire o telefone"); await folha(page).getByLabel("O que você quer contar?").fill("Cheguei cedo hoje."); await folha(page).getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("A equipe ainda vai ler. Só você vê.")).toBeVisible(); await expect(page.getByRole("article").filter({ hasText: "Cheguei cedo hoje." })).toHaveCount(0);
  await com(page, DENTRO, {}, { comunidade: { publicacaoPassaAntes: false } }); await escrever("Agora na hora."); await expect(page.getByRole("article").first()).toContainText("Agora na hora.");
});
test("comentar, dar o ponto e tirar; bloquear some com a pessoa e dá para voltar atrás", async ({ page }) => {
  await com(page, DENTRO); const neto = page.getByRole("article").filter({ hasText: "o que vence antes" }), ponto = neto.getByRole("button", { name: /^Dar um ponto para Seu Neto/ });
  await expect(ponto).toHaveText("17 pontos"); await ponto.click(); await expect(ponto).toHaveText("18 pontos"); await expect(ponto).toHaveAttribute("aria-pressed", "true"); await expect(neto).toContainText("22 pontos da Comunidade"); await ponto.click(); await expect(ponto).toHaveText("17 pontos"); await expect(ponto).toHaveAttribute("aria-pressed", "false");
  await neto.getByRole("button", { name: "1 comentário" }).click(); await folha(page).getByLabel("Seu comentário").fill("Vou fazer assim."); await folha(page).getByRole("button", { name: "Comentar" }).click(); await expect(folha(page).getByText("Vou fazer assim.")).toBeVisible(); await expect(folha(page).getByLabel("Seu comentário")).toHaveValue("");
  await folha(page).getByRole("button", { name: "Fechar" }).click(); await expect(folha(page)).toHaveCount(0); await neto.getByRole("button", { name: /^Opções/ }).click(); await folha(page).getByRole("button", { name: "Bloquear Seu Neto" }).click(); await expect(neto).toHaveCount(0);
  await page.getByRole("button", { name: "Pessoas bloqueadas (1)" }).click(); await folha(page).getByRole("button", { name: "Desbloquear" }).click(); await expect(folha(page)).toContainText("Você não bloqueou ninguém."); await expect(neto).toHaveCount(1);
});
test("retirada pela equipe: a pessoa lê o motivo e pede uma vez para olhar de novo", async ({ page }) => {
  await com(page, { ...DENTRO, itens: [{ id: "a", pai: "", assunto: "trabalho", texto: "Texto que saiu", em: "2026-12-20T10:00:00Z", situacao: "retirada", motivo: "Conta dado de loja." }] });
  await expect(page.getByText("Motivo: Conta dado de loja.")).toBeVisible(); await page.getByRole("button", { name: "Pedir para olhar de novo" }).click(); await folha(page).getByLabel("Por que ela pode voltar?").fill("Não citei nenhuma loja."); await folha(page).getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Você pediu para a equipe olhar de novo.")).toBeVisible(); await expect(page.getByRole("button", { name: "Pedir para olhar de novo" })).toHaveCount(0);
});
test("em verificação, só lê; e a equipe pode fechar tudo", async ({ page }) => {
  await com(page, DENTRO, { verificacao: true }); await expect(page.getByText("você só pode ler a Comunidade")).toBeVisible(); await expect(page.getByRole("button", { name: /Conte alguma coisa/ })).toHaveCount(0); await expect(page.getByRole("button", { name: /^Dar um ponto/ })).toHaveCount(0); await expect(page.getByText("17 pontos")).toBeVisible();
  await com(page, DENTRO, { verificacao: true }, { comunidade: { verificacao: "nada" } }); await expect(page.getByText("A Comunidade não está aberta agora")).toBeVisible(); await expect(page.getByRole("article")).toHaveCount(0);
});
test("desligada no painel, com a tela aberta: dá para ler, e somem publicar, comentar, dar ponto e sugerir dica", async ({ page }) => {
  await com(page, DENTRO); await publicarRegras(page, { COMMUNITY: false }); await expect(page.getByText("A Comunidade está em pausa.")).toBeVisible(); await expect(page.getByRole("button", { name: /Conte alguma coisa/ })).toHaveCount(0); await expect(page.getByRole("button", { name: /^Dar um ponto/ })).toHaveCount(0); await expect(page.getByText("17 pontos")).toBeVisible();
  await page.getByRole("button", { name: "1 comentário" }).first().click(); await expect(folha(page).getByLabel("Seu comentário")).toHaveCount(0); await folha(page).getByRole("button", { name: "Fechar" }).click(); await expect(folha(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Dicas" }).click(); await expect(page.getByRole("button", { name: "Sugerir dica" })).toHaveCount(0); await expect(page.getByRole("button", { name: "Vou usar" }).first()).toBeDisabled(); await expect(page.getByText("Suas sugestões")).toBeVisible();
  await publicarRegras(page, { COMMUNITY: true }); await expect(page.getByRole("button", { name: "Sugerir dica" })).toBeVisible();
});
test("reação guardada antes vira ponto, o comentário também recebe, e no que é meu não há botão", async ({ page }) => {
  await com(page, { ...DENTRO, reacoes: { x1: "ajudou" }, itens: [{ id: "a", pai: "", assunto: "conversa", texto: "Minha mensagem", em: "2026-12-20T10:00:00Z", situacao: "publicada", motivo: "", recebidos: ["2026-12-20T11:00:00Z"] }] });
  const neto = page.getByRole("article").filter({ hasText: "o que vence antes" }), meu = page.getByRole("article").filter({ hasText: "Minha mensagem" }); await expect(neto.getByRole("button", { name: /^Dar um ponto/ })).toHaveAttribute("aria-pressed", "true"); await expect(meu).toContainText("1 ponto"); await expect(meu.getByRole("button", { name: /^Dar um ponto/ })).toHaveCount(0);
  await neto.getByRole("button", { name: "1 comentário" }).click(); const doCaio = folha(page).getByRole("button", { name: /^Dar um ponto para Caio/ }); await doCaio.click(); await expect(doCaio).toHaveText("2 pontos"); expect(await doCaio.evaluate((el) => el.offsetWidth / el.parentElement.offsetWidth)).toBeLessThan(0.7); const p = await guardado(page); expect(p.pontos).toEqual({ x1: true, r1: true }); expect(p.reacoes).toBeUndefined();
});
test("os pontos novos chegam ao sino em uma linha, e abrir a Comunidade zera; esconder tira do nome e do perfil", async ({ page }) => {
  const itens = [{ id: "a", pai: "", assunto: "conversa", texto: "Minha mensagem", em: "2026-12-20T10:00:00Z", situacao: "publicada", motivo: "", recebidos: ["2026-12-20T11:00:00Z", "2026-12-20T12:00:00Z"] }];
  await guardar(page, { local: { ajustes: { mural: { pessoas: { ...DENTRO, itens } } } } }); await abrir(page, "/autonomo"); await page.getByRole("button", { name: /^Avisos/ }).click(); await expect(folha(page)).toContainText("Sua publicação recebeu 2 pontos"); await folha(page).getByRole("button", { name: "Fechar" }).click();
  await abrir(page, TELA); const meu = page.getByRole("article").filter({ hasText: "Minha mensagem" }); await expect(meu).toContainText("2 pontos da Comunidade"); await expect.poll(async () => !!(await guardado(page)).visto).toBe(true);
  await page.getByRole("button", { name: "Editar" }).click(); await folha(page).getByRole("switch", { name: "Pontos da Comunidade" }).click(); await folha(page).getByRole("button", { name: "Salvar" }).click(); await expect(folha(page)).toHaveCount(0); await expect(meu).not.toContainText("pontos da Comunidade"); await expect(page.getByText("Só você vê")).toBeVisible();
});
test("o endereço de uma publicação abre a conversa; a que não existe mais avisa", async ({ page }) => {
  await abrir(page, `${TELA}?publicacao=x1`); await expect(folha(page)).toContainText("Ninguém tinha me explicado isso."); await folha(page).getByRole("button", { name: "Fechar" }).click(); await expect(folha(page)).toHaveCount(0); await expect(page).toHaveURL(new RegExp(`${TELA}$`));
  await abrir(page, `${TELA}?publicacao=nada`); await expect(page.getByText("Essa publicação não está mais aqui.")).toBeVisible();
});
test("o botão do ponto: fora e dentro são diferentes sem a cor, com contraste, no claro e no escuro, e sem animação para quem pede menos movimento", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await com(page, { ...DENTRO, pontos: { x2: true } }); await page.setViewportSize({ width: 320, height: 900 });
  const medir = (b) => b.evaluate((el) => {
    const luz = (c) => { const [r, g, z] = c.match(/[\d.]+/g).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * z; }, razao = (a, c) => { const [m, n] = [luz(a), luz(c)].sort((x, y) => y - x); return (m + 0.05) / (n + 0.05); };
    const cs = getComputedStyle(el), [baixo] = el.querySelectorAll("svg"), u = baixo.querySelector("path"), p = baixo.querySelector("circle"), f = cs.backgroundColor;
    return { u: razao(getComputedStyle(u).stroke, f), ponto: razao(getComputedStyle(p).fill, f), letra: razao(cs.color, f), sobe: p.getBoundingClientRect().bottom < u.getBoundingClientRect().top, alto: el.offsetHeight, parado: getComputedStyle(p).transitionDuration.split(",").every((t) => parseFloat(t) < 0.01) };
  });
  for (const tema of ["encontro", "tarde"]) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema); await parada(page);
    for (const [quem, dado] of [["Seu Neto", false], ["Lia", true]]) {
      const b = page.getByRole("button", { name: new RegExp(`^Dar um ponto para ${quem}`) }).first(), m = await medir(b); expect(m.sobe, `${tema} ${quem}`).toBe(!dado); expect(m.alto).toBeGreaterThanOrEqual(44); expect(m.parado).toBe(true);
      for (const k of ["u", "ponto"]) expect(m[k], `${tema} ${quem} ${k}`).toBeGreaterThanOrEqual(3); expect(m.letra).toBeGreaterThanOrEqual(4.5); await b.screenshot({ path: info.outputPath(`botao-${tema}-${dado ? "dado" : "vazio"}.png`), scale: "device" });
    }
    await page.screenshot({ path: info.outputPath(`botao-tela-${tema}.png`) });
  }
  const nome = page.getByRole("article").filter({ hasText: "o que vence antes" }).getByText("Seu Neto", { exact: false }).first(); expect(await nome.evaluate((el) => { const linha = (n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().bottom; }; const s = el.querySelector("span"); return Math.abs(linha(el.firstChild) - linha([...s.childNodes].find((n) => n.nodeType === 3))); })).toBeLessThan(2);
});
test("sair esconde tudo e guarda; as dicas continuam na outra aba e não apagam as conversas", async ({ page }) => {
  await com(page, { ...DENTRO, itens: [{ id: "a", pai: "", assunto: "conversa", texto: "Minha mensagem", em: "2026-12-20T10:00:00Z", situacao: "publicada", motivo: "" }] }); await expect(page.getByText("Minha mensagem")).toBeVisible();
  await page.getByRole("button", { name: "Dicas" }).click(); await page.getByRole("button", { name: "Vou usar" }).first().click(); await page.getByRole("button", { name: "Conversas" }).click(); await expect(page.getByText("Minha mensagem")).toBeVisible();
  await page.getByRole("button", { name: "Sair da Comunidade" }).click(); await folha(page).getByRole("button", { name: "Sair" }).click(); await expect(page.getByText("Minha mensagem")).toHaveCount(0); await expect(page.getByRole("button", { name: "Voltar à Comunidade" })).toBeVisible();
});
for (const [nome, pessoas] of [["sem dados", { caso: "vazia" }], ["comum", { ...DENTRO, pontos: { x2: true, r1: true } }], ["extremo", { ...DENTRO, caso: "cheia", pontos: { m1: true }, perfil: { ...PERFIL, nome: "Maximiliana Albuquerque Santos", apresentacao: "a".repeat(20) } }]]) test(`${nome}: cabe em todas as larguras`, async ({ page }, info) => {
  test.slow(); await com(page, pessoas); await cabe(page); await fotografar(page, `comunidade ${nome}`);
  for (const [w, h] of [[390, 844], [1470, 900]]) { await page.setViewportSize({ width: w, height: h }); await reagiu(page); await parada(page); await page.screenshot({ path: info.outputPath(`${nome}-${w}.png`), fullPage: true }); }
  await page.evaluate(() => { document.documentElement.dataset.theme = "tarde"; }); await page.setViewportSize({ width: 390, height: 844 });
  if (nome !== "sem dados") { await page.getByRole("article").first().getByRole("button", { name: /comentári|Comentar/ }).click(); await parada(page); expect((await page.evaluate(defeitos)).slice(0, 5)).toEqual([]); await page.screenshot({ path: info.outputPath(`${nome}-conversa.png`) }); await fotografar(page, `comunidade ${nome} conversa`); await folha(page).getByRole("button", { name: "Fechar" }).click(); await expect(folha(page)).toHaveCount(0); }
  if (nome === "comum") for (const [b, arq] of [[/Conte alguma coisa/, "publicar"], ["Editar", "perfil"], [/Ver como os outros veem/, "vejo"], ["Sair da Comunidade", "sair"]]) { await page.getByRole("button", { name: b }).click(); await parada(page); expect((await page.evaluate(defeitos)).slice(0, 5), arq).toEqual([]); await page.screenshot({ path: info.outputPath(`folha-${arq}.png`) }); await folha(page).getByRole("button", { name: "Fechar" }).click(); await expect(folha(page)).toHaveCount(0); }
});
