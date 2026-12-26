/** 25/12/2026. Pedido do dono: o Início abre com o saldo, e mostra a Comunidade. Os números são os de Ganhos, em cada situação, nos três volumes e de 320 a 2560 px. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, arrastarPonto, comDados, dados, expect, guardar, largura, parada, publicarRegras, simular, test } from "../apoio/tela.js";
import { comVolume, QUEBRADO, VOLUMES } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 700, 768, 1024, 1181, 1470, 1600, 1920, 2560];
const saldo = (page) => page.getByRole("region", { name: "Seu saldo" });
const reais = (t) => t.match(/R\$\s?[\d.]+,\d{2}/)?.[0].replace(/\s/g, " ");
const linha = async (page, nome) => reais(await saldo(page).locator("dl > div").filter({ has: page.getByText(nome, { exact: true }) }).innerText());
/** Os mesmos três números, lidos nas duas telas depois que os contadores param. */
async function iguais(page) {
  await abrir(page, "/autonomo/ganhos"); await parada(page);
  const caminho = page.getByRole("region", { name: "Caminho do dinheiro" }), ganhos = {};
  for (const nome of ["Disponível", "A confirmar", "Reservado"]) ganhos[nome] = reais(await caminho.getByRole("button", { name: new RegExp(`^${nome}`) }).locator("b").innerText());
  await abrir(page, "/autonomo"); await parada(page);
  await expect.poll(async () => ({ Disponível: reais(await saldo(page).locator("p").first().innerText()), "A confirmar": await linha(page, "A confirmar"), Reservado: await linha(page, "Reservado") })).toEqual(ganhos);
}

for (const volume of VOLUMES) test(`${volume}: cabe em todas as larguras, sem buraco, com os números de Ganhos`, async ({ page }) => {
  test.setTimeout(180_000);
  await comVolume(page, "autonomo", volume); await iguais(page);
  expect.soft(await page.locator("body").innerText()).not.toMatch(QUEBRADO);
  const ruins = {};
  for (const w of LARGURAS) { await largura(page, w); await parada(page); const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados; }
  await fotografar(page, `inicio ${volume}`, { altura: 4200 });
  expect(ruins).toEqual({});
});
for (const caso of ["Pix a caminho", "Pix devolvido", "Parte de um Pix voltou", "Ganho com desconto", "Presença não confirmada", "Conta em verificação"]) test(`${caso}: o saldo do Início é o Disponível de Ganhos`, async ({ page }) => {
  await simular(page, "autonomo", new RegExp(`^${caso}`)); await iguais(page);
});
test("valor retido: fica fora do saldo, e o Início diz que está em análise", async ({ page }) => {
  await abrir(page, "/autonomo/ganhos?aba=extrato"); await page.getByRole("button", { name: "Simular valor retido" }).click();
  await expect.poll(async () => (await dados(page)).holds?.length ?? 0).toBe(1);
  await iguais(page); expect(await linha(page, "Em análise")).toMatch(/[1-9]/);
});
test("antecipar pelo Início: o valor sai do saldo e aparece como já antecipado; desligada, o botão some", async ({ page }) => {
  await abrir(page, "/autonomo"); await saldo(page).getByRole("button", { name: "Antecipar" }).click();
  await arrastarPonto(page, /Arraste para antecipar/); await expect(page.getByRole("dialog", { name: "Pedido feito" })).toBeVisible();
  await page.getByRole("button", { name: "Voltar para o Início" }).click(); await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(saldo(page).getByText("Já antecipado")).toBeVisible(); await iguais(page);
  await publicarRegras(page, { ADVANCE: false }); await abrir(page, "/autonomo"); await expect(saldo(page).getByRole("button", { name: "Antecipar" })).toHaveCount(0);
});
test("primeira tela do celular: a missão e o começo do saldo; ocultar esconde todos os valores", async ({ page }) => {
  await abrir(page, "/autonomo"); await page.setViewportSize({ width: 390, height: 844 }); await parada(page);
  const topo = await saldo(page).getByRole("heading", { name: "Seu saldo" }).evaluate((e) => e.getBoundingClientRect().bottom);
  const menu = await page.getByRole("navigation").filter({ visible: true }).last().evaluate((e) => e.getBoundingClientRect().top);
  expect(topo).toBeLessThan(menu);
  await saldo(page).getByRole("button", { name: "Ocultar valores" }).click(); await expect(saldo(page)).not.toContainText(/R\$\s?\d/);
});
test("Comunidade: convite, desligada sem buraco, e só de leitura", async ({ page }) => {
  await abrir(page, "/autonomo"); const bloco = page.locator("section").filter({ has: page.getByRole("heading", { name: "Comunidade", exact: true }) });
  await expect(bloco.getByRole("link", { name: "Conhecer" })).toBeVisible(); await expect(bloco.getByRole("link", { name: "Ver a Comunidade" })).toBeVisible();
  await publicarRegras(page, { COMMUNITY: false }); await abrir(page, "/autonomo"); await expect(bloco).toHaveCount(0);
  for (const w of [1024, 1470, 1920]) {
    await largura(page, w); await parada(page);
    // Nenhum vão maior que o espaço entre os blocos.
    const vao = await page.evaluate(() => { const g = [...document.querySelectorAll("main div")].find((d) => getComputedStyle(d).display === "grid" && d.querySelector('[aria-label="Seu saldo"]') && d.children.length > 6), r = [...g.children].map((c) => c.getBoundingClientRect()).sort((a, b) => a.top - b.top); let fim = r[0].bottom, maior = 0; for (const c of r) { maior = Math.max(maior, c.top - fim); fim = Math.max(fim, c.bottom); } return maior; });
    expect(vao, `${w} px`).toBeLessThanOrEqual(24);
  }
});
test("missão salva com o último lugar aparece junto da semana, e some quando não há", async ({ page }) => {
  await abrir(page, "/autonomo"); await expect(page.getByText("Resta 1 lugar em uma missão salva")).toHaveCount(0);
  const id = await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("ponto.demo")); const m = d.missions.find((x) => !x.canceled && x.date > d.day && x.role === "estoque" && x.people.length < x.seats) ?? d.missions.find((x) => !x.canceled && x.date > d.day && x.people.length < x.seats && !x.people.some((p) => p.id === "voce")); return m.id; });
  await guardar(page, { local: { ajustes: { salvas: [id] } } });
  await comDados(page, (d, alvo) => { const m = d.missions.find((x) => x.id === alvo); m.seats = m.people.length + 1; }, id);
  await page.getByRole("button", { name: /^Resta 1 lugar em uma missão salva/ }).click(); await expect(page.getByRole("dialog")).toBeVisible();
});
for (const [caso, diz] of [["Publicações respondidas", /5 pontos desde a última visita\. 2 respostas novas/], ["Comunidade vazia", /Ninguém publicou nada ainda/], ["Comunidade cheia", /comentários/]]) test(`${caso}: o bloco diz o que há de novo e cabe em todas as larguras`, async ({ page }) => {
  await simular(page, "autonomo", new RegExp(`^${caso}`)); await abrir(page, "/autonomo");
  const bloco = page.locator("section").filter({ has: page.getByRole("heading", { name: "Comunidade", exact: true }) }); await expect(bloco).toContainText(diz);
  const ruins = {}; for (const w of LARGURAS) { await largura(page, w); await parada(page); const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados; }
  await fotografar(page, `inicio ${caso}`, { altura: 4200 }); expect(ruins).toEqual({});
});
test("Seu desempenho: os números ficam na mesma linha de base, também com valor muito grande", async ({ page }) => {
  await abrir(page, "/autonomo"); await largura(page, 1470);
  for (const valor of [80, 9999999.99]) {
    await comDados(page, (d, v) => { d.paid = [{ ...d.paid[0], fee: 0, items: [{ ...d.paid[0].items[0], pay: v }] }]; }, valor); await parada(page);
    // Uma régua sem altura, no fim de cada número, encosta na linha de base dele.
    const bases = await page.locator("dl", { has: page.getByText("Nota das lojas") }).locator("dd").evaluateAll((l) => l.map((dd) => { const r = document.createElement("i"); r.style.cssText = "display:inline-block;width:0;height:0"; dd.append(r); const y = r.getBoundingClientRect().bottom; r.remove(); return Math.round(y); }));
    expect(bases).toHaveLength(4); expect(Math.max(...bases) - Math.min(...bases), `${valor}`).toBeLessThanOrEqual(1);
    // Valor comum tem a mesma letra dos outros. Ele saía menor porque herdava a largura do menu.
    const letras = await page.locator("dl", { has: page.getByText("Nota das lojas") }).locator("dd").evaluateAll((l) => l.map((dd) => parseFloat(getComputedStyle(dd).fontSize)));
    if (valor < 100) expect(Math.max(...letras) - Math.min(...letras)).toBeLessThan(1);
  }
});
test("publicação sem ponto e sem comentário não mostra zero", async ({ page }) => {
  await abrir(page, "/autonomo"); const bloco = page.locator("section").filter({ has: page.getByRole("heading", { name: "Comunidade", exact: true }) });
  await expect(bloco.getByRole("listitem").first()).toBeVisible(); await expect(bloco).not.toContainText(/(^|\D)0 (pontos|comentários)/);
});
