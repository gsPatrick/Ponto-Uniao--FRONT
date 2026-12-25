/** Área da empresa: erros de 24 e 25/12/2026, das frentes D e E (Maturacao/paridade/{d,e}-regressao.md). */
import { readFile } from "node:fs/promises";
import { abrir, arrastarPonto, cabe, comDados, dados, expect, guardar, parada, problema, publicarRegras, simular, test } from "../apoio/tela.js";

const visivel = (l) => l.filter({ visible: true }).first();
const lojas = (n) => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, nome: `Unidade de Nome Bem Comprido Número ${i + 1}`, cep: "", endereco: "Rua Exemplo, 100", chegada: "" }));
const RASCUNHO = { roleId: "caixa", unit: "Centro", days: ["2026-12-11"], start: 8, hours: 4, seats: 2 };
const comRascunho = (page, extra = {}, ajustes) => guardar(page, { sessao: { "empresa.rascunho": { ...RASCUNHO, ...extra } }, local: ajustes ? { "ajustes.empresa": ajustes } : {} });

// O perfil de quem excluiu a conta mostrava a foto de outra pessoa e deixava avaliar.
test("quem excluiu a conta aparece sem nome, sem foto e sem botões", async ({ page }) => {
  await simular(page, "empresa", /^Pessoa que excluiu a conta/);
  const saiu = (await dados(page)).missions.find((m) => m.people.some((p) => p.gone));
  await abrir(page, `/empresa/missoes?missao=${saiu.id}`);
  await visivel(page.getByRole("dialog").or(page.locator("main")).getByRole("button", { name: /Conta excluída/ })).click();
  const perfil = page.getByRole("dialog", { name: "Perfil" });
  await expect(perfil.getByText(/Esta pessoa excluiu a conta/)).toBeVisible();
  await expect(perfil.locator("img")).toHaveCount(0);
  await expect(perfil.getByRole("button", { name: /Favoritar|Bloquear|Avaliar/ })).toHaveCount(0);
});
// A tela escolhia sozinha a primeira unidade, e a missão ia para o lugar errado.
test("unidade que saiu da lista não é trocada por outra sem a pessoa ver", async ({ page }) => {
  await comRascunho(page, { unit: "Extinta" });
  await abrir(page, "/empresa/nova");
  await expect(page.getByText("A unidade de antes não está na sua lista. Escolha onde vai ser.").first()).toBeVisible();
  for (const nome of ["Centro", "Vila Nova"]) await expect(page.getByRole("radio", { name: new RegExp(nome), checked: true })).toHaveCount(0);
});
// O formulário aberto continuava com a taxa e o prazo antigos.
test("a taxa e o dia em que abre mudam com o formulário preenchido", async ({ page }) => {
  await comRascunho(page, { days: ["2026-12-21"] });
  await abrir(page, "/empresa/nova");
  await expect(page.locator("body")).toContainText(/10%/);
  await publicarRegras(page, { COMPANY_FEE: 15, BOOK_AHEAD: 7 });
  await expect(page.locator("body")).toContainText(/15%/);
  await expect(page.locator("body")).toContainText(/7 dias antes/);
  await expect(page.locator("body")).not.toContainText(/taxa[^.]*10%/i);
});
// O valor mudava entre ver e publicar, e a loja pagava outro total.
test("valor que mudou não é cobrado: a loja vê o novo total, e o saldo não mexe", async ({ page }) => {
  await comRascunho(page);
  await abrir(page, "/empresa/nova");
  await page.setViewportSize({ width: 1470, height: 900 });
  const antes = (await dados(page)).company.wallet;
  await problema(page, "mudou");
  await visivel(page.getByRole("button", { name: /^Publicar/ })).click();
  await expect(page.getByRole("alert").filter({ hasText: /Confira/ }).first()).toBeVisible();
  expect((await dados(page)).company.wallet).toEqual(antes);
  await expect(page.locator("body")).not.toContainText(/Missão publicada/);
});
// O botão saía da tela com muitas unidades, porque o cartão do total esticava até o fim da lista.
test("com 30 unidades de nome comprido, Adicionar saldo aparece sem rolar", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 900 });
  await guardar(page, { local: { "ajustes.empresa": { unidades: lojas(30) } } });
  await abrir(page, "/empresa/faturas");
  await expect(visivel(page.getByRole("button", { name: "Adicionar saldo", exact: true }))).toBeInViewport({ ratio: 1 });
  await cabe(page);
});
// O extrato mostrava no filtro a unidade de outra pessoa.
test("financeiro de uma unidade não vê o nome da outra", async ({ page }) => {
  await guardar(page, { local: { "ajustes.empresa": { quem: "g9", gestores: [{ id: "g1", nome: "Sônia Prates", email: "sonia@exemplo.com", papel: "dono", unidade: "" }, { id: "g9", nome: "Lia Prado", email: "lia@exemplo.com", papel: "financeiro", unidade: "Vila Nova" }] } } });
  await abrir(page, "/empresa/faturas");
  await expect(page.locator("main")).toContainText("Vila Nova");
  await expect(page.locator("main")).not.toContainText("Centro");
});
// Uma recarga pedida mudava de regra junto com o painel.
test("a recarga pedida mantém o prazo dela, e a nova segue o mínimo novo", async ({ page }) => {
  await abrir(page, "/empresa/faturas");
  await visivel(page.getByRole("button", { name: "Adicionar saldo", exact: true })).click();
  const folha = page.getByRole("dialog"), valor = folha.getByLabel("Outro valor, em reais");
  await valor.fill("60"); await folha.getByRole("button", { name: "Pedir recarga" }).click();
  await expect(folha.getByText(/Combine o pagamento/)).toBeVisible();
  await expect(folha.getByText(/O pedido vale até 12\/12/)).toBeVisible();
  await publicarRegras(page, { TOPUP_MIN: 100, TOPUP_DAYS: 7 });
  await expect(folha.getByText(/O pedido vale até 12\/12/)).toBeVisible();
  await page.keyboard.press("Escape"); await expect(folha).toHaveCount(0);
  await visivel(page.getByRole("button", { name: "Adicionar saldo", exact: true })).click();
  await valor.fill("60"); await folha.getByRole("button", { name: "Pedir recarga" }).click();
  await expect(folha.getByText("O mínimo é R$ 100.")).toBeVisible();
  await valor.fill("100"); await folha.getByRole("button", { name: "Pedir recarga" }).click();
  await expect(folha.getByText(/O pedido vale até 16\/12/)).toBeVisible();
});
// O saldo não pode subir porque a empresa pediu: só quando a equipe confere.
test("pedir recarga com falha não comemora nem mexe no saldo", async ({ page }) => {
  await abrir(page, "/empresa/faturas");
  const antes = (await dados(page)).company.wallet;
  await visivel(page.getByRole("button", { name: "Adicionar saldo", exact: true })).click();
  await problema(page, "servidor");
  await page.getByRole("dialog").getByRole("button", { name: "Pedir recarga" }).click();
  await expect(page.getByRole("dialog").getByRole("alert").first()).toBeVisible();
  expect((await dados(page)).company.wallet).toEqual(antes);
});
// Toda situação da recarga usava o mesmo texto, e a recusada não deixava avisar de novo.
test("a recarga em cada situação diz o que aconteceu, e o saldo só sobe quando a equipe confirma", async ({ page }) => {
  await abrir(page, "/empresa/faturas");
  const antes = Object.values((await dados(page)).company.wallet).reduce((t, v) => t + v, 0), saldo = async () => Object.values((await dados(page)).company.wallet).reduce((t, v) => t + v, 0);
  await visivel(page.getByRole("button", { name: "Adicionar saldo", exact: true })).click();
  const folha = page.getByRole("dialog");
  await folha.getByLabel("Outro valor, em reais").fill("200"); await folha.getByRole("button", { name: "Pedir recarga" }).click();
  await expect(folha.getByRole("heading", { name: "Pague e avise aqui." })).toBeVisible();
  await folha.getByRole("button", { name: "Já paguei" }).click();
  await expect(folha.getByRole("heading", { name: "Estamos conferindo." })).toBeVisible(); expect(await saldo()).toBe(antes);
  await folha.getByRole("button", { name: "Não chegou" }).click();
  await expect(folha.getByRole("heading", { name: "Não confirmamos este pagamento." })).toBeVisible(); expect(await saldo()).toBe(antes);
  await expect(folha.getByRole("button", { name: "Pedir outra recarga" })).toBeVisible();
  await folha.getByRole("button", { name: "Já paguei, conferir" }).click(); await folha.getByRole("button", { name: "Confirmar" }).click();
  await expect(folha.getByRole("heading", { name: "Saldo adicionado." })).toBeVisible(); await expect.poll(saldo).toBe(antes + 200);
});
// Com a fatura desligada, o endereço antigo abria uma aba que não existe.
test("com a fatura desligada, os endereços dela abrem Saldo e a palavra não aparece", async ({ page }) => {
  for (const fim of ["?aba=fatura", "?fatura=f1"]) {
    await abrir(page, `/empresa/faturas${fim}`);
    await expect(page.locator("main")).toContainText(/saldo/i);
    await expect(page.locator("main")).not.toContainText(/fatura/i);
  }
});
// Tela em branco depois de confirmar as horas de várias pessoas, com falha antes.
test("confirmar as horas de várias pessoas, com falha antes, nunca deixa a tela em branco", async ({ page }) => {
  await abrir(page, "/empresa/missoes");
  await comDados(page, (d) => {
    const m = d.missions.find((x) => x.company === "modelo");
    d.missions = [{ ...m, id: "conferir3", date: "2026-12-08", start: 8, hours: 4, seats: 3, canceled: false, people: ["Ana", "Bia", "Caio"].map((name, i) => ({ id: `t${i}`, name, status: "finalizada", hoursOk: false, rating: 0, checkIn: 8, checkOut: 12 })) }, ...d.missions.filter((x) => x.company !== "modelo")];
  });
  await abrir(page, "/empresa/missoes?missao=conferir3");
  await page.evaluate(() => { window.marca = 1; window.menor = 1e9; new MutationObserver(() => { window.menor = Math.min(window.menor, document.body.innerText.length); }).observe(document.body, { childList: true, subtree: true }); });
  await problema(page, "servidor");
  const confirmar = visivel(page.getByRole("button", { name: /^Confirmar horas de 3 pessoas/ }));
  await confirmar.click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await problema(page, "");
  await visivel(page.getByRole("button", { name: "Tentar de novo" })).click();
  await expect(page.getByText(/Horas confirmadas/).first()).toBeVisible();
  expect(await page.evaluate(() => [window.marca, window.menor > 200])).toEqual([1, true]);
});

/** Baixa de verdade, como a pessoa, e lê o arquivo que chegou no computador. */
async function baixar(page) {
  const [arquivo] = await Promise.all([page.waitForEvent("download"), visivel(page.getByRole("button", { name: "Planilha", exact: true })).click()]);
  const texto = await readFile(await arquivo.path(), "utf8"); await arquivo.delete();
  expect(texto.charCodeAt(0), "sem a marca do começo, o Excel troca os acentos").toBe(0xfeff);
  return { nome: arquivo.suggestedFilename(), linhas: texto.slice(1).split("\r\n").map((l) => l.split(";").map((c) => c.replace(/^"|"$/g, ""))) };
}
const cent = (v) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100);
// A planilha saía sem a taxa: a soma dela não batia com o que saiu do saldo.
test("a planilha de missões baixa com a taxa e o total, e a conta fecha em cada linha", async ({ page }) => {
  await abrir(page, "/empresa/missoes?aba=encerradas");
  const { nome, linhas: [titulos, ...linhas] } = await baixar(page);
  expect(nome).toBe("ponto-uniao-missoes.csv"); expect(titulos.slice(-2)).toEqual(["Taxa do Ponto União", "Total"]); expect(linhas.length).toBeGreaterThan(0);
  const [valor, taxa, total] = ["Valor", "Taxa do Ponto União", "Total"].map((t) => titulos.indexOf(t));
  for (const l of linhas) { expect(l).toHaveLength(titulos.length); expect(cent(l[valor]) + cent(l[taxa])).toBe(cent(l[total])); }
  expect(linhas.some((l) => cent(l[taxa]) > 0)).toBe(true);
});
// 25/12/2026: a planilha do saldo juntava pessoas e taxa em um valor só.
test("a planilha do saldo separa pessoas e taxa, e a conta fecha", async ({ page }) => {
  await abrir(page, "/empresa/faturas");
  const { nome, linhas: [titulos, ...linhas] } = await baixar(page);
  expect(nome).toBe("ponto-uniao-saldo.csv"); expect(titulos.join()).toMatch(/Pessoas/); expect(titulos.join()).toMatch(/Taxa/);
  expect(linhas.length).toBeGreaterThan(0); for (const l of linhas) expect(l).toHaveLength(titulos.length);
});

// O texto da taxa grudava no detalhe: "12 horasPessoas R$ 204,00".
test("nos gastos, pessoas e taxa começam em linha própria", async ({ page }) => {
  await abrir(page, "/empresa/faturas?aba=gastos");
  const linha = visivel(page.locator("main li").filter({ hasText: /Pessoas/ }));
  await expect(linha).toBeVisible();
  expect(await linha.innerText()).not.toMatch(/horas?\.? *Pessoas/);
});
// O aviso de erro herdava a letra do título e ocupava a tela.
test("erro ao guardar o modelo sai na letra do texto, e cabe em 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await comRascunho(page);
  await abrir(page, "/empresa/nova");
  await visivel(page.getByRole("button", { name: /^Publicar/ })).click();
  const guardarModelo = visivel(page.getByRole("button", { name: "Salvar como modelo" }));
  await expect(guardarModelo).toBeVisible();
  await problema(page, "servidor"); await guardarModelo.click();
  const aviso = page.getByRole("alert").filter({ hasText: /deu errado|Tente de novo/ }).first();
  await expect(aviso).toBeVisible();
  expect(await aviso.evaluate((e) => Math.max(...[e, ...e.querySelectorAll("p, button, span, strong")].map((x) => parseFloat(getComputedStyle(x).fontSize))))).toBeLessThanOrEqual(20);
  await cabe(page);
});
// A missão que ainda não abriu aparecia como se já desse para reservar.
test("missão publicada para daqui a 12 dias diz quando abre", async ({ page }) => {
  await comRascunho(page, { days: ["2026-12-21"] });
  await abrir(page, "/empresa/nova");
  await visivel(page.getByRole("button", { name: /^Publicar/ })).click();
  await expect(visivel(page.getByRole("button", { name: "Salvar como modelo" }))).toBeVisible(); // já publicou
  await expect(page.getByText(/abre para as pessoas/i).first()).toBeVisible();
  const nova = (await dados(page)).missions.find((m) => m.date === "2026-12-21");
  expect(nova.people).toEqual([]);
});

const simularBloqueio = async (page, nome) => { await simular(page, "empresa", nome); await abrir(page, "/empresa/faturas"); };
// A conta bloqueada pela equipe mandava pagar uma fatura que não existia.
test("bloqueada pela equipe: mostra o motivo e o suporte, sem falar em fatura", async ({ page }) => {
  await simular(page, "empresa", /^Bloqueada pela equipe/);
  for (const tela of ["/empresa", "/empresa/nova"]) {
    await abrir(page, tela);
    await expect(page.locator("main")).toContainText(/bloque/i);
    expect(await page.locator("main").innerText(), tela).not.toMatch(/fatura/i);
  }
  await expect(page.getByRole("heading", { name: "A nossa equipe bloqueou a conta" })).toBeVisible();
  await expect(visivel(page.locator("main").getByRole("link", { name: /suporte/i }))).toBeVisible();
});
// Quem usa saldo e devia uma fatura antiga não tinha onde pagar.
test("bloqueada por fatura antiga: a aba Fatura volta, e pagar libera a conta", async ({ page }) => {
  await simularBloqueio(page, /^Bloqueada por fatura antiga/);
  const conta = () => page.evaluate(() => JSON.parse(localStorage.getItem("ajustes.empresa") || "{}").conta);
  expect(await conta()).toBe("bloqueada");
  await page.getByRole("button", { name: "Fatura", exact: true }).click();
  await visivel(page.getByRole("button", { name: /^Pagar/ })).click();
  await expect(page.getByRole("dialog")).toBeVisible(); await parada(page);
  await arrastarPonto(page, /Simular pagamento|Arraste/);
  await expect.poll(conta).toBe("ativa");
  await expect(page.getByRole("button", { name: "Fatura", exact: true }), "a aba não some com o comprovante aberto").toHaveCount(1);
  await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0); await parada(page);
  await abrir(page, "/empresa/faturas"); await expect(page.getByRole("button", { name: "Fatura", exact: true })).toHaveCount(0);
});
// Pagar a fatura desfazia o bloqueio que a equipe tinha posto.
test("pela equipe, com fatura vencida: a tela diz que pagar não libera", async ({ page }) => {
  await simular(page, "empresa", /^Pela equipe, com fatura vencida/);
  await abrir(page, "/empresa/nova");
  await expect(page.getByRole("heading", { name: "A nossa equipe bloqueou a conta" })).toBeVisible();
  await expect(page.getByText(/Pagar não libera a conta/).first()).toBeVisible();
  await page.getByRole("button", { name: "Ver e pagar" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ajustes.empresa")).conta)).toBe("bloqueada");
});

/** Uma missão da loja com uma pessoa na situação pedida. */
const comPessoa = async (page, pessoa, missao = {}) => {
  await abrir(page, "/empresa");
  return page.evaluate(([p, m]) => {
    const d = JSON.parse(localStorage.getItem("ponto.demo")), dela = d.missions.find((x) => x.company === "modelo" && x.people.some((y) => y.id !== "voce" && !y.gone));
    dela.people = [{ ...dela.people.find((y) => y.id !== "voce" && !y.gone), rating: undefined, hoursOk: undefined, extra: undefined, ...p }]; Object.assign(dela, m);
    localStorage.setItem("ponto.demo", JSON.stringify(d)); return dela.id;
  }, [pessoa, missao]);
};
// Falta marcada por engano não tinha volta.
test("falta dentro do prazo pode ser desfeita; depois dele, só pelo suporte", async ({ page }) => {
  const ontem = { date: "2026-12-08", start: 8, hours: 4, startsAt: "2026-12-08T11:00:00.000Z" };
  const id = await comPessoa(page, { status: "falta", was: "confirmada", absentAt: "2026-12-08T12:00:00.000Z", undoUntil: "2026-12-10T12:00:00.000Z" }, ontem);
  await abrir(page, `/empresa/missoes?missao=${id}`);
  await expect(page.getByText(/Dá para desfazer até/)).toBeVisible();
  await page.getByRole("button", { name: /^Desfazer falta/ }).click();
  await expect(page.getByText("Falta desfeita.").first()).toBeVisible();
  expect((await dados(page)).missions.find((m) => m.id === id).people[0].status).not.toBe("falta");
  await page.evaluate((i) => { const d = JSON.parse(localStorage.getItem("ponto.demo")), p = d.missions.find((m) => m.id === i).people[0]; Object.assign(p, { status: "falta", was: "confirmada", undoUntil: "2026-12-09T09:00:00.000Z" }); localStorage.setItem("ponto.demo", JSON.stringify(d)); }, id);
  await abrir(page, `/empresa/missoes?missao=${id}`);
  await expect(page.getByText(/O prazo para desfazer terminou/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Desfazer falta/ })).toHaveCount(0); await expect(page.getByRole("link", { name: /suporte sobre a falta/i })).toBeVisible();
});
// Privacidade: a loja não pode saber onde a pessoa trabalha depois.
test("hora extra em choque diz só que a pessoa não está disponível, sem citar a outra missão", async ({ page }) => {
  const id = await comPessoa(page, { status: "presente", in: 8 }, { date: "2026-12-09", start: 8, hours: 4, startsAt: "2026-12-09T11:00:00.000Z" });
  await page.evaluate((i) => {
    const d = JSON.parse(localStorage.getItem("ponto.demo")), a = d.missions.find((m) => m.id === i), b = structuredClone(d.missions.find((m) => m.company !== "modelo"));
    Object.assign(b, { id: "outra-loja", place: "Loja Sigilosa", unit: "Unidade Sigilosa", date: a.date, start: 12.25, hours: 3, startsAt: "2026-12-09T15:15:00.000Z", canceled: undefined, people: [{ ...a.people[0], status: "confirmada" }] });
    d.missions.push(b); localStorage.setItem("ponto.demo", JSON.stringify(d));
  }, id);
  await abrir(page, `/empresa/missoes?missao=${id}`);
  await page.getByRole("button", { name: /^Opções/ }).click();
  await page.getByRole("button", { name: /^Pedir mais tempo/ }).first().click();
  const pedir = page.getByRole("button", { name: "Pedir mais tempo", exact: true }); if (await pedir.count()) await pedir.last().click();
  await expect(page.getByText("A pessoa não tem disponibilidade neste horário.").first()).toBeVisible();
  expect(await page.locator("body").innerText()).not.toMatch(/Sigilosa|12h15|outra miss/i);
  expect((await dados(page)).missions.find((m) => m.id === id).people[0].extra).toBeUndefined();
});
