/** Missões do autônomo com a API de verdade: toca, a API grava, recarrega e continua lá; a loja responde pela conta dela. FRENTE=f2 node test/ligado.mjs ligado/autonomo-missoes.spec.js */
import { entrar, expect, pedir, test } from "../apoio/ligado.js";
import { abrir, base, botao, foi, folha, minha, negou, outra, pessoaDe, ve } from "../apoio/gestos.js";

const LOJA = "loja-dia@exemplo.com", motivo = (page) => folha(page).getByRole("group", { name: "Motivo" }).getByRole("button").first().click();
const detalhe = async (page) => { const { m } = await minha(page); await abrir(page, `/missoes?missao=${m.id}`); return m.id; };
const vai = (page) => page.reload();
test.setTimeout(180_000);

test("confirma a presença, e a loja vê", async ({ page, browser }) => {
  await entrar(page, "faz-presenca@exemplo.com"); await abrir(page, ""); await foi(page, "POST", /presenca$/, () => botao(page, "Confirmar presença").click());
  await expect(page.getByText("Presença confirmada. A loja já sabe.").first()).toBeVisible(); await vai(page); await expect(botao(page, "Ver detalhes")).toBeVisible({ timeout: 60_000 }); await expect(page.getByRole("button", { name: "Confirmar presença" })).toHaveCount(0);
  const { m, me } = await minha(page); expect(me.status).toBe("confirmada");
  const loja = await outra(browser, LOJA, "empresa"); expect((await loja.pede("GET", `/empresa/missoes/${m.id}`)).people[0].status).toBe("confirmada"); await loja.fecha();
});
test("entrada sem código, e a saída vira informe de horários", async ({ page }) => {
  await entrar(page, "faz-manual@exemplo.com"); await abrir(page, ""); await botao(page, "Fazer check-in").click(); await botao(folha(page), "Não consegui o código").click();
  await foi(page, "POST", /entrada$/, () => botao(folha(page), "Registrar chegada sem código").click()); await vai(page); await expect(botao(page, "Encerrar missão")).toBeVisible({ timeout: 60_000 });
  const { me } = await minha(page); expect([me.status, me.manual]).toEqual(["presente", true]);
});
test("avisa o atraso, muda o aviso, e a loja vê", async ({ page, browser }) => {
  await entrar(page, "faz-atraso@exemplo.com"); const id = await detalhe(page), tempos = () => folha(page).getByRole("group", { name: "Tempo de atraso" }).getByRole("button");
  await botao(page, "Vou me atrasar").click(); await tempos().first().click(); await foi(page, "POST", /atraso$/, () => botao(folha(page), "Avisar a loja").click());
  await vai(page); await expect(ve(page.getByText(/^Você avisou que chega/))).toBeVisible({ timeout: 60_000 }); const antes = (await minha(page, id)).me.late; expect(antes).toBeGreaterThan(0);
  await botao(page, "Mudar o aviso").click(); await tempos().last().click(); await foi(page, "POST", /atraso$/, () => botao(folha(page), "Avisar a loja").click());
  const depois = (await minha(page, id)).me.late; expect(depois).toBeGreaterThan(antes);
  const loja = await outra(browser, LOJA, "empresa"); expect((await loja.pede("GET", `/empresa/missoes/${id}`)).people[0].late).toBe(depois); await loja.fecha();
});
for (const [email, ok, depois] of [["faz-negada@exemplo.com", true, "A loja confirmou que você veio"], ["faz-negada2@exemplo.com", false, "Em revisão"]]) test(`não me deixaram entrar: a loja ${ok ? "confirma" : "discorda"}, e a tela conta`, async ({ page, browser }) => {
  await entrar(page, email); const id = await detalhe(page); await botao(page, "Não me deixaram entrar").click(); await motivo(page); await folha(page).locator("textarea").fill("Falei com o segurança.");
  await foi(page, "POST", /negada$/, () => botao(folha(page), "Registrar", true).click()); await abrir(page, `/missoes?aba=minhas&missao=${id}`); await vai(page);
  await expect(ve(page.getByText("Esperando a loja.", { exact: false }))).toBeVisible({ timeout: 60_000 }); await expect(ve(page.getByText("Falei com o segurança."))).toBeVisible();
  const loja = await outra(browser, LOJA, "empresa"); await loja.pede("POST", `/empresa/missoes/${id}/pessoas/${await pessoaDe(loja, id)}/negada/resposta`, { ok }); await loja.fecha();
  await vai(page); await expect(ve(page.getByText(depois, { exact: false }))).toBeVisible({ timeout: 60_000 }); expect((await minha(page, id)).me.denied.stage).toBe(ok ? "certa" : "revisao");
});
for (const [email, quer, texto] of [["faz-extra@exemplo.com", "Quero ficar", /^Você aceitou ficar mais/], ["faz-extra2@exemplo.com", "Não quero", /^Você preferiu não ficar/]]) test(`hora extra: ${quer}. O pedido chega com a tela aberta, pelo canal ao vivo`, async ({ page, browser }) => {
  await entrar(page, email); const id = await detalhe(page), loja = await outra(browser, LOJA, "empresa"), pessoa = await pessoaDe(loja, id); await expect(page.getByRole("button", { name: quer })).toHaveCount(0);
  await loja.pede("POST", `/empresa/missoes/${id}/pessoas/${pessoa}/extra`, { hours: 1 }); await expect(botao(page, quer, true)).toBeVisible({ timeout: 30_000 }); // sem recarregar
  await foi(page, "POST", /extra\/resposta$/, () => botao(page, quer, true).click()); await vai(page); await expect(ve(page.getByText(texto))).toBeVisible({ timeout: 60_000 });
  const stage = quer === "Quero ficar" ? "aceita" : "recusada"; expect((await minha(page, id)).me.extra).toMatchObject({ hours: 1, stage }); expect((await loja.pede("GET", `/empresa/missoes/${id}`)).people[0].extra.stage).toBe(stage); await loja.fecha();
});
for (const [email, gesto, fim] of [["faz-aceita@exemplo.com", /^Aceitar R\$/, "finalizada"], ["faz-revisao@exemplo.com", "Não concordo, pedir revisão", "analise"]]) test(`a loja propõe outro horário: ${gesto}`, async ({ page, browser }) => {
  await entrar(page, email); await abrir(page, ""); await botao(page, "Informar horários").click(); await motivo(page); await foi(page, "POST", /horarios$/, () => botao(folha(page), "Enviar horários").click());
  const { m, me } = await minha(page); expect(me.issue.stage).toBe("loja"); const loja = await outra(browser, LOJA, "empresa"), pessoa = await pessoaDe(loja, m.id), [h, min] = me.issue.to.split(":").map(Number), antes = (h * 60 + min + 1380) % 1440;
  await loja.pede("POST", `/empresa/missoes/${m.id}/pessoas/${pessoa}/horas/propor`, { to: `${String(Math.floor(antes / 60)).padStart(2, "0")}:${String(antes % 60).padStart(2, "0")}`, text: "Saiu uma hora antes." });
  await abrir(page, `/missoes?aba=minhas&missao=${m.id}`); await vai(page); await expect(ve(page.getByText("Saiu uma hora antes."))).toBeVisible({ timeout: 60_000 }); expect((await minha(page, m.id)).me.issue.stage).toBe("outro");
  await foi(page, "POST", fim === "finalizada" ? /horarios\/aceitar$/ : /horarios\/revisao$/, () => botao(page, gesto).click()); const agora = await minha(page, m.id); expect(agora.me.status).toBe(fim);
  if (fim === "analise") { expect(agora.me.issue.stage).toBe("revisao"); await vai(page); await expect(ve(page.getByText(/Uma pessoa da equipe vai ouvir os dois lados/))).toBeVisible({ timeout: 60_000 }); }
  await loja.fecha();
});
test("lista: avise-me, esconder e mostrar a loja, filtros, ordem e busca", async ({ page, browser }) => {
  await entrar(page, "faz-lista@exemplo.com"); const [lotada] = (await base(page)).missions.filter((m) => m.place === "Mercado da Praça" && m.people.length === 1 && m.seats === 1).sort((a, b) => `${b.date}${b.start}`.localeCompare(`${a.date}${a.start}`)), livre = (await base(page)).missions.find((m) => m.place === "Mercado da Praça" && m.seats === 4);
  // Avise-me: grava, continua e chega quando o lugar abre.
  await abrir(page, `/missoes?missao=${lotada.id}`); await foi(page, "PUT", /avise-me\//, () => botao(page, "Avise-me se abrir").click()); await vai(page); await expect(botao(page, "Não avisar mais")).toBeVisible({ timeout: 60_000 }); expect((await base(page)).settings.aviseMe).toContain(lotada.id);
  await foi(page, "DELETE", /avise-me\//, () => botao(page, "Não avisar mais").click()); await foi(page, "PUT", /avise-me\//, () => botao(page, "Avise-me se abrir").click());
  const dono = await outra(browser, "faz-lugar@exemplo.com", "autonomo"); await dono.pede("DELETE", `/missoes/${lotada.id}/reserva`); await dono.fecha();
  await expect(ve(page.getByRole("button", { name: /^Arraste para reservar/ }))).toBeVisible({ timeout: 30_000 }); // o lugar abriu com a tela aberta
  await expect.poll(async () => JSON.stringify((await pedir(page, "GET", "/avisos", undefined, "autonomo")).corpo.itens)).toContain(lotada.id);
  // Busca, ordem e abas.
  await abrir(page, "/missoes"); const cartoes = page.locator("main li[data-id]").filter({ visible: true }), busca = ve(page.getByPlaceholder("Função, loja ou bairro"));
  await busca.fill("Mercado da Praça"); await expect(cartoes.filter({ hasNotText: "Mercado da Praça" })).toHaveCount(0); await expect(cartoes.first()).toBeVisible(); await busca.fill("nada com este nome"); await expect(ve(page.getByText(/^Nada encontrado para/))).toBeVisible(); await botao(page, "Limpar busca").click(); await expect(cartoes.first()).toBeVisible();
  for (const nome of await page.getByRole("radiogroup", { name: "Ordem das missões" }).or(page.getByRole("group", { name: "Ordem das missões" })).first().locator("label, button").allInnerTexts()) { await ve(page.locator("main").getByText(nome, { exact: true })).click(); await expect(cartoes.first()).toBeVisible(); }
  // Filtro: grava na conta e volta ligado depois de recarregar.
  await botao(page, /^Filtros/).click(); await folha(page).getByRole("group", { name: "Funções" }).getByRole("button", { name: "Reposição" }).click(); await foi(page, "PATCH", /conta\/preferencias$/, () => botao(folha(page), /^Ver \d+ miss/).click());
  await vai(page); await expect(botao(page, "Filtros, 1 ligados")).toBeVisible({ timeout: 60_000 }); expect((await base(page)).settings.funcoes).toEqual(["reposicao"]); await foi(page, "PATCH", /conta\/preferencias$/, () => botao(page, "Limpar", true).click()); await expect.poll(async () => (await base(page)).settings.funcoes).toEqual([]);
  // Esconder e mostrar a loja.
  await abrir(page, `/missoes?missao=${livre.id}`); await botao(page, "Não ver esta loja").click(); await foi(page, "PUT", /lojas-escondidas\//, () => botao(folha(page), "Não ver mais", true).click());
  await abrir(page, "/missoes"); await vai(page); await expect(cartoes.first()).toBeVisible({ timeout: 60_000 }); await expect(cartoes.filter({ hasText: "Mercado da Praça" })).toHaveCount(0);
  await botao(page, /^Filtros/).click(); await foi(page, "DELETE", /lojas-escondidas\//, () => botao(folha(page), /^Voltar a ver/).click()); expect((await base(page)).settings.lojasEscondidas).toEqual([]);
  await abrir(page, "/missoes?aba=salvas"); await expect(ve(page.getByText("Nada salvo ainda."))).toBeVisible(); await abrir(page, "/missoes?aba=minhas"); await expect(ve(page.getByText("Sua primeira missão começa aqui."))).toBeVisible();
});
// 503 de /api/avisos: a fila só pergunta se há internet; no teste, o envio de avisos fica sem chave.
test.describe("sem internet", () => { test.use({ recusas: /ERR_INTERNET_DISCONNECTED|503.*\/api\/avisos$/ });
test("sem internet: o check-in entra na fila, a tela já muda, e ele sai uma vez só", async ({ page, context }) => {
  await entrar(page, "faz-fila@exemplo.com"); await abrir(page, ""); const pedidos = []; page.on("request", (r) => { if (/\/entrada$/.test(r.url()) && r.method() === "POST") pedidos.push(r.headers()["idempotency-key"]); });
  await botao(page, "Fazer check-in").click(); await context.setOffline(true); await folha(page).locator("input").first().pressSequentially("123456");
  await expect(ve(page.getByRole("button", { name: "Fazer check-out" }))).toBeVisible({ timeout: 30_000 }); expect((await page.evaluate(() => Object.keys(localStorage).filter((k) => /fila|outbox|queue/i.test(k)).map((k) => localStorage.getItem(k)).join("")))).toContain("checkIn");
  await context.setOffline(false); await expect.poll(async () => (await minha(page)).me.status, { timeout: 60_000 }).toBe("presente"); await vai(page); await expect(botao(page, "Fazer check-out")).toBeVisible({ timeout: 60_000 });
  expect(pedidos.length).toBeGreaterThan(0); expect(new Set(pedidos).size).toBe(1); const { m } = await minha(page); expect(m.people.filter((p) => p.id === "voce")).toHaveLength(1);
});
});
test.describe("recusas de propósito", () => { test.use({ recusas: /status of 4\d\d.*(presenca|reserva|atraso)/ });
test("o lugar acabou com a tela aberta: a recusa diz o motivo", async ({ page, browser }) => {
  await entrar(page, "dia-faz@exemplo.com"); const alvo = (await base(page)).missions.find((m) => m.place === "Mercado da Praça" && m.seats === 3); await abrir(page, `/missoes?missao=${alvo.id}`); const ponto = ve(page.getByRole("button", { name: /^Arraste para reservar/ })); await expect(ponto).toBeVisible();
  await page.route("**/api/v1/eventos*", (r) => r.abort()); const loja = await outra(browser, LOJA, "empresa"); await loja.pede("DELETE", `/empresa/missoes/${alvo.id}`, {}); await loja.fecha();
  if (await ponto.isVisible()) { await ponto.focus(); await negou(page, "POST", /reserva$/, () => page.keyboard.press("Enter")); }
  await expect(ve(page.getByText(/cancelou esta missão|foi cancelada|não está mais/))).toBeVisible();
});
});
