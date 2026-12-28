/** Erros de missões e dinheiro que já apareceram nas telas. Cada teste falha se o erro voltar: veja provas.js. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { ME, cancelMission, fillHours, getSnapshot, personCard, publish, resetDemo, topUp } = await import("@/services/missions");
const { earnings, ownCopy, weekPlan } = await import("@/lib/worker");
const { clock, today, workedHours } = await import("@/lib/missions");
const { withFee } = await import("@/lib/fee");
const { companyStore } = await import("@/services/settings");

beforeEach(() => { parar(); aparelho.localStorage.clear(); resetDemo(); });
const eu = (status, mais) => ({ id: ME, name: "Eu", status, hoursOk: false, rating: 0, ...mais });
const missao = (id, mais) => ({ id, role: "caixa", place: "Loja", unit: "", date: today(), start: 14, hours: 4, seats: 2, rate: 20, people: [eu("reservada")], ...mais });
const vazio = { next: { date: "2026-12-11", items: [] }, paid: [], advances: [], holds: [] };

// 24/12/2026: "Baixar meus dados" do autônomo levava faturas da empresa, nomes de outras pessoas e o código da loja. Causa: copiava tudo o que o aparelho guardava.
test("a cópia dos dados do autônomo não leva nada da empresa, de outras pessoas nem o código da loja", () => {
  const s = getSnapshot(), copia = JSON.stringify(ownCopy(s)), minhas = s.missions.filter((m) => m.people.some((p) => p.id === ME));
  assert(minhas.length, "o exemplo precisa ter uma missão da pessoa");
  for (const nome of s.missions.flatMap((m) => m.people).filter((p) => p.id !== ME).map((p) => p.name)) assert(!copia.includes(nome), nome);
  for (const m of s.missions) assert(!copia.includes(m.code), "código da loja");
  for (const campo of ["invoices", "wallet", "moves", "managers", "taxa", "prepaid"]) assert(!copia.includes(`"${campo}"`), campo);
});
// 25/12/2026: a taxa da empresa entrou na missão e saiu na cópia do autônomo. Causa: a cópia dizia o que tirar, e campo novo passava.
test("campo novo na missão não sai na cópia do autônomo até alguém decidir que é dele", () => {
  const s = getSnapshot(), com = { ...s, missions: s.missions.map((m) => ({ ...m, campoInventado: "SEGREDO-DA-LOJA" })) }, copia = ownCopy(com);
  assert(copia.missoes.length); assert(!/campoInventado|SEGREDO-DA-LOJA/.test(JSON.stringify(copia)));
  for (const m of copia.missoes) for (const campo of ["role", "place", "date", "start", "hours", "rate", "minhaParte"]) assert(campo in m, `${campo} é da pessoa e precisa continuar na cópia`);
});
// 24/12/2026: missão cancelada pela loja continuava somada em "Vai receber". Causa: a soma olhava só a situação da pessoa.
test("missão que a loja cancelou não entra no valor que a pessoa vai receber", () => {
  const data = { ...vazio, missions: [missao("a"), missao("b", { start: 19, canceled: true })] };
  assert.equal(weekPlan(data).planned, 80);
});
// 24/12/2026: a mesma missão contava duas vezes em Ganhos, na lista de feitas e na do próximo Pix. Causa: as duas listas eram somadas sem comparar.
test("missão que já virou ganho ou já foi paga conta uma vez só", () => {
  const feita = (id) => missao(id, { date: "2026-12-07", people: [eu("finalizada", { hoursOk: true, value: 80 })] }), ganho = (mission) => ({ mission, role: "caixa", place: "Loja", date: "2026-12-07", pay: 80 });
  const data = { ...vazio, missions: [feita("a"), feita("b"), feita("c")], next: { date: "2026-12-11", items: [ganho("a")] }, paid: [{ date: "2026-12-04", items: [ganho("b")] }] };
  assert.equal(earnings(data).ready, 160, "a do próximo Pix e a que ainda não virou ganho; a paga já saiu");
});
// 24/12/2026: sem check-out, a hora extra aceita sumia quando a loja informava os horários. Causa: a conta parava nas horas publicadas.
test("a loja informa os horários de quem ficou até mais tarde, e a hora extra aceita é paga", async () => {
  const m = getSnapshot().missions.find((x) => x.company === "modelo" && x.people.some((p) => p.id === ME));
  const extra = { hours: 2, stage: "aceita" }, combinado = { ...m, date: "2026-12-08", start: 9, hours: 4, people: [eu("confirmada", { extra })] };
  assert.equal(workedHours(combinado, { extra, in: 9, out: 15 }), 6);
  aparelho.localStorage.setItem("ponto.demo", JSON.stringify({ ...getSnapshot(), missions: [combinado] }));
  window.dispatchEvent(Object.assign(new Event("storage"), { key: "ponto.demo" }));
  const { subscribe } = await import("@/services/missions"), sair = subscribe(() => {});
  window.dispatchEvent(Object.assign(new Event("storage"), { key: "ponto.demo" }));
  await fillHours(m.id, ME, "09:00", "15:00"); sair();
  assert.equal(getSnapshot().missions[0].people[0].value, 6 * m.rate);
});
// 24/12/2026: 7,9999 horas aparecia como "07:60". Causa: a hora era separada antes de arredondar os minutos.
test("horário quebrado vira o minuto certo, nunca 60 minutos", () => {
  for (const [h, texto] of [[7.9999, "08:00"], [23.9999, "00:00"], [8.5, "08:30"], [26, "02:00"], [-1, "23:00"]]) assert.equal(clock(h), texto);
});
// 25/12/2026: dois jeitos diferentes de somar os 10% podiam cobrar a taxa duas vezes. Causa: a conta existia em dois lugares.
test("a taxa entra uma vez só ao publicar, e cancelar devolve o mesmo valor", async () => {
  await semDemora(topUp("Centro", 1000, "Pix", "Sônia"));
  const antes = getSnapshot().company.wallet.Centro, vistos = getSnapshot().company.moves.length;
  const [id] = await semDemora(publish({ roleId: "caixa", unit: "Centro", days: ["2026-12-12"], start: 9, hours: 3.33, seats: 3, notes: "", prepaid: true }));
  const cobrado = Math.round((antes - getSnapshot().company.wallet.Centro) * 100) / 100;
  assert.equal(cobrado, Math.round(withFee(66.6, 10) * 3 * 100) / 100); assert.equal(cobrado, 219.78);
  assert.equal(getSnapshot().company.moves.length, vistos + 1, "um movimento só: a taxa vem dentro dele");
  cancelMission(id); assert.equal(getSnapshot().company.wallet.Centro, antes);
  assert(companyStore.get());
});
// 25/12/2026: a lista dizia "Veio 1 vez" e o perfil da mesma pessoa, "Na sua empresa 5". Causa: as avaliações de exemplo inventavam visitas à loja.
test("no exemplo, o perfil conta as mesmas vezes que a lista de pessoas, e nunca mais do que o total", () => {
  const minhas = getSnapshot().missions.filter((m) => m.company === "modelo"), vezes = new Map();
  for (const p of minhas.flatMap((m) => m.people)) vezes.set(p.id, { nome: p.name, n: (vezes.get(p.id)?.n || 0) + ["finalizada", "analise"].includes(p.status) });
  assert([...vezes.values()].some((v) => v.n), "o exemplo precisa ter quem já veio");
  for (const [id, { nome, n }] of vezes) if (id !== ME) { const c = personCard(id, nome); assert.equal(c.here, n, nome); assert(c.done >= c.here, nome); }
});
// 28/12/2026: a página Missões do autônomo não abria. Causa: a distância guardada na conta não era uma das opções do filtro.
test("um filtro guardado com valor fora da lista não derruba a página de missões", async () => {
  const { activeFilters, NO_FILTERS } = await import("@/lib/filters");
  assert.deepEqual(activeFilters({ ...NO_FILTERS, distancia: "20", minimo: "33", funcoes: null }), []);
  assert.equal(activeFilters({ ...NO_FILTERS, minimo: "100" })[0].name, "A partir de R$ 100");
});
