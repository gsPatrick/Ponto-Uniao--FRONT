/** Reserva, confirmação, suspensão e limite de seguidas: erros que já apareceram e a troca de regra no meio. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { andar, parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { answerExtra, ME, editData, futureBookings, getSnapshot, markAbsent, pauseEnd, pauseOf, reserve, resetDemo, subscribe, teamCancelBookings } = await import("@/services/missions");
const { publishRules, resetRules, rulesNow } = await import("@/services/rules");
const { available, reviewOf } = await import("@/lib/worker");
const { workerStore } = await import("@/services/settings");
const { opensOn, rowLimit, termOf } = await import("@/lib/booking");
const { addDays, today } = await import("@/lib/missions");

const H = 36e5;
const trocar = (values) => semDemora(publishRules({ base: rulesNow().version, values, reason: "teste", password: "Senha12345", by: "Equipe" }));
/** Começa daqui a `dias`, às 14h. O relógio do teste está em 10h. */
const missao = (id, dias, mais) => ({ id, role: "reposicao", company: "outra", place: "Loja", unit: "Centro", km: 1, date: addDays(today(), dias), start: 14, hours: 4, seats: 2, rate: 20, code: "1", people: [], ...mais });
const eu = (status, mais) => ({ id: ME, name: "Eu", status, hoursOk: false, rating: 0, ...mais });
const por = (...missions) => editData(() => ({ missions, pause: null, events: [] }));
const minha = (id) => getSnapshot().missions.find((m) => m.id === id).people.find((p) => p.id === ME);
/** Deixa o relógio da tela rodar uma vez: é ele que tira quem não confirmou. */
const passar = (ms) => { const sair = subscribe(() => {}); andar(ms); andar(20000); sair(); };
beforeEach(() => { parar(); aparelho.localStorage.clear(); resetRules(); resetDemo(); });

test("a reserva guarda a regra do dia, e a nova da mesma pessoa segue a regra nova", async () => {
  por(missao("a", 1), missao("b", 3)); reserve("a"); await trocar({ CONFIRM_UNTIL: 6, CANCEL_UNTIL: 5 }); reserve("b");
  assert.deepEqual(["a", "b"].map((id) => termOf(minha(id), "CONFIRM_UNTIL")), [2, 6]); assert.deepEqual(["a", "b"].map((id) => termOf(minha(id), "CANCEL_UNTIL")), [2, 5]);
});
// 25/12/2026: trocar o prazo de confirmar tirava o lugar de quem ainda estava no prazo que aceitou. Causa: a varredura lia a regra de agora.
test("trocar o prazo de confirmar não tira o lugar de quem já reservou", async () => {
  por(missao("a", 0, { people: [eu("reservada")] })); await trocar({ CONFIRM_UNTIL: 5 }); passar(0);
  assert.equal(minha("a")?.status, "reservada"); assert.equal(pauseOf(getSnapshot()), null);
});
// 25/12/2026: a suspensão terminava na virada do dia. Causa: guardava só a data.
test("quem não confirma fica 24 horas exatas suspenso, contadas do fim do prazo, sem falta", () => {
  por(missao("a", 0, { people: [eu("reservada")] })); const fim = Date.now() + 2 * H; passar(3 * H);
  const pause = pauseOf(getSnapshot()); assert.equal(pause.kind, "sem-confirmar"); assert(Math.abs(pauseEnd(pause) - (fim + 24 * H)) < 1000); assert.deepEqual(getSnapshot().missions[0].lost, [ME]);
});
test("com a suspensão por não confirmar em 0, a pessoa só perde o lugar", async () => {
  await trocar({ PAUSE_UNCONFIRMED: 0 }); por(missao("a", 0, { people: [eu("reservada", { ruleVersion: 2 })] })); passar(3 * H);
  assert.deepEqual(getSnapshot().missions[0].lost, [ME]); assert.equal(pauseOf(getSnapshot()), null);
});
test("a falta pune pela regra da reserva, e a suspensão em andamento não muda com a regra", async () => {
  por(missao("a", 0, { company: "modelo", start: 9, people: [eu("confirmada")] })); await trocar({ PAUSE_DAYS: [5, 9] }); await semDemora(markAbsent("a", ME));
  const { hours, endsAt } = getSnapshot().pause; assert.equal(hours, 24); await trocar({ PAUSE_DAYS: [2] }); assert.equal(getSnapshot().pause.endsAt, endsAt);
});
// 25/12/2026: a pessoa aceitava um prazo que não tinha visto. Causa: a tela não dizia qual regra mostrou.
test("a regra mudou com a missão aberta: a reserva avisa, e confirmada de novo vale a nova", async () => {
  por(missao("a", 1)); await trocar({ CANCEL_UNTIL: 6 });
  assert.throws(() => reserve("a", 1), { code: "regra-mudou", status: 409 }); assert.equal(minha("a"), undefined);
  reserve("a", 2); assert.equal(minha("a").ruleVersion, 2);
});
test("troca que não mexe na reserva não atrapalha quem está reservando", async () => {
  por(missao("a", 1)); await trocar({ ADVANCE_FEE: 5 }); reserve("a", 1); assert.equal(minha("a").status, "reservada");
});
test("o dia em que a missão abre é o da publicação", async () => {
  await trocar({ BOOK_AHEAD: 9 }); const [velha, nova] = [missao("a", 7), missao("b", 7, { ruleVersion: 2 })];
  assert.deepEqual([opensOn(velha), opensOn(nova)], [addDays(today(), 2), addDays(today(), -2)]); assert.deepEqual(available([velha, nova]).map((m) => m.id), ["b"]);
});
test("quatro seguidas: barra na mesma unidade; por empresa, barra na outra também; 0 desliga e nada cai", async () => {
  const outra = missao("e", 4, { unit: "Sul", start: 8 }); por(...[1, 2, 3].map((n) => missao(`m${n}`, n, { people: [eu("reservada")] })), missao("d", 4), outra);
  const { missions } = getSnapshot(); assert.deepEqual(rowLimit(missao("d", 4), missions, ME), { max: 3, scope: "unidade", back: addDays(today(), 5) }); assert.equal(rowLimit(outra, missions, ME), null);
  reserve("d"); assert.equal(minha("d"), undefined);
  await trocar({ ROW_SCOPE: "empresa" }); assert.equal(rowLimit(outra, missions, ME).scope, "empresa");
  await trocar({ ROW_MAX: 0 }); reserve("d"); assert.equal(minha("d").status, "reservada"); await trocar({ ROW_MAX: 1 }); assert(["m1", "m2", "m3", "d"].every((id) => minha(id)));
});
// 25/12/2026: missão no horário de outra já reservada aparecia como disponível.
test("missão no horário de outra já reservada não aparece como disponível", () => {
  por(missao("a", 1, { people: [eu("reservada")] }), missao("b", 1, { start: 16 }), missao("c", 1, { start: 18 })); assert.deepEqual(available(getSnapshot().missions).map((m) => m.id), ["c"]);
});
test("documento em análise: a reserva nova espera, a que já existe fica, e aprovado libera", () => {
  por(missao("a", 1, { people: [eu("reservada")] }), missao("b", 3)); workerStore.save({ documentos: { identidade: "analise" } }); reserve("b");
  assert.equal(minha("a").status, "reservada"); assert.equal(minha("b"), undefined);
  workerStore.save({ documentos: { identidade: "ok" } }); reserve("b"); assert.equal(minha("b").status, "reservada");
});
test("em análise: opcional não impede, recusado impede, e a carteira só vale para a função dela", () => {
  const data = { worker: { trainings: [] } }, s = (x) => ({ documentos: {}, docPedido: null, carteira: null, ...x }), m = missao("a", 1), padaria = missao("b", 1, { role: "padaria" });
  assert.equal(reviewOf(m, data, s({ documentos: { endereco: "analise" }, docPedido: { doc: "selfie", ate: "" } })), null);
  assert.deepEqual(reviewOf(m, data, s({ docPedido: { doc: "selfie", recusado: true } })), { kind: "documento", id: "selfie", refused: true });
  const carteira = { situacao: "analise", funcoes: ["padaria"], ate: "2026-12-14" }; assert.equal(reviewOf(m, data, s({ carteira })), null); assert.equal(reviewOf(padaria, data, s({ carteira })).kind, "carteira");
  assert.equal(reviewOf(padaria, { worker: { trainings: ["padaria"] } }, s({ carteira })), null);
});
test("conta em verificação: nenhuma reserva nova entra, e a que já existe continua", () => {
  por(missao("a", 1), missao("b", 2)); reserve("a"); workerStore.save({ verificacao: true });
  assert.equal(reviewOf(getSnapshot().missions[1], getSnapshot(), workerStore.get()).kind, "conta"); reserve("b");
  assert.equal(getSnapshot().missions.find((m) => m.id === "b").people.length, 0); assert.equal(minha("a").status, "reservada");
  workerStore.save({ verificacao: false }); reserve("b"); assert(minha("b"));
});
test("a equipe cancela reservas: sem penalidade, sem mexer no saldo, com aviso neutro, e diz o que não deu", () => {
  por(missao("a", 2, { company: "modelo", unit: "u1", prepaid: true }), missao("b", 1), missao("c", 0, { start: 9 }), missao("d", 3)); editData((s) => ({ missions: s.missions.map((m) => (m.id === "d" ? m : { ...m, people: [eu("confirmada")] })) }));
  assert.deepEqual(futureBookings(getSnapshot()).map((m) => m.id), ["b", "a"]);
  const antes = getSnapshot(), r = teamCancelBookings(["a", "a", "b", "c", "d"]), s = getSnapshot();
  assert.deepEqual([r.canceladas, r.naoDeu.map((x) => x.motivo)], [["a", "b"], ["ja-comecou", "nao-encontrada"]]);
  assert.deepEqual([s.pause, s.cancels, s.company.wallet], [antes.pause, antes.cancels, antes.company.wallet]); assert(s.missions.every((m) => !m.lost?.includes(ME)));
  assert.deepEqual(s.events.map((e) => [e.to, e.title]), [["voce", "Sua reserva foi cancelada"], ["empresa", "Um lugar ficou livre"], ["voce", "Sua reserva foi cancelada"]]);
  assert.doesNotMatch(JSON.stringify(s.events), /fraude|suspeit|equipe|verifica/i); assert(!JSON.stringify(s.events.filter((e) => e.to === "empresa")).includes(s.worker.name));
});
test("turma presencial no mesmo horário barra a reserva e a hora extra; sem a inscrição, libera", async () => {
  por(missao("a", 1), missao("b", 2, { people: [eu("presente", { in: 14, extra: { hours: 1, stage: "pedida" } })] }));
  const turma = (id, dias, start) => ({ id, name: "Padaria", date: addDays(today(), dias), start, hours: 2, seats: 5, people: [{ id: ME, name: "Eu", stage: null }] });
  workerStore.save({ turmas: [turma("t1", 1, 15), turma("t2", 2, 18)] });
  assert.throws(() => reserve("a"), { code: "horario-de-turma", message: /Padaria, 15h/ }); assert.equal(getSnapshot().missions[0].people.length, 0);
  await assert.rejects(async () => answerExtra("b", true), { code: "horario-de-turma" }); assert.equal(minha("b").extra.stage, "pedida");
  workerStore.save({ turmas: [] }); reserve("a"); assert(minha("a")); await answerExtra("b", true); assert.equal(minha("b").extra.stage, "aceita");
});
