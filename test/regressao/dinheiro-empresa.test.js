/** Dinheiro da empresa na demonstração: recarga, taxa, gastos e convite. Cada teste conta o erro que voltaria. */
import "../apoio/atalho.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { phaseOf, topUpRule, topUps } = await import("@/lib/topup");
const { costRows, costSum } = await import("@/lib/costs");
const { moveSheet, partsText, unitName } = await import("@/lib/bills");
const DAY = 864e5, at = (days) => new Date(Date.now() + days * DAY).toISOString();
const ask = (extra) => ({ id: "r", unit: "Centro", valor: 500, situacao: "aberta", criadaEm: at(-1), venceEm: at(2), informadaEm: null, ...extra });

// 25/12/2026: a recarga informada sumia da tela cinco dias depois, como um boleto. A empresa não sabia se devia pagar de novo.
test("quem disse que pagou continua em conferência, mesmo com o prazo vencido", () => {
  const said = ask({ informadaEm: at(-60), criadaEm: at(-61), venceEm: at(-58) });
  assert.equal(phaseOf(said), "conferencia"); assert.equal(topUps([said]).length, 1);
});
test("cada recarga cai em uma situação só, com os mesmos nomes da API", () => {
  const all = [ask(), ask({ informadaEm: at(0) }), ask({ situacao: "paga", recebido: 500 }), ask({ situacao: "paga", recebido: 480 }), ask({ situacao: "recusada", informadaEm: at(0) }), ask({ venceEm: at(-1) }), ask({ situacao: "cancelada" })];
  assert.deepEqual(all.map(phaseOf), ["aguardando", "conferencia", "confirmada", "diferente", "recusada", "vencida", "cancelada"]);
});
// 25/12/2026: o mínimo e a chave ficavam presos aos valores de quando o arquivo abriu.
test("o pedido novo usa a regra que recebeu, e falta de chave não trava a recarga", () => {
  const X = { TOPUP_MIN: 50, TOPUP_MAX: 1000, TOPUP_DAYS: 3, PAY_TO: { chave: "", titular: "", banco: "", instrucao: "" } };
  assert.deepEqual(topUpRule(X), { min: 50, max: 1000, days: 3, payTo: null });
  assert.deepEqual(topUpRule({ ...X, TOPUP_MIN: 100, PAY_TO: { ...X.PAY_TO, chave: "pix@exemplo.com" } }).payTo.chave, "pix@exemplo.com");
});
test("pessoas mais taxa dá o total do movimento, para a saída e para o estorno", () => {
  assert.match(partsText({ value: 237.6, fee: 21.6 }), /216,00.*21,60/); assert.match(partsText({ value: -83.96, fee: -7.63 }), /76,33.*7,63/); assert.equal(partsText({ value: 500 }), "");
});
test("a planilha do saldo separa pessoas e taxa, e nenhum nome vira fórmula", () => {
  const [head, line] = moveSheet([{ id: "1", unit: "Centro", kind: "missao", value: -110, fee: -10, at: "2026-12-20T10:00", text: "Missão publicada", by: "=1+1" }], [{ id: "Centro", nome: "Centro" }]).split(/\r?\n/);
  assert.match(head, /Quem fez;Pessoas;Taxa do Ponto União;Valor$/); assert.equal(head.split(";").length, line.split(";").length); assert.doesNotMatch(line, /"=1/);
});
test("sem missão trabalhada, os gastos dão zero e nada quebra", () => { assert.deepEqual(costSum(costRows([])), { pay: 0, fee: 0, total: 0, hours: 0, open: 0 }); });

// 25/12/2026: a empresa bloqueada pela equipe lia "pague as faturas vencidas". Causa: o texto era fixo em cada tela, e nada dizia quem bloqueou.
const { FREE, blockedAs, blockedWhy, freesNow } = await import("@/lib/blocked"), { shownBills } = await import("@/lib/bills");
const DAY_NOW = "2026-12-25", AUTO = "Há fatura vencida sem pagamento.", bill = { id: "f1", month: -1, total: 80, status: "Em aberto", vencimento: "2026-12-01", items: [] };
const SETTLED = [[], [{ ...bill, status: "Paga" }], [{ ...bill, vencimento: "2026-12-30" }]];
test("bloqueada por dívida: lê para pagar a fatura antiga, mesmo com a fatura desligada", () => {
  const owes = blockedWhy([bill], blockedAs("divida", AUTO), DAY_NOW); assert.equal(owes.debt, true); assert.match(owes.text, /pague as faturas vencidas/); assert.equal(owes.go[0], "/empresa/faturas?aba=fatura");
  assert.equal(shownBills([bill], DAY_NOW).length, 1);
  for (const l of SETTLED) { assert.doesNotMatch(blockedWhy(l, blockedAs("divida", AUTO), DAY_NOW).text, /fatura|Motivo/); assert.deepEqual(shownBills(l, DAY_NOW), []); }
});
test("bloqueada pela equipe: lê o motivo e o suporte, e a fatura vencida vem à parte, sem prometer que pagar libera", () => {
  const s = blockedAs("equipe", "Endereço em análise"), text = "A conta está bloqueada. Motivo: Endereço em análise. Para voltar a publicar, fale com o suporte.";
  for (const l of SETTLED) { const w = blockedWhy(l, s, DAY_NOW); assert.deepEqual([w.debt, w.late, w.text], [false, false, text]); assert.match(w.go[0], /topico=ajuda/); }
  const both = blockedWhy([bill], s, DAY_NOW); assert.deepEqual([both.debt, both.late, both.text], [false, true, `${text} Também há fatura vencida em aberto.`]); assert.match(both.go[0], /topico=ajuda/);
});
// 25/12/2026: pagar a última fatura vencida soltava também o bloqueio feito pela equipe.
test("pagar solta a dívida, e nunca o bloqueio da equipe, nem com o mesmo motivo ou sem saber a origem", () => {
  assert.equal(freesNow([bill], blockedAs("divida"), DAY_NOW), false, "ainda deve");
  for (const l of SETTLED) { assert.equal(freesNow(l, blockedAs("divida", AUTO), DAY_NOW), true); for (const o of ["equipe", "", undefined]) assert.equal(freesNow(l, blockedAs(o, AUTO), DAY_NOW), false); }
  assert.equal(freesNow([], { ...FREE }, DAY_NOW), false);
});
// 25/12/2026: desativar e reativar a empresa apagava o bloqueio que a equipe tinha feito.
test("empresa bloqueada, desativada e reativada volta bloqueada; a dívida paga no meio não volta", async () => {
  const { pauseShop, resumeShop } = await import("@/lib/blocked"), LATE = [bill], PAID = SETTLED[1];
  const back = (s, invoices) => { const off = pauseShop(s, "Documentos vencidos"); assert.deepEqual([off.conta, off.contaMotivo], ["desativada", "Documentos vencidos"]); const on = resumeShop(off, invoices, DAY_NOW); assert.equal(on.bloqueioGuardado, null); return [on.conta, on.contaOrigem, on.contaMotivo]; };
  for (const l of [LATE, PAID]) assert.deepEqual(back(blockedAs("equipe", "Endereço em análise"), l), ["bloqueada", "equipe", "Endereço em análise"]);
  assert.deepEqual(back(blockedAs("divida", AUTO), LATE), ["bloqueada", "divida", AUTO]); assert.deepEqual(back(blockedAs("divida", AUTO), PAID), ["ativa", "", ""]); assert.deepEqual(back({ ...FREE }, LATE), ["ativa", "", ""]);
});

// 26/12/2026: com a API, a unidade removida aparecia pelo número interno no extrato, em Gastos e nas missões antigas.
test("unidade removida continua com o nome no extrato, em Gastos e nas missões de antes", async () => {
  (await import("../apoio/aparelho.js")).ligarAparelho();
  const { companyStore } = await import("@/services/settings"), { ownMissions } = await import("@/lib/company"), units = [{ id: "u1", nome: "Centro" }];
  companyStore.save({ unidadesAntigas: [{ id: "u2", nome: "Vila" }] });
  assert.deepEqual(["u1", "u2"].map(unitName(units)), ["Centro", "Vila"]);
  assert.deepEqual(ownMissions([{ id: "m", company: "modelo", unit: "u2", date: "2026-12-01", start: 8, hours: 4, people: [] }], units).map((m) => [m.unit, m.unitId]), [["Vila", "u2"]]);
});
