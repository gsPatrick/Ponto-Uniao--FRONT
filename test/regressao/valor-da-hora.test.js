/** Valor da hora e regras por função, pedidos do dono em 25/12/2026. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { ME, editCompany, editData, getSnapshot, publish, reserve, resetDemo } = await import("@/services/missions");
const { publishRules, resetRules, rulesFor, rulesNow } = await import("@/services/rules");
const { addDays, today } = await import("@/lib/missions");
const { opensOn, termOf } = await import("@/lib/booking");
const { needsTraining } = await import("@/lib/worker");
const { withFee } = await import("@/lib/fee");
const { baseOf, rateNote, rateOf, readRate } = await import("@/lib/rate");

const trocar = (values) => semDemora(publishRules({ base: rulesNow().version, values, reason: "teste", password: "Senha12345", by: "Equipe" }));
/** Muda uma função só: { rate, training, rules... }. */
const funcao = (id, mais) => trocar({ ROLES: rulesNow().values.ROLES.map((r) => (r.id === id ? { ...r, ...mais } : r)) });
const pedido = (mais) => ({ roleId: "caixa", unit: "Centro", days: [addDays(today(), 2)], start: 8, hours: 4, seats: 1, prepaid: true, ...mais });
const publicar = async (mais) => { const [id] = await semDemora(publish(pedido(mais))); return getSnapshot().missions.find((m) => m.id === id); };
beforeEach(() => { parar(); aparelho.localStorage.clear(); resetRules(); resetDemo(); editCompany(() => ({ wallet: { Centro: 5000 }, moves: [] })); });

test("fixo: vale a tabela, e o que a tela mandar é ignorado", async () => assert.equal((await publicar({ rate: 35 })).rate, 20));
test("mínimo: a empresa paga mais, nunca menos, e o adicional soma por cima", async () => {
  await trocar({ RATE_KIND: "minimo", RATE_MAX: 40 });
  const m = await publicar({ rate: 25, bonus: 20 }); assert.deepEqual([m.baseRate, m.rate, m.rateKind], [25, 30, "minimo"]);
  assert.equal(getSnapshot().company.wallet.Centro, 5000 - withFee(120, 10));
  await assert.rejects(publicar({ rate: 19 }), { code: "valor-da-hora", message: /^O valor mínimo desta função é R\$\s20,00 por hora\.$/ });
  await assert.rejects(publicar({ rate: 41 }), { code: "valor-da-hora" });
});
test("sugerido: a empresa muda entre o piso e o teto; sem piso, só o que ela escrever", async () => {
  await trocar({ RATE_KIND: "sugerido", RATE_MIN: 15 });
  assert.equal((await publicar({ rate: 15.5 })).rate, 15.5); await assert.rejects(publicar({ rate: 1 }), { code: "valor-da-hora" });
  assert.equal((await publicar()).rate, 20);
});
test("o tipo muda com a tela aberta: a empresa vê o valor novo antes de pagar", async () => {
  await trocar({ RATE_KIND: "sugerido" }); const { version } = rulesNow(), visto = withFee(30 * 4, 10); await trocar({ RATE_KIND: "fixo" });
  await assert.rejects(publicar({ rate: 30, total: visto, ruleVersion: version }), { code: "regra-mudou", total: withFee(80, 10) });
  assert.equal(getSnapshot().company.wallet.Centro, 5000);
});
test("a exceção vence a geral, e mudar a geral não toca na função que tem a própria", async () => {
  await funcao("caixa", { rules: { COMPANY_FEE: 5, HOURS_MAX: 10, BOOK_AHEAD: 9, SEATS_MAX: 2 } }); await trocar({ COMPANY_FEE: 12, SEATS_MAX: 30 });
  const m = await publicar({ hours: 10 }), outra = await publicar({ roleId: "limpeza" });
  assert.deepEqual([m.taxa, outra.taxa, m.rules.SEATS_MAX, outra.rules.SEATS_MAX], [5, 12, 2, 30]); assert.equal(opensOn(m), addDays(m.date, -9));
  await assert.rejects(publicar({ seats: 3 }), { code: "dado-invalido" }); await assert.rejects(publicar({ roleId: "limpeza", hours: 10 }), { code: "dado-invalido" });
});
test("a missão publicada segue no valor e na taxa dela, e a reserva, nos prazos da função", async () => {
  await funcao("caixa", { rules: { CANCEL_UNTIL: 5 } }); const { id } = await publicar();
  editData(() => ({ pause: null })); reserve(id); await funcao("caixa", { rate: 33, rules: { CANCEL_UNTIL: 9, COMPANY_FEE: 1 } });
  const m = getSnapshot().missions.find((x) => x.id === id), eu = m.people.find((p) => p.id === ME);
  assert.deepEqual([m.rate, m.taxa, termOf(eu, "CANCEL_UNTIL", m.role), rulesFor("caixa").CANCEL_UNTIL], [20, 10, 5, 9]);
});
// 25/12/2026: ligar o curso de uma função trancava a missão que já estava publicada sem ele. Causa: a tela lia a função de agora.
test("curso ligado depois não passa a valer para a missão já publicada", async () => {
  const antes = await publicar({ roleId: "limpeza" }); await funcao("limpeza", { training: true }); const depois = await publicar({ roleId: "limpeza" });
  assert.deepEqual([needsTraining(antes, []), needsTraining(depois, [])], [false, true]);
});
test("a regra que briga com a exceção de uma função não é gravada, e o erro diz qual", async () => {
  await funcao("caixa", { rules: { HOURS_MAX: 3 } });
  await assert.rejects(trocar({ HOURS_MIN: 4 }), /Operador de caixa/); await assert.rejects(funcao("caixa", { rules: { RATE_KIND: "sugerido", RATE_MIN: 30, RATE_MAX: 20 } }), /Operador de caixa/);
  await assert.rejects(funcao("caixa", { rules: { BILLING: true } }), /Operador de caixa/);
});
test("o valor escrito aceita vírgula e ponto, e recusa o que não é dinheiro", () => {
  assert.deepEqual(["20", "20,5", "R$ 20,50", "20.55"].map(readRate), [20, 20.5, 20.5, 20.55]); for (const t of ["", "20,555", "abc", "-3"]) assert(Number.isNaN(readRate(t)), t);
  assert.equal(rateOf("caixa", 99).rate, 20);
});
test("repetir uma missão antiga avisa quando o valor mudou, e fica no que a regra de agora aceita", async () => {
  await trocar({ RATE_KIND: "minimo" }); const m = await publicar({ rate: 21, bonus: 20 }); assert.equal(baseOf(m), 21); assert.equal(rateNote("caixa", 21, 21), "");
  await funcao("caixa", { rate: 22 }); assert.match(rateNote("caixa", 21, 21), /mudou de R\$\s21,00 para R\$\s22,00/); assert.equal(rateOf("caixa", 21).rate, 22);
});
