/** Dinheiro do autônomo com a API de verdade: o mesmo dia e os mesmos totais em toda tela, planilha, meta, valor retido e "Agora não". FRENTE=f2 node test/ligado.mjs ligado/autonomo-dinheiro.spec.js */
import { readFileSync } from "node:fs";
import { entrar, expect, pedir, test } from "../apoio/ligado.js";
import { abrir, base, botao, foi, folha, outra, ve } from "../apoio/gestos.js";

const ZECA = "faz-ganhos@exemplo.com", reais = (v) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v), soma = (l, f) => Math.round(l.reduce((t, x) => t + f(x), 0) * 100) / 100;
const texto = async (page) => (await page.locator("main").filter({ visible: true }).first().innerText()).replace(/\u00a0/g, " "), dm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const baixa = async (page, gesto) => { const d = page.waitForEvent("download"); await gesto(); const x = await d; return { nome: x.suggestedFilename(), dado: readFileSync(await x.path()) }; };
test.describe.configure({ mode: "default" }); test.setTimeout(240_000);

test("o dia do Pix e os totais são os mesmos na API, no Início, em Ganhos, no Extrato, na planilha e em Documentos", async ({ page }) => {
  await entrar(page, "autonomo-comum@exemplo.com"); const b = await base(page), sexta = (await pedir(page, "GET", "/config")).corpo.regras.PAYOUT_DAY, ganhos = (await pedir(page, "GET", "/autonomo/ganhos", undefined, "autonomo")).corpo;
  const dia = b.next.date, pronto = soma(b.next.items, (i) => i.pay), pagos = [...b.paid, ...b.advances], recebido = soma(pagos, (p) => p.total);
  expect(sexta).toBe(new Date(`${dia}T12:00:00Z`).getUTCDay()); expect(b.paid.length).toBeGreaterThanOrEqual(2); for (const p of b.paid) expect(new Date(`${p.date}T12:00:00Z`).getUTCDay()).toBe(sexta); // o dia é o da regra
  expect(ganhos.next.date).toBe(dia); expect(ganhos.ready).toBe(pronto); expect(ganhos.received).toEqual({ total: recebido, n: pagos.length });
  await abrir(page, "/ganhos"); await expect.poll(() => texto(page), { timeout: 30_000 }).toContain(`R$ ${reais(recebido)}`); const resumo = await texto(page); expect(resumo).toContain(`Pix em ${dm(dia)}`); expect(resumo).toContain(`R$ ${reais(pronto)}`); expect(resumo).toContain(`${pagos.length} Pix`);
  await abrir(page, ""); await expect.poll(() => texto(page), { timeout: 30_000 }).toContain(reais(pronto)); expect(await texto(page)).toContain(dm(dia));
  await abrir(page, "/ganhos?aba=extrato"); for (const p of b.paid.slice(-2)) await expect.poll(() => texto(page)).toContain(`R$ ${reais(p.total)}`);
  const { dado } = await baixa(page, () => botao(page, "Baixar", true).click()), linhas = dado.toString("utf8").replace(/^\ufeff/, "").trim().split("\r\n").slice(1).map((l) => l.split(";")), n = (v) => Number(v.replace(/"/g, "").replace(/\./g, "").replace(",", "."));
  expect(linhas).toHaveLength(pagos.flatMap((p) => p.items).length); expect(soma(linhas, (l) => n(l[5]) - n(l[6]))).toBe(recebido);
  // Documentos conta só o que o banco confirmou; nesta conta, tudo foi confirmado. Os dias são os mesmos do Extrato.
  await abrir(page, "/documentos"); await expect.poll(() => texto(page), { timeout: 30_000 }).toContain(`${pagos.length} Pix, R$ ${reais(recebido)}`); const docs = await texto(page), ultimo = [...pagos].sort((x, y) => (x.date < y.date ? 1 : -1))[0];
  expect(docs).toContain(`Comprovante de ${dm(ultimo.date)}`); expect(docs).toContain(`R$ ${reais(ultimo.total)}`);
  await abrir(page, "/ganhos?aba=analise"); expect(await texto(page)).not.toMatch(/NaN|undefined/);
});
test("comprovante de um Pix: os valores da API, e a planilha dele", async ({ page }) => {
  await entrar(page, "autonomo-comum@exemplo.com"); const pix = (await base(page)).paid.at(-1); await abrir(page, "/ganhos?aba=extrato");
  await ve(page.locator("main li button").filter({ hasText: reais(pix.total) }).filter({ hasNotText: "Antecipado" })).click(); const t = (await folha(page).innerText()).replace(/\u00a0/g, " "); expect(t).toContain(`R$ ${reais(pix.total)}`); expect(t).toContain("Você recebeu");
  const { nome, dado } = await baixa(page, () => botao(folha(page), "Baixar em planilha").click()); expect(nome).toMatch(/^ponto-uniao-pix-\d{4}-\d\d-\d\d\.csv$/); expect(dado.toString("utf8").trim().split("\r\n").length).toBeGreaterThan(1);
});
const valorDaMeta = (t) => Number(t.match(/([\d.]+),\d\d/)[1].replace(/\./g, ""));
/** A meta que a tela mostra: a API guarda só o que a pessoa mudou, e o começo vem do front. */
const folhaDaMeta = async (page) => { const l = ve(page.locator("dl > div").filter({ hasText: /^Meta/ }).locator("dd")); await expect(l).toHaveText(/\d,\d\d/); return l.innerText(); };
test("meta e ocultar valores", async ({ page }) => {
  await entrar(page, ZECA); await abrir(page, "/ganhos"); const antes = valorDaMeta(await folhaDaMeta(page)); await botao(page, "Mudar meta").click(); await botao(folha(page), /^Mais R\$/).click(); await foi(page, "PATCH", /conta\/preferencias$/, () => botao(folha(page), "Salvar meta").click());
  await page.reload(); await expect.poll(() => folhaDaMeta(page), { timeout: 60_000 }).toContain(reais(antes + 50)); expect((await base(page)).settings.meta).toBe(antes + 50);
  await botao(page, "Ocultar valores").click(); await expect(ve(page.getByText("R$ •••"))).toBeVisible(); expect(await texto(page)).not.toMatch(/R\$ \d/); await botao(page, "Mostrar valores").click(); await expect(page.getByText("R$ •••")).toHaveCount(0);
});
test("\"Agora não\" na avaliação continua depois de recarregar e em outro aparelho, e a nota ainda pode ser dada", async ({ page, browser }) => {
  await entrar(page, ZECA); await abrir(page, ""); const feitas = async () => (await base(page)).missions.filter((m) => m.people.some((p) => p.id === "voce" && p.storeRating === 0)).map((m) => m.id);
  await expect(ve(page.getByText("Como foi trabalhar nessa loja?"))).toBeVisible({ timeout: 60_000 }); expect(await feitas()).toEqual([]);
  await foi(page, "POST", /avaliacao-loja$/, () => botao(page, "Agora não").click()); const [id] = await feitas(); expect(id).toBeTruthy(); await page.reload(); await expect(ve(page.locator("h1"))).toBeVisible({ timeout: 60_000 }); expect(await feitas()).toEqual([id]);
  const celular = await outra(browser, ZECA, "autonomo"); await abrir(celular.page, ""); const la = (await base(celular.page)).missions.find((m) => m.id === id).people.find((p) => p.id === "voce"); expect(la.storeRating).toBe(0); await celular.fecha();
  await abrir(page, `/missoes?aba=minhas&missao=${id}`); const f = ve(page.locator("form").filter({ has: page.getByRole("button", { name: "Enviar avaliação" }) })); await f.getByRole("button", { name: /^4 / }).click(); await f.locator("textarea").fill("Tudo organizado."); await foi(page, "POST", /avaliacao-loja$/, () => f.getByRole("button", { name: "Enviar avaliação" }).click());
  await page.reload(); await expect(ve(page.getByText("Sua nota para a loja: 4 de 5."))).toBeVisible({ timeout: 60_000 });
});
test("valor retido: a pessoa vê o motivo, contesta, e a liberação volta para o Pix", async ({ page, browser }) => {
  await entrar(page, ZECA); const eq = await outra(browser, "equipe@exemplo.com", "admin"), eu = (await eq.pede("GET", "/equipe/contas?area=autonomo&busca=Zeca")).itens[0].id, livre = (await base(page)).next.items[0];
  const g = (await eq.pede("GET", `/equipe/dinheiro/ganhos?conta=${eu}`)).itens.find((i) => i.mission === livre.mission), r = await eq.pede("POST", `/equipe/dinheiro/ganhos/${g.ganho}/reter`, { motivo: "O check-in foi feito longe da loja." });
  await abrir(page, "/ganhos?aba=extrato"); await ve(page.locator("section").filter({ has: page.getByRole("heading", { name: "Retidos para análise" }) }).locator("li button")).click(); await expect(folha(page).getByText("O check-in foi feito longe da loja.")).toBeVisible();
  await folha(page).locator("textarea").fill("Eu estava na porta da loja."); await foi(page, "POST", /retidos\/.*\/contestar$/, () => botao(folha(page), "Contestar", true).click()); await page.reload(); await abrir(page, "/ganhos"); await expect(botao(page, "Acompanhar")).toBeVisible({ timeout: 60_000 });
  expect((await base(page)).holds[0]).toMatchObject({ stage: "contestado", text: "Eu estava na porta da loja." }); await eq.pede("POST", `/equipe/dinheiro/retidos/${r.id}/liberar`); await expect(page.getByRole("button", { name: "Acompanhar" })).toHaveCount(0, { timeout: 30_000 }); await eq.fecha();
});
