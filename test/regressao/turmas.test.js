/** Turmas presenciais e carteira recusada na demonstração: as mesmas recusas da API, e nada que acuse a pessoa. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { ME, editData, getSnapshot, resetDemo } = await import("@/services/missions");
const { classesNow, demoClasses, joinClass, leaveAllClasses, leaveClass, markClass, putClass } = await import("@/services/classes");
const { canLeave, classAt, leaveBy, leftIn, meIn, myClasses, shown } = await import("@/lib/classes");
const { demoWorkCard, sendWorkCard, workCardCase } = await import("@/services/profile");
const { publishRules, resetRules, rulesNow } = await import("@/services/rules");
const { workerStore } = await import("@/services/settings");
const { addDays, today } = await import("@/lib/missions");

beforeEach(() => { parar(); aparelho.localStorage.clear(); workerStore.clear(); resetRules(); resetDemo(); });
const turma = (id) => classesNow().find((t) => t.id === id);
const nova = (id, more) => putClass({ id, name: "Estoque", text: "", curso: "", place: "Rua A", date: addDays(today(), 5), start: 9, hours: 3, seats: 1, ...more });
const missao = (date, start, extra) => editData((s) => ({ missions: [...s.missions, { id: "x1", role: "caixa", place: "Loja", unit: "", company: "modelo", date, start, hours: 4, seats: 1, rate: 20, code: "1", people: [{ id: ME, name: "Eu", status: "reservada", hoursOk: false, rating: 0 }], ...extra }] }));

test("entrar, ver o último lugar acabar, sair e o lugar voltar", () => {
  nova("t"); joinClass("t"); joinClass("t"); assert.equal(turma("t").people.length, 1); assert.equal(leftIn(turma("t")), 0); assert.equal(myClasses(workerStore.get().turmas).length, 1);
  leaveClass("t"); assert.equal(leftIn(turma("t")), 1); putClass({ id: "t", people: [{ id: "p1" }] }); assert.throws(() => joinClass("t"), { code: "turma-lotada" });
});
test("menos lugares do que inscritos não vira número negativo", () => { nova("t", { seats: 3, people: [{ id: "a" }, { id: "b" }] }); putClass({ id: "t", seats: 1 }); assert.equal(leftIn(turma("t")), 0); assert.equal(turma("t").people.length, 2); });
test("missão ou turma no mesmo horário: a recusa diz qual é", () => {
  nova("t"); nova("u", { name: "Padaria", start: 11 }); missao(addDays(today(), 5), 10);
  assert.throws(() => joinClass("t"), (e) => e.code === "horario-ocupado" && /Operador de caixa, 10h às 14h/.test(e.message)); editData((s) => ({ missions: s.missions.filter((m) => m.id !== "x1") }));
  joinClass("t"); assert.throws(() => joinClass("u"), { code: "horario-de-turma" }); assert.equal(classAt({ id: "m", date: addDays(today(), 5), start: 12, hours: 2 }, workerStore.get().turmas), undefined);
});
test("o prazo para sair é o do dia da inscrição; turma que mudou de dia deixa sair até o começo", async () => {
  nova("t", { date: addDays(today(), 1), start: 20, seats: 5 }); joinClass("t");
  await semDemora(publishRules({ base: rulesNow().version, values: { CLASS_CANCEL_UNTIL: 100 }, reason: "teste", password: "Senha12345", by: "Equipe" }));
  assert.equal(canLeave(turma("t"), meIn(turma("t")), 24), true, "vale a regra antiga"); leaveClass("t"); joinClass("t"); assert.throws(() => leaveClass("t"), { code: "prazo" });
  const t = turma("t"), me = { ...meIn(t), at: "2000-01-01" }; putClass({ id: "t", start: 21, people: [me] }); leaveClass("t"); assert.equal(meIn(turma("t")), undefined);
});
test("o prazo aparece no dia certo, mesmo virando a noite", () => { const t = { date: addDays(today(), 5), start: 9.5, hours: 2 }; assert.match(leaveBy(t, {}, 24), /9h30$/); assert.match(leaveBy(t, {}, 10), /23h30$/); });
test("concluir abre o curso; desmarcar tira só o que a turma abriu", () => {
  const cursos = () => getSnapshot().worker.trainings; nova("t", { curso: "padaria", seats: 2 }); nova("c", { curso: "caixa", date: addDays(today(), 6) }); for (const id of ["t", "c"]) { joinClass(id); markClass(id, { [ME]: "concluiu" }); }
  assert.deepEqual([...cursos()].sort(), ["caixa", "padaria"]); for (const id of ["t", "c"]) markClass(id, { [ME]: null }); assert.deepEqual(cursos(), ["caixa"], "o caixa já era dela");
});
test("canceladas e passadas só aparecem para quem estava nelas; as dela vêm primeiro", () => {
  demoClasses("minhas"); assert.equal(shown(classesNow()).length, 7); assert.equal(meIn(shown(classesNow()).at(-1)), undefined);
  putClass({ id: "z", name: "Outra", date: addDays(today(), 3), start: 9, hours: 1, seats: 2, canceled: true, place: "", text: "", curso: "" }); assert.equal(shown(classesNow()).length, 7); demoClasses("vazio"); assert.deepEqual(shown(classesNow()), []);
});
test("carteira recusada por suspeita: conta em verificação, texto neutro, e volta ao normal", () => {
  demoWorkCard("verificacao"); const s = workerStore.get(); assert.deepEqual([s.verificacao, s.carteira.suporte, workCardCase(s)], [true, true, "verificacao"]); assert.doesNotMatch(JSON.stringify(s), /fraud|suspeita|adulter/i);
  demoWorkCard("voltou"); assert.deepEqual([workerStore.get().verificacao, workerStore.get().carteira.voltou, getSnapshot().worker.trainings.includes("padaria")], [false, true, true]); demoWorkCard(""); assert.equal(workerStore.get().carteira, null);
});
test("trocar a carteira aceita guarda a de antes, para o painel devolver se a nova não servir", () => {
  demoWorkCard("aceita"); const { enviada } = workerStore.get().carteira; sendWorkCard({ funcoes: ["acougue"] }); assert.deepEqual(workerStore.get().carteira.antes, { em: enviada, liberadas: ["padaria"] }); assert.equal(getSnapshot().worker.trainings.includes("padaria"), false);
  demoWorkCard(""); sendWorkCard({ funcoes: ["acougue"] }); assert.equal(workerStore.get().carteira.antes, undefined);
});
test("conta desativada libera os lugares das turmas que vêm, fora do prazo também; a que passou fica, e reativar não devolve", async () => {
  const { accountLive } = await import("@/services/equipe/live"); demoClasses("minhas"); const minhas = () => classesNow().filter(meIn).map((t) => t.id);
  assert.deepEqual(minhas(), ["m1", "m2", "m3", "m4", "m5", "m6"]); accountLive("empresa", false, "x"); assert.equal(minhas().length, 6); accountLive("autonomo", false, "Os documentos venceram.");
  assert.deepEqual(minhas(), ["m3", "m4", "m5", "m6"]); assert.equal(leftIn(turma("m1")), turma("m1").seats - 4); accountLive("autonomo", true); assert.deepEqual(minhas(), ["m3", "m4", "m5", "m6"]); joinClass("m1"); assert.ok(meIn(turma("m1")));
});
test("sem turma nenhuma guardada, parar a conta não grava os exemplos", () => { leaveAllClasses(); assert.equal(workerStore.get().turmas, null); });
