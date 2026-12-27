/** A área da empresa ligada à API, sem navegador: o pedido exato de cada ação, a fila sem internet e o que completa o retrato. A API aqui é uma função. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
const aparelho = ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/empresa", replace: () => {} });
const base = await import("../../services/live/base.js"), { forgetPeeks } = await import("../../services/live/espiar.js"), m = await import("../../services/missions.js"), c = await import("../../services/company.js"), d = await import("../../services/billing.js");
const { act } = await import("../../services/act.js"), fila = await import("../../lib/outbox.js"), { companyStore } = await import("../../services/settings.js"), { ACTIONS } = await import("../../services/live/acoes/index.js");
fila.subscribe(() => {});

const json = (corpo, status = 200) => new Response(status === 204 ? null : JSON.stringify(corpo), { status });
const PESSOA = { id: "p1", name: "Caio", status: "finalizada", hoursOk: false, in: 8, out: 12 };
const missao = (id, date, mais) => ({ id, role: "caixa", company: "modelo", unit: "u1", date, start: 8, hours: 4, seats: 2, rate: 20, people: [PESSOA], ...mais });
let feitos, responde, retrato;
globalThis.fetch = async (url, { method = "GET", headers = {}, body } = {}) => {
  const caminho = String(url).replace("/api/v1", ""), pedido = `${method} ${caminho.split("?")[0]}`;
  feitos.push({ pedido, caminho, headers, corpo: typeof body === "string" ? JSON.parse(body) : body });
  const r = await responde?.(pedido, caminho); if (r) return r;
  if (pedido === "GET /empresa/base") return json(retrato);
  if (pedido === "GET /regras") return json({ versao: 3, valores: { ROLES: [{ id: "caixa", name: "Caixa", rate: 20 }] }, mudancas: [] });
  if (/^GET \/empresa\/pessoas\/p\d$/.test(pedido)) return json({ id: "p", favorite: pedido.endsWith("p2"), blocked: false });
  if (method === "GET") return json({ itens: [], proximo: null, total: 0 });
  return json({ ok: true });
};
const voltas = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise((r) => { setImmediate(r); }); };
const abrir = async (onde = "/empresa") => { window.location.pathname = onde; m.getSnapshot(); await base.refresh("empresa"); await voltas(); return m.getSnapshot(); };
const escritas = () => feitos.filter((f) => !f.pedido.startsWith("GET"));
beforeEach(() => {
  base.forgetAll(); forgetPeeks(); localStorage.clear(); window.dispatchEvent(Object.assign(new Event("storage"), { key: "ponto.fila" })); feitos = []; responde = null; Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
  retrato = { conta: "c1", versao: `${Math.random()}`, day: "2026-12-26", company: { name: "Loja", units: [], managers: [], favorites: ["p2"], blocked: [], wallet: { u1: 10 }, moves: [], invoices: [] }, missions: [missao("m1", "2026-12-20")], events: [],
    settings: { quem: "g1", nome: "Loja", gestores: [{ id: "g1", nome: "Rosa", email: "r@x.com", papel: "dono", unidade: "" }], unidades: [{ id: "u1", nome: "Centro" }], modelos: [{ id: "mo1", roleId: "caixa" }] } };
});

const FOLHA = { roleId: "caixa", unit: "u1", days: ["2026-12-30"], start: 8, hours: 4, seats: 1, notes: "", needs: null, perks: [], bonus: 0 };
/** [ação, argumentos da tela, pedido, corpo]. O corpo é conferido contra a API de verdade em test/ligado/empresa.spec.js. */
const PEDIDOS = [
  [m.publish, [{ ...FOLHA, rate: 0, total: 90, ruleVersion: 3, by: "Rosa", address: "Rua", prepaid: true }], "POST /empresa/missoes", { ...FOLHA, total: 90, ruleVersion: 3 }],
  [m.publish, [{ ...FOLHA, rate: 25, total: 90 }], "POST /empresa/missoes", { ...FOLHA, rate: 25, total: 90 }],
  [m.editDetails, ["m1", { seats: 3, notes: "Oi" }], "PATCH /empresa/missoes/m1", { seats: 3, notes: "Oi" }], [m.cancelMission, ["m1", "Chuva"], "DELETE /empresa/missoes/m1", { motivo: "Chuva" }],
  [m.confirmHours, ["m1", "p1"], "POST /empresa/missoes/m1/pessoas/p1/horas/confirmar"], [m.fillHours, ["m1", "p1", "08:00", "12:00"], "POST /empresa/missoes/m1/pessoas/p1/horas/informar", { from: "08:00", to: "12:00" }],
  [m.fillHours, ["m1", "p1", "08:00", "07:00", "2026-12-21"], "POST /empresa/missoes/m1/pessoas/p1/horas/informar", { from: "08:00", to: "07:00", outDay: "2026-12-21" }],
  [m.proposeHours, ["m1", "p1", "08:00", "11:00", "Saiu antes"], "POST /empresa/missoes/m1/pessoas/p1/horas/propor", { from: "08:00", to: "11:00", text: "Saiu antes" }], [m.storeDisagrees, ["m1", "11:00", "p1"], "POST /empresa/missoes/m1/pessoas/p1/horas/propor", { to: "11:00", text: "" }],
  [m.settleIssue, ["m1", "p1"], "POST /empresa/missoes/m1/pessoas/p1/horarios/aceitar"], [m.markAbsent, ["m1", "p1"], "POST /empresa/missoes/m1/pessoas/p1/falta"], [m.undoAbsent, ["m1", "p1"], "DELETE /empresa/missoes/m1/pessoas/p1/falta"],
  [m.letIn, ["m1", "p1"], "POST /empresa/missoes/m1/pessoas/p1/entrada"], [m.letOut, ["m1", "p1"], "POST /empresa/missoes/m1/pessoas/p1/saida"], [m.offerExtra, ["m1", "p1", 1.5], "POST /empresa/missoes/m1/pessoas/p1/extra", { hours: 1.5 }],
  [m.answerDenied, ["m1", "p1", false], "POST /empresa/missoes/m1/pessoas/p1/negada/resposta", { ok: false }], [m.ratePerson, ["m1", "p1", 5], "POST /empresa/missoes/m1/pessoas/p1/avaliacao", { stars: 5, text: "" }],
  [m.toggleFavorite, ["p1"], "PUT /empresa/favoritos/p1"], [m.toggleFavorite, ["p2"], "DELETE /empresa/favoritos/p2"], [m.toggleBlock, ["p1"], "PUT /empresa/bloqueados/p1"],
  [c.saveUnit, [{ nome: "Sul", cep: "", endereco: "Rua 1, 2", chegada: "" }], "POST /empresa/unidades", { nome: "Sul", cep: "", endereco: "Rua 1, 2", chegada: "" }], [c.saveUnit, [{ id: "u1", nome: "Sul", cep: "01001-000", endereco: "Rua 1, 2", chegada: "", foto: "x" }], "PATCH /empresa/unidades/u1", { nome: "Sul", cep: "01001-000", endereco: "Rua 1, 2", chegada: "" }],
  [c.removeUnit, ["u1"], "DELETE /empresa/unidades/u1"], [c.inviteManager, [{ id: "", nome: "Ana", email: "a@x.com", papel: "gerente", unidade: "" }], "POST /empresa/gestores", { nome: "Ana", email: "a@x.com", papel: "gerente", unidade: "" }], [c.resendInvite, ["g2"], "POST /empresa/gestores/g2/convite"],
  [c.saveManager, [{ id: "g2", nome: "Ana", email: "a@x.com", papel: "gerente", unidade: "" }], "PATCH /empresa/gestores/g2", { nome: "Ana", papel: "gerente", unidade: "" }], [c.saveManager, [{ id: "g2", nome: "Ana", email: "b@x.com", papel: "gerente", unidade: "", convite: true }], "PATCH /empresa/gestores/g2", { nome: "Ana", email: "b@x.com", papel: "gerente", unidade: "" }],
  [c.removeManager, ["g2", true, ""], "DELETE /empresa/gestores/g2", {}], [c.removeManager, ["g2", undefined, "s3nha"], "DELETE /empresa/gestores/g2", { senha: "s3nha" }], [c.leaveCompany, ["s3nha"], "DELETE /empresa/gestores/g1", { senha: "s3nha" }], [c.savePayMode, ["saldo"], "PATCH /empresa/cobranca", { modo: "saldo" }],
  [d.chargeBill, ["f1", "pix", {}], "POST /empresa/faturas/f1/cobranca", { metodo: "pix" }], [d.informPaid, [{ id: "c1" }, true], "PUT /empresa/cobrancas/c1/informada"], [d.informPaid, [{ id: "c1" }, false], "DELETE /empresa/cobrancas/c1/informada"],
  [d.chargeTopUp, ["u1", 500], "POST /empresa/saldo/recargas", { unit: "u1", value: 500, method: "pix" }], [d.informTopUp, ["r1", true], "PUT /empresa/saldo/recargas/r1/informada"], [d.informTopUp, ["r1", false], "DELETE /empresa/saldo/recargas/r1/informada"], [d.cancelTopUp, ["r1"], "DELETE /empresa/saldo/recargas/r1"],
  [d.contest, [{ bill: "f1", item: { id: "i1", pay: 9 }, motivo: "horas", texto: "x" }], "POST /empresa/contestacoes", { bill: "f1", item: "i1", motivo: "horas", texto: "x" }], [d.withdrawContest, ["d1"], "DELETE /empresa/contestacoes/d1"],
  [d.requestClose, ["s3nha"], "POST /empresa/encerramento", { senha: "s3nha", confirmacao: "ENCERRAR" }], [d.giveUpClose, [], "DELETE /empresa/encerramento"],
];
for (const [acao, args, pedido, corpo] of PEDIDOS) test(`${pedido} ${corpo ? Object.keys(corpo).join(",") : ""}: um pedido, com o corpo certo e chave de repetição`, async () => {
  await abrir(); await act("x", acao, ...args); const [um, ...mais] = escritas();
  assert.equal(um.pedido, pedido); assert.deepEqual(um.corpo ?? undefined, corpo); assert(um.headers["Idempotency-Key"]); assert.deepEqual(mais, []);
});
test("campos da conta e da cobrança: cada um vai para o endereço dele; modelo novo e apagado viram um pedido cada", async () => {
  await abrir(); companyStore.save({ nome: "Loja Nova" }); companyStore.save({ limite: "5000" }); await voltas();
  companyStore.save({ modelos: [{ id: 1, roleId: "caixa", start: 8, seen: 20, rate: 0 }, ...companyStore.get().modelos] }); await voltas(60); companyStore.save({ modelos: [] }); await voltas(60);
  assert.deepEqual(escritas().map((f) => [f.pedido, f.corpo ?? null]), [["PATCH /empresa", { nome: "Loja Nova" }], ["PATCH /empresa/cobranca", { limite: "5000" }], ["POST /empresa/modelos", { roleId: "caixa", start: 8 }], ["DELETE /empresa/modelos/mo1", null]]);
});
test("a tela recebe de volta o que usa: ids da missão, convite novo e o encerramento com a lista do que falta", async () => {
  await abrir(); responde = (p) => ({ "POST /empresa/missoes": json({ ids: ["n1", "n2"], batch: "b" }, 201), "PATCH /empresa/gestores/g2": json({ id: "g2", nome: "Ana", link: "http://x/convite?g=t" }), "POST /empresa/encerramento": json({ situacao: "pedido" }, 201) })[p];
  assert.deepEqual(await m.publish(FOLHA), ["n1", "n2"]); assert.deepEqual(await c.saveManager({ id: "g2", nome: "Ana", papel: "gerente", convite: true }), { id: "g2", nome: "Ana", novo: true }); assert.deepEqual(await d.requestClose("x"), { situacao: "pedido", pendencias: [] });
});
test("resposta vazia ou estranha não derruba nenhuma ação", async () => {
  for (const corpo of [null, {}, []]) for (const [acao, args, pedido] of PEDIDOS) {
    if (/gestores$|convite$|gestores\/g2$/.test(pedido) && !pedido.startsWith("DELETE")) continue; // sem o gestor na resposta não há o que mostrar: a tela diz que não deu certo
    await abrir(); responde = (p) => (p.startsWith("GET") ? null : json(corpo)); await assert.doesNotReject(act("x", acao, ...args), `${pedido} com ${JSON.stringify(corpo)}`);
  }
});
const FILA = PEDIDOS.filter(([a]) => a.queued);
test("sem internet, a equipe da missão muda na tela, espera na fila e sai uma vez só, com a hora em que foi feita", async () => {
  assert(FILA.length > 12);
  for (const [acao, args, pedido, corpo] of FILA) {
    localStorage.clear(); window.dispatchEvent(Object.assign(new Event("storage"), { key: "ponto.fila" })); feitos = []; const antes = JSON.stringify(await abrir());
    navigator.onLine || assert.fail(); Object.defineProperty(navigator, "onLine", { value: false, configurable: true }); await act("x", acao, ...args);
    assert.notEqual(JSON.stringify(m.getSnapshot()), antes, `${pedido}: a tela não mudou`); assert.deepEqual(escritas(), []);
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true }); await fila.flush(); await voltas(60);
    assert.deepEqual(escritas().map((f) => [f.pedido, f.corpo ?? undefined]), [[pedido, corpo]]); assert(escritas()[0].headers["X-Feito-Em"]); assert.equal(fila.getQueue().length, 0);
  }
});
test("favoritar e desfavoritar sem internet termina como começou", async () => {
  await abrir(); Object.defineProperty(navigator, "onLine", { value: false, configurable: true }); await m.toggleFavorite("p1"); await m.toggleFavorite("p1"); assert.deepEqual(m.getSnapshot().company.favorites, ["p2"]);
  const servidor = new Set(["p2"]); responde = (p) => { const [metodo, url] = p.split(" "), id = url.split("/").at(-1); if (url === "/empresa/pessoas/p1") return json({ favorite: servidor.has("p1") }); if (!url.startsWith("/empresa/favoritos")) return null; if (metodo === "PUT") servidor.add(id); else servidor.delete(id); retrato = { ...retrato, versao: `${Math.random()}`, company: { ...retrato.company, favorites: [...servidor] } }; return json({}); };
  Object.defineProperty(navigator, "onLine", { value: true, configurable: true }); await fila.flush(); await voltas(80); assert.deepEqual([...servidor], ["p2"]);
  const ligadas = await Promise.all([m.toggleFavorite("p1"), m.toggleFavorite("p1"), m.toggleFavorite("p1")]); assert.equal(ligadas.length, 3); assert.deepEqual([...servidor], ["p2", "p1"], "três toques seguidos com internet");
});
test("favoritar sem resposta e tentar de novo não desfaz o que a API já fez", async () => {
  await abrir(); let caiu = false; const feito = new Set();
  responde = (p) => { if (p === "GET /empresa/pessoas/p1") return json({ favorite: feito.has("p1") }); if (!p.endsWith("favoritos/p1")) return null; if (p.startsWith("PUT")) feito.add("p1"); else feito.delete("p1"); if (!caiu) { caiu = true; return json({}, 503); } return json({}); };
  await assert.rejects(act("x", m.toggleFavorite, "p1")); await act("x", m.toggleFavorite, "p1"); assert.deepEqual([...feito], ["p1"]);
});
test("missão antiga e distante, e o extrato inteiro, completam o retrato só onde a tela mostra tudo", async () => {
  responde = (p, url) => (p === "GET /empresa/missoes" ? json({ itens: url.includes("encerradas") ? [missao("velha", "2026-01-05"), missao("m1", "2026-12-20", { seats: 99 }), null, { id: "sem-data" }] : [missao("longe", "2027-02-10")], proximo: null }) : p === "GET /empresa/saldo" ? json({ itens: [{ id: "v1", value: 5 }], proximo: null }) : null);
  const ids = async (onde) => { await abrir(onde); await voltas(60); return m.getSnapshot().missions.map((x) => x.id); };
  assert.deepEqual(await ids("/empresa"), ["m1", "longe"]); assert.deepEqual(await ids("/empresa/missoes"), ["m1", "longe", "velha"]); assert.equal(m.getSnapshot().missions[0].seats, 2, "a da base é a mais nova"); assert.equal(m.getSnapshot().company.moves.length, 0);
  await ids("/empresa/faturas"); assert.deepEqual(m.getSnapshot().company.moves.map((v) => v.id), ["v1"]);
});
// 26/12/2026: o cadastro pedia as missões de uma loja que ainda não existe, e a API recusava a cada leitura.
test("no cadastro, na entrada e em Baixar, nenhuma missão é pedida", async () => {
  await abrir(); for (const onde of ["/empresa/cadastro", "/empresa/entrar", "/empresa/baixar"]) { feitos = []; forgetPeeks(); window.location.pathname = onde; base.redraw("empresa"); await voltas(); assert(!feitos.some((f) => f.pedido === "GET /empresa/missoes"), onde); }
});
test("gerente não pede o extrato, que a API recusaria", async () => {
  retrato.settings.gestores[0].papel = "gerente"; await abrir("/empresa/faturas"); await voltas(60); assert(!feitos.some((f) => f.pedido === "GET /empresa/saldo"));
});
test("em Publicar, contar quem atende não faz um pedido por pessoa; no perfil, vem a pessoa inteira", async () => {
  responde = (p) => (p === "GET /empresa/pessoas" ? json({ itens: [{ id: "p1", name: "Caio", rating: 4.5, done: 7, trainings: ["caixa"], presence: 90 }], proximo: null }) : p === "GET /empresa/pessoas/p1" ? json({ id: "p1", name: "Caio Lima", rating: 4.6, done: 7, here: 3, trainings: [], reviews: [{ id: "a" }], reviewsTotal: 1 }) : null);
  await abrir("/empresa/nova"); m.personCard("p1", "Caio"); await voltas(); assert.deepEqual([m.personCard("p1", "Caio").rating, m.personCard("p9", "Nina").done], [4.5, 0]); assert(!feitos.some((f) => /pessoas\/p/.test(f.pedido)));
  await abrir("/empresa/missoes"); assert.deepEqual(m.personCard("p1", "Caio").reviews, []); await voltas(); assert.equal(m.personCard("p1", "Caio").here, 3);
});
test("o endereço do convite vem à parte, vazio até chegar, e o novo nunca aparece com o de antes", async () => {
  await abrir("/empresa/conta"); let n = 0; responde = (p) => (p === "GET /empresa/gestores/g2/convite" ? json({ link: `https://site/convite?g=cod${++n}` }) : null);
  assert.equal(c.inviteLink("g2", "dia1"), ""); await voltas(); assert.equal(c.inviteLink("g2", "dia1"), "/convite?g=cod1"); assert.equal(c.inviteLink("g2", "dia2"), ""); await voltas(); assert.equal(c.inviteLink("g2", "dia2"), "/convite?g=cod2");
  responde = () => json({ link: null }); c.inviteLink("g3", "x"); await voltas(); assert.equal(c.inviteLink("g3", "x"), ""); assert(!JSON.stringify({ ...localStorage }).includes("cod"));
});
test("ação só da demonstração continua recusada com a API", async () => { await abrir(); for (const n of ["finishClose", "payBill", "topUp"]) assert.equal(ACTIONS[n], undefined); await assert.rejects(d.finishClose(), { code: "nao-ligado" }); });
