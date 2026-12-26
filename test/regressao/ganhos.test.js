/** Erros de ganhos que já aconteceram, ou que a troca de regra poderia trazer. Cada teste falha sem a correção. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { ME, advance, editData, getSnapshot, resetDemo, settleIssue } = await import("@/services/missions");
const { earnings, payDay, payWeeks, pixOf } = await import("@/lib/worker");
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

// 25/12/2026: o Pix que esperava o envio aparecia como recebido no recibo da missão. Causa: pixOf só devolvia a data.
test("missão com o Pix a caminho não aparece como recebida", () => {
  const pix = (situacao) => ({ ...vazio, paid: [{ date: "2026-12-04", items: [item("a", 80)], ...(situacao && { situacao }) }] });
  assert.equal(pixOf(pix("enviando"), "a").sending, true); assert.equal(pixOf(pix("pago"), "a").sending, false); assert.equal(pixOf(pix(), "a").sending, false);
});
// 25/12/2026: na virada do mês, o Pix contava no mês do repasse, e não no mês em que caiu. Causa: o dia do pagamento não chegava à tela.
test("o Pix conta no dia em que caiu; sem esse dia, no do repasse", () => {
  const pix = { id: "p", date: "2026-12-31", paidOn: "2027-01-02", items: [item("a", 80)] };
  assert.equal(payDay(pix), "2027-01-02"); assert.equal(payDay({ ...pix, paidOn: undefined }), "2026-12-31"); assert.equal(pixOf({ ...vazio, paid: [pix] }, "a").paidOn, "2027-01-02");
});
// 25/12/2026: com tolerância 0, o Extrato dizia "Até 0 minutos de diferença não mudam nada"; com 1, "1 minutos".
test("a folga do valor acompanha a regra, no zero e no singular", async () => {
  const { slackText } = await import("@/components/worker/WorkerEarnings/hours");
  assert.equal(slackText(0), "Cada minuto conta para o valor."); assert.equal(slackText(1 / 60), "Até 1 minuto de diferença não muda nada.");
  assert.equal(slackText(10 / 60), "Até 10 minutos de diferença não mudam nada."); assert.equal(slackText(1), "Até 1 hora de diferença não muda nada.");
});
// 25/12/2026: o que volta de um Pix é outro ganho da mesma missão. Ele não pode somar duas vezes, sumir ao antecipar, nem contar a missão de novo.
test("parte de um Pix voltou: soma uma vez, antecipa com a missão certa, e a missão conta uma vez só", async () => {
  const { demoPartBack, partBack } = await import("@/services/money"), { advance } = await import("@/services/missions"), { jobsIn } = await import("@/lib/worker");
  const { default: moneyOf } = await import("@/components/worker/WorkerEarnings/money");
  const ver = () => moneyOf(getSnapshot(), { conta: "" }, true), soma = (m) => Math.round((m.ready + m.sent.reduce((t, p) => t + p.total, 0)) * 100);
  resetDemo(); const antes = ver(), missoes = jobsIn(antes.sent.flatMap((p) => p.items));
  demoPartBack(true); const depois = ver(), volta = depois.confirmed.find((i) => i.note === "Voltou de um Pix");
  assert.equal(soma(depois), soma(antes), "o dinheiro só muda de lugar"); assert.ok(volta.mission && volta.key !== volta.mission); assert.equal(depois.ready, antes.ready + volta.pay);
  assert.equal(jobsIn([...depois.sent.flatMap((p) => p.items), volta]), missoes); assert.ok(pixOf(getSnapshot(), volta.mission).back > 0);
  assert.ok(depois.confirmed.filter((i) => i.id).every((i) => i.mission), "antecipar manda sempre a missão");
  advance([volta]); const pedido = ver(); assert.equal(pedido.ready, antes.ready); assert.equal(pedido.advanced, volta.pay); assert.ok(!partBack({ next: { items: pedido.confirmed } }));
  resetDemo(); demoPartBack(true); demoPartBack(false); assert.equal(soma(ver()), soma(antes)); assert.equal(ver().ready, antes.ready); resetDemo();
});
// 25/12/2026: na Análise, "Por loja" mostrava "500032 horas", e o topo da mesma tela, "500.032".
test("hora grande sai com ponto de milhar", async () => { const { spanText } = await import("@/lib/missions"); assert.equal(spanText(500032), "500.032 horas"); assert.equal(spanText(1), "1 hora"); assert.equal(spanText(1.5), "1 h 30 min"); });
// 25/12/2026: motivo escrito sem ponto final grudava na frase seguinte ("Uma hora ficou sem registro Terminou em 09/12").
test("motivo sem ponto final ganha um; com ponto, fica como veio", async () => { const { sentence } = await import("@/lib/missions"); assert.equal(sentence("Foto cortada "), "Foto cortada."); assert.equal(sentence("Foto cortada."), "Foto cortada."); assert.equal(sentence("Pode?"), "Pode?"); assert.equal(sentence(undefined), ""); });
