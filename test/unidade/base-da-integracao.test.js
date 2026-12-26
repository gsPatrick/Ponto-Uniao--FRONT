/** A base da integração sem navegador: leitura, mudança otimista, recusa, fila, sessão e campos nulos. A API aqui é uma função. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
const aparelho = ligarAparelho(), eventos = [];
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/autonomo", replace: (p) => { eventos.push(["foi", p]); } });
for (const tipo of ["aviso", "sessao"]) window.addEventListener(tipo, (e) => { eventos.push([tipo, e.detail]); });
const { ACTIONS } = await import("../../services/live/acoes/index.js"), base = await import("../../services/live/base.js"), { link } = await import("../../services/live/ligar.js");
const { act } = await import("../../services/act.js"), fila = await import("../../lib/outbox.js"), { notify } = await import("../../lib/notify.js"), { getSnapshot } = await import("../../services/missions.js"), { workerStore } = await import("../../services/settings.js");

fila.subscribe(() => {}); // ouve a troca feita por outra aba, e o beforeEach usa isso para esvaziar
let feitos, responde;
const json = (corpo, status = 200) => new Response(status === 204 ? null : JSON.stringify(corpo), { status });
const MISSAO = { id: "m1", role: "caixa", date: "2026-12-10", start: 8, hours: 4, seats: 2, rate: 20, people: [] };
let retrato;
globalThis.fetch = async (url, { method = "GET", headers = {}, body } = {}) => {
  const caminho = String(url).replace("/api/v1", ""), pedido = `${method} ${caminho.split("?")[0]}`;
  feitos.push({ pedido, headers, corpo: body && JSON.parse(body) });
  const r = await responde?.(pedido); if (r) return r;
  if (pedido === "GET /autonomo/base") return json(retrato);
  if (pedido === "GET /regras") return json({ versao: 3, valores: { CANCEL_UNTIL: 5, ROLES: [{ id: "caixa", name: "Caixa", rate: 20 }] }, mudancas: [] });
  return json({ ok: true });
};
const pedidos = (p) => feitos.filter((f) => f.pedido === p);
const voltas = async (n = 20) => { for (let i = 0; i < n; i++) await new Promise((r) => { setImmediate(r); }); };
const abrir = async () => { getSnapshot(); await base.refresh("autonomo"); await voltas(); return getSnapshot(); };
beforeEach(() => { base.forgetAll(); localStorage.clear(); window.dispatchEvent(Object.assign(new Event("storage"), { key: "ponto.fila" })); feitos = []; eventos.length = 0; responde = null; aparelho.online = true; retrato = { conta: "c1", day: "2026-12-09", worker: { name: "Ana" }, missions: [MISSAO], regrasVersao: 3, settings: { apelido: "Ana" } }; });

ACTIONS.testeNota = { send: (id, nota) => ["POST", `/missoes/${id}/nota`, { nota }], now: (s, id, nota) => ({ ...s, missions: s.missions.map((m) => (m.id === id ? { ...m, nota } : m)) }) };
const comFila = link("testeNota", Object.assign(() => {}, { queued: true })), semFila = link("testeNota", () => {});

test("a tela espera a primeira resposta, e depois tem o retrato com o formato inteiro", async () => {
  assert.equal(getSnapshot(), null);
  const s = await abrir();
  assert.equal(s.worker.name, "Ana"); assert.deepEqual(s.paid, []); assert.equal(s.missions[0].notes, ""); assert.deepEqual(s.company.units, []);
  assert.equal(getSnapshot(), s, "o mesmo objeto enquanto nada muda");
});
test("campo nulo, faltando ou de outro tipo vira o valor neutro", async () => {
  Object.assign(retrato, { worker: null, events: null, paid: "x", missions: [null, MISSAO, { ...MISSAO, id: "m2", people: null, hours: null }, { id: "sem-data" }], settings: { apelido: null, dias: null } });
  const s = await abrir();
  assert.deepEqual([s.worker.name, s.events, s.paid, s.missions.map((m) => m.id), s.missions[1].people, s.missions[1].hours], ["", [], [], ["m1", "m2"], [], 0]);
  assert.equal(workerStore.get().apelido, ""); assert(Array.isArray(workerStore.get().dias));
});
test("a mudança aparece antes da resposta, e a recusa desfaz só ela", async () => {
  await abrir();
  responde = (p) => (p.startsWith("POST") ? json({ error: "nao-permitido", message: "Agora não." }, 422) : null);
  const p = act("testeNota", semFila, "m1", 5);
  assert.equal(getSnapshot().missions[0].nota, 5);
  await assert.rejects(p, { code: "nao-permitido", message: "Agora não." });
  assert.equal(getSnapshot().missions[0].nota, undefined);
});
test("act espera a ação que a tela chamou e não devolveu", async () => {
  await abrir();
  responde = (p) => (p.startsWith("POST") ? json({ error: "conflito", message: "Mudou." }, 409) : null);
  await assert.rejects(act("testeNota", () => { semFila("m1", 4); }), { code: "conflito" });
});
test("fora de act, a recusa vira aviso, sem erro solto", async () => {
  await abrir();
  responde = (p) => (p.startsWith("POST") ? json({ error: "conflito", message: "Mudou." }, 409) : null);
  semFila("m1", 4); await voltas(40);
  assert.deepEqual(eventos, [["aviso", "Mudou."]]);
});
test("o aviso que a tela dá no mesmo toque só sai se a API aceitar", async () => {
  await abrir();
  responde = (p) => (p.startsWith("POST") ? json({ error: "conflito", message: "Mudou." }, 409) : null);
  semFila("m1", 4); notify("Salvo."); await voltas(40); assert.deepEqual(eventos, [["aviso", "Mudou."]]); eventos.length = 0; responde = null;
  semFila("m1", 4); notify("Salvo."); assert.deepEqual(eventos, []); await voltas(40); assert.deepEqual(eventos, [["aviso", "Salvo."]]);
});
test("depois de um erro do servidor, repetir leva a mesma chave; outro pedido leva outra", async () => {
  await abrir();
  responde = (p) => (p.startsWith("POST") ? json({ error: "interno" }, 500) : null);
  await assert.rejects(act("testeNota", semFila, "m1", 5)); responde = null;
  await act("testeNota", semFila, "m1", 5); await act("testeNota", semFila, "m1", 5);
  const chaves = pedidos("POST /missoes/m1/nota").map((f) => f.headers["Idempotency-Key"]);
  assert.equal(chaves[0], chaves[1]); assert.notEqual(chaves[1], chaves[2]);
});
test("sem internet: a que vale fica na fila e na tela, e sai com a hora em que foi feita; a outra é recusada", async () => {
  await abrir(); aparelho.online = false;
  await act("testeNota", comFila, "m1", 3);
  await assert.rejects(act("testeNota", semFila, "m1", 1), /[Ii]nternet/);
  assert.equal(fila.getQueue().length, 1); assert.equal(getSnapshot().missions[0].nota, 3); assert.equal(pedidos("POST /missoes/m1/nota").length, 0);
  aparelho.online = true; assert.equal(await fila.flush(), 1); await voltas(40);
  const [f] = pedidos("POST /missoes/m1/nota"); assert.ok(f.headers["X-Feito-Em"]); assert.ok(f.headers["Idempotency-Key"]); assert.equal(fila.getQueue().length, 0);
});
test("a fila de outra conta não sai por esta", async () => {
  await abrir(); aparelho.online = false; await act("testeNota", comFila, "m1", 3); aparelho.online = true;
  retrato = { ...retrato, conta: "c2" }; await base.refresh("autonomo");
  assert.equal(fila.getQueue().length, 0); assert.equal(await fila.flush(), 0); assert.equal(pedidos("POST /missoes/m1/nota").length, 0);
  retrato = { ...retrato, conta: "c1" }; await base.refresh("autonomo"); assert.equal(await fila.flush(), 1);
});
test("sem a base e sem nada guardado, a situação é carregar; com retrato guardado, é velho", async () => {
  responde = () => json({ error: "interno" }, 500);
  await abrir(); assert.equal(base.statusNow("autonomo"), "carregar"); assert.deepEqual(getSnapshot().missions, []);
  responde = null; await base.refresh("autonomo"); assert.equal(base.statusNow("autonomo"), "");
  responde = () => json({ error: "interno" }, 500); await base.refresh("autonomo"); assert.equal(base.statusNow("autonomo"), "velho"); assert.equal(getSnapshot().missions.length, 1);
});
test("corpo vazio ou página de Wi-Fi no lugar da base não apaga o que a tela tem", async () => {
  await abrir();
  for (const corpo of ["", "<html>", "null", "[]"]) { responde = () => new Response(corpo, { status: 200 }); await base.refresh("autonomo"); assert.equal(getSnapshot().missions.length, 1, corpo); assert.equal(base.statusNow("autonomo"), "velho", corpo); }
});
test("sessão vencida: quem entrou vê o aviso, quem nunca entrou vai para a entrada, e cadastro pela metade volta para ele", async () => {
  responde = () => json({ error: "nao-entrou" }, 401);
  await base.refresh("autonomo"); assert.deepEqual(eventos, [["foi", "/entrar"]]); eventos.length = 0;
  localStorage.setItem("ponto.sessao.autonomo", "1"); await base.refresh("autonomo"); assert.deepEqual(eventos.map(([t]) => t), ["sessao"]); eventos.length = 0;
  responde = () => json({ error: "cadastro-pendente" }, 403); await base.refresh("autonomo"); assert.deepEqual(eventos, [["foi", "/cadastro"]]);
});
test("ajuste: aparece na hora, vai para o endereço dele, e a recusa volta ao que era", async () => {
  await abrir(); const antes = workerStore.get().novidades;
  workerStore.set("novidades", !antes); assert.equal(workerStore.get().novidades, !antes); await voltas(40);
  assert.deepEqual(pedidos("PATCH /conta/preferencias")[0].corpo, { novidades: !antes });
  responde = (p) => (p.startsWith("PATCH") ? json({ error: "dado-invalido", message: "Confira." }, 400) : null);
  const agora = workerStore.get().economia; workerStore.set("economia", !agora); await voltas(40);
  assert.equal(workerStore.get().economia, agora); assert.deepEqual(eventos.at(-1), ["aviso", "Confira."]);
});
test("ajuste sem internet fica guardado e vai quando ela volta", async () => {
  await abrir(); aparelho.online = false; const antes = workerStore.get().novidades;
  workerStore.set("novidades", !antes); await voltas(40); assert.equal(pedidos("PATCH /conta/preferencias").length, 0);
  aparelho.online = true; await base.refresh("autonomo"); await voltas(40);
  assert.deepEqual(pedidos("PATCH /conta/preferencias").map((f) => f.corpo), [{ novidades: !antes }]);
});
test("ação ou campo sem ligação é recusado: nunca finge que deu certo", async (t) => {
  t.mock.method(console, "error", () => {}); await abrir();
  await assert.rejects(act("x", link("aindaSemLigacao", () => "fingiu")), { code: "nao-ligado" });
  await assert.rejects(act("y", () => { workerStore.set("campoNovo", 1); }), { code: "nao-ligado" });
});
test("quem lê as duas áreas de uma vez, como o Push, não pede a base da outra nem perde a sessão desta", async () => {
  responde = (p) => (p.includes("empresa") ? json({ error: "sem-sessao", message: "Entre." }, 401) : null);
  const { companyStore } = await import("../../services/settings.js"), sair = [companyStore.subscribe(() => {}), workerStore.subscribe(() => {})]; await voltas(40); sair.forEach((f) => f());
  assert.deepEqual([pedidos("GET /empresa/base").length, pedidos("GET /autonomo/base").length > 0, eventos], [0, true, []]);
});
test("dentro das listas, nulo e faltando também viram o valor neutro, e nenhum dinheiro some", async () => {
  const item = { id: "i1", key: "i1", mission: "m1", role: "caixa", place: "Loja", date: "2026-12-01", pay: 80, hours: 4 };
  Object.assign(retrato, { paid: [null, { id: "p1", date: "2026-12-04", items: [{ ...item, pay: null, date: null }, null], total: 80 }, { id: "sem-data", items: null }], advances: [{ id: "a", date: "2026-12-02", items: null }], next: { date: "2026-12-11", items: [{ ...item, key: null }], later: null },
    holds: [{ id: "h", value: null, stage: null }], events: [null, { id: "e", title: null, at: null }], pause: { mission: null, endsAt: "2026-12-20T10:00:00.000Z" }, numeros: { pontuacao: { value: 1, isNew: false, parts: null } },
    settings: { gastos: [{ id: "g", valor: null }], contestados: [{ id: "c", itens: null, item: null }], chamados: [{ id: "x", conversa: null }], pedidos: [null] } });
  const s = await abrir(); assert.equal(s.paid.length, 1); assert.deepEqual([s.paid[0].items.length, s.paid[0].items[0].pay, s.paid[0].items[0].date, s.paid[0].total], [1, 0, "2026-12-04", 80]);
  assert.deepEqual([s.advances[0].items, s.next.items[0].key, s.next.later, s.holds[0].value, s.holds[0].stage, s.events[0].title, s.numeros.pontuacao.parts], [[], "i1", [], 0, "analise", "", []]);
  assert.deepEqual([s.pause.mission, s.pause.until], ["", "2026-12-20"], "a suspensão continua"); const t = workerStore.get(); assert.deepEqual([t.gastos[0].valor, t.contestados[0].itens, t.chamados[0].conversa, t.pedidos], [0, [], [], []]);
});
test("o complemento da área entra no retrato com a mesma limpeza, e um erro nele não derruba a tela", async () => {
  base.setMore({ autonomo: (s) => ({ ...s, missions: [...s.missions, { id: "velha", date: "2026-01-02", people: [{ id: "p", name: null }] }, null] }) });
  let s = await abrir(); assert.deepEqual([s.missions.at(-1).id, s.missions.at(-1).people[0].name, s.missions.at(-1).hours], ["velha", "", 0]);
  const calar = console.error; console.error = () => {}; base.setMore({ autonomo: () => { throw new Error("quebrou"); } }); base.redraw("autonomo"); s = getSnapshot(); console.error = calar; assert.deepEqual(s.missions.map((m) => m.id), ["m1"]); base.setMore({});
});
test("função que esta tela não conhece tem nome neutro e não serve para publicar", async () => {
  const { known, role } = await import("../../lib/missions.js"); assert.deepEqual([role("nova-em-folha").name, role("nova-em-folha").inactive, known("nova-em-folha"), known("caixa"), role("")], ["Outra função", true, false, true, undefined]);
});
test("segurança da conta: aparelhos, duas etapas, exclusão e cópia falam com a API", async () => {
  await abrir(); const c = await import("../../services/account.js");
  responde = (p) => ({ "GET /conta/sessoes": json({ itens: [{ id: "b", aparelho: null, ultimoAcesso: null, atual: false }, null, { id: "a", aparelho: "Mac", atual: true }] }), "GET /conta/excluir": json({ pendencias: [null, { id: "missao", texto: "Termine antes." }], inativada: null }) })[p];
  assert.deepEqual((await c.listSessions(workerStore)).map((s) => [s.id, s.aparelho, !!s.ultimoAcesso]), [["a", "Mac", true], ["b", "", true]]); assert.deepEqual(await c.checkExit("autonomo", workerStore), { pendencias: [{ id: "missao", texto: "Termine antes." }], inativada: null });
  await c.endSession(workerStore, "b"); await c.endOthers(workerStore); await c.setTwoSteps(workerStore, true, "senha-1234"); await c.setTwoSteps(workerStore, false, "senha-1234");
  assert.deepEqual(["DELETE /conta/sessoes/b", "DELETE /conta/sessoes", "POST /conta/duas-etapas", "DELETE /conta/duas-etapas"].map((p) => [pedidos(p).length, pedidos(p)[0].corpo]), [[1, undefined], [1, undefined], [1, { senha: "senha-1234" }], [1, { senha: "senha-1234" }]]);
  responde = (p) => (p === "POST /conta/excluir" ? json({ error: "conta-com-pendencia", message: "Falta algo.", pendencias: [{ id: "missao", texto: "Termine antes." }] }, 422) : null);
  await assert.rejects(c.deleteAccount("autonomo", workerStore, { senha: "s", confirmacao: "EXCLUIR" }), (e) => e.pendencias.length === 1);
  responde = (p) => (p === "POST /conta/excluir" ? json({ situacao: "inativada", ate: "2026-12-30" }) : null); assert.deepEqual(await c.deleteAccount("autonomo", workerStore, { senha: "s", confirmacao: "EXCLUIR" }), { situacao: "inativada", ate: "2026-12-30" });
  responde = (p) => (p === "POST /conta/excluir" ? json(null, 204) : p === "GET /conta/excluir" ? json({}) : null); assert.equal(await c.deleteAccount("autonomo", workerStore, { senha: "s", confirmacao: "EXCLUIR" }), null); await assert.rejects(c.checkExit("autonomo", workerStore), { code: "resposta-invalida" });
});
test("foto e anexo da API abrem pelo endereço do site, e o painel sabe quem está usando", async () => {
  retrato.settings.foto = "/v1/fotos/f1?area=autonomo"; retrato.missions = [{ ...MISSAO, notes: "/v1/ não é endereço" }]; const s = await abrir(); assert.deepEqual([workerStore.get().foto, s.missions[0].notes], ["/api/v1/fotos/f1?area=autonomo", "/v1/ não é endereço"]);
  window.location.pathname = "/admin"; responde = (p) => (p === "GET /equipe/eu" ? json({ id: "e1", email: "a@b.co", nome: "Ada", dono: true, foto: "/v1/fotos/f2", fotoBase: null, fotoCorte: null }) : p === "GET /conta/preferencias" ? json({}) : null);
  try { await base.refresh("admin"); const t = base.settingsNow("admin"); assert.deepEqual([t.nome, t.foto, t.fotoBase, base.accountNow("admin"), base.meNow()], ["Ada", "/api/v1/fotos/f2", null, "admin:e1", { id: "e1", dono: true }]); } finally { window.location.pathname = "/autonomo"; }
});
test("lista principal da tela que nunca chegou: a tela diz que não abriu, e tentar de novo lê outra vez", async () => {
  const { resource } = await import("../../services/live/espiar.js"), { SCREENS } = await import("../../services/live/acoes/index.js"), t = await import("../../services/trouble.js"); const LISTA = resource("/autonomo/teste-lista", { empty: [], map: (r) => r.itens }); SCREENS["/autonomo"] = [LISTA];
  try {
    let certo = false, status = 503; responde = (p) => (p === "GET /autonomo/teste-lista" ? (certo ? json({ itens: ["a"] }) : json({ error: "x" }, status)) : null);
    await abrir(); assert.equal(t.getTrouble(), "carregar"); certo = true; t.setTrouble(""); getSnapshot(); await voltas(60); assert.deepEqual([t.getTrouble(), LISTA.now()], ["", ["a"]]);
    const OUTRA = resource("/autonomo/teste-lista?b=1", { empty: [] }); SCREENS["/autonomo"] = [OUTRA]; certo = false; status = 403; getSnapshot(); await voltas(40); assert.equal(t.getTrouble(), "", "sem permissão não é falha da tela");
  } finally { delete SCREENS["/autonomo"]; }
});
test("a mesma função ouvindo duas vezes não deixa um relógio solto", async () => {
  const antes = globalThis.setInterval, feitosAgora = []; globalThis.setInterval = (...a) => { const x = antes(...a); feitosAgora.push(x); return x; };
  try { const fn = () => {}, um = base.onBase(fn), dois = base.onBase(fn); assert.equal(feitosAgora.length, 1); um(); dois(); assert(feitosAgora[0]._destroyed); } finally { globalThis.setInterval = antes; }
});
