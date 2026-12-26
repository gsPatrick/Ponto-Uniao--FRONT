/**
 * Cada ação do autônomo com toda resposta que a API pode dar: a tela diz o que houve, guarda o que a pessoa escreveu e, quando a API aceita, termina.
 * node test/navegador.mjs --com-api respostas/autonomo-acoes.spec.js
 */
import { fingirApi, recusa, SEM_REDE, TODAS } from "../apoio/api-de-mentira.js";
import { abrir, AGORA, cru, expect } from "../apoio/tela.js";

const test = cru.extend({ page: async ({ page }, usar) => {
  const erros = []; page.on("pageerror", (e) => erros.push(e.message));
  await page.clock.install({ time: new Date(AGORA) }); await usar(page);
  expect(erros, "a página deu erro").toEqual([]);
} });
const QUEBROU = /undefined|NaN|\[object|Invalid Date|Algo saiu do lugar/;
const ve = (l) => l.filter({ visible: true }).first(), botao = (p, name, exact) => ve(p.getByRole("button", { name, exact })), folha = (page) => page.getByRole("dialog").last();
const PDF = { name: "papel.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") };
/** Sai da folha e entra na de sessão vencida: tem o teste dela em base.spec.js. Vazia com 200 é aceite sem corpo. */
const FORA = new Set(["nao-entrou", "vazia"]);
const primeiro = (f, grupo) => f.getByRole("group", { name: grupo }).getByRole("button").first().click();

/** A missão reservada do retrato, em outro momento do dia. Agora são 10h de 9 de dezembro. */
const minha = (dia, inicio, eu, extra = {}) => (b) => { const m = b.missions.find((x) => x.people.some((p) => p.id === "voce" && p.status === "reservada")); Object.assign(m, { date: dia, start: inicio, startsAt: new Date(Date.parse(`${dia}T00:00:00-03:00`) + inicio * 36e5).toISOString(), ...extra }); Object.assign(m.people.find((p) => p.id === "voce"), eu); };
const HOJE = "2026-12-09", inicio = async (page, name) => { await abrir(page, "/autonomo"); if (name) await botao(page, name).click(); }, digitar = async (page) => { const c = folha(page).locator("input").first(); await expect(c).toHaveValue("", { timeout: 3000 }); await c.pressSequentially("123456"); };
const FEITA = (b) => b.missions.find((m) => m.people.some((p) => p.id === "voce" && p.status === "finalizada"));
const valor = (b) => { const m = FEITA(b); return { id: "v1", key: "v1", mission: m.id, role: m.role, place: m.place, date: m.date, pay: 80, hours: 4 }; };

/** pedido: o que a ação manda. proprias: as recusas que só este endereço dá. preparar: até o botão de enviar. enviar: o gesto. guardado: o que não pode sumir. */
const ACOES = [
  { nome: "reservar", pedido: "POST /missoes/:id/reserva", proprias: [["vagas", "As vagas acabaram."], ["horario-ocupado", "Você já tem missão neste horário."], ["regra-mudou", "A regra mudou."], ["requisitos", "Falta um curso."], ["suspensa", "Suas reservas estão suspensas."], ["fale-com-suporte", "Fale com o suporte."]],
    preparar: async (page, b) => { const m = b.missions.find((x) => !x.people.length && !x.canceled); await abrir(page, `/autonomo/missoes?missao=${m.id}`); }, enviar: async (page) => { await ve(page.getByRole("button", { name: /^Arraste para reservar/ })).focus(); await page.keyboard.press("Enter"); } },
  { nome: "cancelar a reserva", pedido: "DELETE /missoes/:id/reserva", proprias: [["cancelar-tarde", "Não dá mais para cancelar."], ["ja-comecou", "A missão já começou."]], base: (b) => { b.missions.find((x) => x.people.some((p) => p.id === "voce" && p.status === "reservada")).date = "2026-12-14"; },
    preparar: async (page, b) => { await abrir(page, `/autonomo/missoes?aba=minhas&missao=${b.missions.find((x) => x.people.some((p) => p.id === "voce" && p.status === "reservada")).id}`); await botao(page, "Cancelar reserva").click(); }, enviar: (page) => botao(page, "Sim, cancelar").click() },
  { nome: "anotar gasto", pedido: "POST /autonomo/gastos", preparar: async (page) => { await abrir(page, "/autonomo/ganhos?aba=gastos"); await botao(page, "Anotar gasto").click(); await folha(page).getByLabel("Valor").fill("8,50"); await primeiro(folha(page), "Tipo de gasto"); await folha(page).getByLabel("Descrição, se quiser").fill("ônibus"); },
    enviar: (page) => botao(folha(page), "Salvar", true).click(), guardado: (page) => expect(folha(page).getByLabel("Descrição, se quiser")).toHaveValue("ônibus") },
  { nome: "trocar a chave Pix", pedido: "PUT /autonomo/pix", noCampo: ["senha-incorreta"], proprias: [["chave-de-outro", "Esta chave é de outra pessoa."], ["chave-invalida", "Confira a chave."]], preparar: async (page) => { await abrir(page, "/autonomo/ganhos"); await botao(page, "Trocar", true).click(); await folha(page).locator("form input").first().fill("pessoa@exemplo.com"); await folha(page).getByLabel("Sua senha", { exact: true }).fill("senha-de-teste-1"); },
    enviar: (page) => botao(folha(page), "Salvar", true).click(), guardado: (page) => expect(folha(page).locator("form input").first()).toHaveValue("pessoa@exemplo.com") },
  { nome: "antecipar", pedido: "POST /autonomo/antecipacoes", proprias: [["regra-mudou", "O custo mudou."], ["valor-retido", "Um valor ficou em análise."], ["sem-pix", "Cadastre a chave Pix."]], preparar: async (page) => { await abrir(page, "/autonomo/ganhos"); await botao(page, "Antecipar", true).click(); },
    enviar: async (page) => { await folha(page).getByRole("button", { name: /^Arraste para antecipar/ }).focus(); await page.keyboard.press("Enter"); } },
  { nome: "contestar um valor", pedido: "POST /autonomo/contestacoes", preparar: async (page) => { await abrir(page, "/autonomo/ganhos?aba=extrato"); await botao(page, "Contestar um valor").click(); await folha(page).getByRole("radio").first().dispatchEvent("click"); await primeiro(folha(page), "Motivo"); await folha(page).locator("textarea").fill("Faltou uma hora."); },
    enviar: (page) => botao(folha(page), "Enviar", true).click(), guardado: (page) => expect(folha(page).locator("textarea")).toHaveValue("Faltou uma hora.") },
  { nome: "salvar o perfil", pedido: "PATCH /autonomo/perfil", preparar: async (page) => { await abrir(page, "/autonomo/perfil"); await botao(page, /^(Preencher|Editar)$/).click(); await folha(page).locator("textarea").first().fill("Trabalho com caixa."); },
    enviar: (page) => botao(folha(page), "Salvar", true).click(), guardado: (page) => expect(folha(page).locator("textarea").first()).toHaveValue("Trabalho com caixa.") },
  { nome: "trocar o e-mail", pedido: "POST /conta/contato", noCampo: ["senha-incorreta"], proprias: [["email-em-uso", "Este e-mail já tem conta."]], preparar: async (page) => { await abrir(page, "/autonomo/perfil"); await botao(page, /^E-mail/).click(); await folha(page).locator('input[type="email"]').fill("outra@exemplo.com"); await folha(page).getByLabel("Sua senha", { exact: true }).fill("senha-de-teste-1"); },
    enviar: (page) => botao(folha(page), "Continuar").click(), guardado: (page) => expect(folha(page).locator('input[type="email"]')).toHaveValue("outra@exemplo.com") },
  { nome: "pedir a camiseta", pedido: "POST /autonomo/camiseta", preparar: async (page) => { await abrir(page, "/autonomo/camiseta"); await botao(page, "M", true).click(); }, enviar: (page) => botao(page, "Pedir camiseta").click(), guardado: (page) => expect(botao(page, "M", true)).toHaveAttribute("aria-pressed", "true") },
  { nome: "pedir ajuda", pedido: "POST /suporte/pedidos", preparar: async (page) => { await page.goto("/autonomo/configuracoes?topico=ajuda"); await botao(page, /^Falar com o suporte/).click(); await botao(folha(page), "Pagamento").click(); await folha(page).getByRole("textbox").fill("O Pix não chegou na conta."); },
    enviar: (page) => botao(folha(page), "Enviar", true).click(), guardado: (page) => expect(folha(page).getByRole("textbox")).toHaveValue("O Pix não chegou na conta.") },
  { nome: "pedido da LGPD", pedido: "POST /lgpd/pedidos", preparar: async (page) => { await abrir(page, "/autonomo/documentos?aba=lgpd"); await botao(page, "Fazer um pedido").click(); await primeiro(folha(page), "Tipo de pedido"); }, enviar: (page) => botao(folha(page), "Registrar pedido").click() },
  { nome: "justificar a falta", fila: true, pedido: "PUT /autonomo/suspensao/justificativa", base: (b) => { b.pause = { id: "s1", mission: "", kind: "falta", on: "2026-12-08", until: "2026-12-12", endsAt: "2026-12-12T03:00:00.000Z", hours: 72, appeal: null, denied: false, ruleVersion: 1 }; }, preparar: async (page) => { await abrir(page, "/autonomo/pausa"); await botao(page, "Justificar falta").click(); await primeiro(folha(page), "Motivo"); await folha(page).locator("textarea").fill("Sem ônibus."); },
    enviar: (page) => botao(folha(page), "Enviar", true).click(), guardado: (page) => expect(folha(page).locator("textarea")).toHaveValue("Sem ônibus.") },
  { nome: "enviar documento", pedido: "POST /documentos/:doc/confirmar", base: (b) => { for (const k of Object.keys(b.settings.documentos)) b.settings.documentos[k] = "falta"; b.settings.docPedido = null; }, antes: (api) => { api.quando("POST /documentos/:doc", { status: 201, corpo: { id: "a1", metodo: "PUT", enviarPara: "/v1/arquivos/a1", maximoMb: 10 } }); api.quando("PUT /arquivos/:id", { corpo: {} }); },
    preparar: async (page) => { await abrir(page, "/autonomo/documentos"); await ve(page.locator("main li button")).click(); }, enviar: (page) => folha(page).locator('input[type="file"]').setInputFiles(PDF) },
  // Início: do aviso de presença à nota da loja. As que esperam a internet têm "fila".
  { nome: "confirmar presença", fila: true, pedido: "POST /missoes/:id/presenca", proprias: [["cedo-demais", "Ainda não abriu."], ["perdeu-o-prazo", "O prazo passou."]], base: minha(HOJE, 16, {}), preparar: (page) => inicio(page), enviar: (page) => botao(page, "Confirmar presença").click() },
  { nome: "conferir o código", pedido: "POST /missoes/:id/codigo", noCampo: ["codigo"], proprias: [["codigo", "Este código não é desta missão."]], base: minha(HOJE, 10.25, { status: "confirmada" }), preparar: (page) => inicio(page, "Fazer check-in"), enviar: digitar },
  { nome: "check-in", pedido: "POST /missoes/:id/entrada", proprias: [["cedo-demais", "O check-in ainda não abriu."]], semRede: false, base: minha(HOJE, 10.25, { status: "confirmada" }), antes: (api) => api.quando("POST /missoes/:id/codigo", { status: 204 }), preparar: (page) => inicio(page, "Fazer check-in"), enviar: digitar },
  { nome: "check-in sem código", pedido: "POST /missoes/:id/entrada", semRede: false, base: minha(HOJE, 10.25, { status: "confirmada" }), preparar: async (page) => { await inicio(page, "Fazer check-in"); await botao(folha(page), "Não consegui o código").click(); }, enviar: (page) => botao(folha(page), "Registrar chegada sem código").click() },
  { nome: "check-out", pedido: "POST /missoes/:id/saida", semRede: false, base: minha(HOJE, 6, { status: "presente", in: 6 }), antes: (api) => api.quando("POST /missoes/:id/codigo", { status: 204 }), preparar: (page) => inicio(page, "Fazer check-out"), enviar: digitar },
  { nome: "avisar atraso", fila: true, pedido: "POST /missoes/:id/atraso", base: minha(HOJE, 10.25, { status: "confirmada" }), preparar: async (page) => { await inicio(page, "Vou me atrasar"); await primeiro(folha(page), "Tempo de atraso"); }, enviar: (page) => botao(folha(page), "Avisar a loja").click() },
  { nome: "não me deixaram entrar", fila: true, pedido: "POST /missoes/:id/negada", base: minha(HOJE, 10.25, { status: "confirmada" }), preparar: async (page) => { await inicio(page, "Não me deixaram entrar"); await primeiro(folha(page), "Motivo"); await folha(page).locator("textarea").fill("Falei com a Sônia."); }, enviar: (page) => botao(folha(page), /Registrar|Enviar/).click(), guardado: (page) => expect(folha(page).locator("textarea")).toHaveValue("Falei com a Sônia.") },
  { nome: "responder à hora extra", fila: true, pedido: "POST /missoes/:id/extra/resposta", base: minha(HOJE, 8, { status: "presente", in: 8, extra: { hours: 1, stage: "pedida", on: HOJE } }), preparar: (page) => inicio(page), enviar: (page) => botao(page, "Quero ficar").click() },
  { nome: "informar horários", fila: true, pedido: "POST /missoes/:id/horarios", proprias: [["fora-do-prazo", "O prazo para informar passou."]], base: minha("2026-12-08", 8, { status: "presente", in: 8 }), preparar: async (page) => { await inicio(page, "Informar horários"); await primeiro(folha(page), "Motivo"); }, enviar: (page) => botao(folha(page), "Enviar horários").click() },
  // Ganhos e Missões: o que faltava.
  { nome: "contestar valor retido", fila: true, fica: true, pedido: "POST /autonomo/retidos/:id/contestar", base: (b) => { b.holds = [{ id: "r1", role: "caixa", place: "Mercado Modelo", date: "2026-12-05", value: 80, stage: "analise", reason: "Horário em conferência.", on: "2026-12-07" }]; }, preparar: async (page) => { await abrir(page, "/autonomo/ganhos?aba=extrato"); await ve(page.locator("section").filter({ has: page.getByRole("heading", { name: "Retidos para análise" }) }).locator("li button")).click(); await folha(page).locator("textarea").fill("Trabalhei as quatro horas."); }, enviar: (page) => botao(folha(page), "Contestar", true).click(), guardado: (page) => expect(folha(page).locator("textarea")).toHaveValue("Trabalhei as quatro horas.") },
  { nome: "retirar contestação", pedido: "DELETE /autonomo/contestacoes/:id", base: (b) => { b.settings.contestados = [{ id: "c1", itens: [], item: valor(b), motivo: "Faltou hora", texto: "Fiz quatro horas.", data: "2026-12-08", situacao: "analise", resposta: "" }]; }, preparar: (page) => abrir(page, "/autonomo/ganhos?aba=extrato"), enviar: (page) => botao(page, "Retirar", true).click() },
  { nome: "apagar gasto", pedido: "DELETE /autonomo/gastos/:id", base: (b) => { b.settings.gastos = [{ id: "g1", tipo: "transporte", valor: 8.5, data: "2026-12-08", nota: "Ônibus" }]; }, preparar: async (page) => { await abrir(page, "/autonomo/ganhos?aba=gastos"); await ve(page.locator("main li button").filter({ hasText: "Ônibus" })).click(); }, enviar: (page) => botao(folha(page), "Apagar gasto").click() },
  { nome: "esconder a loja", pedido: "PUT /autonomo/lojas-escondidas/:id", preparar: async (page, b) => { const m = b.missions.find((x) => !x.people.length && !x.canceled); await abrir(page, `/autonomo/missoes?missao=${m.id}`); await botao(page, "Não ver esta loja").click(); }, enviar: (page) => botao(folha(page), "Não ver mais", true).click() },
  { nome: "avise-me", pedido: "PUT /autonomo/avise-me/:id", base: (b) => { const m = b.missions.find((x) => !x.people.length && !x.canceled); m.seats = 1; m.people = [{ id: "x9", name: "", status: "reservada", hoursOk: false, rating: 0 }]; b.lotada = m.id; }, preparar: async (page, b) => { await abrir(page, `/autonomo/missoes?missao=${b.lotada}`); }, enviar: (page) => botao(page, "Avise-me se abrir").click() },
];
for (const a of ACOES) test(`${a.nome}: toda recusa aparece com motivo, e o que foi escrito fica`, async ({ page }) => {
  test.setTimeout(240_000);
  // Quem deve o aceite dos termos não chega a botão nenhum: aqui a pessoa já aceitou.
  const api = await fingirApi(page); api.base((b) => { b.settings.aceite = b.settings.termos.versao; a.base?.(b); }); a.antes?.(api);
  const respostas = [...Object.entries(TODAS).filter(([n]) => !FORA.has(n) && !((a.fila || a.semRede === false) && n === "sem rede")), ...(a.proprias ?? []).map(([c, m]) => [c, recusa(c, 422, m)])], ruins = [];
  await a.preparar(page, api.agora());
  for (const [nome, resposta] of respostas) {
    api.quando(a.pedido, resposta);
    const antes = api.pedidos(a.pedido).length;
    const saiu = () => expect.poll(() => api.pedidos(a.pedido).length, { timeout: 1500 }).toBeGreaterThan(antes).then(() => true, () => false);
    for (let i = 0; i < 4; i++) { await a.enviar(page).catch(() => {}); if (await saiu()) break; } // depois de um 429, o botão espera
    if (api.pedidos(a.pedido).length === antes) { ruins.push(`${nome}: o pedido não saiu. Na tela: ${(await page.locator("body").innerText()).slice(-500)}`); break; }
    const aviso = ve(page.getByRole("alert").filter({ hasText: /\S/ }));
    if (!(await aviso.waitFor({ timeout: 4000 }).then(() => true, () => false))) { ruins.push(`${nome}: nenhum aviso`); continue; }
    const t = await page.locator("body").innerText(); if (QUEBROU.test(t)) ruins.push(`${nome}: ${t.match(QUEBROU)[0]}`);
    if (resposta.status === 422 && !t.includes(resposta.corpo.message)) ruins.push(`${nome}: o motivo da API não apareceu`);
    await a.guardado?.(page).catch(() => ruins.push(`${nome}: o que foi escrito sumiu`));
  }
  expect(ruins).toEqual([]);
  if (!a.fila) return;
  // Esta espera a internet: a folha fecha, e o pedido sai sozinho quando a rede volta.
  api.quando(a.pedido, SEM_REDE); await a.enviar(page); if (a.fica) await expect(folha(page)).toContainText("Trabalhei as quatro horas."); else await expect(page.getByRole("dialog")).toHaveCount(0); // a do valor retido continua aberta, já com a contestação
  const antes = api.pedidos(a.pedido).length; api.quando(a.pedido, { corpo: {} }); await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => api.pedidos(a.pedido).length, { timeout: 30_000 }).toBeGreaterThan(antes);
});
