/** Missões, casos, atendimento e Início com a API ligada, sem navegador: o que a tela lê e o que cada ação manda. */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/missoes", replace: () => {} });
const base = await import("../../services/live/base.js"), m = await import("../../services/admin/missoes.js"), a = await import("../../services/admin/atendimento.js"), c = await import("../../services/admin/cadastros.js"), d = await import("../../services/admin/dinheiro.js"), { homeOf } = await import("../../services/admin/home.js"), { agendaOf } = await import("../../lib/admin/agenda.js");
const mandados = [], json = (corpo, status = 200) => new Response(JSON.stringify(corpo), { status }), voltas = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => { setImmediate(r); }); };
const MISSAO = { id: "m1", role: "caixa", name: "Operador de caixa", date: "2026-12-26", start: 9, hours: 4, rate: 20, taxa: 10 }, CASO = { id: "h1", participacao: "pp1", desde: "2026-12-25T10:00:00.000Z", person: { id: "p1", name: "Ana Paiva" }, place: "Mercado", unit: "Centro", mission: MISSAO };
const GET = {
  "/equipe/missoes": { itens: [{ ...MISSAO, state: "agora", seats: 3, reservadas: 2, chegaram: 1, empresa: { id: "e1", nome: "Mercado" }, unidade: { id: "u1", nome: "Centro" }, semCheckin: [{ conta: "p2", nome: "Davi", minutos: 25 }], equipe: [{ caso: "h9", conta: "p1", nome: "Ana", status: "presente" }, { caso: "h2", conta: "p2", nome: "Davi", status: "confirmada" }], publicadaEm: "2026-12-20T10:00:00.000Z", ultimaReservaEm: null, cancelamento: null }] },
  "/equipe/missoes/horas": { itens: [{ ...CASO, caso: { from: "09:00", to: "13:00", hours: 4, text: "Cheguei", offer: { to: "12:00", hours: 3 } } }] },
  "/equipe/missoes/negadas": { itens: [{ ...CASO, id: "n1", caso: null, faltasRecentes: 2, suspensaoPrevista: { horas: 168, dias: 7 } }] },
  "/equipe/missoes/faltas": { itens: [{ ...CASO, id: "f1", vez: 1, marcadaEm: "2026-12-25T10:00:00.000Z", suspensao: null, justificativa: null }] },
  "/equipe/missoes/faltas/f1": { id: "f1", valorDoLugar: 88, saldo: null, outraSuspensao: null },
  "/equipe/pedidos": { itens: [{ id: "q1", grupo: "seguro", assunto: "Acidente", texto: "Caí", situacao: "enviado", chegou: "2026-12-25T10:30", esperaDesde: "2026-12-25T13:30:00.000Z", atualizadoEm: null, conversa: null, de: { id: "p1", nome: "Ana Paiva", situacao: "ativa" } }] },
  "/equipe/avaliacoes": { itens: [{ id: "v1", quem: "pessoa", pessoa: "Ana Paiva", loja: "Mercado", motivo: "Não foi assim", em: "2026-12-25T10:00:00.000Z", nota: { stars: 2, text: "Tarde" }, media: { nota: 4.1, quantas: 9, semEsta: { nota: 4.4, quantas: 8 } }, ...MISSAO, id2: 1 }] },
  "/equipe/filas": { filas: { cadastros: { quantos: 3 }, recargas: { quantos: 2, total: 550 } } }, "/equipe/agenda": { itens: [{ id: "recargas", fila: "recargas", quando: "hoje", quantos: 2, nomes: ["Mercado"], mais: 1, total: 550, alertas: 0, prazo: null, desde: "2026-12-26T10:00:00.000Z" }, { fila: "fila-nova", quantos: 9 }] },
};
globalThis.fetch = async (url, { method = "GET", body } = {}) => {
  const caminho = String(url).replace("/api/v1", "").split("?")[0];
  if (method !== "GET") { mandados.push([method, caminho, body ? JSON.parse(body) : null]); return json({ feitas: ["k1"], falhas: [{ id: "k2", motivo: "etapa", texto: "Já mudou." }], canceladas: [], naoDeu: [] }); }
  if (caminho === "/acesso/eu") return json({ email: "admin@exemplo.com", nome: "Rui", situacao: "ativa" });
  return json(GET[caminho] ?? { itens: [], total: 0, proximo: null });
};
before(async () => { base.forgetAll(); await base.refresh("admin"); }); after(() => base.forgetAll());
const lido = async (ler) => { ler(); await voltas(); return ler(); };

test("missão: quem não chegou vem primeiro, e a história só conta o que a API sabe", async () => {
  const [x] = await lido(m.missoesNow); await lido(m.casosNow); const gente = m.peopleOf(x);
  assert.deepEqual(gente.map((p) => [p.nome, p.status, p.minutos]), [["Davi", "atrasada", 25], ["Ana", "trabalhando", undefined]]);
  const h = m.historyOf(x, gente); assert.ok(h.some((e) => e.title === "A loja publicou")); assert.ok(!h.some((e) => /reservado/.test(e.title)), "sem a hora da reserva, a linha não aparece");
});
test("casos: os dois lados com horário inteiro, e a falta prevista é a da API", async () => {
  const r = await lido(m.casosNow); assert.deepEqual([r.horas[0].caso.offer.from, r.horas[0].caso.offer.to, r.horas[0].caso.offer.text], ["09:00", "12:00", ""]);
  assert.deepEqual([r.negadas[0].vez, r.negadas[0].pausa, r.negadas[0].caso.text], [3, 7, ""]);
  const f = (await lido(m.faltasNow))[0]; void f.cobra; await voltas(); assert.deepEqual([m.faltasNow()[0].cobra, m.faltasNow()[0].saldo], [88, null]);
});
test("atendimento: caixa certa, e a média é a conta da API", async () => {
  const [p] = await lido(a.requestsNow); assert.deepEqual([p.tipoDaCaixa, p.nome, p.conversa, p.data], ["acidente", "Ana Paiva", [], "2026-12-25T10:30"]);
  const [n] = await lido(a.notesNow); assert.deepEqual(a.averages(n), { antes: 4.1, quantas: 9, depois: 4.4 }); assert.equal(n.feito, undefined);
});
test("Início: filas e agenda são as da API; fila que a tela não conhece não aparece", async () => {
  const h = await lido(() => homeOf("comum", {})); void h.itens; void h.caixa; await voltas(); const k = homeOf("comum", {});
  assert.deepEqual([k.filas.cadastros.quantos, k.filas.recargas.total], [3, 550]); assert.deepEqual(agendaOf(k.itens, new Date("2026-12-26T12:00:00Z")).map((l) => [l.fila, l.quantos, l.total, l.names]), [["recargas", 2, 550, ["Mercado"]]]);
  assert.equal(k.caixa.naoESeu, 0); assert.equal(k.semana.proximo, null);
});
test("o que cada ação manda para a API", async () => {
  mandados.length = 0; await m.decideHours("h1", "outro", " Conferido  ", "09:00", "12:30"); await m.decideHours("h1", "loja", "Conferido", "09:00", "12:00"); await m.decideExcuse("s1", "aceitar", "Tem atestado"); await m.undoAbsence("f1", "A loja errou");
  await a.replyRequest("q1", "", [{ id: "x1" }]); await a.decideReview("q2", false, "Não seguiu as regras"); await a.closeRequest("q1");
  assert.deepEqual(await a.moveShirts(["k1", "k2", "k1"], "separada"), { feitas: ["k1"], falhas: ["k2"] });
  await c.approveSignup("c1"); await c.decideAlert("a1", { decisao: "limpar", nota: "Conferi", aceitar: true, funcoes: ["caixa"] }); await c.decideAlert("a2", { decisao: "bloquear", nota: "Montagem", aceitar: true, funcoes: ["caixa"] });
  assert.deepEqual(mandados, [
    ["POST", "/equipe/missoes/horas/h1/decisao", { decisao: "outro", motivo: "Conferido", from: "09:00", to: "12:30" }], ["POST", "/equipe/missoes/horas/h1/decisao", { decisao: "loja", motivo: "Conferido" }], ["POST", "/equipe/missoes/suspensoes/s1/decisao", { decisao: "aceitar", motivo: "Tem atestado" }], ["POST", "/equipe/missoes/faltas/f1/desfazer", { motivo: "A loja errou" }],
    ["POST", "/equipe/pedidos/q1/mensagens", { anexos: ["x1"] }], ["POST", "/equipe/revisoes/q2/decisao", { aceita: false, resposta: "Não seguiu as regras", encerrar: true }], ["PATCH", "/equipe/pedidos/q1", { situacao: "encerrado" }], ["POST", "/equipe/camisetas/etapa", { camisetas: ["k1", "k2"], estado: "separada" }],
    ["POST", "/equipe/cadastros/c1/decisao", { decisao: "aprovar" }], ["POST", "/equipe/alertas/a1/decisao", { decisao: "limpar", nota: "Conferi", aceitar: true, funcoes: ["caixa"] }], ["POST", "/equipe/alertas/a2/decisao", { decisao: "bloquear", nota: "Montagem" }],
  ]);
  assert.ok(d.confirmTopUp);
});
