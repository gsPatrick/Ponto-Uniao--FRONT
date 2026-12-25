/** Erros de ganhos que já aconteceram, ou que a troca de regra poderia trazer. Cada teste falha sem a correção. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { ME, advance, editData, getSnapshot, resetDemo, settleIssue } = await import("@/services/missions");
const { earnings, payWeeks } = await import("@/lib/worker");
const { publishRules, resetRules, rulesNow } = await import("@/services/rules");
const { activeFilters, WHAT } = await import("@/lib/filters");
const { today } = await import("@/lib/missions");

beforeEach(() => { parar(); aparelho.localStorage.clear(); resetRules(); resetDemo(); });
const trocar = (mudou) => semDemora(publishRules({ base: rulesNow().version, values: mudou, reason: "teste", password: "Senha12345", by: "Equipe" }));
const vazio = { missions: [], next: { date: "2026-12-11", items: [] }, paid: [], advances: [], holds: [] };
const item = (id, pay, due) => ({ id, role: "caixa", place: "Loja", date: "2026-12-07", pay, due });
const feita = (id) => ({ id, role: "caixa", place: "Loja", unit: "", company: "modelo", date: "2026-12-07", start: 9, hours: 4, seats: 1, rate: 20, code: "1", people: [{ id: ME, name: "Eu", status: "analise", hoursOk: false, rating: 0, issue: { hours: 4, on: "2026-12-07", stage: "loja" } }] });

// 25/12/2026: sem nenhum ganho marcado, a conta caía com "today is not defined". Causa: faltava importar.
test("conta sem ganho nenhum mostra o próximo dia de repasse e zero", () => {
  const { ready, next } = earnings(vazio);
  assert.equal(ready, 0); assert.deepEqual(next, { date: "2026-12-11", total: 0, later: [] });
});
// 25/12/2026: com o dia do repasse trocado, os Pix antigos sumiam do gráfico. Causa: ele só procurava de 7 em 7 dias.
test("trocar o dia do repasse não some com Pix antigo do gráfico", () => {
  const paid = ["2026-11-20", "2026-11-27", "2026-12-04"].map((date) => ({ date, items: [item(date, 50)] }));
  const weeks = payWeeks({ ...vazio, paid, next: { date: "2026-12-16", items: [item("a", 80, "2026-12-16")] } });
  for (const p of paid) assert(weeks.some((w) => w.date === p.date && w.total === 50), p.date);
});
// 25/12/2026: valores de dias diferentes eram somados no mesmo Pix. Causa: havia uma data só para tudo.
test("cada valor sai no dia dele, e o próximo Pix soma só o que sai nele", () => {
  const { ready, next } = earnings({ ...vazio, next: { date: "2026-12-11", items: [item("a", 80, "2026-12-11"), item("b", 72, "2026-12-16")] } });
  assert.equal(ready, 152); assert.deepEqual(next, { date: "2026-12-11", total: 80, later: [{ date: "2026-12-16", total: 72 }] });
});
test("repasse: o confirmado na regra antiga fica no dia antigo, e o novo segue a regra nova", async () => {
  editData(() => ({ missions: [feita("x"), feita("y")], next: { date: "2026-12-11", items: [] } }));
  const eu = (id) => getSnapshot().missions.find((m) => m.id === id).people[0];
  await semDemora(settleIssue("x")); await trocar({ PAYOUT_DAY: 3 }); await semDemora(settleIssue("y"));
  assert.deepEqual([eu("x").payOn, eu("y").payOn], ["2026-12-11", "2026-12-16"]);
  assert.notEqual(eu("x").payRule, eu("y").payRule);
});
test("antecipação: a taxa mudou depois de aparecer, recusa; confirmada de novo, vale a nova, e a antiga não muda", async () => {
  const visto = { fee: 1.6, until: "2026-12-10T22:00" };
  const antiga = await semDemora(advance([item("a", 80)], visto));
  await trocar({ ADVANCE_FEE: 5 });
  await assert.rejects(async () => advance([item("b", 80)], visto), { code: "regra-mudou", status: 409 });
  assert.equal(getSnapshot().advances.length, 1, "recusado não grava nada");
  const nova = await semDemora(advance([item("b", 80)], { ...visto, fee: 4 }));
  const [a, b] = [antiga, nova].map((p) => getSnapshot().advances.find((x) => x.id === p.id));
  assert.deepEqual([a.fee, a.pct, b.fee, b.pct], [1.6, 2, 4, 5]); assert.notEqual(a.ruleVersion, b.ruleVersion);
  assert.equal(a.date, today());
});
// 25/12/2026: a função que a equipe renomeava ou desligava continuava igual nos filtros. Causa: a lista era montada uma vez, ao abrir o site.
test("filtros de missão seguem as funções de agora, e filtro salvo de função desligada não derruba a tela", async () => {
  const ROLES = rulesNow().values.ROLES.map((r) => (r.id === "caixa" ? { ...r, name: "Caixa novo" } : r.id === "limpeza" ? { ...r, inactive: true } : r));
  await trocar({ ROLES });
  const { options } = WHAT.find((f) => f.id === "funcoes");
  assert.equal(options.find(([id]) => id === "caixa")[1], "Caixa novo"); assert(!options.some(([id]) => id === "limpeza"));
  assert.deepEqual(activeFilters({ distancia: "todas", minimo: "0", liberadas: false, funcoes: ["limpeza"], dias: [], periodos: [] }).map((f) => f.name), ["Limpeza"]);
});
// 25/12/2026, decisão do dono: documento aprovado que é trocado volta para análise. Antes, a carteira nova deixava a função aberta sem ninguém conferir.
test("trocar a carteira aceita fecha a função até a resposta, e o curso feito continua valendo", async () => {
  const { sendWorkCard, demoWorkCard } = await import("@/services/profile");
  const { workerStore } = await import("@/services/settings");
  const { funcoes } = (demoWorkCard("aceita"), workerStore.get().carteira);
  const tem = () => getSnapshot().worker.trainings;
  assert.deepEqual(funcoes, ["padaria"]); assert(tem().includes("padaria") && tem().includes("caixa"));
  sendWorkCard({ funcoes: ["acougue"] });
  assert.deepEqual(tem(), ["caixa"], "o curso de caixa fica"); assert.deepEqual([workerStore.get().carteira.situacao, workerStore.get().carteira.funcoes, workerStore.get().carteira.liberadas], ["analise", ["padaria", "acougue"], []]);
});
