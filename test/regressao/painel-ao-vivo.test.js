/** O painel e as outras áreas sobre os mesmos dados: o que a equipe decide aparece certo para a pessoa e para a loja. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { ME, editData, getSnapshot, markAbsent, pauseOf, resetDemo } = await import("@/services/missions");
const { resetRules, rulesNow } = await import("@/services/rules");
const { companyStore, workerStore } = await import("@/services/settings");
const { sendWorkCard } = await import("@/services/profile");
const { classesNow } = await import("@/services/classes");
const { addDays, today } = await import("@/lib/missions");
const live = await import("@/services/equipe/live");
const actions = await import("@/services/equipe/actions");
const { getTeam, resetTeam } = await import("@/services/equipe/store");

const POR = "A pessoa mostrou o original", NOTA = "As datas do contrato não batem";
beforeEach(() => { parar(); aparelho.localStorage.clear(); resetRules(); resetDemo(); resetTeam(); workerStore.save({ carteira: null, verificacao: false, turmas: null }); companyStore.save({ conta: "ativa", contaMotivo: "", contaOrigem: "" }); });
const vivo = () => live.readLive(getSnapshot(), companyStore.get(), workerStore.get());
const cursos = () => getSnapshot().worker.trainings;
const pedido = () => vivo().pedidos.find((p) => p.tipo === "carteira");
const alerta = () => (getTeam().novos || Object.values(getTeam()).flat()).filter((x) => x?.kind === "alertas").sort((a, b) => a.em.localeCompare(b.em)).at(-1);
/** Uma carteira aceita com padaria, e uma nova esperando a equipe. */
function trocada() { sendWorkCard({ funcoes: ["padaria"] }); live.cardLive(["padaria"], ""); assert(cursos().includes("padaria")); sendWorkCard({ funcoes: ["limpeza"] }); assert(!cursos().includes("padaria")); }

test("carteira nova com erro de envio: a anterior volta a valer", () => {
  trocada(); actions.answerCard(pedido(), "Eu", [], { group: "envio", id: "ilegivel", more: "" }, rulesNow());
  const { carteira, verificacao } = workerStore.get(); assert.deepEqual([carteira.situacao, carteira.voltou, carteira.liberadas, verificacao], ["recusada", true, ["padaria"], false]); assert(cursos().includes("padaria"));
});
// 25/12/2026: marcar a suspeita apagava a carteira anterior, e ao limpar o alerta não havia o que devolver.
test("suspeita trava a conta e não devolve a anterior; limpar o alerta solta e devolve", () => {
  trocada(); actions.answerCard(pedido(), "Eu", [], { group: "fraude", id: "suspeita", more: "", note: NOTA }, rulesNow());
  assert.equal(workerStore.get().verificacao, true); assert(!cursos().includes("padaria")); assert(!JSON.stringify(workerStore.get().carteira).match(/fraude|contrato/));
  const a = alerta(); assert.equal(a.situacao, "aberto"); actions.answerAlert(a, true, false, POR);
  const { carteira, verificacao } = workerStore.get(); assert.deepEqual([verificacao, carteira.voltou, carteira.suporte, carteira.liberadas], [false, true, false, ["padaria"]]); assert(cursos().includes("padaria"));
});
test("confirmar o alerta mantém a trava", () => {
  trocada(); actions.answerCard(pedido(), "Eu", [], { group: "fraude", id: "suspeita", more: "", note: NOTA }, rulesNow());
  actions.answerAlert(alerta(), false, false, NOTA); assert.equal(workerStore.get().verificacao, true); assert(!cursos().includes("padaria"));
});
test("falta fora do prazo da loja: a equipe desfaz, a suspensão some e a pessoa lê o motivo", async () => {
  const id = "f"; editData(() => ({ missions: [{ id, role: "reposicao", company: "modelo", place: "Mercado Modelo", unit: "Centro", km: 1, date: today(), start: 8, hours: 4, seats: 1, rate: 20, code: "1", people: [{ id: ME, name: "Eu", status: "confirmada", hoursOk: false, rating: 0 }] }], pause: null, events: [] }));
  await semDemora(Promise.resolve(markAbsent(id, ME))); assert(pauseOf(getSnapshot()));
  live.undoAbsenceLive(id, ME, "A loja marcou a pessoa errada"); assert.equal(pauseOf(getSnapshot()), null); assert.equal(getSnapshot().missions[0].people[0].status, "confirmada"); assert(JSON.stringify(getSnapshot().events).includes("marcou a pessoa errada"));
});
test("concluir a turma libera o curso; tirar a marca recolhe", () => {
  live.classLive.save({ id: "t", name: "Fiambreria", curso: "fiambreria", date: addDays(today(), -1), start: 9, hours: 3, place: "Rua Exemplo", seats: 5, people: [{ id: ME, name: "Eu", stage: null, on: today() }] });
  const t = () => vivo().turmas.find((x) => x.id === "t"); assert.equal(classesNow().some((x) => x.id === "t"), true);
  actions.markClass(t(), { [ME]: "concluiu" }); assert(cursos().includes("fiambreria")); actions.markClass(t(), { [ME]: null }); assert(!cursos().includes("fiambreria"));
});
test("empresa: a origem do bloqueio vai para o painel, e liberar limpa tudo", () => {
  const e = () => vivo().empresas[0]; companyStore.save({ conta: "bloqueada", contaOrigem: "divida" }); assert.equal(e().origem, "divida");
  actions.blockShop(e(), true, "A loja não respondeu"); assert.equal(e().origem, "equipe"); assert.equal(e().motivo, "A loja não respondeu"); actions.blockShop(e(), false); assert.deepEqual([e().situacao, e().origem, e().motivo], ["ativa", "", ""]);
});
