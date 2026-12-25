/** Suspensão na demonstração: aceitar ou recusar uma justificativa mexe só na falta dela, como na API. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { andar, parar } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { demoPause, denyAppeal, editData, endPause, getSnapshot, justify, markAbsent, ME, pauseEnd, pauseOf, resetDemo, teamDecides, teamDecidesDenied } = await import("@/services/missions");
const { resetRules, rulesNow } = await import("@/services/rules");
const { today } = await import("@/lib/missions");

const H = 36e5;
const missao = (id, start) => ({ id, role: "reposicao", company: "outra", place: "Loja", unit: "Centro", km: 1, date: today(), start, hours: 1, seats: 2, rate: 20, code: "1", people: [{ id: ME, name: "Eu", status: "confirmada", hoursOk: false, rating: 0, ruleVersion: rulesNow().version }] });
const horas = () => Math.round((pauseEnd(pauseOf(getSnapshot())) - Date.now()) / H);
const faltas = () => getSnapshot().missions.filter((m) => m.people.some((p) => p.id === ME && p.status === "falta")).map((m) => m.id);
beforeEach(() => { parar(); aparelho.localStorage.clear(); resetRules(); resetDemo(); editData(() => ({ missions: [missao("a", 7), missao("b", 8)], pause: null, events: [] })); });

test("aceitar a justificativa de uma falta não solta a outra, e a que sobra é contada de novo", async () => {
  const [primeira, segunda] = rulesNow().values.PAUSE_DAYS; assert(segunda > primeira);
  await markAbsent("a", ME); andar(H); await markAbsent("b", ME); assert.equal(horas(), segunda * 24);
  endPause(); assert.deepEqual(faltas(), ["a"]); assert.equal(getSnapshot().pause.mission, "a"); assert.equal(horas(), primeira * 24 - 1);
  endPause(); assert.deepEqual(faltas(), []); assert.equal(getSnapshot().pause, null);
});
test("a falta de exemplo também continua valendo quando a outra é justificada", async () => {
  demoPause(); andar(H); await markAbsent("b", ME); endPause(); assert.equal(pauseOf(getSnapshot())?.mission, "falta"); endPause(); assert.equal(getSnapshot().pause, null); assert(!faltas().length);
});
test("a pessoa lê o motivo que a equipe escreveu, e não o de exemplo", async () => {
  await markAbsent("a", ME); await justify({ reason: "saude", text: "Fui ao médico.", on: today() }); denyAppeal(" O atestado é de outro dia. ");
  const { denied, appeal } = getSnapshot().pause; assert.deepEqual([denied.motivo, denied.reason, appeal], ["O atestado é de outro dia.", "saude", null]);
  await justify({ reason: "erro", text: "", on: today() }); denyAppeal(); assert.match(getSnapshot().pause.denied.motivo, /exemplo/);
});
test("horas e entrada negada: a pessoa também lê o motivo que a equipe escreveu", () => {
  const comigo = (extra) => editData(() => ({ missions: [{ ...missao("a", 7), people: [{ id: ME, name: "Eu", status: "analise", hoursOk: false, rating: 0, ...extra }] }] }));
  const eu = () => getSnapshot().missions[0].people[0];
  const horasEmRevisao = { issue: { kind: "saida", from: "07:00", to: "08:00", hours: 1, stage: "revisao", offer: { hours: 0.5, to: "07:30" } } };
  comigo(horasEmRevisao); teamDecides("a", "loja", " A câmera mostra a saída às 7h30. "); assert.equal(eu().issue.decisao.motivo, "A câmera mostra a saída às 7h30.");
  comigo(horasEmRevisao); teamDecides("a", "pessoa"); assert.match(eu().issue.decisao.motivo, /exemplo/);
  comigo({ denied: { stage: "revisao" } }); teamDecidesDenied("a", true, "A loja confirmou o engano."); assert.equal(eu().denied.decisao.motivo, "A loja confirmou o engano.");
});
