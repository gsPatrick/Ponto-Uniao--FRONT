/** Defeitos de tela vistos nas fotos de 25/12/2026, com conta vazia e conta cheia. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comDados, comTema, expect, parada, simular, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

const cartao = (page, titulo) => page.locator("section").filter({ has: page.getByRole("heading", { name: titulo, exact: true }) }).last();

test("no modo escuro, número entre parênteses não vira um símbolo só", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" }); await abrir(page, "/empresa");
  await page.evaluate(() => { document.documentElement.dataset.theme = "tarde"; });
  const largura = await page.evaluate(async () => {
    const s = document.createElement("span"); s.style.cssText = "position:absolute;font:400 40px var(--f-rethink)"; s.style.fontVariantLigatures = "inherit"; document.body.append(s);
    await document.fonts.load("400 40px " + getComputedStyle(s).fontFamily, "(8)");
    const medir = (t) => { s.textContent = t; return s.getBoundingClientRect().width; };
    const junto = medir("(8)"), partes = medir("(") + medir("8") + medir(")"); s.remove(); return junto / partes;
  });
  expect(largura).toBeGreaterThan(0.9);
});
test("empresa que paga antes, com saldo, não lê sobre fatura em Conferir", async ({ page }) => {
  await abrir(page, "/empresa/missoes?aba=conferir");
  await expect(page.getByText("As horas só são pagas depois da sua resposta.")).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/fatura/i);
});
test("empresa nova: gastos e unidades explicam o vazio", async ({ page }) => {
  await comVolume(page, "empresa", "zero");
  await abrir(page, "/empresa/conta?aba=cobranca");
  await expect(page.getByText("Nenhuma missão neste mês ainda.")).toBeVisible();
  await expect(page.getByText(/em missões reservadas/)).toHaveCount(0);
  await abrir(page, "/empresa");
  const unidades = cartao(page, "Suas unidades");
  await expect(unidades).toContainText("Nenhuma unidade cadastrada"); await expect(unidades.getByRole("link", { name: "Cadastrar unidade" })).toBeVisible();
});
test("cartões vizinhos: títulos na mesma altura, com e sem botão ao lado", async ({ page }) => {
  // Largura com três colunas: com duas, o cartão que tem botão fica sozinho embaixo e não há o que comparar.
  await page.setViewportSize({ width: 1800, height: 1000 }); await abrir(page, "/empresa/conta?aba=cobranca"); await parada(page);
  const linhas = await page.locator("section > div:first-child > h2").evaluateAll((l) => l.map((h) => ({ cartao: Math.round(h.closest("section").getBoundingClientRect().top), titulo: h.getBoundingClientRect().top, botao: h.parentElement.children.length > 1 })));
  const porLinha = Object.values(Object.groupBy(linhas, (x) => x.cartao)).filter((x) => x.some((c) => c.botao) && x.some((c) => !c.botao));
  expect(porLinha.length).toBeGreaterThan(0);
  for (const linha of porLinha) expect(Math.max(...linha.map((x) => x.titulo)) - Math.min(...linha.map((x) => x.titulo))).toBeLessThan(3);
});
test("faixa de dias: a contagem de lugares não encosta na borda", async ({ page }) => {
  await comVolume(page, "empresa", "extremo"); await page.setViewportSize({ width: 390, height: 844 }); await abrir(page, "/empresa/missoes"); await parada(page);
  const folgas = await page.getByRole("button").filter({ hasText: /\d+ lugares$/ }).evaluateAll((l) => l.filter((b) => /^\D{3}/.test(b.textContent)).map((b) => { const r = document.createRange(); r.selectNodeContents(b.lastElementChild); const t = r.getBoundingClientRect(), c = b.getBoundingClientRect(); return Math.min(t.left - c.left, c.right - t.right); }));
  expect(folgas.length).toBeGreaterThan(0); expect(Math.min(...folgas)).toBeGreaterThanOrEqual(4);
});
test("com as reservas suspensas, o Início não chama para reservar nem conta R$ 0,00 reservado", async ({ page }) => {
  await comTema(page, "claro"); await simular(page, "autonomo", /^Reservas suspensas/);
  await comDados(page, (d) => { for (const m of d.missions) m.people = m.people.filter((p) => p.id !== "voce"); }); // sem nenhuma missão reservada
  await abrir(page, "/autonomo");
  await expect(page.getByText("Suas reservas estão suspensas")).toBeVisible(); await expect(page.getByText(/reserve quando a suspensão terminar/)).toBeVisible();
  await expect(page.getByText("Seu lugar está livre.")).toHaveCount(0); await expect(page.getByText(/Reservado: R\$/)).toHaveCount(0);
});
// 25/12/2026, rodada das folhas com muitos dados: nome de loja sem espaço empurrava o valor para fora, e o seletor de páginas do documento virava um borrão.
for (const [titulo, aba, botao] of [["Antecipar", "", /^Antecipar/], ["Contestar um valor", "?aba=extrato", /^Contestar um valor/], ["Repasse", "?aba=extrato", /^Repasse(?!s)/]]) test(`${titulo}, com loja e valor no limite: a folha cabe em 320 e 390`, async ({ page }) => {
  await comVolume(page, "autonomo", "extremo"); await page.setViewportSize({ width: 320, height: 844 }); await abrir(page, `/autonomo/ganhos${aba}`);
  await page.getByRole("main").getByRole("button", { name: botao }).filter({ visible: true }).first().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: titulo })).toBeVisible();
  for (const w of [320, 390]) { await page.setViewportSize({ width: w, height: 844 }); await parada(page); expect(await page.evaluate(defeitos), `${w} px`).toEqual([]); }
});
test("documento com muitas páginas: anterior e próxima no lugar de um botão por página", async ({ page }) => {
  await comVolume(page, "empresa", "extremo"); await page.setViewportSize({ width: 320, height: 844 }); await abrir(page, "/empresa/documentos");
  await page.getByRole("button", { name: /^Gastos de dezembro/ }).first().click();
  const folha = page.getByRole("dialog"), paginas = folha.getByRole("navigation", { name: "Páginas do documento" });
  await expect(paginas).toContainText(/Página 1 de \d+/); await parada(page); expect(await page.evaluate(defeitos)).toEqual([]);
  await paginas.getByRole("button", { name: "Próxima página" }).click(); await expect(paginas).toContainText(/Página 2 de/); await expect(folha.getByRole("img", { name: "Página 2 do documento" })).toBeVisible();
});
test("duas pessoas com o mesmo nome: mostrar o e-mail de uma não abre o da outra", async ({ page }) => {
  const g = (id, email) => ({ id, nome: "Ana Exemplo", email, papel: "gerente", unidade: "" });
  await page.addInitScript((l) => { const a = JSON.parse(localStorage.getItem("ajustes.empresa") || "{}"); localStorage.setItem("ajustes.empresa", JSON.stringify({ ...a, gestores: l })); }, [{ ...g("g1", "um@exemplo.com"), papel: "dono" }, g("g2", "dois@exemplo.com")]);
  await abrir(page, "/empresa/documentos?aba=dados"); await page.getByRole("button", { name: "Mostrar Ana Exemplo" }).first().click();
  await expect(page.getByText("um@exemplo.com")).toBeVisible(); await expect(page.getByText("dois@exemplo.com")).toHaveCount(0);
});
// 25/12/2026: "Ligar para" com um nome sem espaço saía cortado no botão. O conferidor não via, porque o botão esconde o que passa.
test("emergência: o nome comprido do contato aparece inteiro no botão de ligar", async ({ page }) => {
  await page.addInitScript(() => { const a = JSON.parse(localStorage.getItem("ajustes") || "{}"); localStorage.setItem("ajustes", JSON.stringify({ ...a, contatoNome: "Wolfeschlegelsteinhausenbergerdorffvoralternwarengewissenhaf", contatoTelefone: "11999990000" })); });
  await page.setViewportSize({ width: 320, height: 844 }); await abrir(page, "/autonomo");
  await page.getByRole("button", { name: /emergência/i }).filter({ visible: true }).first().click();
  const ligar = page.getByRole("dialog", { name: "Emergência" }).getByRole("link", { name: /^Ligar para Wolfe/ }); await expect(ligar).toBeVisible();
  for (const w of [320, 390, 1470]) {
    await page.setViewportSize({ width: w, height: 844 }); await parada(page);
    const sobra = await ligar.evaluate((a) => { const r = document.createRange(); r.selectNodeContents(a.firstElementChild); const t = r.getBoundingClientRect(), b = a.getBoundingClientRect(); return Math.min(t.left - b.left, b.right - t.right, t.top - b.top, b.bottom - t.bottom); });
    expect(sobra, `${w} px`).toBeGreaterThanOrEqual(8);
  }
});
test("faixa de dias: os números ficam na mesma linha quando um dia diz só Hoje", async ({ page }) => {
  await comVolume(page, "empresa", "extremo"); await page.setViewportSize({ width: 1470, height: 900 }); await abrir(page, "/empresa/missoes"); await parada(page);
  const topos = await page.getByRole("button").filter({ hasText: /^\D{3}\s*\d+\s*(Hoje|\d+ lugares)$/ }).evaluateAll((l) => l.map((b) => b.children[1].getBoundingClientRect().top - b.getBoundingClientRect().top));
  expect(topos.length).toBeGreaterThan(5); expect(Math.max(...topos) - Math.min(...topos)).toBeLessThan(1);
});
test("Publicar: o título da folha Cursos tem o tamanho das outras folhas", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 900 }); await abrir(page, "/empresa/nova");
  const tamanho = async (botao, titulo) => {
    await page.getByRole("button", { name: botao }).first().click();
    const h = page.getByRole("dialog").getByRole("heading", { name: titulo, exact: true }); await expect(h).toBeVisible();
    const px = await h.evaluate((el) => getComputedStyle(el).fontSize); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0); return px;
  };
  expect(await tamanho(/^Ver todos \(\d+\)$/, "Cursos")).toBe(await tamanho(/^Ver todas\s*\d+ funções$/, "Quem você precisa?"));
});
